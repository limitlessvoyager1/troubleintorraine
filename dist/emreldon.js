// Skyscale Steppe's upright duelist. World pixels and 60 Hz game frames.
const EMRELDON=Object.freeze({
 hp:360,body:148,meleeBody:50,radius:55,height:205,
 near:250,far:350,backOff:300,speed:205,decision:36,urgent:28,low:.3,
 // Reserve the longest tail and wing extent in the original sheets.
 hover:30,amplitude:10,beat:60,margin:249,
 hop:40,clearance:216,landing:200,arrival:30,trigger:470,
 wake:30,flinch:14,grounding:50,noHover:180,earth:1.5,storm:.5,defeat:60
});

class Emreldon {
 constructor(g,run,marker,arriving=false){
  const k=EMRELDON;
  this.g=g;this.run=run;
  const x=clamp(ruinsWorld(marker.x),this.left,this.right);
  this.e={...freshActor(x,k.hp,Math.sign(g.p.x-x)||-1),kind:'emreldon',
   emreldon:this,meleeBody:k.meleeBody,metalArmor:false,hasAxe:false};
  this.groundedUntil=this.safeUntil=this.resistUntil=0;
  this.next=g.frame+k.decision;
  this.approach=true;this.forward=true;
  this.set(arriving?'arrive':'hover',arriving?k.arrival:Infinity);
  this.e.floorY=this.floor(x);
  this.e.y=this.e.floorY+(arriving?k.clearance:this.lift());
  void loadEmreldonArt();
 }
 get frame(){return this.g.frame}
 get age(){return this.frame-this.start}
 get left(){return this.run.scroll+EMRELDON.margin}
 get right(){return this.run.scroll+W-EMRELDON.margin}
 get done(){return this.state==='defeat'&&this.age>=this.duration}
 get protected(){return this.frame<this.run.protected||this.run.pitProtected(this.frame)}
 get backingOff(){
  const p=this.g.p;
  return p.down>this.frame||p.getupUntil>this.frame||this.frame<this.safeUntil;
 }
 get hovering(){return this.state==='hover'||this.state==='hit'}
 set(state,duration=Infinity){
  this.state=state;this.start=this.frame;this.duration=duration;
 }
 lift(){
  const k=EMRELDON;
  return k.hover-k.amplitude*Math.cos(2*Math.PI*this.frame/k.beat);
 }
 floor(x){
  const r=this.run,u=ruinsLocal(x);
  // In Bone Hollow use intact rib tops while Reina is on the bones. Drop
  // back to the trail when she goes underneath or a cracked rib disappears.
  if(r.area===3){
   const shelf=r.solids(this.g).find(s=>s.kind!=='plateau'&&u>=s.left&&u<=s.right);
   if(shelf&&(this.g.p.floorY>=80||this.frame===r.started||
      (shelf.kind==='rib'&&this.e.floorY===shelf.top&&this.g.p.x<ruinsWorld(shelf.left))))return shelf.top;
  }
  return r.ground(u);
 }
 die(){
  if(this.state==='defeat')return;
  this.dropFrom=this.e.y;
  this.set('defeat',EMRELDON.defeat);
  this.g.sound?.('ringoDeath');
 }
 hurt(raw,element){
  const k=EMRELDON,e=this.e;
  if(e.hp<=0||raw<=0)return false;
  const earth=element==='earth',storm=['storm','wind','lightning'].includes(element);
  e.hp=Math.max(0,e.hp-raw*(earth?k.earth:storm?k.storm:1));
  if(storm)this.resistUntil=this.frame+32;
  if(!e.hp)this.die();
  else if(earth&&this.hovering){
   this.groundedUntil=this.frame+k.noHover;
   this.set('groundedHit',k.grounding);
   e.y=e.floorY;
  }else if(this.hovering)this.set('hit',k.flinch);
  return true;
 }
 // Lock the landing point at takeoff. If the other side is outside the
 // camera, keep stepping instead of performing an in-place hop.
 wingHop(){
  const k=EMRELDON,e=this.e,p=this.g.p;
  if(this.state!=='hover'||this.protected||this.backingOff||this.frame<this.groundedUntil)return false;
  const to=p.x+(Math.sign(p.x-e.x)||e.face)*k.landing;
  if(to<this.left||to>this.right)return false;
  this.jump={x:e.x,y:e.y,to};
  this.set('wingHop',k.hop);
  return true;
 }
 separate(){
  const p=this.g.p,e=this.e,k=EMRELDON;
  if(p.move?.id==='dodge'||p.y>e.floorY+125||e.floorY>p.y+105)return;
  const side=Math.sign(p.x-e.x)||e.face;
  if(Math.abs(p.x-e.x)>=k.body)return;
  // Give ground before moving Reina. No other enemy's footprint is involved.
  e.x=clamp(p.x-side*k.body,this.left,this.right);
  if((p.x-e.x)*side<k.body){
   const next=e.x+side*k.body;
   p.x=this.run.travel(this.g,p,next);
  }
 }
 step(){
  const e=this.e,p=this.g.p,k=EMRELDON;
  const gap=Math.abs(p.x-e.x);
  e.face=Math.sign(p.x-e.x)||e.face;
  if(this.frame>=this.next){
   this.next=this.frame+(e.hp<e.max*k.low?k.urgent:k.decision);
   const cornered=e.x<=this.left+k.speed/HZ||e.x>=this.right-k.speed/HZ;
   if(cornered&&gap<=k.far&&this.wingHop())return;
  }
  if(gap<=k.near)this.approach=false;
  if(gap>=k.far)this.approach=true;
  const target=this.backingOff?k.backOff:this.approach?k.near:k.far;
  // A step has a fixed stride. Standing attacks can catch it at the
  // end of a retreat rather than chasing a permanently receding target.
  if(!this.backingOff&&gap<=k.body+30&&p.move?.id==='combo')return;
  this.forward=gap>target;
  const speed=k.speed/HZ;
  e.x+=e.face*clamp(gap-target,-speed,speed);
 }
 tick(){
  const e=this.e,p=this.g.p,k=EMRELDON;
  if(!e.hp)this.die();
  if(p.down>this.frame||p.getupUntil>this.frame)this.safeUntil=Math.max(p.down,p.getupUntil||0)+k.wake;
  e.vy=e.recoil=e.stagger=0;
  if(this.state==='defeat'){
   e.y=Math.max(e.floorY,this.dropFrom-this.age*16);
   return;
  }
  if(this.age>=this.duration){
   if(this.state==='groundedHit')this.set('grounded',this.groundedUntil-this.frame);
   else{
    const landing=this.state==='wingHop';
    this.set('hover');this.next=this.frame+k.decision;
    if(landing){
     e.x=clamp(this.jump.to,this.left,this.right);
     e.y=e.floorY=this.floor(e.x);
     e.face=Math.sign(p.x-e.x)||e.face;
     this.separate();
     return;
    }
   }
  }
  const hopping=this.state==='wingHop',arriving=this.state==='arrive';
  if(hopping){
   const u=this.age/k.hop;
   e.x=this.jump.x+(this.jump.to-this.jump.x)*u*u*(3-2*u);
  }else if(this.state==='hover'||this.state==='grounded'&&this.backingOff)this.step();
  e.x=clamp(e.x,this.left,this.right);
  if(!hopping&&!arriving)this.separate();
  const floor=this.floor(e.x);
  e.floorY=floor;
  if(hopping){
   const u=this.age/k.hop;
   e.y=(1-u)*this.jump.y+u*this.floor(this.jump.to)+4*k.clearance*u*(1-u);
  }else if(arriving)e.y=floor+this.lift()+(k.clearance-k.hover)*(1-this.age/k.arrival)**2;
  else if(this.hovering){
   const goal=floor+this.lift();
   e.y+=clamp(goal-e.y,-10,10);
  }else e.y=floor;
  if(!hopping)e.face=Math.sign(p.x-e.x)||e.face;
 }
 pose(){
  const k=EMRELDON;
  switch(this.state){
   case 'arrive':return ['wingHop',6+5*this.age/k.arrival];
   case 'wingHop':return ['wingHop',11*this.age/(k.hop-1)];
   case 'hit':return ['hit',11*this.age/(k.flinch-1)];
   case 'groundedHit':return this.age<16?['groundedHit',11*this.age/15]:['stagger',(this.age-16)/4];
   case 'grounded':return ['groundedHit',11];
   case 'defeat':return ['defeat',11*this.age/(k.defeat-1)];
   default:return [this.forward?'hoverForward':'hoverBack',12*this.frame/k.beat];
  }
 }
}

