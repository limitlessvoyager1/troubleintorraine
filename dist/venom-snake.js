/* Venom Snake, simulation frames at 60 Hz. */
const VENOM_SNAKE = Object.freeze({
 height:119, low:29, radius:34, body:75, hp:64, rise:10, drop:8, emerge:20, grace:30,
 decision:20, iceDamage:1.5, iceSlow:.6, chill:120, freeze:90, hurt:12, death:30, herbOdds:.2,
 speed:352, upright:.3, poisonFloor:.10, stackBonus:.5,
 moves:{
  snap:{name:'Snap Bite',tell:10,active:4,recover:20,damage:.05,reach:84},
  venom:{name:'Venom Bite',tell:30,active:6,recover:36,damage:.07,reach:117,cooldown:240},
  ankle:{name:'Ankle Strike',tell:18,active:6,recover:24,damage:.04,reach:152,cooldown:180},
  // Rear coil separation is 95 px. The extended tail must reach that contact point.
  tail:{name:'Tail Whip',tell:14,active:6,recover:18,damage:.04,reach:96,cooldown:120}
 },
 difficulty:{
  easy:{speed:1.3,tell:36,drain:.0075,slow:.15,chain:[1,2],attackers:1,arrow:true},
  normal:{speed:1.5,tell:30,drain:.01,slow:.25,chain:[1,3],attackers:2,arrow:true},
  hard:{speed:1.65,tell:26,drain:.0125,slow:.30,chain:[2,3],attackers:2,arrow:false}
 }
});
const snakeProfile=g=>VENOM_SNAKE.difficulty[g.options.snakeDifficulty]??VENOM_SNAKE.difficulty.normal;
const snakeHidden=e=>e.snake&&['hidden','emerge'].includes(e.snake.state);
const snakeHeight=e=>e.snake.up?snakeSpec(e).height:snakeSpec(e).low;
function makeVenomSnake(g,x,y,hidden=false,fromRear=false){
 return {...freshActor(x,VENOM_SNAKE.hp,-1),kind:'venomSnake',y,floorY:y,elementRules:true,slideWeight:'light',
  snake:{state:hidden?'hidden':'approach',at:g.frame,decision:g.frame,up:false,ready:{},
   canAttack:g.frame+VENOM_SNAKE.grace,fromRear,coldUntil:0,freezeUntil:0,coldHits:0}};
}
function setupRuinsSnakes(g,r,index,enabled){
 r.snakes=[];r.snakeDrops=[];r.snakeTraces=[];r.snakeNest=null;r.snakeWarning=null;r.snakeShots=[];r.snakeHold=null;
 if(!enabled)return;
 if(index===1){
  r.snakes.push(makeVenomSnake(g,ruinsWorld(406),0),makeVenomSnake(g,ruinsWorld(95),0,true,true));
  r.snakeDrops.push({x:ruinsWorld(985),y:0,herb:true});
 }
 if(r.areaInfo.enemy==='gallery'){
  r.snakes.push(makeVenomSnake(g,ruinsWorld(592),-140,true));
  r.snakeNest={x:ruinsWorld(1000),y:-140,next:0,broken:false};
  r.snakeDrops.push({x:ruinsWorld(490),y:-140,herb:true});
 }
}
function snakeState(g,e,state){
 Object.assign(e.snake,{state,at:g.frame,decision:g.frame});
}
function snakeWarning(g,e){
 const s=e.snake,side=Math.sign(e.x-g.p.x)||-g.p.face;
 s.canAttack=g.frame+VENOM_SNAKE.grace;
 g.ruins.snakeWarning={side,until:s.canAttack,arrow:snakeProfile(g).arrow};
 g.ruins.snakeTraces.push({x:e.x,y:e.y,f:g.frame,wet:snakeWet(g,e)});
 g.sound?.('snakeRustle',side*.7);
}
function snakeWet(g,e){
 const x=ruinsLocal(e.x);
 if(g.ruins.marsh)return Boolean(marshActorSurface(g,e));
 return g.ruins.areaInfo.water?.some(p=>Math.abs(p.x-x)<p.w+30)||false;
}
const SNAKE_BODY_GAP=76;
const SNAKE_HERO_EDGE=36;
// Minimum spacing from Reina's center. The drawn body reaches much farther on
// the side facing her when slithering (head) or rearing with its back to her
// (coils), so the gap follows the current sprite instead of one fixed value.
function snakeBodyGap(e,x){
 const s=e.snake;
 if(!s)return SNAKE_BODY_GAP;
 const cel=snakeCelMetrics(s.variant,s.up||s.state==='rear'?'rear':'slither');
 const toward=Math.sign(x-e.x)||e.face;
 const extent=cel.width*(toward===e.face?1-cel.pivot:cel.pivot);
 return Math.max(SNAKE_BODY_GAP,Math.round(extent+14));
}
function snakeSharesLane(p,e){
 return p.y<e.y+snakeHeight(e)+5&&p.y+72>e.y;
}
function snakeLimitReina(g,from,to,y){
 for(const e of g.ruins.snakes??[]){
  if(!e.hp||g.ruins.snakeHold?.e===e||snakeHidden(e)||!snakeSharesLane({y},e))continue;
  const side=Math.sign(from-e.x)||-e.face,edge=e.x+side*snakeBodyGap(e,from);
  if((to-from)*side<0&&(to-edge)*side<0)to=(from-edge)*side<0?from:edge;
 }
 return to;
}
function separateSnake(g,e){
 const p=g.p,gap=e.x-p.x,body=snakeBodyGap(e,p.x);
 if(!e.hp||g.ruins.snakeHold?.e===e||snakeHidden(e)||!snakeSharesLane(p,e)||Math.abs(gap)>=body)return;
 const side=Math.sign(gap)||e.snake.side||-p.face;
 const outside=snakeTravel(g,e,side*(body-Math.abs(gap)));
 if(!outside||Math.abs(e.x-p.x)<snakeBodyGap(e,p.x)){
  const edge=e.x-side*snakeBodyGap(e,p.x);
  const x=g.ruins.move(g,p,clamp(edge,W+35,ARENA_END-29));
  if(Math.abs(x-e.x)>Math.abs(p.x-e.x))p.x=x;
 }
}
function snakeTravel(g,e,delta){
 const r=g.ruins,p=g.p,from=ruinsLocal(e.x),fire=r.areaInfo.fire;
 const side=Math.sign(e.x-p.x)||e.snake.side||-p.face;
 if(snakeSharesLane(p,e)&&delta*side<0)delta=side*Math.max(delta*side,snakeBodyGap(e,p.x)-Math.abs(e.x-p.x));
 const to=clamp(from+delta,42,W-42);
 if(fire&&to>fire[0]-22&&to<fire[1]+22)return false;
 // Recoil cannot put a swimming snake on top of a boat, log or lily.
 const surfaces=r.solids(g).filter(s=>!(r.marsh&&!r.jungle&&s.marshPlatform)&&!['coals','alcove','drop'].includes(s.kind));
 const under=surfaces.filter(s=>to>=s.left&&to<=s.right&&s.top<=e.floorY+48);
 if(!under.length)return false;
 e.x=ruinsWorld(to);
 if(!e.snake.variant&&to!==from){e.snake.distance=(e.snake.distance??0)+Math.abs(to-from);e.snake.lastTravel=g.frame;}
 if(e.snake.variant==='spitter')e.snake.spitterDistance=(e.snake.spitterDistance??0)+Math.abs(to-from);
 if(e.snake.variant==='constrictor')e.snake.constrictorDistance=(e.snake.constrictorDistance??0)+Math.abs(to-from);
 e.floorY=Math.max(...under.map(s=>s.top));
 if(!e.vy&&e.y<e.floorY)e.y=e.floorY;
 return to!==from;
}
function snakeCanAttackReina(p,f){
 return !p.down||f>=p.down+VENOM_SNAKE.grace;
}
function startSnakeAttack(g,e,id){
 const s=e.snake,p=g.p,f=g.frame,c=snakeSpec(e),m=c.moves[id],rules=snakeProfile(g);
 if(!m||id==='grab'&&g.currentGem()==='ice'||e.hp<=0||s.attack||g.ruins.snakeHold||g.ruins.crocHold||g.ruins.plantHold||g.ruins.plants?.some(other=>other.hp&&other.plant.attack)||g.ruins.colossi?.some(other=>other.croc.attack)||snakeHidden(e)||s.freezeUntil>f||e.stagger>f||e.down>f||
  f<s.canAttack||f<(s.ready[id]??0)||p.hp<=0||!snakeCanAttackReina(p,f)||g.ruins.protected>f||
  (id==='ankle')===s.up||id==='venom'&&g.currentGem()==='fire')return false;
 const running=g.ruins.snakes.flatMap(other=>other.snake.attack?[other.snake.attack]:[]);
 const tokens=running.reduce((n,a)=>n+(a.id==='venom'?2:1),0)+(id==='venom'?2:1);
 if(running.length>=rules.attackers||tokens>(rules.attackers===1?2:3)||id==='venom'&&running.some(a=>a.id==='venom'))return false;
 const snaps=rules.chain[0]+Math.floor(Math.random()*(rules.chain[1]-rules.chain[0]+1));
 const dir=id==='tail'?-e.face:e.face=Math.sign(p.x-e.x)||e.face;
 snakeState(g,e,'attack');
 s.attack={id,unblockable:id==='grab'||id==='slam',dir,start:f,origin:e.x,tell:id==='venom'?rules.tell:m.tell,count:id==='snap'?snaps:1,struck:s.variant?0:-1,aimY:p.y+68};
 s.last=id;
 s.ready[id]=f+(m.cooldown??0);
 g.sound?.({snap:'snakeHiss',venom:'snakeCharge',ankle:'snakeRattle',tail:'snakeRattle',bite:'snakeHiss',spit:'snakeCharge',whip:'snakeRattle',slam:'marshRumble',grab:'snakeHiss'}[id],dir*.35);
 return true;
}
function snakeAttackFrame(e,f){
 const a=e.snake.attack,c=VENOM_SNAKE.moves[a.id],elapsed=f-a.start;
 const step=clamp(Math.floor((elapsed-a.tell)/12),0,a.count-1);
 return {step,age:elapsed-a.tell-step*12,elapsed,end:a.tell+(a.count-1)*12+c.active+c.recover};
}
function tickSnakeAttack(g,e){
 const s=e.snake,a=s.attack,p=g.p,f=g.frame,c=VENOM_SNAKE.moves[a.id];
 const time=snakeAttackFrame(e,f);
 if(time.elapsed>=time.end){
  s.attack=null;
  if(a.id==='ankle'){snakeState(g,e,'rear');e.face=Math.sign(p.x-e.x)||e.face;}
  else snakeState(g,e,'drop');
  return;
 }
 if(time.age===0)g.sound?.(a.id==='tail'?'snakeRattle':'snakeSnap',a.dir*.35);
 if(a.id!=='tail'&&time.age>=0){
  const step={ankle:13,venom:9,snap:3}[a.id];
  const recoilAge=time.age-c.active;
  const travel=time.age<c.active?step*Math.min(time.age+1,c.active-time.age):
   a.id==='ankle'?step*2*Math.max(0,1-recoilAge/12):0;
  snakeTravel(g,e,a.origin+a.dir*travel-e.x);
 }
 const boxes=snakeAttackBoxes(g,e);
 if(!snakeCanAttackReina(p,f)||!snakeBoxesOverlap(boxes,snakeHeroHurtbox(p))||a.struck===time.step||
  g.ruins.cover(g,e.x,e.y+(a.id==='ankle'?16:84),p.x-e.x,p.y-e.y)!==null)return;
 a.struck=time.step;
 const hurt=p.hurtAt,force=a.id==='tail'?316:a.id==='ankle'?195:a.id==='snap'?29:55;
 if(!g.applyDamage('hero',p.max*c.damage,force,a.dir,c.name,0,'normal',time.step,e)||
  p.hurtAt!==f||hurt===f)return;
 if(a.id==='venom')applySnakeVenom(g,a.dir);
 if(a.id==='snap'&&time.step+1<a.count)p.stagger=Math.min(p.stagger,f+8);
 if(a.id==='ankle'&&p.hp>0&&g.currentGem()!=='earth'&&p.guardState?.blockAt!==f){
  s.tripAt=f;
  Object.assign(p,{down:f+32,fallAt:f,fallDir:a.dir,downStart:f,downDir:a.dir,downLanded:false,
   snakeTripAt:f,vy:Math.sqrt(2*g.jumpGravity()*9),move:null,leap:null});
 }
}
function snakeChoice(g,e,gap,dx,distracted){
 const s=e.snake,c=VENOM_SNAKE;
 const back=dx*e.face<0,unseen=dx*g.p.face>0;
 const weights=s.up?(back?[['tail',70],['drop',20]]:gap>c.moves.venom.reach?[['drop',90]]:
  [[gap<=c.moves.snap.reach?'snap':'close',distracted||unseen?25:50],['venom',distracted||unseen?65:20],['drop',distracted||unseen?0:20]]):
  gap<=c.body*2?[['approach',20],['rear',35],['ankle',35]]:
   distracted?[['approach',80],['retreat',10]]:[['circle',40],['retreat',50]];
 const snapShift=g.currentGem()==='fire'?100:g.p.snakeVenom?20:0;
 const venom=weights.find(entry=>entry[0]==='venom'),snap=weights.find(entry=>['snap','close'].includes(entry[0]));
 if(venom){
  const shift=Math.min(snapShift,venom[1]);venom[1]-=shift;snap[1]+=shift;
 }
 if(e.hp<e.max*.4)weights.push([s.up?'drop':'retreat',20]);
 let roll=Math.random()*(weights.reduce((sum,[,weight])=>sum+weight,0)+10);
 for(const [id,weight] of weights)if((roll-=weight)<0)return id;
 return null;
}
function tickVenomSnake(g,e){
 const s=e.snake,p=g.p,f=g.frame,c=VENOM_SNAKE,d=f-s.at;
 if(!e.hp)return;
 if(s.state==='hidden'){
  const gap=Math.abs(e.x-p.x);
  const busy=(p.move||p.hurtAt>f-14)&&g.enemies().some(a=>a!==e&&a.hp&&Math.abs(a.x-p.x)<350);
  if(gap<bleedNotice(p,265)&&!s.hissed){s.hissed=true;g.sound?.('snakeHiss',Math.sign(e.x-p.x)*.65);}
  if(s.fromRear?busy&&p.x>W+480:gap<bleedNotice(p,260)&&(busy||gap<bleedNotice(p,82))){
   if(s.fromRear)e.x=ruinsWorld(clamp(ruinsLocal(p.x)-p.face*285,44,W-44));
   snakeState(g,e,'emerge');snakeWarning(g,e);
  }
  return;
 }
 if(s.state==='emerge'){
  if(d>=c.emerge)snakeState(g,e,'approach');
  return;
 }
 if(s.freezeUntil>f)return;
 if(s.state==='frozen'){snakeState(g,e,'retreat');s.up=false;}
 if(s.attack&&e.stagger>f){s.hurtRaised=s.up;s.attack=null;s.up=false;snakeState(g,e,'hurt');}
 if(s.attack){if(s.variant)tickSnakeVariantMove(g,e);else tickSnakeAttack(g,e);return;}
 if(e.recoil||e.vy||e.y!==e.floorY){
  const recoil=e.recoil;e.recoil=0;
  const moved=recoil&&snakeTravel(g,e,recoil*DT);
  g.physics(e,W+42,ARENA_END-42,1650);
  e.recoil=moved&&Math.abs(recoil)>2?recoil*.88:0;
  return;
 }
 if(e.stagger>f||e.down>f)return;
 if(s.state==='hurt'){if(d<c.hurt)return;snakeState(g,e,'retreat');}
 if(s.state==='rear'){
  if(d>=(s.variant==='spitter'?SPITTER_RISE:c.rise)){s.up=true;snakeState(g,e,'upright');g.sound?.('snakeHiss',e.face*.35);}
  return;
 }
 if(s.state==='drop'){
  if(d>=(s.variant==='spitter'?SPITTER_DROP:c.drop)){s.up=false;snakeState(g,e,'retreat');}
  return;
 }
 if(g.options.ai==='idle')return;
 if(s.variant){tickSnakeVariantDecision(g,e);return;}
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face;
 const distracted=Boolean(p.hurtAt>f-17||p.move&&g.enemies().some(a=>a!==e&&a.hp&&Math.abs(a.x-p.x)<145));
 const rate=s.coldUntil>f?c.iceSlow:1,rules=snakeProfile(g);
 if(s.state==='retreat'){
  e.face=-dir;
  if(gap<c.body*3&&d<44&&snakeTravel(g,e,e.face*c.speed*rules.speed*.88*rate*DT))return;
  snakeState(g,e,'circle');
  return;
 }
 if(!s.up&&gap>c.body*.9){
  const rear=distracted&&g.ruins.snakes.find(a=>a.hp&&!snakeHidden(a))!==e;
  const circling=s.state==='circle'&&f-s.at<16;
  const goal=rear?clamp(p.x-p.face*83,W+42,ARENA_END-42):p.x-dir*(circling?c.body*2.35:66);
  const heading=Math.sign(goal-e.x)||dir;
  if(s.state==='circle'&&s.decision<=f&&rear&&!s.circled){s.circled=true;snakeWarning(g,e);}
  e.face=heading;
  const stride=c.speed*rules.speed*rate*DT;
  snakeTravel(g,e,heading*Math.min(Math.abs(goal-e.x),stride));
  if(f%5===0)g.ruins.snakeTraces.push({x:e.x,y:e.y,f,wet:snakeWet(g,e)});
 }
 if(s.up&&dx*e.face>0&&gap>73&&gap<155)
  snakeTravel(g,e,dir*c.speed*c.upright*rate*DT);
 if(f<s.decision)return;
 s.decision=f+c.decision;
 if(Math.abs(p.y-e.y)>126){if(s.up)snakeState(g,e,'drop');return;}
 const id=snakeChoice(g,e,gap,dx,distracted);
 if(id==='rear'){
  if(gap>Math.max(c.moves.snap.reach,snakeBodyGap(e,p.x))+12){s.state='approach';return;}
  e.face=dir;snakeState(g,e,'rear');
 }
 else if(['drop','retreat','circle','approach'].includes(id)){s.state=id;s.at=f;}
 else if(id==='close')snakeTravel(g,e,dir*c.speed*c.upright*rate*DT*4);
 else if(id)startSnakeAttack(g,e,id);
}
function snakeGroundHit(move,source){
 if(source?.ruinsTrap||source?.snakeLow||source?.hanpatsu||source?.kugutsu||
  source?.id==='combo'&&source.form==='magnetic')return true;
 if(['slash','drop'].includes(source?.id)||source?.iceJumpHit||source?.magneticJump||source?.stormAir)return true;
 if(source?.kashaHit||source?.jirai||source?.denji||source?.tatsumaki||source?.otatsu||source?.soenShock||source?.soenHeat)return true;
 return /(?:^|\s)(?:low|sweep|sliding|shockwave|ground|tornado|explosion|rakka|ōka)(?:\s|$)|downward slash|drop kick|kurogane|denji|otoshi|raigeki|ice wall/i.test(move);
}
function snakeHeroHurtbox(p){
 return {left:p.x-22,right:p.x+22,bottom:p.y,top:p.y+136};
}
function snakeAttackBoxes(g,e){
 const a=e.snake.attack;
 if(!a)return null;
 if(e.snake.variant)return snakeVariantBox(g,e,a);
 const {age}=snakeAttackFrame(e,g.frame),spec=VENOM_SNAKE.moves[a.id];
 if(age<0||age>=spec.active)return null;
 const reach=a.id==='ankle'?102:a.id==='venom'?112:spec.reach;
 // The old ranges measured from the enemy to Reina's center. Include her
 // radius here so edge overlap preserves those distances.
 const tip=e.x+a.dir*(reach-21.99),base=e.x+a.dir*12;
 return {left:Math.min(tip,base),right:Math.max(tip,base),
  bottom:e.y,top:e.y+(a.id==='ankle'?24:a.id==='tail'?75:126)+.01};
}
function snakeHurtbox(e,g){
 if(!e.snake||!e.hp||snakeHidden(e))return null;
 const s=e.snake,f=g?.frame??s.at,age=f-s.at,c=VENOM_SNAKE;
 const transition=s.state==='rear'?age/(s.variant==='spitter'?SPITTER_RISE:c.rise):s.state==='drop'?1-age/(s.variant==='spitter'?SPITTER_DROP:c.drop):null;
 const up=transition===null?(s.up?1:0):clamp(transition,0,1);
 const active=!s.variant&&s.attack&&snakeAttackFrame(e,f).age>=0&&snakeAttackFrame(e,f).age<c.moves[s.attack.id].active;
 const ref=active&&s.attack.id!=='tail'&&s.attack.id!=='ankle'?'strike':up>.15?'rear':'slither';
 const cel=snakeCelMetrics(s.variant,ref),w=cel.width,shape=snakeSpec(e);
 const back=(cel.pivot-.12)*w,front=(1-cel.pivot-.03)*w;
 return {left:e.x-(e.face>0?back:front),right:e.x+(e.face>0?front:back),
  bottom:e.y,top:e.y+shape.low+(shape.height-shape.low)*up};
}
function snakeBoxesOverlap(a,b){
 return a&&b&&a.left<b.right&&a.right>b.left&&a.bottom<b.top&&a.top>b.bottom;
}
function snakeMeleeHitbox(p,m,w){
 if(!m||!w||m.def.shot)return null;
 const tip=p.x+m.dir*w.reach;
 const low=snakeGroundHit(m.def.name,m);
 return {left:Math.min(p.x,tip),right:Math.max(p.x,tip),
  bottom:low?p.y-(['slash','drop'].includes(m.id)?w.height:0):p.y+42,top:p.y+w.height};
}
function snakeDamageNumber(g,target,amount,which,top=target.y+104){
 const recent=g.effects.filter(effect=>effect.kind==='number'&&effect.anchor===target&&effectAge(g,effect)<effect.life);
 const occupied=new Set(recent.map(effect=>effect.slot));
 let slot=0;
 while(occupied.has(slot))slot++;
 g.fx('number',target.x,top,{amount,which,life:43,anchor:target,slot,
  vertical:top-target.y+17,side:slot%2?24:slot?-24:0,rise:Math.floor((slot+1)/2)*24});
}
function snakeCanBeHit(g,e,move,source){
 const s=e.snake;
 return Boolean(snakeHurtbox(e,g))&&(s.up||s.state==='rear'&&g.frame-s.at>=5||!onFloor(e)||
  s.freezeUntil>g.frame||source?.sakuraLinked?.has(e)||snakeGroundHit(move,source));
}
function snakeTookHit(g,e,dir,element){
 if(g.ruins?.marsh&&!g.ruins.jungle&&marshWaterAt(g,e.x)&&!e.floorY){
  // Keep horizontal knockback, but keep the coils on the channel bed.
  e.y=e.vy=0;
 }
 const s=e.snake,c=VENOM_SNAKE,f=g.frame;
 s.attack=null;
 if(!e.hp){
  s.iceDeath=element==='ice';s.defeatRaised=s.up;s.up=false;snakeState(g,e,'death');
  g.sound?.(s.iceDeath?'hyochuShatter':'snakeHiss');
  return;
 }
 if(element==='ice'){
  s.coldUntil=f+c.chill;
  if(++s.coldHits>=3){
   s.coldHits=0;s.freezeUntil=f+c.freeze;e.recoil=0;e.vy=0;e.y=e.floorY;
   snakeState(g,e,'frozen');g.sound?.('hyochuCreak');return;
  }
 }else s.coldHits=0;
 if(s.freezeUntil>f)return;
 if(!e.recoil)e.recoil=dir*135;
 if(e.hp<e.max*.5){
  g.ruins.snakeTraces.push({x:e.x,y:e.y,f,wet:false,scales:true});
  if(f-(s.lastHiss??-Infinity)>34){s.lastHiss=f;g.sound?.('snakeHiss');}
 }
 s.hurtRaised=s.up;snakeState(g,e,s.variant==='spitter'?'hurt':s.up?'drop':'hurt');
 s.up=false;
}
function applySnakeVenom(g,dir){
 if(g.currentGem()==='fire'||!g.p.hp)return;
 const p=g.p,f=g.frame,stacks=Math.min(2,(p.snakeVenom?.stacks??0)+1);
 p.snakeVenom={unblockable:true,stacks,at:p.snakeVenom?.at??f};p.snakeBite={f,dir};
 g.log(stacks===2?'Venom intensified':'Reina poisoned');
}
function cureSnakeVenom(g,source){
 if(!g.p.snakeVenom)return false;
 delete g.p.snakeBite;
 delete g.p.snakeVenom;
 g.p.snakeCure={f:g.frame,source};
 g.sound?.(source==='fire'?'snakeSizzle':'snakeCure');
 g.log(source==='fire'?'Fire Form burned away the venom':'Venom cured');
 return true;
}
function tickSnakeVenom(g){
 const p=g.p,v=p.snakeVenom;
 if(!v||p.hp<=0)return;
 if(g.currentGem()==='fire'){cureSnakeVenom(g,'fire');return;}
 if((g.frame-v.at)%HZ!==0)return;
 g.sound?.('snakePulse');
 const floor=p.max*VENOM_SNAKE.poisonFloor;
 if(!g.options.heroHP&&p.hp>floor){
  const loss=p.max*snakeProfile(g).drain*(v.stacks===2?1+VENOM_SNAKE.stackBonus:1);
  const before=p.hp;p.hp=Math.max(floor,Math.round((p.hp-loss)*100)/100);if(g.ruins?.mines&&before>p.hp){p.mineStatusTick={at:g.frame,kind:'venom'};mineNumber(g,p,before-p.hp,'hero');}
 }
}
function snakeMovementFactor(g){
 return g.p.snakeVenom?1-snakeProfile(g).slow:1;
}
function tickRuinsSnakes(g){
 const r=g.ruins,f=g.frame,p=g.p,nest=r.snakeNest;
 tickSnakeVenom(g);tickSnakeHold(g);tickSnakeShots(g);
 r.snakeTraces=r.snakeTraces.filter(t=>f-t.f<26);
 if(nest&&!nest.broken){
  const m=p.move,near=Math.abs(p.x-nest.x)<151&&Math.abs(p.y-nest.y)<90;
  const heavy=m&&(m.id==='charge'||m.id==='drop'||m.id==='power'||m.id==='spin'||m.id==='combo'&&m.comboIndex>=3);
  if(near&&heavy&&phase(m,f).state==='Active'){
   nest.broken=true;g.sound?.('ruinsGrind');g.log('Snake nest destroyed');
   r.snakeTraces.push({x:nest.x,y:nest.y,f,scales:true});
  }else if(!near)nest.next=f+70;
  else if(f>=nest.next&&r.snakes.filter(e=>e.hp).length<(g.enemies().some(e=>e.hp&&!e.snake)?3:5)){
   const e=makeVenomSnake(g,nest.x,nest.y);r.snakes.push(e);
   snakeState(g,e,'emerge');snakeWarning(g,e);nest.next=f+220;
  }
 }
 for(const e of r.snakes){
  if(e.hp){
   if(r.snakeHold?.e===e)continue;
   separateSnake(g,e);e.snake.side=Math.sign(e.x-p.x)||e.snake.side;
   tickVenomSnake(g,e);separateSnake(g,e);continue;
  }
  if(!e.snake.dropped&&f-(e.defeatAt??f)>=VENOM_SNAKE.death){
   e.snake.dropped=true;
   r.snakeDrops.push({x:e.x,y:e.floorY,herb:Math.random()<VENOM_SNAKE.herbOdds});
  }
 }
 r.snakeDrops=r.snakeDrops.filter(drop=>{
  if(Math.abs(p.x-drop.x)>27||Math.abs(p.y-drop.y)>23||p.hp<=0)return true;
  if(drop.herb)return !cureSnakeVenom(g,'herb');
  if(p.hp>=p.max)return true;
  healReina(p,8);g.sound?.('snakeCure');return false;
 });
}
const SNAKE_SOUNDS={snakeRustle:.46,snakeHiss:.23,snakeCharge:.6,snakeRattle:.28,snakeSnap:.15,
 snakePulse:.35,snakeSizzle:.53,snakeCure:.39};
