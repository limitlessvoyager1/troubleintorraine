// Enchō (炎鳥), the flame bird: a regular flying enemy for the Sunny Glade.
// Behaviour follows the "Enchō (Flame Bird) – enemy AI instructions" doc:
// Hiyoku (火翼) fire wing, Hifuri (火降り) fire-fall flyover and Haneya (羽矢)
// feather shots. Weak to ice, strong against fire. Numbers are in game
// pixels (floor-up heights) and 60 Hz frames; damage is a share of Reina's max HP.
const FLAME_BIRD=Object.freeze({
 hpCombos:1.6,height:90,radius:40,hover:[118,162],keep:360,tooClose:220,cruise:210,climb:3.2,
 decision:50,jitter:10,entryGrace:60,afterHit:40,
 ranges:{close:190,mid:330,far:500},rangeSlack:50,underneath:90,campFrames:90,retreatAfterHit:60,
 hiyoku:{tell:22,speed:900,recovery:18,damage:.09,force:320,height:66,length:90},
 charged:{tell:40,recovery:26,damage:.13,force:560,height:96,length:125,cooldown:240},
 hifuri:{climb:30,speed:520,lane:360,touch:.04,force:260,touches:2,burn:90,burnDamage:.02,burnForce:200,burnGap:30,recovery:20,cooldown:360,height:205},
 haneya:{tell:14,count:3,gap:6,speed:1100,damage:.025,force:120,recovery:16},
 swoop:{y:44,dive:18,hold:60,climb:30},
 // Fire heals it (absorb, as ELEMENT_RULES.absorb); ice is its weakness.
 fire:-1,ice:1.75,iceGround:150,knockGround:90,iceBurst:18,iceWindow:90,
 flinch:12,staggerHits:3,staggerWindow:90,staggerLock:50,throwBack:140,
 sprite:{width:230,pivot:[110,212]},
 // Flamethrower strips: nozzle point (x, y) in the 900-wide art.
 jetArt:{ignite:[16,85.5],stream:[15,112],cutoff:[15,59.5]}
});

// The Flame Bird is baked from independently articulated wings, tail and talons.
// All cels share a body anchor; the simulation remains the sole source of altitude.
const FLAME_BIRD_ATLAS={manifest:null,images:null,ready:false};
let flameBirdArtLoad;
function loadFlameBirdArt(){
 if(typeof Image==='undefined')return Promise.resolve(FLAME_BIRD_ATLAS);
 if(flameBirdArtLoad)return flameBirdArtLoad;
 const base='assets/flame-bird/';
 const load=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
 flameBirdArtLoad=(async()=>{
  try{
   const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
   const m=await r.json(),images=await Promise.all(Object.entries({...m.moves,...m.projectiles}).map(async ([k,v])=>[k,await load(v.file)]));
   Object.assign(FLAME_BIRD_ATLAS,{manifest:m,images:Object.fromEntries(images),ready:true});
  }catch(err){console.warn('Flame Bird atlas unavailable; using legacy rig',err.message);flameBirdArtLoad=null;}
  return FLAME_BIRD_ATLAS;
 })();return flameBirdArtLoad;
}
const flameBirdCelSpan=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
function flameBirdDrawing(g,t){
 const ai=t.flameBird,m=ai.move,f=g.frame,c=FLAME_BIRD;
 const cel=(name,index)=>({name,index});
 const seq=(name,age,duration,count=12)=>cel(name,flameBirdCelSpan([0,count-1],age,duration));
 const loop=(name,period,age=f+ai.index*5)=>cel(name,Math.floor(Math.max(0,age)*12/period)%12);
 if(!t.hp)return seq('defeat',f-(ai.death??t.defeatAt??f),42);
 if(ai.state==='frozen'||ai.state==='downed')return seq(ai.state,f-(ai.groundAt??f),22);
 if(ai.state==='hit'||t.stagger>f||!m&&ai.fireHitAt!==ai.hurtAt&&f-(ai.hurtAt??-Infinity)<c.flinch)return seq('hurt',f-(ai.hurtAt??t.hurtAt??f),c.flinch,6);
 if(ai.state==='rise')return seq('rise',f-(ai.riseAt??f),24);
 if(m){
  const age=f-m.start;
  if(m.id==='hiyoku'||m.id==='charged'){
   const q=m.id==='charged'?c.charged:c.hiyoku,v=FLAME_BIRD_ATLAS.manifest?.moves[m.id]??{tell:[0,4],active:[5,7],recover:[8,11]},t=age-q.tell;
   return cel(m.id,t<0?flameBirdCelSpan(v.tell,age,q.tell):t<8?flameBirdCelSpan(v.active,t,8):flameBirdCelSpan(v.recover,t-8,q.recovery-8));
  }
  if(m.id==='haneya'){
   const q=c.haneya,v=FLAME_BIRD_ATLAS.manifest?.moves.haneya??{tell:[0,4],active:[5,13],recover:[14,17]},t=age-q.tell;
   if(t<0)return cel(m.id,flameBirdCelSpan(v.tell,age,q.tell));
   if(t<q.gap*q.count)return cel(m.id,v.active[0]+Math.floor(t/q.gap)*3+Math.floor((t%q.gap)*3/q.gap));
   return cel(m.id,flameBirdCelSpan(v.recover,t-q.gap*q.count,q.recovery-q.gap));
  }
  if(m.id==='hifuri'){
   const q=c.hifuri,v=FLAME_BIRD_ATLAS.manifest?.moves.hifuri??{tell:[0,5],active:[6,17],recover:[18,23]};
   if(age<q.climb)return cel(m.id,flameBirdCelSpan(v.tell,age,q.climb));
   if(ai.state==='recover')return cel(m.id,flameBirdCelSpan(v.recover,f-(m.endAt??f)-1,q.recovery));
   return cel(m.id,v.active[0]+Math.floor(Math.max(0,f-(m.passAt??f))*12/18)%12);
  }
  if(m.id==='swoop'){
   const q=c.swoop;if(age<q.dive)return seq('dive',age,q.dive);
   if(age<q.dive+q.hold)return loop('glide',24,age-q.dive);
   return seq('climb',age-q.dive-q.hold,q.climb);
  }
 }
 return ai.state==='reposition'||Math.abs(t.speed)>55?loop('flight',18):loop('idle',16);
}
function flameBirdAtlasFrame(g,t){
 if(!FLAME_BIRD_ATLAS.ready)return null;
 const d=flameBirdDrawing(g,t),m=FLAME_BIRD_ATLAS.manifest,v=m.moves[d.name],im=FLAME_BIRD_ATLAS.images[d.name];
 return v&&im?{...d,manifest:m,spec:v,image:im}:null;
}
// Blend from the flight anchor to registered contact only as physics approaches the floor.
function flameBirdAnchorY(t,frame){
 const m=frame.manifest,v=frame.spec,base=FLAME_BIRD.height/2,ground=v.groundY?.[frame.index];
 const altitude=Math.max(0,t.y-(t.floorY??0)),contact=ground===undefined?0:clamp(1-altitude/30,0,1);
 return FLOOR-t.y-(base*(1-contact)+(ground===undefined?base:(ground-m.baseline)*m.scale)*contact);
}

