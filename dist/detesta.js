// The Silk Cathedral. Distances are world pixels and durations are 60 Hz ticks.
'use strict';
const DETESTA=Object.freeze({
 name:'Detesta',hp:2000,height:332,radius:107,body:275,meleeBody:182,
 speed:2.8,margin:252,wall:40,cling:50,corner:24,warning:30,drop:32,land:8,
 threshold:.4,decision:[40,32],climbInterval:[1200,720],
 ice:{radius:300,brittle:300,fall:24,flail:90},
 execution:{opening:60},shriek:36,push:200,hit:18,defeat:96,ceiling:52,vault:60,
 bite:{tell:20,travel:360,frames:18,reach:190,rush:.08,hold:36,ticks:4,hit:6,damage:.18,opening:50},
 grab:{tell:26,travel:126,frames:9,reach:214,hold:48,ticks:3,hit:6,damage:.30,opening:60},
 venom:{cooldown:480,duration:600,rate:.015,factor:.70,floor:10},
 silk:{duration:120,press:6,fire:30,release:24},
 trap:{weaverHP:15,scorpionHP:40,cooldown:2400,chance:.2,weave:60,ascend:48,interval:10,hatch:36,warning:40,damage:.20,fall:24,daze:90},
 stalkAfter:30,
 pincers:{tell:18,step:30,interval:16,damage:[.05,.05,.05,.07],reach:278,opening:40},
 slash:{tell:24,range:450,flight:24,arc:106,blade:177,radius:87,damage:.12,opening:45},
 web:{tell:22,speed:9,opening:30},
 acid:{duration:480,factor:1.25,tell:24,nozzle:156,length:300,damage:.08,push:260,pushTime:13,
       spray:12,poolTime:180,radius:103,poolDamage:.01,opening:40}
});

// Web Trap uses world coordinates (positive y up), like the Mines actors.
// The two corner lines hug the walls. All other threads cross above a
// standing Reina, even on the highest point of the Cathedral floor.
function detestaStrands(area){
 const count=6+Math.floor(Math.random()*3),lines=[];
 function add(x,y,X,Y){
  if(Math.random()<.5)[x,y,X,Y]=[X,Y,x,y];
  lines.push({x,y,dx:X-x,dy:Y-y,mode:'still'});
 }
 for(const side of [-1,1]){
  const x=side<0?W:2*W;
  add(x,mineTop(area,ruinsLocal(x)),x-side*(8+Math.random()*11),FLOOR-105);
 }
 const n=count-2;
 // A cyclic shift guarantees slopes even when two random samples agree.
 const shift=1+Math.floor(Math.random()*(n-1));
 const lane=i=>166+(i+Math.random()*.54)*191/n;
 for(let i=0;i<n;i++)add(W,lane(i),2*W,lane((i+shift)%n));
 return lines;
}
const DETESTA_SACS=[123,255,865,997];
class DetestaTrap {
 constructor(queen){
  this.d=queen;this.g=queen.g;this.e=queen.e;
  this.lines=detestaStrands(queen.run.areaInfo);
  this.wave=[];this.count=3+Math.floor(Math.random()*2);
  this.order=Math.random()<.5?[0,3,1,2]:[3,0,2,1];
  this.set('weave');
 }
 get age(){return this.g.frame-this.start}
 get hidden(){return this.stage==='wave'||this.stage==='signal'&&this.age<24}
 get remaining(){return this.count-this.wave.length+this.wave.filter(e=>e.hp>0).length}
 set(stage){this.stage=stage;this.start=this.g.frame}
 pose(){
  const k=DETESTA.trap;
  switch(this.stage){
   case 'weave':return ['weave',this.age/k.weave];
   case 'ascend':return ['ascend',this.age/24];
   case 'signal':return ['powerSlash',clamp((this.age-24)/32,0,.5)];
   case 'return':return this.touched?['powerSlash',Math.min(.999,.5+this.age/32)]:['drop',this.age/k.fall*8/12];
   case 'dazed':return ['dazed',this.age/48];
   default:return ['idle',0];
  }
 }
 pause(){
  this.start++;
  for(const l of this.lines)if(l.at!==undefined)l.at++;
  for(const e of this.wave)e.mine.born++;
 }
 hatch(){
  const g=this.g,r=this.d.run,i=this.wave.length;
  const slot=this.order[i],x=DETESTA_SACS[slot];
  const e=i===2?makeHollowScorpion(g,r,x):makeSilkWeaver(g,r,x,true);
  e.face=Math.sign(g.p.x-e.x)||1;
  // Hatchlings keep the mine enemies’ moves and spacing, with shorter lives.
  e.hp=e.max=e.hollow?DETESTA.trap.scorpionHP:DETESTA.trap.weaverHP;
  e.brood=true;
  e.y=FLOOR-198;
  e.hatch={start:g.frame,x:e.x,y:e.y,slot};
  if(e.weaver)e.weaver.ambushAt=g.frame;
  this.wave.push(e);r.mineEnemies.push(e);
 }
 // Only bodies set off a live strand. Fire and brittle silk use the
 // same state transitions whether a tool or a body removes the strand.
 change(line,mode){
  if(line.mode!=='still'&&!(line.mode==='frozen'&&mode==='shattering'))return;
  if(mode==='shattering')this.g.sound?.('iceCrack');
  line.mode=mode;line.at=this.g.frame;
 }
 contact(){
  const p=this.g.p;
  if(!this.d.canAfflict())return;
  for(const q of this.lines){
   if(q.mode==='frozen'&&this.g.frame-q.at>=DETESTA.ice.brittle)this.change(q,'shattering');
   if(q.mode!=='still'&&q.mode!=='frozen')continue;
   const at=segmentBoxEntry(q.x,q.y,q.dx,q.dy,p.x-20,p.x+20,p.y+4,p.y+158);
   if(at===null)continue;
   if(q.mode==='frozen'){this.change(q,'shattering');continue;}
   this.change(q,'vibrating');
   this.touched=q;
   const dir=q.dy>0?-1:1;
   this.mark={x:q.x+at*q.dx,y:q.y+at*q.dy,from:dir===1?0:1,to:at};
   this.e.face=Math.sign(q.dx)*dir||1;
   this.d.action.dir=this.e.face;
   this.g.sound?.('detestaTwang');
   this.set('signal');
   return;
  }
 }
 signal(){
  const e=this.e,q=this.touched,a=this.mark;
  if(this.age<24)return;
  const u=(this.age-24)/(DETESTA.trap.warning-24);
  const t=a.from+(a.to-a.from)*u;
  // The blades travel along the plucked strand and reach the marked
  // point on tick 40. The queen's abdomen trails the crossing blades.
  e.x=clamp(q.x+t*q.dx-e.face*165,W+135,2*W-135);
  e.floorY=this.d.floor;
  e.y=Math.max(e.floorY,q.y+t*q.dy-85+225*(1-u)**2);
  if(this.age<DETESTA.trap.warning)return;
  const g=this.g,p=g.p,hold=spiderPaired(g);
  if(hold?.weaver)weaverReleasePair(g,this.d.run,hold,true);
  if(hold?.hollow)hollowRelease(g,this.d.run,hold,false,true);
  if(p.mineWeb)silkBreak(g,'escape');
  // This is the consequence of the original contact, not a second
  // collision check. A subsequent dodge or parry cannot undo it.
  this.impact={x:p.x,y:p.y+96};
  this.d.stopHero();
  this.d.hitHero('Web Trap Power Slash',DETESTA.trap.damage,440,{unblockable:true});
  g.sound?.('hienSwing');
  this.beginReturn();
 }
 beginReturn(){
  const e=this.e,p=this.g.p,k=DETESTA;
  this.set('return');
  if(!this.touched){
   e.face=p.x<W*1.5?-1:1;
   e.x=clamp(p.x-e.face*k.body,W+k.margin,2*W-k.margin);
   e.y=FLOOR;
  }
  this.origin=e.x;this.height=e.y;
  const side=Math.sign(e.x-p.x)||-e.face;
  const legal=x=>x>=W+k.margin&&x<=2*W-k.margin;
  const safe=[p.x+side*k.body,p.x-side*k.body].find(legal);
  this.land=Math.abs(e.x-p.x)<k.body?safe:clamp(e.x,W+k.margin,2*W-k.margin);
 }
 finish(){
  const d=this.d;
  d.trap=null;d.action=d.e.mine.attack=null;
  d.set('stalk');d.nextDecision=d.frame+DETESTA.stalkAfter;d.checkPhase();
 }
 tick(){
  const d=this.d,e=this.e,k=DETESTA.trap;
  switch(this.stage){
   case 'weave':
    if(this.age>=k.weave){this.base=e.y;this.set('ascend');}
    break;
   case 'ascend':{
    const u=Math.min(1,this.age/k.ascend);
    e.y=this.base+(FLOOR+55-this.base)*u*u;
    d.angle=-e.face*.58*Math.sin(Math.PI*u);
    if(u===1){d.angle=0;this.set('wave');this.hatch();}
    break;
   }
   case 'wave':
    if(this.wave.length<this.count&&this.age>=this.wave.length*k.interval)this.hatch();
    this.contact();
    if(!this.touched&&!this.remaining)this.beginReturn();
    break;
   case 'signal':
    // A quick jump must not cancel any still-opening egg sacs.
    if(this.wave.length<this.count&&this.g.frame-this.wave[0].mine.born>=this.wave.length*k.interval)this.hatch();
    this.signal();break;
   case 'return':{
    const u=Math.min(1,this.age/k.fall);
    e.x=this.origin+(this.land-this.origin)*u*u*(3-2*u);
    e.floorY=d.floor;e.y=this.height+(e.floorY-this.height)*u*u;
    if(u===1){
     d.ground();d.separate();
     if(this.touched)this.finish();
     else{this.lines=[];this.set('dazed');this.g.sound?.('guardThud');}
    }
    break;
   }
   case 'dazed':
    d.separate();
    if(this.age>=k.daze)this.finish();
  }
 }
}

function detestaHatch(g,r,e){
 const h=e.hatch;
 if(e.hp<=0){delete e.hatch;return false;}
 if(g.options.ai==='idle'){h.start++;return true;}
 const u=clamp((g.frame-h.start)/DETESTA.trap.hatch,0,1);
 e.x=h.x+(h.slot===1?119:h.slot===2?-119:0)*u;
 e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));
 e.y=h.y+(e.floorY-h.y)*u*u;
 if(u===1){
  delete e.hatch;
  if(e.weaver){
   e.weaver.landed=true;e.weaver.perch=null;e.weaver.phase='recover';e.mine.next=g.frame+18;
  }else e.hollow.ready=g.frame+18;
 }
 return true;
}

