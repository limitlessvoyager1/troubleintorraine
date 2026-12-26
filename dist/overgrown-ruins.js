/* Overgrown Ruins. Heights are relative to the temple's original floor. */
const RUINS = Object.freeze({
 tile:32, setback:64, fade:12, drop:20, protection:90,arrival:120,edge:50, fallDamage:.10, earthDefense:.70,
 reach:12, hands:.40,
 climb:{normal:[4,14,6,1],storm:[3,8,4,1.5],ice:[4,16,6,.9],fire:[5,20,8,.8],magnetic:[5,22,8,.7],earth:[6,26,12,.6]},
 traps:{
  spear:{warning:20,active:48,cooldown:90,damage:.08},
  arrow:{warning:20,active:36,cooldown:60,damage:.04},
  flame:{warning:24,active:60,cooldown:120,damage:.03},
  slab:{warning:30,active:8,cooldown:345,damage:.15},
  weak:{warning:24,earth:8,active:1,cooldown:240},
  jet:{warning:26,active:28,cooldown:170,damage:.03}
 }
});
const ruinsStone=(left,right,top=0,kind='stone',bottom=top-76)=>({left,right,top,bottom,kind});
const ruinsTrap=(kind,x,y=0,options={})=>({kind,x,y,...options});
const COURTYARD_BOW={height:62,string:23,draw:12,shaft:45,reload:14};
const COURTYARD_ARCHER={height:74,left:-26};
// Artwork follows the existing pressure plate clock. Neither selection nor
// readiness can affect arrow births, hitboxes, or the trap's cooldown.
const COURTYARD_ARCHER_ATLAS={manifest:null,images:{},ready:false,pending:null};
function loadCourtyardArcherArt(){
 const atlas=COURTYARD_ARCHER_ATLAS;
 if(typeof Image==='undefined'||typeof fetch==='undefined')return Promise.resolve(atlas);
 if(!atlas.pending)atlas.pending=(async()=>{
  const root='assets/stone-archer/';
  const res=await fetch(root+'manifest.json');if(!res.ok)throw Error('Stone Archer manifest unavailable');
  const manifest=await res.json();
  const images=Object.fromEntries(await Promise.all(Object.entries(manifest.moves).map(async ([key,move])=>[key,await loadImage(root+move.file)])));
  atlas.manifest=manifest;atlas.images=images;atlas.ready=true;
  return atlas;
 })().catch(()=>{atlas.pending=null;return atlas;});
 return atlas.pending;
}
function courtyardArcherDrawing(g,t){
 const {reload}=COURTYARD_BOW,active=RUINS.traps.arrow.active;
 const age=g.frame-t.start-t.delay,m=COURTYARD_ARCHER_ATLAS.manifest;
 const range=(name,phase,elapsed,duration)=>{
  const defaultRanges={draw:{tell:[0,11]},volley:{active:[0,4],tell:[5,11]},recover:{active:[0,2],recover:[3,11]}};
  const range=m?.moves[name]?.[phase]??defaultRanges[name][phase];
  return range[0]+Math.min(range[1]-range[0],Math.floor(clamp(elapsed/duration,0,1)*(range[1]-range[0]+1)));
 };
 if(Number.isFinite(age)&&g.frame>=t.start){
  if(age<0)return {name:'draw',index:range('draw','tell',age+t.delay,t.delay)};
  if(age<reload)return {name:'volley',index:age<5?range('volley','active',age,5):range('volley','tell',age-5,reload-5)};
  if(age<active)return {name:'recover',index:age<reload+4?range('recover','active',age-reload,4):range('recover','recover',age-reload-4,active-reload-4)};
 }
 return {name:'idle',index:Math.floor(g.frame/8)%12};
}
function courtyardArcherAtlasFrame(g,t){
 const atlas=COURTYARD_ARCHER_ATLAS;if(!atlas.ready)return null;
 const {name,index}=courtyardArcherDrawing(g,t),m=atlas.manifest,move=m.moves[name],im=atlas.images[name];
 if(!im)return null;
 return {name,index,im,m,move,attachment:move.attachments[index]};
}

const RUINS_AREAS=[
 {screen:1,name:'Entry Arch',note:'Follow the rainlit passage into the temple.',rain:[196,755],exit:0,
  stone:[ruinsStone(0,1120)]},
 {screen:1,name:'Toppled Statue Hall',note:'Jump the fallen stone and use the taller block for cover.',rain:[416],enemy:'moths',exit:0,
  stone:[ruinsStone(0,1120),ruinsStone(260,346,35,'rubble',0),ruinsStone(494,560,83,'rubble',0)]},
 {screen:1,name:'Rubble Field and Climb Shaft',note:'Jump toward an edge to catch it. Up or Jump climbs. Down drops.',enemy:'beetle',rain:[720],exit:242,vertical:true,
  stone:[ruinsStone(0,670),ruinsStone(210,315,28,'rubble',0),ruinsStone(313,436,55,'rubble',0),
   ruinsStone(427,561,112,'rubble',0),ruinsStone(552,680,169),ruinsStone(677,812,222),ruinsStone(798,1120,242),
   ruinsStone(795,882,344,'alcove')]},
 {screen:1,name:'Rainlit Cloister',note:'A quiet upper gallery. Listen to the rain before entering the trials.',rest:true,rain:[335,690],exit:0,
  stone:[ruinsStone(0,1120),ruinsStone(376,516,34,'rubble',0)]},
 {screen:2,name:'Spear and Arrow Corridor',note:'Glowing runes warn of spears. Jump a low volley or duck a high one with Down.',rain:[109],exit:0,
  stone:[ruinsStone(0,1120)],
  traps:[ruinsTrap('spear',256),ruinsTrap('spear',398),ruinsTrap('spear',508),ruinsTrap('arrow',701,0,{from:810}),ruinsTrap('arrow',919,0,{from:1044,high:true})]},
 {screen:2,name:'Chamber of Flame and Stone',note:'Press Up at a stone to switch forms. Ice is strong against Fire Spirits.',gem:214,iceGem:128,light:[158],water:[{x:447,w:18,head:302,pool:488},{x:284,w:19,head:364,pool:492}],exit:0,
  stone:[ruinsStone(0,1120)],
  traps:[ruinsTrap('flame',490,0,{from:603,warning:16}),ruinsTrap('slab',821,0,{warning:17,wide:true}),ruinsTrap('spear',962,0,{warning:13,wide:true})]},
 {screen:2,name:'Broken Causeway',note:'The first collapse leads down. Jump the next cracked stones.',vertical:true,exit:0,
  stone:[ruinsStone(0,248),ruinsStone(248,395,0,'drop'),ruinsStone(165,420,-113),ruinsStone(420,492,-113,'weak'),
   ruinsStone(492,678,-113),ruinsStone(678,749,-113,'weak'),ruinsStone(749,875,-113),ruinsStone(870,968,-59),ruinsStone(966,1120)],
  traps:[ruinsTrap('weak',320,0,{left:248,right:395,planned:true}),ruinsTrap('spear',535,-113),
   ruinsTrap('arrow',630,-113,{from:730}),ruinsTrap('weak',456,-113,{left:420,right:492}),ruinsTrap('weak',714,-113,{left:678,right:749})]},
 {screen:2,name:'Ember Chasm',note:'Fire Form can walk on the coals. Other forms must stay on the broken stones above the pit.',gem:132,exit:0,vertical:true,
  fire:[242,974,-146],door:1019,
  stone:[ruinsStone(0,242,0,'pitWall',-169),ruinsStone(242,974,-146,'coals'),ruinsStone(305,374,-39,'bridge',-74),
   ruinsStone(449,520,-72,'bridge',-109),ruinsStone(597,666,-22,'bridge',-62),ruinsStone(741,808,-52,'bridge',-92),
   ruinsStone(866,932,-83,'bridge',-124),ruinsStone(974,1120,0,'pitWall',-169)],
  traps:[ruinsTrap('jet',428,-146,{offset:46}),ruinsTrap('jet',671,-146,{offset:117})]},
 {screen:2,name:'Hidden Reliquary',note:'Open the offering chest. The far arch leads through an underground passage.',rest:true,secretRoom:true,chest:572,exit:0,
  stone:[ruinsStone(0,1120)],offerings:[316,453,716,829]},
 {screen:3,name:'Flooded Gallery',note:'Follow the broken channels downward. Enemies can trigger the plates.',vertical:true,enemy:'gallery',exit:-140,
  stone:[ruinsStone(0,266),ruinsStone(248,357,-47),ruinsStone(350,480,-96),ruinsStone(459,815,-140),ruinsStone(815,903,-140,'weak'),ruinsStone(903,1120,-140)],
  rain:[488],light:[143,928],water:[{x:266,w:48,head:149,pool:480},{x:504,w:46,head:42,pool:239},{x:546,w:85,head:235,pool:461},{x:323,w:51,head:418,pool:480},{x:905,w:25,head:404,pool:482},{x:1029,w:26,head:345,pool:480}],
  traps:[ruinsTrap('spear',552,-140,{warning:13,wide:true}),ruinsTrap('arrow',694,-140,{from:769}),
   ruinsTrap('weak',859,-140,{left:815,right:903,warning:14}),ruinsTrap('slab',964,-140,{warning:17,wide:true})]},
 {screen:3,name:'Rootbound Refuge',note:'An old candlelit vestry offers shelter before the courtyard.',rest:true,rain:[874],water:[{x:431,w:60,head:100,pool:505}],exit:0,
  stone:[ruinsStone(0,1120),ruinsStone(525,650,40,'rubble',0)]},
 {screen:4,name:'Warriors’ Courtyard',note:'Watch for bronze floor plates. Defeat the guardians to open the gate.',arena:true,enemy:'ringo',exit:0,
  stone:[ruinsStone(0,1120),ruinsStone(238,384,68),ruinsStone(730,884,68)],
  traps:[ruinsTrap('arrow',420,0,{from:286,dir:1,statue:true,pedestal:68,warning:18}),
   ruinsTrap('arrow',696,0,{from:832,dir:-1,statue:true,pedestal:68,warning:18})]},
 {screen:2,name:'Buried Aqueduct',note:'Follow the old drainage tunnel to the Flooded Gallery.',passage:true,exit:-76,vertical:true,
  stone:[ruinsStone(0,323),ruinsStone(318,412,-25,'rubble'),ruinsStone(404,515,-50,'rubble'),ruinsStone(507,1120,-76)]}
];
const RUINS_TITLES=['Collapsed Hall','Hall of Trials','Flooded Gallery','Warriors’ Courtyard'];
const ruinsStage=(test,area=0)=>({test,area,cleared:new Set(),bonusClaimed:false,done:false});
const ruinsLocal=(x)=>x-W;
const ruinsWorld=(x)=>x+W;
const ruinsAlive=g=>g.encounterEnemies().some(e=>e.hp>0);
const ruinsStanding=(a,x,y,radius=24)=>Math.abs(ruinsLocal(a.x)-x)<=radius&&Math.abs(a.y-y)<8;
const ruinsElement={fire:['fire'],ice:['ice'],storm:['storm','wind','lightning'],magnetic:['magnetic'],earth:['earth']};

