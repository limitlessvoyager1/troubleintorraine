// Frostspire wildlife encounters. Timings are simulation frames at 60 Hz.
const FROST_WOLVERINE=Object.freeze({
 hp:38,height:58,drawHeight:75,radius:58,walk:290,dash:520,notice:420,burrowWake:260,
 lunge:{tell:10,active:14,recover:18,range:220,damage:.06},
 reach:{lunge:115,rake:110,hamstring:122,rising:105,spring:112,latch:96,erupt:96},
 rake:{tell:8,gap:7,recover:22,range:110,damage:.04},
 hamstring:{tell:12,active:6,recover:20,range:126,damage:.05,trip:30},
 rising:{tell:9,active:7,recover:26,range:90,damage:.07},
 spring:{tell:14,active:10,recover:24,range:200,damage:.06},
 latch:{tell:10,active:6,recover:80,range:70,damage:.03,every:20,bites:4},
 burrow:{shake:16,active:8,recover:30,damage:.07},
 frenzy:{below:.4,speed:1.2}
});
const FROST_BEAR=Object.freeze({
 hp:190,height:150,standHeight:205,drawHeight:150,radius:100,stagger:{limit:60,frames:50},walk:120,leash:600,
 zones:{far:520,close:300,calm:420},territory:240,
 growl:{frames:90,taken:1.5},rage:{frames:480,tell:.7,speed:1.3,pant:60,lastStand:.3},
 reach:{swipe:178,double:172,slam:160,grab:150,gnaw:150},hold:{offset:118,presses:18,firePresses:10,throw:260},
 swipe:{tell:26,active:8,recover:34,range:150,damage:.16},
 double:{tell:22,gap:16,recover:36,range:140,damage:[.12,.14]},
 slam:{tell:34,active:10,recover:44,range:120,damage:.22,wave:200,waveDamage:.08},
 charge:{tell:30,max:70,recover:40,speed:760,damage:.18,wallStun:90},
 grab:{tell:18,active:8,miss:50,range:140,damage:.06,every:40,bites:4}
});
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
 return Math.abs(e.x-before)>.1;
}
function frostHitHero(g,e,damage,force,dir,name,range,launch=0,element='normal'){
 const p=g.p,gap=(p.x-e.x)*dir;
 if(gap < -enemyRadius(e)*.65 || gap > range || p.y-e.y < -12 || p.y-e.y > enemyHeight(e)+75)return false;
 const hit=g.applyDamage('hero',p.max*damage,force,dir,name,launch,element,0,e);
 return Boolean(hit);
}
function beginFrostMove(e,id,frame,dir){
 const ai=e.frostWolverine||e.frostBear;
 const cfg=(e.frostWolverine?FROST_WOLVERINE:FROST_BEAR)[id];
 ai.move={id,start:frame,dir,hit:false,hits:0,origin:e.x,tell:cfg?.tell??cfg?.shake??12};ai.state='attack';e.face=dir;
}
function tickFrostWolverine(g,e){
 const a=e.frostWolverine,p=g.p,f=g.frame,c=FROST_WOLVERINE;
 frostBeastFloor(g,e);
 if(e.hp<=0){a.move=null;a.state='dead';return;}
 frostBeastRecoil(g,e,1);
 const m0=a.move,age0=m0?f-m0.start:0;
 const raking=m0?.id==='rake'&&age0>=c.rake.tell&&age0<=c.rake.tell+2*c.rake.gap;
 if(raking){e.stagger=0;e.down=0;}
 if(e.frozenUntil>f||e.stagger>f||e.down>f){
  if(a.move){a.move=null;a.ready=Math.max(a.ready,f+20);}
  if(a.state==='attack')a.state='stalk';
  return;
 }
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face||1;
 const frenzy=e.hp/e.max<=c.frenzy.below;
 if(a.state==='burrowed'){
  if(gap<=c.burrowWake||e.burrowHit){a.burrowed=false;beginFrostMove(e,'erupt',f,dir);a.move.start-=c.burrow.shake;}
  return;
 }
 if(a.move){
  const m=a.move,age=f-m.start,fast=frenzy?c.frenzy.speed:1;
  if(m.id==='erupt'){
   if(age>=c.burrow.shake&&age<c.burrow.shake+c.burrow.active&&!m.hit){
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
    m.hit=frostHitHero(g,e,c.lunge.damage,390,dir,'Wolverine lunge slash',c.reach.lunge,100);
   }
   if(age>=c.lunge.tell+c.lunge.active+c.lunge.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='rake'){
   const first=c.rake.tell;
   for(let i=0;i<3;i++)if(age===first+i*c.rake.gap&&!m.spent?.includes(i)){
    (m.spent??=[]).push(i);if(frostHitHero(g,e,c.rake.damage,70,dir,'Rake flurry',c.reach.rake,0,'ice')){
     g.p.recoil=dir*155;g.fx('guardSpark',p.x,p.y+32,{life:13,dir});
    }
   }
   if(age>=first+2*c.rake.gap+c.rake.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='hamstring'){
   if(age>=c.hamstring.tell&&age<c.hamstring.tell+c.hamstring.active&&!m.hit){
    m.hit=true;if(frostHitHero(g,e,c.hamstring.damage,115,dir,'Hamstring swipe',c.reach.hamstring,0,'ice'))p.down=Math.max(p.down,f+c.hamstring.trip);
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
    if(t>=4&&!m.hit&&frostHitHero(g,e,c.spring.damage,325,m.dir,'Ledge spring claws',c.reach.spring,180,'ice'))m.hit=true;
   }
   if(age>=c.spring.tell+c.spring.active+c.spring.recover){a.move=null;a.state='hop';a.ready=f+44;a.hopUntil=f+14;}
  }else if(m.id==='latch'){
   const t=age-c.latch.tell;
   if(t>=0&&t%c.latch.every===0&&t/c.latch.every<c.latch.bites){
    if(frostHitHero(g,e,c.latch.damage,42,dir,'Leg latch bite',c.reach.latch,0,'ice')){m.hits++;p.down=Math.max(p.down,f+8);}
   }
   if(age>=c.latch.tell+c.latch.recover){a.move=null;a.state='hop';a.ready=f+45;a.hopUntil=f+14;}
  }
  return;
 }
 if(a.state==='hop'){
  if(f<a.hopUntil){frostBeastMove(g,e,-dir*145);return;}
  a.state='stalk';
 }
 if(g.options.ai==='idle'||!p.hp||f<a.ready)return;
 e.face=dir;
 if(gap>c.notice)return;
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
function frostBearActive(m){
 const c=FROST_BEAR;
 return {swipe:c.swipe.active,double:c.double.gap+8,slam:c.slam.active,charge:c.charge.max,grab:c.grab.miss}[m.id]??10;
}
// The bear holds Reina at its jaws: she mashes any button to break free (fewer in Fire
// Form), otherwise it gnaws up to four times and throws her.
function beginBearHold(g,e){
 const p=g.p,c=FROST_BEAR;
 g.ruins.bearHold={e,at:g.frame,presses:0,bites:0,need:g.currentGem?.()==='fire'?c.hold.firePresses:c.hold.presses};
 Object.assign(p,{move:null,leap:null,vy:0,recoil:0,speed:0,stagger:0});
 g.log?.('Grabbed · mash buttons to break free');
}
function frostBearInput(g,kind,pressed){
 const hold=g.ruins?.bearHold;
 if(!hold)return false;
 if(pressed)hold.presses++;
 return true;
}
function bearHoldPoint(g,e){return clamp(e.x+e.face*FROST_BEAR.hold.offset,W+35,W*2-30);}
function tickBearHold(g,e){
 const hold=g.ruins.bearHold,p=g.p,f=g.frame,c=FROST_BEAR,age=f-hold.at;
 if(!hold||hold.e!==e)return;
 p.x=bearHoldPoint(g,e);p.y=p.floorY??p.y;p.vy=0;p.speed=0;p.recoil=0;p.move=null;p.leap=null;
 p.down=Math.max(p.down||0,f+4);
 if(age>0&&age%c.grab.every===0&&hold.bites<c.grab.bites){
  hold.bites++;g.applyDamage('hero',p.max*c.grab.damage,0,e.face,'Polar bear gnaw',0,'normal',0,e);g.sound?.('marshSnap');
 }
 if(hold.presses>=hold.need){releaseBearHold(g,e,false);return;}
 if(p.hp<=0||hold.bites>=c.grab.bites&&age>=c.grab.every*c.grab.bites+12)releaseBearHold(g,e,true);
}
function releaseBearHold(g,e,thrown){
 const p=g.p,b=e.frostBear,f=g.frame,dir=e.face||1;
 g.ruins.bearHold=null;
 if(thrown){
  Object.assign(p,{down:f+42,fallAt:f,fallDir:dir,downStart:f,downDir:dir,downLanded:false,vy:161,recoil:dir*FROST_BEAR.hold.throw,leap:null,move:null});
  b.ready=f+40;
 }else{
  // she wrenches free: a short shove apart and the bear needs a moment to reset
  p.down=0;p.recoil=dir*220;b.stunUntil=Math.max(b.stunUntil||0,f+36);
 }
 if(b.move?.id==='grab'){b.move=null;b.state='hostile';b.attacks++;}
}
function startBearRage(g,e){
 const b=e.frostBear,f=g.frame;b.rageUntil=f+FROST_BEAR.rage.frames;b.provokedUntil=b.rageUntil;
 b.state='rage';b.move=null;b.territory=0;g.fx('dust',e.x,e.y,{life:44});g.sound?.('ruinsSlab');
}
function tickFrostBear(g,e){
 const b=e.frostBear,p=g.p,f=g.frame,c=FROST_BEAR;
 frostBeastFloor(g,e);
 if(e.hp<=0){if(g.ruins?.bearHold?.e===e)releaseBearHold(g,e,false);b.move=null;b.state='dead';return;}
 frostBeastRecoil(g,e,.45);
 if(g.ruins?.bearHold?.e===e&&(f<b.stunUntil||b.brokenUntil>f||e.frozenUntil>f))releaseBearHold(g,e,false);
 if(f<b.stunUntil){b.move=null;return;}
 if(b.brokenUntil>f){b.move=null;return;}
 if(e.stagger>f||e.down>f){
  const m0=b.move,scale0=b.rageUntil>f?c.rage.tell:1,start0=m0?Math.ceil(m0.tell*scale0):0,age0=m0?f-m0.start:0;
  const armored=b.state==='rage'||m0&&(m0.id==='charge'||age0>=start0*.5&&age0<start0+frostBearActive(m0));
  e.down=0;
  if(armored)e.stagger=0;
  else{b.move=null;if(b.state==='attack')b.state='hostile';b.ready=Math.max(b.ready,f+14);return;}
 }
 if(e.frozenUntil>f){b.move=null;return;}
 if(e.hp/e.max<=c.rage.lastStand&&!b.lastStand){b.lastStand=true;startBearRage(g,e);}
 if(b.rageUntil>f)b.state='rage';
 else if(b.pantUntil>f)b.state='pant';
 else if(b.state==='rage'||b.state==='pant')b.state='hostile';
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face||1;
 const rage=b.rageUntil>f, tellScale=rage?c.rage.tell:1,speedScale=rage?c.rage.speed:1;
 if(b.state==='growl'){
  if(gap>c.zones.calm){b.state='calm';b.territory=0;b.move=null;return;}
  if(f-b.growlAt>=c.growl.frames){b.state='hostile';b.ready=f+15;}
  return;
 }
 if(b.move){
  const m=b.move,age=f-m.start,activeStart=Math.ceil(m.tell*tellScale);
  if(m.id==='swipe'){
   if(age>=activeStart&&age<activeStart+c.swipe.active&&!m.hit){m.hit=true;frostHitHero(g,e,c.swipe.damage,500,dir,'Polar bear heavy swipe',c.reach.swipe,185,'normal');}
   if(age>=activeStart+c.swipe.active+c.swipe.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='double'){
   for(let i=0;i<2;i++){const at=activeStart+i*c.double.gap;if(age===at){const hit=frostHitHero(g,e,c.double.damage[i],i?590:380,dir,'Polar bear double claw',c.reach.double,i?165:0,'normal');m.hits++;if(hit)e.face=dir;}}
   if(age>=activeStart+c.double.gap+c.double.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='slam'){
   const active=age-activeStart;
   if(active===2&&!m.hit){m.hit=true;
    if(frostHitHero(g,e,c.slam.damage,620,dir,'Rearing ice slam',c.reach.slam,210,'ice'))p.down=Math.max(p.down,f+26);
    g.fx('dust',e.x,e.y,{life:34});
   }
   if(active===4&&!m.wave){m.wave=true;g.fx('dust',e.x+dir*145,e.y,{life:27,dir});
    if(Math.abs(p.x-e.x)<=c.slam.wave&&p.y-e.y<30&&onFloor(p))frostHitHero(g,e,c.slam.waveDamage,235,dir,'Slam shockwave',c.slam.wave,0,'ice');
   }
   if(age>=activeStart+c.slam.active+c.slam.recover){b.move=null;b.state='hostile';b.ready=f+25;b.attacks++;}
  }else if(m.id==='charge'){
   const active=age-activeStart;
   if(active>=0&&active<c.charge.max){
    const old=e.x;frostBeastMove(g,e,dir*c.charge.speed*speedScale);
    if(Math.abs(e.x-old)<2){b.stunUntil=f+c.charge.wallStun;b.move=null;b.state='stun';g.fx('dust',e.x,e.y,{life:46});g.sound?.('earthCrash');return;}
    // once it connects the bear skids to a stop instead of running on through her
    if(!m.hit&&Math.abs(p.x-e.x)<c.radius+44&&p.y-e.y<110){m.hit=true;frostHitHero(g,e,c.charge.damage,680,dir,'Polar bear charge',c.radius+60,280,'normal');m.start=f-activeStart-c.charge.max;}
   }
   if(age>=activeStart+c.charge.max+c.charge.recover){b.move=null;b.state='hostile';b.ready=f+22;b.attacks++;}
  }else if(m.id==='grab'){
   const active=age-activeStart;
   if(active>=0&&active<c.grab.active&&!m.hit&&Math.abs(p.x-e.x)<=c.reach.grab&&p.y-e.y<90&&p.hp>0&&!(p.down>f)&&!g.ruins.bearHold){
    m.hit=m.grabbed=true;beginBearHold(g,e);
   }
   if(m.grabbed){tickBearHold(g,e);return;}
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
 if(gap>c.reach.swipe-6){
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
   spring:[c.spring.tell,c.spring.active,c.spring.recover],latch:[c.latch.tell,c.latch.every*c.latch.bites,20],
   erupt:[c.burrow.shake,c.burrow.active,c.burrow.recover]}[m.id]??[12,8,20];
  return {id:m.id,...frostMovePhase(m,age,...spec)};
 }
 const c=FROST_BEAR,tell=Math.ceil(m.tell*(b.rageUntil>f?c.rage.tell:1));
 const recover={swipe:c.swipe.recover,double:c.double.recover,slam:c.slam.recover,charge:c.charge.recover,grab:20}[m.id]??20;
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
   const tell=Math.ceil(m.tell*(b.rageUntil>f?c.rage.tell:1)),age=f-m.start,t=age-tell,act=frostBearActive(m);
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
function frostCritterArtFrame(g,e){
 const w=e.frostWolverine,b=e.frostBear,ai=w||b,m=ai?.move,f=g.frame,age=m?f-m.start:0;
 const key=name=>name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
 const pick=(name,frames,frame,paired=false,loopSection=null,fx=false)=>{
  const title=name=>{const camel=key(name);return camel[0].toUpperCase()+camel.slice(1);};
  const assetKey=w?'wolverine'+title(name):name.startsWith('maul-')?'bearMaul'+title(name.slice(5)):'bear'+title(name);
  const image=art.frost?.[assetKey]?.image;
  const index=paired&&loopSection&&frame>loopSection[1]?loopSection[0]+((Math.floor(frame)-loopSection[0])%(loopSection[1]-loopSection[0]+1)):frame;
  return image?{image,frames,frame:clamp(Math.floor(index),0,frames-1),paired,loopSection,fx}:null;
 };
 const frame=(age,duration,count,loop=false)=>loop?Math.floor(g.visualFrame/6)%count:Math.floor(clamp(age/Math.max(1,duration),0,.9999)*count);
 const form=['normal','fire','ice','storm','magnetic','earth'].includes(g.currentGem?.())?g.currentGem(): 'normal';
 const held=g.ruins?.bearHold?.e===e;
 if(e.hp<=0)return pick('defeat',12,frame(f-(e.defeatAt??f),44,12));
 if(w){
  if(m?.id==='latch'&&m.hits>0){
   const recovering=age>=FROST_WOLVERINE.latch.tell+FROST_WOLVERINE.latch.every*FROST_WOLVERINE.latch.bites;
   const latchFrame=recovering?10+Math.min(1,age-(FROST_WOLVERINE.latch.tell+FROST_WOLVERINE.latch.every*FROST_WOLVERINE.latch.bites)):age<FROST_WOLVERINE.latch.tell?Math.floor(age/Math.max(1,FROST_WOLVERINE.latch.tell)*3):3+((age-FROST_WOLVERINE.latch.tell)%7);
   const paired=pick('latch-'+form,12,latchFrame,true,recovering?null:[3,9]);
   if(paired)return paired;
  }
  if(e.frozenUntil>f||e.stagger>f||e.down>f)return pick('hurt',6,frame(g.visualFrame,12,6,true));
  if(m){
   const spans={erupt:FROST_WOLVERINE.burrow.shake+FROST_WOLVERINE.burrow.active+FROST_WOLVERINE.burrow.recover,
    lunge:FROST_WOLVERINE.lunge.tell+FROST_WOLVERINE.lunge.active+FROST_WOLVERINE.lunge.recover,
    rake:FROST_WOLVERINE.rake.tell+2*FROST_WOLVERINE.rake.gap+4+FROST_WOLVERINE.rake.recover,
    hamstring:FROST_WOLVERINE.hamstring.tell+FROVERINE_ACTIVE()+FROST_WOLVERINE.hamstring.recover,
    rising:FROST_WOLVERINE.rising.tell+FROST_WOLVERINE.rising.active+FROST_WOLVERINE.rising.recover,
    spring:FROST_WOLVERINE.spring.tell+FROST_WOLVERINE.spring.active+FROST_WOLVERINE.spring.recover};
   const count=m.id==='hop'?6:12,duration=spans[m.id]||14;
   return pick(m.id,count,frame(age,duration,count));
  }
  if(ai.state==='hop'||e.y>e.floorY+10)return pick('hop',6,frame(f-(ai.hopUntil??f-14)+14,14,6,true));
  const moving=Boolean(e.frostAnim?.moving);
  return pick(moving?'walk':'idle',12,frame(0,72,12,true));
 }
 if(held){
  const holdAge=Math.max(0,f-g.ruins.bearHold.at),releasing=g.ruins.bearHold.bites>=FROST_BEAR.grab.bites&&holdAge>=FROST_BEAR.grab.every*FROST_BEAR.grab.bites;
  const maulFrame=releasing?16+Math.min(7,holdAge-FROST_BEAR.grab.every*FROST_BEAR.grab.bites):holdAge;
  const paired=pick('maul-'+form,24,maulFrame,true,releasing?null:[4,15]);
  if(paired)return paired;
 }
 if(e.frozenUntil>f||e.stagger>f||e.down>f)return pick('stagger',6,frame(g.visualFrame,12,6,true));
 if(b.state==='stun')return pick('stun',12,frame(f,72,12,true));
 if(m){
  const tell=Math.ceil((m.tell??12)*(b.rageUntil>f?FROST_BEAR.rage.tell:1)),active=frostBearActive(m),recover=m.id==='swipe'?FROST_BEAR.swipe.recover:m.id==='double'?FROST_BEAR.double.recover:m.id==='slam'?FROST_BEAR.slam.recover:m.id==='charge'?FROST_BEAR.charge.recover:m.id==='grab'?FROST_BEAR.grab.miss:12;
  if(m.id==='grab'){
   if(m.grabbed||held){
    const holdAge=held?f-g.ruins.bearHold.at:age,releasing=held&&g.ruins.bearHold.bites>=FROST_BEAR.grab.bites&&holdAge>=FROST_BEAR.grab.every*FROST_BEAR.grab.bites;
    const maulFrame=releasing?16+Math.min(7,holdAge-FROST_BEAR.grab.every*FROST_BEAR.grab.bites):holdAge;
    const paired=pick('maul-'+form,24,maulFrame,true,releasing?null:[4,15]);
    if(paired)return paired;
   }
   return pick('grab-miss',6,frame(age,tell+FROST_BEAR.grab.miss,6));
  }
  if(m.id==='charge'){
   if(age<tell)return pick('charge-start',6,frame(age,tell,6));
   if(age<tell+active)return pick('charge-run',12,frame(age-tell,Math.max(1,active),12,true));
   const impact=pick('charge-stop-fx',12,age-tell-active,false,null,true);
   const stop=pick('charge-stop',6,frame(age-tell-active,recover,6));
   if(age<tell+active+12&&impact&&stop)return {...stop,overlay:impact};
   return stop;
  }
  const current=pick(m.id,12,frame(age,tell+active+recover,12));
  if(m.id==='slam'&&age>=tell+2&&age<=tell+10){
   const effect=pick('slam-fx',12,age-tell-2,false,null,true);
   if(effect&&current)return {...current,overlay:effect};
  }
  return current;
 }
 if(b.state==='dead')return pick('defeat',12,11);
 if(b.state==='pant')return pick('pant',12,frame(0,72,12,true));
 if(b.state==='rage'||b.state==='growl')return pick('growl',12,frame(0,72,12,true));
 if(b.state==='warning')return pick('huff',12,frame(0,72,12,true));
 if(b.state==='stun')return pick('stun',12,frame(0,72,12,true));
 if(b.state==='sleep')return pick('sleep',12,frame(0,72,12,true));
 if(b.state==='calm'&&g.visualFrame%900>600)return pick('sleep',12,frame(0,72,12,true));
 return pick(e.frostAnim?.moving?'walk':'idle',12,frame(0,72,12,true));
}
function FROVERINE_ACTIVE(){return FROST_WOLVERINE.hamstring.active;}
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
 const dead=e.hp<=0,fade=dead?clamp(1-(g.frame-(e.defeatAt??g.frame))/44,0,1):1;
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
 if(e.flash>g.frame)c.filter='brightness(1.5) saturate(1.2)';
 c.translate(x,y);c.scale(e.face<0?-1:1,1);
 let sw=legacyWidth;
 if(displayImage){
  const paired=selected.paired,cols=6,cellW=displayImage.width/cols,cellH=displayImage.height/Math.ceil(selected.frames/cols),scale=h/(w?120:200);
  const index=selected.frame,dx=(index%cols)*cellW,dy=Math.floor(index/cols)*cellH;
  const centerX=paired?(w?144:224):cellW/2,baseline=paired?(w?304:496):(w?240:368);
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
 c.restore();
 const age=g.visualFrame,move=(w||b)?.move,hold=g.ruins?.bearHold;
 if(b&&hold?.e===e){
  const px=clamp(x,112,W-112);
  round(c,px-100,y+14,200,26,6,'#1b2922e8');
  text(c,'MASH BUTTONS · '+Math.min(hold.presses,hold.need)+' / '+hold.need,px,y+31,13,'#f5e3b7','center',true);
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
  const ageMove=g.frame-move.start,label=move.id==='lunge'?'LUNGE':move.id==='rake'?'RAKE FLURRY':move.id==='hamstring'?'LOW SWIPE':move.id==='rising'?'RISING CLAW':move.id==='spring'?'LEDGE SPRING':move.id==='latch'?'HEAD LATCH':move.id==='charge'?'GLACIAL CHARGE':move.id==='slam'?'ICE SLAM':move.id==='grab'?'HEAD MAUL':move.id.toUpperCase();
  const tell=move.id==='charge'?FROST_BEAR.charge.tell:move.tell??12;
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
    spring:[c.spring.tell,c.spring.active,c.spring.recover],latch:[c.latch.tell,c.latch.every*c.latch.bites,20],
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
  const age=f-m.start,tell=Math.ceil(m.tell*(b.rageUntil>f?c.rage.tell:1));
  const recover={swipe:c.swipe.recover,double:c.double.recover,slam:c.slam.recover,charge:c.charge.recover,grab:20}[m.id]??20;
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
