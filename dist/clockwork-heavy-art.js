// Visual-only atlas for the original Clockwork Heavy. All combat stays in Glade.
const CLOCKWORK_HEAVY_ATLAS={ready:false,manifest:null,images:null,cache:new Map()};
let clockworkHeavyAtlasLoading;
function loadClockworkHeavyArt(){
 if(typeof Image==='undefined')return Promise.resolve(CLOCKWORK_HEAVY_ATLAS);
 if(clockworkHeavyAtlasLoading)return clockworkHeavyAtlasLoading;
 const base='assets/clockwork-heavy/';
 clockworkHeavyAtlasLoading=(async()=>{try{
  const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
  const manifest=await r.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok([name,im]);im.onerror=()=>no(Error(m.file));im.src=base+m.file;})));
  Object.assign(CLOCKWORK_HEAVY_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
 }catch(err){console.warn('Clockwork Heavy atlas unavailable; using legacy art',err.message);clockworkHeavyAtlasLoading=null;}return CLOCKWORK_HEAVY_ATLAS;})();
 return clockworkHeavyAtlasLoading;
}
function clockworkHeavyDrawing(t,f){
 const ai=t.guardAI,m=ai.actions[0],c=ai.config,age=m?Math.max(0,f-m.start):0;
 const cel=(name,index)=>({name,index:clamp(Math.floor(index),0,11)});
 const span=(a,d,n)=>clamp(Math.floor(a*n/Math.max(1,d)),0,n-1);
 const range=(name,lo,hi,a,d)=>cel(name,lo+span(a,d,hi-lo+1));
 if(ai.state==='dying'||ai.state==='dead'||t.hp<=0)return range('shutdown',0,11,f-(ai.diesAt??f+c.death)+c.death,c.death);
 if(t.frozenUntil>f)return iceAtlasDrawing(t,f);
 if(t.thawUntil>f)return cel('idle',Math.floor(f/6)%12);
 if(t.manipulated||t.magneticCarry)return cel('hurt',4);
 // Super-armored attacks retain their attack drawing even when damaged.
 if(m?.id==='charge'){
  const q=c.charge;
  if(m.stopped!==undefined)return range('charge',8,11,f-m.stopped,q.stop+q.recovery);
  if(age<q.tell)return range('charge',0,3,age,q.tell);
  return cel('charge',4+Math.floor((age-q.tell)/3)%4);
 }
 if(m?.id==='flurry'){
  const q=c.flurry,a=age-q.tell;
  if(a<0)return range('flurry',0,3,age,q.tell);
  if(a<q.active){
   const beat=Math.floor(a/q.interval),offset=a%q.interval;
   const hits=CLOCKWORK_HEAVY_ATLAS.manifest?.moves.flurry.hits??[4,6,4,6,4,6];
   return cel('flurry',offset<3?hits[beat]:offset<5?hits[beat]+1:beat%2?3:5);
  }
  return range('flurry',8,11,a-q.active,q.recovery);
 }
 if(m?.id==='missiles'){
  const q=c.missiles,a=age-q.tell;
  if(a<0)return range('missiles',0,3,age,q.tell);
  if(a<q.active){
   // The second shot is omitted at half health by existing combat logic.
   const second=m.def.windows.some(w=>w.first===q.tell+q.interval);
   return cel('missiles',a<3?4:a<7?5:a<q.interval?7:second?6:7);
  }
  return range('missiles',8,11,a-q.active,q.recovery);
 }
 if(m?.id==='hammer'){
  const q=c.hammer,a=age-q.tell;
  if(a<0)return range('hammer',0,3,age,q.tell);
  if(a<q.active)return cel('hammer',a===q.active-1?5:4);
  if(a<q.active+q.shock)return range('hammer',6,7,a-q.active,q.shock);
  return range('hammer',8,11,a-q.active-q.shock,q.recovery);
 }
 const remaining=Math.max(ai.stunUntil??0,t.stagger??0)-f;
 if(remaining>0){
  const since=f-(t.hurtAt??-Infinity);
  if(since>=0&&since<12)return range('hurt',0,5,since,12);
  return range('stun',0,11,30-remaining,30);
 }
 const since=f-(t.hurtAt??-Infinity);
 if(since>=0&&since<30)return range('hurt',0,11,since,30);
 if(Math.abs(t.speed)>6)return cel('walk',Math.floor(t.distance/10)%12);
 return cel('idle',Math.floor(f/6)%12);
}
function clockworkHeavyAtlasKey(t,f){
 const a=CLOCKWORK_HEAVY_ATLAS;if(!a.ready)return null;
 const draw=clockworkHeavyDrawing(t,f),m=a.manifest.moves[draw.name],i=draw.index,tag=draw.name+':'+i;
 if(a.cache.has(tag))return a.cache.get(tag);
 const [w,h]=a.manifest.cell,[l,top,r,b]=m.bounds[i],im=document.createElement('canvas');
 im.width=r-l;im.height=b-top;im.getContext('2d').drawImage(a.images[draw.name],i%m.cols*w+l,Math.floor(i/m.cols)*h+top,r-l,b-top,0,0,r-l,b-top);
 const key={image:im,scale:a.manifest.scale,px:a.manifest.centerX-l,py:a.manifest.baseline-top,draw};
 a.cache.set(tag,key);return key;
}
