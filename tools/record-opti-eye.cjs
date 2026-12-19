// Actual Factory gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-opti-eye.cjs ../Opti-Eye-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Opti-Eye-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=factory&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadOptiEyeArt,OPTI_ATLAS,optiEyeDrawing,startOptiEyeMove,makeOptiEye,W,FLOOR,OPTI_ATTACKS};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','factory','optiEye','normal','clockwork','clockworkHeavy']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadOptiEyeArt();assert(a.OPTI_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=250){
  const g=new a.Glade({start:'factory',gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const r=g.ruins,e=r.optiEyes[0],p=g.p;assert(e);g.d.hp=0;g.extraGuards.forEach(e=>e.hp=0);
  g.ruins.protected=0;g.options.heroHP=false;
  Object.assign(e,{x:a.W+(dir===1?350:770),face:dir,y:118,floorY:0});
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
   step?.(i,s);const d=a.optiEyeDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return seen;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  const idle=setup(dir);await play(idle,60,'Opti-Eye • standby and scanning • '+side);
  const fly=setup(dir,365);fly.g.options.ai='live';fly.e.optiEye.ready=1e5;
  const flight=await play(fly,64,'Opti-Eye • flight / articulated stabilizer • '+side);
  assert([...flight].some(k=>k.startsWith('flight:')));
  for(const [id,gap,label] of [['laser',250,'Red laser: lens opens, charge and discharge'],['amnesia',250,'Amnesia: amber charge and neural beam'],['sweep',220,'Overhead sweep: underside port deploys'],['shield',105,'Shutter block: armor locks'],['repair',360,'Repair: side hatch and diagnostic circuit']]){
   const s=setup(dir,gap);if(id==='repair')s.e.hp=28;
   const d=a.OPTI_ATTACKS[id];assert(a.startOptiEyeMove(s.g,s.e,id));
   const seen=await play(s,d.tell+d.active+d.recover+20,'Opti-Eye • '+label+' • '+side,(i,{g,e})=>{
    if(id==='shield'&&i===15)g.applyDamage(e,8,0,-dir,'Front test',0,'normal');
   });
   const count=[...seen].filter(k=>k.startsWith(id+':')).length;
   assert.equal(count,a.OPTI_ATLAS.manifest.moves[id].frames,id);
   if(['laser','amnesia','sweep'].includes(id))assert(s.g.p.hp<s.g.p.max,id+' failed contact');
   if(id==='repair')assert(s.e.hp>28,'repair must restore health');
   console.log(side,id,count,'cels',s.g.p.hp,'hero HP');
  }
  const hurt=setup(dir,90);const injured=await play(hurt,45,'Opti-Eye • hit reaction • '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,8,0,-dir,'Sword test',0,'normal');});
  assert([...injured].some(k=>k.startsWith('hurt:')));
  const freeze=setup(dir,110);const frozen=await play(freeze,64,'Opti-Eye • frozen shutters • '+side,(i,{g,e})=>{if(i===3)e.frozenUntil=g.frame+40;});
  assert.equal([...frozen].filter(k=>k.startsWith('frozen:')).length,12);
  const dead=setup(dir,100);dead.e.hp=4;const died=await play(dead,55,'Opti-Eye • defeated / power failure • '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,10,0,-dir,'Sword test',0,'normal');});
  assert.equal(dead.e.hp,0);assert.equal([...died].filter(k=>k.startsWith('defeat:')).length,12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
