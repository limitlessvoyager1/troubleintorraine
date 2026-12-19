// Real game simulation/rendering, not a scripted animation or mock HUD.
// The scripted QA player uses the same moves, resources, guards and damage
// as a human; the opponent makes its own decisions. No HP values are forced.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Dark-Reina-Mind-Duel.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=mind-duel'},document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=9;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,W,MIND_FORMS};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['gems','stoneFX','troll','dwarf',...a.MIND_FORMS])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 // Load every relevant combat sheet; skip slope, willow and idle-rest
 // assets for the flat arena capture, which never selects them.
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','rest','combo','jump','dodge','shot','power','charge','flying','slash','drop','drop-kip','dragon','hyper','spin','hurt-torso','hurt-leg','stagger','knockdown','getup','activate','revert'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const g=new a.Glade({start:'mind-duel',gemTime:'unlimited'}),d=g.mindDuel;
 const forms=['normal','ice','fire','storm','magnetic','earth'];
 const portraitHighlights=process.env.MIND_CAPTURE_PORTRAITS==='1';
 const fromPhase=Math.max(0,Number(process.env.MIND_CAPTURE_FROM_PHASE||1)-1);
 const untilPhase=Math.min(5,Number(process.env.MIND_CAPTURE_UNTIL_PHASE||6)-1);
 let old=-1,guardUntil=0,seen=null,seq=0,next=0,lastTick=-1,n=0;
 function drive(){
  const b=d.boss,p=g.p,q=b.p,f=g.frame,dx=q.x-p.x,dist=Math.abs(dx),dir=Math.sign(dx)||p.face;
  if(lastTick===f&&old===d.phase)return;lastTick=f;
  g.input.x=0;g.input.y=0;g.input.run=false;g.input.guard=false;
  if(!d.live)return;
  if(d.phase!==old){
   old=d.phase;guardUntil=next=0;seen=null;seq=0;
   d.chooseForm(forms[d.phase]);console.log('Phase',old+1,'capture frame',n,'Reina:',g.currentGem(),'Dark:',d.form,'Resolve',Math.ceil(p.hp),'reflection',Math.ceil(q.hp));
  }
  if(p.move){if(p.move.id==='combo'&&f%7===0)g.command('attack');return;}
  if(p.down>f||p.stagger>f||p.frozenUntil>f||p.hp<=0)return;
  if(q.move!==seen&&q.move&&dist<220&&q.move.dir===-dir){seen=q.move;guardUntil=f+19;}
  if(f<guardUntil&&dist<255){g.input.guard=true;p.face=dir;return;}
  if(dist>170){g.input.x=dir;g.input.run=dist>300;if(f>next&&dist>275&&q.move){g.playerMove('shot');next=f+35;}return;}
  p.face=dir;
  if(f>=next){
   const pool=g.currentGem()==='magnetic'?['combo','hyper','shot']:['combo','combo','hyper','charge','dragon'];
   const id=pool[seq++%pool.length];g.playerMove(id);next=f+16;
  }
 }
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+frag_keyframe+empty_moov+default_base_moof',out],{stdio:['pipe','ignore','pipe']});
 let err='';ff.stderr.on('data',b=>err+=b);const end=once(ff,'close');
 let outro=0,holdUntil=0,previousPortrait='',portraitIndex=0;const screenshots=new Set(),portraitTimeline=[];
 for(let i=0;i<12000;i++){
  drive();g.advance();
  if(d.phase>untilPhase)break;
  const portrait=d.portraits.hero+'/'+d.portraits.dark;
  if(portraitHighlights&&portrait!==previousPortrait){
   previousPortrait=portrait;holdUntil=i+(portraitIndex===0?240:132);
   portraitTimeline.push({frame:n,simulationFrame:i,hero:d.portraits.hero,dark:d.portraits.dark});
   console.log('Portrait:',portrait,'simulation frame',i,'capture frame',n);
  }
  if(i%2===0&&d.phase>=fromPhase&&(!portraitHighlights||i<holdUntil)){
   a.paint(c,g);
   if(!ff.stdin.write(canvas.toBuffer('image/jpeg',89)))await once(ff.stdin,'drain');n++;
   if(n%30===0&&global.gc)global.gc();
   if(portraitHighlights&&portraitIndex<portraitTimeline.length){
    portraitIndex=portraitTimeline.length;
    fs.writeFileSync(out.replace(/\.mp4$/,'-portrait-'+portraitIndex+'.jpg'),canvas.toBuffer('image/jpeg',94));
   }
   if(d.live&&d.phaseAge>100&&!screenshots.has(d.phase)){screenshots.add(d.phase);fs.writeFileSync(out.replace(/\.mp4$/,'-phase-'+(d.phase+1)+'.jpg'),canvas.toBuffer('image/jpeg',90));}
  }
  if(d.state==='won'||d.state==='lost'){if(++outro>=180)break;}
 }
 ff.stdin.end();const [status]=await end;if(status)throw Error(err);
 const data={state:d.state,phase:d.phase+1,resolve:g.p.hp,reflection:d.boss.p.hp,frames:n,portraitTimeline,events:d.events,damage:d.damageEvents};
 fs.writeFileSync(out.replace(/\.mp4$/,'-events.json'),JSON.stringify(data,null,2));
 console.log(JSON.stringify({state:data.state,phase:data.phase,resolve:data.resolve,reflection:data.reflection,frames:n}));
 if(untilPhase===5){
  assert.equal(d.state,'won','QA player must finish the actual fight');
  assert.equal(new Set(d.events.filter(e=>e.type==='attack').map(e=>e.form)).size,6,'each Dark Reina form must execute a real attack');
 }
})().catch(e=>{console.error(e);process.exit(1);});
