/* Review Hollow Scorpion using real game loop, rendering and inputs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'hollow-scorpion-footage');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,mineTop,loadMineManifests,loadVenomHunterManifest,loadHollowScorpionManifest,hollowStart,hollowDaze,loadReinaStage1,spiderPaired};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['mines','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).filter(k=>group!=='mines'||k.startsWith('hollow-scorpion-')||k==='entrance'||k==='cart-prop').map(k=>load(group,k)));
 await Promise.all([a.loadMineManifests(),a.loadVenomHunterManifest(),a.loadHollowScorpionManifest(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
async function main(){
 const logic=process.argv.includes('--logic'),burrowsOnly=process.argv.includes('--burrows-only');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let frames=0;const report=[];
 function draw(g,label,i){if(logic||i%2)return;a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 17px sans-serif';ctx.fillStyle='rgba(12,9,13,.86)';ctx.fillRect(18,158,ctx.measureText(label).width+24,29);ctx.fillStyle='#fff2dd';ctx.fillText(label,30,172);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(frames++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',86));}
 function place(g,e,x,face){const y=a.mineTop(g.ruins.areaInfo,x);Object.assign(e,{x:1120+x,y,floorY:y,face,speed:0,recoil:0,vy:0});}
 function make(form,dist){const g=new a.Glade({start:'mines',minesArea:0,gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:'idle'}),r=g.ruins,e=r.mineEnemies[0];r.protected=-Infinity;e.hollow.ready=0;place(g,e,790,-1);place(g,g.p,790-dist,1);for(const q of g.looseObjects.filter(q=>q.mineProp==='cart')){q.x=2170;q.y=a.mineTop(r.areaInfo,1050);}return {g,r,e,s:e.hollow};}
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  for(const [attack,distance,length,label] of [['tail',275,100,'TAIL STRIKE · VENOM'],['grab',75,200,'PINCER GRAB · SQUEEZE, STING & THROW'],['spit',520,145,'ARCING VENOM GLOB'],['burrow',350,200,'BURROW · RIDGE / ERUPTION'],['guard',100,105,'SHELL GUARD · COUNTER SNAP'],['grab',75,110,'PINCER GRAB · MASH TO ESCAPE']]){
   if(burrowsOnly&&attack!=='burrow')continue;
   const {g,r,e,s}=make(form,distance);const startHP=g.p.hp;assert(a.hollowStart(g,r,e,attack));
   const escape=label.includes('MASH');
   for(let i=0;i<length+(attack==='burrow'&&form==='earth'?30:0);i++){
    if(escape&&s.hold&&g.frame-s.hold.start>22&&i%2===0)tap(g,'attack');
    if(attack==='guard'&&i===25)tap(g,'attack');
    g.tick();draw(g,form.toUpperCase()+' · '+label,i);
   }
   report.push({form,attack,label,heroHP:g.p.hp,events:s.events,damage:startHP-g.p.hp});console.log(form,label,s.events.map(x=>x.name).join(', '));
  }
 }
 // Additional actual-engine openings and elemental reactions.
 if(!burrowsOnly)for(const form of ['normal','ice','earth','magnetic','storm','fire']){
  const {g,r,e,s}=make(form,275);a.hollowStart(g,r,e,'tail');
  for(let i=0;i<165;i++){
   if(i===28)g.input.x=-1;if(i===28){g.input.run=true;tap(g,'dodge');}
   if(i===49){g.input.x=0;g.input.run=false;}
   if(i===73&&s.phase==='tail-stuck')g.applyDamage(e,20,0,1,'Review launching hit',140,form);
   g.tick();draw(g,form.toUpperCase()+' · DODGE / DAZED OPENING / LAUNCH RESPONSE',i);
  }
  report.push({form,attack:'miss and opening',events:s.events,heroHP:g.p.hp});
 }
 // Live, unforced stalking AI in a separate encounter; no attack injection.
 {
 const {g,r,e,s}=make('normal',285);g.options.ai='live';for(let i=0;i<380;i++){if(i>95&&i<200)g.input.x=1;else g.input.x=0;if(s.hold&&i%2===0)tap(g,'attack');if(i>230&&i%35===0)tap(g,'attack');g.tick();draw(g,'LIVE AI · STALK, REPOSITION & ATTACK',i);}report.push({form:'normal',attack:'live AI',events:s.events,heroHP:g.p.hp});}
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));
 if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','30','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Hollow-Scorpion-Gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());
}
main().catch(e=>{console.error(e);process.exit(1)});
