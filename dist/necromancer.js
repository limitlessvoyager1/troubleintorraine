// Shared motion for the rehearsal and Moonveil encounter.
const NECRO_MOTION=Object.freeze({reach:200,hover:162,edge:134,evade:54,evadeDelay:120,
 warning:30,fade:24,hidden:12,fadeDelay:480});
class NecromancerMotion{
 constructor(){
  this.x=740;this.y=NECRO_MOTION.hover;this.face=-1;
  this.state='float';this.start=0;this.evadeAt=0;this.fadeAt=0;
 }
 get raiseDeadline(){return Infinity;}
 enter(state,f){
  this.start=f;this.state=state;this.from=this.x;
 }
 tick(g){
  const f=g.frame,k=NECRO_MOTION,p=g.p.x-W,dx=p-this.x;
  const age=f-this.start,side=Math.sign(dx)||this.face;
  this.y=k.hover+8*Math.sin(f*Math.PI/48);
  switch(this.state){
   case 'gather':
    if(age>=k.warning)this.enter('fade-out',f);
    return;
   case 'fade-out':
    if(age>=k.fade)this.enter('hidden',f);
    return;
   case 'hidden':
    if(age>=k.hidden){
     this.x=p<W/2?W-235:235;
     this.face=Math.sign(p-this.x);
     this.enter('fade-in',f);
    }
    return;
   case 'fade-in':
    if(age>=k.fade)this.enter('float',f);
    return;
   case 'evade':{
    const u=Math.min(1,age/k.evade);
    this.x=this.from+(this.to-this.from)*u*u*(3-2*u);
    this.y+=76*Math.sin(Math.PI*u);
    this.face=Math.sign(p-this.x)||this.face;
    if(u===1)this.enter('float',f);
    return;
   }
  }
  this.face=side;
  if(Math.abs(dx)<=k.reach){
   const cornered=side<0?this.x>=W-k.edge:this.x<=k.edge;
   if(cornered&&f>=this.fadeAt&&f+k.warning+2*k.fade+k.hidden<this.raiseDeadline){
    this.fadeAt=f+k.fadeDelay;this.enter('gather',f);return;
   }
   if(f>=this.evadeAt&&f+k.evade<this.raiseDeadline){
    this.evadeAt=f+k.evadeDelay;
    this.to=this.x>W/2?120:W-120;
    this.enter('evade',f);return;
   }
  }
  if(Math.abs(dx)<325&&this.x-side*1.55>=116&&this.x-side*1.55<=W-116){
   if(this.state!=='glide')this.enter('glide',f);
   this.x-=side*1.55;
  }else{
   if(this.state!=='float')this.enter('float',f);
   if(Math.abs(dx)>=325)this.x=clamp(this.x+.39*Math.cos(f*Math.PI/90),116,W-116);
  }
 }
}
const necroArt={};
async function loadNecroMotion(){
 const dir='assets/necromancer/';
 const m=await (await fetch(dir+'manifest.json')).json();
 await Promise.all(Object.entries(m.moves).map(async([name,d])=>{
  necroArt[name]=await loadImage(dir+d.file);
 }));
 necroArt.manifest=m;
}
function paintNecroMotion(c,g){
 const n=g.necroMotion,m=necroArt.manifest,k=NECRO_MOTION;
 if(!m||n.state==='hidden')return;
 if(n.e?.hp===0)return n.campaign&&paintVeldumarDefeat(c,n,g.frame);
 const f=g.frame,age=f-n.start,move=f-n.hurtAt<12&&!n.cast&&['float','glide','recover'].includes(n.state)?'hurt':n.state==='ascend'?'raise':n.state==='recover'?'float':n.state==='cast'?n.cast.id:n.state==='gather'?'float':n.state;
 const x=n.x,y=FLOOR-n.y,fade=move.startsWith('fade');
 const duration=move==='reel'?60:fade?k.fade:move==='evade'?k.evade:move==='glide'?48:96;
 const frame=move==='hurt'?f-n.hurtAt:move==='raise'||move==='fuse'?Math.floor(age/3)%12:n.state==="cast"?Math.min(11,Math.floor(age*12/n.cast.tell)):Math.floor((age%duration)*12/duration);
 const [w,h]=m.cell,s=202/m.idleHeight;
 const mist=n.state==='gather'?age/k.warning:move==='fade-out'?1:move==='fade-in'?1-age/k.fade:0;
 c.save();
 c.translate(x,FLOOR);c.scale(1,.16);
 const shadow=c.createRadialGradient(0,0,0,0,0,83);
 shadow.addColorStop(0,'#140e1cb3');shadow.addColorStop(1,'#14112500');
 c.fillStyle=shadow;c.fillRect(-83,-83,166,166);c.restore();
 c.save();c.translate(x,y);
 c.scale(n.face*s,s);
 c.shadowColor='#16202f77';c.shadowBlur=9;
 if(move==="sneak"&&age<n.cast.tell-4)c.globalAlpha=Math.max(0,1-age/9);
 if(fade)c.globalAlpha=move==='fade-out'?1-age/k.fade:age/k.fade;
 c.drawImage(necroArt[move],frame%6*w,Math.floor(frame/6)*h,w,h,-w/2,-h/2,w,h);
 c.restore();
 if(n.e)paintNecroCast(c,g,n,x,y);
 if(!mist)return;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 for(let i=0;i<38;i++){
  const a=f*.076+i*2.4,t=((f+13*i)%72)/72;
  const X=Math.cos(a)*(46+29*Math.sin(t*4)),Y=121-t*243+12*Math.sin(a);
  const r=24+16*Math.sin(a*.6);
  const fog=c.createRadialGradient(X,Y,0,X,Y,r);
  fog.addColorStop(0,'#50ffa9');fog.addColorStop(1,'#1ae07a00');
  c.globalAlpha=mist*Math.sin(t*Math.PI)*.56;
  c.fillStyle=fog;c.fillRect(X-r,Y-r,2*r,2*r);
  c.fillStyle='#d4ffba';c.fillRect(X,Y,2,3);
 }
 c.restore();
}

