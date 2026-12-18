const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
/* Actual game code and Canvas paint calls, deterministic keyboard input. Run from tools/ with @napi-rs/canvas and ffmpeg installed. */
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[4]||'aqualis-review'),tmp=path.join(out,'frames');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(tmp,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=aqualis&checkpoint=1'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=21;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadAqualisArt,loadUnderwaterArt,AQUALIS_SECTIONS,W,FLOOR};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
async function init(){
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const f of ['normal','storm'])for(const k of Object.keys(a.ASSETS[f]??{}))await load(f,k);
 for(const k of ['idle','weapon'])await load('magnetic',k);
 for(const f of ['gems','stoneFX'])for(const k of Object.keys(a.ASSETS[f]??{}))await load(f,k);
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/')||!src.endsWith('manifest.json')||src.includes('/underwater/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/normal/')||src.includes('/storm/'))&&['idle','walk','run','combo','jump','slash','dodge','hurt-torso','hurt-leg','knockdown','getup','stagger'].includes(k)));return{ok:true,json:async()=>m};};
 await Promise.all([a.loadReinaStage1(),a.loadUnderwaterArt(),a.loadAqualisArt()]);context.fetch=read;
 console.log('Art loaded');
}
function click(g,k){g.actionInput(k,true);g.actionInput(k,false);}
function operate(g,city,index,t,st){
 let x=city.x;g.input.x=1;g.input.y=0;g.input.run=false;g.input.guard=false;const once=(id,condition,fn)=>{if(condition&&!st[id]){st[id]=true;fn();}};
 if(t<18){g.input.x=0;return;}
 switch(index){
  case 0: if(city.airlockStart!==null&&!city.airlockDone)g.input.x=0;break;
  case 1: once('jump1',x>=258,()=>click(g,'jump'));once('jump2',x>=508,()=>click(g,'jump'));once('jump3',x>=765,()=>click(g,'jump'));break;
  case 2: {
   once('board',true,()=>click(g,'unique'));g.input.y=-1;g.input.x=1;
   if(city.craft){const c=city.craft;g.input.x=city.routeChoice?0:1;
    if(x>=500&&x<585&&!st.dock){st.dock=true;st.reboardAt=t+75;click(g,'unique');return;}
    once('hop',x>=560,()=>click(g,'jump'));once('strike1',x>=700,()=>click(g,'attack'));once('strike2',x>=780,()=>click(g,'attack'));
    if(x>820)g.input.y=0;
   }else if(st.reboardAt&&!st.reboarded&&!city.craftRecovery){g.input.x=g.input.y=0;if(t>=st.reboardAt){st.reboarded=true;click(g,'unique');}}else if(city.craftRecovery){g.input.x=1;g.input.y=0;}
   break;
  }
  case 3: if(city.kelpHeld){g.input.x=0;st.hold=(st.hold||0)+1;if(st.hold>=25&&st.hold%12===1)click(g,'attack');}else if(x>565&&x<600)once('jump',true,()=>click(g,'jump'));break;
  case 4: once('board',true,()=>click(g,'unique'));g.input.x=0;g.input.y=0;if(city.craft){once('gap',x>=285,()=>click(g,'jump'));if(x>690)g.input.y=-1;}else if(!city.craftRecovery)g.input.x=1;break;
  case 5: once('tablet',x>=480,()=>click(g,'unique'));if(city.wet&&x>710){g.input.y=-.9;if(x>=920&&city.wet)g.input.x=0;}break;
  case 6: once('drain',x>=175,()=>click(g,'unique'));if(x>210&&!st.wait){st.wait=city.frame+100;}if(st.wait&&city.frame<st.wait)g.input.x=0;once('refill',x>=740,()=>click(g,'unique'));if(city.wet&&x>860)g.input.y=-.85;break;
  case 7: g.input.y=x<420?-.28:x<720?.3:0;break;
  case 8: if(x>440&&x<940&&t%66===0)click(g,'attack');if(city.wet&&x>630&&x<780)g.input.y=.36;break;
  case 9: once('jump',x>=250,()=>click(g,'jump'));once('pool',x>=475,()=>click(g,'unique'));if(city.shorePool){g.input.x=1;g.input.y=x>=570?-1:0;}if(x>=650&&x<760&&t>120){once('branch',true,()=>click(g,'unique'));}break;
  case 10: if(t<80)g.input.x=0;break;
  case 11: once('drain',x>=170,()=>click(g,'unique'));if(x>200&&!st.wait)st.wait=city.frame+100;if(st.wait&&city.frame<st.wait)g.input.x=0;once('fill',x>=750,()=>click(g,'unique'));if(city.wet&&x>890)g.input.y=-.7;break;
  case 12: once('mirror1',x>=205,()=>click(g,'unique'));once('mirror2',x>=560,()=>click(g,'unique'));if(st.mirror2&&t%120===0&&x<850)click(g,'attack');break;
  case 13: if(t<165)g.input.x=0;else once('jump',x>=265,()=>click(g,'jump'));break;
  case 14: if(!city.collected){g.input.y=city.y<455?.47:0;if(x>875)g.input.x=0;if(x>755&&x<840&&t%75===0)click(g,'attack');if(Math.hypot(x-880,city.y-460)<125)once('pearl',true,()=>click(g,'unique'));}else g.input.y=0;break;
 }
}
(async()=>{
 await init();const canvas=createCanvas(1120,630),c=canvas.getContext('2d');const reports=[];
 const start=Number(process.argv[2]??0),end=Number(process.argv[3]??14);
 for(let index=start;index<=end;index++){
  const d=a.AQUALIS_SECTIONS[index],tag=String(index===14?15:index+1).padStart(2,'0')+'-'+d.file,frames=path.join(tmp,tag);fs.mkdirSync(frames,{recursive:true});
  const g=new a.Glade({start:'aqualis',cityArea:index,gem:index===12?'storm':'normal',gemTime:'unlimited',ai:[8,14].includes(index)?'live':'idle',heroHP:[8,14].includes(index),trollHP:false});const city=g.underwaterTest,st={};let n=0,visited=new Set(),max=0,dry=0,wet=0,craft=0,done=false,elapsed=0;
  console.log('Recording',tag);
  for(let t=0;t<1050;t++){
   operate(g,city,index,t,st);g.tick();elapsed=t;max=Math.max(max,city.x);visited.add(city.area);if(city.wet)wet++;else dry++;if(city.craft)craft++;
   if(city.area!==index){done=true;break;}if(city.completed&&index===13){if(st.finish==null)st.finish=t;if(t-st.finish>85){done=true;break;}}
   if(t%3)continue;
   a.paint(c,g);
   fs.writeFileSync(path.join(frames,'frame-'+String(n++).padStart(5,'0')+'.jpg'),canvas.toBuffer('image/jpeg',90));
  }
  // Hold last frame for a short beat so a transition does not cut a section mid-action.
  if(n===0)throw Error('No video frames '+tag);
  const target=path.join(out,tag+'.mp4'),ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','20','-start_number','0','-i',path.join(frames,'frame-%05d.jpg'),'-frames:v',String(n),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target]);
  if(ff.status)throw Error(ff.stderr.toString());
  assert(done,'Checkpoint '+tag+' was not completed');
  const report={index,title:d.name,tag,n,duration:n/20,done,elapsed,max:Math.round(max),wet,dry,craft,events:city.routeLog.map(v=>v.event),end:city.area,pearl:city.collected};reports.push(report);console.log(JSON.stringify(report));fs.writeFileSync(path.join(out,'report-'+start+'-'+end+'.json'),JSON.stringify(reports,null,2));
 }
})().catch(e=>{console.error(e);process.exit(1)});
