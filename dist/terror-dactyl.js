const TERROR_ART=Object.fromEntries([
 'mountedAim','mountedRaise','mountedRelease','flight','sweep','dive','mountHit',
 'riderRaise','riderDraw','riderRelease','riderAirRaise','riderAirDraw','riderAirRelease','riderRush','riderSlash','riderGuard','riderSlashUp','riderSlashDown',
 'fallingMount','fallenMount','dismount','riderHit','riderAirHit','riderDown',
 // Bow cels with the sheathed sword removed, used once magnetism has taken it.
 'riderRaiseBare','riderDrawBare','riderReleaseBare','riderAirRaiseBare','riderAirDrawBare','riderAirReleaseBare'
].map(key=>[key,{src:'assets/terror-'+key+'.webp'}]));

function terrorHeroDamage(g,damage,force,dir,name,launch,source,type){
 const p=g.p,previous=p.hurtAt;
 const hit=g.applyDamage('hero',damage,force,dir,name,launch,'normal',0,source);
 if(hit&&p.guardState?.blockAt!==g.frame&&p.hp>0&&!p.move&&p.hurtAt===g.frame&&p.hurtAt!==previous){
  p.terrorHurt={type,at:g.frame,dir};
 }
 return hit;
}

function terrorHurtPose(g,form,reaction){
 const p=g.p,hit=p.terrorHurt;
 if(!hit||p.hp<=0||p.move||g.ruins?.respawn||hit.at!==p.hurtAt)return null;
 const age=g.frame-hit.at;
 let cel;
 if(reaction){
  if(p.fallAt!==hit.at)return null;
  if(age<4)cel=0;
  else if(age<8)cel=1;
  else if(reaction.rise>0)cel=2;
  else return null;
 }else{
  if(age>=13||p.stagger<=g.frame)return null;
  cel=age<4?0:age<9?1:2;
 }
 const pose='hurt'+(hit.type==='leg'?'Leg':'Torso')+cel;
 return art[form]?.[pose]?pose:null;
}

