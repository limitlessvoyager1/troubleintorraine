const fs=require('fs'),path=require('path'),vm=require('vm'),{spawn}=require('child_process'),{once}=require('events'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'mountain-ram-pin-review');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&checkpoint=1'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=35;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMountainRamManifest,RAM_PIN_FORMS,ramPinCel,ramPinVisible,W,FLOOR};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','troll','dwarf','mountainRam',...a.RAM_PIN_FORMS])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 await a.loadMountainRamManifest();
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','dodge','hurt-torso','stagger','knockdown','getup'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;
 const c=createCanvas(1120,630),ctx=c.getContext('2d'),target=path.join(out,'../Mountain-Ram-Pin-Gameplay.mp4');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target],{stdio:['pipe','ignore','pipe']});let fferr='';ff.stderr.on('data',d=>fferr+=d);ff.stdin.on('error',e=>console.error(e));const finished=once(ff,'close');
 const results=[];let frames=0;
 async function draw(g,label,save){
  a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#18242de8';ctx.fillRect(15,578,650,29);ctx.fillStyle='#faf0d5';ctx.fillText(label,25,593);ctx.restore();
  const data=c.toBuffer('image/jpeg',90);if(save)fs.writeFileSync(path.join(out,save+'.jpg'),data);
  if(!ff.stdin.write(data))await once(ff.stdin,'drain');frames++;
 }
 function setup(form,dir){
  const g=new a.Glade({start:'arena',practiceEnemy:'mountainRam',gem:form,gemTime:'unlimited',ai:'idle'});
  for(let i=0;i<45;i++)g.advance();
  const t=g.d,p=g.p;g.t.hp=0;
  Object.assign(t,{x:a.W+475,y:0,floorY:0,vy:0,recoil:0,face:dir,stagger:0,down:0});
  Object.assign(p,{x:t.x+dir*120,y:0,floorY:0,vy:0,recoil:0,face:-dir,hp:p.max,down:0,stagger:0,move:null,transform:null});
  t.ram.last='stomp';t.ram.ready=g.frame+12;g.options.ai='live';return g;
 }
 for(const form of a.RAM_PIN_FORMS)for(const dir of [1,-1]){
  const g=setup(form,dir),t=g.d,p=g.p,side=dir===1?'RIGHT':'LEFT',label=form.toUpperCase()+' | Ram pin facing '+side;
  let hold=null,ended=null,saved=false;const seen=new Set();
  for(let i=0;i<160;i++){
   if(p.ramPin){hold=p.ramPin;seen.add(a.ramPinCel(g,hold));assert(a.ramPinVisible(g));}
   if(hold&&!p.ramPin&&ended===null){ended=g.frame;g.options.ai='idle';}
   if(i%2===0){await draw(g,label,p.ramPin&&a.ramPinCel(g,p.ramPin)===6&&!saved?(saved=true,form+'-'+side):null);}
   if(ended!==null&&g.frame-ended>19)break;
   g.advance();
  }
  assert(hold,form+' did not capture');assert(ended!==null);assert.equal(seen.size,12,form+' missed cels');
  results.push({form,dir,damage:p.max-p.hp,cels:[...seen],duration:ended-hold.start});
  console.log(results.at(-1));
 }
 for(const mode of ['guard','jump','escape']){
  const g=setup('normal',1),t=g.d,p=g.p;let hold=null,ended=null,applied=false,taps=0;
  if(mode==='guard')g.input.guard=true;
  for(let i=0;i<135;i++){
   const m=t.ram.move;
   if(mode==='jump'&&m?.id==='pin'&&g.frame-m.start===16&&!applied){g.actionInput('jump',true);g.actionInput('jump',false);applied=true;}
   if(p.ramPin){hold=p.ramPin;if(mode==='escape'&&hold.releaseAt===null&&g.frame-hold.start>=12&&g.frame-hold.start<32&&(g.frame-hold.start)%4===0){g.actionInput('attack',true);g.actionInput('attack',false);taps++;}}
   if(hold&&!p.ramPin&&ended===null){ended=g.frame;g.options.ai='idle';}
   if(i%2===0)await draw(g,'COUNTER | '+({guard:'Face the ram and guard',jump:'Jump during the warning',escape:'Tap attack four times to escape'}[mode]));
   if(ended!==null&&g.frame-ended>19||mode!=='escape'&&i>72)break;
   g.advance();
  }
  if(mode==='escape'){assert(hold&&ended!==null&&taps===4);assert(ended-hold.start<66);}
  else assert(!hold,mode+' captured');results.push({mode,captured:!!hold,damage:p.max-p.hp,duration:hold?ended-hold.start:null,taps});
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(fferr);
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(results,null,2));console.log('VIDEO',target,frames);
})().catch(e=>{console.error(e);process.exit(1)});
