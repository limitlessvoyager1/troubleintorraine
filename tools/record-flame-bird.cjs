// Actual Volcano gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-flame-bird.cjs ../Flame-Bird-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Flame-Bird-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=volcano&checkpoint=6'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadFlameBirdArt,FLAME_BIRD_ATLAS,flameBirdDrawing,startFlameBirdAttack,flameBirdGround,flameBirdSupport,W,FLOOR,FLAME_BIRD};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','volcano','flameBird','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='volcano'&&k!=='5')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadFlameBirdArt();assert(a.FLAME_BIRD_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=245){
  const g=new a.Glade({start:'volcano',volcanoArea:5,gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
  const r=g.ruins,e=g.d,p=g.p;assert(e.flameBird);r.protected=0;g.options.heroHP=false;
  const birdX=dir===1?90:370,heroX=birdX+dir*gap;
  const y=r.ledgeTop(r.areaInfo.stone[0],heroX);
  const surfaces=r.solids(g).filter(s=>heroX>=s.left&&heroX<=s.right).map(s=>r.ledgeTop(s,heroX));
  const floor=Math.max(0,y,...surfaces);
  Object.assign(e,{x:a.W+birdX,face:dir,y:floor+118,floorY:0});
  e.floorY=a.flameBirdSupport(g,e);e.flameBird.enteredAt=-999;e.flameBird.decision=1e6;
  Object.assign(p,{x:a.W+heroX,y:floor,floorY:floor,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  return {g,e};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';
  c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');
  frames++;
 }
 async function play(s,n,label,step){
  const seen=new Set();
  for(let i=0;i<n;i++){
   step?.(i,s);const d=a.flameBirdDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return seen;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  const idle=setup(dir,235);idle.e.flameBird.plan={range:235,until:1e6,id:'position',attack:null};await play(idle,45,'Flame Bird • hovering and wing beats • '+side);
  const fly=setup(dir,245);fly.e.flameBird.plan={range:415,until:1e6,id:'position',attack:null};
  const flight=await play(fly,50,'Flame Bird • travelling flight / tail counter-motion • '+side);
  assert([...flight].some(k=>k.startsWith('flight:')));
  for(const [id,gap,label] of [['hiyoku',245,'Hiyoku: flame-wing wind-up and release'],['charged',245,'Charged Hiyoku: stronger wing strike'],['haneya',245,'Haneya: three separate feather releases'],['hifuri',245,'Hifuri: beak fire flyover and recovery']]){
   const s=setup(dir,gap),q=a.FLAME_BIRD[id];assert(a.startFlameBirdAttack(s.g,s.e,id));s.e.flameBird.decision=1e6;
   const ticks=id==='hifuri'?170:id==='haneya'?q.tell+q.gap*(q.count-1)+q.recovery+28:q.tell+q.recovery+95,seen=await play(s,ticks,'Flame Bird • '+label+' • '+side);
   const count=[...seen].filter(k=>k.startsWith(id+':')).length;
   assert.equal(count,a.FLAME_BIRD_ATLAS.manifest.moves[id].frames,id);
   console.log(side,id,count,'cels; hero HP',s.g.p.hp);
  }
  const hurt=setup(dir,245);const injured=await play(hurt,36,'Flame Bird • hurt recoil (damage-state QA) • '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,6,30,-dir,'Sword test',0,'normal');});
  assert([...injured].some(k=>k.startsWith('hurt:')));
  const knock=setup(dir,245);const down=await play(knock,122,'Flame Bird • knocked down, lands and rises • '+side,(i,{g,e})=>{if(i===3)a.flameBirdGround(g,e,80,false);});
  assert.equal([...down].filter(k=>k.startsWith('downed:')).length,12);assert([...down].some(k=>k.startsWith('rise:')));
  const freeze=setup(dir,245);const frozen=await play(freeze,180,'Flame Bird • Ice grounding and thaw • '+side,(i,{g,e})=>{if(i===3)a.flameBirdGround(g,e,150,true);});
  assert.equal([...frozen].filter(k=>k.startsWith('frozen:')).length,12);
  const dead=setup(dir,245);dead.e.hp=4;const died=await play(dead,90,'Flame Bird • defeat and fall to the ledge • '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,10,0,-dir,'Sword test',0,'normal');});
  assert.equal(dead.e.hp,0);assert.equal([...died].filter(k=>k.startsWith('defeat:')).length,12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