const TERROR_MOVES={
 airArrow:{tell:29,active:1,recovery:31,name:'Mounted Arrow'},
 sweep:{tell:26,active:30,recovery:38,name:'Low Wing Sweep',damage:10,force:575},
 dive:{tell:37,active:22,recovery:43,name:'Divebomb',damage:18,force:580},
 arrow:{tell:32,active:1,recovery:31,name:'Elven Arrow'},
 airShot:{tell:32,active:1,recovery:44,name:'Jump Shot'},
 rush:{tell:20,active:22,recovery:32,name:'Rushing Slash',damage:13,force:430},
 slash:{tell:14,active:24,recovery:21,name:'Sword Slash',damage:9,force:265},
 guard:{tell:0,active:34,recovery:6,name:'Guard'},
 bowStrike:{tell:12,active:10,recovery:22,name:'Bow Strike',damage:6,force:260}
};
// Tuning for the reasoned AI, elements and magnetism.
const TERROR_AI=Object.freeze({
 cooldown:{dive:330,sweep:240,rush:150,guard:90,bowStrike:80},camp:80,closing:120,
 weak:1.5,guardCut:.3,spareBlade:150,bodyGap:62
});
// The mount is weak to ice and storm; the rider has no elemental traits.
function terrorElementMultiplier(e,element){
 return e.terror?.mounted&&['ice','lightning','storm'].includes(element)?TERROR_AI.weak:1;
}
// What Reina is doing right now, read the same way by mount and rider.
function terrorRead(g,e){
 const a=e.terror,p=g.p,f=g.frame;
 if(a.anchorX===undefined||Math.abs(p.x-a.anchorX)>70){a.anchorX=p.x;a.anchorAt=f;}
 const st=p.move?phase(p.move,f).state:null;
 return {
  dist:Math.abs(p.x-e.x),vertical:Math.abs(p.y-e.y),
  airborne:heightAboveFloor(p)>24,
  guarding:g.input?.guard&&onFloor(p),
  recovering:p.stagger>f||st==='Recovery',
  attacking:Boolean(p.move&&p.move.id!=='dodge'&&st!=='Recovery'),
  camping:f-a.anchorAt>TERROR_AI.camp&&Math.abs(p.speed)<20,
  closing:Math.abs(p.speed)>TERROR_AI.closing&&Math.sign(p.speed)===Math.sign(e.x-p.x)
 };
}
const terrorReady=(e,id,f)=>!(e.terror.ready?.[id]>f);
function terrorMountPlan(g,e){
 const r=terrorRead(g,e),f=g.frame;
 if(r.airborne&&r.dist<300)return {id:'airArrow',why:'Reina jumped at it, so it holds height and shoots',high:true};
 if((r.guarding||r.recovering||r.camping)&&terrorReady(e,'dive',f))
  return {id:'dive',why:r.guarding?'Reina is guarding, so it dives to launch her through it':r.recovering?'Reina is recovering, so it commits to a dive':'Reina has stood still too long, so it dives'};
 if(r.dist<200&&!r.airborne&&terrorReady(e,'sweep',f))return {id:'sweep',why:'Reina is close on the ground, so it skims low to sweep her legs'};
 return {id:'airArrow',why:r.dist>260?'Reina is out of reach, so it shoots':'Reina is near but its sweep is spent, so it shoots'};
}
function terrorRiderPlan(g,e){
 const r=terrorRead(g,e),f=g.frame,sword=e.hasAxe!==false;
 if(r.dist<85&&r.vertical<82){
  if(sword&&r.attacking&&terrorReady(e,'guard',f))return {id:'guard',why:'Reina is swinging at close range, so she guards'};
  if(sword)return {id:'slash',why:'Reina is in sword range, so she cuts twice'};
  if(terrorReady(e,'bowStrike',f))return {id:'bowStrike',why:'Her sword is gone and Reina is close, so she clubs her with the bow'};
  return {id:'airShot',why:'Her sword is gone, so she leaps clear and shoots'};
 }
 if(r.closing&&r.dist<260)return {id:'airShot',why:'Reina is rushing in, so she leaps away and fires down'};
 if(sword&&r.dist<240&&r.vertical<55&&!r.attacking&&terrorReady(e,'rush',f))
  return {id:'rush',why:r.recovering?'Reina is recovering, so she rushes in with the sword':'Reina left an opening, so she rushes in'};
 if(r.dist>370&&r.vertical<50)return {id:'approach',why:'Reina is far, so she closes to bow range'};
 return {id:'arrow',why:sword?'Reina is at bow range, so she draws and fires':'Her sword is gone, so she keeps Reina at bow range'};
}
// Magnetic form: the warrior's steel sword and arrows can be seized.
function terrorMagnetCandidates(g,room){
 const out=[],r=g.ruins;
 for(const e of r?.terrorEnemies??[])if(e.hp>0&&e.hasAxe!==false&&!e.terror.arrival&&!(e.terror.mounted&&!e.hp))
  out.push({type:'heldAxe',object:e,x:e.x+e.face*(e.terror.mounted?20:30),y:e.y+(e.terror.mounted?60:80),label:'Elven Warrior’s sword'});
 for(const q of g.projectiles)if(q.style==='terrorArrow'&&q.life>0)out.push({type:'airAxe',object:q,x:q.x,y:q.y,label:'Steel arrow'});
 return out;
}

function terrorFloor(g,x,below=Infinity){
 const r=g.ruins,local=ruinsLocal(x);
 const landings=r.areaInfo.stone.filter(s=>local>=s.left&&local<=s.right)
  .map(s=>r.ledgeTop(s,local)).filter(y=>y<=below+.7);
 return landings.length?Math.max(...landings):null;
}

function terrorLanding(r,x,nearY){
 const local=ruinsLocal(x);
 return r.areaInfo.stone.map(s=>{
  const at=clamp(local,s.left+26,s.right-26);
  const y=r.ledgeTop(s,at);
  return {x:ruinsWorld(at),y,score:Math.abs(at-local)+Math.abs(y-nearY)*.5};
 }).sort((a,b)=>a.score-b.score)[0];
}

// Existing encounters keep their original rider until faction placement is enabled.
function makeTerrorDactyl(g,r,{battleElf=false}={}){
 if(battleElf)void loadBattleElfWarrior();
 void loadTerrorArt();
 const home=terrorLanding(r,ruinsWorld(705),0);
 const e={...freshActor(home.x,146,-1),kind:'Terror-dactyl',floorY:home.y,y:home.y+84,elementRules:true,
  hasAxe:true,weaknesses:['ice','lightning','storm'],resistances:[]};
 e.terror={mounted:true,battleElf,next:g.frame+55,cycle:0,action:null,home};
 return e;
}

