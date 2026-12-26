/* Moonveil River — one connected night journey, using the game's land and
 * underwater combat engines. Time advances in tick(), never in paint(). */
'use strict';
const moonStone=(l,r,y=0,kind='moonstone')=>ruinsStone(l,r,y,kind,y-42);
const MOONVEIL_AREAS=[
 {id:'landing',name:'Lantern Ferry Landing',hint:'Follow the dock. The lanterns go dark as spirits approach.',floor:-16,water:[315,470],gem:'normal'},
 {id:'reeds',name:'Silver Reed Shallows',hint:'Knee-deep water slows movement. Fire burns reeds; Storm electrifies water (R2).',floor:-30,water:[270,505],gem:'fire',alternate:'storm'},
 {id:'mirror',name:'Mirror Pools',hint:'Look below the surface: reflections reveal otherwise invisible footholds.',floor:0,water:[300,590],gem:'normal'},
 {id:'willow',name:'Weeping Willow Bend',hint:'Up beneath a glowing branch to grab; Jump releases. Branches provide cover.',floor:-20,water:[340,487],gem:'normal'},
 {id:'bamboo',name:'Bamboo Forest',hint:'Follow the leaf-littered bank and climb the exposed bamboo roots.',floor:24,water:[400,540],gem:'normal'},
 {id:'falls',name:'Moonbow Falls',hint:'Ice + R2 freezes the waterfall into steps. Wet rock is slippery.',floor:-35,water:[365,570],gem:'ice'},
 {id:'shrine',name:'Drowned Shrine',hint:'Wait for low water or use Magnetic / Earth + R2 to raise footholds.',floor:-16,water:[305,535],gem:'magnetic',alternate:'earth'},
 {id:'depths',name:'The Silent Depths',hint:'Swim toward the far arch. Up at the far opening to surface.',underwater:true},
 {id:'rapids',name:'Rapids Run',hint:'Stay on the raft! Jump over rocks and duck / dodge falling trees.',raft:true,water:[270,610]},
 {id:'undercroft',name:'Glowcap Undercroft',hint:'The raft drifts through the dark. Watch for spirits and hidden rocks.',raft:true,water:[370,575],dark:true},
 {id:'riverside',name:'Moonlit Riverside',hint:'Disembark beneath luminous fruit trees and follow the river bank.',floor:-18,water:[350,505]},
 {id:'bridge',name:'Moonlit Bridge',hint:'Cross the old bridge to reach the clearing.',floor:195,water:[455,600]},
 {id:'arena',name:'Moonlit Riverside · Clearing',hint:'Defeat Veldumar. Break his rituals with one heavy or three light hits.',floor:19,water:[340,490],arena:true}
].map((a,i)=>({...a,screen:i+1,exit:a.floor??0,stone:[]}));
const MOONVEIL_ART=Object.fromEntries(MOONVEIL_AREAS.map(a=>[a.id,{src:'assets/moonveil-river/'+a.id+'.webp'}]));
Object.assign(MOONVEIL_ART,{riverBoulder:{src:'assets/moonveil-river/river-boulder.webp'},reedFlame:{src:'./fx-ground-burn.webp'},reedFlameTongue:{src:'./fx-flame-stream.webp'},reedsChannel:{src:'assets/moonveil-river/reeds-channel.webp'},fallsFrozen:{src:'assets/moonveil-river/falls-frozen.webp'},rapidsChannel:{src:'assets/moonveil-river/rapids-channel.webp'},undercroftChannel:{src:'assets/moonveil-river/undercroft-channel.webp'},boat:{src:'./marsh-prop-boat.webp'},log:{src:'./marsh-prop-log.webp'},reedProp:{src:'assets/moonveil-river/reed-prop.webp'},raftProp:{src:'assets/moonveil-river/raft-prop.webp'},bellProp:{src:'assets/moonveil-river/bell-prop.webp'},gateProp:{src:'assets/moonveil-river/gate-prop.webp'},iceProp:{src:'assets/moonveil-river/ice-prop.webp'},stoneProp:{src:'assets/moonveil-river/stone-prop.webp'},root:{src:'assets/jungle-trunk.webp'},rock:{src:'assets/jungle-rock0.webp'}});
for(const name of SHADE_FILES)MOONVEIL_ART['shade-'+name]={src:'assets/shade/'+name+'.png'};
const MOON_SPIRIT_TYPES=['fire','ice','storm','earth','hollow'];
const MOON_SPIRIT_MANIFESTS={};
const moonSpiritDirectory=type=>'assets/moonveil-'+type+'-spirit/';
for(const type of MOON_SPIRIT_TYPES)for(const move of ['idle','attack','hurt','defeat'])MOONVEIL_ART['spirit'+move[0].toUpperCase()+move.slice(1)+'_'+type]={src:moonSpiritDirectory(type)+move+'.png'};
async function loadMoonSpiritManifests(){
 await loadShadeAtlas();
 await Promise.all(MOON_SPIRIT_TYPES.map(async type=>{
  // File mode mirrors the packaged manifest, like Reina's offline atlas.
  const manifest=typeof location!=='undefined'&&location.protocol==='file:'?
   {cell:[256,256],baseline:236,centerX:128,idleHeight:172,moves:Object.fromEntries(['idle','attack','hurt','defeat'].map(name=>[name,{file:name+'.png',frames:name==='hurt'?6:12,cols:6,loop:name==='idle'}]))}:
   await fetch(moonSpiritDirectory(type)+'manifest.json').then(r=>{if(!r.ok)throw Error('Moonveil spirit manifest '+type);return r.json();});
  MOON_SPIRIT_MANIFESTS[type]=manifest;
 }));
}
function moonSpiritFrame(g,s){
 // Frostspire's ice spirits reuse these full animation atlases rather than the single legacy drawing.
 if(!g.ruins?.moonveil&&!g.ruins?.frost)return null;
 const manifest=MOON_SPIRIT_MANIFESTS[s.type];if(!manifest)return null;
 const m=s.move,f=g.frame;
 const name=s.death?'defeat':s.stun>f?'hurt':m&&['lob','slap','drain','possess'].includes(m.id)?'attack':'idle';
 const move=manifest.moves[name]??manifest.moves.idle,image=art.moonveil?.['spirit'+name[0].toUpperCase()+name.slice(1)+'_'+s.type]?.image??art.moonveil?.['spiritIdle_'+s.type]?.image;
 if(!image)return null;
 const [cellW,cellH]=manifest.cell,age=Math.max(0,g.visualFrame-s.born);
 const elapsed=m?f-m.start:0;
 const i=name==='idle'?Math.floor(age/5)%move.frames:name==='defeat'?Math.min(move.frames-1,Math.floor((f-s.death.at)/3)):name==='hurt'?Math.min(move.frames-1,Math.floor((f-(s.hurtAt??f))/2)):elapsed<m.tell?Math.min(3,Math.floor(elapsed/Math.max(1,m.tell)*4)):4+Math.min(7,Math.floor((elapsed-(m.tell??0))/Math.max(1,(m.end??f+30)-m.start-(m.tell??0))*8));
 const previous=(i+move.frames-1)%move.frames;
 return {image,sx:(i%move.cols)*cellW,sy:Math.floor(i/move.cols)*cellH,previousX:(previous%move.cols)*cellW,previousY:Math.floor(previous/move.cols)*cellH,mix:name==='idle'&&age%5<1&&age>=5?.18:0,cellW,cellH,scale:SPIRIT.height/manifest.idleHeight,baseline:manifest.baseline,centerX:manifest.centerX,name,i};
}
const moonRand=n=>{const x=Math.sin(n*127.19+28.41)*43758.5453;return x-Math.floor(x);};
const moonTide=t=>Math.sin(t*Math.PI*2/540)*52;
// Artist-reviewed contact contours in screen pixels (x, y), sampled along
// the foreground traversable bank, not the distant shore or waterline.
const MOON_GROUND_CONTACT={
 landing:[[0,493],[170,492],[410,496],[700,495],[1120,496]],
 reeds:[[0,500],[120,503],[480,507],[850,502],[1120,503]],
 willow:[[0,495],[270,497],[575,494],[850,493],[1120,495]],
 bamboo:[[0,460],[180,455],[360,451],[600,446],[870,439],[1120,432]],
 riverside:[[0,462],[185,462],[340,462],[485,462],[540,539],[750,552],[960,560],[1120,558]],
 bridge:[[0,425],[72,365],[135,310],[200,294],[285,289],[480,283],[690,284],[880,290],[1120,298]],
 arena:[[0,465],[200,463],[410,455],[650,455],[870,460],[1120,465]]
};
const moonContour=(profile,x)=>{
 const i=profile.findIndex(([px])=>px>=x);if(i<=0)return FLOOR-profile[i<0?profile.length-1:0][1];
 const [l,y]=profile[i-1],[r,z]=profile[i];return FLOOR-(y+(z-y)*clamp((x-l)/(r-l),0,1));
};
const moonReflection=[moonStone(230,383,-6,'reflection'),moonStone(448,600,6,'reflection'),moonStone(660,810,-12,'reflection'),moonStone(864,970,0,'reflection')];
const moonWildlife=(n,i)=>Array.from({length:n},(_,j)=>({home:moonRand(j+101*i)*W,y:120+moonRand(j+37+i*139)*340,seed:moonRand(j+9+i*91)*Math.PI*2,speed:.15+moonRand(j+82)*.38,kind:j%7===0?'ominous':j%4===0?'wisp':'firefly'}));
const moonDockLights=[{x:145,y:173},{x:242,y:175},{x:342,y:172},{x:443,y:176},{x:545,y:198},{x:646,y:222},{x:752,y:235}];
const moonReedPatches=[{x:185,w:118},{x:390,w:148},{x:640,w:165},{x:895,w:145}];
const MOON_REED_BURN=62,MOON_FREEZE_TICKS=88,MOON_METAL_RISE=60;
const moonReedAge=(r,q)=>r.time-(r.burned.get(q.x)??Infinity);
const moonReedCleared=(r,q)=>moonReedAge(r,q)>=MOON_REED_BURN;
const moonFreezeProgress=r=>r.ice?clamp((r.time-r.iceAt)/MOON_FREEZE_TICKS,0,1):0;
const moonFreezeFront=r=>H*moonFreezeProgress(r);
const moonIceSteps=[moonStone(227,309,-9,'ice'),moonStone(399,486,41,'ice'),moonStone(593,676,89,'ice'),moonStone(745,827,146,'ice')];
const moonMetalSteps=[moonStone(313,397,144,'bell'),moonStone(470,676,137,'gate'),moonStone(782,866,144,'bell')];
const moonMetalProgress=(r,i)=>clamp((r.time-(r.metalAt[i]??Infinity))/MOON_METAL_RISE,0,1);
const moonRaftDeck=(r,x)=>r.top-Math.tan(r.angle??0)*(x-r.x);
function moonRaftPose(time,dark){
 const wave=dark?.42:1;
 return {x:560+Math.sin(time*.032)*13*wave,top:25+(Math.sin(time*.074)*7+Math.sin(time*.037)*4)*wave,angle:(Math.sin(time*.051)*.044+Math.sin(time*.091)*.022)*wave};
}
const moonWillows=[{x:360,y:43,len:218},{x:670,y:25,len:244},{x:922,y:50,len:200}];
const MOON_GRAB_TICKS=24,MOON_WILLOW_LIMIT=1.05,MOON_WILLOW_GRAVITY=.0065;
// The branch is a damped pendulum. Directional input adds energy only
// when moving with it near the bottom; gravity always wins near either
// apex. The energy ceiling keeps the full arc within the camera-safe
// range without pinning her against a mechanical stop.
function moonSwingAdvance(s,input){
 const old=s.angle,k=MOON_WILLOW_GRAVITY;
 const pump=s.velocity*input>0?input*.0018*Math.max(0,1-Math.abs(old)/.72)**2:0;
 const cap=Math.sqrt(Math.max(0,2*k*(Math.cos(old)-Math.cos(MOON_WILLOW_LIMIT))));
 const v=clamp((s.velocity+pump)*.9992,-cap,cap);
 const step=v-.5*k*Math.sin(old);
 s.angle=clamp(old+step,-MOON_WILLOW_LIMIT,MOON_WILLOW_LIMIT);
 // Velocity Verlet: at a real turning point the restoring acceleration
 // carries her immediately back, even if the same direction is held.
 s.velocity=s.angle!==old+step?0:step-.5*k*Math.sin(s.angle);
 // The drawing phase is actual travel, so legs cease progressing at
 // zero movement and resume continuously on the return.
 s.poseTravel=(s.poseTravel??0)+Math.abs(s.angle-old);
}
function moonSwingFrame(s){
 return Math.floor((s.poseTravel??0)*12/(2*MOON_WILLOW_LIMIT)+1e-8)%12;
}
function moonWillowTip(s){return [s.branch.x+Math.sin(s.angle)*s.branch.len,s.branch.y+Math.cos(s.angle)*s.branch.len];}
function moonWillowAsset(form,name,index){
 // Never borrow a legacy sprite or another form if a cel is still loading.
 // Prefer a neighboring drawing from the same move and same current form.
 const row=art?.[form],asset=row?.['stage23_'+name+'_'+index];
 if(asset)return {asset,i:index};
 for(let d=1;d<12;d++)for(const i of [index-d,index+d]){
  const next=i>=0&&i<12?row?.['stage23_'+name+'_'+i]:null;
  if(next)return {asset:next,i};
 }
 return {asset:null,i:index};
}
function moonWillowReady(form){
 const row=art?.[form];
 return ['willow-grab','willow-swing'].every(name=>Array.from({length:12},(_,i)=>row?.['stage23_'+name+'_'+i]).every(Boolean));
}
function moonWillowCel(g,s){
 const age=Math.max(0,g.frame-s.started),grab=age<MOON_GRAB_TICKS;
 const i=grab?Math.min(11,Math.floor(age/2)):moonSwingFrame(s);
 const form=g.currentGem(),name=grab?'willow-grab':'willow-swing';
 return {...moonWillowAsset(form,name,i),grab,form,name};
}
function moonWillowPlacement(g,s){
 const {asset,grab,i}=moonWillowCel(g,s),p=g.p,tip=moonWillowTip(s);
 const hand=asset?.grip??[(asset?.px??0)+35,(asset?.py??0)-230];
 const scale=asset?.scale??166/216,foot=asset?.footY??asset?.py??0;
 const mirror=s.face<0,sign=mirror?-1:1;
 const tilt=grab?0:-s.angle*.48;
 const dx=((asset?.px??0)-hand[0])*scale*sign,dy=(foot-hand[1])*scale;
 const fx=tip[0]+dx*Math.cos(tilt)-dy*Math.sin(tilt),fy=tip[1]+dx*Math.sin(tilt)+dy*Math.cos(tilt);
 // First six drawings reach for the tip. From frame 6 onward she is
 // attached by the hand, and the same anchor drives physical placement.
 const u=grab?clamp(i/6,0,1):1;
 const ease=u*u*(3-2*u);
 const x=s.fromX+(fx-s.fromX)*ease,y=s.fromY+(fy-s.fromY)*ease-15*Math.sin(Math.PI*u);
 return {asset,grab,i,hand,tilt,mirror,x,y,tip,attached:!grab||i>=6};
}
// Release uses the exact last hanging cel, then the matching current-form
// grab drawings in reverse (open/retract the arm) across the ballistic arc.
// The original pose is retained on the first release tick. No jump atlas
// lookup is allowed here: Normal's generic jump still uses legacy artwork.
function moonWillowReleasePlacement(g,r=g.ruins?.willowRelease){
 if(!r)return null;
 const p=g.p,age=Math.max(0,g.frame-r.started),form=g.currentGem();
 const hold=age<3,name=hold?r.name:'willow-grab';
 const u=clamp((age-3)/Math.max(1,r.duration-3),0,.999999);
 const i=hold?r.i:Math.max(0,r.lastGrab-Math.floor(u*(r.lastGrab+1)));
 const cel=moonWillowAsset(form,name,i),asset=cel.asset;
 return {...cel,form,name,age,mirror:(hold?r.face:p.face)<0,tilt:r.tilt*Math.max(0,1-age/18),
  x:ruinsLocal(p.x)+(r.edgeOffset??0)*Math.max(0,1-age/10),y:FLOOR-p.y,active:true};
}
// Keep the world (including branch and collision geometry) at native scale.
 // Only the view pans. The horizontal dead zone gives shoulders, sword and
 // hair room through grab, swing, release and normal locomotion.