const emreldonArt={root:'assets/emreldon/',images:{}};
async function loadEmreldonArt(){
 if(typeof Image==='undefined')return;
 const a=emreldonArt;
 return a.ready??=fetch(a.root+'manifest.json').then(r=>r.json()).then(async manifest=>{
  const files=Object.values(manifest.moves).flatMap(d=>d.fx?[d.file,d.fx]:[d.file]);
  await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
   const im=a.images[file]=new Image();
   im.onload=resolve;im.onerror=()=>reject(new Error('Emreldon '+file));
   im.src=a.root+file;
  })));
  a.manifest=manifest;
 });
}

function paintEmreldon(c,e,offset){
 const d=e.emreldon,a=emreldonArt,m=a.manifest;
 if(!m||d.done)return;
 const [key,time]=d.pose(),move=m.moves[key],[w,h]=m.cell;
 const scale=m.drawHeight/m.idleHeight,x=e.x-offset;
 const lift=Math.max(0,e.y-e.floorY);
 const low=clamp(1-lift/EMRELDON.clearance,0,1);
 ellipse(c,x,FLOOR-e.floorY,57+30*low,6+4*low,'rgba(15,23,36,'+(.15+.28*low)+')');
 const i=Math.floor(time)%move.frames,j=move.loop?(i+1)%move.frames:Math.min(i+1,move.frames-1);
 // The sheets already contain foot lift. Subtract it from the world arc
 // so an airborne pose never doubles the hover or hop height.
 const foot=n=>m.baseline-move.bounds[n][3],u=time%1;
 const baked=(foot(i)*(1-u)+foot(j)*u)*scale;
 const y=FLOOR-e.y+(key==='groundedHit'?0:baked);
 c.save();c.translate(x,y);c.scale(e.face*scale,scale);
 function draw(n,alpha){
  c.globalAlpha=alpha;
  for(const file of [move.file,move.fx]){
   if(file)c.drawImage(a.images[file],n%move.cols*w,Math.floor(n/move.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
  }
 }
 const fade=key==='defeat'?clamp((d.duration-d.age)/8,0,1):1;
 const blend=clamp((u-.75)*4,0,1);
 draw(i,fade*(1-blend));
 if(blend)draw(j,fade*blend);
 c.restore();
 if(d.resistUntil>d.frame){
  c.save();c.fillStyle='#a6fff7';c.strokeStyle='#102235';c.lineWidth=3;c.font='bold 18px sans-serif';c.textAlign='center';
  const y=FLOOR-e.y-230-(d.frame-d.resistUntil+32);
  c.strokeText('RESIST',x,y);c.fillText('RESIST',x,y);c.restore();
 }
}
