// Actual Mirkmire gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-spitter.cjs ../Poison-Spitter-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Poison-Spitter-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=marsh&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadSpitterArt,SPITTER_ART,spitterDrawing,startSnakeAttack,snakeState,makeSnakeVariant,W,FLOOR,SNAKE_VARIANTS};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','marsh','marshProps','spitter','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='marsh'&&!['0','4'].includes(k))continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadSpitterArt();assert(a.SPITTER_ART.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap,up=true,area=4,x=dir===1?420:900){
  const g=new a.Glade({start:'marsh',marshArea:area,gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const r=g.ruins,e=a.makeSnakeVariant(g,'spitter',a.W+x),p=g.p;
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
  const seen=new Set();
  for(let i=0;i<n;i++){
   step?.(i,s);const d=a.spitterDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return seen;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  const s=setup(dir,500,false,0,dir===1?195:920);s.g.options.ai='live';s.e.snake.canAttack=10000;
  const walk=await play(s,105,'Poison Spitter • slither, rear, coil • '+side);
  assert([...walk].filter(k=>k.startsWith('slither:')).length>=10);assert([...walk].filter(k=>k.startsWith('rear:')).length>=10);
  for(const [id,gap,label,tail] of [['bite',92,'Bite: windup and jaw closure',25],['whip',127,'Tail whip: coil and sweeping strike',25],['spit',249,'Poison spit: open jaws, venom projectile',50]]){
   const s=setup(dir,gap);const m=a.SNAKE_VARIANTS.spitter.moves[id];assert(a.startSnakeAttack(s.g,s.e,id));
   const seen=await play(s,m.tell+m.active+m.recover+tail,'Poison Spitter • '+label+' • '+side);
   const cels=[...seen].filter(k=>k.startsWith(id+':')).length;
   assert.equal(cels,12);assert(s.g.p.hp<100,id+' should connect');
   console.log(side,id,cels,'cels, hero HP',s.g.p.hp);
  }
  const retreat=setup(dir,485,true,0,dir===1?200:915);retreat.g.options.ai='live';retreat.e.snake.canAttack=10000;
  const drop=await play(retreat,54,'Poison Spitter • uncoil and return to slithering • '+side);
  assert.equal([...drop].filter(k=>k.startsWith('drop:')).length,12);
  const hurt=setup(dir,86,true,0,dir===1?850:170);
  const injured=await play(hurt,65,'Poison Spitter • Reina attack and recoil • '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert(hurt.e.hp<hurt.e.max);assert([...injured].filter(k=>k.startsWith('hurt:')).length>=10);
  const defeat=setup(dir,86,true,0,dir===1?850:170);defeat.e.hp=4;
  const died=await play(defeat,65,'Poison Spitter • defeat and collapse • '+side,(i,{g})=>{if(i===8)assert(g.playerMove('combo'));});
  assert.equal(defeat.e.hp,0);assert.equal([...died].filter(k=>k.startsWith('defeat:')).length,12);
  const chilled=setup(dir,180,false,0,dir===1?300:850);
  const freeze=await play(chilled,114,'Poison Spitter • Ice freeze and thaw (damage-state QA) • '+side,(i,{g,e})=>{
   if(i===3||i===6||i===9)assert(g.applyDamage(e,2,0,-dir,'Ice wave',0,'ice',0,{snakeLow:true}));
  });
  assert.equal([...freeze].filter(k=>k.startsWith('frozen:')).length,12);assert([...freeze].some(k=>k.startsWith('hurt-low:')));

 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