function startTerrorAction(g,e,id,why){
 const ai=e.terror,p=g.p;
 if(why){ai.why=why;ai.whyAt=g.frame;}
 ai.ready??={};if(TERROR_AI.cooldown[id])ai.ready[id]=g.frame+TERROR_AI.cooldown[id];
 const dir=Math.sign(p.x-e.x)||e.face;
 e.face=dir;
 ai.action={id,at:g.frame,dir,x:e.x,y:e.y,targetX:p.x,targetY:p.floorY,hit:false};
 if(id==='airShot')e.vy=470;
 g.sound?.(id==='dive'||id==='sweep'?'jacketStrafe':id.includes('Arrow')||id==='arrow'||id==='airShot'?'ruinsGrip':'snakeRattle',dir*.17);
}

function terrorHit(g,e,launch=0){
 const a=e.terror.action,m=TERROR_MOVES[a.id],p=g.p;
 if(a.hit||p.down>g.frame||!p.hp)return;
 const type=a.id==='sweep'?'leg':'torso';
 if(!terrorHeroDamage(g,m.damage,m.force,a.dir,m.name,launch,e,type))return;
 a.hit=true;
 if(type==='leg'&&p.terrorHurt?.at===g.frame&&p.recoil){
  p.fallAt=g.frame;p.fallDir=a.dir;p.down=Math.max(p.down,g.frame+52);
  p.vy=Math.max(p.vy,135);p.move=null;p.leap=null;
 }
}

function fireTerrorArrow(g,e,a){
 const p=g.p,x=e.x+a.dir*(e.terror.mounted?52:31),y=e.y+(e.terror.mounted?115:a.id==='airShot'?92:120);
 const vx=(a.aimX??p.x)-x,vy=(a.aimY??p.y+68)-y,d=Math.hypot(vx,vy)||1;
 g.projectiles.push({style:'terrorArrow',name:TERROR_MOVES[a.id].name,x,y,
  vx:645*vx/d,vy:645*vy/d,dir:Math.sign(vx)||a.dir,life:75,fired:g.frame,hostile:true,
  projectileType:'physical',owner:e,damage:a.id==='airShot'?10:8,force:180});
 g.sound?.('ruinsArrow',a.dir*.2);
}

function tickTerrorArrow(g,q){
 if(q.manipulated)return;
 const x=q.x,y=q.y,dx=q.vx*DT,dy=q.vy*DT,p=g.p;
 q.x+=dx;q.y+=dy;q.life--;
 const hit=segmentBoxEntry(x,y,dx,dy,p.x-28,p.x+28,p.y+12,p.y+136);
 const floor=terrorFloor(g,q.x,y);
 if(g.earthBarrier(x,q.x,q.y)||floor!==null&&y>=floor&&q.y<floor){q.life=0;return;}
 if(hit!==null){
  terrorHeroDamage(g,q.damage,q.force,q.dir,q.name,0,q,'torso');
  q.life=0;
 }
}

function terrorRecoil(g,e){
 const a=e.terror;
 if(e.stagger<=g.frame&&e.down<=g.frame&&e.frozenUntil<=g.frame)return false;
 if(a.mounted&&e.down<=g.frame){
  if(e.frozenUntil<=g.frame){e.x+=e.recoil*DT;e.recoil*=.82;e.y+=e.vy*DT;e.vy*=.8;}
  return true;
 }
 return false;
}

function terrorReaction(g,e,dir){
 const a=e.terror,f=g.frame;
 if(a.action?.id==='guard'&&e.hp>0){a.guardHit=f;e.stagger=0;e.recoil*=.3;g.fx?.('ringoBat',e.x+e.face*24,e.y+80,{dir:-e.face,life:14});return;}
 a.action=null;a.next=f+27;a.hitAt=f;
 e.stagger=Math.max(e.stagger,f+11);
 if(e.hp<=0&&a.mounted&&a.breakAt===undefined){
  a.breakAt=f;a.home=terrorLanding(g.ruins,e.x,g.p.floorY);
  e.vy=-60;e.recoil=dir*130;
  const spot=terrorLanding(g.ruins,g.p.x+dir*96,g.p.floorY);
  const rider={...freshActor(e.x,a.battleElf ? BATTLE_ELF_WARRIOR.hp : 108,-dir),kind:'Elven Warrior',floorY:spot.y,y:e.y+83,vy:290,elementRules:true,
   hasAxe:e.hasAxe,weaknesses:[],resistances:[]};
  rider.terror={mounted:false,battleElf:a.battleElf,spawnAt:f,next:f+55,action:null,cycle:0,arrival:spot,dismount:true};
  g.ruins.terrorEnemies.push(rider);
  g.log('The rider leaps clear');
 }
}

