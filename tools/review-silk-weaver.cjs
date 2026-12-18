/* Review redesigned Weaver using real game loop, rendering and inputs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'weaver-redesign-footage');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,mineTop,loadMineManifests,loadVenomHunterManifest,hunterStart,weaverStart,loadReinaStage1,spiderPaired};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['mines','background','normal','fire','ice','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).map(k=>load(group,k)));
 await Promise.all([a.loadMineManifests(),a.loadVenomHunterManifest(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
async function main(){
 const logic=process.argv.includes('--logic');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');
 if(!logic)fs.mkdirSync(folder,{recursive:true});
 let frames=0;const report=[];
 function draw(g,label,i){
  if(logic||i%2!==0)return;
  a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 18px sans-serif';
  ctx.fillStyle='rgba(12,9,13,.84)';ctx.fillRect(18,124,ctx.measureText(label).width+24,32);
  ctx.fillStyle='#fff2dd';ctx.fillText(label,30,140);ctx.restore();
  fs.writeFileSync(path.join(folder,'frame-'+String(frames++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',88));
 }
 function place(g,actor,x,face){
  const y=a.mineTop(g.ruins.areaInfo,x);Object.assign(actor,{x:1120+x,y,floorY:y,face,speed:0,recoil:0});
 }
 function parkCart(g){
  // Park the interactive minecart at the far edge of the review arena so it
  // does not obscure contact poses. This is QA staging, not a level edit.
  for(const q of g.looseObjects.filter(v=>v.mineProp==='cart')){q.x=1120+1050;q.y=a.mineTop(g.ruins.areaInfo,1050);}
 }
 function make(area,ai='live'){
  const g=new a.Glade({start:'mines',minesArea:area,gem:'normal',gemTime:'unlimited',heroHP:false,ai}),r=g.ruins,e=r.mineEnemies.find(v=>v.weaver);
  r.mineEnemies=[e];r.protected=-Infinity;parkCart(g);return {g,r,e,s:e.weaver};
 }
 function log(label,g,e,extra={}){report.push({label,events:e.weaver.events,form:g.currentGem(),playerHP:g.p.hp,enemyHP:e.hp,...extra});console.log(JSON.stringify(report.at(-1)));}
 // Show the two actual 118-pixel enemies together in their normal-size game renderer.
 {
 const g=new a.Glade({start:'mines',minesArea:3,gem:'normal',gemTime:'unlimited',heroHP:false,ai:'idle'}),r=g.ruins,e=r.mineEnemies.find(x=>x.weaver),h=r.mineEnemies.find(x=>x.hunter);
 parkCart(g);place(g,g.p,520,1);place(g,h,280,1);place(g,e,780,-1);e.weaver.perch=null;e.weaver.landed=true;
 for(let i=0;i<144;i++){g.tick();draw(g,'SAME STANDING HEIGHT — VENOM HUNTER / SILK WEAVER',i);}
 }
 // Live ceiling ambush: wait for projectile, rush and bite, followed by a left claw and a right claw.
 {
 const {g,r,e,s}=make(3);place(g,g.p,610,1);place(g,e,920,-1);s.origin=e.x;e.y=e.floorY+220;e.mine.next=0;
 let finish=null;
 for(let i=0;i<425;i++){
  const right=s.events.some(v=>v.name==='hit claw-right');
  g.input.x=0;g.input.guard=false;
  if(right&&!g.p.mineWeb&&!a.spiderPaired(g)&&g.p.stagger<=g.frame){
   const dir=Math.sign(e.x-g.p.x)||g.p.face;
   if(g.p.face!==dir||Math.abs(e.x-g.p.x)>112)g.input.x=dir;
   else if(!g.p.move&&g.frame%12===0)tap(g,'attack');
   if(finish===null)finish=i;
  }
  g.tick();draw(g,'CEILING AMBUSH — WEB CAPTURE, RUSH, BITE AND CLAWS',i);
 }
 log('ceiling',g,e);
 }
 // Live background-web ambush, with a real guard and counter.
 {
 const {g,r,e,s}=make(2);place(g,g.p,610,1);place(g,e,920,-1);s.origin=e.x;e.y=e.floorY+130;e.mine.next=0;
 for(let i=0;i<300;i++){
  const p=g.p,dir=Math.sign(e.x-p.x)||p.face,gap=Math.abs(e.x-p.x);
  g.input.x=0;g.input.guard=i>65&&i<150;
  if(i>150&&!p.mineWeb&&!a.spiderPaired(g)&&p.stagger<=g.frame){if(p.face!==dir||gap>110)g.input.x=dir;else if(!p.move&&g.frame%12===0)tap(g,'attack');}
  g.tick();draw(g,'BACKGROUND WEB AMBUSH — GUARD AND COUNTERATTACK',i);
 }
 log('background',g,e);
 }
 async function escapeScene(form,attack,flip=false){
  // Use actual attack entry points to stage repeatable shots. Resume live AI afterward.
  const {g,r,e,s}=make(3,'idle'),x=flip?745:345,ex=flip?415:660;
  place(g,g.p,x,Math.sign(ex-x));place(g,e,ex,Math.sign(x-ex));s.origin=e.x;s.perch=null;s.landed=true;e.mine.next=0;
  let captured=null,switched=null,defeated=null,last=-99;
  for(let i=0;i<550;i++){
   const p=g.p,dir=Math.sign(e.x-p.x)||p.face,gap=Math.abs(e.x-p.x);
   g.input.x=0;g.input.y=0;g.input.guard=false;
   if(i===25)assert(a.weaverStart(g,r,e,attack));
   if(attack==='wall'&&r.weaverBarriers.length&&captured===null)g.input.x=dir;
   if(p.mineWeb&&captured===null)captured=i;
   if(captured!==null&&i===captured+24){g.input.y=form==='fire'?-1:1;switched=i;}
   if(switched!==null&&i>switched+33&&e.hp>0){
    g.options.ai='live';
    if(!p.move&&!a.spiderPaired(g)&&p.stagger<=g.frame){
     if(p.face!==dir||gap>100)g.input.x=dir;
     else if(g.frame-last>=14){tap(g,'attack');last=g.frame;}
    }
   }
   g.tick();
   if(e.hp<=0&&defeated===null)defeated=i;
   draw(g,form==='fire'?'DEFENSIVE WEB — FIRE ESCAPE AND COUNTERATTACK':'WEB PROJECTILE — ICE ESCAPE AND COUNTERATTACK',i);
   if(defeated!==null&&i-defeated>95)break;
  }
  log(form,g,e,{captured,switched,defeated});
  assert(captured!==null&&g.currentGem()===form&&e.hp<e.max, 'must verify captured-form escape and damage');
 }
 await escapeScene('fire','wall');
 await escapeScene('ice','web',true);
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));
 if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','30','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Silk-Weaver-Redesign-Gameplay.mp4')]);
 if(ff.status!==0)throw Error(ff.stderr.toString());fs.rmSync(folder,{recursive:true});
}
main().catch(e=>{console.error(e);process.exit(1)});
