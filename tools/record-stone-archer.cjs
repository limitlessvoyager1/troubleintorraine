// Actual Courtyard gameplay renderer, simulation and capture at 60 Hz.
// node --expose-gc tools/record-stone-archer.cjs ../Courtyard-Stone-Archer-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Courtyard-Stone-Archer-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=ruins-test'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadCourtyardArcherArt,COURTYARD_ARCHER_ATLAS,courtyardArcherDrawing,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','ruins','ruinsProps','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge|crouch)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop','crouch'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadCourtyardArcherArt();assert(a.COURTYARD_ARCHER_ATLAS.ready);

 const cv=createCanvas(1120,630),c=cv.getContext('2d'),output=createCanvas(960,540),o=output.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(){
  const g=new a.Glade({start:'ruins-test',ruinsArea:11,ai:'idle',gem:'normal',gemTime:'unlimited'});
  // Isolate the original courtyard traps so enemy attacks cannot obscure the
  // demonstration. No trap, health, projectile or damage state is mocked.
  g.t.hp=0;g.d.hp=0;g.extraJackets=[];g.ruins.guardians=[];g.ruins.spirits=[];g.ruins.snakes=[];
  g.ruins.wave=1;g.ruins.protected=0;return g;
 }
 function place(g,x){Object.assign(g.p,{x:a.W+x,y:0,floorY:0,vy:0,recoil:0});}
 async function capture(g,label,trap=null){
  a.paint(c,g);o.resetTransform();o.clearRect(0,0,960,540);
  if(!trap)o.drawImage(cv,0,0,960,540);
  else{
   // 2x crop of the SAME gameplay frame for inspection; no separate sprite
   // renderer and no animation timing manipulation.
   const sx=Math.max(0,Math.min(560,(trap.from+trap.x)/2-280));
   o.drawImage(cv,sx,220,560,315,0,0,960,540);
  }
  o.font='bold 20px sans-serif';o.fillStyle='#12231ef2';o.fillRect(0,0,960,44);o.fillStyle='#fff8df';o.textBaseline='middle';o.fillText(label,16,22);
  if(trap){
   o.fillStyle='#14241ded';o.fillRect(0,501,960,39);o.fillStyle='#fff4d6';o.font='16px sans-serif';
   const d=a.courtyardArcherDrawing(g,trap),age=g.frame-trap.start-trap.delay;
   o.fillText('Actual gameplay · 2× crop   |   '+d.name+' '+(d.index+1)+'/12   |   Reina HP '+g.p.hp+'%'+(Number.isFinite(age)&&age>=0&&age<36?'   |   Volley tick '+age:''),16,521);
  }
  if(!ff.stdin.write(output.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 const wide=setup();place(wide,555);
 for(let i=0;i<96;i++){await capture(wide,'Courtyard Stone Archer — original arena and both sentinels');wide.tick();}
 for(const dir of [1,-1])for(const crouch of [false,true]){
  const g=setup(),trap=g.ruins.jobs.find(t=>t.dir===dir),seen={},births=[];
  place(g,555);g.p.face=-dir;
  const label=(dir===1?'Facing right':'Facing left')+' — '+(crouch?'Hold Down: dodge both arrows':'Standing: two-arrow volley and hit reaction');
  for(let i=0;i<138;i++){
   if(i===33){place(g,trap.x);g.input.y=crouch?1:0;}
   const d=a.courtyardArcherDrawing(g,trap);(seen[d.name]??=new Set()).add(d.index);
   for(const arrow of g.ruins.arrows.filter(a=>a.born===g.frame&&a.trap===trap))births.push(g.frame-trap.start);
   await capture(g,label,trap);g.tick();
  }
  assert.deepEqual(births,[18,32]);assert.equal(g.p.hp,crouch?100:96);
  for(const name of ['draw','volley','recover'])assert.equal(seen[name].size,12);
  console.log(dir,crouch?'crouch':'standing','births',births,'HP',g.p.hp);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