function terrorGroundPhysics(g,e){
 const a=e.terror;
 if(e.recoil){
  const x=clamp(e.x+e.recoil*DT,W+45,ARENA_END-45),floor=terrorFloor(g,x,e.y);
  if(floor===null&&e.y<=e.floorY+2)e.recoil=0;
  else{e.x=x;e.recoil*=.80;}
 }
 const floor=terrorFloor(g,e.x,e.y);
 if(floor!==null)e.floorY=floor;
 if(e.y>e.floorY||e.vy>0){e.y+=e.vy*DT;e.vy-=GRAVITY*DT;}
 if(e.y<=e.floorY){e.vy=0;e.y=e.floorY;}
 if(!e.vy&&e.down>g.frame&&a.airFall){e.down=Math.max(e.down,g.frame+21);a.airFall=false;}
 if(e.y>e.floorY+3&&e.down>g.frame)a.airFall=true;
}

function moveRider(g,e,speed){
 const x=clamp(e.x+speed*DT,W+45,ARENA_END-45);
 const floor=terrorFloor(g,x,e.y+6);
 if(floor===null||floor<e.floorY-19)return;
 if(x!==e.x){e.terror.walkAt=g.frame;e.terror.distance=(e.terror.distance??0)+Math.abs(x-e.x);}
 e.x=x;e.speed=speed;
 if(!e.vy&&e.y<=e.floorY+.7)e.y=e.floorY=floor;
}

function tickTerrorMount(g,e){
 const a=e.terror,p=g.p,f=g.frame;
 if(e.hasAxe===false&&!a.disarmLogged){a.disarmLogged=true;g.log('Magnetism tears the Elven Warrior’s sword away');}
 if(!e.hp){
  if(!a.grounded){
   e.x+=(a.home.x-e.x)*.095;
   e.y+=e.vy*DT;e.vy-=GRAVITY*DT;
   if(e.y<=a.home.y){e.x=a.home.x;e.y=e.floorY=a.home.y;e.vy=0;a.grounded=true;a.landedAt=f;g.fx('dust',e.x,e.y,{life:24});}
  }
  return;
 }
 if(terrorRecoil(g,e)){e.x=clamp(e.x,W+55,ARENA_END-55);e.y=clamp(e.y,e.floorY+14,e.floorY+245);return;}
 if(e.down>f){
  const start=Math.max(e.fallAt??-Infinity,e.downStart??-Infinity,a.hitAt??-Infinity);
  if(!a.descent||start>a.descent.start){
   // Project the existing gravity step onto the floor to time the wing flare.
   const v=e.vy*DT+GRAVITY*DT*DT/2,h=Math.max(0,e.y-e.floorY);
   const ticks=Math.ceil((v+Math.sqrt(v*v+2*GRAVITY*DT*DT*h))/(GRAVITY*DT*DT));
   a.descent={start:Number.isFinite(start)?start:f,ticks:Math.max(1,ticks)};
  }
  terrorGroundPhysics(g,e);
  if(e.y<=e.floorY&&!e.vy)a.descent.landedAt??=f;
  return;
 }
 a.descent=null;
 const move=a.action;
 if(!move){
  const dir=Math.sign(p.x-e.x)||1;
  const targetX=clamp(p.x-dir*218,W+85,ARENA_END-84);
  const altitude=[36,75,155,89][a.cycle%4];
  const home=terrorLanding(g.ruins,e.x,p.floorY);
  e.floorY=home.y;
  e.x+=(targetX-e.x)*.037;
  const ceiling=g.ruins.areaInfo.plateBase-152;
  e.y+=(clamp(p.y+altitude+Math.sin(f*.11)*11,home.y+24,ceiling)-e.y)*.073;
  e.face=dir;
  if(g.options.ai!=='idle'&&p.hp>0&&p.down<=f&&f>=a.next&&Math.abs(p.x-e.x)<350){
   const plan=terrorMountPlan(g,e);a.cycle++;
   startTerrorAction(g,e,plan.id,plan.why);
  }
  return;
 }
 const m=TERROR_MOVES[move.id],age=f-move.at,elapsed=age-m.tell;
 if(elapsed>=m.active+m.recovery){a.action=null;a.next=f+20;return;}
 if(move.id==='airArrow'){
  if(elapsed===-7){move.aimX=p.x;move.aimY=p.y+68;}
  if(elapsed===0)fireTerrorArrow(g,e,move);
  e.y+=Math.sin(f*.20)*.36;
  return;
 }
 if(elapsed<0){
  const target=move.id==='dive'?move.targetY+192:move.targetY+20;
  e.y+=(target-e.y)*.105;
  if(move.id==='dive')e.x+=(clamp(move.targetX-move.dir*130,W+72,ARENA_END-70)-e.x)*.085;
  return;
 }
 if(elapsed>=m.active){
  e.y+=(e.floorY+76-e.y)*.11;
  // Pull clear of Reina after a dive or sweep instead of settling on her.
  if(Math.abs(p.x-e.x)<140&&Math.abs(p.y-e.y)<130)e.x=clamp(e.x+(Math.sign(e.x-p.x)||-move.dir)*8,W+50,ARENA_END-50);
  return;
 }
 const old=e.x;
 if(move.id==='sweep')e.x+=move.dir*15;
 else{
  // Dive to a point beside Reina: the talons reach her, the body lands next to her.
  e.x+=(move.targetX-move.dir*100-e.x)*.15;
  e.y=Math.max(move.targetY+3,e.y-(8+elapsed*.48));
 }
 e.x=clamp(e.x,W+50,ARENA_END-50);
 const lead=move.dir*(move.id==='sweep'?44:72),low=move.id==='sweep'?0:5,high=move.id==='sweep'?36:82;
 if(Math.min(old,e.x)+lead-50<=p.x&&p.x<=Math.max(old,e.x)+lead+50&&
    p.y+6<=e.y+high&&p.y+110>=e.y+low){
  if(move.id!=='sweep'||p.y<=move.targetY+27)terrorHit(g,e,move.id==='dive'?150:122);
 }
}