// Attack timings use the simulation clock. Opening starts after the last active tick.
const NECRO_CASTS={
 beams:{name:'Grave Beams',tell:30,active:12,rate:.08,opening:40},
 wave:{name:'Wailing Wave',tell:36,active:72,rate:.06,opening:45},
 drain:{name:'Life Drain',tell:24,active:120,rate:.02,opening:40},
 sneak:{name:'Sneak Attack',tell:20,active:6,rate:.07,opening:50}
};
class NecromancerCombat extends NecromancerMotion{
 constructor(g){
  super();
  this.beasts=[];this.bolts=[];this.spent=new Set();this.waveNumber=0;
  this.caster=new SkeletonRaiseController(g);
  this.caster.owner=this;
  this.e={...freshActor(W+this.x,600,-1),kind:'necromancer',boss:true,necromancer:this,
   metalArmor:false,meleeBody:45,y:this.y-96};
  this.phase=2; // Rehearse the full repertoire before the phase controller lands.
  this.history=[];this.next=50;this.resist=-Infinity;this.random=Math.random;
 }
 get raiseDeadline(){
  let at=Infinity;
  for(const w of this.caster.minions)if(w.canRaise)at=Math.min(at,w.raiseAt);
  return at;
 }
 get targetable(){
  return this.e.hp>0&&!['hidden','fade-out','fade-in'].includes(this.state)&&
   !(this.cast?.id==='sneak'&&this.state==='cast'&&this.age<this.cast.tell-4);
 }
 safe(g){
  const p=g.p;
  return p.hp<=0||p.down>0&&g.frame<p.down+30||g.ruins?.protected>g.frame;
 }
 drainClear(g){
  const {p}=g;
  return !this.held&&!p.ramPin&&!p.mineWeb&&!p.ringoStuck&&!g.ruins?.bound&&!g.ruins?.shadeHold&&
   Math.abs(this.e.x-p.x)<=400&&!g.earthBarrier(this.e.x,p.x,p.y+85);
 }
 distracted(g){
  const p=g.p;
  return p.move&&p.move.id!=='dodge'&&g.enemies().some(e=>e!==this.e&&e.hp>0&&
   e.x>=W&&e.x<2*W&&Math.abs(e.x-p.x)<220&&(e.x-p.x)*(p.move.dir||p.face)>=0);
 }
 begin(g,id){
  const spec=NECRO_CASTS[id],fast=this.phase===3;
  const tell=fast?Math.round(spec.tell*.8):spec.tell,active=fast&&id==='beams'?42:spec.active,opening=spec.opening;
  if(g.frame+tell+active+opening>=this.raiseDeadline)return false;
  if(!this.targetable||this.cast||this.safe(g)||!['float','glide'].includes(this.state)||
     this.history.length===2&&this.history.every(last=>last===id))return false;
  if(id==='wave'&&(this.phase<2||g.p.fear?.until>g.frame)||
     id==='drain'&&!this.drainClear(g)||id==='sneak'&&!this.distracted(g))return false;
  const x=g.p.x-W;
  this.face=Math.sign(x-this.x)||this.face;
  this.cast={id,...spec,tell,active,y:this.y,land:clamp(x-g.p.face*105,95,W-95),hit:false};
  if(Math.abs(this.cast.land-x)<75)this.cast.land=x<W/2?x+105:x-105;
  this.history=[...this.history.slice(-1),id];
  this.age=0;this.enter('cast',g.frame);
  if(id==='wave')g.sound?.('necroWail');
  return true;
 }
 // Reserve a place for every pile that can still rise. A new summon cannot
 // fill that slot and turn the next resurrection into a fourth attacker.
 get held(){return this.beasts.find(w=>w.state==='hold'&&w.hp);}
 get hasConstruct(){return this.titan?.e.hp||this.beasts.some(w=>w.hp&&w.kind!=='were-demon');}
 summon(g,mode=g.options.packMode){
  const summonTime=this.phase===3?32:40;
  if(g.frame+summonTime>=this.raiseDeadline)return false;
  if(this.cast||!this.targetable||!['float','glide'].includes(this.state))return false;
  const team=[...g.skeletonWarriors,...this.beasts.filter(w=>w.kind==="were-demon")].filter(w=>w.e.hp||w.canRaise);
  if(team.filter(w=>w.e.hp).length>=2||team.length>=3)return false;
  const occupied=[g.p.x,this.e.x,...team.map(w=>w.e.x)];
  const slots=[];
  for(const x of [this.x-190,this.x+190,210,900,470,655,96,1024,340]){
   if(x<90||x>W-90||occupied.some(z=>Math.abs(z-W-x)<130))continue;
   slots.push(W+x);occupied.push(W+x);
   if(slots.length===Math.min(this.hasConstruct?1:2,3-team.length))break;
  }
  if(!slots.length)return false;
  if(!mode&&g.options.ai==='live'&&this.phase>=2)mode=['mixed','wolves','skeleton'][this.waveNumber++%3];
  const bodies=slots.map((x,i)=>mode==='wolves'||mode==='mixed'&&i===0?
   new MoonBeast(g,this,'were-demon',x):new SkeletonWarrior(g,x));
  for(const w of bodies)w.caster=this.caster;
  this.cast={id:'summon',tell:summonTime,y:this.y,bodies};
  this.enter('cast',g.frame);
  return true;
 }
 startRaise(g,w){
  const type=v=>v instanceof MoonBeast?(w instanceof MoonBeast?'dread-werewolf':'bone-fiend'):
   w instanceof MoonBeast?'bone-fiend':'bone-titan';
  const mate=[...this.caster.minions].find(v=>v!==w&&v.canRaise&&['pile','spread','heap'].includes(v.state)
   &&!this.spent.has(type(v))&&!(type(v)==='bone-titan'&&this.titanSpent));
  if(!this.hasConstruct&&mate){
   const pair=[w,mate],kind=type(mate);
   this.caster.target=w;this.caster.lightHits=0;
   const from=pair.map(v=>v.e.x),x=(from[0]+from[1])/2;
   this.face=Math.sign(x-this.e.x)||this.face;
   this.cast={id:'fuse',kind,tell:120,y:this.y,pair,from,x};
   this.enter('cast',g.frame);this.age=0;
   return;
  }
  this.caster.begin(w);
  if(this.caster.target!==w)return;
  this.face=Math.sign(w.e.x-this.e.x)||this.face;
  this.cast={id:'raise',tell:SKELETON_WARRIOR.cast,y:this.y,warrior:w};
  this.enter('cast',g.frame);
 }
 endRitual(g,broken=false){
  if(this.cast?.id==='fuse')for(const w of this.cast.pair)w.retire();
  this.cast=null;
  this.enter(broken?'reel':'float',g.frame);
  this.next=g.frame+(broken?SKELETON_WARRIOR.broken:50);
 }
 ritual(g){
  const a=this.cast;
  this.y=a.y+(106-a.y)*Math.min(1,this.age/10);
  if(a.id==='fuse'){
   if(!this.caster.target||a.pair.some(w=>!w.canRaise||w.state==='scatter')){
    this.caster.reelUntil=g.frame+60;return this.endRitual(g,true);
   }
   const q=Math.min(1,this.age/94);
   a.pair.forEach((w,i)=>w.e.x=a.from[i]+(a.x-a.from[i])*q*q*(3-2*q));
   if(this.age>=120){
    if(a.kind==='bone-titan')this.titan=new BoneTitan(g,this,a.x);
    else this.beasts.push(new MoonBeast(g,this,a.kind,a.x));
    this.endRitual(g);
    for(const w of a.pair)w.fadeAt=-Infinity;
   }
   return;
  }
  if(a.id==='raise'&&!this.caster.target)return this.endRitual(g);
  if(this.age<a.tell)return;
  if(a.id==='summon'){
   for(const w of a.bodies){
    this.caster.minions.add(w);
    w.nextDecision=g.frame+24;
    if(w instanceof MoonBeast)this.beasts.push(w);else g.skeletonWarriors.push(w);
   }
  }else a.warrior.revive();
  this.endRitual(g);
 }
 choose(g){
  if(!this.hasConstruct&&this.summon(g))return;
  const dist=Math.abs(this.e.x-g.p.x);
  if(dist<=200)return;
  if(this.distracted(g)&&this.random()<(this.phase===1?.16:.4)&&this.begin(g,'sneak'))return;
  if(Math.abs(g.p.y+92-this.y)<108&&(g.p.x-this.e.x)*this.face>0){
   const r=this.random();
   if(r<.35&&this.begin(g,'beams'))return;
   if(this.phase>=2&&r>=.35&&r<.6&&this.begin(g,'wave'))return;
  }
  if(dist<=400&&this.random()<.3)this.begin(g,'drain');
 }
 recover(g){
  this.enter('recover',g.frame);
  this.next=g.frame+this.cast.opening;
 }
 hurt(g,raw,element,source,force=0,launch=0){
  if(!this.targetable||raw<=0)return false;
  if(element&&element!=='normal'&&element!=='physical'){raw*=.5;this.resist=g.frame;}
  this.hurtAt=g.frame;this.e.hp=Math.max(0,this.e.hp-raw);
  if(!this.e.hp){
   this.caster.defeat();
   this.cast=null;
  }else if(this.caster.target&&this.caster.hit(skeletonHeavy(source)||force>=510||launch>95)){
   this.endRitual(g,true);
  }else if(this.cast?.id==='drain'&&this.state==='cast')this.recover(g);
  return true;
 }
 hit(g){
  const {p}=g,a=this.cast,before=p.hp;
  const landed=g.applyDamage('hero',p.max*a.rate,['beams','sneak'].includes(a.id)?360:0,
   Math.sign(p.x-this.e.x)||this.face,a.name,0,'normal',0,{owner:this.e,spiritNoFlinch:a.id==='drain'});
  const taken=before-p.hp;
  if(a.id==='wave'&&landed&&taken>0)inflictFear(g,this.e);
  if(a.id==='drain'&&taken>0){
   const cap=this.e.max*[0,.75,.66,.33][this.phase];
   this.e.hp+=Math.min(taken,Math.max(0,cap-this.e.hp));
   if(g.currentGem()!=='normal'&&Number.isFinite(g.gem.limit))g.gem.begun-=30;
  }
 }
 attack(g){
  const {p}=g,a=this.cast,t=this.age-a.tell;
  if(this.safe(g))return this.recover(g);
  if(a.id==='drain'&&(!this.drainClear(g)||p.move?.id==='dodge'))return this.recover(g);
  if(a.id==='sneak'){
   if(this.age===a.tell-4){this.x=a.land;this.y=106;this.face=Math.sign(p.x-W-this.x)||1;}
  }else this.y=a.y+((a.id==='wave'?105:128)-a.y)*Math.min(1,this.age/a.tell);
  if(t<0)return;
  if(t>=a.active)return this.recover(g);
  const crouch=g.input.y>.5&&!g.input.x&&!p.move&&!g.input.guard&&onFloor(p);
  if(a.id==='drain'){
   if(t%10===0)this.hit(g);
  }else if(a.id==='beams'){
   if((!t||t===30)&&!crouch&&p.y<109&&(p.x-this.e.x)*this.face>=0)this.hit(g);
  }else if(a.id==='wave'){
   const x=necroWaveX(this,t);
   if(!a.hit&&Math.abs(p.x-W-x)<32){
    a.hit=true;
    if(p.y<94)this.hit(g);
   }
  }else if(!t&&Math.abs(p.x-W-this.x)<154&&p.y<150)this.hit(g);
 }
 tick(g){
  tickMoonPack(this,g);
  this.titan?.tick();
  for(const w of this.caster.minions){
   if(!w.visible){
    g.skeletonWarriors=g.skeletonWarriors.filter(other=>other!==w);
    this.caster.minions.delete(w);
   }
  }
  if(!this.e.hp)return;
  this.age=g.frame-this.start;
  if(this.phase===3&&!this.hasConstruct&&!this.cast&&['float','glide'].includes(this.state)){
   const fallen=[...this.caster.minions].filter(w=>w.canRaise&&['heap','pile','spread'].includes(w.state));
   if(fallen.length>=2)this.startRaise(g,fallen[0]);
  }
  if(!this.cast&&['float','glide'].includes(this.state)){
   const deadline=this.raiseDeadline;
   if(deadline<=g.frame){
    const due=[...this.caster.minions].find(w=>w.canRaise&&w.raiseAt===deadline);
    this.startRaise(g,due);
    this.age=0;
   }
  }
  if(this.state==='reel'){
   if(g.frame>=this.caster.reelUntil)this.endRitual(g);
  }else if(this.cast?.id==='fuse'||this.cast?.id==='summon'||this.cast?.id==='raise')this.ritual(g);
  else if(this.state==='recover'){
   if(g.frame>=this.next){
    this.cast=null;this.enter('float',g.frame);this.next=g.frame+50;
   }
  }else if(this.cast)this.attack(g);
  else{
   const oldY=this.y;
   super.tick(g);
   if(this.state==='float'||this.state==='glide'){
    this.y=oldY+clamp(this.y-oldY,-3,3);
    if(g.frame>=this.next&&g.options.ai==='live'){this.next=g.frame+50;this.choose(g);}
   }
  }
  Object.assign(this.e,{x:W+this.x,y:this.y-96,face:this.face});
 }
}
function necroWaveX(n,t){
 return n.x+((n.face>0?W+60:-60)-n.x)*t/65;
}

