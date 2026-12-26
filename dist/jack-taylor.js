// Rear Loading Yard. Jack directs the drone from his wrist; it follows automatically.
// All times are simulation frames, not wall clock time.
const JACK_TAYLOR=Object.freeze({
 hp:900,droneHP:60,phase2:.65,phase3:.30,height:178,droneWidth:150,
 intro:360,phaseBeat:40,turn:30,shieldHeat:8,downHeat:4,cool:90,overheat:180,
 droneDown:360,throwStagger:150,mercy:20,guardGap:30,gaps:[[120,150],[90,120],[90,120]],
 healRate:9,healInterval:5,healLimit:270,healCooldown:900,healInterrupted:480,
 empCooldown:600,empFormAge:480,empLock:300,missileLife:240,missileTurn:Math.PI/60,missileCatch:10,missileReturnRange:350,missileTrail:9,
 overdriveDown:480,kneel:90,escape:120,escapeGrab:20,escapeLift:40,escapeRise:490,escapeTravel:110,comboReach:110,rushReach:145,comboStep:2.5,
 laserHalfWidth:47,laserHalfHeight:65,laserLock:48,laserVolley:30,missileShotGap:10,
 dockJump:42,dockWindup:7,dockLand:7,droneCeiling:250,droneEdge:92,
 attacks:{
  flame:{tell:36,active:120,recover:42,color:'#ff9a37',damage:3,drone:true},
  missiles:{tell:34,active:18,recover:42,color:'#ff5351',damage:10,drone:true},
  lasers:{tell:32,active:78,recover:42,color:'#6ef4ff',damage:16,drone:true},
  heal:{tell:30,active:150,recover:30,color:'#94ff9c',drone:true},
  combo:{tell:18,active:18,recover:40,damage:[6,6,10],sheet:'baton-combo'},
  rush:{tell:22,active:14,recover:44,damage:12,sheet:'baton-rush'},
  taser:{tell:30,active:180,recover:30,color:'#ffdf52',damage:8,sheet:'taser',release:5,arm:15,halfWidth:110},
  counter:{tell:8,active:6,recover:34,color:'#ff514d',damage:8,sheet:'wrist-laser',shot:1,range:360,beamRadius:3,heroHalfWidth:24,heroHeight:164},
  emp:{unblockable:true,tell:40,active:12,recover:40,color:'#ffffff',damage:4,range:400,height:62},
  overdrive:{tell:50,active:234,recover:42,color:'#69faff',damage:16,drone:true},
  reinforce:{tell:40,active:1,recover:30,color:'#609dff'}
 }
});
const JACK_KEYS=['idle','walk','wrist','baton-combo','baton-rush','taser','wrist-laser','block','shield-break','heal','hurt','knockdown','jump','kneel','escape'];
const JACK_DRONE_KEYS=['hover','fire','flame','heal','down','carry'];
const jackArt=(folder,keys)=>Object.fromEntries(keys.map(k=>[k,{src:'assets/'+folder+'/'+k+'.png'}]));
const JACK_TAYLOR_ART=jackArt('jack-taylor',JACK_KEYS),JACK_DRONE_ART=jackArt('jack-drone',JACK_DRONE_KEYS);
const JACK_MANIFESTS={};
async function loadJackManifests(){
 await Promise.all([['jackTaylor','jack-taylor'],['jackDrone','jack-drone']].map(async ([k,folder])=>{
  JACK_MANIFESTS[k]=await fetch('assets/'+folder+'/manifest.json').then(r=>{if(!r.ok)throw Error('Missing '+folder+' manifest');return r.json();});
 }));
}
const jackClamp=x=>clamp(x,W+48,W*2-48);
const jackDroneClamp=x=>clamp(x,W+JACK_TAYLOR.droneEdge,W*2-JACK_TAYLOR.droneEdge);
const jackDock=x=>ruinsLocal(x)>=850&&ruinsLocal(x)<=1030?90:0;
// The ordinary Clockwork AI assumes a flat arena. Only Jack's reinforcement
// uses this one-way dock: walk off, fall naturally, and land on descending contact.
function jackGuardSupport(guard,nextY=Infinity){
 if(!guard.jackReinforcement)return;
 const dock=jackDock(guard.x);
 if(!dock||guard.y<dock)guard.floorY=0;
 else if(guard.floorY===dock||guard.y>=dock&&nextY<=dock)guard.floorY=dock;
}
function jackGuardSawDrop(q){
 if(!q.owner?.jackReinforcement)return;
 const surface=jackDock(q.x)+16;
 if(q.y<=surface){q.jackFallSpeed=0;return;}
 q.jackFallSpeed=(q.jackFallSpeed??0)+GRAVITY*DT*DT;
 q.y=Math.max(surface,q.y-q.jackFallSpeed);
 if(q.y===surface)q.jackFallSpeed=0;
}
const jackDroneUp=(g,e)=>e.jack.drone.hp>0&&g.frame>=e.jack.drone.jackDrone.downUntil;
const jackPhaseFor=e=>e.hp<=e.max*JACK_TAYLOR.phase3?3:e.hp<=e.max*JACK_TAYLOR.phase2?2:1;
function makeJackTaylor(g,x){
 const e={...freshActor(x+105,JACK_TAYLOR.hp,-1),kind:'dwarf',boss:true,freezeTier:'boss',floorY:0,hasAxe:false,metalArmor:false,slideWeight:'heavy'};
 const d={...freshActor(x+80,JACK_TAYLOR.droneHP,-1),kind:'dwarf',boss:true,freezeTier:'boss',y:170,floorY:0,flightHeight:170,metalArmor:false,hasAxe:false,slideWeight:'heavy',jackDrone:{owner:e,downUntil:0,downAt:-Infinity}};
 e.jack={drone:d,phase:1,introX:x,introAt:g.frame,introUntil:g.frame+JACK_TAYLOR.intro,next:g.frame+JACK_TAYLOR.intro+45,heat:0,heatAt:-Infinity,hits:[],blockedAt:-Infinity,overheatUntil:0,staggerUntil:0,turnUntil:0,phaseUntil:0,healReady:0,empReady:0,attacks:[],missiles:[],effects:[],droneHistory:[],hurtCount:0,healAmount:0,escaped:false};
 return e;
}
function jackEncounter(g){return g.ruins?.areaInfo?.jackBoss&&g.d?.jack?g.d:null;}
function jackShieldUp(g,e){
 const s=e.jack,f=g.frame;
 return e.hp>0&&f>=s.introUntil&&f>=s.overheatUntil&&f>=s.staggerUntil&&!s.jump&&(!s.attacks.length||s.phaseUntil>f);
}
function jackHeatLimit(g,e){return jackDroneUp(g,e)?JACK_TAYLOR.shieldHeat:JACK_TAYLOR.downHeat;}
function jackGap(g,e){
 const [a,b]=JACK_TAYLOR.gaps[e.jack.phase-1];
 return a+Math.floor(Math.random()*(b-a+1))+(g.p.hp<25?JACK_TAYLOR.mercy:0)+(g.extraGuards.some(o=>o.hp>0)?JACK_TAYLOR.guardGap:0);
}
function jackEffect(g,e,id,x,y,life,color){e.jack.effects.push({id,x,y,at:g.frame,life,color});}
function jackNote(g,e,name,amount){g.log(name,amount===undefined?undefined:{who:'jack-taylor',move:name,amount});}
// The wrist launchers use form-specific names and collision handlers, not
// necessarily the word "arrow". Keep healing immunity and directional shield
// checks identical for every launcher, including the Magnetic and Earth ones.
function jackArrow(move,source){
 return /arrow|fletch/i.test(move)||/^(Kazaya|Raishi|Jishin|Michibiki|Tsubute|Ganshi)$/i.test(move)||
  ['stormArrow','iceArrow','jishin','michibiki','tsubute','ganshi'].includes(source?.style)||
  source?.iceArrows||source?.arrow||source?.magLauncher||source?.earthArrow||source?.def?.shot;
}
function jackFinishHeal(g,e,m,full){
 if(m.doneHeal)return;
 m.doneHeal=true;e.jack.healReady=g.frame+(full?JACK_TAYLOR.healCooldown:JACK_TAYLOR.healInterrupted);
 if(m.stage==='active')jackEffect(g,e,'healFade',e.x,e.y,14,'#aaffcf');
}
function jackInterrupt(g,e){
 const s=e.jack;
 for(const m of s.attacks)if(m.id==='heal')jackFinishHeal(g,e,m,false);
 s.attacks=[];s.next=g.frame+jackGap(g,e);
}
function jackBreak(g,e,duration,overheat=false){
 const s=e.jack,f=g.frame;jackInterrupt(g,e);
 s.heat=0;s.hits=[];s.breakAt=f;
 if(overheat)s.overheatUntil=f+duration;else s.staggerUntil=f+duration;
 s.next=Math.max(s.next,f+duration);jackEffect(g,e,'spark',e.x+e.face*46,e.y+102,32,'#ffc36a');
 g.sound?.('guardJam');
}
function jackDownDrone(g,e,duration=JACK_TAYLOR.droneDown){
 const s=e.jack,d=s.drone,f=g.frame;
 d.hp=0;d.jackDrone.downAt=f;d.jackDrone.downUntil=f+duration;d.jackDrone.fromY=d.y;d.jackDrone.ground=jackDock(d.x);
 for(const m of s.attacks.filter(m=>JACK_TAYLOR.attacks[m.id].drone&&m.stage!=='recover')){
  if(m.id==='heal')jackFinishHeal(g,e,m,false);
  s.attacks=s.attacks.filter(o=>o!==m);
 }
 if(!s.attacks.length)s.next=f+jackGap(g,e);
 if(s.heat>=jackHeatLimit(g,e))jackBreak(g,e,JACK_TAYLOR.overheat,true);
 g.sound?.('guardJam');jackNote(g,e,'Drone disabled');
}
function jackDamage(g,target,raw,force,dir,move,launch,element,source){
 const e=target.jack?target:target.jackDrone.owner,s=e.jack,f=g.frame,p=g.p;
 if(!e.hp||f<s.introUntil||raw<=0||s.escaped)return false;
 if(target.jackDrone){
  if(!jackDroneUp(g,e))return false;
  if(element&&element!=='normal'||source?.form&&source.form!=='normal'){
   jackEffect(g,e,'shell',target.x,target.y+43,22,'#b9eeff');g.sound?.('statueClang');return false;
  }
  if(!g.options.trollHP)target.hp=Math.max(0,target.hp-raw);
  target.flash=f+8;jackEffect(g,e,'spark',target.x,target.y+44,16,'#ffc66b');
  if(!target.hp)jackDownDrone(g,e);return true;
 }
 const healing=s.attacks.find(m=>m.id==='heal'&&m.stage==='active');
 if(healing&&jackArrow(move,source)){
  jackEffect(g,e,'shell',e.x,e.y+90,15,'#a4ffd2');return false;
 }
 // Incoming direction is the source side for projectiles, Reina's side for melee.
 const side=(jackArrow(move,source)||source?.style&&Number.isFinite(source.x))&&Number.isFinite(dir)&&dir!==0?-Math.sign(dir):Math.sign(p.x-e.x)||-Math.sign(dir);
 if(s.phaseUntil>f){jackEffect(g,e,'shield',e.x+e.face*46,e.y+91,18,'#ffbd53');return false;}
 if(jackShieldUp(g,e)&&side===e.face){
  s.blockedAt=s.heatAt=f;s.heat++;s.hits=s.hits.filter(at=>f-at<=60);s.hits.push(f);
  jackEffect(g,e,'shield',e.x+e.face*46,e.y+91,24,'#ffbd53');
  p.recoil=(p.x<e.x?-1:1)*90;g.sound?.('statueClang');
  if(s.heat>=jackHeatLimit(g,e))jackBreak(g,e,JACK_TAYLOR.overheat,true);
  return false;
 }
 if(healing){jackFinishHeal(g,e,healing,false);healing.stage='recover';healing.at=f;}
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-raw)*100)/100);
 e.flash=f+8;s.hurtAt=f;s.hurtCount++;jackNote(g,e,move||'Jack hit',raw);
 g.fx?.('dust',e.x,e.y+89,{life:14});g.sound?.('statueClang');
 if(!e.hp)jackDefeat(g,e);
 else if((force>=500||launch>=150)&&f>=(s.knockReady??0)){
  jackInterrupt(g,e);s.knockAt=f;s.knockReady=f+180;s.staggerUntil=Math.max(s.staggerUntil,f+48);
 }
 return true;
}
function jackDefeat(g,e){
 const s=e.jack;jackInterrupt(g,e);s.defeatAt=g.frame;s.missiles=[];s.effects=[];s.jump=null;s.dockFall=false;s.heat=0;s.phaseUntil=s.overheatUntil=s.staggerUntil=0;
 const d=s.drone;
 if(!d.hp){
  // Preserve the wreck's rendered pivot before lifting it for evacuation.
  const [key,n]=jackDronePose(g,d);
  d.y=FLOOR-jackDroneDrawY(g,d,key,n)-44;d.jackDrone.riseAt=g.frame;
 }
 d.hp=d.max;d.jackDrone.downUntil=0;
 // A finishing hit during a dock leap must land before the 90-frame kneel.
 // Keep the entire arena locked while he falls, kneels and escapes.
 const ground=e.y>=90&&jackDock(e.x)===90?90:0;
 e.floorY=ground;
 if(e.y>ground){
  const duration=Math.ceil((e.y-ground)/10);
  s.defeatLanding={at:g.frame,from:e.y,ground,duration};s.defeatAt+=duration;
 }
 for(const guard of g.extraGuards){guard.hp=0;guard.move=null;guard.ruinsHidden=true;}
 // The guard's already-fired saws and lasers must not survive the victory.
 g.projectiles=g.projectiles.filter(q=>!q.hostile||!q.owner?.jackReinforcement);
 g.sound?.('guardJam');
}
function jackBegin(g,e,id){
 const s=e.jack,c=JACK_TAYLOR.attacks[id];
 if(!e.hp||!c||c.drone&&(!jackDroneUp(g,e)||s.attacks.some(m=>JACK_TAYLOR.attacks[m.id].drone)))return null;
 if(id==='heal'&&(e.hp>=e.max/2||g.frame<s.healReady))return null;
 if(id==='overdrive'&&(s.phase!==3||s.overdrive))return null;
 if(['taser','counter','emp','reinforce'].includes(id)&&s.phase<2)return null;
 if(id==='reinforce'&&s.guardCalled)return null;
 const m={id,unblockable:!!c.unblockable,stage:'tell',at:g.frame,started:g.frame,dir:e.face,spent:new Set(),damage:0};
 if(id==='flame'){const side=Math.sign(e.x-g.p.x)||-e.face;m.flameX=jackDroneClamp(g.p.x+side*200);m.flameY=g.p.y+82;m.flameDir=-side;}
 s.attacks.push(m);
 if(c.drone){s.droneHistory.push(id);s.droneHistory=s.droneHistory.slice(-2);}
 if(id==='overdrive')s.overdrive=true;
 if(id==='emp')s.empReady=g.frame+JACK_TAYLOR.empCooldown;
 if(id==='heal')s.healAmount=0;
 g.sound?.(c.color?'spiritCharge':'statueClang');jackNote(g,e,id);
 return m;
}
function jackPickDrone(g,e,choices){
 const s=e.jack,allowed=choices.filter(([id])=>!(s.droneHistory.length===2&&s.droneHistory.every(k=>k===id)));
 if(!allowed.length)return 'lasers';
 let r=Math.random()*allowed.reduce((n,[,w])=>n+w,0);
 return allowed.find(([,w])=>(r-=w)<0)?.[0]??allowed.at(-1)[0];
}
function jackChoose(g,e){
 const s=e.jack,p=g.p,f=g.frame,dist=Math.abs(p.x-e.x),up=jackDroneUp(g,e);
 s.hits=s.hits.filter(at=>f-at<=60);
 if(s.phase>=2&&s.hits.length>=4){s.hits=[];return 'counter';}
 if(s.phase>=2&&['storm','magnetic'].includes(g.currentGem())&&f-g.gem.begun>=JACK_TAYLOR.empFormAge&&f>=s.empReady&&dist<=JACK_TAYLOR.attacks.emp.range)return 'emp';
 if(up&&e.hp<e.max/2&&f>=s.healReady&&((dist>380&&Math.random()<.6)||(p.down>f&&onFloor(p)&&Math.random()<.4)))return 'heal';
 if(up&&s.phase===3&&!s.overdrive&&dist>200)return 'overdrive';
 if(!up)return dist<150?'combo':dist<=400?'rush':null;
 if(dist<150)return Math.random()<.70?'combo':jackPickDrone(g,e,[['flame',1],['missiles',1],['lasers',1]]);
 if(dist<=400)return jackPickDrone(g,e,[['rush',35],['flame',25],['lasers',25],...(s.phase>=2?[['taser',15]]:[])]);
 return jackPickDrone(g,e,[['missiles',40],['lasers',35],[null,25]]);
}
function jackDronePart(g,d,key,part){
 const m=JACK_MANIFESTS.jackDrone,[pose,i]=jackDronePose(g,d);
 const a=pose===key?m?.moves[pose]?.registration?.[Math.floor(i)]?.attachmentPoints?.[part]:null;
 const scale=JACK_TAYLOR.droneWidth/195;
 return a?{x:d.x+(a[0]-m.centerX)*scale*d.face,y:d.y+44-(a[1]-m.baseline)*scale}:{x:d.x+d.face*32,y:d.y+10};
}
function jackLaunchMissile(g,e,m){
 const d=e.jack.drone,p=g.p,o=jackDronePart(g,d,'fire','muzzle'),a=Math.atan2(p.y+75-o.y,p.x-o.x);
 e.jack.missiles.push({...o,a,born:g.frame,until:g.frame+JACK_TAYLOR.missileLife,returned:false,trail:[]});
 g.sound?.('spiritImpact');
}
function jackCaptureHand(g,h){
 const p=g.p,pose=HANPATSU_ART.hanpatsuRepel,scale=pose.scale*REINA_SCALE,[x,y]=pose.hanpatsuHand;
 return {x:p.x+(x-pose.px)*scale*h.dir,y:p.y+(pose.py-y)*scale};
}
function jackTickMissiles(g,e){
 const s=e.jack,p=g.p,f=g.frame;
 for(const q of s.missiles){
  if(q.until<=f)continue;
  // Preserve a short world-space wake: no trail is stretched across a teleport.
  (q.trail??=[]).push({x:q.x,y:q.y,returned:q.returned});
  if(q.trail.length>JACK_TAYLOR.missileTrail)q.trail.shift();
  if(q.capture){
   const h=q.capture,t=clamp((f-h.at)/JACK_TAYLOR.missileCatch,0,1),u=t*t*(3-2*t);
   const {x:tx,y:ty}=jackCaptureHand(g,h);
   q.x=h.x+(tx-h.x)*u;q.y=h.y+(ty-h.y)*u;
   const goal=Math.atan2(e.y+80-q.y,e.x-q.x);
   q.a=h.a+Math.atan2(Math.sin(goal-h.a),Math.cos(goal-h.a))*u;
   if(t===1){
    q.capture=null;q.released=f;s.returnAt=f;
    jackEffect(g,e,'missileBurst',q.x,q.y,16,'#da9bff');g.sound?.('hikiFling');
   }
   // The captured missile cannot hit either fighter until it is released.
   continue;
  }
  const dest=q.returned?e:p,dy=dest.y+80-q.y,dx=dest.x-q.x,goal=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(goal-q.a),Math.cos(goal-q.a));
  q.a+=clamp(delta,-JACK_TAYLOR.missileTurn,JACK_TAYLOR.missileTurn);const speed=q.returned?10:6;
  q.x+=Math.cos(q.a)*speed;q.y+=Math.sin(q.a)*speed;
  const m=p.move,age=m?f-m.start:-1,cut=m&&m.form==='normal'&&!m.def?.shot&&m.def?.windows?.some(w=>age>=w.first&&age<=w.last&&w.damage>0)&&(q.x-p.x)*m.dir>=-8&&Math.abs(q.x-p.x)<150&&q.y>=p.y+18&&q.y<=p.y+170;
  if(!q.returned&&cut){
   q.until=f;jackEffect(g,e,'missileBurst',q.x,q.y,20,'#fff0ad');g.sound?.('statueClang');continue;
  }
  if(Math.abs(q.x-dest.x)<(q.returned?42:29)&&Math.abs(q.y-dest.y-78)<71){
   q.until=f;jackEffect(g,e,'missileBurst',q.x,q.y,22,q.returned?'#e29cff':'#ff9751');
   if(q.returned){
    if(s.phaseUntil>f){s.pendingReturn=(s.pendingReturn??0)+1;continue;}
    jackBreak(g,e,JACK_TAYLOR.throwStagger);jackDamage(g,e,JACK_TAYLOR.attacks.missiles.damage,0,0,'Returned missile',0,'normal',q);
   }
   else g.applyDamage('hero',JACK_TAYLOR.attacks.missiles.damage,230,Math.sign(dx)||1,'Jack missile',0,'normal',0,e);
  }
 }
 s.missiles=s.missiles.filter(q=>q.until>f);
}
function jackMagneticInput(g,key){
 const e=jackEncounter(g),p=g.p;
 if(!e?.hp||key!=='unique'||g.currentGem()!=='magnetic'||p.hp<=0||
  p.down>g.frame||p.stagger>g.frame||g.ruins.respawn||g.ruins.hang||p.spiritFall)return false;
 // Use the closest live incoming missile, rather than the oldest launch.
 const s=e.jack,f=g.frame;
 const distance=q=>Math.hypot(q.x-p.x,q.y-p.y-90);
 const q=s.missiles.filter(o=>!o.returned&&o.until>f&&distance(o)<JACK_TAYLOR.missileReturnRange)
  .sort((a,b)=>distance(a)-distance(b))[0];
 if(!q)return false;
 q.returned=true;q.capture={x:q.x,y:q.y,a:q.a,at:f,dir:p.face};
 q.until=f+JACK_TAYLOR.missileLife;s.captureDir=p.face;
 jackEffect(g,e,'shell',q.x,q.y,16,'#da9bff');g.sound?.('hikiPull');return true;
}
// Reuse Reina's registered magnetic release poses only when standing idle.
// Movement, jumps, hit reactions, and any ongoing move retain their own art.
function jackReturnPose(g){
 const s=jackEncounter(g)?.jack,p=g.p,f=g.frame;
 if(!s||g.currentGem()!=='magnetic'||p.move||!onFloor(p)||Math.abs(p.speed)>25||Math.abs(g.input.x)>.1||p.face!==s.captureDir)return null;
 if(s.missiles.some(q=>q.capture))return 'hanpatsuRepel';
 if(f-s.returnAt<6)return f-s.returnAt<2?'hanpatsuRepel':'hanpatsuPalm';
 return null;
}
function jackInput(g,key,pressed){
 const e=jackEncounter(g);
 if(!e||!pressed||g.frame>=e.jack.introUntil)return false;
 if(['attack','jump','unique','dodge'].includes(key)){e.jack.introUntil=g.frame;e.jack.next=g.frame+45;return true;}
 return false;
}
function jackStrike(g,e,m,damage,range,force=0,element='normal'){
 const p=g.p,dx=(p.x-e.x)*m.dir;
 if(dx>=-18&&dx<=range&&Math.abs(p.y-e.y)<100)
  g.applyDamage('hero',damage,force,m.dir,'Jack '+m.id,0,element,0,e);
}
function jackOnce(m,key,condition,fn){if(condition&&!m.spent.has(key)){m.spent.add(key);fn();}}
// Choose a continuous surface, rather than automatically putting the trap on
// the dock when Reina is walking underneath it. Preserve the locked throw direction.
function jackPlaceTaser(g,e,m){
 const p=g.p,c=JACK_TAYLOR.attacks.taser;
 const ahead=clamp((p.x-e.x)*m.dir,90,400),target=jackClamp(e.x+m.dir*ahead);
 const upper=jackDock(target)===90&&(p.floorY===90||p.y>=90);
 const low=upper?ruinsWorld(857):W+14,high=upper?ruinsWorld(1023):2*W-14;
 const center=clamp(target,low,high);
 m.left=Math.max(low,center-c.halfWidth);m.right=Math.min(high,center+c.halfWidth);
 m.x=(m.left+m.right)/2;m.y=upper?90:0;
 // Cel 5 shows the prongs detached. Do not duplicate those embedded
 // drawings: the next cel starts the separate, world-space projectile flight.
 m.prongOrigins=['prongA','prongB'].map((name,i)=>jackBodyPart(g,e,name,
  {x:e.x+m.dir*(36+i*12),y:e.y+80-i*4}));
}
function jackTaserProngs(m,age){
 const c=JACK_TAYLOR.attacks.taser;
 if(!m.prongOrigins||age<c.release)return [];
 const t=clamp((age-c.release)/(c.arm-c.release),0,1),dest=m.dir>0?[m.left,m.right]:[m.right,m.left];
 return m.prongOrigins.map((o,i)=>{
  if(t===1)return {x:dest[i],y:m.y+6,a:0};
  const x=o.x+(dest[i]-o.x)*t,y=o.y+(m.y+6-o.y)*t+Math.sin(Math.PI*t)*28;
  // Angled mid-flight, then flat/anchored at exactly the selected surface.
  const a=Math.atan2(-(m.y+6-o.y+Math.cos(Math.PI*t)*28*Math.PI),dest[i]-o.x);
  return {x,y,a};
 });
}
function jackLaserHit(m,p){
 return Math.abs(p.x-m.tx)<=JACK_TAYLOR.laserHalfWidth&&Math.abs(p.y+70-m.ty)<=JACK_TAYLOR.laserHalfHeight;
}
// The wavefront and its damage share an identical swept band on the
// launch surface. A landed player behind the passing ring is safe.
function jackEmpBand(m,age){
 const c=JACK_TAYLOR.attacks.emp;
 if(!m.emp||age<0||age>=c.active)return null;
 return {x:m.emp.x,floor:m.emp.floor,inner:c.range*age/c.active,outer:c.range*(age+1)/c.active,height:c.height};
}
function jackEmpHit(m,p,age){
 const band=jackEmpBand(m,age);
 if(!band)return false;
 const dist=Math.abs(p.x-band.x),h=p.y-band.floor;
 return dist>=band.inner&&dist<=band.outer&&h>=-2&&h<band.height;
}
function jackWristBeam(g,e,m){
 const c=JACK_TAYLOR.attacks.counter,from=jackBodyPart(g,e,'muzzle',{x:e.x+m.dir*50,y:e.y+158});
 return {x:from.x,y:from.y,tx:e.x+m.dir*c.range,dir:m.dir,born:g.frame};
}
function jackWristBeamHit(g,beam,p){
 const c=JACK_TAYLOR.attacks.counter;
 // Contact is with Reina's body, not its world-space root. The shot
 // travels horizontally from the visible muzzle, never from Jack's back.
 const low=Math.min(beam.x,beam.tx),high=Math.max(beam.x,beam.tx),r=c.beamRadius,
  top=p.y+(p.down>g.frame?48:c.heroHeight),bottom=p.y+(p.down>g.frame?3:10);
 return p.x+c.heroHalfWidth>=low&&p.x-c.heroHalfWidth<=high&&
  beam.y+r>=bottom&&beam.y-r<=top&&
  (p.x-beam.x)*beam.dir>=-c.heroHalfWidth;
}
function jackAttackTick(g,e,m){
 const s=e.jack,c=JACK_TAYLOR.attacks[m.id],p=g.p,d=s.drone,f=g.frame;
 let age=f-m.at;
 // Start within 150 px, then close the last few pixels during anticipation.
 // A dodge or jump can still put Reina outside the actual baton contact range.
 if(m.id==='combo'&&m.stage==='tell'&&age<c.tell&&Math.abs(p.y-e.y)<100){
  const ahead=(p.x-e.x)*m.dir;
  if(ahead>96)jackMove(g,e,m.dir,Math.min(JACK_TAYLOR.comboStep,ahead-96));
 }
 if(m.stage==='tell'&&age>=c.tell){m.stage='active';m.at=f;age=0;
  if(m.id==='taser')jackPlaceTaser(g,e,m);
  if(m.id==='emp'){
   const wrist=jackBodyPart(g,e,'wrist',{x:e.x+m.dir*21,y:e.y+124});
   m.emp={x:wrist.x,floor:e.y,emitterY:wrist.y};
  }
  if(m.id==='reinforce'&&!s.guardCalled){s.guardCalled=true;const guard=g.makeClockworkGuard(ruinsWorld(940));guard.y=90;guard.floorY=90;guard.jackReinforcement=true;guard.guardAI.decision=f+90;g.extraGuards.push(guard);}
  if(m.id==='rush')m.rushX=e.x;
 }
 if(m.stage==='active'){
  if(m.id==='combo')for(const [i,at] of [0,5,14].entries())jackOnce(m,i,age>=at,()=>jackStrike(g,e,m,c.damage[i],JACK_TAYLOR.comboReach,i===2?185:36));
  if(m.id==='rush'){
   const travelled=(e.x-m.rushX)*m.dir,remaining=Math.max(0,260-travelled),ahead=(p.x-e.x)*m.dir;
   // Lock the lunge direction; a cartwheel through Jack never pulls him backwards.
   const step=age<9?Math.min(260/9,remaining,ahead>=0?Math.max(0,ahead-48):Infinity):0;
   e.x=jackClamp(e.x+m.dir*step);
   if(jackDock(e.x)!==e.floorY&&e.floorY===90){e.floorY=0;s.dockFall=true;}
   jackOnce(m,0,age>=8,()=>jackStrike(g,e,m,c.damage,JACK_TAYLOR.rushReach,480));
  }
  if(m.id==='counter')jackOnce(m,0,age>=c.shot,()=>{
   m.beam=jackWristBeam(g,e,m);
   if(jackWristBeamHit(g,m.beam,p))g.applyDamage('hero',c.damage,315,m.dir,'Jack counter',0,'normal',0,e);
   g.sound?.('spiritImpact');
  });
  if(m.id==='flame'){
   const o=jackDronePart(g,d,'flame','nozzle'),aimY=m.flameY+Math.sin(age*Math.PI/60)*60,dx=p.x-o.x,progress=clamp(dx*m.flameDir/305,0,1);
   m.flame={x:o.x,y:o.y,tx:o.x+m.flameDir*305,ty:aimY};
   const beamY=o.y+(aimY-o.y)*progress;
   if(age%10===0&&m.damage<15&&dx*m.flameDir>=-12&&Math.abs(dx)<320&&Math.abs(beamY-p.y-80)<48){
    const before=p.hp,base=Math.min(15-m.damage,c.damage),damage=base*(g.currentGem()==='ice'?.5:1);
    // Use normal damage for Ice so its explicit half-damage rule is applied exactly once.
    g.applyDamage('hero',damage,0,m.flameDir,'Drone flame',0,g.currentGem()==='ice'?'normal':'fire',0,e);
    if(p.hp<before||g.options.heroHP){m.damage+=base;}  // applyDamage rolls for burning (reina-status.js)
   }
  }
  if(m.id==='missiles')for(const [i,at] of [0,JACK_TAYLOR.missileShotGap].entries())jackOnce(m,i,age>=at,()=>jackLaunchMissile(g,e,m));
  if(m.id==='lasers'||m.id==='overdrive'){
   const period=JACK_TAYLOR.laserLock+JACK_TAYLOR.laserVolley,seq=Math.floor(age/period),t=age%period;
   if(m.seq!==seq&&seq<c.active/period){m.seq=seq;m.tx=p.x;m.ty=p.y+70;d.face=Math.sign(m.tx-d.x)||d.face;}
   jackOnce(m,'laser'+seq,t>=JACK_TAYLOR.laserLock,()=>{
    if(jackLaserHit(m,p))g.applyDamage('hero',c.damage,175,Math.sign(p.x-d.x)||1,'Drone laser barrage',0,'normal',0,e);
    g.sound?.('spiritImpact');
   });
  }
  if(m.id==='heal'&&age>0&&age%JACK_TAYLOR.healInterval===0){
   const amount=Math.min(JACK_TAYLOR.healRate,e.max-e.hp,JACK_TAYLOR.healLimit-s.healAmount);
   e.hp+=amount;s.healAmount+=amount;
  }
  if(m.id==='taser'&&age>=c.arm&&p.x>m.left&&p.x<m.right&&Math.abs(p.y-m.y)<24&&g.currentGem()!=='storm'){
   jackOnce(m,'trap',true,()=>{const hp=p.hp;g.applyDamage('hero',c.damage,35,Math.sign(p.x-m.x)||1,'Ground taser',0,'lightning',0,e);if(p.hp<hp||g.options.heroHP)p.stagger=Math.max(p.stagger,f+40);});
  }
  if(m.id==='emp'){
   if(jackEmpHit(m,p,age))jackOnce(m,'emp',true,()=>{
    const before=p.hp,form=g.currentGem();g.applyDamage('hero',c.damage,70,Math.sign(p.x-m.emp.x)||1,'EMP pulse',0,'normal',0,e);
    if((p.hp<before||g.options.heroHP)&&['storm','magnetic'].includes(form)){g.activate('normal');p.jackCancelledUntil=f+JACK_TAYLOR.empLock;p.transform=null;p.move=null;}
   });
  }
  if(age>=c.active){
   if(m.id==='heal')jackFinishHeal(g,e,m,true);
   m.stage='recover';m.at=f;
   if(m.id==='overdrive')jackDownDrone(g,e,JACK_TAYLOR.overdriveDown);
  }
 }else if(m.stage==='recover'&&age>=c.recover){
  s.attacks=s.attacks.filter(o=>o!==m);
  if(!s.attacks.length){s.next=f+jackGap(g,e);if(e.y===90)s.dropDock=true;}
 }
}
function jackJump(g,e,to,y){
 e.jack.dockFall=false;e.jack.jump={at:g.frame,from:e.x,y:e.y,to:jackClamp(to),destY:y};e.speed=0;
}
function jackMove(g,e,dir,speed){
 e.x=jackClamp(e.x+dir*speed);e.speed=dir*speed*60;e.distance+=Math.abs(speed);
 if(e.floorY===90&&jackDock(e.x)!==90){e.floorY=0;e.jack.dockFall=true;}
}
function jackUpdateDrone(g,e){
 const s=e.jack,d=s.drone,ds=d.jackDrone,f=g.frame,p=g.p;
 if(!d.hp&&e.hp){
  const age=f-ds.downAt;
  d.y=age<35?ds.fromY+(ds.ground-ds.fromY)*Math.min(1,age/35):ds.ground;
  if(f<ds.downUntil)return;
  d.hp=d.max;ds.riseAt=f;
 }
 let tx=e.x-e.face*80,ty=e.y+170+Math.sin(f*.067)*5;
 const a=s.attacks.find(m=>JACK_TAYLOR.attacks[m.id].drone&&m.stage!=='recover');
 if(a){
  if(a.id==='flame'){tx=a.flameX;ty=a.flameY-42;}
  else if(a.id==='heal'){tx=e.x;ty=e.y+226;}
  else if(a.id==='overdrive'){tx=ruinsWorld(560+420*Math.cos((f-a.started)*.023));ty=180+36*Math.sin((f-a.started)*.03);}
  else {tx=e.x-e.face*50;ty=e.y+184;}
 }
 if(f<s.introUntil&&f-s.introAt<100){tx=p.x+180;ty=100+Math.max(0,80-(f-s.introAt)*1.6);}
 // While Jack is kneeling, the drone positions itself for the evacuation
 // rather than waiting behind him until his reaching animation starts.
 if(!e.hp&&f-s.defeatAt>=JACK_TAYLOR.kneel-35){
  tx=e.x+e.face*20;ty=e.y+226;
 }
 d.x=jackDroneClamp(d.x+clamp(tx-d.x,-8,8));
 // One safe ceiling across the arena avoids a height snap when crossing a HUD edge.
 const ceiling=JACK_TAYLOR.droneCeiling;ty=clamp(ty,5,ceiling);
 d.y=Math.min(ceiling,d.y+clamp(ty-d.y,-7,7));
 // During a lock-on, aim at the actual marked position, not at a player
 // who may have dashed past the drone while the countdown is running.
 const locked=a&&['lasers','overdrive'].includes(a.id)&&a.stage==='active'&&
  a.seq===Math.floor((f-a.at)/(JACK_TAYLOR.laserLock+JACK_TAYLOR.laserVolley));
 d.face=!e.hp&&f-s.defeatAt>=JACK_TAYLOR.kneel-35?e.face:
  a?.id==='flame'?a.flameDir:Math.sign((locked?a.tx:p.x)-d.x)||d.face;
}
function jackEscapeTick(g,e,t){
 const s=e.jack,d=s.drone,C=JACK_TAYLOR;
 if(s.escapeX===undefined){s.escapeX=e.x;s.escapeY=e.y;}
 const [,n]=jackPose(g,e),i=Math.floor(n),hand=jackBodyOffset(e,'escape',Math.max(3,i),'grip')??{x:e.face*16,y:185};
 const lift=(t>=C.escapeLift);
 let tx,ty;
 if(lift){
  // The drone leads a continuous flight path; solve Jack's body pivot
  // from his current registered grip rather than letting his hands drift.
  const initial=jackBodyOffset(e,'escape',6,'grip')??{x:e.face*16,y:185};
  const u=clamp((t-C.escapeLift)/(C.escape-C.escapeLift),0,1),flight=u*u*(3-2*u);
  tx=s.escapeX+initial.x+e.face*C.escapeTravel*flight;
  ty=s.escapeY+initial.y+C.escapeRise*flight;
  e.x=tx-hand.x;e.y=ty-hand.y;
 }else{
  e.x=s.escapeX;e.y=s.escapeY;
  // The first reaching hand catches the near side of the handle;
  // once both arms are raised, align to their registered midpoint.
  tx=e.x+hand.x-(i<=3?e.face*14:0);ty=e.y+hand.y;
 }
 d.face=e.face;
 const grip=jackDronePart(g,d,'carry','grip');
 if(t<C.escapeGrab){
  d.x+=clamp(tx-grip.x,-18,18);d.y+=clamp(ty-grip.y,-18,18);
 }else{
  // Once in contact this is a rigid attachment, not an eased follower.
  d.x+=tx-grip.x;d.y+=ty-grip.y;
  if(t===C.escapeGrab)g.sound?.('ruinsGrip');
 }
 if(t>=C.escape){s.escaped=true;e.ruinsHidden=d.ruinsHidden=true;g.sound?.('ruinsGate');}
}
function updateJackTaylor(g,e){
 jackTickTaylor(g,e);
 jackTrackPose(g,e,'jackTaylor',jackPose(g,e));
 const d=e.jack.drone;jackTrackPose(g,d,'jackDrone',jackDronePose(g,d));
}
function jackTickTaylor(g,e){
 const s=e.jack,d=s.drone,f=g.frame,p=g.p;
 s.effects=s.effects.filter(q=>f-q.at<q.life);e.speed=0;
 if(!e.hp){
  if(s.escaped)return;
  if(s.defeatAt===undefined)jackDefeat(g,e);
  if(s.defeatLanding){
   const l=s.defeatLanding,t=clamp((f-l.at)/l.duration,0,1);
   e.y=l.from+(l.ground-l.from)*t;
   if(t<1){jackUpdateDrone(g,e);return;}
   e.y=l.ground;s.defeatLanding=null;
  }
  const age=f-s.defeatAt;
  if(age<JACK_TAYLOR.kneel){jackUpdateDrone(g,e);return;}
  jackEscapeTick(g,e,age-JACK_TAYLOR.kneel);
  return;
 }
 if(s.dockFall){e.y=Math.max(0,e.y-9);if(!e.y)s.dockFall=false;}
 jackUpdateDrone(g,e);jackTickMissiles(g,e);
 if(f<s.introUntil){
  if(f-s.introAt>=100&&e.x>s.introX){jackMove(g,e,-1,Math.min(1.55,e.x-s.introX));}
  return;
 }
 if(p.hp<=0)return;
 if(s.heat&&f-s.heatAt>=JACK_TAYLOR.cool){s.heat--;s.heatAt=f;}
 if(g.options.ai==='idle')return;
 if(s.jump){
  const j=s.jump,age=f-j.at,C=JACK_TAYLOR,
   t=clamp((age-C.dockWindup)/(C.dockJump-C.dockWindup-C.dockLand),0,1);
  e.x=j.from+(j.to-j.from)*t;e.y=j.y+(j.destY-j.y)*t+Math.sin(Math.PI*t)*100;
  if(t===1){e.floorY=j.destY;e.y=j.destY;}
  if(age>=C.dockJump){s.jump=null;s.next=f+12;}
  return;
 }
 if(s.overheatUntil>f||s.staggerUntil>f)return;
 // Resolve a missile that arrived during the phase's invulnerable beat once the
 // reinforcement has been called, without dropping the only guard from the fight.
 if(s.pendingReturn&&f>=s.phaseUntil&&!(s.phase===2&&!s.guardCalled)){
  const count=s.pendingReturn;s.pendingReturn=0;
  jackBreak(g,e,JACK_TAYLOR.throwStagger);jackDamage(g,e,count*JACK_TAYLOR.attacks.missiles.damage,0,0,'Returned missile',0,'normal',null);return;
 }
 if(s.attacks.length){
  for(const m of [...s.attacks])if(s.attacks.includes(m))jackAttackTick(g,e,m);
  // Phase three permits one autonomous drone attack to continue while Jack swings.
  if(s.phase===3&&s.attacks.length===1&&JACK_TAYLOR.attacks[s.attacks[0].id].drone&&s.attacks[0].id!=='heal'&&s.attacks[0].stage==='active'&&!s.attacks[0].baton&&Math.abs(p.x-e.x)<150){
   s.attacks[0].baton=true;jackBegin(g,e,'combo');
  }
  return;
 }
 if(f<s.phaseUntil)return;
 const desired=jackPhaseFor(e);
 if(desired>s.phase){s.phase++;s.phaseAt=f;s.phaseUntil=f+JACK_TAYLOR.phaseBeat;s.next=s.phaseUntil+30;
  if(s.phase===2)jackBegin(g,e,'reinforce');else g.sound?.('spiritCharge');
  return;
 }
 if(s.dropDock){s.dropDock=false;jackJump(g,e,ruinsWorld(790),0);return;}
 if(s.phase>=2&&s.hurtCount>=2&&e.floorY===0){s.hurtCount=0;if(Math.random()<.25){jackJump(g,e,ruinsWorld(940),90);return;}}
 const dx=p.x-e.x,side=Math.sign(dx)||e.face,dist=Math.abs(dx);
 if(s.turnUntil>f)return;
 if(s.turnTo){e.face=s.turnTo;s.turnTo=0;}
 if(side!==e.face&&dist>15){s.turnTo=side;s.turnUntil=f+JACK_TAYLOR.turn;return;}
 const counterReady=s.phase>=2&&s.hits.filter(at=>f-at<=60).length>=4;
 if(f>=s.next||counterReady){const id=jackChoose(g,e);if(id&&jackBegin(g,e,id))return;s.next=f+42;}
 if(e.floorY===0){if(dist>(jackDroneUp(g,e)?350:125))jackMove(g,e,side,2.35);else if(jackDroneUp(g,e)&&dist<200)jackMove(g,e,-side,1.55);}
}
function jackRange(range,age,duration){return range[0]+clamp(age/Math.max(1,duration),0,.9999)*(range[1]-range[0]+1);}
function jackPose(g,e){
 const s=e.jack,f=g.frame;
 if(!e.hp&&s.defeatLanding&&f<s.defeatAt)return ['jump',jackRange([7,9],f-s.defeatLanding.at,s.defeatLanding.duration)];
 if(!e.hp){
  const C=JACK_TAYLOR,t=f-s.defeatAt-C.kneel;
  if(t<0)return ['kneel',Math.min(11,(f-s.defeatAt)/5)];
  return ['escape',t<C.escapeLift?jackRange([0,5],t,C.escapeLift):jackRange([6,11],t-C.escapeLift,C.escape-C.escapeLift)];
 }
 if(s.jump){
  const age=f-s.jump.at,C=JACK_TAYLOR,air=C.dockJump-C.dockWindup-C.dockLand;
  return ['jump',age<C.dockWindup?jackRange([0,1],age,C.dockWindup):
   age<C.dockWindup+air?jackRange([2,9],age-C.dockWindup,air):jackRange([10,11],age-C.dockWindup-air,C.dockLand)];
 }
 if(f-s.knockAt<48)return ['knockdown',Math.min(11,(f-s.knockAt)/4)];
 if(s.breakAt!==undefined&&f-s.breakAt<48&&(s.overheatUntil>f||s.staggerUntil>f))return ['shield-break',Math.min(11,(f-s.breakAt)/4)];
 if(s.phaseUntil>f&&!s.attacks.length)return ['wrist',Math.min(11,(f-s.phaseAt)/40*12)];
 const m=s.attacks.find(a=>!JACK_TAYLOR.attacks[a.id].drone)??s.attacks[0];
 if(m){
  const c=JACK_TAYLOR.attacks[m.id],age=f-m.at;
  if(m.id==='heal'&&m.stage==='active')return ['heal',age/5%12];
  if(!c.sheet){
   const wrist=JACK_MANIFESTS.jackTaylor?.moves.wrist??{tell:[0,3],active:[4,7],recover:[8,11]};
   if(m.stage==='tell'){
    const pressAt=Math.floor(c.tell*.65);
    return ['wrist',age<pressAt?jackRange(wrist.tell,age,pressAt):jackRange(wrist.active,age-pressAt,c.tell-pressAt)];
   }
   const sincePress=f-m.started-c.tell;
   return sincePress<12?['wrist',jackRange(wrist.recover,sincePress,12)]:['idle',f/7%12];
  }
  if(m.id==='taser'&&(m.stage==='recover'||m.stage==='active'&&age>=30))return ['idle',f/7%12];
  if(m.id==='taser'&&m.stage==='active'&&age>=15)return ['taser',8+(age-15)/4];
  const key=c.sheet;
  const ranges=JACK_MANIFESTS.jackTaylor?.moves[key]??{tell:[0,3],active:[4,7],recover:[8,11]};
  return [key,jackRange(ranges[m.stage],age,m.stage==='active'&&m.id==='taser'?15:m.stage==='active'&&!c.sheet?12:c[m.stage])];
 }
 if(f-s.blockedAt<18)return ['block',Math.min(5,(f-s.blockedAt)/3)];
 if(f-s.hurtAt<18)return ['hurt',Math.min(5,(f-s.hurtAt)/3)];
 return Math.abs(e.speed)>1?['walk',e.distance/8%12]:['idle',f/7%12];
}
function jackBodyOffset(e,key,i,name){
 const m=JACK_MANIFESTS.jackTaylor,p=m?.moves[key]?.registration?.[Math.floor(i)]?.attachmentPoints?.[name],scale=178/232;
 return p?{x:(p[0]-m.centerX)*scale*e.face,y:(m.baseline-p[1])*scale}:null;
}
function jackBodyPart(g,e,name,fallback){
 const [key,i]=jackPose(g,e),p=jackBodyOffset(e,key,i,name);
 return p?{x:e.x+p.x,y:e.y+p.y}:fallback;
}
function jackDronePose(g,d){
 const e=d.jackDrone.owner,s=e.jack,ds=d.jackDrone,f=g.frame;
 if(!e.hp&&f-s.defeatAt>=JACK_TAYLOR.kneel)return ['carry',(f-s.defeatAt-JACK_TAYLOR.kneel)/6%12];
 if(!d.hp){const age=f-ds.downAt;return ['down',age<35?age/7:5+(age/9)%4];}
 if(f-ds.riseAt<24)return ['down',9+(f-ds.riseAt)/8];
 const a=s.attacks.find(m=>JACK_TAYLOR.attacks[m.id].drone&&m.stage!=='recover')??
  s.attacks.find(m=>JACK_TAYLOR.attacks[m.id].drone);
 if(a){
  const age=f-a.at,C=JACK_TAYLOR,c=C.attacks[a.id];
  if(a.id==='heal'){
   if(a.stage==='active')return ['heal',age/5%12];
  }else if(a.id==='flame'){
   if(a.stage==='tell')return ['flame',jackRange([0,3],age,c.tell)];
   if(a.stage==='active')return ['flame',4+(age/4)%4];
   if(age<16)return ['flame',jackRange([8,11],age,16)];
  }else if(a.stage==='recover'){
   // Retraction follows the actual shot, never loops during an idle gap.
   if(age<16)return ['fire',jackRange([8,11],age,16)];
  }else if(a.id==='missiles'){
   if(a.stage==='tell')return ['fire',jackRange([0,3],age,c.tell)];
   // A distinct recoil at each missile's release (active 0 and 10).
   if(age<C.missileShotGap){
    return ['fire',age<6?jackRange([4,7],age,6):jackRange([8,11],age-6,C.missileShotGap-6)];
   }
   return ['fire',jackRange([4,7],age-C.missileShotGap,c.active-C.missileShotGap)];
  }else {
   if(a.stage==='tell')return ['fire',jackRange([0,1],age,c.tell)];
   const period=C.laserLock+C.laserVolley,t=age%period;
   // The reticle is an aim phase, not a barrage. Recoil begins exactly
   // on its expiry. Overdrive retracts between each of its three volleys.
   if(t>=C.laserLock)return ['fire',jackRange([4,7],t-C.laserLock,C.laserVolley)];
   if(age>=period&&t<12)return ['fire',jackRange([8,11],t,12)];
   return ['fire',jackRange([0,3],Math.max(0,t-(C.laserLock-20)),20)];
  }
 }
 return ['hover',f/6%12];
}
function jackDrawCell(c,form,key,frame,x,y,face,scale){
 const manifest=JACK_MANIFESTS[form],a=manifest?.moves[key],img=art[form]?.[key]?.image;
 if(!a||!img)return;
 const [cw,ch]=manifest.cell,idx=clamp(Math.floor(frame),0,a.frames-1),base=manifest.baseline,center=manifest.centerX;
 c.save();c.translate(x,y);c.scale(face,1);
 c.drawImage(img,idx%a.cols*cw,Math.floor(idx/a.cols)*ch,cw,ch,-center*scale,-base*scale,cw*scale,ch*scale);
 c.restore();
}
// Only passive motion is blended. Attack, command, hit and registered effect
// frames are exact; a post-update hit or facing change also cancels a stale mix.
function jackPassivePose(form,key){
 return form==='jackTaylor'?(key==='idle'||key==='walk'):key==='hover';
}
function jackTrackPose(g,a,form,[key,n]){
 const move=JACK_MANIFESTS[form]?.moves[key];if(!move)return;
 const index=clamp(Math.floor(n),0,move.frames-1),old=a.jackVisual;
 if(old?.key===key&&old.index===index&&old.face===a.face)return;
 const adjacent=old?.key===key&&(index===old.index+1||move.loop&&old.index===move.frames-1&&index===0);
 const walkingTransition=old?.key!==key&&form==='jackTaylor';
 const previous=old&&old.face===a.face&&jackPassivePose(form,old.key)&&jackPassivePose(form,key)&&(adjacent||walkingTransition)?{key:old.key,index:old.index}:null;
 a.jackVisual={key,index,face:a.face,at:g.frame,previous};
}
function jackPoseMix(g,a,form,key,n){
 const v=a.jackVisual,move=JACK_MANIFESTS[form]?.moves[key];
 if(!v?.previous||!move||v.key!==key||v.index!==clamp(Math.floor(n),0,move.frames-1)||v.face!==a.face)return 0;
 return jackPassivePose(form,key)?clamp((2-(g.frame-v.at))/2,0,1)*.24:0;
}
function jackDrawVisualPose(c,g,a,form,key,n,x,y,scale){
 const mix=jackPoseMix(g,a,form,key,n),baseAlpha=c.globalAlpha;
 c.save();c.translate(x,y);
 if(form==='jackTaylor'&&jackPassivePose(form,key)){
  // Very small foot-pivot breathing/weight shift. Shear rather than rotation
  // preserves both boots' vertical contact with the floor.
  const breath=.006*Math.sin(g.frame*.17),lean=key==='walk'?.012*clamp(a.speed/141,-1,1):0;
  c.transform(1+breath,0,-lean,1-breath,0,0);
 }
 if(mix){
  const old=a.jackVisual.previous;
  c.globalAlpha=baseAlpha*mix;jackDrawCell(c,form,old.key,old.index,0,0,a.face,scale);
  c.globalAlpha=baseAlpha*(1-mix*.35);
 }
 jackDrawCell(c,form,key,n,0,0,a.face,scale);c.restore();
}
function jackHex(c,x,y,w,h,color,fill){
 c.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;const xx=x+Math.cos(a)*w,yy=y+Math.sin(a)*h;i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.closePath();if(fill){c.fillStyle=fill;c.fill();}c.strokeStyle=color;c.stroke();
}
// The glow is a separate outline pass. Blurring the fill itself made the
// projection almost solid orange in the game renderer, hiding the bracer.
function jackPaintShield(c,sx,sy,f){
 const baseAlpha=c.globalAlpha;
 c.save();c.lineWidth=1.3;c.shadowBlur=0;
 jackHex(c,sx,sy,42,79,'rgba(255,199,87,.9)','rgba(255,154,34,.10)');
 c.save();c.clip();c.lineWidth=.85;c.globalAlpha=baseAlpha*(.36+.13*Math.sin(f*.14));
 const radius=13,dy=Math.sqrt(3)*radius;
 for(let col=-3;col<=3;col++)for(let row=-4;row<=4;row++)
  jackHex(c,sx+col*1.5*radius,sy+row*dy+(Math.abs(col)%2)*dy/2,radius,radius,'#ffc450');
 c.restore();
 c.globalAlpha=baseAlpha*.78;c.lineWidth=1.7;c.shadowColor='#ffaa24';c.shadowBlur=6;
 jackHex(c,sx,sy,42,79,'#ffcf6c');c.restore();
}
// Use the measured lowest opaque pixel during a fall; no leg of the wreck
// can pass through the loading dock or snap downward when the pose changes.
function jackDroneDrawY(g,d,key,n){
 const m=JACK_MANIFESTS.jackDrone,scale=150/195,ds=d.jackDrone;
 const bottom=m?.moves[key]?.registration?.[Math.floor(n)]?.box?.[3]??294;
 const flight=FLOOR-d.y-44;
 return !d.hp?Math.min(flight,FLOOR-ds.ground-(bottom-192)*scale):flight;
}
function jackPaint(c,g,e,offset){
 if(e.ruinsHidden)return;
 const f=g.frame,x=e.x-offset;
 if(e.jackDrone){
  const [k,n]=jackDronePose(g,e),ds=e.jackDrone,scale=150/195;
  const y=jackDroneDrawY(g,e,k,n);
  c.save();
  if(!e.hp){ellipse(c,x,FLOOR-ds.ground+2,50,6,'#15171a70');}
  else if(e.jackDrone.owner.hp){
   c.globalAlpha=.2+Math.sin(f*.12)*.06;jackHex(c,x,y,82,56,'#8ed8ea','#73c5f413');c.globalAlpha=1;
  }
  jackDrawVisualPose(c,g,e,'jackDrone',k,n,x,y,scale);
  if(e.hp&&e.jackDrone.owner.jack.phaseUntil>f){
   c.save();c.globalAlpha=.35+.25*Math.sin(f*.8);c.lineWidth=3;c.shadowColor='#9ceeff';c.shadowBlur=14;jackHex(c,x,y,76,51,'#c7f7ff','#bdf4ff35');c.restore();
  }
  if(!e.hp)jackSpark(c,x,y,12,f,'#ffb34d');
  c.restore();return;
 }
 const s=e.jack,[k,n]=jackPose(g,e),y=FLOOR-e.y;
 if(e.hp||f-s.defeatAt<JACK_TAYLOR.kneel+JACK_TAYLOR.escapeLift)ellipse(c,x,FLOOR-(e.floorY??0)+2,34,6,'#17171978');
 jackDrawVisualPose(c,g,e,'jackTaylor',k,n,x,y,178/232);
 if(jackShieldUp(g,e)||s.phaseUntil>f){
  jackPaintShield(c,x+e.face*47,y-92,f);
  const wrist=jackBodyPart(g,e,'leftBracer',jackBodyPart(g,e,'wrist',{x:e.x+e.face*24,y:e.y+110}));
  const bx=wrist.x-offset-9,by=FLOOR-wrist.y-5;
  c.save();c.fillStyle='#241d18';c.fillRect(bx-1,by-1,20,5);
  c.fillStyle='#ffa53d';c.fillRect(bx,by,18*s.heat/jackHeatLimit(g,e),3);c.restore();
 }else if(s.overheatUntil>f){jackSpark(c,x+e.face*26,y-99,12,f,'#ff8b33');}
 const m=s.attacks.find(a=>a.stage==='tell'),color=m?.id==='overdrive'&&f%12<6?'#e4ffff':m&&JACK_TAYLOR.attacks[m.id].color||(s.phaseUntil>f?'#6ad5ff':null);
 if(color){
  const wrist=jackBodyPart(g,e,'wrist',{x:e.x+e.face*21,y:e.y+113});
  c.save();c.shadowBlur=17;c.shadowColor=color;ellipse(c,wrist.x-offset,FLOOR-wrist.y,7+2*Math.sin(f*.6),5,color);c.restore();
 }
}
function jackSpark(c,x,y,r,f,color){
 c.save();c.strokeStyle=color;c.lineWidth=1.8;c.shadowColor=color;c.shadowBlur=7;
 for(let i=0;i<7;i++){const t=(f+i*4)%23/23,a=i*2.4+f*.03,dx=Math.cos(a),dy=Math.sin(a);c.beginPath();c.moveTo(x+dx*r*t,y+dy*r*t);c.lineTo(x+dx*(r*t+4),y+dy*(r*t+4));c.stroke();}
 c.restore();
}
function jackBeam(c,x,y,tx,ty,color,width){
 c.save();c.lineCap='round';c.shadowColor=color;c.shadowBlur=16;stroke(c,x,y,tx,ty,color,width);c.shadowBlur=0;stroke(c,x,y,tx,ty,'#fffbe2',Math.max(1,width*.27));c.restore();
}
function jackPaintTaserProng(c,x,y,angle,live){
 c.save();c.translate(x,y);c.rotate(angle);
 round(c,-9,-3,18,6,2,'#262b31');
 round(c,-5,-3,10,6,2,'#c7a568');
 round(c,-9,-1,18,2,1,live?'#fff39b':'#8c7451');
 c.restore();
}
function jackPaintTaser(c,g,m,age,offset){
 const cfg=JACK_TAYLOR.attacks.taser,tx=m.x-offset,ty=FLOOR-m.y,
  left=m.left-offset,right=m.right-offset,width=right-left;
 c.save();
 if(age<cfg.arm){
  // Amber dashed landing strip is a warning, not a live electrical field.
  c.globalAlpha=.7;c.strokeStyle='#e2b74c';c.lineWidth=1.5;
  c.setLineDash([6,7]);c.beginPath();c.moveTo(left,ty-3);c.lineTo(right,ty-3);c.stroke();
  c.setLineDash([]);c.globalAlpha=1;
  for(const q of jackTaserProngs(m,age))jackPaintTaserProng(c,q.x-offset,FLOOR-q.y,q.a,false);
 }else{
  const pulse=.75+.2*Math.sin(age*.65);
  ellipse(c,tx,ty-3,width/2,10,'#f8d73332');
  for(const q of jackTaserProngs(m,age)){
   c.save();c.shadowColor='#ffdb59';c.shadowBlur=6;jackPaintTaserProng(c,q.x-offset,FLOOR-q.y,0,true);c.restore();
  }
  c.globalAlpha=pulse;
  for(let i=0;i<5;i++){
   const x1=left+width*i/5,x2=left+width*(i+1)/5;
   paintAssassinArc(c,x1,ty-6,x2,ty-6,g.frame+i*5,'#ffec85',1.8);
  }
  c.globalAlpha=1;
 }
 c.restore();
}
// The shrinking centre reticle still counts down to the volley, but the
// outer rectangular brackets show the actual (unchanging) hit boundary.
function jackPaintLaserReticle(c,tx,ty,t){
 const hw=JACK_TAYLOR.laserHalfWidth,hh=JACK_TAYLOR.laserHalfHeight;
 c.save();c.lineWidth=1.4;c.strokeStyle='#ff7067b0';
 c.strokeRect(tx-hw,ty-hh,2*hw,2*hh);
 c.strokeStyle='#ffb3a5';c.lineWidth=2.2;
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const x=tx+sx*hw,y=ty+sy*hh;
  c.beginPath();c.moveTo(x-sx*12,y);c.lineTo(x,y);c.lineTo(x,y-sy*12);c.stroke();
 }
 const r=30-12*t/JACK_TAYLOR.laserLock;
 c.strokeStyle='#ff5d5d';c.lineWidth=2;c.beginPath();c.arc(tx,ty,r,0,Math.PI*2);c.stroke();
 stroke(c,tx-7,ty,tx+7,ty,'#ffb3a5',1.6);stroke(c,tx,ty-7,tx,ty+7,'#ffb3a5',1.6);
 c.restore();
}
function jackPaintHealRay(c,g,e,d,m,offset){
 const age=g.frame-m.at,o=jackDronePart(g,d,'heal','emitter'),
  sx=o.x-offset,sy=FLOOR-o.y,x=e.x-offset,y=FLOOR-e.y,
  power=.64+.36*clamp(Math.min(age/10,(JACK_TAYLOR.attacks.heal.active-age)/12),0,1);
 c.save();c.globalAlpha=power;
 // Keep the centre transparent so Jack's arms, baton and silhouette
 // remain readable through the column. The light streams along the sides.
 const grad=c.createLinearGradient(x-52,0,x+52,0);
 grad.addColorStop(0,'#4bf7ab00');grad.addColorStop(.20,'#9fffbd38');
 grad.addColorStop(.5,'#b9ffd51b');grad.addColorStop(.80,'#9fffbd38');grad.addColorStop(1,'#4bf7ab00');
 c.fillStyle=grad;c.beginPath();c.moveTo(sx-15,sy);c.lineTo(x-52,y-2);
 c.lineTo(x+52,y-2);c.lineTo(sx+15,sy);c.closePath();c.fill();
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(sx+side*12,sy);
  c.quadraticCurveTo((sx+x)/2+side*(25+3*Math.sin(age*.13)),(sy+y)/2,x+side*45,y-5);
  c.strokeStyle='#c4ffdc66';c.lineWidth=2;c.stroke();
 }
 // Descending motes stay near either edge, not over the centre of his face.
 for(let i=0;i<14;i++){
  const t=(age*2.2+i*13)%100/100,side=i%2===0?1:-1,
   xx=sx+(x-sx)*t+side*(12+32*t+4*Math.sin(i*5+age*.08)),yy=sy+(y-sy)*t;
  ellipse(c,xx,yy,1.2+1.2*t,3.4,'#d2ffe3b0');
 }
 ellipse(c,x,y-2,45,7,'#8bffb332');
 c.beginPath();c.ellipse(x,y-2,36+5*Math.sin(age*.16),6,0,0,Math.PI*2);
 c.strokeStyle='#b8ffca8c';c.lineWidth=1.5;c.stroke();
 c.shadowColor='#64ffab';c.shadowBlur=8;ellipse(c,sx,sy,10,4,'#e2ffceba');
 c.restore();
}
function jackPaintEmpPulse(c,g,m,age,offset){
 const band=jackEmpBand(m,age);if(!band)return;
 const x=band.x-offset,fy=FLOOR-band.floor,h=band.height;
 c.save();
 // The wrist discharges into a low pulse on the same elevation as Jack.
 if(age<3){
  c.save();c.globalAlpha=1-age/3;
  jackBeam(c,x,FLOOR-m.emp.emitterY,x,fy-10,'#e9f9ffb0',6);
  c.restore();
 }
 // Faint ring connects the two fronts; bright bands mark the exact swept
 // width and height used for contact. No opaque fill behind the wave.
 c.strokeStyle='#c5efff66';c.lineWidth=1.5;c.beginPath();
 c.ellipse(x,fy-3,band.outer,Math.min(15,band.outer*.26),0,0,Math.PI*2);c.stroke();
 for(const side of [-1,1]){
  const inner=x+side*band.inner,outer=x+side*band.outer,
   left=Math.min(inner,outer),width=Math.abs(outer-inner),
   grad=c.createLinearGradient(inner,0,outer,0);
  grad.addColorStop(0,'#d2f5ff00');grad.addColorStop(.65,'#c4f0ff32');grad.addColorStop(1,'#e9fcff9c');
  c.fillStyle=grad;c.fillRect(left,fy-h,width,h);
  c.save();c.shadowColor='#d0f5ff';c.shadowBlur=12;
  c.strokeStyle='#eafcffd9';c.lineWidth=2.5;c.beginPath();
  c.moveTo(outer,fy);c.lineTo(outer,fy-h);c.stroke();c.restore();
  for(let i=0;i<3;i++){
   const yy=fy-h*(.15+.32*i);
   stroke(c,outer-side*8,yy,outer,yy-3,'#f5ffffb0',1.3);
  }
 }
 c.restore();
}
function jackPaintWristShot(c,g,m,offset){
 const beam=m.beam;if(!beam)return;
 const age=g.frame-beam.born,cfg=JACK_TAYLOR.attacks.counter,
  alpha=clamp(1-age/(cfg.active-cfg.shot),0,1),x=beam.x-offset,y=FLOOR-beam.y;
 c.save();c.globalAlpha=alpha;
 jackBeam(c,x,y,beam.tx-offset,y,'#ff6046',cfg.beamRadius*2);
 ellipse(c,x,y,5+age,4,'#ffbd86');c.restore();
}
// Compact metal projectile with a lit motor, directional fins and a sampled
// curved trail. Purple means it has been commandeered and is no longer hostile.
function jackPaintMissile(c,g,q,offset){
 const x=q.x-offset,y=FLOOR-q.y,trail=q.trail??[],color=q.returned?'#d599ff':'#ff9d43';
 c.save();c.lineCap='round';c.globalCompositeOperation='screen';
 for(let i=0;i<trail.length;i++){
  const a=trail[i],b=trail[i+1]??q,t=(i+1)/(trail.length+1);
  c.globalAlpha=t*.6;
  stroke(c,a.x-offset,FLOOR-a.y,b.x-offset,FLOOR-b.y,a.returned?'#d599ff':'#ff9d43',1+4*t);
 }
 c.globalAlpha=1;
 if(q.capture){
  const hand=jackCaptureHand(g,q.capture),hx=hand.x-offset,hy=FLOOR-hand.y;
  const dx=x-hx,dy=y-hy,length=Math.max(1,Math.hypot(dx,dy));
  c.shadowColor=color;c.shadowBlur=8;
  for(let k=0;k<2;k++){
   c.beginPath();c.moveTo(hx,hy);
   for(let i=1;i<=14;i++){
    const t=i/14,wave=Math.sin(t*13+g.frame*.65+k*Math.PI)*Math.sin(Math.PI*t)*(5+5*k);
    c.lineTo(hx+dx*t-dy/length*wave,hy+dy*t+dx/length*wave);
   }
   c.strokeStyle=k?'#f1d9ff':'#ba70ff';c.lineWidth=k?1.3:2.7;c.stroke();
  }
  ellipse(c,hx,hy,4,4,'#e8baff');
 }
 c.restore();
 c.save();c.translate(x,y);c.rotate(-q.a);
 // Exhaust remains opposite the instantaneous heading, even on a tight turn.
 c.shadowColor=color;c.shadowBlur=9;
 ellipse(c,-11,0,8+2*Math.sin(g.frame*.9),3.2,color);
 c.shadowBlur=0;
 poly(c,[[-9,-4],[-14,-8],[-5,-6],[3,-3]],'#20252a',1,'#879093');
 poly(c,[[-9,4],[-14,8],[-5,6],[3,3]],'#20252a',1,'#484e52');
 round(c,-10,-5,20,10,3,'#283037');
 round(c,-8,-4,15,7,2,'#8d9697');
 poly(c,[[7,-4],[14,0],[7,4]],'#30383c',1,'#c6ceca');
 round(c,-8,-4,3,8,1,color);stroke(c,-4,-2,6,-2,'#e5e8dd',1);
 ellipse(c,-11,0,2.5,2.8,'#fff6d0');
 if(q.capture||q.returned){
  c.shadowColor=color;c.shadowBlur=6;c.strokeStyle=color;c.lineWidth=1.2;
  c.beginPath();c.ellipse(0,0,15,10,0,0,2*Math.PI);c.stroke();
 }
 c.restore();
}
function jackPaintEffects(c,g,offset){
 const e=jackEncounter(g);if(!e||e.jack.escaped)return;
 const s=e.jack,d=s.drone,f=g.frame;
 for(const m of s.attacks){
  const age=f-m.at,x=e.x-offset,y=FLOOR-e.y;
  // A short orange ignition trace makes the flamethrower's locked direction
  // readable before the actual flame. It is not damage or a new attack phase.
  if(m.id==='flame'&&m.stage==='tell'&&age>=10){
   const o=jackDronePart(g,d,'flame','nozzle'),sx=o.x-offset,sy=FLOOR-o.y;
   const glow=clamp((age-10)/14,0,1);
   c.save();c.globalAlpha=.6*glow;c.strokeStyle='#ffae52';c.lineWidth=1.6;
   c.setLineDash([6,10]);c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+m.flameDir*305,FLOOR-m.flameY);c.stroke();
   c.setLineDash([]);c.shadowColor='#ffad45';c.shadowBlur=9;
   ellipse(c,sx,sy,4+glow*2,4,'#ffb65c');c.restore();
  }
  if(m.stage!=='active')continue;
  if(m.id==='flame'&&m.flame){
   const a=m.flame,sx=a.x-offset,sy=FLOOR-a.y,tx=a.tx-offset,ty=FLOOR-a.ty;
   c.save();c.globalCompositeOperation='screen';
   const gradient=c.createLinearGradient(sx,sy,tx,ty);
   gradient.addColorStop(0,'#fff7be');gradient.addColorStop(.22,'#ffd449b0');gradient.addColorStop(.6,'#ff91337a');gradient.addColorStop(1,'#d8451400');
   c.fillStyle=gradient;c.beginPath();c.moveTo(sx,sy-4);
   c.quadraticCurveTo((sx+tx)/2,(sy+ty)/2-20,tx,ty-35);
   c.quadraticCurveTo(tx+(tx-sx)*.05,ty,tx,ty+34);
   c.quadraticCurveTo((sx+tx)/2,(sy+ty)/2+20,sx,sy+4);c.closePath();c.fill();
   for(let i=0;i<28;i++){
    const t=((age*3.1+i*11)%100)/100,xx=sx+(tx-sx)*t,yy=sy+(ty-sy)*t+Math.sin(i*7+age*.25)*(3+t*23),r=4+13*t;
    const puff=c.createRadialGradient(xx,yy,0,xx,yy,r*1.8);
    puff.addColorStop(0,i%3===0?'#fff6c2a0':'#ffab38b0');puff.addColorStop(.46,'#ff64185a');puff.addColorStop(1,'#fb420600');c.fillStyle=puff;
    c.fillRect(xx-r*1.8,yy-r*1.8,r*3.6,r*3.6);
   }
   c.restore();
  }
  if(m.id==='lasers'||m.id==='overdrive'){
   const t=age%(JACK_TAYLOR.laserLock+JACK_TAYLOR.laserVolley),tx=m.tx-offset,ty=FLOOR-m.ty;
   if(t<JACK_TAYLOR.laserLock){
    jackPaintLaserReticle(c,tx,ty,t);
   }else {
    const o=jackDronePart(g,d,'fire','muzzle');
    for(let i=0;i<4;i++)jackBeam(c,o.x-offset+i*3,FLOOR-o.y,tx+(i-1.5)*19,ty+Math.sin(i*4+t*.7)*17,'#65eaffb3',4);
   }
  }
  if(m.id==='missiles'){
   const shotAge=age<JACK_TAYLOR.missileShotGap?age:age-JACK_TAYLOR.missileShotGap;
   if(shotAge<4){
    const o=jackDronePart(g,d,'fire','muzzle'),alpha=1-shotAge/4;
    c.save();c.globalAlpha=alpha;c.shadowBlur=12;c.shadowColor='#ffad45';
    ellipse(c,o.x-offset,FLOOR-o.y,5+shotAge*2,4+shotAge,'#fff2bd');c.restore();
   }
  }
  if(m.id==='heal')jackPaintHealRay(c,g,e,d,m,offset);
  if(m.id==='taser')jackPaintTaser(c,g,m,age,offset);
  if(m.id==='emp')jackPaintEmpPulse(c,g,m,age,offset);
  if(m.id==='counter')jackPaintWristShot(c,g,m,offset);
 }
 for(const q of s.missiles)jackPaintMissile(c,g,q,offset);
 for(const q of s.effects){
  const t=(f-q.at)/q.life,x=q.x-offset,y=FLOOR-q.y;
  c.save();c.globalAlpha=1-t;c.lineWidth=2;
  if(q.id==='spark')jackSpark(c,x,y,28*t,f,q.color);
  else if(q.id==='missileBurst'){
   const r=6+24*t;
   c.shadowColor=q.color;c.shadowBlur=8;
   c.strokeStyle=q.color;c.lineWidth=2*(1-t)+.5;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   ellipse(c,x,y,Math.max(1,11*(1-t)),Math.max(1,8*(1-t)),'#fff1cc');
   jackSpark(c,x,y,r,f,q.color);
  }else if(q.id==='healFade'){
   for(let i=0;i<10;i++)ellipse(c,x+Math.sin(i*7)*(28+16*t),y-20-i*12-16*t,1.6,3,q.color);
  }else jackHex(c,x,y,20+57*t,28+55*t,q.color);
  c.restore();
 }
}
function jackUpperHudVisible(g,e){
 return e.hp>0||e.jack.escaped||g.frame-e.jack.defeatAt<JACK_TAYLOR.kneel;
}
function jackHUD(c,g){
 const e=jackEncounter(g),p=g.p,s=e.jack,d=s.drone,f=g.frame;
 if(jackUpperHudVisible(g,e)){
 round(c,22,18,240,65,8,'#141b22ec');text(c,'REINA   '+Math.ceil(p.hp)+' / '+p.max+' HP',38,41,13,'#fff4e8','left',true);text(c,GEM[g.currentGem()].name??g.currentGem(),38,66,12,GEM[g.currentGem()].color);
 round(c,318,18,426,68,8,'#141b22ec');text(c,'REAR LOADING YARD',531,40,13,'#d7c095','center',true);
 text(c,'Jack Taylor · '+['Engineer','Overclock','Desperate'][s.phase-1],531,65,18,'#fff4e8','center',true);
 round(c,765,18,333,91,8,'#141b22ec');text(c,'JACK TAYLOR',781,39,13,'#fff4e8','left',true);text(c,Math.ceil(e.hp)+' / '+e.max,1083,39,12,'#fff4e8','right',true);
 round(c,781,47,301,8,3,'#674649');
 if(e.hp>0)round(c,781,47,301*e.hp/e.max,8,3,'#ef7858');
 if(s.attacks.some(m=>m.id==='heal'&&m.stage==='active')&&s.healAmount>0)round(c,781+301*(e.hp-s.healAmount)/e.max,47,301*s.healAmount/e.max,8,3,'#8bffa0');
 const up=jackShieldUp(g,e)||s.phaseUntil>f,heat=jackHeatLimit(g,e);
 text(c,s.overheatUntil>f?'SHIELD OVERHEATED':up?'SHIELD UP':'SHIELD DOWN',781,72,11,s.overheatUntil>f?'#fc7952':up?'#ffcb66':'#b6c3ca','left',true);
 for(let i=0;i<heat;i++)round(c,1000+i*(80/heat),62,80/heat-2,9,2,i<s.heat?'#ffc34f':'#454b4d');
 text(c,d.hp>0?'DRONE  '+Math.ceil(d.hp)+' / '+d.max:'DRONE DOWN  '+Math.ceil(Math.max(0,d.jackDrone.downUntil-f)/60)+'s',781,94,11,'#b9eaff','left',true);
 }
 const prompt=s.escaped?'Rear Loading Yard clear · Continue right to Skyrail Landing':!e.hp?(f-s.defeatAt<90?'Jack is defeated.':'Jack: This isn’t over.') : f<s.introUntil?(f-s.introAt<100?'A drone intercepts Reina.':f-s.introAt<190?'Jack: Another human?':f-s.introAt<280?'Jack: I built this factory and its machines.':'Jack: Torraine has no idea what is coming.')+'   ·   Attack / Jump to skip':p.jackCancelledUntil>f?'EMP · Storm and Magnetic locked '+Math.ceil((p.jackCancelledUntil-f)/60)+'s':s.attacks.some(m=>m.id==='heal'&&m.stage==='active')?'Healing ray · Close in to interrupt it':s.overheatUntil>f?'Shield overloaded · Attack now':s.staggerUntil>f?'Shield broken · Attack now':'Read his wrist tells · Strike during recovery or from behind';
 round(c,165,H-52,790,33,8,'#141b22ec');text(c,prompt,W/2,H-31,13,'#fff4e8','center',true);
}

function jackLimitReina(g,from,to){
 const e=jackEncounter(g),p=g.p;
 if(!e?.hp||p.y>=e.y+135||p.y+140<e.y||p.move?.id==='dodge'||isDenko(p.move))return to;
 const side=Math.sign(from-e.x);if(!side)return to;
 const edge=e.x+side*50;
 if((from-edge)*side>=0&&(to-edge)*side<0)return edge;
 return to;
}
