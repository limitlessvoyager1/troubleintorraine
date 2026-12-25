/* Venom Hunter Spider: aggressive, terrain-aware hunter with a grounded venom lunge. */
'use strict';
const VENOM_HUNTER={
 name:'Venom Hunter Spider',hp:170,height:118,radius:83,speed:4.7,walk:2.5,reach:170,notice:635,
 pairFrames:36,painFrames:48,venomFrames:480,leapFrames:72,leapBite:36,fallFrames:24,releaseDown:36,
 moves:{
  threat:{name:'Threat Display',tell:15,active:17,recover:13,reach:0,damage:0},
  sweep:{name:'Sweeping Leg Strike',tell:20,active:12,recover:25,reach:170,damage:11},
  bite:{name:'Painful Venom Bite',tell:27,active:19,recover:31,reach:154,damage:19,gap:110},
  leap:{name:'Leaping Venom Takedown',tell:36,active:30,recover:39,reach:148,damage:14,gap:110,leap:96},
  pounce:{name:'Pouncing Slam',tell:28,active:26,recover:33,reach:150,damage:11,gap:106,leap:75}
 }
};
const HUNTER_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const HUNTER_KEYS=['frozen','thaw','fall','down','rise','idle','walk','rush','threat','sweep','bite','leap','pounce','hurt','defeat'];
const HUNTER_OFFSETS=[16,16,13,9,5,0,-5,-11,-18,-26,-34,-42,-48,-53,-57,-60,-62,-63];
const HUNTER_ART=Object.fromEntries([...HUNTER_KEYS,...HUNTER_FORMS.flatMap(f=>['bite-impact-'+f,'leap-impact-'+f])].map(k=>['venom-hunter-'+k,{src:'assets/venom-hunter/'+k+'.png'}]));
Object.assign(MINE_ART,HUNTER_ART);
let HUNTER_MANIFEST=null;
async function loadVenomHunterManifest(){
 if(typeof location!=='undefined'&&location.protocol==='file:'){
  HUNTER_MANIFEST={cell:[680,416],baseline:392,centerX:288,idleHeight:206,moves:Object.fromEntries([...HUNTER_KEYS,'bite-impact','leap-impact'].map(k=>[k,{frames:k==='hurt'?6:k==='bite-impact'?18:k==='leap-impact'?36:12,cols:6,...(['threat','sweep','bite','leap','pounce'].includes(k)?{tell:[0,4],active:[5,7],recover:[8,11]}:{}),...(k==='bite-impact'?{paired:true,reinaX:478,hit:0,spiderOffsets:HUNTER_OFFSETS}:{})}]))};return;
 }
 HUNTER_MANIFEST=await fetch('assets/venom-hunter/manifest.json').then(r=>{if(!r.ok)throw Error('Missing venom-hunter atlas');return r.json();});
}
function hunterScale(){return VENOM_HUNTER.height/(HUNTER_MANIFEST?.idleHeight??206);}
function makeVenomHunter(g,r,local){
 const y=mineTop(r.areaInfo,local);
 return {...freshActor(ruinsWorld(local),VENOM_HUNTER.hp,-1),kind:'venom-hunter',mine:{id:'venom-hunter',cfg:VENOM_HUNTER,born:g.frame,next:g.frame+40,attack:null,travel:0},
 hunter:{phase:'idle',alerted:false,ready:{},events:[],pair:null,cycle:0},floorY:y,y,elementRules:true,weaknesses:['ice','fire'],resistances:['earth'],metal:false};
}
function hunterNote(g,e,name,extra={}){
 const q=e.hunter.events;q.push({frame:g.frame,name,...extra});if(q.length>100)q.shift();g.log(name);
}
function hunterStart(g,r,e,id){
 const f=g.frame,m=e.mine,s=e.hunter,d=VENOM_HUNTER.moves[id],p=g.p,dir=Math.sign(p.x-e.x)||e.face;
 if(!d||m.attack||s.pair||spiderPaired(g)||e.hp<=0||f<m.next||e.stagger>f||e.frozenUntil>f)return false;
 const target=['bite','leap','pounce'].includes(id)?clamp(p.x-dir*d.gap,W+70,2*W-70):e.x;
 m.attack={id,unblockable:id==='leap',dir,origin:e.x,target,start:f,attempted:false,hit:false};e.face=dir;e.speed=0;s.phase='tell';
 s.ready[id]=f+(id==='threat'?900:id==='bite'||id==='leap'?140:id==='pounce'?112:85);
 hunterNote(g,e,'tell '+id);r.notice(g,id==='threat'?'VENOM HUNTER · THREAT DISPLAY':d.name.toUpperCase()+' · WATCH THE WIND-UP');
 return true;
}
function hunterPairDrawing(g,e){return clamp(Math.floor((g.frame-e.hunter.pair.start)/2),0,e.hunter.pair.mode==='leap'?35:17);}
function hunterRelease(g,r,e,interrupted=false){
 const p=g.p,s=e.hunter,q=s.pair,f=g.frame;if(!q)return;
 s.pair=null;e.mine.attack=null;e.mine.next=f+32;s.phase=interrupted?'interrupted':'recover';
 p.x=q.reinaX;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(p.x));p.recoil=p.vy=0;p.move=null;
 if(p.hp>0){
  p.stagger=Math.max(p.stagger,q.start+VENOM_HUNTER.painFrames);p.hunterPainUntil=q.start+VENOM_HUNTER.painFrames;p.hunterPainAt=q.start;p.hurtAt=f-8;p.hurtDir=q.dir;p.hurtZone='torso';
 }
 hunterNote(g,e,interrupted?'bite interrupted':'pain release');
}
function hunterTickPair(g,r,e){
 const s=e.hunter,q=s.pair,p=g.p,f=g.frame,age=f-q.start;
 if(age>=VENOM_HUNTER.pairFrames||!p.hp){hunterRelease(g,r,e);return;}
 if(e.hp<=0||e.frozenUntil>f||e.stagger>f||e.reel>f||e.magneticCarry||e.tornadoCarry||e.manipulated){hunterRelease(g,r,e,true);return;}
 const i=hunterPairDrawing(g,e),offsets=HUNTER_MANIFEST?.moves['bite-impact']?.spiderOffsets??HUNTER_OFFSETS;
 e.x=clamp(q.anchor+q.dir*offsets[i]*hunterScale(),W+55,2*W-55);e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));
 p.x=q.reinaX;p.y=p.floorY=q.anchorY;p.recoil=p.vy=0;p.face=-q.dir;p.move=null;
 p.stagger=Math.max(p.stagger,q.start+VENOM_HUNTER.painFrames);g.input.guard=false;
 s.phase=age<12?'bite-contact':'pain-recovery';
}
function hunterBite(g,r,e,a,d){
 const p=g.p,f=g.frame,gap=(p.x-e.x)*a.dir;
 if(a.attempted||p.mineWeb||spiderPaired(g)||p.down>f||gap<74||gap>d.reach||Math.abs(p.y-mineTop(r.areaInfo,ruinsLocal(p.x)))>18||Math.abs(p.y-e.floorY)>40)return false;
 a.attempted=true;const old=p.hurtAt;
 if(!g.applyDamage('hero',d.damage,120,a.dir,d.name,0,'normal',0,e)||p.hurtAt!==f||old===f)return false;
 a.hit=true;
 if(p.guardState?.blockAt===f){hunterNote(g,e,'bite guarded');r.notice(g,'VENOM BITE BLOCKED');return true;}
 if(!p.hp)return true;
 const gapArt=((HUNTER_MANIFEST?.moves['bite-impact']?.reinaX??478)-(HUNTER_MANIFEST?.centerX??288))*hunterScale(),anchor=clamp(p.x-a.dir*gapArt,W+55,2*W-55),px=clamp(anchor+a.dir*gapArt,W+36,2*W-29);
 const q={mode:'bite',start:f,dir:a.dir,form:g.currentGem(),anchor,reinaX:px,anchorY:mineTop(r.areaInfo,ruinsLocal(px))};
 e.hunter.pair=q;e.mine.attack=null;e.x=clamp(anchor+a.dir*HUNTER_OFFSETS[0]*hunterScale(),W+55,2*W-55);e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));
 p.x=px;p.y=p.floorY=q.anchorY;p.stagger=Math.max(p.stagger,f+VENOM_HUNTER.painFrames);
 p.move=null;p.recoil=p.vy=0;p.face=-a.dir;p.hurtZone='torso';p.down=f;p.hunterPainUntil=f+VENOM_HUNTER.painFrames;p.hunterPainAt=f;
 if(g.currentGem()!=='fire'){applySnakeVenom(g,a.dir);p.spiderVenomUntil=f+VENOM_HUNTER.venomFrames;}
 hunterNote(g,e,'hit bite',{hp:p.hp,stun:VENOM_HUNTER.painFrames,poison:Boolean(p.snakeVenom)});
 r.notice(g,g.currentGem()==='fire'?'PAINFUL BITE · FIRE RESISTS VENOM':'VENOMOUS BITE · REINA STUNNED IN PAIN');
 return true;
}
function hunterStep(g,r,e){
 const p=g.p,f=g.frame,m=e.mine,s=e.hunter,dx=p.x-e.x,abs=Math.abs(dx);
 e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.speed=0;
 if(s.pair){if(s.pair.mode==='leap')hunterTickLeap(g,r,e);else hunterTickPair(g,r,e);return;}
 if(e.hp<=0){m.attack=null;e.y=e.floorY;s.phase='defeat';return;}
 if(e.frozenUntil>f||e.magneticCarry||e.tornadoCarry||e.manipulated){m.attack=null;s.phase='interrupted';return;}
 if(e.down>f||e.stagger>f||e.reel>f){if(m.attack)hunterNote(g,e,'interrupted '+m.attack.id);m.attack=null;e.x=clamp(e.x+e.recoil/60,W+64,2*W-64);e.y=mineTop(r.areaInfo,ruinsLocal(e.x));e.recoil*=.82;m.next=Math.max(m.next,f+12);s.phase='hurt';return;}
 if(m.attack){
  const a=m.attack,d=VENOM_HUNTER.moves[a.id],age=f-a.start;
  e.y=e.floorY;
  if(age<d.tell){s.phase='tell';return;}
  const strike=age-d.tell;
  if(strike<d.active){
   s.phase='active';
   if(a.id==='leap'||a.id==='pounce'){
    const q=clamp((strike+1)/d.active,0,1),dest=a.origin+(a.target-a.origin)*q;
    if(r.surfaceAt(ruinsLocal(dest))){e.x=dest;e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.y=e.floorY+d.leap*4*q*(1-q);}
    if(a.id==='leap'&&strike>=d.active-9)hunterLeapContact(g,r,e,a,d);
    else if(a.id==='pounce'&&strike>=d.active-8&&!a.attempted){
     const gap=(p.x-e.x)*a.dir;
     if(gap>32&&gap<=d.reach&&p.y<e.y+85&&p.y+92>e.y){a.attempted=true;if(g.applyDamage('hero',d.damage,280,a.dir,d.name,0,'normal',0,e)){a.hit=true;hunterNote(g,e,'hit pounce');}}
    }
   }else if(a.id==='bite'){
    const q=clamp((strike+1)/d.active,0,1),dest=a.origin+(a.target-a.origin)*q;
    if(r.surfaceAt(ruinsLocal(dest))){e.x=dest;e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));}
    if(strike>=d.active-9)hunterBite(g,r,e,a,d);
   }else if(a.id==='sweep'&&strike>=3&&strike<10&&!a.attempted){
    const gap=(p.x-e.x)*a.dir;
    if(gap>25&&gap<=d.reach&&p.y<e.y+93&&p.y+90>e.y){
     a.attempted=true;if(g.applyDamage('hero',d.damage,255,a.dir,d.name,0,'normal',0,e)){a.hit=true;hunterNote(g,e,'hit sweep',{hp:p.hp});}
    }
   }
   return;
  }
  s.phase='recover';
  if(!a.reported){a.reported=true;if(a.id!=='threat'&&!a.hit){hunterNote(g,e,'miss '+a.id);r.notice(g,'MISSED '+d.name.toUpperCase()+' · COUNTER NOW');}}
  if(age>=d.tell+d.active+d.recover){m.attack=null;m.next=f+10;s.phase='idle';}
  return;
 }
 e.y=e.floorY;e.face=Math.sign(dx)||e.face;s.phase='idle';
 if(g.options.ai==='idle'||r.protected>f||p.hp<=0||spiderPaired(g))return;
 if(abs<bleedNotice(p,VENOM_HUNTER.notice)&&!s.alerted){s.alerted=true;hunterNote(g,e,'alerted');}
 if(!s.alerted)return;
 if(f>=m.next){
  const ready=id=>f>=(s.ready[id]??0);
  let move=null;
  if(!s.displayed&&abs>170&&abs<500&&ready('threat')){s.displayed=true;move='threat';}
  else if(abs>=190&&abs<440&&ready('leap')&&s.cycle%4===0)move='leap';
  else if(abs>=168&&abs<415&&ready('pounce')&&s.cycle%4===2)move='pounce';
  else if(abs>=105&&abs<320&&ready('bite')&&s.cycle%2===1)move='bite';
  else if(abs>=35&&abs<164&&ready('sweep'))move='sweep';
  else if(abs>=110&&abs<295&&ready('bite'))move='bite';
  if(move&&hunterStart(g,r,e,move)){if(move!=='threat')s.cycle++;return;}
 }
 const speed=(abs>190?VENOM_HUNTER.speed:VENOM_HUNTER.walk)*(e.slow>f?.5:1);
 if(abs>112){const step=e.face*speed,nx=clamp(e.x+step,W+64,2*W-64);
  if(r.surfaceAt(ruinsLocal(nx))){e.x=nx;e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(nx));e.speed=step*60;m.travel+=Math.abs(step);s.phase=abs>190?'rush':'walk';}
 }else if(abs<65&&abs>0){const step=-e.face*1.6;e.x=clamp(e.x+step,W+64,2*W-64);e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));e.speed=step*60;m.travel+=Math.abs(step);s.phase='walk';}
}
function hunterFrame(g,e){
 const m=e.mine,s=e.hunter,f=g.frame,a=m.attack;
 if(s.pair)return {key:(s.pair.mode==='leap'?'leap-impact-':'bite-impact-')+s.pair.form,i:hunterPairDrawing(g,e),dir:s.pair.dir};
 if(e.hp<=0)return {key:'defeat',i:clamp(Math.floor((f-(e.defeatAt??f))/4),0,11),dir:e.face};
 if(e.frozenUntil>f)return mineFrozenFrame(e,f);
 if(e.down>f)return mineSpiderKnockdownFrame(e,f);
 if(e.hurtAt>=f-18&&!a)return {key:'hurt',i:clamp(Math.floor((f-e.hurtAt)/3),0,5),dir:e.face};
 if(a){
  const d=VENOM_HUNTER.moves[a.id],age=f-a.start,spec=HUNTER_MANIFEST?.moves[a.id]??{tell:[0,4],active:[5,7],recover:[8,11]};
  const range=age<d.tell?spec.tell:age<d.tell+d.active?spec.active:spec.recover;
  const u=age<d.tell?age/d.tell:age<d.tell+d.active?(age-d.tell)/d.active:(age-d.tell-d.active)/d.recover;
  return {key:a.id,i:range[0]+Math.min(range[1]-range[0],Math.floor(clamp(u,0,.999)*(range[1]-range[0]+1))),dir:a.dir};
 }
 const key=Math.abs(e.speed)>1?(s.phase==='rush'?'rush':'walk'):'idle';
 return {key,i:key==='idle'?Math.floor((f-m.born)/6)%12:Math.floor(m.travel/(key==='rush'?6:4.5))%12,dir:e.face};
}
function hunterShadow(g,e,offset,man=HUNTER_MANIFEST){
 const sc=VENOM_HUNTER.height/(man?.idleHeight??206),air=clamp((e.y-e.floorY)/100,0,1),q=hunterFrame(g,e);
 const cx=e.x-offset+q.dir*((man?.shadowCenterX??(man?.centerX??288)-25)-(man?.centerX??288))*sc;
 return {x:cx,y:FLOOR-e.floorY+3,radius:75*(1-.38*air),alpha:.7*(1-.68*air)};
}
function paintVenomHunter(c,g,offset,e){
 const man=HUNTER_MANIFEST;if(!man)return;
 const q=hunterFrame(g,e),a=e.mine.attack,f=g.frame,sc=hunterScale(),pair=e.hunter.pair;
 const img=art.mines?.['venom-hunter-'+q.key]?.image;if(!img)return;
 const x=(pair?.anchor??e.x)-offset,y=FLOOR-(pair?.anchorY??e.y),ground=FLOOR-e.floorY,[w,h]=man.cell;
 if(e.hp>0){const sh=hunterShadow(g,e,offset,man);c.save();c.translate(sh.x,sh.y);c.scale(1,.092);const gr=c.createRadialGradient(0,0,0,0,0,sh.radius);gr.addColorStop(0,'rgba(9,10,11,'+sh.alpha+')');gr.addColorStop(.55,'rgba(9,10,11,'+(sh.alpha*.68)+')');gr.addColorStop(1,'#090a0b00');ellipse(c,0,0,sh.radius,sh.radius,gr);c.restore();}
 if(a&&f-a.start<VENOM_HUNTER.moves[a.id].tell){
  const d=VENOM_HUNTER.moves[a.id],green=a.id==='bite'||a.id==='leap';
  mineGlow(c,x+q.dir*71,y-59,55,green?'125,235,88':'255,158,76',.13+.24*(f-a.start)/d.tell);
 }
 c.save();c.translate(x,y);c.scale(q.dir,1);
 if(e.frozenUntil<=f&&e.flash>f)c.filter='brightness(1.25)';
 if(e.hp<=0)c.globalAlpha=clamp(1-(f-(e.defeatAt??f)-44)/35,0,1);
 c.drawImage(img,(q.i%6)*w,Math.floor(q.i/6)*h,w,h,-man.centerX*sc,-man.baseline*sc,w*sc,h*sc);
 if(e.frozenUntil>f&&e.flash>f)paintMineIceCrack(c,man.idleHeight*sc);
 c.restore();
 if(pair&&(pair.mode==='leap'?q.i>=17&&q.i<=20:q.i<6)){const bx=x+q.dir*115,by=y-66;mineGlow(c,bx,by,24,'132,229,83',.28);}
 if(e.hp>0&&e.hp<e.max){round(c,e.x-offset-65,y-135,130,5,2,'#241f25');round(c,e.x-offset-65,y-135,130*e.hp/e.max,5,2,'#d7a268');}
}