function paintNecroCast(c,g,n,x,y){
 const a=n.cast,f=g.frame,d=n.face;
 if(f-n.resist<36)text(c,'RESIST',x,y-111,16,'#ffda85','center',true);
 if(!a||n.state!=='cast')return;
 const t=n.age-a.tell,q=Math.min(1,n.age/a.tell);
 c.save();c.lineCap='round';
 function glow(X,Y,r){
  const halo=c.createRadialGradient(X,Y,0,X,Y,r);
  halo.addColorStop(0,'#efffd6');halo.addColorStop(.23,'#59ffa6dc');halo.addColorStop(1,'#00db7400');
  c.fillStyle=halo;c.fillRect(X-r,Y-r,2*r,2*r);
 }
 function bolt(X,Y,U,V,w){
  c.beginPath();c.moveTo(X,Y);
  for(let i=1;i<=36;i++){
   const k=i/36;
   c.lineTo(X+(U-X)*k,Y+(V-Y)*k+w*Math.sin(i*.87+f*.64)*Math.sin(k*Math.PI));
  }
  for(const [color,width] of [['#04513bc0',4],['#17ff96',2],['#faffd3',.7]]){
   c.strokeStyle=color;c.lineWidth=w*width;c.stroke();
  }
 }
 if(a.id==='fuse'){
  paintTitanFusion(c,g,n,a,q,glow);
 }else if(a.id==='summon'||a.id==='raise'){
  paintNecroRitual(c,g,n,a,q,glow);
 }else if(a.id==='beams'){
  for(const side of [-1,1]){
   const X=x+d*(side<0?-51:93),Y=y-65-29*q;
   glow(X,Y,10+q*27);
   if(t>=0&&(t<12||t>=30)){
    const v=FLOOR-105+side*7;
    bolt(X,Y,x+d*105,v,4);bolt(x+d*105,v,d>0?W:0,v,5);
   }
  }
 }else if(a.id==='drain'){
  const X=x+18*d,Y=y-56,U=g.p.x-W,V=FLOOR-g.p.y-82;
  bolt(X,Y,X+(U-X)*q,Y+(V-Y)*q,t<0?1:4);
  glow(X,Y,22);
  if(t>=0)for(let i=0;i<5;i++){
   const u=((t+i*8)%40)/40;
   glow(U+(X-U)*u,V+(Y-V)*u,13);
  }
 }else if(a.id==='wave'){
  glow(x-52*d,y-103,14+q*23);
  if(t>=0)for(let i=6;i>=0;i--){
   const X=necroWaveX(n,t)-i*33*d,Y=FLOOR-53-21*Math.sin(.18*t+i*.95);
   if((X-x)*d<0)continue;
   c.save();c.translate(X,Y);c.scale(d,1);c.globalAlpha=1-i*.12;
   c.shadowColor='#13ef90';c.shadowBlur=10;
   c.fillStyle='#b6ffdd';c.strokeStyle='#097e5c';c.lineWidth=2;
   c.beginPath();c.moveTo(-14,-11);c.bezierCurveTo(-16,-42,20,-37,15,-8);
   c.quadraticCurveTo(20,16,-11,36);c.quadraticCurveTo(-5,22,-19,28);
   c.quadraticCurveTo(-9,6,-35,16);c.closePath();c.fill();c.stroke();
   c.fillStyle='#05362e';c.shadowBlur=0;
   for(const j of [-1,1,0]){
    c.beginPath();c.ellipse(3+j*7,j?-14:2,j?4:5,j?6:9,j*.42,0,2*Math.PI);c.fill();
   }
   c.restore();
  }
 }else{
  for(let i=0;i<21;i++){
   const angle=i*2.3+f*.12;
   glow(a.land+Math.cos(angle)*49,FLOOR-18-(i*29+f*2)%176,10+15*q);
  }
  if(t>=0)bolt(x,y-52,x+134*d,y+35,3);
 }
 c.restore();
}
function paintNecroHealth(c,n){
 const e=n.e;
 c.save();
 round(c,803,15,291,68,10,'#101822ee');
 text(c,n.campaign?'VELDUMAR   /   '+['','I','II','III'][n.phase]:'VELDUMAR',818,39,15,'#98ffd7','left',true);
 text(c,Math.ceil(e.hp)+' / '+e.max,1077,39,13,'#effff9','right',true);
 round(c,818,53,259,10,4,'#344341');
 if(e.hp)round(c,818,53,259*e.hp/e.max,10,4,'#61dfa2');
 c.restore();
}

