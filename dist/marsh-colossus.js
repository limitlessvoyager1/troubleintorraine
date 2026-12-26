const COLOSSUS=Object.freeze({
 hp:570,body:498,radius:199,height:128,bitePivot:191,land:205*.45,swim:352*1.2,
 grace:30,decision:30,flip:90,bellyBreak:48,away:360,rage:.30,
 attacks:{
  ambush:{tell:30,active:8,recover:40,damage:.18,cd:480,travel:265,reach:279,force:550},
  bite:{tell:20,active:6,recover:30,damage:.14,travel:86,reach:258,force:510},
  tail:{tell:18,active:8,recover:26,damage:.12,travel:0,reach:288,force:670},
  maul:{tell:28,active:10,recover:50,damage:.08,cd:360,travel:115,reach:258,force:490},
  roll:{tell:36,active:8,recover:60,damage:1,cd:1200,travel:110,reach:258,force:590},
  charge:{tell:22,active:20,recover:36,damage:.12,cd:300,travel:655,reach:250,force:530}
 },
 difficulty:{
  easy:{idle:.20,roll:.10,threshold:.35,rollTell:42,ambushTell:36,escape:10,mult:.8,pin:.06},
  normal:{idle:.10,roll:.20,threshold:.50,rollTell:36,ambushTell:30,escape:5,mult:1,pin:.08},
  hard:{idle:.05,roll:.30,threshold:.50,rollTell:32,ambushTell:26,escape:0,mult:1.15,pin:.10}
 }
});
const COLOSSUS_LABEL={ambush:'Ambush Lunge',bite:'Bite',tail:'Tail Whip',maul:'Maul',roll:'Death Roll',charge:'Charge'};
const colossusRules=g=>COLOSSUS.difficulty[g.options.marshDifficulty]??COLOSSUS.difficulty.normal;
const colossusHidden=e=>e.croc?.state==='submerged'||e.croc?.state==='attack'&&e.croc.attack.id==='ambush'&&!e.croc.attack.emerged;
const colossusPinned=g=>g.ruins?.crocHold;
function makeMarshColossus(g,x,hidden){
 return {...freshActor(x,COLOSSUS.hp,-1),kind:'marshColossus',slideWeight:'boss',croc:{
  state:hidden?'submerged':'stalk',at:g.frame,started:g.frame,next:g.frame+24,ready:{},freeze:0,slow:0,
  awayAt:g.frame,hitLog:[],wet:0,rage:false
 }};
}
function colossusState(g,e,state){
 if(e.croc.state==='flipped'&&state==='stalk')e.croc.artRise=g.frame;
 if(state==='attack')e.croc.artBreak=null;
 Object.assign(e.croc,{state,at:g.frame,next:g.frame+COLOSSUS.decision});
}
const CROCODILE_BODY_GAP=230;
function colossusSameLane(g,e,p){
 if(g.ruins?.marsh&&!g.ruins.jungle)return p.y-e.y<COLOSSUS.height;
 if(g.ruins?.areaInfo?.river&&p.y>=25)return false;
 return p.y<=100&&!marshPlatformBelow(g,p)&&Math.abs(p.y-e.y)<101;
}
function crocMove(g,e,dx){
 const p=g.p,side=Math.sign(e.x-p.x)||e.croc.side||-p.face;
 if(!colossusHidden(e)&&colossusSameLane(g,e,p)&&dx*side<0)
  dx=side*Math.max(dx*side,Math.min(0,CROCODILE_BODY_GAP-Math.abs(e.x-p.x)));
 const before=e.x;e.x=clamp(e.x+dx,W+75,ARENA_END-75);
 e.croc.artDistance=(e.croc.artDistance??0)+Math.abs(e.x-before);
}
function colossusLimitReina(g,from,to,y){
 if(!g.ruins?.colossi)return to;
 for(const e of g.ruins.colossi){
  if(!e.hp||colossusHidden(e)||!colossusSameLane(g,e,{...g.p,y}))continue;
  const side=Math.sign(from-e.x)||-e.face;
  const limit=e.x+side*CROCODILE_BODY_GAP;
  if((to-from)*side<0&&(to-limit)*side<0)to=(from-limit)*side<0?from:limit;
 }
 return to;
}
function separateColossus(g,e){
 const p=g.p,gap=e.x-p.x,side=Math.sign(gap)||e.croc.side||-p.face;
 e.croc.side=side;
 if(!e.hp||colossusHidden(e)||!colossusSameLane(g,e,p)||colossusPinned(g)||Math.abs(gap)>=CROCODILE_BODY_GAP)return;
 e.x=clamp(p.x+side*CROCODILE_BODY_GAP,W+75,ARENA_END-75);
 if(Math.abs(e.x-p.x)<CROCODILE_BODY_GAP){
  const next=clamp(e.x-side*CROCODILE_BODY_GAP,W+35,ARENA_END-29);
  p.x=g.ruins.move(g,p,next);
 }
}
function colossusBodyRenderScale(g,e,cel){
 if(colossusPinned(g)?.e===e)return 1;
 if(!g.ruins.jungle)return .66;
 if(!colossusSameLane(g,e,g.p))return 1;
 const side=(g.p.x-e.x)*e.face;
 const extent=cel.width*(side>0?1-cel.pivot:cel.pivot);
 // Keep the snout clear of Reina's drawn body (about 46px from her center)
 // without squashing the art more than a little.
 return clamp((Math.abs(side)-46)/extent,.72,1);
}
function colossusCanAct(g,e){
 const p=g.p;
 return p.hp>0&&!colossusPinned(g)&&(!p.down||g.frame>=p.down+COLOSSUS.grace)&&!g.ruins.respawn&&
  e.hp>0&&e.croc.freeze<=g.frame&&!g.ruins.colossi.some(other=>other!==e&&other.croc.attack);
}
function canDeathRoll(g,e){
 const p=g.p,q=e.croc;
 return p.hp<p.max*colossusRules(g).threshold&&g.frame>=q.started+300&&
  (p.x-e.x)*e.face>=0&&Math.abs(p.x-e.x)<COLOSSUS.attacks.roll.reach;
}
function startColossusAttack(g,e,id){
 const m=COLOSSUS.attacks[id],q=e.croc,f=g.frame,r=g.ruins,col=colossusRules(g);
 if(!m||q.attack||!colossusCanAct(g,e)||f<(q.ready[id]??0)||
  id==='roll'&&!canDeathRoll(g,e)||id==='ambush'&&q.state!=='submerged')return false;
 if(r.snakes.filter(s=>s.snake.attack).length>0)return false;
 const nominal=id==='roll'?col.rollTell:id==='ambush'?col.ambushTell:m.tell;
 const tell=Math.max(id==='roll'?32:id==='ambush'?26:12,nominal-(q.rage?4:0));
 const dir=id==='tail'?-e.face:Math.sign(g.p.x-e.x)||e.face;
 if(id!=='tail')e.face=dir;
 colossusState(g,e,'attack');
 q.attack={id,unblockable:id==='maul'||id==='roll',dir,tell,at:f,origin:e.x,bellyDamage:0,emerged:false,contacts:new Set()};
 q.ready[id]=f+(m.cd??0);
 g.sound?.({ambush:'marshRumble',bite:'marshHiss',tail:'marshScrape',maul:'marshRoar',roll:'marshRollTell',charge:'marshScrape'}[id],e.face*.24);
 g.log(COLOSSUS_LABEL[id]+' windup');
 return true;
}
function colossusTell(g,e,id){
 const a=e.croc.attack;
 return a?.id===id&&g.frame<a.at+a.tell;
}
function colossusHit(g,e,hit,force,dir,move,skipScale=false){
 const p=g.p,previous=p.hurtAt;
 g.applyDamage('hero',p.max*hit*(skipScale?1:colossusRules(g).mult),force,dir,move,0,'normal',0,e);
 const landed=p.hurtAt===g.frame&&previous!==g.frame;
 // Bites and slashes already roll for bleeding in applyDamage (35%, elite); the
 // others on the Colossus's list roll here.
 if(landed&&COLOSSUS_BLEED_HITS.has(move)&&!REINA_STATUS.cutting.test(move))applyReinaStatus(g,'bleed',e,{chance:REINA_STATUS.chance.elite});
 return landed;
}
function colossusRelease(g,dir){
 const p=g.p,f=g.frame;
 if(!p.hp)return;
 // Already lying on her back: skip the fall and go straight to getting up.
 Object.assign(p,{down:f+40,fallAt:f-20,fallDir:dir,downStart:f-20,downDir:dir,
  downLanded:true,vy:0,recoil:dir*150,leap:null,move:null});
}
function colossusKnock(g,dir){
 const p=g.p,f=g.frame;
 if(!p.hp)return;
 Object.assign(p,{down:f+42,fallAt:f,fallDir:dir,downStart:f,downDir:dir,
  downLanded:false,vy:161,recoil:dir*290,leap:null,move:null});
}
// Paired holds: Reina lies on her back with her chest inside the jaws, her
// feet under the crocodile's chin. `chest` is jaw-to-body-centre distance.
const COLOSSUS_HOLD=Object.freeze({chest:165,plunge:12,pose:9,rollAt:40});
const colossusHoldPoses={};
// Magnetic's knockdown art includes her floating sword; on its own beside a
// pinned body it reads as a sword stuck in the crocodile. Keep only the
// biggest connected shape (her body, hair and gear).
function keepLargestShape(q,size){
 let data;try{data=q.getImageData(0,0,size,size);}catch(e){return;}
 const a=data.data,label=new Int32Array(size*size),stack=[];let best=0,bestSize=0,next=0;
 for(let i=0;i<size*size;i++){
  if(label[i]||a[i*4+3]<24)continue;
  next++;let count=0;stack.push(i);label[i]=next;
  while(stack.length){const j=stack.pop();count++;const x=j%size,y=(j/size)|0;
   for(const k of [x>0?j-1:-1,x<size-1?j+1:-1,y>0?j-size:-1,y<size-1?j+size:-1])
    if(k>=0&&!label[k]&&a[k*4+3]>=24){label[k]=next;stack.push(k);}}
  if(count>bestSize){bestSize=count;best=next;}
 }
 for(let i=0;i<size*size;i++)if(label[i]&&label[i]!==best)a[i*4+3]=0;
 q.putImageData(data,0,0);
}
function colossusHoldPose(form){
 // One lying-on-her-back drawing from each form's knockdown sheet, so the
 // pinned Reina wears the outfit of the form she is in.
 if(typeof document==='undefined')return null;
 const slot=colossusHoldPoses[form]??={image:null};
 if(!slot.loading){
  slot.loading=true;const img=new Image();
  img.onload=()=>{const cell=448,i=COLOSSUS_HOLD.pose,canvas=document.createElement('canvas');canvas.width=cell;canvas.height=cell;
   const q=canvas.getContext('2d',{willReadFrequently:true});q.drawImage(img,(i%6)*cell,Math.floor(i/6)*cell,cell,cell,0,0,cell,cell);
   keepLargestShape(q,cell);slot.image=canvas;};
  img.src='assets/reina/'+form+'/knockdown.png';
 }
 return slot.image?{image:slot.image,px:224,py:432,scale:REINA_STANDING_HEIGHT/216}:null;
}
// While pinned or caught she is drawn under the jaws; once the roll starts she turns in front.
function colossusHoldBehind(g){const h=colossusPinned(g);return h&&(h.mode==='pin'||g.frame-h.at<=COLOSSUS_HOLD.rollAt);}
function colossusBiteCycle(age){
 // Bites land at 10, 40, 70 and 100 frames: jaws open for 8 frames, snap shut, shake.
 const k=((age-10)%30+30)%30;
 return {open:age<10||k>=22,shake:age>=10&&k<8?1-k/8:0,k};
}
function beginColossusHold(g,e,mode){
 const f=g.frame,p=g.p,r=g.ruins;
 colossusState(g,e,mode);e.croc.attack=null;
 r.crocHold={e,mode,at:f,presses:0,bites:0,startX:p.x,enemyStart:e.x};
 // The crocodile closes the last gap so its jaws land on her chest.
 const pinX=clamp(p.x-e.face*COLOSSUS_HOLD.chest,W+75,ARENA_END-75);
 r.crocHold.pinX=pinX;r.crocHold.reinaX=clamp(pinX+e.face*COLOSSUS_HOLD.chest,W+35,ARENA_END-29);
 Object.assign(p,{move:null,leap:null,down:0,stagger:0,vy:0,y:0,recoil:0,speed:0});
 g.log(mode==='pin'?'Pinned · press buttons to escape':'Caught · time your dodge');
}
function testColossusGrab(g){
 const p=g.p,age=phase(p.move,g.frame).age;
 return p.y<40&&!(p.move?.id==='dodge'&&age<25)&&!g.ruins.hang;
}
function colossusInput(g,kind,pressed){
 const hold=colossusPinned(g);
 if(!hold)return false;
 if(!pressed)return true;
 if(hold.mode==='pin')hold.presses++;
 if(hold.mode==='roll'){
  const age=g.frame-hold.at,window=colossusRules(g).escape;
  if(kind==='dodge'&&window&&Math.abs(age-28)<=window){
   const p=g.p;g.ruins.crocHold=null;
   colossusHit(g,hold.e,.25,0,hold.e.face,'Death Roll Escape',true);
   colossusKnock(g,hold.e.face);colossusState(g,hold.e,'recover');hold.e.croc.recovery=60;hold.e.croc.artRecovery='roll';
   marshFX(g,'splash',p.x,91,27);g.sound?.('marshSplash');
  }
 }
 return true;
}
function tickColossusHold(g){
 const r=g.ruins,hold=r.crocHold,p=g.p,e=hold.e,age=g.frame-hold.at;
 if(hold.mode==='pin'){
  const plunge=clamp(age/COLOSSUS_HOLD.plunge,0,1),ease=plunge*plunge*(3-2*plunge);
  e.x=hold.enemyStart+(hold.pinX-hold.enemyStart)*ease;
  e.y=e.floorY=0;p.y=p.floorY=0;p.x=hold.reinaX;
  if(age===COLOSSUS_HOLD.plunge)marshFX(g,marshWaterAt(g,p.x)?'splash':'dust',p.x,40,30);
  if([10,40,70,100].includes(age)){
   hold.bites++;colossusHit(g,e,colossusRules(g).pin,0,e.face,'Maul Bite',true);
   g.sound?.('marshSnap');marshFX(g,marshWaterAt(g,p.x)?'splash':'dust',p.x,34,22);
  }
  if(age<120&&!(hold.presses>=20&&hold.bites>=2)&&p.hp>0)return;
  // Released where she lies: she rolls clear and gets up, no launch into the air.
  r.crocHold=null;colossusRelease(g,-e.face);g.sound?.('marshThud');
  colossusState(g,e,'recover');e.croc.recovery=29;e.croc.artRecovery='maul';e.croc.artBreak={at:g.frame};return;
 }
 p.x=hold.reinaX;p.y=p.floorY=0;
 if(age<=COLOSSUS_HOLD.plunge){const t=age/COLOSSUS_HOLD.plunge;e.x=hold.enemyStart+(hold.pinX-hold.enemyStart)*t*t*(3-2*t);}
 const escape=colossusRules(g).escape;
 if(age>40&&age%12===0)marshFX(g,'splash',p.x,95,21);
 if(age<(escape?90:65))return;
 r.crocHold=null;
 if(g.options.heroHP)colossusKnock(g,e.face);
 else{p.hp=0;p.defeatAt=g.frame;p.defeatDir=e.face;p.defeatForm=g.currentGem();}
 colossusState(g,e,'recover');e.croc.recovery=60;e.croc.artRecovery='roll';
}
const lowBiteHeight=id=>id==='tail'||id==='charge'?29:88;
function colossusAttackBounds(g,e){
 const a=e.croc.attack;
 if(!a)return null;
 const m=COLOSSUS.attacks[a.id],age=g.frame-a.at-a.tell;
 const double=a.id==='bite'&&colossusRules(g)===COLOSSUS.difficulty.hard;
 if(age<0||age>=m.active&&(!double||age<16||age>=16+m.active))return null;
 const reach=m.reach-(double&&age>=16?55:0);
 const near=a.id==='tail'?-24:36;
 const start=e.x+a.dir*near,end=e.x+a.dir*reach;
 return {left:Math.min(start,end),right:Math.max(start,end),bottom:e.y,
  top:e.y+(a.id==='tail'||a.id==='charge'?33:115)};
}
function colossusHurtbox(e){
 return !e.hp||colossusHidden(e)?null:{left:e.x-COLOSSUS.radius,right:e.x+COLOSSUS.radius,bottom:e.y,top:e.y+COLOSSUS.height};
}
function tickColossusAttack(g,e){
 const q=e.croc,a=q.attack,m=COLOSSUS.attacks[a.id],f=g.frame,p=g.p;
 const time=f-a.at-a.tell,sequence=a.id==='bite'&&colossusRules(g)===COLOSSUS.difficulty.hard?16:0;
 if(time<0)return;
 if(time===0){
  a.emerged=true;separateColossus(g,e);g.sound?.(a.id==='ambush'?'marshSplash':'marshSnap');
  marshFX(g,marshWaterAt(g,e.x)?'splash':'dust',e.x+a.dir*133,a.id==='ambush'?185:92,32);
 }
 const active=time<m.active||sequence&&time>=sequence&&time<sequence+m.active;
 if(active){
  const step=(time<sequence||!sequence)?0:1;
  if(m.travel&&(step===0||a.id==='bite')){
   const distance=m.travel*(step?.31:1)/m.active;
   const remaining=Math.max(0,(p.x-e.x)*a.dir-146);
   crocMove(g,e,a.dir*(a.id==='charge'?distance:Math.min(distance,remaining)));
  }
  const dx=(p.x-e.x)*a.dir;
  const bounds=colossusAttackBounds(g,e);
  const overlap=bounds&&(!g.ruins?.areaInfo?.river||p.y<25)&&p.x>=bounds.left&&p.x<=bounds.right&&p.y<=bounds.top&&
   !marshBiteBlocked(g,e.x,lowBiteHeight(a.id),p.x-e.x,p.y+26-lowBiteHeight(a.id));
  if(!a.contacts.has(step)&&overlap&&p.hp>0&&(!p.down||f>=p.down+COLOSSUS.grace)){
   if(a.id==='maul'&&testColossusGrab(g)){beginColossusHold(g,e,'pin');return;}
   if(a.id==='roll'&&testColossusGrab(g)){
    if(g.currentGem()==='earth'){
     colossusHit(g,e,.30,0,a.dir,'Heavy Bite',true);
     colossusKnock(g,a.dir);a.contacts.add(step);
    }else beginColossusHold(g,e,'roll');
    return;
   }
   if(!['roll','maul'].includes(a.id)){
    if(colossusHit(g,e,m.damage,m.force,a.dir,COLOSSUS_LABEL[a.id]))a.contacts.add(step);
   }
  }
  if(time===0&&a.id==='tail'&&marshWaterAt(g,e.x)){
   marshFX(g,'splash',e.x+a.dir*165,170,44);
   const water=marshWaterAt(g,p.x,p.y);
   if(water&&water.channel===marshWaterAt(g,e.x).channel&&dx>=0&&dx<360)p.recoil+=a.dir*280;
  }
 }
 if(time===m.active&&a.id==='maul'){
  const dx=(p.x-e.x)*a.dir;
  marshFX(g,marshWaterAt(g,e.x)?'splash':'dust',e.x+a.dir*162,160,25);
  if(dx>63&&dx<310&&p.y<29&&(!p.down||f>=p.down+COLOSSUS.grace))colossusHit(g,e,.04,87,a.dir,'Maul Shockwave');
 }
 if(time>=m.active+sequence){
  q.attack=null;colossusState(g,e,'recover');q.recovery=m.recover;q.artRecovery=a.id;
 }
}
function tickColossus(g,e){
 if(e.parriedUntil>g.frame)return;
 const q=e.croc,p=g.p,f=g.frame,r=g.ruins,age=f-q.at;
 const wet=marshWaterAt(g,e.x,e.y),pool=r.areaInfo.water.find(s=>s.trench||s.depth==='deep');
 e.y=e.vy=e.recoil=0;
 if(!e.hp){
  if(age>=60&&!q.drop){q.drop=true;r.marshDrops.push({x:e.x});}
  return;
 }
 if(wet)q.wet=f+90;
 separateColossus(g,e);
 if(q.state==='pin'||q.state==='roll'){if(r.crocHold?.e===e)tickColossusHold(g);return;}
 if(q.freeze>f)return;
 if(q.state==='frozen'||q.state==='flipped'&&age>=COLOSSUS.flip)colossusState(g,e,'stalk');
 if(q.state==='flipped')return;
 if(q.attack){tickColossusAttack(g,e);return;}
 if(q.state==='recover'){if(age>=q.recovery)colossusState(g,e,'stalk');return;}
 if(q.state==='rage'){if(age>=40)colossusState(g,e,'stalk');return;}
 if(e.hp/e.max<COLOSSUS.rage&&!q.rage){
  q.rage=true;colossusState(g,e,'rage');g.sound?.('marshRoar');return;
 }
 if(g.options.ai==='idle')return;
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face;
 if(q.state==='surface'){
  if(age===1){g.sound?.('marshSplash');marshFX(g,'splash',e.x,105,32);}
  if(age>=30)colossusState(g,e,'stalk');
  return;
 }
 if(q.state==='submerged'){
  const x=ruinsLocal(p.x),range=bleedNotice(p,205),near=x>=pool.left-range&&x<=pool.right+range;
  const bloodInWater=p.isBleeding&&marshWaterAt(g,p.x,p.y)?.channel===pool.channel;
  const trail=r.scentPath,drop=trail?.until>f&&trail.drops.findLast(d=>d.channel===pool.channel);
  const target=bloodInWater||p.marshBleed?.level==='heavy'?p:drop;
  const distance=target?155:225,tx=target?target.x:p.x;
  const goal=clamp(tx-(Math.sign(tx-e.x)||dir)*distance,ruinsWorld(pool.left+20),ruinsWorld(pool.right-20));
  e.face=dir;crocMove(g,e,clamp(goal-e.x,-COLOSSUS.swim*DT,COLOSSUS.swim*DT));
  if(f%48===0)g.sound?.('marshBubbles',Math.sign(e.x-p.x)*.35);
  if(near)q.awayAt=f;
  if(age>=48&&(near||p.move&&g.enemies().some(enemy=>enemy!==e&&enemy.hp))&&gap<345){
   if(startColossusAttack(g,e,'ambush'))return;
  }
  if(q.rage||f-q.awayAt>=COLOSSUS.away)colossusState(g,e,'surface');
  return;
 }
 if(q.state==='retreat'){
  const center=ruinsWorld((pool.left+pool.right)*.5),step=COLOSSUS.land*DT;
  crocMove(g,e,clamp(center-e.x,-step,step));
  if((wet?.trench||wet?.depth==='deep')&&!marshFrozen(g,wet)&&!r.colossi.some(other=>other!==e&&colossusHidden(other))){
   if(q.diveAt===undefined){q.diveAt=f;g.sound?.('marshSplash');}
   if(f-q.diveAt>=24){q.diveAt=undefined;q.awayAt=f;colossusState(g,e,'submerged');}
  }
  return;
 }
 if(!colossusCanAct(g,e))return;
 if(f>=q.next){
  const rule=colossusRules(g);q.next=f+COLOSSUS.decision;
  const rollChance=q.rage?Math.max(.30,rule.roll):rule.roll;
  if(canDeathRoll(g,e)&&Math.random()<rollChance&&startColossusAttack(g,e,'roll'))return;
  if(Math.random()<rule.idle*(q.rage?.5:1))return;
  const behind=dir!==e.face,pick=Math.random(),front=gap<=258;
  q.hitLog=q.hitLog.filter(hit=>f-hit.f<=180);
  const burst=q.hitLog.reduce((n,hit)=>n+hit.n,0)>e.max*.10;
  if(!q.rage&&pool&&!marshFrozen(g,pool)&&((gap>580&&pick<.20)||(burst&&pick<.40))&&
   !r.colossi.some(other=>other!==e&&colossusHidden(other))){
   q.hitLog=[];colossusState(g,e,'retreat');return;
  }
  if(behind&&gap<280&&pick<.70&&startColossusAttack(g,e,'tail'))return;
  if(front&&!behind){
   if(pick<.44&&startColossusAttack(g,e,'bite'))return;
   if(pick<.83&&startColossusAttack(g,e,'maul'))return;
  }
  if(!wet&&gap>465&&pick<.65&&startColossusAttack(g,e,'charge'))return;
  e.face=dir;
 }
 if(gap>CROCODILE_BODY_GAP-5){
  const rate=q.slow>f?.7:1;
  crocMove(g,e,dir*Math.min(gap-(CROCODILE_BODY_GAP-5),COLOSSUS.land*rate*DT));
  if(age%28===0)g.sound?.(wet?'marshStep':'marshThud',dir*.2);
 }
}
function colossusNear(g,p,e,m,w){
 if(colossusHidden(e))return false;
 const dx=(e.x-p.x)*m.dir;
 return dx> -COLOSSUS.radius&&dx< w.reach+COLOSSUS.radius&&p.y-e.y<155&&e.y-p.y<w.height;
}
function colossusZone(g,e,source){
 const q=e.croc,p=g.p;
 if(q.state==='flipped'||colossusTell(g,e,'maul'))return 'belly';
 const contactX=source?.x??p.x;
 const head=(contactX-e.x)*e.face>=70;
 return head?'head':Math.abs(contactX-e.x)>80||p.y>72?'back':'side';
}
function damageColossus(g,e,raw,force,dir,label,launch,element,source){
 if(!e.hp||colossusHidden(e))return false;
 const q=e.croc,f=g.frame,wet=marshWaterAt(g,e.x,e.y);
 const zone=colossusZone(g,e,source);
 const inWater=wet&&!source?.marshChain;
 const affinity=element==='ice'?1.4:element==='fire'&&(wet||q.wet>f)?.7:
  element==='earth'?.7:waterStormWeak(g,e,element)?ELEMENT_RULES.weak:1;
 const mult=zone==='back'?.7:zone==='belly'?1.5:1;
 const amount=Math.round(raw*mult*affinity*100)/100;
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-amount)*100)/100);
 e.flash=f+8;q.hitLog.push({f,n:amount});
 marshDamageNumber(g,e,amount,'marshColossus');
 g.log('Marsh Colossus · '+zone+' −'+amount+' HP',{who:'marshColossus',move:label,amount,zone});
 if(zone==='back'){
  g.sound?.('marshArmor');
  marshFX(g,'dust',e.x-e.face*60,49,18);
 }
 if(element==='ice'){
  q.slow=f+180;
  if(wet&&(source?.iceJumpHit||source?.shieldImpact||source?.marshFreeze||/ray|wave|wall|icicle/i.test(label)))
   freezeMarshWater(g,wet,source?.marshIceEligible!==undefined?source:g.p.move);
 }
 if(element==='fire'&&(wet||q.wet>f))marshFX(g,'splash',e.x,77,26);
 if(inWater&&['storm','lightning'].includes(element)){
  marshFX(g,'arc',e.x,178,26);
  for(const other of g.enemies()){
   if(other===e||other.hp<=0||marshWaterAt(g,other.x,other.y)?.channel!==wet.channel)continue;
   g.applyDamage(other,raw*.45,40,dir,'Conducted Lightning',0,'storm',0,{marshChain:true,snakeLow:true});
  }
 }
 if(!e.hp){
  colossusState(g,e,'death');q.attack=null;e.defeatAt=f;
  if(g.ruins.crocHold?.e===e)g.ruins.crocHold=null;
  g.sound?.('marshGroan');
 }else if(colossusTell(g,e,'maul')){
  q.attack.bellyDamage+=amount;
  if(q.attack.bellyDamage>=COLOSSUS.bellyBreak){
   q.attack=null;colossusState(g,e,'flipped');g.sound?.('marshThud');marshFX(g,'dust',e.x,124,23);
  }
 }else if(colossusTell(g,e,'roll')&&zone==='head'&&
  (source?.id&&['dragon','hyper','spin'].includes(source.id)||launch>210||force>=470||/special|raikō|hyochu|engetsu|kasha/i.test(label))){
  q.attack=null;colossusState(g,e,'recover');q.recovery=60;q.artRecovery='roll';g.sound?.('marshThud');
 }
 return true;
}
const MARSH_SOUNDS={marshStep:.25,marshBubbles:.44,marshRumble:.61,marshHiss:.38,marshScrape:.35,
 marshRoar:.72,marshRollTell:.62,marshSnap:.27,marshSplash:.57,marshThud:.35,marshArmor:.22,marshGroan:.9};
