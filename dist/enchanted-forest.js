// The forest shares Moonveil's combat, terrain, spirit AI and underwater controller.
// Coordinates are relative to the supporting lane. Positive y is away from it.
'use strict';
const FOREST_PATH=[
 ['Prismatic Mushroom Grove','caps spore spring','Jump on a blue cap to spring higher.'],
 ['Goldenleaf Sanctuary','deer springwater','Stand beside the spring to recover.'],
 ['Crystalwood Grove','glass prism shards','Up at the entrance for Ice. R2 / E grows crystals. Strike to shatter.'],
 ['Moonfall Lake','shore drowned tunnel','Follow the wisps into the water.'],
 ['Forsaken Witches’ Village','village potion library square','Follow the echoes through the abandoned houses.'],
 ['Whispering Graveyard','tombs crypt','When the graves glow, watch for spirits.'],
 ['Crimson Thicket','thorns bramble briar','Up at the entrance for Fire. R2 / E burns the thorns.'],
 ['Skybough Treetops','canopy rope high crossing','Cross the treetops. Jump the gaps.'],
 ['Forgotten Observatory','orrery stars','Up at the entrance for Magnetic. R2 / E turns the rings.'],
 ['Inverted Forest','islands ceiling return','Gravity is unstable. Watch the glowing lane.'],
 ['The Veilwound','faces breach veil','Cross when the spectral platforms appear.'],
 ['Heartwood Descent','lift roots','Ride the lift. Defeat the ambush to break the bindings.'],
 ['Arcane Caverns','cavern crown','Follow the blue flames to the rift.']
];
// Each cell has an independent foot contact in screen pixels.
const FOREST_PLATES={
 caps:['groves',0,490],spore:['paths',0,539],spring:['groves',0,490],
 deer:['groves',1,495],springwater:['groves',1,495],glass:['groves',2,485],prism:['paths',1,530],shards:['groves',2,485],
 shore:['groves',3,520],drowned:['drowned',0,500],tunnel:['passages',0,524],
 village:['haunts',1,520],potion:['chambers',0,524],library:['chambers',0,524],square:['haunts',1,520],
 tombs:['haunts',2,540],crypt:['haunts',2,540],thorns:['paths',3,550],bramble:['haunts',3,535],briar:['paths',3,550],
 canopy:['paths',2,508],rope:['heights',0,402],high:['paths',2,508],crossing:['heights',0,402],
 orrery:['heights',1,462],stars:['heights',1,462],islands:['heights',2,499],ceiling:['passages',2,530],return:['chambers',1,515],
 faces:['passages',1,531],breach:['depths',0,548],veil:['depths',0,548],lift:['chambers',2,462],roots:['chambers',2,462],
 cavern:['passages',3,528],crown:['chambers',3,514]
};
const FOREST_ROOMS=FOREST_PATH.flatMap(([name,list,hint],group)=>list.split(' ').map((key,j,all)=>({
 id:'forest-'+key,key,group,name,part:j+1,parts:all.length,hint,screen:j+1,
 floor:477-FOREST_PLATES[key][2],stone:[],dark:group>=10,water:group===3?[224,560,880]:[],rain:[2,10].includes(group)?[175,540,940]:[],
 gem:({2:'ice',6:'fire',8:'magnetic'})[group]
})));
const forestArt={};
function loadForestArt(){
 return Promise.all(['groves','paths','haunts','heights','depths','chambers','drowned','props','passages'].map(async key=>{
  forestArt[key]=await loadImage('assets/enchanted-forest/'+key+'.png');
 }));
}
// Local floor coordinates. Keep the largest patrols away from Morwen's rooms.
const forestSkeletons={
 shards:[690], village:[590,682,780], library:[480,650],
 tombs:[445], crypt:[510,610,845], briar:[730]
};
const forestWaves={
 spore:'hollow',glass:'ice',square:'shade',tombs:'hollow',crypt:'earth',bramble:'fire',
 rope:'storm',high:'hollow',ceiling:'hollow',faces:'shade',veil:'storm',cavern:'ice'
};
// Two clear lanes and two ambushes after the patrol. Never stack the elite
// fight on top of Morwen, a living skeleton or a pending spirit wave.
const FOREST_IMPS=new Set(['prism','library','crypt','canopy']);
const forestGravity=a=>['ceiling','return','crown'].includes(a.key);
class ForestRun extends MoonveilRun{
 get forest(){return true;}
 get areas(){return FOREST_ROOMS;}
 enter(g,index,x=78){
  const a=this.areas[index],k=a.key;
  this.lift=a.group===11;
  if(this.lift)x=535;
  enterPouchRoom(g,this,k);
  this.restLight=Boolean(g.p.pouch.returnAtRest&&a.group!==1);
  this.imps=null;
  super.enter(g,index,x);
  this.impWaiting=g.options.ai!=='idle'&&!this.cleared.has(index)&&FOREST_IMPS.has(k);
  this.impArrival=null;
  if(this.impWaiting&&k!=='library'&&k!=='crypt')this.startImps(g);
  if(g.options.impPair&&k==='deer'){
   this.imps=new ImpPair(g,a.floor);
   if(g.options.impSupplies)this.pickups.push({x:148,id:'redBerries'},{x:226,id:'blueberries'},{x:304,id:'storm'});
  }
  g.skeletonPlanFrame=null;
  if(g.options.ai!=='idle'&&['potion','thorns'].includes(k))g.wildDemons.push(new MoonBeast(g,null,'were-demon',ruinsWorld(785)));
  g.skeletonWarriors=(g.options.ai==='idle'?[]:forestSkeletons[k]??[]).map((local,i)=>{
   const w=new SkeletonWarrior(g,ruinsWorld(local),{ground:()=>a.floor});
   // Graveyard sentries start prone and stand up once, without a caster.
   if(a.group===5){
    w.e.down=g.frame+18+i*10;
    w.set('down');
   }
   return w;
  });
  this.berrySources=[
   ...g.skeletonWarriors.map(w=>({e:w.e,id:'blueberries'})),
   ...g.wildDemons.map(w=>({e:w.e,id:'redBerries'}))
  ];
  this.inverted=k==='ceiling'||k==='return';
  this.flipAt=-100;this.pulse=null;this.boss=null;this.wave=0;
  this.burst=-100;this.thornHit=-100;this.thorns=a.group===6;
  this.grown=false;this.broken=false;this.turned=false;this.book=false;
  this.clock=0;this.sway=0;this.phase=false;
  this.released=false;this.nextPulse=90;this.locked=false;this.drop=null;this.sprung=-100;

  const y=a.floor;
  if(k==='drowned'){
   g.underwaterTest=new ForestDive(g,this);return;
  }
  if(this.lift)this.stone=[moonStone(165,955,y,'ground')];
  if(['spring','high','stars','islands','breach'].includes(k)){
   this.stone=[moonStone(0,315,y,'ground'),moonStone(820,W,y,'ground')];
   if(k!=='stars'&&k!=='breach')this.stone.push(moonStone(405,700,y+75,'bough'));
  }
  if(k==='crossing'||k==='rope'){
   this.stone[0].profile=[[0,389],[225,405],[560,421],[870,403],[W,388]];
   g.p.y=g.p.floorY=this.ledgeTop(this.stone[0],x);
   this.entry.y=g.p.y;
  }
  if(a.group===0)this.stone.push(moonStone(180,325,y+49,'spring'));

  if(k==='return')this.notice(g,'R2 / E   ·   Restore gravity before leaving');
  const type=forestWaves[k];
  if(type&&g.options.ai!=='idle')this.pending=[{type:type==='shade'?'hollow':type,shade:type==='shade',x:735,seen:null,reveal:k==='ceiling'?W:510}];
  if(k==='crown'){
   this.boss=this.spawn(g,{x:840,type:'hollow',shade:true});
   this.boss.max=this.boss.hp=400;
   this.boss.spirit.spec.name='Shade of the Veil';
  }
 }
 startImps(g){
  this.impWaiting=false;
  this.imps=new ImpPair(g,this.areaInfo.floor);
  if(this.impArrival!==null){
   const right=ruinsLocal(g.p.x)>560;
   for(const [i,e] of this.imps.members.entries()){
    const x=i?926:734;
    e.x=ruinsWorld(right?W-x:x);e.face=right?1:-1;e.appeared=g.frame;
   }
   this.protected=Math.max(this.protected,g.frame+45);
  }
 }
 updateImps(g){
  if(this.impWaiting&&this.combatClear&&!g.skeletonWarriors.some(w=>w.e.hp>0)){
   if(this.impArrival===null){
    this.impArrival=g.frame+45;
    this.notice(g,'You hear two imps giggling nearby.');
   }
   if(g.frame>=this.impArrival)this.startImps(g);
  }
  this.imps?.tick();
 }
 solids(g){
  const a=this.areaInfo,y=a.floor,out=super.solids(g);
  if(this.grown&&!this.broken)out.push(moonStone(430,675,y+104,'crystal'));
  if(this.turned)out.push(moonStone(384,716,y+80,'brass'));
  if(a.key==='breach'&&this.phase)out.push(moonStone(354,779,y+57,'spectral'));
  return out;
 }
 floor(g,p,next){
  if(p!==g.p)return;
  // Grounded attacks can reset the hero to the global zero. Keep solid lanes
  // authoritative, without closing any of the actual pits.
  if(this.lift||forestGravity(this.areaInfo)){p.floorY=this.floorHeight;return;}
  super.floor(g,p,next);
 }
 travel(g,p,next){
  const to=super.travel(g,p,next);
  if(p!==g.p)return to;
  if(this.lift)return clamp(to,ruinsWorld(201),ruinsWorld(919));
  if(this.thorns&&p.y<this.floorHeight+93&&ruinsLocal(p.x)<510)return Math.min(to,ruinsWorld(470));
  return to;
 }
 flip(g){
  if(g.frame-this.flipAt<32||this.shadeHold||this.possession||this.respawn)return;
  this.inverted=!this.inverted;this.flipAt=g.frame;
  const p=g.p;
  // Reverse the actor frame about the middle of the chamber, then fall to the new lane.
  p.y=this.floorHeight+Math.max(0,2*(FLOOR-this.floorHeight)-H-147-(p.y-this.floorHeight));
  p.vy=0;p.floorY=this.floorHeight;p.leap=null;p.double=false;
  g.sound?.('ruinsGate');
 }
 invoke(g){
  const a=this.areaInfo,k=a.key;
  if(this.respawn||!g.p.hp||this.done)return false;
  if(k==='return'||k==='crown'){this.flip(g);return true;}
  if(this.lift&&this.locked){
   this.locked=false;this.notice(g,'Root seal broken');return true;
  }
  if(!a.gem||g.currentGem()!==a.gem)return false;
  if(a.group===2&&!this.broken){this.grown=true;this.notice(g,'Crystal foothold raised');}
  else if(a.group===6){this.thorns=false;this.burst=this.time;this.notice(g,'Briars burned away');}
  else if(a.group===8){this.turned=true;this.notice(g,'The rings align. The hidden path opens.');}
  else return false;
  this.lastAction=g.frame;g.sound?.('ruinsGate');return true;
 }
 get combatClear(){return this.pending.every(q=>q.fired)&&!this.spirits.some(e=>e.hp>0);}
 next(g){
  this.cleared.add(this.area);this.enter(g,this.area+1);
 }
 resolveForestExit(g,x,exit){
  if(this.impWaiting||this.imps?.hp)return;
  const k=this.areaInfo.key;
  if(k==='crown'){
   if(!this.done&&this.boss.hp<=0){
    this.done=true;this.cleared.add(this.area);this.pulse=null;this.notice(g,'The veil closes. Enchanted Forest cleared.');
   }
   return;
  }
  if(this.lift||x<1052||this.hang||g.p.y<exit-28)return;
  if(k==='ceiling'&&!this.combatClear){this.notice(g,'Defeat the inverted spirit');return;}
  if(k==='return'&&this.inverted){this.notice(g,'R2 / E   ·   Return to the ground');return;}
  if(k==='stars'&&!this.turned){this.notice(g,'Align the rings with Magnetic R2 / E');return;}
  this.next(g);
 }
 liftTick(g){
  if(!this.locked)this.clock++;
  const t=this.clock;
  if(t===60&&!this.wave){
   this.wave=1;
   if(g.options.ai!=='idle'){
    const e=this.spawn(g,{x:this.areaInfo.part===1?790:310,y:380,type:this.areaInfo.part===1?'hollow':'storm'});
    e.spirit.home=this.floorHeight+35;
    this.drop=e;this.dropAt=g.frame;
    this.notice(g,'Ambush from above');
   }
  }
  if(this.drop){
   const age=g.frame-this.dropAt;
   this.drop.y=this.drop.spirit.home+350*(1-clamp(age/48,0,1)**2);
   if(age>=48)this.drop=null;
  }
  for(const e of this.spirits)e.x=clamp(e.x,ruinsWorld(215),ruinsWorld(905));
  if(t===214&&!this.released&&this.areaInfo.part===2){
   this.released=true;this.locked=true;this.notice(g,'Vines caught the lift   ·   R2 / E to break free');
  }
  if(t>=365&&this.combatClear&&!this.locked)this.next(g);
 }
 tick(g,update){
  const a=this.areaInfo,k=a.key,p=g.p;
  this.phase=(g.frame-this.started)%320<225;
  super.tick(g,update);
  if(this.areaInfo!==a||this.done||this.respawn||!p.hp)return;
  this.updateImps(g);
  if(!g.options.impReview||this.area!==3)collectForestItems(g,this);
  const x=ruinsLocal(p.x),t=this.time,y=a.floor;
  if(this.lift||forestGravity(a)){
   if(this.lift)p.x=clamp(p.x,ruinsWorld(201),ruinsWorld(919));
   p.floorY=y;
   if(p.y<y){p.y=y;p.vy=0;}
  }
  if(this.lift){this.liftTick(g);return;}
  if(k==='rope'||k==='crossing'){
   const s=this.stone[0],dy=Math.sin(t*.05)*6-this.sway;
   this.sway+=dy;
   for(const point of s.profile)point[1]+=dy;
   if(onFloor(p)&&p.vy<=0)p.floorY=p.y=this.ledgeTop(s,x);
  }
  if(forestGravity(a)&&p.y>FLOOR-(H-(FLOOR-y)+157)){
   p.y=FLOOR-(H-(FLOOR-y)+157);p.vy=Math.min(p.vy,0);
  }
  if(k==='shore'&&g.input.y>.5&&x>300){this.next(g);return;}
  // The path is one-way. After an escape, the next checkpoint has a rest light.
  // The checkpoint snapshot retains the debt until the item is actually received.
  if(this.restLight&&Math.abs(x-78)<94&&p.pouch.returnAtRest){
   const id=p.pouch.returnAtRest;
   if(putInPouch(p.pouch,id))pouchNotice(g,'Restored · '+impLootName(id));
   else{
    this.pickups.push({x:155,id,loose:true});
    pouchNotice(g,'Pouch full · '+impLootName(id)+' by the light');
   }
   delete p.pouch.returnAtRest;
  }
  if(this.imps?.leaveSpringFirst&&Math.abs(x-560)>=190)this.imps.leaveSpringFirst=false;
  if(!this.imps?.hp&&!this.imps?.leaveSpringFirst&&a.group===1&&Math.abs(x-560)<190&&p.pouch.returnAtRest){
   const id=p.pouch.returnAtRest;
   if(putInPouch(p.pouch,id)){
    delete p.pouch.returnAtRest;pouchNotice(g,'Restored · '+impLootName(id));
   }else pouchNotice(g,'Make space for '+impLootName(id));
  }
  if(!this.imps?.hp&&a.group===1&&Math.abs(x-560)<190&&t%20===0&&p.hp<p.max){
   healReina(p,3);g.sound?.('ruinsGrip');
  }
  if(a.group===0&&x>176&&x<325&&p.vy<=0&&p.y<=y+52&&t-this.sprung>35){
   p.vy=720;p.y=y+52;p.floorY=y+49;p.double=false;p.jumpStart=g.frame;this.sprung=t;
   this.notice(g,'Spore spring');g.sound?.('ruinsGrip');
  }
  if(a.group===2&&!this.broken&&p.move&&Math.abs(x-550)<172&&(550-x)*p.face>=-25){
   this.broken=true;this.burst=t;
   for(const e of this.spirits)if(Math.abs(ruinsLocal(e.x)-550)<365)spiritDamage(g,e,75,300,1,'Crystal burst',0,'normal',{});
   this.notice(g,'Shards burst outward');
  }
  if(this.thorns&&Math.abs(x-533)<86&&p.y<y+88){
   if(p.move&&g.currentGem()==='fire'){this.thorns=false;this.burst=t;}
   else if(t-this.thornHit>90){this.thornHit=t;g.applyDamage('hero',6,150,-1,'Briars',0,'normal',0,{});}
  }
  if((k==='potion'||k==='library')&&!this.book&&x>320){
   this.book=true;
   if(k==='potion')healReina(p,20);
   this.notice(g,k==='potion'?'The last brew restores 20 HP':'“We turned the stars. The roots opened below us.”');
  }
  if(a.group===8&&this.turned&&t%210===125)this.notice(g,'“The first tear opened beneath the oldest tree.”');
  if(k==='crown'){
   const cycle=this.boss.hp<200?155:220;
   if(!this.pulse&&t>75&&t>=this.nextPulse){
    this.pulse={at:t,top:this.inverted};this.nextPulse=t+cycle;
   }
   if(this.pulse&&t-this.pulse.at>=80){
    if(this.inverted===this.pulse.top)g.applyDamage('hero',16,210,-1,'Veil rupture',0,'normal',0,{unblockable:true});
    this.pulse=null;
   }
  }
 }
}

