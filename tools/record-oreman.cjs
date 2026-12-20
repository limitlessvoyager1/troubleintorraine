// Actual Duskrise Summit gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-oreman.cjs ../Oreman-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Oreman-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=duskrise&checkpoint=7'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadOremanArt,OREMAN_ATLAS,oremanDrawing,startOremanMove,oremanHurt,startDuskrise,sprite,CLIFF_ROOMS,OREMAN,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','oreman','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadOremanArt();assert(a.OREMAN_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d'),bg=await image('duskrise-4.png');
 const backgrounds=Array(7).fill(bg);
 if(!bg.naturalWidth){Object.defineProperty(bg,'naturalWidth',{value:bg.width});Object.defineProperty(bg,'naturalHeight',{value:bg.height});}
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=240,walk=false){
  const game=a.startDuskrise(cv,a.art,a.sprite,6,{images:backgrounds}),foe=game.oreman,e=foe.actor,g=foe.engine,p=game.hero;
  const ex=walk?(dir===1?130:890):(dir===1?330:710),px=ex+dir*gap;
  Object.assign(e,{x:a.W+ex,y:0,floorY:0,face:dir});
  Object.assign(p,{x:px,y:404,ground:game.room.shelves[0],face:-dir,vx:0,vy:0,hurt:0,ramDown:0});
  Object.assign(g.p,{x:a.W+px,y:0,face:-dir,hp:100});g.options.ai=walk?'live':'idle';
  return {game,g,e,foe,step:()=>game.tick(1/60,{}),paint:()=>game.paint()};
 }
 function practice(dir){
  const g=new a.Glade({start:'arena',practiceEnemy:'oreman',gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false}),e=g.d;
  Object.assign(e,{x:a.W+525,y:0,floorY:0,face:dir});Object.assign(g.p,{x:e.x+dir*240,y:0,floorY:0,face:-dir});
  if(g.t)g.t.hp=0;return {g,e,step:()=>g.tick(),paint:()=>a.paint(c,g)};
 }
 async function draw(s,label){
  s.paint();c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,112,Math.ceil(c.measureText(label).width)+22,29);c.fillStyle='#f4f7db';c.fillText(label,29,126);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,s);const d=a.oremanDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s,label);s.step();
  }return seen;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Oreman | ';
  await play(setup(dir,250),60,label+'Heavy idle | '+side);
  const walk=await play(setup(dir,690,true),82,label+'Crossing-leg walk | '+side);
  assert.equal([...walk].filter(x=>x.startsWith('walk:')).length,12);
  for(const [id,gap,desc] of [['stomp',290,'Mad Stomp / three impacts / debris'],['bash',185,'Two-handed bash / ground waves'],['ore',295,'Ore throw / release'],['ram',143,'Shoulder ram / physical contact']]){
   const s=setup(dir,gap),m=a.startOremanMove(s.g,s.e,id),def=a.OREMAN.moves[id];assert(m);
   const seen=await play(s,def.tell+def.active+def.recover+(id==='stomp'?40:18),label+desc+' | '+side);
   const count=[...seen].filter(x=>x.startsWith(id+':')).length;assert.equal(count,a.OREMAN_ATLAS.manifest.moves[id].frames,id+' '+side);
   if(id!=='stomp')assert(s.game.hero.hp<100,id+' did not connect');
   console.log(side,id,count,'cels; Reina HP',s.game.hero.hp);
  }
  const s=setup(dir,220);
  const armor=await play(s,30,label+'Armored flinch | '+side,(i,{foe})=>{if(i===2)foe.hit(8,-dir);});
  assert([...armor].some(x=>x.startsWith('armor:')));
  const breakage=await play(s,220,label+'Storm armor break / vulnerable knee / recovery | '+side,(i,{foe})=>{if(i===2)foe.hit(22,-dir,true);if(i===76)foe.hit(8,-dir);});
  for(const k of ['armor-break','kneel','hurt','rise'])assert([...breakage].some(x=>x.startsWith(k+':')),k);
  const dead=await play(s,65,label+'Defeat / stone shell collapses | '+side,(i,{foe,e})=>{if(i===2){e.hp=2;foe.hit(8,-dir);}});
  assert.equal(s.e.hp,0);assert.equal([...dead].filter(x=>x.startsWith('defeat:')).length,12);
 }
 // The Summit supports Storm; ice and physical suspension are captured in the
 // existing practice arena as controlled actor-state QA, not new boss powers.
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',s=practice(dir);
  const seen=await play(s,55,'Practice QA | freeze / thaw | '+side,(i,{g,e})=>{if(i===2)e.frozenUntil=g.frame+38;});
  assert.equal([...seen].filter(x=>x.startsWith('frozen:')).length,12);
  const lifted=await play(s,48,'Practice QA | suspended state | '+side,(i,{e})=>{e.manipulated=true;e.y=105+Math.sin(i*.13)*8;});
  assert.equal([...lifted].filter(x=>x.startsWith('lift:')).length,12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
