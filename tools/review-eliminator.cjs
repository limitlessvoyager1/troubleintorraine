/* Capture the actual game's 60Hz update/paint loop. Scripted QA cues plus normal inputs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'eliminator-review'),form=process.argv[3]||'normal',number=Number(process.argv[4]||1),logic=process.argv.includes('--logic'),variant=number===5?'final':'standard';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
let seed=21;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadEliminatorManifests,eliminatorStart,eliminatorPhase,eliminatorGround,eliminatorSpawn,eliminatorCancel};',context);
const a=context.api;
async function init(){
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const img=new context.Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src;});return a.art[f][k]=a.legacySpriteAsset(f,k,d,img);}
 const groups=[...new Set(['eliminator','background','frost','normal',form,'gems','stoneFX','troll','dwarf','spirit'])];
 for(const group of groups){const keys=Object.keys(a.ASSETS[group]??{}).filter(k=>group==='eliminator'?k.startsWith(variant+'/')&&(!/\/(sweep|chop|roll)-/.test(k)||k.endsWith('-'+form)):group==='frost'?['0','wall','vortex','heat','chest','door','shelf'].includes(k):true);for(const k of keys)await load(group,k);}
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>(src.includes('/'+form+'/')||src.includes('/normal/'))&&['idle','walk','run','slash','combo','hurt-torso','hurt-leg','knockdown','dodge','getup','jump','shot','power','stagger'].includes(k)));return {ok:true,json:async()=>m};};
 await a.loadEliminatorManifests();await a.loadReinaStage1();context.fetch=read;
 const img=new context.Image();await new Promise(ok=>{img.onload=ok;img.src='assets/kurogane-metal.png';});a.art.kuroganeMetal=img;
}
const tap=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
async function main(){if(!logic)await init();
 const c=logic?null:createCanvas(1120,630),ctx=c?.getContext('2d'),folder=path.join(out,'frames');if(!logic)fs.mkdirSync(folder,{recursive:true});
 let n=0,report=[];
 function draw(g,label,i){if(logic||i%4)return;a.paint(ctx,g);ctx.save();ctx.resetTransform();ctx.font='bold 14px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#111b2be8';ctx.fillRect(15,107,Math.min(1060,ctx.measureText(label).width+24),24);ctx.fillStyle='#e3f2ff';ctx.fillText(''+label,26,119);ctx.restore();fs.writeFileSync(path.join(folder,'frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',82));}
 function setup(gap=110){const g=new a.Glade({start:'frost',frostArea:0,eliminatorTest:true,eliminatorEncounter:number,gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:'idle'});for(let i=0;i<55;i++)g.tick();const e=g.eliminator.actor;assert(e);const x=1500;Object.assign(g.p,{x,y:a.eliminatorGround(g,x),floorY:a.eliminatorGround(g,x),vy:0,recoil:0,speed:0,face:1,transform:null,down:0,stagger:0,move:null});Object.assign(e,{x:x+gap,y:a.eliminatorGround(g,x+gap),floorY:a.eliminatorGround(g,x+gap),face:-1});return [g,e];}
 function run(g,e,label,len,act){for(let i=0;i<len;i++){act?.(i,g,e);g.tick();draw(g,form.toUpperCase()+' · '+label,i);}report.push({label,gem:g.currentGem(),hp:g.p.hp,enemyHp:e.hp,events:e.eliminator.events.slice(-70)});}
 let [g,e]=setup(175);g.options.ai='live';run(g,e,'LIVE AI · ENGAGE',150,(i,g)=>{if(i<23)g.input.x=1;else g.input.x=0;if([28,60,92,124].includes(i))tap(g,'attack');if(i===118)tap(g,'dodge');});
 [g,e]=setup(105);a.eliminatorStart(g,e,'sword');run(g,e,'SWORD COMBO · BLOCK AND COUNTER',100,(i,g)=>{g.input.guard=i<45;if(i===73)tap(g,'attack');});
 [g,e]=setup(220);a.eliminatorStart(g,e,'grenade');run(g,e,'GRENADE → SWEEP → CHOP',190);assert(e.eliminator.events.some(q=>q.name==='chop'));
 [g,e]=setup(200);a.eliminatorStart(g,e,'grenade');run(g,e,'COUNTERPLAY · ROLL AWAY',160,(i,g,e)=>{g.input.x=e.eliminator.phase==='chop'?-1:0;});assert(e.eliminator.events.some(q=>q.name==='roll'));
 if(form!=='normal'){[g,e]=setup(155);a.eliminatorStart(g,e,'wave');run(g,e,'CANCEL WAVE · GEM LOCK (6s)',100);assert(g.p.eliminatorCancelled>g.frame);[g,e]=setup(155);a.eliminatorStart(g,e,'wave');run(g,e,'JUMP CLEAR OF LOW PULSE',90,(i,g)=>{if(i===25)tap(g,'jump');});}
 if(form==='magnetic'){[g,e]=setup(220);a.eliminatorStart(g,e,'grenade');run(g,e,'MAGNETIC R2 · CATCH AND RETURN GRENADE',200,(i,g)=>{if(i===26)tap(g,'unique');});assert(e.eliminator.events.some(q=>q.name==='magnetic-grenade-return'));}
 if(form==='ice'){[g,e]=setup(100);run(g,e,'ICE R2 · FREEZE LEGS',120,(i,g)=>{if(i===5)tap(g,'unique');if(i===30)tap(g,'attack');});assert(e.eliminator.events.some(q=>q.name==='ice-legs'));}
 if(form==='storm'){[g,e]=setup(100);run(g,e,'OVERLOAD · EIGHT STORM HIT TEST CUE',245,(i,g,e)=>{if(i<64&&i%8===0)g.applyDamage(e,1,0,1,'Storm QA hit',0,'storm');});assert(e.eliminator.events.some(q=>q.name==='overload'));}
 if(number===5){[g,e]=setup(250);a.eliminatorStart(g,e,'jet');run(g,e,'FINAL · JET DASH + TWIN BLADES',126);[g,e]=setup(170);e.hp=140;a.eliminatorStart(g,e,'repair');run(g,e,'FINAL · SELF-REPAIR',205);assert.equal(e.hp,185);}
 [g,e]=setup(105);g.applyDamage(e,1000,0,1,'QA defeat cue',0,form);run(g,e,number===5?'FINAL DESTRUCTION · EXPLOSION':'STANDARD DEFEAT · KNEEL / FIZZ / RETREAT',number===5?90:257);
 fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(report,null,2));if(logic)return;
 const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-framerate','15','-i',path.join(folder,'frame-%05d.jpg'),'-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'clip.mp4')]);if(ff.status!==0)throw Error(ff.stderr.toString());}
main().catch(e=>{console.error(e);process.exit(1);});
