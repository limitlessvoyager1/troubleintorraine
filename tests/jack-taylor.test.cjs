const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={Glade,JACK_TAYLOR,JACK_MANIFESTS,jackEncounter,jackShieldUp,jackHeatLimit,jackBegin,jackChoose,jackGap,jackPose,jackDronePose,jackDronePart,jackUpdateDrone,jackDroneDrawY,jackBodyPart,jackTaserProngs,jackLaserHit,jackPaintLaserReticle,jackPaintHealRay,jackEmpBand,jackEmpHit,jackWristBeamHit,jackPaintEmpPulse,jackPaintWristShot,jackTrackPose,jackPoseMix,jackPaintShield,jackUpperHudVisible,jackJump,jackTickMissiles,jackMagneticInput,jackCaptureHand,jackReturnPose,heroKey,jackLimitReina,ruinsWorld,FACTORY_AREA,FACTORY_MAIN_ROUTE,factoryRouteStep};',context);
const a=context.api,C=a.JACK_TAYLOR,forms=['normal','fire','ice','storm','magnetic','earth'];
for(const [key,folder] of [['jackTaylor','jack-taylor'],['jackDrone','jack-drone']])a.JACK_MANIFESTS[key]=JSON.parse(fs.readFileSync(path.join(dist,'assets',folder,'manifest.json')));
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick();};
function place(g,x,y=0){Object.assign(g.p,{x,y,floorY:0,vy:0,recoil:0,speed:0,face:1,transform:null,down:0,stagger:0,move:null});}
function fixture(form='normal',gap=240){
 const g=new a.Glade({start:'factory',factoryArea:15,gem:form,gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
 const e=g.d,s=e.jack,d=s.drone;
 g.actionInput('attack',true);g.actionInput('attack',false); // skip the actual entrance
 s.next=g.frame+100000;e.x=a.ruinsWorld(660);e.face=-1;
 place(g,e.x-gap);g.ruins.protected=0;g.p.burn=null;
 return {g,e,s,d};
}
const hit=(g,e,damage=10,element='normal',name='Sword',dir=1,source=null)=>g.applyDamage(e,damage,0,dir,name,0,element,0,source);
function start(g,e,id){const c=C.attacks[id];if(id==='reinforce'||['taser','counter','emp','heal'].includes(id))e.jack.phase=2;if(id==='overdrive')e.jack.phase=3;if(id==='heal')e.hp=400;const m=a.jackBegin(g,e,id);assert(m,id+' starts');return {m,c};}
function random(value,fn){const saved=context.Math.random;context.Math.random=()=>value;try{return fn();}finally{context.Math.random=saved;}}
test('Jack occupies the new Factory checkpoint, with the old Landing index preserved and an initially locked exit',()=>{
 const {g,e,d}=fixture();assert.equal(a.FACTORY_AREA[9].next,15);assert.equal(a.FACTORY_AREA[15].next,10);assert.equal(a.FACTORY_AREA[15].name,'Rear Loading Yard');assert.equal(e.hp,900);assert.equal(d.hp,60);
 assert(g.visibleEnemies().includes(e));assert(g.visibleEnemies().includes(d));assert(g.encounterLocked());
});
test('all six forms: shield blocks front melee and arrows, passes rear melee and arrows, in either facing',()=>{
 for(const form of forms)for(const facing of [-1,1]){
  const {g,e,s}=fixture(form);e.face=facing;place(g,e.x+facing*120);
  assert(a.jackShieldUp(g,e));assert.equal(hit(g,e,10,form,'Sword',-facing),false);assert.equal(e.hp,900);
  assert.equal(hit(g,e,10,form,'Charged Arrows',-facing,{style:'arrow',x:e.x}),false);assert.equal(e.hp,900);assert.equal(s.heat,2);
  place(g,e.x-facing*120);
  assert(hit(g,e,10,form,'Sword',facing));assert(hit(g,e,10,form,'Arrows',facing,{style:'arrow',x:e.x}));assert.equal(e.hp,880);
 }
});
test('shield overload thresholds: eight normally, four with grounded drone; unavailable exactly 180 frames',()=>{
 for(const down of [false,true]){
  const {g,e,s,d}=fixture();if(down)assert(hit(g,d,60));const limit=down?4:8;
  for(let i=1;i<=limit;i++){assert.equal(hit(g,e),false);assert.equal(e.hp,900);assert.equal(s.heat,i===limit?0:i);}
  const until=s.overheatUntil;assert.equal(until-g.frame,C.overheat);assert(!a.jackShieldUp(g,e));assert(hit(g,e,10));assert.equal(e.hp,890);
  g.options.ai='idle';tick(g,179);assert(!a.jackShieldUp(g,e));tick(g,1);assert(a.jackShieldUp(g,e));
 }
});
test('shield heat cools one increment per 90 quiet frames',()=>{
 const {g,e,s}=fixture();g.options.ai='idle';for(let i=0;i<3;i++)hit(g,e);
 tick(g,89);assert.equal(s.heat,3);tick(g,1);assert.equal(s.heat,2);tick(g,90);assert.equal(s.heat,1);tick(g,90);assert.equal(s.heat,0);
});
test('each attack recovery opens the front shield, including drone overdrive and reinforcement',()=>{
 for(const id of Object.keys(C.attacks)){
  const {g,e,s}=fixture();g.options.heroHP=true;
  const {m,c}=start(g,e,id);g.p.x=e.x-420;
  tick(g,c.tell+c.active);
  assert.equal(m.stage,'recover',id);assert(s.attacks.includes(m),id+' remains in recovery');assert(!a.jackShieldUp(g,e),id);
  const old=e.hp;assert(hit(g,e,1),'front hit after '+id);assert.equal(e.hp,old-1,id);
  tick(g,c.recover);assert(!s.attacks.includes(m),id+' recovery ends');
 }
});
test('a Magnetic R2/E input returns a missile; shield breaks and Jack staggers for 150 frames',()=>{
 const {g,e,s}=fixture('magnetic',220);const {c}=start(g,e,'missiles');tick(g,c.tell+2);
 assert(s.missiles.length);assert.equal(s.missiles[0].returned,false);
 const q=s.missiles[0];place(g,q.x-160);g.actionInput('unique',true);g.actionInput('unique',false);assert(q.returned);
 const old=e.hp;for(let i=0;i<80&&e.hp===old;i++)tick(g,1);
 assert.equal(e.hp,old-C.attacks.missiles.damage);assert.equal(s.staggerUntil-g.frame,150);assert(!a.jackShieldUp(g,e));
 g.options.ai='idle';tick(g,149);assert(!a.jackShieldUp(g,e));tick(g,1);assert(a.jackShieldUp(g,e));
});
test('drone is element-proof, plain sword/arrow damage grounds it for 360 frames and disables commands',()=>{
 const {g,e,s,d}=fixture();for(const form of forms.slice(1)){
  assert.equal(hit(g,d,10,form),false);assert.equal(hit(g,d,10,form,'Arrows'),false);
 }
 assert.equal(d.hp,60);assert(hit(g,d,15,'normal','Arrows'));assert(hit(g,d,45,'normal','Sword'));
 assert.equal(d.hp,0);assert.equal(d.jackDrone.downUntil-g.frame,360);assert.equal(a.jackHeatLimit(g,e),4);assert(!g.visibleEnemies().includes(d));
 for(const [id,c] of Object.entries(C.attacks))if(c.drone)assert.equal(a.jackBegin(g,e,id),null,id);
 g.options.ai='idle';tick(g,359);assert.equal(d.hp,0);tick(g,1);assert.equal(d.hp,60);assert.equal(a.jackHeatLimit(g,e),8);
});
test('laser reticle locks for 48 frames, delivers one 16 HP hit, and misses on escape',()=>{
 for(const evade of [false,true]){
  const {g,e}=fixture();const {m,c}=start(g,e,'lasers');tick(g,c.tell);const locked=m.tx;
  tick(g,47);assert.equal(g.p.hp,100);
  if(evade)place(g,locked-110);
  tick(g,1);assert.equal(g.p.hp,evade?100:84);
  tick(g,30);assert.equal(g.p.hp,evade?100:84);
 }
});
test('heal choice requires less than 50% HP, distance or grounded knockdown, cooldown and live drone',()=>random(0,()=>{
 const {g,e,s,d}=fixture('normal',440);e.hp=450;s.phase=2;
 assert.notEqual(a.jackChoose(g,e),'heal');assert.equal(a.jackBegin(g,e,'heal'),null);
 e.hp=449;assert.equal(a.jackChoose(g,e),'heal');
 place(g,e.x-180);assert.notEqual(a.jackChoose(g,e),'heal');g.p.down=g.frame+10;assert.equal(a.jackChoose(g,e),'heal');
 g.p.y=80;assert.notEqual(a.jackChoose(g,e),'heal');place(g,e.x-440);
 s.healReady=g.frame+1;assert.notEqual(a.jackChoose(g,e),'heal');assert.equal(a.jackBegin(g,e,'heal'),null);s.healReady=0;
 hit(g,d,60);assert.notEqual(a.jackChoose(g,e),'heal');
}));
test('full heal ticks exactly nine HP every five frames up to 270, then 900 frame cooldown',()=>{
 const {g,e,s}=fixture('normal',440);const {m,c}=start(g,e,'heal');
 tick(g,c.tell+4);assert.equal(e.hp,400);
 tick(g,1);assert.equal(e.hp,409);
 tick(g,145);assert.equal(e.hp,670);assert.equal(s.healAmount,270);assert.equal(m.stage,'recover');assert.equal(s.healReady-g.frame,900);
 tick(g,30);assert.equal(e.hp,670);
});
test('healing fizzes arrows in every form; a melee/element hit or knocking down the drone interrupts it with 480 cooldown',()=>{
 for(const form of forms){
  const {g,e,s}=fixture(form,440);const {m,c}=start(g,e,'heal');tick(g,c.tell+10);const hp=e.hp;
  assert.equal(hit(g,e,10,form,'Charged Arrows'),false);assert.equal(e.hp,hp);assert.equal(m.stage,'active');
  assert(hit(g,e,10,form,'Sword'));assert.equal(e.hp,hp-10);assert.equal(m.stage,'recover');assert.equal(s.healReady-g.frame,480);
 }
 const {g,e,s,d}=fixture('normal',440);const {m,c}=start(g,e,'heal');tick(g,c.tell+10);hit(g,d,60);assert(!s.attacks.some(q=>q.id==='heal'&&q.stage==='active'));assert.equal(s.healReady-g.frame,480);
});
test('EMP cancels only storm and magnetic and locks only those two forms exactly 300 frames',()=>{
 for(const form of forms){
  const {g,e}=fixture(form,100);const {c}=start(g,e,'emp');tick(g,c.tell+c.active);
  const cancelled=['storm','magnetic'].includes(form);
  if(cancelled){
   assert.equal(g.currentGem(),'normal');assert(g.p.jackCancelledUntil>g.frame);
   for(const wanted of ['storm','magnetic']){g.activate(wanted);assert.equal(g.currentGem(),'normal');}
   g.activate('fire');assert.equal(g.currentGem(),'fire');
   g.frame=g.p.jackCancelledUntil-1;g.activate(form);assert.equal(g.currentGem(),'fire');
   g.frame++;g.activate(form);assert.equal(g.currentGem(),form);
  }else{assert.equal(g.currentGem(),form);assert(!g.p.jackCancelledUntil);}
 }
});
test('EMP can be jumped; AI requires eight seconds in storm or magnetic and enforces 600 frame cooldown',()=>{
 const {g,e,s}=fixture('storm',200);s.phase=2;g.gem.begun=g.frame;assert.notEqual(a.jackChoose(g,e),'emp');g.gem.begun=g.frame-480;assert.equal(a.jackChoose(g,e),'emp');
 const {c}=start(g,e,'emp');assert.equal(s.empReady-g.frame,600);assert.notEqual(a.jackChoose(g,e),'emp');
 tick(g,c.tell-1);g.p.y=160;g.p.vy=0;tick(g,c.active+1);assert.equal(g.currentGem(),'storm');
});
test('phase thresholds and once-only reinforcement, no phase downgrade after a heal',()=>{
 const {g,e,s}=fixture();e.hp=586;tick(g,1);assert.equal(s.phase,1);
 e.hp=585;tick(g,1);assert.equal(s.phase,2);assert.equal(s.phaseUntil-g.frame,40);
 assert.equal(hit(g,e,10),false);
 tick(g,39);assert.equal(g.extraGuards.length,0);tick(g,1);assert.equal(g.extraGuards.length,1);assert(s.guardCalled);
 g.options.heroHP=true;tick(g,32);e.hp=730;tick(g,1);assert.equal(s.phase,2);
 e.hp=270;tick(g,1);assert.equal(s.phase,3);assert.equal(s.phaseUntil-g.frame,40);tick(g,40);assert.equal(g.extraGuards.length,1);
});
test('overdrive commands just once in phase three and ends with a 480 frame drone outage',()=>{
 const {g,e,s,d}=fixture('normal',240);assert.equal(a.jackBegin(g,e,'overdrive'),null);
 g.options.heroHP=true;s.phase=3;const {c}=start(g,e,'overdrive');tick(g,c.tell+c.active);
 assert(s.overdrive);assert.equal(d.hp,0);assert.equal(d.jackDrone.downUntil-g.frame,480);
 tick(g,480);assert.equal(d.hp,60);assert.notEqual(a.jackChoose(g,e),'overdrive');assert.equal(a.jackBegin(g,e,'overdrive'),null);
});
test('long rush reaches a target at the end of the 200–400 px launch range, but can be evaded',()=>{
 for(const evade of [false,true]){
  const {g,e}=fixture('normal',390);const {c}=start(g,e,'rush');
  tick(g,c.tell-1);if(evade){g.p.y=185;g.p.vy=0;}
  tick(g,c.active+2);assert.equal(g.p.hp,evade?100:88);
 }
});
test('phase gap and mercy/guard modifiers, plus drone variety',()=>random(0,()=>{
 const {g,e,s}=fixture();assert.equal(a.jackGap(g,e),120);s.phase=2;assert.equal(a.jackGap(g,e),90);
 g.p.hp=24;assert.equal(a.jackGap(g,e),110);g.extraGuards.push(g.makeClockworkGuard(a.ruinsWorld(900)));assert.equal(a.jackGap(g,e),140);
 place(g,e.x-450);s.droneHistory=['missiles','missiles'];assert.notEqual(a.jackChoose(g,e),'missiles');
}));
test('defeat locks exit during 90 frame kneel and 120 frame carry, is safe from damage, then leaves through existing Skyrail Landing',()=>{
 const {g,e,s,d}=fixture();place(g,e.x+120);assert(hit(g,e,900));assert.equal(e.hp,0);assert(g.encounterLocked());assert.equal(a.jackPose(g,e)[0],'kneel');
 assert.equal(hit(g,e,10),false);assert.equal(hit(g,d,60),false);
 tick(g,89);assert.equal(a.jackPose(g,e)[0],'kneel');tick(g,1);assert.equal(a.jackPose(g,e)[0],'escape');assert.equal(a.jackDronePose(g,d)[0],'carry');assert(g.encounterLocked());
 tick(g,119);assert(g.encounterLocked());tick(g,1);assert(s.escaped);assert(e.ruinsHidden&&d.ruinsHidden);assert(!g.encounterLocked());
 place(g,a.ruinsWorld(1090));tick(g,1);assert.equal(g.ruins.area,10);
});

test('a rush remains forward-moving when Reina dodges through the attacker',()=>{
 const {g,e}=fixture('normal',300);const {m,c}=start(g,e,'rush');
 tick(g,c.tell+3);const x=e.x;place(g,e.x+100);
 tick(g,4);assert((e.x-x)*m.dir>=0,'the charge never snaps backwards');
});
test('four blocked hits trigger the phase-two counter before the ordinary gap expires',()=>{
 const {g,e,s}=fixture();e.hp=500;s.phase=2;
 for(let i=0;i<4;i++)assert.equal(hit(g,e,1),false);
 tick(g,1);assert(s.attacks.some(m=>m.id==='counter'));
});
test('the phase-three overlap is one drone command and at most one baton combo',()=>{
 const {g,e,s}=fixture('normal',100);s.phase=3;e.hp=250;g.options.heroHP=true;
 const {c}=start(g,e,'lasers');tick(g,c.tell+1);
 assert.equal(s.attacks.filter(m=>C.attacks[m.id].drone).length,1);
 assert.equal(s.attacks.filter(m=>m.id==='combo').length,1);
 assert.equal(a.jackBegin(g,e,'flame'),null);
});
test('the live player attack input hits Jack during an opening',()=>{
 const {g,e}=fixture('normal',105);const {m,c}=start(g,e,'lasers');
 g.options.heroHP=true;tick(g,c.tell+c.active);assert.equal(m.stage,'recover');
 place(g,e.x-105);g.actionInput('attack',true);g.actionInput('attack',false);
 tick(g,25);assert(e.hp<900,'the real player attack path reduces Jack HP');
});

test('scrap from a defeated guard on the raised dock falls with finite coordinates and effects',()=>{
 const {g}=fixture();const scrap={kind:'metal',metal:true,x:a.ruinsWorld(940),y:90};
 g.looseObjects.push(scrap);
 for(let i=0;i<60;i++)g.updateLooseObjects();
 assert(Number.isFinite(scrap.x));assert.equal(scrap.y,0);
 assert.equal(scrap.vx,0);assert.equal(scrap.vy,0);assert(Number.isFinite(scrap.angle));
 assert(g.effects.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.y)));
});