function tickTerrorRider(g,e){
 const a=e.terror,p=g.p,f=g.frame;
 if(a.arrival){
  const landing=a.arrival;
  e.x+=(landing.x-e.x)*.15;
  e.y+=e.vy*DT;e.vy-=GRAVITY*DT;
  if(e.y<=landing.y&&e.vy<0){e.x=landing.x;e.y=e.floorY=landing.y;e.vy=0;a.arrival=null;a.landingAt=f;a.next=f+17;
   if(a.battleElf){
    e.face=Math.sign(p.x-e.x)||e.face;
    e.kind='Battle Elf Warrior';
    e.landedAt=f;
    e.hasAxe=false;
    new BattleElfWarrior(g,e,{move:dx=>moveRider(g,e,dx/DT)});
   }
  }
  return;
 }
 if(e.battleElf)return e.battleElf.tick();
 terrorGroundPhysics(g,e);
 // A stolen sword stays gone: she fights with the bow for the rest of the battle.
 if(e.hasAxe===false&&!a.disarmLogged){a.disarmLogged=true;g.log('Elven Warrior loses her sword and turns to the bow');}
 if(e.down>f)a.wasDown=true;
 else if(a.wasDown){a.wasDown=false;a.getupUntil=f+12;}
 if(!e.hp||e.down>f||e.stagger>f||e.frozenUntil>f||a.getupUntil>f)return;
 const move=a.action,gap=p.x-e.x,dist=Math.abs(gap),vertical=Math.abs(p.y-e.y);
 // Keep a body's width from Reina so the warrior never stands inside her.
 if(dist<TERROR_AI.bodyGap&&vertical<70&&!move?.id?.match(/airShot/)){
  const before=e.x;moveRider(g,e,-(Math.sign(gap)||e.face)*240);if(e.x===before)e.speed=0;
 }
 if(!move){
  if(g.options.ai==='idle'||!p.hp||p.down>f||f<a.next)return;
  const plan=terrorRiderPlan(g,e);
  if(plan.id==='approach'){
   e.face=Math.sign(gap);const before=e.x;moveRider(g,e,e.face*210);
   a.why=plan.why;if(e.x!==before)return;
   startTerrorAction(g,e,'arrow','Reina is out of reach, so she fires from here');
  }
  else startTerrorAction(g,e,plan.id,plan.why);
  a.cycle++;return;
 }
 const m=TERROR_MOVES[move.id],age=f-move.at,elapsed=age-m.tell;
 if(elapsed>=m.active+m.recovery){a.action=null;a.next=f+16;return;}
 if(elapsed===-6&&['arrow','airShot'].includes(move.id)){move.aimX=p.x;move.aimY=p.y+68;}
 if(elapsed===0&&['arrow','airShot'].includes(move.id))fireTerrorArrow(g,e,move);
 if(move.id==='guard'||elapsed<0||elapsed>=m.active||m.damage===undefined)return;
 if(move.id==='bowStrike'){
  if(elapsed<4)moveRider(g,e,move.dir*Math.max(0,(Math.abs(gap)-TERROR_AI.bodyGap)*30));
  if(Math.abs(p.x-e.x)<=96&&(p.x-e.x)*move.dir>=-10&&Math.abs(p.y-e.y)<=70)terrorHit(g,e);
  return;
 }
 if(move.id==='rush'){
  moveRider(g,e,move.dir*Math.min(485,Math.max(0,(gap*move.dir-TERROR_AI.bodyGap)*60)));
  if(elapsed<11)return;
 }
 if(move.id==='slash'){
  if(elapsed===16)move.hit=false;
  if(elapsed>=5&&elapsed<16||elapsed>=21)return;
 }
 if(Math.abs(p.x-e.x)<=104&&(p.x-e.x)*move.dir>=-10&&Math.abs(p.y-e.y)<=76)terrorHit(g,e);
}

