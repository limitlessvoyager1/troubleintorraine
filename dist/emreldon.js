// Skyscale Steppe's upright duelist. World pixels and 60 Hz game frames.
const EMRELDON=Object.freeze({
 hp:490,body:148,meleeBody:50,radius:55,height:205,
 near:250,far:350,backOff:300,speed:205,decision:36,urgent:28,low:.3,
 // Reserve the longest tail and wing extent in the original sheets.
 hover:30,amplitude:10,beat:60,margin:249,
 hop:40,clearance:216,landing:200,arrival:30,trigger:470,
 footwork:30,
 wind:{ride:.3,dash:.5},
 vortex:{tell:24,active:60,open:40,reach:500,pull:3,blast:300,damage:.04},
 // Paired cels advance every three ticks during the throw. Heights are
 // relative to the capture surface, including the single ground bounce.
 grab:{tell:20,travel:16,distance:220,grip:100,rise:40,height:260,damage:.16,
  impact:5,land:10,landGap:80,open:40,strain:30,letGo:18,stagger:60,
  dragon:[260,260,255,245,224,194,159,117,70,26,0,0],
  reina:[260,254,225,176,103,0,27,38,27,0,0,0],
  gap:[100,100,100,100,99,97,94,90,86,82,80,80]},
 counter:{window:120,cooldown:360,cross:12,hold:90,catch:8,slash:18,hit:6,
  reach:205,damage:.12,push:120,open:30,broken:60},
 wing:{tell:16,reach:170,damage:[.06,.06,.10],interval:14,pause:20,open:35,parried:30,push:120},
 gale:{tell:14,distance:420,travel:28,damage:.08,push:80,skid:30},
 claws:{reach:160,hits:[5,13],duration:20,damage:.05},
 // A flinch jolts it back 16 px over its first 8 frames and tilts it away.
 recoil:{distance:16,frames:8,tilt:.16,flash:6,shake:7},
 burst:{flinches:8,window:240},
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
  this.recent=[];this.counterReady=0;this.guarded=0;
  this.approach=true;this.forward=true;this.closeUntil=0;
  this.set(arriving?'arrive':'hover',arriving?k.arrival:Infinity);
  this.e.floorY=this.floor(x);
  this.e.y=this.e.floorY+(arriving?k.clearance:this.lift());
  void loadEmreldonArt(g.currentGem());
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
 get hovering(){return this.state==='hover'||this.state==='hit'||this.attacking}
 set(state,duration=Infinity){
  this.state=state;this.start=this.frame;this.duration=duration;
 }
 // Grounded by earth: it keeps fighting on foot until it can hover again.
 get onFoot(){return this.frame<this.groundedUntil}
 lift(){
  const k=EMRELDON;
  if(this.onFoot)return 0;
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
  this.closeUntil=0;
  this.dropFrom=this.e.y;
  this.set('defeat',EMRELDON.defeat);
  this.g.sound?.('ringoDeath');
 }
 get counterActive(){
  return this.state==='counterStance'&&this.age<EMRELDON.counter.hold;
 }
 get countering(){
  return this.counterActive||this.state==='counterCatch'||
   this.state==='counterRiposte'&&this.age<EMRELDON.counter.hit;
 }
 readPressure(){
  const k=EMRELDON.counter;
  if(this.recent.length<3||this.frame<this.counterReady||this.safe||
     this.frame<this.groundedUntil||!['hover','hit'].includes(this.state))return;
  if(this.frame-this.recent[0]>k.window||this.lastAttack==='counterStance'&&this.repeats>=2)return;
  this.recent=[];
  this.repeats=this.lastAttack==='counterStance'?this.repeats+1:1;
  this.lastAttack='counterStance';
  this.counterReady=this.frame+k.cooldown;
  this.closeUntil=0;
  this.e.face=Math.sign(this.g.p.x-this.e.x)||this.e.face;
  this.set('counterStance',k.hold);
 }
 counterTick(){
  const k=EMRELDON.counter,e=this.e;
  if(this.protected||this.backingOff||!this.g.p.hp){
   this.resume();
   return;
  }
  if(this.age>=this.duration){
   if(this.state==='counterStance')this.set('counterDrop',k.open);
   else if(this.state==='counterCatch')this.set('counterRiposte',k.slash);
   else{
    const hop=this.state==='counterDrop';
    this.resume();
    if(hop)this.wingHop();
    return;
   }
  }
  // The crossed wings protect one direction. Keep the planted position
  // and facing through the catch, even if Reina goes over or behind it.
  e.x=clamp(e.x,this.left,this.right);
  this.separate(true);
  e.floorY=this.floor(e.x);
  e.y=e.floorY+EMRELDON.hover;
  if(this.state==='counterRiposte'&&this.age===k.hit){
   this.g.sound?.('statueSwing');
   this.contact('Counter Riposte',k.reach,k.damage,k.push,true);
  }
 }
 // Intercept before the individual projectile handlers can apply poison,
 // burn, shock or piercing hits. Keep the original sprite on its return arc.
 deflect(q){
  const e=this.e;
  if(!this.countering||q.hostile||q.actor||q.tag==='earth'||q.form==='earth'||
     q.hits?.has?.(e)||q.skipTarget)return false;
  const speed=q.speed??(q.style==='engetsu'?KARYU.speed:q.style==='raikoBolt'?RAIKO.speed:
   q.style==='jiraiBomb'?Math.abs(q.endX-q.startX)*HZ/q.flight:
   q.style==='tornado'?OTATSU.speed*HZ:0);
  const dx=(q.vx??q.dir*speed)/HZ,dy=(q.vy??0)/HZ;
  if(!Number.isFinite(dx)||dx*e.face>=0||(q.x-e.x)*e.face<0)return false;
  const pad=q.radius??6,x=e.x+e.face*96,h=q.height??pad;
  const u=segmentBoxEntry(q.x,q.y,dx,dy,Math.min(x,e.x)-pad,Math.max(x,e.x)+pad,
    e.y+6-h,e.y+EMRELDON.height+h);
  if(u===null)return false;
  q.x+=u*dx;q.y+=u*dy;
  if(q.style==='tornado')this.g.endOtatsu(q,true);
  this.bounce(q);
  return true;
 }
 bounce(q){
  if(q.control){q.control.releaseAt=this.frame;q.control=null;}
  q.dir=this.e.face;q.vx=q.dir*540;q.vy=350;
  q.emreldonBounce=true;q.damage=0;q.force=0;q.life=17;
  this.deflection={x:q.x,y:q.y,at:this.frame};
  this.g.sound?.('guardThud');
 }
 hurt(raw,element,source=null,dir=0,move=''){
  const k=EMRELDON,e=this.e;
  if(e.hp<=0||raw<=0)return false;
  const earth=element==='earth',storm=['storm','wind','lightning'].includes(element);
  const breaking=earth&&this.countering;
  if(this.countering&&!earth&&!source?.galeTurn){
   const projectile=guardProjectile(source,move)||source?.magLauncher||source?.hanabiPayload||
    typeof source?.charged==='boolean'||this.g.projectiles.includes(source);
   const front=projectile&&dir?dir===-e.face:(this.g.p.x-e.x)*e.face>=0;
   if(front){
    if(projectile){
     if(this.g.projectiles.includes(source))this.bounce(source);
    }else if(this.counterActive){
     this.set('counterCatch',k.counter.catch);
     this.g.sound?.('guardParry');
    }
    return false;
   }
  }
  e.hp=Math.max(0,e.hp-raw*(earth?k.earth:storm?k.storm:1));
  this.closeUntil=0;
  // Every landed hit shows: a white flash and a jolt away from Reina, even
  // during an attack it can't be knocked out of.
  this.hitAt=this.frame;this.hitSide=Math.sign(e.x-this.g.p.x)||-e.face;
  if(storm)this.resistUntil=this.frame+32;
  if(!source?.galeTurn){
   // Successful contacts only. The three most recent times are sufficient
   // for a sliding window, including a burst that straddles the cooldown.
   this.recent.push(this.frame);
   if(this.recent.length>3)this.recent.shift();
  }
  // Finish a latched throw even when a projectile was already in flight.
  if(this.paired)return true;
  if(!e.hp)this.die();
  else if(breaking){
   this.groundedUntil=this.frame+k.noHover;
   this.set('groundedHit',k.counter.broken);
   e.y=e.floorY;
   this.g.sound?.('guardBreak');
  }else if(earth&&!this.onFoot&&(this.hovering||this.state==='counterDrop')){
   this.groundedUntil=this.frame+k.noHover;
   this.set('groundedHit',k.grounding);
   e.y=e.floorY;
  }else if(this.telling)this.set('punished',k.flinch);
  else if((this.hovering&&!this.attacking)||this.countering){
   this.set('hit',k.flinch);
   // No endless stun: after eight flinches in 4 seconds it bursts free with a
   // Wind Vortex blast (if the Counter Stance isn't about to answer instead).
   // Not while earth has it grounded: that window is Earth form's reward.
   this.flinches=(this.flinches??[]).filter(t=>this.frame-t<k.burst.window);
   this.flinches.push(this.frame);
   if(this.flinches.length>=k.burst.flinches&&this.frame<this.counterReady&&!this.onFoot){
    this.flinches=[];this.set('hover');this.repeats=0;
    if(!this.attack('windVortex','blast'))this.set('hit',k.flinch);
   }
  }
  this.readPressure();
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
 separate(anchored=false){
  const p=this.g.p,e=this.e,k=EMRELDON;
  if(p.move?.id==='dodge'||p.y>e.floorY+125||e.floorY>p.y+105)return;
  const side=Math.sign(p.x-e.x)||e.face;
  // Ease out of the two close paired poses without teleporting either actor.
  const distance=this.clearanceUntil>this.frame?
   k.body-4*(this.clearanceUntil-this.frame):k.body;
  if(Math.abs(p.x-e.x)>=distance)return;
  // Give ground before moving Reina. No other enemy's footprint is involved.
  if(!anchored)e.x=clamp(p.x-side*distance,this.left,this.right);
  if((p.x-e.x)*side<distance){
   const next=e.x+side*distance;
   p.x=this.run.travel(this.g,p,next);
  }
 }
 get paired(){return this.state==='grabHold'||this.state==='grabRelease'}
 get liftCamera(){
  if(!this.paired||this.grip.form==='earth')return 0;
  const u=clamp((this.e.y-this.grip.floor)/EMRELDON.grab.height,0,1);
  return u*(93+this.grip.floor+46*u*u);
 }
 grabTick(){
  const k=EMRELDON.grab,e=this.e,g=this.g,p=g.p;
  const t=this.age-k.tell;
  if(this.safe){this.resume();return}
  if(t<0){
   e.x=clamp(e.x,this.left,this.right);
   this.separate();
   e.y=e.floorY=this.floor(e.x);
   this.origin=e.x;
   return;
  }
  if(!t)g.sound?.('hienSwing');
  // Lunge only in the telegraphed direction. Stop when the palms reach
  // the target, not when the centre of the duelist passes through her.
  const dir=e.face;
  e.x=clamp(this.origin+dir*k.distance*t/k.travel,this.left,this.right);
  e.y=e.floorY=this.floor(e.x);
  const gap=(p.x-e.x)*dir;
  if(gap>=0&&gap<=k.grip&&Math.abs(p.y-e.y)<=64&&p.move?.id!=='dodge'&&
     onFloor(p)&&p.vy<=0&&!p.leap&&emreldonPairReady(g.currentGem())){
   this.grip={x:p.x,floor:p.floorY,form:g.currentGem(),dir};
   e.x=p.x-dir*k.grip;
   e.y=e.floorY=p.floorY;
   p.move=p.leap=p.transform=g.chargeGesture=g.comboLink=null;
   p.recoil=p.vy=p.speed=0;p.face=-dir;
   lowerGuard(g,true);
   this.set('grabHold',this.grip.form==='earth'?k.strain:k.rise);
   g.sound?.('guardThud');
   return;
  }
  if(t>=k.travel)this.set('grabMiss',12);
 }
 pairTick(){
  const k=EMRELDON.grab,g=this.g,p=g.p,e=this.e;
  const {x,floor,dir,form}=this.grip,heavy=form==='earth';
  p.x=x;p.face=-dir;p.floorY=floor;p.vy=p.recoil=p.speed=0;
  e.face=dir;e.floorY=floor;
  if(this.state==='grabHold'){
   const u=this.age/this.duration;
   e.y=p.y=floor+(heavy?0:k.height*u*u*(3-2*u));
   if(this.age<this.duration)return;
   this.set('grabRelease',heavy?k.letGo:33);
   g.sound?.(heavy?'guardBreak':'statueSwing');
  }
  if(heavy){
   e.y=p.y=floor;
   if(this.age>=this.duration){
    this.set('punished',k.stagger);
    this.clearanceUntil=this.frame+(EMRELDON.body-k.grip)/4;
    this.grip=null;
   }
   return;
  }
  // Both trajectories share the same clock as the paired drawings.
  const phase=this.age/3,i=Math.min(10,Math.floor(phase)),u=phase-i;
  const track=values=>values[i]+(values[i+1]-values[i])*u;
  p.y=floor+track(k.reina);
  e.y=floor+track(k.dragon);
  e.x=x-dir*track(k.gap);
  if(this.age===3*k.impact){
   this.run.damage(g,k.damage);
   p.downStart=this.frame;p.down=this.frame+54;p.downDir=dir;p.downLanded=true;
   g.fx('dust',x,floor,{life:22});
   g.sound?.('ringoBoom');
  }
  if(this.age>=this.duration){
   // The last three ticks of the paired fall already show the landing.
   p.reinaImpact={impact:p.downStart,at:p.downStart};
   this.set('grabRecovery',k.open-(this.duration-3*k.land));
   this.clearanceUntil=this.frame+this.duration+(EMRELDON.body-k.landGap)/4;
   this.grip=null;
  }
 }
 grabPose(){
  const t=this.age,k=EMRELDON.grab,m=emreldonArt.manifest?.moves.grabLunge;
  const phase=(key,from,to,u)=>{
   const [a,b]=m?.[key]??[from,to];
   return ['grabLunge',a+(b-a)*clamp(u,0,1)];
  };
  if(this.state==='shoulderGrab'){
   if(t<k.tell)return phase('tell',0,4,t/(k.tell-1));
   return phase('active',5,8,(t-k.tell)/k.travel);
  }
  if(this.state==='grabMiss')return phase('recover',9,11,t/(this.duration-1));
  if(this.state==='grabRecovery')return ['groundedHit',7+4*t/(this.duration-1)];
  return [this.state,11*t/this.duration];
 }
 get attacking(){return ['wingCombo','galeDash','clawRush'].includes(this.state)}
 get telling(){
  return this.state==='wingCombo'&&this.age<EMRELDON.wing.tell||
         this.state==='galeDash'&&this.age<EMRELDON.gale.tell;
 }
 get safe(){
  return this.protected||this.backingOff||!this.g.p.hp||reinaTransforming(this.g);
 }
 // Gale Turn redirects only the current gust for this duelist. It must
 // not change the terrain wind or the next gust for the entire area.
 get wind(){
  const dir=this.run.wind(this.g);
  return dir&&this.turnedAt===this.run.gustAt?this.turnedDir:dir;
 }
 turnWind(dir){
  this.turnedAt=this.run.gustAt;
  this.turnedDir=dir;
  this.hurt(.12*this.e.max,'storm',{galeTurn:true});
 }
 // Grounded by earth it walks at 60% speed, so Reina can catch it.
 stride(dir){
  return EMRELDON.speed/HZ*(1+EMRELDON.wind.ride*dir*this.wind)*(this.onFoot?.6:1);
 }
 get windWeight(){return this.g.currentGem()==='earth'?.5:1}
 hazardBehind(){
  const r=this.run,p=this.g.p,x=ruinsLocal(p.x);
  const dir=Math.sign(p.x-this.e.x)||this.e.face;
  const reach=EMRELDON.vortex.blast*this.windWeight;
  const behind=u=>(u-x)*dir>0&&(u-x)*dir<=reach;
  if(r.jets.some(q=>behind(q.x))||r.areaInfo.vents?.some(behind))return true;
  if(this.g.currentGem()!=='fire'&&r.fire.some(q=>q.state==='burning'&&behind(q.x)))return true;
  if(r.areaInfo.gaps.some(([l,h])=>behind(dir>0?l:h)))return true;
  return r.solids(this.g).some(s=>s.kind!=='plateau'&&x>=s.left&&x<=s.right&&
   Math.abs(p.floorY-s.top)<1&&behind(dir>0?s.right:s.left));
 }
 vortexTick(){
  const g=this.g,p=g.p,e=this.e,k=EMRELDON.vortex;
  if(this.protected||this.backingOff||!p.hp){this.resume();return}
  e.x=clamp(e.x,this.left,this.right);
  this.separate(true);
  e.floorY=this.floor(e.x);e.y=e.floorY+this.lift();
  if(this.age>=this.duration){
   if(this.state==='vortexDrop'){this.resume();return}
   if(this.state==='vortexSpread'){
    this.set(this.vortexMode==='pull'?'vortexPull':'vortexBlast',k.active);
    g.sound?.('otatsuRelease');
   }else this.set('vortexDrop',k.open);
  }
  if(this.state==='vortexSpread'||this.state==='vortexDrop')return;
  const dir=e.face,gap=(p.x-e.x)*dir;
  if(reinaTransforming(g)||p.move?.id==='dodge'||gap<0||gap>k.reach||p.y>e.y+EMRELDON.height||p.y+156<e.y)return;
  if(this.state==='vortexPull'){
   const dx=Math.min(k.pull*this.windWeight,Math.max(0,gap-EMRELDON.wing.reach));
   p.x=this.run.travel(g,p,p.x-dir*dx);
   this.pulledAt=this.frame;
   if((p.x-e.x)*dir<=EMRELDON.wing.reach){
    this.resume();
    const grab=this.guarded>=2||guarding(g)||Math.random()<.5;
    if(!grab||!this.attack('shoulderGrab'))this.attack('wingCombo');
   }
   return;
  }
  // Resolve the burst once. Holding guard braces against the remaining
  // wind, while a timed parry deflects it without cancelling the cast.
  if(this.brace===undefined){
   const defense=defendReina(g,p.max*k.damage,dir,'Wind Vortex',e);
   this.brace=defense==='parry'?0:defense==='block'?REINA_GUARD.push:1;
   this.guarded=defense==='block'?this.guarded+1:0;
   if(this.brace)this.run.damage(g,k.damage*(defense==='block'?REINA_GUARD.damage:1));
  }
  p.x=this.run.travel(g,p,p.x+dir*k.blast/k.active*this.brace*this.windWeight);
 }
 choose(gap){
  if(this.safe)return;
  const roll=Math.random(),k=EMRELDON;
  if(gap<=k.wing.reach){
   // Take the extra 25% for a hazard blast from the combo share.
   if(roll<(this.hazardBehind()?.4:.15))this.attack('windVortex','blast');
   else if(roll<.6)this.attack('wingCombo');
   else if(roll<.85)this.attack('shoulderGrab');
  }else if(gap>400){
   if(roll<.5)this.attack('galeDash');
   else if(roll<.8)this.attack('windVortex','pull');
  }else if(roll<.35)this.attack('galeDash');
  else if(roll<.6)this.closeUntil=this.frame+80;
  else if(roll<.85)this.attack('shoulderGrab');
 }
 attack(name,string){
  if(this.state!=='hover'||this.safe||this.frame<this.groundedUntil)return false;
  const k=EMRELDON,e=this.e;
  if(this.lastAttack===name&&this.repeats>=2)return false;
  if(!['wingCombo','galeDash','shoulderGrab','windVortex'].includes(name))return false;
  if(name==='shoulderGrab'&&!emreldonPairReady(this.g.currentGem()))return false;
  this.repeats=this.lastAttack===name?this.repeats+1:1;
  this.lastAttack=name;
  this.closeUntil=0;
  e.face=Math.sign(this.g.p.x-e.x)||e.face;
  if(name==='windVortex'){
   this.vortexMode=string??(Math.abs(this.g.p.x-e.x)<=k.wing.reach?'blast':'pull');
   this.brace=undefined;
   this.set('vortexSpread',k.vortex.tell);
   this.g.sound?.('otatsuSpin1');
  }else if(name==='shoulderGrab'){
   this.guarded=0;this.origin=e.x;
   this.set(name,k.grab.tell+k.grab.travel);
   warnGuard(this.g,e,{unblockable:true});
  }else if(name==='wingCombo'){
   const w=k.wing;
   string??=Math.floor(Math.random()*3)+1;
   if(e.hp<e.max*k.low&&string===2)string=1;
   this.contacts=[w.tell,w.tell+w.interval];
   if(string!==2)this.contacts.push(this.contacts[1]+(string===3?w.pause:w.interval));
   this.set(name,this.contacts.at(-1)+1+w.open);
  }else{
   this.connected=false;
   this.set(name,k.gale.tell+k.gale.travel);
  }
  return true;
 }
 // A push is a fixed travel budget, not a velocity that depends on floor
 // friction or the current form. Consume it over eight ticks through terrain.
 push(){
  const q=this.shove;
  if(!q)return;
  const g=this.g,p=g.p;
  const dx=q.distance*(2*q.left-1)/64;
  p.x=this.run.travel(g,p,p.x+dx);
  if(!--q.left)this.shove=null;
 }
 contact(name,reach,rate,shove=0,unblockable=false){
  const g=this.g,p=g.p,e=this.e,dir=e.face;
  const gap=(p.x-e.x)*dir;
  if(this.safe||p.move?.id==='dodge'||gap<0||gap>reach||p.y>e.y+156||p.y+150<e.y)return false;
  const defense=unblockable?null:defendReina(g,p.max*rate,dir,name,e);
  this.guarded=defense==='block'?this.guarded+1:0;
  if(defense==='parry'){
   // The generic guard path grants 45 ticks. This duelist has a shorter
   // opening and the counter bonus must expire with it.
   e.parriedUntil=this.frame+EMRELDON.wing.parried;
   if(p.guardState.counter?.target===e)p.guardState.counter.until=e.parriedUntil;
   e.recoil=0;
   this.set('punished',EMRELDON.wing.parried);
   return false;
  }
  const block=defense==='block';
  this.run.damage(g,rate*(block?REINA_GUARD.damage:1));
  if(!block){
   lowerGuard(g,true);
   p.move=p.leap=g.chargeGesture=g.comboLink=null;
   p.stagger=Math.max(p.stagger,this.frame+5);
  }
  if(shove)this.shove={left:8,distance:dir*shove*(block?REINA_GUARD.push:1)};
  return true;
 }
 action(){
  const e=this.e,p=this.g.p,k=EMRELDON,w=k.wing,d=k.gale,c=k.claws;
  const t=this.age;
  if(this.safe){
   this.set('hover');
   this.next=this.frame+k.decision;
   this.closeUntil=0;
   return;
  }
  if(this.state==='wingCombo'){
   const n=this.contacts.indexOf(t);
   if(n<0)return;
   this.g.sound?.(n===1?'hienSwing':'statueSwing');
   this.contact('Wing Combo',w.reach,w.damage[n],n===2?w.push:0);
  }else if(this.state==='galeDash'){
   if(t<d.tell)return;
   if(t===d.tell){
    this.origin=e.x;
    this.dashTravel=d.distance*(this.wind===e.face?1+k.wind.dash:1);
    this.g.sound?.('hienSwing');
   }
   const elapsed=t-d.tell;
   e.x=clamp(this.origin+e.face*this.dashTravel*elapsed/d.travel,this.left,this.right);
   e.floorY=this.floor(e.x);e.y=e.floorY+k.hover;
   if(!this.connected)this.connected=this.contact('Gale Dash',k.body,d.damage,d.push);
   if(this.state==='punished'||elapsed<d.travel)return;
   if(!this.connected)this.set('skid',d.skid);
   else if(Math.abs(p.x-e.x)<=c.reach||e.hp<e.max*k.low){
    e.face=Math.sign(p.x-e.x)||e.face;
    this.set('clawRush',c.duration);
   }else this.resume();
  }else if(c.hits.includes(t)){
   this.g.sound?.('hienSwing');
   this.contact('Claw Rush',c.reach,c.damage);
  }
 }
 resume(){
  this.set('hover');
  this.next=this.frame+EMRELDON.footwork;
  this.closeUntil=0;
 }
 step(){
  const e=this.e,p=this.g.p,k=EMRELDON;
  const gap=Math.abs(p.x-e.x);
  e.face=Math.sign(p.x-e.x)||e.face;
  if(this.safe)this.closeUntil=0;
  if(this.frame>=this.next&&this.frame>=this.closeUntil){
   this.next=this.frame+(e.hp<e.max*k.low?k.urgent:k.decision);
   const cornered=e.x<=this.left+k.speed/HZ||e.x>=this.right-k.speed/HZ;
   if(cornered&&gap<=k.far&&this.wingHop())return;
   this.choose(gap);
   if(this.state!=='hover')return;
  }
  if(this.frame<this.closeUntil){
   if(gap<=k.wing.reach){
    this.closeUntil=0;
    if(this.attack('wingCombo'))return;
   }else{
    this.forward=true;
    e.x+=e.face*this.stride(e.face);
    return;
   }
  }
  if(gap<=k.near)this.approach=false;
  if(gap>=k.far)this.approach=true;
  const target=this.backingOff?k.backOff:this.approach?k.near:k.far;
  // A step has a fixed stride. Standing attacks can catch it at the
  // end of a retreat rather than chasing a permanently receding target.
  if(!this.backingOff&&gap<=k.body+30&&p.move?.id==='combo')return;
  this.forward=gap>target;
  const speed=this.stride(this.forward?e.face:-e.face);
  e.x+=e.face*clamp(gap-target,-speed,speed);
 }
 tick(){
  const e=this.e,p=this.g.p,k=EMRELDON;
  if(this.paired){this.pairTick();return}
  if(!e.hp)this.die();
  if(p.down>this.frame||p.getupUntil>this.frame)this.safeUntil=Math.max(p.down,p.getupUntil||0)+k.wake;
  e.vy=e.recoil=e.stagger=0;
  if(this.state==='defeat'){
   e.y=Math.max(e.floorY,this.dropFrom-this.age*16);
   return;
  }
  this.push();
  if(this.state.startsWith('vortex')){this.vortexTick();return}
  if(this.state==='shoulderGrab'){this.grabTick();return}
  if(this.state==='grabRecovery'||this.state==='grabMiss'){
   if(this.age>=this.duration)this.resume();
   return;
  }
  this.readPressure();
  if(this.state==='hover'&&this.guarded>=2&&Math.abs(p.x-e.x)<=k.grab.distance&&this.attack('shoulderGrab'))return;
  if(this.state.startsWith('counter')){
   this.counterTick();
   return;
  }
  // Resolve the last movement tick before choosing the follow-up. Never
  // separate bodies during a pass-through, even if the cartwheel ends.
  if(this.attacking&&(this.age<this.duration||this.state==='galeDash')){
   const moving=this.state==='galeDash'&&this.age>=k.gale.tell;
   e.x=clamp(e.x,this.left,this.right);
   if(this.state==='clawRush'&&this.age<k.claws.hits[0]){
    // Brake over the wind-up rather than snapping back to standing
    // distance when the dash finishes inside the melee footprint.
    const gap=(p.x-e.x)*e.face;
    if(gap>=0&&gap<k.body&&p.move?.id!=='dodge'){
     const remaining=k.claws.hits[0]-this.age+1;
     e.x=clamp(e.x-e.face*(k.body-gap)/remaining,this.left,this.right);
    }
   }else if(!moving)this.separate();
   e.floorY=this.floor(e.x);
   e.y=e.floorY+this.lift();
   this.action();
   if(this.state==='skid'||this.state==='punished')e.y=e.floorY;
   return;
  }
  if(this.age>=this.duration){
   if(this.state==='groundedHit')this.resume();
   else{
    const landing=this.state==='wingHop';
    if(this.attacking||this.state==='skid'||this.state==='punished')this.resume();
    else{this.set('hover');this.next=this.frame+k.decision;}
    if(landing){
     e.x=clamp(this.jump.to,this.left,this.right);
     e.y=e.floorY=this.floor(e.x);
     e.face=Math.sign(p.x-e.x)||e.face;
     this.separate();
     return;
    }
   }
  }
  if(this.state==='hit'&&this.age<=k.recoil.frames)e.x+=this.hitSide*k.recoil.distance/k.recoil.frames;
  const hopping=this.state==='wingHop',arriving=this.state==='arrive';
  if(hopping){
   const u=this.age/k.hop;
   e.x=this.jump.x+(this.jump.to-this.jump.x)*u*u*(3-2*u);
  }else if(this.state==='hover'||this.state==='grounded'&&this.backingOff)this.step();
  e.x=clamp(e.x,this.left,this.right);
  if(!hopping&&!arriving&&p.down<=this.frame)this.separate();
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
  if(!hopping&&this.state!=='skid')e.face=Math.sign(p.x-e.x)||e.face;
 }
 // Match each contact to its authored impact drawing. Only recovery and
 // anticipation stretch when the third strike is delayed.
 attackPose(){
  const t=this.age,k=EMRELDON,m=emreldonArt.manifest?.moves;
  const phase=(key,part,age,duration)=>{
   const [a,b]=m?.[key]?.[part]??[0,11];
   return [key,a+(b-a)*clamp(age/Math.max(1,duration-1),0,1)];
  };
  if(this.state==='galeDash'){
   const u=t-k.gale.tell;
   if(u<0)return phase('gather','tell',t,k.gale.tell);
   return ['dash',u*(m?.dash.frames??12)/14];
  }
  if(this.state==='skid')return phase('skid','recover',t,k.gale.skid);
  if(this.state==='clawRush'){
   const [a,b]=k.claws.hits,[x,y]=m?.clawRush.hits??[3,8];
   const time=t<=a?x*t/a:t<=b?x+(y-x)*(t-a)/(b-a):y+(11-y)*(t-b)/(k.claws.duration-1-b);
   return ['clawRush',time];
  }
  for(const [i,hit] of this.contacts.entries()){
   const key=['wingLeft','wingRight','wingBoth'][i],u=t-hit;
   const next=this.contacts[i+1],start=i?this.contacts[i-1]+7:0;
   if(u< -1)return phase(key,'tell',t-start,hit-start-1);
   if(u<=1)return phase(key,'active',u+1,3);
   if(!next||u<7)return phase(key,'recover',u-2,next?5:k.wing.open-1);
  }
 }
 pose(){
  const k=EMRELDON;
  if(this.state.startsWith('vortex')){
   const loop=this.state==='vortexPull'||this.state==='vortexBlast';
   return [this.state,loop?this.age/2.5:11*this.age/(this.duration-1)];
  }
  if(this.state==='shoulderGrab'||this.state.startsWith('grab'))return this.grabPose();
  if(this.attacking||this.state==='skid')return this.attackPose();
  switch(this.state){
   case 'counterStance':return this.age<k.counter.cross?
    ['counterCross',11*this.age/(k.counter.cross-1)]:['counterHold',(this.age-k.counter.cross)/3];
   case 'counterCatch':return ['counterCatch',11*this.age/(k.counter.catch-1)];
   case 'counterRiposte':{
    const hit=emreldonArt.manifest?.moves.counterRiposte.hit??6;
    const t=this.age-k.counter.hit;
    return ['counterRiposte',t<=0?hit*this.age/k.counter.hit:hit+t*(11-hit)/(k.counter.slash-1-k.counter.hit)];
   }
   case 'counterDrop':return ['counterDrop',11*this.age/(k.counter.open-1)];
   case 'punished':return ['stagger',12*this.age/this.duration];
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

const emreldonArt={root:'assets/emreldon/',images:{},pairs:{}};
function emreldonPairReady(form){
 return typeof Image==='undefined'||emreldonArt.pairs[form]?.ready===true;
}
async function loadEmreldonArt(form='normal'){
 if(typeof Image==='undefined')return;
 const a=emreldonArt;
 function image(file){
  return new Promise((resolve,reject)=>{
   const im=new Image();
   im.onload=()=>{a.images[file]=im;resolve()};
   im.onerror=()=>reject(new Error('Emreldon '+file));
   im.src=a.root+file;
  });
 }
 // Load the paired sheets and bracing loop for the current form. A subsequent
 // change of stone preloads its pair without reloading the base atlas.
 const m=await (a.data??=fetch(a.root+'manifest.json').then(r=>r.json()));
 const moves=Object.values(m.moves);
 a.ready??=Promise.all(moves.filter(d=>!d.paired&&!d.hero).flatMap(d=>d.fx?[d.file,d.fx]:[d.file]).map(image))
  .then(()=>{a.manifest=m});
 const pair=a.pairs[form]??={};
 pair.load??=Promise.all(moves.filter(d=>d.paired||d.hero).map(d=>image(d.file.replace('{form}',form))))
  .then(()=>{pair.ready=true});
 await Promise.all([a.ready,pair.load]);
}

function paintEmreldon(c,e,offset){
 const d=e.emreldon,a=emreldonArt,m=a.manifest;
 if(!m||d.done)return;
 const [key,time]=d.pose(),move=m.moves[key],[w,h]=move.cell??m.cell;
 const file=move.paired?move.file.replace('{form}',d.grip.form):move.file;
 const scale=m.drawHeight/m.idleHeight,x=e.x-offset;
 const lift=Math.max(0,e.y-e.floorY);
 const low=clamp(1-lift/EMRELDON.clearance,0,1);
 ellipse(c,x,FLOOR-e.floorY,57+30*low,6+4*low,'rgba(15,23,36,'+(.15+.28*low)+')');
 // Reina is part of the paired drawing during the throw: give her a ground
 // shadow too, so she reads as lying on the floor when she lands.
 if(d.paired&&d.grip.form!=='earth'){
  const p=d.g.p,near=clamp(1-(p.y-d.grip.floor)/120,0,1);
  ellipse(c,d.grip.x-offset,FLOOR-d.grip.floor+2,34+26*near,4+3*near,'rgba(15,23,36,'+(.1+.3*near)+')');
 }
 const i=Math.floor(time)%move.frames,j=move.loop?(i+1)%move.frames:Math.min(i+1,move.frames-1);
 // The sheets already contain foot lift. Subtract it from the world arc
 // so an airborne pose never doubles the hover or hop height.
 const foot=n=>m.baseline-move.bounds[n][3],u=time%1;
 const baked=(foot(i)*(1-u)+foot(j)*u)*scale;
 const y=key==='grabRelease'?FLOOR-d.grip.floor:
  FLOOR-e.y+(key==='groundedHit'||move.paired?0:baked);
 const r=EMRELDON.recoil,since=d.frame-(d.hitAt??-Infinity);
 const jolt=since<r.shake?d.hitSide*(r.shake-since)*1.5:0;
 c.save();c.translate(x+jolt,y);
 if(d.state==='hit')c.rotate(d.hitSide*r.tilt*Math.sin(Math.PI*Math.min(1,d.age/EMRELDON.flinch)));
 if(since<r.flash)c.filter='brightness('+(1+1.4*(1-since/r.flash))+')';
 c.scale(e.face*scale,scale);
 function draw(n,alpha){
  c.globalAlpha=alpha;
  for(const src of [file,move.fx]){
   if(!src)continue;
   const [cx,cy]=src===move.fx&&move.fxPivot||[m.centerX,move.baseline??m.baseline];
   c.drawImage(a.images[src],n%move.cols*w,Math.floor(n/move.cols)*h,w,h,-cx,-cy,w,h);
  }
 }
 // One solid cel at a time: cross-fading two cels showed a doubled,
 // see-through dragon whenever the pose changed quickly.
 const fade=key==='defeat'?clamp((d.duration-d.age)/8,0,1):1;
 draw(i,fade);
 c.restore();
 // Use a smaller version of the contact spark at the actual deflection.
 const deflect=d.deflection;
 if(deflect&&d.frame-deflect.at<8){
  const spark=m.moves.counterCatch,n=Math.floor((d.frame-deflect.at)*spark.frames/8);
  c.save();c.translate(deflect.x-offset,FLOOR-deflect.y);
  c.scale(scale*.55,scale*.55);
  c.drawImage(a.images[spark.fx],n%spark.cols*w,Math.floor(n/spark.cols)*h,w,h,
   -m.centerX-135,-m.baseline+161,w,h);
  c.restore();
 }
 if(d.resistUntil>d.frame){
  c.save();c.fillStyle='#a6fff7';c.strokeStyle='#102235';c.lineWidth=3;c.font='bold 18px sans-serif';c.textAlign='center';
  const y=FLOOR-e.y-230-(d.frame-d.resistUntil+32);
  c.strokeText('RESIST',x,y);c.fillText('RESIST',x,y);c.restore();
 }
}

// The pull changes the grounded reaction only. Never hide an input,
// including a guard, jump, cartwheel, transformation or sword attack.
function paintEmreldonLean(c,g,offset){
 const d=g.ruins?.emreldon,p=g.p,a=emreldonArt;
 if(d?.pulledAt!==g.frame||d.state!=='vortexPull'||p.move||p.leap||p.transform||
    !onFloor(p)||p.down>g.frame||p.stagger>g.frame||!p.hp||guarding(g))return false;
 const m=a.manifest?.moves.windLean;
 if(!m)return false;
 const src=a.images[m.file.replace('{form}',g.currentGem())];
 if(!src)return false;
 const i=Math.floor(d.age/2.5)%m.frames,[w,h]=m.cell,scale=m.drawHeight/m.idleHeight;
 ellipse(c,p.x-offset,FLOOR-p.floorY+2,30,4,'#29352764');
 c.save();c.translate(p.x-offset,FLOOR-p.y);c.scale(-d.e.face*scale,scale);
 c.drawImage(src,i%m.cols*w,Math.floor(i/m.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 c.restore();
 return true;
}
