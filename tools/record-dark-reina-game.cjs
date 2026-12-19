// Verify the Dark Reina actor-layer material in the actual game simulation.
// Not a boss encounter: the existing player controller drives the dark actor.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Dark-Reina-Gameplay.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&darkReina=1'},document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=17;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadUnderwaterArt,W,FLOOR,DARK_REINA_FORMS};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','troll','dwarf',...a.DARK_REINA_FORMS.slice(0,6)])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','combo','jump','dodge','shot','power','hurt-torso','stagger','knockdown','getup'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;
 const canvas=createCanvas(1120,630),ctx=canvas.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const finished=once(ff,'close');let n=0;
 async function draw(g,label){
  a.paint(ctx,g);ctx.save();ctx.font='bold 18px sans-serif';ctx.fillStyle='#161023e8';ctx.fillRect(15,578,780,27);ctx.fillStyle='#ffd7e9';ctx.fillText(label,25,598);ctx.restore();
  if(!ff.stdin.write(canvas.toBuffer('image/jpeg',89)))await once(ff.stdin,'drain');n++;
 }
 for(const [index,form] of a.DARK_REINA_FORMS.slice(0,6).entries()){
  const g=new a.Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle',darkReina:true,heroHP:true,trollHP:true});
  const p=g.p,dir=index%2?-1:1;
  p.x=a.W+500;p.face=dir;g.t.x=p.x+dir*245;g.t.y=g.t.floorY=0;g.d.hp=0;
  assert(p.darkReina);for(let i=0;i<180;i++){
   if(i===10)g.input.x=dir;if(i===25)g.input.run=true;
   if(i===39){g.input.x=0;g.input.run=false;g.actionInput('attack',true);g.actionInput('attack',false);}
   if(i===65){g.actionInput('attack',true);g.actionInput('attack',false);}
   if(i===90){g.actionInput('jump',true);g.actionInput('jump',false);}
   if(i===113){g.actionInput('jump',true);g.actionInput('jump',false);}
   if(i===145){g.actionInput('arrow',true);g.actionInput('arrow',false);}
   if(i%2===0)await draw(g,'Dark Reina · '+form.toUpperCase()+' · real player controller');
   g.advance();
  }console.log(form,'actual game rendered');
 }
 await a.loadUnderwaterArt();
 const g=new a.Glade({start:'underwater',gem:'normal',gemTime:'unlimited',ai:'idle',darkReina:true});
 for(let i=0;i<180;i++){
  if(i===5){g.input.x=1;g.input.y=1;}
  if(i===65){g.input.y=0;g.actionInput('attack',true);g.actionInput('attack',false);}
  if(i===110){g.actionInput('dodge',true);g.actionInput('dodge',false);}
  if(i%2===0)await draw(g,'Dark Reina · UNDERWATER · real swim controller');g.advance();
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(err);console.log('Recorded',n,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