class Detesta {
 constructor(g,run,local){
  this.g=g;this.run=run;
  const k=DETESTA,x=ruinsWorld(local),y=mineTop(run.areaInfo,local);
  this.e={...freshActor(x,k.hp,-1),kind:'detesta',detesta:this,boss:true,
   mine:{id:'detesta',cfg:k,born:g.frame,travel:0,attack:null},y,floorY:y,
   meleeBody:k.meleeBody,elementRules:true,weaknesses:['ice'],resistances:['earth'],
   freezeTier:'boss',slideWeight:'heavy',metal:false};
  this.executions=0;this.nextExecution=0;this.snares=[];
  this.phase=1;this.angle=0;this.hitAt=-Infinity;
  this.nextDecision=g.frame+k.decision[0];
  this.nextClimb=g.frame+k.climbInterval[0];
  this.nextTrap=g.frame+k.trap.cooldown;
  this.nextVenom=0;this.safeUntil=0;this.pools=[];this.climbs=0;
  this.set('stalk');
 }
 get frame(){return this.g.frame}
 get age(){return this.frame-this.start}
 get done(){return this.state==='defeat'&&this.age>=DETESTA.defeat}
 get floor(){return mineTop(this.run.areaInfo,ruinsLocal(this.e.x))}
 get protected(){return this.frame<this.run.protected}
 // These effects belong to this encounter. A new MineRun checkpoint creates
 // a fresh Detesta, so no stale timers or held inputs follow Reina out.
 get envenomed(){return this.venom?.until>this.frame}
 get wrapped(){return this.wrap?.until>this.frame}
 get corroded(){return this.acidUntil>this.frame}
 get strength(){return this.envenomed?DETESTA.venom.factor:1}
 get incoming(){return this.corroded?DETESTA.acid.factor:1}
 canAfflict(){
  return (this.e.hp>0||this.paired)&&this.g.p.hp>0&&!this.protected&&!this.run.respawn;
 }
 applyVenom(){
  if(!this.canAfflict())return false;
  const g=this.g,p=g.p,k=DETESTA.venom;
  // Refresh duration without delaying an already scheduled drain tick.
  const next=this.envenomed?this.venom.next:this.frame+HZ;
  this.venom={next,until:this.frame+k.duration};
  if(g.currentGem()!=='normal'){
   g.activate('normal');
   p.transform=p.move=p.leap=null;
   this.run.cast=null;
  }
  return true;
 }
 applyCorrosion(){
  if(!this.canAfflict())return false;
  this.acidUntil=this.frame+DETESTA.acid.duration;
  this.g.sound?.('detestaHiss');
  return true;
 }
 applyWrap(){
  const g=this.g,p=g.p,k=DETESTA.silk;
  if(!this.canAfflict()||this.paired||spiderPaired(g)||p.mineWeb||this.wrapped||p.move?.id==='dodge'||p.move?.id==='evade')return false;
  this.wrap={start:this.frame,until:this.frame+k.duration,keys:new Set(),guard:g.input.guard};
  this.breakout=null;
  this.burnWrap(g.currentGem());
  this.stopHero();
  return true;
 }
 stopHero(){
  const g=this.g,p=g.p;
  lowerGuard(g,true);
  if(p.shield)g.endHyoheki(false);
  g.cancelMetalLift();g.cancelManipulation();
  if(g.kugutsu)g.breakKugutsu();
  g.chargeGesture=g.comboLink=this.run.cast=null;
  p.move=p.leap=p.transform=p.stormJumpHold=null;
  p.speed=p.recoil=p.vy=0;
 }
 burnWrap(form){
  if(!this.wrapped||form!=='fire')return;
  this.wrap.burnAt??=this.frame;
  this.wrap.until=Math.min(this.wrap.until,this.frame+DETESTA.silk.fire);
 }
 releaseWrap(){
  this.breakout={start:this.frame,burned:this.wrap.burnAt!==undefined};
  this.wrap=null;
 }
 // actionInput provides separate edges for held commands. Direct commands
 // are individual taps. Neither path may also start an attack on release.
 wrapInput(kind,pressed,source){
  if(!this.wrapped)return false;
  const q=this.wrap,key=source+':'+kind;
  if(!pressed)q.keys.delete(key);
  else if(!source||!q.keys.has(key)){
   if(source)q.keys.add(key);
   q.until-=DETESTA.silk.press;
   if(q.until<=this.frame)this.releaseWrap();
  }
  return true;
 }
 tickStatuses(){
  const g=this.g,p=g.p,f=this.frame,v=this.venom,k=DETESTA.venom;
  if(!p.hp||this.run.respawn){
   this.venom=this.wrap=this.breakout=null;this.acidUntil=0;
   return;
  }
  if(v){
   // Process the tenth dose at the exact expiry tick. Bypass hit reactions,
   // guard and corrosion, and never heal somebody already below the floor.
   if(f>=v.next&&v.next<=v.until){
    v.next+=HZ;
    const loss=Math.min(p.max*k.rate,Math.max(0,p.hp-k.floor));
    if(loss>0&&!g.options.heroHP){
     p.hp=Math.round((p.hp-loss)*10000)/10000;
     mineNumber(g,p,loss,'hero','−'+Number(loss.toFixed(4)));
    }
   }
   if(f>=v.until)this.venom=null;
  }
  if(this.corroded&&(this.acidUntil-f)%HZ===0)g.sound?.('detestaHiss');
  if(this.wrap){
   if(f>=this.wrap.until)this.releaseWrap();
   else{
    const q=this.wrap;
    if(g.input.guard&&!q.guard)this.wrapInput('guard',true);
    q.guard=g.input.guard;
   }
  }
  if(this.breakout&&f-this.breakout.start>=DETESTA.silk.release)this.breakout=null;
 }
 get interval(){return DETESTA.climbInterval[this.phase-1]}
 set(state){
  this.state=state;this.start=this.frame;
  this.e.speed=0;
 }
 // A rotated drawing pivots about the body, with the feet exactly one
 // half-height away. Keep the combat actor at the bottom of that body.
 vault(x){
  return DETESTA.ceiling+DETESTA.vault*(2*ruinsLocal(x)/W-1)**2;
 }
 ground(){
  this.angle=0;
  this.e.y=this.e.floorY=this.floor;
 }
 separate(){
  const p=this.g.p,e=this.e,k=DETESTA;
  if(p.move?.id==='dodge'||p.y>e.floorY+132||p.y<e.floorY-108)return;
  const side=Math.sign(p.x-e.x)||e.face;
  if(Math.abs(p.x-e.x)>=k.body)return;
  // Yield to a grounded player, including at both ends of the room.
  e.x=clamp(p.x-side*k.body,ruinsWorld(k.margin),ruinsWorld(W-k.margin));
  if((p.x-e.x)*side<k.body)p.x=this.run.travel(this.g,p,e.x+side*k.body);
  this.ground();
 }
 get attached(){
  return ['climb','cling','corner','ceiling','warning'].includes(this.state)||
   this.state==='web'&&this.action?.above;
 }
 // Aim once at launch. The arrow still has to intersect the moving boss.
 arrowSlope(x,y,dir){
  const distance=(this.e.x-x)*dir;
  if(!this.attached||distance<=0)return null;
  return Math.max(0,this.e.y+86-y)/Math.max(32,distance);
 }
 dislodge(){
  const e=this.e;
  this.fall={x:e.x,y:e.y,angle:this.angle};
  this.action=e.mine.attack=null;
  e.frozenUntil=0;
  this.set('knockdown');
  this.g.sound?.('iceCrack');
 }
 fallFromSilk(){
  const a=this.fall,e=this.e,u=Math.min(1,this.age/DETESTA.ice.fall);
  const land=clamp(a.x,W+DETESTA.margin,2*W-DETESTA.margin);
  e.x=a.x+(land-a.x)*u;
  e.floorY=this.floor;e.y=a.y+(e.floorY-a.y)*u*u;
  this.angle=a.angle*(1-u);
  if(u===1){
   this.ground();this.separate();this.set('flail');
   this.g.sound?.('guardThud');
  }
 }
 // Resolve circle-to-segment distance for an R2 pulse and box intersections
 // for active sword windows and moving shots, all in world coordinates.
 silkPulse(form){
  const p=this.g.p,r=form==='ice'?DETESTA.ice.radius:290;
  this.pulse={at:this.frame,form,x:p.x,y:p.y+80,r};
  this.silkContact(form==='ice'?'freeze':'fire',(x,y,dx,dy,pad)=>{
   const u=clamp(((p.x-x)*dx+(p.y+80-y)*dy)/(dx*dx+dy*dy||1),0,1);
   return Math.hypot(x+u*dx-p.x,y+u*dy-p.y-80)<=r+pad;
  });
 }
 silkBox(form,x1,x2,y1,y2){
  this.silkContact(form,(x,y,dx,dy,pad)=>segmentBoxEntry(x,y,dx,dy,
   Math.min(x1,x2)-pad,Math.max(x1,x2)+pad,y1-pad,y2+pad)!==null);
 }
 silkContact(kind,touches){
  const fire=kind==='fire',freeze=kind==='freeze',trap=this.trap;
  if(trap&&['weave','ascend','wave'].includes(trap.stage)){
   for(const [i,l] of trap.lines.entries()){
    const u=trap.stage==='weave'?clamp((trap.age-15-i*4)/13,0,1):1;
    if(!u||!touches(l.x,l.y,u*l.dx,u*l.dy,0))continue;
    if(l.mode==='frozen'&&!freeze)trap.change(l,'shattering');
    else if(l.mode==='still'&&(fire||freeze))trap.change(l,fire?'burning':'frozen');
   }
  }
  if(this.state==='execution'&&this.age>=40){
   const u=clamp((this.age-39)/24,0,1),sx=this.e.x+this.e.face*106,sy=FLOOR-337;
   for(const q of this.fan){
    if(q.gone)continue;
    for(let j=Math.ceil(q.l/9)*9;j<q.r;j+=9){
     const dx=(W+j-sx)*u,dy=(FLOOR-480+450*((j*37)%89)/89-sy)*u;
     if(!touches(sx,sy,dx,dy,3))continue;
     if(freeze)q.frozen??=this.frame;
     else if(fire||q.frozen!=null){q.gone=true;this.breakSilk(sx+dx,sy+dy,q.frozen!=null);}
     break;
    }
   }
  }
  const b=this.ball;
  if(b&&touches(b.x,b.y,0,0,21)){
   if(freeze)b.frozen??=this.frame;
   else if(fire||b.frozen!=null){this.breakSilk(b.x,b.y,b.frozen!=null);this.ball=null;}
  }
  for(const q of this.snares){
   const x=W+q.l,y=mineTop(this.run.areaInfo,q.l);
   const wall=q.l===0||q.r===W;
   const hit=touches(x,y+10,q.r-q.l,mineTop(this.run.areaInfo,q.r)-y,12)||
    wall&&touches(q.l?2*W-21:W+21,y,0,FLOOR-y,21);
   if(!hit||q.gone)continue;
   if(freeze)q.frozen??=this.frame;
   else if(fire||q.frozen!=null){
    q.gone=true;this.breakSilk(clamp(this.g.p.x,x,W+q.r),y+25,q.frozen!=null);
   }
  }
  this.snares=this.snares.filter(q=>!q.gone);
 }
 breakSilk(x,y,ice){
  silkFX(this.g,x,y,ice?'ice':'fire');
  if(ice)this.g.sound?.('iceCrack');
 }
 silkAttacks(){
  if(!this.trap&&!this.snares.length&&!this.ball&&this.state!=='execution')return;
  const g=this.g,p=g.p,m=p.move;
  if(m?.def){
   const age=moveAge(m,g.frame);
   if(!m.def.shot)for(const w of m.def.windows??[]){
    if(age<w.first||age>w.last||!w.damage)continue;
    this.silkBox(m.form,p.x-18*m.dir,p.x+m.dir*w.reach,p.y,p.y+w.height);
   }
   if(isFubuki(m)&&age>=FUBUKI.startup&&age<FUBUKI_END){
    const ray=iceRaySegment(g,0);
    if(ray)this.silkBox('ice',ray.x,ray.end,FLOOR-ray.y-34,FLOOR-ray.y+34);
   }
  }
  for(const q of g.projectiles){
   if(q.hostile||q.owner||q.manipulated||q.life<=0||(!q.damage&&q.form!=='fire'))continue;
   const r=q.radius??14,dx=(q.dir||1)*(q.speed||0)*DT;
   this.silkBox(q.form,q.x-r+Math.min(0,dx),q.x+r+Math.max(0,dx),q.y-r,q.y+r);
  }
 }
 hurt(amount,which,dir,element){
  if(amount<=0)return false;
  const e=this.e;
  e.flash=this.frame+5;e.hurtAt=this.hitAt=this.frame;e.hurtDir=dir;
  mineNumber(this.g,e,amount,which,element==='earth'?'RESIST  '+mineDamageLabel(amount):undefined);
  if(!e.hp&&!this.paired)this.die();
  else if(element==='ice'&&this.attached)this.dislodge();
  else if(this.state==='stalk')this.checkPhase();
  return true;
 }
 checkPhase(){
  const k=DETESTA,p=this.g.p;
  if(this.phase!==1||this.e.hp>this.e.max*k.threshold||this.protected||
     p.down>this.frame||this.frame<this.safeUntil||this.g.options.ai==='idle')return;
  this.phase=2;
  this.nextClimb=Math.min(this.nextClimb,this.frame+this.interval);
  this.nextDecision=this.frame+k.shriek+k.decision[1];
  this.pushDir=Math.sign(p.x-this.e.x)||this.e.face;
  this.set('shriek');
  this.run.notice(this.g,'DETESTA · PHASE 2');
 }
 shriek(){
  const k=DETESTA,g=this.g,p=g.p;
  // Distribute the displacement across the sound wave. No damage, stun
  // or persistent recoil; respect the room edges and the sloped floor.
  if(this.age>=9&&this.age<25&&!this.protected&&!this.wrapped&&p.down<=this.frame){
   const x=clamp(p.x+this.pushDir*k.push/16,W+36,2*W-29);
   const floor=mineTop(this.run.areaInfo,ruinsLocal(x));
   p.x=x;if(onFloor(p))p.y=floor;
   p.floorY=floor;
  }
  if(this.age>=k.shriek)this.set('stalk');
 }
 walkTo(x){
  const e=this.e,dx=x-e.x,s=clamp(dx,-DETESTA.speed,DETESTA.speed);
  e.x+=s;e.speed=s*HZ;
  e.mine.travel+=Math.abs(s);
  if(s)e.face=Math.sign(s);
 }
 get absent(){return !!this.trap?.hidden}
 get trapReady(){
  return !this.trap&&this.last!=='trap'&&this.frame>=this.nextTrap&&
   !this.run.mineEnemies.some(e=>e.brood&&e.hp>0);
 }
 get ready(){
  return this.canAfflict()&&!spiderPaired(this.g)&&this.g.p.down<=this.frame&&this.frame>=this.safeUntil;
 }
 get distance(){return Math.abs(this.g.p.x-this.e.x)}
 // Measure near decisions from the front of the body. Centre-to-centre,
 // even the closest legal stand would be outside the 220 px band.
 get gap(){return Math.max(0,this.distance-DETESTA.radius)}
 chooseAttack(above=false){
  const gap=this.gap;
  if(!above&&this.wrapped)return gap<=200?'pincers':this.venomReady?'bite':null;
  // Double the probability of the venom family, not just its weights.
  // The ordinary near and medium pools allocate 40% and 25% respectively.
  const bias=!above&&gap<=450&&this.venomReady&&['fire','ice'].includes(this.g.currentGem());
  if(bias&&Math.random()<(gap<=220?.8:.5)){
   const id=Math.random()<.6?'bite':'grab';
   return this.previous===id&&this.last===id?(id==='bite'?'grab':'bite'):id;
  }
  if(!above&&this.trapReady&&Math.random()<DETESTA.trap.chance)return 'trap';
  const options=above?[['slash',55],['web',45]]:
   gap<=220?[['pincers',40],['grab',20],['acid',20],['bite',20]]:
   gap<=450?[['slash',35],['bite',25],['web',25],['acid',15]]:
   [['web',40],['climb',20],[null,40]];
  const choices=options.filter(([id])=>{
   if((id==='bite'||id==='grab')&&(bias||!this.venomReady))return false;
   if(id==='acid'&&this.distance>DETESTA.acid.nozzle+DETESTA.acid.length)return false;
   if(id==='pincers'&&this.distance>DETESTA.pincers.step+DETESTA.pincers.reach)return false;
   return !id||this.last!==id||this.previous!==id;
  });
  if(!choices.length)return null;
  let roll=Math.random()*choices.reduce((n,[,weight])=>n+weight,0);
  for(const [id,weight] of choices)if((roll-=weight)<0)return id;
 }
 attack(id,above=false){
  if(!id||this.trap||this.paired||!this.ready||this.last===id&&this.previous===id)return false;
  if(above&&id!=='slash'&&id!=='web')return false;
  if(id==='trap'){
   if(!this.trapReady||this.state!=='stalk')return false;
   this.nextTrap=this.frame+DETESTA.trap.cooldown;
   this.trap=new DetestaTrap(this);
   this.run.mineEnemies=this.run.mineEnemies.filter(v=>!v.brood||v.hp>0);
  }
  if(id==='bite'||id==='grab'){
   if(!this.venomReady)return false;
   this.nextVenom=this.frame+DETESTA.venom.cooldown;
   if(id==='bite')this.g.sound?.('detestaHiss');
  }
  const e=this.e,dir=Math.sign(this.g.p.x-e.x)||e.face;
  this.previous=this.last;this.last=id;
  if(!above)e.face=dir;
  this.action=e.mine.attack={id,dir,above,start:this.frame,origin:e.x,unblockable:id==='web'||id==='acid'||id==='grab'};
  this.set(id);
  return true;
 }
 finish(){
  this.recovery=this.action;
  this.action=this.e.mine.attack=null;
  this.set('open');
  this.checkPhase();
 }
 recover(){
  const e=this.e,p=this.g.p,k=DETESTA;
  // Ease out of a lunge, leaving room for a standing sword counter.
  if(this.distance<k.body){
   const dir=this.recovery.escapeSide??(Math.sign(p.x-e.x)||this.recovery.dir);
   e.x=clamp(e.x-dir*Math.min(10,k.body-(p.x-e.x)*dir),W+k.margin,2*W-k.margin);
   this.ground();
  }
  if(this.age>=k[this.recovery.id].opening){
   this.separate();
   this.set('stalk');this.nextDecision=this.frame+k.stalkAfter;
   this.checkPhase();
  }
 }
 hitHero(name,fraction,force,flags={}){
  const g=this.g,p=g.p;
  if(!this.canAfflict())return false;
  g.applyDamage('hero',p.max*fraction,force,this.action.dir,name,0,'normal',0,{owner:this.e,...flags});
  return p.hurtAt===this.frame;
 }
 get paired(){return !!this.grip}
 get venomReady(){
  return this.frame>=this.nextVenom&&detestaPairReady(this.g.currentGem());
 }
 // The paired artwork is measured in 680x600 atlas cells. These tracks
 // follow Reina's pelvis, including the swing around her captured ankles.
 pairCel(){
  const a=this.action,k=DETESTA[a.id],bite=a.id==='bite';
  if(this.age<k.hold)return [bite?'pin':'lift',Math.floor(this.age*12/k.hold)];
  return [bite?'bite':'stab',Math.min(11,Math.floor((this.age-k.hold)/k.ticks))];
 }
 placeCaptive(){
  const [key,i]=this.pairCel(),m=detestaArt.manifest??DETESTA_LOCAL;
  const move=m.moves[key],scale=m.drawHeight/m.idleHeight;
  const [x,height]=DETESTA_TRACK[key]?.[i]??[move.reinaX,0];
  const p=this.g.p,e=this.e;
  p.face=-e.face;
  p.x=e.x+e.face*(x-m.centerX)*scale;
  p.floorY=mineTop(this.run.areaInfo,ruinsLocal(p.x));
  p.y=p.floorY+height*scale;p.speed=p.recoil=p.vy=0;
 }
 capture(){
  const g=this.g,p=g.p,e=this.e,a=this.action,bite=a.id==='bite';
  const form=g.currentGem();
  a.caught=true;this.grip={form,images:detestaArt.pairs?.[form]};
  this.wrap=this.breakout=this.shove=null;
  this.stopHero();
  this.set(bite?'pin':'lift');
  const [x]=DETESTA_TRACK[this.state][0];
  const m=detestaArt.manifest??DETESTA_LOCAL;
  e.x=clamp(p.x-a.dir*(x-m.centerX)*m.drawHeight/m.idleHeight,W+DETESTA.margin,2*W-DETESTA.margin);
  this.ground();this.placeCaptive();
  if(bite){p.fallAt=this.frame;p.fallDir=a.dir;p.down=this.frame+DETESTA.bite.hold;}
  g.sound?.('guardThud');
 }
 rush(){
  const g=this.g,p=g.p,e=this.e,a=this.action,k=DETESTA[a.id];
  const t=this.age-k.tell;
  if(t<0)return;
  if(!this.ready){this.finish();return;}
  const bite=a.id==='bite';
  // One swept contact, in the original direction. A dodge through the
  // leading edge cannot be caught again on the way out.
  const next=a.origin+a.dir*k.travel*(t+1)/k.frames;
  e.x=clamp(next,W+DETESTA.margin,2*W-DETESTA.margin);
  this.ground();
  const dx=(p.x-e.x)*a.dir;
  // At a room edge the rear legs stop the body first. Check the near
  // side of Reina's hurtbox there, keeping the established wall margin.
  const reach=k.reach+(next===e.x?0:34);
  if(dx>=0&&dx<=reach&&!a.missed){
   a.missed=true;
   const dodge=p.move?.id==='dodge'||p.move?.id==='evade';
   const low=bite?p.y<e.y+128&&p.y>e.y-112:onFloor(p)&&!p.leap&&p.vy<=0;
   if(!dodge&&low&&detestaPairReady(g.currentGem())){
    if(bite){
     const guarded=guarding(g)&&p.face===-a.dir;
     const hit=this.hitHero('Venom Rush',k.rush,0);
     if(!hit||guarded||!p.hp){this.finish();return;}
    }
    this.capture();return;
   }
  }
  if(t+1>=k.frames)this.finish();
 }
 hold(){
  const a=this.action,k=DETESTA[a.id],p=this.g.p;
  this.placeCaptive();
  if(this.age===k.hold+k.hit*k.ticks){
   this.hitHero(a.id==='bite'?'Venom Bite':'Grab and Stab',k.damage,0,{unblockable:true,execution:a.execution});
   p.recoil=0;
   this.g.sound?.('guardBreak');
   if(p.hp)this.applyVenom();
  }
  if(!p.hp||this.age>=k.hold+12*k.ticks){
   this.grip=null;
   p.y=p.floorY;p.vy=p.speed=p.recoil=0;
   p.fallAt=this.frame-9;p.fallDir=a.dir;
   p.down=this.frame+19;
   this.safeUntil=p.down+30;
   if(!this.e.hp)this.die();
   else this.finish();
  }
 }
 pincers(){
  const e=this.e,p=this.g.p,k=DETESTA.pincers,a=this.action;
  const t=this.age-k.tell,n=Math.max(0,Math.ceil(t/k.interval)),left=n*k.interval-t;
  if(left<5){
   e.x=clamp(e.x+a.dir*k.step/5,W+DETESTA.margin,2*W-DETESTA.margin);
   this.ground();
  }
  if(left!==0)return;
  const dx=(p.x-e.x)*a.dir;
  if(dx>=58&&dx<=k.reach&&p.y<e.y+145&&p.y+155>e.y+37){
   this.hitHero('Claw Pincers',k.damage[n],n===3?440:0,{breakGuard:n===3});
  }
  if(n===3)this.finish();
 }
 slash(){
  const k=DETESTA.slash,a=this.action,e=this.e,p=this.g.p;
  const t=this.age-k.tell;
  if(t<0)return;
  if(t===0){
   a.x=e.x;a.y=e.y;a.angle=this.angle;
   a.dir=Math.sign(p.x-e.x)||a.dir;
   a.mark=a.above?p.x:e.x+clamp(p.x-e.x,-k.range,k.range);
   // The crossed blades, not the centre of the abdomen, land on the mark.
   a.end=clamp(a.mark-a.dir*k.blade,W+DETESTA.margin,2*W-DETESTA.margin);
   a.floor=mineTop(this.run.areaInfo,ruinsLocal(a.end));
  }
  const u=t/k.flight;
  if(a.above){
   // Unroll in the direction of the dive, keeping the face towards the target.
   const flip=e.face!==a.dir;
   this.angle=a.angle*(1-u);
   if(u>=.5&&flip)e.face=a.dir;
  }else e.face=a.dir;
  e.x=a.x+(a.end-a.x)*u;
  e.y=a.y+(a.floor-a.y)*u+(a.above?0:4*k.arc*u*(1-u));
  e.floorY=this.floor;
  if(u<1)return;
  this.ground();
  if(Math.abs(p.x-a.mark)<=k.radius&&p.y<e.y+162&&p.y+155>e.y){
   this.hitHero('Leaping Slash',k.damage,455);
  }
  this.finish();
 }
 web(){
  if(this.age!==DETESTA.web.tell)return;
  const e=this.e,p=this.g.p,k=DETESTA.web,h=DETESTA.height/2;
  // Rotate the spinneret knot with her body on walls and the vault.
  const angle=this.angle,dx=e.face*121,dy=h-145;
  const x=e.x+dx*Math.cos(angle)-dy*Math.sin(angle);
  const y=e.y+h-dx*Math.sin(angle)-dy*Math.cos(angle);
  const aim=Math.atan2(p.y+80-y,p.x-x);
  this.ball={x,y,vx:k.speed*Math.cos(aim),vy:k.speed*Math.sin(aim),at:this.frame};
  if(this.action.above)this.beginDrop();
  else this.finish();
 }
 tickBall(){
  const q=this.ball,p=this.g.p;
  if(!q)return;
  if(q.frozen!=null){
   if(this.frame-q.frozen>=DETESTA.ice.brittle||Math.abs(q.x-p.x)<43&&q.y>p.y-16&&q.y<p.y+170){
    this.breakSilk(q.x,q.y,true);this.ball=null;
   }
   return;
  }
  q.x+=q.vx;q.y+=q.vy;
  if(Math.abs(q.x-p.x)<43&&q.y>p.y-16&&q.y<p.y+170){
   this.ball=null;
   if(this.applyWrap()&&(this.state==='open'||this.state==='stalk'))this.followWrap();
  }else if(q.x<W||q.x>2*W||q.y<mineTop(this.run.areaInfo,ruinsLocal(q.x))||
           q.y>FLOOR||this.frame-q.at>135)this.ball=null;
 }
 followWrap(){
  if(!this.wrapped||!this.ready)return false;
  if(this.attack(this.chooseAttack()))return true;
  // Close on foot when the two venom moves share a running cooldown.
  this.set('stalk');
  this.nextDecision=this.frame;
  return true;
 }
 acid(){
  const k=DETESTA.acid,a=this.action,e=this.e,p=this.g.p;
  const t=this.age-k.tell;
  if(t<0)return;
  if(t===0){
   a.x=e.x+k.nozzle*a.dir;a.y=e.y+129;
   const x=clamp(a.x+(k.length-55)*a.dir,W+12,2*W-12);
   this.pools.push({x,y:mineTop(this.run.areaInfo,ruinsLocal(x)),start:this.frame});
   this.g.sound?.('detestaHiss');
  }
  const dx=(p.x-a.x)*a.dir,u=dx/k.length;
  if(!a.hit&&u>=0&&u<=1&&p.y<a.y-27*u+6&&p.y+155>a.y-135*u-6&&
     p.move?.id!=='dodge'&&p.move?.id!=='evade'&&this.hitHero('Acid Spray',k.damage,0,{unblockable:true})){
   a.hit=true;this.applyCorrosion();p.recoil=0;
   this.shove={dir:a.dir,left:k.pushTime};
  }
  if(t>=k.spray)this.finish();
 }
 tickAcid(){
  const k=DETESTA.acid,p=this.g.p,e=this.e,g=this.g;
  if(this.shove&&this.canAfflict()){
   const x=clamp(p.x+this.shove.dir*k.push/k.pushTime,W+36,2*W-29);
   const floor=mineTop(this.run.areaInfo,ruinsLocal(x));
   if(onFloor(p))p.y=floor;
   p.floorY=floor;p.x=x;
   if(!--this.shove.left)this.shove=null;
  }
  for(const q of this.pools){
   const age=this.frame-q.start;
   if(!age||age%HZ)continue;
   this.g.sound?.('detestaHiss');
   for(const target of [p,e]){
    if(!this.canAfflict()||Math.abs(target.x-q.x)>k.radius||!onFloor(target))continue;
    // Environmental damage has no flinch, guard cost or elemental multiplier.
    const hero=target===p,loss=target.max*k.poolDamage;
    if(hero?g.options.heroHP:g.options.trollHP)continue;
    target.hp=Math.max(0,Math.round((target.hp-loss)*100)/100);
    mineNumber(g,target,loss,hero?'hero':g.enemyKey(e));
    if(!target.hp){
     if(hero){p.defeatAt=this.frame;p.defeatForm=g.currentGem();}
     else this.die();
    }
   }
  }
  this.pools=this.pools.filter(q=>this.frame-q.start<k.poolTime);
 }
 beginExecution(){
  const e=this.e,p=this.g.p;
  const mid=W/2+[-85,85,0][this.executions%3];
  this.gaps=[[52,164],[mid-61,mid+61],[W-164,W-52]];
  const [[a,b],[c,d],[h,i]]=this.gaps;
  this.fan=[[0,a],[b,c],[d,h],[i,W]].map(([l,r])=>({l,r}));
  this.executions++;
  e.face=Math.sign(p.x-e.x)||e.face;
  this.action={id:'execution',dir:e.face};
  this.set('execution');
  this.g.sound?.('guardBreak');
 }
 sweep(){
  const g=this.g,p=g.p,e=this.e,x=ruinsLocal(p.x);
  if(this.age<64)return;
  const sector=this.fan.find(q=>x>q.l&&x<q.r);
  const escaped=!sector||sector.gone||sector.frozen!=null;
  if(escaped||!this.canAfflict()||
     ['dodge','evade'].includes(p.move?.id)||!detestaPairReady(g.currentGem())){
   if(sector?.frozen!=null&&!sector.gone){sector.gone=true;this.breakSilk(p.x,p.y+72,true);}
   this.snares=this.fan.filter(q=>!q.gone).map(q=>({...q,until:this.frame+420}));
   this.endExecution();
   return;
  }
  const form=g.currentGem(),dir=e.face;
  this.grip={form,execution:true,images:detestaArt.pairs?.[form]};
  this.wrap=this.breakout=this.shove=this.ball=null;
  this.stopHero();
  this.pull={x:p.x,y:p.y,from:e.x,to:clamp(p.x-dir*186,W+DETESTA.margin,2*W-DETESTA.margin)};
  this.set('cocoon');
 }
 endExecution(){
  this.nextExecution=this.frame+HZ*Math.max(12,36-6*this.executions);
  // Yield to the open side if the player dodged between us and the wall.
  const p=this.g.p,e=this.e;
  const dir=Math.sign(p.x-e.x)||e.face;
  const target=p.x-dir*DETESTA.body;
  this.action.escapeSide=target<W+DETESTA.margin||target>2*W-DETESTA.margin?-dir:dir;
  this.gaps=null;
  this.finish();
 }
 tickSnares(){
  const p=this.g.p,x=ruinsLocal(p.x);
  this.snares=this.snares.filter(q=>{
   if(q.frozen!=null&&this.frame-q.frozen>=DETESTA.ice.brittle){
    this.breakSilk(W+(q.l+q.r)/2,p.floorY+20,true);return false;
   }
   if(this.frame>=q.until)return false;
   const wall=q.l===0||q.r===W;
   if(x<q.l||x>q.r||(!wall&&!onFloor(p)))return true;
   if(q.frozen!=null){this.breakSilk(p.x,p.y+22,true);return false;}
   return !this.applyWrap();
  });
 }
 cocoon(){
  const g=this.g,p=g.p,e=this.e,a=this.pull,t=this.age;
  const u=Math.min(1,t/48),s=u*u*(3-2*u);
  e.x=a.from+(a.to-a.from)*s;
  this.ground();
  const lift=Math.min(1,t/72),drop=Math.min(1,Math.max(0,(t-228)/24));
  const height=1-drop*drop;
  e.y+=111*Math.sin(Math.max(0,lift-.5)*Math.PI)*height;
  p.x=a.x+(e.x+e.face*186-a.x)*s;
  p.floorY=mineTop(this.run.areaInfo,ruinsLocal(p.x));
  p.y=p.floorY+(a.y-p.floorY)*(1-s)+150*lift*lift*(3-2*lift)*height;
  p.speed=p.recoil=p.vy=0;p.face=-e.face;
  if(t>=84&&t<228&&(t-84)%18===0){
   // Defer lethal damage until the guaranteed finisher.
   const loss=Math.min(.03*p.max,Math.max(0,p.hp-.01));
   if(!g.options.heroHP&&loss>0){
    p.hp=Math.round((p.hp-loss)*10000)/10000;
    mineNumber(g,p,loss,'hero','−'+Number(loss.toFixed(2)));
   }
   g.sound?.('guardThud');
  }
  if(t===252){
   this.action.id='bite';this.action.caught=this.action.execution=true;
   this.set('pin');this.placeCaptive();
   this.nextExecution=this.frame+DETESTA.bite.hold+12*DETESTA.bite.ticks+HZ*Math.max(12,36-6*this.executions);
   this.nextVenom=this.frame+DETESTA.venom.cooldown;
   this.gaps=null;
  }
 }
 stalk(){
  const e=this.e,k=DETESTA,p=this.g.p;
  this.checkPhase();
  if(this.state!=='stalk')return;
  if(this.phase===2&&this.ready&&this.frame>=this.nextExecution&&detestaPairReady(this.g.currentGem())){
   this.beginExecution();return;
  }
  if(this.ready&&this.wrapped&&this.attack(this.chooseAttack()))return;
  if(this.frame>=this.nextDecision){
   this.nextDecision=this.frame+k.decision[this.phase-1];
   // Count the run-up toward the climb interval, even at the far wall.
   const end=e.x>=p.x?2*W-k.margin:W+k.margin;
   const travel=Math.ceil(Math.abs(e.x-end)/k.speed);
   const choice=this.ready?this.chooseAttack():null;
   if(this.ready&&choice!=='trap'&&(this.frame+travel>=this.nextClimb||
      choice==='climb'&&this.frame+travel+k.decision[this.phase-1]>=this.nextClimb)){
    // Use the unobstructed wall. No running through Reina to get there.
    this.side=e.x>=p.x?1:-1;
    this.set('approach');
    return;
   }
   if(choice&&choice!=='climb'&&this.attack(choice))return;
  }
  e.face=Math.sign(p.x-e.x)||e.face;
  if(Math.abs(p.x-e.x)>k.body){
   this.walkTo(clamp(p.x-e.face*k.body,W+k.margin,2*W-k.margin));
  }else e.speed=0;
  this.ground();this.separate();
 }
 approach(){
  const k=DETESTA,e=this.e,p=this.g.p;
  if((p.x-e.x)*this.side>0)this.side*=-1;
  const end=this.side>0?2*W-k.margin:W+k.margin;
  this.walkTo(end);this.ground();this.separate();
  if(e.x!==end)return;
  this.base=this.floor;
  this.nextClimb=this.frame+this.interval;
  this.climbs++;this.set('climb');
 }
 climb(){
  const e=this.e,k=DETESTA,h=k.height/2,u=Math.min(1,this.age/k.wall);
  const turn=Math.min(1,u*2);
  this.angle=-this.side*Math.PI/2*turn;
  e.face=this.side;
  const theta=turn*Math.PI/2;
  const inset=Math.max(k.margin*(1-turn)+h*turn,228*Math.cos(theta)+h*Math.sin(theta));
  e.x=this.side>0?2*W-inset:W+inset;
  e.floorY=this.floor;
  // During the quarter-turn the rear feet must clear the floor.
  const rise=FLOOR-this.base-h-W*.215;
  e.y=this.base+rise*(1-(1-u)**3)+24*Math.sin(turn*Math.PI);
  if(this.age>=k.wall)this.set('cling');
 }
 cross(){
  const k=DETESTA,e=this.e;
  const u=Math.min(1,this.age/k.corner);
  this.angle=-this.side*Math.PI/2*(1+u);
  // Turning around the corner carries the contact point onto the vault.
  const x=this.side>0?2*W-k.margin:W+k.margin;
  const y=FLOOR-this.vault(x)-k.height;
  const arc=Math.sin(u*Math.PI);
  e.x=this.origin+(x-this.origin)*u-this.side*65*arc;
  e.y=this.base+(y-this.base)*u-55*arc;
  e.floorY=this.floor;
  if(u===1){
   this.destination=this.side>0?W+k.margin:2*W-k.margin;
   this.set('ceiling');
  }
 }
 ceiling(){
  const e=this.e;
  // Stop early if the normal landing would overlap Reina. This keeps
  // the warning and shadow over the actual landing site.
  const p=this.g.p,k=DETESTA;
  if(Math.abs(this.destination-p.x)<k.body){
   this.destination=clamp(p.x+this.side*k.body,W+k.margin,2*W-k.margin);
   if((this.destination-e.x)*this.side>0)this.destination=e.x;
  }
  const dist=Math.min(k.speed,Math.abs(this.destination-e.x));
  e.x-=this.side*dist;e.mine.travel+=dist;e.speed=-this.side*dist*HZ;
  e.y=FLOOR-this.vault(e.x)-DETESTA.height;e.floorY=this.floor;
  if((this.age>=k.cling||e.x===this.destination)&&this.ready&&this.attack(this.chooseAttack(true),true))return;
  if(e.x===this.destination)this.set('warning');
 }
 beginDrop(){
  this.base=this.e.y;this.origin=this.e.x;this.turn=this.angle;
  const p=this.g.p,k=DETESTA;
  // Clear Reina on the descent, not with an instantaneous push at landing.
  this.landing=this.origin;
  if(Math.abs(p.x-this.origin)<k.body){
   const safe=[p.x-k.body,p.x+k.body].filter(x=>x>=W+k.margin&&x<=2*W-k.margin);
   this.landing=safe.sort((a,b)=>Math.abs(a-this.origin)-Math.abs(b-this.origin))[0];
  }
  this.set('drop');
 }
 drop(){
  const e=this.e,k=DETESTA;
  const u=Math.min(1,this.age/(k.drop*k.land/12));
  this.angle=this.turn*(1-u);
  e.x=this.origin+(this.landing-this.origin)*u*u*(3-2*u);
  e.floorY=this.floor;e.y=this.base+(this.floor-this.base)*u*u;
  if(u===1){this.ground();this.separate();}
  if(this.age>=k.drop){
   if(this.action?.id==='web'){
    e.face=Math.sign(this.g.p.x-e.x)||this.action.dir;
    this.finish();
    if(this.state==='open')this.followWrap();
    return;
   }
   this.nextDecision=this.frame+k.decision[this.phase-1];
   this.set('stalk');this.checkPhase();
  }
 }
 die(){
  if(this.state==='defeat'||this.paired)return;
  this.base=this.e.y;this.turn=this.angle;
  this.action=this.e.mine.attack=this.ball=this.shove=null;this.pools=[];
  this.trap=null;this.snares=[];this.gaps=null;
  if(this.g.p.mineWeb?.source?.brood)silkBreak(this.g,'escape');
  this.run.weaverShots=this.run.weaverShots.filter(q=>!q.source?.brood);
  for(const e of this.run.mineEnemies){
   if(!e.brood||!e.weaver||!e.hp)continue;
   if(e.weaver.pair)weaverReleasePair(this.g,this.run,e,true);
   e.scatter=this.frame;e.face=e.x<W*1.5?-1:1;e.hp=0;e.mine.attack=null;
  }
  this.e.defeatAt=this.frame;
  this.set('defeat');
 }
 tick(){
  const e=this.e,k=DETESTA;
  if(!e.hp&&!this.paired){
   this.die();
   const u=Math.min(1,this.age/20);
   this.angle=this.turn*(1-u);
   e.y=this.base+(this.floor-this.base)*u*u;
   return;
  }
  const p=this.g.p;
  if(p.down>this.frame&&!this.paired)this.safeUntil=Math.max(this.safeUntil,p.down+30);
  if(this.g.options.ai==='idle'){
   // A paused encounter must not skip a takeoff, release or contact frame.
   this.start++;this.nextDecision++;this.nextClimb++;
   if(this.trap)this.trap.pause();
   if(this.nextExecution>0)this.nextExecution++;
   for(const q of this.snares){q.until++;if(q.frozen!=null)q.frozen++;}
   if(this.ball?.frozen!=null)this.ball.frozen++;
   if(this.state==='execution')for(const q of this.fan)if(q.frozen!=null)q.frozen++;
   if(this.nextTrap>=this.frame)this.nextTrap++;
   if(this.nextVenom>=this.frame)this.nextVenom++;
   if(this.ball)this.ball.at++;
   for(const q of this.pools)q.start++;
   e.speed=0;return;
  }
  if(!this.grip?.execution){this.silkAttacks();this.tickAcid();this.tickBall();this.tickSnares();}
  switch(this.state){
   case 'knockdown':this.fallFromSilk();break;
   case 'flail':
    if(this.age>=k.ice.flail){
     this.separate();this.set('stalk');this.nextDecision=this.frame+k.stalkAfter;this.checkPhase();
    }
    break;
   case 'execution':this.sweep();break;
   case 'cocoon':this.cocoon();break;
   case 'trap':this.trap.tick();break;
   case 'bite':case 'grab':this.rush();break;
   case 'pin':case 'lift':this.hold();break;
   case 'pincers':this.pincers();break;
   case 'slash':this.slash();break;
   case 'web':this.web();break;
   case 'acid':this.acid();break;
   case 'open':this.recover();break;
   case 'stalk':this.stalk();break;
   case 'shriek':this.shriek();break;
   case 'approach':this.approach();break;
   case 'climb':this.climb();break;
   case 'cling':
    if(this.age>=k.cling&&this.climbs%2===0&&this.ready&&this.attack(this.chooseAttack(true),true))break;
    if(this.age>=k.cling){this.origin=e.x;this.base=e.y;this.set('corner');}
    break;
   case 'corner':this.cross();break;
   case 'ceiling':this.ceiling();break;
   case 'warning':if(this.age>=k.warning)this.beginDrop();break;
   case 'drop':this.drop();break;
  }
 }
 pose(){
  const k=DETESTA,e=this.e,age=this.age;
  if(this.state==='knockdown')return ['knockdown',age/k.ice.fall];
  if(this.state==='flail')return ['flail',age/24];
  if(this.state==='execution')return age<40?['defeat',4*Math.sin(Math.PI*age/40)/24]:['web',(age-40)/24];
  if(this.state==='cocoon'){
   if(age<48)return ['weave',age/48];
   if(age<84)return ['leap',(age-48)/36];
   if(age<228)return ['snap'+(1+Math.floor((age-84)/18)%4),((age-84+8)%18)/18];
   return ['drop',(age-228)/24];
  }
  if(this.state==='open'&&this.recovery.id==='execution')return ['dazed',age/30];
  if(this.trap)return this.trap.pose();
  if(this.paired){
   const [key,i]=this.pairCel();return [key,i/12];
  }
  if(this.state==='bite'||this.state==='grab'){
   const spec=k[this.state],t=age-spec.tell;
   return [this.state==='bite'?'rush':'lunge',(t<0?5*age/spec.tell:5+4*t/spec.frames)/12];
  }
  if(this.state==='pincers'){
   const t=age-k.pincers.tell,i=Math.max(0,Math.floor((t+9)/k.pincers.interval));
   const local=t-i*k.pincers.interval;
   return ['snap'+(i+1),(local<0?5+5*local/(i?9:k.pincers.tell):5+local)/12];
  }
  if(this.state==='slash')return age<k.slash.tell?['crouch',age/k.slash.tell]:
   [this.action.above?'dive':'leap',(age-k.slash.tell)/k.slash.flight];
  if(this.state==='web')return ['web',age/k.web.tell*.5];
  if(this.state==='acid')return ['acid',age<k.acid.tell?age/k.acid.tell*5/12:
   (5+4*(age-k.acid.tell)/k.acid.spray)/12];
  if(this.state==='open'&&this.hitAt<=this.start&&!(this.recovery.above&&this.recovery.id==='web')){
   if(this.recovery.id==='bite'||this.recovery.id==='grab'){
    if(!this.recovery.caught&&age<9)return [this.recovery.id==='bite'?'rush':'lunge',(9+age/3)/12];
    return ['idle',age/72];
   }
   const [key,first,ticks]={pincers:['snap4',5,14],slash:['cross',0,24],
    web:['web',6,12],acid:['acid',9,9]}[this.recovery.id];
   if(age<ticks)return [key,(first+(12-first)*age/ticks)/12];
  }
  if(this.state==='defeat')return ['defeat',age/k.defeat];
  // The opening cry of the defeat sheet returns to idle before the buckle.
  if(this.state==='shriek')return ['defeat',4*Math.sin(Math.PI*Math.min(1,age/k.shriek))/24];
  if(this.state==='drop')return ['drop',age/k.drop];
  if(this.state==='climb')return ['climb',age/k.wall];
  if(this.state==='cling'||this.state==='corner')return ['climb',.026*Math.abs(Math.sin(this.frame/15))];
  if(this.state==='warning'||this.state==='ceiling')return ['ceiling',e.mine.travel/63];
  if(this.frame-this.hitAt<k.hit)return ['hit',(this.frame-this.hitAt)/k.hit];
  if(e.speed)return ['stalk',e.mine.travel/63];
  return ['idle',this.frame/72];
 }
}

