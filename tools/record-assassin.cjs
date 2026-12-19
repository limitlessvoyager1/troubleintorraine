// Actual Factory gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-opti-eye.cjs ../A-Type-900-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'A-Type-900-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=factory&checkpoint=8'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadAssassinArt,ASSASSIN_ATLAS,assassinDrawing,startAssassinAttack,assassinSetMode,makeFactoryAssassin,W,FLOOR,ASSASSIN_MOVES};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','factory','assassin','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadAssassinArt();assert(a.ASSASSIN_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 function setup(dir,gap=250){
  const g=new a.Glade({start:'factory',factoryArea:7,gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.assassin);
  g.ruins.protected=0;g.options.heroHP=false;
  Object.assign(e,{x:a.W+(dir===1?220:900),face:dir,y:0,floorY:0});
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
   step?.(i,s);const d=a.assassinDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);
   s.g.tick();
  }return seen;
 }
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  const idle=setup(dir);await play(idle,60,'A-Type-900 | standby / white reactor | '+side);
  const adapt=setup(dir,250);
  const yellow=await play(adapt,36,'A-Type-900 | physical immunity / yellow reactor | '+side,(i,{g,e})=>{if(i===2)a.assassinSetMode(g,e,'physical');});
  assert.equal([...yellow].filter(k=>k.startsWith('adapt:')).length,12);
  const red=await play(adapt,36,'A-Type-900 | elemental immunity / red reactor | '+side,(i,{g,e})=>{if(i===2)a.assassinSetMode(g,e,'elemental');});
  assert.equal([...red].filter(k=>k.startsWith('adapt:')).length,12);
  const walk=setup(dir,650);walk.g.options.ai='live';walk.e.assassin.next=0;
  const walked=await play(walk,50,'A-Type-900 | articulated stride | '+side);
  assert([...walked].some(k=>k.startsWith('walk:')));
  const gaps={dash:215,thrust:110,spin:100,spray:340,shotgun:156,fireball:285,icebeam:340,taser:280,magnet:320,punch:380};
  for(const [id,def] of Object.entries(a.ASSASSIN_MOVES)){
   const s=setup(dir,gaps[id]);
   if(def.element)a.assassinSetMode(s.g,s.e,'elemental');
   else if(dir<0)a.assassinSetMode(s.g,s.e,'physical');
   const m=a.startAssassinAttack(s.g,s.e,id);assert(m);
   const mode=def.element?'RED':dir<0?'YELLOW':'WHITE';
   const seen=await play(s,m.tell+m.active+m.recover+22,'A-Type-900 | '+def.label+' | '+mode+' | '+side);
   const count=[...seen].filter(k=>k.startsWith(id+':')).length;
   assert.equal(count,a.ASSASSIN_ATLAS.manifest.moves[id].frames,id+' '+side);
   assert(s.g.p.hp<s.g.p.max,id+' '+side+' failed contact');
   console.log(side,id,count,'cels',s.g.p.hp,'hero HP');
  }
  const injured=setup(dir,150);a.assassinSetMode(injured.g,injured.e,'elemental');
  const hurt=await play(injured,52,'A-Type-900 | damage / stagger | '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,12,70,-dir,'Normal sword',0,'normal');});
  assert([...hurt].some(k=>k.startsWith('hurt:')));
  const down=setup(dir,150);const knock=await play(down,76,'A-Type-900 | knockdown and reassembly | '+side,(i,{g,e})=>{if(i===3)e.down=g.frame+40;});
  assert([...knock].some(k=>k.startsWith('down:'))&&[...knock].some(k=>k.startsWith('getup:')));
  const frozen=setup(dir,150);a.assassinSetMode(frozen.g,frozen.e,'physical');
  const frost=await play(frozen,64,'A-Type-900 | ice lock / thaw | '+side,(i,{g,e})=>{if(i===3)g.applyIceFreeze(e,40,{});});
  assert([...frost].some(k=>k.startsWith('frozen:')));
  const dead=setup(dir,150);dead.e.hp=4;
  const died=await play(dead,46,'A-Type-900 | reactor shutdown / collapse | '+side,(i,{g,e})=>{if(i===3)g.applyDamage(e,10,0,-dir,'Finisher',0,'normal');});
  assert.equal(dead.e.hp,0);assert.equal([...died].filter(k=>k.startsWith('defeat:')).length,12);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