const MOON_WILLOW_MARGIN=80,MOON_WILLOW_DEAD_ZONE=165;
function moonSpriteHorizontalBounds(asset,x,mirror,tilt,pivotX=asset?.px,pivotY=asset?.py){
 if(!asset?.image&&!asset?.source)return [x-110,x+110];
 const width=asset.frameWidth??asset.image.width,height=asset.frameHeight??asset.image.height;
 const sx=asset.scale*(mirror?-1:1)*(asset.widthScale??1),sy=asset.scale;
 const xs=[0,width].flatMap(u=>[0,height].map(v=>x+(u-pivotX)*sx*Math.cos(tilt)-(v-pivotY)*sy*Math.sin(tilt)));
 return [Math.min(...xs),Math.max(...xs)];
}
function moonWillowCameraShift(g){
 if(g.ruins?.areaInfo.id!=='willow')return 0;
 const p=g.p,x=ruinsLocal(p.x),s=g.ruins.swing;
 let bounds=[x-110,x+110],focus=x;
 if(s){
  const q=moonWillowPlacement(g,s);
  focus=q.x;
  bounds=q.attached?moonSpriteHorizontalBounds(q.asset,q.tip[0],q.mirror,q.tilt,...q.hand):moonSpriteHorizontalBounds(q.asset,q.x,q.mirror,0);
 }else if(g.ruins.willowRelease){
  const q=moonWillowReleasePlacement(g);
  focus=q.x;bounds=moonSpriteHorizontalBounds(q.asset,q.x,q.mirror,q.tilt,q.asset?.px,q.asset?.footY??q.asset?.py);
 }else if(art.normal?.idle){
  const q=heroPlacement(g,W);
  bounds=moonSpriteHorizontalBounds(q.key,q.x,q.mirror,q.tilt??0);
 }
 const shift=clamp(focus,MOON_WILLOW_DEAD_ZONE,W-MOON_WILLOW_DEAD_ZONE)-focus;
 return clamp(shift,MOON_WILLOW_MARGIN-bounds[0],W-MOON_WILLOW_MARGIN-bounds[1]);
}
// Normal willow art was isolated from a pale studio backdrop. Its soft
// gray matte remains visible on dark scenery, including between the legs.
// Decontaminate only those near-neutral, non-opaque pixels in the two
// Normal willow sheets. Preserve fully opaque details and colored edges;
// metal highlights adjacent to a genuinely opaque silver core are kept.
function moonWillowMatte(data,w,h){
 const src=new Uint8ClampedArray(data);
 const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,a=src[i+3];
  if(a===0||a>=250)continue;
  const hi=Math.max(src[i],src[i+1],src[i+2]),lo=Math.min(src[i],src[i+1],src[i+2]),chroma=hi-lo;
  let matte=smooth(145,188,lo)*(1-smooth(20,42,chroma))*(1-smooth(245,250,a));
  if(matte<=0)continue;
  // A silver sword edge, buckle, or other opaque neutral highlight has
  // an opaque near-neutral core nearby. Pale backdrop doesn't.
  let metal=false;
  for(let dy=-2;dy<=2&&!metal;dy++)for(let dx=-2;dx<=2;dx++){
   if(dx*dx+dy*dy>5||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
   const j=((y+dy)*w+x+dx)*4;
   const low=Math.min(src[j],src[j+1],src[j+2]);
   if(src[j+3]>=250&&low>=145&&Math.max(src[j],src[j+1],src[j+2])-low<31){metal=true;break;}
  }
  if(metal)matte*=.18;
  data[i+3]=Math.round(a*(1-matte));
 }
 return data;
}
const moonWillowCleanArt=new WeakMap();
function moonWillowNormalAsset(a){
 if(moonWillowCleanArt.has(a))return moonWillowCleanArt.get(a);
 const image=a.image,canvas=document.createElement('canvas');
 canvas.width=image.width;canvas.height=image.height;
 const c=canvas.getContext('2d');c.drawImage(image,0,0);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height);
 moonWillowMatte(pixels.data,canvas.width,canvas.height);c.putImageData(pixels,0,0);
 const clean={...a,image:canvas,source:undefined,effectSource:undefined};
 moonWillowCleanArt.set(a,clean);return clean;
}
function moonPaintWillowHero(c,g,offset){
 const s=g.ruins?.swing,r=g.ruins?.willowRelease;if(!s&&!r)return false;
 const q=s?moonWillowPlacement(g,s):moonWillowReleasePlacement(g,r);
 if(!q.asset)return false; // no real art in headless collision tests
 const form=g.currentGem(),a=form==='normal'?moonWillowNormalAsset(q.asset):form==='fire'&&g.ragingFlames?infernalBody(q.asset):q.asset,shift=W-offset;
 // Pivot about the same foot contact for all three phases. The held
 // calculation supplies the exact transformed foot pivot derived from
 // the fist anchor, so release tick zero is pixel-aligned with the swing.
 const key={...a,py:a.footY??a.py},x=q.x+shift,y=q.y,tilt=q.tilt??0;
 const placement={key,pose:'willow-'+(s?(q.grab?'grab':'swing'):'release'),form,x,y,placedY:y,mirror:q.mirror,tilt};
 c.save();
 // Keep the normal per-form aura throughout, instead of bypassing it on
 // the hanging sprite, with the same independent long Magnetic weapon.
 if(form==='earth')paintEarthAura(c,g,placement,false);else if(form!=='normal')formAura(c,g,x,y,form,false,placement);
 sprite(c,key,x,y,q.mirror,tilt);
 if(form==='magnetic'&&key.magneticHover)paintMagneticFreeBlade(c,g,offset,placement);
 if(form==='earth')paintEarthAura(c,g,placement,true);else if(form!=='normal')formAura(c,g,x,y,form,true,placement);
 c.restore();return true;
}
const MOONVEIL_DEPTHS=7,MOONVEIL_RAPIDS=8,MOONVEIL_CAVE=9;
class MoonveilRun extends RuinsRun{
 get moonveil(){return true;}
 get areas(){return MOONVEIL_AREAS;}
 enter(g,index,entryX=72){
  if(this.shadeHold)shadeFree(g);shadeRestore(g.p);
  this.morwen=null;this.bound=null;this.blind=0;this.immuneChain=0;this.chainFree=this.missAt=-Infinity;this.witchIce=0;
  super.enter(g,index,entryX);
  // Reset the actual existing spirit/projectile systems, not a parallel combat simulation.
  setupRuinsSpirits(g,this,-1);this.spirits=[];this.lanterns=[];
  setupRuinsGuardians(g,this,-1);this.guardians=[];setupRuinsSnakes(g,this,-1,false);
  g.p.transform=null;
  const a=this.areaInfo;this.started=g.frame;this.time=0;this.tide=0;this.off=0;this.burned=new Map();this.electrified=-1;
  this.ice=false;this.iceAt=Infinity;this.metal=0;this.metalAt=[];this.earth=false;this.swing=null;this.willowRelease=null;this.slipping=0;this.raft=null;
  this.wisps=moonWildlife(a.dark?30:66,index+1);this.boardSplashes=[];this.immuneUntil=0;this.events=[];this.lastMove=null;this.lastAction=-Infinity;
  this.stone=[];this.ledger=[];this.pending=[];this.done=false;this.up=false;this.protected=g.frame+45;
  const base=a.floor??0;
  const ground=(l=0,r=W,y=base)=>({...moonStone(l,r,y,'ground'),profile:l===0&&r===W?MOON_GROUND_CONTACT[a.id]:null});
  if(a.id==='mirror'){
   this.stone=[ground(0,220),...moonReflection,ground(970,W)];
   this.pending=[{x:575,type:'hollow',reveal:125},{x:815,type:'ice',reveal:150}];
  }else if(a.id==='falls'){
   this.stone=[ground(0,290),moonStone(270,465,18),moonStone(455,655,65),moonStone(645,818,116),moonStone(800,930,175),ground(920,W,212)];
  }else if(a.id==='shrine'){
   this.stone=[ground(0,240),ground(940,W),moonStone(230,380,-18,'tide'),moonStone(466,596,-38,'tide'),moonStone(688,838,-15,'tide')];
  }else if(a.id==='bridge'){
   this.stone=[ground()];
  }else if(a.raft){
   this.raft={...moonRaftPose(0,a.dark),travel:0,events:[],next:1,hazards:[]};
   this.stone=[moonStone(300,820,25,'raft')];entryX=430;
  }else this.stone=[ground()];
  if(a.id==='landing')this.pending=[{x:590,type:'hollow',reveal:220},{x:875,type:'ice',reveal:230}];
  if(a.id==='reeds')this.pending=[{x:390,type:'fire',reveal:118},{x:640,type:'storm',reveal:118},{x:895,type:'hollow',reveal:118}];
  if(a.id==='willow')this.pending=[{x:790,type:'hollow',shade:true,reveal:390}];
  if(a.id==='bamboo')this.pending=[{x:530,type:'earth',reveal:230},{x:875,type:'storm',reveal:160}];
  if(a.id==='shrine')this.pending=[{x:780,type:'hollow',reveal:220}];
  if(a.id==='bridge')this.pending=[{x:760,type:'storm',reveal:190}];
  g.necroMotion=null;g.skeletonWarriors=[];g.wildDemons=[];
  if(!this.forest&&g.options.ai!=='idle'&&!this.cleared.has(index)){
   if(a.arena)g.necroMotion=new VeldumarFight(g,this);
   if(a.id==='bamboo')g.skeletonWarriors.push(new SkeletonWarrior(g,ruinsWorld(680),{ground:x=>this.ledgeTop(this.stone[0],ruinsLocal(x))}));
   if(a.id==='riverside')g.wildDemons.push(new MoonBeast(g,null,'were-demon',ruinsWorld(795)));
  }
  if(g.options.ai==='idle'||this.cleared.has(index))this.pending=[];
  for(const e of this.pending)e.seen=null;
  const s=this.solids(g).find(s=>entryX>=s.left&&entryX<=s.right);
  const startY=s?this.ledgeTop(s,entryX):base;Object.assign(g.p,{x:ruinsWorld(entryX),y:startY,floorY:startY});
  this.entry=this.safe={x:g.p.x,y:g.p.y};
  if(a.underwater){g.underwaterTest=new MoonveilDive(g,this);return;}
 }
 immune(g,element,owner,resist=false){
  if(!ruinsElement[g.currentGem()]?.includes(element))return false;
  if((this.immuneUntil??0)<=g.frame){
   const actor=resist?g.p:owner??g.p;this.immuneUntil=g.frame+30;
   g.fx('number',actor.x,actor.y+(actor===g.p?185:SPIRIT.height+19),{label:resist?'RESIST':'IMMUNE',life:30,which:'immune'});
  }
  return true;
 }
 get floorHeight(){return this.areaInfo.floor??0;}
 onDock(p){return this.areaInfo.id==='riverside'&&ruinsLocal(p.x)<=485;}
 ledgeTop(s,x){return s.kind==='raft'&&this.raft?moonRaftDeck(this.raft,x):s.profile?moonContour(s.profile,x):s.top;}
 surfaceAt(g,x,y=Infinity){return this.solids(g).filter(s=>x>=s.left-.01&&x<=s.right+.01&&this.ledgeTop(s,x)<=y+.6).sort((a,b)=>this.ledgeTop(b,x)-this.ledgeTop(a,x))[0];}
 floor(g,p,next){
  if(p!==g.p)return;
  const x=ruinsLocal(p.x);
  // The raft can rise through a descending actor between ticks. Its deck
  // remains the landing surface throughout the jump, including wave crests.
  if(this.raft){p.floorY=moonRaftDeck(this.raft,x);return;}
  const s=this.surfaceAt(g,x,p.y);p.floorY=s?this.ledgeTop(s,x):-340;
 }

