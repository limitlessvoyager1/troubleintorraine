/* Review Hollow Scorpion using real game loop, rendering and inputs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'mine-spider-review'),mode=process.argv[3]||'weaver';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadKestrelManifests,kestrelStart,makeTreetopsKestrel,kestrelPhase};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['kestrel','treetops','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).filter(k=>group!=='kestrel'||k.startsWith(mode+'-')).map(k=>load(group,k)));
 await Promise.all([a.loadKestrelManifests(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};

async function main(){
 const logic=process.argv.includes('--logic');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let n=0;const report=[];
 function draw(g,label,i){if(logic||i%4)return;a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#111119e8';ctx.fillRect(15,159,Math.min(800,ctx.measureText(label).width+24),29);ctx.fillStyle='#fff4dc';ctx.fillText(label,26,174);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',90));}
 function make(form,side=1){
  const g=new a.Glade({start:mode==='treetops'?'treetops':'arena',treetopsArea:3,practiceEnemy:'kestrel',gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:'idle'});
  const e=g.d;assert(e.kestrel&&e.kestrel.variant===mode);const x=1120+570,y=mode==='treetops'?g.ruins.kestrelPlatformFloor(x,0):0;
  Object.assign(g.p,{x,y,floorY:y,face:side,speed:0,recoil:0,vy:0});Object.assign(e,{x:x+side*112,y:y+20,face:-side,speed:0,recoil:0,vy:0});
  return {g,e};
 }
 function run({g,e},label,len,act){for(let i=0;i<len;i++){act?.(i,g,e);g.tick();draw(g,g.currentGem().toUpperCase()+' · '+label,i);}report.push({form:g.currentGem(),label,hp:g.p.hp,events:e.kestrel.events});}
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const w=make(form);assert(a.kestrelStart(w.g,w.e,'wings'));run(w,'DOUBLE WING STRIKE',65);
  const p=make(form,-1);assert(a.kestrelStart(p.g,p.e,'pester'));let held;run(p,'HEAD PESTER · MASH ESCAPE',140,(i,g,e)=>{if(e.kestrel.phase==='latched'){held??=i;if(i-held>45&&i%3===0)tap(g,'attack');}});
  const q=make(form);const m=a.kestrelStart(q.g,q.e,mode==='treetops'?'flyby':'plunge');assert(m);
  m.maxLoops=1;
  if(mode==='treetops'){m.phase=q.e.kestrel.phase='depart';m.at=q.g.frame;}
  else{m.phase=q.e.kestrel.phase='circle';m.at=q.g.frame;m.wait=30;m.choice='quick';m.shadowX=q.g.p.x;}
  run(q,mode==='treetops'?'OFFSCREEN FLYBY':'OVERHEAD TALON DIVE',mode==='treetops'?200:110);
  if(form==='fire'||form==='earth'){const z=make(form);z.g.applyDamage(z.e,10,0,1,'Review '+form,0,form,0,{earthMove:true});run(z,form==='fire'?'FIRE WEAKNESS · BURN':'EARTH WEAKNESS · WEIGHT',145);}
 }
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','15','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,mode+'-kestrel-gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());
}
main().catch(e=>{console.error(e);process.exit(1)});
