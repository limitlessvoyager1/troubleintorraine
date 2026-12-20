// Actual Sunny Glade Ringo Oni gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-ringo-oni.cjs ../Ringo-Oni-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Ringo-Oni-Animation-Overhaul.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadRingoOniArt,RINGO_ONI_ATLAS,ringoOniDrawing,RINGO_ONI,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','ringo','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadRingoOniArt();assert(a.RINGO_ONI_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;


 function setup(dir,gap=180){
  const g=new a.Glade({start:'arena',practiceEnemy:'ringo',gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.tree);g.t.hp=0;g.extraBeetles=[];g.extraJackets=[];
  const x=dir===1?1580:1960;
  Object.assign(e,{x,face:dir,y:0,floorY:0});
  Object.assign(p,{x:x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e.tree,{decision:1e6,walkUntil:0});
  return {g,e,p};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,s);const ai=s.e.tree;if(!ai.move&&!ai.turn)ai.decision=1e6;
   const d=a.ringoOniDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }return seen;
 }
 const count=(s,name)=>[...s].filter(x=>x.startsWith(name+':')).length;
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Ringo Oni | ';
  assert.equal(count(await play(setup(dir,230),60,label+'Living crown and root stance | '+side),'idle'),12);
  const walk=setup(dir,370);walk.e.tree.walkUntil=1e6;
  assert.equal(count(await play(walk,88,label+'Four-root lumbering walk | '+side),'walk'),12);
  const turn=setup(dir,250);turn.e.face=-dir;
  assert.equal(count(await play(turn,42,label+'Plant roots and turn | '+side),'turn'),12);
  const thrash=setup(dir,82);assert(thrash.g.startRingoAttack(thrash.e,'thrash'));
  const hit=await play(thrash,117,label+'Five-hit Branch Thrash | '+side);
  assert.equal(count(hit,'thrash'),24);
  console.log(side,'thrash',count(hit,'thrash'),'cels',thrash.g.timeline.filter(e=>e.move==='Branch Thrash'&&e.who==='hero').length,'contacts');
  const fruit=setup(dir,340);assert(fruit.g.startRingoAttack(fruit.e,'fruit',{single:true}));fruit.e.tree.move.count=2;
  const volley=await play(fruit,115,label+'Pluck and double Fruit Bomb | '+side);assert.equal(count(volley,'fruit'),14);assert.equal(fruit.e.tree.fruit,6);
  const sap=setup(dir,260);assert(sap.g.startRingoAttack(sap.e,'sap'));
  const spit=await play(sap,132,label+'Sap spit and bomb follow-up | '+side);
  assert.equal(count(spit,'sap'),16);assert(sap.p.ringoStuck||sap.g.timeline.some(e=>e.move==='Fruit Bomb'&&e.who==='hero'));
  const spear=setup(dir,350);assert(spear.g.startRingoAttack(spear.e,'spear'));
  const extend=await play(spear,116,label+'Branch Spear: draw, extend, hold, retract | '+side);
  assert.equal(count(extend,'spear'),40);
  console.log(side,'spear',count(extend,'spear'),'cels',spear.g.timeline.filter(e=>e.move==='Branch Spear').length,'contacts');
  const hurt=setup(dir,150);const reaction=await play(hurt,40,label+'Light hit and heavy stagger | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,8,30,-dir,'Light hit',0,'normal');if(i===17)g.ringoStagger(e,-dir);});assert.equal(count(reaction,'hurt'),6);assert.equal(count(reaction,'stagger'),12);
  const daze=setup(dir,150);const down=await play(daze,82,label+'Upright daze, struggle and recovery | '+side,(i,{g,e})=>{if(i===2)g.dazeRingo(e,-dir);});assert.equal(count(down,'daze'),12);assert(count(down,'dazed')&&count(down,'rise')===12);
  const freeze=setup(dir,150);assert.equal(count(await play(freeze,44,label+'Freeze reaction | '+side,(i,{g,e})=>{if(i===2)g.applyIceFreeze(e,75,{});}), 'frozen'),12);
  const burn=setup(dir,150);assert.equal(count(await play(burn,42,label+'Burning reaction | '+side,(i,{g,e})=>{if(i===2){g.refreshFireBurn(e,120,false);e.tree.burnThrash=true;}}),'burn'),12);
  const dead=setup(dir,150);dead.e.hp=3;
  const death=await play(dead,54,label+'Defeat and dropped healing apples | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,20,0,-dir,'Sword impact',0,'normal');});assert.equal(dead.e.hp,0);assert.equal(count(death,'defeat'),12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