test('the wrist presses the button during the tell, lowers once, then stays neutral through drone recovery',()=>{
 for(const id of ['flame','missiles','lasers','emp','overdrive','reinforce']){
  const {g,e}=fixture();g.options.heroHP=true;
  const {c}=start(g,e,id);
  tick(g,c.tell-1);const [key,index]=a.jackPose(g,e);assert.equal(key,'wrist');assert(index>=4&&index<8,id);
  const mark=a.jackBodyPart(g,e,'wrist',null);
  assert(mark&&Number.isFinite(mark.x)&&Number.isFinite(mark.y),id);
  tick(g,1);const lower=a.jackPose(g,e);assert.equal(lower[0],'wrist');assert(lower[1]>=8);
  tick(g,c.active+c.recover-2);
  assert.equal(a.jackPose(g,e)[0],'idle',id+' does not repeat the wrist command');
 }
});
test('combo takes a short windup step into contact, but does not hit past the visible baton',()=>{
 for(const evade of [false,true])for(const face of [-1,1]){
  const {g,e}=fixture();e.face=face;place(g,e.x+face*143);
  const {m,c}=start(g,e,'combo'),x=e.x;
  tick(g,c.tell-1);assert((e.x-x)*face>0,'moves forward');assert((e.x-x)*face<=C.comboStep*c.tell);
  place(g,e.x+face*(evade?C.comboReach+35:90));
  tick(g,1);assert.equal(g.p.hp,evade?100:94);
 }
});
test('dock jump keeps takeoff and landing cels planted; rush off the dock falls instead of teleporting',()=>{
 const {g,e}=fixture();
 a.jackJump(g,e,a.ruinsWorld(940),90);
 tick(g,C.dockWindup-1);assert.equal(e.y,0);assert(a.jackPose(g,e)[1]<2);
 tick(g,10);assert(e.y>0);assert(a.jackPose(g,e)[1]>=2);
 tick(g,C.dockJump-C.dockWindup-9);
 assert.equal(e.y,90);assert.equal(e.floorY,90);assert.equal(e.jack.jump,null);
 e.x=a.ruinsWorld(860);e.face=-1;place(g,a.ruinsWorld(500));
 const {c}=start(g,e,'rush');tick(g,c.tell);assert.equal(e.floorY,0);assert.equal(e.y,90);
 tick(g,1);assert(e.y>0&&e.y<90);
 tick(g,10);assert.equal(e.y,0);
});
test('downed drone never penetrates the floor or dock and settles exactly on the surface',()=>{
 for(const dock of [false,true]){
  const {g,e,d}=fixture();d.x=a.ruinsWorld(dock?940:500);d.y=200;
  hit(g,d,60);
  const ground=dock?90:0;
  for(let f=0;f<=55;f++){
   const [key,index]=a.jackDronePose(g,d),box=a.JACK_MANIFESTS.jackDrone.moves[key].registration[Math.floor(index)].box;
   const bottom=a.jackDroneDrawY(g,d,key,index)+(box[3]-192)*150/195;
   assert(bottom<=477-ground+.001);
   if(f>=35)assert(Math.abs(bottom-(477-ground))<.001);
   tick(g,1);
  }
 }
});
test('all live drone firing poses stay below HUD, including high dock commands',()=>{
 for(const id of ['flame','missiles','lasers','heal','overdrive']){
  const {g,e,d}=fixture();e.x=a.ruinsWorld(940);e.y=e.floorY=90;g.p.x=e.x-420;g.options.heroHP=true;
  const {c}=start(g,e,id);
  for(let i=0;i<c.tell+c.active;i++){
   tick(g,1);if(!d.hp)break;
   const [k,n]=a.jackDronePose(g,d),box=a.JACK_MANIFESTS.jackDrone.moves[k].registration[Math.floor(n)].box;
   const pivot=a.jackDroneDrawY(g,d,k,n),top=Math.min(pivot+(box[1]-192)*150/195,pivot-56);
   assert(top>=109,id+' at '+i+' touches HUD');
  }
 }
});
test('the upper HUD clears the escape flight, but the exit stays locked until Jack leaves',()=>{
 const {g,e}=fixture();place(g,e.x+120);hit(g,e,900);
 assert(a.jackUpperHudVisible(g,e));tick(g,C.kneel);
 assert(!a.jackUpperHudVisible(g,e));assert(g.encounterLocked());
 tick(g,C.escape);assert(a.jackUpperHudVisible(g,e));assert(!g.encounterLocked());
});
test('a finishing hit during a dock leap lands before the full kneel and escape',()=>{
 for(const dock of [false,true]){
  const {g,e}=fixture();e.x=a.ruinsWorld(dock?940:660);e.y=170;e.floorY=0;place(g,e.x+60,e.y);
  assert(hit(g,e,900));const ground=dock?90:0,landing=e.jack.defeatAt;
  assert(landing>g.frame);assert.equal(a.jackPose(g,e)[0],'jump');assert(g.encounterLocked());
  tick(g,landing-g.frame-1);assert(e.y>ground);tick(g,1);
  assert.equal(e.y,ground);assert.equal(a.jackPose(g,e)[0],'kneel');
  tick(g,C.kneel-1);assert.equal(a.jackPose(g,e)[0],'kneel');tick(g,1);
  assert.equal(a.jackPose(g,e)[0],'escape');tick(g,C.escape);assert(!g.encounterLocked());
 }
});
test('a loss restarts the Factory yard from its entrance with a fresh boss and drone',()=>{
 const {g,e,s,d}=fixture();
 const entry=g.ruins.entry.x;
 place(g,e.x+120);hit(g,e,300);hit(g,d,60);
 assert(g.p.hp>0);g.applyDamage('hero',1000,0,-1,'Jack counter',0,'normal',0,e);
 assert.equal(g.p.hp,0);tick(g,40);
 assert.equal(g.ruins.area,15);assert.equal(g.p.hp,g.p.max);assert.equal(g.p.x,entry);
 assert.notEqual(g.d,e);assert.equal(g.d.hp,900);assert.equal(g.d.jack.drone.hp,60);
 assert.equal(g.d.jack.phase,1);assert.equal(g.d.jack.heat,0);assert(g.encounterLocked());
});
test('a seeded full normal-form input run defeats all three phases without health cheats',()=>{
 const {sim}=require('../tools/playtest-jack.cjs'),result=sim(15);
 assert.equal(result.result,'won');assert.equal(result.jack,0);assert(result.reina>0);
 assert.deepEqual(result.phases.map(p=>p[1]),[2,3]);
 assert.equal(result.events.reinforce,1);assert.equal(result.events.overdrive,1);
});

