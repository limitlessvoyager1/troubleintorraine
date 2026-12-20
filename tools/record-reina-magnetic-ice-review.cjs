// Real game simulation/rendering, not a scripted animation or mock HUD.
// The scripted QA player uses the same moves, resources, guards and damage
// as a human; the opponent makes its own decisions. No HP values are forced.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Reina-Magnetic-Ice-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={gc:()=>global.gc?.(),Path2D:require('@napi-rs/canvas').Path2D,window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=9;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
// These are the real game atlas loaders. Decode one form at a time in the
// headless recorder to avoid holding all large PNGs in memory concurrently.
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'))
 .replace("const REINA_STAGE1_FORMS=['normal','fire','ice','storm','magnetic','earth'];","const REINA_STAGE1_FORMS=['ice','magnetic'];")
 .replace('await Promise.all(REINA_STAGE1_FORMS.map(async form=>{','for(const form of REINA_STAGE1_FORMS){')
 .replace(' }));\n}\n// Only pre-atlas','  gc();\n }\n}\n// Only pre-atlas');
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,W,FLOOR,heroPlacement,magneticWeapon,magneticSword};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}

(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','troll','dwarf','ice','magnetic'])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 await load('normal','idle');
 await a.loadReinaStage1();global.gc?.();console.log('Atlas load complete',a.magneticWeapon().image.width,a.magneticWeapon().scale);
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});
 let err='';ff.stderr.on('data',b=>err+=b);const end=once(ff,'close');let n=0;
 const records=[];
 function make(form,face,gap=110){
  const g=new a.Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  for(let i=0;i<50;i++)g.advance();
  const p=g.p;Object.assign(p,{x:a.W+500,y:0,floorY:0,face,vy:0,recoil:0,speed:0});
  Object.assign(g.t,{x:p.x+face*gap,y:0,floorY:0,vy:0,recoil:0,speed:0,hp:500,max:500});
  g.d.hp=0;return g;
 }
 async function draw(g,label,stamp){
  const pose=a.heroPlacement(g,0);
  if(g.currentGem()==='ice')assert(!g.p.move||pose.pose.startsWith('stage'),'Legacy Ice attack: '+pose.pose);
  a.paint(c,g);
  c.save();c.resetTransform();c.fillStyle='#122031e8';c.fillRect(12,580,800,34);c.font='bold 17px sans-serif';c.fillStyle='#f5f1ff';c.textBaseline='middle';c.textAlign='left';c.fillText(label,22,597);c.restore();
  if(stamp)fs.writeFileSync(out.replace(/\.mp4$/,'-'+stamp+'.jpg'),canvas.toBuffer('image/jpeg',95));
  if(!ff.stdin.write(canvas.toBuffer('image/jpeg',89)))await once(ff.stdin,'drain');n++;if(n%30===0)global.gc?.();
  return pose.pose;
 }
 async function ticks(g,count,label,stamp){
  let last='';
  for(let i=0;i<count;i++){if(i%2===0){const pose=await draw(g,label,i===0?stamp:null);if(pose!==last)records.push({label,tick:i,pose});last=pose;}g.advance();}
 }
 for(const face of [1,-1]){
  const dir=face===1?'right':'left';
  let g=make('magnetic',face,300);
  await ticks(g,40,'Magnetic | long hovering sword | '+dir,'mag-idle-'+dir);
  g.input.x=face;g.input.run=true;await ticks(g,30,'Magnetic | running | '+dir);g.input.x=0;g.input.run=false;
  g=make('magnetic',face,200);assert(g.playerMove('combo'));await ticks(g,84,'Magnetic | remote sword strikes | '+dir,'mag-combo-'+dir);
  g=make('magnetic',face,240);assert(g.playerMove('hyper'));await ticks(g,70,'Magnetic | boomerang sword | '+dir,'mag-boomerang-'+dir);
  g=make('ice',face,115);g.input.x=face;g.input.run=true;assert(g.playerMove('flying'));g.input.x=0;g.input.run=false;
  await ticks(g,48,'Ice | Ryuhyo palm freeze and kick | '+dir,'ice-ryuhyo-'+dir);
  g=make('ice',face,160);g.actionInput('attack',true);await ticks(g,34,'Ice | charging freezing thrust | '+dir,'ice-charge-'+dir);g.actionInput('attack',false);await ticks(g,40,'Ice | freezing thrust release | '+dir);
  g=make('ice',face,250);g.actionInput('power',true);await ticks(g,36,'Ice | wrist launcher charge | '+dir,'ice-power-'+dir);g.actionInput('power',false);await ticks(g,30,'Ice | wrist launcher release | '+dir);
 }
 ff.stdin.end();const [status]=await end;if(status)throw Error(err);
 fs.writeFileSync(out.replace(/\.mp4$/,'-frames.json'),JSON.stringify(records,null,2));console.log('Recorded '+n+' game frames');
})().catch(e=>{console.error(e);process.exit(1);});