function makeFlameBird(g,x,index=0){
 void loadFlameBirdArt();
 const c=FLAME_BIRD,hp=Math.round(c.hpCombos*HANAFUBUKI.reduce((sum,hit)=>sum+hit.damage,0));
 return {...freshActor(x,hp,-1),kind:'dwarf',y:c.hover[0]+index*30,flightHeight:c.hover[0],hasAxe:false,
  metalArmor:false,slideWeight:'light',elementRules:true,weaknesses:['ice'],resistances:['fire'],
  flameBird:{index,state:'hover',ready:{},decision:g.frame+c.decision+index*17,hits:[],ice:[],enteredAt:g.frame}};
}
function flameBirds(g){
 return [g.d,...g.extraJackets].filter(e=>e?.flameBird);
}
function flameBirdTokens(g){
 return flameBirds(g).filter(e=>e.hp>0&&e.flameBird.move&&e.flameBird.move.id!=='swoop').length;
}
function flameBirdElement(element){
 return element==='fire'?FLAME_BIRD.fire:element==='ice'?FLAME_BIRD.ice:1;
}
// Called from applyDamage with the final amount, before HP is taken.
function flameBirdHurt(g,t,amount,element){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame;
 if(!ai||amount<=0)return;
 ai.move=null;ai.hurtAt=g.frame;
 if(element==='fire'){ai.fireHitAt=f;return;}
 if(element==='ice'){
  ai.ice=ai.ice.filter(at=>f-at<c.iceWindow);ai.ice.push(f);
  if(amount>=c.iceBurst||ai.ice.length>=2)flameBirdGround(g,t,c.iceGround,true);
 }
 ai.hits=ai.hits.filter(at=>f-at<c.staggerWindow);ai.hits.push(f);
 if(ai.hits.length>=c.staggerHits){
  ai.hits=[];ai.lockUntil=f+c.staggerLock;
  t.recoil=Math.sign(t.x-g.p.x||-g.p.face)*c.throwBack*4.2;ai.throwUp=40;
 }
}
function flameBirdFreeze(g,t){flameBirdGround(g,t,FLAME_BIRD.iceGround,true);}
function flameBirdGround(g,t,frames,iced){
 const ai=t.flameBird;
 if(!(ai.groundedUntil>g.frame)||iced&&!ai.iced)ai.groundAt=g.frame;
 ai.move=null;ai.iced=iced||ai.iced;ai.groundedUntil=Math.max(ai.groundedUntil??0,g.frame+frames);
 ai.state=iced?'frozen':'downed';t.vy=Math.min(t.vy,0);
 if(iced)g.sound?.('iceCrack');
}
function flameBirdHitHero(g,t,share,force,dir,name,element){
 const p=g.p;
 if(p.down>g.frame||p.hp<=0)return false;
 const before=g.last;
 g.applyDamage('hero',p.max*share,force,dir,name,0,element,0,t);
 const landed=g.last!==before&&g.last?.who==='hero';
 if(landed)t.flameBird.decision=Math.max(t.flameBird.decision,g.frame+FLAME_BIRD.afterHit);
 return landed;
}
function flameBirdCanAttack(g,t){
 const ai=t.flameBird,p=g.p,f=g.frame;
 if(g.options.ai==='idle'||!p.hp||p.down>f||p.ringoStuck||f-ai.enteredAt<FLAME_BIRD.entryGrace||ai.lockUntil>f)return false;
 if(flameBirds(g).some(e=>e!==t&&e.hp>0&&e.flameBird.move&&e.flameBird.move.id!=='swoop'))return false;
 const slots=g.guardCombatSlots();
 return slots.active<slots.limit;
}
function startFlameBirdAttack(g,t,id){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p;
 if(!flameBirdCanAttack(g,t)||ai.ready[id]>f)return false;
 if(id==='hifuri'&&(ai.last==='hifuri'||flameBirds(g).some(e=>e.flameBird.move?.id==='hifuri')))return false;
 const dir=Math.sign(p.x-t.x)||t.face;
 ai.move={id,start:f,dir,shots:0,touches:0,laneX:p.x,charged:id==='charged'};
 ai.last=id;ai.state='tell';t.face=dir;
 if(id==='charged')ai.ready.charged=f+c.charged.cooldown;
 if(id==='hifuri'){ai.ready.hifuri=f+c.hifuri.cooldown;g.sound?.('jacketDrone');}
 else g.sound?.('jacketWindup');
 return true;
}
function flameBirdShoot(g,t,kind,cfg){
 const p=g.p,cx=t.x+t.face*30,cy=t.y+52;
 const tx=p.x,ty=p.y+(kind==='feather'?78:95),dx=tx-cx,dy=ty-cy,len=Math.hypot(dx,dy)||1;
 g.flameShots.push({kind,owner:t,x:cx,y:cy,vx:dx/len*cfg.speed,vy:dy/len*cfg.speed,born:g.frame,
  damage:cfg.damage,force:cfg.force,height:cfg.height??14,length:cfg.length??40,charged:Boolean(cfg.cooldown),hit:false});
}
// Flamethrower jet during Hifuri: from the beak, forward and down to the floor.
function flameJet(t){
 const dir=t.face||1,beakX=t.x+dir*46,beakY=t.y+FLAME_BIRD.height*.5+8;
 return {x0:beakX,y0:beakY,x1:beakX+dir*beakY*.42,y1:0,dir};
}
// The Volcano has elevated shelves. Register the highest solid shelf below
// the bird so a fallen or defeated bird rests on the ledge it actually hits.
function flameBirdSupport(g,t){
 if(!g.ruins?.volcano)return t.floorY??0;
 const x=ruinsLocal(t.x);
 return Math.max(0,...g.ruins.solids(g).filter(s=>x>=s.left&&x<=s.right)
  .map(s=>g.ruins.ledgeTop(s,x)).filter(y=>y<=t.y+1.5));
}
function updateFlameBird(g,t){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p,[low,high]=g.clockworkBounds();
 t.speed=0;
 if(g.room!==1){ai.move=null;return;}
 t.floorY=flameBirdSupport(g,t);
 if(!t.hp){
  if(ai.death===undefined){ai.death=f;ai.move=null;t.vy=Math.min(t.vy,80);t.recoil=0;g.sound?.('jacketPollen');}
  if(t.y>(t.floorY??0)||t.vy){t.x=clamp(t.x+Math.sin((f-ai.death)*.3)*3.5,low,high);t.floorY=flameBirdSupport(g,t);g.physics(t,low,high,GRAVITY*.55);}
  else if(ai.landed===undefined)ai.landed=f;
  return;
 }
 if(ai.fireHitAt>=f-1){t.stagger=0;t.down=0;t.recoil=0;t.vy=0;}
 const grounded=ai.groundedUntil>f||t.down>f;
 if(grounded){
  if(t.down>f&&!(ai.groundedUntil>f))flameBirdGround(g,t,c.knockGround,false);
  ai.move=null;
  if(t.y>(t.floorY??0)||t.vy)g.physics(t,low,high);else{t.y=t.floorY??0;t.vy=0;}
  return;
 }
 if(ai.state==='frozen'||ai.state==='downed'){ai.state='rise';ai.riseAt=f;ai.iced=false;t.down=0;ai.lockUntil=f+60;}
 if(t.recoil){t.x=clamp(t.x+t.recoil*DT,low,high);t.recoil*=.84;if(Math.abs(t.recoil)<8)t.recoil=0;}
 if(ai.throwUp){const step=Math.min(ai.throwUp,6);t.y+=step;ai.throwUp-=step;}
 t.vy=0;
 if(t.stagger>f){ai.move=null;ai.state='hit';return;}
 if(ai.move){updateFlameBirdMove(g,t,ai.move,low,high);return;}
 flameBirdReadReina(g,t);
 const plan=flameBirdPlan(g,t);
 const gap=Math.abs(p.x-t.x),inRange=Math.abs(gap-plan.range)<FLAME_BIRD.rangeSlack;
 // Attack once it has reached the range its tactic needs (feathers fire from anywhere).
 if(plan.attack&&f>=ai.decision&&(inRange||plan.attack==='haneya')&&flameBirdCanAttack(g,t)&&startFlameBirdAttack(g,t,plan.attack)){
  ai.plan=null;ai.decision=f+c.decision;return;
 }
 flameBirdCruise(g,t,low,high);
}
// What Reina is doing, tracked over time: standing still or closing in.
function flameBirdReadReina(g,t){
 const ai=t.flameBird,p=g.p,f=g.frame;
 if(ai.anchorX===undefined||Math.abs(p.x-ai.anchorX)>70){ai.anchorX=p.x;ai.anchorAt=f;}
 // Closing in = Reina herself moving toward the bird at a run or walk.
 ai.closing=Math.abs(p.speed)>120&&Math.sign(p.speed)===Math.sign(t.x-p.x);
}
// Pick a tactic from the situation instead of rolling dice. Each tactic names
// the distance the bird flies to and the attack it uses when it gets there, so
// the bird keeps changing its range through the fight.
function flameBirdPlan(g,t){
 const ai=t.flameBird,c=FLAME_BIRD,p=g.p,f=g.frame,gap=Math.abs(p.x-t.x);
 const ready=id=>!(ai.ready[id]>f)&&!(id==='hifuri'&&(ai.last==='hifuri'||flameBirds(g).some(e=>e.flameBird.move?.id==='hifuri')));
 const airborne=heightAboveFloor(p)>24,guarding=g.input?.guard&&onFloor(p);
 const camping=f-ai.anchorAt>c.campFrames&&Math.abs(p.speed)<20,underneath=gap<c.underneath;
 const recentlyHit=f-(ai.hurtAt??-999)<c.retreatAfterHit;
 const set=(id,range,attack,frames)=>{ai.plan={id,range,attack,until:f+frames};return ai.plan;};
 // Urgent reads override the current plan.
 if(underneath||airborne)return set(airborne?'airborne':'underneath',c.ranges.close,'haneya',30);
 if(recentlyHit&&ai.plan?.id!=='retreat')return set('retreat',c.ranges.far,ready('charged')?'charged':'hiyoku',150);
 if(ai.plan&&f<ai.plan.until)return ai.plan;
 if(guarding)return ready('hifuri')&&gap<520?set('breakGuard',c.ranges.mid,'hifuri',120):set('breakGuard',c.ranges.far,ready('charged')?'charged':'hiyoku',150);
 if(camping&&ready('hifuri'))return set('flushOut',c.ranges.mid,'hifuri',120);
 if(ai.closing&&gap<c.ranges.mid)return set('kite',c.ranges.far,'haneya',90);
 // Otherwise work through mid, far and close in turn, each with its own attack.
 const order=['mid','far','close'],next=order[(order.indexOf(ai.band??'close')+1)%order.length];
 ai.band=next;
 const attack=next==='close'?'haneya':next==='far'?(ready('charged')?'charged':'hiyoku'):'hiyoku';
 return set(next,c.ranges[next],attack,next==='close'?150:210);
}
// Hover at the plan's distance, and slide over her head rather than off-screen.
function flameBirdCruise(g,t,low,high,targetY=null){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p;
 const side=Math.sign(t.x-p.x)||(ai.index%2?1:-1);
 const keep=ai.plan?.range??c.ranges.mid;
 let wanted=p.x+side*(keep+20*Math.sin(f*.021+ai.index*2.1));
 if(wanted<low+60||wanted>high-60)wanted=p.x-side*keep;
 const others=flameBirds(g).filter(e=>e!==t&&e.hp>0);
 for(const o of others)if(Math.abs(o.x-wanted)<260)wanted+=Math.sign(wanted-o.x||1)*(260-Math.abs(o.x-wanted));
 const speed=c.cruise*DT*(ai.dartUntil>f?1.35:1);
 const oldX=t.x;
 t.x=clamp(t.x+clamp(wanted-t.x,-speed,speed),low+30,high-30);
 const band=ai.index%2?c.hover[1]:c.hover[0];
 const floor=Math.max(0,p.floorY??0);
 const y=targetY??(floor+band+12*Math.sin(f*2*Math.PI/96+ai.index));
 t.y+=clamp(y-t.y,-c.climb*(ai.state==='rise'?.7:1),c.climb);
 t.speed=(t.x-oldX)/DT;
 if(!ai.move||ai.move.id==='swoop')t.face=Math.sign(p.x-t.x)||t.face;
 if(!ai.move&&ai.state!=='rise')ai.state=ai.dartUntil>f?'reposition':'hover';
 if(ai.state==='rise'&&f-ai.riseAt>24)ai.state='hover';
}
function updateFlameBirdMove(g,t,m,low,high){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p,age=f-m.start;
 const finish=(swoop)=>{
  ai.move=swoop?{id:'swoop',start:f,dir:t.face}:null;ai.state=swoop?'swoop':'hover';
  ai.decision=Math.max(ai.decision,f+(swoop?c.swoop.dive+c.swoop.hold+c.swoop.climb:c.decision/2));
 };
 if(m.id==='haneya'){
  const q=c.haneya;
  ai.state=age<q.tell?'tell':'shoot';
  t.face=Math.sign(p.x-t.x)||t.face;
  if(age>=q.tell&&m.shots<q.count&&(age-q.tell)%q.gap===0){flameBirdShoot(g,t,'feather',q);m.shots++;g.sound?.('jacketSting');}
  if(age>=q.tell+q.gap*(q.count-1)+q.recovery)finish(false);
  return;
 }
 if(m.id==='hiyoku'||m.id==='charged'){
  const q=m.charged?{...c.hiyoku,...c.charged}:c.hiyoku;
  ai.state=age<q.tell?'tell':'flap';
  if(age<q.tell)t.face=Math.sign(p.x-t.x)||t.face;
  if(age===q.tell){flameBirdShoot(g,t,'wing',q);g.sound?.('jacketStrafe');}
  if(age>=q.tell+q.recovery)finish(true);
  return;
 }
 if(m.id==='hifuri'){
  const q=c.hifuri;
  if(age<q.climb){
   ai.state='tell';
   t.y+=clamp(q.height-t.y,-6,6);
   m.dir=Math.sign(m.laneX-t.x)||m.dir;t.face=m.dir;
   m.from=t.x;
   return;
  }
  if(!m.end){m.end=clamp(m.laneX+m.dir*(q.lane/2+120),low+20,high-20);m.passAt=f;g.sound?.('jacketStrafe');}
  const passing=Math.sign(m.end-t.x)===m.dir&&Math.abs(m.end-t.x)>4;
  if(passing){
   ai.state='pass';t.face=m.dir;
   const prevJet=flameJet(t).x1;t.x=clamp(t.x+m.dir*q.speed*DT,low,high);
   t.y+=clamp(q.height-t.y,-3,3);
   const jet=flameJet(t);m.jetOn=true;
   const a=Math.min(prevJet,jet.x1),b=Math.max(prevJet,jet.x1),l0=m.laneX-q.lane/2,l1=m.laneX+q.lane/2;
   if(b>l0&&a<l1){
    // One burning strip per pass, stretched as the bird crosses the lane.
    if(!m.burn){m.burn={kind:'burn',x0:Math.max(a,l0),x1:Math.min(b,l1),born:f,until:f+q.burn,owner:t};g.flameShots.push(m.burn);}
    m.burn.x0=Math.min(m.burn.x0,Math.max(a,l0));m.burn.x1=Math.max(m.burn.x1,Math.min(b,l1));m.burn.until=f+q.burn;
   }
   const inLane=jet.x1>l0&&jet.x1<l1;
   // The jet hits anywhere along its slant, not just where it lands.
   const along=clamp((p.y+80-jet.y0)/(jet.y1-jet.y0),0,1),jx=jet.x0+(jet.x1-jet.x0)*along;
   if(inLane&&m.touches<q.touches&&Math.abs(p.x-jx)<44&&f-(m.touchAt??-99)>12){
    if(flameBirdHitHero(g,t,q.touch,q.force,m.dir,'Hifuri','fire')){m.touches++;m.touchAt=f;}
   }
   m.endAt=f;return;
  }
  ai.state='recover';
  if(f-m.endAt>=q.recovery)finish(true);
  return;
 }
 if(m.id==='swoop'){
  const q=c.swoop,floor=Math.max(0,p.floorY??0);
  const near=Math.abs(p.x-t.x)<60;
  const y=age<q.dive+q.hold&&!near?floor+q.y:floor+c.hover[ai.index%2];
  ai.state=age<q.dive+q.hold?'swoop':'hover';
  t.y+=clamp(y-t.y,-6,c.climb);
  t.face=Math.sign(p.x-t.x)||t.face;
  if(age>=q.dive+q.hold+q.climb||near&&age>q.dive){ai.move=null;ai.state='hover';}
  return;
 }
}
// Wings, feathers and floor fire keep flying after their bird dies.
function updateFlameShots(g){
 if(!g.flameShots?.length)return;
 const p=g.p,f=g.frame,left=g.room*W-160,right=g.room*W+W+160;
 for(const q of g.flameShots){
  if(q.kind==='burn'){
   if(f>=q.until){q.dead=true;continue;}
   if(heightAboveFloor(p)<8&&(p.floorY??0)<=0&&p.x>q.x0-18&&p.x<q.x1+18&&f-(g.flameBurnHitAt??-99)>=FLAME_BIRD.hifuri.burnGap){
    const q2=FLAME_BIRD.hifuri;
    if(flameBirdHitHero(g,q.owner,q2.burnDamage,q2.burnForce,Math.sign(p.x-(q.x0+q.x1)/2)||1,'Hifuri Embers','fire'))g.flameBurnHitAt=f;
    else g.flameBurnHitAt=f;
   }
   continue;
  }
  // Ground streaks are stationary timed effects, not moving projectiles.
  // Integrating their intentionally absent velocity corrupts x/y with NaN.
  if(q.kind==='streak'){if(f>=q.until)q.dead=true;continue;}
  q.x+=q.vx*DT;q.y+=q.vy*DT;
  if(q.x<left||q.x>right||q.y<-60||q.y>H){q.dead=true;continue;}
  if(q.kind==='feather'&&q.y<=0){q.ang=Math.atan2(-q.vy,q.vx);q.y=0;q.vx=q.vy=0;q.kind='stuck';q.until=f+40;continue;}
  if(q.kind==='stuck'){if(f>=q.until)q.dead=true;continue;}
  if(q.kind==='wing'&&q.y<=8&&!q.streak){q.streak=true;g.flameShots.push({kind:'streak',x:q.x,born:f,until:f+20});}
  if(q.hit)continue;
  const half=q.kind==='wing'?q.height/2:8,reach=q.kind==='wing'?34:14;
  if(Math.abs(q.x-p.x)<reach&&q.y+half>p.y&&q.y-half<p.y+REINA_STANDING_HEIGHT*.95){
   q.hit=true;
   const name=q.kind==='wing'?(q.charged?'Hiyoku (charged)':'Hiyoku'):'Haneya';
   if(flameBirdHitHero(g,q.owner,q.damage,q.force,Math.sign(q.vx)||1,name,q.kind==='wing'?'fire':'normal')&&q.kind==='feather')q.dead=true;
   if(q.kind==='wing'&&!q.charged)q.dead=true;
  }
 }
 g.flameShots=g.flameShots.filter(q=>!q.dead);
}

