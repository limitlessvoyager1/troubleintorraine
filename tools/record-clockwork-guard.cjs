// Actual Factory Sentinel Repair Bay gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-clockwork-guard.cjs ../Clockwork-Guard-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Clockwork-Guard-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=factory&checkpoint=14'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadClockworkGuardArt,CLOCKWORK_GUARD_ATLAS,clockworkGuardDrawing,CLOCKWORK_GUARD,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','factory','clockwork','clockworkHeavy','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadClockworkGuardArt();assert(a.CLOCKWORK_GUARD_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=250,walk=false){
  const g=new a.Glade({start:'factory',factoryArea:13,gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.guardAI&&!e.guardAI.heavy);assert.equal(g.ruins.areaInfo.plate,'repair');g.extraGuards=[];g.ruins.optiEyes=[];g.ruins.protected=0;
  const ex=walk?(dir===1?120:980):(dir===1?560:900);
  Object.assign(e,{x:a.W+ex,face:dir,y:0,floorY:0});Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});g.t.ruinsHidden=true;
  return {g,e,p};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,s);const d=a.clockworkGuardDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }return seen;
 }
 const count=(s,name)=>[...s].filter(x=>x.startsWith(name+':')).length;
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Clockwork Guard | ';
  const idle=await play(setup(dir),60,label+'Standby | '+side);assert.equal(count(idle,'idle'),12);
  const walk=setup(dir,720,true);walk.g.options.ai='live';walk.e.guardAI.decision=1e5;
  assert.equal(count(await play(walk,72,label+'Crossing-leg approach | '+side),'walk'),12);
  const back=setup(dir,190);back.e.x=a.W+(dir===1?680:760);back.p.x=back.e.x+dir*190;back.g.options.ai='live';back.e.guardAI.decision=1e5;
  assert.equal(count(await play(back,63,label+'Reverse stepping retreat | '+side),'walk'),12);
  for(const [id,high,gap,desc] of [['saw',false,300,'Ground saw: spool, release and recover'],['laser',false,390,'Eye laser: three optical pulses'],['laser',true,390,'Raised eye laser: aerial aim'],['punch',false,85,'Piston punch: wind-up, strike and retract'],['hop',false,200,'Steam hop: crouch, retreat and landing']]){
   const s=setup(dir,gap);if(id==='hop'&&dir===-1){s.e.x=a.W+790;s.p.x=s.e.x-gap;}assert(s.g.startClockworkAction(s.e,id,high));const cfg=s.e.guardAI.config[id],name=high?'laser-high':id;
   const seen=await play(s,cfg.tell+cfg.active+cfg.recovery+30,label+desc+' | '+side);
   assert.equal(count(seen,name),a.CLOCKWORK_GUARD_ATLAS.manifest.moves[name].frames,name+' '+side);
   if(!high&&['saw','laser','punch'].includes(id))assert(s.p.hp<s.p.max,name+' failed contact');
   console.log(side,name,count(seen,name),'cels; Reina HP',s.p.hp);
  }
  const mix=setup(dir,330);assert(mix.g.startClockworkPattern(mix.e,mix.e.guardAI.config.mix.patterns[0]));
  const combo=await play(mix,100,label+'Jump Trap: saw into high laser | '+side);
  assert(count(combo,'saw')&&count(combo,'laser-high'));
  const hurt=setup(dir,140);const h=await play(hurt,46,label+'Hit reaction | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,12,0,-dir,'Sword impact',0,'normal');});assert.equal(count(h,'hurt'),6);
  const down=setup(dir,145);const fallen=await play(down,130,label+'Launch, grounded recovery and get-up | '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,8,120,-dir,'Knockdown test',170,'normal',0,{earthKnock:true});});
  assert(count(fallen,'fall')&&count(fallen,'down')&&count(fallen,'rise'));
  const freeze=setup(dir,147);const f=await play(freeze,76,label+'Freeze and thaw | '+side,(i,{g,e})=>{if(i===2)g.applyIceFreeze(e,120,{});});assert.equal(count(f,'frozen'),12);
  const lifted=setup(dir,150);const l=await play(lifted,52,label+'Magnetic suspension (state QA) | '+side,(i,{e})=>{e.manipulated=true;e.y=100+Math.sin(i*.12)*9;});assert.equal(count(l,'lift'),12);
  const dead=setup(dir,140);dead.e.hp=3;
  const death=await play(dead,72,label+'Defeat: power failure and collapse | '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,10,0,-dir,'Sword impact',0,'normal');});assert.equal(dead.e.hp,0);assert.equal(count(death,'defeat'),12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