test('each real uncharged launcher shot adds just one shield heat increment and is consumed',()=>{
 for(const form of forms)for(const facing of [-1,1]){
  const {g,e,s}=fixture(form,250);g.options.ai='idle';
  e.face=facing;place(g,e.x+facing*250);g.p.face=-facing;
  g.actionInput('arrowTrigger',true);g.actionInput('arrowTrigger',false);
  tick(g,65);
  assert.equal(e.hp,900,form);
  assert.equal(s.heat,1,form+' facing '+facing);
  assert.equal(g.projectiles.length,0,form+' projectile absorbed on contact');
 }
});

test('one blocked melee window contributes one heat increment and cannot damage on the frame it overheats',()=>{
 for(const limit of [0,7]){
  const {g,e,s}=fixture('normal',105);g.options.ai='idle';s.heat=limit;s.heatAt=g.frame;
  g.actionInput('attack',true);g.actionInput('attack',false);
  tick(g,14);
  assert.equal(s.heat,limit===7?0:1);
  assert.equal(e.hp,900);
  if(limit===7)assert(s.overheatUntil>g.frame);
 }
});

test('real normal and charged wrist-launcher shots in every form fizzle during the healing ray',()=>{
 for(const form of forms)for(const charged of [false,true]){
  const {g,e,s}=fixture(form,250);
  const {m,c}=start(g,e,'heal');tick(g,c.tell);
  g.actionInput('arrowTrigger',true);
  if(charged)tick(g,65);
  g.actionInput('arrowTrigger',false);
  assert(g.p.move?.id=== (charged?'power':'shot'),form+' launcher started');
  let fizzled=false;
  for(let i=0;i<70&&m.stage==='active';i++){
   tick(g,1);
   if(s.effects.some(q=>q.id==='shell'&&q.color==='#a4ffd2'))fizzled=true;
  }
  assert(fizzled,form+' '+(charged?'charged':'normal')+' shot was actually intercepted');
  assert.equal(m.stage,'active',form);
  assert.equal(e.hp,400+s.healAmount,form+' ray heals with no launcher damage');
  assert.equal(s.healReady,0,form);
  assert.equal(g.projectiles.length,0,form+' projectile absorbed');
 }
});

