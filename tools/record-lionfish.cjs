// Real Sunmirror Lake gameplay renderer, 60 Hz simulation / 30 fps recording.
// node --expose-gc tools/record-lionfish.cjs ../Lionfish-Animation-Overhaul.mp4
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{once}=require('node:events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),output=path.resolve(process.argv[2]||'Lionfish-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=lake-dive&checkpoint=3'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
let seed=19;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src.split("const $=q=>")[0]+'\nthis.api={Glade,paint,loadUnderwaterArt,loadSunmirrorArt,SUNMIRROR_ART,PIRANHA_ART,LIONFISH_ART,LIONFISH,beginLionfishAttack,lionfishDrawing,cameraFor};',context);
const a=context.api;
(async()=>{
 // The actual Reina, wildlife and scene assets used in the gameplay capture.
 const read=context.fetch;
 context.fetch=async src=>{
  const r=await read(src);if(src!=='assets/reina/underwater/manifest.json')return r;
  const m=await r.json();
  m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>!['power','power-drawn','spin','twister','exit','enter','surge','stroke'].includes(k)));
  return {ok:true,json:async()=>m};
 };
 await Promise.all([a.loadSunmirrorArt(),a.loadUnderwaterArt()]);
 assert(a.SUNMIRROR_ART.ready&&a.LIONFISH_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','pipe']});
 let err='';ff.stderr.on('data',v=>err+=v);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap){
  const g=new a.Glade({start:'lake-dive',lakeDiveArea:2,gem:'normal',ai:'live',heroHP:false,trollHP:false});
  const p=g.underwaterTest,e=p.enemies.find(f=>f.kind==='lionfish');assert(e);
  e.x=dir===1?2270:2540;e.y=326;e.face=dir;e.angle=0;e.cooldown=9999;
  Object.assign(p,{x:e.x+dir*gap,y:e.y+13,face:-dir,swimFacing:-dir,transition:null,wet:true,vx:0,vy:0,enemies:[e],swordOut:false});
  p.cameraX=a.cameraFor(p.x);p.resetSwimPosture();g.p.hp=100;g.options.heroHP=false;
  return {g,p,e};
 }
 async function capture(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 19px sans-serif';c.fillStyle='#0a2735eb';c.fillRect(20,94,Math.ceil(c.measureText(label).width)+20,31);
  c.fillStyle='#e8f9ec';c.textBaseline='middle';c.fillText(label,30,110);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%60===0)global.gc?.();
 }
 async function playback(s,count,label,step){
  const seen=new Set();
  for(let i=0;i<count;i++){
   step?.(i,s);
   const d=a.lionfishDrawing(s.e,s.p.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await capture(s.g,label);
   s.g.tick();
  }
  return seen;
 }
 for(const dir of [-1,1]){
  const side=dir===1?'RIGHT':'LEFT';
  const swim=setup(dir,285);
  const strokes=await playback(swim,92,'Lionfish • swimming and fin strokes • '+side);
  assert([...strokes].filter(n=>n.startsWith('swim:')).length>=10);
  for(const [attack,gap,label,tail] of [['jet',310,'Water jet: anticipate, fire, recover',16],['suction',260,'Suction: pull Reina toward poison spines',15],['bite',145,'Bite: wind-up, jaw closure, recovery',16]]){
   const s=setup(dir,gap),def=a.LIONFISH[attack];assert(a.beginLionfishAttack(s.e,s.p,attack));
   const seen=await playback(s,def.tell+def.active+def.recovery+tail,'Lionfish • '+label+' • '+side);
   const actual=[...seen].filter(k=>k.startsWith(attack+':'));assert.equal(actual.length,a.LIONFISH_ART.manifest.moves[attack].frames);
   console.log(side,attack,'cels',actual.length,'HP',s.g.p.hp,'enemy HP',s.e.hp);
  }
  const s=setup(dir,205);
  s.e.hp=16;s.p.y=s.e.y+35; // Damage-state review starts with low HP.
  const damaged=await playback(s,170,'Lionfish • arrow hit and belly-up defeat • '+side,(i,{p})=>{
   if(i===5||i===47)assert(p.begin('shot'));
  });
  assert.equal([...damaged].filter(k=>k.startsWith('hurt:')).length,12);
  assert.equal([...damaged].filter(k=>k.startsWith('defeat:')).length,12);
 }
 ff.stdin.end();const [code]=await closed;if(code)throw Error(err);console.log('PASS',frames,'frames',output);
})().catch(e=>{console.error(e);process.exit(1);});