function marshSound(cue,t){
 const u=t/MARSH_SOUNDS[cue],n=fireRandom(Math.floor(t*23101))*2-1;
 const a=Math.sin(Math.PI*u)**.9,fall=Math.min(1,t*190)*(1-u)**1.7;
 if(cue==='marshRollTell')
  return a*(Math.sin(t*(183+u*124))*.28+n*Math.max(0,Math.sin(t*142))*.33+Math.sin(t*1041)*(.2*u));
 if(cue==='marshRoar'||cue==='marshGroan'||cue==='marshRumble')
  return a*(Math.sin(t*(248-82*u))*.29+Math.sin(t*360)*.17+n*.16);
 if(cue==='marshArmor')return fall*(Math.sin(t*9377)*.20+n*.20);
 if(cue==='marshThud'||cue==='marshSnap')return fall*(Math.sin(t*410)*.26+n*.28);
 if(cue==='marshBubbles')return a*Math.sin(t*713+u*u*17)*Math.cos(t*52)*.18;
 return a*(n*.34+Math.sin(t*(580-86*u))*.073)*(cue==='marshStep'?.59:1);
}
function paintColossusWake(c,g,e,x,y,bulge){
 const f=g.visualFrame,sea=marshWaterAt(g,e.x),dir=e.face;
 const surface=sea?marshWaterline(g,ruinsLocal(e.x)):y-12;
 const bow=x+dir*(bulge?57:37),spread=78+bulge*107;
 const shadow=c.createRadialGradient(bow,surface,5,bow,surface,spread);
 shadow.addColorStop(0,rgb('95,118,92',.63));shadow.addColorStop(.48,rgb('107,132,105',.39));shadow.addColorStop(1,'#6d866900');
 ellipse(c,bow,surface+2,spread,8+bulge*13,shadow);
 for(let i=0;i<5;i++){
  const u=(f/(bulge?31:56)+i*.194)%1;
  const ox=bow-dir*u*(65+bulge*36),span=20+u*115,side=2+u*(8+5*bulge);
  const highlight=c.createLinearGradient(ox-dir*span,surface,ox+dir*26,surface);
  highlight.addColorStop(0,rgb('181,213,183',0));highlight.addColorStop(.58,rgb('181,213,183',(1-u)*.3));
  highlight.addColorStop(.88,rgb('212,232,212',(1-u)*(.48+bulge*.33)));highlight.addColorStop(1,rgb('212,232,212',0));
  for(const sign of [-1,1]){
   c.beginPath();c.moveTo(ox-dir*span,surface+sign*side);
   c.bezierCurveTo(ox-dir*span*.42,surface+sign*side*.68,ox-dir*5,surface+sign*.2,ox+dir*(18+bulge*8),surface);
   c.lineWidth=1+bulge*.8;c.strokeStyle=highlight;c.stroke();
  }
 }
 for(let i=0;i<(bulge?19:8);i++){
  const u=(f*(.041+ruinsNumber(i,8)*.026)+ruinsNumber(i,13))%1;
  const px=bow-dir*u*(28+bulge*83)+(ruinsNumber(i,26)-.5)*(12+bulge*30);
  const py=surface+(i%2?1:-1)*u*6-Math.sin(u*Math.PI)*(3+bulge*7);
  ellipse(c,px,py,1+2*u,1+bulge*u,rgb('204,225,199',(1-u)*(.38+bulge*.32)));
 }
}
const CROCODILE_CEL={
 idle:{width:498,height:128,pivot:.51},stride:{width:496,height:128,pivot:.51},
 bite:{width:522,height:118,pivot:.49},crouch:{width:502,height:104,pivot:.52},
 rear:{width:463,height:251,pivot:.60},flip:{width:495,height:158,pivot:.52}
};
function colossusWaterline(g,e,x){
 const center=marshWaterline(g,x),hold=colossusPinned(g),attack=e.croc.attack;
 if(!g.ruins.jungle||hold?.e!==e&&!attack?.emerged)return center;
 const p=g.p;
 const close=(p.x-e.x)*e.face>=-20&&Math.abs(p.x-e.x)<260&&!marshPlatformBelow(g,p)&&p.y<65;
 const contact=hold?.e===e||close?p.x:e.x+e.face*100;
 if(!marshWaterAt(g,contact))return center;
 const contactLine=marshWaterline(g,ruinsLocal(contact));
 return center+clamp(contactLine-center,-12,56);
}
function paintMarshColossus(c,g,offset,e){
 const q=e.croc,a=q.attack,f=g.frame,age=f-q.at;
 const paired=colossusPairedArtReady(g,e);
 // Pair uses Reina's unchanged locked centre. The entry cels articulate the final approach.
 const x=paired?g.p.x-offset-e.face*COLOSSUS_HOLD.chest:e.x-offset;
 if(COLOSSUS_ART.ready&&!COLOSSUS_ART.forms.has(g.currentGem()))void loadColossusPairForm(g.currentGem());
 const water=marshWaterAt(g,e.x),surface=water?colossusWaterline(g,e,x):FLOOR;
 const y=water?surface:FLOOR-e.y;
 const phase=a?f-a.at-a.tell:0,state=q.state;
 if(colossusHidden(e)){
  paintColossusWake(c,g,e,x,y,a?clamp((f-a.at)/a.tell,.06,1):0);return;
 }
 if(!e.hp&&age>=92)return;
 const m=a?COLOSSUS.attacks[a.id]:null;
 let pose='idle',tilt=0,sink=0;
 const stepping=['stalk','retreat'].includes(state)&&g.options.ai!=='idle';
 if(stepping&&Math.floor(age/14)%2)pose='stride';
 if(state==='flipped'){pose='flip';tilt=Math.sin(g.visualFrame*.22)*.024;}
 if(state==='surface')sink=water?63*(1-clamp(age/25,0,1)):0;
 if(state==='retreat'&&q.diveAt!==undefined)sink=clamp((f-q.diveAt)/24,0,1)*97;
 if(state==='rage')pose=age<31?'rear':'idle';
 if(state==='pin'){const b=colossusBiteCycle(age);pose=b.open?'bite':'crouch';tilt=b.shake*Math.sin(b.k*1.9)*.035;sink=b.shake*5;}
 if(state==='roll'){
  pose=age<40?'bite':Math.floor(age/9)%2?'flip':'crouch';
  tilt=Math.sin(age*.38)*.17;
 }
 if(a){
  if(a.id==='maul')pose=phase<0?'rear':'bite';
  else if(a.id==='tail'){pose='stride';tilt=Math.sin(clamp((phase+a.tell)/(a.tell+m.active),0,1)*Math.PI)*e.face*.075;}
  else if(a.id==='roll'||a.id==='charge')pose=phase<0?'crouch':'bite';
  else pose='bite';
 }
 if(!e.hp){pose=water?'crouch':'flip';sink=water?Math.min(96,age*1.45):0;tilt=water?0:e.face*.09;}
 if(!art.crocodile?.[pose]?.image)pose='idle';
 const img=art.crocodile?.[pose]?.image,cel=CROCODILE_CEL[pose];
 if(!img&&!COLOSSUS_ART.ready)return;
 c.save();
 if(!e.hp)c.globalAlpha=clamp((92-age)/38,0,1);
 if(water){
  const t=(g.visualFrame%36)/36;
  ellipse(c,x+e.face*14,y+3,145+29*t,5+5*t,rgb('120,149,130',(1-t)*.33));
 }
 ellipse(c,x,y+2,148,5,'#14241c55');
 if(water){c.beginPath();c.rect(x-390,y-355,780,363);c.clip();}
 // Sink the body by water depth so its legs and belly stay under the surface
 // instead of the crocodile standing on top of waist- or chest-deep water.
 const hull=water&&!g.ruins.jungle?FLOOR-surface+14:water?(state==='flipped'?27:state==='pin'?21:{shallow:10,wading:30,waist:50,deep:58}[water.depth]??28):0;
 c.translate(x,y+(paired?(water?8:0):sink+hull));c.rotate(paired?0:tilt);c.scale(e.face*(paired?1:colossusBodyRenderScale(g,e,cel)),1);
 if(q.freeze>f)c.filter='brightness(1.24) saturate(.67)';
 const left=-cel.width*cel.pivot;
 if((paired||!['pin','roll'].includes(state))&&paintColossusAtlas(c,g,e,paired)){/* registered cel */}
 else if(img&&state==='flipped'&&e.hp){
  const joint=.44,rows=12;
  c.drawImage(img,0,img.height*joint,img.width,img.height*(1-joint),left,-cel.height*(1-joint),cel.width,cel.height*(1-joint));
  for(let i=0;i<rows;i++){
   const u=i/rows,dy=cel.height*joint/rows;
   const kick=Math.sin(g.visualFrame*.29-u*.9)*6*(1-u)**2;
   c.drawImage(img,0,img.height*joint*u,img.width,img.height*joint/rows+1,
    left+kick,-cel.height+i*dy,cel.width,dy+1);
  }
 }else if(img)c.drawImage(img,left,-cel.height,cel.width,cel.height);
 if(!paired&&(q.rage||a?.id==='roll'&&phase<0)&&e.hp&&pose!=='flip'){
  const eyeX=left+cel.width*.81,eyeY=-cel.height*.45;
  c.shadowColor='#f44324';c.shadowBlur=a?.id==='roll'?19:9;
  ellipse(c,eyeX,eyeY,4,2.3,a?.id==='roll'?'#ff5239':'#ff8060');
 }
 if(!paired&&e.hp<e.max*.75&&e.hp>0&&pose!=='flip'){
  const fracture=[[left+cel.width*.51,-cel.height*.82],[left+cel.width*.49,-cel.height*.69],[left+cel.width*.52,-cel.height*.58]];
  poly(c,fracture,'#342b19bd',2);
 }
 c.restore();
 if(q.freeze>f){
  const gy=surface;
  for(let i=0;i<11;i++){
   const cx=x-138+i*26,h=7+ruinsNumber(i,5)*23;
   poly(c,[[cx-12,gy+6],[cx-8,gy-h*.54],[cx,gy-h],[cx+10,gy+3]],'#b6e8efa1',1.4,'#70b4c67e');
  }
 }
}
function paintColossusHold(c,g,offset,cues){
 const hold=colossusPinned(g);
 if(!hold)return;
 const p=g.p,x=p.x-offset,wet=marshWaterAt(g,hold.e.x),y=wet?colossusWaterline(g,hold.e,hold.e.x-offset)+8:FLOOR,age=g.frame-hold.at;
 if(!cues){
  if(colossusPairedArtReady(g,hold.e))return;
  const pose=colossusHoldPose(g.currentGem())??colossusHoldPose('normal'),e=hold.e,pin=hold.mode==='pin';
  const bite=pin?colossusBiteCycle(age):null,jolt=bite?.shake?bite.shake*4:0;
  // Rolling: she turns with the crocodile, shown by squashing the drawing
  // through zero and flipping it, in step with the body roll.
  const rolling=!pin&&age>COLOSSUS_HOLD.rollAt,turn=rolling?Math.cos((age-COLOSSUS_HOLD.rollAt)*Math.PI/9):1;
  // Turned about the middle of her body (26 px up), so the roll never dips her under the ground line.
  const mid=26;
  c.save();c.translate(x,y-(wet?10:2)-jolt-mid);
  if(rolling)c.rotate(Math.sin(age*.38)*.17);
  c.scale(-e.face,Math.sign(turn)*Math.max(.18,Math.abs(turn)));
  if(pose){
   const w=pose.image.width*pose.scale,h=pose.image.height*pose.scale;
   c.drawImage(pose.image,-pose.px*pose.scale,-pose.py*pose.scale+mid,w,h);
  }else if(art.normal?.snakeTripGround?.image){
   const im=art.normal.snakeTripGround.image;c.drawImage(im,-81,-38+mid,162,38);
  }
  c.restore();
  if(pin&&bite.shake>.6){c.save();c.globalAlpha=bite.shake*.7;ellipse(c,x+e.face*6,y-26,26,10,'#a3181b66');c.restore();}
 }
 if(!cues)return;
 if(hold.mode==='pin'){
  // Below the action so it never collides with the damage numbers above.
  round(c,x-100,y+14,200,26,6,'#1b2922e8');
  text(c,'MASH BUTTONS · '+Math.min(hold.presses,20)+' / 20',x,y+31,13,'#f5e3b7','center',true);
 }else if(colossusRules(g).escape&&age<=40){
  const open=Math.abs(age-28)<=colossusRules(g).escape,ay=y-119;
  c.beginPath();c.arc(x,ay,22+(1-age/40)*16,0,2*Math.PI);
  c.strokeStyle=open?'#faf6ae':'#f59372';c.lineWidth=open?4:2;c.stroke();
  text(c,'DODGE',x,ay+4,12,'#fff6df','center',true);
 }else if(age>40){
  c.fillStyle=rgb('7,14,11',Math.min(.78,(age-40)/48));c.fillRect(0,0,W,H);
 }
}