function terrorCel(g,e){
 const a=e.terror,move=a.action,f=g.frame;
 if(a.mounted){
  if(!e.hp)return a.grounded?'fallenMount':'fallingMount';
  if(e.frozenUntil>f)return 'flight';
  if(e.down>f)return 'mountHit';
  if(e.stagger>f)return 'mountHit';
  if(!move)return Math.floor(f/9)%2?'flight':'mountedRaise';
  const phase=f-move.at-TERROR_MOVES[move.id].tell;
  if(move.id==='sweep')return phase<0?'flight':phase<30?'sweep':'mountedRaise';
  if(move.id==='dive')return phase<0?'mountedRaise':phase<22?'dive':'flight';
  return phase<-15?'mountedRaise':phase<0?'mountedAim':phase<12?'mountedRelease':'flight';
 }
 if(a.arrival)return 'dismount';
 if(!e.hp||e.down>f)return e.y>e.floorY+5?'riderAirHit':'riderDown';
 if(e.stagger>f||e.frozenUntil>f||a.getupUntil>f)return e.y>e.floorY+5?'riderAirHit':'riderHit';
 const bare=e.hasAxe===false?'Bare':'';
 if(!move)return bare?'riderRaiseBare':e.speed?'riderRush':'riderGuard';
 const phase=f-move.at-TERROR_MOVES[move.id].tell;
 if(move.id==='bowStrike')return phase<0?'riderRaiseBare':phase<14?'riderReleaseBare':'riderRaiseBare';
 if(move.id==='guard')return 'riderGuard';
 if(move.id==='rush')return phase<11?'riderRush':'riderSlash';
 if(move.id==='slash')return phase<0?'riderGuard':phase<16?'riderSlashUp':'riderSlashDown';
 if(move.id==='airShot')return (phase<-17?'riderAirRaise':phase<0?'riderAirDraw':phase<13?'riderAirRelease':'riderRaise')+bare;
 return (phase<-18?'riderRaise':phase<0?'riderDraw':phase<12?'riderRelease':'riderRaise')+bare;
}

const terrorAtlas={};
async function loadTerrorArt(){
 if(typeof Image==='undefined'||typeof fetch!=='function'||typeof location==="undefined"||location.protocol==='file:')return;
 if(terrorAtlas.loading)return terrorAtlas.loading;
 const root='assets/terror-dactyl/';
 terrorAtlas.loading=(async()=>{
  const response=await fetch(root+'manifest.json');
  if(!response.ok)throw Error('Missing Terror-dactyl manifest');
  const {moves}=await response.json();
  await Promise.all(Object.values(moves).map(async m=>{m.image=await loadImage(root+m.file);}));
  terrorAtlas.moves=moves;
 })().catch(()=>{terrorAtlas.loading=null;});
 return terrorAtlas.loading;
}

