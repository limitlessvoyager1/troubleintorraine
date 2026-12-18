/* Aqualis — first visit. Separate route controller; uses Reina's existing
 * land combat/locomotion and UnderwaterPool. All gameplay runs at 60 Hz. */
(function(root){
'use strict';
const U=typeof module!=='undefined'?require('./reina-underwater.js'):root;
const P=typeof module!=='undefined'?require('./crimson-piranha.js'):root;
const L=typeof module!=='undefined'?require('./lionfish.js'):root;
const {UnderwaterPool,UNDERWATER}=U;
const W=1120,H=630,FLOOR=477,END=1040,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t,rand=n=>Math.sin(n*43.385+2.12)*.5+.5;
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
 {name:'Flooded District',file:'district',mode:'mixed',floor:555,water:350,platforms:[[50,245,391],[300,485,424],[565,745,394],[870,1080,418]],valves:[180,810],hint:'Raise or lower the flood level with R2 / E; cross the rooftops.',act:3},
 {name:'Coral Palace',file:'palace',mode:'land',floor:535,mirrors:[340,700],hint:'R2 / E rotate the two shell mirrors. Fire or Storm energizes the beam.',act:3},
 {name:'Dome Crown',file:'crown',mode:'land',floor:515,platforms:[[300,480,452],[630,810,450]],hint:'Climb the catwalk and witness the giant eel. The boss comes later.',act:3},
 {name:'Trench Below',file:'trench',mode:'swim',floor:588,water:5,enemy:'lionfish',optional:true,hint:'Follow your light into the abyss. Recover the treasure and return to Cavern Shore.',act:2}
]);
const art={plates:{},animals:{},ready:false};let loading;
const img=path=>new Promise((ok,no)=>{const image=new Image();image.onload=()=>ok(image);image.onerror=()=>no(Error(path));image.src=path;});
function loadAqualisArt(){return loading??=(async()=>{
 const base='assets/aqualis/';
 await Promise.all(CITY.map(async d=>{try{art.plates[d.file]=await img(base+d.file+'.webp');}catch(e){console.warn('Aqualis plate',e.message);}}));
 await Promise.all([['sled',base+'sled.png'],['residents',base+'residents.png'],['ledgeStone',base+'ledge-stone.png'],['ledgeMetal',base+'ledge-metal.png'],['ledgeRock',base+'ledge-rock.png'],['mirror',base+'mirror.png'],['districtDry',base+'district-drained.webp']].map(async ([k,p])=>{try{art[k]=await img(p);}catch(e){console.warn('Aqualis prop',e.message);}}));
 for(const name of ['eel','minnow','perch','carp','turtle']){
  try{const path='assets/lake-'+name+'/',m=await fetch(path+'manifest.json').then(r=>r.json()),d=Object.values(m.moves)[0];art.animals[name]={m,d,image:await img(path+d.file)};}catch(e){console.warn('Aqualis fauna',e.message);}
 }
 await Promise.all([P.loadPiranhaArt(),L.loadLionfishArt()]);art.ready=true;return art;
 })();}
