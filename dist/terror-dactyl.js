// Terror-dactyl and its rider, the Elven Warrior: a two-phase enemy for the
// Sunny Glade. Mounted, the pair harasses Reina from the air; once the
// dactyl's HP runs out it crashes and the rider fights on foot.
// The dactyl is weak to ice and storm; the rider has no elemental traits.
// Her arrows and her sword are steel, so Magnetic form can catch and turn them.
const TERROR=Object.freeze({
 mountCombos:2.2,riderCombos:1.8,height:{mounted:120,foot:150},radius:{mounted:60,foot:30},
 weak:1.5,hover:[150,205],cruise:230,climb:4,riderWalk:150,keep:{mounted:[300,460],foot:[230,380]},
 decision:44,entryGrace:60,afterHit:36,bodyGap:74,
 mountedArrow:{raise:14,aim:16,release:10,speed:950,damage:.06,force:300},
 sweep:{rise:22,skim:44,speed:620,height:30,damage:.10,force:560,cooldown:300},
 dive:{tell:26,speed:760,damage:.12,force:565,launch:147,recover:46,cooldown:360},
 bowShot:{raise:12,draw:20,release:12,speed:980,damage:.07,force:300},
 jumpShot:{rise:14,draw:12,release:14,speed:1000,damage:.06,force:300,hop:520,back:230},
 rush:{tell:10,travel:20,speed:520,slash:12,damage:.09,force:420,cooldown:150},
 slashes:{up:14,down:14,recover:14,reach:96,damage:[.06,.08],force:[300,520]},
 guard:{hold:34,cut:.3,cooldown:90},
 crash:{fall:40,dismount:34},flinch:12,riderDown:60,
 art:{"flight":{"src":"./assets/terror-flight.webp","px":249,"py":197,"scale":0.48},"dive":{"src":"./assets/terror-dive.webp","px":240,"py":149,"scale":0.48},"sweep":{"src":"./assets/terror-sweep.webp","px":271,"py":107,"scale":0.48},"mountedRaise":{"src":"./assets/terror-mountedRaise.webp","px":280,"py":153,"scale":0.48},"mountedAim":{"src":"./assets/terror-mountedAim.webp","px":376,"py":182,"scale":0.3552},"mountedRelease":{"src":"./assets/terror-mountedRelease.webp","px":258,"py":153,"scale":0.48},"mountHit":{"src":"./assets/terror-mountHit.webp","px":254,"py":183,"scale":0.48},"fallingMount":{"src":"./assets/terror-fallingMount.webp","px":314,"py":198,"scale":0.48},"fallenMount":{"src":"./assets/terror-fallenMount.webp","px":330,"py":164,"scale":0.48},"riderRaise":{"src":"./assets/terror-riderRaise.webp","px":116,"py":464,"scale":0.344},"riderDraw":{"src":"./assets/terror-riderDraw.webp","px":164,"py":476,"scale":0.344},"riderRelease":{"src":"./assets/terror-riderRelease.webp","px":168,"py":482,"scale":0.344},"riderGuard":{"src":"./assets/terror-riderGuard.webp","px":124,"py":476,"scale":0.344},"riderHit":{"src":"./assets/terror-riderHit.webp","px":228,"py":422,"scale":0.344},"riderRush":{"src":"./assets/terror-riderRush.webp","px":341,"py":368,"scale":0.344},"riderSlash":{"src":"./assets/terror-riderSlash.webp","px":202,"py":387,"scale":0.344},"riderSlashUp":{"src":"./assets/terror-riderSlashUp.webp","px":135,"py":505,"scale":0.344},"riderSlashDown":{"src":"./assets/terror-riderSlashDown.webp","px":126,"py":464,"scale":0.344},"riderDown":{"src":"./assets/terror-riderDown.webp","px":114,"py":185,"scale":0.344},"dismount":{"src":"./assets/terror-dismount.webp","px":151,"py":345,"scale":0.344},"riderAirRaise":{"src":"./assets/terror-riderAirRaise.webp","px":283,"py":498,"scale":0.344},"riderAirDraw":{"src":"./assets/terror-riderAirDraw.webp","px":264,"py":503,"scale":0.344},"riderAirRelease":{"src":"./assets/terror-riderAirRelease.webp","px":268,"py":503,"scale":0.344},"riderAirHit":{"src":"./assets/terror-riderAirHit.webp","px":75,"py":346,"scale":0.344}}
});
function makeTerror(g,x){
 const sum=HANAFUBUKI.reduce((total,hit)=>total+hit.damage,0),hp=Math.round(TERROR.mountCombos*sum);
 return {...freshActor(x,hp,-1),kind:'dwarf',y:TERROR.hover[0],flightHeight:TERROR.hover[0],hasAxe:true,metalArmor:false,
  slideWeight:'light',elementRules:true,weaknesses:['ice','lightning','storm'],resistances:[],
  terror:{phase:'mounted',state:'hover',ready:{},decision:g.frame+TERROR.decision,enteredAt:g.frame,swordGone:false}};
}
const terrorMounted=t=>t.terror?.phase==='mounted';
function terrorElement(t,element){
 if(!terrorMounted(t))return 1;
 return ['ice','lightning','storm'].includes(element)?TERROR.weak:1;
}
// Before HP is taken: the rider's guard cuts frontal damage and swallows the flinch.
function terrorGuardCut(g,t,amount,dir){
 const ai=t.terror;
 if(ai.state!=='guard'||Math.sign(g.p.x-t.x)!==t.face)return amount;
 ai.guardHits=(ai.guardHits??0)+1;g.sound?.('ringoBat');
 return amount*TERROR.guard.cut;
}
// After HP is taken: hit reactions, and the crash when the dactyl falls.
function terrorAfterHit(g,t,amount,element,force,launch){
 const ai=t.terror,f=g.frame;
 if(amount<=0)return;
 if(ai.phase==='mounted'){
  if(t.hp<=0){terrorCrash(g,t);return;}
  ai.move=null;ai.hurtAt=f;
  if(force>=510||launch>=140){ai.state='tumble';ai.tumbleUntil=f+30;t.recoil=0;}
  else{ai.state='hit';ai.hitUntil=f+TERROR.flinch;}
  return;
 }
 if(ai.phase!=='foot')return;
 ai.hurtAt=f;
 if(ai.state==='guard'){t.stagger=0;t.recoil*=.3;return;}
 ai.move=null;
 if(t.hp<=0)return;
 ai.state=t.down>f?'down':heightAboveFloor(t)>6||t.vy>0?'airHit':'hit';
}
function terrorCrash(g,t){
 const ai=t.terror,f=g.frame,sum=HANAFUBUKI.reduce((total,hit)=>total+hit.damage,0);
 ai.phase='crash';ai.state='crash';ai.move=null;ai.crashAt=f;ai.crashX=t.x;ai.crashY=t.y;
 t.hp=t.max=Math.round(TERROR.riderCombos*sum);t.defeatAt=undefined;t.down=0;t.stagger=0;t.recoil=0;
 t.weaknesses=[];t.flightHeight=0;
 g.log('The Terror-dactyl crashes · the Elven Warrior dismounts');g.sound?.('heavyImpact');
}
function terrorHitHero(g,t,share,force,dir,name,launch=0){
 const p=g.p;if(p.down>g.frame||p.hp<=0)return false;
 const before=g.last;g.applyDamage('hero',p.max*share,force,dir,name,launch,'normal',0,t);
 const landed=g.last!==before&&g.last?.who==='hero';
 if(landed)t.terror.decision=Math.max(t.terror.decision,g.frame+TERROR.afterHit);
 return landed;
}
function terrorCanAttack(g,t){
 const ai=t.terror,p=g.p,f=g.frame;
 if(g.options.ai==='idle'||!p.hp||p.down>f||p.ringoStuck||f-ai.enteredAt<TERROR.entryGrace)return false;
 const slots=g.guardCombatSlots();return slots.active<slots.limit;
}
function terrorTokens(g){
 return [g.d,...g.extraJackets].filter(e=>e?.terror&&e.hp>0&&e.terror.move).length;
}
// Read what Reina is doing, then choose the attack that answers it.
function terrorPlan(g,t){
 const ai=t.terror,p=g.p,f=g.frame,gap=Math.abs(p.x-t.x),c=TERROR;
 const airborne=heightAboveFloor(p)>24,guarding=g.input?.guard&&onFloor(p);
 const recovering=p.stagger>f||p.move&&['Recovery'].includes(phase(p.move,f).state);
 const attacking=p.move&&!['dodge'].includes(p.move.id)&&phase(p.move,f).state!=='Recovery';
 if(ai.anchorX===undefined||Math.abs(p.x-ai.anchorX)>70){ai.anchorX=p.x;ai.anchorAt=f;}
 const camping=f-ai.anchorAt>80&&Math.abs(p.speed)<20;
 const closing=Math.abs(p.speed)>120&&Math.sign(p.speed)===Math.sign(t.x-p.x);
 const ready=id=>!(ai.ready[id]>f);
 if(ai.phase==='mounted'){
  // Jumping at it: climb out of reach and shoot from above.
  if(airborne&&gap<300)return {id:'mountedArrow',why:'Reina jumped at it, so it climbs and shoots from above',high:true};
  // Turtling, recovering or rooted: the committed dive punishes a player who cannot move.
  if((guarding||recovering||camping)&&ready('dive'))return {id:'dive',why:guarding?'Reina is guarding, so it dives to launch her through her guard':recovering?'Reina is recovering, so it commits to a dive':'Reina has stood still too long, so it dives'};
  // Close on the ground: skim low and sweep her legs out.
  if(gap<240&&!airborne&&ready('sweep'))return {id:'sweep',why:'Reina is close on the ground, so it skims low to sweep her legs'};
  // Otherwise arrows: approach low to close distance when she is far, high when near.
  return {id:'mountedArrow',why:gap>420?'Reina is far, so it swoops in low to shoot':'Reina is near, so it keeps height and shoots',high:gap<=420};
 }
 const sword=t.hasAxe;
 if(airborne&&gap<170&&sword)return {id:'slashes',why:'Reina is overhead, so it cuts upward to meet her'};
 if(gap<150){
  if(attacking&&ready('guard'))return {id:'guard',why:'Reina is swinging at close range, so it raises its guard'};
  if(!sword)return {id:'jumpShot',why:'Disarmed at close range, so it leaps back and shoots down'};
  return {id:'slashes',why:'Reina is in sword range, so it cuts twice'};
 }
 if(closing&&gap<300)return {id:'jumpShot',why:'Reina is rushing in, so it leaps away and fires down at her'};
 if(sword&&gap<380&&(recovering||guarding===false&&!attacking)&&ready('rush'))return {id:'rush',why:recovering?'Reina is recovering, so it rushes in with the sword':'Reina left an opening, so it rushes in with the sword'};
 return {id:'bowShot',why:'Reina is at range, so it draws and fires'};
}
function startTerrorMove(g,t,plan){
 const ai=t.terror,f=g.frame,p=g.p,dir=Math.sign(p.x-t.x)||t.face;
 ai.move={id:plan.id,start:f,dir,high:plan.high,shots:0,why:plan.why};ai.lastWhy=plan.why;
 t.face=dir;ai.state=plan.id;
 if(plan.id==='sweep')ai.ready.sweep=f+TERROR.sweep.cooldown;
 if(plan.id==='dive'){ai.ready.dive=f+TERROR.dive.cooldown;ai.move.targetX=p.x+dir*40;}
 if(plan.id==='rush')ai.ready.rush=f+TERROR.rush.cooldown;
 if(plan.id==='guard')ai.ready.guard=f+TERROR.guard.cooldown;
 if(plan.id==='jumpShot'){t.vy=TERROR.jumpShot.hop;t.recoil=-dir*TERROR.jumpShot.back;}
 g.sound?.(plan.id==='guard'?'ringoBat':'jacketWindup');
}
function terrorShoot(g,t,cfg,name,from){
 const p=g.p,[x,y]=from,tx=p.x,ty=p.y+92,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;
 g.terrorArrows.push({x,y,vx:dx/len*cfg.speed,vy:dy/len*cfg.speed,life:90,owner:t,damage:cfg.damage,force:cfg.force,name});
 g.sound?.('jacketSting');
}
function updateTerror(g,t){
 const ai=t.terror,f=g.frame,p=g.p,[low,high]=g.clockworkBounds();
 t.speed=0;
 if(g.room!==1){ai.move=null;return;}
 if(t.hasAxe===false&&t.reloadAt&&f>=t.reloadAt){t.hasAxe=true;g.log('Elven Warrior draws a spare blade');}
 if(ai.phase==='crash')return updateTerrorCrash(g,t,low,high);
 if(ai.phase==='mounted')return updateTerrorMounted(g,t,low,high);
 return updateTerrorFoot(g,t,low,high);
}
function updateTerrorCrash(g,t,low,high){
 const ai=t.terror,f=g.frame,age=f-ai.crashAt,c=TERROR.crash;
 if(age<c.fall){const u=age/c.fall;ai.mountX=ai.crashX+t.face*-30*u;ai.mountY=ai.crashY*(1-u*u);t.y=ai.mountY+40;t.x=ai.mountX;return;}
 if(!g.terrorFallen.some(q=>q.owner===t))g.terrorFallen.push({x:ai.mountX,owner:t,at:f});
 if(age===c.fall){t.vy=420;t.recoil=-(Math.sign(g.p.x-t.x)||t.face)*-160;}
 g.physics(t,low,high);
 if(age>=c.fall+6&&onFloor(t)){ai.phase='foot';ai.state='idle';ai.decision=f+30;t.recoil=0;}
}
function updateTerrorMounted(g,t,low,high){
 const ai=t.terror,f=g.frame,p=g.p,c=TERROR;
 if(t.frozenUntil>f){ai.state='frozen';ai.move=null;t.y=Math.max(0,t.y-6);return;}
 if(ai.state==='frozen'){ai.state='hover';ai.decision=f+40;}
 t.vy=0;t.down=0;
 if(t.recoil){t.x=clamp(t.x+t.recoil*DT,low,high);t.recoil*=.84;if(Math.abs(t.recoil)<8)t.recoil=0;}
 if(ai.state==='tumble'){t.y=Math.max(60,t.y-2.5);if(f>=ai.tumbleUntil){ai.state='hover';ai.decision=f+30;}return;}
 if(ai.state==='hit'){if(f>=ai.hitUntil)ai.state='hover';else return;}
 const m=ai.move;
 if(m)return updateTerrorMountedMove(g,t,m,low,high);
 if(f>=ai.decision&&terrorCanAttack(g,t)){ai.decision=f+c.decision;startTerrorMove(g,t,terrorPlan(g,t));if(ai.move)return;}
 terrorCruise(g,t,low,high,c.keep.mounted,c.hover[0]+18*Math.sin(f*2*Math.PI/110));
 ai.state='hover';
}
function terrorCruise(g,t,low,high,[near,far],y){
 const ai=t.terror,p=g.p,f=g.frame,side=Math.sign(t.x-p.x)||1;
 const keep=near+(far-near)*(.5+.5*Math.sin(f*.013));
 let wanted=p.x+side*keep;if(wanted<low+60||wanted>high-60)wanted=p.x-side*keep;
 const step=(ai.phase==='mounted'?TERROR.cruise:TERROR.riderWalk)*DT;
 const old=t.x;t.x=clamp(t.x+clamp(wanted-t.x,-step,step),low+30,high-30);t.speed=(t.x-old)/DT;
 if(y!==undefined)t.y+=clamp(y-t.y,-TERROR.climb,TERROR.climb);
 t.face=Math.sign(p.x-t.x)||t.face;
}
function updateTerrorMountedMove(g,t,m,low,high){
 const ai=t.terror,f=g.frame,p=g.p,age=f-m.start,c=TERROR;
 const done=()=>{ai.move=null;ai.state='hover';ai.decision=f+c.decision;};
 if(m.id==='mountedArrow'){
  const q=c.mountedArrow,y=m.high?c.hover[1]:c.hover[0]-40;
  t.y+=clamp(y-t.y,-c.climb,c.climb);t.face=Math.sign(p.x-t.x)||t.face;
  ai.state=age<q.raise?'raise':age<q.raise+q.aim?'aim':'release';
  if(age===q.raise+q.aim)terrorShoot(g,t,q,'Mounted Arrow',[t.x+t.face*40,t.y+60]);
  if(age>=q.raise+q.aim+q.release)done();
  return;
 }
 if(m.id==='sweep'){
  const q=c.sweep;
  if(age<q.rise){ai.state='hover';t.y+=clamp(c.hover[1]-t.y,-c.climb,c.climb);return;}
  ai.state='sweep';
  if(age<q.rise+q.skim){
   t.y+=clamp(q.height-t.y,-9,9);t.x=clamp(t.x+m.dir*q.speed*DT,low,high);
   if(!m.hit&&Math.abs(p.x-t.x)<70&&heightAboveFloor(p)<40&&t.y<70){m.hit=true;terrorHitHero(g,t,q.damage,q.force,m.dir,'Wing Sweep');}
   return;
  }
  done();return;
 }
 if(m.id==='dive'){
  const q=c.dive;
  if(age<q.tell){ai.state='hover';t.y+=clamp(c.hover[1]+30-t.y,-c.climb,c.climb);t.face=Math.sign(m.targetX-t.x)||t.face;return;}
  if(!m.landed){
   ai.state='dive';const dx=m.targetX-t.x,dist=Math.hypot(dx,t.y)||1,step=q.speed*DT;
   t.x+=dx/dist*step;t.y=Math.max(0,t.y-t.y/dist*step);
   if(!m.hit&&Math.abs(p.x-t.x)<60&&Math.abs(p.y+70-t.y)<90){m.hit=true;terrorHitHero(g,t,q.damage,q.force,Math.sign(p.x-t.x)||t.face,'Divebomb',q.launch);}
   if(t.y<=8){m.landed=f;g.fx('dust',t.x,0,{life:22});
    // Skid clear of Reina instead of resting on top of her.
    if(Math.abs(t.x-p.x)<110)t.x=clamp(p.x+(Math.sign(t.x-p.x)||m.dir)*110,low,high);}
   return;
  }
  // Committed: it sits low and open after the dive before climbing back.
  ai.state=f-m.landed<q.recover?'divedown':'hover';
  if(f-m.landed>=q.recover){t.y+=c.climb;if(t.y>=c.hover[0]-10)done();}
  return;
 }
 done();
}
function updateTerrorFoot(g,t,low,high){
 const ai=t.terror,f=g.frame,p=g.p,c=TERROR;
 if(!t.hp){ai.state='dead';ai.move=null;g.physics(t,low,high);return;}
 if(t.frozenUntil>f){ai.move=null;return;}
 if(t.down>f){ai.state='down';ai.move=null;g.physics(t,low,high);return;}
 if(ai.state==='down'){ai.state='getup';ai.getupAt=f;}
 if(ai.state==='getup'&&f-ai.getupAt<12)return;
 if(t.stagger>f||t.vy||t.y>0){if(!ai.move||ai.move.id!=='jumpShot'){ai.move=null;ai.state=t.y>6?'airHit':'hit';}g.physics(t,low,high);if(!ai.move)return;}
 // Never stand on Reina: keep a body's width apart.
 const gap=t.x-p.x;
 if(Math.abs(gap)<c.bodyGap&&heightAboveFloor(p)<40&&onFloor(t))t.x=clamp(p.x+(Math.sign(gap)||t.face*-1)*c.bodyGap,low,high);
 const m=ai.move;
 if(m)return updateTerrorFootMove(g,t,m,low,high);
 if(f>=ai.decision&&terrorCanAttack(g,t)){ai.decision=f+c.decision;startTerrorMove(g,t,terrorPlan(g,t));if(ai.move)return;}
 terrorCruise(g,t,low,high,c.keep.foot);ai.state=Math.abs(t.speed)>20?'walk':'idle';
}
function updateTerrorFootMove(g,t,m,low,high){
 const ai=t.terror,f=g.frame,p=g.p,age=f-m.start,c=TERROR;
 const done=()=>{ai.move=null;ai.state='idle';ai.decision=f+c.decision;};
 const hand=()=>[t.x+t.face*44,t.y+112];
 if(m.id==='bowShot'){
  const q=c.bowShot;ai.state=age<q.raise?'raise':age<q.raise+q.draw?'draw':'release';
  t.face=Math.sign(p.x-t.x)||t.face;
  if(age===q.raise+q.draw)terrorShoot(g,t,q,'Bow Shot',hand());
  if(age>=q.raise+q.draw+q.release)done();return;
 }
 if(m.id==='jumpShot'){
  const q=c.jumpShot;g.physics(t,low,high);t.face=Math.sign(p.x-t.x)||t.face;
  ai.state=age<q.rise?'airRaise':age<q.rise+q.draw?'airDraw':'airRelease';
  if(age===q.rise+q.draw)terrorShoot(g,t,q,'Plunging Arrow',[t.x+t.face*30,t.y+110]);
  if(age>q.rise+q.draw&&onFloor(t)){t.recoil=0;done();}
  return;
 }
 if(m.id==='rush'){
  const q=c.rush;
  if(age<q.tell){ai.state='rush';return;}
  if(age<q.tell+q.travel){ai.state='rush';const stop=p.x-m.dir*c.bodyGap;t.x=m.dir>0?Math.min(stop,t.x+q.speed*DT):Math.max(stop,t.x-q.speed*DT);return;}
  ai.state='slash';
  if(age===q.tell+q.travel+2&&Math.abs(p.x-t.x)<c.slashes.reach+20)terrorHitHero(g,t,q.damage,q.force,m.dir,'Rushing Slash');
  if(age>=q.tell+q.travel+q.slash)done();return;
 }
 if(m.id==='slashes'){
  const q=c.slashes;ai.state=age<q.up?'slashUp':age<q.up+q.down?'slashDown':'idle';
  const reach=Math.abs(p.x-t.x)<q.reach&&heightAboveFloor(p)<150;
  if(age===5&&reach)terrorHitHero(g,t,q.damage[0],q.force[0],m.dir,'Rising Slash');
  if(age===q.up+5&&reach)terrorHitHero(g,t,q.damage[1],q.force[1],m.dir,'Falling Slash');
  if(age>=q.up+q.down+q.recover)done();return;
 }
 if(m.id==='guard'){ai.state='guard';if(age>=c.guard.hold)done();return;}
 done();
}
function updateTerrorArrows(g){
 if(!g.terrorArrows?.length)return;
 const p=g.p,lock=g.manipulation?.candidate?.object;
 for(const q of g.terrorArrows){
  if(q.life<=0||q===lock)continue;
  q.x+=q.vx*DT;q.y+=q.vy*DT;q.life--;
  if(q.y<=0){q.life=0;g.fx('dust',q.x,0,{life:10});continue;}
  if(Math.abs(q.x-p.x)<20&&q.y>p.y&&q.y<p.y+REINA_STANDING_HEIGHT){
   q.life=0;terrorHitHero(g,q.owner,q.damage,q.force,Math.sign(q.vx)||1,q.name);
  }
 }
 g.terrorArrows=g.terrorArrows.filter(q=>q.life>0||q===lock);
}
function terrorMagnetCandidates(g,room){
 const out=[];
 for(const t of [g.d,...g.extraJackets])if(t?.terror&&t.hp>0&&t.hasAxe&&t.terror.phase!=='crash')
  out.push({type:'heldAxe',object:t,x:t.x+t.face*30,y:t.y+(terrorMounted(t)?50:80),label:'Elven Warrior’s sword'});
 for(const q of g.terrorArrows??[])if(q.life>0&&Math.floor(q.x/W)===room)out.push({type:'airAxe',object:q,x:q.x,y:q.y,label:'Steel arrow'});
 return out;
}
function terrorPose(g,t){
 const ai=t.terror,f=g.frame;
 if(ai.phase==='crash')return f-ai.crashAt<TERROR.crash.fall?'fallingMount':'dismount';
 if(ai.phase==='mounted'){
  if(ai.state==='frozen'||ai.state==='tumble')return 'fallingMount';
  if(ai.state==='hit')return 'mountHit';
  return {raise:'mountedRaise',aim:'mountedAim',release:'mountedRelease',sweep:'sweep',dive:'dive',divedown:'sweep'}[ai.state]??'flight';
 }
 if(!t.hp||ai.state==='down')return 'riderDown';
 if(ai.state==='getup')return 'riderGuard';
 return {raise:'riderRaise',draw:'riderDraw',release:'riderRelease',guard:'riderGuard',hit:'riderHit',airHit:'riderAirHit',
  rush:'riderRush',slash:'riderSlash',slashUp:'riderSlashUp',slashDown:'riderSlashDown',airRaise:'riderAirRaise',
  airDraw:'riderAirDraw',airRelease:'riderAirRelease'}[ai.state]??'riderRaise';
}
function paintTerror(c,g,t,offset){
 const ai=t.terror,f=g.frame,key=terrorPose(g,t),a={...TERROR.art[key],image:art.terror?.[key]?.image};
 const x=t.x-offset,mounted=ai.phase==='mounted'||ai.phase==='crash'&&key==='fallingMount';
 const deadAge=!t.hp&&ai.phase==='foot'?f-(t.defeatAt??f):0;
 if(deadAge>90)return;
 if(ai.phase==='mounted'||key==='fallingMount')ellipse(c,x,FLOOR+4,Math.max(30,80-t.y*.2),5,'rgba(30,24,20,.3)');
 else ellipse(c,x,FLOOR+4,30,4,'rgba(30,24,20,.35)');
 if(!a?.image)return;
 const y=key==='fallingMount'&&ai.phase==='crash'?FLOOR-ai.mountY-40:FLOOR-t.y-(mounted?60:0);
 const bob=ai.phase==='mounted'&&ai.state==='hover'?4*Math.sin(f*.2):0;
 let tilt=0;
 if(key==='mountHit')tilt=-.12*Math.sin(Math.PI*clamp((ai.hitUntil-f)/TERROR.flinch,0,1));
 if(key==='fallingMount'&&ai.phase==='mounted')tilt=.25*Math.sin(f*.4);
 c.save();c.globalAlpha*=deadAge?Math.max(0,1-deadAge/90):1;
 if(t.frozenUntil>f)c.filter='saturate(.3) hue-rotate(170deg) brightness(1.3)';
 else if(t.flash>f&&ai.state!=='guard')c.filter='brightness(1.35)';
 sprite(c,{image:a.image,px:a.px,py:a.py,scale:a.scale},x,y+bob,t.face>0,tilt*(t.face>0?-1:1));
 c.restore();
 if(ai.state==='guard'){c.save();c.strokeStyle='rgba(230,240,210,.55)';c.lineWidth=2;c.beginPath();c.ellipse(x+t.face*22,FLOOR-t.y-80,22,58,0,-1.4,1.4);c.stroke();c.restore();}
}
function paintTerrorBehind(c,g,offset){
 const a={...TERROR.art.fallenMount,image:art.terror?.fallenMount?.image};if(!a.image)return;
 for(const q of g.terrorFallen??[])sprite(c,{image:a.image,px:a.px,py:a.py,scale:a.scale},q.x-offset,FLOOR+6,q.owner.face>0,0);
}
function paintTerrorArrows(c,g,offset){
 for(const q of g.terrorArrows??[]){
  if(q.life<=0)continue;
  const x=q.x-offset,y=FLOOR-q.y,ang=Math.atan2(-q.vy,q.vx);
  c.save();c.translate(x,y);c.rotate(ang);
  c.strokeStyle='#6b4a2b';c.lineWidth=2.2;c.beginPath();c.moveTo(-30,0);c.lineTo(10,0);c.stroke();
  c.fillStyle='#d8dde2';c.beginPath();c.moveTo(16,0);c.lineTo(8,-3.5);c.lineTo(8,3.5);c.closePath();c.fill();
  c.fillStyle='#4f7a3a';c.beginPath();c.moveTo(-30,0);c.lineTo(-22,-5);c.lineTo(-18,0);c.lineTo(-22,5);c.closePath();c.fill();
  c.restore();
 }
}
if(typeof module!=='undefined')module.exports={TERROR};
