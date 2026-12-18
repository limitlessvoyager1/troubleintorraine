/* Record the ordinary Bone Pits encounter using the real game loop and controls. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'wandering-footage');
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
 await init();
 const c=createCanvas(1120,630),ctx=c.getContext('2d'),folder=path.join(out,'frames');
 fs.mkdirSync(folder,{recursive:true});
 let frames=0; const report=[];
 async function scene(label,area,kind,x,ex,attack,escape,flip=false){
  const g=new a.Glade({start:'mines',minesArea:area,gem:'normal',gemTime:'unlimited',heroHP:false,ai:attack?'idle':'live'}),r=g.ruins;
  const e=r.mineEnemies.find(v=>v[kind]);
  r.mineEnemies=[e];const s=e[kind];
  const py=a.mineTop(r.areaInfo,x),ey=a.mineTop(r.areaInfo,ex);
  Object.assign(g.p,{x:1120+x,y:py,floorY:py,face:Math.sign(ex-x),speed:0,recoil:0});
  Object.assign(e,{x:1120+ex,y:ey,floorY:ey,face:Math.sign(x-ex)});
  if(kind==='weaver'){
   if(attack){s.perch=null;s.landed=true;}
   else{s.origin=e.x;e.y=ey+(s.perch==='ceiling'?220:130);}
  }
  e.mine.next=0;r.protected=-Infinity;
  let capturedAt=null;
  for(let i=0;i<330;i++){
   if(attack&&i===25)(kind==='hunter'?a.hunterStart:a.weaverStart)(g,r,e,attack);
   if(escape&&g.p.mineWeb&&capturedAt===null)capturedAt=i;
   g.input.y=escape&&capturedAt!==null&&i===capturedAt+24?(escape==='fire'?-1:1):0;
   if(attack==='wall'&&r.weaverBarriers.length&&!g.p.mineWeb&&capturedAt===null)g.input.x=Math.sign(e.x-g.p.x);
   else g.input.x=0;
   g.tick();
   if(i%2===0){
    a.paint(ctx,g);
    ctx.save();ctx.resetTransform();ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 18px sans-serif';ctx.fillStyle='rgba(12,9,13,.85)';ctx.fillRect(18,124,ctx.measureText(label).width+24,32);
    ctx.fillStyle='#fff2dd';ctx.fillText(label,30,140);ctx.restore();
    fs.writeFileSync(path.join(folder,'frame-'+String(frames++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',82));
   }
  }
  report.push({label,events:s.events,form:g.currentGem(),capturedAt,playerHP:g.p.hp});console.log(label,JSON.stringify(report.at(-1)));
 }
 await scene('VENOM HUNTER — LEAP AND VENOM BITE',4,'hunter',390,720,'leap');
 await scene('VENOM HUNTER — GROUND LUNGE',4,'hunter',680,415,'bite');
 await scene('SILK WEAVER — CEILING AMBUSH AND WEB CAPTURE',3,'weaver',610,920,null);
 await scene('SILK WEAVER — BACKGROUND AMBUSH',2,'weaver',610,920,null);
 await scene('SILK WEAVER — FIRE BURNS AWAY THE WEB',3,'weaver',370,700,'web','fire');
 await scene('SILK WEAVER — ICE SHATTERS THE WEB',3,'weaver',370,700,'web','ice');
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','30','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Torraine-Spider-Encounters.mp4')]);
 if(ff.status!==0)throw Error(ff.stderr.toString());fs.rmSync(folder,{recursive:true});
}
main().catch(e=>{console.error(e);process.exit(1)});