function snakeSound(cue,t){
 const u=t/SNAKE_SOUNDS[cue],noise=fireRandom(Math.floor(t*29832))*2-1;
 const env=Math.min(t*110,1)*(1-u)**1.25;
 if(cue==='snakeCharge')return Math.sin(Math.PI*u)**.74*(noise*.43+Math.sin(2*Math.PI*t*(69+95*u))*.095);
 if(cue==='snakeRattle')return env*noise*.43*(.25+.75*Math.max(0,Math.sin(t*147)));
 if(cue==='snakePulse')return env*.17*Math.sin(2*Math.PI*t*(78+16*Math.sin(t*43)));
 if(cue==='snakeCure')return env*.24*(Math.sin(t*3310)+Math.sin(t*4430)*.32);
 if(cue==='snakeSnap')return env*(noise*.42+Math.sin(t*590)*.27);
 if(cue==='snakeSizzle')return env*noise*.43*(.72+.28*Math.sin(t*92));
 return env*noise*(cue==='snakeHiss'?.35:.23)*(.8+.2*Math.cos(t*82));
}
// Venom Snake art is optional while assets stream. Keep the original cels for fallback.
const venomArt={};
function loadVenomSnakeArt(){
 if(typeof Image==='undefined'||typeof fetch==='undefined')return;
 if(venomArt.loading)return venomArt.loading;
 const base='assets/venom-snake/';
 venomArt.loading=(async()=>{
  const r=await fetch(base+'manifest.json');
  if(!r.ok)throw Error('manifest');
  const manifest=await r.json(),images={};
  await Promise.all(Object.entries(manifest.moves).flatMap(([k,m])=>
   (m.paired?['normal','fire','ice','storm','magnetic','earth']:['']).map(async form=>{
    const file=m.file.replace('{form}',form),image=await loadImage(base+file);
    const [w,h]=m.cell??manifest.cell;
    if(image.width!==w*m.cols||image.height!==h*Math.ceil(m.frames/m.cols))throw Error(file);
    images[form?k+'-'+form:k]=image;
   })));
  Object.assign(venomArt,{manifest,images});
 })().catch(err=>{venomArt.loading=null;console.warn('Using legacy snake artwork',err.message)});
 return venomArt.loading;
}
function venomDrawing(e,f,swim=false){
 const s=e.snake,a=s.attack,age=Math.max(0,f-s.at),c=VENOM_SNAKE,moves=venomArt.manifest.moves;
 const span=(name,t,d,[lo,hi]=[0,moves[name].frames-1])=>({name,index:lo+clamp(Math.floor(t*(hi-lo+1)/d),0,hi-lo)});
 if(!e.hp)return span(s.defeatRaised?'defeat':'defeat-low',age,c.death);
 if(s.freezeUntil>f)return span(s.up?'frozen':'frozen-low',age,c.freeze);
 if(a){
  const m=moves[a.id],cfg=c.moves[a.id],t=snakeAttackFrame(e,f);
  if(t.age<0)return span(a.id,t.elapsed,a.tell,m.tell);
  if(t.age<cfg.active)return span(a.id,t.age,cfg.active,m.active);
  // The next snap starts 12 ticks after the last. Recoil for four and reload for four.
  if(t.step<a.count-1)return t.age<8?span(a.id,t.age-4,4,m.recover):span(a.id,t.age-8,4,[1,4]);
  return span(a.id,t.age-cfg.active,cfg.recover,m.recover);
 }
 if(s.state==='emerge')return span('emerge',age,c.emerge);
 if(s.state==='rear')return span('rear',age,c.rise);
 if(s.state==='drop')return span(s.up?'drop':'hurt',age,c.drop);
 if(s.state==='hurt')return span(s.hurtRaised?'hurt':'hurt-low',age,c.hurt);
 if(s.up)return span('idle',age%60,60);
 if(swim)return span('swim',f%36,36);
 if(f-(s.lastTravel??-10)>2)return span('rest',age%60,60);
 const name=['circle','retreat'].includes(s.state)?s.state:'slither';
 return span(name,s.distance%120,120);
}
function venomPair(g){
 const p=g.p,age=g.frame-p.snakeTripAt;
 if(!venomArt.images||!(age>=0&&age<28)||p.fallAt!==p.snakeTripAt||!p.hp||!p.down)return null;
 const e=g.ruins?.snakes?.find(v=>v.snake?.tripAt===p.snakeTripAt&&v.hp&&v.snake.attack?.id==='ankle');
 if(!e||Math.abs(e.y-p.y)>26||Math.abs(e.x-p.x)>145||g.currentGem()==='earth')return null;
 // Wading actors may occupy different water planes. Preserve individual clipping there.
 if(g.ruins.marsh&&(marshActorSurface(g,e)||marshActorSurface(g,p)))return null;
 const image=venomArt.images['trip-'+g.currentGem()];
 return image?{e,image,index:Math.floor(age*12/28)}:null;
}
function paintVenomAtlas(c,g,e,x,y,swim=false){
 if(!venomArt.images||e.snake.variant)return false;
 const pair=venomPair(g),paired=pair?.e===e,s=e.snake;
 const {name,index}=paired?{name:'trip',index:pair.index}:venomDrawing(e,g.frame,swim);
 const atlas=venomArt.manifest,m=atlas.moves[name],image=paired?pair.image:venomArt.images[name];
 const [w,h]=m.cell??atlas.cell,center=m.centerX??atlas.centerX,base=m.baseline??atlas.baseline;
 c.save();c.translate(x,y);c.scale(e.face*atlas.scale,atlas.scale);
 if(name==='emerge')c.globalAlpha*=clamp((g.frame-s.at+1)/VENOM_SNAKE.emerge,0,1);
 if(paired)c.filter='none';
 const draw=i=>c.drawImage(image,i%m.cols*w,Math.floor(i/m.cols)*h,w,h,-center,-base,w,h);
 if(m.loop&&g.frame%3===0){c.save();c.globalAlpha*=.18;draw((index+m.frames-1)%m.frames);c.restore()}
 draw(index);
 if(name==='venom'&&index>=2&&index<=6){
  const [mx,my]=m.mouth[index];
  c.shadowColor='#af46ff';c.shadowBlur=9;
  for(let i=0;i<3;i++){
   const d=(g.frame+3*i)%11;
   ellipse(c,(mx-3*i)*1.5,(-my+5+d*1.6)*1.5,2,3.2,rgb('211,116,255',1-d/12));
  }
 }
 c.restore();return true;
}
const snakeCels={
 slither:{width:168,height:33,pivot:.49},rear:{width:126,height:119,pivot:.64},
 tell:{width:121,height:116,pivot:.69},strike:{width:192,height:99,pivot:.57}
};
function snakeCel(c,key,x,y,flip,{lift=1,wide=1,wave=0,phase=0,variant}={}){
 const img=art[variant??'venomSnake']?.[key]?.image;
 if(!img)return;
 const cel=snakeCelMetrics(variant,key),w=cel.width*wide,h=cel.height*lift;
 c.save();c.translate(x,y);c.scale(flip?-1:1,1);
 if(wave){
  const n=20,sw=img.width/n,dw=w/n;
  for(let i=0;i<n;i++){
   const shift=Math.sin(phase-i*.54)*wave*Math.sin(i/n*Math.PI);
   c.drawImage(img,sw*i,0,Math.min(sw+1,img.width-sw*i),img.height,-w*cel.pivot+dw*i,-h+shift,dw+.3,h);
  }
 }else c.drawImage(img,-w*cel.pivot,-h,w,h);
 c.restore();
}
function paintVenomSnake(c,g,offset,e){
 const s=e.snake,f=g.frame,a=s.attack,x=e.x-offset,y=FLOOR-e.y,age=f-s.at,air=e.y-e.floorY;
 if(s.state==='hidden'||s.dropped)return;
 c.save();
 ellipse(c,x,FLOOR-e.floorY+2,61-air*.11,5,'#18241e75');
 if(!e.hp){
  const t=clamp(age/VENOM_SNAKE.death,0,1);
  if(s.iceDeath){
   if(!s.variant){c.save();c.globalAlpha=1-t;c.filter='brightness(1.37) saturate(.72) hue-rotate(119deg)';paintVenomAtlas(c,g,e,x,y);c.restore();}
   if(s.variant==='constrictor'){c.save();c.globalAlpha=1-t;c.filter='brightness(1.37) saturate(.72) hue-rotate(119deg)';paintConstrictorAtlas(c,e,f,x,y);c.restore();}
   c.shadowColor='#b8f1ff';c.shadowBlur=6;
   for(let i=0;i<17;i++){
    const dx=Math.cos(i*2.39)*(12+t*(48+i*2)),dy=27+t*(50+i*3)-t*t*106;
    c.globalAlpha=1-t;poly(c,[[x+dx,y-dy-7],[x+dx+5,y-dy],[x+dx-4,y-dy+6]],'#f7fcff',.7,'#91d5f7');
   }
  }else{
   c.globalAlpha=t<.65?1:clamp((1-t)/.35,0,1);
   if(s.variant==='constrictor'&&paintConstrictorAtlas(c,e,f,x,y)){c.restore();return;}
   if(paintVenomAtlas(c,g,e,x,y)){c.restore();return;}
   if(s.variant==='spitter'&&paintSpitterAtlas(c,e,f,x,y)){c.restore();return;}
   c.globalAlpha=1-t;
   snakeCel(c,'slither',x,y,e.face<0,{lift:1-.39*t,wide:1-.43*t,wave:4*(1-t),phase:t*15,variant:s.variant});
  }
  c.restore();return;
 }
 if(s.freezeUntil>f)c.filter='brightness(1.37) saturate(.72) hue-rotate(119deg)';
 else if(s.coldUntil>f)c.filter='brightness(1.13) saturate(.9) hue-rotate(24deg)';
 if(s.variant){paintSnakeVariant(c,g,e,x,y);c.restore();return;}
 if(paintVenomAtlas(c,g,e,x,y)){c.restore();return;}
 const time=a?snakeAttackFrame(e,f):null,sway=s.freezeUntil>f?0:Math.sin((f+s.at)*Math.PI/18);
 if(s.state==='emerge'){
  const u=clamp(age/VENOM_SNAKE.emerge,0,1);
  c.beginPath();c.rect(x-100,y-36,200*u,39);c.clip();c.globalAlpha=u;
  snakeCel(c,'slither',x,y,e.face<0,{wave:3,phase:f*.26});
 }else if(s.state==='rear'||s.state==='drop'){
  const u=s.state==='rear'?age/VENOM_SNAKE.rise:1-age/VENOM_SNAKE.drop;
  if(u>.15)snakeCel(c,'rear',x,y,e.face<0,{lift:.32+.68*clamp(u,0,1),wide:1});
  else snakeCel(c,'slither',x,y,e.face<0);
 }else if(a?.id==='ankle'){
  const active=time.age>=0&&time.age<VENOM_SNAKE.moves.ankle.active;
  const wind=time.age<0?clamp(time.elapsed/a.tell,0,1):0;
  snakeCel(c,'slither',x+(active?a.dir*9:0),y,e.face<0,{wide:active?1.06:1-wind*.09,lift:active?.91:1+.16*wind,wave:active?2:5,phase:f*.53});
 }else if(a?.id==='tail'){
  snakeCel(c,'rear',x+sway*3,y,e.face<0,{lift:.91,wide:1+.1*sway});
  const u=time.age<0?time.elapsed/a.tell:1+clamp(time.age/14,0,1);
  c.save();c.translate(x,y);c.rotate(-a.dir*Math.sin(u*1.6)*.31);
  snakeCel(c,'slither',a.dir*(17+Math.min(u,1)*18),-2,a.dir<0,{wide:.56+.19*Math.min(u,1),lift:.52});
  c.restore();
 }else if(a&&(a.id==='snap'||a.id==='venom')){
  const active=time.age>=0&&time.age<VENOM_SNAKE.moves[a.id].active;
  const recover=time.age>=VENOM_SNAKE.moves[a.id].active&&time.step===a.count-1;
  if(active||recover){
   const u=active?0:clamp((time.age-VENOM_SNAKE.moves[a.id].active)/VENOM_SNAKE.moves[a.id].recover,0,1);
   snakeCel(c,'strike',x,y,e.face<0,{lift:(a.id==='snap'?.95:1.08)-u*.42,wide:(a.id==='snap'?.81:1)-u*.22});
  }else{
   snakeCel(c,'tell',x-e.face*5,y,e.face<0,{wide:.92});
   if(a.id==='venom'&&time.elapsed>a.tell*.38){
    const glow=clamp(time.elapsed/a.tell,0,1);
    const fx=x+e.face*21,fy=y-88;
    c.shadowBlur=12;c.shadowColor='#a544ff';
    ellipse(c,fx,fy,2.4,1.8,rgb('206,120,255',glow));
    for(let i=0;i<3;i++){
     const n=(time.elapsed+i*3)%10;
     ellipse(c,fx+e.face*(9+i*5),fy+13+n*1.7,1+n*.062,2+n*.14,rgb('185,89,255',(1-n/11)*glow));
    }
   }
  }
 }else if(s.up)snakeCel(c,'rear',x+sway*3,y,e.face<0);
 else snakeCel(c,'slither',x,y,e.face<0,{wave:s.freezeUntil>f?0:3,phase:f*Math.PI/12});
 c.restore();
}
function paintSnakeTerrain(c,g,offset){
 const r=g.ruins,f=g.frame;
 for(const t of r.snakeTraces){
  const age=f-t.f,x=t.x-offset,y=FLOOR-t.y,u=1-age/26;
  if(u<=0)continue;
  if(t.wet){
   c.beginPath();c.ellipse(x,y,5+age*.72,1.3+age*.10,0,0,Math.PI*2);
   c.strokeStyle=rgb('164,215,214',u*.57);c.stroke();
  }else for(let i=0;i<6;i++){
   const a=age*.32+i*3.1;
   ellipse(c,x+Math.cos(i*8)*a,y-2-a*.34,1.1+a*.13,1.1,rgb(t.scales?'154,159,93':'165,153,121',u*.31));
  }
 }
 for(const e of r.snakes)if(e.snake.state==='hidden'&&e.snake.hissed&&!e.snake.fromRear){
  const x=e.x-offset,y=FLOOR-e.y,wave=Math.sin(f*.62);
  stroke(c,x-25,y,x+21,y+wave,'#242b20',3);
  ellipse(c,x+6,y-2,2,1.3,rgb('181,116,230',Math.max(0,wave)*.85));
 }
 const nest=r.snakeNest;
 if(nest){
  const x=nest.x-offset,y=FLOOR-nest.y;
  poly(c,[[x-43,y+1],[x-24,y-6],[x-8,y-4],[x+6,y-9],[x+21,y-2],[x+37,y-6]],'#282822',2.5);
  if(!nest.broken)ellipse(c,x,y-4,9,2,rgb('152,113,176',.26+.14*Math.sin(f*.08)));
 }
 for(const d of r.snakeDrops){
  const x=d.x-offset,y=FLOOR-d.y-13-Math.sin(f*.1)*3;
  c.save();c.shadowBlur=12;c.shadowColor=d.herb?'#e4ffe5':'#88d879';
  if(d.herb){
   stroke(c,x-3,y+13,x,y+2,'#9bca88',2);
   for(let i=0;i<5;i++)ellipse(c,x+Math.sin(i*1.26)*4,y+Math.cos(i*1.26)*4,3.8,2.6,'#efffde');
   ellipse(c,x,y,2,2,'#fff0ad');
  }else ellipse(c,x,y,5,4,'#a5e889');
  c.restore();
 }
}
function paintSnakeDebug(c,g,offset){
 const frame=phase(g.p.move,g.frame),move=g.p.move;
 const draw=(rect,color)=>{
  if(!rect)return;
  const x=rect.left-offset,y=FLOOR-rect.top,w=rect.right-rect.left,h=rect.top-rect.bottom;
  c.fillStyle=color+'28';c.strokeStyle=color;c.lineWidth=1.35;
  c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);
 };
 c.save();
 if(snakeCanAttackReina(g.p,g.frame))draw(snakeHeroHurtbox(g.p),'#65ff85');
 if(frame.state==='Active')draw(snakeMeleeHitbox(g.p,move,move.def.windows[frame.pulse]),'#ff576d');
 for(const e of g.ruins.snakes){
  if(e.snake.dropped)continue;
  const hit=snakeHurtbox(e,g);
  draw(hit,'#65ff85');draw(snakeAttackBoxes(g,e),'#ff576d');
  if(hit||e.snake.state==='emerge')text(c,e.snake.attack?.id??e.snake.state,e.x-offset,
   FLOOR-(hit?.top??e.y+30)-9,12,'#eaffe6','center',true);
 }
 c.restore();
}
// Purple wash over Reina's sprite while poisoned. It keeps her own colors
// underneath (no hue shift) and only tints the pixels she covers.
let venomTintLayer=null;
function paintVenomTint(c,stacks,draw,color){
 const canvas=c.canvas;
 if(!canvas||typeof document==='undefined'||!c.getTransform){draw(c);return;}
 if(!venomTintLayer)venomTintLayer=document.createElement('canvas');
 const layer=venomTintLayer;
 if(layer.width!==canvas.width||layer.height!==canvas.height){layer.width=canvas.width;layer.height=canvas.height;}
 const t=layer.getContext('2d');
 t.setTransform(1,0,0,1,0,0);t.clearRect(0,0,layer.width,layer.height);
 t.setTransform(c.getTransform());
 draw(t);
 t.setTransform(1,0,0,1,0,0);
 t.globalCompositeOperation='source-atop';
 t.fillStyle=color??(stacks===2?'#9b3fe0':'#a44ee6');
 t.fillRect(0,0,layer.width,layer.height);
 t.globalCompositeOperation='source-over';
 draw(c);
 c.save();c.setTransform(1,0,0,1,0,0);c.shadowBlur=0;c.filter='none';
 c.globalAlpha*=stacks===2?.5:.4;
 c.drawImage(layer,0,0);c.restore();
}
function paintSnakeVenom(c,g,offset){
 const p=g.p,f=g.visualFrame,x=p.x-offset,y=FLOOR-p.y;
 const v=p.snakeVenom,cure=p.snakeCure,bite=p.snakeBite;
 if(v){
  const form=g.currentGem(),cracks=form==='earth',ice=form==='ice',wind=form==='storm';
  const rim=ice?'224,186,255':wind?'164,132,197':'207,107,249';
  for(let i=0;i<(v.stacks===2?14:9);i++){
   const age=(f+i*13)%57,u=age/57;
   const dx=(i%2?-1:1)*(19+u*21+Math.sin(i*11.7+u*2)*(ice||wind?21:10));
   const py=y-(cracks?24+i%5*21:38)-(cracks?age*.22:age*1.72);
   const a=(1-u)*.88,size=2+(i%3)*1.45;
   const px=x+dx;
   if(ice)poly(c,[[px,py-4],[px+3,py],[px,py+5],[px-2,py]],rgb(rim,a),.9,rgb(rim,a*.26));
   else if(wind)stroke(c,px-8,py+2,px+5,py-3,rgb(rim,a),1.3);
   else{
    const height=cracks?size*1.6:size;
    ellipse(c,px,py,size,height,rgb('150,68,193',a*.54));
    c.beginPath();c.ellipse(px,py,size,height,0,0,Math.PI*2);
    c.strokeStyle=rgb(rim,a);c.lineWidth=.85;c.stroke();
    ellipse(c,px-size*.31,py-height*.38,.85,.85,rgb('245,212,255',a));
   }
  }
 }
 if(bite&&g.frame-bite.f<16){
  const u=(g.frame-bite.f)/16;
  for(let i=0;i<8;i++){
   const angle=i*2.37,rad=4+u*(8+i%4*5);
   ellipse(c,x-bite.dir*16+Math.cos(angle)*rad,y-73+Math.sin(angle)*rad,2,2,rgb('209,124,255',(1-u)*.77));
  }
 }
 if(cure&&g.frame-cure.f<24){
  const u=(g.frame-cure.f)/24,fire=cure.source==='fire';
  for(let i=0;i<25;i++){
   const rx=Math.sin(i*13.9)*u*72,ry=Math.cos(i*5.2)*42+u*116;
   const px=x+rx,py=y-49-ry,r=3+i%5*1.8+u*3;
   const haze=c.createRadialGradient(px,py,0,px,py,r*2);
   haze.addColorStop(0,rgb(fire?'205,134,242':'242,255,220',(1-u)*.82));
   haze.addColorStop(1,rgb(fire?'127,68,155':'199,247,194',0));
   ellipse(c,px,py,r*2,r*2,haze);
  }
 }
}
function paintSnakeHUD(c,g){
 const p=g.p;
 if(p.snakeVenom){
  round(c,22,93,145,27,6,'#271338ed');
  ellipse(c,36,105,6,6,'#cf9bff');
  round(c,32,107,8,4,1,'#cf9bff');
  ellipse(c,34,105,1.2,1.3,'#271338');ellipse(c,38,105,1.2,1.3,'#271338');
  text(c,'VENOM'+(p.snakeVenom.stacks===2?' ×2':''),49,110,12,'#f4d8ff','left',true);
 }
 paintSnakeWarning(c,g);
}
function paintSnakeWarning(c,g){
 const warn=g.ruins.snakeWarning,frames=(warn?.until??0)-g.frame;
 if(!warn?.arrow||frames<=0)return;
 const side=warn.side,x=side<0?25:W-25,y=clamp(FLOOR-g.p.y-53,135,H-90);
 c.save();c.globalAlpha=.5+.5*Math.min(1,frames/6);
 poly(c,[[x+side*8,y],[x-side*9,y-9],[x-side*9,y+9]],'#f5cdff',1.2,'#a75bdb');
 c.restore();
}
