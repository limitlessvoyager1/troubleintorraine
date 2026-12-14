// Frostspire wildlife encounters. Timings are simulation frames at 60 Hz.
const FROST_WOLVERINE=Object.freeze({
 hp:38,height:58,radius:40,walk:290,dash:520,notice:420,burrowWake:260,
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
 hp:190,height:150,standHeight:205,radius:78,walk:120,leash:600,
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
 e.floorY=e.y=floor;e.vy=e.recoil=0;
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
 if(e.frozenUntil>f||e.stagger>f||e.down>f){a.move=null;return;}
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
    e.x+=m.dir*190*DT;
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
function startBearRage(g,e){
 const b=e.frostBear,f=g.frame;b.rageUntil=f+FROST_BEAR.rage.frames;b.provokedUntil=b.rageUntil;
 b.state='rage';b.move=null;b.territory=0;g.fx('dust',e.x,e.y,{life:44});g.sound?.('ruinsSlab');
}
function tickFrostBear(g,e){
 const b=e.frostBear,p=g.p,f=g.frame,c=FROST_BEAR;
 frostBeastFloor(g,e);
 if(e.hp<=0){b.move=null;b.state='dead';return;}
 if(f<b.stunUntil){b.move=null;return;}
 if(e.frozenUntil>f||e.stagger>f||e.down>f){b.move=null;return;}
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
   if(active>=0&&active<c.slam.active){e.y=e.floorY+(c.standHeight-c.height);}
   if(active===2&&!m.hit){m.hit=true;
    if(frostHitHero(g,e,c.slam.damage,620,dir,'Rearing ice slam',c.slam.range,210,'ice'))p.down=Math.max(p.down,f+26);
    g.fx('dust',e.x,e.y,{life:34});
   }
   if(active===4&&!m.wave){m.wave=true;g.fx('dust',e.x+dir*145,e.y,{life:27,dir});
    if(Math.abs(p.x-e.x)<=c.slam.wave&&p.y-e.y<30&&onFloor(p))frostHitHero(g,e,c.slam.waveDamage,235,dir,'Slam shockwave',c.slam.wave,0,'ice');
   }
   if(age>=activeStart+c.slam.active+c.slam.recover){e.y=e.floorY;b.move=null;b.state='hostile';b.ready=f+25;b.attacks++;}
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
 const move=a.move,stand=Boolean(b&&(b.state==='growl'||move?.id==='slam'));
 const h=w?105:stand?FROST_BEAR.standHeight:FROST_BEAR.height;
 const sw=h*source.width/source.height,breath=!dead&&Math.sin(age*.12)>0.82;
 c.save();c.globalAlpha*=fade;
 if(e.flash>g.frame)c.filter='brightness(1.5) saturate(1.2)';
 const hitLean=e.hurtAt&&g.frame-e.hurtAt<7?Math.sin((g.frame-e.hurtAt)*.45)*.09:0;
 const lunge=move?.id==='charge'?move.dir*22:move?.id==='lunge'?move.dir*18:0;
 c.translate(x+lunge,y);c.scale(e.face<0?-1:1,1);if(!w&&stand)c.rotate(-.05);else c.rotate(hitLean);
 c.drawImage(source,-sw*.5,-h,sw,h);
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