 solids(g){
  let s=this.stone.filter(s=>s.kind!=='tide'||this.tide<15);
  if(this.areaInfo.id==='falls'&&this.ice)s=s.concat(moonIceSteps.filter(q=>moonFreezeFront(this)>=FLOOR-q.top+28));
  if(this.areaInfo.id==='shrine'){
   if(this.metal)s=s.concat(moonMetalSteps.filter((q,i)=>i<this.metal&&moonMetalProgress(this,i)>=1));
   if(this.earth)s=s.concat([moonStone(253,430,10,'earth'),moonStone(474,650,16,'earth'),moonStone(708,920,10,'earth')]);
  }
  return s;
 }
 travel(g,p,next){
  if(p!==g.p)return next;
  if(this.swing)return p.x;
  let delta=(next-p.x)*(shadeActive(g)?.8:1)*(this.witchIce>g.frame?.6:1),x=ruinsLocal(p.x);
  if(this.areaInfo.id==='reeds'&&onFloor(p)&&x>130&&x<1010){
   const reed=moonReedPatches.find(q=>Math.abs(q.x-x)<q.w/2&&!moonReedCleared(this,q));
   delta*=reed?.57:.80;
  }
  if(this.areaInfo.id==='falls'&&onFloor(p)&&moonFreezeFront(this)<FLOOR-p.y)delta*=.87;
  if(this.raft){
   const r=this.raft,to=clamp(p.x+delta,ruinsWorld(r.x-248),ruinsWorld(r.x+248));
   if(onFloor(p)&&p.vy<=0){p.y=p.floorY=moonRaftDeck(r,ruinsLocal(to));}
   return to;
  }
  const to=this.move(g,p,clamp(p.x+delta,W+36,W*2-30));
  // While walking, follow the continuous bank contour; jumps remain ballistic.
  const s=this.surfaceAt(g,x,p.y),nx=ruinsLocal(to);
  if(s?.profile&&onFloor(p)&&nx>=s.left&&nx<=s.right&&Math.abs(p.y-this.ledgeTop(s,x))<1.5&&p.vy<=0){
   p.floorY=p.y=this.ledgeTop(s,nx);
  }
  return to;
 }
 cover(g,x,y,dx,dy){
  if(this.areaInfo.id==='willow'){
   for(const b of moonWillows){
    const hit=segmentBoxEntry(x,y,dx,dy,ruinsWorld(b.x-23),ruinsWorld(b.x+23),-20,185);
    if(hit!==null)return hit;
   }
  }
  return super.cover(g,x,y,dx,dy);
 }
 action(g,kind,pressed){
  const h=this.shadeHold;
  if(h){
   if(kind==='attack'){
    if(pressed&&!h.pressed&&h.breakAt==null&&++h.mash>=8)h.breakAt=g.frame;
    h.pressed=pressed;
   }
   return true;
  }
  if(!pressed)return false;
  if(this.swing){
   if(kind==='jump'||kind==='dodge'){this.releaseSwing(g);return true;}
   return true;
  }
  if(kind==='unique'&&this.invoke(g))return true;
  return false;
 }
 invoke(g){
  const form=g.currentGem(),x=ruinsLocal(g.p.x),a=this.areaInfo.id,p=g.p,f=g.frame;
  if(p.hp<=0||p.stagger>f||this.respawn||f-this.lastAction<32)return false;
  if(a==='reeds'&&form==='fire'){
   const near=moonReedPatches.filter(q=>Math.abs(q.x-x)<280&&!this.burned.has(q.x));
   if(!near.length)return false;
   for(const q of near)this.burned.set(q.x,this.time);
   this.notice(g,'REEDS IGNITING · FIRE SPREADING');
  }else if(a==='reeds'&&form==='storm'){
   this.electrified=f+145;this.notice(g,'SHALLOWS ELECTRIFIED');
   for(const e of this.spirits.filter(e=>e.hp&&Math.abs(e.x-p.x)<430))g.applyDamage(e,24,65,Math.sign(e.x-p.x)||1,'Electrified shallows',0,'storm');
   for(const q of this.pending)if(Math.abs(q.x-x)<430)q.seen=f-36;
  }else if(a==='falls'&&form==='ice'&&!this.ice){
   this.ice=true;this.iceAt=this.time;this.notice(g,'FREEZING THE FALLS · ICE SPREADING');
  }else if(a==='shrine'&&form==='magnetic'&&this.metal<3){
   this.metalAt.push(this.time);this.metal++;this.notice(g,this.metal===2?'MAGNETIC · LIFTING SUNKEN GATE':'MAGNETIC · LIFTING BRONZE BELL');
  }else if(a==='shrine'&&form==='earth'&&!this.earth){
   this.earth=true;this.notice(g,'STONE STEPS RAISED');
  }else return false;
  this.lastAction=f;g.sound?.('ruinsGate');return true;
 }
 notice(g,v){this.flash={until:g.frame+125,text:v,color:'#9feaff'};g.log?.(v);}
 releaseSwing(g){
  const s=this.swing;if(!s)return;
  const p=g.p,q=moonWillowPlacement(g,s);
  this.swing=null;
  // Snap the physical origin to the last rendered foot anchor, not an
  // unrelated normal jump pose. The camera keeps its real sprite bounds.
  p.x=ruinsWorld(clamp(q.x,36,W-30));p.y=FLOOR-q.y;p.face=s.face;
  const floor=this.surfaceAt(g,ruinsLocal(p.x));p.floorY=floor?this.ledgeTop(floor,ruinsLocal(p.x)):this.floorHeight;
  p.vy=270+Math.max(0,Math.cos(s.angle)*120);p.recoil=Math.cos(s.angle)*s.velocity*420;p.double=false;p.jumpStart=g.frame;
  const gravity=g.jumpGravity(),height=Math.max(0,p.y-p.floorY),duration=Math.max(15,Math.ceil(HZ*(p.vy+Math.sqrt(p.vy*p.vy+2*gravity*height))/gravity));
  this.willowRelease=p.hp>0&&p.stagger<=g.frame?{started:g.frame,duration,face:s.face,tilt:q.tilt,i:q.i,name:q.grab?'willow-grab':'willow-swing',lastGrab:q.grab?q.i:11,edgeOffset:q.x-ruinsLocal(p.x)}:null;
 }
 spawn(g,q){
  if(q.creature||!MOON_SPIRIT_TYPES.includes(q.type))return null;
  const e=makeSpirit(g,q.type,ruinsWorld(q.x),q.y??(this.areaInfo.floor??0)+45);
  if(q.shade)shadeInit(e);
  if(this.raft){e.y=-80;e.spirit.home=moonRaftDeck(this.raft,q.x)+12;e.spirit.born=g.frame-SPIRIT.spawn;e.moonBoard={start:g.frame,x:e.x,dir:q.x>560?-1:1};}
  this.spirits.push(e);this.ledger.push({frame:g.frame,type:q.shade?'shade':q.type,x:q.x});g.sound?.('spiritWhisper');return e;
 }
 updateAmbush(g){
  const x=ruinsLocal(g.p.x);
  for(const q of this.pending){
   if(q.fired)continue;
   const fire=this.areaInfo.id==='reeds'&&this.burned.has(moonReedPatches.find(v=>Math.abs(v.x-q.x)<10)?.x);
   if(q.seen===null&&(Math.abs(q.x-x)<q.reveal||fire||this.areaInfo.id==='landing'&&this.time>240))q.seen=g.frame;
   if(q.seen!==null&&g.frame-q.seen>=(this.areaInfo.id==='mirror'?75:35)){
    q.fired=true;this.spawn(g,q);
   }
  }
  if(this.areaInfo.id==='landing'){
   // approach causes the chain of paper lamps to go out from east to west.
   const start=this.pending.find(v=>v.seen!==null)?.seen;
   if(start!==undefined)this.off=clamp(1+Math.floor((g.frame-start)/31),0,moonDockLights.length);
  }
 }
 tickRaft(g,update){
  const p=g.p,r=this.raft,f=g.frame;
  const duration=this.areaInfo.dark?780:1140;
  r.travel+=this.areaInfo.dark?2.5:6.8;
  const oldX=r.x,oldDeck=moonRaftDeck(r,ruinsLocal(p.x)),grounded=onFloor(p)&&p.vy<=0;
  Object.assign(r,moonRaftPose(this.time,this.areaInfo.dark));
  const deck=this.stone[0];deck.top=r.top;deck.left=r.x-260;deck.right=r.x+260;
  if(grounded){p.x+=r.x-oldX;p.y+=moonRaftDeck(r,ruinsLocal(p.x))-oldDeck;p.floorY=p.y;}
  if(tickSpiritPossession(g))return;
  if(!this.shadeHold)update();p.x=clamp(p.x,ruinsWorld(r.x-248),ruinsWorld(r.x+248));
  moonSpaceSpirits(g);
  for(const e of this.spirits)if(!e.moonBoard&&e.hp>0){e.x=clamp(e.x,ruinsWorld(r.x-235),ruinsWorld(r.x+235));e.spirit.home=moonRaftDeck(r,ruinsLocal(e.x))+10;}
  this.boardSplashes=this.boardSplashes.filter(q=>f-q.at<32);
  if(this.time%190===80&&g.options.ai!=='idle'){
   const shade=this.areaInfo.dark&&this.time===80;
   const q={x:(r.next%2?930:190),type:shade?'hollow':['hollow','ice','storm'][r.next%3],shade,y:-65};r.next++;this.spawn(g,q);
   this.notice(g,'A SPIRIT LEAPS ABOARD');
  }
  if(this.time%155===60)r.hazards.push({x:W+130,type:r.next++%2?'rock':'log',hit:false,warn:f});
  for(const q of r.hazards){
   q.x-=this.areaInfo.dark?7.5:10.5;
   const gap=Math.abs(q.x-ruinsLocal(p.x)),height=p.y-moonRaftDeck(r,ruinsLocal(p.x));
   const collision=q.type==='rock'?height<74:height<150&&!(onFloor(p)&&g.input.y>.5);
   if(!q.hit&&gap<60&&collision){q.hit=true;g.applyDamage('hero',10,180,-1,'Raft debris',100,'normal',0,{unblockable:true});}
  }
  r.hazards=r.hazards.filter(q=>q.x>-120);
  if(this.time>=duration){this.cleared.add(this.area);this.enter(g,this.area+1);}
 }
 tick(g,update){
  const p=g.p,a=this.areaInfo,f=g.frame;
  this.time=f-this.started;this.tide=moonTide(this.time);
  if(this.respawn||!p.hp){if(this.shadeHold)shadeFree(g);shadeRestore(p);}
  if(this.respawn){this.recover(g);return;}
  if(p.hp<=0){this.swing=null;this.willowRelease=null;this.respawn={start:f,kind:'defeat',death:true,to:this.entry};return;}
  if(this.raft){this.tickRaft(g,update);return;}
  if(this.shadeHold)return;
  if(tickSpiritPossession(g))return;
  if(p.spiritFall){g.physics(p,W+36,W*2-30,g.jumpGravity());if(!onFloor(p))return;p.spiritFall=null;}
  let x=ruinsLocal(p.x);
  const up=g.input.y<-.5,startedUp=up&&!this.up;this.up=up;
  if(this.swing){
   const b=this.swing;
   if(f-b.started>=MOON_GRAB_TICKS){
    moonSwingAdvance(b,g.input.x);
   }
   const q=moonWillowPlacement(g,b);
   p.x=ruinsWorld(clamp(q.x,36,W-30));p.y=FLOOR-q.y;
   const floor=this.surfaceAt(g,ruinsLocal(p.x));p.floorY=floor?this.ledgeTop(floor,ruinsLocal(p.x)):this.floorHeight;
   p.vy=p.speed=p.recoil=0;
   if(p.stagger>f)this.releaseSwing(g);return;
  }
  if(a.id==='willow'&&startedUp){
   const b=moonWillows.find(b=>Math.abs(x-b.x)<85);
   if(b){
    // When entering Moonveil from another level before the background
    // atlas load finishes, don't begin a hold that can flicker to old art.
    if(art[g.currentGem()]?.idle&&!moonWillowReady(g.currentGem())){this.notice(g,'WILLOW ANIMATIONS LOADING · PRESS UP AGAIN');return;}
    this.willowRelease=null;
    this.swing={branch:b,angle:Math.sin(g.visualFrame*.022+b.x)*.10,velocity:p.face*.075,poseTravel:0,began:this.time,started:f,face:p.face,fromX:x,fromY:FLOOR-p.y};p.move=null;p.leap=null;p.transform=null;this.notice(g,'LEFT/RIGHT PUMP · JUMP TO RELEASE');return;
   }
  }
  // Checkpoint stones allow the corresponding element without developer panel.
  if(startedUp&&onFloor(p)&&a.gem&&x<165)g.activate(a.gem);
  if(startedUp&&onFloor(p)&&a.alternate&&x>165&&x<245)g.activate(a.alternate);
  const before=p.x;
  if(!this.climb(g))update();
  if(!this.hang)this.catchLedge(g);x=ruinsLocal(p.x);
  // Ordinary landing returns from the reverse-grab release to the newest
  // locomotion atlas. A deliberately started attack/double jump or a hit
  // still uses its own gameplay reaction rather than being hidden.
  if(this.willowRelease){
   const landed=onFloor(p)&&p.vy<=0;
   if(landed||p.move||p.double||p.stagger>f||p.down>f||this.hang||this.respawn||this.possession){
    this.willowRelease=null;if(landed)p.reinaJumpLandAt=-Infinity;
   }
  }
  // The clearing has continuous ground, including beneath a descending dash.
  if(a.arena&&!this.forest){
   p.floorY=this.ledgeTop(this.stone[0],x);
   if(p.y<p.floorY){p.y=p.floorY;p.vy=Math.max(0,p.vy);}
  }
  if(p.y<-220){this.startFall(g,'pit');return;}
  if(onFloor(p)){
   const s=this.solids(g).find(s=>x>s.left+18&&x<s.right-18&&Math.abs(p.y-this.ledgeTop(s,x))<5);
   if(s&&!['tide','reflection'].includes(s.kind))this.safe={x:p.x,y:p.y};
  }
  if(a.id==='falls'&&moonFreezeFront(this)<FLOOR-p.y&&onFloor(p)&&p.x!==before&&this.time%12===0)p.recoil=-Math.sign(p.x-before)*42;
  if(a.id==='reeds'&&p.move&&p.move!==this.lastMove&&['fire','storm'].includes(g.currentGem())){
   this.lastMove=p.move;
   // Normal form attacks can also interact; R2 remains the guaranteed local affordance.
   this.invoke(g);
  }
  if(a.id==='reeds'&&moonReedPatches.some(q=>moonReedAge(this,q)===MOON_REED_BURN))this.notice(g,'REEDS BURNED · PATH OPEN');
  if(a.id==='falls'&&this.ice&&this.time-this.iceAt===MOON_FREEZE_TICKS)this.notice(g,'FALLS FROZEN · NEW STEPS');
  if(a.id==='shrine')for(let i=0;i<this.metal;i++)if(this.time-this.metalAt[i]===MOON_METAL_RISE)this.notice(g,i===1?'SUNKEN GATE RAISED':'BRONZE BELL RAISED');
  this.updateAmbush(g);moonSpaceSpirits(g);
  const exit=MOON_GROUND_CONTACT[a.id]?moonContour(MOON_GROUND_CONTACT[a.id],1052):a.id==='falls'?212:a.id==='bridge'?180:a.floor??0;
  if(this.forest){this.resolveForestExit(g,x,exit);return;}
  if(a.arena){
   if(!this.done&&(g.necroMotion?g.necroMotion.finished:!this.spirits.some(e=>e.hp>0))){
    this.done=true;this.cleared.add(this.area);this.notice(g,'MOONVEIL RIVER CLEARED');
   }
  }else if(x>=1052&&p.y>=exit-28&&!this.hang){
   this.cleared.add(this.area);this.enter(g,this.area+1);
  }
 }
}
// The actual UnderwaterPool state machine (Reina's existing swim/draw/combat
// sheets, HP, hit reactions, projectiles, spin and Aqua Twister) is reused.
const MOON_DIVE_SPAN=2040,MOON_DIVE_AMBIENT_MASK=.56;
class MoonveilDive extends UnderwaterPool{
 constructor(g,owner){
  super(g,{x0:40,x1:MOON_DIVE_SPAN-45,surface:28,floor:590});
  this.owner=owner;this.isMoonveil=true;this.x=120;this.y=340;this.cameraX=0;this.face=1;this.wet=false;this.wall={broken:true,x:Infinity,y:0};this.treasure=true;
  this.enemies=[]; // Quiet lantern passage. Sunmirror Lake owns its own predators.
  this.enter();this.g.p.x=ruinsWorld(72);
 }
 updateEnemies(){}
 exit(){if(this.x<MOON_DIVE_SPAN-225){this.y=Math.max(this.y,28+UNDERWATER.bodyHalf);return;}if(!this.exitAt){this.exitAt=this.frame;super.exit();this.vx=this.vy=0;}}
 action(k,b){if(!this.exitAt)super.action(k,b);}
 onDefeat(){const g=this.g;g.p.hp=g.p.max;g.underwaterTest=null;this.owner.enter(g,MOONVEIL_DEPTHS);}
 tick(){
  if(this.exitAt){this.frame++;if(this.frame-this.exitAt>=UNDERWATER.transitionFrames){const g=this.g;g.underwaterTest=null;this.owner.cleared.add(MOONVEIL_DEPTHS);this.owner.enter(g,MOONVEIL_RAPIDS);}return;}
  super.tick();if(this.g.underwaterTest!==this)return;
  this.cameraX=clamp(this.x-460,0,MOON_DIVE_SPAN-W);this.g.p.x=ruinsWorld(72);this.g.p.y=0;
  // Far alcove allows surfacing; everywhere else is a solid tunnel roof.
  if(this.x<MOON_DIVE_SPAN-225)this.y=Math.max(this.y,85);
 }
 paintLakeBackground(c){
  const cam=this.cameraX,img=art.moonveil?.depths?.image;
  c.save();c.translate(-cam,0);
  if(img){
   // Bake a contiguous cavern panorama once, feathering the overlapping
   // mirrored plate instead of leaving a hard rectangular join underwater.
   if(!this.cavern){
    const plate=this.cavern=document.createElement('canvas');plate.width=MOON_DIVE_SPAN;plate.height=H;
    const pc=plate.getContext('2d');pc.drawImage(img,0,0,W,H);
    const next=document.createElement('canvas');next.width=W;next.height=H;
    const nc=next.getContext('2d');nc.translate(W,0);nc.scale(-1,1);nc.drawImage(img,0,0,W,H);nc.setTransform(1,0,0,1,0,0);
    nc.globalCompositeOperation='destination-in';const feather=nc.createLinearGradient(0,0,2*W-MOON_DIVE_SPAN,0);feather.addColorStop(0,'#fff0');feather.addColorStop(1,'#ffff');nc.fillStyle=feather;nc.fillRect(0,0,W,H);
    pc.drawImage(next,MOON_DIVE_SPAN-W,0);
   }
   c.drawImage(this.cavern,0,0);
  }
  else{c.fillStyle='#15323a';c.fillRect(cam,0,W,H);}
  for(let i=0;i<120;i++){const x=moonRand(i+571)*MOON_DIVE_SPAN+Math.sin(this.frame*.013+i)*17,y=60+(moonRand(i+291)*500-this.frame*.16+50000)%500;c.fillStyle='#b6d9ce77';c.beginPath();c.arc(x,y,.7+moonRand(i+2)*1.5,0,Math.PI*2);c.fill();}
  c.restore();
 }
 paintLakeForeground(c){
  const t=this.frame,pose=this.pose,face=this.swimFacing||this.face,visual=this.swimRenderTransform(pose);
  const swim=['swim','glide','rise','dive','surge','stroke'].some(n=>pose.name.includes(n)),lampX=this.x+face*(swim?33:13),lampY=this.y-(swim?8:43);
  // Cool, dim ambient illumination retains actual underwater terrain,
  // fish and ruins. The compact light pool keeps Reina visible, and the
  // stronger feathered cone reveals scenery in her swimming direction.
  const mask=this.mask??=document.createElement('canvas');if(mask.width!==W){mask.width=W;mask.height=H;}
  const m=mask.getContext('2d');m.clearRect(0,0,W,H);m.fillStyle='rgba(2,13,27,'+MOON_DIVE_AMBIENT_MASK+')';m.fillRect(0,0,W,H);
  const lx=lampX-this.cameraX,ly=lampY,range=325+Math.sin(t*.042)*6;
  m.save();m.globalCompositeOperation='destination-out';
  const hx=this.x-this.cameraX,hy=this.y-12;
  const local=m.createRadialGradient(hx,hy,34,hx,hy,150);local.addColorStop(0,'rgba(0,0,0,.94)');local.addColorStop(.45,'rgba(0,0,0,.79)');local.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=local;m.fillRect(hx-151,hy-151,302,302);
  m.translate(lx,ly);m.scale(face,1);const angle=clamp(visual.tilt??0,-.7,.7);m.rotate(angle);
  const beam=m.createRadialGradient(0,0,6,0,0,range);beam.addColorStop(0,'rgba(0,0,0,.94)');beam.addColorStop(.48,'rgba(0,0,0,.78)');beam.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=beam;
  for(let j=0;j<7;j++){const width=.44-j*.045;m.globalAlpha=.32; m.beginPath();m.moveTo(0,0);m.lineTo(range*Math.cos(-width),range*Math.sin(-width));m.arc(0,0,range,-width,width);m.closePath();m.fill();}
  m.restore();
  c.drawImage(mask,this.cameraX,0);
  c.save();c.translate(lampX,lampY);c.scale(face,1);c.rotate(angle);
  const g=c.createLinearGradient(0,0,range,0);g.addColorStop(0,'#fff2ae30');g.addColorStop(.6,'#fadca705');g.addColorStop(1,'#f8d98a00');
  c.fillStyle=g;c.beginPath();c.moveTo(1,-3);c.lineTo(range,-range*.29);c.lineTo(range,range*.29);c.lineTo(1,3);c.closePath();c.fill();
  c.fillStyle='#554737';c.fillRect(-7,-7,12,14);c.fillStyle='#d7b06f';c.fillRect(1,-8,5,16);c.fillStyle='#fff5c2';c.fillRect(5,-5,4,10);c.restore();
 }
 paintLakeHUD(c){
  moonPaintHUD(c,this.g,this);
 }
}