function onPlatform(d,x,feet,vy,t){
 let top=d.floor;
 for(const [a,b,y] of d.platforms??[])if(x>=a&&x<=b&&(feet<=y+8||vy<=0&&feet<y+16))top=Math.min(top,y);
 if(d.file==='undercity'){
  const y=425-72*(.5+.5*Math.sin(t*.034));
  if(x>=500&&x<=555&&feet<=y+12)top=Math.min(top,y);
 }
 return top;
}
function wetRoom(d){return ['airlock','swim'].includes(d.mode);}
class AqualisRun extends UnderwaterPool{
 constructor(g,{checkpoint=0}={}){
  super(g,{x0:24,x1:1096,surface:0,floor:580});
  this.isAqualis=true;this.g=g;this.energy=100;this.cameraX=0;this.wall={x:Infinity,y:0,broken:true};this.treasure=true;this.collected=false;this.completed=false;this.visited=new Set();this.branchReturn=false;this.routeLog=[];this.enterSection(checkpoint);
 }
 get d(){return CITY[this.area];}
 get scene(){return this.area;}
 message(s){this.banner=s;this.bannerUntil=this.frame+150;this.routeLog.push({area:this.area,frame:this.frame,event:s});this.g.log?.(s);}
 enterSection(index,returning=false){
  this.area=clamp(Math.floor(Number(index)||0),0,CITY.length-1);this.g.options.cityArea=this.area;
  const d=this.d;this.visited.add(this.area);this.sectionStart=this.frame;this.x=returning?780:115;this.y=260;this.vx=this.vy=0;this.face=1;this.transition=null;this.wet=false;this.move=null;this.holds={};this.shots=[];this.fx=[];this.ko=null;this.hurtUntil=0;this.swordOut=false;this.clearSwimAction();this.enemies=[];this.wall={x:Infinity,y:0,broken:true};this.treasure=true;this.cameraX=0;
  this.zone={x0:24,x1:1096,surface:d.water??84,floor:d.floor};this.water=this.zone.surface;this.waterTarget=this.water;
  this.airlockStart=null;this.airlockDone=false;this.valveCount=0;this.valveCooldown=0;this.mirrorSet=[false,false];this.archiveRead=false;this.kelpHeld=null;this.kelpCooldown=0;this.craft=null;this.craftRecovery=0;this.dockX=115;this.nextDock=530;this.routeChoice=null;this.shorePool=false;this.gateOpen=false;this.damageUntil=0;this.exitHold=0;this.solved=!d.valves&&!d.mirrors&&d.file!=='archive';this.trenchFound=this.collected;
  const p=this.g.p;p.move=null;p.leap=null;p.recoil=p.speed=p.vy=0;p.down=p.stagger=p.flash=0;p.face=1;p.coverFloor=null;p.reinaStride=null;this.g.chargeGesture=null;this.g.projectiles=[];this.g.effects=[];
  if(wetRoom(d)){this.y=d.file==='trench'?260:d.file==='pipeline'?304:d.file==='airlock'?295:300;this.enter();this.transition=null;}
  else this.standLand(this.x,d.mode==='mixed'?onPlatform(d,this.x,d.floor-200,0,this.frame):d.mode==='sled'?d.floor-65:d.floor);
  if(this.g.options.ai!=='idle'){
   if(d.enemy==='piranha')this.enemies=[P.makePiranha(650,315,0),P.makePiranha(890,465,1)];
   if(d.enemy==='lionfish')this.enemies=[L.makeLionfish(735,340)];
  }
  this.message(returning?'Returned from Trench Below':d.name+' · checkpoint');
 }
 standLand(x,y){const p=this.g.p;this.x=x;this.y=y-83;p.x=x;p.y=p.floorY=FLOOR-y;p.vy=0;p.face=this.face;p.leap=null;p.recoil=0;p.move=null;this.wet=false;this.transition=null;}
 enterWater(x,y){this.x=x;this.y=y;this.vx=this.vy=0;this.g.p.move=null;this.enter();this.transition=null;}
 exit(){ // only airlock drain and shore/dock allow a dry exit; no surfacing through dome glass
  if(this.shorePool&&(this.x<435||this.x>570)){
   const x=this.x>570?610:405;super.exit();this.shorePool=false;this.zone={x0:24,x1:1096,surface:84,floor:this.d.floor};this.standLand(x,this.d.floor);this.message('Pool shortcut · shore');return;
  }
  if(this.d.mode==='mixed'&&!this.craftRecovery){
   const t=Math.min(this.d.floor,...(this.d.platforms??[]).filter(([l,r])=>this.x>=l&&this.x<=r).map(q=>q[2]));
   if(t<=this.water+10){super.exit();this.standLand(this.x,t);return;}
  }
  this.y=Math.max(this.y,this.zone.surface+UNDERWATER.bodyHalf-1);this.vy=Math.max(0,this.vy);
 }
 onDefeat(){this.g.p.hp=this.g.p.max;const index=this.area,returned=this.branchReturn,dock=this.dockX;this.enterSection(index,returned);if(this.d.mode==='sled'&&dock>115){this.x=dock;this.board();}this.message('Checkpoint restored');}
 damage(points,label){if(this.frame<this.damageUntil)return;this.damageUntil=this.frame+60;if(!this.g.options.heroHP)this.g.p.hp=Math.max(1,this.g.p.hp-points);this.message(label);}
 landShim(){
  const city=this;return {city:true,guardians:[],spirits:[],climb(){return false;},travel(_g,p,x){if(city.d.mode==='sled'&&!city.craft){const bounds=p.x<300?[45,215]:p.x<800?[480,585]:[970,1070];return clamp(x,...bounds);}return clamp(x,45,1070);},floor(_g,p,nextY){
   const feet=FLOOR-p.y,top=city.craft?city.deckY():city.d.mode==='sled'?city.d.floor-65:onPlatform(city.d,p.x,feet,p.vy,city.frame);
   p.floorY=FLOOR-top;
   if(p.vy<=0&&FLOOR-nextY>=top&&feet<=top+14)p.floorY=FLOOR-top;
  }};
 }
 withLand(fn){const g=this.g,old=g.ruins;g.ruins=this.landShim();g.cityLand=true;try{return fn();}finally{g.ruins=old;g.cityLand=false;}}
 landAction(kind,pressed){const g=this.g,old=g.underwaterTest;this.withLand(()=>{g.underwaterTest=null;try{g.actionInput(kind,pressed,'city');}finally{g.underwaterTest=old;}});}
 tickLand(){
  const g=this.g,p=g.p;this.withLand(()=>{p.speed=0;g.updatePlayer();});this.x=p.x;this.y=FLOOR-p.y-83;this.face=p.face;
  g.effects=g.effects.filter(e=>g.frame-e.start<e.life);g.projectiles=g.projectiles.filter(q=>q.life>0);
  if(this.d.mode==='mixed'&&FLOOR-p.y>this.water+30){this.enterWater(p.x,Math.min(this.zone.floor-42,this.water+100));}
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
  const d=this.d,g=this.g;
  if(kind==='unique'&&pressed){
   if(d.mode==='sled'&&!this.craft&&!this.craftRecovery&&(this.x<250||Math.abs(this.x-530)<90)){this.board();return;}
   if(d.mode==='sled'&&this.craft&&Math.abs(this.x-530)<65){this.dockX=530;this.craft=null;this.standLand(530,d.floor-65);this.message('Mid-canal dock · R2 / E reboard');return;}
   if(this.area===9&&!this.shorePool&&Math.abs(this.x-500)<95){this.shorePool=true;this.zone={x0:405,x1:615,surface:440,floor:586};this.water=this.waterTarget=440;this.enterWater(450,530);this.message('Pool shortcut · swim up at either bank');return;}
   if(this.area===9&&Math.abs(this.x-700)<130&&!this.branchReturn){this.enterSection(14);return;}
   if(d.file==='archive'&&Math.abs(this.x-560)<130){this.archiveRead=true;this.solved=true;this.message('Shell tablet: the ancient pumps sustain the dome. Inspect the Undercity.');return;}
   if(d.valves&&this.nearest(d.valves)>=0&&this.frame>=this.valveCooldown){this.valveCooldown=this.frame+45;this.valveCount++;this.waterTarget=this.waterTarget<465?525:315;this.solved=true;this.message(this.waterTarget>465?'Valve opened · draining the room':'Valve reversed · filling the room');return;}
   if(d.mirrors){const i=this.nearest(d.mirrors,['fire','storm'].includes(g.currentGem())?170:105);if(i>=0){this.mirrorSet[i]=true;this.solved=this.mirrorSet.every(Boolean);this.message(this.solved?'Both mirrors aligned · the palace door opens':(g.currentGem()==='fire'||g.currentGem()==='storm'?'Elemental light amplified':'Mirror aligned'));return;}}
   if(d.file==='trench'&&Math.hypot(this.x-880,this.y-460)<125){this.collected=this.trenchFound=true;this.message('Abyssal pearl recovered · return via the passage');return;}
  }
  if(this.kelpHeld){
   if(pressed&&kind==='attack'){this.kelpHeld.hits++;if(this.kelpHeld.hits>=3)this.releaseKelp();}
   return;
  }
  if(this.craft){
   if(kind==='jump'&&pressed&&this.craft.z===0){this.craft.vz=12.5;return;}
   if(kind==='attack'&&pressed){this.craft.lastAttack=g.frame;if(Math.abs(this.craft.x-900)<180){this.gateOpen=true;this.message('Sword struck the rune switch');}}
   if(kind==='jump')return;
   this.landAction(kind,pressed);return;
  }
  if(this.wet){super.action(kind,pressed);return;}
  this.landAction(kind,pressed);
 }
 releaseKelp(){this.kelpHeld=null;this.kelpCooldown=this.frame+160;this.message('Freed from the kelp');}
 updateEnemies(){if(!this.wet)return;L.tickLionfishPoison(this);const top=()=>this.zone.surface,bottom=()=>this.zone.floor;for(const e of this.enemies){if(e.kind==='lionfish')L.updateLionfish(e,this,top,bottom);else P.updatePiranha(e,this,top,bottom,this.enemies);}}
 hit(e,damage,kind){super.hit(e,damage,kind);if(e.kind==='lionfish')L.lionfishHit(e,this.frame);else P.piranhaHit(e,this.frame);}
 advanceSection(){if(this.area===14){if(!this.collected){this.message('Recover the abyssal pearl first');return;}this.branchReturn=true;this.enterSection(9,true);return;}
  if(this.area===13){if(!this.completed){this.completed=true;this.message('Aqualis · first visit complete. The eel awaits a later return.');}return;}
  this.enterSection(this.area+1);
 }
 tick(){
  const d=this.d,g=this.g,p=g.p;
  this.water=lerp(this.water,this.waterTarget,.024);this.zone.surface=this.water;
  if(this.area===0&&!this.airlockDone&&this.x>=410&&this.airlockStart===null){this.airlockStart=this.frame;this.waterTarget=600;this.message('Airlock sealed · chamber draining');}
  if(this.area===0&&this.airlockStart!==null&&this.frame-this.airlockStart>=145&&!this.airlockDone){this.airlockDone=true;this.water=this.waterTarget=600;super.exit();this.standLand(Math.max(this.x,530),d.floor);this.transition={name:'exit',start:this.frame};this.message('Airlock drained · welcome to Aqualis');}
  if(this.kelpHeld){
   this.frame++;if(g.currentGem()==='fire'||g.currentGem()==='ice'||this.frame-this.kelpHeld.start>105)this.releaseKelp();
   else{p.speed=0;p.recoil=0;return;}
  }
  if(this.craft){this.frame++;this.tickSled();}
  else if(this.wet){
   if(d.file==='pipeline'){this.vx+=.115;const v=(Math.sin(this.frame*.027+this.x*.01)*.085);this.vy+=v;}
   if(d.file==='pipeline')for(const [x] of d.hazards??[]){if(Math.abs(this.x-x)<48&&this.frame%150>=45&&this.frame%150<75&&Math.abs(this.y-300)<135){this.vy-=.44;this.damage(4,'Steam vent current');}}
   super.tick();
   if(d.mode==='mixed'&&this.wet&&this.water>=d.floor-62){
    super.exit();const top=Math.min(d.floor,...(d.platforms??[]).filter(([l,r])=>this.x>=l&&this.x<=r).map(q=>q[2]));this.standLand(this.x,top);this.transition={name:'exit',start:this.frame};
   }
   if(this.area===0&&this.airlockStart!==null&&!this.airlockDone){this.y=Math.min(d.floor-38,Math.max(this.y,this.zone.surface+45));}
   if(this.craftRecovery&&this.frame>=this.craftRecovery){this.x=this.recoveryX;this.board();}
   if(d.file==='trench'&&Math.hypot(this.x-880,this.y-460)<95&&!this.trenchFound){this.collected=this.trenchFound=true;this.message('Abyssal pearl recovered');}
  }else{this.frame++;this.tickLand();}
  if(d.file==='kelp'&&this.frame>=this.kelpCooldown&&!this.kelpHeld&&g.currentGem()!=='fire'&&g.currentGem()!=='ice'&&p.y<=FLOOR-d.floor+54&&(d.hazards??[]).some(([x])=>Math.abs(this.x-x)<24)){this.kelpHeld={start:this.frame,hits:0};this.damage(3,'Kelp caught Reina · press attack 3×');}
  if(this.area===0&&!this.airlockDone)return;
  if(d.mode==='sled'&&!this.craft&&!this.craftRecovery&&this.x>215&&this.x<290){this.x=215;p.x=215;return;}
  if(this.x>=END&&!this.craftRecovery&&!this.craft){
   if(!this.solved){this.x=END-2;p.x=this.x;if(this.frame%90===0)this.message('Complete the room mechanism to open the exit');}
   else if(this.area===14&&!this.collected){this.x=END-2;p.x=this.x;}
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
function rune(c,x,y,label,luminous=true){
 if(luminous)glow(c,x,y,35,'#58ffe8');c.save();c.translate(x,y);c.strokeStyle=luminous?'#a3fbe8':'#d1ab75';c.lineWidth=2;c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.stroke();
 c.beginPath();c.moveTo(-7,6);c.lineTo(0,-8);c.lineTo(7,6);c.lineTo(-7,6);c.stroke();c.restore();
 if(label){c.font='bold 13px system-ui';c.textAlign='center';c.fillStyle='#d9fff5';c.fillText(label,x,y-25);c.textAlign='left';}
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
 if(d.mode!=='sled')stone(c,0,d.floor,W,18,d.file==='glasswalk'||d.file==='crown');
 for(const [x,b,y] of d.platforms??[])stone(c,x,y,b-x,19,d.file==='undercity'||d.file==='crown',['shore','kelp'].includes(d.file)?'ledgeRock':['crown','undercity'].includes(d.file)?'ledgeMetal':'ledgeStone');
 if(d.file==='undercity'){
  const y=425-72*(.5+.5*Math.sin(t*.034));c.fillStyle='#64878b';c.fillRect(515,y+14,22,535-y);stone(c,495,y,66,17,true);
 }
 if(d.mode==='sled'){stone(c,0,d.floor-65,245,21,true,'ledgeMetal');stone(c,970,d.floor-65,150,21,true,'ledgeMetal');stone(c,490,d.floor-65,85,15,true,'ledgeMetal');}
}
function eel(c,a){
 const scene=a.d.file,t=a.frame-a.sectionStart;if(!['market','kelp','glasswalk','district','crown'].includes(scene))return;
 if(scene==='market'){animal(c,'eel',((t*2.4+160)%1750)-320,83,550,1,t,.28,true);return;}
 if(scene==='kelp'){if(t%310>210)animal(c,'eel',650,62,800,-1,t,.2,true);return;}
 const phase=Math.sin(t*.009),strike=scene==='crown'?Math.max(0,1-Math.abs(t%240-150)/20):0,x=560+phase*(scene==='crown'?105:220)+strike*25,y=scene==='crown'?128+strike*68:scene==='glasswalk'?120:95,length=scene==='crown'?870:scene==='glasswalk'?780:650;
 c.save();if(scene==='crown')c.filter='brightness(.73) saturate(.72) hue-rotate(22deg)';animal(c,'eel',x,y,length,Math.cos(t*.009)>0?1:-1,t,scene==='crown'?.87:.54,scene!=='crown');c.restore();
 if(scene==='glasswalk'||scene==='crown'){const face=Math.cos(t*.009)>0?1:-1;glow(c,x+face*length*.38,y-14,scene==='crown'?30:14,'#b3ffb8');}
}
function paintScene(c,a){
 const d=a.d,t=a.frame,plate=art.plates[d.file],wet=a.wet;c.save();
 if(d.file==='district'&&art.districtDry&&plate){c.drawImage(art.districtDry,0,0,W,H);c.save();c.beginPath();c.rect(0,a.water,W,H-a.water);c.clip();c.drawImage(plate,0,0,W,H);c.restore();}else if(plate)c.drawImage(plate,0,0,W,H);else{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,'#153d49');q.addColorStop(1,'#081c25');c.fillStyle=q;c.fillRect(0,0,W,H);}
 // Ambient moving caustics, independent of the player's motion.
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<6;i++){const x=(i*227+Math.sin(t*.012+i)*47)%1240-65;let q=c.createLinearGradient(x,0,x+120,380);q.addColorStop(0,'#78e9ec1c');q.addColorStop(1,'#78e9ec00');c.fillStyle=q;c.beginPath();c.moveTo(x,0);c.lineTo(x+30,0);c.lineTo(x+200,450);c.lineTo(x+135,450);c.closePath();c.fill();}c.restore();
 if(!['undercity','archive','pipeline','trench','shore'].includes(d.file)){
  const underwater=wet||d.mode==='swim';for(let i=0;i<13;i++){const x=((i*137+t*(.6+(i%3)*.27))%1300)-90,y=(underwater?120:30)+(i%5)*(underwater?64:15)+Math.sin(t*.024+i)*13;animal(c,i%5===0?'perch':'minnow',x,y,underwater?40+i%3*14:25+i%3*10,1,t+i*8,underwater?.67:.3,false);}
  if(['glasswalk','crown','market'].includes(d.file))animal(c,'carp',((t*.43+550)%1500)-170,75,260,1,t,.24,true);
 }
 eel(c,a);
 if(art.residents&&['market','canal','palace','archive','glasswalk'].includes(d.file)){
  const im=art.residents,w=285,h=w*im.height/im.width;
  c.save();c.globalAlpha=.63;c.drawImage(im,82,d.floor-h-16,w,h);c.drawImage(im,680,d.floor-h-25,w,h);c.restore();
 }
 paths(c,a);
 if(d.water!==undefined||d.file==='airlock'){water(c,a,a.water,H,!wet);}
 // Moving currents, warning flashes and markers occupy the real gameplay lanes.
 if(d.mode==='sled'){
  for(let lane=0;lane<3;lane++){const y=a.water+lane*25+14;for(let k=0;k<10;k++){const x=((k*133+t*(lane===0?7:lane===1?4:2))%1200)-50;line(c,x,y,x+36,y,'#a6fff0a0',1.8);}}
  if(!a.craft&&!a.craftRecovery&&a.x<300)rune(c,160,d.floor-106,'BOARD · R2 / E');if(!a.craft&&a.x>400&&a.x<650)rune(c,530,d.floor-106,'REBOARD · R2 / E');
  const cft=a.craft;const nextWarning=cft?Math.min(Infinity,...(d.hazards??[]).filter(([x,lane,type])=>!cft.hit.has(x)&&x-cft.x>=0&&x-cft.x<=300&&(type==='gate'||Math.abs(cft.targetLane-lane)<1)).map(([x])=>x)):Infinity;
  for(const [x,lane,type] of d.hazards??[]){
   const y=a.water+lane*25,warning=cft&&x===nextWarning,done=type==='gate'&&a.gateOpen||cft?.hit.has(x);
   if(done)continue;
   if(type==='bridge'){stone(c,x-53,y-88,108,20,true);line(c,x-50,y-65,x+50,y-65,'#c8b279',2);}
   else if(type==='gap'){glow(c,x,y,38,'#f6c36b');c.fillStyle='#101f28b0';c.fillRect(x-34,y+8,68,23);line(c,x-34,y+9,x+34,y+9,'#e8ba70',2);}
   else if(type==='stall'){stone(c,x-43,y-3,87,20);c.fillStyle='#9a6757';c.fillRect(x-33,y-43,66,41);line(c,x-36,y-43,x+36,y-43,'#eec8a3',3);}
   else if(type==='fish'||type==='eel'){const travel=cft?Math.max(0,1-Math.abs(cft.x-x)/135):0;animal(c,type==='eel'?'eel':'perch',x,y+15-95*travel,type==='eel'?110:67,-1,t,.92,false);}
   else if(type==='reverse'){for(let j=0;j<5;j++)line(c,x+38-j*14,y+9,x+3-j*14,y+9,'#fed4a2a0',2);glow(c,x,y+9,35,'#fabf80');}
   else if(type==='gate'){for(let j=-25;j<=25;j+=12)line(c,x+j,a.water-105,x+j,a.water+100,'#9aa9a5',4);rune(c,x-55,a.water-76,'RUNE');}
   if(warning){glow(c,x,y-40,42,'#ffd476');c.fillStyle='#ffe2a4';c.font='bold 13px system-ui';c.textAlign='center';c.fillText(type==='gap'?'JUMP':type==='bridge'?'DUCK / JUMP':type==='gate'||type==='fish'||type==='eel'?'ATTACK / JUMP':'STEER / JUMP',x,y-114);c.textAlign='left';}
  }
  const x=cft?.x??a.recoveryX??a.dockX??160,y=cft?a.deckY():a.water+19,w=210;if(art.sled){const im=art.sled,h=w*im.height/im.width;glow(c,x,y+16,42,'#3ef7dd');c.drawImage(im,x-w*.5,y-h*.46,w,h);}else{c.fillStyle='#8dbab4';c.fillRect(x-w/2,y,w,17);}
  if(cft){for(let j=0;j<9;j++){const px=x-85-j*8,py=y+16+Math.sin(t*.15+j)*4;line(c,px,py,px-35,py+2,'#dcfff0ad',1.8);}}
 }
 if(d.file==='airlock'){const x=895;glow(c,x,272,65,a.airlockDone?'#79ffb8':'#73d7eb');rune(c,x,272,a.airlockDone?'GATE OPEN':'AIRLOCK');if(a.airlockStart!==null&&!a.airlockDone){for(let i=0;i<33;i++){const xx=(i*43+t*1.2)%W,yy=(i*31+t*4)%H;line(c,xx,yy,xx+2,yy+17,'#9cecf082',1.4);}}}
 if(d.file==='kelp'){for(const [x] of d.hazards){const y=d.floor,reach=90+(a.kelpHeld&&Math.abs(x-a.x)<70?30:0);for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(x+k*11,y);c.bezierCurveTo(x+k*18+Math.sin(t*.045+k)*28,y-45,x-k*8+Math.sin(t*.025+k)*22,y-reach*.8,x+k*5+Math.sin(t*.048+k)*32,y-reach);c.strokeStyle=k%2?'#4e9e71dc':'#72b47fce';c.lineWidth=4+Math.abs(k)%2;c.stroke();glow(c,x+k*5+Math.sin(t*.048+k)*32,y-reach,12,'#85fac0');}}}
 if(d.file==='archive'){rune(c,560,302,a.archiveRead?'TABLET READ':'SHELL TABLET · R2 / E');}
 if(d.valves){for(const x of d.valves){const y=327;glow(c,x,y,30,'#bfece4');c.save();c.translate(x,y);c.rotate(a.valveCount*Math.PI/3+(Math.abs(a.water-a.waterTarget)>6?t*.04:0));c.strokeStyle='#d8b76b';c.lineWidth=5;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();for(let i=0;i<6;i++)line(c,0,0,Math.cos(i*Math.PI/3)*20,Math.sin(i*Math.PI/3)*20,'#d8b76b',3);c.restore();rune(c,x,y-50,'PUMP · R2 / E');}}
 if(d.file==='undercity'){for(const [x,y,r] of [[240,230,63],[805,265,49]]){c.save();c.translate(x,y);c.rotate(t*.015*(x<500?1:-1));c.strokeStyle='#ba956f9c';c.lineWidth=12;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();for(let i=0;i<12;i++)line(c,Math.cos(i*Math.PI/6)*(r-12),Math.sin(i*Math.PI/6)*(r-12),Math.cos(i*Math.PI/6)*(r+8),Math.sin(i*Math.PI/6)*(r+8),'#bd9d77a0',10);c.restore();}}
 if(d.file==='pipeline'){for(let i=0;i<34;i++){const x=(i*101+t*5.4)%W,y=120+rand(i+4)*365;line(c,x,y,x+43,y+Math.sin(t*.07+i)*3,'#a6f4f880',1.5);}for(const [x] of d.hazards){const age=t%150;if(age>=15&&age<45)glow(c,x,128,38,'#ffb86e');if(age>=45&&age<75){for(let k=0;k<10;k++)line(c,x-30+k*6,140,x-40+k*8,340+rand(k)*85,'#c6ffffa2',2);}}}
 if(d.file==='shore'){c.save();c.beginPath();c.rect(410,440,200,155);c.clip();water(c,a,440,595,true);c.restore();rune(c,500,478,'POOL · R2 / E');rune(c,700,d.floor-99,a.branchReturn?'TRENCH EXPLORED':'OPTIONAL TRENCH · R2 / E');for(let j=0;j<2;j++){for(let i=0;i<20;i++){let x=248+j*665+rand(i+1)*22,y=((t*3.8+i*35)%360)+90;line(c,x,y,x+Math.sin(t*.07+i)*3,y+29,'#c2ffff52',2);}}}
 if(d.file==='trench'){glow(c,880,460,a.collected?12:45,'#fce19a');if(!a.collected){c.fillStyle='#ffd992';c.beginPath();c.ellipse(880,460,12,8,0,0,Math.PI*2);c.fill();rune(c,880,420,'ABYSSAL PEARL');}}
 if(d.mirrors){const lit=g=>a.mirrorSet[g];for(let i=0;i<2;i++){let x=d.mirrors[i],y=325;glow(c,x,y,40,lit(i)?'#ffedb6':'#89dfe5');c.save();c.translate(x,y);c.rotate(lit(i)?-.62:.42);if(art.mirror){const h=112,w=h*art.mirror.width/art.mirror.height;c.drawImage(art.mirror,-w/2,-h/2,w,h);}else{c.strokeStyle='#e0bb87';c.lineWidth=5;c.beginPath();c.ellipse(0,0,28,45,0,0,Math.PI*2);c.stroke();c.fillStyle='#8ce3df8c';c.fill();}c.restore();rune(c,x,y-62,'MIRROR · R2 / E',lit(i));if(lit(i)){line(c,x,y,i===0?d.mirrors[1]:1025,i===0?y:230,'#fff1bc60',8);line(c,x,y,i===0?d.mirrors[1]:1025,i===0?y:230,'#fff1bcee',2);}}if(a.solved)rune(c,1025,230,'DOOR OPEN');}
 for(const e of a.enemies){if(e.kind==='lionfish')L.paintLionfish(c,e,a.frame);else P.paintPiranha(c,e,a.frame);}
 c.restore();
}
function paintForeground(c,a){
 const t=a.frame-a.sectionStart,file=a.d.file;
 // Slowly spreading hairline cracks stay attached to the dome glass.
 if(['glasswalk','district','crown'].includes(file)){
  const progress=clamp(t/340,.08,1),origins=file==='district'?[[760,18],[980,52]]:file==='glasswalk'?[[880,40]]:[[760,38],[380,15]];
  for(const [x,y] of origins){const n=Math.ceil(progress*7);for(let j=0;j<n;j++){const dir=j%2?1:-1,l=25+j*18;line(c,x+dir*j*7,y+j*11,x+dir*l,y+j*34,'#d6faffb0',1.5);line(c,x+dir*l,y+j*34,x+dir*(l+13),y+j*35+17,'#b5e9e888',1);}}
  if(file==='crown'&&Math.abs(t%240-150)<8&&t>100){c.fillStyle='#c9f5fa12';c.fillRect(0,0,W,H);}
 }
 if(file==='trench'){const q=c.createRadialGradient(a.x,a.y,58,a.x,a.y,360);q.addColorStop(0,'#00000000');q.addColorStop(.45,'#010a2150');q.addColorStop(1,'#000811f4');c.fillStyle=q;c.fillRect(0,0,W,H);}
 // Cave jellyfish (small dynamic light blooms) and free-moving bubbles.
 if(['approach','trench','pipeline','kelp'].includes(file)){for(let i=0;i<17;i++){const x=(i*97+Math.sin(t*.02+i)*23)%W,y=H-((i*47+t*(.55+i%3*.22))%H);c.strokeStyle='#97e9e072';c.lineWidth=1;c.beginPath();c.arc(x,y,2+i%4,0,Math.PI*2);c.stroke();if(i%5===0&&file!=='pipeline')glow(c,x,y,20,'#6cf0e7');}}
 if(a.kelpHeld){for(let i=0;i<3;i++){c.beginPath();c.ellipse(a.x,a.y+25+i*14,32+i*4,8,Math.sin(t*.1+i)*.12,0,Math.PI*2);c.strokeStyle='#6bbd82d9';c.lineWidth=5;c.stroke();}}
}
function paintHUD(c,a){
 const d=a.d,g=a.g,p=g.p;const idx=d.optional?'OPTIONAL':String(a.area+1).padStart(2,'0')+' / 14';
 c.save();c.fillStyle='#081c29df';c.fillRect(14,13,272,70);c.fillRect(W-376,13,362,70);c.fillStyle='#edf7e9';c.font='bold 15px system-ui';c.fillText('REINA  ·  '+(a.wet?'Water form':g.currentGem().toUpperCase()),27,35);
 c.fillStyle='#1d5157';c.fillRect(27,48,240,7);c.fillStyle='#85ead3';c.fillRect(27,48,240*p.hp/p.max,7);c.fillStyle='#c7e1dc';c.font='13px system-ui';c.fillText(Math.ceil(p.hp)+' / '+p.max+' HP'+(a.wet?'   ·   Gem paused':''),27,72);
 c.textAlign='right';c.fillStyle='#7febd8';c.font='bold 12px system-ui';c.fillText('AQUALIS   ·   '+idx+'   ·   ACT '+d.act,W-26,33);c.fillStyle='#f5f3e8';c.font='bold 23px Georgia';c.fillText(d.name,W-26,59);c.textAlign='left';
 c.fillStyle='#061721dc';c.fillRect(12,H-51,W-24,38);c.font='14px system-ui';c.fillStyle='#e3f5ed';c.textAlign='center';c.fillText(a.bannerUntil>a.frame?a.banner:d.hint,W/2,H-27);c.textAlign='left';
 if(a.completed){c.fillStyle='#08232bdc';c.fillRect(325,215,470,130);c.fillStyle='#dffcef';c.textAlign='center';c.font='bold 28px Georgia';c.fillText('Aqualis · First visit complete',W/2,270);c.font='16px system-ui';c.fillText('The giant eel awaits the city’s later return.',W/2,306);}
 c.restore();
}
function paintAqualisDry(c,g,drawHero,drawEffects){const a=g.underwaterTest;c.save();paintScene(c,a);drawHero(c,g,0);if(drawEffects)drawEffects(c,g,0);paintForeground(c,a);paintHUD(c,a);c.restore();}
const api={AqualisRun,AQUALIS_SECTIONS:CITY,loadAqualisArt,paintAqualisDry};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
