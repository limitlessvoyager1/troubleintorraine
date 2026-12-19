// Focused 60 Hz game simulation/30 fps capture of the real Frostspire renderer.
// Usage: node tools/record-frost-wolverine.cjs ../Frostspire-Wolverine-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Frostspire-Wolverine-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=frost&frostArea=1'},
 document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=17;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadFrostWolverineManifest,beginFrostMove,frostCritterArtFrame,frostReinaInPairedSheet,FROST_WOLVERINE,W,FLOOR};',context);
const a=context.api,forms=['normal','fire','ice','storm','magnetic','earth'];
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','frost',...forms]){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='frost'&&!k.startsWith('wolverine')&&!['1','wall','shelf','chest','door'].includes(k))continue;
   if(forms.includes(group)&&! /^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','dodge','hurt-torso','stagger','knockdown','getup'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadFrostWolverineManifest();
 const c=createCanvas(1120,630),ctx=c.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const finished=once(ff,'close');
 let frames=0;
 async function draw(g,label){
  a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#18242de8';ctx.fillRect(15,578,790,29);ctx.fillStyle='#faf0d5';ctx.fillText(label,25,593);ctx.restore();
  if(!ff.stdin.write(c.toBuffer('image/jpeg',90)))await once(ff.stdin,'drain');frames++;if(frames%60===0)global.gc?.();
 }
 function setup(form,dir,gap=65,x=520){
  const g=new a.Glade({start:'frost',frostArea:1,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  g.options.heroHP=false;g.ruins.protected=0;
  const e=g.enemies().find(e=>e.frostWolverine),p=g.p;
  Object.assign(e,{x:a.W+x,y:g.ruins.h(x),floorY:g.ruins.h(x),face:dir,recoil:0,stagger:0,down:0});
  Object.assign(p,{x:e.x+dir*gap,y:g.ruins.h(x+dir*gap),floorY:g.ruins.h(x+dir*gap),face:-dir,recoil:0,speed:0,vy:0,down:0,stagger:0,move:null,transform:null});
  g.d=e;g.extraGuards=[];g.extraFrostWolverines=[];e.frostWolverine.burrowed=false;e.frostWolverine.state='stalk';e.frostWolverine.ready=g.frame+10000;
  return {g,e};
 }

 for(const dir of [1,-1]){
  const {g,e}=setup('normal',dir,365);
  g.options.ai='live';e.frostWolverine.ready=0;
  for(let i=0;i<80;i++){if(i%2===0)await draw(g,'Frostspire Wolverine · Prowl and approach · '+(dir===1?'Right':'Left'));g.advance();}
 }
 for(const dir of [1,-1])for(const [id,gap,count,label] of [
  ['erupt',70,72,'Snow mound ambush'],['lunge',195,72,'Lunge slash and retreat'],['rake',80,77,'Three-claw flurry'],
  ['hamstring',90,67,'Hamstring sweep'],['rising',75,70,'Rising claw'],['spring',165,75,'Ledge spring'],['latch',210,47,'Missed leg latch']
 ]){
  const {g,e}=setup('normal',dir,gap);if(id==='rising'){g.p.y+=130;g.p.vy=0;}a.beginFrostMove(e,id,g.frame,dir);
  for(let i=0;i<count;i++){if(i%2===0)await draw(g,'Wolverine · '+label+' · '+(dir===1?'Right':'Left'));g.advance();}
 }
 for(const [index,form] of forms.entries()){
  const dir=index%2===0?1:-1,escape=index%2===1;
  const {g,e}=setup(form,dir);a.beginFrostMove(e,'latch',g.frame,dir);let hold=null,ended=null,seen=new Set();
  for(let i=0;i<160;i++){
   const h=g.ruins.wolverineHold;
   if(h){hold=h;const cel=a.frostCritterArtFrame(g,e);assert(cel.paired);assert(a.frostReinaInPairedSheet(g));seen.add(cel.frame);
    if(escape&&g.frame-h.at>=24&&(g.frame-h.at-24)%3===0){g.actionInput('attack',true);g.actionInput('attack',false);}
   }
   if(hold&&!h&&ended===null)ended=g.frame;
   if(i%2===0)await draw(g,form.toUpperCase()+' · '+(escape?'Mash to escape leg latch':'Four bites, then release')+' · '+(dir===1?'Right':'Left'));
   if(ended!==null&&g.frame-ended>=20)break;
   g.advance();
  }
  assert(hold&&ended!==null);assert([10,11].every(n=>seen.has(n)));
  console.log(form,escape?'escape':'release','cels',Array.from(seen).join(','),'elapsed',ended-hold.at);
 }
 for(const dir of [1,-1]){
  const {g,e}=setup('normal',dir,100);
  for(let i=0;i<105;i++){
   if(i===8)g.applyDamage(e,8,90,-dir,'Reina strike',0,'normal',0,g.p);
   if(i===39)g.applyDamage(e,80,90,-dir,'Reina strike',0,'normal',0,g.p);
   if(i%2===0)await draw(g,'Wolverine · Hurt, collapse and defeat · '+(dir===1?'Right':'Left'));
   g.advance();
  }
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(err);console.log('Recorded',frames,'frames:',out);
})().catch(e=>{console.error(e);process.exit(1);});
