/* Aqualis — first visit. Separate route controller; uses Reina's existing
 * land combat/locomotion and UnderwaterPool. All gameplay runs at 60 Hz. */
(function(root){
'use strict';
const U=typeof module!=='undefined'?require('./reina-underwater.js'):root;
const P=typeof module!=='undefined'?require('./crimson-piranha.js'):root;
const L=typeof module!=='undefined'?require('./lionfish.js'):root;
const S=typeof module!=='undefined'?require('./riptide-shark.js'):root;
const {UnderwaterPool,UNDERWATER}=U;
const W=1120,H=630,FLOOR=477,END=1040,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t,rand=n=>Math.sin(n*43.385+2.12)*.5+.5;
// Water shallower than this (ground to surface) is waded on foot: Reina is 166 px
// tall, so swimming in it pushed her upright pose through the floor.
const AQUALIS_WADE={swimDepth:178,exitDepth:160,standHalf:86};
// Resident groups cut from residents.png: [sx, sy, sw, sh]; feet at the bottom.
const RESIDENT_GROUPS=Object.freeze({citizensA:[0,110,402,302],guards:[432,4,362,408],citizensB:[836,120,402,292]});
// Where residents stand in each room: [group, centre x, feet y, height of a citizen in px].
const RESIDENT_PLACES=Object.freeze({
 market:[['citizensA',300,526,118],['guards',640,520,118],['citizensB',905,524,118]],
 canal:[['citizensB',1050,463,100]],
 archive:[['citizensA',432,379,96]],
 glasswalk:[['citizensA',430,522,118],['citizensB',835,522,118]],
 palace:[['guards',735,526,124],['citizensA',220,528,118]],
 'market-2':[['citizensB',200,526,118],['guards',485,524,118],['citizensA',955,528,118]],
 'canal-2':[['citizensA',1060,463,100]],
 'archive-2':[['citizensB',620,409,96]],
 'glasswalk-2':[['citizensB',250,522,118],['citizensA',865,522,118]],
 'palace-2':[['guards',920,526,124],['citizensB',115,528,118]]
});
const CITY=Object.freeze([
 {name:'Airlock Gate',file:'airlock',mode:'airlock',floor:536,hint:'Swim to the inner gate. Wait for the chamber to drain.',act:1},
 {name:'Market Terraces',file:'market',mode:'land',floor:535,platforms:[[300,485,461],[535,730,405],[790,965,459]],hint:'Explore the guarded market. Jump between the terraces.',act:1},
 {name:'Canal Streets',file:'canal',mode:'sled',floor:532,water:405,hazards:[[390,0,'bridge'],[510,1,'fish'],[575,0,'reverse'],[655,2,'stall'],[755,2,'eel'],[900,1,'gate']],hint:'R2 / E board · steer ← → · ↑ boost · jump · attack rune gates.',act:1},
 {name:'Kelp Gardens',file:'kelp',mode:'land',floor:534,platforms:[[320,470,476],[680,845,468]],hazards:[[300,1,'kelp'],[700,1,'kelp']],hint:'Avoid the grasping kelp. Attack or switch to Fire/Ice to escape.',act:1},
 {name:'Tidal Aqueduct',file:'aqueduct',mode:'sled',floor:526,water:400,hazards:[[350,1,'gap'],[635,0,'gap'],[870,2,'bridge']],hint:'Ride the elevated channel. Jump broken arches, steer to faster currents.',act:1},
 {name:'The Archive',file:'archive',mode:'mixed',floor:548,water:432,platforms:[[60,275,432],[340,525,381],[600,760,397],[875,1070,432]],hint:'R2 / E at the shell tablet to learn why the city is failing.',act:2},
 {name:'The Undercity',file:'undercity',mode:'mixed',floor:548,water:360,platforms:[[55,225,380],[300,470,430],[560,740,395],[870,1070,445]],valves:[185,805],hint:'R2 / E turn the pump valves to drain or fill the machinery room.',act:2},
 {name:'The Pipeline',file:'pipeline',mode:'swim',floor:580,water:90,hazards:[[385,0,'vent'],[690,0,'vent']],hint:'Steer with the current; avoid the telegraphed side vents.',act:2},
 {name:'Cavern Approach',file:'approach',mode:'swim',floor:586,water:14,enemy:'piranha',hint:'Follow the glowing coral. Watch for sea predators.',act:2},
 {name:'Cavern Shore',file:'shore',mode:'land',floor:535,platforms:[[280,455,459],[620,770,464]],hint:'R2 / E by the glowing trench marker for an optional dive.',act:2},
 {name:'Glasswalk Tunnel',file:'glasswalk',mode:'land',floor:530,hint:'Cross the observation tunnel before the cracks spread.',act:3},
 {name:'Flooded District',file:'district',riptideShark:true,mode:'mixed',floor:555,water:350,platforms:[[50,245,391],[300,485,424],[565,745,394],[870,1080,418]],valves:[180,810],hint:'Raise or lower the flood level with R2 / E; cross the rooftops.',act:3},
 {name:'Coral Palace',file:'palace',mode:'land',floor:535,mirrors:[340,700],hint:'R2 / E rotate the two shell mirrors. Fire or Storm energizes the beam.',act:3},
 {name:'Dome Crown',file:'crown',mode:'land',floor:515,platforms:[[300,480,452],[630,810,450]],hint:'Climb the catwalk and witness the giant eel. The boss comes later.',act:3},
 {name:'Trench Below',file:'trench',riptideShark:true,mode:'swim',floor:588,water:5,enemy:'lionfish',optional:true,hint:'Follow your light into the abyss. Recover the treasure and return to Cavern Shore.',act:2}
]);
// Each named section now has two independent, full-width gameplay screens.
// Theme/file is retained for existing mechanics; plate references a unique backdrop.
const EXTENSIONS=Object.freeze([
 {subname:'Receiving Hall',plate:'airlock-2',mode:'land',floor:536,platforms:[[275,445,473],[700,890,461]],hint:'Follow the lantern-lit promenade into Aqualis.'},
 {subname:'Fountain Court',plate:'market-2',platforms:[[260,410,470],[485,660,410],[795,950,450]],hint:'Cross the new fountain courtyard and terraced galleries.'},
 {subname:'Arcade Junction',plate:'canal-2',dock:565,hazards:[[295,1,'fish'],[430,2,'bridge'],[650,0,'reverse'],[775,1,'eel'],[930,2,'gate']],hint:'Steer through the junction, leap the currents, and strike the exit rune.'},
 {subname:'Kelp Nursery',plate:'kelp-2',platforms:[[340,500,457],[665,825,438]],hazards:[[245,1,'kelp'],[555,1,'kelp'],[875,1,'kelp']],hint:'Weave through the nursery. Free Reina from grasping kelp.'},
 {subname:'Shell Viaduct',plate:'aqueduct-2',dock:595,hazards:[[290,2,'gap'],[475,1,'bridge'],[715,1,'gap'],[895,0,'reverse']],hint:'Navigate the high viaduct and jump broken channels.'},
 {subname:'Memory Vault',plate:'archive-2',water:410,platforms:[[55,235,405],[295,455,367],[540,715,409],[830,1070,425]],tablet:650,tabletText:'Shell tablet: the dome crown requires both palace light channels.',hint:'Read the memory tablet before leaving the vault.'},
 {subname:'Pressure Chambers',plate:'undercity-2',water:350,platforms:[[55,245,385],[325,480,423],[685,840,394],[895,1070,445]],valves:[200,790],piston:[550,615],hint:'Operate the pressure valves and cross the rising piston.'},
 {subname:'Fractured Conduit',plate:'pipeline-2',hazards:[[280,0,'vent'],[605,0,'vent'],[870,0,'vent']],hint:'Swim through the fractured conduit; time the three steam vents.'},
 {subname:'Crystal Fault',plate:'approach-2',enemyPositions:[[430,410],[815,260]],hint:'Navigate the deep crystal fault and evade the patrolling fish.'},
 {subname:'Falls Grotto',plate:'shore-2',platforms:[[250,410,462],[775,950,450]],pool:630,trenchMarker:null,hint:'Cross the waterfall grotto. The deep pool offers a shortcut.'},
 {subname:'Observation Gallery',plate:'glasswalk-2',platforms:[[280,460,470],[655,825,459]],hint:'Cross the high observation gallery while the cracks spread.'},
 {subname:'Sunken Courtyard',plate:'district-2',water:340,platforms:[[50,255,390],[315,475,437],[560,725,385],[810,1080,426]],valves:[200,755],hint:'Control the courtyard flood and reach the upper terrace.'},
 {subname:'Audience Chamber',plate:'palace-2',mirrors:[260,770],hint:'Align both audience-chamber mirrors to open the palace passage.'},
 {subname:'Crown Pinnacle',plate:'crown-2',platforms:[[240,420,459],[515,660,420],[780,955,457]],hint:'Cross the highest catwalk to finish the first visit.'},
 {subname:'Abyssal Sanctum',plate:'trench-2',enemyPositions:[[690,350]],pearl:[880,460],hint:'Recover the abyssal pearl, then find the far passage.'}
].map((extension,index)=>Object.freeze({...CITY[index],...extension})));
const ART_ROOMS=[...CITY,...EXTENSIONS];
const art={plates:{},animals:{},ready:false};let loading;
const img=path=>new Promise((ok,no)=>{const image=new Image();image.onload=()=>ok(image);image.onerror=()=>no(Error(path));image.src=path;});
function loadAqualisArt(){return loading??=(async()=>{
 const base='assets/aqualis/';
 await Promise.all(ART_ROOMS.map(async d=>{const key=d.plate??d.file;try{art.plates[key]=await img(base+key+'.webp');}catch(e){console.warn('Aqualis plate',e.message);}}));
 await Promise.all([['sled',base+'sled.png'],['residents',base+'residents.png'],['ledgeStone',base+'ledge-stone.png'],['ledgeMetal',base+'ledge-metal.png'],['ledgeRock',base+'ledge-rock.png'],['mirror',base+'mirror.png'],['districtDry',base+'district-drained.webp']].map(async ([k,p])=>{try{art[k]=await img(p);}catch(e){console.warn('Aqualis prop',e.message);}}));
 for(const name of ['eel','minnow','perch','carp','turtle']){
  try{const path='assets/lake-'+name+'/',m=await fetch(path+'manifest.json').then(r=>r.json()),d=Object.values(m.moves)[0];art.animals[name]={m,d,image:await img(path+d.file)};}catch(e){console.warn('Aqualis fauna',e.message);}
 }
 await Promise.all([P.loadPiranhaArt(),L.loadLionfishArt(),S.loadRiptideSharkArt()]);art.ready=true;return art;
 })();}
function onPlatform(d,x,feet,vy,t){
 let top=d.floor;
 for(const [a,b,y] of d.platforms??[])if(x>=a&&x<=b&&(feet<=y+8||vy<=0&&feet<y+16))top=Math.min(top,y);
 if(d.file==='undercity'){
  const y=425-72*(.5+.5*Math.sin(t*.034));
  const [left,right]=d.piston??[500,555];
  if(x>=left&&x<=right&&feet<=y+12)top=Math.min(top,y);
 }
 return top;
}
// Fish in a school keep a body length apart so two never stack into one shape.
function separateFish(list,gap=78){
 const live=list.filter(e=>e.hp>0);
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
  const a=live[i],b=live[j],dx=b.x-a.x,dy=(b.y-a.y)*1.6,d=Math.hypot(dx,dy)||1;
  if(d>=gap)continue;const push=(gap-d)*.25,nx=dx/d,ny=dy/d;
  a.x-=nx*push;a.y-=ny*push*.6;b.x+=nx*push;b.y+=ny*push*.6;
 }
}
function wetRoom(d){return ['airlock','swim'].includes(d.mode);}
class AqualisRun extends UnderwaterPool{
 constructor(g,{checkpoint=0,part=0}={}){
  super(g,{x0:24,x1:1096,surface:0,floor:580});
  this.isAqualis=true;this.domeShattered=!!(g.domeShattered||g.options.domeShattered);this.g=g;this.energy=100;this.cameraX=0;this.wall={x:Infinity,y:0,broken:true};this.treasure=true;this.collected=false;this.completed=false;this.visited=new Set();this.visitedScreens=new Set();this.branchReturn=false;this.trenchReturn=null;this.routeLog=[];this.enterSection(checkpoint,false,part);
 }
 get d(){return this.part===1?EXTENSIONS[this.area]:CITY[this.area];}
 get poolX(){return this.d.pool??500;}
 get trenchMarker(){return this.d.trenchMarker===null?null:700;}
 get pearl(){return this.area===14&&this.part===1?this.d.pearl:null;}
 get scene(){return this.area;}
 message(s){this.banner=s;this.bannerUntil=this.frame+150;this.routeLog.push({area:this.area,part:this.part,frame:this.frame,event:s});this.g.log?.(s);}
 enterSection(index,returning=false,part=0,continuation=false){
  const oldY=this.y,oldWet=this.wet;this.area=clamp(Math.floor(Number(index)||0),0,CITY.length-1);this.part=clamp(Math.floor(Number(part)||0),0,1);this.g.options.cityArea=this.area;this.g.options.cityPart=this.part;
  const d=this.d;this.visited.add(this.area);this.visitedScreens.add(this.area*2+this.part);this.sectionStart=this.frame;this.x=returning?780:115;this.y=260;this.vx=this.vy=0;this.face=1;this.transition=null;this.wet=false;this.move=null;this.holds={};this.shots=[];this.fx=[];this.ko=null;this.hurtUntil=0;this.swordOut=false;this.clearSwimAction();this.enemies=[];this.wall={x:Infinity,y:0,broken:true};this.treasure=true;this.cameraX=0;
  this.zone={x0:24,x1:1096,surface:d.water??84,floor:d.floor};this.water=this.zone.surface;this.waterTarget=this.water;
  this.airlockStart=null;this.airlockDone=d.mode!=='airlock';this.valveCount=0;this.valveCooldown=0;this.mirrorSet=[false,false];this.archiveRead=false;this.kelpHeld=null;this.kelpCooldown=0;this.craft=null;this.craftRecovery=0;this.dockX=115;this.nextDock=d.dock??530;this.routeChoice=null;this.shorePool=false;this.gateOpen=false;this.damageUntil=0;this.exitHold=0;this.solved=!d.valves&&!d.mirrors&&d.file!=='archive';this.trenchFound=this.collected;
  const p=this.g.p;p.move=null;p.leap=null;p.recoil=p.speed=p.vy=0;p.down=p.stagger=p.flash=0;p.face=1;p.coverFloor=null;p.reinaStride=null;this.g.chargeGesture=null;this.g.projectiles=[];this.g.effects=[];
  // A shattered dome floods the city on return. Keep the first visit's
  // platforms, valves, airlock and shallow water unchanged.
  this.submerged=this.domeShattered&&d.mode!=='airlock'&&!d.optional&&!d.boss;
  if(this.submerged){
   this.zone.surface=this.water=this.waterTarget=18;
   this.solved=true;
  }
  if(wetRoom(d)||this.submerged){this.y=continuation&&oldWet?clamp(oldY,this.zone.surface+45,this.zone.floor-42):d.file==='trench'?260:d.file==='pipeline'?304:d.file==='airlock'?295:300;this.enter();this.transition=null;}
  else this.standLand(this.x,d.mode==='mixed'?onPlatform(d,this.x,d.floor-200,0,this.frame):d.mode==='sled'?d.floor-65:d.floor);
  if(this.g.options.ai!=='idle'){
   if(d.enemy==='piranha')this.enemies=(d.enemyPositions??[[650,315],[890,465]]).map(([x,y],i)=>P.makePiranha(x,y,i));
   if(d.enemy==='lionfish')this.enemies=(d.enemyPositions??[[735,340]]).map(([x,y])=>L.makeLionfish(x,y));
  }
  this.sharkCarried=false;
  S.enterSharkRoom(this);
  this.message(returning?'Returned from Trench Below':d.name+' · '+(this.part?d.subname:'checkpoint')+' · '+(this.part+1)+'/2');
 }
 standLand(x,y){const p=this.g.p;this.x=x;this.y=y-83;p.x=x;p.y=p.floorY=FLOOR-y;p.vy=0;p.face=this.face;p.leap=null;p.recoil=0;p.move=null;this.wet=false;this.transition=null;}
 enterWater(x,y){this.x=x;this.y=y;this.vx=this.vy=0;this.g.p.move=null;this.enter();this.transition=null;}
 exit(){ // only airlock drain and shore/dock allow a dry exit; no surfacing through dome glass
  if(this.shorePool&&(this.x<this.poolX-65||this.x>this.poolX+70)){
   const x=this.x>this.poolX+70?this.poolX+110:this.poolX-95;super.exit();this.shorePool=false;this.zone={x0:24,x1:1096,surface:84,floor:this.d.floor};this.standLand(x,this.d.floor);this.message('Pool shortcut · shore');return;
  }
  if(!this.submerged&&this.d.mode==='mixed'&&!this.craftRecovery){
   const t=Math.min(this.d.floor,...(this.d.platforms??[]).filter(([l,r])=>this.x>=l&&this.x<=r).map(q=>q[2]));
   if(t<=this.water+10){super.exit();this.standLand(this.x,t);return;}
  }
  this.y=Math.max(this.y,this.zone.surface+UNDERWATER.bodyHalf-1);this.vy=Math.max(0,this.vy);
 }
 onDefeat(){this.g.p.hp=this.g.p.max;const index=this.area,part=this.part,returned=this.area===9&&this.branchReturn&&part===0,dock=this.dockX;this.enterSection(index,returned,part);if(this.d.mode==='sled'&&dock>115){this.x=dock;this.board();}this.message('Checkpoint restored');}
 damage(points,label){if(this.frame<this.damageUntil)return;this.damageUntil=this.frame+60;if(!this.g.options.heroHP)this.g.p.hp=Math.max(1,this.g.p.hp-points);this.message(label);}
 landShim(){
  const city=this;return {city:true,guardians:[],spirits:[],climb(){return false;},travel(_g,p,x){if(city.d.mode==='sled'&&!city.craft){const dock=city.d.dock??530,bounds=p.x<300?[45,215]:p.x<800?[dock-50,dock+55]:[970,1070];return clamp(x,...bounds);}return clamp(x,45,1070);},floor(_g,p,nextY){
   const feet=FLOOR-p.y,top=city.craft?city.deckY():city.d.mode==='sled'?city.d.floor-65:onPlatform(city.d,p.x,feet,p.vy,city.frame);
   p.floorY=FLOOR-top;
   if(p.vy<=0&&FLOOR-nextY>=top&&feet<=top+14)p.floorY=FLOOR-top;
  }};
 }
 withLand(fn){const g=this.g,old=g.ruins;g.ruins=this.landShim();g.cityLand=true;try{return fn();}finally{g.ruins=old;g.cityLand=false;}}
 landAction(kind,pressed){const g=this.g,old=g.underwaterTest;this.withLand(()=>{g.underwaterTest=null;try{g.actionInput(kind,pressed,'city');}finally{g.underwaterTest=old;}});}
 groundAt(x){if(this.submerged)return this.d.floor;return Math.min(this.d.floor,...(this.d.platforms??[]).filter(([l,r])=>x>=l&&x<=r).map(q=>q[2]));}
 depthAt(x){return this.groundAt(x)-this.water;}
 tickLand(){
  const g=this.g,p=g.p;this.withLand(()=>{p.speed=0;g.updatePlayer();});this.x=p.x;this.y=FLOOR-p.y-83;this.face=p.face;
  g.effects=g.effects.filter(e=>g.frame-e.start<e.life);g.projectiles=g.projectiles.filter(q=>q.life>0);
  // Deep enough to swim: dive in. Shallower water is waded (drawn over her legs).
  if(this.d.mode==='mixed'&&FLOOR-p.y>this.water+30&&this.depthAt(p.x)>=AQUALIS_WADE.swimDepth){this.enterWater(p.x,Math.min(this.groundAt(p.x)-AQUALIS_WADE.standHalf,this.water+100));}
 }
 deckY(){return this.water-16+(this.craft?.lane??1)*25-(this.craft?.z??0);}
 board(){this.craftRecovery=0;this.craft={x:this.x,lane:1,targetLane:1,z:0,vz:0,speed:0,lastSteer:-100,steerHeld:0,hit:new Set(),lastAttack:-100};this.standLand(this.x,this.deckY());this.message('Coral sled · runes energized');}
 leaveSled(){this.craft=null;this.standLand(this.x,this.d.floor-65);this.message('Dock checkpoint saved');}
 fallFromSled(label){const craft=this.craft;this.damage(6,label+' · swim back to the sled');this.craftRecovery=this.frame+100;this.craft=null;this.enterWater(clamp(craft.x-45,65,1050),Math.min(this.zone.floor-38,this.water+90));this.recoveryX=clamp(craft.x+75,100,1010);}
 tickSled(){
  const c=this.craft,g=this.g,p=g.p;const sx=Math.sign(g.input.x||0),now=this.frame;
  if(sx&&(sx!==c.steerHeld||now-c.lastSteer>=28)){c.targetLane=clamp(c.targetLane+sx,0,2);c.lastSteer=now;}c.steerHeld=sx;
  c.lane=lerp(c.lane,c.targetLane,.12);const boost=g.input.y<0,brake=g.input.y>0;
  const target=(boost?7.8:brake?2.2:4.8)+(c.targetLane===0?1.2:c.targetLane===2?-1.0:0);
  c.speed=lerp(c.speed,target,.09);const old=c.x;c.x=Math.min(END,c.x+c.speed);if(c.z>0||c.vz>0){c.z=Math.max(0,c.z+c.vz);c.vz-=.72;if(!c.z)c.vz=0;}
  if(c.x>=this.nextDock){this.dockX=this.nextDock;this.nextDock=Infinity;this.routeChoice=c.targetLane===2?'treasure':'safe';if(this.routeChoice==='treasure'){this.collectedRoute=true;this.message('Side canal · pearl cache recovered');}else this.message('Mid-canal dock checkpoint');}
  for(const [x,lane,type] of this.d.hazards??[]){
   if(c.hit.has(x)||old>x+18||c.x<x-18||type!=='gate'&&Math.abs(c.lane-lane)>.72)continue;
   const clear=type==='bridge'?g.input.guard||c.z>45:type==='gate'?this.gateOpen||g.frame-c.lastAttack<=34:type==='fish'||type==='eel'?c.z>=40||g.frame-c.lastAttack<=26:c.z>=40;
   if(type==='gate'&&clear){this.gateOpen=true;c.hit.add(x);this.message('Rune gate opened');continue;}
   if(old<=x&&c.x>=x||type==='gate'&&c.x>=x-3){c.hit.add(x);if(!clear){this.fallFromSled(type==='gap'?'Missed channel gap':type==='bridge'?'Low bridge':type==='gate'?'Rune gate':type==='fish'||type==='eel'?'Leaping sea creature':type==='reverse'?'Reverse current':'Floating stall');return;}}
  }
  this.x=c.x;this.y=this.deckY()-83;const ox=g.input.x,run=g.input.run;g.input.x=0;g.input.run=false;p.x=c.x;p.y=p.floorY=FLOOR-this.deckY();p.vy=0;p.recoil=0;p.face=1;
  try{this.withLand(()=>{p.speed=0;g.updatePlayer();});}finally{g.input.x=ox;g.input.run=run;}
  p.x=c.x;p.y=p.floorY=FLOOR-this.deckY();p.vy=0;p.recoil=0;
  if(c.x>=END-10)this.leaveSled();
 }
 nearest(list,range=105){return list?.findIndex(x=>Math.abs(this.x-x)<=range)??-1;}
 action(kind,pressed){
  if(S.sharkInput(this,kind,pressed))return;
  const d=this.d,g=this.g;
  if(!this.submerged&&kind==='unique'&&pressed){
   if(d.mode==='sled'&&!this.craft&&!this.craftRecovery&&(this.x<250||Math.abs(this.x-(d.dock??530))<90)){this.board();return;}
   if(d.mode==='sled'&&this.craft&&Math.abs(this.x-(d.dock??530))<65){this.dockX=d.dock??530;this.craft=null;this.standLand(this.dockX,d.floor-65);this.message('Mid-canal dock · R2 / E reboard');return;}
   if(this.area===9&&!this.shorePool&&Math.abs(this.x-this.poolX)<95){this.shorePool=true;this.zone={x0:this.poolX-95,x1:this.poolX+115,surface:440,floor:586};this.water=this.waterTarget=440;this.enterWater(this.poolX-50,530);this.message('Pool shortcut · swim up at either bank');return;}
   if(this.area===9&&this.trenchMarker!==null&&Math.abs(this.x-this.trenchMarker)<130&&!this.branchReturn){this.trenchReturn={area:this.area,part:this.part};this.enterSection(14);return;}
   if(d.file==='archive'&&Math.abs(this.x-(d.tablet??560))<130){this.archiveRead=true;this.solved=true;this.message(d.tabletText??'Shell tablet: the ancient pumps sustain the dome. Inspect the Undercity.');return;}
   if(d.valves&&this.nearest(d.valves)>=0&&this.frame>=this.valveCooldown){this.valveCooldown=this.frame+45;this.valveCount++;this.waterTarget=this.waterTarget<465?525:315;this.solved=true;this.message(this.waterTarget>465?'Valve opened · draining the room':'Valve reversed · filling the room');return;}
   if(d.mirrors){const i=this.nearest(d.mirrors,['fire','storm'].includes(g.currentGem())?170:105);if(i>=0){this.mirrorSet[i]=true;this.solved=this.mirrorSet.every(Boolean);this.message(this.solved?'Both mirrors aligned · the palace door opens':(g.currentGem()==='fire'||g.currentGem()==='storm'?'Elemental light amplified':'Mirror aligned'));return;}}
   if(this.pearl&&Math.hypot(this.x-this.pearl[0],this.y-this.pearl[1])<125){this.collected=this.trenchFound=true;this.message('Abyssal pearl recovered · return via the passage');return;}
  }
  if(this.kelpHeld){
   if(pressed&&kind==='attack'){this.kelpHeld.hits++;if(this.kelpHeld.hits>=3)this.releaseKelp();}
   return;
  }
  if(this.craft){
   if(kind==='jump'&&pressed&&this.craft.z===0){this.craft.vz=12.5;return;}
   if(kind==='attack'&&pressed){this.craft.lastAttack=g.frame;const gate=d.hazards?.find(h=>h[2]==='gate');if(gate&&Math.abs(this.craft.x-gate[0])<180){this.gateOpen=true;this.message('Sword struck the rune switch');}}
   if(kind==='jump')return;
   this.landAction(kind,pressed);return;
  }
  if(this.wet){super.action(kind,pressed);return;}
  this.landAction(kind,pressed);
 }
 releaseKelp(){this.kelpHeld=null;this.kelpCooldown=this.frame+160;this.message('Freed from the kelp');}
 updateEnemies(){
  if(!this.wet)return;
  L.tickLionfishPoison(this);
  const top=()=>this.zone.surface,bottom=()=>this.zone.floor;
  const fish=this.enemies.filter(e=>e!==this.riptide);
  for(const e of fish){
   if(e.kind==='lionfish')L.updateLionfish(e,this,top,bottom);
   else P.updatePiranha(e,this,top,bottom,fish);
  }
  separateFish(fish);
  S.tickRiptide(this);
 }
 hit(e,damage,kind,point){
  if(e.kind==='riptideShark')return S.hitRiptideShark(e,this,damage,point??S.sharkContact(e,this.x,this.y)??e);
  super.hit(e,damage,kind);
  if(e.kind==='lionfish')L.lionfishHit(e,this.frame);
  else P.piranhaHit(e,this.frame);
 }
 advanceSection(){if(this.part===0){this.enterSection(this.area,false,1,true);return;}
  if(this.area===14){if(!this.collected){this.message('Recover the abyssal pearl first');return;}this.branchReturn=true;const back=this.trenchReturn??{area:9,part:0};this.enterSection(back.area,true,back.part);return;}
  if(this.area===13){if(!this.completed){this.completed=true;this.message('Aqualis · first visit complete. The eel awaits a later return.');}return;}
  this.enterSection(this.area+1);
 }
 tick(){
  const d=this.d,g=this.g,p=g.p;
  this.water=lerp(this.water,this.waterTarget,.024);this.zone.surface=this.water;
  if(d.mode==='airlock'&&!this.airlockDone&&this.x>=410&&this.airlockStart===null){this.airlockStart=this.frame;this.waterTarget=600;this.message('Airlock sealed · chamber draining');}
  if(d.mode==='airlock'&&this.airlockStart!==null&&this.frame-this.airlockStart>=145&&!this.airlockDone){this.airlockDone=true;this.water=this.waterTarget=600;super.exit();this.standLand(Math.max(this.x,530),d.floor);this.transition={name:'exit',start:this.frame};this.message('Airlock drained · welcome to Aqualis');}
  if(this.kelpHeld){
   this.frame++;if(g.currentGem()==='fire'||g.currentGem()==='ice'||this.frame-this.kelpHeld.start>105)this.releaseKelp();
   else{p.speed=0;p.recoil=0;return;}
  }
  if(this.craft){this.frame++;this.tickSled();}
  else if(this.wet){
   if(d.file==='pipeline'){this.vx+=.115;const v=(Math.sin(this.frame*.027+this.x*.01)*.085);this.vy+=v;}
   if(d.file==='pipeline')for(const [x] of d.hazards??[]){if(Math.abs(this.x-x)<48&&this.frame%150>=45&&this.frame%150<75&&Math.abs(this.y-300)<135){this.vy-=.44;this.damage(4,'Steam vent current');}}
   super.tick();
   if(S.sharkPaired(this.riptide)||this.ko)return;
   if(d.mode==='mixed'&&this.wet&&this.depthAt(this.x)<AQUALIS_WADE.exitDepth){
    super.exit();this.standLand(this.x,this.groundAt(this.x));this.transition={name:'exit',start:this.frame};
   }
   // Floating upright near the bottom must not push her feet through the floor.
   if(d.mode==='mixed'&&this.wet&&Math.hypot(this.vx,this.vy)<.8)this.y=Math.min(this.y,this.groundAt(this.x)-AQUALIS_WADE.standHalf);
   if(d.mode==='airlock'&&this.airlockStart!==null&&!this.airlockDone){this.y=Math.min(d.floor-38,Math.max(this.y,this.zone.surface+45));}
   if(this.craftRecovery&&this.frame>=this.craftRecovery){this.x=this.recoveryX;this.board();}
   if(this.pearl&&Math.hypot(this.x-this.pearl[0],this.y-this.pearl[1])<95&&!this.trenchFound){this.collected=this.trenchFound=true;this.message('Abyssal pearl recovered');}
  }else{this.frame++;this.tickLand();if(this.riptide)S.tickRiptide(this);}
  if(!this.submerged&&d.file==='kelp'&&this.frame>=this.kelpCooldown&&!this.kelpHeld&&g.currentGem()!=='fire'&&g.currentGem()!=='ice'&&p.y<=FLOOR-d.floor+54&&(d.hazards??[]).some(([x])=>Math.abs(this.x-x)<24)){this.kelpHeld={start:this.frame,hits:0};this.damage(3,'Kelp caught Reina · press attack 3×');}
  if(d.mode==='airlock'&&!this.airlockDone)return;
  if(!this.submerged&&d.mode==='sled'&&!this.craft&&!this.craftRecovery&&this.x>215&&this.x<290){this.x=215;p.x=215;return;}
  if(this.ko||S.sharkPaired(this.riptide))return;
  if(this.x>=END&&!this.craftRecovery&&!this.craft){
   if(!this.solved){this.x=END-2;p.x=this.x;if(this.frame%90===0)this.message('Complete the room mechanism to open the exit');}
   else if(this.area===14&&this.part===1&&!this.collected){this.x=END-2;p.x=this.x;}
   else if(++this.exitHold>=12){this.exitHold=0;this.advanceSection();}
  }else this.exitHold=0;
 }
 paintLakeBackground(c){paintScene(c,this);}
 paintLakeForeground(c){paintForeground(c,this);}
 paintLakeHUD(c){paintHUD(c,this);}
}
const line=(c,x1,y1,x2,y2,color,width=1)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
function glow(c,x,y,r,color='#63dce8'){const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color+'b8');q.addColorStop(.3,color+'40');q.addColorStop(1,color+'00');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);}
function animal(c,kind,x,y,length,face,frame,alpha=1,silhouette=false){
 const a=art.animals[kind];if(!a)return;const {m,d,image}=a,[cw,ch]=m.cell,i=Math.floor(frame/5)%d.frames,scale=length/(m.drawLength??cw*.78);
 c.save();c.translate(x,y);c.scale(face,1);c.globalAlpha*=alpha;if(silhouette)c.filter='brightness(.16) saturate(.6)';
 c.drawImage(image,i%d.cols*cw,Math.floor(i/d.cols)*ch,cw,ch,-m.centerX*scale,-(m.centerY??m.baseline)*scale,cw*scale,ch*scale);c.restore();
}
function stone(c,x,y,w,h=23,metal=false,variant=null){
 const prop=art[variant??''];if(prop){c.drawImage(prop,x,y-1,w,Math.max(h+5,Math.min(48,w*prop.height/prop.width)));return;}
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,metal?'#8ab1ae':'#9aa99d');g.addColorStop(.18,metal?'#526d70':'#586e65');g.addColorStop(.6,metal?'#203f44':'#30443e');g.addColorStop(1,'#12252b');c.fillStyle=g;c.fillRect(x,y,w,h);
 c.strokeStyle=metal?'#b8b59a':'#b0bdac';c.lineWidth=2;c.beginPath();c.moveTo(x,y+1);c.lineTo(x+w,y+1);c.stroke();c.strokeStyle='#1c3535';c.lineWidth=1;
 for(let j=x+38;j<x+w;j+=38)line(c,j,y+3,j,y+h,'#1c3535',1);for(let i=x+14;i<x+w;i+=56){c.fillStyle='#90d5cbc0';c.fillRect(i,y+5,3,2);}
}
let pendingLabels=null;
function rune(c,x,y,label,luminous=true){
 if(luminous)glow(c,x,y,35,'#58ffe8');c.save();c.translate(x,y);c.strokeStyle=luminous?'#a3fbe8':'#d1ab75';c.lineWidth=2;c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.stroke();
 c.beginPath();c.moveTo(-7,6);c.lineTo(0,-8);c.lineTo(7,6);c.lineTo(-7,6);c.stroke();c.restore();
 if(label){if(pendingLabels)pendingLabels.push([x,y-25,label]);else paintLabel(c,x,y-25,label);}
}
function paintLabel(c,x,y,text,color='#d9fff5'){
 c.save();c.font='bold 13px system-ui';c.textAlign='center';c.textBaseline='middle';
 const w=c.measureText(text).width+16,h=20;c.fillStyle='#061a24c8';
 c.beginPath();c.roundRect?c.roundRect(x-w/2,y-h/2-4,w,h,7):c.rect(x-w/2,y-h/2-4,w,h);c.fill();
 c.strokeStyle='#7fe9d655';c.lineWidth=1;c.stroke();c.fillStyle=color;c.fillText(text,x,y-4);c.restore();
}
// Labels never overlap: a label that would sit on an earlier one moves up.
function flushLabels(c){
 const list=pendingLabels??[],placed=[];pendingLabels=null;
 for(let [x,y,text] of list){
  c.save();c.font='bold 13px system-ui';const w=c.measureText(text).width+16;c.restore();
  for(let n=0;n<4;n++){const hit=placed.find(q=>Math.abs(q[0]-x)<(q[2]+w)/2&&Math.abs(q[1]-y)<22);if(!hit)break;y=hit[1]-24;}
  placed.push([x,y,w]);paintLabel(c,x,y,text);
 }
}
function water(c,a,top,bottom=H,subtle=false){
 if(top>=H)return;top=clamp(top,0,H);
 const q=c.createLinearGradient(0,top,0,bottom);q.addColorStop(0,subtle?'#2bf1e518':'#2bf1e534');q.addColorStop(.45,'#09677630');q.addColorStop(1,'#04243386');c.fillStyle=q;c.fillRect(0,top,W,bottom-top);
 const t=a.frame;c.save();c.strokeStyle='#9bf3eaa0';c.lineWidth=1.5;c.beginPath();for(let x=0;x<=W;x+=7)c.lineTo(x,top+Math.sin(x*.018+t*.08)*2+Math.sin(x*.039-t*.06)*1.7);c.stroke();
 c.globalAlpha=.35;for(let i=0;i<35;i++){const x=((i*121+t*(a.d.mode==='sled'?3:1))%1150)-20,y=top+10+(rand(i+13)*(Math.min(118,bottom-top)));line(c,x,y,x+21+rand(i)*50,y+.6,'#a3fff0a0',.8);}c.restore();
}
function paths(c,a){
 const d=a.d,t=a.frame;
 if(d.mode==='swim'||d.mode==='airlock'&&!a.airlockDone)return;
 for(const [x,b,y] of d.platforms??[])stone(c,x,y,b-x,19,d.file==='undercity'||d.file==='crown',['shore','kelp'].includes(d.file)?'ledgeRock':['crown','undercity'].includes(d.file)?'ledgeMetal':'ledgeStone');
 if(d.file==='undercity'){
  const y=425-72*(.5+.5*Math.sin(t*.034)),[left,right]=d.piston??[500,555];c.fillStyle='#64878b';c.fillRect((left+right)/2-11,y+14,22,535-y);stone(c,left-5,y,right-left+11,17,true,'ledgeMetal');
 }
 if(d.mode==='sled'){stone(c,0,d.floor-65,245,21,true,'ledgeMetal');stone(c,970,d.floor-65,150,21,true,'ledgeMetal');stone(c,(d.dock??530)-40,d.floor-65,85,15,true,'ledgeMetal');}
}
function eel(c,a){
 const scene=a.d.file,t=a.frame-a.sectionStart;if(!['market','kelp','glasswalk','district','crown'].includes(scene))return;
 if(scene==='market'){behindGlass(c,a,q=>{q.filter='brightness(.3) saturate(.5)';animal(q,'eel',((t*2.4+160)%1750)-320,83,550,1,t,.7,false);q.filter='none';});return;}
 if(scene==='kelp'){if(t%310>210)behindGlass(c,a,q=>{q.filter='brightness(.3) saturate(.5)';animal(q,'eel',650,62,800,-1,t,.65,false);q.filter='none';});return;}
 const phase=Math.sin(t*.009),strike=scene==='crown'?Math.max(0,1-Math.abs(t%240-150)/20):0,x=560+phase*(scene==='crown'?105:220)+strike*25,y=scene==='crown'?128+strike*68:scene==='glasswalk'?120:95,length=scene==='crown'?870:scene==='glasswalk'?780:650;
 const face=Math.cos(t*.009)>0?1:-1;
 behindGlass(c,a,q=>{q.save();q.filter=scene==='crown'?'brightness(.5) saturate(.75) contrast(1.15)':'brightness(.35) saturate(.6)';animal(q,'eel',x,y,length,face,t,scene==='crown'?1:.8,false);q.restore();if(scene==='glasswalk'||scene==='crown')glow(q,x+face*length*.38,y-14,scene==='crown'?26:14,'#b3ffb8');});
}
function residents(c,a){
 const im=art.residents,places=RESIDENT_PLACES[a.d.plate??a.d.file];if(!im||!places)return;
 for(const [k,[group,x,feet,height]] of places.entries()){
  const [sx,sy,sw,sh]=RESIDENT_GROUPS[group],scale=height/(group==='guards'?300:290),w=sw*scale,h=sh*scale,breath=1+Math.sin(a.frame*.035+k*1.7)*.008;
  c.save();c.translate(x,feet);c.scale(1,breath);
  // Contact shadow, then the group, toned slightly into the room's depth.
  const sh2=c.createRadialGradient(0,0,0,0,0,w*.5);sh2.addColorStop(0,'#03121a70');sh2.addColorStop(1,'#03121a00');c.fillStyle=sh2;c.save();c.scale(1,.12);c.beginPath();c.arc(0,0,w*.5,0,Math.PI*2);c.fill();c.restore();
  c.filter='brightness(1.04) saturate(1.05)';c.drawImage(im,sx,sy,sw,sh,-w/2,-h,w,h);c.restore();
 }
}
// The giant eel swims outside the dome: it only shows through the glass, so the
// dome's frame and anything in front of the glass stay in front of it.
const glassMasks=new Map();
function glassMask(file){
 if(glassMasks.has(file))return glassMasks.get(file);
 const plate=art.plates[file];if(!plate||typeof document==='undefined')return null;
 const m=document.createElement('canvas');m.width=W;m.height=H;const q=m.getContext('2d',{willReadFrequently:true});q.drawImage(plate,0,0,W,H);
 let data;try{data=q.getImageData(0,0,W,H);}catch(e){glassMasks.set(file,null);return null;}
 const px=data.data,limit=file.startsWith('crown')?340:file.startsWith('glasswalk')?300:260;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,r=px[i],gg=px[i+1],b=px[i+2],blue=clamp((b-r-8)/40,0,1)*clamp((gg-r+10)/40,0,1),bright=clamp((Math.max(gg,b)-45)/45,0,1),fade=clamp((limit-y)/60,0,1);
  px[i]=px[i+1]=px[i+2]=255;px[i+3]=Math.round(255*blue*bright*fade);
 }
 q.putImageData(data,0,0);glassMasks.set(file,m);return m;
}
let eelLayer=null;
function behindGlass(c,a,draw){
 const mask=glassMask(a.d.plate??a.d.file);if(!mask){draw(c);return;}
 eelLayer??=document.createElement('canvas');if(eelLayer.width!==W||eelLayer.height!==H){eelLayer.width=W;eelLayer.height=H;}
 const q=eelLayer.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H);draw(q);
 // Distance haze: the water outside the glass tints it toward the sea.
 q.globalCompositeOperation='source-atop';q.fillStyle='#0f4a5c';q.globalAlpha=.3;q.fillRect(0,0,W,H);q.globalAlpha=1;
 q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);q.globalCompositeOperation='source-over';
 c.drawImage(eelLayer,0,0);
}
function kelpFrond(c,x,y,reach,k,t,held){
 // Fronds sway together (shared phase) so they never cross into a lattice.
 const pts=[];
 for(let i=0;i<=12;i++){const f=i/12,bend=Math.sin(t*.032+f*2.2)*(4+30*f*f)+Math.sin(t*.051+k*.7)*5*f,fan=k*f*(18+10*f);pts.push([x+bend+fan+(held?-k*f*f*12:0),y-reach*f]);}
 const width=f=>(1-f)*3.4+1.2;
 const grad=c.createLinearGradient(0,y,0,y-reach);grad.addColorStop(0,'#173b26e8');grad.addColorStop(.55,'#2f7440d8');grad.addColorStop(1,'#5aa75ac0');
 c.beginPath();pts.forEach(([px,py],i)=>{const f=i/12;i?c.lineTo(px-width(f),py):c.moveTo(px-width(f),py);});
 for(let i=12;i>=0;i--){const [px,py]=pts[i];c.lineTo(px+width(i/12),py);}c.closePath();c.fillStyle=grad;c.fill();
 // Long blades trailing off alternate sides, with small gas bladders.
 for(let i=3;i<12;i+=2){const [px,py]=pts[i],[qx,qy]=pts[i+1],side=(i+k)%2?1:-1,ang=Math.atan2(qy-py,qx-px)+side*(.55+.15*Math.sin(t*.06+i));
  c.save();c.translate(px,py);c.rotate(ang);const lg=c.createLinearGradient(0,0,30,0);lg.addColorStop(0,'#2e6e3ed8');lg.addColorStop(1,'#78be6a70');c.fillStyle=lg;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(14,-6,30,0);c.quadraticCurveTo(14,5,0,0);c.fill();c.restore();
  c.fillStyle='#b7d97ccc';c.beginPath();c.arc(px,py,2,0,Math.PI*2);c.fill();}
 return pts[12];
}
function steamPlume(c,x,age,t){
 // 15–45: warning hiss at the vent mouth; 45–75: a soft plume blasting down the pipe.
 if(age>=15&&age<45){glow(c,x,128,34+Math.sin(t*.5)*4,'#ffb86e');for(let i=0;i<5;i++){const r=6+i*3,yy=138+i*7+(t*2+i*9)%10;c.fillStyle='#eafcff'+(['40','34','28','20','16'][i]);c.beginPath();c.arc(x+Math.sin(t*.3+i)*4,yy,r,0,Math.PI*2);c.fill();}return;}
 if(age<45||age>=75)return;const k=(age-45)/30,fade=k<.75?1:1-(k-.75)/.25;
 for(let i=0;i<26;i++){const f=((i/26)+(t*.035))%1,yy=135+f*300,spread=10+f*55,xx=x+Math.sin(i*2.3+t*.12)*spread,r=12+f*30;
  const q=c.createRadialGradient(xx,yy,0,xx,yy,r);q.addColorStop(0,`rgba(236,252,255,${(.82*(1-f*.8)*fade).toFixed(3)})`);q.addColorStop(1,'rgba(236,252,255,0)');c.fillStyle=q;c.fillRect(xx-r,yy-r,r*2,r*2);}
}
function floatingStall(c,x,y,t){
 const bob=Math.sin(t*.06+x)*2;c.save();c.translate(x,y+bob);
 const hull=c.createLinearGradient(0,-6,0,16);hull.addColorStop(0,'#8c5a37');hull.addColorStop(1,'#3a2416');c.fillStyle=hull;c.beginPath();c.moveTo(-48,-4);c.lineTo(48,-4);c.lineTo(38,14);c.lineTo(-38,14);c.closePath();c.fill();
 c.strokeStyle='#d6a66c';c.lineWidth=1.5;c.beginPath();c.moveTo(-48,-4);c.lineTo(48,-4);c.stroke();
 c.fillStyle='#6b4b2e';c.fillRect(-38,-46,5,42);c.fillRect(33,-46,5,42);
 for(let i=0;i<6;i++){c.fillStyle=i%2?'#e9dfc7':'#2f8d8a';c.beginPath();c.moveTo(-44+i*15,-46);c.lineTo(-29+i*15,-46);c.lineTo(-27+i*15,-36);c.lineTo(-46+i*15,-36);c.closePath();c.fill();}
 c.fillStyle='#a77b4c';c.fillRect(-30,-22,22,18);c.fillRect(-5,-18,18,14);c.fillStyle='#e8b04a';for(const [cx,cy] of [[-24,-25],[-16,-25],[-20,-29],[2,-21]]){c.beginPath();c.arc(cx,cy,3.4,0,Math.PI*2);c.fill();}
 c.fillStyle='#7fd6c8';c.beginPath();c.arc(22,-14,6,0,Math.PI*2);c.fill();glow(c,30,-33,16,'#ffc86a');c.fillStyle='#ffe0a0';c.fillRect(28,-37,4,7);
 c.restore();
}
function runeGate(c,x,top,bottom,t,open){
 const lift=open?Math.min(1,open):0;c.save();
 c.fillStyle='#3b4b4a';c.fillRect(x-40,top-20,12,bottom-top+20);c.fillRect(x+28,top-20,12,bottom-top+20);
 c.strokeStyle='#c9a66a';c.lineWidth=5;c.beginPath();c.arc(x,top-4,38,Math.PI,0);c.stroke();
 c.beginPath();c.rect(x-28,top-4,56,bottom-top+4);c.clip();
 for(let j=-21;j<=21;j+=10.5){const g2=c.createLinearGradient(x+j-3,0,x+j+3,0);g2.addColorStop(0,'#6d5634');g2.addColorStop(.5,'#e2c27c');g2.addColorStop(1,'#6d5634');c.fillStyle=g2;c.fillRect(x+j-3,top-lift*(bottom-top),6,bottom-top);}
 c.restore();glow(c,x,top-4,26+Math.sin(t*.1)*4,'#58ffe8');
}
function paintScene(c,a){
 const d=a.d,t=a.frame,plate=art.plates[d.plate??d.file],wet=a.wet;c.save();pendingLabels=[];
 if(!a.part&&d.file==='district'&&art.districtDry&&plate){c.drawImage(art.districtDry,0,0,W,H);c.save();c.beginPath();c.rect(0,a.water,W,H-a.water);c.clip();c.drawImage(plate,0,0,W,H);c.restore();}else if(plate)c.drawImage(plate,0,0,W,H);else{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,'#153d49');q.addColorStop(1,'#081c25');c.fillStyle=q;c.fillRect(0,0,W,H);}
 // Ambient moving caustics, independent of the player's motion.
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<6;i++){const x=(i*227+Math.sin(t*.012+i)*47)%1240-65;let q=c.createLinearGradient(x,0,x+120,380);q.addColorStop(0,'#78e9ec1c');q.addColorStop(1,'#78e9ec00');c.fillStyle=q;c.beginPath();c.moveTo(x,0);c.lineTo(x+30,0);c.lineTo(x+200,450);c.lineTo(x+135,450);c.closePath();c.fill();}c.restore();
 if(!['undercity','archive','pipeline','trench','shore'].includes(d.file)){
  const underwater=wet||d.mode==='swim';for(let i=0;i<13;i++){const x=((i*137+t*(.6+(i%3)*.27))%1300)-90,y=(underwater?120:30)+(i%5)*(underwater?64:15)+Math.sin(t*.024+i)*13;animal(c,i%5===0?'perch':'minnow',x,y,underwater?40+i%3*14:25+i%3*10,1,t+i*8,underwater?.67:.3,false);}
  if(['glasswalk','crown','market'].includes(d.file))animal(c,'carp',((t*.43+550)%1500)-170,75,260,1,t,.24,true);
 }
 eel(c,a);
 if(!a.submerged&&art.residents&&['market','canal','palace','archive','glasswalk'].includes(d.file)){
  residents(c,a);
 }
 paths(c,a);
 if(a.submerged||d.water!==undefined||d.mode==='airlock'){water(c,a,a.water,H,!wet);}
 // Moving currents, warning flashes and markers occupy the real gameplay lanes.
 if(!a.submerged&&d.mode==='sled'){
  for(let lane=0;lane<3;lane++){const y=a.water+lane*25+14;for(let k=0;k<10;k++){const x=((k*133+t*(lane===0?7:lane===1?4:2))%1200)-50;line(c,x,y,x+36,y,'#a6fff0a0',1.8);}}
  if(!a.craft&&!a.craftRecovery&&a.x<300)rune(c,160,d.floor-106,'BOARD · R2 / E');if(!a.craft&&a.x>400&&a.x<650)rune(c,d.dock??530,d.floor-106,'REBOARD · R2 / E');
  const cft=a.craft;const nextWarning=cft?Math.min(Infinity,...(d.hazards??[]).filter(([x,lane,type])=>!cft.hit.has(x)&&x-cft.x>=0&&x-cft.x<=300&&(type==='gate'||Math.abs(cft.targetLane-lane)<1)).map(([x])=>x)):Infinity;
  for(const [x,lane,type] of d.hazards??[]){
   const y=a.water+lane*25,warning=cft&&x===nextWarning,done=type==='gate'&&a.gateOpen||cft?.hit.has(x);
   if(done)continue;
   if(type==='bridge'){c.fillStyle='#0a1d2450';c.fillRect(x-56,y-66,112,60);stone(c,x-60,y-92,120,24,true,'ledgeStone');}
   else if(type==='gap'){glow(c,x,y,38,'#f6c36b');c.fillStyle='#101f28b0';c.fillRect(x-34,y+8,68,23);line(c,x-34,y+9,x+34,y+9,'#e8ba70',2);}
   else if(type==='stall')floatingStall(c,x,y+6,t);
   else if(type==='fish'||type==='eel'){const travel=cft?Math.max(0,1-Math.abs(cft.x-x)/135):0;animal(c,type==='eel'?'eel':'perch',x,y+15-95*travel,type==='eel'?110:67,-1,t,.92,false);}
   else if(type==='reverse'){for(let j=0;j<5;j++)line(c,x+38-j*14,y+9,x+3-j*14,y+9,'#fed4a2a0',2);glow(c,x,y+9,35,'#fabf80');}
   else if(type==='gate'){runeGate(c,x,a.water-105,a.water+100,t,0);rune(c,x-62,a.water-60,'RUNE GATE');}
   if(warning){glow(c,x,y-40,42,'#ffd476');pendingLabels.push([x,y-114,type==='gap'?'JUMP':type==='bridge'?'DUCK / JUMP':type==='gate'||type==='fish'||type==='eel'?'ATTACK / JUMP':'STEER / JUMP']);}
  }
  const x=cft?.x??a.recoveryX??a.dockX??160,y=cft?a.deckY():a.water+19,w=210;if(art.sled){const im=art.sled,h=w*im.height/im.width;glow(c,x,y+16,42,'#3ef7dd');c.drawImage(im,x-w*.5,y-h*.46,w,h);}else{c.fillStyle='#8dbab4';c.fillRect(x-w/2,y,w,17);}
  if(cft){for(let j=0;j<9;j++){const px=x-85-j*8,py=y+16+Math.sin(t*.15+j)*4;line(c,px,py,px-35,py+2,'#dcfff0ad',1.8);}}
 }
 if(d.mode==='airlock'){const x=895;glow(c,x,272,65,a.airlockDone?'#79ffb8':'#73d7eb');rune(c,x,272,a.airlockDone?'GATE OPEN':'AIRLOCK');if(a.airlockStart!==null&&!a.airlockDone){for(let i=0;i<33;i++){const xx=(i*43+t*1.2)%W,yy=(i*31+t*4)%H;line(c,xx,yy,xx+2,yy+17,'#9cecf082',1.4);}}}
 if(!a.submerged&&d.file==='kelp'){for(const [x] of d.hazards){const y=d.floor+4,held=a.kelpHeld&&Math.abs(x-a.x)<70,near=Math.abs(x-a.x)<120,reach=150+(held?26:near?14:0);for(const k of [-2,2,-1,1,0]){const tip=kelpFrond(c,x+k*4,y,reach*(1.12+.2*Math.cos(k*1.7)),k,t,held);if(k===0)glow(c,tip[0],tip[1],12,'#9dfcb8');}const hf=c.createRadialGradient(x,y,0,x,y,26);hf.addColorStop(0,'#2b3a2a');hf.addColorStop(1,'#2b3a2a00');c.fillStyle=hf;c.beginPath();c.ellipse(x,y,26,9,0,0,Math.PI*2);c.fill();}}
 if(!a.submerged&&d.file==='archive'){rune(c,d.tablet??560,302,a.archiveRead?'TABLET READ':'SHELL TABLET · R2 / E');}
 if(!a.submerged&&d.valves){for(const x of d.valves){const y=327;glow(c,x,y,30,'#bfece4');c.save();c.translate(x,y);c.rotate(a.valveCount*Math.PI/3+(Math.abs(a.water-a.waterTarget)>6?t*.04:0));c.strokeStyle='#d8b76b';c.lineWidth=5;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();for(let i=0;i<6;i++)line(c,0,0,Math.cos(i*Math.PI/3)*20,Math.sin(i*Math.PI/3)*20,'#d8b76b',3);c.restore();rune(c,x,y-50,'PUMP · R2 / E');}}
 if(d.file==='pipeline'){for(let i=0;i<34;i++){const x=(i*101+t*5.4)%W,y=120+rand(i+4)*365;line(c,x,y,x+43,y+Math.sin(t*.07+i)*3,'#a6f4f880',1.5);}for(const [x] of d.hazards)steamPlume(c,x,t%150,t);}
 if(!a.submerged&&d.file==='shore'){c.save();c.beginPath();c.rect(a.poolX-90,440,200,155);c.clip();water(c,a,440,595,true);c.restore();rune(c,a.poolX,478,'POOL · R2 / E');if(a.trenchMarker!==null)rune(c,a.trenchMarker,d.floor-99,a.branchReturn?'TRENCH EXPLORED':'OPTIONAL TRENCH · R2 / E');for(let j=0;j<2;j++){for(let i=0;i<20;i++){let x=(a.part?171+j*690:248+j*665)+rand(i+1)*22,y=((t*3.8+i*35)%360)+90;line(c,x,y,x+Math.sin(t*.07+i)*3,y+29,'#c2ffff52',2);}}}
 if(a.pearl){const [x,y]=a.pearl;glow(c,x,y,a.collected?12:45,'#fce19a');if(!a.collected){c.fillStyle='#ffd992';c.beginPath();c.ellipse(x,y,12,8,0,0,Math.PI*2);c.fill();rune(c,x,y-40,'ABYSSAL PEARL');}}
 if(!a.submerged&&d.mirrors){const lit=g=>a.mirrorSet[g];for(let i=0;i<2;i++){let x=d.mirrors[i],y=325;glow(c,x,y,40,lit(i)?'#ffedb6':'#89dfe5');c.save();c.translate(x,y);c.rotate(lit(i)?-.62:.42);if(art.mirror){const h=112,w=h*art.mirror.width/art.mirror.height;c.drawImage(art.mirror,-w/2,-h/2,w,h);}else{c.strokeStyle='#e0bb87';c.lineWidth=5;c.beginPath();c.ellipse(0,0,28,45,0,0,Math.PI*2);c.stroke();c.fillStyle='#8ce3df8c';c.fill();}c.restore();rune(c,x,y-62,'MIRROR · R2 / E',lit(i));if(lit(i)){line(c,x,y,i===0?d.mirrors[1]:1025,i===0?y:230,'#fff1bc60',8);line(c,x,y,i===0?d.mirrors[1]:1025,i===0?y:230,'#fff1bcee',2);}}if(a.solved)rune(c,1025,230,'DOOR OPEN');}
 for(const e of a.enemies){if(e===a.riptide)continue;if(e.kind==='lionfish')L.paintLionfish(c,e,a.frame);else P.paintPiranha(c,e,a.frame);}
 if(!a.wet)S.paintRiptideShark(c,a);
 c.restore();
}
function paintForeground(c,a){
 const t=a.frame-a.sectionStart,file=a.d.file;
 if(pendingLabels)flushLabels(c);
 // Slowly spreading hairline cracks stay attached to the dome glass.
 if(['glasswalk','district','crown'].includes(file)){
  const progress=clamp(t/340,.08,1),origins=a.part?file==='district'?[[310,12],[845,32]]:file==='glasswalk'?[[440,25],[955,35]]:[[255,24],[915,30]]:file==='district'?[[760,18],[980,52]]:file==='glasswalk'?[[880,40]]:[[760,38],[380,15]];
  for(const [x,y] of origins){const n=Math.ceil(progress*7);for(let j=0;j<n;j++){const dir=j%2?1:-1,l=25+j*18;line(c,x+dir*j*7,y+j*11,x+dir*l,y+j*34,'#d6faffb0',1.5);line(c,x+dir*l,y+j*34,x+dir*(l+13),y+j*35+17,'#b5e9e888',1);}}
  if(file==='crown'&&Math.abs(t%240-150)<8&&t>100){c.fillStyle='#c9f5fa12';c.fillRect(0,0,W,H);}
 }
 if(file==='trench'){const q=c.createRadialGradient(a.x,a.y,58,a.x,a.y,360);q.addColorStop(0,'#00000000');q.addColorStop(.45,'#010a2150');q.addColorStop(1,a.riptide?'#00081191':'#000811f4');c.fillStyle=q;c.fillRect(0,0,W,H);}
 // Cave jellyfish (small dynamic light blooms) and free-moving bubbles.
 if(['approach','trench','pipeline','kelp'].includes(file)){for(let i=0;i<17;i++){const x=(i*97+Math.sin(t*.02+i)*23)%W,y=H-((i*47+t*(.55+i%3*.22))%H);c.strokeStyle='#97e9e072';c.lineWidth=1;c.beginPath();c.arc(x,y,2+i%4,0,Math.PI*2);c.stroke();if(i%5===0&&file!=='pipeline')glow(c,x,y,20,'#6cf0e7');}}
 // Wading: the water's surface passes in front of her legs.
 if(a.d.mode==='mixed'&&!a.wet&&a.water<a.groundAt(a.x)-4){const top=a.water;c.save();const q=c.createLinearGradient(0,top,0,top+110);q.addColorStop(0,'#5fe6e030');q.addColorStop(1,'#0a5d6a58');c.fillStyle=q;c.fillRect(0,top,W,H-top);c.strokeStyle='#c8fff6b0';c.lineWidth=1.4;c.beginPath();for(let x=0;x<=W;x+=6)c.lineTo(x,top+Math.sin(x*.05+t*.12)*1.6);c.stroke();for(let i=0;i<3;i++){c.strokeStyle='#e6fffa'+['90','60','30'][i];c.beginPath();c.ellipse(a.x,top+1,26+i*12+(t*.6%12),4+i,0,0,Math.PI*2);c.stroke();}c.restore();}
 if(a.kelpHeld){for(let i=0;i<3;i++){c.beginPath();c.ellipse(a.x,a.y+25+i*14,32+i*4,8,Math.sin(t*.1+i)*.12,0,Math.PI*2);c.strokeStyle='#6bbd82d9';c.lineWidth=5;c.stroke();}}
}
function paintHUD(c,a){
 const d=a.d,g=a.g,p=g.p;const idx=d.optional?'OPTIONAL':String(a.area+1).padStart(2,'0')+' / 14';
 c.save();c.textAlign='left';c.fillStyle='#081c29df';c.fillRect(14,13,272,70);c.fillRect(W-376,13,362,70);c.fillStyle='#edf7e9';c.font='bold 15px system-ui';c.fillText('REINA  ·  '+(a.wet?'Water form':g.currentGem().toUpperCase()),27,35);
 c.fillStyle='#1d5157';c.fillRect(27,48,240,7);c.fillStyle='#85ead3';c.fillRect(27,48,240*p.hp/p.max,7);bleedBarEdge(c,p,27,48,240);c.fillStyle='#c7e1dc';c.font='13px system-ui';c.fillText(Math.ceil(p.hp)+' / '+p.max+' HP'+(a.wet?'   ·   Gem paused':''),27,72);
 c.textAlign='right';c.fillStyle='#7febd8';c.font='bold 12px system-ui';c.fillText('AQUALIS   ·   '+idx+'   ·   SCREEN '+(a.part+1)+'/2',W-26,33);c.fillStyle='#f5f3e8';c.font='bold 23px Georgia';c.fillText(a.part?d.subname:d.name,W-26,59);c.textAlign='left';
 c.fillStyle='#061721dc';c.fillRect(12,H-51,W-24,38);c.font='14px system-ui';c.fillStyle='#e3f5ed';c.textAlign='center';c.fillText(a.bannerUntil>a.frame?a.banner:a.submerged?'Swim to the far passage. Watch for the shark’s approach.':d.hint,W/2,H-27);c.textAlign='left';
 if(a.completed){c.fillStyle='#08232bdc';c.fillRect(325,215,470,130);c.fillStyle='#dffcef';c.textAlign='center';c.font='bold 28px Georgia';c.fillText('Aqualis · First visit complete',W/2,270);c.font='16px system-ui';c.fillText('The giant eel awaits the city’s later return.',W/2,306);}
 c.restore();
}
function paintAqualisDry(c,g,drawHero,drawEffects){const a=g.underwaterTest;c.save();paintScene(c,a);drawHero(c,g,0);if(a.scentPath)paintBloodTrail(c,g,0);if(drawEffects)drawEffects(c,g,0);paintForeground(c,a);paintHUD(c,a);c.restore();}
const api={AqualisRun,AQUALIS_SECTIONS:CITY,AQUALIS_EXTENSIONS:EXTENSIONS,loadAqualisArt,paintAqualisDry};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