class ForestDive extends MoonveilDive{
 constructor(g,r){
  super(g,r);
  if(g.options.ai!=='idle')this.enemies.push({x:1010,y:350,hp:32,phase:0,stun:0});
 }
 exit(){} // The only outlet is the submerged cleft behind the falls.
 onDefeat(){this.g.underwaterTest=null;this.g.p.hp=this.g.p.max;this.owner.enter(this.g,this.owner.area);}
 updateEnemies(){
  for(const e of this.enemies){
   if(e.hp<=0||this.updateWaterKnock(e)||e.stun>this.frame)continue;
   const dx=this.x-e.x,dy=this.y-e.y,d=Math.hypot(dx,dy)||1;
   if(!e.phase&&d<340){e.phase=1;this.g.sound?.('spiritWhisper');}
   if(!e.phase)continue;
   e.phase++;
   if(e.phase===42){e.dx=dx/d;e.dy=dy/d;}
   if(e.phase>=42&&e.phase<96){
    e.x=clamp(e.x+7*e.dx,65,1950);e.y=clamp(e.y+7*e.dy,110,520);
    if(d<62){this.takeHit(e,12);e.phase=96;}
   }
   if(e.phase>200)e.phase=0;
  }
 }
 tick(){
  UnderwaterPool.prototype.tick.call(this);
  const g=this.g;if(g.underwaterTest!==this)return;
  this.y=Math.max(this.y,105);this.cameraX=clamp(this.x-460,0,MOON_DIVE_SPAN-W);
  if(this.x>1820&&this.y>290&&this.y<495){g.underwaterTest=null;this.owner.next(g);}
 }
 paintLakeBackground(c){
  const t=this.frame,cam=this.cameraX;
  c.save();c.translate(-cam,0);
  if(forestArt.drowned)c.drawImage(forestArt.drowned,cam*.45,-100,1630,860);
  forestRain(c,t,2040,-1,'#9bdbeb88');
  for(let i=0;i<5;i++)forestGhost(c,280+i*340,260+130*Math.sin(i*11),t+i*54,156);
  // The drowned watcher turns its pupils toward movement, then dissolves.
  const a=Math.max(0,Math.sin(t*.019-.55));
  c.save();c.globalAlpha=a*.68;c.translate(1077+cam*.45,94);
  moonGlow(c,0,0,157,'4,12,22',1);
  for(const s of [-1,1]){
   c.save();c.translate(46*s,0);c.rotate(-s*.29);c.scale(1,Math.min(1,Math.abs(t%102-47)*.14)+.01);
   moonGlow(c,0,0,36,'69,244,224',.72);
   c.fillStyle='#92eddb';c.beginPath();c.ellipse(0,0,25,9,0,0,7);c.fill();
   c.fillStyle='#06151c';c.beginPath();c.ellipse(clamp((this.x-1077-cam*.45)/20,-14,14),2,5,9,0,0,7);c.fill();c.restore();
  }
  c.restore();
  for(const e of this.enemies)if(e.hp>0){
   const ready=e.phase>0&&e.phase<42;
   moonGlow(c,e.x,e.y,ready?105:50,'255,119,22',ready?.93:.36);
   forestGhost(c,e.x,e.y,t,196,ready?1:.85);
  }
  for(let i=0;i<6;i++)moonGlow(c,1600+i*60,413+16*Math.sin(i+t*.06),20,'136,255,229',.82);
  c.restore();
 }
 paintLakeHUD(c){forestHUD(c,this.g,this);}
}
function forestGhost(c,x,y,t,h,alpha=Math.max(0,Math.sin(t*.023))*.47){
 const img=art.moonveil?.spiritIdle_hollow?.image;if(!img||!alpha)return;
 const f=Math.floor(t/7)%12;
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen';
 c.drawImage(img,f%6*256,Math.floor(f/6)*256,256,256,x-h/2,y-h/2+10*Math.sin(t*.05),h,h);c.restore();
}
function forestRain(c,t,w,speed,col){
 c.fillStyle=col;
 for(let i=0;i<85;i++){
  const x=moonRand(i+17)*w+15*Math.cos(i+t*.025),y=(moonRand(i)*H+t*speed*(.6+moonRand(i+90))+630000)%H;
  c.fillRect(x,y,1.5,Math.max(2,Math.abs(speed)*1.8));
 }
}
function forestProp(c,key,x,y,w,h){
 const rect={deck:[5,212,755,140],cap:[780,95,750,325],ice:[70,495,550,510],rock:[680,620,850,310]}[key];
 if(forestArt.props)c.drawImage(forestArt.props,...rect,x,y,w,h);
}
function forestLine(c,pts,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();
 for(const p of pts)c.lineTo(...p);c.stroke();
}
function forestMist(c,t,y,col){
 for(let i=0;i<10;i++){
  c.save();c.translate(((i*173+t*.36)%1500)-180,y+24*Math.sin(i+t*.02));c.scale(5,1);
  moonGlow(c,0,0,78,col,.17);c.restore();
 }
}
function forestBackdrop(c,g){
 const r=g.ruins,a=r.areaInfo,k=a.key,t=r.time,x=ruinsLocal(g.p.x);
 const [name,i,y]=FOREST_PLATES[k],img=forestArt[name],dx=(x-560)/560;
 c.save();c.fillStyle='#090d19';c.fillRect(0,0,W,H);
 if(img){
  c.save();
  if(['spring','springwater','shards','square','crypt','briar','crossing','library','breach','return'].includes(k)){c.translate(W,0);c.scale(-1,1);}
  const zoom=r.lift?1.95:a.part>1&&a.parts>1&&k!=='crown'?1.09:1.035;
  const w=W*zoom,h=H*zoom;
  c.drawImage(img,(i%2)*836+4,Math.floor(i/2)*470+4,828,462,(W-w)/2-dx*15,r.lift?-Math.min(h-H,(r.clock+(a.part-1)*365)*.78):y*(1-zoom)+r.sway,w,h);
  c.restore();
 }
 if(['spring','high','stars','islands','breach'].includes(k)){
  // A visible chasm matches the actual edges of the supporting surfaces.
  const gap=c.createLinearGradient(0,y-28,0,H);
  gap.addColorStop(0,'#07091b00');gap.addColorStop(.27,'#060719eb');gap.addColorStop(1,'#040314');
  c.fillStyle=gap;c.fillRect(308,y-28,518,H-y+28);
  for(const u of [0,820])forestProp(c,'rock',u-19,y-16,355,158);
  forestMist(c,t,603,'104,62,172');
 }
 if(a.group===0&&t-r.sprung<68){
  const age=t-r.sprung;
  for(let j=0;j<25;j++)moonGlow(c,205+Math.sin(j*2)*age*1.9,y-54-age*(1+moonRand(j)*3),9,'84,241,255',1-age/68);
 }
 if(a.group===1){
  forestRain(c,t,W,-1.37,'#ffc165');
  moonGlow(c,560,y-70,180,'255,220,111',.27+.12*Math.sin(t*.04));
 }
 if(a.group===3||k==='ceiling'){
  const bx=k==='tunnel'?413:k==='ceiling'?618:515;
  for(let j=0;j<65;j++){
   const sy=(((k==='ceiling'?-1:1)*t*5+j*77+220000)%220),u=bx+moonRand(j+35)*129-58;
   forestLine(c,[[u,sy+164],[u-5,sy+188]],'#d8faff39',1.6);
  }
  forestMist(c,t,394,'158,209,238');
 }
 if(a.group===5||a.group===10||a.group===7)forestMist(c,t,y-66,'152,184,210');
 if(a.group===5)for(let j=0;j<4;j++){
  const age=(t+j*62)%260;
  forestGhost(c,215+208*j,y-23-age*.97,age,170,Math.sin(age*Math.PI/260)*.62);
 }
 if(a.group===2||a.group===10)forestRain(c,t,W,4,'#cabfff66');
 for(let j=0;j<3;j++)forestGhost(c,230+j*360+50*Math.cos(t*.016+j)-dx*25,y-170-j*46,t+84*j,144-j*17);
 moonWisps(c,r,t,false);
 if(r.lift){
  if(k==='roots')for(let j=0;j<6;j++)forestProp(c,'ice',j%2?919:-64,610-Math.max(0,r.clock-40)*1.7+j*136,238,237);
  forestProp(c,'deck',144,y-19,830,119);
  for(let j=0;j<7;j++)moonGlow(c,253+101*j,y+39,38,'255,173,59',.48+.24*Math.sin(j+t*.07));
  if(r.locked)for(let j=0;j<5;j++)forestLine(c,[[j%2?0:W,200+55*j],[540+50*j,y+54],[j%2?W:0,600]],'#ac62fbb5',5);
 }
 for(const s of r.solids(g)){
  const l=s.left,w=s.right-l,b=FLOOR-s.top;
  if(s.kind==='spring')forestProp(c,'cap',l-14,b-12,w+28,81);
  if(['brass','bough','spectral','crystal'].includes(s.kind)){
   c.save();if(s.kind==='spectral')c.globalAlpha=.55+.22*Math.sin(t*.083);
   forestProp(c,s.kind==='brass'?'deck':s.kind==='crystal'?'ice':'rock',l-9,b-14,w+18,119);
   if(s.kind==='spectral'||s.kind==='crystal')forestLine(c,[[l,b],[s.right,b]],'#8df5ffc9',3);
   c.restore();
  }
 }
 if(a.group===2&&!r.broken&&!r.grown)forestProp(c,'ice',487,y-136,136,143);
 if(r.thorns){
  for(let j=0;j<9;j++){
   const l=481+j*14,b=y-55-moonRand(j)*51-24*clamp(1-Math.abs(x-532)/220,0,1);
   const tip=l+13*Math.sin(j+t*.042);
   forestLine(c,[[l,y],[tip,b+34],[tip-14,b]],'#270919',9);
   forestLine(c,[[l-3,y],[tip-2,b+34],[tip-14,b]],'#e03949',2);
   forestLine(c,[[tip,b+49],[tip+14,b+31]],'#e14a5a',3);
  }
 }
 if(t-r.burst<48){
  const d=t-r.burst;
  for(let j=0;j<27;j++)moonGlow(c,536+Math.sin(j*5)*d*5,y-40-moonRand(j)*d*5,27-d*.44,a.group===6?'255,99,12':'137,246,255',1-d/48);
 }
 if(a.group===4)forestHouse(c,k,t,y,r.book);
 if(a.group===7){
  if(k==='rope'||k==='crossing'){
   const u=800-t*1.42;
   c.save();c.globalAlpha=.18;forestGhost(c,u,230,t,609,.9);c.restore();
  }
  for(let j=0;j<9;j++){
   const u=(j*129+t*1.8)%1260-50,b=146+52*Math.cos(j+t*.023),v=9*Math.sin(t*.25+j);
   forestLine(c,[[u-13,b+v],[u,b],[u+13,b+v]],'#101324',3);
  }
 }
 if(a.group===8){
  c.save();c.translate(585,234);c.rotate(t*.004+(r.turned?Math.min(2.2,(g.frame-r.lastAction)*.048):0));
  const stars=Array.from({length:8},(_,n)=>[Math.cos(n*2.4)*142,Math.sin(n*2.4)*102]);
  forestLine(c,stars,r.turned?'#8cebfaaa':'#d9aa6977',1.5);
  for(const [u,v] of stars)moonGlow(c,u,v,14,'255,220,127',1);
  c.restore();
 }
 if(a.group===9)forestRain(c,t,W,-4,'#e7cbff88');
 if(forestGravity(a)){
  for(const lane of [y,H-y]){
   forestLine(c,[[0,lane],[W,lane]],'#b780fbb5',3);
   forestMist(c,t,lane,'163,94,244');
  }
  if(r.pulse){
   const b=r.pulse.top?H-y:y;
   for(let j=0;j<16;j++)moonGlow(c,j*75,b,65+t-r.pulse.at,'255,32,77',.72);
  }
 }
 if(a.group===12)for(const u of [155,933]){
  for(let j=0;j<12;j++)moonGlow(c,u+9*Math.sin(j+t*.09),y-52-(j*7+t*1.3)%88,21,'42,158,255',.52);
 }
 for(const q of r.pending)if(q.seen!==null&&g.frame-q.seen<100){
  const age=g.frame-q.seen;c.save();c.globalAlpha=Math.sin(age*.0314);
  const jag=Array.from({length:17},(_,j)=>[q.x+19*Math.sin(j*2+t*.08),y-j*17]);
  moonGlow(c,q.x,y-128,147,'141,33,255',.86);
  forestLine(c,jag,'#a355ff',14);forestLine(c,jag,'#fff2ff',3);c.restore();
 }
 c.restore();
}
function forestHouse(c,k,t,y,used){
 if(k!=='potion'&&k!=='library')return;
 c.save();c.translate(810+60*Math.sin(t*.026),y-208+19*Math.cos(t*.04));c.rotate(.42+.13*Math.sin(t*.046));
 forestLine(c,[[-65,0],[92,0]],'#99663c',5);
 for(let j=-9;j<=9;j++)forestLine(c,[[-52,0],[-113+6*Math.cos(j),j*1.9]],'#ae804f',2);
 c.restore();
 for(let j=0;j<3;j++){
  c.save();c.translate(260+j*166,y-160+29*Math.sin(j*4+t*.04));c.rotate(.22*Math.sin(j+t*.04));
  if(k==='library'){
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate(-.25+.2*Math.sin(t*.075+j));
    round(c,0,-11,36,26,2,'#742b31');round(c,1,-14,33,24,2,'#d2b98b');
    for(let b=0;b<4;b++)c.fillStyle='#624531',c.fillRect(5,b*4-10,19,1);
    c.restore();
   }
  }else if(!used||j!==0){
   const shade=['132,255,146','244,121,227','167,125,255'][j];
   moonGlow(c,0,0,45,shade,.7);round(c,-6,-22,12,18,2,'#c7b691');
   round(c,-13,-9,26,25,9,'rgb('+shade+')');round(c,-9,-6,4,11,2,'#fff9');
  }
  c.restore();
 }
}
function forestFront(c,g){
 if(g.options.impReview&&g.ruins.area===3)return;
 if(g.ruins.restLight){
  const y=FLOOR-g.ruins.areaInfo.floor;
  moonGlow(c,78,y-93,68,'255,208,99',.65);
  forestLine(c,[[78,y],[78,y-74]],'#664533',6);
  round(c,67,y-109,22,34,6,'#a96c38');
  round(c,71,y-105,14,26,4,'#fff7c3');
  text(c,'✦',78,y-118+4*Math.sin(g.frame*.09),21,'#ffe78a','center',true);
 }
 for(const {x,id,taken,loose} of g.ruins.pickups)if(!taken)
  paintPouchDrop(c,x,FLOOR-g.ruins.areaInfo.floor-32+4*Math.sin(g.frame*.08+x),id,loose);
 const r=g.ruins,t=r.time,a=r.areaInfo;
 c.save();
 if(a.group<9||a.group===10){
  for(let j=0;j<18;j++){
   const u=(j*177+t*.57+1500-ruinsLocal(g.p.x)*.12+33*Math.sin(t*.016+j))%1250-66;
   const b=(j*143+(a.group===1?-1:1)*(t%6300)*.7+6300)%630;
   c.fillStyle=['#df87e9aa','#ffd75ebd','#87d8ffa0','#55e6ec7c','#c3a28599','#9bd7a68c','#f85056bb'][a.group]??'#beddd37f';
   c.beginPath();c.ellipse(u,b,5,1.7,t*.05+j,0,7);c.fill();
  }
 }
 c.restore();
}
function forestHUD(c,g,dive=null){
 const r=g.ruins,a=r.areaInfo,k=a.key,p=g.p,{hp,special,form}=moonHUDState(g,dive);
 round(c,20,16,240,64,8,'#090e1ed9');
 text(c,'REINA    ·    '+(GEM[form].name??form),34,37,14,'#ebe5ff','left',true);
 bar(c,34,45,210,hp,'#99dfbe');bleedBarEdge(c,p,34,45,210);bar(c,34,62,210,special,'#9faaff');
 round(c,753,16,348,64,8,'#090e1ed9');
 text(c,'ENCHANTED FOREST   /   '+(a.group+1)+' OF 13     ·     '+a.part+' / '+a.parts,927,37,12,'#c8baee','center',true);
 text(c,dive?'Moonfall Lake · Drowned Village':a.name,927,64,19,'#f5eeff','center',true);
 let hint=r.imps?.hp?'Dodge the stomps   ·   Jump the slide   ·   Move clear of bombs':a.hint;
 if(r.impWaiting)hint='Clear the patrol   ·   Listen for giggling';
 if(dive)hint='Swim right behind the waterfall. Amber light warns of an attack.';
 if(r.hang)hint='Up or jump   ·   Pull yourself onto the ledge';
 if(k==='tunnel')hint='Beyond the falls   ·   Follow the path to the village.';
 if(k==='ceiling')hint=r.combatClear?'The way is clear.':'Fight upside down to escape the gravity tear.';
 if(k==='return')hint=r.inverted?'R2 / E   ·   Reverse gravity':'Continue right to the Veilwound.';
 if(r.lift)bar(c,416,42,290,Math.min(1,r.clock/365),'#f6ce83');
 if(r.boss){
  text(c,'SHADE OF THE VEIL',560,37,15,'#ffdcf3','center',true);
  bar(c,401,47,318,r.boss.hp/r.boss.max,'#e67bab');
  hint=r.done?'Enchanted Forest cleared':r.pulse&&r.pulse.top===r.inverted?'Rupture incoming!   R2 / E to switch lanes':'R2 / E   ·   Switch between floor and ceiling';
 }
 if(r.flash?.until>g.frame&&!dive&&!r.boss&&!r.hang)hint=r.flash.text;
 round(c,181,578,758,34,7,'#090e1edb');text(c,hint,560,600,15,'#ede9fc','center',true);
 shadeHUD(c,g);
}
