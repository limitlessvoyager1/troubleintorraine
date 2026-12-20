// December Axe Dwarf art. Rendering only: the original AI, combat timelines,
// collision, throw projectile, reload and faction placement remain authoritative.
const AXE_DWARF_ATLAS={ready:false,manifest:null,images:null,cache:new Map()};
let axeDwarfAtlasLoading;
function loadAxeDwarfArt(){
 if(typeof Image==='undefined')return Promise.resolve(AXE_DWARF_ATLAS);
 if(axeDwarfAtlasLoading)return axeDwarfAtlasLoading;
 const base='assets/axe-dwarf/';
 axeDwarfAtlasLoading=(async()=>{try{
  const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');const manifest=await res.json();
  const pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok([name,im]);im.onerror=()=>no(Error(m.file));im.src=base+m.file;})));
  Object.assign(AXE_DWARF_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
 }catch(err){console.warn('Axe Dwarf atlas unavailable',err.message);axeDwarfAtlasLoading=null;}return AXE_DWARF_ATLAS;})();
 return axeDwarfAtlasLoading;
}
function axeDwarfAtlasDrawing(g,d=g.d){
 const f=g.frame,m=d.move,age=m?f-m.start:0,armed=d.hasAxe!==false;
 const cel=(name,index)=>({name,index:clamp(Math.floor(index),0,11)});
 const span=(a,dur,n=12)=>clamp(Math.floor(a*n/Math.max(1,dur)),0,n-1);
 const segment=(name,lo,hi,a,start,end)=>cel(name,lo+span(a-start,end-start,hi-lo+1));
 const state=(a,u,i)=>cel(armed?a:u,i);
 const r=knockdownMotion(d,f);
 if(r){
  if(r.dead)return state('defeat','unarmedDefeat',span(r.age,25));
  if(r.rise>0)return state('rise','unarmedRise',span(r.rise,1));
  if(r.air)return state('air','unarmedAir',span(r.age,26));
  if(r.fall<1)return state('fall','unarmedFall',span(r.age,7,8));
  return state('fall','unarmedFall',8+Math.floor(Math.max(0,r.age-7)/8)%4);
 }
 if(d.frozenUntil>f)return state('hurt','unarmedHurt',2);
 if(d.thawUntil>f||d.iceThaw>f)return state('hurt','unarmedHurt',span(ICE_THAW_FRAMES-(Math.max(d.thawUntil||0,d.iceThaw||0)-f),ICE_THAW_FRAMES));
 if(d.manipulated&&g.manipulation?.candidate?.type==='heldAxe')return armed?cel('disarm',span(f-g.manipulation.start,Math.max(1,MAGNETIC_DISARM_WINDUP+12),7)):cel('disarm',11);
 if(d.tornadoCarry||d.tatsumakiCarry||d.magneticCarry||d.earthFlight||d.hanpatsuFlight)return state('air','unarmedAir',Math.floor(f/3)%12);
 if(d.denjiHalt?.until>f||d.tenraiShock?.until>f||d.jiraiStun?.end>f||d.nadareSlide||d.iceSlip||d.ryuPushedBy||d.manipulated)return state('stagger','unarmedHurt',Math.floor(f/3)%12);
 if(m?.id==='combo'&&armed){
  const w=m.def.windows;
  if(age<w[0].first)return segment('combo',0,1,age,0,w[0].first);
  for(let i=0;i<3;i++){
   if(age>=w[i].first&&age<=w[i].last)return cel('combo',2+3*i);
   if(i<2&&age>w[i].last&&age<w[i+1].first)return segment('combo',3+i*3,4+i*3,age,w[i].last+1,w[i+1].first);
  }
  return segment('combo',9,11,age,w[2].last+1,m.def.length);
 }
 if(m?.id==='chop'&&armed){
  const w=m.def.windows[0];
  if(age<12)return segment('chop',0,1,age,0,12);
  if(age<w.first)return segment('chop',2,7,age,12,w.first);
  if(age<=w.last)return cel('chop',8);
  return segment('chop',9,11,age,w.last+1,m.def.length);
 }
 if(m?.id==='throw'){
  const release=m.def.windows[0].first;
  // The tick switches hasAxe at release. Do not draw a second axe if a
  // projectile exists; the alternate source's frames 5–8 have empty hands.
  if(age<=release&&armed)return segment('throw',0,4,age,0,release+1);
  if(!armed){
   if(age<release+13)return segment('throw',5,8,age,release,release+13);
   if(d.reloadAt-f<=15)return segment('retrieve',0,10,15-(d.reloadAt-f),0,15);
   return cel('unarmedIdle',Math.floor(f/5)%12);
  }
  return segment('throw',9,11,age,release+28,m.def.length);
 }
 if(d.reel>f||f-(d.hurtAt??-Infinity)<12)return state('hurt','unarmedHurt',span(f-(d.hurtAt??f),12));
 if(d.stagger>f||d.rakuenCrumple?.end>f)return state('stagger','unarmedHurt',span(f-(d.hurtAt??f),Math.max(12,d.stagger-(d.hurtAt??f))));
 if(!armed&&Number.isFinite(d.reloadAt)){
  const remain=d.reloadAt-f;
  if(remain>112&&remain<=125)return cel('disarm',7+span(125-remain,13,5));
  if(remain<=24)return segment('retrieve',0,10,24-remain,0,24);
 }
 if(Math.abs(d.speed)>20)return state('walk','unarmedWalk',Math.floor(Math.abs(d.distance||0)/4)%12);
 return state('idle','unarmedIdle',Math.floor(f/5)%12);
}
function axeDwarfAtlasKey(g,d){
 if(!AXE_DWARF_ATLAS.ready||d!==g.d||d.kind!=='dwarf'||d.machine||d.flightHeight)return null;
 const draw=axeDwarfAtlasDrawing(g,d),a=AXE_DWARF_ATLAS.manifest,m=a.moves[draw.name],i=draw.index,tag=draw.name+':'+i;
 if(AXE_DWARF_ATLAS.cache.has(tag))return AXE_DWARF_ATLAS.cache.get(tag);
 const [w,h]=m.cell??a.cell,[l,top,r,b]=m.bounds[i],im=document.createElement('canvas');
 im.width=r-l;im.height=b-top;im.getContext('2d').drawImage(AXE_DWARF_ATLAS.images[draw.name],i%m.cols*w+l,Math.floor(i/m.cols)*h+top,r-l,b-top,0,0,r-l,b-top);
 const key={image:im,scale:a.scale,px:(m.centerX??a.centerX)-l,py:(m.baseline??a.baseline)-top,
  support:[[0,0],[im.width,0],[0,im.height],[im.width,im.height]],axeDwarfCel:draw.name,axeDwarfIndex:i};
 AXE_DWARF_ATLAS.cache.set(tag,key);return key;
}
