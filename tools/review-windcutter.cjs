/* Windcutter combat review: real game renderer and game-state ticks. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'windcutter-review'),mode='windcutter';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadKestrelManifests,loadWindcutterManifest,windcutterStart,windcutterSpawn,windcutterTickProjectiles,windcutterRest,makeWindcutter,paintWindcutter,CLIFF_ROOMS,DuskriseCliffs,makeDuskriseRamEncounter,startDuskrise,sprite};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['windcutter','kestrel','treetops','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).filter(k=>group!=='kestrel'||k.startsWith('treetops-')&&!k.includes('pester')).map(k=>load(group,k)));
 await Promise.all([a.loadKestrelManifests(),a.loadWindcutterManifest(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};

async function main(){
 const logic=process.argv.includes('--logic');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let n=0;const report=[];
 function draw(g,label,i){if(logic||i%4)return;a.paint(ctx,g);caption(label);}
 function caption(label){
  ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#111119e8';ctx.fillRect(15,159,Math.min(800,ctx.measureText(label).width+24),29);ctx.fillStyle='#fff4dc';ctx.fillText(label,26,174);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',90));
 }
 function make(form,dist=380){
  const g=new a.Glade({start:'arena',practiceEnemy:'windcutter',gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:'idle'});
  const e=g.d;assert(e.windcutter);Object.assign(g.p,{x:1530,y:0,floorY:0,face:1,speed:0,recoil:0,vy:0});Object.assign(e,{x:1530+dist,y:72,face:-1,speed:0,recoil:0,vy:0});
  return {g,e};
 }
 function run({g,e},label,len,act){for(let i=0;i<len;i++){act?.(i,g,e);g.tick();draw(g,g.currentGem().toUpperCase()+' · '+label,i);}report.push({form:g.currentGem(),label,hp:g.p.hp,enemyHp:e.hp,events:e.windcutter.events,wind:e.windcutter.wind});}
 if(process.argv.includes('--cut-only')){
   const cut=make('normal',210),m={dir:-1};
   a.windcutterSpawn(cut.g,cut.e,m,'crescent');tap(cut.g,'attack');run(cut,'SWORD CUTS CRESCENT',70);
   fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));return;
 }
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  for(const [id,d,len,label] of [['blast',320,105,'WIND BLAST'],['whirlwinds',350,175,'WHIRLWINDS'],['crescent',390,130,'TRACKING CRESCENTS'],['slice',400,100,'WING SLICE']]){
   const q=make(form,d);assert(a.windcutterStart(q.g,q.e,id));run(q,label,len);
  }
  const grounded=make(form);grounded.g.applyDamage(grounded.e,5,0,1,'Review powered arrow',0,form==='earth'?'earth':'normal',0,{charged:true,earthMove:true});run(grounded,'GROUNDED OPENING',90);
 }
 const rest=make('normal');rest.e.windcutter.wind=12;a.windcutterRest(rest.g,rest.e);run(rest,'WIND EXHAUSTION · REST',140);
 const ride=make('normal',320);a.windcutterStart(ride.g,ride.e,'blast');let dodged=false;
 run(ride,'DODGE INTO WIND · RIDE',105,(i,g,e)=>{const q=e.windcutter.projectiles.find(x=>x.id==='blast');if(q&&!dodged&&Math.abs(q.x-g.p.x)<100){dodged=true;tap(g,'dodge');}});
 for(const form of ['normal','ice']){
  const cut=make(form,form==='normal'?210:228),m={dir:-1};
  a.windcutterSpawn(cut.g,cut.e,m,'crescent');tap(cut.g,'attack');run(cut,form==='ice'?'ICE ATTACK FREEZES CRESCENT':'SWORD CUTS CRESCENT',70);
 }
 const reflected=make('fire',350);a.windcutterStart(reflected.g,reflected.e,'blast');run(reflected,'FIRE PROJECTILE REFLECTION',125,(i,g)=>{if(i===21)g.playerMove('shot');});
 const charged=make('storm');charged.g.applyDamage(charged.e,4,0,1,'Lightning',0,'lightning',0,{});a.windcutterStart(charged.g,charged.e,'crescent');run(charged,'STORM-CHARGED CRESCENT',155);
 const slash=make('normal');a.windcutterStart(slash.g,slash.e,'slice');slash.g.input.guard=true;run(slash,'GUARD WING SLICE',100);
 const summit=new a.Glade({start:'treetops',treetopsArea:6,gem:'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
 const e=summit.enemies().find(x=>x.windcutter);assert(e);summit.p.x=1120+630;summit.p.y=summit.p.floorY=207;summit.p.face=1;
 run({g:summit,e},'WINDSWEPT SUMMIT · MIXED ENCOUNTER',360,(i,g)=>{if(i%50===14)tap(g,'attack');if(i%90===20)tap(g,'jump');});
 // Also record the actual cliff adapter and its own player controller/rendering.
 if(!logic){
  try{
   let raf;context.window={addEventListener(){}};context.document.querySelectorAll=()=>[];context.navigator={getGamepads:()=>[]};context.requestAnimationFrame=fn=>{raf=fn;};
   const images=[];for(const [index,room] of a.CLIFF_ROOMS.entries()){const image=new context.Image();image.src=room.art??'duskrise-'+(room.oreman?4:index+1)+'.png';images.push(image);}
   const game=a.startDuskrise(c,a.art,a.sprite,5,{images,isPaused:()=>true});
   const enemy=game.pack.find(v=>v.actor.windcutter);assert(enemy);
   for(const v of game.pack)if(v!==enemy)v.actor.hp=0;
   game.hero.x=480;game.hero.face=1;enemy.actor.x=1120+790;enemy.actor.y=90;
   for(let i=0;i<320;i++){game.tick(1/60,{attack:i%55===10,dodge:i%80===32});if(i%4===0){raf(i*1000/60);caption('DUSKRISE CLIFFS · SKYGATE ROAD');}}
   report.push({form:'normal',label:'Skygate Road actual route',events:enemy.actor.windcutter.events,hp:game.hero.hp});
  }catch(e){console.warn('Cliff capture:',e.message);}
 }
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','15','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Windcutter-Gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());
}
main().catch(e=>{console.error(e);process.exit(1)});
