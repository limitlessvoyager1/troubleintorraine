// Actual Mirkmire gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-constrictor.cjs ../Constrictor-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Constrictor-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Path2D:require('@napi-rs/canvas').Path2D,window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=marsh&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadConstrictorArt,CONSTRICTOR_ART,constrictorDrawing,constrictorPairDrawing,constrictorPairedReady,startSnakeAttack,snakeState,makeSnakeVariant,W,FLOOR,SNAKE_VARIANTS};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','marsh','marshProps','constrictor','normal','magnetic']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='marsh'&&!['0','1','4'].includes(k))continue;
   if(group==='magnetic'&&k!=='weapon')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/normal/')?['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop']:['idle','hurt-torso','stagger','knockdown','getup']).includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadConstrictorArt();assert(a.CONSTRICTOR_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap,up=true,area=1,x=dir===1?420:870,form='normal'){
  const g=new a.Glade({start:'marsh',marshArea:area,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const r=g.ruins,e=a.makeSnakeVariant(g,'constrictor',a.W+x),p=g.p;
  r.snakes=[e];r.plants=[];r.colossi=[];r.platforms=[];r.snakeDrops=[];r.protected=0;g.options.heroHP=false;
  Object.assign(p,{x:e.x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e,{face:dir,y:0,floorY:0});Object.assign(e.snake,{up,state:up?'upright':'approach',canAttack:0});
  return {g,e};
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
   step?.(i,s);const h=s.g.ruins.snakeHold,d=h&&a.constrictorPairedReady(s.g)?a.constrictorPairDrawing(s.g):a.constrictorDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);if(h&&a.constrictorPairedReady(s.g))pairCount++;
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }console.log(label,seen.size,'unique cels',pairCount,'paired frames','HP',s.g.p.hp,'enemy HP',s.e.hp);return seen;
 }

 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Constrictor | ';
  const walk=setup(dir,365,false,0,dir===1?250:880);walk.g.options.ai='live';walk.e.snake.canAttack=10000;
  const seen=await play(walk,100,label+'Slither, rear, idle | '+side);
  assert([...seen].some(k=>k.startsWith('slither:')));assert([...seen].some(k=>k.startsWith('rear:')));
  for(const [id,gap,damage,desc] of [['bite',119,11,'Bite: windup, strike, recover'],['slam',180,17,'Body Slam: coil, impact, recover'],['grab',109,13,'Constrict: capture, squeeze, release']]){
   const s=setup(dir,gap,true,1,dir===1?650:850),m=a.SNAKE_VARIANTS.constrictor.moves[id];
   assert(a.startSnakeAttack(s.g,s.e,id));
   const hit=await play(s,m.tell+m.active+m.recover+(id==='grab'?80:35),label+desc+' | '+side);
   assert(s.g.p.hp<=100-damage,id+' contact');
   if(id==='grab'){assert([...hit].some(k=>k.startsWith('wrap:')));assert.equal(s.g.ruins.snakeHold,null);}
  }
  const miss=setup(dir,109,true,0,dir===1?420:850);assert(a.startSnakeAttack(miss.g,miss.e,'grab'));
  const whiff=await play(miss,110,label+'Constrict: missed grab recovery | '+side,(i,{g,e})=>{if(i===22)g.p.x=e.x+dir*245;});
  assert(![...whiff].some(k=>k.startsWith('wrap:')));assert([...whiff].filter(k=>k.startsWith('grab:')).length>=20);
  const drop=setup(dir,375,true,0,dir===1?250:880);drop.g.options.ai='live';drop.e.snake.canAttack=10000;
  await play(drop,42,label+'Uncoil and slither | '+side);
  const hurt=setup(dir,135,true,0,dir===1?420:850);
  const injured=await play(hurt,42,label+'Raised hit reaction | '+side,(i,{g,e})=>{if(i===8)assert(g.applyDamage(e,8,0,-dir,'Review impact',0,'normal'));});
  assert([...injured].some(k=>k.startsWith('hurt:')));
  const freeze=setup(dir,180,false,0,dir===1?420:850);
  const frozen=await play(freeze,124,label+'Low hit, freeze and thaw | '+side,(i,{g,e})=>{if([3,6,9].includes(i))assert(g.applyDamage(e,2,0,-dir,'Ice wave',0,'ice',0,{snakeLow:true}));});
  assert([...frozen].some(k=>k.startsWith('frozen-low:')));assert([...frozen].some(k=>k.startsWith('thaw:')));
  const death=setup(dir,130,true,0,dir===1?420:850);
  const died=await play(death,48,label+'Defeat and collapse | '+side,(i,{g,e})=>{if(i===8)assert(g.applyDamage(e,999,0,-dir,'Finishing hit',0,'normal'));});
  assert.equal(death.e.hp,0);assert([...died].filter(k=>k.startsWith('defeat:')).length===12);
  // Use the same Ice Stone interaction exercised by the regression fixture.
  const esc=setup(dir,109,true,1,912-dir*109);assert(a.startSnakeAttack(esc.g,esc.e,'grab'));
  await play(esc,125,label+'Ice Stone: break the hold | '+side,(i,{g})=>{if(i>=65)g.input.y=-1;});
  assert.equal(esc.g.currentGem(),'ice');assert.equal(esc.g.ruins.snakeHold,null);assert(esc.e.hp<esc.e.max);
 }
 // A true game-renderer capture of each non-Ice form held. Ice cannot enter a
 // hold normally, and is covered by the actual escape encounter above.
 for(const form of ['fire','storm','magnetic','earth']){
  const s=setup(1,109,true,1,650,form);assert(a.startSnakeAttack(s.g,s.e,'grab'));
  const seen=await play(s,100,'Constrictor | '+form+' form hold | RIGHT');assert([...seen].some(k=>k.startsWith('wrap:')));
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
