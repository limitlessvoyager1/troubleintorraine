// Frostspire wildlife encounters. Timings are simulation frames at 60 Hz.
const FROST_WOLVERINE=Object.freeze({
 hp:38,height:58,drawHeight:75,radius:58,walk:290,dash:520,notice:420,burrowWake:260,
 lunge:{tell:10,active:14,recover:18,range:220,damage:.06},
 reach:{lunge:115,rake:110,hamstring:122,rising:105,spring:112,latch:96,erupt:96},
 rake:{tell:8,gap:7,recover:22,range:110,damage:.04},
 hamstring:{tell:12,active:6,recover:20,range:126,damage:.05,trip:30},
 rising:{tell:9,active:7,recover:26,range:90,damage:.07},
 spring:{tell:14,active:10,recover:24,range:200,damage:.06},
 latch:{tell:10,active:6,recover:20,range:70,damage:.03,every:20,bites:4,offset:105,presses:10,firePresses:6,release:10},
 burrow:{shake:16,active:8,recover:30,damage:.07},
 frenzy:{below:.4,speed:1.2}
});
const FROST_BEAR=Object.freeze({
 hp:190,height:150,standHeight:205,drawHeight:150,radius:100,stagger:{limit:60,frames:50},walk:120,leash:600,
 zones:{far:520,close:300,calm:420},territory:240,
 growl:{frames:90,taken:1.5},rage:{frames:480,tell:.7,speed:1.3,pant:60,lastStand:.3},
 // Contact reach matches the drawn paw/ice arcs (about 95–105 px) plus Reina's body.
 reach:{swipe:137,double:130,slam:128,grab:150,gnaw:150},hold:{offset:(430-224)*.75,presses:18,firePresses:10,throw:260,entry:16,exit:16},
 swipe:{tell:26,active:8,recover:34,range:150,damage:.16},
 double:{tell:22,gap:16,recover:36,range:140,damage:[.12,.14]},
 slam:{tell:34,active:10,recover:44,range:120,damage:.22,wave:200,waveDamage:.08},
 charge:{tell:30,max:70,recover:40,speed:760,damage:.18,wallStun:90},
 grab:{tell:18,active:8,miss:50,range:115,damage:.06,every:40,bites:4}
});
// The regular and paired cels share actor scale, but have different grids.
let frostBearManifest=null;
async function loadFrostBearManifest(){
 try{
  const res=await fetch('assets/frost-bear/manifest.json');
  if(!res.ok)throw Error('Missing Polar Bear manifest');
  frostBearManifest=await res.json();
 }catch(err){console.warn('Polar Bear manifest unavailable; using built-in sheet registration',err.message);}
}
function bearArtSpec(name){return frostBearManifest?.moves[name.startsWith('maul-')?'maul':name];}
const makeFrostWolverine=(g,x,burrowed=false)=>({...freshActor(x,FROST_WOLVERINE.hp,-1),
 kind:'dwarf',hasAxe:false,metalArmor:false,elementRules:true,affinity:'ice',
 weaknesses:['storm','earth'],resistances:['ice'],frostWolverine:{
  state:burrowed?'burrowed':'stalk',move:null,ready:g.frame+42,home:x,
  circle:g.frame+38,burrowed,attackCount:0
 }});
const makeFrostBear=(g,x)=>({...freshActor(x,FROST_BEAR.hp,-1),kind:'dwarf',hasAxe:false,
 metalArmor:false,elementRules:true,affinity:'ice',weaknesses:['fire'],resistances:['ice'],
 frostBear:{state:'calm',move:null,ready:g.frame+65,home:x,territory:0,
  rageUntil:0,provokedUntil:0,stunUntil:0,attacks:0,lastStand:false,pantUntil:0}});

