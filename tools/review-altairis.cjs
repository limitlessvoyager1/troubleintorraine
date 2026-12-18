/* Altairis combat review: real game renderer and game-state ticks. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'altairis-review'),mode='altairis';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
let seed=Number(process.env.ALTAIRIS_SEED||17);context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadKestrelManifests,loadAltairisManifest,altairisStart,altairisGrab,altairisGloat,altairisGround,altairisBeginFinal,altairisMagnetic,ALTAIRIS_CHASE,ALTAIRIS_FORMS,sprite};',context);
const a=context.api;
const holdForm=process.argv.find(q=>q.startsWith('--hold-form='))?.split('=')[1]||(process.argv.includes('--hold-normal')?'normal':null);
async function init(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=holdForm?['altairis','treetops','background','gems']:['altairis','treetops','background','normal','fire','ice','storm','magnetic','earth','gems','troll','dwarf','stoneFX','spirit'];
 async function load(form,key){
  const d=a.ASSETS[form]?.[key];if(!d)return;if(a.art[form][key])return a.art[form][key];
  if(d.alias)return a.art[form][key]=await load(form,d.alias);
  const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=e=>no(Error(form+'/'+key+' '+d.src+' '+e));try{img.src=d.src;}catch(e){throw Error(form+'/'+key+' '+d.src+': '+e.message);}});return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 for(const group of groups)await Promise.all(Object.keys(a.ASSETS[group]??{}).filter(k=>!holdForm||group==='treetops'&&['trunk','branch'].includes(k)||!['altairis','treetops'].includes(group)||group==='altairis'&&(['hover','tornado-grab','storm-sky','gloat','land','glide','wounded','rage','hurt'].includes(k)||k.startsWith('tornado-')&&k.endsWith('-'+holdForm))).map(k=>load(group,k)));
 if(holdForm){
  if(holdForm==='magnetic')await load('magnetic','weapon');
  const read=context.fetch;context.fetch=async src=>{
   const r=await read(src);if(!src.startsWith('assets/reina/'))return r;
   const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/'+holdForm+'/')||holdForm==='earth'&&src.includes('/normal/'))&&['idle','walk','knockdown','getup','jump','stagger','hurt-torso'].includes(k)));
   return {ok:true,json:async()=>m};
  };await a.loadAltairisManifest();await a.loadReinaStage1();context.fetch=read;return;
 }
 await Promise.all([a.loadKestrelManifests(),a.loadAltairisManifest(),a.loadReinaStage1()]);
 a.art.kuroganeMetal=await new Promise((ok,no)=>{const img=new context.Image;img.onload=()=>ok(img);img.onerror=no;img.src='assets/kurogane-metal.png';});
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};

async function main(){
 const logic=process.argv.includes('--logic');if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let n=0,report=[];
 function draw(g,label,i,every=5){if(logic||i%every)return;a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 14px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#111b2be8';ctx.fillRect(15,107,Math.min(1060,ctx.measureText(label).width+24),24);ctx.fillStyle='#e3f2ff';ctx.fillText(label,26,119);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',82));}
 function make(form,checkpoint=0){const g=new a.Glade({start:'altairis',altairisCheckpoint:checkpoint,gem:form,gemTime:'unlimited',heroHP:true,trollHP:false,ai:'idle'});for(let i=0;i<46;i++)g.tick();return g;}
 function run(g,label,len,act,every=5){for(let i=0;i<len;i++){act?.(i,g,g.d);g.tick();draw(g,g.currentGem().toUpperCase()+' · '+label,i,every);}report.push({form:g.currentGem(),label,hp:g.p.hp,enemyHp:g.d.hp,events:g.d.altairis.events.slice(-80)});}
 if(process.argv.includes('--tornado-holds')||holdForm){
  const forms=holdForm?[holdForm]:a.ALTAIRIS_FORMS;
  for(const form of forms){
   function setup(){
    const h=make(form,2);h.options.heroHP=false;h.p.x=2370;h.d.x=2640;h.d.y=50;h.p.face=1;
    for(let i=0;i<8;i++)h.tick();return h;
   }
   if(form==='earth'){
    const h=setup(),hp=h.p.hp,q={x:h.p.x,dir:-1,life:100};
    run(h,'EARTH · TOO HEAVY TO LIFT',32,null,4);
    assert(!a.altairisGrab(h,h.d,q));assert.equal(h.currentGem(),'normal');assert.equal(q.life,0);assert(h.p.hp<hp);
    run(h,'EARTH CANCELLED · WIND BUFFET '+(hp-h.p.hp).toFixed(1)+' HP',75,null,4);
    continue;
   }
   const kinds=form==='storm'?['storm-landing','break']:['slam-side','slam-ground','break'];
   for(const kind of kinds){
    const h=setup(),hp=h.p.hp;
    assert(a.altairisGrab(h,h.d,{x:h.p.x,dir:-1,life:100}));
    h.d.altairis.hold.side=kind==='slam-side';
    run(h,kind==='storm-landing'?'WIND-RIDE LANDING · 7 HP':kind==='break'?'MASH TO ESCAPE':kind.replaceAll('-',' ').toUpperCase()+' · 16 HP / KNOCKDOWN',kind==='break'?115:190,(i,g)=>{
      if(kind==='break'&&i>=38&&i<=62&&(i-38)%6===0)tap(g,'attack');
    },4);
    assert(h.d.altairis.events.some(q=>q.name==='tornado-'+kind),form+' '+kind);
    if(kind==='break')assert.equal(h.p.hp,hp);
    else assert.equal(hp-h.p.hp,kind==='storm-landing'?7:16);
   }
  }
  fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
  const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','15','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Altairis-Tornado-Holds-Gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());return;
 }
 const g=make('normal');g.p.x=1450;g.d.x=1740;g.d.y=60;g.p.face=1;
 if(process.argv.includes('--smoke')){draw(g,'REVIEW · SUMMIT',0);return;}
 run(g,'SUMMIT · THE EMPEROR ARRIVES',95);g.options.ai='live';run(g,'LIVE AI · REINA ENGAGES',200,(i,g)=>{if(i%50===12)tap(g,'attack');if(i%80===28)tap(g,'dodge');if(i%90===22)g.playerMove('shot');});g.options.ai='idle';
 for(const [id,len,label]of [['slice',100,'WING SLICE'],['beak',100,'BEAK LIGHTNING'],['tornado',170,'TWIN WIND ATTACKS'],['return',118,'RETURN DIVE'],['dark',550,'DARKENED SKY'],['crescent',110,'WIND CRESCENT']]){
  g.d.altairis.attack=null;g.d.altairis.groundUntil=0;g.d.altairis.hold=null;g.d.altairis.hazards=[];g.d.altairis.strikes=[];g.d.altairis.gloatDue=false;g.p.x=1450;g.p.y=g.p.floorY=0;g.p.recoil=g.p.speed=g.p.vy=0;g.p.move=null;g.d.x=g.p.x+260;g.d.y=55;g.p.face=1;
  a.altairisStart(g,g.d,id);run(g,label,len,(i,g,e)=>{if(i===20||i===70)tap(g,'dodge');if(i===50)tap(g,'attack');if(e.altairis.hold&&i%8===0)tap(g,'attack');});
 }
 a.altairisGloat(g,g.d);g.d.x=g.p.x+95;g.d.y=0;run(g,'ARROGANT GLOAT · REINA COUNTERS',75,(i,g)=>{if(i===10)tap(g,'attack');});
 // Test-room cue to review all checkpoints without grinding 400 HP.
 g.applyDamage(g.d,400,0,1,'Review phase transition',0,'normal');assert.equal(g.ruins.area,1);
 let target=0,lastY=0,lastProgress=0,failed=0,chaseStart=g.frame;
 for(let i=0;i<3600&&g.ruins.area===1;i++){const p=g.p,s=a.ALTAIRIS_CHASE[target];if(s&&p.y>=s.top-3&&Math.abs(p.x-1120-(s.left+s.right)/2)<125&&Math.abs(p.y-p.floorY)<3){target++;lastProgress=i;}
  const next=a.ALTAIRIS_CHASE[Math.min(target,a.ALTAIRIS_CHASE.length-1)],cx=1120+(next.left+next.right)/2;g.input.x=Math.abs(p.x-cx)>25?Math.sign(cx-p.x):0;
  if(p.y<=p.floorY+2&&p.vy<=0&&!p.leap&&i%6===0)tap(g,'jump');
  if(i%53===20&&p.y<next.top-10)tap(g,'jump');
  if(i%100===40)tap(g,'arrow');
  g.tick();draw(g,'ASCENT · AVOID LIGHTNING AND CLIMB (2× REPLAY)',i,10);
  if(i-lastProgress>420){failed++;lastProgress=i;if(failed>=2)break;}
 }
 g.input.x=0;report.push({label:'Chase traversal',target,area:g.ruins.area,altitude:g.p.y,seconds:(g.frame-chaseStart)/60,events:g.d.altairis.events.slice()});
 // Preserve a transparent checkpoint fallback if the scripted climber misses a jump.
 if(g.ruins.area===1){g.ruins.enter(g,2,72,true);run(g,'CHECKPOINT 3 · TEST-ROOM RESET',60);}
 g.p.x=1340;g.d.x=1590;g.d.y=70;g.d.hp=175;g.d.altairis.attack=null;
 g.p.x=1120+45;g.ruins.windPush(g,-1,150);run(g,'VERTIGO · TEETER AND BRANCH CATCH',170,(i,g)=>{g.input.x=i===20?-1:0;});g.input.x=0;
 g.p.x=1490;g.d.x=1690;g.d.altairis.hold=null;a.altairisGrab(g,g.d,{x:g.p.x,dir:-1,life:100});run(g,'TORNADO CAPTURE · MASH TO ESCAPE',85,(i,g)=>{if(i>=25&&i%7===0)tap(g,'attack');});
 g.d.hp=140;g.d.altairis.attack=null;g.d.altairis.hazards=[];g.d.altairis.strikes=[];a.altairisStart(g,g.d,'maelstrom');
 run(g,'MAELSTROM · FIND THE MOVING EYE',565,(i,g,e)=>{if(e.altairis.eye){const dx=e.altairis.eye.x-g.p.x;g.input.x=Math.abs(dx)>30?Math.sign(dx):0;}},5);g.input.x=0;
 run(g,'EXHAUSTION · STRIKE WHILE GROUNDED',100,(i,g)=>{if(i===0){g.p.x=g.d.x-105;g.p.face=1;}if(i===8||i===37||i===66)tap(g,'attack');});
 // All other forms demonstrate their specific counter or hazard.
 for(const form of ['fire','ice','storm','magnetic','earth']){
  const h=make(form,2);h.p.x=1450;h.d.x=1690;h.d.y=35;
  if(form==='fire'){a.altairisStart(h,h.d,'tornado');run(h,'FIRE PROJECTILE AGAINST WIND',130,(i,h)=>{if(i===5)h.playerMove('shot');});}
  if(form==='ice'){h.applyDamage(h.d,8,0,1,'Ice review hit',0,'ice');a.altairisStart(h,h.d,'slice');run(h,'ICE SLOWS HIS NEXT ATTACK',115,(i,h)=>{if(i===35)tap(h,'attack');});}
  if(form==='storm'){h.d.hp=150;h.applyDamage(h.d,15,0,1,'Storm review hit',0,'storm');a.altairisStart(h,h.d,'beak');run(h,'STORM ABSORPTION · SWITCH FORM TO HURT HIM',120);}
  if(form==='magnetic'){a.altairisStart(h,h.d,'dark');run(h,'MAGNETIC REDIRECT · R2 GROUNDS HIM',150,(i,h)=>{if(i===36)tap(h,'unique');});}
  if(form==='earth'){a.altairisGrab(h,h.d,{x:h.p.x,dir:1,life:100});h.applyDamage(h.d,25,300,1,'Earth review hit',0,'earth');run(h,'EARTH ANCHOR · HEAVY HIT GROUNDS',145,(i,h)=>{if(i===20)tap(h,'attack');});}
 }
 g.d.altairis.attack=null;g.d.altairis.groundUntil=0;g.d.altairis.exhaustUntil=0;g.d.hp=40;g.d.altairis.resolved=true;g.d.altairis.resolveAt=0;a.altairisStart(g,g.d,'maelstrom');run(g,'SECOND MAELSTROM · DESPERATION',550,(i,g,e)=>{if(e.altairis.eye){const dx=e.altairis.eye.x-g.p.x;g.input.x=Math.abs(dx)>24?Math.sign(dx):0;}},10);g.input.x=0;
 g.applyDamage(g.d,400,0,1,'Review finishing damage',0,'normal');run(g,'LAST DIVE · COUNTER PROMPT',260,(i,g,e)=>{if(e.altairis.final?.phase==='prompt'&&g.frame-e.altairis.final.at>=18)tap(g,'attack');});
 assert(g.ruins.done);fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','12','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Altairis-Tempest-Emperor-Gameplay.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());
}
main().catch(e=>{console.error(e);process.exit(1)});