const HUNTER_LEAP_OFFSETS=[0,5,10,15,25,38,51,60,67,71,74,76,...Array(12).fill(76),76,73,65,56,40,20,0,-19,-36,-49,-58,-61];
const HUNTER_LEAP_LIFTS=[20,15,10,5,0,0,0,0,0,0,0,0,...Array(12).fill(0),0,0,0,0,4,17,35,43,30,15,0,0];
function hunterLeapContact(g,r,e,a,d){
 const p=g.p,f=g.frame,gap=(p.x-e.x)*a.dir;
 if(a.attempted||p.mineWeb||spiderPaired(g)||p.down>f||gap<74||gap>d.reach||Math.abs(p.y-mineTop(r.areaInfo,ruinsLocal(p.x)))>18||Math.abs(p.y-e.floorY)>40||e.y-e.floorY>35)return false;
 a.attempted=true;const old=p.hurtAt;
 if(!g.applyDamage('hero',6,190,a.dir,'Spider Tackle',0,'normal',0,e)||p.hurtAt!==f||old===f)return false;
 a.hit=true;hunterNote(g,e,'hit tackle',{hp:p.hp,blocked:false});
 if(p.hp<=0)return true;
 const gapArt=((HUNTER_MANIFEST?.moves['leap-impact']?.reinaX??478)-(HUNTER_MANIFEST?.centerX??288))*hunterScale(),anchor=clamp(p.x-a.dir*gapArt,W+55,2*W-55),px=clamp(anchor+a.dir*gapArt,W+36,2*W-29);
 const q={mode:'leap',start:f,dir:a.dir,form:g.currentGem(),anchor,reinaX:px,anchorY:mineTop(r.areaInfo,ruinsLocal(px)),bitten:false};
 e.hunter.pair=q;e.mine.attack=null;e.x=anchor;e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));p.x=px;p.y=p.floorY=q.anchorY;
 p.move=null;p.recoil=p.vy=0;p.face=-a.dir;p.downStart=p.fallAt=f;p.downDir=p.fallDir=a.dir;p.down=f+VENOM_HUNTER.leapFrames+VENOM_HUNTER.releaseDown;p.downLanded=false;p.stagger=Math.max(p.stagger,f+VENOM_HUNTER.leapFrames);
 r.notice(g,'LEAP TAKEDOWN · REINA IS KNOCKED DOWN');return true;
}
function hunterReleaseLeap(g,r,e,interrupted=false){
 const p=g.p,q=e.hunter.pair,f=g.frame;if(!q)return;e.hunter.pair=null;e.mine.attack=null;e.mine.next=f+48;e.hunter.phase=interrupted?'interrupted':'recover';
 e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));p.x=q.reinaX;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(p.x));p.recoil=p.vy=0;p.move=null;
 if(p.hp>0){p.down=Math.max(f+VENOM_HUNTER.releaseDown,p.stagger);p.stagger=f;p.downLanded=true;const impact=Math.max(p.fallAt??q.start,p.downStart??q.start);p.reinaImpact={impact,at:f-24};}
 hunterNote(g,e,interrupted?'takedown interrupted':'dismount complete');
}
function hunterTickLeap(g,r,e){
 const s=e.hunter,q=s.pair,p=g.p,f=g.frame,age=f-q.start;
 if(age>=VENOM_HUNTER.leapFrames||!p.hp){hunterReleaseLeap(g,r,e);return;}
 if(e.hp<=0||e.frozenUntil>f||e.stagger>f||e.reel>f||e.magneticCarry||e.tornadoCarry||e.manipulated){hunterReleaseLeap(g,r,e,true);return;}
 const i=hunterPairDrawing(g,e),spec=HUNTER_MANIFEST?.moves['leap-impact'],offsets=spec?.spiderOffsets??HUNTER_LEAP_OFFSETS,lifts=spec?.spiderLifts??HUNTER_LEAP_LIFTS;
 e.x=clamp(q.anchor+q.dir*offsets[i]*hunterScale(),W+55,2*W-55);e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.y=e.floorY+lifts[i]*hunterScale();p.x=q.reinaX;p.floorY=p.y=q.anchorY;p.recoil=p.vy=0;p.move=null;p.face=-q.dir;p.downLanded=age>=VENOM_HUNTER.fallFrames;g.input.guard=false;
 s.phase=age<VENOM_HUNTER.fallFrames?'tackle':age<48?'pin-bite':'dismount';
 if(age===VENOM_HUNTER.fallFrames)hunterNote(g,e,'reina supine');
 if(age>=VENOM_HUNTER.leapBite&&!q.bitten){q.bitten=true;const old=p.hurtAt;if(p.downLanded&&g.applyDamage('hero',8,0,q.dir,'Ground Venom Bite',0,'normal',0,e)&&p.hurtAt===f&&old!==f){p.hunterPainUntil=f+VENOM_HUNTER.painFrames;p.hunterPainAt=f;hunterNote(g,e,'hit ground bite',{supine:true,hp:p.hp});if(g.currentGem()!=='fire'&&p.hp>0){applySnakeVenom(g,q.dir);p.spiderVenomUntil=f+VENOM_HUNTER.venomFrames;}r.notice(g,'GROUNDED VENOM BITE');}}
}
function spiderPaired(g){return g.ruins?.mineEnemies?.find(e=>(e.hunter?.pair||e.weaver?.pair||e.hollow?.hold)&&e.hp>0);}
function spiderTickPoison(g){
 const p=g.p;if(!p.snakeVenom){delete p.spiderVenomUntil;return;}if(p.spiderVenomUntil!==undefined){if(g.frame>=p.spiderVenomUntil||g.currentGem()==='fire'){cureSnakeVenom(g,g.currentGem()==='fire'?'fire':'time');delete p.spiderVenomUntil;}else tickSnakeVenom(g);}
}