function frostBeastFloor(g,e){
 const r=g.ruins,x=ruinsLocal(e.x);let floor=r.h(x);
 for(const s of r.shelves||[])if(x>=s.left&&x<=s.right&&Math.abs(e.y-s.top)<22)floor=s.top;
 e.floorY=e.y=floor;e.vy=0;
}
function frostBeastRecoil(g,e,weight){
 const r=e.recoil||0;
 if(Math.abs(r)<20){e.recoil=0;return;}
 g.travel(e,r*weight,...frostBounds(e));frostBeastFloor(g,e);e.recoil=r*.82;
}
// Keep the whole body on screen, not just its centre: the bear is about 200 px long.
function frostBounds(e){const half=e.frostBear?104:70;return [W+half,W*2-half];}
function frostBeastMove(g,e,speed){
 const [min,max]=frostBounds(e),before=e.x;
 g.travel(e,speed,min,max);frostBeastFloor(g,e);
 const distance=Math.abs(e.x-before);
 if(e.frostWolverine&&!e.frostWolverine.move&&e.frostWolverine.state!=='hop'&&distance>.1){
  const gait=e.frostGait??={distance:0,movedAt:g.frame};
  gait.distance+=distance;gait.movedAt=g.frame;
 }
 if(e.frostBear&&distance>.1){
  const a=e.frostGait??={stride:0,kind:null,at:-1},kind=e.frostBear.move?.id==='charge'?'charge':'walk';
  if(a.kind!==kind||a.at<g.frame-1){a.stride=0;a.kind=kind;}
  a.stride+=distance;a.at=g.frame;
 }
 return distance>.1;
}
function frostHitHero(g,e,damage,force,dir,name,range,launch=0,element='normal',below=12){
 const p=g.p,gap=(p.x-e.x)*dir;
 // Grounded claws can reach down a sloped trail; do not mistake the grade
 // between two actors for an airborne dodge or an attack through a shelf.
 const grade=e.frostWolverine?clamp(g.ruins.h(ruinsLocal(e.x))-g.ruins.h(ruinsLocal(p.x)),0,25):0;
 if(gap < -enemyRadius(e)*.65 || gap > range || p.y-e.y < -below-grade || p.y-e.y > enemyHeight(e)+75)return false;
 const hit=g.applyDamage('hero',p.max*damage,force,dir,name,launch,element,0,e);
 return Boolean(hit);
}
function beginFrostMove(e,id,frame,dir){
 const ai=e.frostWolverine||e.frostBear;
 const cfg=(e.frostWolverine?FROST_WOLVERINE:FROST_BEAR)[id];
 ai.move={id,unblockable:['latch','grab','slam'].includes(id),start:frame,dir,hit:false,hits:0,origin:e.x,tell:cfg?.tell??cfg?.shake??12};ai.state='attack';e.face=dir;
 if(e.frostBear)ai.move.scaledTell=Math.ceil(ai.move.tell*(ai.rageUntil>frame?FROST_BEAR.rage.tell:1));
}
// A latch owns both actors, not just an animation flag. Only the wolverine
// that actually caught Reina may pin her or deal the repeat bite damage.
function wolverinePin(g,e){
 const p=g.p,dir=e.face,c=FROST_WOLVERINE.latch;
 g.input.guard=false;
 e.x=clamp(e.x,W+70+(dir<0?c.offset-35:0),W*2-70-(dir>0?c.offset-30:0));
 frostBeastFloor(g,e);
 Object.assign(p,{x:e.x+dir*c.offset,y:e.y,floorY:e.y,face:-dir,vy:0,speed:0,recoil:0,move:null,leap:null,down:g.frame+4,stagger:0});
}
function beginWolverineHold(g,e){
 const p=g.p,c=FROST_WOLVERINE.latch,dir=e.face;
 if(g.ruins.wolverineHold||g.ruins.bearHold||!p.hp||!onFloor(p)||Math.abs(p.y-e.y)>30)return false;
 // The jaws are a physical attack; ice resistance still protects from icy claws.
 const hp=p.hp,old=p.hurtAt;
 if(!frostHitHero(g,e,c.damage,0,dir,'Leg latch bite',FROST_WOLVERINE.reach.latch)||
    p.hp<=0||(p.hp===hp&&p.hurtAt===old))return false;
 g.ruins.wolverineHold={e,at:g.frame,bites:1,presses:0,need:g.currentGem()==='fire'?c.firePresses:c.presses,releasingAt:null};
 g.chargeGesture=null;g.comboLink=null;g.input.guard=false;wolverinePin(g,e);
 g.log?.('Leg latch · mash buttons to break free');
 return true;
}
function frostWolverineInput(g,kind,pressed){
 const h=g.ruins?.wolverineHold;
 if(!h)return false;
 if(pressed&&h.releasingAt===null)h.presses++;
 return true;
}
function releaseWolverineHold(g,e,interrupted=false){
 const p=g.p,a=e.frostWolverine,f=g.frame;
 g.ruins.wolverineHold=null;
 p.down=0;p.stagger=0;p.floorY=p.y=g.ruins.h(ruinsLocal(p.x));p.recoil=interrupted?0:e.face*135;
 a.move=null;a.state=interrupted?'stalk':'hop';a.hopUntil=f+14;a.ready=f+45;
}
function wolverineHoldInterrupted(g,e){
 const f=g.frame;
 return !g.p.hp||!e.hp||e.frozenUntil>f||e.stagger>f||e.down>f||e.manipulated||e.magneticCarry||e.earthHeld||e.hikiHeld||e.tornadoCarry||e.tatsumakiCarry;
}
function tickWolverineHold(g,e){
 const h=g.ruins.wolverineHold,p=g.p,f=g.frame,c=FROST_WOLVERINE.latch,age=f-h.at;
 if(wolverineHoldInterrupted(g,e)){releaseWolverineHold(g,e,true);return;}
 wolverinePin(g,e);
 if(h.releasingAt!==null){
  if(f-h.releasingAt>=c.release)releaseWolverineHold(g,e);
  return;
 }
 if(h.presses>=h.need||age>=c.every*c.bites){h.releasingAt=f;return;}
 if(age>0&&age%c.every===0&&h.bites<c.bites){
  h.bites++;g.applyDamage('hero',p.max*c.damage,0,e.face,'Leg latch bite',0,'normal',0,e);
  g.sound?.('marshSnap');if(!p.hp){releaseWolverineHold(g,e,true);return;}wolverinePin(g,e);
 }
}
function tickFrostWolverine(g,e){
 const a=e.frostWolverine,p=g.p,f=g.frame,c=FROST_WOLVERINE;
 frostBeastFloor(g,e);
 if(g.ruins?.wolverineHold?.e===e){tickWolverineHold(g,e);if(e.hp>0)return;}
 if(e.hp<=0){a.move=null;a.state='dead';return;}
 frostBeastRecoil(g,e,1);
 const m0=a.move,age0=m0?f-m0.start:0;
 const raking=m0?.id==='rake'&&age0>=c.rake.tell&&age0<c.rake.tell+2*c.rake.gap+4;
 if(raking){e.stagger=0;e.down=0;}
 if(e.frozenUntil>f||e.stagger>f||e.down>f){
  if(a.move){a.move=null;a.ready=Math.max(a.ready,f+20);}
  if(a.state==='attack')a.state='stalk';
  return;
 }
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face||1;
 const frenzy=e.hp/e.max<=c.frenzy.below;
 if(a.state==='burrowed'){
  if(gap<=c.burrowWake||e.burrowHit){a.burrowed=false;beginFrostMove(e,'erupt',f,dir);}
  return;
 }
 if(a.move){
  const m=a.move,age=f-m.start,fast=frenzy?c.frenzy.speed:1,dir=m.dir;
  e.face=dir;
  if(m.id==='erupt'){
   if(age===c.burrow.shake+4&&!m.hit){
    m.hit=true;frostHitHero(g,e,c.burrow.damage,480,dir,'Snow-burrow ambush',c.reach.erupt,260,'ice');
    g.fx('dust',e.x,e.y,{life:32,dir});g.sound?.('statueFall');
   }
   if(age>=c.burrow.shake+c.burrow.active+c.burrow.recover){a.move=null;a.state='stalk';a.ready=f+30;}
   return;
  }
  if(m.id==='lunge'){
   if(age>=c.lunge.tell&&age<c.lunge.tell+c.lunge.active&&!m.hit){
    // dash until the claws reach her, then strike; no hits from across the trail
    if(gap>c.reach.lunge-10)frostBeastMove(g,e,dir*c.dash*fast);
    if(age>=c.lunge.tell+2)m.hit=frostHitHero(g,e,c.lunge.damage,390,dir,'Wolverine lunge slash',c.reach.lunge,100);if(m.hit)m.hitAt=f;
   }
   if(age>=c.lunge.tell+c.lunge.active+c.lunge.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='rake'){
   const first=c.rake.tell;
   for(let i=0;i<3;i++)if(age===first+2+i*c.rake.gap&&!m.spent?.includes(i)){
    (m.spent??=[]).push(i);if(frostHitHero(g,e,c.rake.damage,70,dir,'Rake flurry',c.reach.rake,0,'ice')){
     if(p.guardState?.blockAt!==f)g.p.recoil=dir*155;g.fx('guardSpark',p.x,p.y+32,{life:13,dir});
    }
   }
   if(age>=first+2*c.rake.gap+4+c.rake.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='hamstring'){
   if(age===c.hamstring.tell+2&&!m.hit){
    m.hit=true;if(frostHitHero(g,e,c.hamstring.damage,115,dir,'Hamstring swipe',c.reach.hamstring,0,'ice')&&p.guardState?.blockAt!==f)p.down=Math.max(p.down,f+c.hamstring.trip);
   }
   if(age>=c.hamstring.tell+c.hamstring.active+c.hamstring.recover){a.move=null;a.state='hop';a.ready=f+30;a.hopUntil=f+14;}
  }else if(m.id==='rising'){
   const t=age-c.rising.tell;
   if(t>=0&&t<c.rising.active)e.y=e.floorY+88*Math.sin(Math.PI*(t+1)/c.rising.active);
   if(t===2&&!m.hit){m.hit=true;frostHitHero(g,e,c.rising.damage,420,dir,'Rising claw',c.reach.rising,390,'ice');}
   if(age>=c.rising.tell+c.rising.active+c.rising.recover){a.move=null;a.state='hop';a.ready=f+42;a.hopUntil=f+14;}
  }else if(m.id==='spring'){
   const t=age-c.spring.tell;
   if(t>=0&&t<c.spring.active){
    const u=(t+1)/c.spring.active;e.y=e.floorY+145*Math.sin(Math.PI*u);
    // aim the leap so it lands claws-first on her rather than drifting 30 px
    if(m.vx===undefined)m.vx=m.dir*clamp((Math.abs(p.x-e.x)-c.reach.spring*.8)*60/c.spring.active,0,520);
    g.travel(e,m.vx,...frostBounds(e));
    if(t>=4&&!m.hit&&frostHitHero(g,e,c.spring.damage,325,m.dir,'Ledge spring claws',c.reach.spring,180,'ice',130)){m.hit=true;m.hitAt=f;}
   }
   if(age>=c.spring.tell+c.spring.active+c.spring.recover){a.move=null;a.state='hop';a.ready=f+44;a.hopUntil=f+14;}
  }else if(m.id==='latch'){
   const t=age-c.latch.tell;
   if(t===2&&!m.hit){m.hit=true;if(beginWolverineHold(g,e))return;}
   if(age>=c.latch.tell+c.latch.active+c.latch.recover){a.move=null;a.state='hop';a.ready=f+45;a.hopUntil=f+14;}
  }
  return;
 }
 if(a.state==='hop'){
  if(f<a.hopUntil){frostBeastMove(g,e,-e.face*145);return;}
  a.state='stalk';
 }
 if(g.options.ai==='idle'||!p.hp||f<a.ready)return;
 e.face=dir;
 if(gap>bleedNotice(p,c.notice))return;
 const canChoose=(g.extraFrostWolverines||[]).concat(g.d?.frostWolverine?[g.d]:[])
  .every(other=>other===e||!other.frostWolverine?.move||other.frostWolverine.state==='hop');
 if(!canChoose){a.state='stalk';return;}
 if(gap>260){a.state='stalk';frostBeastMove(g,e,dir*c.walk*(frenzy?c.frenzy.speed:1));return;}
 if(gap<180&&gap>125)frostBeastMove(g,e,-dir*75);
 if(f>=a.circle){a.circle=f+42; a.state='stalk';}
 if(gap<=c.latch.range)beginFrostMove(e,'latch',f,dir);
 else if(p.y>e.y+65&&gap<=c.rising.range)beginFrostMove(e,'rising',f,dir);
 else if(gap<=c.hamstring.range&&gap>c.rake.range)beginFrostMove(e,'hamstring',f,dir);
 else if(gap<=c.rake.range)beginFrostMove(e,'rake',f,dir);
 else if(gap<=c.rising.range)beginFrostMove(e,'rising',f,dir);
 else if(gap<=c.spring.range&&g.ruins?.shelves?.some(s=>Math.abs(W+(s.left+s.right)/2-e.x)<220)&&f%3===0)beginFrostMove(e,'spring',f,dir);
 else if(gap<=c.lunge.range)beginFrostMove(e,'lunge',f,dir);
 else {a.state='stalk';frostBeastMove(g,e,dir*c.walk*(frenzy?c.frenzy.speed:1));}
}
function frostBearTell(b,m){return m.scaledTell??Math.ceil((m.tell??12)*(b.rageUntil>m.start?FROST_BEAR.rage.tell:1));}
function frostBearActive(m){
 const c=FROST_BEAR;
 return {swipe:c.swipe.active,double:c.double.gap+8,slam:c.slam.active,charge:c.charge.max,grab:c.grab.active}[m.id]??10;
}
// The bear holds Reina at its jaws: she mashes any button to break free (fewer in Fire
// Form), otherwise it gnaws up to four times and throws her.
function beginBearHold(g,e){
 const p=g.p,c=FROST_BEAR;
 g.ruins.bearHold={e,at:g.frame,presses:0,bites:0,need:g.currentGem?.()==='fire'?c.hold.firePresses:c.hold.presses,phase:'hold',exitAt:null};
 Object.assign(p,{move:null,leap:null,vy:0,recoil:0,speed:0,stagger:0,transform:null});
 g.log?.('Grabbed · mash buttons to break free');
}
function frostBearInput(g,kind,pressed){
 const hold=g.ruins?.bearHold;
 if(!hold)return false;
 if(pressed&&hold.phase==='hold')hold.presses++;
 return true;
}
function bearHoldAnchor(e){
 const m=bearArtSpec('maul'),offset=m?(m.reinaX-m.centerX)*FROST_BEAR.drawHeight/frostBearManifest.idleHeight:FROST_BEAR.hold.offset;
 return e.x+e.face*offset;
}
function bearHoldPoint(g,e){return clamp(bearHoldAnchor(e),W+35,W*2-30);}
function bearMaulCel(g,hold){
 const age=Math.max(0,g.frame-hold.at),c=FROST_BEAR;
 if(hold.phase!=='hold')return (hold.phase==='throw'?20:16)+Math.min(3,Math.floor((g.frame-hold.exitAt)*4/c.hold.exit));
 if(age<c.hold.entry)return Math.floor(age*4/c.hold.entry);
 if(age<c.grab.every)return 4+Math.min(1,Math.floor((age-c.hold.entry)*2/(c.grab.every-c.hold.entry)));
 // Every forty simulation ticks is an actual bite. The corresponding jaw cel
 // stays visible through hitstop; struggling drawings fill the time between bites.
 const first=Math.floor(age/c.grab.every)%2===1,beat=age%c.grab.every;
 return (first?[6,7,8,9,10,11]:[12,13,14,15,4,5])[Math.floor(beat*6/c.grab.every)];
}
function beginBearRelease(g,hold,thrown){
 if(hold.phase!=='hold')return;
 hold.phase=thrown?'throw':'escape';hold.exitAt=g.frame;
}
function tickBearHold(g,e){
 const hold=g.ruins.bearHold,p=g.p,f=g.frame,c=FROST_BEAR;
 if(!hold||hold.e!==e)return;
 const age=f-hold.at;
 p.x=bearHoldPoint(g,e);p.face=-e.face;p.y=p.floorY??p.y;p.vy=0;p.speed=0;p.recoil=0;p.move=null;p.leap=null;
 p.down=Math.max(p.down||0,f+4);
 if(hold.phase!=='hold'){
  if(f-hold.exitAt>=c.hold.exit)releaseBearHold(g,e,hold.phase==='throw');
  return;
 }
 // Button escape wins over a bite scheduled for the same tick.
 if(hold.presses>=hold.need){beginBearRelease(g,hold,false);return;}
 if(age>0&&age%c.grab.every===0&&hold.bites<c.grab.bites){
  hold.bites++;g.applyDamage('hero',p.max*c.grab.damage,0,e.face,'Polar bear gnaw',0,'normal',0,e);g.sound?.('marshSnap');
 }
 if(p.hp<=0||hold.bites>=c.grab.bites&&age>=c.grab.every*c.grab.bites+12)beginBearRelease(g,hold,true);
}
function releaseBearHold(g,e,thrown){
 const p=g.p,b=e.frostBear,f=g.frame,dir=e.face||1;
 g.ruins.bearHold=null;
 // Match the paired sheet's exit: escaping Reina is facing the bear, thrown
 // Reina travels away from it. Preserve the actual knockdown and recovery rules.
 p.face=-dir;
 if(thrown){
  Object.assign(p,{down:f+42,fallAt:f,fallDir:dir,downStart:f,downDir:dir,downLanded:false,vy:161,recoil:dir*FROST_BEAR.hold.throw,leap:null,move:null});
  b.ready=f+40;
 }else{
  p.down=0;p.recoil=dir*220;b.stunUntil=Math.max(b.stunUntil||0,f+36);b.stunAt=f;b.state='stun';
 }
 if(b.move?.id==='grab'){b.move=null;if(thrown)b.state='hostile';b.attacks++;}
}
function startBearRage(g,e){
 const b=e.frostBear,f=g.frame;b.rageUntil=f+FROST_BEAR.rage.frames;b.provokedUntil=b.rageUntil;
 b.state='rage';b.rageAt=f;b.move=null;b.territory=0;g.fx('dust',e.x,e.y,{life:44});g.sound?.('ruinsSlab');
}
function tickFrostBear(g,e){
 const b=e.frostBear,p=g.p,f=g.frame,c=FROST_BEAR;
 frostBeastFloor(g,e);
 if(e.hp<=0){if(g.ruins?.bearHold?.e===e)releaseBearHold(g,e,false);b.move=null;b.state='dead';return;}
 frostBeastRecoil(g,e,.45);
 if(g.ruins?.bearHold?.e===e){
  if(f<b.stunUntil||b.brokenUntil>f||e.frozenUntil>f)releaseBearHold(g,e,false);
  else{tickBearHold(g,e);return;}
 }
 // The shoulder meets the trail on drawing 10, once per fall.
 if(e.down>f&&knockdownMotion(e,f).age===9&&b.impactAt!==f){
  b.impactAt=f;g.earthShake(3);g.sound?.('earthCrash');g.fx('dust',e.x,e.y,{life:22});
 }
 if(f<b.stunUntil){b.move=null;return;}
 if(b.brokenUntil>f){b.move=null;return;}
 if(b.state==='stun'){b.state='hostile';b.ready=Math.max(b.ready,f+8);}
 if(e.stagger>f||e.down>f){
  const m0=b.move,start0=m0?frostBearTell(b,m0):0,age0=m0?f-m0.start:0;
  const armored=b.state==='rage'||m0&&(m0.id==='charge'||age0>=start0*.5&&age0<start0+frostBearActive(m0));
  if(armored){e.down=0;e.stagger=0;}
  else{b.move=null;if(b.state==='attack')b.state='hostile';b.ready=Math.max(b.ready,f+14);return;}
 }
 if(e.frozenUntil>f){b.move=null;return;}
 if(e.hp/e.max<=c.rage.lastStand&&!b.lastStand){b.lastStand=true;startBearRage(g,e);}
 if(b.rageUntil>f)b.state='rage';
 else if(b.pantUntil>f)b.state='pant';
 else if(b.state==='rage'||b.state==='pant')b.state='hostile';
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face||1;
 const rage=b.rageUntil>f,speedScale=rage?c.rage.speed:1;
 if(b.state==='growl'){
  if(gap>c.zones.calm){b.state='calm';b.territory=0;b.move=null;return;}
  if(f-b.growlAt>=c.growl.frames){b.state='hostile';b.ready=f+15;}
  return;
 }
 if(b.move){
  const m=b.move,age=f-m.start,activeStart=frostBearTell(b,m),attackDir=m.dir||e.face;
  if(m.id==='swipe'){
   if(age>=activeStart+2&&age<activeStart+c.swipe.active&&!m.hit){m.hit=true;frostHitHero(g,e,c.swipe.damage,500,attackDir,'Polar bear heavy swipe',c.reach.swipe,185,'normal');}
   if(age>=activeStart+c.swipe.active+c.swipe.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='double'){
   for(let i=0;i<2;i++){const at=activeStart+i*c.double.gap;if(age===at){const hit=frostHitHero(g,e,c.double.damage[i],i?590:380,attackDir,'Polar bear double claw',c.reach.double,i?165:0,'normal');m.hits++;if(hit)e.face=attackDir;}}
   if(age>=activeStart+c.double.gap+c.double.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='slam'){
   const active=age-activeStart;
   if(active===2&&!m.hit){m.hit=true;
    if(frostHitHero(g,e,c.slam.damage,620,attackDir,'Rearing ice slam',c.reach.slam,210,'ice'))p.down=Math.max(p.down,f+26);
    g.fx('dust',e.x,e.y,{life:34});
   }
   if(active===4&&!m.wave){m.wave=true;g.fx('dust',e.x+attackDir*145,e.y,{life:27,dir:attackDir});
    if(Math.abs(p.x-e.x)<=c.slam.wave&&p.y-e.y<30&&onFloor(p))frostHitHero(g,e,c.slam.waveDamage,235,attackDir,'Slam shockwave',c.slam.wave,0,'ice');
   }
   if(age>=activeStart+c.slam.active+c.slam.recover){b.move=null;b.state='hostile';b.ready=f+25;b.attacks++;}
  }else if(m.id==='charge'){
   const active=age-activeStart;
   if(active>=0&&active<c.charge.max&&m.stopAt===undefined){
    const old=e.x;frostBeastMove(g,e,attackDir*c.charge.speed*speedScale);
    if(Math.abs(e.x-old)<2){m.stopAt=f;m.wall=true;b.stunUntil=f+c.charge.wallStun;b.stunAt=f;b.move=null;b.state='stun';b.wallStopAt=f;g.fx('dust',e.x,e.y,{life:46});g.sound?.('earthCrash');return;}
    // once it connects the bear skids to a stop instead of running on through her
    if(!m.hit&&(p.x-e.x)*attackDir>=-c.radius*.65&&Math.abs(p.x-e.x)<c.radius+44&&p.y-e.y<110){m.hit=true;frostHitHero(g,e,c.charge.damage,680,attackDir,'Polar bear charge',c.radius+60,280,'normal');m.stopAt=f;}
   }
   if(f>=(m.stopAt??(m.start+activeStart+c.charge.max))+c.charge.recover){b.move=null;b.state='hostile';b.ready=f+22;b.attacks++;}
  }else if(m.id==='grab'){
   const active=age-activeStart;
   if(active>=0&&active<c.grab.active&&!m.hit&&(p.x-e.x)*attackDir>=0&&Math.abs(p.x-e.x)<=c.reach.grab&&p.y-e.y<90&&p.hp>0&&!(p.down>f)&&!g.ruins.bearHold&&!g.ruins.wolverineHold&&bearHoldAnchor(e)===bearHoldPoint(g,e)){
    m.hit=m.grabbed=true;beginBearHold(g,e);
   }
   if(m.grabbed&&g.ruins.bearHold?.e===e){tickBearHold(g,e);return;}
   if(age>=activeStart+c.grab.miss){b.move=null;b.state='hostile';b.ready=f+45;b.attacks++;}
  }
  return;
 }
 if(b.state==='calm'){
  if(gap>c.leash){frostBeastMove(g,e,Math.sign(b.home-e.x)*c.walk*.65);return;}
  if(gap<=c.zones.far){b.state='warning';b.warningAt=f;b.territory=0;}
  else return;
 }
 if(b.state==='warning'){
  if(gap>c.zones.far){b.state='calm';b.territory=0;return;}
  if(gap>c.zones.close){b.territory++;e.face=dir;if(f%50===0)g.fx('dust',e.x,e.y,{life:16});
   if(b.territory>=c.territory){b.state='growl';b.growlAt=f;b.territory=0;g.sound?.('ruinsSlab');}
   return;
  }
  b.state='hostile';b.provokedUntil=f+600;
 }
 if(b.state==='hostile'&&b.provokedUntil&&f>=b.provokedUntil&&gap>c.zones.far){b.state='calm';b.provokedUntil=0;b.ready=f+30;}
 if(g.options.ai==='idle'||!p.hp||f<b.ready||gap>c.leash)return;
 e.face=dir;
 // close in to claw range; only charge from well outside it
 if(gap>c.reach.double-6){
  if(gap>300&&b.attacks%2===0){beginFrostMove(e,'charge',f,dir);b.move.tell=c.charge.tell;}
  else frostBeastMove(g,e,dir*c.walk*speedScale);
  return;
 }
 const id=gap<c.grab.range?(b.attacks%3===2?'grab':'slam'):(b.attacks%2?'double':'swipe');
 const tell={swipe:c.swipe.tell,double:c.double.tell,slam:c.slam.tell,charge:c.charge.tell,grab:c.grab.tell}[id];
 beginFrostMove(e,id,f,dir);b.move.tell=tell;
}
// Walking advances one drawing per `step` px actually travelled so the paws don't slide;
// standing still plays the cycle forwards then backwards so it never snaps from 5 to 0.
const FROST_PINGPONG=[0,1,2,3,4,5,4,3,2,1];
const FROST_BLEND=3;
function frostIdleCol(g,e,row,step,hold){
 const anim=e.frostAnim;
 if(anim&&g.visualFrame-anim.movedAt<6)return {row,col:Math.floor(anim.stride/step)%6};
 return {row,col:FROST_PINGPONG[Math.floor(g.visualFrame/hold)%FROST_PINGPONG.length]};
}
// Where the current move is: tell, active or recover, and how far through it.
function frostMoveTiming(g,e){
 const w=e.frostWolverine,b=e.frostBear,m=(w||b)?.move,f=g.frame;
 if(!m)return null;
 const age=f-m.start;
 if(w){
  const c=FROST_WOLVERINE;
  const spec={lunge:[c.lunge.tell,c.lunge.active,c.lunge.recover],rake:[c.rake.tell,2*c.rake.gap+4,c.rake.recover],
   hamstring:[c.hamstring.tell,c.hamstring.active,c.hamstring.recover],rising:[c.rising.tell,c.rising.active,c.rising.recover],
   spring:[c.spring.tell,c.spring.active,c.spring.recover],latch:[c.latch.tell,c.latch.active,c.latch.recover],
   erupt:[c.burrow.shake,c.burrow.active,c.burrow.recover]}[m.id]??[12,8,20];
  return {id:m.id,...frostMovePhase(m,age,...spec)};
 }
 const c=FROST_BEAR,tell=frostBearTell(b,m);
 const recover={swipe:c.swipe.recover,double:c.double.recover,slam:c.slam.recover,charge:c.charge.recover,grab:c.grab.miss-c.grab.active}[m.id]??20;
 return {id:m.id,...frostMovePhase(m,age,tell,frostBearActive(m),recover)};
}
// Small squash, stretch and lean layered over the drawn frames, always pivoting at the paws:
// a breath at rest, a bob when walking, a crouch before an attack, a lunge into it, a settle
// after it, and a flinch when hit.
function frostAtlasMotion(g,e){
 const w=e.frostWolverine,vf=g.visualFrame,f=g.frame,E=frostEase,anim=e.frostAnim;
 const out={rot:0,sx:1,sy:1};
 if(e.hp<=0)return out;
 const t=frostMoveTiming(g,e);
 if(t){
  const big=!w&&(t.id==='slam'||t.id==='grab');
  if(t.part==='tell'){const u=E(t.u);out.sy=1-.06*u;out.sx=1+.035*u;out.rot=(big?-.02:.025)*u;}
  else if(t.part==='active'){const u=Math.min(1,t.u*3),k=1-E(t.u);out.sx=1+.06*E(u)*k+.01;out.sy=1-.035*E(u)*k;out.rot=.035*k;}
  else{const u=E(t.u),k=1-u;out.sy=1-.03*k*Math.cos(t.u*Math.PI*2);out.sx=1+.02*k;}
  if((t.id==='rising'||t.id==='spring'||t.id==='erupt')&&t.part==='recover'&&t.u<.35){out.sy=.92+.08*E(t.u/.35);out.sx=1.05-.05*E(t.u/.35);}
 }else if(anim&&vf-anim.movedAt<6){
  const ph=anim.stride/(w?15:13)*Math.PI;
  out.rot=(w?.025:.015)*Math.sin(ph);out.sy=1-(w?.02:.014)*Math.abs(Math.sin(ph));
 }else{
  out.sy=1+(w?.016:.012)*Math.sin(vf*(w?.16:.1));out.sx=1-(w?.006:.004)*Math.sin(vf*(w?.16:.1));
 }
 const hurt=e.hurtAt!=null?f-e.hurtAt:99;
 if(hurt<10){const k=1-hurt/10;out.rot-=.06*k*Math.cos(hurt*.9);out.sx*=1-.04*k;out.sy*=1+.02*k;}
 return out;
}
// Frame boxes measured from the sheets: [sx, sy, width, height, centre offset from the cell].
// The wolverine sheet has nine rows of uneven height, so it can't be cut as an even grid.
const FROST_ATLAS={
 wolverine:{size:[998,666],frames:[[[13,1,144,81,1.8],[180,1,144,81,2.5],[346,1,139,81,-0.3],[512,8,141,73,0.3],[680,13,140,68,1.5],[844,15,143,66,0.7]],[[14,87,138,74,-0.2],[181,102,129,59,-4.0],[343,113,141,48,-2.3],[509,118,144,42,-1.2],[680,86,130,75,-3.5],[846,86,138,75,0.2]],[[14,176,138,67,-0.2],[181,182,135,60,-1.0],[345,173,147,69,2.7],[509,166,154,62,3.8],[678,167,145,75,2.0],[843,172,145,71,0.7]],[[14,249,119,68,-9.7],[181,249,139,68,1.0],[347,249,134,68,-1.8],[514,249,143,68,3.3],[681,249,138,68,1.5],[849,249,126,68,-2.8]],[[15,333,134,56,-1.2],[181,333,143,56,3.0],[347,333,133,56,-2.3],[513,334,148,54,4.8],[678,333,129,56,-6.0],[847,333,134,56,-0.8]],[[24,416,113,54,-2.7],[187,397,113,73,-6.0],[352,396,129,74,0.7],[521,390,122,80,-0.2],[688,396,111,74,-5.0],[852,416,116,54,-4.8]],[[20,485,116,56,-5.2],[184,471,117,70,-7.0],[347,468,128,60,-4.8],[512,468,146,51,2.8],[682,482,130,59,-1.5],[852,481,127,60,0.7]],[[17,550,125,51,-3.7],[185,543,129,52,0.0],[352,544,127,57,-0.3],[520,545,127,56,1.3],[686,548,117,52,-4.0],[848,544,124,57,-4.8]],[[22,604,111,60,-5.7],[185,603,109,62,-10.0],[347,606,112,58,-12.8],[508,619,137,45,-5.7],[681,625,135,39,0.0],[845,626,142,38,1.2]]]},
 bear:{size:[971,1620],frames:[[[7,32,155,117,3.6],[167,34,157,115,2.8],[325,34,160,115,0.4],[487,34,160,114,0.6],[652,35,157,114,2.2],[813,38,158,110,1.9]],[[8,196,154,118,4.1],[166,196,158,118,2.2],[325,198,161,116,0.9],[488,197,159,117,1.1],[650,208,156,106,-0.2],[811,217,154,97,-2.1]],[[7,369,155,108,3.6],[168,359,156,118,3.2],[327,354,158,123,1.4],[489,349,155,128,0.1],[653,358,152,119,0.8],[813,365,155,112,0.4]],[[8,524,152,116,3.1],[166,520,150,119,-1.8],[325,519,149,120,-5.1],[486,519,161,122,0.1],[652,526,155,115,1.2],[817,524,146,117,-0.1]],[[8,685,149,119,1.6],[167,683,154,121,1.2],[326,680,134,124,-11.6],[486,674,149,130,-5.9],[648,689,161,115,0.2],[817,686,147,117,0.4]],[[9,867,149,100,2.6],[168,838,133,128,-8.2],[324,827,145,139,-8.1],[488,835,145,131,-5.9],[647,862,162,108,-0.2],[809,852,153,113,-4.6]],[[7,1020,148,98,0.1],[168,1013,145,109,-2.2],[324,1011,162,110,0.4],[486,1009,161,112,0.1],[647,1020,162,102,-0.2],[822,1024,144,94,3.9]],[[9,1165,147,103,1.6],[168,1161,146,106,-1.8],[330,1169,143,98,-3.1],[488,1167,149,101,-3.9],[652,1174,147,93,-2.8],[816,1159,145,108,-1.6]],[[8,1310,154,118,4.1],[165,1306,154,121,-0.8],[327,1302,137,126,-9.1],[490,1317,150,111,-1.4],[650,1317,155,111,-0.8],[814,1315,150,113,-1.1]],[[8,1477,149,116,1.6],[168,1484,148,109,-0.8],[326,1496,150,96,-3.6],[486,1510,153,82,-3.9],[647,1516,158,76,-2.2],[809,1527,158,65,-2.1]]]}
};
// One scale per sheet, taken from its first idle frame, so a re-exported sheet only needs a new table.
FROST_ATLAS.wolverine.scale=FROST_WOLVERINE.drawHeight/FROST_ATLAS.wolverine.frames[0][0][3];
FROST_ATLAS.bear.scale=FROST_BEAR.drawHeight/FROST_ATLAS.bear.frames[0][0][3];
function frostCritterAtlasFrame(g,e){
 const w=e.frostWolverine,b=e.frostBear,a=w||b,f=g.frame;
 // late in a recovery, ease back into the idle cycle instead of freezing on the last drawing
 const t=frostMoveTiming(g,e),settle=t&&t.part==='recover'&&t.u>.4&&t.id!=='grab'&&t.id!=='latch';
 const m=settle?null:a?.move;
 const phaseCol=(age,tell,active)=>{
  if(age<tell)return age<tell*.25?0:1;
  if(age<tell+active)return 2+Math.min(2,Math.floor((age-tell)/Math.max(1,active)*3));
  return 5;
 };
 if(w){
  const c=FROST_WOLVERINE;
  if(e.hp<=0)return {row:8,col:2+Math.min(3,Math.floor((f-(e.defeatAt??f))/9))};
  if(e.stagger>f||e.down>f)return {row:8,col:Math.floor(f/6)%2};
  if(m){
   const age=f-m.start;
   if(m.id==='erupt'){
    const t=age-c.burrow.shake;
    return {row:1,col:t<0?3:t<c.burrow.active*.4?3:t<c.burrow.active?4:5};
   }
   if(m.id==='latch'){
    const t=age-c.latch.tell;
    return {row:7,col:t<0?Math.min(1,Math.floor(age/Math.max(1,c.latch.tell)*2)):t<c.latch.every*c.latch.bites?2+Math.floor(t/7)%3:5};
   }
   const spec={lunge:[2,c.lunge.tell,c.lunge.active],rake:[3,c.rake.tell,2*c.rake.gap+4],
    hamstring:[4,c.hamstring.tell,c.hamstring.active],rising:[5,c.rising.tell,c.rising.active],
    spring:[6,c.spring.tell,c.spring.active]}[m.id];
   if(spec)return {row:spec[0],col:phaseCol(age,spec[1],spec[2])};
  }
  if(a.state==='burrowed')return {row:1,col:3};
  if(a.state==='hop')return {row:6,col:1};
  return frostIdleCol(g,e,0,15,8);
 }
 if(b){
  const c=FROST_BEAR;
  if(e.hp<=0)return {row:9,col:1+Math.min(4,Math.floor((f-(e.defeatAt??f))/9))};
  if(b.brokenUntil>f||f<b.stunUntil||e.stagger>f||e.down>f)return {row:8,col:Math.floor(f/7)%2?3:0};
  if(m){
   const tell=frostBearTell(b,m),age=f-m.start,t=age-tell,act=frostBearActive(m);
   if(m.id==='slam')return {row:5,col:t<0?(age<tell*.35?1:2):t<act*.35?3:t<act?4:5};
   if(m.id==='charge')return {row:6,col:t<0?(age<tell*.5?0:1):t<act?2+Math.floor(t/6)%2:t<act+10?4:5};
   if(m.id==='grab')return {row:7,col:m.grabbed?1+Math.floor((f-(g.ruins.bearHold?.at??f))/10)%5:t<0?0:1};
   const row={swipe:3,double:4}[m.id];
   if(row!==undefined)return {row,col:phaseCol(age,tell,act)};
  }
  if(b.state==='warning')return {row:1,col:Math.min(5,Math.floor(clamp(b.territory/c.territory,0,1)*6))};
  if(b.state==='growl')return {row:2,col:2+Math.floor(g.visualFrame/8)%3};
  if(b.state==='pant')return {row:1,col:Math.floor(g.visualFrame/16)%2};
  return frostIdleCol(g,e,0,13,11);
 }
 return {row:0,col:0};
}
let frostWolverineManifest=null;
async function loadFrostWolverineManifest(){
 try{
  const response=await fetch('assets/frost-wolverine/manifest.json');
  if(!response.ok)throw Error('Missing Wolverine manifest');
  frostWolverineManifest=await response.json();
 }catch(err){console.warn('Wolverine manifest unavailable; using built-in registration',err.message);}
}
function frostKnockdownCel(e,f){
 const motion=knockdownMotion(e,f),left=e.down-f;
 if(left<=REACTION_RECOVERY)return {name:'rise',frame:Math.floor((REACTION_RECOVERY-left)*12/REACTION_RECOVERY)};
 const age=Number.isFinite(motion.age)?motion.age:12+f;
 if(age<12)return {name:'fall',frame:age};
 return {name:'down',frame:Math.floor((age-12)/2)%12};
}
function wolverineCel(g,e){
 const a=e.frostWolverine,m=a.move,f=g.frame,c=FROST_WOLVERINE,h=g.ruins?.wolverineHold;
 const span=(age,duration,lo,hi)=>lo+Math.floor(clamp(age/Math.max(1,duration),0,.9999)*(hi-lo+1));
 const cel=(name,frame,paired=false)=>({name,frame,paired});
 if(e.hp<=0)return cel('defeat',span(f-(e.defeatAt??f),44,0,11));
 if(h?.e===e){
  const form=['normal','fire','ice','storm','magnetic','earth'].includes(g.currentGem())?g.currentGem():'normal';
  const age=f-h.at,t=age%c.latch.every;
  // Entry, then seven distinct struggle drawings at 3 ticks each. Subsequent
  // bites hit exactly on cel 5; release never wraps back to the hold loop.
  let index=h.releasingAt!==null?span(f-h.releasingAt,c.latch.release,10,11):age<6?span(age,6,0,2):age<20?span(age-6,14,3,9):[5,5,5,6,6,6,7,7,7,8,8,8,9,9,9,3,3,4,4,4][t];
  return cel('latch-'+form,index,true);
 }
 if(e.frozenUntil>f){
  const ice=iceAtlasDrawing(e,f);
  return cel(ice.name,ice.index);
 }
 if(e.down>f)return frostKnockdownCel(e,f);
 if(e.stagger>f){
  const start=e.hurtAt??f;
  return cel('stagger',span(f-start,e.stagger-start,0,11));
 }
 if(e.hurtAt!=null&&f-e.hurtAt<12&&!m)return cel('hurt',span(f-(e.hurtAt??f),12,0,5));
 if(m){
  const name=m.id==='latch'?'hamstring':m.id;
  const timing=frostMoveTiming(g,e);if(!timing)return cel('idle',0);
  const defaults={erupt:[[0,3],[4,7],[8,11]],lunge:[[0,3],[4,7],[8,11]],rake:[[0,3],[4,9],[10,11]],hamstring:[[0,4],[5,7],[8,11]],rising:[[0,3],[4,8],[9,11]],spring:[[0,3],[4,9],[10,11]]};
  const spec=frostWolverineManifest?.moves[name],ranges=spec?[spec.tell,spec.active,spec.recover]:defaults[name];
  if(!ranges)return cel('idle',0);
  const [lo,hi]=ranges[['tell','active','recover'].indexOf(timing.part)];
  let index=lo+Math.floor(clamp(timing.u,0,.9999)*(hi-lo+1));
  const t=f-m.start-m.tell;
  if(timing.part==='active'){
   if(name==='rake'){const i=Math.min(2,Math.floor(t/c.rake.gap));index=4+i*2+(t-i*c.rake.gap>=2?1:0);}
   if(name==='rising')index=[4,5,6,6,7,7,8][clamp(t,0,6)];
   if(name==='lunge'||name==='spring'){
    if(m.hitAt!=null){const since=f-m.hitAt;index=since<2?6:Math.min(hi,7+Math.floor((since-2)/2));}
    else if(t<(name==='spring'?2:1))index=4;
    else if(t<(name==='spring'?4:8))index=5;
   }
  }
  return cel(name,index);
 }
 if(a.state==='hop'||e.y>e.floorY+10)return cel('hop',span(f-(a.hopUntil??f)+14,14,0,5));
 const gait=e.frostGait;
 if(gait&&f-gait.movedAt<2)return cel('walk',Math.floor(gait.distance/7)%12);
 return cel('idle',Math.floor(f/6)%12);
}
function frostCritterArtFrame(g,e){
 const w=e.frostWolverine,b=e.frostBear,ai=w||b,m=ai?.move,f=g.frame,age=m?f-m.start:0;
 const key=name=>name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
 const pick=(name,frames,frame,paired=false,loopSection=null,fx=false)=>{
  const title=name=>{const camel=key(name);return camel[0].toUpperCase()+camel.slice(1);};
  const assetKey=w?'wolverine'+title(name):name.startsWith('maul-')?'bearMaul'+title(name.slice(5)):'bear'+title(name);
  const image=art.frost?.[assetKey]?.image,meta=b?bearArtSpec(name):null;
  if(meta)frames=meta.frames;
  const index=paired&&loopSection&&frame>loopSection[1]?loopSection[0]+((Math.floor(frame)-loopSection[0])%(loopSection[1]-loopSection[0]+1)):frame;
  return image?{image,name,frames,frame:clamp(Math.floor(index),0,frames-1),paired,loopSection,fx,meta}:null;
 };
 const frame=(age,duration,count,loop=false)=>loop?Math.floor(g.visualFrame/6)%count:Math.floor(clamp(age/Math.max(1,duration),0,.9999)*count);
 const form=['normal','fire','ice','storm','magnetic','earth'].includes(g.currentGem?.())?g.currentGem(): 'normal';
 const held=g.ruins?.bearHold?.e===e;
 if(w){
  const cel=wolverineCel(g,e),name=cel.paired?'latch':cel.name;
  const spec=frostWolverineManifest?.moves[name];
  const selected=pick(cel.name,spec?.frames??(['hop','hurt'].includes(name)?6:12),cel.frame,cel.paired);
  if(!selected)return null;
  const footY=spec?.footY??({rising:[240,240,240,240,227,217,210,216,229,240,240,240],spring:[240,240,240,240,230,220,212,214,224,233,240,240]}[name]);
  return {...selected,registration:{cell:spec?.cell??frostWolverineManifest?.cell??(cel.paired?[448,320]:[288,256]),baseline:footY?.[cel.frame]??spec?.baseline??(cel.paired?304:240),centerX:spec?.centerX??144}};
 }
 if(e.hp<=0)return pick('defeat',12,frame(f-(e.defeatAt??f),44,12));
 const c=FROST_BEAR,span=(t,d,first,last)=>first+frame(t,d,last-first+1);
 const phase=(name,key,t,d,fallback)=>span(t,d,...(bearArtSpec(name)?.[key]??fallback));
 const stopped=(t,d)=>{const stop=pick('charge-stop',6,span(t,d,0,5)),fx=pick('charge-stop-fx',12,t,false,null,true);
  return stop&&fx&&t<12?{...stop,overlay:fx}:stop;};
 if(held){
  const paired=pick('maul-'+form,24,bearMaulCel(g,g.ruins.bearHold),true);
  if(paired)return paired;
 }
 if(e.down>f){
  const q=frostKnockdownCel(e,f);
  return pick(q.name,12,q.frame);
 }
 if(b.brokenUntil>f||e.frozenUntil>f||e.stagger>f){
  const started=b.brokenUntil>f?b.brokenUntil-c.stagger.frames:e.hurtAt??f;
  return pick('stagger',6,span(f-started,Math.max(12,b.brokenUntil>f?c.stagger.frames:18),0,5));
 }
 if(f<b.stunUntil){
  const t=f-(b.stunAt??f);
  if(Number.isFinite(b.wallStopAt)&&b.wallStopAt===b.stunAt&&t<24)return stopped(t,24);
  return pick('stun',12,Math.floor(Math.max(0,t-24)/6)%12);
 }
 if(m){
  const tell=frostBearTell(b,m),t=age-tell;
  if(m.id==='grab'){
   const cel=t<0?phase('grab-miss','tell',age,tell,[0,2]):t<c.grab.active?phase('grab-miss','active',t,c.grab.active,[3,4]):(bearArtSpec('grab-miss')?.recover?.[1]??5);
   return pick('grab-miss',6,cel);
  }
  if(m.id==='charge'){
   if(t<0)return pick('charge-start',6,phase('charge-start','tell',age,tell,[0,5]));
   const stopAt=m.stopAt??(m.start+tell+c.charge.max);
   if(f<stopAt)return pick('charge-run',12,Math.floor((e.frostGait?.kind==='charge'?e.frostGait.stride:0)/20)%12);
   return stopped(f-stopAt,c.charge.recover);
  }
  if(m.id==='swipe'){
   const hit=bearArtSpec('swipe')?.hit??6;
   const cel=t<0?phase('swipe','tell',age,tell,[0,4]):t<2?hit-1:t<5?hit:t<c.swipe.active?hit+1:phase('swipe','recover',t-c.swipe.active,c.swipe.recover,[8,11]);
   return pick('swipe',12,cel);
  }
  if(m.id==='double'){
   const [first,second]=bearArtSpec('double')?.hits??[4,7];
   const cel=t<0?phase('double','tell',age,tell,[0,3]):t<6?first:t<10?first+1:t<c.double.gap?second-1:t<c.double.gap+6?second:phase('double','recover',t-c.double.gap-6,c.double.recover-6,[8,11]);
   return pick('double',12,cel);
  }
  if(m.id==='slam'){
   const strike=bearArtSpec('slam')?.hits?.[0]??8;
   const cel=t<0?phase('slam','tell',age,tell,[0,6]):t<2?strike-1:t<c.slam.active?strike:phase('slam','recover',t-c.slam.active,c.slam.recover,[9,11]);
   const current=pick('slam',12,cel),impact=pick('slam-fx',12,t-2,false,null,true);
   return current&&impact&&t>=2&&t<14?{...current,overlay:impact}:current;
  }
 }
 if(b.state==='dead')return pick('defeat',12,11);
 if(e.frostGait?.at===f&&e.frostGait.kind==='walk')return pick('walk',12,Math.floor(e.frostGait.stride/10)%12);
 if(b.state==='pant')return pick('pant',12,frame(0,72,12,true));
 if(b.state==='rage'||b.state==='growl'){
  const elapsed=f-(b.state==='rage'?b.rageAt??f:b.growlAt??f);
  return pick('growl',12,elapsed<20?span(elapsed,20,0,3):4+Math.floor((elapsed-20)/6)%8);
 }
 if(b.state==='warning')return pick('huff',12,frame(0,72,12,true));
 if(b.state==='sleep'||b.state==='calm'&&g.visualFrame%900>600)return pick('sleep',12,frame(0,72,12,true));
 return pick('idle',12,frame(0,72,12,true));
}
function frostReinaInPairedSheet(g){
 const enemies=[g.d,...(g.extraFrostWolverines||[]),...(g.extraFrostBears||[])];
 return enemies.some(e=>Boolean(e&&(e.frostWolverine||e.frostBear)&&frostCritterArtFrame(g,e)?.paired));
}
function paintFrostCritter(c,g,e,offset,shadow=true){
 const w=e.frostWolverine,b=e.frostBear,x=e.x-offset,y=FLOOR-e.y;
 const source=w?art.frost?.wolverine?.image:art.frost?.bear?.image;
 const atlas=w?art.frost?.wolverineAtlas?.image:art.frost?.bearAtlas?.image;
 if(shadow)ellipse(c,x,FLOOR-(e.floorY??0)+2,w?39:68,w?5:8,'#17233188');
 if(w?.state==='burrowed'&&!w.move){
  ellipse(c,x,FLOOR-e.floorY+4,35,10,'#e9f5f7');ellipse(c,x-7,FLOOR-e.floorY-1,3,2,'#aef4ff');ellipse(c,x+7,FLOOR-e.floorY-1,3,2,'#aef4ff');
  text(c,'SNOW MOUND',x,FLOOR-e.floorY-22,11,'#e4f5ff','center',true);return;
 }
 const dead=e.hp<=0,fade=dead?clamp(1-(g.frame-(e.defeatAt??g.frame)-(w?44:0))/(w?22:44),0,1):1;
 const h=w?FROST_WOLVERINE.drawHeight:FROST_BEAR.drawHeight;
 const sheet=w?FROST_ATLAS.wolverine:FROST_ATLAS.bear;
 const selected=frostCritterArtFrame(g,e),legacyWidth=atlas?sheet.frames[0][0][2]*sheet.scale:h*(source?source.width/source.height:(w?1.93:1.49));
 const anim=e.frostAnim||(e.frostAnim={stride:0,lastX:e.x,movedAt:-99,lastPaint:-1,moving:false});
 if(anim.lastPaint!==g.visualFrame){
  const dx=Math.abs(e.x-(anim.worldX??e.x));anim.worldX=e.x;anim.lastPaint=g.visualFrame;
  anim.moving=dx>.4&&dx<60;
  if(anim.moving){anim.stride+=dx;anim.movedAt=g.visualFrame;}
 }
 const displayImage=selected?.image;
 c.save();c.globalAlpha*=fade;
 if(e.flash>g.frame&&!(w&&e.frozenUntil>g.frame))c.filter='brightness(1.5) saturate(1.2)';
 c.translate(x,y);c.scale(e.face<0?-1:1,1);
 let sw=legacyWidth;
 if(displayImage){
  const paired=selected.paired,meta=selected.meta,cols=meta?.cols??6;
  const [cellW,cellH]=selected.registration?.cell??meta?.cell??(b?frostBearManifest?.cell:null)??[displayImage.width/cols,displayImage.height/Math.ceil(selected.frames/cols)];
  const scale=h/(w?120:frostBearManifest?.idleHeight??200);
  const index=selected.frame,dx=(index%cols)*cellW,dy=Math.floor(index/cols)*cellH;
  const centerX=selected.registration?.centerX??meta?.centerX??(paired?(w?144:224):b?frostBearManifest?.centerX??cellW/2:cellW/2);
  const baseline=selected.registration?.baseline??meta?.baseline??(paired?(w?304:496):w?240:frostBearManifest?.baseline??368);
  sw=cellW*scale;
  c.drawImage(displayImage,dx,dy,cellW,cellH,-centerX*scale,-baseline*scale,cellW*scale,cellH*scale);
  if(selected.overlay){
   const fx=selected.overlay,fxW=fx.image.width/6,fxH=fx.image.height/Math.ceil(fx.frames/6),fxX=(fx.frame%6)*fxW,fxY=Math.floor(fx.frame/6)*fxH;
   c.drawImage(fx.image,fxX,fxY,fxW,fxH,-fxW*scale/2,-(w?240:368)*scale,fxW*scale,fxH*scale);
  }
 }else if(atlas){
  const frame=frostCritterAtlasFrame(g,e),cell=frostAtlasCell(atlas,frame.row,frame.col,w?8:10);
  c.drawImage(atlas,cell.sx,cell.sy,cell.sw,cell.sh,-sw*.5,-h,sw,h);
 }else if(source){
  const pose=frostCritterPose(g,e),px=pose.pivot*sw;
  c.translate(px,0);c.rotate(pose.rot);c.scale(pose.sx,pose.sy);c.translate(-px,0);
  c.drawImage(source,-sw*.5,-h,sw,h);
  if(pose.claw)paintFrostClaw(c,pose.claw,sw,h);
 }
 if(w&&e.frozenUntil>g.frame&&e.flash>g.frame){
  const crack=[[-16,-66],[-4,-58],[-10,-52],[8,-43],[19,-46]];
  poly(c,crack,'#216098',3);poly(c,crack,'#efffff',1.5);
 }
 c.restore();
 const age=g.visualFrame,move=(w||b)?.move,hold=w?g.ruins?.wolverineHold:g.ruins?.bearHold;
 if(hold?.e===e&&hold.releasingAt==null){
  const px=clamp(x,112,W-112);
  round(c,px-100,y+14,200,26,6,'#1b2922e8');
  text(c,hold.phase==='escape'?'BREAK FREE':hold.phase==='throw'?'THROWN':'MASH BUTTONS · '+Math.min(hold.presses,hold.need)+' / '+hold.need,px,y+31,13,'#f5e3b7','center',true);
 }
 if(b?.state==='growl'||b?.state==='rage'){
  const rage=b.state==='rage',glow=rage?'#ff8148':'#a9efff';
  c.save();c.globalAlpha=.22+.12*Math.sin(age*.16);c.strokeStyle=glow;c.lineWidth=4;c.beginPath();c.ellipse(x,y-h*.48,sw*.52,h*.53,0,0,Math.PI*2);c.stroke();c.restore();
 }
 if(b?.state==='warning'){
  round(c,x-44,y-h-24,88,9,4,'#101b247d');round(c,x-44,y-h-24,88*clamp(b.territory/FROST_BEAR.territory),9,4,'#7fc9e7');
  text(c,'TERRITORY',x,y-h-31,9,'#e8f5fb','center',true);
 }
 if(move&&e.hp>0){
  const ageMove=g.frame-move.start,label=move.id==='lunge'?'LUNGE':move.id==='rake'?'RAKE FLURRY':move.id==='hamstring'?'LOW SWIPE':move.id==='rising'?'RISING CLAW':move.id==='spring'?'LEDGE SPRING':move.id==='latch'?'LEG LATCH':move.id==='charge'?'GLACIAL CHARGE':move.id==='slam'?'ICE SLAM':move.id==='grab'?'HEAD MAUL':move.id.toUpperCase();
  const tell=b?frostBearTell(b,move):move.tell??12;
  round(c,x-60,y-h-28,120,23,7,ageMove<tell?'#5a3025e8':'#243848e8');
  text(c,label,x,y-h-12,10,ageMove<tell?'#ffe4bd':'#e5f7ff','center',true);
 }
}

// Poses come from the move and its phase. Everything turns or squashes around the
// paws, so the animal never leaves the trail unless the tick has moved it there.
const frostEase=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
function frostMovePhase(m,age,tell,active,recover){
 if(age<tell)return {part:'tell',u:tell?age/tell:1};
 if(age<tell+active)return {part:'active',u:(age-tell)/Math.max(1,active)};
 return {part:'recover',u:Math.min(1,(age-tell-active)/Math.max(1,recover))};
}
function frostCritterPose(g,e){
 const f=g.frame,w=e.frostWolverine,b=e.frostBear,a=w||b,m=a?.move;
 const pose={rot:0,sx:1,sy:1,pivot:0,claw:null};
 if(!a||e.hp<=0)return pose;
 const E=frostEase;
 const crouch=u=>{pose.pivot=.35;pose.sy=1-.1*E(u);pose.sx=1+.06*E(u);pose.rot=.04*E(u);};
 const land=u=>{pose.sy=1-.1*(1-E(u));pose.sx=1+.06*(1-E(u));};
 if(w){
  const c=FROST_WOLVERINE;
  if(m){
   const age=f-m.start;
   const spec={lunge:[c.lunge.tell,c.lunge.active,c.lunge.recover],rake:[c.rake.tell,2*c.rake.gap+4,c.rake.recover],
    hamstring:[c.hamstring.tell,c.hamstring.active,c.hamstring.recover],rising:[c.rising.tell,c.rising.active,c.rising.recover],
    spring:[c.spring.tell,c.spring.active,c.spring.recover],latch:[c.latch.tell,c.latch.active,c.latch.recover],
    erupt:[c.burrow.shake,c.burrow.active,c.burrow.recover]}[m.id]??[12,8,20];
   const {part,u}=frostMovePhase(m,age,...spec);
   if(m.id==='rake'){
    pose.pivot=-.38;
    if(part==='tell')pose.rot=-.22*E(u);
    else if(part==='active'){const k=Math.floor((age-spec[0])/c.rake.gap);pose.rot=-.18-.07*(k%2);pose.sx=1.04;
     pose.claw={kind:'rake',u:((age-spec[0])%c.rake.gap)/c.rake.gap};}
    else pose.rot=-.2*(1-E(u));
   }else if(m.id==='rising'||m.id==='spring'||m.id==='erupt'){
    if(part==='tell')crouch(u);
    else if(part==='active'){pose.rot=-.35*Math.cos(Math.PI*u);pose.sx=.95;pose.sy=1.08;
     pose.claw={kind:m.id==='rising'?'up':'slash',u};}
    else land(u);
   }else if(m.id==='latch'){
    if(part==='tell')crouch(u);
    else if(part==='active'){pose.pivot=.35;pose.rot=.1+.04*Math.sin(age*.6);}
    else pose.rot=.1*(1-E(u));
   }else{
    const low=m.id==='hamstring';
    if(part==='tell')crouch(u);
    else if(part==='active'){pose.pivot=.35;pose.rot=low?.14:.07;pose.sx=low?1.06:1.12;pose.sy=low?.88:.93;
     pose.claw={kind:low?'low':'slash',u};}
    else{pose.pivot=.35;pose.rot=(low?.14:.07)*(1-E(u));pose.sx=1+(low?.06:.12)*(1-E(u));pose.sy=1-(low?.12:.07)*(1-E(u));}
   }
  }else if(a.state==='hop')pose.rot=-.12;
  else{pose.sy=1+.015*Math.sin(f*.45);pose.rot=.015*Math.sin(f*.45+1);}
  return pose;
 }
 const c=FROST_BEAR;
 if(b.brokenUntil>f||f<b.stunUntil){pose.pivot=.38;pose.rot=.12;pose.sy=.95;return pose;}
 if(b.state==='growl'){const u=(f-b.growlAt)/14;pose.pivot=-.38;pose.rot=-.4*E(u)+.02*Math.sin(f*.5)*E(u);return pose;}
 if(m){
  const age=f-m.start,tell=frostBearTell(b,m);
  const recover={swipe:c.swipe.recover,double:c.double.recover,slam:c.slam.recover,charge:c.charge.recover,grab:c.grab.miss-c.grab.active}[m.id]??20;
  const {part,u}=frostMovePhase(m,age,tell,frostBearActive(m),recover);
  if(m.id==='slam'){
   pose.pivot=-.38;
   if(part==='tell')pose.rot=-.42*E(u);
   else if(part==='active'){pose.rot=-.42+.5*E(u*2.5);pose.claw={kind:'slam',u};}
   else pose.rot=.08*(1-E(u));
  }else if(m.id==='charge'){
   if(part==='tell'){pose.pivot=.38;pose.rot=.07*E(u);pose.sy=1-.06*E(u);}
   else if(part==='active'){pose.pivot=.38;pose.rot=.05+.03*Math.sin(age*1.05);pose.sx=1.06;pose.sy=.97+.03*Math.abs(Math.sin(age*1.05));}
   else{pose.pivot=.38;pose.rot=.05*(1-E(u));}
  }else if(m.id==='grab'){
   pose.pivot=-.38;
   if(part==='tell')pose.rot=-.28*E(u);
   else if(part==='active')pose.rot=-.2+(m.grabbed?.05*Math.sin(age*.3):0);
   else pose.rot=-.2*(1-E(u));
  }else{
   const second=m.id==='double'&&age-tell>=c.double.gap;
   pose.pivot=-.38;
   if(part==='tell')pose.rot=-.1*E(u);
   else if(part==='active'){pose.rot=second?.1:.08;pose.sx=1.05;
    pose.claw={kind:'swipe',u:m.id==='double'?((age-tell)%c.double.gap)/c.double.gap:u,flip:second};}
   else pose.rot=.08*(1-E(u));
  }
  return pose;
 }
 if(b.state==='pant')pose.sy=1+.025*Math.sin(f*.35);
 else if(b.state==='warning'){pose.pivot=.38;pose.rot=.04;}
 else pose.sy=1+.012*Math.sin(f*.12);
 return pose;
}
function paintFrostClaw(c,claw,sw,h){
 const u=clamp(claw.u,0,1),px=sw*.42,py=-h*.35;
 c.save();c.strokeStyle=`rgba(225,246,255,${(.85*(1-u)).toFixed(3)})`;c.lineWidth=3;c.lineCap='round';
 c.beginPath();
 if(claw.kind==='low'){
  for(let i=0;i<3;i++){c.moveTo(px-20+i*6,-5-i*5);c.lineTo(px+40+u*30+i*6,-5-i*5);}
 }else if(claw.kind==='slam'){
  c.ellipse(sw*.45,0,sw*.3*(.4+u),8*(.4+u),0,0,Math.PI*2);
 }else if(claw.kind==='up'){
  for(let i=0;i<3;i++)c.arc(px,-h*.2,h*.5+i*6,-2.2,-.6);
 }else{
  const r=claw.kind==='swipe'?h*.55:claw.kind==='rake'?h*.35:h*.45;
  const cy=claw.kind==='swipe'?-h*.5:py;
  c.beginPath();
  for(let i=0;i<3;i++){
   const rr=r+(i-1)*7,a0=claw.flip?-.9:-1.1,a1=claw.flip?1.1:.6;
   c.moveTo(sw*.3+rr*Math.cos(a0),cy+rr*Math.sin(a0));c.arc(sw*.3,cy,rr,a0,a1);
  }
 }
 c.stroke();c.restore();
}
