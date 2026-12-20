// Actual Sunny Glade Volt Beetle gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-volt-beetle.cjs ../Volt-Beetle-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Volt-Beetle-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=arena'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadVoltBeetleArt,VOLT_BEETLE_ATLAS,voltBeetleDrawing,VOLT_BEETLE,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','gladeCover','voltBeetle','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadVoltBeetleArt();assert(a.VOLT_BEETLE_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;

 function setup(dir,gap=180){
  const g=new a.Glade({start:'arena',practiceEnemy:'beetle',gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.beetle);g.t.hp=0;g.extraBeetles=[];
  const x=dir===1?1645:1845;
  Object.assign(e,{x,face:dir,y:0,floorY:0});
  Object.assign(p,{x:x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e.beetle,{lastSeen:g.frame,lastX:p.x,decision:1e6,walkUntil:0});
  return {g,e,p};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,s);const d=a.voltBeetleDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }return seen;
 }
 const count=(s,name)=>[...s].filter(x=>x.startsWith(name+':')).length;
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Volt Beetle | ';
  assert.equal(count(await play(setup(dir),60,label+'Idle / folded elytra | '+side),'idle'),12);
  const walk=setup(dir,190);walk.e.beetle.walkUntil=10000;
  assert.equal(count(await play(walk,57,label+'Alternating tripod gait | '+side),'walk'),12);
  const stream=setup(dir,185);assert(stream.g.startBeetleMove(stream.e,'stream'));
  let shots=0;const fire=stream.g.fireVoltBolt.bind(stream.g);stream.g.fireVoltBolt=(e,i)=>{++shots;fire(e,i);};
  const burst=await play(stream,150,label+'Alternating 8-shot stream and overheat | '+side);
  assert.equal(shots,8);assert.equal(count(burst,'stream'),18);assert.equal(count(burst,'overheat'),12);
  const lash=setup(dir,90);assert(lash.g.startBeetleMove(lash.e,'lash'));
  const strikes=await play(lash,63,label+'Two antenna lashes and retract | '+side);
  assert.equal(count(strikes,'lash'),24);
  console.log(side,'stream',shots,'bolts; lash',count(strikes,'lash'),'cels');
  const fly=setup(dir,210);
  if(dir<0){fly.e.x=2040;fly.p.x=1730;}else{fly.e.x=1695;fly.p.x=1845;}
  fly.e.beetle.lastX=fly.p.x;assert(fly.g.startBeetleMove(fly.e,'flight'));
  const air=await play(fly,210,label+'Wing opening, flight, aerial volley and landing | '+side);
  assert.equal(count(air,'flight'),18);assert.equal(count(air,'land'),12);assert.equal(count(air,'air-stream'),18);
  console.log(side,'flight',count(air,'flight'),'air stream',count(air,'air-stream'),'landing',count(air,'land'));
  const hurt=setup(dir,135);const hit=await play(hurt,36,label+'Hit reaction | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,9,70,-dir,'Sword impact',0,'normal');});assert(count(hit,'hurt')>=4);
  const flip=setup(dir,135);const down=await play(flip,84,label+'Shell break, roll, struggle and rise | '+side,(i,{g,e})=>{if(i===2){for(let j=0;j<4;j++)g.applyDamage(e,1,0,-dir,'Sword impact',0,'normal');}});
  assert(count(down,'flip')&&count(down,'flipped')&&count(down,'rise'));
  const freeze=setup(dir,145);assert.equal(count(await play(freeze,60,label+'Freeze reaction | '+side,(i,{g,e})=>{if(i===2)g.applyIceFreeze(e,90,{});}), 'frozen'),12);
  const lift=setup(dir,140);assert.equal(count(await play(lift,42,label+'Suspended / tucked legs (state QA) | '+side,(i,{e})=>{e.manipulated=true;e.y=100+Math.sin(i*.11)*7;}),'lift'),12);
  const dead=setup(dir,140);dead.e.hp=3;
  const death=await play(dead,54,label+'Defeat and settled shell | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,20,0,-dir,'Sword impact',0,'normal');});assert.equal(dead.e.hp,0);assert.equal(count(death,'defeat'),12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