class RuinsRun {
 constructor(g,test){Object.assign(this,ruinsStage(test));this.enter(g,test?clamp(Number(g.options[this.skyscale?'skyscaleArea':this.forest?'forestArea':this.mines?'minesArea':this.moonveil?'moonveilArea':this.frost?'frostArea':this.factory?'factoryArea':this.volcano?'volcanoArea':this.treetops?'treetopsArea':this.jungle?'jungleArea':this.marsh?'marshArea':'ruinsArea'])||0,0,this.areas.length-1):0);}
 get areas(){return RUINS_AREAS;}
 get areaInfo(){return this.areas[this.area];}
 enter(g,index,entryX=72){
  if(g.p.fear||g.p.fearHistory)clearFear(g.p);
  this.area=index;
  const area=this.areaInfo;
  this.jobs=(area.traps??[]).map(t=>({...t,start:-Infinity,ready:0,hit:new Set(),exposure:new Map()}));
  if(this.areas===RUINS_AREAS&&typeof Image!=='undefined')void loadCourtyardArcherArt();
  this.arrows=[];this.done=false;this.flash=null;this.hang=null;this.regrab=0;this.respawn=null;
  // a short grace on arrival so nothing can hit her before she has a chance to look
  this.protected=(g.frame??0)>0||g.options?.arrivalGrace?(g.frame??0)+RUINS.arrival:0;this.wave=0;
  this.fireHint=false;this.alcove=false;this.up=false;this.camera=0;this.cameraY=0;this.safe={x:ruinsWorld(entryX),y:0};this.entry={...this.safe};
  g.projectiles=[];g.effects=[];g.looseObjects=[];g.earthPillars=[];g.iceWaves=[];g.usugoriSheets=[];g.ringoSeeds=[];g.ringoSap=[];
  g.releaseRingoSap();g.wall=null;g.vortex=null;g.mothClouds=[];g.yellowPollen=[];g.cancelManipulation();
  g.kugutsu=null;g.clearHikiyose();g.metalLift=null;g.magneticBlade=null;g.denjiWaves=[];g.jiraiBlasts=[];
  for(const a of [g.t,g.d]){a.hp=0;a.ruinsHidden=true;}
  g.extraMoths=[];g.extraGuards=[];g.extraBeetles=[];g.extraJackets=[];
  const guardianPractice=this.test&&['single','pair'].includes(g.options.guardianPractice);
  if(!this.cleared.has(index)&&!guardianPractice&&!(this.test&&g.options.spiritPractice&&g.options.spiritPractice!=='story')){
   if(area.enemy==='moths'){g.d=g.makeMoth(ruinsWorld(654),76,37);g.extraMoths=[g.makeMoth(ruinsWorld(899),76,61)];}
   if(area.enemy==='beetle')g.d=g.makeVoltBeetle(ruinsWorld(705));
   if(area.enemy==='gallery'){
    const beetle=g.makeVoltBeetle(ruinsWorld(850));beetle.floorY=-140;beetle.y=-75;
    g.d=beetle;g.extraJackets=[g.makeYellowJacket(ruinsWorld(950))];
   }
   if(area.enemy==='ringo')g.extraJackets=[g.makeYellowJacket(ruinsWorld(590)),g.makeYellowJacket(ruinsWorld(835),1)];
  }
  g.chargeGesture=null;g.comboLink=null;g.p.windMotion=null;
  Object.assign(g.p,{x:ruinsWorld(entryX),y:0,floorY:0,vx:0,vy:0,recoil:0,speed:0,stagger:0,down:0,leap:null,
   move:null,coverFloor:null,face:1,double:false,gust:false,ringoStuck:null,spiritChill:0,spiritFrozen:0,spiritIceCast:null,spiritIceBuild:0,spiritFall:null,spiritResidue:null,ruinsFlinch:null,defeatAt:undefined,defeatForm:undefined,shield:null});
  if(this.skyscale||this.mines||this.moonveil||this.frost||this.marsh||this.treetops||this.volcano||this.factory){
   this.spirits=[];this.lanterns=[];this.guardians=[];
   this.crocHold=null;
   setupRuinsSnakes(g,this,index,false);
  }else{
   setupRuinsSpirits(g,this,index);
   if(guardianPractice){this.spirits=[];this.lanterns=[];}
   setupRuinsGuardians(g,this,index);
   setupRuinsSnakes(g,this,index,!guardianPractice&&!(this.test&&g.options.spiritPractice&&g.options.spiritPractice!=='story'));
  }
  if(area.rest)cureSnakeVenom(g,'rest');
  this.safe.x=this.entry.x=g.p.x;
  g.log(area.name);
 }
 advance(g){
  if(this.areaInfo.arena){
   this.done=true;this.cleared.add(this.area);g.log('Overgrown Ruins cleared');g.sound?.('ruinsGate');return;
  }
  if(this.areaInfo.secretRoom){this.enter(g,RUINS_AREAS.findIndex(a=>a.passage));return;}
  if(this.areaInfo.passage){this.enter(g,RUINS_AREAS.findIndex(a=>a.name==='Flooded Gallery'));return;}
  this.enter(g,this.area+1+(this.areaInfo.fire?1:0));
 }
 solids(g){
  const surfaces=this.areaInfo.stone.filter(s=>!this.jobs.some(t=>t.kind==='weak'&&t.left===s.left&&g.frame>=t.start+t.delay&&g.frame<t.ready));
  for(const t of this.jobs){
   if(t.kind==='slab'&&g.frame>=t.start+t.delay+RUINS.traps.slab.active&&g.frame<t.start+t.delay+308){
   const half=t.wide?46:27;surfaces.push(ruinsStone(t.x-half,t.x+half,t.y+37,'slab',t.y));
  }
  }
  for(const e of this.guardians??[])if(e.guardian.dropped)surfaces.push(ruinsStone(e.x-W-42,e.x-W+44,e.y+29,'rubble',e.y));
  return surfaces;
 }
 cover(g,x,y,dx,dy){
  let nearest=null;
  for(const s of this.solids(g)){
   if(!['rubble','slab','bridge','pitWall'].includes(s.kind))continue;
   const hit=segmentBoxEntry(x,y,dx,dy,ruinsWorld(s.left),ruinsWorld(s.right),s.bottom,s.top);
   if(hit!==null&&(nearest===null||hit<nearest))nearest=hit;
  }
  return nearest;
 }
 travel(g,a,next){
  const fire=this.areaInfo.fire;
  if(fire&&g.currentGem()==='fire'&&a.y<=fire[2]+2&&a.x>W+fire[0]&&a.x<W+fire[1])next=a.x+(next-a.x)*.8;
  const destination=guardianBlinking(g)?next:guardianLimitReina(g,a.x,next,a.y);
  const snakeSafe=snakeLimitReina(g,a.x,destination,a.y);
  const crocSafe=colossusLimitReina(g,a.x,snakeSafe,a.y);
  return this.move(g,a,clamp(marshPlantLimitReina(g,a.x,crocSafe,a.y),W+RUINS.edge,ARENA_END-29));
 }
 move(g,a,next){
  if(a!==g.p||this.hang||this.respawn)return a===g.p?a.x:next;
  const from=ruinsLocal(a.x),to=ruinsLocal(next),dir=Math.sign(to-from);
  if(!dir)return next;
  for(const s of this.solids(g)){
   if(s.marshPlatform&&a.y<s.top-12)continue;
   const edge=dir>0?s.left:s.right;
   if((edge-from)*dir<-1||(edge-to)*dir>0||a.y>=s.top-.5||a.y+68<s.bottom)continue;
   if(s.top-a.y<=12){
    a.y=s.top;a.floorY=s.top;continue;
   }
   return ruinsWorld(edge)-dir*.5;
  }
  return next;
 }
 floor(g,actor,next){
  if(actor!==g.p)return;
  const x=ruinsLocal(actor.x);
  const hits=this.solids(g).filter(s=>x>=s.left-.01&&x<=s.right+.01&&
   actor.y>=s.top-.6);
  const top=Math.max(-340,...hits.map(s=>s.top));
  actor.floorY=top;
 }
 ledgeTop(surface){return surface.top;}
 catchLedge(g){
  const p=g.p,f=g.frame,form=g.currentGem();
  if(p.hp<=0||p.move||p.down>f||p.stagger>f||this.hang||this.respawn||f<this.regrab||onFloor(p)||!g.input.x||
     (p.leap&&!p.leap.launched))return;
  const dir=Math.sign(g.input.x),x=ruinsLocal(p.x),hand=p.y+REINA_STANDING_HEIGHT*RUINS.hands;
  const s=this.solids(g).filter(s=>!['coals','lava'].includes(s.kind)&&(s.kind!=='alcove'||['normal','storm'].includes(form))).find(surface=>{
   const at=dir>0?surface.left:surface.right;
   return Math.abs(x-at)<=RUINS.reach&&Math.abs(hand-this.ledgeTop(surface,at))<=RUINS.reach;
  });
  if(!s)return;
  const [grab,pull,stand,shimmy]=RUINS.climb[form],edge=dir>0?s.left:s.right;
  this.hang={s,dir,grip:edge,started:f,grab,pull,stand,shimmy,begin:null,form};
  p.x=ruinsWorld(edge)-dir*13;p.y=this.ledgeTop(s,edge)-REINA_STANDING_HEIGHT*RUINS.hands;p.vy=p.recoil=p.speed=0;p.leap=null;
  g.sound?.(form==='earth'?'earthChip':'ruinsGrip');
 }
 release(g,wall=false){
  const h=this.hang;if(!h)return;
  const p=g.p;this.hang=null;this.regrab=g.frame+22;
  p.floorY=-340;
  if(wall){
   const ratio=g.currentGem()==='earth'?EARTH.jump:1;
   p.vy=Math.sqrt(2*g.jumpGravity()*REINA_JUMP.height*ratio*.7);p.recoil=-h.dir*270;
   p.face=-h.dir;p.jumpStart=g.frame;p.double=false;
  }else p.vy=-65;
 }
 climb(g,jump=false){
  const h=this.hang;if(!h)return false;
  const p=g.p,f=g.frame;
  if(h.begin===null){
   if(g.input.y>.5){this.release(g);return true;}
   if(jump&&Math.sign(g.input.x)===-h.dir){this.release(g,true);return true;}
   if(f-h.started>=h.grab&&(jump||g.input.y<-.5))h.begin=f;
   else if(Math.abs(g.input.x)>.5&&f-h.started>=h.grab){
    h.grip=clamp(h.grip+Math.sign(g.input.x)*h.shimmy*1.35,h.s.left,h.s.right);
    p.x=ruinsWorld(h.grip)-h.dir*13;
    p.y=this.ledgeTop(h.s,h.grip)-REINA_STANDING_HEIGHT*RUINS.hands;
   }
   return true;
  }
  const elapsed=f-h.begin,u=clamp(elapsed/h.pull,0,1);
  const local=clamp(h.grip+h.dir*(-13+34*u*u),h.s.left-(1-u)*13,h.s.right+(1-u)*13);
  const height=this.ledgeTop(h.s,local);
  p.y=height-(1-u)*REINA_STANDING_HEIGHT*RUINS.hands;
  p.x=ruinsWorld(local);
  if(elapsed>=h.pull+h.stand){
   p.floorY=p.y=height;this.hang=null;this.regrab=f+8;
   if(h.form==='earth'){g.sound?.('earthCrash');g.fx('dust',p.x,p.y,{life:24});}
  }
  return true;
 }
 immune(g,element,owner,resist=false){
  if(!ruinsElement[g.currentGem()]?.includes(element))return false;
  if(!this.flash||this.flash.until<=g.frame)this.flash={until:g.frame+34,color:GEM[g.currentGem()].color,text:resist?'RESIST':'IMMUNE'};
  return true;
 }
 hit(g,actor,t,damage,force,launch=0,element='normal'){
  const hero=actor===g.p;
  const label={spear:'Spear plate',arrow:t.statue?'Archer statue':'Wall arrows',flame:'Flame statue',slab:'Falling slab',jet:'Flame jet'}[t.kind];
  const dir=Math.sign(ruinsLocal(actor.x)-(t.from??t.x))||1;
  const source={unblockable:true,ruinsTrap:true,projectileType:t.kind==='arrow'?'physical':undefined};
  const hp=actor.hp,hit=g.applyDamage(hero?'hero':actor,actor.max*damage,force,dir,label,launch,element,0,source);
  if(hit&&hero&&t.kind==='arrow'&&(actor.hp<hp||actor.hurtAt===g.frame)){
   actor.ruinsFlinch={start:g.frame,dir,type:'arrow'};
   g.fx('ruinsArrowImpact',actor.x,t.statue?t.pedestal+COURTYARD_BOW.height:t.y+(t.high?122:54),{dir,life:11});
  }
  return hit;
 }
 startFall(g,kind,pitDamage=RUINS.fallDamage){
  if(this.respawn)return;
  const p=g.p,lethal=kind==='fire'&&!this.test;
  if(lethal||kind==='pit'&&!g.options.heroHP)p.hp=lethal?0:Math.max(0,Math.round((p.hp-p.max*pitDamage)*100)/100);
  this.hang=null;
  this.respawn={start:g.frame,kind,death:p.hp<=0,to:p.hp<=0?this.entry:this.safe};
  p.move=null;p.leap=null;p.vy=p.recoil=p.speed=0;
  p.spiritChill=p.spiritFrozen=p.spiritIceBuild=0;p.spiritIceCast=null;p.spiritFall=null;p.spiritResidue=null;p.ruinsFlinch=null;
  g.log(lethal?'Fire pit · checkpoint restored':kind==='fire'?'Fire pit · playtest recovery':'Fall · checkpoint recovery');
  g.sound?.('ruinsFall');
 }
 recover(g){
  const r=this.respawn,p=g.p,age=g.frame-r.start;
  if(age<RUINS.fade)return;
  if(r.death&&age===RUINS.fade){
   const to=r.to,area=this.area,f=g.frame;
   this.enter(g,area,ruinsLocal(to.x));
   this.respawn=r;g.frame=f;p.hp=p.max;
  }
  const u=clamp((age-RUINS.fade)/RUINS.drop,0,1);
  p.x=r.to.x;p.y=r.to.y+67*(1-u*u);p.floorY=r.to.y;p.vy=0;
  if(u===1){
   this.respawn=null;this.protected=g.frame+RUINS.protection;cureSnakeVenom(g,'rest');
   if(this.marsh)stopReinaBleed(g,'checkpoint');
   g.sound?.(g.currentGem()==='earth'?'earthCrash':'ruinsGrip');
  }
 }
 hazards(g){
  const p=g.p,f=g.frame,actors=[p,...g.enemies()].filter(a=>a.hp>0&&!(a===p&&(this.protected>f||this.respawn)));
  for(const t of this.jobs){
   const spec=RUINS.traps[t.kind];
   const standing=actors.find(a=>!a.spirit&&!a.snake&&(!t.statue||a===p&&onFloor(p))&&(t.kind==='weak'?
    ruinsLocal(a.x)>t.left+3&&ruinsLocal(a.x)<t.right-3&&Math.abs(a.y-t.y)<5:ruinsStanding(a,t.x,t.y,t.statue?30:t.wide?32:t.kind==='flame'?22:24)));
   const jet=t.kind==='jet'&&((f+t.offset)%240===0);
   const pressed=t.statue&&standing&&!t.pressed;
   if(t.statue)t.pressed=Boolean(standing);
   if(f>=t.ready&&(t.kind==='jet'?jet:t.statue?pressed:standing)){
    guardHazard(g,ruinsWorld(t.x??t.left),t.y);t.start=f;t.delay=t.kind==='weak'&&standing===p&&g.currentGem()==='earth'?spec.earth:t.warning??spec.warning;
    t.ready=f+Math.max(spec.cooldown,t.delay+spec.active);
    t.hit=new Set();t.exposure.clear();
    g.sound?.(({spear:'ruinsClick',arrow:'ruinsClick',flame:'ruinsBreath',slab:'ruinsGrind',weak:'ruinsGrind',jet:'ruinsBreath'})[t.kind]);
   }
   const age=f-t.start-t.delay;
   if(!(age>=0&&age<spec.active))continue;
   if(t.kind==='arrow'){
    if(t.statue?(age===0||age===COURTYARD_BOW.reload):age%10===0&&age<30){
     const dir=t.dir??-1,speed=t.statue?17:25;
     this.arrows.push({x:t.from+(t.statue?dir*(COURTYARD_BOW.string-COURTYARD_BOW.draw+COURTYARD_BOW.shaft):0),y:t.statue?t.pedestal+COURTYARD_BOW.height:t.y+(t.high?122:54),dir,speed,
      life:t.statue?36:38,trap:t,volley:t.statue?t.hit:null,born:f});
     g.sound?.('ruinsArrow');
    }
    continue;
   }
   if(t.kind==='weak'){
    if(age===0&&!t.planned)for(const e of actors){
     if(e===p||e.flightHeight||ruinsLocal(e.x)<t.left||ruinsLocal(e.x)>t.right||Math.abs(e.y-t.y)>7)continue;
     e.hp=Math.max(0,e.hp-e.max*RUINS.fallDamage);e.x=ruinsWorld(t.left-28);e.stagger=f+50;
    }
    continue;
   }
   if(age===0)g.sound?.(t.kind==='slab'?'ruinsSlab':t.kind==='spear'?'ruinsSpear':'ruinsFlame');
   for(const a of actors){
    const dx=Math.abs(ruinsLocal(a.x)-t.x),y=a.y-t.y;
    if(t.kind==='flame'||t.kind==='jet'){
     const inStream=t.kind==='flame'?ruinsLocal(a.x)<t.from&&t.from-ruinsLocal(a.x)<=4*RUINS.tile&&y<62&&y>-32:dx<29&&y<114&&y>=-2;
     if(!inStream){t.exposure.delete(a);continue;}
     const n=(t.exposure.get(a)??0)+1;t.exposure.set(a,n);
     if(n%10===0)this.hit(g,a,t,spec.damage,n===60?520:0,0,'fire');
    }else if(!t.hit.has(a)&&dx<(t.wide?50:t.kind==='spear'?31:39)&&
     (t.kind==='spear'?y<Math.min(65,(age+1)*12,(48-age)*6)&&y>=-6:y>=-2&&y<=250-age*23)){
     t.hit.add(a);this.hit(g,a,t,spec.damage,t.kind==='spear'?184:550,t.kind==='spear'?145:0);
    }
   }
  }
  this.arrows=this.arrows.filter(a=>{
   if(a.born===f)return true;
   const x=a.x+a.dir*a.speed;
   if(--a.life<=0||this.cover(g,ruinsWorld(a.x),a.y,x-a.x,0)!==null)return false;
   const target=actors.filter(e=>!a.volley?.has(e)&&Math.min(x,a.x)<=ruinsLocal(e.x)+23&&Math.max(x,a.x)>=ruinsLocal(e.x)-23&&
    a.y>e.y+12&&a.y<e.y+(e===p&&g.input.y>.5&&onFloor(p)&&!p.move?80:e===p?143:enemyHeight(e)))
    .sort((left,right)=>(left.x-right.x)*a.dir)[0];
   if(target){
    if(this.hit(g,target,a.trap,RUINS.traps.arrow.damage,a.trap.statue?118:48))a.volley?.add(target);
    return false;
   }
   a.x=x;return true;
  });
 }
 tick(g,update){
  const p=g.p,area=this.areaInfo;
  if(this.respawn){this.recover(g);return;}
  if(tickSpiritPossession(g))return;
  if(p.spiritFall){
   g.physics(p,W+RUINS.edge,ARENA_END-29,g.jumpGravity());
   if(!onFloor(p))return;
   p.spiritFall=null;
  }
  if(p.hp<=0){this.respawn={start:g.frame,kind:'defeat',death:true,to:this.entry};return;}
  const from=p.x;
  if(!this.crocHold&&!this.plantHold&&!this.snakeHold&&!this.climb(g))update();
  if(this.respawn)return;
  p.x=clamp(p.x,W+RUINS.edge,ARENA_END-29);
  if(!guardianBlinking(g)){
   const blinkArrival=isDenko(p.move)&&g.frame-p.move.start===DENKO.arrival;
   const safe=guardianLimitReina(g,blinkArrival?p.move.teleport.from:from,p.x,p.y,blinkArrival);
   if(p.x!==safe){p.x=safe;p.recoil=p.speed=0;}
  }
  p.x=colossusLimitReina(g,from,snakeLimitReina(g,from,p.x,p.y),p.y);
  p.x=marshPlantLimitReina(g,from,p.x,p.y);
  if(jackEncounter(g))p.x=jackLimitReina(g,from,p.x);
  const x=ruinsLocal(p.x);
  if(!this.hang)this.catchLedge(g);
  if(area.fire&&p.y<=area.fire[2]+2&&x>area.fire[0]&&x<area.fire[1]){
   if(g.currentGem()!=='fire'){this.startFall(g,'fire');return;}
   if(!this.fireHint){this.immune(g,'fire');this.fireHint=true;}
  }
  if(p.y< -254){this.startFall(g,'pit');return;}
  if(onFloor(p)){
   const safe=this.solids(g).find(s=>!['coals','weak','drop','slab','lava','crust','crumble'].includes(s.kind)&&x>=s.left+28&&x<=s.right-28&&Math.abs(p.y-this.ledgeTop(s,x))<4);
   if(safe&&!this.jobs.some(t=>Math.abs(t.x-x)<34&&Math.abs(t.y-p.y)<15)){
    const pos=clamp(x-Math.sign(p.speed||p.face)*RUINS.setback,safe.left+20,safe.right-20);
    if(Math.abs(x-pos)>=RUINS.setback-1||x<135)this.safe={x:ruinsWorld(pos),y:this.ledgeTop(safe,pos)};
   }
  }
  const up=g.input.y<-.5;
  if(up&&!this.up&&area.iceGem&&Math.abs(x-area.iceGem)<33&&onFloor(p)){
   g.activate('ice');g.sound?.('ruinsGate');this.flash={until:g.frame+44,color:'#abebff',text:'ICE FORM'};
  }
  if(up&&!this.up&&area.gem&&Math.abs(x-area.gem)<48&&onFloor(p)){
   g.activate('fire');g.sound?.('ruinsGate');this.flash={until:g.frame+44,color:'#ffa657',text:'FIRE FORM'};
  }
  if(area.door&&up&&!this.up&&Math.abs(x-area.door)<32&&onFloor(p)&&p.y>=0){this.enter(g,this.area+1);return;}
  if(area.chest&&up&&!this.up&&!this.bonusClaimed&&Math.abs(x-area.chest)<45&&onFloor(p)){
   this.bonusClaimed=true;const healed=healReina(p,35);g.sound?.('ruinsGate');
   this.flash={until:g.frame+95,color:'#f7dc9e',text:'RELIQUARY OFFERING · '+healed+' HP RESTORED'};
  }
  if(!this.alcove&&this.solids(g).some(s=>s.kind==='alcove'&&x>=s.left&&x<=s.right&&Math.abs(p.y-s.top)<2)){
   this.alcove=true;const healed=healReina(p,20);this.flash={until:g.frame+70,color:'#bdeea7',text:'HIDDEN ALCOVE · +'+healed+' HP'};
  }
  this.up=up;
  if(area.arena&&!ruinsAlive(g)&&this.wave===0&&!this.done&&(!this.test||(!g.options.spiritPractice||g.options.spiritPractice==='story')&&(!g.options.guardianPractice||g.options.guardianPractice==='story'))){
   this.wave=1;g.d=g.makeRingoOni(ruinsWorld(705));g.extraJackets=[g.makeYellowJacket(ruinsWorld(910))];
   g.sound?.('ringoRattle');g.log('Ringo Oni emerges');
  }
  if(x>=1057&&p.y>=area.exit-16&&!this.done&&(!area.arena||this.wave&& !ruinsAlive(g))){this.advance(g);return;}
  this.hazards(g);
 }
}