function paintNecroRitual(c,g,n,a,q,glow){
 const raising=a.id==='raise',y=FLOOR-n.y;
 const targets=raising?[a.warrior]:a.bodies;
 for(const w of targets){
  const x=w.e.x-W;
  c.save();
  c.translate(x,FLOOR);
  c.scale(1,.26);
  c.strokeStyle='#86ffc2';c.lineWidth=3;
  c.shadowColor='#00fa89';c.shadowBlur=11;
  for(const radius of [61,71]){
   c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
  }
  c.rotate(g.frame*.04);
  for(let i=0;i<12;i++){
   c.rotate(Math.PI/6);
   c.beginPath();c.moveTo(62,-5);c.lineTo(77,0);c.lineTo(62,5);c.stroke();
  }
  c.restore();
  if(!raising&&w instanceof MoonBeast)paintMoonBeast(c,w,W,q);
  else if(!raising)paintSkeletonWarrior(c,w,W,['reassemble',q*11]);
  for(let i=0;i<26;i++){
   const u=((g.frame+17*i)%65)/65;
   c.globalAlpha=Math.sin(Math.PI*u)*.72;
   glow(x+Math.sin(i*7+u*4)*55,FLOOR-u*205,6+12*(1-u));
  }
  c.globalAlpha=1;
  if(raising){
   const X=n.x-61*n.face,Y=y-103;
   c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo((x+X)/2,85,x,FLOOR-40-q*105);
   c.strokeStyle='#7bffbba6';c.lineWidth=2;c.stroke();
  }
 }
 for(const side of [-1,1])glow(n.x+side*58,y-(raising?101:39),30+8*Math.sin(g.frame*.34));
}

