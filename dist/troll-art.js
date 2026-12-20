// Manifest-backed Glade Troll art. The legacy sprite bank remains a load-failure fallback.
// No hit windows, damage, collision, faction rules or motion physics are modified.
const TROLL_ATLAS={ready:false,manifest:null,images:null,cache:new Map()};
let trollAtlasLoading;
function loadTrollArt(){
 if(typeof Image==='undefined')return Promise.resolve(TROLL_ATLAS);
 if(trollAtlasLoading)return trollAtlasLoading;
 const base='assets/troll/';
 trollAtlasLoading=(async()=>{try{
  const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');const manifest=await res.json();
  const pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok([name,im]);im.onerror=()=>no(Error(m.file));im.src=base+m.file;})));
  Object.assign(TROLL_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
 }catch(err){console.warn('Troll atlas unavailable',err.message);trollAtlasLoading=null;}return TROLL_ATLAS;})();
 return trollAtlasLoading;
}
function trollAtlasDrawing(g,t=g.t){
 const f=g.frame,m=t.move,age=m?f-m.start:0,cel=(name,index)=>({name,index}),span=(age,dur,n=12)=>clamp(Math.floor(age*n/Math.max(1,dur)),0,n-1);
 const between=(name,from,to,age,start,end)=>cel(name,from+span(age-start,end-start,to-from+1));
 const r=knockdownMotion(t,f);
 if(r){
  if(r.dead)return cel('defeat',span(r.age,18));
  if(r.rise>0)return cel('rise',span(r.rise*12,12));
  if(r.air||r.fall<1)return cel('fall',span(r.age,r.air?14:7));
  return cel('down',Math.floor(f/5)%12);
 }
 if(t.frozenUntil>f)return cel('frozen',span(f-(t.lastIceFreeze??f),12));
 if(t.thawUntil>f)return cel('thaw',span(ICE_THAW_FRAMES-(t.thawUntil-f),ICE_THAW_FRAMES));
 if(t.denjiHalt?.until>f||t.jiraiStun?.end>f)return cel('stagger',span(f-(t.denjiHalt?.at??t.jiraiStun?.start??f),24));
 if(t.tornadoCarry||t.tatsumakiCarry||t.tenraiShock?.until>f||t.manipulated)return cel('hurt',Math.floor(f/3)%6);
 if(t.nadareSlide||t.iceSlip||t.ryuPushedBy)return cel('stagger',Math.floor(f/3)%12);
 if(m?.id==='swing'){const w=m.def.windows[0];return age<w.first?between('swing',0,5,age,0,w.first):age<=w.last?between('swing',6,8,age,w.first,w.last+1):between('swing',9,11,age,w.last+1,m.def.length);}
 if(m?.id==='bash'){
  const w=m.def.windows;
  if(age<w[0].first)return between('bash',0,2,age,0,w[0].first);
  for(let i=0;i<3;i++){if(age>=w[i].first&&age<=w[i].last)return cel('bash',3+i*3);
   if(i<2&&age>w[i].last&&age<w[i+1].first)return between('bash',4+i*3,5+i*3,age,w[i].last+1,w[i+1].first);}
  return between('bash',10,11,age,w[2].last+1,m.def.length);
 }
 if(m?.id==='belly')return age<13?between('belly',0,5,age,0,13):age<21?cel('charge',span(age-13,8)):age<=32?between('belly',8,12,age,21,33):between('belly',13,17,age,33,m.def.length);
 if(t.reel>f||f-(t.hurtAt??-Infinity)<12)return cel('hurt',span(f-(t.hurtAt??f),12,6));
 if(t.stagger>f)return cel('stagger',span(f-(t.hurtAt??f),Math.max(12,t.stagger-(t.hurtAt??f))));
 if(Math.abs(t.speed)>20)return cel('walk',Math.floor(t.distance/8)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function trollAtlasKey(g,t){
 if(!TROLL_ATLAS.ready)return null;
 const draw=trollAtlasDrawing(g,t),a=TROLL_ATLAS.manifest,m=a.moves[draw.name],i=draw.index,tag=draw.name+':'+i;
 if(TROLL_ATLAS.cache.has(tag))return TROLL_ATLAS.cache.get(tag);
 const [w,h]=m.cell??a.cell,[l,top,r,b]=m.bounds[i],im=document.createElement('canvas');
 im.width=r-l;im.height=b-top;const c=im.getContext('2d');c.drawImage(TROLL_ATLAS.images[draw.name],i%m.cols*w+l,Math.floor(i/m.cols)*h+top,r-l,b-top,0,0,r-l,b-top);
 // Tight cel and true pivot remain compatible with the original ice and shock render effects.
 const key={image:im,scale:a.scale,px:(m.centerX??a.centerX)-l,py:(m.baseline??a.baseline)-top,
  support:[[0,0],[im.width,0],[0,im.height],[im.width,im.height]],trollCel:draw.name,trollIndex:i};
 TROLL_ATLAS.cache.set(tag,key);return key;
}
const trollRightShockRigs=new WeakMap();
function trollShockRig(rig){
 if(!rig)return null;if(trollRightShockRigs.has(rig))return trollRightShockRigs.get(rig);
 const point=([x,y,...z])=>[1-x,y,...z],mirrored={...rig,head:point(rig.head),neck:point(rig.neck),hip:point(rig.hip),arms:rig.arms.map(l=>l.map(point)),legs:rig.legs.map(l=>l.map(point))};
 trollRightShockRigs.set(rig,mirrored);return mirrored;
}