test('a normal-tagged physical attack from an elemental form cannot bypass the drone shell',()=>{
 const {g,e,d}=fixture('magnetic');
 assert.equal(hit(g,d,40,'normal','Kusabi Otoshi',1,{form:'magnetic'}),false);
 assert.equal(d.hp,60);
 assert(hit(g,d,15,'normal','Sword',1,{form:'normal'}));
 assert.equal(d.hp,45);
});

test('Magnetic missile capture cannot be triggered while Reina is knocked down or stunned',()=>{
 for(const condition of ['down','stagger']){
  const {g,e,s}=fixture('magnetic',220);const {c}=start(g,e,'missiles');
  tick(g,c.tell+2);const q=s.missiles[0];assert(q);
  place(g,q.x-160);g.p[condition]=g.frame+20;
  g.actionInput('unique',true);g.actionInput('unique',false);
  assert(!q.returned,condition);
  g.p[condition]=0;
  g.actionInput('unique',true);g.actionInput('unique',false);
  assert(q.returned,condition);
 }
});

test('the actual no-cheat route jumps both Hangar wires, beats Jack, and walks into Skyrail Landing',()=>{
 const {sim}=require('../tools/playtest-jack.cjs'),result=sim(23,false,true);
 assert.equal(result.result,'won');
 assert.equal(result.entryHP,100);
 assert.equal(result.exitArea,10);
 assert(result.reina>0);
 assert.equal(result.events.reinforce,1);
 assert.equal(result.events.overdrive,1);
});

test('story progress includes the Yard before Landing without changing checkpoint IDs',()=>{
 assert.equal(a.factoryRouteStep(9),10);
 assert.equal(a.factoryRouteStep(15),11);
 assert.equal(a.factoryRouteStep(10),12);
 assert.equal(a.FACTORY_MAIN_ROUTE.length,12);
 assert.equal(a.FACTORY_AREA[15].name,'Rear Loading Yard');
});

test('actual airborne Normal arrows hit the shoulder drone; Fire arrows fizzle without damage',()=>{
 for(const form of ['normal','fire']){
  const {g,e,s,d}=fixture(form);
  g.options.ai='idle';e.face=-1;place(g,e.x+250);g.p.face=-1;
  tick(g,50); // let the drone settle into the real shoulder-follow position
  g.actionInput('jump',true);g.actionInput('jump',false);
  for(let i=0;i<60&&g.p.y<90;i++)tick(g,1);
  assert(g.p.y>=90,form+' jump');
  g.actionInput('arrowTrigger',true);g.actionInput('arrowTrigger',false);
  let impact=false;
  for(let i=0;i<65;i++){
   tick(g,1);
   if(s.effects.some(q=>q.id==='shell'&&q.color==='#b9eeff'))impact=true;
  }
  if(form==='normal')assert(d.hp<60,'real aerial Normal shot reaches drone');
  else {assert(impact,'real aerial Fire shot reaches shell');assert.equal(d.hp,60);}
 }
});

test('passive pose crossfades last two simulation ticks, including loop wraps and walk transitions',()=>{
 const g={frame:40},e={face:-1};
 const track=(form,key,n)=>a.jackTrackPose(g,e,form,[key,n]);
 const mix=(form,key,n)=>a.jackPoseMix(g,e,form,key,n);
 track('jackTaylor','idle',11.9);g.frame++;
 track('jackTaylor','idle',0);assert.equal(mix('jackTaylor','idle',0),.24);
 g.frame++;track('jackTaylor','idle',.3);assert.equal(mix('jackTaylor','idle',.3),.12);
 g.frame++;assert.equal(mix('jackTaylor','idle',.5),0);
 track('jackTaylor','walk',4);assert.equal(mix('jackTaylor','walk',4),.24);
 assert.equal(mix('jackTaylor','block',0),0,'hit after tick must not retain an old pose');
 e.face=1;assert.equal(mix('jackTaylor','walk',4),0);
 track('jackTaylor','walk',4);assert.equal(mix('jackTaylor','walk',4),0);
 track('jackTaylor','walk',9);assert.equal(mix('jackTaylor','walk',9),0,'skipped cels must not blend');
});

test('baton, wrist, reaction and registered drone effect frames stay crisp',()=>{
 for(const [form,passive,keys] of [
  ['jackTaylor','idle',['baton-combo','baton-rush','wrist','wrist-laser','taser','block','hurt','heal','shield-break','knockdown','jump','kneel','escape']],
  ['jackDrone','hover',['fire','flame','heal','down','carry']]
 ]){
  const g={frame:5},e={face:1};
  for(const key of keys){
   a.jackTrackPose(g,e,form,[passive,0]);g.frame++;
   a.jackTrackPose(g,e,form,[key,0]);assert.equal(a.jackPoseMix(g,e,form,key,0),0,key);
   g.frame++;a.jackTrackPose(g,e,form,[key,1]);assert.equal(a.jackPoseMix(g,e,form,key,1),0,key);
   g.frame++;a.jackTrackPose(g,e,form,[passive,1]);assert.equal(a.jackPoseMix(g,e,form,passive,1),0,key+' recovery');
  }
  g.frame++;a.jackTrackPose(g,e,form,[passive,2]);assert.equal(a.jackPoseMix(g,e,form,passive,2),.24);
 }
});

test('shield brightness is limited to the outline, with a transparent fill and clipped hexagonal lattice',()=>{
 const strokes=[],fills=[],stack=[];
 const c={globalAlpha:.8,shadowBlur:9,lineWidth:3,clipped:false,vertices:[],
  save(){stack.push({globalAlpha:this.globalAlpha,shadowBlur:this.shadowBlur,lineWidth:this.lineWidth,clipped:this.clipped});},
  restore(){Object.assign(this,stack.pop());},
  beginPath(){this.vertices=[];},moveTo(x,y){this.vertices.push([x,y]);},lineTo(x,y){this.vertices.push([x,y]);},closePath(){},
  clip(){this.clipped=true;},
  fill(){fills.push({color:this.fillStyle,blur:this.shadowBlur});},
  stroke(){strokes.push({alpha:this.globalAlpha,blur:this.shadowBlur,clipped:this.clipped,v:this.vertices});}
 };
 a.jackPaintShield(c,100,100,0);
 assert.equal(fills.length,1);assert.equal(fills[0].blur,0);assert.equal(fills[0].color,'rgba(255,154,34,.10)');
 const lattice=strokes.filter(s=>s.clipped);assert.equal(lattice.length,63);
 assert(lattice.every(s=>s.blur===0&&s.alpha<=.4&&s.v.length===6));
 // Neighbouring hexagons use shared vertices, not overlaps or gaps.
 const neighbors=[lattice[0],lattice[9]];
 assert(neighbors[0].v.some(([x,y])=>neighbors[1].v.some(([xx,yy])=>Math.hypot(x-xx,y-yy)<1e-6)));
 assert(strokes.at(-1).blur>0);assert(!strokes.at(-1).clipped);
 assert.equal(c.globalAlpha,.8);assert.equal(c.shadowBlur,9);assert.equal(stack.length,0);
});

