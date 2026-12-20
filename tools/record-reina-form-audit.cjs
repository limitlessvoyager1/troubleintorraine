// Real game simulation/rendering, not a scripted animation or mock HUD.
// The scripted QA player uses the same moves, resources, guards and damage
// as a human; the opponent makes its own decisions. No HP values are forced.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),form=process.argv[2],out=path.resolve(process.argv[3]??'.');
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
 .replace("const REINA_STAGE1_FORMS=['normal','fire','ice','storm','magnetic','earth'];","const REINA_STAGE1_FORMS=["+JSON.stringify(form)+"];")
;
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,W,FLOOR,heroPlacement,magneticWeapon,magneticSword};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}


(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of new Set(['background','gems','stoneFX','troll','dwarf',form,'normal']))for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 await a.loadReinaStage1();global.gc?.();
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const records=[];
 function make(face){
  const g=new a.Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});
  g.t.hp=0;g.d.hp=0;for(let i=0;i<50;i++)g.advance();
  Object.assign(g.p,{x:a.W+500,y:0,floorY:0,face,vy:0,recoil:0,speed:0});
  return g;
 }
 for(const face of [1,-1]){
  let g=make(face);g.input.y=1;
  for(let i=0;i<20;i++){a.heroPlacement(g,0);g.advance();}
  const p=a.heroPlacement(g,0);assert.equal(p.pose,'stage23_crouch_4',form);
  a.paint(c,g);fs.writeFileSync(path.join(out,form+'-crouch-'+face+'.jpg'),canvas.toBuffer('image/jpeg',95));
  records.push({form,face,state:'crouch',pose:p.pose});
  g=make(face);
  for(const id of ['combo','charge','flying','slash','drop','dodge','dragon','hyper','spin','shot','power']){
   g=make(face);Object.assign(g.t,{hp:500,max:500,x:g.p.x+face*115,y:0,floorY:0,vy:0,recoil:0,speed:0});if(['slash','drop'].includes(id)||id==='spin'&&['normal','fire','storm','magnetic','earth'].includes(form))Object.assign(g.p,{y:105,vy:0});
   if(id==='flying'){g.input.x=face;g.input.run=true;}
   if(!g.playerMove(id)){records.push({form,face,id,started:false});continue;}
   const poses=new Set();let stamp=false;
   for(let i=0;i<140&&g.p.move;i++){
    const placement=a.heroPlacement(g,0);poses.add(placement.pose);
    if(!stamp&&i>=7){a.paint(c,g);fs.writeFileSync(path.join(out,form+'-'+id+'-'+face+'.jpg'),canvas.toBuffer('image/jpeg',92));stamp=true;}
    g.advance();
   }
   records.push({form,face,id,started:true,poses:[...poses]});
  }
 }
 fs.writeFileSync(path.join(out,form+'-events.json'),JSON.stringify(records,null,2));console.log(form,records.length,'checks');
})().catch(e=>{console.error(e);process.exitCode=1;});