// Only the Mines route needs these large sheets. Preload in the Bone Pits
// and await the same promise when booting directly at checkpoint six.
const detestaArt={};
const DETESTA_SHEETS=['knockdown','flail','idle','stalk','climb','ceiling','drop','hit','defeat',
 'snap1','snap2','snap3','snap4','crouch','leap','dive','cross','web','acid','rush','lunge',
 'weave','ascend','powerSlash','dazed'];
const DETESTA_EFFECTS={
 eggSac:{cell:[152,162],pivot:[76,79]},
 ...Object.fromEntries(['still','vibrating','burning','frozen','shattering'].map(id=>
  ['strand-'+id,{cell:[336,96],pivot:[8,48]}])),
 silkBall:{cell:[112,112],pivot:[56,56]},
 acidCone:{cell:[328,186],pivot:[12,18]},
 acidPool:{cell:[244,96],pivot:[122,72]}
};
// Pixels in the right-facing cell, then height above the floor. The
// stationary bite uses the manifest's reinaX throughout.
const DETESTA_TRACK={
 pin:[[574,0],[559,15],[546,26],[535,30],[526,26],[520,15],[517,0],[517,0],[517,0],[517,0],[517,0],[517,0]],
 lift:[[603,20],[583,47],[552,76],[521,97],[495,108],[475,115],[471,122],[478,125],[501,123],[529,131],[542,127],[537,123]],
 stab:[[537,123],[532,114],[537,115],[548,126],[553,135],[545,130],[529,117],[521,113],[515,83],[529,67],[529,17],[529,0]]
};
const DETESTA_PAIRS={pin:517,bite:517,lift:537,stab:537};
const DETESTA_LOCAL={
 cell:[680,600],centerX:340,baseline:576,idleHeight:432,drawHeight:332,
 projectiles:Object.fromEntries(Object.entries(DETESTA_EFFECTS).map(([key,v])=>
  [key,{...v,file:key+'.png',cols:6,frames:12}])),
 moves:Object.fromEntries([...DETESTA_SHEETS,...Object.keys(DETESTA_PAIRS)].map(key=>{
  const reinaX=DETESTA_PAIRS[key];
  return [key,{file:key+(reinaX?'-{form}':'')+'.png',paired:!!reinaX,reinaX,cols:6,
    frames:key==='defeat'?24:12,loop:['flail','idle','stalk','climb','ceiling','ascend','dazed'].includes(key)}];
 }))
};
function detestaPairReady(form){
 return typeof Image==='undefined'||detestaArt.pairs?.[form]?.ready===true;
}
async function loadDetestaArt(form='normal'){
 if(typeof Image==='undefined')return;
 const dir='assets/detesta/',a=detestaArt;
 const image=file=>new Promise((resolve,reject)=>{
  const im=new Image();
  im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing Detesta '+file));
  im.src=dir+file;
 });
 await (a.ready??=(async()=>{
  const local=typeof location!=='undefined'&&location.protocol==='file:';
  const m=local?DETESTA_LOCAL:await fetch(dir+'manifest.json').then(r=>{
   if(!r.ok)throw Error('Missing Detesta manifest');
   return r.json();
  });
  const images={};
  await Promise.all([...DETESTA_SHEETS,...Object.keys(DETESTA_EFFECTS)].map(async key=>{
   images[key]=await image((m.moves[key]??m.projectiles[key]).file);
  }));
  MINE_MANIFESTS.detesta=m;
  a.manifest=m;a.images=images;a.pairs={};
 })());
 // Preload just Normal and the equipped form. A capture keeps its own
 // original outfit until release, even if venom cancels the active stone.
 for(const type of new Set(['normal',form])){
  if(type!=='normal'){
   for(const old of Object.keys(a.pairs))if(old!=='normal'&&old!==type)delete a.pairs[old];
  }
  const pair=a.pairs[type]??={};
  await (pair.load??=Promise.all(Object.keys(DETESTA_PAIRS).map(async key=>{
   pair[key]=await image(a.manifest.moves[key].file.replace('{form}',type));
  })).then(()=>{pair.ready=true;}));
 }
}

