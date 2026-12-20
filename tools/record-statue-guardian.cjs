// Actual Statue Guardian gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-statue-guardian.cjs ../Statue-Guardian-Current-Build-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Statue-Guardian-Current-Build-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=ruins-test'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadStatueGuardianArt,STATUE_GUARDIAN_ATLAS,statueGuardianDrawing,STATUE_GUARDIAN,awakeGuardian,startGuardianAttack,guardianTravel,guardianPreset,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','ruins','ruinsProps','statueGuardian','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadStatueGuardianArt();assert(a.STATUE_GUARDIAN_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;

 function setup(dir,gap=112,{dormant=false,hard=false}={}){
  const g=new a.Glade({start:'ruins-test',ruinsArea:0,guardianPractice:'single',guardianDifficulty:hard?'hard':'normal',gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  const e=g.ruins.guardians[0],p=g.p,s=e.guardian;assert(s);g.t.hp=0;g.d.hp=0;
  // This is the real Ruins practice room. Keep the original floor surface.
  Object.assign(e,{face:dir});
  Object.assign(p,{x:e.x+dir*gap,y:e.y,floorY:e.floorY,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  if(!dormant){assert(a.awakeGuardian(g,e));for(let i=0;i<=a.STATUE_GUARDIAN.awake;i++)g.tick();}
  s.next=1e6;return {g,e,p,s};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(q,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,q);const d=a.statueGuardianDrawing(q.g,q.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(q.g,label);q.g.tick();
  }return seen;
 }
 const count=(s,name)=>[...s].filter(x=>x.startsWith(name+':')).length;
 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Statue Guardian | ';
  const wake=setup(dir,165,{dormant:true});assert.equal(count(await play(wake,70,label+'Awakening '+side,(i,{g,e})=>{if(i===8)assert(a.awakeGuardian(g,e));}),'awaken'),12);
  const idle=setup(dir,170);assert.equal(count(await play(idle,84,label+'Armed idle '+side),'idle'),12);
  const walk=setup(dir,210);walk.g.options.ai='live';walk.s.walk=true;
  const stride=await play(walk,115,label+'Walk '+side,(i,{g,e,p})=>{p.x=e.x+dir*210;});
  console.log(side,'walk cels',count(stride,'walk'));assert(count(stride,'walk')>=10);
  const turn=setup(dir,160);turn.g.options.ai='live';turn.p.x=turn.e.x-dir*160;
  const turning=await play(turn,76,label+'Turn toward opponent '+side);
  assert(count(turning,'turn')===12&&turn.e.face===-dir);

  for(const [id,gap,title] of [['slash',112,'Three-hit sword combo (Hard)'],['thrust',250,'Sword thrust'],['shield',105,'Shield bash'],['ground',130,'Ground bash'],['stomp',108,'Sword removed: stomp']]){
   const q=setup(dir,gap,{hard:id==='slash'});if(id==='stomp')q.s.sword=false;
   assert(a.startGuardianAttack(q.g,q.e,id),id);const m=q.s.move;
   const seen=await play(q,m.end-q.g.frame+18,label+title+' '+side);
   assert(count(seen,id)>=10,id);
   if(id==='slash'){assert(count(seen,'slashDown')>=10);assert(count(seen,'slashUp')>=10);}
   console.log(side,id,'cels',count(seen,id),'contacts',q.g.timeline.filter(x=>x.who==='hero').length);
  }
  const guard=setup(dir,115);await play(guard,108,label+'Guard break '+side,(i,{g,e})=>{if(i===4)for(let j=0;j<4;j++)g.applyDamage(e,12,410,-dir,'Heavy slash',0,'normal');});assert(guard.s.broken===0||guard.s.broken<guard.g.frame);
  const kneel=setup(dir,115);const down=await play(kneel,169,label+'Storm kneel and recovery '+side,(i,{g,e})=>{if(i===4)for(let j=0;j<4;j++)g.applyDamage(e,20,0,-dir,'Storm combo',0,'storm');});
  assert(count(down,'kneel')===12&&count(down,'rise')===12);
  const hurt=setup(dir,150);await play(hurt,80,label+'Rear impact and thermal shock '+side,(i,{g,e})=>{if(i===4)g.applyDamage(e,15,0,dir,'Sword',0,'normal');if(i===20){g.applyDamage(e,10,0,-dir,'Fire slash',0,'fire');g.applyDamage(e,10,0,-dir,'Ice slash',0,'ice');}});
  const gear=setup(dir,125);await play(gear,72,label+'Equipment variants (staged) '+side,(i,{s})=>{if(i===24)s.shield=false;if(i===48)s.sword=false;});
  const die=setup(dir,150);const death=await play(die,79,label+'Defeat and rubble '+side,(i,{g,e})=>{if(i===4){e.hp=3;g.applyDamage(e,20,0,dir,'Sword impact',0,'normal');}});assert(count(death,'defeat')===12&&die.s.dropped);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
