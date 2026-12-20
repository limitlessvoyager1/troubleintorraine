// Real game simulation/rendering, not a scripted animation or mock HUD.
// The scripted QA player uses the same moves, resources, guards and damage
// as a human; the opponent makes its own decisions. No HP values are forced.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Dark-Reina-Mind-Duel.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={gc:()=>global.gc?.(),Path2D:require('@napi-rs/canvas').Path2D,window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=mind-duel'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=9;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
// These are the real game atlas loaders. Decode one form at a time in the
// headless recorder to avoid holding all large PNGs in memory concurrently.
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'))
 .replace('await Promise.all(REINA_STAGE1_FORMS.map(async form=>{','for(const form of REINA_STAGE1_FORMS){')
 .replace(' }));\n}\n// Only pre-atlas','  gc();\n }\n}\n// Only pre-atlas');
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,W,MIND_FORMS,reinaTransformKey};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['gems','stoneFX','troll','dwarf',...a.MIND_FORMS])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 // Load every relevant combat sheet; skip slope, willow and idle-rest
 // assets for the flat arena capture, which never selects them.
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['idle','walk','run','rest','combo','jump','dodge','shot','power','charge','flying','slash','drop','drop-kip','dragon','hyper','spin','hurt-torso','hurt-leg','stagger','knockdown','getup','activate','revert'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;global.gc?.();console.log('Atlas load complete');
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const g=new a.Glade({start:'mind-duel',gemTime:'unlimited'}),d=g.mindDuel;
 const drive=require('./drive-dark-reina-review.cjs')(g);
 const portraitHighlights=process.env.MIND_CAPTURE_PORTRAITS==='1';
 const fromPhase=Math.max(0,Number(process.env.MIND_CAPTURE_FROM_PHASE||1)-1);
 const untilPhase=Math.min(5,Number(process.env.MIND_CAPTURE_UNTIL_PHASE||6)-1);
 const startFrame=Math.max(0,Number(process.env.MIND_CAPTURE_FROM_FRAME||0));
 const maxFrames=Math.max(1,Number(process.env.MIND_CAPTURE_MAX_FRAMES||Infinity));
 let n=0;
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+frag_keyframe+empty_moov+default_base_moof',out],{stdio:['pipe','ignore','pipe']});
 let err='';ff.stderr.on('data',b=>err+=b);const end=once(ff,'close');
 let outro=0,previousPhase=-1,previousForm='',holdUntil=0,previousPortrait='',portraitIndex=0;const screenshots=new Set(),portraitTimeline=[];
 for(let i=0;i<12000;i++){
  drive();g.advance();
  if(previousPhase!==d.phase||previousForm!==d.form){previousPhase=d.phase;previousForm=d.form;console.log("Checkpoint",d.phase+1,"form",d.form,"style",d.style,"simulation",d.age,"HP",Math.round(g.p.hp),Math.round(d.boss.p.hp));}
  if(d.phase>untilPhase)break;
  const portrait=d.portraits.hero+'/'+d.portraits.dark;
  if(portraitHighlights&&portrait!==previousPortrait){
   previousPortrait=portrait;holdUntil=i+(portraitIndex===0?240:132);
   portraitTimeline.push({frame:n,simulationFrame:i,hero:d.portraits.hero,dark:d.portraits.dark});
   console.log('Portrait:',portrait,'simulation frame',i,'capture frame',n);
  }
  if(i%2===0&&i/2<startFrame){
   // Game rendering evaluates transform expiry; reproduce that harmless
   // state check in skipped frames when resuming a capture.
   a.reinaTransformKey(g);a.reinaTransformKey(d.boss);
  }
  if(i%2===0&&i/2>=startFrame&&d.phase>=fromPhase&&(!portraitHighlights||i<holdUntil)){
   a.paint(c,g);
   if(n===0)fs.writeFileSync(out.replace(/\.mp4$/,'-opening.jpg'),canvas.toBuffer('image/jpeg',94));
   if(!ff.stdin.write(canvas.toBuffer('image/jpeg',89)))await once(ff.stdin,'drain');n++;
   if(n%30===0&&global.gc)global.gc();
   if(n%300===0)console.log("Recorded",n,"frames","RSS MiB",Math.round(process.memoryUsage().rss/1048576));
   if(portraitHighlights&&portraitIndex<portraitTimeline.length){
    portraitIndex=portraitTimeline.length;
    fs.writeFileSync(out.replace(/\.mp4$/,'-portrait-'+portraitIndex+'.jpg'),canvas.toBuffer('image/jpeg',94));
   }
   if(d.live&&d.phaseAge>100&&!screenshots.has(d.phase)){screenshots.add(d.phase);fs.writeFileSync(out.replace(/\.mp4$/,'-phase-'+(d.phase+1)+'.jpg'),canvas.toBuffer('image/jpeg',90));}
  }
  if(d.state==='won'||d.state==='lost'){if(++outro>=180)break;}
  if(n>=maxFrames)break;
 }
 ff.stdin.end();const [status]=await end;if(status)throw Error(err);
 const data={state:d.state,phase:d.phase+1,resolve:g.p.hp,reflection:d.boss.p.hp,frames:n,startFrame,portraitTimeline,switchCount:d.switchCount,attackCoverage:[...d.attackMemory.keys()],portraitDamage:d.portraitDamage,events:d.events,damage:d.damageEvents};
 fs.writeFileSync(out.replace(/\.mp4$/,'-events.json'),JSON.stringify(data,null,2));
 console.log(JSON.stringify({state:data.state,phase:data.phase,resolve:data.resolve,reflection:data.reflection,frames:n}));
 if(untilPhase===5&&n<maxFrames){
  assert.equal(d.state,'won','QA player must finish the actual fight');
  assert(d.switchCount>=2,'the adaptive fight must include multiple voluntary switches');
 }
})().catch(e=>{console.error(e);process.exit(1);});
