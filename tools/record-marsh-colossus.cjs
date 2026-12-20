// Actual Mirkmire gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-marsh-colossus.cjs ../Marsh-Colossus-Animation-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Marsh-Colossus-Animation-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Path2D:require('@napi-rs/canvas').Path2D,window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=marsh&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMarshColossusArt,loadColossusPairForm,COLOSSUS_ART,colossusArtDrawing,colossusPairDrawing,colossusPairedArtReady,startColossusAttack,colossusState,makeMarshColossus,colossusHidden,freezeMarshWater,marshWaterAt,W,FLOOR,COLOSSUS};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','marsh','marshProps','crocodile','normal','magnetic']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='marsh'&&!['0','6'].includes(k))continue;
   if(group==='magnetic'&&k!=='weapon')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/normal/')?['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop']:['idle','hurt-torso','stagger','knockdown','getup']).includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadMarshColossusArt();assert(a.COLOSSUS_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=230,hidden=false,form='normal',difficulty='normal'){
  const g=new a.Glade({start:'marsh',marshArea:6,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false,marshDifficulty:difficulty});
  const r=g.ruins,e=a.makeMarshColossus(g,a.W+(dir===1?475:650),hidden),p=g.p;
  r.snakes=[];r.plants=[];r.colossi=[e];r.snakeDrops=[];r.protected=0;g.options.heroHP=false;
  Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e,{face:dir,y:0,floorY:0});return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%60===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();let pairCount=0;
  for(let i=0;i<n;i++){
   step?.(i,s);const pair=a.colossusPairedArtReady(s.g,s.e),d=pair?a.colossusPairDrawing(s.g,s.e):a.colossusArtDrawing(s.g,s.e);
   seen.add(d.name+':'+d.index);if(pair)pairCount++;
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }
  console.log(label,seen.size,'unique cels',pairCount,'paired frames','Reina HP',s.g.p.hp,'enemy HP',s.e.hp,'state',s.e.croc.state);return seen;
 }
 try{
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Marsh Colossus | ';
  const walk=setup(dir,340);walk.g.options.ai='live';walk.e.croc.next=99999;
  await play(walk,75,label+'Stalk and planted stride | '+side);
  for(const [id,damage,desc] of [['ambush',18,'Ambush: hidden wake, lunge, recovery'],['bite',14,'Bite: anticipation and jaw snap'],['tail',12,'Tail whip: back swing and sweep'],['charge',12,'Charge: crouch, rush, recover']]){
   const s=setup(dir,230,id==='ambush');if(id==='tail')s.e.face=-dir;
   assert(a.startColossusAttack(s.g,s.e,id),id);
   const m=a.COLOSSUS.attacks[id],seen=await play(s,m.tell+m.active+m.recover+45,label+desc+' | '+side);
   assert(s.g.p.hp<=100-damage,id+' hit');assert([...seen].some(k=>k.startsWith(id+':')));
  }
  const pin=setup(dir);assert(a.startColossusAttack(pin.g,pin.e,'maul'));
  const caught=await play(pin,140,label+'Maul: pin, two bites, mash escape | '+side,(i,{g})=>{
   const h=g.ruins.crocHold;if(h?.mode==='pin'&&g.frame-h.at>=24&&h.presses<20)for(let j=0;j<20;j++)g.actionInput('attack',true);
  });
  assert(pin.g.p.hp<=84&&pin.g.p.hp>=80);assert(!pin.g.ruins.crocHold);assert([...caught].some(k=>k.startsWith('pin:')));assert([...caught].some(k=>k.startsWith('pin-break:')));
  const flipped=setup(dir);assert(a.startColossusAttack(flipped.g,flipped.e,'maul'));
  await play(flipped,122,label+'Maul interruption: exposed belly, flip and rise | '+side,(i,{g,e})=>{
   if(i===10)assert(g.applyDamage(e,32,750,dir,'Belly hit',100,'normal'));
  });
  assert.equal(flipped.e.hp,522);
  const roll=setup(dir);roll.g.frame=300;roll.g.p.hp=49;assert(a.startColossusAttack(roll.g,roll.e,'roll'));
  const escape=await play(roll,112,label+'Death Roll: timed dodge escape | '+side,(i,{g})=>{const h=g.ruins.crocHold;if(h?.mode==='roll'&&g.frame-h.at===28)g.actionInput('dodge',true);});
  assert(roll.g.p.hp<=24&&roll.g.p.hp>=20);assert(!roll.g.ruins.crocHold);assert([...escape].some(k=>k.startsWith('death-roll:')));
  const fatal=setup(dir);fatal.g.frame=300;fatal.g.p.hp=49;assert(a.startColossusAttack(fatal.g,fatal.e,'roll'));
  const rolled=await play(fatal,155,label+'Death Roll: missed dodge, full rotation | '+side);
  assert([...rolled].filter(k=>k.startsWith('death-roll:')).length>=18);assert(!fatal.g.ruins.crocHold);
  const freeze=setup(dir,330);await play(freeze,158,label+'Freeze, thaw and recoil | '+side,(i,{g,e})=>{if(i===5)a.freezeMarshWater(g,a.marshWaterAt(g,e.x));if(i===140)g.applyDamage(e,5,0,dir,'Sword hit',0,'normal');});
  const rage=setup(dir,330);rage.e.hp=160;await play(rage,54,label+'Rage roar | '+side);
  const defeat=setup(dir,330);await play(defeat,80,label+'Defeat and sinking | '+side,(i,{g,e})=>{if(i===5)g.applyDamage(e,1000,0,dir,'Finishing hit',0,'normal');});assert.equal(defeat.e.hp,0);
 }
 // Showing each form's distinct paired Maul art; Earth resists actual fatal roll.
 for(const form of ['fire','ice','storm','magnetic','earth']){
  assert(await a.loadColossusPairForm(form));const s=setup(1,230,false,form);assert(a.startColossusAttack(s.g,s.e,'maul'));
  const seen=await play(s,82,'Marsh Colossus | Maul pin: '+form+' form | RIGHT');
  assert([...seen].some(k=>k.startsWith('pin:')),form);
 }
 }finally{ff.stdin.end();const [status]=await closed;if(status)throw Error(err);}
 console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