// Sample each phase separately so arrows and both slashes land on simulation ticks.
function terrorDrawing(g,e){
 const a=e.terror,f=g.frame,move=a.action,up=e.y>e.floorY+5;
 const cel=(name,i,bare=false)=>({name:name+(bare&&e.hasAxe===false?'Bare':''),i:Math.max(0,Math.floor(i))});
 const span=(age,duration,start,end)=>start+Math.floor(Math.max(0,Math.min(1,age/duration))*(end-start));
 if(a.mounted){
  if(!e.hp)return a.grounded?cel('fallen',Math.min(11,f-a.landedAt)):cel('fall',Math.min(11,(f-a.breakAt)/2));
  if(e.frozenUntil>f){
   const left=e.frozenUntil-f;
   if(left<=18)return cel('thaw',(18-left)*12/18);
   return cel('frozen',Math.max(0,f-(e.lastIceFreeze??e.frozenAt??0))/3%12);
  }
  if(e.down>f){
   const descent=a.descent;
   if(e.y>e.floorY||e.vy>0){
    const age=f-(descent?.start??e.fallAt??e.downStart??a.hitAt??f);
    return cel('airFall',Math.min(11,age*12/(descent?.ticks??24)));
   }
   return cel('mountedDown',Math.min(11,f-(descent?.landedAt??e.fallAt??a.hitAt??f)));
  }
  if(e.stagger>f)return cel('flinch',Math.min(11,f-(a.hitAt??f)));
  if(!move)return cel('flight',f/3%12);
 }else{
  if(a.arrival)return cel('dismount',Math.min(11,(f-a.spawnAt)/3),true);
  if(!e.hp||e.down>f)return cel(up?'tumble':'down',Math.min(11,(f-(a.hitAt??f))/2),true);
  if(e.stagger>f||e.frozenUntil>f)return cel(up?'tumble':'hurt',Math.min(11,f-(a.hitAt??f)),true);
  if(a.getupUntil>f)return cel('rise',12+f-a.getupUntil,true);
  if(!move){
   if(f-a.landingAt<12)return cel('rise',f-a.landingAt,true);
   if(e.hasAxe===false)return cel('readyBare',f/5%12);
   return a.walkAt===f?cel('walk',a.distance/7%12):cel('idle',f/5%12);
  }
 }
 const id=move.id,m=TERROR_MOVES[id],age=f-move.at,u=age-m.tell;
 if(id==='guard')return cel(id,f-a.guardHit<8?4+(f-a.guardHit):span(age,39,0,11));
 if(id==='slash')return cel(id,u<0?span(age,13,0,5):u<16?span(u,15,6,11):u<24?span(u-16,7,12,13):span(u-24,20,14,17));
 if(id==='rush')return cel(id,u<0?span(age,19,0,5):u<11?span(u,10,6,9):u<22?span(u-11,10,10,11):span(u-22,31,12,17));
 const name=id==='bowStrike'?'bowStrikeBare':id;
 const [first,last,end]=id==='airArrow'?[7,7,17]:id==='bowStrike'?[4,7,11]:['arrow','airShot'].includes(id)?[6,6,14]:[6,11,17];
 return cel(name,u<0?span(age,m.tell-1,0,first-1):u<m.active?span(u,m.active-1||1,first,last):span(u-m.active,m.recovery-1,last+1,end),['arrow','airShot'].includes(id));
}

