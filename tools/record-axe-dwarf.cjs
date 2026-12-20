// Actual Axe Dwarf practice arena gameplay renderer, simulation at 60 Hz, capture at 30 FPS.
// node --expose-gc tools/record-troll.cjs ../Axe-Dwarf-Current-Build-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Axe-Dwarf-Current-Build-Review.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadAxeDwarfArt,AXE_DWARF_ATLAS,axeDwarfAtlasDrawing,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','dwarf','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadAxeDwarfArt();assert(a.AXE_DWARF_ATLAS.ready);
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-vf','scale=960:540','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;


 function setup(dir,gap=180,mode='idle'){
  const g=new a.Glade({start:'arena',practiceEnemy:'dwarf',factions:true,gem:'normal',gemTime:'unlimited',ai:mode,heroHP:false,trollHP:false});
  const e=g.d,p=g.p;g.t.hp=0;g.extraBeetles=[];g.extraJackets=[];
  const x=dir===1?1580:1960;
  Object.assign(e,{x,face:dir,y:0,floorY:0,next:1e6});
  Object.assign(p,{x:x+dir*gap,y:0,floorY:0,face:-dir,recoil:0,speed:0,vy:0,stagger:0,down:0,move:null,transform:null});
  return {g,e,p};
 }
 async function draw(g,label){
  a.paint(c,g);c.save();c.resetTransform();c.font='bold 18px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#172922ec';c.fillRect(18,132,Math.ceil(c.measureText(label).width)+22,30);c.fillStyle='#f4f7db';c.fillText(label,29,147);c.restore();
  if(!ff.stdin.write(cv.toBuffer('image/jpeg',91)))await once(ff.stdin,'drain');if(++frames%120===0)global.gc?.();
 }
 async function play(s,n,label,step){
  const seen=new Set();for(let i=0;i<n;i++){step?.(i,s);const d=a.axeDwarfAtlasDrawing(s.g,s.e);seen.add(d.name+':'+d.index);
   if(i%2===0)await draw(s.g,label);s.g.tick();}
  return seen;
 }
 const count=(s,k)=>[...s].filter(x=>x.startsWith(k+':')).length;

 for(const dir of [1,-1]){
  const side=dir===1?'RIGHT':'LEFT';
  assert.equal(count(await play(setup(dir,190),60,'Axe Dwarf | Armed idle '+side),'idle'),12);
  const walking=setup(dir,380,'live');assert(count(await play(walking,100,'Axe Dwarf | Armed walk '+side),'walk')>=9);
  for(const [id,gap,label,n] of [['combo',75,'Triple Axe Slash',90],['chop',190,'Leaping Axe Chop',97],['throw',245,'Axe Throw and retrieval',95]]){
   const s=setup(dir,gap);assert(s.g.dwarfMove(id));const seen=await play(s,n,'Axe Dwarf | '+label+' '+side);
   assert(count(seen,id)>=8);console.log(side,id,count(seen,id),'cels',s.g.timeline.filter(q=>q.who==='hero').length,'contacts');
   if(id==='throw')assert(count(seen,'retrieve')>=5);
  }
  const unarmed=setup(dir,340,'live');unarmed.e.hasAxe=false;unarmed.e.reloadAt=unarmed.g.frame+150;
  assert(count(await play(unarmed,95,'Axe Dwarf | Disarmed walk '+side),'unarmedWalk')>=9);
  const hurt=setup(dir,150);assert(count(await play(hurt,48,'Axe Dwarf | Armed hurt and stagger '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,8,30,-dir,'Light hit',0,'normal');if(i===18){e.hurtAt=g.frame;e.stagger=g.frame+22;}}),'hurt'));
  for(const armed of [true,false]){
   const down=setup(dir,150);down.e.hasAxe=armed;down.e.reloadAt=99999;
   const reaction=await play(down,87,'Axe Dwarf | '+(armed?'Armed':'Disarmed')+' fall and rise '+side,(i,{g,e})=>{if(i===2){e.downStart=g.frame;e.fallAt=g.frame;e.down=g.frame+60;e.downDir=-dir;e.fallDir=-dir;e.vy=140;}});
   assert(count(reaction,armed?'fall':'unarmedFall')&&count(reaction,armed?'rise':'unarmedRise'));
   const dead=setup(dir,150);dead.e.hp=1;dead.e.hasAxe=armed;dead.e.reloadAt=99999;
   const defeat=await play(dead,48,'Axe Dwarf | '+(armed?'Armed':'Disarmed')+' defeat '+side,(i,{g,e})=>{if(i===2)g.applyDamage(e,20,0,-dir,'Sword impact',0,'normal');});
   assert.equal(dead.e.hp,0);assert(count(defeat,armed?'defeat':'unarmedDefeat')>=8);
  }
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
