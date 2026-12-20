// Shared Sunny Glade / Stormwild Jungle Yellow Jacket atlas.
// Combat, positioning, swarm decisions and pollen simulation remain in index.html.
const YELLOW_JACKET_ATLAS={ready:false,manifest:null,images:null,cache:new Map()};
let yellowJacketAtlasLoading;
function loadYellowJacketArt(){
 if(typeof Image==='undefined')return Promise.resolve(YELLOW_JACKET_ATLAS);
 if(yellowJacketAtlasLoading)return yellowJacketAtlasLoading;
 const base='assets/yellow-jacket/';
 yellowJacketAtlasLoading=(async()=>{try{
  const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');
  const manifest=await res.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok([name,im]);im.onerror=()=>no(Error(m.file));im.src=base+m.file;})));
  Object.assign(YELLOW_JACKET_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
 }catch(err){console.warn('Yellow Jacket atlas unavailable; using legacy art',err.message);yellowJacketAtlasLoading=null;}return YELLOW_JACKET_ATLAS;})();
 return yellowJacketAtlasLoading;
}
function yellowJacketDrawing(t,f){
 const ai=t.jacket,m=ai.move,c=YELLOW_JACKET,age=m?Math.max(0,f-m.start):0;
 const cel=(name,index)=>({name,index:clamp(Math.floor(index),0,11)});
 const span=(a,dur,n=12)=>clamp(Math.floor(a*n/Math.max(1,dur)),0,n-1);
 const range=(name,lo,hi,a,start,end)=>cel(name,lo+span(a-start,end-start,hi-lo+1));
 if(t.hp<=0)return cel('defeat',span(f-(ai.death??t.defeatAt??f),24));
 if(t.frozenUntil>f)return cel('hurt',3);
 const r=knockdownMotion(t,f);
 if(r){
  if(r.rise>0)return cel('rise',12-(t.down-f));
  if(r.air)return cel('fall',span(r.age,20,8));
  return cel('fall',8+span(r.age-7,12,4));
 }
 if(t.thawUntil>f)return cel('rise',span(ICE_THAW_FRAMES-(t.thawUntil-f),ICE_THAW_FRAMES));
 if(t.manipulated||t.tornadoCarry||t.tatsumakiCarry||t.magneticCarry||t.earthFlight||t.sakuraFlight||t.tenkuLaunch)return cel('fall',Math.floor(f/3)%8);
 if(t.denjiHalt?.until>f||t.tenraiShock?.until>f||t.jiraiStun?.end>f||t.stagger>f||t.reel>f||t.vy||f-(t.hurtAt??-Infinity)<12)
  return cel('hurt',span(f-(t.hurtAt??f),24));
 if(m?.id==='strafe'){
  const q=c.strafe;
  if(age<q.tell)return range('strafe',0,3,age,0,q.tell);
  if(age<q.tell+q.active)return range('strafe',4,8,age,q.tell,q.tell+q.active);
  return range('strafe',9,11,age,q.tell+q.active,q.tell+q.active+q.recovery);
 }
 if(m?.id==='flurry'){
  const q=c.flurry,last=q.tell+(q.count-1)*q.interval;
  if(age<q.tell)return range('flurry',0,3,age,0,q.tell);
  if(age<=last){
   const beat=Math.floor((age-q.tell)/q.interval),offset=(age-q.tell)%q.interval;
   const hits=YELLOW_JACKET_ATLAS.manifest?.moves.flurry.hits??[4,5,6,7,6];
   return cel('flurry',offset<2?hits[beat]:offset<4?8:Math.max(4,hits[beat]-1));
  }
  return range('flurry',9,11,age,last+1,last+q.recovery);
 }
 if(m?.id==='drop'){
  const q=c.drop;if(m.tellAt===undefined)return cel('evade',Math.floor(age/2)%12);
  const phase=f-m.tellAt;
  if(phase<q.tell)return range('drop',0,3,phase,0,q.tell);
  if(phase<q.tell+q.active-6)return range('drop',4,8,phase,q.tell,q.tell+q.active-6);
  return range('drop',9,11,phase,q.tell+q.active-6,q.tell+q.active);
 }
 if(m?.id==='wall'){
  const q=c.wall;
  if(age<q.tell)return range('wall',0,3,age,0,q.tell);
  if(age<q.tell+q.active-6)return range('wall',4,8,age,q.tell,q.tell+q.active-6);
  return range('wall',9,11,age,q.tell+q.active-6,q.tell+q.active);
 }
 if(ai.state==='reposition'||ai.dartUntil>f)return cel('evade',Math.floor(f/2)%12);
 return cel('flight',Math.floor(f/(ai.lastAlive?2:3))%12);
}
function yellowJacketAtlasKey(draw){
 const a=YELLOW_JACKET_ATLAS;if(!a.ready)return null;
 const m=a.manifest.moves[draw.name],i=draw.index,tag=draw.name+':'+i;
 if(a.cache.has(tag))return a.cache.get(tag);
 const [w,h]=a.manifest.cell,[l,top,r,b]=m.bounds[i],im=document.createElement('canvas');
 im.width=r-l;im.height=b-top;im.getContext('2d').drawImage(a.images[draw.name],i%m.cols*w+l,Math.floor(i/m.cols)*h+top,r-l,b-top,0,0,r-l,b-top);
 const key={image:im,scale:a.manifest.scale,px:a.manifest.centerX-l,py:a.manifest.baseline-top,draw};
 a.cache.set(tag,key);return key;
}
function yellowJacketBodyY(t,y,key){
 const ground=y+heightAboveFloor(t);
 // The center-registered flying pose follows simulated height. During descent
 // or a low attack, stop the lowest visible part at the actual surface.
 return Math.min(y,ground-(key.image.height-key.py)*key.scale);
}
function paintYellowJacketAtlas(c,g,t,x,y){
 if(!YELLOW_JACKET_ATLAS.ready)return false;
 const f=g.frame,ai=t.jacket,death=f-(ai.death??f),frozen=t.frozenUntil>f,draw=yellowJacketDrawing(t,f);
 if(ai.puffed&&death>34)return true;
 const key=yellowJacketAtlasKey(draw),bodyY=yellowJacketBodyY(t,y,key),mirror=t.face<0;
 c.save();
 if(ai.puffed)c.globalAlpha*=Math.max(0,1-death/34);
 ellipse(c,x,FLOOR+4,Math.max(19,38-t.y*.15),4,'#212a225e');
 // Recovered art supplies true wing and abdomen poses; no procedural slicing.
 c.save();
 if(frozen)c.filter='saturate(.38) brightness(1.23)';
 else if(t.flash>f)c.filter='brightness(1.35)';
 sprite(c,key,x,bodyY,mirror,t.otatsuTurn??0);
 c.restore();
 if(frozen)paintIcePrison(c,t,x,bodyY,f,key,mirror);
 else if(!ai.puffed){
  const dust=ai.role==='duster'?9:3;
  for(let i=0;i<dust;i++)ellipse(c,x-t.face*(2+i%4*7)+Math.sin(f*.14+i*2)*8,bodyY+13+i%3*4,2+i%3*.55,1.7,rgb('241,185,66',.42));
  paintElementHits(c,t,f,x,bodyY,(dx,dy)=>[x+dx*.7,bodyY-32+dy*.56],g.ragingFlames);
 }
 c.restore();return true;
}
