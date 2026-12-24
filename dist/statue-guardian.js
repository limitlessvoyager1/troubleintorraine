const STATUE_GUARDIAN=Object.freeze({
 height:187,radius:43,combos:8,walk:82,awake:50,notice:280,decision:30,awakeLimit:2,tokens:2,
 block:{refill:10/60,wait:120,broken:90,normal:8,heavy:25,special:35},
 storm:{combo:25,special:100,rain:1.5,refill:10/60,wait:180,stand:30,lock:240},
 thermal:{heat:180,chill:180,slow:1.25,bonus:1.5,drain:40,stagger:40,cooldown:480},
 disarm:{hold:45,swordReturn:300,stagger:30},
 range:{bash:115,slash:209,thrust:390,ground:248,stomp:135},
 attacks:{
  slash:{tells:[24,18,20],active:6,recover:40,damage:[.10,.12,.12]},
  thrust:{tells:[30],active:8,recover:50,damage:[.14],travel:218},
  shield:{tells:[14],active:6,recover:24,damage:[.05]},
  ground:{tells:[34],active:10,recover:60,damage:[.12]},
  stomp:{tells:[22],active:8,recover:30,damage:[.08]}
 }
});
const GUARDIAN_PRESETS=Object.freeze({
 easy:{idle:.25,slashes:2,tell:6,dodges:3,dodgeTime:480,groundCD:480,guard:80,kneel:150,turn:75,damage:.8},
 normal:{idle:.15,slashes:2,tell:0,dodges:2,dodgeTime:480,groundCD:360,guard:100,kneel:120,turn:60,damage:1},
 hard:{idle:.08,slashes:3,tell:-4,dodges:2,dodgeTime:600,groundCD:300,guard:120,kneel:100,turn:50,damage:1.15}
});
const GUARDIAN_ATTACK_NAMES={slash:'Sword Slash',thrust:'Sword Thrust',shield:'Shield Bash',ground:'Ground Bash',stomp:'Stomp'};
const GUARDIAN_CHOICES=['slash','thrust','shield','ground','walk','hold'];
const GUARDIAN_WEIGHTS=[[35,0,45,5,0,15],[55,15,10,5,0,15],[0,45,0,0,40,15],[0,0,0,0,85,15]];
const guardianPreset=g=>GUARDIAN_PRESETS[g.options.guardianDifficulty]??GUARDIAN_PRESETS.normal;
const guardianShield=e=>e.guardian.shield&&e.hp>=e.max*.25;
const guardianComboHP=()=>HANAFUBUKI.reduce((sum,w)=>sum+w.damage,0);
// Body spacing is independent of the attack hitboxes so sword and shield strikes
// can reach while the fighters' solid silhouettes stay apart.
const GUARDIAN_BODY={gap:96,top:151,heroHeight:126};
function guardianBodiesMeet(heroY,guardianY){
 return heroY<guardianY+GUARDIAN_BODY.top&&heroY+GUARDIAN_BODY.heroHeight>guardianY;
}
function guardianBodyLimit(from,to,center,gap=GUARDIAN_BODY.gap){
 const side=Math.sign(from-center)||-Math.sign(to-from)||1,edge=center+side*gap;
 return (to-edge)*side<0?edge:to;
}
function guardianLimitReina(g,from,to,y,landingOnly=false){
 let next=to;
 for(const e of g.ruins.guardians){
  if(e.guardian.dropped||!guardianBodiesMeet(y,e.y))continue;
  if(landingOnly&&Math.abs(next-e.x)>=GUARDIAN_BODY.gap)continue;
  next=guardianBodyLimit(from,next,e.x);
 }
 return clamp(next,W+35,ARENA_END-29);
}
function guardianBlinking(g){
 const m=g.p.move;
 return isDenko(m)&&denkoBolt(g.frame-m.start);
}