function paintDetestaEffect(c,key,x,y,dir,frame){
 const fx=detestaArt.manifest.projectiles[key],[w,h]=fx.cell,i=Math.floor(frame)%fx.frames;
 c.save();c.translate(x,FLOOR-y);c.scale(dir,1);
 c.drawImage(detestaArt.images[key],i%fx.cols*w,Math.floor(i/fx.cols)*h,w,h,-fx.pivot[0],-fx.pivot[1],w,h);
 c.restore();
}

// The room still needs its silk and sacs while the boss is offscreen.
function paintDetestaTrap(c,g,d){
 const m=detestaArt.manifest;
 if(!m||d.done)return;
 paintExecutionWebs(c,d);
 if(d.pulse&&d.frame-d.pulse.at<30){
  const {at,form,x,y,r}=d.pulse,u=(d.frame-at)/30;
  c.save();c.globalAlpha=1-u;
  c.strokeStyle=form==='ice'?'#acf6ff':'#ffb753';c.lineWidth=5;
  c.beginPath();c.arc(ruinsLocal(x),FLOOR-y,r*(1-(1-u)**3),0,Math.PI*2);c.stroke();c.restore();
 }
 const q=d.trap,k=DETESTA.trap,age=q?.age;
 for(let i=0;i<DETESTA_SACS.length;i++){
  const x=DETESTA_SACS[i],y=i===0||i===3?143:124;
  const opened=q?.wave[q.order.indexOf(i)];
  const t=opened?g.frame-opened.mine.born:-1;
  const crumble=d.state==='defeat'?Math.min(1,d.age/42):0;
  c.save();c.globalAlpha=(1-crumble)*clamp(1-(t-18)/32,0,1);
  c.translate(x,y+crumble*crumble*106);
  const tremble=d.state==='execution'?9:q?.stage==='ascend'?4:1;
  c.rotate(.035*tremble*Math.sin(g.frame*.083+i*2));
  for(const sign of [-1,1])stroke(c,0,-26,sign*41,-150,'#e6d5f792',1.3);
  const sc=i===0||i===3?.66:.53;
  c.scale(sc,sc);
  paintDetestaEffect(c,'eggSac',0,FLOOR,1,Math.min(11,Math.max(0,t)*.82));
  c.restore();
 }
 if(!q)return;
 if(q.stage==='ascend'){
  const x=ruinsLocal(q.e.x),y=FLOOR-q.e.y;
  for(let j=-2;j<=2;j++)stroke(c,x+j*63,0,x+j*16,y-212,'#e8e1ffbb',1.7);
 }
 const fall=q.stage==='return'?clamp(age/k.fall,0,1):0;
 for(let j=0;j<q.lines.length;j++){
  const l=q.lines[j],mode=l.mode;
  const emerge=q.stage==='weave'?clamp((age-15-j*4)/13,0,1):1;
  if(!emerge)continue;
  const event=g.frame-l.at,burn=mode==='burning',broken=mode==='shattering',alarm=mode==='vibrating';
  if((burn||broken)&&event>=24)continue;
  const key='strand-'+mode,s=m.projectiles[key],[w,h]=s.cell;
  const i=Math.floor(burn||broken?event/2:alarm?event/2%12:(g.frame/4+3*j)%12);
  const x=ruinsLocal(l.x),Y=FLOOR-l.y;
  const a=ruinsLocal(q.e.x)+q.e.face*119,b=FLOOR-q.e.y-145;
  const X1=a+(x-a)*emerge,Y1=b+(Y-b)*emerge;
  const L=Math.hypot(l.dx,l.dy)*emerge;
  c.save();
  c.globalAlpha=(1-fall)*(burn||broken?1-event/24:alarm?1:.83);
  c.translate(X1,Y1+fall*fall*355);c.rotate(Math.atan2(-l.dy,l.dx)+fall*(j%2?1:-1)*.21);
  c.scale(L/320,1);
  c.drawImage(detestaArt.images[key],i%6*w,Math.floor(i/6)*h,w,h,-s.pivot[0],-s.pivot[1],w,h);
  c.restore();
  if(!fall&&emerge<1)mineGlow(c,X1,Y1,21,'210,208,255',.86);
 }
 if(q.touched&&(q.stage==='signal'||q.stage==='return'&&age<10)){
  const a=q.mark,l=q.touched,x=ruinsLocal(a.x),y=FLOOR-a.y;
  const u=q.stage==='return'?1:age/k.warning;
  const t=a.from+(a.to-a.from)*u;
  const tx=ruinsLocal(l.x+l.dx*t),ty=FLOOR-l.y-l.dy*t;
  c.save();c.globalAlpha=q.stage==='return'?1-age/10:1;
  stroke(c,x,y,tx,ty,'#ff466e99',6);
  stroke(c,x,y,tx,ty,'#fff4e1',1.6);
  mineGlow(c,tx,ty,43,'255,90,144',.95);
  mineGlow(c,x,y,44+16*Math.sin(age*.62),'255,66,118',.86);
  if(q.impact){
   // The plucked thread stays attached even if Reina lands before the slash.
   const px=ruinsLocal(q.impact.x),py=FLOOR-q.impact.y;
   for(const sign of [-1,1]){
    stroke(c,x-53*sign,y-62,px+39*sign,py+46,'#fd3c68bf',10);
    stroke(c,x-53*sign,y-62,px+39*sign,py+46,'#fff9ca',3);
   }
  }
  const r=q.stage==='return'?78:30-18*u;
  for(const sign of [-1,1]){
   stroke(c,x-r,y-r*sign,x+r,y+r*sign,'#fd3c68',9);
   stroke(c,x-r,y-r*sign,x+r,y+r*sign,'#fff8c9',2.6);
  }
  c.restore();
 }
}
function paintExecutionWebs(c,d){
 const t=d.age;
 c.save();
 if(d.state==='execution'){
  c.fillStyle='#10091fa6';c.fillRect(0,0,W,H);
  for(const [l,r] of d.gaps){
   const glow=c.createLinearGradient(0,160,0,520);
   glow.addColorStop(0,'#5bffd900');glow.addColorStop(1,'#5bffd978');
   c.fillStyle=glow;c.fillRect(l,160,r-l,350);
   stroke(c,l,505,r,505,'#adffef',4);
   stroke(c,(l+r)/2-10,467,(l+r)/2,477,'#adffef',3);
   stroke(c,(l+r)/2,477,(l+r)/2+10,467,'#adffef',3);
  }
  if(t>=40){
   const u=(t-39)/24,x=ruinsLocal(d.e.x)+d.e.face*106;
   for(let j=0;j<W;j+=9){
    const sector=d.fan.find(q=>j>=q.l&&j<q.r);
    if(!sector||sector.gone)continue;
    const y=480-450*((j*37)%89)/89;
    stroke(c,x,337,x+(j-x)*u,337+(y-337)*u,sector.frozen!=null?'#a4faff':'#dfecffb8',sector.frozen!=null?3:1.8);
   }
  }
 }
 for(const q of d.snares){
  c.globalAlpha=clamp((q.until-d.frame)/35,0,1);
  if(q.frozen!=null){c.shadowColor='#50deff';c.shadowBlur=7;}
  for(let i=0;i<13;i++){
   const y=x=>FLOOR-mineTop(d.run.areaInfo,x);
   const h=i*1.8;
   stroke(c,q.l,y(q.l)-h,q.r,y(q.r)-22+h,q.frozen!=null?'#e4ffff':'#ebf3ffbb',q.frozen!=null?2.6:1.3);
   if(!q.l||q.r===W){
    const x=q.l?W:0,dir=x?-1:1;
    stroke(c,x+dir*h,0,x+dir*(40-h),510,q.frozen!=null?'#e4ffff':'#e4e8ffc7',q.frozen!=null?3:1.6);
   }
  }
 }
 c.restore();
}
function paintCocoon(c,d,offset){
 const p=d.g.p,t=d.age,x=p.x-offset,y=FLOOR-p.y;
 const strike=t>=84&&t<228?(t-84)%18:18;
 const u=clamp(t/42,0,1)*clamp((252-t)/10,0,1);
 c.save();c.translate(x,y-83);
 if(t<229)for(let i=-2;i<=2;i++)stroke(c,i*8,-630,i*4,-70,'#eff6ffca',2);
 c.rotate(Math.sin(t*.14)*.055+d.e.face*.15*Math.max(0,1-strike/8));
 const asset=art[d.grip.form]?.['stage23_bound_'+Math.floor(t/4)%12];
 if(asset)sprite(c,asset,0,83,p.face<0,0,strike<3);
 const silk=c.createLinearGradient(-53,0,53,0);
 for(const [stop,color] of [[0,'#474567'],[.23,'#a9bbd7'],[.46,'#fafaff'],[.76,'#bdcde6'],[1,'#53516e']])silk.addColorStop(stop,color);
 c.save();c.beginPath();c.ellipse(0,0,54,101,0,0,Math.PI*2);c.clip();
 c.globalAlpha=u*.91;c.fillStyle=silk;c.fillRect(-55,100-205*u,110,205);
 for(let i=0;i<60*u;i++){
  const h=102-i*3.5;
  c.beginPath();c.moveTo(-59,h);c.quadraticCurveTo(0,h+21,59,h+Math.sin(i*5)*42);
  c.strokeStyle=i%3?'#ffffffcd':'#696b99aa';c.lineWidth=i%4?1.4:3;c.stroke();
 }
 c.restore();
 if(strike<12){
  const dir=Math.floor((t-84)/18)%2?1:-1;
  c.globalAlpha=1-strike/12;
  for(let i=-1;i<=1;i++){
   const h=i*21+strike*3-14;
   for(const [w,color] of [[9,'#e02d68'],[3,'#fff8ed']])
    stroke(c,-80,h-dir*56,80,h+dir*56,color,w);
  }
 }
 c.restore();
}
function detestaTrapHint(d){
 if(d?.pulse&&d.frame-d.pulse.at<42)return d.pulse.form==='ice'?'ICE   ·   Brittle silk shatters on contact':'FIRE   ·   Silk burns away';
 if(d?.state==='knockdown')return 'ICE STRIKE   ·   Detesta lost her grip';
 if(d?.state==='flail')return 'DETESTA DOWN   ·   Strike before she recovers';
 if(d?.state==='execution')return 'COCOON EXECUTION   ·   Reach a glowing gap or dodge the sweep';
 if(d?.state==='cocoon')return d.age<84?'COCOONED':d.age<228?'CLAW BARRAGE   ·   '+(1+Math.floor((d.age-84)/18))+' / 8':'VENOM BITE';
 if(d?.state==='pin')return 'VENOM BITE';
 if(d?.state==='open'&&d.recovery.id==='execution')return 'DETESTA WINDED   ·   Watch the webs underfoot';
 const q=d?.trap;
 if(!q)return;
 switch(q.stage){
  case 'weave':case 'ascend':return 'WEB TRAP  ·  Stay below the strands. Your shots pass through.';
  case 'wave':return 'WEB TRAP  ·  '+q.remaining+' remaining  ·  Clear the wave without touching the silk';
  case 'signal':return 'STRAND TRIGGERED  ·  POWER SLASH';
  case 'return':return q.touched?'POWER SLASH':'SILK CLEARED  ·  Detesta is falling';
  case 'dazed':return 'DETESTA DAZED  ·  Strike now';
 }
}