// Scene rendering. All motion is derived from the game's visual clock or from
// simulation state; no randomized paint side effects or static screen filters.
function moonGlow(c,x,y,size,color,alpha=.5){
 const rad=c.createRadialGradient(x,y,0,x,y,size);rad.addColorStop(0,'rgba('+color+','+alpha+')');rad.addColorStop(.3,'rgba('+color+','+alpha*.36+')');rad.addColorStop(1,'rgba('+color+',0)');
 c.fillStyle=rad;c.fillRect(x-size,y-size,size*2,size*2);
}
function moonProp(c,key,x,y,width,angle=0,flip=false){
 const img=art.moonveil?.[key]?.image;if(!img)return false;
 const h=width*img.height/img.width;c.save();c.translate(x,y);c.rotate(angle);if(flip)c.scale(-1,1);c.drawImage(img,-width/2,-h,width,h);c.restore();return true;
}
function moonLantern(c,l,t,on){
 const angle=Math.sin(t*.038+l.x*.021)*.18+Math.sin(t*.017+l.x)*.06;
 c.save();c.translate(l.x,l.y);c.rotate(angle);
 c.strokeStyle='#372f26';c.lineWidth=1.8;c.beginPath();c.moveTo(0,-26);c.lineTo(0,0);c.stroke();
 if(on)moonGlow(c,0,12,48,'255,163,74',.47+.07*Math.sin(t*.09+l.x));
 const paper=c.createLinearGradient(-10,0,10,0);paper.addColorStop(0,on?'#a84a16':'#28282c');paper.addColorStop(.4,on?'#ffe294':'#45413c');paper.addColorStop(1,on?'#b85c25':'#171b23');
 c.fillStyle=paper;c.beginPath();c.ellipse(0,12,11,15,0,0,Math.PI*2);c.fill();c.strokeStyle=on?'#82451cb8':'#191b20';c.lineWidth=1;
 for(let j=-8;j<=8;j+=4){c.beginPath();c.ellipse(j*.2,12,Math.max(1,Math.abs(j)),14,0,0,Math.PI*2);c.stroke();}
 c.fillStyle='#4a3527';c.fillRect(-8,-4,16,4);c.fillRect(-7,26,14,3);c.beginPath();c.moveTo(0,29);c.lineTo(1,37);c.stroke();c.restore();
}
function moonRipples(c,r,t){
 const a=r.areaInfo;if(!a.water||a.id==='mirror')return;
 const [top,bottom]=a.water;const flow=a.raft?2.8:a.id==='falls'?1.8:.35;
 c.save();c.beginPath();c.rect(0,top,W,bottom-top);c.clip();
 // Glints follow perspective bands. Wavelets travel at distinct speeds and
 // phases, with brighter moon reflection through the middle of the channel.
 for(let i=0;i<(a.raft?115:61);i++){
  const j=i+71,depth=moonRand(j),u=moonRand(j+21),x=((u*W+t*flow*(.35+depth)+W*100)%W),y=top+depth*(bottom-top);
  if(!a.raft&&y>FLOOR-r.floorHeight-15)continue;
  if(a.id==='falls'&&y<moonFreezeFront(r))continue;
  const width=(5+moonRand(j+62)*16)*(1+depth),alpha=(a.raft?.26:.14)*(0.4+.6*Math.sin(t*.055+j)*Math.sin(t*.055+j));
  c.strokeStyle='rgba(167,221,246,'+alpha+')';c.lineWidth=.8+depth*.6;c.beginPath();c.moveTo(x-width,y);c.quadraticCurveTo(x,y+Math.sin(t*.09+i)*2,x+width,y+1);c.stroke();
 }
 if(a.raft){
  for(let i=0;i<27;i++){const x=(moonRand(i+300)*W-t*5.8+W*10000)%W,y=top+moonRand(i+319)*(bottom-top);c.strokeStyle='#d9f5ec32';c.lineWidth=1.5;c.beginPath();c.moveTo(x-25,y);c.bezierCurveTo(x-8,y-7,x+12,y+7,x+35,y);c.stroke();}
 }
 c.restore();
}
function moonWisps(c,r,t,front){
 if(front)return;
 for(let i=0;i<r.wisps.length;i++){
  const w=r.wisps[i],dark=r.areaInfo.dark;
  const x=(w.home+Math.sin(t*.008+w.seed)*44+t*w.speed+W*10000)%W;
  const y=dark?70+(w.y+t*(.19+i%4*.06))%460:w.y+Math.sin(t*.022+w.seed)*24;
  const a=dark?.18+.17*Math.sin(t*.026+w.seed):.09+.77*Math.max(0,Math.sin(t*.046+w.seed))**3;
  if(a<.14)continue;
  const color=dark?'117,207,215':'238,239,145',radius=dark?5:7;
  moonGlow(c,x,y,radius,color,a*.5);c.fillStyle='rgba('+color+','+a+')';c.beginPath();c.arc(x,y,dark?.8:1.2,0,Math.PI*2);c.fill();
  if(dark&&i%9===0){c.strokeStyle='rgba(155,213,230,.36)';c.beginPath();c.moveTo(x,y-7);c.lineTo(x+.5,y+2);c.stroke();}
 }
}
function moonEyes(c,r,t){
 for(const q of r.pending){
  if(q.fired)continue;
  const mirror=r.areaInfo.id==='mirror';if(!mirror&&r.areaInfo.id!=='reeds')continue;
  const y=mirror?522+Math.sin(t*.018+q.x)*7:398+Math.sin(t*.035+q.x)*5;
  if(mirror){c.save();c.globalAlpha=.35;const img=art.spirit?.[q.type]?.image;if(img){c.translate(q.x,y);c.scale(1,-.5);c.drawImage(img,-31,-55,62,110);}c.restore();}
  const opacity=.28+.25*Math.sin(t*.042+q.x*.012);
  for(const dx of [-7,7]){moonGlow(c,q.x+dx,y,8,mirror?'149,212,247':'255,218,113',opacity);c.fillStyle=mirror?'#a4c9e4':'#e7cc80';c.globalAlpha=Math.max(.1,opacity+.22);c.fillRect(q.x+dx-2,y,4,2);c.globalAlpha=1;}
 }
}
function moonReeds(c,r,t,front){
 const img=art.moonveil?.reedProp?.image,fireArt=art.moonveil?.reedFlame?.image,tongue=art.moonveil?.reedFlameTongue?.image;
 for(const q of moonReedPatches){
  const age=moonReedAge(r,q),base=FLOOR-moonContour(MOON_GROUND_CONTACT.reeds,q.x)+3;
  if(front&&age>=0){
   // The same patch which obstructs movement is progressively opened, not
   // just recolored; exposed wet ground remains visible between burnt stalks.
   const u=clamp(age/MOON_REED_BURN,0,1);
   const bed=c.createRadialGradient(q.x,base-2,1,q.x,base-2,q.w*.65);
   bed.addColorStop(0,'rgba(43,29,20,'+(.6*u)+')');bed.addColorStop(1,'#231b1400');
   c.save();c.translate(q.x,base);c.scale(1,.20);c.translate(-q.x,-base);c.fillStyle=bed;c.fillRect(q.x-q.w,base-q.w,q.w*2,q.w*2);c.restore();
  }
  for(let j=0;j<5;j++){
   if((j%2===0)!==front)continue;
   const x=q.x-q.w*.40+j*q.w*.20,seed=q.x+j*7,w=q.w*.29,h=161+moonRand(seed)*48;
   const local=age-j*4,burn=clamp(local/44,0,1);
   const reedH=h*(1-.90*burn*burn);
   if(local<44){
    if(img){c.save();c.globalAlpha=1-.67*burn;
     for(let k=0;k<10;k++){const u=1-k/10,dx=Math.sin(t*.032+seed+u)*4*u*u,ih=img.height/10,iw=img.width/5;c.drawImage(img,j*iw,k*ih,iw,ih,x-w/2+dx,base-reedH+k*reedH/10,w,reedH/10+1.1);}
     c.restore();
    }else{c.strokeStyle='#a1bbad';c.lineWidth=2;c.beginPath();c.moveTo(x,base);c.lineTo(x-3,base-reedH);c.stroke();}
   }
   if(local>=12){
    // Charred splintered stems persist long after the embers cool.
    c.save();c.globalAlpha=clamp((local-12)/20,0,1);
    for(let i=0;i<5;i++){const dx=(i-2)*w*.13,hh=7+moonRand(seed+i)*15;
     c.strokeStyle=i%2?'#191b18':'#28241e';c.lineWidth=2+moonRand(i)*1.5;c.beginPath();c.moveTo(x+dx,base+1);c.lineTo(x+dx+(moonRand(i+seed)-.5)*8,base-hh);c.stroke();
    }c.restore();
   }
   if(local>=0&&local<56){
    const power=Math.sin(Math.PI*clamp((local+5)/62,0,1)),fy=base-Math.max(6,reedH*.44);
    moonGlow(c,x,fy,48+power*25,'255,106,21',.48*power);
    // Reuse the main game's painted fire texture. Independent source slices
    // and moving height/width envelopes produce irregular flame tongues which
    // climb and consume the reeds, rather than a repeating vector symbol.
    if(fireArt){
     const sx=(moonRand(seed)*(fireArt.width-240)+t*5)%(fireArt.width-240),hh=33*power;
     c.save();c.globalAlpha=power;c.drawImage(fireArt,sx,0,240,fireArt.height,x-w*.6,base-hh,w*1.2,hh);c.restore();
     if(tongue)for(let i=0;i<3;i++){
      const flicker=.83+Math.sin(t*.25+i+seed)*.17,hh=(36+reedH*.48+moonRand(i+seed)*25)*power*flicker,fw=13+moonRand(seed+i)*9,px=x+(i-1)*w*.25,py=base-8-moonRand(i+seed)*reedH*.33;
      c.save();c.translate(px,py);c.rotate(Math.PI/2+Math.sin(t*.086+seed+i)*.16);c.globalAlpha=power*(.79+moonRand(i)*.19);
      c.drawImage(tongue,-hh,-fw/2,hh,fw);c.restore();
     }
    }else {
     c.fillStyle='rgba(255,131,34,'+(.45*power)+')';c.beginPath();c.ellipse(x,fy,8,22*power,0,0,Math.PI*2);c.fill();
    }
   }
   if(local>=7&&local<230){
    const fade=1-clamp((local-40)/190,0,1);
    for(let i=0;i<7;i++){const u=((local+i*13)%94)/94,xx=x+u*36+Math.sin(i+t*.035)*8,yy=base-18-u*138,rr=13+u*33;
     moonGlow(c,xx,yy,rr,'118,119,121',.43*fade*(1-u));}
    if(local<110)for(let i=0;i<4;i++){const u=((local+i*19)%64)/64;c.fillStyle='rgba(255,150,53,'+(.8*fade*(1-u))+')';c.fillRect(x+Math.sin(i+t*.08)*12+u*18,base-9-u*88,2,2);}
   }
  }
 }
}
function moonBranch(c,b,r,t){
 const active=r.swing?.branch===b,s=active?r.swing.angle:Math.sin(t*.022+b.x)*.10;
 const x=b.x+Math.sin(s)*b.len,y=b.y+Math.cos(s)*b.len;
 const bend=active?Math.sin(s)*24+13:Math.sin(t*.023+b.x)*11+16;
 const pt=u=>[b.x+(x-b.x)*u+bend*Math.sin(Math.PI*u),b.y+(y-b.y)*u+8*Math.sin(Math.PI*u)];
 c.save();c.lineCap='round';
 // Tapered bark, a dark trailing root and tiny paired leaves, all following the loaded branch.
 for(let pass=0;pass<3;pass++)for(let i=0;i<23;i++){
  const u=i/23,v=(i+1)/23,[ax,ay]=pt(u),[bx,by]=pt(v);
  c.strokeStyle=pass===0?'#15281d':pass===1?'#5c6840':'#92a675';
  c.lineWidth=(pass===0?10:pass===1?6:1.4)*(1-.58*u);
  c.beginPath();c.moveTo(ax+(pass===2?-1.7:0),ay);c.lineTo(bx+(pass===2?-1.7:0),by);c.stroke();
 }
 for(let i=0;i<14;i++){
  const u=(i+1)/16,[px,py]=pt(u),side=i%2?1:-1,dx=side*(9+moonRand(i+b.x)*10);
  c.strokeStyle='#657b47';c.lineWidth=1.3;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+dx*.7,py+5,px+dx,py+15);c.stroke();
  c.fillStyle=i%3===0?'#a2c784':'#62865b';c.beginPath();c.ellipse(px+dx,py+15,2.4,8,side*-.65+Math.sin(t*.04+i)*.15,0,Math.PI*2);c.fill();
  if(i%4===0)moonGlow(c,px+dx,py+15,10,'159,218,164',.27);
 }
 c.restore();
}
function moonPlatform(c,s,t){
 const y=FLOOR-s.top,w=s.right-s.left,x=s.left;
 if(s.kind==='ground'||s.kind==='raft')return;
 if(s.kind==='reflection'){
  const im=art.moonveil?.stoneProp?.image;
  if(im){c.save();c.globalAlpha=.58;c.translate(x,y-4);c.drawImage(im,0,0,w,38);c.restore();return;}
  c.save();c.fillStyle='#77b0c13a';c.strokeStyle='#a1d9dc83';c.lineWidth=1.3;c.beginPath();c.moveTo(x+5,y);c.lineTo(x+w-4,y);c.lineTo(x+w-14,y+27);c.lineTo(x+20,y+31);c.closePath();c.fill();c.stroke();
  for(let i=0;i<4;i++){c.strokeStyle='#a0dce137';c.beginPath();c.moveTo(x+10,y+7+i*5);c.lineTo(x+w-20,y+7+i*5);c.stroke();}c.restore();return;
 }
 const key=s.kind==='ice'?'iceProp':s.kind==='bell'||s.kind==='gate'?'gateProp':'stoneProp',prop=art.moonveil?.[key]?.image;
 if(prop){
  const ph=Math.min(66,w*prop.height/prop.width);c.drawImage(prop,x,y-1,w,ph);return;
 }
 const ink=s.kind==='ice'?'#8bd3e0':s.kind==='bell'||s.kind==='gate'?'#806d56':s.kind==='earth'?'#73604b':'#455a58';
 c.fillStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-5,y+13);c.lineTo(x+w-18,y+30);c.lineTo(x+12,y+26);c.closePath();c.fill();
 c.strokeStyle=s.kind==='ice'?'#d4f6ffb0':s.kind==='bell'||s.kind==='gate'?'#b8a583':'#94a8a0';c.lineWidth=2;c.beginPath();c.moveTo(x+2,y+1);c.lineTo(x+w-2,y+1);c.stroke();
 for(let i=0;i<Math.floor(w/20);i++){const px=x+13+i*20;c.strokeStyle='#101f263f';c.lineWidth=1.3;c.beginPath();c.moveTo(px,y+3);c.lineTo(px-4+moonRand(i+s.left)*15,y+20);c.stroke();}
 if(s.kind==='ice')for(let i=0;i<8;i++){const px=x+i*w/8;c.fillStyle='#a9e8fa91';c.beginPath();c.moveTo(px,y+11);c.lineTo(px+6,y+11);c.lineTo(px+2,y+30+moonRand(i)*12);c.fill();}
 if(s.kind==='bell'){c.fillStyle='#73624a';c.beginPath();c.moveTo(x+w*.4,y+9);c.quadraticCurveTo(x+w*.2,y+48,x+w*.14,y+66);c.lineTo(x+w*.82,y+66);c.quadraticCurveTo(x+w*.68,y+22,x+w*.60,y+9);c.fill();}
}
function moonFallsPlatform(c,s,r,t){
 if(s.kind==='ground')return;
 const y=FLOOR-s.top,x=s.left,w=s.right-x,ice=s.kind==='ice',frozen=moonFreezeFront(r)>=y+10;
 const liquid=art.moonveil?.falls?.image,glacier=art.moonveil?.fallsFrozen?.image,slab=art.moonveil?.iceProp?.image;
 const rock=art.moonveil?.stoneProp?.image,face=frozen?glacier:liquid;
 if(!ice){
  // A contiguous foreground terrace runs down to the riverbank. Each riser
  // overlaps its lower neighbor and uses the painted cliff's own opaque
  // texture, rather than a transparent floating stone prop.
  const base=512;
  c.save();c.beginPath();c.moveTo(x,y+1);c.lineTo(x+w+1,y+1);c.lineTo(x+w+18,base+3);c.lineTo(x+12,base+3);c.lineTo(x+6,y+36);c.closePath();c.clip();
  c.fillStyle=frozen?'#294653':'#263d43';c.fillRect(x,y,w+20,base-y+5);
  if(face)c.drawImage(face,0,0,W,H);
  const shade=c.createLinearGradient(x,y,x+w,y);shade.addColorStop(0,'#09233350');shade.addColorStop(.16,'#b5e5f51b');shade.addColorStop(.9,'#06172215');shade.addColorStop(1,'#06172252');c.fillStyle=shade;c.fillRect(x,y,w+25,base-y+7);
  c.restore();
  if(rock&&!frozen){c.drawImage(rock,x,y,w,20);}
  else if(slab){c.drawImage(slab,x,y,w,Math.min(29,w*slab.height/slab.width));}
 }else{
  // Ice forms on the left shoulder of the adjacent solid rock face. The
  // cap overlaps the riser, and the frosted mantle runs into the lower step.
  const lower=FLOOR-(s.top===-9?-35:s.top===41?18:s.top===89?65:116);
  c.save();c.beginPath();c.moveTo(x+2,y+8);c.lineTo(x+w,y+2);c.lineTo(x+w+8,lower+6);c.lineTo(x+14,lower+6);c.closePath();c.clip();
  c.fillStyle='#32576c';c.fillRect(x,y,w+8,lower-y+7);
  if(glacier)c.drawImage(glacier,0,0,W,H);
  const mantle=c.createLinearGradient(0,y,0,lower+6);mantle.addColorStop(0,'#9bdaf369');mantle.addColorStop(1,'#15445e2b');c.fillStyle=mantle;c.fillRect(x,y,w+10,lower-y+8);
  c.restore();
  if(slab)c.drawImage(slab,x,y,w,Math.min(47,w*slab.height/slab.width));
 }
 if(frozen){
  c.strokeStyle='#c9f1ff9d';c.lineWidth=2;c.beginPath();c.moveTo(x+4,y+1);c.lineTo(x+w-2,y+1);c.stroke();
 }
}
function moonRaisedMetal(c,r,t){
 const waterY=460-r.tide;
 for(let i=0;i<r.metal;i++){
  const s=moonMetalSteps[i],u=moonMetalProgress(r,i),ease=u*u*(3-2*u),cx=(s.left+s.right)/2,finalY=FLOOR-s.top,y=waterY+76+(finalY-waterY-76)*ease;
  const bell=s.kind==='bell',prop=art.moonveil?.[bell?'bellProp':'gateProp']?.image;
  // A single bronze crown and body hangs from a chain, not from a stone
  // bench. Its top rim is exactly the settled collision surface.
  const width=bell?161:s.right-s.left,hh=bell?165:62,artY=bell?y-7:y;
  c.save();
  if(bell){
   c.strokeStyle='#302e38';c.lineWidth=4;c.beginPath();c.moveTo(cx,85);c.lineTo(cx,y+9);c.stroke();
   for(let cy=85;cy<y+9;cy+=10){c.strokeStyle='#bea5a2b0';c.lineWidth=1.6;c.beginPath();c.ellipse(cx,cy,3.4,5,0,0,Math.PI*2);c.stroke();}
  }
  if(prop){
   c.save();c.beginPath();c.rect(cx-width/2-10,0,width+20,waterY+2);c.clip();c.drawImage(prop,cx-width/2,artY,width,hh);c.restore();
   c.save();c.beginPath();c.rect(cx-width/2-10,waterY+2,width+20,H-waterY);c.clip();c.globalAlpha=.64;c.drawImage(prop,cx-width/2,artY,width,hh);c.fillStyle='#143b5277';c.fillRect(cx-width/2,Math.max(waterY,y),width,Math.max(0,y+hh-Math.max(waterY,y)));c.restore();
  }else{c.fillStyle='#73624a';c.fillRect(cx-width/2,y,width,hh);}
  const strength=u<1?.83:.35;moonGlow(c,cx,Math.min(waterY-8,y+36),width*.75,'174,88,255',strength);
  for(let j=0;j<4;j++){const a=t*.055+j*Math.PI/2,yy=y+19+j*25;if(yy>waterY)continue;c.strokeStyle='rgba(203,137,255,'+(strength*.82)+')';c.lineWidth=1.6;c.beginPath();c.ellipse(cx,yy,width*.52,9,Math.sin(a)*.12,a,a+Math.PI*1.15);c.stroke();}
  if(u<1&&y<waterY+16){
   for(let j=0;j<18;j++){const z=(t*.043+j*.113)%1,px=cx+(moonRand(i*31+j)-.5)*width*1.35,py=waterY-Math.sin(z*Math.PI)*36;c.fillStyle='rgba(172,224,242,'+(.7*(1-z))+')';c.fillRect(px,py,2,4);}
  }
  if(y<waterY+10){c.strokeStyle='#b8e8ed77';c.lineWidth=1.4;c.beginPath();c.ellipse(cx,waterY+2,width*.57+Math.sin(t*.12)*6,4,0,0,Math.PI*2);c.stroke();}
  c.restore();
 }
}
function moonRaft(c,r,t){
 const raft=r.raft,x=raft.x,y=FLOOR-raft.top,w=540,angle=raft.angle??0,dark=r.areaInfo?.dark;
 const moving=!!r.areaInfo,raftArt=art.moonveil?.raftProp?.image;
 if(moving){
  // Foam sheets move past the hull with the scroll, and are kicked out on
  // either side of its submerged logs rather than painted on a dry bank.
  const strength=dark?.46:1;
  for(let j=0;j<5;j++){const u=(t*.018+j/5)%1;c.strokeStyle='rgba(208,240,250,'+(.44*strength*(1-u))+')';c.lineWidth=1.2+2*(1-u);c.beginPath();c.ellipse(x-12-u*32,y+44+u*9,w*.46+u*55,9+u*10,angle,0,Math.PI*2);c.stroke();}
  for(let i=0;i<46;i++){const u=(t*.027+i*.113)%1,px=x-w/2-125*u+(i%2?w+90*u:0),py=y+24+moonRand(i+49)*38+u*20;
   c.strokeStyle='rgba(206,243,251,'+(.64*strength*(1-u))+')';c.lineWidth=1+moonRand(i)*2;c.beginPath();c.moveTo(px-10-u*16,py);c.quadraticCurveTo(px,py-3,px+15+u*28,py+3);c.stroke();
  }
 }
 for(const q of raft.hazards){
  const water=FLOOR-raft.top+41;
  if(q.type==='rock'){
   const rock=art.moonveil?.riverBoulder?.image;
   if(rock)c.drawImage(rock,q.x-65,water-118,130,118);
   else if(!moonProp(c,'rock',q.x,water,126))moonPlatform(c,moonStone(q.x-43,q.x+43,raft.top+48),t);
  }else{
   const drop=clamp((W+130-q.x)/520,0,1),height=water-54-(1-drop)*115,angle=-.38+drop*.30+Math.sin((t-q.warn)*.04)*.08;
   if(!moonProp(c,'log',q.x,height,205,angle)){c.fillStyle='#564839';c.fillRect(q.x-105,height-37,210,20);}
  }
  for(let j=0;j<5;j++){const u=(t*.07+j*.19)%1;c.strokeStyle='rgba(211,240,245,'+(.52*(1-u))+')';c.beginPath();c.ellipse(q.x,water,25+u*39,2+u*5,0,0,Math.PI*2);c.stroke();}
 }
 c.save();c.translate(x,y);c.rotate(angle);
 if(raftArt){c.drawImage(raftArt,-w/2,moving?-10:-12,w,Math.min(72,w*raftArt.height/raftArt.width));}
 else{
  for(let i=0;i<7;i++){const py=i*4;c.fillStyle=i%2?'#4e4436':'#65513c';c.beginPath();c.roundRect(-w/2+Math.sin(i)*6,py,w,12,6);c.fill();c.strokeStyle='#9c82654f';c.beginPath();c.moveTo(-w/2+7,py+2);c.lineTo(w/2-8,py+2);c.stroke();}
  for(const dx of [-185,-72,90,194]){c.strokeStyle='#b69f76';c.lineWidth=3;c.beginPath();c.moveTo(dx,0);c.lineTo(dx+3,37);c.stroke();}
 }
 if(moving){const wash=c.createLinearGradient(0,25,0,72);wash.addColorStop(0,'#16485d00');wash.addColorStop(1,'#16485d9c');c.fillStyle=wash;c.fillRect(-w/2+6,31,w-12,38);}
 c.restore();

}
function moonRaftSpray(c,r,t){
 const q=r.raft,dark=r.areaInfo.dark,k=dark?.45:1;
 for(let i=0;i<34;i++){
  const u=(t*.037+i*.119)%1,side=i%2?1:-1,x=q.x+side*(224+u*86)+(moonRand(i+40)-.5)*44,y=FLOOR-moonRaftDeck(q,x)+39-Math.sin(Math.PI*u)*(18+moonRand(i)*25)*k;
  c.fillStyle='rgba(199,240,248,'+(.68*k*(1-u))+')';c.beginPath();c.ellipse(x,y,1+moonRand(i)*1.4,1.5+moonRand(i+8)*2,side*.7,0,Math.PI*2);c.fill();
 }
}
function moonPaintBackdrop(c,g){
 const r=g.ruins,a=r.areaInfo,t=g.visualFrame,key={reeds:'reedsChannel',rapids:'rapidsChannel',undercroft:'undercroftChannel'}[a.id],img=art.moonveil?.[key]?.image??art.moonveil?.[a.id]?.image;
 if(!img){c.fillStyle='#132c41';c.fillRect(0,0,W,H);}
 else if(r.raft){
  // Continuous downstream scrolling; mirrored adjacent banks join at edges.
  const travel=r.raft.travel%(2*W),first=Math.floor(travel/W);
  for(let j=0;j<3;j++){const i=first+j,x=i*W-travel;c.save();c.translate(x+(i%2?W:0),0);if(i%2)c.scale(-1,1);c.drawImage(img,0,0,W,H);c.restore();}
 }else{
  c.drawImage(img,0,0,W,H);
  if(a.id==='willow'){
   // Extend the plate into the scrolling overscan. The edge joins are
   // continuous; branch, players, enemies and foreground use one transform.
   // Cache native-scale right overscan; feather nearby starry sky over
   // the copied moon so panning never produces a second moon or stretched foliage.
   if(!r.willowRightOverscan){
    const tile=r.willowRightOverscan=document.createElement('canvas');tile.width=W;tile.height=H;
    const tc=tile.getContext('2d');tc.drawImage(img,0,0,W,H);
    const patch=document.createElement('canvas');patch.width=128;patch.height=118;
    const pc=patch.getContext('2d');pc.drawImage(img,870,0,94,118,0,0,128,118);
    pc.globalCompositeOperation='destination-in';
    const f=pc.createRadialGradient(64,45,32,64,45,62);f.addColorStop(0,'#ffff');f.addColorStop(1,'#fff0');pc.fillStyle=f;pc.fillRect(0,0,128,118);
    tc.drawImage(patch,936,0);
   }
   c.save();c.scale(-1,1);c.drawImage(img,0,0,W,H);c.drawImage(r.willowRightOverscan,-2*W,0,W,H);c.restore();
  }
 }
 if(a.id==='falls'){
  const front=moonFreezeFront(r),frozen=art.moonveil?.fallsFrozen?.image;
  if(front>0&&frozen){
   // One aligned frozen plate; the advancing front leaves only the still
   // liquid lower stretch animated. A narrow crystallizing edge catches light.
   if(front>=H)c.drawImage(frozen,0,0,W,H);
   else {
    const edgeY=x=>Math.min(H,front+19*Math.sin(x*.012)+8*Math.sin(x*.047));
    c.save();c.beginPath();c.moveTo(0,0);c.lineTo(W,0);
    for(let x=W;x>=0;x-=8)c.lineTo(x,Math.max(0,edgeY(x)));
    c.closePath();c.clip();c.drawImage(frozen,0,0,W,H);c.restore();
    for(let x=4;x<W;x+=16){const y=edgeY(x);if(y>10&&y<H-10)moonGlow(c,x,y,12+moonRand(x)*13,'190,235,255',.22);}
   }
  }
  c.save();c.beginPath();c.rect(0,Math.min(H,front+(front>0?27:0)),W,Math.max(0,H-front-(front>0?27:0)));c.clip();
  // Falling silver filaments track the rock face and accumulate mist at the foot.
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<48;i++){
   const x=90+moonRand(i+29)*980,head=30+moonRand(i+41)*260,bottom=Math.min(510,head+170+moonRand(i)*150),y=head+(t*(2+moonRand(i+3)*4)+i*17)%(bottom-head),len=12+moonRand(i+5)*33;
   c.strokeStyle='rgba(191,229,254,'+(i%3===0?.19:.07)+')';c.lineWidth=1+moonRand(i)*2;c.beginPath();c.moveTo(x,y);c.lineTo(x+1.5,Math.min(bottom,y+len));c.stroke();
  }
  for(let j=0;j<8;j++){const x=j*150+Math.sin(t*.013+j)*33;moonGlow(c,x,420+Math.sin(t*.022+j)*10,72,'170,224,249',.055);}
  c.restore();c.restore();
 }
 if(img&&!r.raft&&a.id!=='mirror'&&a.water){
  const rects={landing:[530,310,590,135],reeds:[230,280,660,168],willow:[500,350,620,110],bamboo:[825,430,295,150],riverside:[480,340,640,135],bridge:[130,474,900,145],arena:[100,345,920,90]};
  const b=rects[a.id];if(b){
   const [x,y,w,h]=b;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
   for(let sy=y;sy<y+h;sy+=6){const dx=Math.sin(sy*.07+t*.036)*2.8+Math.sin(sy*.16-t*.025)*1.8;c.drawImage(img,x,sy,w,Math.min(6,y+h-sy),x+dx,sy,w,Math.min(6,y+h-sy)+.2);}
   c.restore();
  }
 }
 moonRipples(c,r,t);
 if(a.id==='landing'){
  for(let i=0;i<moonDockLights.length;i++)moonLantern(c,moonDockLights[i],t,i<moonDockLights.length-r.off);
  for(let i=0;i<2;i++)moonProp(c,'boat',530+i*230,436+Math.sin(t*.025+i)*4,140+i*20,Math.sin(t*.019+i)*.035,i>0);
 }
 if(a.id==='shrine'){
  const y=460-r.tide;c.save();const water=c.createLinearGradient(0,y,0,550);water.addColorStop(0,'#366e7b60');water.addColorStop(1,'#1533478a');c.fillStyle=water;c.fillRect(232,y,708,550-y);c.strokeStyle='#b8e5ee6f';c.lineWidth=1.8;c.beginPath();for(let x=232;x<=940;x+=9){const py=y+Math.sin(t*.031+x*.033)*1.8;if(x===232)c.moveTo(x,py);else c.lineTo(x,py);}c.stroke();c.restore();
 }
 if(a.id==='reeds')moonReeds(c,r,t,false);
 if(a.id==='willow')for(const b of moonWillows)moonBranch(c,b,r,t);
 if(a.id==='bamboo'){
  // Detached dry leaves tumble along the dark wet bank and drift away.
  c.save();for(let i=0;i<15;i++){const x=(moonRand(i+671)*W+t*(.24+moonRand(i)*.7))%W,y=FLOOR-r.floorHeight+4+moonRand(i+93)*42+Math.sin(t*.05+i)*8;
   c.save();c.translate(x,y);c.rotate(t*.014+i);c.fillStyle='#b3a17f89';c.beginPath();c.ellipse(0,0,4.5,1,0,0,Math.PI*2);c.fill();c.restore();}c.restore();
 }
 if(a.id==='falls'){for(const s of r.solids(g).filter(q=>q.kind!=='ice'))moonFallsPlatform(c,s,r,t);for(const s of r.solids(g).filter(q=>q.kind==='ice'))moonFallsPlatform(c,s,r,t);}
 else for(const s of r.solids(g))if(s.kind!=='bell'&&s.kind!=='gate')moonPlatform(c,s,t);
 if(a.id==='shrine')moonRaisedMetal(c,r,t);
 if(a.id==='mirror'){
  c.save();c.globalAlpha=.24;const line=FLOOR-g.p.floorY;c.translate(0,2*line+2);c.scale(1,-1);paintHero(c,g,W);c.restore();
 }
 if(r.raft)moonRaft(c,r,t);
 if(a.id==='riverside') {c.save();c.translate(-290,10);moonRaft(c,{raft:{x:560,top:25,hazards:[]}},t);c.restore();}
 if(a.gem&&a.gem!=='normal'){paintElementGem(c,a.gem,112,FLOOR-r.floorHeight-16,45);if(a.alternate)paintElementGem(c,a.alternate,202,FLOOR-r.floorHeight-16,45);}
 moonEyes(c,r,t);moonWisps(c,r,t,false);
 if(r.electrified>g.frame){
  const remaining=(r.electrified-g.frame)/145;c.save();c.globalAlpha=Math.min(.8,remaining);c.strokeStyle='#86ddff';c.lineWidth=1.5;
  for(let i=0;i<10;i++){const x=120+i*94,y=FLOOR-r.floorHeight+12+Math.sin(t*.06+i)*12;c.beginPath();c.moveTo(x-40,y);for(let j=1;j<=8;j++)c.lineTo(x-40+j*10,y+Math.sin(j*11+i+t*.43)*7);c.stroke();moonGlow(c,x,y,22,'125,199,255',.23);}
  c.restore();
 }
}
function moonPaintFront(c,g){
 const r=g.ruins,a=r.areaInfo,t=g.visualFrame;
 if(a.id==='mirror'&&onFloor(g.p)){
  const x=ruinsLocal(g.p.x),y=FLOOR-g.p.floorY;
  // Reflection-only stepping stones are deliberately invisible above water,
  // but a contact ripple marks the exact location where her soles touch.
  c.save();c.lineWidth=1.2;for(let i=0;i<3;i++){const u=(t*.03+i/3)%1;c.strokeStyle='rgba(172,230,249,'+(.35*(1-u))+')';c.beginPath();c.ellipse(x,y,14+u*22,1.7+u*4,0,0,Math.PI*2);c.stroke();}c.restore();
 }
 if(a.id==='reeds'){
  const y=FLOOR-r.floorHeight-29;c.save();
  const water=c.createLinearGradient(0,y,0,y+52);water.addColorStop(0,'#8bbdcd24');water.addColorStop(1,'#17404b3b');
  c.fillStyle=water;c.fillRect(126,y,900,52);
  c.strokeStyle='#a0c7d34a';c.lineWidth=1.2;
  for(let j=0;j<6;j++){c.beginPath();for(let x=130;x<1029;x+=9){const py=y+j*7+Math.sin(x*.04+t*.07+j)*1.8;if(x===130)c.moveTo(x,py);else c.lineTo(x,py);}c.stroke();}
  if(onFloor(g.p)&&Math.abs(g.p.speed)>30){const x=ruinsLocal(g.p.x);for(let k=0;k<4;k++){const u=(t*.09+k*.25)%1;c.strokeStyle='rgba(200,226,231,'+(1-u)*.35+')';c.beginPath();c.ellipse(x-g.p.face*10,y+18,8+u*35,3+u*6,0,0,Math.PI*2);c.stroke();}}
  c.restore();moonReeds(c,r,t,true);
 }
 if(a.id==='willow'&&r.swing){
  const q=moonWillowPlacement(g,r.swing);
  if(q.attached){const [x,y]=q.tip;c.save();c.strokeStyle='#9eb989';c.lineWidth=3;c.beginPath();c.arc(x,y-1,3.5,.1,Math.PI*1.25);c.stroke();c.restore();}
 }
 if(a.id==='bridge')moonBridgeRail(c);
 if(r.raft){
  moonRaftSpray(c,r,t);
  for(const q of r.boardSplashes??[]){const u=(g.frame-q.at)/32,x=q.x,y=FLOOR-moonRaftDeck(r.raft,x);
   c.save();c.strokeStyle='rgba(191,234,247,'+(.58*(1-u))+')';c.beginPath();c.ellipse(x,y,9+u*37,2+u*6,0,0,Math.PI*2);c.stroke();
   for(let i=0;i<9;i++){const dx=(i-4)*u*10;c.fillStyle='rgba(210,242,252,'+(.7*(1-u))+')';c.fillRect(x+dx,y-Math.sin(u*Math.PI)*(16+moonRand(i)*31),2,3);}c.restore();
  }
 }
 moonWisps(c,r,t,true);
 if(a.dark){
  const shade=c.createRadialGradient(W/2,420,80,W/2,370,660);shade.addColorStop(0,'#02081508');shade.addColorStop(1,'#0105109e');c.fillStyle=shade;c.fillRect(0,0,W,H);
  for(const [x,y] of [[120,230],[890,282],[1020,458],[240,467]])moonGlow(c,x,y,58,'73,196,227',.12+.045*Math.sin(t*.038+x));
 }

}
function moonHUDState(g,dive=null){
 const p=g.p,form=dive?'normal':g.currentGem();
 // Show the actual resource where the form has a limited special. Other
 // forms have no special-energy pool; their bar indicates readiness.
 const special=dive?dive.energy/100:form==='fire'?p.engetsuMeter/ENGETSU.capacity:form==='ice'?p.iceEnergy/USUGORI.capacity:form==='storm'?p.stormEnergy/100:(p.shadeEnergy??100)/100;
 return {section:g.ruins.area+1,total:MOONVEIL_AREAS.length,form,hp:p.hp/(p.blight?.max??p.max),special:clamp(special,0,1)};
}
function moonPaintHUD(c,g,dive=null){
 const r=g.ruins,p=g.p,a=r.areaInfo,{form,hp,special,section,total}=moonHUDState(g,dive);
 round(c,19,16,246,89,7,'#0a1929ed');text(c,'REINA',34,37,13,'#e3edf4','left',true);bar(c,34,47,214,hp,'#b6d7a7');bleedBarEdge(c,p,34,47,214);text(c,Math.ceil(p.hp)+' / '+p.max+' HP',34,71,12,'#e0edf1');text(c,GEM[form].name??form,247,71,12,GEM[form].color,'right');
 text(c,'SPECIAL',34,92,11,'#b5dce7','left',true);bar(c,103,85,145,special,'#83cae4');
 shadeHUD(c,g);
 const tx=g.necroMotion?.campaign?560:943,tw=326;
 round(c,tx-tw/2,16,tw,67,7,'#0a1929e8');text(c,'MOONVEIL RIVER · '+section+' / '+total,tx,37,11,'#a9c8e4','center',true);
 text(c,r.done?'Moonveil River cleared':a.name,tx,64,a.arena?17:23,'#e5f3fd','center',true);
 if(a.id==='shrine'){round(c,886,92,213,49,6,'#071828ef');text(c,'TIDE · '+(r.tide>15?'HIGH':r.tide<-16?'LOW':'TURNING'),992,113,12,'#c8e8ef','center',true);bar(c,899,124,187,(r.tide+52)/104,'#76b5c8');}
 if(r.raft){round(c,883,92,217,49,6,'#071828ef');text(c,a.dark?'CAVE PASSAGE':'RAFT RUN',992,112,12,'#c8e8ef','center',true);bar(c,895,125,191,clamp(r.time/(a.dark?780:1140),0,1),'#c7dcb7');}
 if(dive){round(c,883,92,217,49,6,'#071828ef');text(c,'DIVE PROGRESS',992,112,12,'#c8e8ef','center',true);bar(c,895,125,191,clamp(dive.x/(MOON_DIVE_SPAN-100),0,1),'#83cae4');}
 const hint=dive?(dive.x>MOON_DIVE_SPAN-225?'UP · SURFACE TO THE RAFT':'Swim toward the far arch · lantern follows direction'):r.flash?.until>g.frame?r.flash.text:a.hint;round(c,110,579,900,34,7,'#081b29e7');text(c,hint,W/2,601,14,'#e6eef2','center',true);
}

