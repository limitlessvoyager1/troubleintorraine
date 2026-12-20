// Actual Sunny Glade gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-glade-moth.cjs ../Glade-Moth-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Glade-Moth-Animation-Overhaul.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadGladeMothArt,GLADE_MOTH_ATLAS,gladeMothDrawing,gladeMothAtlasKey,MOTH,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','moth','gladeCover','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 // NAPI Image has width/height; use the browser-equivalent aliases for
 // the native magma texture renderer in the game.
 for(const group of Object.values(a.art))for(const v of Object.values(group)){
  const im=v?.image;if(im&&!im.naturalWidth)Object.defineProperty(im,'naturalWidth',{value:im.width});
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadGladeMothArt();assert(a.GLADE_MOTH_ATLAS.ready);

 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});
 let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap,id){
  const g=new a.Glade({start:'arena',practiceEnemy:'moth',gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false,arrivalGrace:false});
  const e=g.d,p=g.p,ex=dir===1?400:720,px=ex+dir*gap;
  assert(e.moth);Object.assign(e,{x:a.W+ex,y:37,floorY:0,face:dir});e.moth.decision=Infinity;
  Object.assign(p,{x:a.W+px,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  if(['idle','ground','hurt','stagger','frozen','knockdown','defeat','shock'].includes(id))g.options.ai='idle';
  if(['mist','slam','fade'].includes(id))assert(g.startMothMove(e,id),id);
  if(id==='ground'){e.y=e.flightHeight=0;}
  if(id==='hurt')g.applyDamage(e,8,0,-dir,'Review sword',0,'normal');
  if(id==='stagger'){g.applyDamage(e,8,0,-dir,'Review impact',0,'normal');e.stagger=g.frame+40;e.moth.phase='hit';}
  if(id==='frozen')g.applyIceFreeze(e,74,'review');
  if(id==='knockdown')g.applyDamage(e,8,520,-dir,'Review launch',160,'magnetic');
  if(id==='defeat')g.applyDamage(e,999,0,-dir,'Review finishing hit',0,'normal');
  if(id==='shock'){e.shockStart=g.frame;e.shockUntil=g.frame+40;}
  return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172c20e8';
  c.fillRect(18,104,Math.ceil(c.measureText(label).width)+24,33);c.fillStyle='#e5ffb9';c.fillText(label,30,120);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%100===0)global.gc?.();
 }
 async function play(dir,gap,id,n,label){
  const {g,e}=setup(dir,gap,id),seen=new Set(),facing=new Set(),startHp=g.p.hp;
  assert.equal(e.face,dir);
  for(let i=0;i<n;i++){
   if(id==='frozen'&&i===57)g.shatterIce(0,e,false);
   const d=a.gladeMothDrawing(g,e);seen.add(d.name+':'+d.index);facing.add(e.face);
   if(i%2===0)await draw(g,label);
   g.advance();
  }
  console.log(label,'cels:',seen.size,'sequences:',[...new Set([...seen].map(s=>s.split(':')[0]))].join(','),'facings:',[...facing],'Reina HP:',startHp,'→',g.p.hp);
  assert(seen.size>=5,label);
  if(['mist','slam','fade'].includes(id))assert([...seen].some(k=>k.startsWith(id+':')),id);
  if(id==='mist'||id==='slam')assert(g.p.hp<startHp,id+' must contact Reina');
  if(id==='knockdown')for(const state of ['fall','down','rise'])assert([...seen].some(k=>k.startsWith(state+':')),state);
  if(id==='defeat')assert(e.hp===0&&[...seen].some(k=>k.startsWith('defeat:')),'defeat');
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Glade Moth | ';
  for(const [id,gap,num,desc] of [
   ['idle',225,60,'Hover and wing stroke'],['approach',320,65,'Approach in flight'],['mist',140,126,'Spore Mist and lingering cloud'],['slam',215,82,'Body Slam'],
   ['fade',140,90,'Fade Step: vanish and reappear'],['hurt',160,24,'Hurt recoil'],['stagger',160,50,'Stagger'],
   ['frozen',160,96,'Freeze and thaw'],['shock',180,55,'Electric shock'],['knockdown',175,124,'Fall, grounded and rise'],['ground',200,46,'Grounded loop'],['defeat',175,55,'Defeat']
  ])await play(dir,gap,id,num,label+desc+' | '+side);
 }
 ff.stdin.end();const [statusCode]=await closed;if(statusCode)throw Error(err);console.log('PASS',frames,'frames at 30 FPS',out);
})().catch(e=>{console.error(e);process.exit(1);});
