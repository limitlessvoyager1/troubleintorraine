/* Capture the actual engine's tick/paint functions at 60/30Hz with a native
   Canvas adapter. Each clip starts at the named checkpoint, uses live AI and
   scripted player inputs. Position/form initialisation is a QA setup only. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'mines-review');fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,MINE_SECTIONS,mineTop,loadMineManifests,loadPiranhaArt,loadUnderwaterArt,loadReinaStage1,loadSunmirrorArt};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const selection=process.argv.find(v=>v.startsWith('--only='));const tail=selection&&selection.slice(7).split(',').every(n=>Number(n)>=10);
 const groups=tail?['mines','background','normal','fire','ice','storm','magnetic','earth','gems','stoneFX','troll','dwarf','spirit']:['mines','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).map(k=>load(group,k)));
 await Promise.all([a.loadMineManifests(),...(!tail?[a.loadUnderwaterArt()]:[]),a.loadReinaStage1()]);a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const p=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
const form=(g,f)=>{g.activate(f);g.p.transform=null;};
const plans=[
 {gem:'fire',x:530,frames:600,control(g,i){if(i===60)p(g,'unique');if(i===170)form(g,'magnetic');if(i===226)p(g,'unique');if(i>95&&i<155)g.input.x=1;else if(i>295&&i<360)g.input.x=1;else g.input.x=0;if(i===390||i===425)p(g,'attack');}},
 {gem:'normal',x:160,frames:540,control(g,i){g.input.x=i<330?1:0;if(i===77||i===112||i===218)p(g,'jump');if(i===348||i===380)p(g,'attack');}},
 {gem:'storm',x:225,frames:600,control(g,i){g.input.x=i<45||i>135&&i<260?1:0;if(i===55)p(g,'unique');if(i===275)form(g,'fire');if(i===325)p(g,'unique');if(i===365||i===400)p(g,'attack');}},
 {gem:'fire',x:225,frames:600,control(g,i){g.input.x=i<45||i>140&&i<225?1:0;if(i===48)p(g,'unique');if(i===235||i===275||i===315)p(g,'attack');if(i===386)p(g,'unique');}},
 {gem:'magnetic',x:450,frames:720,control(g,i){g.input.x=0;if(i===48)p(g,'unique');if(i===140){g.actionInput('charge',true);}if(i===205)g.actionInput('charge',false);if(i===310)form(g,'earth');if(i===360)p(g,'unique');if(i>375&&i<420)g.input.x=-1;if(i>475&&i<530)g.input.x=1;if(i===540)p(g,'attack');}},
 {gem:'fire',x:390,frames:680,control(g,i){g.input.x=i>130&&i<190?1:0;if(i===50)p(g,'unique');if([210,255,300,370,415,485].includes(i))p(g,'attack');if(i===345||i===450)p(g,'dodge');if(i===540)p(g,'power');}},
 {gem:'ice',x:360,frames:600,control(g,i){g.input.x=i<35||i>100&&i<220?1:0;if(i===48)p(g,'unique');if(i===280)form(g,'storm');if(i===330)p(g,'unique');if(i===400||i===445)p(g,'attack');}},
 {gem:'normal',x:72,frames:600,control(g,i){g.input.x=1;g.input.y=i>180&&i<280?.38:i>340&&i<445?-.4:0;if(i===120||i===310||i===490)p(g,'jump');}},
 {gem:'storm',x:250,frames:600,control(g,i){g.input.x=i>75&&i<390?1:0;if(i===48)p(g,'unique');if(i===112||i===146||i===250||i===285)p(g,'jump');if(i===420)p(g,'attack');}},
 {gem:'normal',x:140,frames:660,control(g,i){g.input.x=i<55||i>155&&i<240?1:0;if(i===80)form(g,'fire');if(i===125)p(g,'unique');if(i===275)form(g,'storm');if(i===325)p(g,'unique');if(i===390||i===425)p(g,'attack');}},
 {gem:'fire',x:400,frames:660,control(g,i){g.input.x=0;if(i===48)p(g,'unique');if(i>55&&i<105)g.input.x=-1;if(i===230)form(g,'ice');if(i>260&&i<375)g.input.x=1;if(i===390)p(g,'unique');if(i===470||i===515)p(g,'attack');}},
 {gem:'earth',x:410,frames:660,control(g,i){g.input.x=0;if(i===50)p(g,'unique');if(i>70&&i<120)g.input.x=-1;if(i===240)form(g,'magnetic');if(i>260&&i<330)g.input.x=1;if(i===345)p(g,'unique');if(i===450||i===490)p(g,'attack');}}
];
async function main(){await init();const c=createCanvas(1120,630),ctx=c.getContext('2d'),summary=[];
 const only=process.argv.find(v=>v.startsWith('--only='));const select=only?only.slice(7).split(',').map(n=>Number(n)-1):plans.map((_,i)=>i);
 for(const j of select){const plan=plans[j],g=new a.Glade({start:'mines',minesArea:j,gem:plan.gem,gemTime:'unlimited',heroHP:false,ai:'live'}),r=g.ruins;
  if(!g.underwaterTest){const y=a.mineTop(r.areaInfo,plan.x);Object.assign(g.p,{x:1120+plan.x,y,floorY:y,face:1});}
  const name=String(j+1).padStart(2,'0')+'-'+r.areaInfo.id,folder=path.join(out,name);fs.mkdirSync(folder,{recursive:true});
  const sample=process.argv.includes('--sample'),total=sample?100:plan.frames;let n=0;
  for(let i=0;i<total;i++){if(g.ruins.area!==j)break;plan.control(g,i);if(!g.underwaterTest&&g.p.x>=1120+960&&g.input.x>0)g.input.x=0;g.tick();if(g.ruins.area!==j)break;
   if(i%2!==0)continue;
   if(sample&&i%30!==0)continue;
   a.paint(ctx,g);
   if(sample){fs.writeFileSync(path.join(out,name+'-'+i+'.jpg'),c.toBuffer('image/jpeg',92));}
   else fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',86));
  }
  if(!sample){const video=path.join(out,name+'.mp4');const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',video]);if(ff.status!==0)throw Error(ff.stderr.toString());fs.rmSync(folder,{recursive:true});}
  summary.push({section:j+1,name:r.areaInfo.name,frames:n,hp:g.p.hp,events:r.events,enemyHP:r.mineEnemies.map(e=>({id:e.kind,hp:e.hp})),form:g.currentGem(),x:g.p.x,swimX:g.underwaterTest?.x});console.log(name,n,g.p.hp,r.events.map(e=>e.msg).join(' | '));fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(summary,null,2));
 }
}
main().catch(e=>{console.error(e);process.exit(1)});