const guardianFloor=(g,e,x)=>g.ruins.solids(g).find(s=>!['coals','weak','drop'].includes(s.kind)&&x-W>=s.left&&x-W<=s.right&&Math.abs(e.y-s.top)<=12);
function makeStatueGuardian(g,x,y=0,decoy=false){
 if(typeof Image!=='undefined')void loadStatueGuardianArt();
 const config=guardianPreset(g);
 return {...freshActor(x,STATUE_GUARDIAN.combos*guardianComboHP(),-1),y,floorY:y,kind:'guardian',slideWeight:'heavy',elementRules:true,weaknesses:['storm','wind','lightning'],
  guardian:{config,decoy,state:'dormant',shield:true,sword:true,guard:config.guard,kneel:0,hits:[],dodges:[],next:0,walk:false}};
}
function awakeGuardian(g,e){
 const s=e.guardian;
 if(s.state!=='dormant'||s.decoy||e.hp<=0||g.ruins.guardians.filter(a=>a.hp>0&&a.guardian.state!=='dormant').length>=STATUE_GUARDIAN.awakeLimit)return false;
 s.state='awakening';s.awakeAt=g.frame+STATUE_GUARDIAN.awake;
 s.awakeStarted=g.frame;
 g.sound?.('statueWake');g.log('Statue Guardian awakens');guardianFX(g,'dust',e,{life:48});return true;
}
function guardianFX(g,kind,e,extra={}){
 g.fx('statue-'+kind,e.x,e.y,{dir:e.face,life:30,...extra});
}
function guardianStage(s,f){
 if(!s.move)return null;
 const part=s.move.windows.find(w=>f<w.end);
 if(!part)return 'recovery';
 return f<part.start?'wind-up':'active';
}
function interruptGuardian(g,e,until){
 const s=e.guardian;
 s.staggerStart=g.frame;s.stagger=Math.max(s.stagger??0,until);
 if(s.move?.id==='ground'&&g.frame<s.move.end)return;
 s.turn=null;s.move=null;s.walk=false;
}
function damageGuardian(g,e,raw,force,dir,name,launch,element,source){
 const c=STATUE_GUARDIAN,s=e.guardian,f=g.frame,p=g.p;
 if(!e.hp||s.decoy)return false;
 if(element==='earth'){
  guardianFX(g,'block',e,{life:16});return false;
 }
 const dormant=s.state==='dormant'||s.state==='awakening';
 if(s.state==='dormant')awakeGuardian(g,e);
 const trap=source?.ruinsTrap;
 const storm=['storm','wind','lightning'].includes(element);
 const phase=guardianStage(s,f),front=dir*e.face<=0,down=s.kneelEnd>f,broken=s.broken>f;
 const shield=!dormant&&!trap&&!source?.guardianThrown&&!down&&!broken&&front&&guardianShield(e);
 const isSpecial=['dragon','hyper','spin'].includes(source?.id)||source?.raijin||source?.tatsumakiBurst||source?.otatsuSlam||source?.earthKnock||source?.denji;
 let amount=raw*(storm&&!shield?1.4:1);
 if(trap){
  if(name==='Spear plate')amount=e.max*.10;
  if(name==='Falling slab'){amount=e.max*.20;interruptGuardian(g,e,f+60);}
 }
 if(element==='fire')s.heat=f+c.thermal.heat;
 if(element==='ice')s.chill=f+c.thermal.chill;
 const thermal=element==='ice'&&s.heat>f&&!(s.thermalReady>f);
 let blocked=false;
 if(shield&&phase==='recovery')amount*=storm?1.4*.7:.7;
 else if(shield){
  blocked=true;
  const drain=isSpecial?c.block.special:force>=400||source?.charged||source?.id==='charge'||source?.id==='power'?c.block.heavy:c.block.normal;
  const elementalDrain=element==='fire'||element==='magnetic'?1.5:1;
  s.guard=Math.max(0,s.guard-drain*elementalDrain*(e.hp<e.max*.5?1.25:1));
  s.guardHit=f;amount*=storm?.25:e.hp<e.max*.5?.40:0;
  guardianFX(g,'block',e,{life:19});g.sound?.('statueClang');
 }
 if(thermal){
  s.thermalReady=f+c.thermal.cooldown;s.heat=0;
  amount+=c.thermal.bonus*guardianComboHP();
  s.guard=Math.max(0,s.guard-c.thermal.drain);s.guardHit=f;
  interruptGuardian(g,e,f+c.thermal.stagger);guardianFX(g,'steam',e,{life:46});g.sound?.('statueCrack');
 }
 if(s.guard<=0&&guardianShield(e)&&!broken){
  s.breakStart=f;s.broken=f+c.block.broken;interruptGuardian(g,e,s.broken);
  guardianFX(g,'break',e,{life:38});g.sound?.('statueCrack');
 }
 if(storm)s.stormSpark=f+21;
 if(storm&&!(s.kneelLock>f)&&!down){
  const rain=g.ruins.areaInfo.arena||g.ruins.areaInfo.rain?.some(x=>Math.abs(x-(e.x-W))<50);
  s.kneel=Math.min(100,s.kneel+(isSpecial?c.storm.special:c.storm.combo)*(rain?c.storm.rain:1));
  s.kneelHit=f;
  if(s.kneel>=100){
   s.kneelStart=f;s.kneelEnd=f+s.config.kneel+c.storm.stand;s.kneelLock=s.kneelEnd+c.storm.lock;
   s.kneel=0;interruptGuardian(g,e,s.kneelEnd);
   guardianFX(g,'kneel',e,{life:48});g.sound?.('statueCrack');
  }
 }
 if(!trap){s.hits.push(f);s.hits=s.hits.filter(at=>f-at<=120);}
 amount=Math.round(amount*100)/100;
 if(!amount)return false;
 const old=e.hp;
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-amount)*100)/100);
 if(old>=e.max*.5&&e.hp<e.max*.5&&guardianShield(e))guardianFX(g,'dust',e,{life:37});
 if(old>=e.max*.25&&e.hp<e.max*.25){guardianFX(g,'break',e,{life:43});g.sound?.('statueCrack');}
 if(!blocked&&!front&&!dormant&&!s.move){s.staggerStart=f;s.stagger=Math.max(s.stagger??0,f+7);}
 if(source?.guardianThrown)interruptGuardian(g,e,f+c.disarm.stagger);
 e.flash=f+6;
 g.fx('number',e.x,e.y+c.height,{amount,which:'guardian',life:43});
 g.log('Statue Guardian −'+amount+' HP',{who:'guardian',damage:amount,move:name});
 if(!e.hp){s.death=f;s.state='dead';s.move=null;s.turn=null;guardianFX(g,'collapse',e,{life:60});g.sound?.('statueFall');}
 return true;
}
function startGuardianAttack(g,e,id,counter=false){
 const s=e.guardian,c=STATUE_GUARDIAN,p=g.p,f=g.frame,d=s.config,attack=c.attacks[id];
 if(!attack||!e.hp||!p.hp||s.decoy||s.state==='dormant'||s.awakeAt>f||s.move||s.turn||s.stagger>f||s.kneelEnd>f||s.broken>f||
  (p.down||0)+30>f&&p.down>0||g.ruins.possession||g.ruins.respawn||g.ruins.protected>f||
  g.ruins.guardians.some(other=>other!==e&&other.hp>0&&other.guardian.move))return false;
 if(id==='shield'&&!guardianShield(e)||id==='stomp'&&s.sword||
  !['shield','stomp'].includes(id)&&!s.sword||id==='ground'&&s.groundReady>f)return false;
 const dir=e.face;
 const gap=(p.x-e.x)*dir,range=id==='shield'?c.range.bash:c.range[id];
 if((id==='ground'||id==='stomp'?Math.abs(gap)>range:gap< -14||gap>range)||Math.abs(p.y-e.y)>130)return false;
 const slots=g.guardCombatSlots();
 if(!counter&&slots.active+c.tokens>slots.limit)return false;
 let at=f;
 const tells=id==='slash'?attack.tells.slice(0,d.slashes):attack.tells;
 const windows=tells.map((tell,index)=>{
  const base=id==='ground'?tell:Math.max(id==='shield'?14:18,tell+d.tell);
  const start=at+Math.ceil(base*(s.chill>f?c.thermal.slow:1)),end=start+attack.active;
  const part={start,end,index,spent:false};at=end;return part;
 });
 s.walk=false;s.move={id,unblockable:id==='ground'||id==='stomp',start:f,end:at+attack.recover,dir,windows,counter,x:e.x};
 if(id==='ground'){s.dodges=[];s.groundReady=f+d.groundCD;}
 g.sound?.(id==='ground'||id==='thrust'?'statueRumble':'statueWind');
 return true;
}
function guardianTravel(g,e,target){
 const p=g.p;
 let bounded=target;
 if(p.hp>0&&!g.ruins.respawn&&!guardianBlinking(g)&&guardianBodiesMeet(p.y,e.y))
  bounded=guardianBodyLimit(e.x,bounded,p.x);
 for(const other of g.ruins.guardians){
  if(other!==e&&!other.guardian.dropped&&Math.abs(other.y-e.y)<80)
   bounded=guardianBodyLimit(e.x,bounded,other.x,86);
 }
 // Contact stops an advancing guardian without bouncing it backwards.
 target=target>=e.x?clamp(bounded,e.x,target):clamp(bounded,target,e.x);
 const surface=guardianFloor(g,e,target);
 if(!surface)return false;
 // A long thrust must have solid support throughout the swept distance.
 if(Math.abs(target-e.x)>16){
  for(let x=e.x;x!==target;){
   const delta=target-x;x+=Math.sign(delta)*Math.min(16,Math.abs(delta));
   if(!guardianFloor(g,e,x))return false;
  }
 }
 e.x=target;e.y=e.floorY=surface.top;return true;
}
function tickGuardianAttack(g,e){
 const s=e.guardian,m=s.move,c=STATUE_GUARDIAN,p=g.p,f=g.frame;
 const part=m.windows.find(w=>f>=w.start&&f<w.end);
 s.state=guardianStage(s,f)??'guard';
 if(part){
  const at=f-part.start,attack=c.attacks[m.id],dir=m.dir;
  if(at===0){
   guardianFX(g,m.id==='ground'||m.id==='stomp'?'wave':m.id==='shield'?'bash':'arc',e,{move:m.id,life:32});
   g.sound?.(m.id==='ground'||m.id==='stomp'?'statueFall':'statueSwing');
  }
  if(m.id==='thrust')guardianTravel(g,e,clamp(e.x+dir*attack.travel/attack.active,W+45,ARENA_END-50));
  const aoe=m.id==='ground'||m.id==='stomp';
  const range=aoe?c.range[m.id]:m.id==='shield'?c.range.bash:m.id==='thrust'?150:174;
  const gap=(p.x-e.x)*dir,above=p.y-e.y;
  if(!part.spent&&(aoe?Math.abs(gap)<=range:gap>=-13&&gap<=range)&&above<(aoe?39:145)&&above> -39&&p.down<=f){
   part.spent=true;
   const hitDir=aoe?Math.sign(p.x-e.x)||dir:dir;
   const knock=m.id==='slash'?part.index>0:m.id!=='shield';
   if(m.id==='shield'){
    g.applyDamage('hero',p.max*attack.damage[part.index]*s.config.damage,0,hitDir,'Shield Bash',0,'normal',0,e);
    if(p.hurtAt===f)p.recoil=hitDir*1590*(p.guardState?.blockAt===f?REINA_GUARD.push:1);
   }else g.applyDamage('hero',p.max*attack.damage[part.index]*s.config.damage,knock?555:126,
    hitDir,GUARDIAN_ATTACK_NAMES[m.id],knock?124:0,'normal',part.index,e);
   if(p.move?.hanpatsu?.target===e&&m.id!=='ground')interruptGuardian(g,e,f+30);
  }
 }
 if(f>=m.end){s.move=null;s.state='guard';s.next=f;}
}
function tickGuardian(g,e){
 const s=e.guardian,c=STATUE_GUARDIAN,p=g.p,f=g.frame;
 if(s.decoy)return;
 if(!e.hp){
  if(!s.dropped&&f>=s.death+60){
   s.dropped=true;g.ruins.guardianDrops.push({x:e.x,y:e.y});
  }
  return;
 }
 if(s.state==='dormant'){
  if(g.options.ai!=='idle'&&Math.abs(p.x-e.x)<bleedNotice(p,c.notice))awakeGuardian(g,e);
  return;
 }
 if(s.awakeAt>f){
  const age=f-s.awakeStarted;
  if(age===16||age===34){guardianFX(g,'dust',e,{life:28});g.sound?.(age===34?'statueStep':'statueCrack');}
  return;
 }
 if(s.state==='awakening'){s.state='guard';s.openingAttack=g.options.ai!=='idle';}
 if(s.swordReturn>0&&s.swordReturn<=f){
  s.sword=true;s.swordReturn=0;
  if(g.ruins.guardianWeapon?.owner===e&&g.ruins.guardianWeapon.kind==='sword')g.ruins.guardianWeapon=null;
  guardianFX(g,'return',e,{from:p.x,fromY:p.y+91,life:22});g.sound?.('statueClang');
 }
 if(s.broken&&s.broken<=f){s.broken=0;s.guard=s.config.guard;}
 if(!(s.broken>f)&&f-(s.guardHit??0)>c.block.wait)s.guard=Math.min(s.config.guard,s.guard+c.block.refill);
 if(f-(s.kneelHit??0)>c.storm.wait)s.kneel=Math.max(0,s.kneel-c.storm.refill);
 const dodge=p.move&&p.move.id==='dodge';
 if(s.lastDodge&&s.lastDodge!==dodge&&!dodge&&(p.x-e.x)*e.face<0&&Math.abs(p.x-e.x)<c.notice)s.dodges.push(f);
 s.lastDodge=dodge;
 s.dodges=s.dodges.filter(at=>f-at<=s.config.dodgeTime);
 s.hits=s.hits.filter(at=>f-at<=120);
 if(s.move){tickGuardianAttack(g,e);return;}
 if(s.kneelEnd>f){s.state='kneel';return;}
 if(s.stagger>f){s.state='stagger';return;}
 if(g.options.ai==='idle')return;
 if(s.turn){
  s.state='turn';
  if(f>=s.turn.end){e.face=s.turn.dir;s.turn=null;s.next=f;s.state='guard';}
  return;
 }
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face;
 const partner=g.ruins.guardians.find(a=>a!==e&&a.hp>0&&!a.guardian.decoy&&a.guardian.state!=='dormant');
 if(partner&&g.ruins.guardians.indexOf(e)>g.ruins.guardians.indexOf(partner)&&(partner.x-p.x)*(e.x-p.x)>=0){
  const flank=clamp(p.x+Math.sign(p.x-partner.x||1)*132,W+44,ARENA_END-45),step=Math.sign(flank-e.x)*c.walk*DT;
  if(guardianTravel(g,e,e.x+step)){
   s.state='walk';e.distance+=Math.abs(step);return;
  }
 }
 if(gap<c.range.ground&&s.dodges.length>=s.config.dodges&&startGuardianAttack(g,e,'ground',true))return;
 if(gap<c.range.ground&&s.hits.length>=6&&startGuardianAttack(g,e,'ground'))return;
 if(dir!==e.face){
  s.turn={start:f,end:f+Math.ceil(s.config.turn*(s.chill>f?c.thermal.slow:1)),dir};s.walk=false;
  g.sound?.('statueTurn');return;
 }
 if(s.openingAttack&&startGuardianAttack(g,e,gap<=c.range.bash?'shield':gap<=c.range.slash?'slash':'thrust')){
  s.openingAttack=false;return;
 }
 if(f>=s.next){
  s.next=f+c.decision;s.walk=false;
  if(Math.random()>=s.config.idle){
   const table=GUARDIAN_WEIGHTS[gap<=c.range.bash?0:gap<=c.range.slash?1:gap<=c.range.thrust?2:3].slice();
   if(e.hp<e.max*.25){table[0]+=15;table[5]-=15;}
   let roll=Math.random()*100;
   for(const [i,id] of GUARDIAN_CHOICES.entries()){
    if((roll-=table[i])>=0)continue;
    if(id==='walk')s.walk=true;
    else if(id!=='hold'&&startGuardianAttack(g,e,!s.sword&&id!=='shield'?'stomp':id))return;
    if(!s.sword&&gap<c.range.stomp&&startGuardianAttack(g,e,'stomp'))return;
    break;
   }
  }
 }
 s.state=s.sword?'guard':'disarmed';
 if(s.walk&&gap>80){
  const prev=e.x;
  guardianTravel(g,e,clamp(e.x+dir*c.walk*DT,W+44,ARENA_END-45));
  if(e.x!==prev){s.state='walk';e.distance+=Math.abs(e.x-prev);
   if(f%24===0){guardianFX(g,'dust',e,{life:22});g.sound?.('statueStep');}
  }
 }
}
const guardianWeaponType=type=>type==='guardianShield'||type==='guardianSword';
function guardianCandidates(g,e){
 const s=e.guardian;
 if(s.decoy||s.state==='dormant'||s.awakeAt>g.frame||s.move?.id==='ground'||Math.abs(g.p.x-e.x)>W*.48)return [];
 return [
  guardianShield(e)&&{type:'guardianShield',object:e,x:e.x+e.face*38,y:e.y+121,label:'Bronze shield'},
  s.sword&&{type:'guardianSword',object:e,x:e.x-e.face*33,y:e.y+85,label:'Bronze sword'}
 ].filter(Boolean);
}
function tickGuardianPull(g,lock){
 const c=STATUE_GUARDIAN,e=lock.candidate.object,s=e.guardian,p=g.p,f=g.frame;
 const shield=lock.candidate.type==='guardianShield';
 if(g.room!==lock.room||g.currentGem()!=='magnetic'||!e.hp||!p.hp||p.down>f||p.stagger>f||
  p.hurtAt>=lock.start||s.move?.id==='ground'||!(shield?guardianShield(e):s.sword)){
  g.cancelManipulation();g.sound?.('statueClang');return;
 }
 if(lock.release!==undefined&&lock.release-lock.start<c.disarm.hold){
  g.cancelManipulation();g.sound?.('statueClang');return;
 }
 if(f-lock.start<c.disarm.hold)return;
 if(shield)s.shield=false;
 else{s.sword=false;s.swordReturn=f+c.disarm.swordReturn;}
 if(s.move)interruptGuardian(g,e,f+12);
 g.ruins.guardianWeapon={owner:e,kind:shield?'shield':'sword',taken:f};
 g.unlockManipulation(false);g.manipulation=null;
 g.sound?.('statueCrack');g.log(shield?'Bronze shield torn away':'Bronze sword torn away');
}
function throwGuardianWeapon(g){
 const r=g.ruins,weapon=r?.guardianWeapon;
 if(!weapon||g.currentGem()!=='magnetic'||!g.p.hp)return false;
 const p=g.p,f=g.frame;
 if(p.down>f||p.stagger>f||p.move)return false;
 r.guardianWeapon=null;r.guardianFlights.push({...weapon,x:p.x+p.face*75,y:p.y+107,life:38});
 p.manipulationPoseUntil=f+12;g.sound?.('statueSwing');
 return true;
}
function tickGuardianExtras(g){
 const r=g.ruins,p=g.p;
 r.guardianFlights=r.guardianFlights.filter(q=>{
  const e=q.owner,target=e.hp>0?e:g.nearestEnemy(q.x);
  if(!target||q.life--<=0)return false;
  const dx=target.x-q.x,dy=enemyCenter(target)-q.y,gap=Math.hypot(dx,dy);
  if(gap<=35){
   g.applyDamage(target,guardianComboHP(),0,Math.sign(dx)||p.face,'Returned bronze '+q.kind,0,'magnetic',0,{guardianThrown:true});
   guardianFX(g,'block',target,{life:24});g.sound?.('statueClang');return false;
  }
  q.x+=dx/gap*32;q.y+=dy/gap*32;return true;
 });
 r.guardianDrops=r.guardianDrops.filter(q=>{
  if(Math.abs(p.x-q.x)>39||Math.abs(p.y-q.y)>75||p.hp>=p.max||p.hp<=0)return true;
  const healed=healReina(p,35);g.log('Restored '+healed+' HP');g.sound?.('ruinsGate');return false;
 });
}
function setupRuinsGuardians(g,r,index){
 r.guardians=[];r.guardianDrops=[];r.guardianFlights=[];r.guardianWeapon=null;
 const mode=r.test?g.options.guardianPractice:null;
 if(mode==='single'||mode==='pair'){
  const left=380,right=794;
  const here=(x)=>Math.max(0,...r.areaInfo.stone.filter(s=>s.left<=x&&s.right>=x&&s.top<=95).map(s=>s.top));
  r.guardians=[makeStatueGuardian(g,W+left,here(left))];
  if(mode==='pair')r.guardians.push(makeStatueGuardian(g,W+right,here(right)));
  return;
 }
 if(r.cleared.has(index)||r.test&&g.options.spiritPractice&&g.options.spiritPractice!=='story')return;
 if(index===1)r.guardians.push(makeStatueGuardian(g,W+884,0,true));
 if(index===4)r.guardians.push(makeStatueGuardian(g,W+785,0));
 if(index===5)r.guardians.push(makeStatueGuardian(g,W+866,0));
 if(index===11)r.guardians.push(makeStatueGuardian(g,W+920,0));
}
const GUARDIAN_SOLES={
 guard:300,stride:300,raise:299,slash:299,kneel:302,rubble:296,
 'no-shield':300,'no-sword':301,unarmed:298,
 'bash-load':299,'bash-hit':299,'bash-recover':299,dormant:299,awaken:299,'step-down':299
};
function guardianPose(g,e){
 const s=e.guardian,f=g.frame,m=s.move,phase=guardianStage(s,f);
 if(s.death!==undefined&&f-s.death>=22)return 'rubble';
 if(s.state==='dormant')return 'dormant';
 if(s.state==='awakening'){
  const remaining=s.awakeAt-f;
  return remaining>34?'dormant':remaining>18?'awaken':'step-down';
 }
 if(m?.id!=='ground'&&s.kneelEnd>f+STATUE_GUARDIAN.storm.stand*.65)return 'kneel';
 if(m?.id==='shield'){
  if(phase==='wind-up')return 'bash-load';
  if(phase==='active')return 'bash-hit';
  return f<m.windows[0].end+12?'bash-recover':'guard';
 }
 if(!s.sword)return m?.id==='stomp'||!guardianShield(e)?'unarmed':'no-sword';
 if(!guardianShield(e))return 'no-shield';
 if(m)return phase==='wind-up'?'raise':m.id==='ground'||m.id==='thrust'||m.id==='slash'&&phase==='active'?'slash':'guard';
 return s.state==='walk'&&Math.floor(e.distance/23)%2?'stride':'guard';
}
function paintGuardian(c,g,offset,e){
 const s=e.guardian,f=g.frame,v=g.visualFrame,move=s.move,phase=guardianStage(s,f);
 if(s.dropped)return;
 const x=e.x-offset,y=FLOOR-e.y,birth=s.state==='awakening'?clamp((s.awakeAt-f)/18,0,1):0;
 const key=guardianPose(g,e),atlas=statueGuardianAtlasKey(g,e);
 const unarmedBash=!s.sword&&key.startsWith('bash-');
 const img=art.statueGuardian?.[unarmedBash?key+'-unarmed':key]?.image;
 if(!atlas&&!img)return;
 if(s.state==='dormant'||s.state==='awakening'){
  const alpha=s.state==='dormant'?1:birth;
  poly(c,[[x-50,y],[x-44,y-14*alpha],[x+42,y-14*alpha],[x+49,y]],rgb('63,75,60',alpha),1,rgb('108,116,91',alpha*.82));
 }
 ellipse(c,x,y,53,6,'#16262076');
 c.save();c.translate(x,y-(s.state==='dormant'?14:birth*14));
 const turn=s.turn?clamp((f-s.turn.start)/(s.turn.end-s.turn.start),0,1):0;
 const face=s.turn&&turn>.5?s.turn.dir:e.face;
 const squash=s.turn?Math.max(.31,Math.abs(Math.cos(turn*Math.PI))):1;
 c.scale(face*squash,1);
 if(!atlas)c.scale(.86,.86);
 if(!atlas&&s.death!==undefined&&key!=='rubble')c.globalAlpha=clamp(1-(f-s.death)/31,0,1);
 if(e.flash>f)c.filter='brightness(1.34)';
 else if(s.chill>f)c.filter='brightness(1.04) saturate(.72)';
 else if(s.state==='dormant')c.filter='brightness(.79) saturate(.68)';
 if(atlas)paintStatueGuardianAtlasBody(c,g,e,atlas);
 else c.drawImage(img,-238,-GUARDIAN_SOLES[key]);
 c.restore();
 if(s.state==='dormant'||s.decoy||s.death!==undefined)return;
 const eyeX=atlas?x+face*squash*(atlas.attachment.eye[0]-atlas.cx)*atlas.scale:x+face*34,eyeY=atlas?y-birth*14+(atlas.attachment.eye[1]-atlas.baseline)*atlas.scale:y-(key==='kneel'?125:165);
 const bright=s.state==='awakening'?clamp(1-(s.awakeAt-f)/40,0,1):Math.sin(v*.12)*.18+.72;
 ellipse(c,eyeX,eyeY,3.8,2,rgb('193,255,140',bright));
 if(s.heat>f||e.hp<e.max*.75){
  const tone=s.heat>f?'255,133,61':'185,200,163';
  for(let i=0;i<4;i++){const dx=eyeX-face*(21+i*6),dy=y-145+i*15;
   poly(c,[[dx+7,dy-4],[dx+1,dy+2],[dx+6,dy+8],[dx-9,dy+17]],rgb(tone,s.heat>f?.82:.35),1.6);
  }
 }
 if(guardianShield(e)&&s.guard<s.config.guard*.72){
  const k=1-s.guard/s.config.guard,cx=x+face*45,cy=y-127;
  poly(c,[[cx,cy],[cx-face*5,cy+14],[cx+face*8,cy+23],[cx,cy+33],[cx+face*11,cy+58*k]],'#171f16d8',1.8);
  if(s.guard<s.config.guard*.25&&v%7<3)ellipse(c,cx,cy+22,15,28,'#b5fa6c33');
 }
 if(move&&phase==='wind-up'){
  const glow=c.createRadialGradient(x+face*60,y-158,1,x+face*60,y-158,52);
  glow.addColorStop(0,'#c7ff9f70');glow.addColorStop(1,'#c7ff9f00');
  ellipse(c,x+face*60,y-158,51,46,glow);
 }
 if(s.kneelEnd>f||s.stormSpark>f){
  const k=key==='kneel',origin=y-(k?116:145);
  const recent=s.stormSpark>f?clamp((s.stormSpark-f)/21,0,1):0;
  const pulse=.47+.31*Math.pow(Math.sin(v*.26),4)+recent*.24;
  c.save();
  c.globalCompositeOperation='screen';
  const glow=c.createRadialGradient(x+face*13,origin+32,1,x+face*13,origin+32,75);
  glow.addColorStop(0,rgb('255,208,79',pulse*.32));glow.addColorStop(.52,rgb('255,213,94',pulse*.11));glow.addColorStop(1,'#ffb54300');
  ellipse(c,x+face*13,origin+32,71,77,glow);
  const strands=[
   [[x-face*32,origin],[x+face*35,origin+65]],
   [[x+face*19,origin-9],[x-face*32,origin+79]],
   [[x+face*42,origin+39],[x+face*23,y-13]],
   [[x-face*26,origin+73],[x-face*57,y-2]]
  ];
  for(const [i,[start,end]] of strands.entries()){
   const flicker=.54+.46*Math.sin(.82*v+i*2.7)**2;
   TorraineElementalEffects.paintLightning(c,...start,...end,Math.floor(v/(i%2+2))*31+i*75,pulse*flicker,i===0?1.38:.76,true);
  }
  for(let i=0;i<13;i++){
   const life=((v+i*11)%24)/24,dir=i%2?-1:1,px=x+dir*(6+i*2+life*31);
   const py=y-(i%3)*15-43*Math.sin(Math.PI*life);
   stroke(c,px,py,px-dir*(2+i%4),py+2,rgb('255,241,185',pulse*(1-life)**2),i%4===0?1.5:.65);
  }
  c.restore();
 }

}
function paintGuardianWeapon(c,g,offset,q){
 const img=art.statueGuardian?.[q.kind]?.image;
 if(!img)return;
 const h=q.kind==='shield'?76:106,w=img.width*h/img.height,x=q.x-offset,y=FLOOR-q.y;
 c.save();c.translate(x,y);
 if(q.life)c.rotate(g.visualFrame*.25);
 ellipse(c,0,0,w*.71,h*.54,'#bf85ff34');
 c.drawImage(img,-w/2,-h/2,w,h);c.restore();
}
function paintGuardianExtras(c,g,offset,front){
 const r=g.ruins;if(!r)return;
 const v=g.visualFrame;
 if(!front){
  const rubble=art.statueGuardian?.rubble?.image;
  for(const e of r.guardians)if(e.guardian.dropped){
   const atlas=statueGuardianAtlasKey(g,e);
   if(atlas){c.save();c.translate(e.x-offset,FLOOR-e.y);c.scale(e.face*.72,.72);paintStatueGuardianAtlasBody(c,g,e,atlas);c.restore();}
   else if(rubble)c.drawImage(rubble,e.x-offset-238*.55,FLOOR-e.y-299*.55,480*.55,340*.55);
  }
  for(const q of r.guardianDrops){
   const x=q.x-offset,y=FLOOR-q.y-24+Math.sin(v*.17)*5;
   ellipse(c,x,y,17,14,'#b7ef8242');ellipse(c,x,y,5,4,'#e1ffae');
  }
  return;
 }
 for(const q of r.guardianFlights)paintGuardianWeapon(c,g,offset,q);
 if(r.guardianWeapon)paintGuardianWeapon(c,g,offset,{...r.guardianWeapon,x:g.p.x-g.p.face*63,y:g.p.y+107+Math.sin(v*.12)*8});
 for(const fx of g.effects){
  if(!fx.kind.startsWith('statue-'))continue;
  const x=fx.x-offset,y=FLOOR-fx.y,u=clamp((g.frame-fx.start)/fx.life,0,1),a=1-u,dir=fx.dir;
  if(fx.kind==='statue-wave'){
   c.beginPath();c.ellipse(x,y-2,14+u*(fx.move==='ground'?250:135),3+u*30,0,0,Math.PI*2);
   c.strokeStyle=rgb('210,230,150',.73*a);c.lineWidth=5*a+.6;c.stroke();
  }
  if(fx.kind==='statue-arc'||fx.kind==='statue-bash'){
   c.beginPath();c.ellipse(x+dir*(47+u*35),y-92,53+39*u,45+22*u,dir*-.25,dir>0?-1.35:1.75,dir>0?1.39:4.48);
   c.strokeStyle=rgb('230,248,172',.73*a);c.lineWidth=9*a+.6;c.stroke();
  }
  if(fx.kind==='statue-return'){
   paintGuardianWeapon(c,g,offset,{kind:'sword',x:blendNumber(fx.from,fx.x,u),y:blendNumber(fx.fromY,fx.y+95,u),life:1});
  }
  for(let i=0;i<15;i++){
   const angle=i*2.399,dx=Math.cos(angle)*u*(22+i*6),dy=Math.sin(angle)*u*53;
   const lift=fx.kind==='statue-block'||fx.kind==='statue-steam'?103:18;
   const palette=fx.kind==='statue-steam'?'228,231,214':fx.kind==='statue-block'?'247,214,129':'167,175,126';
   ellipse(c,x+dx+(fx.kind==='statue-block'?dir*40:0),y-lift+dy-u*13,1.3+(i%3)*a,1.1+i%2,rgb(palette,.84*a));
  }
 }
}