// The wing cel recoloured as pure flame, cached per size and redrawn every
// 3 frames so the fire churns as the wing flies.
const fireWingCache=new Map();
function fireWingImage(wing,length,height,frame){
 if(!wing||typeof document==='undefined')return null;
 const tick=Math.floor(frame/3)%4,key=length+':'+height+':'+tick;
 let cv=fireWingCache.get(key);
 if(cv)return cv;
 const w=Math.round(length),h=Math.round(wing.height*length/wing.width),pad=Math.round(w*.18);
 // Silhouette filled with flame: white-hot at the leading edge, red at the tips.
 const body=document.createElement('canvas');body.width=w;body.height=h;
 const b=body.getContext('2d');
 b.drawImage(wing,0,0,w,h);b.globalCompositeOperation='source-in';
 const grad=b.createLinearGradient(w*.95,h*.05,w*.05,h*.95);
 grad.addColorStop(0,'#fffbe0');grad.addColorStop(.28,'#ffd84e');grad.addColorStop(.6,'#ff8a1c');grad.addColorStop(1,'#e03a0c');
 b.fillStyle=grad;b.fillRect(0,0,w,h);
 // A faint trace of the feather lines, so it still reads as a wing of fire.
 b.globalCompositeOperation='multiply';b.globalAlpha=.32;
 b.filter='grayscale(1) brightness(1.7) contrast(1.6)';b.drawImage(wing,0,0,w,h);b.filter='none';b.globalAlpha=1;
 cv=document.createElement('canvas');cv.width=w+pad*2;cv.height=h+pad*2;
 const c=cv.getContext('2d');
 // Flame fringe: soft copies licking upward and back, cycling every few frames.
 for(let i=3;i>=1;i--){
  c.save();c.globalAlpha=.32/i+.06;c.filter=`blur(${2+i*1.5}px)`;
  c.drawImage(body,pad-i*3-(tick%2)*2,pad-i*4-((tick>>1)%2)*2);c.restore();
 }
 c.drawImage(body,pad,pad);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){
  const px=pad+((i*53+tick*23)%w),py=pad+((i*37+tick*31)%h),r=3+((i*7+tick*3)%6);
  const s=c.createRadialGradient(px,py,0,px,py,r);
  s.addColorStop(0,'rgba(255,245,200,.55)');s.addColorStop(1,'rgba(255,200,80,0)');
  c.fillStyle=s;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
 }
 cv.pad=pad;
 fireWingCache.set(key,cv);
 return cv;
}
// The bird cel split into far wing, body and near wing so the wings can beat
// about the shoulders. Points are in the 470-wide flame-bird.webp.
const FLAME_BIRD_RIG=(()=>{
 const k=470/1347,at=([x,y])=>[(x-146)*k,(y-11)*k];
 return {
  near:{pivot:at([650,520]),poly:[[600,480],[560,400],[620,250],[760,90],[1000,0],[1536,0],[1536,330],[1300,520],[1050,640],[860,660],[700,590]].map(at)},
  far:{pivot:at([540,420]),poly:[[190,40],[600,20],[640,180],[600,330],[560,420],[470,430],[400,392],[300,384],[220,330],[180,200]].map(at)},
  keep:52*k*3.2
 };
})();
const flameBirdLayers=new WeakMap();
function flameBirdRig(image){
 if(typeof document==='undefined')return null;
 let rig=flameBirdLayers.get(image);
 if(rig)return rig;
 const make=()=>{const cv=document.createElement('canvas');cv.width=image.width;cv.height=image.height;return cv;};
 const path=(c,poly)=>{c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
 const R=FLAME_BIRD_RIG,layer=(part,minus)=>{
  const cv=make(),c=cv.getContext('2d');
  c.drawImage(image,0,0);c.globalCompositeOperation='destination-in';c.filter='blur(1.5px)';
  path(c,part.poly);c.fill();c.filter='none';
  if(minus){c.globalCompositeOperation='destination-out';path(c,minus.poly);c.fill();}
  return cv;
 };
 const near=layer(R.near),far=layer(R.far,R.near);
 // Body: everything but the wings, keeping the wing roots around each
 // shoulder so no gap opens when the wings swing.
 const body=make(),b=body.getContext('2d');
 b.drawImage(image,0,0);b.globalCompositeOperation='destination-out';b.filter='blur(1.5px)';
 for(const part of [R.near,R.far]){
  b.save();path(b,part.poly);b.clip();
  b.beginPath();b.rect(0,0,image.width,image.height);b.arc(part.pivot[0],part.pivot[1],R.keep,0,Math.PI*2,true);b.fill('evenodd');
  b.restore();
 }
 b.filter='none';
 rig={near,far,body};flameBirdLayers.set(image,rig);return rig;
}
// Wing angles (radians, art facing left; positive swings the wing down) and
// body pitch for each state. Hovering copies a kestrel: body pitched head-up,
// fast deep beats, the body lifting a touch on each downstroke.
function flameBirdPose(ai,f,t){
 const m=ai.move,age=m?f-m.start:0;
 const beat=(period,phase=0)=>Math.sin((f+ai.index*5)*2*Math.PI/period+phase);
 switch(ai.state){
  case 'tell':{
   const u=clamp(age/(m?.charged?FLAME_BIRD.charged.tell:m?.id==='hifuri'?FLAME_BIRD.hifuri.climb:FLAME_BIRD.hiyoku.tell),0,1);
   return {near:-.25-.35*u,far:-.15-.3*u,pitch:.2+.1*u,bob:0};
  }
  case 'flap':case 'shoot':{
   const u=clamp(age-(m?.charged?FLAME_BIRD.charged.tell:FLAME_BIRD.hiyoku.tell),0,8)/8;
   const k=ai.state==='shoot'?.5+.5*beat(10):u;
   return {near:-.5+1.3*k,far:-.4+1.1*k,pitch:.12,bob:-3*k};
  }
  case 'pass':return {near:.15+.35*beat(20),far:.1+.3*beat(20,-.3),pitch:-.05,bob:2*beat(20,Math.PI/2)};
  case 'swoop':return {near:.05+.12*beat(24),far:.05+.1*beat(24),pitch:.02,bob:0};
  case 'hit':return {near:.6,far:.5,pitch:-.25,bob:0};
  case 'frozen':case 'downed':return {near:.75,far:.6,pitch:-.45,bob:0};
  default:{
   const w=beat(14),s=beat(14,-.35);
   return {near:.12+.58*w,far:.1+.45*s,pitch:.3,bob:-3*Math.cos((f+ai.index*5)*2*Math.PI/14)};
  }
 }
}
function paintFlameBird(c,g,t,offset){
 const ai=t.flameBird,f=g.frame,image=art.flameBird?.idle?.image;
 const x=t.x-offset,cy=FLOOR-t.y-FLAME_BIRD.height/2;
 const dead=!t.hp,deathAge=dead?f-(ai.death??f):0;
 if(dead&&ai.landed!==undefined&&f-ai.landed>70)return;
 const fade=dead&&ai.landed!==undefined?Math.max(0,1-(f-ai.landed)/70):1;
 const grounded=ai.state==='frozen'||ai.state==='downed',atlas=flameBirdAtlasFrame(g,t);
 const altitude=Math.max(0,t.y-(t.floorY??0));
 ellipse(c,x,FLOOR-(t.floorY??0)+4,Math.max(26,64-altitude*.18),5,`rgba(30,20,15,${.35*fade})`);
 const s=FLAME_BIRD.sprite,scale=image?s.width/image.width:1;
 const pose=flameBirdPose(ai,f,t);
 let tilt=pose.pitch;
 if(ai.state==='hit')tilt=pose.pitch*Math.sin(Math.PI*clamp((t.stagger-f)/FLAME_BIRD.flinch,0,1));
 if(dead)tilt=deathAge*.18;
 c.save();
 c.globalAlpha*=fade;
 c.translate(x,atlas?flameBirdAnchorY(t,atlas):(grounded?FLOOR-t.y-26:cy)+pose.bob);
 c.scale(atlas?t.face:t.face>0?-1:1,1);if(!atlas)c.rotate(tilt);
 // Wing glow while winding up Hiyoku, brighter for the charged wing.
 const m=ai.move;
 if(ai.state==='tell'&&m){
  const q=m.charged?FLAME_BIRD.charged:m.id==='hifuri'?FLAME_BIRD.hifuri:m.id==='haneya'?FLAME_BIRD.haneya:FLAME_BIRD.hiyoku;
  const u=clamp((f-m.start)/(m.id==='hifuri'?FLAME_BIRD.hifuri.climb:q.tell),0,1);
  const glowX=atlas?-20:20,glow=c.createRadialGradient(glowX,-20,4,glowX,-20,90+40*u);
  const col=m.id==='haneya'?'255,250,230':'255,150,40';
  glow.addColorStop(0,`rgba(${col},${.55*u+(m.charged?.25:0)})`);glow.addColorStop(1,`rgba(${col},0)`);
  c.fillStyle=glow;c.beginPath();c.arc(glowX,-20,130,0,Math.PI*2);c.fill();
 }
 if(atlas){
  const {manifest:m,spec:v,image:im,index}=atlas,[w,h]=m.cell,k=m.scale;
  if(ai.iced)c.filter='saturate(.25) hue-rotate(170deg) brightness(1.35)';
  else if(t.flash>f||ai.state==='hit')c.filter='brightness(1.6)';
  c.drawImage(im,index%v.cols*w,Math.floor(index/v.cols)*h,w,h,-m.centerX*k,-m.baseline*k,w*k,h*k);
  c.filter='none';
 }else if(image){
  if(ai.iced)c.filter='saturate(.25) hue-rotate(170deg) brightness(1.35)';
  else if(t.flash>f||ai.state==='hit')c.filter='brightness(1.6)';
  const rig=flameBirdRig(image);
  c.save();c.scale(scale,scale);c.translate(-s.pivot[0],-s.pivot[1]);
  if(rig){
   const swing=(layer,part,a)=>{c.save();c.translate(...part.pivot);c.rotate(a);c.translate(-part.pivot[0],-part.pivot[1]);c.drawImage(layer,0,0);c.restore();};
   swing(rig.far,FLAME_BIRD_RIG.far,dead?0:pose.far);
   c.drawImage(rig.body,0,0);
   swing(rig.near,FLAME_BIRD_RIG.near,dead?0:pose.near);
  }else c.drawImage(image,0,0);
  c.restore();
  c.filter='none';
 }else{
  c.fillStyle='#e0561d';c.beginPath();c.ellipse(0,0,60,26,0,0,Math.PI*2);c.fill();
 }
 if(ai.iced){
  c.strokeStyle='rgba(220,245,255,.85)';c.lineWidth=2;
  for(let i=0;i<5;i++){c.beginPath();c.moveTo(-40+i*22,-30);c.lineTo(-30+i*22,10);c.stroke();}
 }
 c.restore();
 if(dead&&ai.landed===undefined)for(let i=0;i<5;i++){
  const a=deathAge*.3+i*1.3,r=20+i*9;
  ellipse(c,x+Math.cos(a)*r,cy+Math.sin(a)*r*.6,2.4,2.4,`rgba(255,${150+i*15},60,${.8-i*.12})`);
 }
}
function paintFlameShots(c,g,offset){
 const f=g.frame,wing=art.flameBird?.wing?.image;
 c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;c.filter='none';
 // Hifuri telegraph: a red line along the fire lane while the bird climbs.
 for(const t of flameBirds(g)){
  const m=t.flameBird.move;
  if(m?.id!=='hifuri'||f-m.start>=FLAME_BIRD.hifuri.climb)continue;
  const half=FLAME_BIRD.hifuri.lane/2,u=(f-m.start)/FLAME_BIRD.hifuri.climb;
  c.save();c.globalAlpha=.35+.45*Math.abs(Math.sin(u*Math.PI*3));
  c.fillStyle='#ff3b1f';c.fillRect(m.laneX-half-offset,FLOOR-3,half*2,6);c.restore();
 }
 for(const q of g.flameShots??[]){
  if(q.kind==='burn'){
   // Painted ground fire: a spreading trail while the bird passes, steady
   // flames, then cooling embers for the last quarter.
   const total=FLAME_BIRD.hifuri.burn,left=q.until-f,age=f-q.born,w=q.x1-q.x0;
   const spread=art.flameBird?.groundSpread?.image,burn=art.flameBird?.groundBurn?.image,embers=art.flameBird?.groundEmbers?.image;
   const strip=(img,alpha,h,flip,shift)=>{
    if(!img||alpha<=0||w<4)return;
    const scale=h/img.height,srcW=Math.min(img.width,w/scale),sx=Math.max(0,Math.min(img.width-srcW,shift%(img.width-srcW+1)));
    c.save();c.globalAlpha=alpha;
    if(flip){c.translate(q.x1-offset,0);c.scale(-1,1);c.drawImage(img,sx,0,srcW,img.height,0,FLOOR+6-h,w,h);}
    else c.drawImage(img,sx,0,srcW,img.height,q.x0-offset,FLOOR+6-h,w,h);
    c.restore();
   };
   const cool=clamp(1-left/(total*.25),0,1),grow=clamp(age/8,0,1);
   const dir=q.owner?.flameBird?.move?.dir??1;
   if(age<14)strip(spread,(1-age/14)*.95,58,dir<0,0);
   // Two crops of the flame strip cross-fade so the fire flickers in place.
   const flick=.5+.5*Math.sin(f*.35);
   strip(burn,grow*(1-cool)*(.55+.45*flick),54,false,40);
   strip(burn,grow*(1-cool)*(.55+.45*(1-flick)),58,true,260);
   strip(embers,cool,38,false,0);
   continue;
  }
  if(q.kind==='streak'){
   const u=(q.until-f)/20;ellipse(c,q.x-offset,FLOOR-2,40,4,`rgba(255,140,40,${.6*u})`);continue;
  }
  const x=q.x-offset,y=FLOOR-q.y;
  if(q.kind==='wing'){
   // A wing made only of fire: the wing silhouette filled with flame colours,
   // hottest along the leading edge, with flame tongues licking off every
   // feather tip and a heat glow around it. No feathers or bird colours.
   const ang=Math.atan2(-q.vy,q.vx);
   c.save();c.translate(x,y);c.rotate(ang);if(q.vx<0)c.scale(1,-1);
   const fx=FLAME_BIRD_ATLAS.manifest?.projectiles?.wing,fxImage=FLAME_BIRD_ATLAS.images?.wing;
   const flame=fxImage?null:fireWingImage(wing,q.length,q.height,f);
   const glow=c.createRadialGradient(0,0,4,0,0,q.length*.62);
   glow.addColorStop(0,'rgba(255,150,40,.32)');glow.addColorStop(1,'rgba(255,80,10,0)');
   c.fillStyle=glow;c.beginPath();c.ellipse(-q.length*.1,0,q.length*.7,q.height*.62,0,0,Math.PI*2);c.fill();
   if(fx&&fxImage){
    const [w,h]=fx.cell,k=q.length/fx.referenceWidth,i=Math.floor((f-q.born)/2)%fx.frames;
    c.drawImage(fxImage,i%fx.cols*w,Math.floor(i/fx.cols)*h,w,h,-fx.pivot[0]*k,-fx.pivot[1]*k,w*k,h*k);
   }else if(flame)c.drawImage(flame,-(flame.width-2*flame.pad)*.7-flame.pad,-flame.height*.5);
   // Tongues of flame trailing off the feather tips.
   for(let i=0;i<9;i++){
    const u=((f*.11+i/9)%1),k=i/8,tx=-q.length*(.25+.55*u)+Math.sin(i*4.1+f*.4)*3,ty=(k-.5)*q.height*.8*(1-u*.4);
    const r=(5+7*(1-u))*(q.height/66);
    const fl=c.createRadialGradient(tx,ty,0,tx,ty,r);
    fl.addColorStop(0,`rgba(255,235,150,${.85*(1-u)})`);fl.addColorStop(.5,`rgba(255,120,25,${.6*(1-u)})`);fl.addColorStop(1,'rgba(220,40,10,0)');
    c.fillStyle=fl;c.beginPath();c.arc(tx,ty,r,0,Math.PI*2);c.fill();
   }
   c.restore();continue;
  }
  if(q.kind==='feather'||q.kind==='stuck'){
   const ang=q.kind==='stuck'?(q.ang??-1.2):Math.atan2(-q.vy,q.vx);
   const alpha=q.kind==='stuck'?Math.max(0,(q.until-f)/40):1;
   c.save();c.translate(x,y);c.rotate(ang);c.globalAlpha*=alpha;
   c.fillStyle='#b4421a';c.beginPath();c.ellipse(-8,0,16,3.6,0,0,Math.PI*2);c.fill();
   c.fillStyle='#f6a04a';c.beginPath();c.ellipse(-4,0,10,1.6,0,0,Math.PI*2);c.fill();
   c.strokeStyle='#fff6dc';c.lineWidth=1.2;c.beginPath();c.moveTo(6,0);c.lineTo(10,0);c.stroke();
   if(q.kind==='feather'){c.strokeStyle='rgba(255,240,210,.35)';c.lineWidth=2;c.beginPath();c.moveTo(-30,0);c.lineTo(-14,0);c.stroke();}
   c.restore();
  }
 }
 // Flamethrower from the beak: ignition, then the sustained stream, then the
 // cut-off as the pass ends, each a painted strip laid along the jet.
 for(const t of flameBirds(g)){
  const ai=t.flameBird,m=ai.move;
  if(m?.id!=='hifuri')continue;
  const passing=ai.state==='pass',ending=ai.state==='recover'&&f-(m.endAt??f)<14;
  if(!passing&&!ending)continue;
  const sinceStart=f-(m.passAt??f),key=ending?'cutoff':sinceStart<7?'ignite':'stream';
  const img=art.flameBird?.[key]?.image;if(!img)continue;
  const j=flameJet(t),x0=j.x0-offset,y0=FLOOR-j.y0,x1=j.x1-offset,y1=FLOOR+10;
  const len=Math.hypot(x1-x0,y1-y0)*1.12,ang=Math.atan2(y1-y0,x1-x0);
  const [nx,ny]=FLAME_BIRD.jetArt[key],scale=len/(img.width-nx);
  const flick=1+.06*Math.sin(f*.9)+.04*Math.sin(f*2.3);
  c.save();c.translate(x0,y0);c.rotate(ang);
  if(Math.cos(ang)<0)c.scale(1,-1);
  c.scale(scale,scale*flick);
  if(ending)c.globalAlpha=1-(f-(m.endAt??f))/14;
  c.drawImage(img,-nx,-ny);
  c.restore();
 }
 c.restore();
}
if(typeof module!=='undefined')module.exports={FLAME_BIRD};

// Reina catches fire from fire hits unless she is in Fire or Ice form (by chance: see
// reina-status.js). The burn ticks small damage, shows flames on her body, makes her
// pat at the flames now and then (cancelling her move), and goes out early if she
// rolls (dodge), steps into water, or switches to Fire or Ice form.
const REINA_BURN=Object.freeze({duration:180,interval:30,rate:.01,floor:.10});
function startReinaBurn(g){
 const p=g.p,form=g.currentGem();
 if(!p.hp||form==='fire'||form==='ice'||g.ruins?.protected>g.frame)return false;
 const fresh=!p.burning;
 p.burning={until:g.frame+REINA_BURN.duration,next:p.burning?.next??g.frame+REINA_BURN.interval,start:p.burning?.start??g.frame};
 if(fresh)g.log('Reina is burning');
 return true;
}
function stopReinaBurn(g,why){
 const p=g.p;if(!p.burning)return false;
 p.burning=null;
 if(why&&why!=='timer'&&why!=='defeat'){g.log(why);g.fx?.('dust',p.x,p.floorY??0,{life:16});}
 return true;
}
function updateReinaBurn(g){
 const p=g.p,b=p.burning,f=g.frame;
 if(!b)return;
 if(p.hp<=0){stopReinaBurn(g,'defeat');return;}
 const form=g.currentGem();
 if(form==='fire'||form==='ice'){stopReinaBurn(g,form==='ice'?'Ice smothered the flames':'Fire form shrugs off the flames');return;}
 if(p.move?.id==='dodge'){stopReinaBurn(g,'Rolled out the flames');return;}
 if(g.ruins?.marsh&&typeof marshWaterAt==='function'&&marshWaterAt(g,p.x)&&heightAboveFloor(p)<10){stopReinaBurn(g,'Water put out the flames');return;}
 if(f>=b.next){
  const floor=p.max*REINA_BURN.floor;
  if(!g.options.heroHP&&p.hp>floor)p.hp=Math.max(floor,Math.round((p.hp-p.max*REINA_BURN.rate)*100)/100);
  b.next+=REINA_BURN.interval;
  if(typeof reinaBurnPat==='function')reinaBurnPat(g);
 }
 if(f>=b.until)stopReinaBurn(g,'timer');
}
// A patch of the ground-fire strip with soft rounded edges, so each flame
// patch on Reina reads as a tongue of fire rather than a cut-out rectangle.
const REINA_BURN_TONGUE={w:150};
let reinaBurnLayer=null;
function reinaBurnTongue(img,sx){
 if(typeof document==='undefined')return null;
 const w=REINA_BURN_TONGUE.w,h=img.height;
 if(!reinaBurnLayer){
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;
  const m=mask.getContext('2d');m.translate(w/2,h);m.scale(w/2,h);
  const grad=m.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'#fff');grad.addColorStop(.55,'#fff');grad.addColorStop(.82,'rgba(255,255,255,.45)');grad.addColorStop(1,'rgba(255,255,255,0)');
  m.fillStyle=grad;m.fillRect(-1,-1,2,1);
  // Soften the base too, so patches higher on her body don't show a floor line.
  m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='destination-out';
  const base=m.createLinearGradient(0,h,0,h*.55);base.addColorStop(0,'rgba(0,0,0,1)');base.addColorStop(1,'rgba(0,0,0,0)');
  m.fillStyle=base;m.fillRect(0,h*.55,w,h*.45);
  const layer=document.createElement('canvas');layer.width=w;layer.height=h;
  reinaBurnLayer={mask,layer};
 }
 const {mask,layer}=reinaBurnLayer,t=layer.getContext('2d');
 t.globalCompositeOperation='copy';t.drawImage(img,sx,0,w,h,0,0,w,h);
 t.globalCompositeOperation='destination-in';t.drawImage(mask,0,0);
 t.globalCompositeOperation='source-over';
 return layer;
}
// Flames from the ground-fire art licking up her legs, waist and shoulder,
// with embers and a little smoke. Drawn over her sprite.
function paintReinaBurn(c,g,offset){
 const p=g.p,b=p.burning;if(!b)return;
 const img=art.flameBird?.groundBurn?.image;if(!img)return;
 const f=g.frame,left=b.until-f,fade=clamp(left/30,0,1)*clamp((f-b.start)/6,0,1);
 const x=p.x-offset,base=FLOOR-p.y;
 const spots=[[-12,6,52,46],[14,10,48,42],[-6,58,58,50],[10,98,46,40],[-4,128,34,30]];
 c.save();
 spots.forEach(([dx,up,w,h],i)=>{
  const flick=.5+.5*Math.sin(f*.37+i*1.9),sx=(i*271+Math.floor(f/4)%3*90)%(img.width-REINA_BURN_TONGUE.w);
  const tongue=reinaBurnTongue(img,sx),hh=h*(1+.15*flick);
  c.globalAlpha=fade*(.72+.28*flick);
  if(tongue){
   c.drawImage(tongue,x+dx*p.face-w/2,base-up-hh,w,hh);
   c.globalCompositeOperation='lighter';c.globalAlpha=fade*.32*flick;
   c.drawImage(tongue,x+dx*p.face-w/2,base-up-hh,w,hh);c.globalCompositeOperation='source-over';
  }
  else c.drawImage(img,sx,0,REINA_BURN_TONGUE.w,img.height,x+dx*p.face-w/2,base-up-hh,w,hh);
 });
 c.globalAlpha=fade;
 for(let i=0;i<6;i++){
  const u=((f*.025+i/6)%1),ex=x+Math.sin(i*2.7+f*.05)*18,ey=base-30-u*130;
  ellipse(c,ex,ey,1.8,1.8,`rgba(255,${170+i*12},70,${.85*(1-u)})`);
 }
 for(let i=0;i<3;i++){
  const u=((f*.012+i/3)%1);
  c.fillStyle=`rgba(70,55,50,${.18*(1-u)*fade})`;c.beginPath();c.arc(x+Math.sin(i*3+f*.03)*10,base-140-u*60,8+u*14,0,Math.PI*2);c.fill();
 }
 c.restore();
 // Label sits above the sap label if both apply.
 const lift=p.ringoStuck?24:0;
 bar(c,x-26,base-REINA_STANDING_HEIGHT-30-lift,52,clamp(left/REINA_BURN.duration,0,1),'#ff7a1a');
 text(c,'BURNING',x,base-REINA_STANDING_HEIGHT-39-lift,11,'#ffd9a8','center',true);
}