const ruinsNumber=(a,b)=>{const u=Math.sin(a*128.119+b*71.927)*43917.393;return u-Math.floor(u);};
const ruinsFootCache=new WeakMap(),ruinsStoneCache=new WeakMap(),ruinsRainPlates=new WeakMap(),ruinsLightCache=new Map(),ruinsWaterCache=new WeakMap();
function ruinsFootSupport(image,key){
 if(!image.width||!image.height||typeof document==='undefined')return key;
 if(!ruinsFootCache.has(image)){
  const surface=document.createElement('canvas');surface.width=image.width;surface.height=image.height;
  const c=surface.getContext('2d',{willReadFrequently:true});
  if(!c?.getImageData)return key;
  c.drawImage(image,0,0);
  const {width:w,height:h}=surface,alpha=c.getImageData(0,0,w,h).data;
  let support=key.support;
  for(let y=h-1;y>h*.64;y--){
   const row=[];
   for(let x=Math.floor(w*.12);x<w*.88;x++){
    if(alpha[(y*w+x)*4+3]>185)row.push(x);
   }
   if(row.length>=Math.max(4,w*.023)){support=[[row[0],y+1],[row.at(-1),y+1]];break;}
  }
  ruinsFootCache.set(image,support);
 }
 return {...key,support:ruinsFootCache.get(image)};
}
function paintElementGem(c,form,x,y,h){
 const index=['fire','ice','storm','magnetic','earth'].indexOf(form),image=art.gems?.atlas?.image;
 if(index<0||!image?.width)return;
 c.drawImage(image,index*96,0,96,160,x-h*.3,y-h/2,h*.6,h);
}
function ruinsRainPlate(image){
 if(ruinsRainPlates.has(image))return ruinsRainPlates.get(image);
 const surface=document.createElement('canvas');surface.width=W;surface.height=H;
 const c=surface.getContext('2d',{willReadFrequently:true});
 c.drawImage(image,0,0,W,H);
 let frame;try{frame=c.getImageData(0,0,W,H);}catch{ruinsRainPlates.set(image,image);return image;}
 const src=frame.data.slice(),stride=W*4;
 for(let y=9;y<H-9;y++)for(let x=3;x<W-3;x++){
  const i=y*stride+x*4;
  const excess=j=>src[j+2]-(src[j-12+2]+src[j+12+2])*.5;
  const strength=Math.min(excess(i),Math.max(excess(i-7*stride),excess(i+7*stride),excess(i-7*stride-4),excess(i+7*stride+4)));
  if(strength<2||src[i+2]<src[i]*1.05||src[i+1]<src[i])continue;
  const clean=clamp(strength/8,.35,.97);
  for(let k=0;k<3;k++)frame.data[i+k]=blendNumber(src[i+k],(src[i-12+k]+src[i+12+k])*.5,clean);
 }
 c.putImageData(frame,0,0);ruinsRainPlates.set(image,surface);return surface;
}
function paintRuinsBackdrop(c,g){

 const r=g.ruins,a=r.areaInfo,z=a.arena?1:1.19;
 const span=W-W/z,focus=clamp(ruinsLocal(g.p.x)-W*.40/z,0,span);
 if(!a.arena&&Math.abs(focus-r.camera)>27)r.camera+=(focus-r.camera)*.17;
 if(a.arena)r.camera=0;
 const target=a.vertical?g.p.y+clamp(g.p.vy*.10,-45,47)-(a.fire?58:0):0;
 r.cameraY+=(target-r.cameraY)*.14;
 const image=art.ruins?.['scene'+r.area]?.image??art.ruins?.[a.screen]?.image;
 c.fillStyle='#192922';c.fillRect(0,0,W,H);
 if(image){
  const shift=span?r.camera/span:0,dx=-18-shift*32,dy=clamp(r.cameraY*.083,-27,34)-17;
  c.drawImage(a.arena?ruinsRainPlate(image):image,dx,dy,W+68,H+44);
  c.save();c.translate(dx,dy);c.scale((W+68)/W,(H+44)/H);
  if(a.water?.length&&r.area===9)paintMovingRuinsWater(c,image,a,g.visualFrame);
  paintRuinsAir(c,a,g.visualFrame);
  if(a.arena)paintCourtyardMist(c,g.visualFrame);
  templeBackdropFX(c,g,image);
  if(r.area===9)for(const x of a.light??[])paintRuinsLight(c,x,g.visualFrame,475);
  c.restore();
 }
 const shade=c.createLinearGradient(0,0,0,H);
 shade.addColorStop(0,'#14231e57');shade.addColorStop(.31,'#193d2d0b');
 shade.addColorStop(.7,a.fire?'#87341034':'#18242004');shade.addColorStop(1,'#0c1716c4');
 c.fillStyle=shade;c.fillRect(0,0,W,H);
 c.translate(-r.camera*z,H*.79-FLOOR*z+r.cameraY*z);c.scale(z,z);
}
function paintRuinsLight(c,x,f,base){
 let light=ruinsLightCache.get(base);
 if(!light){
  light=document.createElement('canvas');light.width=194;light.height=base;
  const ctx=light.getContext('2d');
  const fade=ctx.createLinearGradient(0,0,0,base);
  fade.addColorStop(0,'#fffad3b5');fade.addColorStop(.4,'#eaf6cc58');fade.addColorStop(1,'#c8eed300');
  ctx.filter='blur(8px)';
  poly(ctx,[[26,-35],[60,-35],[159,base],[82,base]],null,0,fade);
  ctx.filter='blur(2.5px)';
  ctx.globalAlpha=.53;
  poly(ctx,[[37,-18],[45,-18],[129,base],[104,base]],null,0,fade);
  ctx.globalAlpha=.45;
  poly(ctx,[[54,-18],[59,-18],[159,base],[137,base]],null,0,fade);
  ruinsLightCache.set(base,light);
 }
 c.drawImage(light,x-90,0);
 for(let i=0;i<17;i++){
  const u=(f*.0025+ruinsNumber(x,i))%1;
  ellipse(c,x-56+112*u+Math.sin(f*.026+i)*19+ruinsNumber(i,x)*19,u*base,1.3,1.25,rgb('255,246,195',Math.sin(u*Math.PI)*.44));
 }
}
function paintMovingRuinsWater(c,image,area,f){
 let source=ruinsWaterCache.get(image);
 if(!source){
  source=document.createElement('canvas');source.width=W;source.height=H;
  source.getContext('2d').drawImage(image,0,0,W,H);ruinsWaterCache.set(image,source);
 }
 for(const {x,w,head,pool} of area.water){
  const left=Math.round(x-w*.5),width=Math.round(w),height=pool-head;
  c.save();c.beginPath();
  c.moveTo(x-w*.46,head);c.lineTo(x+w*.33,head);c.lineTo(x+w*.49,pool);c.lineTo(x-w*.51,pool);
  c.closePath();c.clip();
  for(let band=0;band<3;band++){
   const start=Math.round(left+band*width/3),wide=Math.ceil(width/3)+1;
   const period=28+band*9,phase=(f*(1+band*.12)+x*.37)%period/period;
   for(const u of [phase,(phase+.5)%1]){
    const shift=u*30,opacity=Math.sin(Math.PI*u)**2;
    c.globalAlpha=opacity*.92;
    c.drawImage(source,start,head-12,wide,height+12,start+Math.sin(f*.07+band)*1.6,head-12+shift,wide,height+12);
   }
  }
  c.globalAlpha=1;
  const water=c.createLinearGradient(x-w*.46,0,x+w*.52,0);
  water.addColorStop(0,'#a4e7e100');water.addColorStop(.4,'#afeaeb19');water.addColorStop(.76,'#ddfffc2f');water.addColorStop(1,'#a8e8ed00');
  c.fillStyle=water;c.fillRect(left,head,width,height);
  c.restore();
  for(let i=0;i<5;i++){
   const u=(f+i*16)%80/80;
   c.beginPath();c.ellipse(x,pool+u*12,w*(.12+u*.88),1.2+u*6,0,0,Math.PI*2);
   c.lineWidth=1.3;c.strokeStyle=rgb('208,251,242',(1-u)*.41);c.stroke();
  }
  for(let i=0;i<9;i++){
   const u=(f+i*13)%49/49,k=ruinsNumber(i,x)-.5;
   ellipse(c,x+k*w*(.7+u),pool-Math.sin(u*Math.PI)*(5+Math.abs(k)*30),1.1+u*1.1,1,rgb('220,251,240',(1-u)*.53));
  }
 }
 if(area.screen!==3)return;
 // Move the existing reflections across the pool in narrow bands so the
 // water has texture all the way to the banks.
 c.save();c.beginPath();
 c.moveTo(228,491);c.lineTo(397,471);c.lineTo(538,470);c.lineTo(738,479);c.lineTo(862,495);
 c.lineTo(1130,513);c.lineTo(1130,568);c.lineTo(208,568);c.closePath();c.clip();
 for(let y=471;y<571;y+=3){
  const depth=(y-471)/100,shift=Math.sin(y*.19-f*.074)*(2.2+depth*7)+Math.sin(f*.039+y*.088)*3;
  c.globalAlpha=.66+depth*.26;
  c.drawImage(source,200,y,W-190,3,200+shift,y,W-190,3);
 }
 c.restore();
}
function paintCourtyardMist(c,f){
 const damp=c.createLinearGradient(0,141,0,583);
 damp.addColorStop(0,'#8eb4bc00');damp.addColorStop(.59,'#89aeb836');damp.addColorStop(.82,'#a2c2bf50');damp.addColorStop(1,'#789b9a17');
 c.fillStyle=damp;c.fillRect(0,141,W,442);
 for(let i=0;i<8;i++){
  const u=(f*(.00085+i*.00017)+i*.214)%1,rx=156+i*16,ry=24+(i%4)*11;
  const x=-rx+u*(W+rx*2),y=305+i*26+Math.sin(f*.016+i)*16;
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  const fog=c.createRadialGradient(0,0,0,0,0,rx);
  fog.addColorStop(0,rgb(i%2?'202,225,222':'168,203,212',.20+(i%3)*.035));
  fog.addColorStop(.61,rgb('172,207,211',.10));fog.addColorStop(1,'#a5c9cc00');
  ellipse(c,0,0,rx,rx,fog);c.restore();
 }
}
function paintRuinsAir(c,area,f){
 const warm=area.fire?'192,133,91':'183,222,215';
 for(let i=0;i<5;i++){
  const u=(f*(.0007+i*.00017)+i*.218)%1,x=-170+u*(W+340),y=367+i*35+Math.sin(f*.027+i)*13;
  const veil=c.createRadialGradient(x,y,0,x,y,105+i*17);
  veil.addColorStop(0,rgb(warm,.042+i*.008));veil.addColorStop(1,rgb(warm,0));
  ellipse(c,x,y,105+i*17,18+i*5,veil);
 }
 for(let i=0;i<22;i++){
  const u=(f*.002+ruinsNumber(i,area.screen))%1,x=((i*227+f*(.37+(i%3)*.65))%(W+25))-12;
  const y=95+ruinsNumber(i,53)*422+Math.sin(u*Math.PI*2)*22;
  ellipse(c,x,y,.65+i%3*.38,.7,rgb(warm,.29*Math.sin(u*Math.PI)));
 }
}
function paintRuinsStone(c,s,f){
 const x=s.left,y=FLOOR-s.top,w=s.right-x,h=Math.max(26,s.top-s.bottom);
 if(s.kind==='coals'){
  const glow=c.createLinearGradient(0,y,0,y+54);glow.addColorStop(0,'#472418');glow.addColorStop(.38,'#241510');glow.addColorStop(1,'#151616');
  c.fillStyle=glow;c.fillRect(x,y,w,h);
  for(let i=0;i<w/9;i++){
   const n=ruinsNumber(x,i),ex=x+3+i*9,ey=y+n*29;
   ellipse(c,ex,ey,4+n*4,2+n*2,i%5?'#332521':rgb('255,110,33',.5+.2*Math.sin(f*.09+i)));
  }
  return;
 }
 let tile=ruinsStoneCache.get(s);
 if(!tile){
  tile=document.createElement('canvas');tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d'),weak=s.kind==='weak'||s.kind==='drop';
  const broken=['rubble','bridge','slab'].includes(s.kind),span=broken?w:70;
  ctx.fillStyle='#242d2a';ctx.fillRect(0,0,w,h);
  for(let row=0;row*28<h;row++)for(let i=0;i<w/span+2;i++){
   const edge=n=>n*span+(ruinsNumber(x+n,row+17)-.5)*(broken?0:24);
   const shift=row%2&&span<w?36:0,left=edge(i)-shift,right=edge(i+1)-shift;
   const top=row*28,k=ruinsNumber(x+left,row),j=2+k*7;
   const slab=ctx.createLinearGradient(left,top,left+(right-left)*.29,top+29);
   slab.addColorStop(0,weak?'#9a876d':rgb('162,170,147',.54+k*.36));
   slab.addColorStop(.23,weak?'#6c5948':k>.46?'#677568':'#59685f');slab.addColorStop(.8,k>.7?'#4a584f':'#465149');slab.addColorStop(1,'#333d39');
   poly(ctx,[[left+1,top+1],[right-4,top],[right-1,top+j],[right-j,top+24],[left+j,top+27],[left+1,top+22]],'#222d28',1,slab);
   for(let n=0;n<span*1.5;n++){
    const u=ruinsNumber(n+left,row+31),v=ruinsNumber(n+127+left,row+48);
    ctx.fillStyle=rgb(n%3?'210,216,183':'20,25,22',.045+.25*u*u);
    ctx.fillRect(left+u*(right-left),top+3+v*21,1+v*3,1+Number(v>.8));
   }
   const crack=left+(right-left)*.74;
   if(k>.31)poly(ctx,[[crack,top+1],[crack-4,top+9],[crack+3,top+16],[crack,top+26]],'#1b2926a6',weak?2.1:1);
  }
  for(let i=2;i<w;i+=3){
   const k=ruinsNumber(x+i,17),patch=Math.sin(i*.085+x)*.34+.44;
   if(k>patch)continue;
   ellipse(ctx,i,1+k*15,2+k*9,1.2+k*4,k>.22?'#576742':'#899452');
   if(k<.09)stroke(ctx,i,1,i+5,9+patch*11,'#627e49b0',1);
  }
  ruinsStoneCache.set(s,tile);
 }
 c.drawImage(tile,x,y);
}
function paintRuinsFire(c,x,y,h,f,alpha=1,dir=0){
 const palette=FIRE_PALETTES.orange;
 for(let i=0;i<3;i++){
  const sway=Math.sin(f*.135+i*2.4),xx=x+(i-1)*h*.16;
  firePlume(c,xx,y+4,h*(.42+.17*i),h*(.67+.12*i+.18*sway),f+i*13,alpha*(.8+i*.07),palette,dir*.80+sway*.17);
 }
 for(let i=0;i<6;i++){
  const u=(f*(1+i%3*.45)+i*17)%64/64;
  const xx=x+dir*h*u*.5+Math.sin(i*53+u*5)*(4+u*h*.28),yy=y-u*h*1.55;
  stroke(c,xx,yy,xx-dir*3,yy+3+u*4,rgb(palette[2+i%2],alpha*(1-u)),1.6-u);
 }
}
function paintRuinsRain(c,g,x,bottom,wide=false){
 const f=g.visualFrame,span=wide?1130:103,height=wide?1010:760;
 const courtyard=g.ruins.areaInfo.arena;
 const count=wide?(courtyard?195:g.ruins.areaInfo.fire?102:286):43;
 c.save();
 if(!wide){c.beginPath();c.rect(x-span/2,bottom-height,span,height);c.clip();}
 const wind=wide?(courtyard?8:3.5)+3*Math.sin(f*.032):1.2;
 for(let band=0;band<4;band++){
  c.beginPath();
  for(let i=band;i<count;i+=4){
   const a=ruinsNumber(i,x),dx=x+(a-.5)*span,dy=bottom-height+((i*97+f*(7+3*a))%height);
   c.moveTo(dx-wind,dy);c.lineTo(dx,dy+(courtyard?6+16*a:8+23*a));
  }
  c.strokeStyle=rgb('201,237,239',courtyard?.069+band*.041:.07+band*.064);c.lineWidth=.44+band*.20;c.stroke();
 }
 if(!wide)for(let i=0;i<14;i++){
  const u=(f+i*11)%34/34,dx=x+(ruinsNumber(i,x)-.5)*span;
  ellipse(c,dx,bottom-18*Math.sin(u*Math.PI),2.3*(1-u),.8,'#e1faff82');
 }
 c.restore();
 if(!wide){
  ellipse(c,x,bottom+1,42,4,'#a2cde054');
  for(let i=0;i<3;i++){const u=(f+i*18)%58/58;ellipse(c,x+(i-1)*11,bottom+1,4+u*30,1+u*2,rgb('200,236,240',(1-u)*.25));}
  const p=g.p,form=g.currentGem();
  if(Math.abs(ruinsLocal(p.x)-x)<42&&Math.abs(FLOOR-p.y-bottom)<120&&form!=='normal'){
   const palette={fire:'244,223,187',ice:'177,246,255',storm:'226,240,123',magnetic:'207,168,250',earth:'152,207,218'};
   for(let i=0;i<11;i++){const age=(f+i*7)%29/29;ellipse(c,ruinsLocal(p.x)+(i-5)*6+Math.sin(age*5)*8,FLOOR-p.y-91-age*36,1+age*3,1+age*2,rgb(palette[form],.55*(1-age)));}
  }
 }
}
function paintRuinsTerrain(c,g,front=false){
 const r=g.ruins,a=r.areaInfo,f=g.visualFrame;
 if(front){
  const climate=TEMPLE_SCENES[r.area];
  if(!climate)return;
  templeForegroundFX(c,g,climate);
  if(climate.rain){
   c.save();c.globalAlpha=climate.rain;
   paintRuinsRain(c,g,560,FLOOR-Math.min(0,a.fire?.[2]??a.exit)+14,true);
   c.restore();
  }
  for(const x of climate.rain?a.rain??[]:[]){
   const top=Math.max(a.exit<0?a.exit:0,...r.solids(g).filter(t=>t.left<x&&t.right>x).map(t=>t.top));
   paintRuinsRain(c,g,x,FLOOR-top);
  }
  return;
 }
 if(a.rest){
  const shrine=a.secretRoom?720:618;
  for(const x of [shrine-133,shrine-74,shrine+65,shrine+128]){
   const y=FLOOR-10,rad=42+Math.sin(f*.08+x)*5,light=c.createRadialGradient(x,y-8,1,x,y-8,rad);
   light.addColorStop(0,'#ffb96a58');light.addColorStop(1,'#ffb96a00');
   ellipse(c,x,y-8,rad,rad,light);
   c.fillStyle='#b69264';c.fillRect(x-2,y-2,4,11);
   ellipse(c,x+Math.sin(f*.19+x),y-6,1.35,3.8,'#fff2b1');
  }
  c.strokeStyle='#b2bd9a3b';c.lineWidth=2;
  for(let i=0;i<3;i++){c.beginPath();c.ellipse(shrine,FLOOR-1,36+i*16,3+i*2,0,0,Math.PI*2);c.stroke();}
 }
 for(const s of r.solids(g)){
  const weak=r.jobs.find(t=>t.kind==='weak'&&s.left===t.left&&g.frame>=t.start&&g.frame<t.start+t.delay);
  c.save();if(weak)c.translate(Math.sin(f*1.51)*2,Math.cos(f*1.4)*1.5);
  paintRuinsStone(c,s,f);
  c.restore();
 }
 if(a.fire){
  const [left,right,height]=a.fire,y=FLOOR-height;
  c.save();c.beginPath();c.rect(left,y-143,right-left,151);c.clip();
  const heat=c.createLinearGradient(0,y-131,0,y+7);heat.addColorStop(0,'#9b341600');heat.addColorStop(1,'#fe782874');
  c.fillStyle=heat;c.fillRect(left,y-131,right-left,138);
  for(let i=0;i<19;i++){
   const x=left+(i+.5)*(right-left)/19;
   paintRuinsFire(c,x,y,56+ruinsNumber(i,13)*54,f+i*9,.86);
  }
  c.restore();
 }
 if(a.iceGem){
  const x=a.iceGem,y=FLOOR-38+Math.sin(f*.067)*5;
  paintElementGem(c,'ice',x,y,53);
  text(c,'UP · ICE',x,y+32,10,'#d7f6fb','center',true);
 }
 if(a.gem)paintElementGem(c,'fire',a.gem,FLOOR-38+Math.sin(f*.067)*5,53);
 if(a.door)paintRuinsArch(c,a.door,FLOOR);
 if(a.secretRoom)paintRuinsArch(c,1063,FLOOR);
 if(a.chest){
  const x=a.chest,y=FLOOR;
  poly(c,[[x-31,y],[x-33,y-20],[x-21,y-30],[x+24,y-30],[x+33,y-20],[x+31,y]],'#32291e',2,'#64503a');
  const top=r.bonusClaimed?y-41:y-31;
  poly(c,[[x-30,y-18],[x-28,top],[x+27,top],[x+32,y-17]],'#aa925b',2,r.bonusClaimed?'#221f1a':'#87643e');
  for(const band of [-19,18])stroke(c,x+band,y-26,x+band,y-2,'#b39866',3);
  if(!r.bonusClaimed){ellipse(c,x,y-19,4,5,'#edd48d');text(c,'UP · OPEN',x,y-52,11,'#ebd3a6','center',true);}
 }
 if(a.offerings)for(const [i,x] of a.offerings.entries()){
  c.fillStyle=i===3?'#5c5646':'#586763';c.fillRect(x-21,FLOOR-19,42,19);
  ellipse(c,x,FLOOR-22,18,4,i===3?'#baa46c':'#80cdb2');
 }
 for(const t of r.jobs)paintRuinsTrap(c,g,t);
 for(const impact of g.effects){
  if(impact.kind!=='ruinsArrowImpact')continue;
  const u=clamp((g.frame-impact.start)/impact.life,0,1),x=ruinsLocal(impact.x),y=FLOOR-impact.y;
  for(let i=0;i<6;i++){
   const spread=(i-2.5)*7*u,dx=impact.dir*(5+i*4)*u;
   stroke(c,x+dx,y+spread,x+dx+impact.dir*(5-i*.45),y+spread+i-3,rgb('255,209,143',(1-u)*.85),1.4);
  }
 }
 for(const arrow of r.arrows){
  const {x,y,dir}=arrow,s=FLOOR-y;
  if(arrow.trap.statue)paintCourtyardArrow(c,x,s,dir);
  else{
   stroke(c,x-dir*23,s,x,s,'#e7d4a3',2);
   poly(c,[[x,s],[x-dir*7,s-3],[x-dir*6,s+3]],'#fcf3d9',1,'#ddc6a2');
  }
 }
 if(a.arena){
  const open=r.done||r.wave>0&&!ruinsAlive(g);
  if(open)text(c,'GATE OPEN',1033,FLOOR-38,13,'#ffe8b3','center',true);
 }else if(a.enemy==='moths'){
  paintToppledHallExit(c,a.exit,g.visualFrame);
 }else{
  const x=1064,y=FLOOR-a.exit;
  stroke(c,x-13,y-44,x+9,y-44,'#fff2bd',2);
  poly(c,[[x+2,y-51],[x+10,y-44],[x+2,y-37]],'#fff2bd',2);
 }
}
function paintToppledHallExit(c,floor,frame){
 const x=981,y=FLOOR-floor-74;
 c.save();
 c.globalAlpha=.68+.25*Math.sin(frame*.067);
 for(const shift of [0,10]){
  poly(c,[[x+shift-4,y-8],[x+shift+2,y],[x+shift-4,y+8]],'#f7ce8c',2);
 }
 c.restore();
}
function paintRuinsArch(c,x,y){
 const shade=c.createLinearGradient(x-41,y-125,x+41,y);
 shade.addColorStop(0,'#697564');shade.addColorStop(.55,'#49544a');shade.addColorStop(1,'#242e29');
 c.beginPath();c.moveTo(x-43,y);c.lineTo(x-43,y-71);c.bezierCurveTo(x-43,y-112,x-24,y-130,x,y-134);
 c.bezierCurveTo(x+27,y-129,x+43,y-109,x+43,y-71);c.lineTo(x+43,y);c.closePath();c.fillStyle=shade;c.fill();
 c.beginPath();c.moveTo(x-27,y);c.lineTo(x-27,y-68);c.quadraticCurveTo(x-27,y-103,x,y-112);
 c.quadraticCurveTo(x+27,y-103,x+27,y-68);c.lineTo(x+27,y);c.closePath();
 const depth=c.createLinearGradient(x-25,y-84,x+29,y);depth.addColorStop(0,'#071211');depth.addColorStop(1,'#26352b');
 c.fillStyle=depth;c.fill();c.strokeStyle='#87957b';c.lineWidth=1.5;c.stroke();
 for(let i=0;i<5;i++)for(const dir of [-1,1]){
  const yy=y-4-i*20,xx=x+dir*(i===4?25:27);
  stroke(c,xx,yy,x+dir*(i===4?40:43),yy-1,'#26312c',2);
 }
 for(let i=0;i<40;i++){
  const dir=i%2?1:-1,n=ruinsNumber(x,i),yy=y-6-n*84,xx=x+dir*(30+ruinsNumber(i,x)*10);
  stroke(c,xx,yy,xx+2,yy-1,'#a1a98550',1);
 }
 stroke(c,x-26,y-3,x+25,y-3,'#77806c',2);
}
function paintCourtyardArrow(c,x,y,dir){
 c.save();c.translate(x,y);c.scale(dir,1);
 stroke(c,-42,0,-1,0,'#192723',3.3);
 stroke(c,-42,-.45,-1,-.45,'#e2b074',1.65);
 poly(c,[[0,0],[-13,-4],[-10,0],[-13,4]],'#453c2c',1,'#ffd9a1');
 poly(c,[[-34,0],[-42,-5],[-45,-4],[-39,0],[-45,4],[-42,5]],'#504136',1,'#b66e45');
 c.restore();
}
const courtyardArcherTextures=new WeakMap();
function courtyardArcherTexture(image,density){
 let sizes=courtyardArcherTextures.get(image);
 if(!sizes){sizes=new Map();courtyardArcherTextures.set(image,sizes);}
 if(sizes.has(density))return sizes.get(density);
 const plate=document.createElement('canvas'),height=COURTYARD_ARCHER.height*density;
 plate.height=height;plate.width=Math.round(height*image.width/image.height);
 const ctx=plate.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,plate.width,plate.height);
 const pixels=ctx.getImageData(0,0,plate.width,plate.height),source=pixels.data.slice(),stride=plate.width*4;
 // Restore detail softened by scaling. Keep the original antialiased silhouette.
 for(let y=1;y<plate.height-1;y++)for(let x=1;x<plate.width-1;x++){
  const i=y*stride+x*4,neighbors=[i-4,i+4,i-stride,i+stride];
  if(source[i+3]<245||neighbors.some(at=>source[at+3]<245))continue;
  for(let channel=0;channel<3;channel++){
   const value=source[i+channel],average=neighbors.reduce((sum,at)=>sum+source[at+channel],0)*.25;
   pixels.data[i+channel]=value+clamp((value-average)*.51,-17,17);
  }
 }
 ctx.putImageData(pixels,0,0);sizes.set(density,plate);return plate;
}
function paintCourtyardArcher(c,g,t,warning,age){
 const x=t.from,y=FLOOR-t.pedestal,dir=t.dir;
 c.save();c.translate(x,y);c.scale(dir,1);
 const image=art.ruinsProps?.archer?.image,frame=courtyardArcherAtlasFrame(g,t);
 const {height,string,draw,shaft,reload}=COURTYARD_BOW;
 const recoil=age>=0&&age<reload+6?Math.max(0,1-(age%reload)/5):0;
 let nocking=warning||age>=5&&age<reload;
 let pull=warning?clamp(1+age/t.delay,0,1):nocking?(age-5)/(reload-5):0;
 let gripX=33.5,gripY=-height,nock=string-pull*draw;
 if(frame){
  const {m,move,index,im,attachment}=frame,[cw,ch]=m.cell,[l,top,r,b]=move.bounds[index];
  // Reuse only the original integrated stone plinth, not the legacy figure.
  // The sprite soles are planted on its top at the original world height.
  const baseHeight=COURTYARD_ARCHER.height*(37/360),baseY=-baseHeight;
  ellipse(c,5,-.8,28,2.8,'#16262394');
  if(image)c.drawImage(image,0,image.height*323/360,image.width,image.height*37/360,COURTYARD_ARCHER.left,baseY,COURTYARD_ARCHER.height*image.width/image.height,baseHeight);
  const local=([px,py])=>[5+(px-m.centerX)*m.scale,baseY+(py-m.baseline)*m.scale];
  const [dx,dy]=local([l,top]),[gx,gy]=local(attachment.grip),[hx]=local(attachment.drawHand);
  c.drawImage(im,index%move.cols*cw+l,Math.floor(index/move.cols)*ch+top,r-l,b-top,dx,dy,(r-l)*m.scale,(b-top)*m.scale);
  gripX=gx;gripY=gy;
  // The tell starts with a reach for an arrow. Once nocked, the string is
  // pulled to the reviewed rear-hand x instead of floating outside the hand.
  if(warning&&index<4)nocking=false;
  if(!warning&&frame.name==='volley'&&index<5)nocking=false;
  nock=nocking?Math.min(gripX-10,hx):gripX-10.5;
 }else if(image){
  const stoneHeight=COURTYARD_ARCHER.height,density=clamp(Math.round(Math.abs(c.getTransform().d)),1,3);
  const texture=courtyardArcherTexture(image,density);
  ellipse(c,5,-.8,28,2.8,'#16262394');
  c.drawImage(texture,COURTYARD_ARCHER.left,-stoneHeight,texture.width/density,stoneHeight);
 }
 const tip=gripX-10.5;
 c.beginPath();c.moveTo(tip,gripY-21);c.quadraticCurveTo(gripX+10.5,gripY,tip,gripY+22);
 const bow=c.createLinearGradient(tip,gripY-20,gripX+3.5,gripY+16);
 bow.addColorStop(0,'#d7c395');bow.addColorStop(.51,'#8e7753');bow.addColorStop(1,'#b4a07a');
 c.strokeStyle='#3b3c30';c.lineWidth=3.8;c.stroke();c.strokeStyle=bow;c.lineWidth=2;c.stroke();
 poly(c,[[tip,gripY-21],[nock,gripY],[tip,gripY+22]],nocking?'#f0d7a2':'#737f68',1.65);
 if(warning||nocking){
  const heat=c.createRadialGradient(gripX,gripY,0,gripX,gripY,17);
  heat.addColorStop(0,rgb('255,209,127',.18+.31*pull));heat.addColorStop(1,'#eaa45400');
  ellipse(c,gripX,gripY,17,17,heat);
 }
 if(nocking)paintCourtyardArrow(c,nock+shaft,gripY,1);
 else if(recoil>0){
  // A short visual release flash; the independent projectile retains its original muzzle.
  for(let i=0;i<4;i++)stroke(c,gripX,gripY,gripX+5+recoil*8,gripY-6+i*4,rgb('250,212,153',recoil*.73),1.2);
 }
 c.restore();
}
function paintRuinsTrap(c,g,t){
 const x=t.x,y=FLOOR-t.y,f=g.frame,age=f-t.start-t.delay,spec=RUINS.traps[t.kind];
 const warning=f>=t.start&&age<0,active=age>=0&&age<spec.active;
 const bright=warning||active;
 if(t.kind!=='jet'&&(t.kind!=='weak'||g.ruins.solids(g).some(s=>s.left===t.left))){
  const w=t.kind==='weak'?Math.min(36,(t.right-t.left)*.39):t.statue?31:t.wide?33:24;
  const inlay=bright?'#ffe196':'#bc9c60';
  poly(c,[[x-w,y+1],[x-w+5,y-8],[x+w-5,y-8],[x+w,y+1]],inlay,1.7,bright?'#846043':'#494346');
  stroke(c,x-w+5,y+2,x+w-5,y+2,'#282421',2);
  for(const side of [-1,1])ellipse(c,x+side*(w-8),y-3,2,1.5,inlay);
  poly(c,[[x-8,y-2],[x,y-6],[x+8,y-2],[x,y+1]],inlay,1);
 }
 if(t.kind==='spear'){
  const tips=t.wide?2:1;
  for(let n=-tips;n<=tips;n++){
   const xx=x+n*15;
   ellipse(c,xx,y+4,5,2,'#141a20');
   if(active){
    const extension=clamp(Math.min((age+1)/6,(48-age)/12),0,1)*74;
    poly(c,[[xx-2,y+4],[xx-2,y-extension+9],[xx,y-extension],[xx+3,y-extension+9],[xx+2,y+4]],'#252e33',1,'#dbdcc0');
   }
  }
 }
 if(t.statue)paintCourtyardArcher(c,g,t,warning,age);
 else if(t.kind==='arrow'){
  const yy=y-(t.high?122:54);
  ellipse(c,t.from,yy,7,5,bright?'#ffc68c':'#2f3935');
  if(warning)stroke(c,t.from,yy,t.from-Math.min(106,Math.abs(t.from-x)+40),yy,'#f4af586a',1.5);
 }
 if(t.kind==='flame'){
  ellipse(c,t.from-13,y-126,8,4,bright?'#ff8b38':'#4b382d');
  if(active)for(let k=0;k<6;k++)paintRuinsFire(c,t.from-k*23,y-13,34-k*2,f+k*8,.75,-1);
 }
 if(t.kind==='slab'){
  if(warning||active)ellipse(c,x,y+1,24+clamp((age+t.delay)/30,0,1)*25,5,'#1a1927bd');
  if(age<8){
   const height=active?y-239*(1-age/8):y-239;
   c.fillStyle='#182627';c.fillRect(x-41,y-253,82,25);
   const half=t.wide?46:27;
   c.save();c.translate(0,height-y);
   t.ceilingStone??=ruinsStone(x-half,x+half,t.y,'slab',t.y-37);
   paintRuinsStone(c,t.ceilingStone,f);c.restore();
   if(warning)for(let i=0;i<8;i++){const u=(i*17+f*5)%100/100;ellipse(c,x+(i-4)*6,height+u*230,1.6,1.1,'#e5d8aa75');}
  }
 }
 if(t.kind==='jet'){
  if(warning)ellipse(c,x,y-2,26,8,'#ffb84b91');
  if(active)paintRuinsFire(c,x,y,118,f,.94);
 }
}
function paintRuinsHUD(c,g){
 const r=g.ruins,a=r.areaInfo,f=g.frame;
 round(c,22,17,260,83,9,'#122522ed');
 text(c,'REINA',39,39,13,'#fff1d2','left',true);
 if(g.currentGem()!=='normal')paintElementGem(c,g.currentGem(),251,36,29);
 text(c,g.currentGem().toUpperCase(),g.currentGem()==='normal'?265:233,39,12,'#ffe9bd','right',true);
 if(g.p.spiritFrozen>f||g.p.spiritChill>f)text(c,g.p.spiritFrozen>f?'FROZEN':'CHILLED',151,78,10,'#a9eaff','left',true);
 bar(c,39,48,224,g.p.hp/g.p.max,'#a9d375');
 text(c,Math.ceil(g.p.hp)+' / '+g.p.max+' HP',39,78,12,'#d5e0d1','left',true);
 text(c,r.test?'TEMPLE PLAYTEST':'STORY RULES',265,78,10,'#b4d7cc','right',true);
 round(c,310,17,500,83,8,'#172a27e5');
 text(c,'OVERGROWN RUINS  /  '+a.screen+' OF 4  ·  '+RUINS_TITLES[a.screen-1].toUpperCase(),560,38,12,'#d8c69b','center',true);
 text(c,a.name,560,71,26,'#fff4d7','center',true);
 const note=r.done?'Temple cleared. The guardians have fallen.':r.respawn?.kind==='fire'?(r.test?'Test recovery · fire pit':'Fire pit · returning to checkpoint'):
  r.hang?'Up / Jump  Climb   ·   Down  Release   ·   Jump away  Wall jump':
  a.door&&Math.abs(ruinsLocal(g.p.x)-a.door)<39&&g.p.y>=0?'Up · Enter the Hidden Reliquary':a.note;
 round(c,98,562,924,43,9,'#132421ec');
 text(c,note,560,589,15,'#f7e9c9','center',true);
 if(g.options.spiritDebug){
  const rows=spiritDifficultyText(g),tokens=g.guardCombatSlots();
  if(rows.length){
   round(c,22,105,463,30+17*rows.length,7,'#142724ed');
   text(c,'Spirit AI · '+tokens.active+' / '+tokens.limit+' attack tokens',36,124,11,'#e1f3ea','left',true);
   for(const [i,row] of rows.entries())text(c,row,36,142+i*17,10,'#e9dcc0');
  }
 }
 if(r.possession){
  const q=r.possession,left=(q.rejected?SPIRIT.reject:SPIRIT.possessTime)-(f-q.start);
  text(c,q.rejected?'REJECTED':'POSSESSED',560,130,16,'#fff0d3','center',true);
  bar(c,483,140,154,clamp(left/(q.rejected?SPIRIT.reject:SPIRIT.possessTime),0,1),'#edaa7a');
 }
 paintSnakeHUD(c,g);
 if(a.rest)text(c,'TRAP-FREE',1088,63,12,'#c2edca','right',true);
 if(r.test)text(c,'Pit fatalities disabled',1090,89,12,'#cad7cd','right',false);
 if(r.flash?.until>f){
  text(c,r.flash.text,560,151,16,r.flash.color??'#e0f3df','center',true);
  c.fillStyle=rgb('224,234,203',.045*Math.min(1,(r.flash.until-f)/34));c.fillRect(0,0,W,H);
 }
 if(r.respawn){
  const age=f-r.respawn.start,opacity=age<RUINS.fade?age/RUINS.fade:1-(age-RUINS.fade)/RUINS.drop;
  c.fillStyle=rgb('0,0,0',clamp(opacity,0,1));c.fillRect(0,0,W,H);
 }
}