test('left-bracer heat meter has a registered anchor in idle, walk and both shielded reactions',()=>{
 const m=a.JACK_MANIFESTS.jackTaylor;
 for(const key of ['idle','walk','block','hurt']){
  const move=m.moves[key];
  assert.equal(move.registration.length,move.frames);
  for(const frame of move.registration){
   const [x,y]=frame.attachmentPoints.leftBracer,[l,t,r,b]=frame.box;
   assert(x>=l&&x<r&&y>=t&&y<b,key+' left-bracer registration lies inside the pose');
  }
 }
 for(const facing of [-1,1]){
  const {g,e}=fixture();e.face=facing;e.speed=0;
  const [key,n]=a.jackPose(g,e),[px,py]=m.moves[key].registration[Math.floor(n)].attachmentPoints.leftBracer;
  const p=a.jackBodyPart(g,e,'leftBracer',null);
  assert(Math.abs(p.x-(e.x+facing*(px-m.centerX)*178/232))<1e-8);assert(Math.abs(p.y-(e.y+(m.baseline-py)*178/232))<1e-8);
 }
});

function reinforcement(g,e){
 const {c}=start(g,e,'reinforce');tick(g,c.tell);
 const guard=g.extraGuards[0];assert(guard?.jackReinforcement);
 g.options.ai='idle';return guard;
}
test('the summoned Clockwork Guard lands on the dock and falls onto the yard when stepping off either edge',()=>{
 for(const edge of [850,1030]){
  const {g,e}=fixture(),guard=reinforcement(g,e),dir=edge===850?-1:1;
  assert.equal(guard.floorY,90);
  guard.x=a.ruinsWorld(edge-dir*2);
  g.moveClockwork(guard,dir*240);
  assert.equal(guard.floorY,0);assert.equal(guard.y,90,'no snap down');
  tick(g,1);assert(guard.y<90&&guard.y>0);
  tick(g,45);assert.equal(guard.y,0);assert.equal(guard.vy,0);
  // A guard below the one-way platform does not snap back up.
  guard.x=a.ruinsWorld(edge+dir*2);g.moveClockwork(guard,-dir*240);tick(g,1);
  assert.equal(guard.floorY,0);assert.equal(guard.y,0);
  // An airborne guard can land on the deck again, from above.
  guard.x=a.ruinsWorld(940);guard.y=110;guard.vy=-90;tick(g,20);
  assert.equal(guard.y,90);assert.equal(guard.floorY,90);
 }
});
test('a reinforcement knocked off the dock by a real sword hit falls instead of floating',()=>{
 const {g,e}=fixture(),guard=reinforcement(g,e);
 guard.x=a.ruinsWorld(852);place(g,guard.x+100,90);g.p.floorY=90;g.p.face=-1;
 g.actionInput('attack',true);g.actionInput('attack',false);
 tick(g,24);assert(guard.hp<guard.max,'actual sword damage');
 assert(guard.x<a.ruinsWorld(850),'knockback crossed the dock edge');
 assert.equal(guard.floorY,0);
 tick(g,45);assert.equal(guard.y,0);
});
test('the guard saw falls off a raised dock, but a grounded saw does not snap onto its top',()=>{
 const {g,e}=fixture(),guard=reinforcement(g,e);
 place(g,a.ruinsWorld(100));g.options.heroHP=true;
 for(const [x,dir,y,expected] of [[852,-1,106,16],[840,1,16,16]]){
  const q={style:'clockworkSaw',name:'Ground Saw',owner:guard,hostile:true,x:a.ruinsWorld(x),y,dir,speed:500,life:100};
  g.projectiles.push(q);
  g.updateClockworkProjectile(q);
  assert(q.y<=y&&q.y>=expected);
  if(y>expected)assert(q.y<y&&q.y>expected,'starts falling without snapping');
  for(let i=0;i<42;i++)g.updateClockworkProjectile(q);
  assert.equal(q.y,expected);
 }
});
test('defeating Jack clears any hostile reinforcement projectiles before the escape',()=>{
 const {g,e}=fixture(),guard=reinforcement(g,e);
 e.jack.phaseUntil=0;e.jack.attacks=[];
 const playerShot={style:'arrow',life:30,x:g.p.x,y:100};
 const guardShots=['clockworkSaw','clockworkLaser'].map(style=>({style,owner:guard,hostile:true,life:30,x:g.p.x,y:100,dir:1,speed:300}));
 g.projectiles.push(...guardShots,playerShot);
 place(g,e.x+120);assert(hit(g,e,900));
 assert.equal(guard.hp,0);assert(guard.ruinsHidden);
 assert(guardShots.every(q=>!g.projectiles.includes(q)));assert(g.projectiles.includes(playerShot));
});

test('flame contact caps its direct damage at 15, with Ice taking half and no burning',()=>{
 for(const form of ['normal','ice']){
  const {g,e}=fixture(form,240);const {m,c}=start(g,e,'flame');
  tick(g,c.tell);
  const first=g.p.hp;
  assert.equal(first,form==='ice'?98.5:97,form+' first contact');
  tick(g,c.active);
  assert.equal(m.damage,15,form+' raw damage cap');
  if(form==='ice'){assert.equal(g.p.hp,92.5);assert(!g.p.burning);}
  else {assert(g.p.hp<=85&&g.p.hp>=79,'only the normal burning status adds damage');assert(g.p.burning);}
 }
});

test('the reinforcement steam hop over the edge preserves the launch height, then falls',()=>{
 const {g,e}=fixture(),guard=reinforcement(g,e);
 guard.x=a.ruinsWorld(860);place(g,guard.x+170,90);g.p.floorY=90;
 guard.guardAI.decision=g.frame+100000;guard.face=1;
 assert(g.startClockworkAction(guard,'hop'));
 let lastY=guard.y,offDock=false;
 for(let i=0;i<20;i++){
  tick(g,1);
  assert(Math.abs(guard.y-lastY)<20,'no height teleport during hop');
  if(guard.x<a.ruinsWorld(850)){offDock=true;assert.equal(guard.floorY,0);}
  lastY=guard.y;
 }
 assert(offDock);assert(guard.y>50);
 tick(g,45);assert.equal(guard.y,0);
});

test('the drone stays entirely within either arena edge while hovering or commanding an attack',()=>{
 const m=a.JACK_MANIFESTS.jackDrone,scale=150/195;
 for(const dir of [-1,1])for(const id of ['hover','flame','missiles','heal','overdrive']){
  const {g,e,d}=fixture();
  e.x=a.ruinsWorld(dir===-1?48:1072);e.face=-dir;g.options.heroHP=true;
  place(g,a.ruinsWorld(dir===-1?45:1075));
  if(id!=='hover')start(g,e,id);
  for(let i=0;i<80;i++){
   tick(g,1);
   const [key,n]=a.jackDronePose(g,d),box=m.moves[key].registration[Math.floor(n)].box;
   const reach=Math.max(m.centerX-box[0],box[2]-m.centerX)*scale;
   assert(d.x-reach>=a.ruinsWorld(0)-.001&&d.x+reach<=a.ruinsWorld(1120)+.001,id+' is fully visible');
  }
 }
});

