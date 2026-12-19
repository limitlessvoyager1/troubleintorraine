// Actual First Frost temple gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-ice-golem.cjs ../Ice-Golem-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Ice-Golem-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=frost&checkpoint=15'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadIceGolemArt,GOLEM_ATLAS,golemDrawing,stance,strikeConstruct,W,FLOOR,SPLASH_IMPACT};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','frost','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='frost'&&!['14','wall','chest','door','shelf','splashReina','construct','heat'].includes(k))continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadIceGolemArt();assert(a.GOLEM_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=250){
  const g=new a.Glade({start:'frost',frostArea:14,gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.golem);
  g.ruins.protected=0;g.options.heroHP=false;g.options.arrivalGrace=false;
  Object.assign(e,{x:a.W+(dir===1?260:860),face:dir,y:0,floorY:0});
  Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%60===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();
  for(let i=0;i<n;i++){
   step?.(i,s);const d=a.golemDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return seen;
 }
 function init(dir,gap,id){
  const s=setup(dir,gap);const {g,e}=s;
  g.options.ai='live';a.stance(e.golem,id);e.golem.target=g.p.x;
  return s;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',name='Ice Golem | ';
  const idle=setup(dir,420);await play(idle,65,name+'Idle | '+side);
  const walking=init(dir,550,'walk');
  const walk=await play(walking,90,name+'Weighted stride | '+side,(i,{e})=>{e.golem.age=0});
  assert([...walk].filter(k=>k.startsWith('walk:')).length>=10);
  for(const [id,gap,n,label] of [['beam',410,125,'Core opening / glacial ray'],['bomb',185,172,'Ice bomb / delayed shatter'],['slide',440,108,'Glacial charge / skid']]){
   const s=init(dir,gap,id);
   const seen=await play(s,n,name+label+' | '+side);
   assert([...seen].filter(k=>k.startsWith(id+':')).length>=14,id);
   console.log(side,id,[...seen].filter(k=>k.startsWith(id+':')).length,'cels',s.g.p.hp,'Reina HP');
  }
  for(const hit of [true,false]){
   const s=init(dir,250,'crash');
   const seen=await play(s,hit?185:267,name+(hit?'Body splash / knockdown / icicle rain':'Missed splash / extended recovery')+' | '+side,(i,{g})=>{
    if(!hit&&i===81){g.p.y=240;g.p.vy=0;}
   });
   assert.equal(s.e.golem.rise,a.SPLASH_IMPACT+(hit?42:117));
   assert([...seen].some(k=>k.startsWith('prone:')));assert([...seen].some(k=>k.startsWith('impact:')));
   console.log(side,'splash',hit,'rise',s.e.golem.rise,'with',seen.size,'drawings');
  }
  const knee=init(dir,220,'beam');knee.e.golem.open=true;
  for(let j=0;j<4;j++)a.strikeConstruct(knee.g,knee.e,3,'normal',{coreHit:true});
  assert.equal(knee.e.golem.mode,'knee');await play(knee,120,name+'Core stagger / knee recovery | '+side);
  const rage=init(dir,250,'walk');a.strikeConstruct(rage.g,rage.e,10,'fire');
  const enraged=await play(rage,60,name+'Enraged roar / red eyes | '+side);
  assert([...enraged].some(k=>k.startsWith('roar:'))&&rage.e.golem.rage>rage.g.frame);
  const absorb=setup(dir,230);absorb.e.hp=300;a.strikeConstruct(absorb.g,absorb.e,22,'ice');
  await play(absorb,35,name+'Ice absorption | '+side);assert.equal(absorb.e.hp,322);
  a.strikeConstruct(absorb.g,absorb.e,22,'normal');await play(absorb,25,name+'Armour impact / flinch | '+side);
  a.strikeConstruct(absorb.g,absorb.e,999,'fire');await play(absorb,55,name+'Defeat / core shuts down | '+side);assert.equal(absorb.e.hp,0);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
