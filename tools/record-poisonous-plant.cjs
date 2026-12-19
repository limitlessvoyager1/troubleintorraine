// Actual Mirkmire gameplay renderer. 60 Hz simulation, 30 fps review capture.
// node --expose-gc tools/record-poisonous-plant.cjs ../Poisonous-Plant-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Poisonous-Plant-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=marsh&checkpoint=2'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=562;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadPoisonPlantArt,POISON_PLANT_ART,poisonPlantDrawing,poisonPlantPair,startMarshPlantMove,makeMarshPlant,W,FLOOR,MARSH_PLANT_MOVES};',context);
const a=context.api,forms=['normal','fire','ice','storm','magnetic','earth'];
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','marsh','marshProps','marshPlants',...forms]){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='marsh'&&k!=='1')continue;
   if(forms.includes(group)&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadPoisonPlantArt();assert(a.POISON_PLANT_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap,form='normal',x=dir===1?300:825){
  const g=new a.Glade({start:'marsh',marshArea:1,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const r=g.ruins,e=a.makeMarshPlant(g,'poisonous',a.W+x),p=g.p;
  r.plants=[e];r.snakes=[];r.colossi=[];r.platforms=[];r.snakeDrops=[];r.protected=0;g.options.heroHP=false;
  Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e,{face:dir,y:0,floorY:0});
  assert.equal(g.currentGem(),form);
  return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  if(++frames%60===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set(),pairSeen=new Set();let hold=false;
  for(let i=0;i<n;i++){
   step?.(i,s);const d=a.poisonPlantDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   const pair=a.poisonPlantPair(s.g);if(pair){hold=true;pairSeen.add(pair.index);assert.equal(pair.form,s.g.currentGem());}
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return {seen,pairSeen,hold};
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  const idle=setup(dir,270);const review=await play(idle,56,'Poisonous Plant • rooted idle and moving jaws • '+side);
  assert.equal([...review.seen].filter(k=>k.startsWith('idle:')).length,12);
  for(const [id,gap,label] of [['swipe',129,'Three thorn-vine strikes'],['snap',75,'Toxic snap: jaw closure'],['spew',224,'Poison spew: build-up and mouth spray']]){
   const s=setup(dir,gap),m=a.MARSH_PLANT_MOVES[id];assert(a.startMarshPlantMove(s.g,s.e,id));
   const review=await play(s,m.tell+m.active+(id==='swipe'?24:0)+m.recover+18,'Poisonous Plant • '+label+' • '+side);
   const cels=[...review.seen].filter(k=>k.startsWith(id+':')).length;assert.equal(cels,a.POISON_PLANT_ART.manifest.moves[id].frames);
   assert(s.g.p.hp<100,id+' should connect');console.log(side,id,cels,'cels, hero HP',s.g.p.hp);
  }
  const hurt=setup(dir,80);const injury=await play(hurt,65,'Poisonous Plant • Reina sword hit and flinch • '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert(hurt.e.hp<hurt.e.max);assert.equal([...injury.seen].filter(k=>k.startsWith('hurt:')).length,12);
  const defeat=setup(dir,80);defeat.e.hp=4;
  const dead=await play(defeat,78,'Poisonous Plant • collapse and wither • '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert.equal(defeat.e.hp,0);assert.equal([...dead.seen].filter(k=>k.startsWith('defeat:')).length,12);
 }
 for(const [i,form] of forms.entries()){
  const dir=i%2?1:-1,gap=[194,160,222,125,180,100][i];
  const s=setup(dir,gap,form);assert(a.startMarshPlantMove(s.g,s.e,'snare'));
  const review=await play(s,112,form.toUpperCase()+' • vine wrap, pull, bite and release • '+(dir===1?'RIGHT':'LEFT'));
  assert(review.hold);assert.equal(review.pairSeen.size,12);assert(!s.g.ruins.plantHold);
  assert.equal([...review.seen].filter(k=>k.startsWith('snare-release:')).length,12);console.log(form,'paired cels',review.pairSeen.size,'hero HP',s.g.p.hp);
 }
 const missed=setup(1,165);assert(a.startMarshPlantMove(missed.g,missed.e,'snare'));
 const review=await play(missed,99,'Poisonous Plant • missed snare, recoil and recovery',(i,{g,e})=>{if(i===31)g.p.x=e.x+300;});
 assert(!review.hold);assert.equal([...review.seen].filter(k=>k.startsWith('snare:')).length,12);
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