// The arena owns the checkpoint. A new run starts at phase one.
class VeldumarFight extends NecromancerCombat{
 constructor(g,river){
  super(g);
  this.campaign=true;this.river=river;
  this.phase=river.veldumarPhase||1;
  this.waveNumber=this.phase===2?1:0;
  this.e.hp=[0,600,396,198][this.phase];
  this.next=g.frame+55;this.start=g.frame;this.finished=false;
  this.deathAt=null;this.grace=0;
 }
 get targetable(){return this.state!=='ascend'&&super.targetable;}
 safe(g){return super.safe(g)||!!this.held||g.frame<this.grace||!!this.river.respawn;}
 clearCourt(g){
  this.cast=null;this.bolts=[];this.caster.defeat();
  for(const w of g.skeletonWarriors){w.release();w.e.hp=0;w.raiseAt=null;w.set('dust');w.fadeAt=g.frame+30;}
  for(const b of this.beasts){b.hp=b.e.hp=0;b.retire();}
  if(this.titan){this.titan.e.hp=0;this.titan.shots=[];this.titan.set('dust');}
  this.caster=new SkeletonRaiseController(g);this.caster.owner=this;
 }
 ascend(g){
  this.clearCourt(g);this.phase++;this.river.veldumarPhase=this.phase;
  this.enter('ascend',g.frame);this.fromY=this.y;this.grace=g.frame+100;
  this.waveNumber=this.phase===2?1:0;this.history=[];
  g.sound?.('necroLaugh');
 }
 tick(g){
  if(this.river.respawn||!g.p.hp)return;
  if(!this.e.hp){
   if(this.deathAt===null){
    this.deathAt=g.frame;this.clearCourt(g);this.enter('defeat',g.frame);
    g.sound?.('iceCrack');
   }
   this.finished=g.frame-this.deathAt>=136;
   return;
  }
  if(this.state==='ascend'){
   const u=Math.min(1,(g.frame-this.start)/100);
   this.y=this.fromY+(162-this.fromY)*u+129*Math.sin(u*Math.PI);
   this.x=this.from+(560-this.from)*u;this.e.x=W+this.x;this.e.y=this.y-96;
   if(u>=1){
    this.enter('float',g.frame);this.summon(g,this.phase===2?'wolves':'mixed');
    this.next=g.frame+100;
   }
   return;
  }
  if(this.phase<3&&this.e.hp<=(this.phase===1?396:198))return this.ascend(g);
  super.tick(g);
 }
}
function paintVeldumarDefeat(c,n,f){
 if(n.deathAt==null)return;
 const age=f-n.deathAt,drop=Math.min(1,age/30);
 const y=FLOOR-n.y+(n.y-96)*drop*drop;
 const [w,h]=necroArt.manifest.cell,s=202/necroArt.manifest.idleHeight;
 const i=Math.min(11,Math.max(0,Math.floor((age-16)/8)));
 c.save();c.translate(n.x,y);c.scale(n.face*s,s);
 c.drawImage(necroArt.defeat,i%6*w,Math.floor(i/6)*h,w,h,-w/2,-h/2,w,h);
 c.restore();
}
