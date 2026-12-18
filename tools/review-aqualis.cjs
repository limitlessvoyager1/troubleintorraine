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
const {operate}=require('./aqualis-review-input.cjs');
(async()=>{
 await init();const canvas=createCanvas(1120,630),c=canvas.getContext('2d');const reports=[];
 const start=Number(process.argv[2]??0),end=Number(process.argv[3]??14);
 for(let index=start;index<=end;index++){
  const d=a.AQUALIS_SECTIONS[index],tag=String(index===14?15:index+1).padStart(2,'0')+'-'+d.file,frames=path.join(tmp,tag);fs.mkdirSync(frames,{recursive:true});
  const g=new a.Glade({start:'aqualis',cityArea:index,gem:index===12?'storm':'normal',gemTime:'unlimited',ai:[8,14].includes(index)?'live':'idle',heroHP:[8,14].includes(index),trollHP:false});const city=g.underwaterTest;let st={},part=city.part,partStart=0,finish=null;let n=0,visited=new Set(),max=0,dry=0,wet=0,craft=0,done=false,elapsed=0;
  console.log('Recording',tag);
  for(let t=0;t<2700;t++){
   if(city.part!==part){part=city.part;partStart=t;st={};}
   operate(g,city,index,t-partStart,st);g.tick();elapsed=t;max=Math.max(max,city.x);if(city.area===index)visited.add(city.part);if(city.wet)wet++;else dry++;if(city.craft)craft++;
   if(city.area!==index){done=true;break;}if(city.completed&&index===13){if(finish==null)finish=t;if(t-finish>85){done=true;break;}}
   if(t%3)continue;
   a.paint(c,g);
   fs.writeFileSync(path.join(frames,'frame-'+String(n++).padStart(5,'0')+'.jpg'),canvas.toBuffer('image/jpeg',90));
  }
  // Hold last frame for a short beat so a transition does not cut a section mid-action.
  if(n===0)throw Error('No video frames '+tag);
  const target=path.join(out,tag+'.mp4'),ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','20','-start_number','0','-i',path.join(frames,'frame-%05d.jpg'),'-frames:v',String(n),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target]);
  if(ff.status)throw Error(ff.stderr.toString());
  assert(done&&visited.size===2,'Checkpoint '+tag+' did not complete both halves');
  const report={index,title:d.name,tag,n,duration:n/20,done,parts:[...visited],elapsed,max:Math.round(max),wet,dry,craft,events:city.routeLog.map(v=>v.event),end:city.area,pearl:city.collected};reports.push(report);console.log(JSON.stringify(report));fs.writeFileSync(path.join(out,'report-'+start+'-'+end+'.json'),JSON.stringify(reports,null,2));
 }
})().catch(e=>{console.error(e);process.exit(1)});