function paintDetesta(c,g,offset,e){
 const d=e.detesta,k=DETESTA,m=detestaArt.manifest;
 if(!m||d.done)return;
 const [key,progress]=d.pose(),move=m.moves[key];
 const im=move.paired?d.grip.images[key]:detestaArt.images[key];
 const [w,h]=m.cell,scale=m.drawHeight/m.idleHeight;
 const x=e.x-offset,y=FLOOR-e.y-k.height/2,ground=FLOOR-e.floorY;
 const fade=d.state==='defeat'?clamp(1-d.age/k.defeat,0,1):1;
 const warning=d.state==='warning'?d.age/k.warning:d.state==='drop'?1:0;
 const shade=clamp(1-(e.y-e.floorY)/190,0,1);
 ellipse(c,x,ground,70+75*Math.max(warning,shade),7,'rgba(13,5,22,'+(.24+.36*Math.max(shade,warning))*fade+')');
 for(const q of d.pools)paintDetestaEffect(c,'acidPool',q.x-offset,q.y,1,(g.frame-q.start)/3);
 if(d.state==='slash'){
  const mark=d.action.mark??e.x+clamp(g.p.x-e.x,-k.slash.range,k.slash.range);
  const X=mark-offset,Y=FLOOR-mineTop(d.run.areaInfo,ruinsLocal(mark));
  const u=clamp(d.age/(k.slash.tell+k.slash.flight),0,1);
  ellipse(c,X,Y,34+74*u,5+7*u,'rgba(14,2,18,'+(.35+.54*u)+')');
  for(const sign of [-1,1])stroke(c,X-37,Y-7-sign*6,X+37,Y-7+sign*6,'#ffadb3',2);
 }
 if(['climb','cling','corner','ceiling','warning'].includes(d.state)||
    d.action?.above&&(d.state==='web'||d.state==='slash'&&d.age<k.slash.tell)){
  // Threads and grit trace the point of attachment, falling in world space.
  const ax=x-k.height/2*Math.sin(d.angle),ay=y+k.height/2*Math.cos(d.angle);
  for(let i=0;i<12;i++){
   const t=(g.frame+13*i)%55/55,dx=(mineRand(i+3)-.5)*140;
   const X=ax+dx*Math.cos(d.angle)+9*Math.sin(t*4+i);
   const Y=ay+dx*Math.sin(d.angle)+t*t*214;
   if(Y>ground)continue;
   if(i%3===0)stroke(c,X,Y,X+4,Y+22,'rgba(231,229,255,'+(.7*(1-t))+')',1.4);
   else ellipse(c,X,Y,2,2,'rgba(235,207,166,'+(1-t)+')');
  }
 }
 c.save();c.translate(x,y);c.rotate(d.angle);c.scale(e.face,1);c.translate(0,k.height/2);
 c.scale(scale,scale);
 if(d.frame-d.hitAt<5)c.filter='brightness(1.65)';
 const frame=progress*move.frames,i=Math.floor(frame);
 function draw(index,alpha){
  const n=move.loop?index%move.frames:Math.min(index,move.frames-1);
  c.globalAlpha=alpha;
  c.drawImage(im,n%move.cols*w,Math.floor(n/move.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 }
 const blend=move.loop?clamp((frame-i-.72)/.28,0,1):0;
 draw(i,1-blend);
 if(blend)draw(i+1,blend);
 c.restore();
 if(d.ball?.frozen!=null){
  const bx=d.ball.x-offset,by=FLOOR-d.ball.y;
  mineGlow(c,bx,by,56,'109,234,255',.95);
  ellipse(c,bx,by,27,27,'#beffffc9');
 }
 if(d.ball)paintDetestaEffect(c,'silkBall',d.ball.x-offset,d.ball.y,1,g.frame-d.ball.at);
 if(d.state==='acid'&&d.action.x!==undefined){
  const a=d.action;
  paintDetestaEffect(c,'acidCone',a.x-offset,a.y,a.dir,d.age-k.acid.tell);
 }
 if(key==='cross'&&d.age<10){
  const X=d.recovery.mark-offset,Y=ground-89;
  c.save();c.globalAlpha=1-d.age/10;
  for(const sign of [-1,1]){
   stroke(c,X-71,Y-71*sign,X+71,Y+71*sign,'#ed2b6b9c',11);
   stroke(c,X-71,Y-71*sign,X+71,Y+71*sign,'#fff1be',3);
  }
  c.restore();
 }
 if(d.trap?.stage==='dazed'){
  for(let j=0;j<4;j++){
   const t=g.frame*.11+j*Math.PI*.5;
   const ax=x+e.face*115+Math.cos(t)*59,ay=y-97+Math.sin(t)*12;
   mineGlow(c,ax,ay,14,'255,221,118',.87);
   stroke(c,ax-5,ay,ax+5,ay,'#fff1a8',2);
   stroke(c,ax,ay-6,ax,ay+6,'#fff1a8',2);
  }
 }
 if(d.state==='cocoon')paintCocoon(c,d,offset);
 if(d.state==='shriek'||d.state==='execution'){
  for(let j=0;j<3;j++){
   const t=(d.age-j*5)/25;
   if(t>0&&t<1){
    c.save();c.strokeStyle='rgba(248,175,222,'+(1-t)+')';c.lineWidth=3;
    c.beginPath();c.arc(x+e.face*70,y-83,24+260*t,0,Math.PI*2);c.stroke();c.restore();
   }
  }
 }
}

// Reina's six bound atlases already have 12 struggle drawings followed by
// 12 escape drawings. Fit silk to the shoulder line of each struggle cel.
const DETESTA_SHOULDERS=[
 [-12,125],[-13,121],[-10,120],[-8,114],[-6,120],[-7,122],
 [-10,125],[-16,115],[-18,104],[-16,106],[-11,115],[-8,124]
];
function paintDetestaSilk(c,g,offset){
 const d=g.ruins.detesta,p=g.p,q=d.wrap,f=g.frame;
 if(!p.hp||(!q&&!d.breakout))return false;
 if(!q&&(p.move||p.speed||p.down>f||p.stagger>f||!onFloor(p)||guarding(g)||p.transform))return false;
 const form=g.currentGem(),age=f-(q??d.breakout).start;
 const i=q?Math.floor(age/(q.burnAt===undefined?4:2))%12:12+Math.floor(age/2);
 const asset=art[form]?.['stage23_bound_'+i];
 if(!asset)return false;
 const x=p.x-offset,y=FLOOR-p.y;
 sprite(c,asset,x,y,p.face<0,0,p.flash>f);
 const [lean,top]=DETESTA_SHOULDERS[q?i:0];
 const heavy=form==='earth',centered=heavy||form==='magnetic';
 const feet=centered?-4:form==='normal'&&i>=6&&i<12?-19:-10;
 const shoulder=lean+(centered?12:0);
 const burn=q?q.burnAt!==undefined:d.breakout.burned;
 const split=q?0:age/DETESTA.silk.release;
 const heat=burn?(q?clamp((f-q.burnAt)/DETESTA.silk.fire,0,1):1):0;
 c.save();c.translate(x,y);c.scale(p.face,1);c.lineCap='round';
 const thread=c.createLinearGradient(-40,0,40,0);
 thread.addColorStop(0,'#8a80b7');thread.addColorStop(.32,'#fffbff');
 thread.addColorStop(.74,'#d5deff');thread.addColorStop(1,'#9d9bc3');
 // Crossing bands unwind into short, curling ends when she pulls free.
 for(let j=0;j<32;j++){
  const t=j/31,h=10+(top-10)*t,side=j%2?1:-1;
  const w=32+8*Math.cos(t*6.28)+5*t+(heavy?6:0)+2*Math.sin(j*4);
  const mid=feet+(shoulder-feet)*t+2*Math.sin(i*.53+j*.4);
  const l=mid-w,r=mid+w,slant=side*(4+(9+6*Math.sin(j*2))*Math.sin(t*Math.PI));
  const u=clamp(split*1.65-mineRand(j)*.55,0,1);
  if(u>=1||burn&&heat>mineRand(100+j)*.8+.2)continue;
  c.save();c.globalAlpha=(1-u)*.92;
  c.translate(side*u*68,Math.min(0,-35*u+u*u*50));
  c.beginPath();c.moveTo(l,-h-slant);
  c.bezierCurveTo(l+14,-h+12+30*u,r-15,-h+7-42*u,r,-h+slant);
  c.lineWidth=5;c.strokeStyle='#37254470';c.stroke();
  c.lineWidth=3.5+1.4*Math.sin(j*3.4);c.strokeStyle=thread;c.stroke();
  c.lineWidth=.8;c.strokeStyle='#ffffff';c.stroke();
  if(j%4===0){
   c.beginPath();c.moveTo(l,-h-slant);
   c.quadraticCurveTo(mid+side*15,-h-8,r,-Math.min(top,h+36));
   c.strokeStyle='#e9eaffcf';c.lineWidth=1.3;c.stroke();
  }
  c.restore();
 }
 if(burn)for(let j=0;j<16;j++){
  const t=((f+j*7)%27)/27;
  const X=(mineRand(j)-.5)*79,Y=-10-mineRand(j+57)*112-35*t;
  mineGlow(c,X,Y,14,'255,92,16',.72*(1-t)*(1-split));
  ellipse(c,X,Y,1.6,3,'rgba(255,215,82,'+(1-t)*(1-split)+')');
 }
 c.restore();
 return true;
}

function paintDetestaStatus(c,g,offset){
 const p=g.p,d=g.ruins.detesta;
 if(!p.hp||(!d.envenomed&&!d.corroded))return;
 const x=p.x-offset,y=FLOOR-p.y,f=g.frame;
 c.save();
 if(d.corroded){
  for(let j=0;j<13;j++){
   const t=(f+17*j)%64/64;
   const X=x+(mineRand(j+2)-.5)*55+Math.sin(f*.072+j)*t*17;
   const Y=y-68-mineRand(73+j)*59-t*90;
   mineGlow(c,X,Y,10+24*t,'236,234,205',.55*Math.sin(t*Math.PI));
   if(j%3===0){
    c.beginPath();c.moveTo(X,Y);
    c.bezierCurveTo(X+19,Y-16,X-19,Y-21,X+4,Y-36);
    c.lineWidth=1+3*t;c.strokeStyle='rgba(249,245,223,'+.38*(1-t)+')';c.stroke();
   }
   if(t<.26)ellipse(c,X,Y,2,3,'#ffce6e');
  }
 }
 if(d.envenomed){
  for(let j=0;j<14;j++){
   const t=(f+11*j)%58/58,r=2+mineRand(j+151)*4;
   const X=x+(j%2?1:-1)*(16+mineRand(j+1)*32)+5*Math.sin(t*7+j);
   const Y=y-18-t*167-mineRand(j+20)*31;
   c.globalAlpha=Math.sin(t*Math.PI);
   ellipse(c,X,Y,r,r,'#53b72fbf');c.strokeStyle='#ccff79';c.lineWidth=1;c.stroke();
   ellipse(c,X-r*.34,Y-r*.45,.3*r,.21*r,'#f6ffbf');
  }
 }
 c.restore();
}

function paintDetestaStatusHUD(c,g){
 const d=g.ruins.detesta;
 if(!g.p.hp)return;
 if(d.envenomed){
  round(c,18,99,243,25,5,'#122417ee');
  text(c,'VENOM · '+Math.ceil((d.venom.until-g.frame)/HZ)+'s',31,116,13,'#b1f870','left',true);
  text(c,'−30% ATK / SPD',249,116,11,'#d1edb0','right',true);
 }
 if(d.corroded){
  round(c,31,164,239,25,5,'#321f18ed');
  text(c,'CORRODED · '+Math.ceil((d.acidUntil-g.frame)/HZ)+'s',43,181,12,'#ffd199','left',true);
  text(c,'+25% DMG IN',259,181,11,'#ffe2be','right',true);
 }
 if(d.wrapped){
  const q=d.wrap,burn=q.burnAt!==undefined;
  round(c,300,70,346,42,7,'#171427ec');
  text(c,burn?'FIRE · BURNING FREE':'WRAPPED · TAP BUTTONS TO ESCAPE',473,88,13,burn?'#ffbb73':'#f1eaff','center',true);
  bar(c,318,96,310,(q.until-g.frame)/(burn?DETESTA.silk.fire:DETESTA.silk.duration),burn?'#ff9536':'#d7cbfb');
 }
}
