// Frostspire wildlife encounters. Timings are simulation frames at 60 Hz.
const FROST_WOLVERINE=Object.freeze({
 hp:38,height:58,drawHeight:75,radius:40,walk:290,dash:520,notice:420,burrowWake:260,
 lunge:{tell:10,active:8,recover:18,range:220,damage:.06},
 rake:{tell:8,gap:7,recover:22,range:110,damage:.04},
 hamstring:{tell:12,active:6,recover:20,range:140,damage:.05,trip:30},
 rising:{tell:9,active:7,recover:26,range:90,damage:.07},
 spring:{tell:14,active:10,recover:24,range:200,damage:.06},
 latch:{tell:10,active:6,recover:80,range:70,damage:.03,every:20,bites:4},
 burrow:{shake:16,active:8,recover:30,damage:.07},
 frenzy:{below:.4,speed:1.2}
});
const FROST_BEAR=Object.freeze({
 hp:190,height:150,standHeight:205,drawHeight:150,radius:78,stagger:{limit:60,frames:50},walk:120,leash:600,
 zones:{far:520,close:300,calm:420},territory:240,
 growl:{frames:90,taken:1.5},rage:{frames:480,tell:.7,speed:1.3,pant:60,lastStand:.3},
 swipe:{tell:26,active:8,recover:34,range:150,damage:.16},
 double:{tell:22,gap:16,recover:36,range:140,damage:[.12,.14]},
 slam:{tell:34,active:10,recover:44,range:120,damage:.22,wave:200,waveDamage:.08},
 charge:{tell:30,max:70,recover:40,speed:760,damage:.18,wallStun:90},
 grab:{tell:18,active:8,miss:50,range:110,damage:.06,every:40,bites:4}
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
 g.travel(e,r*weight,W+35,W*2-30);frostBeastFloor(g,e);e.recoil=r*.82;
}
function frostBeastMove(g,e,speed){
 const min=W+35,max=W*2-30,before=e.x;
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
    m.hit=true;frostHitHero(g,e,c.burrow.damage,480,dir,'Snow-burrow ambush',85,260,'ice');
    g.fx('dust',e.x,e.y,{life:32,dir});g.sound?.('statueFall');
   }
   if(age>=c.burrow.shake+c.burrow.active+c.burrow.recover){a.move=null;a.state='stalk';a.ready=f+30;}
   return;
  }
  if(m.id==='lunge'){
   if(age>=c.lunge.tell&&age<c.lunge.tell+c.lunge.active){frostBeastMove(g,e,dir*c.dash*fast);if(!m.hit)m.hit=frostHitHero(g,e,c.lunge.damage,390,dir,'Wolverine lunge slash',c.lunge.range,100);}
   if(age>=c.lunge.tell+c.lunge.active+c.lunge.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='rake'){
   const first=c.rake.tell;
   for(let i=0;i<3;i++)if(age===first+i*c.rake.gap&&!m.spent?.includes(i)){
    (m.spent??=[]).push(i);if(frostHitHero(g,e,c.rake.damage,70,dir,'Rake flurry',c.rake.range,0,'ice')){
     g.p.recoil=dir*155;g.fx('guardSpark',p.x,p.y+32,{life:13,dir});
    }
   }
   if(age>=first+2*c.rake.gap+c.rake.recover){a.move=null;a.state='hop';a.ready=f+34;a.hopUntil=f+14;}
  }else if(m.id==='hamstring'){
   if(age>=c.hamstring.tell&&age<c.hamstring.tell+c.hamstring.active&&!m.hit){
    m.hit=true;if(frostHitHero(g,e,c.hamstring.damage,115,dir,'Hamstring swipe',c.hamstring.range,0,'ice'))p.down=Math.max(p.down,f+c.hamstring.trip);
   }
   if(age>=c.hamstring.tell+c.hamstring.active+c.hamstring.recover){a.move=null;a.state='hop';a.ready=f+30;a.hopUntil=f+14;}
  }else if(m.id==='rising'){
   const t=age-c.rising.tell;
   if(t>=0&&t<c.rising.active)e.y=e.floorY+88*Math.sin(Math.PI*(t+1)/c.rising.active);
   if(t===2&&!m.hit){m.hit=true;frostHitHero(g,e,c.rising.damage,420,dir,'Rising claw',c.rising.range,390,'ice');}
   if(age>=c.rising.tell+c.rising.active+c.rising.recover){a.move=null;a.state='hop';a.ready=f+42;a.hopUntil=f+14;}
  }else if(m.id==='spring'){
   const t=age-c.spring.tell;
   if(t>=0&&t<c.spring.active){
    const u=(t+1)/c.spring.active;e.y=e.floorY+145*Math.sin(Math.PI*u);
    g.travel(e,m.dir*190,W+35,W*2-30);
    if(t===4&&!m.hit){m.hit=true;frostHitHero(g,e,c.spring.damage,325,m.dir,'Ledge spring claws',c.spring.range,180,'ice');}
   }
   if(age>=c.spring.tell+c.spring.active+c.spring.recover){a.move=null;a.state='hop';a.ready=f+44;a.hopUntil=f+14;}
  }else if(m.id==='latch'){
   const t=age-c.latch.tell;
   if(t>=0&&t%c.latch.every===0&&t/c.latch.every<c.latch.bites){
    if(frostHitHero(g,e,c.latch.damage,42,dir,'Leg latch bite',c.latch.range,0,'ice')){m.hits++;p.down=Math.max(p.down,f+8);}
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
function startBearRage(g,e){
 const b=e.frostBear,f=g.frame;b.rageUntil=f+FROST_BEAR.rage.frames;b.provokedUntil=b.rageUntil;
 b.state='rage';b.move=null;b.territory=0;g.fx('dust',e.x,e.y,{life:44});g.sound?.('ruinsSlab');
}
function tickFrostBear(g,e){
 const b=e.frostBear,p=g.p,f=g.frame,c=FROST_BEAR;
 frostBeastFloor(g,e);
 if(e.hp<=0){b.move=null;b.state='dead';return;}
 frostBeastRecoil(g,e,.45);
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
   if(age>=activeStart&&age<activeStart+c.swipe.active&&!m.hit){m.hit=true;frostHitHero(g,e,c.swipe.damage,500,dir,'Polar bear heavy swipe',c.swipe.range,185,'normal');}
   if(age>=activeStart+c.swipe.active+c.swipe.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='double'){
   for(let i=0;i<2;i++){const at=activeStart+i*c.double.gap;if(age===at){const hit=frostHitHero(g,e,c.double.damage[i],i?590:380,dir,'Polar bear double claw',c.double.range,i?165:0,'normal');m.hits++;if(hit)e.face=dir;}}
   if(age>=activeStart+c.double.gap+c.double.recover){b.move=null;b.state='hostile';b.ready=f+18;b.attacks++;}
  }else if(m.id==='slam'){
   const active=age-activeStart;
   if(active===2&&!m.hit){m.hit=true;
    if(frostHitHero(g,e,c.slam.damage,620,dir,'Rearing ice slam',c.slam.range,210,'ice'))p.down=Math.max(p.down,f+26);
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
    if(!m.hit&&Math.abs(p.x-e.x)<c.radius+44&&p.y-e.y<110){m.hit=true;frostHitHero(g,e,c.charge.damage,680,dir,'Polar bear charge',c.radius+60,280,'normal');}
   }
   if(age>=activeStart+c.charge.max+c.charge.recover){b.move=null;b.state='hostile';b.ready=f+22;b.attacks++;}
  }else if(m.id==='grab'){
   const active=age-activeStart;
   if(active===0&&!m.hit){m.hit=true;if(Math.abs(p.x-e.x)<c.grab.range+25&&p.y-e.y<90){b.heldUntil=f+c.grab.miss;p.down=Math.max(p.down,f+18);m.grabbed=true;}}
   if(m.grabbed&&active>0&&active%c.grab.every===0&&m.hits<c.grab.bites){m.hits++;frostHitHero(g,e,c.grab.damage,100,dir,'Polar bear gnaw',c.grab.range,0,'normal');}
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
 if(gap>205){
  if(gap>300&&b.attacks%2===0){beginFrostMove(e,'charge',f,dir);b.move.tell=c.charge.tell;}
  else frostBeastMove(g,e,dir*c.walk*speedScale);
  return;
 }
 let id;
 if(gap<c.grab.range)id=b.attacks%3===2?'grab':'slam';
 else if(gap<155)id=b.attacks%2?'double':'swipe';
 else id='charge';
 const tell={swipe:c.swipe.tell,double:c.double.tell,slam:c.slam.tell,charge:c.charge.tell,grab:c.grab.tell}[id];
 beginFrostMove(e,id,f,dir);b.move.tell=tell;
}
function paintFrostCritter(c,g,e,offset,shadow=true){
 const w=e.frostWolverine,b=e.frostBear,a=w||b,x=e.x-offset,y=FLOOR-e.y;
 const source=w?art.frost?.wolverine?.image:art.frost?.bear?.image;
 if(shadow)ellipse(c,x,FLOOR-(e.floorY??0)+2,w?39:68,w?5:8,'#17233188');
 if(w?.state==='burrowed'){
  ellipse(c,x,FLOOR-e.floorY+4,35,10,'#e9f5f7');ellipse(c,x-7,FLOOR-e.floorY-1,3,2,'#aef4ff');ellipse(c,x+7,FLOOR-e.floorY-1,3,2,'#aef4ff');
  text(c,'SNOW MOUND',x,FLOOR-e.floorY-22,11,'#e4f5ff','center',true);return;
 }
 if(!source)return;
 const age=g.visualFrame,dead=e.hp<=0,fade=dead?clamp(1-(g.frame-(e.defeatAt??g.frame))/44,0,1):1;
 const move=a.move;
 const h=w?FROST_WOLVERINE.drawHeight:FROST_BEAR.drawHeight;
 const sw=h*source.width/source.height,breath=!dead&&Math.sin(age*.12)>0.82;
 c.save();c.globalAlpha*=fade;
 if(e.flash>g.frame)c.filter='brightness(1.5) saturate(1.2)';
 const hitLean=e.hurtAt&&g.frame-e.hurtAt<7?Math.sin((g.frame-e.hurtAt)*.45)*.09:0;
 const pose=frostCritterPose(g,e),px=pose.pivot*sw;
 c.translate(x,y);c.scale(e.face<0?-1:1,1);
 c.translate(px,0);c.rotate(pose.rot+hitLean);c.scale(pose.sx,pose.sy);c.translate(-px,0);
 c.drawImage(source,-sw*.5,-h,sw,h);
 if(pose.claw)paintFrostClaw(c,pose.claw,sw,h);
 c.restore();
 if(b?.state==='growl'||b?.state==='rage'){
  const rage=b.state==='rage',glow=rage?'#ff8148':'#a9efff';
  c.save();c.globalAlpha=.22+.12*Math.sin(age*.16);c.strokeStyle=glow;c.lineWidth=4;c.beginPath();c.ellipse(x,y-h*.48,sw*.52,h*.53,0,0,Math.PI*2);c.stroke();c.restore();
 }
 if(b?.state==='warning'){
  round(c,x-44,y-h-24,88,9,4,'#101b247d');round(c,x-44,y-h-24,88*clamp(b.territory/FROST_BEAR.territory),9,4,'#7fc9e7');
  text(c,'TERRITORY',x,y-h-31,9,'#e8f5fb','center',true);
 }
 if(move&&e.hp>0){
  const ageMove=g.frame-move.start,label=move.id==='lunge'?'LUNGE':move.id==='rake'?'RAKE FLURRY':move.id==='hamstring'?'LOW SWIPE':move.id==='rising'?'RISING CLAW':move.id==='spring'?'LEDGE SPRING':move.id==='latch'?'LEG LATCH':move.id==='charge'?'GLACIAL CHARGE':move.id==='slam'?'ICE SLAM':move.id==='grab'?'GRAB AND GNAW':move.id.toUpperCase();
  const tell=move.id==='charge'?FROST_BEAR.charge.tell:move.tell??12;
  round(c,x-60,y-h-28,120,23,7,ageMove<tell?'#5a3025e8':'#243848e8');
  text(c,label,x,y-h-12,10,ageMove<tell?'#ffe4bd':'#e5f7ff','center',true);
 }
 if(breath&&!dead){
  c.save();c.globalAlpha=.18;c.fillStyle='#d8f5ff';c.beginPath();c.ellipse(x+e.face*sw*.52,y-h*.63,19,7,-.2,0,Math.PI*2);c.fill();c.restore();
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
