/* Review Hollow Scorpion using real game loop, rendering and inputs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'mine-spider-review'),mode=process.argv[3]||'weaver';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,mineTop,loadMineManifests,loadVenomHunterManifest,loadHollowScorpionManifest,hollowStart,hollowDaze,loadReinaStage1,spiderPaired,weaverStart,hunterStart,silkCapture};',context);
const a=context.api;
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['mines','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src;});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).filter(k=>group!=='mines'||k.startsWith(mode==='weaver'?'cave-spider-':'venom-hunter-')||['silkfall','fungal','bone','entrance','cart-prop'].includes(k)||!k.includes('spider-')&&!k.includes('hollow-scorpion-')&&!k.includes('venom-hunter-')).map(k=>load(group,k)));
 await Promise.all([a.loadMineManifests(),a.loadVenomHunterManifest(),a.loadHollowScorpionManifest(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};

async function main(){
 const logic=process.argv.includes('--logic');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let n=0;const report=[];
 function draw(g,label,i){if(logic||i%4)return;a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#111119e8';ctx.fillRect(15,159,ctx.measureText(label).width+25,27);ctx.fillStyle='#fff5dc';ctx.fillText(label,26,172);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',86));}
 function make(form,area,dist,side=1,live=false){
  const g=new a.Glade({start:'mines',minesArea:area,gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:live?'live':'idle'}),r=g.ruins,e=r.mineEnemies.find(v=>mode==='weaver'?v.weaver:v.hunter);assert(e,form+' area '+area);r.mineEnemies=[e];r.protected=-Infinity;
  for(const [actor,x,face] of [[e,side>0?720:400,-side],[g.p,(side>0?720:400)-side*dist,side]]){const y=a.mineTop(r.areaInfo,x);Object.assign(actor,{x:1120+x,y,floorY:y,face,speed:0,recoil:0,vy:0});}
  e.mine.next=0;if(e.weaver){e.weaver.origin=e.x;if(!live){e.weaver.perch=null;e.weaver.landed=true;}else e.y=e.floorY+(e.weaver.perch==='ceiling'?220:130);}
  for(const q of g.looseObjects.filter(q=>q.mineProp==='cart')){q.x=2170;q.y=a.mineTop(r.areaInfo,1050);}
  return {g,r,e};
 }
 function run({g,r,e},label,len,act){for(let i=0;i<len;i++){act?.(i,g,r,e);g.tick();draw(g,g.currentGem().toUpperCase()+' · '+label,i);}report.push({form:g.currentGem(),label,hp:g.p.hp,events:(e.weaver||e.hunter).events});console.log(label,g.currentGem(),(e.weaver||e.hunter).events.map(x=>x.name).join(', '));}
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  if(mode==='weaver'){
   for(const [id,d,len,side] of [['claw-left',110,80,1],['claw-right',110,80,-1],['web',260,105,1],['wall',310,115,-1]]){
    const q=make(form,3,d,side);if(id==='claw-left')q.e.face=side;assert(a.weaverStart(q.g,q.r,q.e,id));run(q,id.toUpperCase()+(id==='claw-left'?' · TURN FIRST':''),len,(i,g,r)=>{if(id==='wall'&&r.weaverBarriers.length)g.input.x=-1;if(g.p.mineWeb&&i%4===0)tap(g,'attack');});
   }
   for(const area of [2,3]){const q=make(form,area,280,1,true);run(q,area===2?'BACKGROUND AMBUSH':'CEILING AMBUSH',100);}
   if(!['fire','ice'].includes(form)){
    const q=make(form,3,111,1);a.silkCapture(q.g,q.r,q.e);assert(a.weaverStart(q.g,q.r,q.e,'bite'));run(q,'COCOON · RUSHING BITE',85);
    const m=make(form,3,200,1);a.silkCapture(m.g,m.r,m.e);run(m,'COCOON · MASH TO ESCAPE',78,(i,g)=>{if(i>8&&i%4===0)tap(g,'attack');});
   }else{const q=make('normal',3,200,1);a.silkCapture(q.g,q.r,q.e);run(q,form.toUpperCase()+' ELEMENTAL ESCAPE',70,(i,g)=>{if(i===21)g.activate(form);});}
  }else{
   for(const [id,d,len,area] of [['threat',290,65,4],['sweep',125,85,3],['bite',205,112,3],['leap',310,156,4],['pounce',270,112,4]]){
    const q=make(form,area,d);assert(a.hunterStart(q.g,q.r,q.e,id));run(q,id.toUpperCase(),len);
   }
   const q=make(form,4,270);assert(a.hunterStart(q.g,q.r,q.e,'pounce'));run(q,'EVADE POUNCE / AREA EDGE',100,(i,g)=>{if(i===26){g.input.x=-1;tap(g,'dodge');}if(i===60)g.input.x=0;});
  }
 }
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','15','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,mode+'-corrected-gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());
}
main().catch(e=>{console.error(e);process.exit(1)});
