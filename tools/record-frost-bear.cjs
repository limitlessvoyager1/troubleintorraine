// Focused 60 Hz game simulation/30 fps capture of the real Frostspire renderer.
// Usage: node tools/record-frost-bear.cjs ../Polar-Bear-Animation-Overhaul.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Polar-Bear-Animation-Overhaul.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=frost&frostArea=3'},
 document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=17;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadFrostBearManifest,beginFrostMove,frostCritterArtFrame,frostReinaInPairedSheet,FROST_BEAR,W,FLOOR};',context);
const a=context.api,forms=['normal','fire','ice','storm','magnetic','earth'];
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','frost',...forms]){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='frost'&&!k.startsWith('bear')&&!['3','wall','shelf','chest','door'].includes(k))continue;
   if(forms.includes(group)&&! /^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon)/i.test(k))continue;
   await load(group,k);
  }
 }
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','dodge','hurt-torso','stagger','knockdown','getup'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadFrostBearManifest();
 const c=createCanvas(1120,630),ctx=c.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const finished=once(ff,'close');
 let frames=0;
 async function draw(g,label){
  a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#18242de8';ctx.fillRect(15,578,790,29);ctx.fillStyle='#faf0d5';ctx.fillText(label,25,593);ctx.restore();
  if(!ff.stdin.write(c.toBuffer('image/jpeg',90)))await once(ff.stdin,'drain');frames++;
 }
 function setup(form,dir,gap=125,x=520){
  const g=new a.Glade({start:'frost',frostArea:3,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  g.options.heroHP=false;g.ruins.protected=0;
  const e=g.enemies().find(e=>e.frostBear),p=g.p;
  Object.assign(e,{x:a.W+x,y:g.ruins.h(x),floorY:g.ruins.h(x),face:dir,recoil:0,stagger:0,down:0});
  Object.assign(p,{x:e.x+dir*gap,y:g.ruins.h(x+dir*gap),floorY:g.ruins.h(x+dir*gap),face:-dir,recoil:0,speed:0,vy:0,down:0,stagger:0,move:null,transform:null});
  e.frostBear.state='hostile';e.frostBear.ready=g.frame+10000;
  return {g,e};
 }
 for(const dir of [1,-1])for(const [id,gap,count] of [['swipe',105,105],['double',95,110],['slam',105,120],['charge',300,135],['grab',300,90]]){
  const {g,e}=setup('normal',dir,gap);a.beginFrostMove(e,id,g.frame,dir);
  const label='Polar Bear · '+({swipe:'Heavy swipe',double:'Alternating claw strikes',slam:'Rearing slam',charge:'Charge and skid',grab:'Missed grab'}[id])+' · '+(dir===1?'Right':'Left');
  for(let i=0;i<count;i++){if(i%2===0)await draw(g,label);g.advance();}
 }
 for(const dir of [1,-1]){
  const x=dir===1?a.W-135:135,{g,e}=setup('normal',dir,-260,x);
  a.beginFrostMove(e,'charge',g.frame,dir);
  for(let i=0;i<125;i++){if(i%2===0)await draw(g,'Polar Bear · Wall collision and dazed recovery · '+(dir===1?'Right':'Left'));g.advance();}
 }
 // Let actual AI walk rather than using a procedural translation in the renderer.
 for(const dir of [1,-1]){
  const {g,e}=setup('normal',dir,280);g.options.ai='live';e.frostBear.ready=0;e.frostBear.attacks=1;
  for(let i=0;i<92;i++){if(i%2===0)await draw(g,'Polar Bear · Walking approach · '+(dir===1?'Right':'Left'));g.advance();}
 }
 for(const [index,form] of forms.entries()){
  const dir=index%2===0?1:-1,escape=index%2===1;
  const {g,e}=setup(form,dir);a.beginFrostMove(e,'grab',g.frame,dir);let hold=null,ended=null,seen=new Set();
  for(let i=0;i<280;i++){
   const h=g.ruins.bearHold;
   if(h){hold=h;const cel=a.frostCritterArtFrame(g,e);assert(cel.paired);assert(a.frostReinaInPairedSheet(g));seen.add(cel.frame);
    if(escape&&g.frame-h.at>=28&&g.frame-h.at<28+4*h.need&&(g.frame-h.at-28)%4===0){g.actionInput('attack',true);g.actionInput('attack',false);}
   }
   if(hold&&!h&&ended===null)ended=g.frame;
   if(i%2===0)await draw(g,form.toUpperCase()+' · '+(escape?'Mash to escape':'Four bites, then throw')+' · '+(dir===1?'Right':'Left'));
   if(ended!==null&&g.frame-ended>=25)break;
   g.advance();
  }
  assert(hold&&ended!==null);assert((escape?[16,17,18,19]:[20,21,22,23]).every(n=>seen.has(n)));
  console.log(form,escape?'escape':'throw','cels',Array.from(seen).join(','),'elapsed',ended-hold.at);
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(err);console.log('Recorded',frames,'frames:',out);
})().catch(e=>{console.error(e);process.exit(1);});