test('both taser prongs leave the registered release drawing and land before the trap arms, in either facing',()=>{
 for(const face of [-1,1]){
  const {g,e}=fixture();e.face=face;place(g,e.x+face*220);
  const {m,c}=start(g,e,'taser');tick(g,c.tell);
  const [pose,i]=a.jackPose(g,e);assert.equal(pose,'taser');assert.equal(Math.floor(i),5);
  assert.deepEqual(Array.from(a.jackTaserProngs(m,0)),[]);
  for(const [j,key] of ['prongA','prongB'].entries()){
   const point=a.jackBodyPart(g,e,key,null);assert(point);
   assert.equal(m.prongOrigins[j].x,point.x);assert.equal(m.prongOrigins[j].y,point.y);
  }
  tick(g,c.release);assert.equal(Math.floor(a.jackPose(g,e)[1]),6);
  const departing=a.jackTaserProngs(m,c.release);
  assert.equal(departing.length,2);
  assert.equal(departing[0].x,m.prongOrigins[0].x);
  assert.equal(departing[1].y,m.prongOrigins[1].y);
  const halfway=a.jackTaserProngs(m,(c.release+c.arm)/2);
  assert(halfway.every(q=>q.y>m.y+6));
  tick(g,c.arm-c.release-1);assert.equal(g.p.hp,100,'no damage in flight');
  tick(g,1);assert.equal(g.p.hp,92,'landed field applies one 8 damage hit');
  for(const [j,q] of a.jackTaserProngs(m,c.arm).entries()){
   assert(Math.abs(q.x-(face>0?[m.left,m.right]:[m.right,m.left])[j])<1e-8);
   assert.equal(q.y,m.y+6);assert.equal(q.a,0);
  }
  tick(g,c.active-c.arm);assert.equal(g.p.hp,92,'no repeated damage');
  assert.equal(m.stage,'recover');
 }
});

test('the ground taser follows Reina’s surface below and above the loading dock and stays inside its edges',()=>{
 for(const raised of [false,true]){
  const {g,e}=fixture();e.face=1;
  place(g,a.ruinsWorld(940),raised?90:0);g.p.floorY=raised?90:0;
  const {m,c}=start(g,e,'taser');tick(g,c.tell);
  assert.equal(m.y,raised?90:0);
  if(raised){assert(m.left>=a.ruinsWorld(850));assert(m.right<=a.ruinsWorld(1030));}
  else assert.equal(m.right-m.left,220);
  tick(g,c.arm);assert.equal(g.p.hp,92);
 }
 const {g,e}=fixture();e.face=1;e.x=a.ruinsWorld(900);
 place(g,a.ruinsWorld(1070));
 const {m,c}=start(g,e,'taser');tick(g,c.tell);
 assert(m.right<=a.ruinsWorld(1120));assert(m.left<m.right);
});

test('jumping or standing on the other floor avoids a deployed taser; Storm ignores it',()=>{
 for(const scenario of ['jump','below-dock','storm','outside']){
  const {g,e}=fixture(scenario==='storm'?'storm':'normal');e.face=1;
  const high=scenario==='below-dock';place(g,a.ruinsWorld(high?940:860),high?90:0);
  g.p.floorY=high?90:0;
  const {m,c}=start(g,e,'taser');tick(g,c.tell);
  if(scenario==='jump'){g.actionInput('jump',true);g.actionInput('jump',false);tick(g,c.arm-1);assert(g.p.y>24);}
  if(scenario==='below-dock')place(g,m.x,0);
  if(scenario==='outside')place(g,m.left-30,0);
  tick(g,scenario==='jump'?1:c.arm);
  assert.equal(g.p.hp,100,scenario);
 }
});

test('going behind Jack during the taser windup does not make the toss turn backward',()=>{
 const {g,e}=fixture();e.face=-1;
 const {m,c}=start(g,e,'taser');tick(g,c.tell-1);
 place(g,e.x+220);tick(g,1);
 assert(m.x<e.x);assert.equal(m.dir,-1);
});

test('laser reticle displays exactly the unchanged barrage damage boundary throughout the countdown',()=>{
 const m={tx:520,ty:140},hw=C.laserHalfWidth,hh=C.laserHalfHeight;
 for(const sx of [-1,1])for(const sy of [-1,1]){
  assert(a.jackLaserHit(m,{x:m.tx+sx*hw,y:m.ty-70+sy*hh}));
  assert(!a.jackLaserHit(m,{x:m.tx+sx*(hw+.01),y:m.ty-70+sy*hh}));
  assert(!a.jackLaserHit(m,{x:m.tx+sx*hw,y:m.ty-70+sy*(hh+.01)}));
 }
 const rects=[],c={save(){},restore(){},strokeRect(...args){rects.push(args);},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){}};
 for(const t of [0,24,47])a.jackPaintLaserReticle(c,520,337,t);
 assert.equal(rects.length,3);for(const r of rects)assert.deepEqual(r,[520-hw,337-hh,hw*2,hh*2]);
});


test('each missile releases exactly on the registered cannon strike cel, then the cannon retracts',()=>{
 for(const face of [-1,1]){
  const {g,e,s,d}=fixture();e.face=face;place(g,e.x+face*380);
  const {m,c}=start(g,e,'missiles');g.options.heroHP=true;
  tick(g,c.tell-1);assert.equal(a.jackDronePose(g,d)[0],'fire');assert.equal(Math.floor(a.jackDronePose(g,d)[1]),3);
  assert.equal(s.missiles.length,0);
  for(let age=0;age<c.active;age++){
   tick(g,1);
   const [key,n]=a.jackDronePose(g,d);assert.equal(key,'fire');
   const i=Math.floor(n);
   if(age===0||age===C.missileShotGap){
    assert.equal(i,4,'each actual launch uses the first strike drawing');
    const q=s.missiles.find(q=>q.born===g.frame);assert(q);
    const anchor=a.jackDronePart(g,d,'fire','muzzle'),reg=a.JACK_MANIFESTS.jackDrone.moves.fire.registration[i].attachmentPoints.muzzle;
    assert.equal(d.face,face);
    assert.equal(q.x,anchor.x);assert.equal(q.y,anchor.y);
    assert.equal(q.x,d.x+(reg[0]-192)*C.droneWidth/195*face);
    assert.equal(q.y,d.y+44-(reg[1]-192)*C.droneWidth/195);
   }else if(age<6||age>=C.missileShotGap)assert(i>=4&&i<=7);
   else assert(i>=8&&i<=11);
  }
  tick(g,1);assert.equal(m.stage,'recover');assert.equal(Math.floor(a.jackDronePose(g,d)[1]),8);
  tick(g,15);assert.equal(Math.floor(a.jackDronePose(g,d)[1]),11);
  tick(g,1);assert.equal(a.jackDronePose(g,d)[0],'hover');
 }
});

test('laser reticles never play a firing cel until the exact damage frame, including all three overdrive locks',()=>{
 for(const id of ['lasers','overdrive']){
  const {g,e,d}=fixture();g.options.heroHP=true;
  const {m,c}=start(g,e,id);
  const period=C.laserLock+C.laserVolley,cels=new Set();
  for(let i=0;i<c.tell;i++){
   const [key,n]=a.jackDronePose(g,d);assert.equal(key,'fire');assert(Math.floor(n)<4);
   tick(g,1);
  }
  for(let age=0;age<c.active;age++){
   const t=age%period,seq=Math.floor(age/period),[key,n]=a.jackDronePose(g,d),i=Math.floor(n);
   assert.equal(key,'fire');cels.add(i);
   assert.equal(m.seq,seq);
   if(t<C.laserLock){
    assert(!m.spent.has('laser'+seq));assert(i<4||seq>0&&t<12&&i>=8);
   }else{
    assert(m.spent.has('laser'+seq));assert(i>=4&&i<=7);
    if(t===C.laserLock)assert.equal(i,4);
   }
   tick(g,1);
  }
  assert.equal(m.stage,'recover');
  if(id==='overdrive'){assert.equal(d.hp,0);assert.equal(a.jackDronePose(g,d)[0],'down');assert.equal(cels.size,12);}
  else {assert.equal(Math.floor(a.jackDronePose(g,d)[1]),8);tick(g,15);assert.equal(Math.floor(a.jackDronePose(g,d)[1]),11);tick(g,1);assert.equal(a.jackDronePose(g,d)[0],'hover');}
 }
});

