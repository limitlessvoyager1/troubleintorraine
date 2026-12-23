// Distances use world pixels. Timings use the game's 60 Hz simulation clock.
const GILDED_WYVERN=Object.freeze({
 hp:400,body:254,meleeBody:144,radius:161,height:140,
 cruise:240,low:150,near:250,far:450,preferred:350,speed:300,
 fleeLift:28,bank:24,edge:280,lurch:10,
 limit:100,hit:12,earthHit:30,recoveryBonus:1.5,drain:12,delay:120,
 fall:28,stun:150,earthStun:180,rise:40,takeoff:30,defeat:48
});

class GildedWyvern{
 constructor(g,run,marker){
  const k=GILDED_WYVERN;
  this.g=g;this.run=run;
  const x=clamp(ruinsWorld(marker.x),run.scroll+k.edge,run.scroll+W-k.edge);
  this.side=Math.sign(x-g.p.x)||1;
  this.e={...freshActor(x,k.hp,-this.side),kind:'gilded-wyvern',wyvern:this,
   meleeBody:k.meleeBody,metalArmor:false,hasAxe:false};
  this.meter=0;this.lastHit=this.banked=-Infinity;
  this.altitude=k.cruise;
  this.set('cruise');this.position();
  void loadGildedWyvernArt();
 }
 get frame(){return this.g.frame}
 get age(){return this.frame-this.start}
 get airborne(){return this.state==='cruise'||this.state==='recover'}
 get done(){return this.state==='defeat'&&this.age>=this.duration}
 set(state,duration=Infinity){
  this.state=state;this.start=this.frame;this.duration=duration;
 }
 // A recovery holds its horizontal position even if Reina rushes in.
 recover(frames){
  this.set('recover',frames);
  this.altitude=GILDED_WYVERN.low;this.position();
 }
 position(){
  const e=this.e,k=GILDED_WYVERN;
  e.floorY=this.run.ground(ruinsLocal(e.x));
  // Keep the grounded opening through the entire takeoff beat.
  e.y=e.floorY+(this.airborne||this.state==='fall'?Math.max(0,this.altitude-k.height/2):0);
 }
 fly(){
  const g=this.g,p=g.p,e=this.e,k=GILDED_WYVERN;
  const left=this.run.scroll+k.edge,right=this.run.scroll+W-k.edge;
  // Bank across only when cornered. Keep the chosen destination through
  // the crossing, even while Reina is still on the old side.
  const room=this.side>0?right-p.x:p.x-left;
  if(room<k.near&&W-2*k.edge-room>=k.near){
   this.side*=-1;this.banked=this.frame;
  }
  const dir=Math.sign(p.x-e.x)||e.face;
  if(dir!==e.face){e.face=dir;this.banked=this.frame}
  const dash=p.move?.id==='flying'||p.move?.id==='dodge';
  const toward=(g.input.x||p.leap?.dir||(dash?p.move.dir:Math.sign(p.speed)))===-dir;
  const rushing=g.input.run||dash||p.leap||!onFloor(p);
  this.fleeing=Boolean(toward&&rushing&&Math.abs(p.x-e.x)<k.far);
  const gap=(e.x-p.x)*this.side;
  const distance=this.fleeing?k.far:clamp(gap,k.near,k.preferred);
  const speed=k.speed/HZ;
  const goal=clamp(p.x+this.side*distance,left,right);
  e.x=clamp(e.x+clamp(goal-e.x,-speed,speed),left,right);
  const lift=this.fleeing||gap<k.near/2?k.fleeLift:0;
  this.altitude+=clamp(k.cruise+lift-this.altitude,-3,3);
 }
 separate(){
  const p=this.g.p,e=this.e,k=GILDED_WYVERN;
  if(p.move?.id==='dodge'||p.y-e.floorY>125||Math.abs(p.x-e.x)>=k.body)return;
  const floor=onFloor(p)&&Math.abs(p.y-this.run.ground(ruinsLocal(p.x)))<1,side=Math.sign(p.x-e.x)||e.face;
  p.x=clamp(e.x+side*k.body,W+26,W+this.run.areaInfo.width-26);
  if(floor)p.y=p.floorY=this.run.ground(ruinsLocal(p.x));
 }
 hurt(raw,element){
  const e=this.e,k=GILDED_WYVERN;
  if(!e.hp||raw<=0)return false;
  e.hp=Math.max(0,e.hp-raw);
  if(!e.hp)this.die();
  else if(this.airborne){
   const earth=element==='earth',hit=earth?k.earthHit:k.hit;
   this.lastHit=this.frame;
   this.meter=Math.min(k.limit,this.meter+hit*(this.state==='recover'?k.recoveryBonus:1));
   if(this.meter>=k.limit){
    this.stunTime=earth?k.earthStun:k.stun;
    this.fallFrom=this.altitude;
    this.set('fall',k.fall);
   }
  }
  return true;
 }
 die(){
  if(this.state==='defeat')return;
  const k=GILDED_WYVERN;
  // Continue a tumble already in progress. A grounded defeat starts
  // at the crash drawing, never sending a downed wyvern back into the air.
  this.deathStart=this.airborne?0:this.state==='fall'?this.age:k.fall;
  if(this.airborne)this.fallFrom=this.altitude;
  this.set('defeat',k.defeat-this.deathStart);
 }
 tick(){
  const e=this.e,k=GILDED_WYVERN;
  if(!e.hp){this.die();return}
  e.vy=e.recoil=e.stagger=0;
  if(this.age>=this.duration){
   switch(this.state){
    case 'recover':this.set('cruise');break;
    case 'fall':this.set('stun',this.stunTime);break;
    case 'stun':this.set('rise',k.rise);break;
    case 'rise':this.set('takeoff',k.takeoff);break;
    case 'takeoff':this.meter=0;this.altitude=k.cruise;this.set('cruise');break;
   }
  }
  if(this.airborne){
   if(this.frame-this.lastHit>k.delay)this.meter=Math.max(0,this.meter-k.drain/HZ);
   if(this.state==='cruise')this.fly();
  }else if(this.state==='fall'){
   this.altitude=this.fallFrom*(1-(this.age/k.fall)**2);
  }else{
   this.altitude=this.state==='takeoff'?k.cruise*clamp(2*this.age/k.takeoff-1,0,1):0;
   this.separate();
  }
  this.position();
 }
 // Reuse the opaque impact and landing drawings for the grounded poses.
 // The lurch is entirely in the sheet. It never changes AI timing or spacing.
 pose(){
  const k=GILDED_WYVERN,t=this.age;
  if(this.state==='defeat')return ['defeat',Math.floor((t+this.deathStart)*12/k.defeat)];
  if(this.state==='fall')return ['defeat',Math.floor(t*7/k.fall)];
  if(this.state==='stun')return ['defeat',t<4?7:8];
  if(this.state==='rise')return ['land',8+Math.floor(t*4/k.rise)];
  if(this.state==='takeoff')return ['takeoff',Math.floor(t*12/k.takeoff)];
  const hit=this.frame-this.lastHit,turn=this.frame-this.banked;
  if(hit<k.lurch)return ['hitLurch',Math.round(hit*11/(k.lurch-1))];
  if(this.state==='recover')return ['hoverTired',Math.floor(t/4)%12];
  if(turn<k.bank)return ['glideTurn',Math.floor(turn*12/k.bank)];
  return ['fly',Math.floor(t/3)%12];
 }
}