function moonBridgeRail(c){
 const im=art.moonveil?.bridge?.image;if(!im)return;
 c.save();c.beginPath();
 const rail=[[205,268],[255,251],[370,245],[475,242],[575,241],[680,240],[780,243],[880,247],[1010,252],[1120,260]];
 for(const [x,y] of rail){c.rect(x-5,y-14,10,43);}
 const band=(offset,depth)=>{for(let i=1;i<rail.length;i++){
  const [x,y]=rail[i-1],[z,w]=rail[i];c.moveTo(x,y+offset);c.lineTo(z,w+offset);c.lineTo(z,w+offset+depth);c.lineTo(x,y+offset+depth);c.closePath();
 }};
 band(-1,7);band(20,7);
 for(const [x,y] of [[206,252],[255,236],[373,232],[465,229],[568,227],[667,226],[768,230],[870,233],[970,237],[1063,242]])c.rect(x-7,y,14,48);
 c.clip();c.drawImage(im,0,0,W,H);c.restore();
}

function moonBoardUpdate(g,e){
 const r=g.ruins,b=e.moonBoard;if(!b||!r.raft)return false;
 const u=clamp((g.frame-b.start)/42,0,1),end=ruinsWorld(r.raft.x-b.dir*160);
 e.x=b.x+(end-b.x)*u;
 const deck=moonRaftDeck(r.raft,ruinsLocal(e.x));
 e.y=-65+(deck+65)*u+Math.sin(Math.PI*u)*158;
 e.face=b.dir;
 if(u===1){
  e.moonBoard=null;e.y=deck+10;e.spirit.home=e.y;e.spirit.decision=g.frame+16;
  r.boardSplashes.push({at:g.frame,x:ruinsLocal(e.x)});g.sound?.('spiritWhisper');
 }
 return true;
}

// Resolve body contact after attacks have evaluated their swept hitboxes.
// Possession hides its owner. Keep that intentional transition intact.
function moonSpaceSpirits(g){
 const r=g.ruins,p=g.p,raft=r.raft;
 const left=ruinsWorld(raft?raft.x-235:45),right=ruinsWorld(raft?raft.x+235:W-45);
 for(const e of r.spirits){
  if(!e.hp||e.morwen?.hidden||e.shade?.hidden||r.shadeHold?.e===e||e.spirit.inside||e.moonBoard||e.y>p.y+150||e.y+SPIRIT.height<p.y+10)continue;
  const minGap=72;
  if(Math.abs(e.x-p.x)>=minGap)continue;
  let side=Math.sign(e.x-p.x)||-e.face||1;
  if(p.x+side*minGap<left||p.x+side*minGap>right)side=-side;
  e.x=clamp(p.x+side*minGap,left,right);
 }
}