test('laser cannon faces each locked point rather than following Reina past the drone',()=>{
 for(const side of [-1,1]){
  const {g,e,d}=fixture();g.options.heroHP=true;e.x=a.ruinsWorld(560);e.face=side;
  place(g,e.x+side*220);
  const {m,c}=start(g,e,'lasers');tick(g,c.tell);
  const locked=m.tx,face=d.face;assert.equal(face,side);
  place(g,d.x-side*220);tick(g,12);assert.equal(m.tx,locked);
  assert.equal(d.face,face);assert.equal(a.jackDronePose(g,d)[0],'fire');
  tick(g,C.laserLock-12);assert.equal(d.face,face);assert.equal(Math.floor(a.jackDronePose(g,d)[1]),4);
  tick(g,C.laserVolley+1);assert.equal(m.stage,'recover');assert.equal(d.face,-face);
 }
});

test('flame uses nozzle cels through the sweep and retracts once; healing charge never plays weapon recoil',()=>{
 const {g,e,d}=fixture();g.options.heroHP=true;
 const {m,c}=start(g,e,'flame');tick(g,c.tell);assert.equal(Math.floor(a.jackDronePose(g,d)[1]),4);
 for(let i=0;i<c.active;i++){
  const [key,n]=a.jackDronePose(g,d);assert.equal(key,'flame');assert(n>=4&&n<8);tick(g,1);
 }
 assert.equal(m.stage,'recover');assert.equal(Math.floor(a.jackDronePose(g,d)[1]),8);
 tick(g,15);assert.equal(Math.floor(a.jackDronePose(g,d)[1]),11);tick(g,1);assert.equal(a.jackDronePose(g,d)[0],'hover');
 tick(g,c.recover);e.jack.next=g.frame+100000;
 const h=start(g,e,'heal');assert.equal(a.jackDronePose(g,d)[0],'hover');
 tick(g,h.c.tell-1);assert.equal(a.jackDronePose(g,d)[0],'hover');
 tick(g,1);assert.equal(a.jackDronePose(g,d)[0],'heal');
});


test('the escape connects the registered grip at contact in both directions from ground or dock, even with the drone down',()=>{
 for(const face of [-1,1])for(const dock of [false,true])for(const down of [false,true]){
  const {g,e,s,d}=fixture();e.face=face;e.x=a.ruinsWorld(dock?940:560);e.y=e.floorY=dock?90:0;
  if(down){
   d.x=e.x;d.y=e.y+150;assert(hit(g,d,60));g.options.ai='idle';tick(g,36);g.options.ai='live';
   const [key,n]=a.jackDronePose(g,d),prior=a.jackDroneDrawY(g,d,key,n);
   place(g,e.x-face*100,e.y);assert(hit(g,e,900));
   const [rk,rn]=a.jackDronePose(g,d);
   assert(Math.abs(prior-a.jackDroneDrawY(g,d,rk,rn))<1e-6,'restored wreck keeps its rendered pivot');
  }else{
   d.x=a.ruinsWorld(face===1?100:1020);
   place(g,e.x-face*100,e.y);assert(hit(g,e,900));
  }
  const ground=e.y,root=e.x;
  tick(g,C.kneel);
  let last=null;
  for(let t=0;t<C.escape;t++){
   const [key,n]=a.jackPose(g,e),i=Math.floor(n);
   assert.equal(key,'escape');assert(g.encounterLocked());
   assert.equal(a.jackDronePose(g,d)[0],'carry');
   if(t<C.escapeLift){assert.equal(e.y,ground);assert.equal(e.x,root);}
   if(t>=C.escapeGrab){
    const hand=a.jackBodyPart(g,e,'grip',null),grip=a.jackDronePart(g,d,'carry','grip');
    assert(Math.abs(grip.x-(hand.x-(i===3?face*14:0)))<1e-6);
    assert(Math.abs(grip.y-hand.y)<1e-6);
    if(t>=C.escapeLift){
     const box=a.JACK_MANIFESTS.jackTaylor.moves.escape.registration[i].box;
     assert(e.y+(432-box[3])*178/232>=ground,'boots clear the surface');
     if(last){
      assert((grip.x-last.x)*face>=-1e-6);assert(grip.y>=last.y-1e-6);
      assert(Math.hypot(grip.x-last.x,grip.y-last.y)<10,'flight is continuous between art cells');
     }
     last=grip;
    }
   }
   tick(g,1);
  }
  assert(s.escaped);assert(e.ruinsHidden&&d.ruinsHidden);assert(!g.encounterLocked());
 }
});

test('healing ray is translucent, anchored at the emitter and lands on Jack’s actual floor',()=>{
 for(const face of [-1,1])for(const dock of [false,true]){
  const {g,e,d}=fixture();e.face=face;e.x=a.ruinsWorld(dock?940:560);e.y=e.floorY=dock?90:0;
  place(g,e.x+face*300);const {m,c:cfg}=start(g,e,'heal');tick(g,cfg.tell+30);
  const move=[],line=[],stops=[],stack=[];
  const c={globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();},
   createLinearGradient(){return {addColorStop(t,color){stops.push([t,color]);}};},
   beginPath(){},moveTo(x,y){move.push([x,y]);},lineTo(x,y){line.push([x,y]);},closePath(){},
   fill(){},stroke(){},ellipse(){},quadraticCurveTo(){}};
  a.jackPaintHealRay(c,g,e,d,m,0);
  const emitter=a.jackDronePart(g,d,'heal','emitter');
  assert.equal(stops.length,5);
  assert(stops.every(([,color])=>Number.parseInt(color.slice(-2),16)<=0x38),'column fill never hides the body');
  assert.equal(move[0][0],emitter.x-15);assert.equal(move[0][1],line[2][1]);
  assert.equal(line[0][0],e.x-52);assert.equal(line[1][0],e.x+52);
  assert.equal(line[0][1],line[1][1]);assert.equal(line[0][1]-move[0][1],emitter.y-e.y-2);
  assert.equal(c.globalAlpha,1);assert.equal(stack.length,0);
 }
});

test('healing shutdown leaves only a short cosmetic fade and does not resume healing after interruption',()=>{
 for(const mode of ['full','melee','drone']){
  const {g,e,s,d}=fixture('normal',440);const {m,c}=start(g,e,'heal');tick(g,c.tell+15);
  assert.equal(hit(g,e,10,'normal','Arrow'),false);
  assert(!s.effects.some(q=>q.id==='healFade'));
  if(mode==='full')tick(g,c.active-15);
  if(mode==='melee')assert(hit(g,e,10));
  if(mode==='drone')assert(hit(g,d,60));
  assert(!s.attacks.some(q=>q.id==='heal'&&q.stage==='active'));
  assert.equal(s.effects.filter(q=>q.id==='healFade').length,1);
  const hp=e.hp;tick(g,14);assert.equal(e.hp,hp);assert(!s.effects.some(q=>q.id==='healFade'));
 }
});


test('EMP sweeps an exact contiguous 400 px wavefront from its wrist origin, with no extra active tick',()=>{
 const c=C.attacks.emp,m={emp:{x:1300,floor:90,emitterY:214}};
 let last=0;
 for(let age=0;age<c.active;age++){
  const band=a.jackEmpBand(m,age);assert.equal(band.inner,last);last=band.outer;
  for(const side of [-1,1]){
   const p={x:band.x+side*(band.inner+band.outer)/2,y:90};
   assert(a.jackEmpHit(m,p,age),'within the passing wave');
   assert(!a.jackEmpHit(m,{...p,y:90+c.height},age),'above the wave');
   assert(!a.jackEmpHit(m,{...p,y:0},age),'below the platform');
   assert(!a.jackEmpHit(m,{...p,x:band.x+side*(band.outer+.1)},age));
   if(age>0)assert(!a.jackEmpHit(m,{...p,x:band.x+side*(band.inner-.1)},age),'behind wave is safe');
  }
 }
 assert.equal(last,400);assert.equal(a.jackEmpBand(m,c.active),null);
 assert(!a.jackEmpHit(m,{x:m.emp.x+400,y:90},c.active));
});

