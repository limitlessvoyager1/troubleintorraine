// Actual Sunny Glade Yellow Jacket gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-volt-beetle.cjs ../Yellow-Jacket-Current-Build-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Yellow-Jacket-Current-Build-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=arena'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadYellowJacketArt,YELLOW_JACKET_ATLAS,yellowJacketDrawing,YELLOW_JACKET,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','yellowJacket','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadYellowJacketArt();assert(a.YELLOW_JACKET_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;

 function setup(dir,gap=180){
  const g=new a.Glade({start:'arena',practiceEnemy:'jacket',gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
  const e=g.d,p=g.p;assert(e.jacket);g.t.hp=0;g.extraJackets=[];
  const x=dir===1?1645:1845;
  Object.assign(e,{x,face:dir,y:92,floorY:0});
  Object.assign(p,{x:x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  Object.assign(e.jacket,{decision:1e6});
  return {g,e,p};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){
   step?.(i,s);const d=a.yellowJacketDrawing(s.e,s.g.frame);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);s.g.tick();
  }return seen;
 }
 const count=(s,name)=>[...s].filter(x=>x.startsWith(name+':')).length;

 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT',label='Yellow Jacket | ';
  const idle=setup(dir,185);idle.g.options.ai='idle';
  assert.equal(count(await play(idle,72,label+'Hover '+side),'flight'),12);
  const evade=setup(dir,190);evade.e.jacket.dartUntil=evade.g.frame+60;
  assert.equal(count(await play(evade,40,label+'Evasive flight '+side),'evade'),12);
  const strafe=setup(dir,180);assert(strafe.g.startYellowAttack(strafe.e,'strafe'));
  const sting=await play(strafe,62,label+'Strafe Sting '+side);
  assert.equal(count(sting,'strafe'),12);assert.equal(strafe.g.timeline.filter(h=>h.who==='hero'&&h.move==='Strafe Sting').length,1);
  const flurry=setup(dir,72);assert(flurry.g.startYellowAttack(flurry.e,'flurry'));
  const thrust=await play(flurry,66,label+'Five-hit Stinger Flurry '+side);
  assert(count(thrust,'flurry')>=11);assert.equal(flurry.g.timeline.filter(h=>h.who==='hero'&&h.move==='Stinger Flurry').length,5);
  console.log(side,'strafe 1 contact, flurry 5 contacts');
  const drop=setup(dir,160);assert(drop.g.startYellowAttack(drop.e,'drop'));
  const pollen=await play(drop,110,label+'Pollen Drop and sneeze '+side);
  assert.equal(count(pollen,'drop'),12);assert(drop.g.p.sneeze||drop.g.p.sneezeImmuneUntil>drop.g.frame);
  const wall=setup(dir,160);assert(wall.g.startYellowAttack(wall.e,'wall'));
  const cloud=await play(wall,70,label+'Pollen Wall '+side);
  assert.equal(count(cloud,'wall'),12);assert(wall.g.yellowPollen.some(q=>q.kind==='wall'));
  console.log(side,'both pollen clouds emitted');
  const hurt=setup(dir,160);const hit=await play(hurt,40,label+'Impact reaction '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,5,40,-dir,'Sword impact',0,'normal');});
  assert(count(hit,'hurt'));
  const down=setup(dir,160);const fall=await play(down,92,label+'Aerial fall and recovery '+side,(i,{g,e})=>{if(i===2){e.downStart=g.frame;e.fallAt=g.frame;e.down=g.frame+67;e.downDir=-dir;e.fallDir=-dir;e.vy=10;}});
  assert(count(fall,'fall')>=5&&count(fall,'rise')>=5);
  const frost=setup(dir,160);const frozen=await play(frost,76,label+'Ice freeze, fall and thaw '+side,(i,{g,e})=>{if(i===2)g.applyIceFreeze(e,100,{});if(i===48)g.shatterIce(0,e);});
  assert(count(frozen,'hurt')&&count(frozen,'rise'));
  const dead=setup(dir,160);dead.e.hp=3;const death=await play(dead,52,label+'Defeat '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,20,0,-dir,'Sword impact',0,'normal');});
  assert.equal(dead.e.hp,0);assert(count(death,'defeat')>=8);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
