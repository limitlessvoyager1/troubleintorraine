/* Riptide Shark. Positions are underwater world pixels, time is in 60 Hz ticks. */
(function(root){
'use strict';
const bleed=typeof module!=='undefined'?require('./marsh-bleeding.js'):
 {REINA_BLEED,onReinaBleed,startReinaBleed,stopReinaBleed};
// Bleeding chance by tier (reina-status.js): the Riptide Shark is an elite.
const bleedRoll=(g,source,tier)=>typeof applyReinaStatus==='function'?applyReinaStatus(g,'bleed',source,{chance:REINA_STATUS.chance[tier]}):Math.random()<{normal:.1,elite:.35,boss:.5}[tier]&&bleed.startReinaBleed(g,source);

// Future underwater sections opt into a placed encounter with this spawn key.
const RIPTIDE_SHARK=Object.freeze({
 spawnKey:'riptideShark',
 hp:260,length:420,minDepth:178,nose:50,stun:120,frenzyStun:160,exposed:1.5,
 orbit:[300,400],speed:2.6,frenzySpeed:3.5,reverse:[180,300],turn:40,
 gap:[90,150],frenzyGap:[50,90],speedBoost:1.35,damageBoost:1.25,calm:300,
 charge:{tell:36,active:70,recovery:40,speed:9,damage:14,bleed:1/6},
 ambush:{tell:60,active:50,recovery:50,speed:13,damage:28,bleed:1/3,
  threshold:.5,chance:.4,cooldown:720,lurk:[240,480]},
 deathbite:{tell:48,active:60,speed:6,range:260,chance:.15,vulnerableChance:.35,
  threshold:.25,cooldown:1200,presses:8,window:90,minimum:12,escapeDamage:10,
  escapeStun:40,carry:70,strikeTicks:2},
 scent:{delay:180,interval:60,chance:.02,guarantee:720,warning:120,cooldown:1800},
 bleed:bleed.REINA_BLEED,mossRespawn:bleed.REINA_BLEED.mossRespawn,shallowWait:300,
 thrash:40,fade:120,swimCycle:48,flinch:18,scale:420/546
});
const K=RIPTIDE_SHARK,D=K.deathbite,B=K.scent,TAU=2*Math.PI;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const random=([lo,hi])=>lo+Math.floor(Math.random()*(hi-lo+1));
const dist=(e,a)=>Math.hypot(a.x-e.x,a.y-e.y);
const attacking=e=>['charge','ambush','deathbite'].includes(e.state);
const paired=e=>e&&['hold','escape','kill'].includes(e.state);
const waterTop=(a,x)=>a.sharkSurface?.(x)??a.zone.surface;
const bottom=(a,x)=>a.sharkFloor?.(x)??a.groundAt?.(x)??a.zone.floor;
const deep=(a,x)=>bottom(a,x)-waterTop(a,x)>=K.minDepth;
const screen=a=>a.cameraX||0;
const allowed=a=>a.g.options.ai!=='idle'&&!a.d?.boss&&!a.g.ruins?.areaInfo?.boss&&!a.g.bossRoom&&
 a.d?.mode!=='airlock'&&!a.boss&&!a.ko&&!a.lionfishReview;
const message=(a,s)=>{if(a.isMagnus)a.notice(s);else if(a.message)a.message(s);else a.g.log?.(s);};
const atlas={images:{}};
let loading;
function loadRiptideSharkArt(){
 if(typeof Image==='undefined'||typeof fetch!=='function')return Promise.resolve(atlas);
 if(loading)return loading;
 const path='assets/riptide-shark/';
 return loading=(async()=>{
  const res=await fetch(path+'manifest.json');
  if(!res.ok)throw Error('Riptide Shark manifest unavailable');
  const m=await res.json();
  await Promise.all(Object.entries(m.moves).map(([name,d])=>new Promise((ok,no)=>{
   const im=new Image();im.onload=()=>{atlas.images[name]=im;ok();};
   im.onerror=()=>no(Error(d.file));im.src=path+d.file;
  })));
  atlas.manifest=m;return atlas;
 })().catch(err=>{loading=null;console.warn('Riptide Shark assets',err.message);});
}
function state(e,a,name){
 e.state=name;e.started=a.frame;e.contactTicks=Infinity;
}
function frenzy(e,on,f){
 if(!e)return;
 if(on){
  e.frenzy=true;e.calmAt=Infinity;
  if(e.state==='circle')e.next=Math.min(e.next,f+random(K.frenzyGap));
 }
 else if(e.frenzy)e.calmAt=f+K.calm;
}
// Bind once per player. Callbacks look up the current pool, never a past room.
const scents=new WeakMap();
function scent(a){
 const g=a.g;
 let s=scents.get(g);
 if(!s||s.player!==g.p){
  s?.off.forEach(fn=>fn());
  s={player:g.p,pool:a,since:g.p.isBleeding?g.frame:null,next:0,off:[]};
  scents.set(g,s);
  s.off.push(bleed.onReinaBleed(g,'OnReinaBleedStart',()=>{
   const a=s.pool,e=a.riptide;
   s.since=g.frame;s.roll=null;frenzy(e,true,a.frame);
   if(e?.state==='lost'){state(e,a,'circle');e.next=a.frame+random(K.frenzyGap);}
  }),bleed.onReinaBleed(g,'OnReinaBleedEnd',()=>{
   s.since=null;s.roll=null;
   const p=s.pool,e=p.riptide;
   frenzy(e,false,p.frame);
   if(e?.drawn&&!e.attacks&&['warning','circle'].includes(e.state)){
    e.lostAt={x:p.x,y:p.y};state(e,p,'lost');
   }
  }));
 }
 s.pool=a;return s;
}
function makeRiptideShark(x,y,f=0,drawn=false){
 return {kind:'riptideShark',x,y,hp:K.hp,maxHp:K.hp,state:drawn?'warning':'circle',
  face:-1,angle:0,started:f,drawn,frenzy:drawn,calmAt:Infinity,swim:0,
  next:f+random(drawn?K.frenzyGap:K.gap),reverse:f+random(K.reverse),orbit:1,
  attacks:0,last:null,deathReady:0,ambushReady:0,stun:0};
}
function remove(a,e){
 if(e.drawn)scent(a).next=(e.diedAt??a.g.frame)+B.cooldown;
 a.enemies=a.enemies.filter(v=>v!==e);a.riptide=null;
}
function enterSharkRoom(a){
 if(a.riptide)remove(a,a.riptide);
 a.sharkMoss=[];a.scentPath=null;a.sharkCloud=null;a.sharkPlacement=false;
 const s=scent(a);
 if(a.g.p.isBleeding&&s.since===null)s.since=a.g.frame;
 if(!allowed(a))return;
 moss(a);
 const d=a.d;
 if(d?.[K.spawnKey]||a.submerged){
  a.sharkPlacement=true;
  spawn(a,false);
 }else a.sharkPlacement=false;
}
function spawn(a,drawn){
 if(a.riptide||!allowed(a)||!a.wet||!deep(a,a.x))return;
 const left=screen(a),sign=a.x-left<560?1:-1;
 let x=clamp(a.x+sign*(drawn?465:380),left+45,left+1075);
 // In a partly flooded room stay in Reina's connected swimming channel.
 for(let t=a.x;sign*(x-t)>0;t+=sign*3)if(!deep(a,t)){x=t-sign*3;break;}
 const y=clamp(a.y+65,waterTop(a,x)+78,bottom(a,x)-78);
 const e=a.riptide=makeRiptideShark(x,y,a.frame,drawn);
 e.face=-sign;
 if(a.isAqualis)a.enemies.push(e);
 if(a.g.p.isBleeding)frenzy(e,true,a.frame);
 if(drawn){message(a,'Something smells blood…');a.g.sound?.('riptideSting');}
 else a.sharkPlacement=false;
 void loadRiptideSharkArt();
}
function moss(a){
 const left=screen(a);
 if(!a.sharkMoss)a.sharkMoss=[];
 if(!a.wet&&!a.isAqualis)return;
 const zone=a.zone;
 if(!a.isMagnus&&(a.mossSurface!==zone.surface||a.mossFloor!==zone.floor||!a.sharkMoss.length)){
  a.mossSurface=zone.surface;a.mossFloor=zone.floor;
  placeMoss(a,zone);
 }
 for(const m of a.sharkMoss){
  if(!a.isMagnus)m.y=bottom(a,m.x)-51;
  if(!a.wet||m.x<left-30||m.x>left+1150||!deep(a,m.x)||a.frame<m.ready||!a.g.p.isBleeding)continue;
  if(dist(a,m)<45){bleed.stopReinaBleed(a.g,'moss');m.ready=a.frame+K.mossRespawn;message(a,a.g.p.isBleeding?'Bleeding reduced to light':'Bandage moss stopped the bleeding');}
 }
}
function placeMoss(a,zone){
 // Keep a pickup in each connected deep stretch, including both sides of a valve.
 let first=null;
 for(let x=zone.x0;x<=zone.x1+12;x+=12){
  if(x<zone.x1&&deep(a,x)){first??=x;continue;}
  if(first===null)continue;
  const count=Math.ceil((x-first)/900);
  for(let n=0;n<count;n++){
   const px=first+(x-first)*(n+.66)/count;
   if(!a.sharkMoss.some(m=>m.x>=first&&m.x<x&&Math.abs(m.x-px)<350))
    a.sharkMoss.push({x:px,ready:0});
  }
  first=null;
 }
}
function tickRiptide(a){
 if(!allowed(a)){
  if(a.wet&&a.g.p.isBleeding&&!a.ko&&!a.crownPair&&!paired(a.riptide))moss(a);
  return;
 }
 const s=scent(a),g=a.g;
 if(a.wet&&deep(a,a.x)&&!paired(a.riptide)){
  moss(a);
  if(a.sharkPlacement)spawn(a,false);
  if(!a.riptide&&g.p.isBleeding&&g.frame>=s.next){
   const age=g.frame-(s.since??g.frame);
   if(g.p.marshBleed?.level==='heavy')spawn(a,true);
   else if(age>=B.guarantee||age>B.delay&&age%B.interval===0&&s.roll!==g.frame){
    s.roll=g.frame;
    if(age>=B.guarantee||Math.random()<B.chance)spawn(a,true);
   }
  }
 }
 if(a.riptide)updateRiptideShark(a.riptide,a);
}
function aim(e,x,y){
 const dx=x-e.x,dy=y-e.y;
 e.face=Math.sign(dx)||e.face;e.angle=Math.atan2(dy,Math.abs(dx));
}
function axis(e){return [e.face*Math.cos(e.angle),Math.sin(e.angle)];}
function local(e,x,y=0){
 const [u,v]=axis(e);return {x:e.x+u*x-e.face*v*y,y:e.y+v*x+e.face*u*y};
}
function step(e,a,dx,dy,open=false){
 // Ease back from a missed pass instead of snapping onto the screen.
 const x=open?e.x+dx:clamp(e.x+dx,Math.min(e.x+4,a.zone.x0+10),Math.max(e.x-4,a.zone.x1-10));
 if(x>=a.zone.x0&&x<=a.zone.x1&&!deep(a,x))return false;
 e.x=x;e.y=open?e.y+dy:clamp(e.y+dy,Math.min(e.y+4,waterTop(a,x)+70),Math.max(e.y-4,bottom(a,x)-70));
 return true;
}
function swim(e,a,speed,open=false){
 const [u,v]=axis(e);return step(e,a,u*speed,v*speed,open);
}
function turn(e,a){
 state(e,a,'turn');e.turnAngle=e.angle;e.turnFace=e.face;
 e.next=a.frame+K.turn+random(e.frenzy?K.frenzyGap:K.gap);
}
function circle(e,a,wide=false){
 if(a.frame>=e.reverse){e.orbit*=-1;e.reverse=a.frame+random(K.reverse);}
 // A shark that lost the scent circles the last sample, not the cured player.
 const target=e.state==='lost'?(a.scentPath?.drops.at(-1)??e.lostAt??a):a;
 const r=dist(e,target)||1,x=(e.x-target.x)/r,y=(e.y-target.y)/r;
 const radius=wide?430:(K.orbit[0]+K.orbit[1])/2;
 const radial=clamp((radius-r)/48,-2,2);
 const tangent=e.orbit+(e.frenzy?1.45*Math.sin(a.frame*.29):0);
 const dx=x*radial-y*tangent,dy=y*radial+x*tangent;
 const speed=(e.frenzy?K.frenzySpeed:K.speed)/Math.max(.01,Math.hypot(dx,dy));
 if(!step(e,a,dx*speed,dy*speed))e.orbit*=-1;
 e.face=Math.sign(dx)||e.face;e.angle=clamp(Math.atan2(dy,Math.abs(dx)),-.42,.42);
}
function plan(e,a){
 const f=a.frame,p=a.g.p;
 if(e.attacks&&e.last!=='deathbite'&&f>=e.deathReady&&dist(e,a)<=D.range&&a.hurtUntil<=f&&
  Math.random()<(p.hp/p.max<D.threshold||p.stagger>a.g.frame||a.stun>f?D.vulnerableChance:D.chance))return 'deathbite';
 if(e.hp<K.hp*K.ambush.threshold&&f>=e.ambushReady&&Math.random()<K.ambush.chance)return 'ambush';
 return 'charge';
}
function begin(e,a,id){
 e.last=id;e.attacks++;
 if(id==='ambush'){
  e.ambushReady=a.frame+K.ambush.cooldown;state(e,a,'depart');
  e.face=e.x<screen(a)+560?-1:1;e.angle=0;return;
 }
 if(id==='deathbite')e.deathReady=a.frame+D.cooldown;
 state(e,a,id);aim(e,a.x,a.y);
}
function edge(e,a){
 const left=screen(a),which=Math.floor(Math.random()*4);
 // A lunge must be able to reach the line it advertises.
 const horizontal=which<2;
 const reach=K.ambush.active*K.ambush.speed;
 const side=Math.abs(left+which*1120-a.x)<=reach?which:1-which;
 const x=horizontal?left+side*1120:a.x;
 const top=a.isMagnus?Math.max(waterTop(a,x),a.cameraY):waterTop(a,x);
 const floor=a.isMagnus?Math.min(bottom(a,x),a.cameraY+630):bottom(a,x);
 const y=horizontal?a.y:which===2?top:floor;
 e.edge={x,y};e.x=x;e.y=y;aim(e,a.x,a.y);
 const back=local(e,-K.length/2);e.x=back.x;e.y=back.y;
 state(e,a,'ambush');a.g.sound?.('riptideSting');
}
function stun(e,a,ticks){
 state(e,a,'stunned');e.stun=a.frame+ticks;
}
// Tentacles deal fixed damage even during frenzy. Never interrupt a paired bite.
function shockRiptideShark(e,a,damage,ticks,point){
 if(!e.hp||paired(e)||e.stun>a.frame)return;
 e.hp=Math.max(0,e.hp-damage);e.flash=a.frame+5;
 a.fx.push({x:point.x,y:point.y,t:0,type:'hit'});
 if(!e.hp){e.diedAt=a.g.frame;state(e,a,'defeat');}
 else stun(e,a,ticks);
}
function hitRiptideShark(e,a,damage,point){
 if(!e.hp||paired(e)||['warning','lost','lurk','depart','leave'].includes(e.state))return;
 const f=a.frame,active=attacking(e),open=e.state==='stunned'&&e.stun>f;
 e.hp=Math.max(0,e.hp-damage*(open?K.exposed:1));
 e.flash=f+5;
 a.fx.push({x:point.x,y:point.y,t:0,type:'hit'});
 if(!e.hp){e.diedAt=a.g.frame;state(e,a,'defeat');return;}
 if(open)return;
 if(active&&point.nose){stun(e,a,e.frenzy?K.frenzyStun:K.stun);a.impactFrame=f;return;}
 if(active&&e.frenzy)return;
 state(e,a,'hurt');
}
// Match contacts against the long axis, including the snout on vertical dives.
// The same contact point feeds the damage and the hit flash.
function sharkContact(e,x,y,face=0,half=Infinity){
 if(!e.hp||paired(e)||['warning','lost','lurk','depart','leave'].includes(e.state))return null;
 let best=null;
 for(let d=-170;d<=210;d+=5){
  const p=local(e,d),dx=p.x-x,dy=p.y-y;
  if(face&&dx*face< -12||Math.abs(dy)>half)continue;
  const r=Math.hypot(dx,dy);
  if(!best||r<best.r)best={...p,r,nose:d>=K.length/2-K.nose};
 }
 return best;
}
function grab(e,a){
 state(e,a,'hold');e.presses=0;e.strike=-Infinity;e.down=false;
 e.window=Math.max(D.minimum,Math.floor(D.window*Math.min(1,a.g.p.hp/(a.g.p.max*D.threshold))));
 a.holds={};a.move=a.moveRenderPose=a.transition=null;a.attackDown=false;a.clearSwimAction();
 a.vx=a.vy=0;a.shots=[];a.swordOut=false;
 message(a,'STRIKE ITS EYE!');syncPair(e,a);
}
function sharkInput(a,key,pressed){
 const e=a.riptide;if(!paired(e))return false;
 if(e.state==='hold'&&key==='attack'){
  if(pressed&&!e.down){
   // Count every edge, but finish the current eye strike before replaying it.
   if(a.frame-e.strike>=9*D.strikeTicks)e.strike=a.frame;
   e.presses++;
   if(e.presses>=D.presses){
    state(e,a,'escape');e.stun=a.frame+D.escapeStun;
    a.takeHit(e,D.escapeDamage,{unavoidable:true,recoil:false});
    bleedRoll(a.g,e,'elite');
    message(a,'Free! Strike the stunned shark');
   }
  }
  e.down=pressed;
 }
 return true;
}
function syncPair(e,a){
 const {name,index}=drawing(e,a.frame);
 // The paired sheet animates her limbs. Keep the gameplay anchor at the bite.
 const center=e.state==='hold'?[670,256]:atlas.manifest?.moves[name]?.reinaCenters?.[index]??[670,246];
 const p=local(e,(center[0]-448)*K.scale,(center[1]-224)*K.scale);
 a.x=p.x;a.y=p.y;a.g.p.x=p.x;
}
function tickPair(e,a){
 const age=a.frame-e.started;
 if(e.state==='hold'&&age>=e.window){
  state(e,a,'kill');a.g.p.hp=0;bleed.stopReinaBleed(a.g,'defeat');
  e.exitDir=e.x<screen(a)+560?-1:1;e.exitX=screen(a)+(e.exitDir<0?-300:1420);e.origin=e.x;
  a.sharkCloud={x:a.x,y:a.y,start:a.frame};message(a,'Caught by the Riptide Shark');
 }else if(e.state==='escape'){
  step(e,a,-e.face*3,0);
  if(age>=12){
   stun(e,a,D.escapeStun-age);a.x=clamp(a.x,a.zone.x0+25,a.zone.x1-25);
   a.y=clamp(a.y,waterTop(a,a.x)+68,bottom(a,a.x)-70);a.vx=e.face*4;a.vy=-2;return;
  }
 }else if(e.state==='kill'){
  const t=clamp((age-12)/(D.carry-12),0,1);
  if(age>=12){e.face=e.exitDir;e.angle*=.88;}
  e.x=e.origin+(e.exitX-e.origin)*t*t;
  if(age>=D.carry){
   a.x=a.sharkCloud.x;a.y=a.sharkCloud.y;a.ko={name:'ko-back',start:a.frame,reset:false};
   a.sharkCarried=true;remove(a,e);return;
  }
 }
 syncPair(e,a);
}
// Bank across the attack line into the deeper, less obstructed lane.
// Steer the shark, never the player. A missed pass keeps its original glide.
function recoverBite(e,a,id,contact){
 e.bite=id;e.recovery=K[id].recovery;state(e,a,'recover');
 e.bank=null;
 if(!contact)return;
 const [u,v]=axis(e);
 const room=side=>{
  const x=e.x-v*side*220,y=e.y+u*side*220;
  return Math.min(x-a.zone.x0,a.zone.x1-x,y-waterTop(a,x),bottom(a,x)-y);
 };
 const side=room(1)>room(-1)?1:-1;
 e.bank={u,v,x:-v*side,y:u*side,angle:e.angle,side:side*e.face};
}
function glideClear(e,a,t){
 const b=e.bank;
 if(!b){swim(e,a,Math.min(9,K[e.bite].speed)*(1-t/e.recovery));return;}
 const progress=t/e.recovery,bank=Math.min(1,t/14);
 const speed=9*(1-progress*.65);
 // Turn the nose first, then ease parallel to the original course.
 e.angle=b.angle+b.side*1.16*Math.sin(Math.PI*.5*bank)*(1-progress**3);
 const along=progress*speed,across=speed*(.6+.4*bank);
 let dx=b.u*along+b.x*across,dy=b.v*along+b.y*across;
 const gap=dist(e,a)||1,nx=(e.x-a.x)/gap,ny=(e.y-a.y)/gap;
 const avoid=clamp(300-gap,0,6)-Math.min(0,nx*dx+ny*dy);
 if(gap<300){dx+=nx*avoid;dy+=ny*avoid;}
 step(e,a,dx,dy);
}
function updateRiptideShark(e,a){
 const f=a.frame,t=f-e.started,left=screen(a);
 e.swim+=e.frenzy?K.speedBoost:1;
 if(f>=e.calmAt)e.frenzy=false;
 if(paired(e)){tickPair(e,a);return;}
 if(e.state==='defeat'){
  if(t>K.thrash)e.y-=.85;
  if(t>=K.thrash+K.fade)remove(a,e);
  return;
 }
 if(e.state==='leave'||e.state==='depart'){
  const x=e.x+e.face*Math.min(16,3+t*.37);
  // Dive out of sight at a shallow boundary instead of crossing dry terrain.
  if(x>=a.zone.x0&&x<=a.zone.x1&&!deep(a,x)){
   if(e.state==='leave')remove(a,e);
   else{state(e,a,'lurk');e.lurk=random(K.ambush.lurk);}
   return;
  }
  e.x=x;
  if(e.x<left-220||e.x>left+1340||t>110){
   if(e.state==='leave')remove(a,e);
   else{state(e,a,'lurk');e.lurk=random(K.ambush.lurk);}
  }
  return;
 }
 if(!a.wet||!deep(a,a.x)||(!deep(a,e.x)&&e.state!=='lurk'&&e.state!=='ambush')){
  if(e.state!=='shallow')state(e,a,'shallow');
  else if(t>=K.shallowWait){state(e,a,'leave');e.face=e.x<left+560?-1:1;e.angle=0;}
  else{
   e.angle=.23*Math.sin(t*.05);
   if(deep(a,e.x))step(e,a,1.1*Math.cos(t*.045),.7*Math.sin(t*.045));
  }
  return;
 }
 switch(e.state){
 case 'shallow':turn(e,a);break;
 case 'warning':
  if(!a.g.p.isBleeding)state(e,a,'lost');
  else if(t>=B.warning){state(e,a,'circle');e.next=f+random(K.frenzyGap);}
  else circle(e,a,true);
  break;
 case 'lost':
  circle(e,a,true);
  if(t>=Math.ceil(TAU*430/K.frenzySpeed)){state(e,a,'leave');e.face=e.x<left+560?-1:1;e.angle=0;}
  break;
 case 'circle':
  circle(e,a);
  if(f>=e.next)begin(e,a,plan(e,a));
  break;
 case 'lurk':if(t>=e.lurk)edge(e,a);break;
 case 'turn':{
  const progress=t/K.turn;
  e.angle=e.turnAngle*Math.cos(Math.PI*progress);e.face=progress<.5?e.turnFace:-e.turnFace;
  step(e,a,Math.cos(Math.PI*progress)*e.turnFace*3,Math.sin(Math.PI*progress)*e.orbit*2);
  if(t>=K.turn)state(e,a,'circle');
  break;
 }
 case 'hurt':if(t>=K.flinch)turn(e,a);break;
 case 'stunned':
  step(e,a,-e.face*.28,Math.sin(t*.08)*.48);
  if(f>=e.stun){state(e,a,'circle');e.next=f+random(e.frenzy?K.frenzyGap:K.gap);}
  break;
 case 'recover':
  glideClear(e,a,t);
  if(t>=e.recovery)turn(e,a);
  break;
 default:{
  const id=e.state,d=K[id];
  if(t<d.tell){
   if(id!=='ambush')aim(e,a.x,a.y);
   break;
  }
  if(t>=d.tell+d.active){
   if(id==='deathbite')turn(e,a);
   else recoverBite(e,a,id,false);
   break;
  }
  const speed=d.speed*(e.frenzy?K.speedBoost:1);
  if(!swim(e,a,speed,true)){turn(e,a);break;}
  const jaw=local(e,174,15);
  e.contactTicks=Math.max(0,(dist(jaw,a)-49)/speed);
  if(dist(jaw,a)<=49&&a.hurtUntil<=f&&!a.invulnerable()){
   if(id==='deathbite'){
    if(!a.g.options.heroHP)grab(e,a);
    break;
   }
   const damage=Math.round(d.damage*(e.frenzy?K.damageBoost:1));
   if(a.takeHit(e,damage))bleedRoll(a.g,e,'elite');
   recoverBite(e,a,id,true);
  }else if(e.x<left-225||e.x>left+1345||e.y<waterTop(a,e.x)-225||e.y>bottom(a,e.x)+225)turn(e,a);
 }
 }
}
function drawing(e,f){
 const age=f-e.started,frame=(name,index)=>({name,index:clamp(Math.floor(index),0,11)});
 const phase=(name,key,t,duration)=>{
  const [start,end]=atlas.manifest?.moves[name]?.[key]??[0,11];
  return frame(name,start+Math.min(end-start,t*(end-start+1)/duration));
 };
 switch(e.state){
 case 'hold':{
  const strike=Math.floor((f-e.strike)/D.strikeTicks);
  const idle=Math.floor(age/5)%6;
  return frame('deathbite-hold',strike<9?3+strike:Math.min(idle,6-idle));
 }
 case 'kill':return frame('deathbite-kill',age<12?age*.5:6+(age-12)*6/(D.carry-12));
 case 'escape':return frame('deathbite-escape',age);
 case 'stunned':return frame('stunned',age/4%12);
 case 'turn':return frame('turn',age*12/K.turn);
 case 'hurt':return frame('hurt',Math.min(5,age*6/K.flinch));
 case 'defeat':return frame('defeat',age<K.thrash?age*7/K.thrash:7+(age-K.thrash)*5/K.fade);
 case 'recover':{
  const name=e.bite==='charge'?'bite-pass':'ambush';
  if(age<3)return frame(name,atlas.manifest?.moves[name]?.hit??7);
  return phase(name,'recover',age-3,e.recovery-3);
 }
 case 'deathbite':return age<D.tell?phase('gape','tell',age,D.tell):phase('gape','active',age-D.tell,D.active);
 case 'ambush':
 case 'charge':{
  const id=e.state,d=K[id];
  if(age<d.tell)return phase(id,'tell',age,d.tell);
  const name=id==='charge'?'bite-pass':'ambush';
  if(e.contactTicks<12)return frame(name,Math.max(id==='charge'?0:4,7-Math.floor(e.contactTicks*.55)));
  return phase(id,'active',age-d.tell,d.active);
 }
 default:return frame('swim',e.swim*12/K.swimCycle%12);
 }
}
function bubble(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
function paintRiptideShark(c,a){
 const f=a.frame,e=a.riptide,left=screen(a);
 c.save();
 for(const m of a.sharkMoss??[]){
  if(m.ready>f||!deep(a,m.x)||!a.wet)continue;
  c.save();c.translate(m.x,m.y);c.shadowColor='#98ffab';c.shadowBlur=7;
  for(let k=-4;k<=4;k++){
   c.save();c.rotate(k*.29+.08*Math.sin(f*.06+k));
   c.fillStyle=k%2?'#78ca69':'#c4fa83';c.beginPath();c.ellipse(0,-9,4,12,0,0,TAU);c.fill();c.restore();
  }
  c.fillStyle='#edffda';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText('BANDAGE MOSS',0,18);c.restore();
 }
 const cloud=a.sharkCloud;
 if(cloud&&f-cloud.start<150){
  const t=f-cloud.start;c.save();c.globalAlpha=1-t/150;
  const haze=c.createRadialGradient(cloud.x,cloud.y,0,cloud.x,cloud.y,115);
  haze.addColorStop(0,'#b9274170');haze.addColorStop(1,'#ac243800');
  c.fillStyle=haze;c.fillRect(cloud.x-115,cloud.y-115,230,230);
  for(let i=0;i<38;i++)bubble(c,cloud.x+Math.sin(i*37+t*.04)*73,cloud.y+Math.cos(i*11)*36-t*(.8+i%4*.5),2+i%4,'#d9faff99');
  c.restore();
 }
 if(!e){c.restore();return;}
 const age=f-e.started;
 if(e.state==='ambush'&&age<K.ambush.tell){c.restore();return;}
 const {name,index}=drawing(e,f),m=atlas.manifest,d=m?.moves[name],im=atlas.images[name];
 const lurk=e.state==='lurk',dim=lurk||e.state==='warning'||e.state==='lost';
 const x=lurk?left+560+390*Math.sin(age*.015):e.x,y=lurk?waterTop(a,x)+120+40*Math.sin(age*.04):e.y;
 c.translate(x,y);c.scale(e.face,1);c.rotate(e.angle);
 if(dim){c.globalAlpha=.38;c.filter='brightness(.12)';c.scale(.75,.75);}
 else if(e.state==='defeat')c.globalAlpha=clamp(1-(age-K.thrash)/K.fade,0,1);
 else if(e.flash>f)c.filter='brightness(1.7)';
 if(e.frenzy&&!dim&&e.hp>0){
  if(!paired(e))c.translate(Math.sin(f*2)*1.5,Math.cos(f*2.3)*1.5);
  for(let i=0;i<16;i++)bubble(c,-140-(i*11+f*3)%182,Math.sin(i*3+f*.08)*22,15+i%7,'#c7354525');
 }
 if(d&&im){
  const [w,h]=m.cell;
  c.drawImage(im,index%d.cols*w,Math.floor(index/d.cols)*h,w,h,-m.centerX*K.scale,-m.centerY*K.scale,w*K.scale,h*K.scale);
 }else{
  c.fillStyle='#233e53';c.beginPath();c.ellipse(0,0,205,54,0,0,TAU);c.fill();
 }
 if(e.frenzy&&!dim&&e.hp>0&&e.state!=='stunned'){
  c.shadowColor='#ff3548';c.shadowBlur=10;
  bubble(c,145,-23,5,'#ff3828');c.strokeStyle='#ff4b57c4';c.lineWidth=2.6;
  for(let i=0;i<4;i++){const x=49+i*11;c.beginPath();c.moveTo(x,-22);c.quadraticCurveTo(x-12,0,x,24);c.stroke();}
 }
 c.restore();
}
function paintRiptideHUD(c,a){
 const e=a.riptide;
 if(!e&&!a.g.p.isBleeding)return;
 if(e?.state==='ambush'&&a.frame-e.started<K.ambush.tell){
  c.save();const left=screen(a),f=a.frame;
  const {x,y}=e.edge;
  c.translate(clamp(x-left,32,1088),clamp(y-(a.isMagnus?a.cameraY:0),110,548));c.scale(e.face,1);c.rotate(e.angle);
  for(let i=0;i<19;i++)bubble(c,(i*11+f*2)%120,Math.sin(i*33+f*.07)*17,1+i%4,'#d6ffffa0');
  c.fillStyle='#ffb74a';c.strokeStyle='#522637';c.lineWidth=3;c.beginPath();c.moveTo(33,0);c.lineTo(-12,-18);c.lineTo(-6,0);c.lineTo(-12,18);c.closePath();c.fill();c.stroke();c.restore();
 }

 c.save();c.textAlign='center';c.font='bold 16px sans-serif';
 if(e&&e.hp>0&&e.state!=='lurk'){
  const hold=e.state==='hold',warning=e.state==='warning';
  c.fillStyle='#051723e5';c.fillRect(387,16,346,59);
  c.fillStyle=e.frenzy?'#ff9183':'#e0ffff';
  c.fillText(hold?'STRIKE ITS EYE!   '+e.presses+' / '+D.presses:warning?'Something smells blood…':'RIPTIDE SHARK'+(e.frenzy?'  ·  FRENZY':''),560,41);
  c.fillStyle='#385369';c.fillRect(404,53,312,8);
  c.fillStyle=hold?'#ffd068':e.frenzy?'#e8555d':'#5cdcdf';
  c.fillRect(404,53,312*(hold?1-(a.frame-e.started)/e.window:e.hp/K.hp),8);
 }
 c.restore();
}
const api={RIPTIDE_SHARK,shockRiptideShark,loadRiptideSharkArt,makeRiptideShark,updateRiptideShark,hitRiptideShark,
 enterSharkRoom,tickRiptide,sharkInput,sharkContact,sharkPaired:paired,paintRiptideShark,paintRiptideHUD,
 sharkDrawing:drawing};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