test('EMP anchors to the registered wrist and hits only when the wave arrives; landing after it passes is safe',()=>{
 for(const face of [-1,1])for(const evade of [false,true]){
  const {g,e}=fixture('magnetic',240);e.x=a.ruinsWorld(560);e.face=face;
  place(g,e.x+face*240);
  const {m,c}=start(g,e,'emp');tick(g,c.tell);
  const wrist=a.jackBodyPart(g,e,'wrist',null);
  assert.equal(m.emp.x,wrist.x);assert.equal(m.emp.emitterY,wrist.y);assert.equal(m.emp.floor,e.y);
  assert.equal(g.p.hp,100);
  const target=m.emp.x+face*215;
  // The real jump has already lifted Reina above the pulse; then she
  // lands inside its former radius after the front has passed.
  place(g,target,evade?160:0);
  tick(g,5);assert.equal(g.p.hp,100);
  tick(g,1);
  if(evade){
   assert.equal(g.currentGem(),'magnetic');assert.equal(g.p.hp,100);
   place(g,m.emp.x+face*100,0);tick(g,c.active-6);
   assert.equal(g.currentGem(),'magnetic');assert.equal(g.p.hp,100);
  }else{
   assert.equal(g.currentGem(),'normal');assert.equal(g.p.hp,96);
   assert.equal(g.p.jackCancelledUntil-g.frame,C.empLock);
   tick(g,c.active-6);assert.equal(g.p.hp,96);
  }
 }
});

test('EMP rendering places both luminous contact bands on the exact collision bounds',()=>{
 const m={emp:{x:1400,floor:90,emitterY:220}},offset=1120;
 const rects=[],stops=[],stack=[];
 const c={globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();},
  beginPath(){},moveTo(){},lineTo(){},stroke(){},ellipse(){},fill(){},
  createLinearGradient(){return {addColorStop(t,color){stops.push([t,color]);}};},
  fillRect(...args){rects.push(args);}};
 const age=7,b=a.jackEmpBand(m,age);
 a.jackPaintEmpPulse(c,{},m,age,offset);
 assert.equal(rects.length,2);assert.equal(stops.length,6);
 assert.equal(rects[0][0],b.x-offset-b.outer);assert.equal(rects[1][0],b.x-offset+b.inner);
 assert(Math.abs(rects[0][2]-(b.outer-b.inner))<1e-6);assert(Math.abs(rects[1][2]-(b.outer-b.inner))<1e-6);
 assert.equal(rects[0][3],b.height);assert.equal(rects[1][3],b.height);
 assert.equal(rects[0][1],rects[1][1]);assert.equal(c.globalAlpha,1);assert.equal(stack.length,0);
});

test('wrist laser fires once from the matching registered muzzle, in either facing, and misses above or behind Jack',()=>{
 for(const face of [-1,1])for(const where of ['front','above','behind']){
  const {g,e}=fixture();e.x=a.ruinsWorld(560);e.face=face;
  place(g,e.x+face*(where==='behind'?-170:190),where==='above'?240:0);
  const {m,c}=start(g,e,'counter');tick(g,c.tell);
  assert.equal(m.beam,undefined);assert.equal(g.p.hp,100);
  if(where==='above')place(g,e.x+face*190,240);
  tick(g,c.shot);
  const [key,i]=a.jackPose(g,e);
  assert.equal(key,'wrist-laser');assert.equal(Math.floor(i),a.JACK_MANIFESTS.jackTaylor.moves[key].hit);
  const muzzle=a.jackBodyPart(g,e,'muzzle',null);
  assert.equal(m.beam.x,muzzle.x);assert.equal(m.beam.y,muzzle.y);assert.equal(m.beam.tx,e.x+face*c.range);
  assert.equal(m.beam.dir,face);assert.equal(g.p.hp,where==='front'?92:100);
  tick(g,c.active-c.shot);assert.equal(m.stage,'recover');assert.equal(g.p.hp,where==='front'?92:100);
 }
});

test('wrist laser checks horizontal beam contact, including prone and separate-floor evasion',()=>{
 for(const face of [-1,1]){
  const c=C.attacks.counter,g={frame:0},beam={x:1400,y:158,tx:1400+face*310,dir:face};
  const p={x:1400+face*100,y:0,down:0};
  assert(a.jackWristBeamHit(g,beam,p));
  assert(!a.jackWristBeamHit(g,beam,{...p,down:30}));
  assert(!a.jackWristBeamHit(g,beam,{...p,y:170}));
  assert(!a.jackWristBeamHit(g,{...beam,y:248},p),'a lower-floor player is below the dock shot');
  assert(a.jackWristBeamHit(g,{...beam,y:248},{...p,y:90}));
  assert(!a.jackWristBeamHit(g,beam,{...p,x:beam.x-face*(c.heroHalfWidth+1)}));
  assert(!a.jackWristBeamHit(g,beam,{...p,x:beam.tx+face*(c.heroHalfWidth+1)}));
 }
});


test('Magnetic catch selects the nearest live missile, with no instantaneous relocation, in either facing',()=>{
 for(const dir of [-1,1]){
  const {g,e,s}=fixture('magnetic',260);g.options.ai='idle';g.p.face=dir;
  const make=(gap,until=g.frame+120)=>({x:g.p.x+dir*gap,y:g.p.y+90,a:dir===1?Math.PI:0,until,born:g.frame,returned:false});
  const expired=make(1,g.frame),far=make(300),near=make(160),outside=make(351);
  s.missiles=[expired,far,near,outside];
  const old={x:near.x,y:near.y,a:near.a};
  assert(a.jackMagneticInput(g,'unique'));assert(near.returned);assert(near.capture);
  assert(!far.returned&&!expired.returned&&!outside.returned);
  for(const k of Object.keys(old))assert.equal(near[k],old[k],k+' stays continuous on input');
  assert.equal(near.until-g.frame,C.missileLife);assert.equal(a.jackReturnPose(g),'hanpatsuRepel');
  assert.equal(a.heroKey(g),'hanpatsuRepel');
 }
});

test('capture follows the registered hand, turns smoothly, then releases into normal homing with 150-frame stagger',()=>{
 for(const dir of [-1,1]){
  const {g,e,s}=fixture('magnetic',280);e.face=-dir;e.x=a.ruinsWorld(560)+dir*250;
  place(g,a.ruinsWorld(560));g.p.face=dir;
  const q={x:g.p.x+dir*200,y:140,a:dir===1?Math.PI:0,until:500,born:g.frame,returned:false};
  s.missiles=[q];assert(a.jackMagneticInput(g,'unique'));
  const h=q.capture,from={x:q.x,y:q.y},old=e.hp;
  for(let i=1;i<=C.missileCatch;i++){
   tick(g,1);
   const t=i/C.missileCatch,u=t*t*(3-2*t),hand=a.jackCaptureHand(g,h);
   assert(Math.abs(q.x-(from.x+(hand.x-from.x)*u))<1e-8);
   assert(Math.abs(q.y-(from.y+(hand.y-from.y)*u))<1e-8);
   assert.equal(g.p.hp,100);assert.equal(e.hp,old,'no impact during the pull');
   assert(q.trail.length<=C.missileTrail);
   if(i<C.missileCatch)assert(q.capture);
  }
  assert.equal(q.capture,null);assert.equal(q.released,g.frame);
  const x=q.x,y=q.y;tick(g,1);assert(Math.abs(Math.hypot(q.x-x,q.y-y)-10)<1e-8);
  tick(g,1);assert.equal(a.jackReturnPose(g),'hanpatsuPalm');
  for(let i=0;i<80&&e.hp===old;i++)tick(g,1);
  assert.equal(e.hp,old-C.attacks.missiles.damage);assert.equal(s.staggerUntil-g.frame,C.throwStagger);
  assert.equal(g.p.hp,100);assert(!s.missiles.includes(q));
 }
});

test('missile capture leaves ongoing attacks, locomotion and aerial sprites alone, without changing input',()=>{
 const {g,e,s}=fixture('magnetic',220);
 const q={x:g.p.x+180,y:110,a:Math.PI,until:500,born:g.frame,returned:false};
 s.missiles=[q];assert(a.jackMagneticInput(g,'unique'));
 g.input.x=1;assert.equal(a.jackReturnPose(g),null);assert.equal(g.input.x,1);
 g.input.x=0;g.p.y=100;assert.equal(a.jackReturnPose(g),null);
 g.p.y=0;g.p.move={id:'combo'};assert.equal(a.jackReturnPose(g),null);
 g.p.move=null;assert.equal(a.jackReturnPose(g),'hanpatsuRepel');
});
