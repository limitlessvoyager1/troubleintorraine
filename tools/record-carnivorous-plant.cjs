// Actual Sedgebank Approach gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-carnivorous-plant.cjs ../Carnivorous-Plant-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Carnivorous-Plant-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Path2D:require('@napi-rs/canvas').Path2D,window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=marsh&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadCarnivorousPlantArt,loadCarnivorousPairForm,CARNIVOROUS_PLANT_ART,carnivorousPlantDrawing,carnivorousPlantPair,startMarshPlantMove,makeMarshPlant,W,FLOOR,MARSH_PLANT_MOVES};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','marsh','marshProps','marshPlants','normal','magnetic']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='marsh'&&k!=='0')continue;
   if(group==='magnetic'&&k!=='weapon')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/normal/')?['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop']:['idle','hurt-torso','stagger','knockdown','getup']).includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadCarnivorousPlantArt();assert(a.CARNIVOROUS_PLANT_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;

 function setup(dir,gap=165,form='normal'){
  const g=new a.Glade({start:'marsh',marshArea:0,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const r=g.ruins,e=a.makeMarshPlant(g,'carnivorous',a.W+(dir===1?330:790)),p=g.p;
  r.snakes=[];r.plants=[e];r.colossi=[];r.snakeDrops=[];r.platforms=[];r.protected=0;
  Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e,{face:dir,y:0,floorY:0});assert.equal(g.currentGem(),form);return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%60===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set(),paired=new Set();let count=0;
  for(let i=0;i<n;i++){
   step?.(i,s);const d=a.carnivorousPlantDrawing(s.g,s.e),pair=a.carnivorousPlantPair(s.g);
   seen.add(d.name+':'+d.index);if(pair){paired.add(pair.index);count++;assert.equal(pair.form,s.g.currentGem());}
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }
  console.log(label,[...seen].length,'unique cels',paired.size,'paired cels',count,'hold ticks','Reina HP',s.g.p.hp,'enemy HP',s.e.hp);
  return {seen,paired};
 }
 try{
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Carnivorous Plant | ';
  const idle=setup(dir,250);const i=await play(idle,56,label+'Rooted idle | '+side);
  assert.equal([...i.seen].filter(k=>k.startsWith('idle:')).length,12);
  for(const [id,gap,desc,hp] of [['swipe',129,'Three thorn vine strikes',91],['snap',75,'Jaw windup, snap and recovery',90]]){
   const s=setup(dir,gap);assert(a.startMarshPlantMove(s.g,s.e,id));
   const m=a.MARSH_PLANT_MOVES[id],q=await play(s,m.tell+(id==='swipe'?24:0)+m.active+m.recover+18,label+desc+' | '+side);
   assert.equal([...q.seen].filter(k=>k.startsWith(id+':')).length,a.CARNIVOROUS_PLANT_ART.manifest.moves[id].frames);
   assert.equal(s.g.p.hp,hp);assert(!s.g.p.snakeVenom);
  }
  const snare=setup(dir,194);assert(a.startMarshPlantMove(snare.g,snare.e,'snare'));
  const caught=await play(snare,113,label+'Vine wrap, pull, bite, release | '+side);
  assert.equal(caught.paired.size,12);assert(!snare.g.ruins.plantHold);assert.equal(snare.g.p.hp,86);
  assert.equal([...caught.seen].filter(k=>k.startsWith('snare-release:')).length,12);
  const missed=setup(dir,165);assert(a.startMarshPlantMove(missed.g,missed.e,'snare'));
  const miss=await play(missed,99,label+'Missed snare and recovery | '+side,(i,{g,e})=>{if(i===30)g.p.x=e.x+dir*300;});
  assert(!miss.paired.size);assert.equal([...miss.seen].filter(k=>k.startsWith('snare:')).length,12);assert.equal(missed.g.p.hp,100);
  const hurt=setup(dir,80);const injury=await play(hurt,65,label+'Reina sword strike and plant flinch | '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert(hurt.e.hp<hurt.e.max);assert.equal([...injury.seen].filter(k=>k.startsWith('hurt:')).length,12);
  const dead=setup(dir,80);dead.e.hp=4;
  const defeated=await play(dead,78,label+'Defeat, wilt and collapse | '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert.equal(dead.e.hp,0);assert.equal([...defeated.seen].filter(k=>k.startsWith('defeat:')).length,12);
 }
 const interrupted=setup(1,175);assert(a.startMarshPlantMove(interrupted.g,interrupted.e,'snare'));
 const broken=await play(interrupted,88,'Carnivorous Plant | Damage interrupts vine hold',(i,{g,e})=>{if(i===44)assert(g.applyDamage(e,12,0,1,'Sword',0,'normal'));});
 assert(broken.paired.size>0&&broken.paired.size<12);assert(!interrupted.g.ruins.plantHold);assert.equal(interrupted.g.p.hp,100);
 for(const [i,form] of ['fire','ice','storm','magnetic','earth'].entries()){
  assert(await a.loadCarnivorousPairForm(form));const dir=i%2?1:-1,s=setup(dir,[194,180,222,125,167][i],form);
  assert(a.startMarshPlantMove(s.g,s.e,'snare'));const q=await play(s,113,'Carnivorous Plant | '+form.toUpperCase()+' vine hold and bite | '+(dir===1?'RIGHT':'LEFT'));
  assert.equal(q.paired.size,12);assert(!s.g.ruins.plantHold);assert(!s.g.p.snakeVenom);
 }
 }finally{ff.stdin.end();const [status]=await closed;if(status)throw Error(err);}
 console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