const wyvernArt={root:'assets/gilded-wyvern/',images:{}};
async function loadGildedWyvernArt(){
 if(typeof Image==='undefined')return;
 const a=wyvernArt;
 return a.ready??=fetch(a.root+'manifest.json').then(r=>r.json()).then(async m=>{
  await Promise.all(Object.entries(m.moves).map(([key,def])=>new Promise((resolve,reject)=>{
   const image=a.images[key]=new Image();
   image.onload=resolve;image.onerror=()=>reject(new Error('Gilded Wyvern '+def.file));
   image.src=a.root+def.file;
  })));
  a.manifest=m;
 });
}
function paintGildedWyvern(c,e,offset){
 const m=wyvernArt.manifest,d=e.wyvern,k=GILDED_WYVERN;
 if(!m||d.done)return;
 const [name,i]=d.pose(),def=m.moves[name],[w,h]=m.cell;
 const scale=k.cruise/(m.baseline-m.centerY),x=e.x-offset,y=FLOOR-e.floorY;
 // Landing, takeoff and the complete fall are already drawn relative to the baseline.
 let height=d.airborne?d.altitude:k.cruise,altitude=d.altitude;
 if(name==='defeat'&&i<7){
  height+=((d.fallFrom??k.cruise)-k.cruise)*(1-i/7);
  altitude=d.fallFrom*(1-(i/7)**2);
 }else if(name==='defeat')altitude=0;
 const low=clamp(1-altitude/k.cruise,0,1);
 c.save();
 if(!e.hp)c.globalAlpha=clamp((d.duration-d.age)/12,0,1);
 ellipse(c,x,y,118+72*low,12+6*low,'rgba(23,14,31,'+(.47+.25*low)+')');
 c.translate(x,y-height);c.scale(e.face*scale,scale);
 c.drawImage(wyvernArt.images[name],i%def.cols*w,Math.floor(i/def.cols)*h,w,h,-m.centerX,-m.centerY,w,h);
 c.restore();
}