function paintTerror(c,g,offset,e){
 if(e.battleElf)return paintBattleElfWarrior(c,e.battleElf,offset);
 const a=e.terror,key=terrorCel(g,e),sprite=art.terror?.[key]?.image;
 const draw=terrorAtlas.moves&&terrorDrawing(g,e),sheet=terrorAtlas.moves?.[draw?.name];
 if(!sprite&&!sheet)return;
 const mounted=a.mounted,living=e.hp>0;
 const x=e.x-offset,y=FLOOR-e.y;
 c.save();c.translate(x,y);
 const iced=mounted&&sheet&&living&&e.frozenUntil>g.frame;
 if(!iced&&e.frozenUntil>g.frame)c.filter='brightness(1.24) saturate(.55) hue-rotate(18deg)';
 else if(!iced&&e.flash>g.frame)c.filter='brightness(1.30)';
 if(sheet){
  const [w,h]=sheet.cell,i=draw.i,scale=mounted?1:.88;
  c.scale(e.face*scale,scale);
  c.drawImage(sheet.image,i%sheet.cols*w,Math.floor(i/sheet.cols)*h,w,h,-sheet.centerX,-sheet.pivotY,w,h);
  if(iced&&e.flash>g.frame){
   const crack=[[-35,-98],[-14,-81],[-23,-74],[2,-62],[13,-65],[28,-47]];
   poly(c,crack,'#216098',3);poly(c,crack,'#efffff',1.5);
  }
 }else{
  const heights={flight:184,mountedRaise:148,mountedRelease:159,mountedAim:151,sweep:103,dive:171,mountHit:173,
   fallingMount:154,fallenMount:66,dismount:122,riderHit:145,riderAirHit:116,riderDown:52,riderRush:126,
   riderSlash:128,riderSlashUp:146,riderSlashDown:140,riderAirRaise:132,riderAirDraw:132,riderAirRelease:132};
  const scale=Math.min((heights[key.replace('Bare','')]??157)/sprite.height,(mounted?330:245)/sprite.width);
  const height=sprite.height*scale,width=sprite.width*scale;
  const foot={flight:.71,mountHit:.82,fallingMount:.92}[key]??1;
  if(mounted&&a.action?.id==='airArrow')c.rotate(-e.face*clamp((e.y-g.p.y)*.002,0,.21));
  if(a.action?.id==='bowStrike'){
   const t=g.frame-a.action.at-TERROR_MOVES.bowStrike.tell;
   c.rotate(-e.face*(t<0?-.08*clamp((t+12)/12,0,1):.22*Math.max(0,1-t/14)));
  }
  if(key==='mountHit')c.rotate(e.face*.14*Math.sin(Math.PI*clamp((e.stagger-g.frame)/11,0,1)));
  if(e.face>0)c.scale(-1,1);
  c.drawImage(sprite,-width/2,-height*foot,width,height);
 }
 c.restore();
 if(living)paintElementHits(c,e,g.frame,x,y,undefined,g.ragingFlames);
 if(living&&a.action?.id==='guard'){
  const flash=g.frame-(a.guardHit??-99)<8?.9:.45;
  c.save();c.strokeStyle=`rgba(232,240,214,${flash})`;c.lineWidth=2;c.beginPath();c.ellipse(x+e.face*24,y-78,20,56,0,-1.4,1.4);c.stroke();c.restore();
 }
 const move=a.action;
 if(living&&move?.id==='bowStrike'){
  const t=g.frame-move.at-TERROR_MOVES.bowStrike.tell;
  if(t>=0&&t<9){c.save();c.strokeStyle=`rgba(244,226,170,${.7*(1-t/9)})`;c.lineWidth=5;c.beginPath();
   c.arc(x+e.face*20,y-92,62,e.face>0?-1.3:Math.PI+1.3,e.face>0?.5:Math.PI-.5,e.face<0);c.stroke();c.restore();}
 }
 if(living&&move&&['sweep','dive','rush'].includes(move.id)){
  const age=g.frame-move.at,tell=TERROR_MOVES[move.id].tell;
  if(age<tell){
   const ground=FLOOR-move.targetY;
   ellipse(c,move.targetX-offset,ground-1,39,5,rgb('255,174,93',.35+Math.sin(age*.55)*.19));
  }
 }
}

// Sword and arrows thrown back by Reina's magnetism.
function paintTerrorSteel(c,g,q,x,y){
 c.save();c.translate(x,y);
 if(q.steel==='arrow'){
  const t=q.target,tx=t?x+t.x-q.x:x+q.dir*50,ty=t?y-(enemyCenter(t)-q.y):y;
  c.rotate(Math.atan2(ty-y,tx-x));
  stroke(c,-28,0,-3,0,'#805a38',2);
  poly(c,[[0,0],[-8,-2.7],[-6,0],[-8,2.7]],null,1,'#e4ecf6');
  stroke(c,-21,0,-28,-3,'#e2d6ae',1.5);stroke(c,-21,0,-28,3,'#e2d6ae',1.5);
 }else if(q.pointFirst){
  // Battle Elf sword fired back: flies point first at its owner, with a streak.
  const t=q.target,tx=t?x+t.x-q.x:x+q.dir*50,ty=t?y-(enemyCenter(t)-q.y):y;
  c.rotate(Math.atan2(ty-y,tx-x));
  for(let i=1;i<=4;i++)stroke(c,-24-i*16,0,-24-i*16-18,0,`rgba(214,170,255,${.5-i*.1})`,6-i);
  poly(c,[[0,-4.5],[62,-3],[74,0],[62,3],[0,4.5]],'#e6ecf3',1.2,'#8f9aa6');
  stroke(c,4,0,60,0,'#ffffff',1.2);
  stroke(c,0,-13,0,13,'#d9a441',4.5);
  stroke(c,-2,0,-20,0,'#4b3324',5);
  c.fillStyle='#d9a441';c.beginPath();c.arc(-22,0,4.5,0,Math.PI*2);c.fill();
 }else{
  c.rotate(g.frame*q.dir*.55);
  poly(c,[[0,-4],[54,-2.6],[64,0],[54,2.6],[0,4]],'#dfe6ee',1.2,'#8f9aa6');
  stroke(c,4,0,52,0,'#ffffff',1);
  stroke(c,0,-12,0,12,'#c9c3ad',4);
  stroke(c,-2,0,-22,0,'#4b3324',5);
  c.fillStyle='#c9c3ad';c.beginPath();c.arc(-24,0,4,0,Math.PI*2);c.fill();
 }
 c.restore();
}
