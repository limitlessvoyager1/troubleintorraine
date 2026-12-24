// Heights are floor-relative. All area geometry uses local x, actors use world x.
const stepShelf=(left,right,top,kind='shelf')=>ruinsStone(left,right,top,kind,top-22);
const stepSpawns=(...points)=>points.map(([kind,x,y=0])=>({kind,x,y,active:kind==='steppe-runner'||kind==='stone-drake'||kind==='gilded-wyvern'||kind==='emreldon'}));
// Keep checkpoint IDs, art filenames and encounter references stable. The HUD
// and checkpoint menu follow the travel order, including the new crossings.
const SKYSCALE_ROUTE=[0,7,1,8,2,9,3,10,4,11,5,12,13,6];
const SKYSCALE_AREAS=[
 {name:'Windswept Steppe',time:'Sunset',hint:'Take the Storm Stone with ↑. Press R2 or E during a gust to turn the wind.',
  ground:[[0,0],[142,0],[344,19],[552,19],[737,-34],[891,-34],[1145,20],[1388,20],[1584,0],[1792,0]],
  gems:[[134,'storm'],[352,'fire']],grass:[[210,438],[556,710],[902,1270],[1394,1640]],wind:.62,
  spawns:stepSpawns(['drakeling',390],['drakeling',463],['drakeling',541],['steppe-runner',880],['emreldon',1410])},
 {name:'Cloudshadow Flats',time:'Sunset',hint:'Watch the moving shadows. The three boulders provide cover.',
  rocks:[232,819,1485],shelves:[stepShelf(1015,1215,102)],wind:1,gems:[[116,'storm'],[378,'earth']],
  grass:[[285,495],[582,744],[914,1130],[1280,1420],[1520,1690]],spawns:stepSpawns(['gilded-wyvern',390,245],['gilded-wyvern',850,295],['drakeling',523],['drakeling',970])},
 {name:'Steaming Fields',time:'Night',hint:'Stand on a bubbling vent to ride it. Ice attacks harden the mud.',
  ground:[[0,0],[180,0],[215,-12],[330,-12],[382,8],[546,8],[618,-16],[724,-16],[842,22],[972,22],[1078,-15],[1212,-15],[1290,5],[1524,5],[1640,0],[1792,0]],
  gems:[[103,'ice'],[165,'storm']],pits:[[215,330],[618,724],[1078,1212]],jets:[431,1372],wind:1,
  shelves:[stepShelf(386,566,186),stepShelf(1315,1510,193)],
  spawns:stepSpawns(['fumarole-salamander',272],['fumarole-salamander',682],['gilded-wyvern',729,241],['emreldon',1540])},
 {name:'Bone Hollow',time:'Night',hint:'Cracked ribs crumble underfoot. Look for a healing herb inside the skull.',
  shelves:[stepShelf(165,339,94,'rib'),stepShelf(356,499,160,'cracked'),stepShelf(515,697,160,'spine'),stepShelf(710,894,189,'spine'),stepShelf(908,1050,155,'cracked'),stepShelf(1076,1240,88,'rib')],
  spawns:stepSpawns(['emreldon',300,94],['twin-headed-drake',741]),wind:.72,gems:[[115,'storm']]},
 {name:'Nesting Crags',time:'Pre-dawn',hint:'Climb the pillars to the high trail. Break glowing eggs for hidden pickups.',
  shelves:[stepShelf(200,372,62,'pillar'),stepShelf(419,598,124,'pillar'),stepShelf(648,846,186,'pillar'),stepShelf(895,1070,204,'pillar'),
   stepShelf(1116,1294,156,'pillar'),stepShelf(1340,1524,182,'pillar'),stepShelf(1572,1792,204,'pillar'),
   stepShelf(1056,1126,62,'spur'),stepShelf(1060,1126,121,'spur'),stepShelf(1274,1354,60,'spur'),
   stepShelf(1280,1354,121,'spur'),stepShelf(1500,1585,63,'spur'),stepShelf(1512,1585,127,'spur'),
   stepShelf(352,423,60,'spur'),stepShelf(573,652,59,'spur'),stepShelf(582,656,122,'spur'),
   stepShelf(821,906,65,'spur'),stepShelf(837,912,134,'spur')],
  eggs:[[297,62],[505,124],[740,186],[1215,156],[1460,182]],gems:[[107,'earth'],[163,'storm']],wind:1.1,
  spawns:stepSpawns(['stone-drake',946,0],['gilded-wyvern',650,346],['drakeling',301,62],['drakeling',510,124])},
 {name:'Ashrise Ridge',time:'Pre-dawn',hint:'Watch for glowing cracks. Fire form halves vent damage and resists grass fires.',
  ground:[[0,0],[188,0],[318,41],[478,41],[605,86],[1370,86],[1430,131],[1792,131]],
  vents:[351,683,1045,1300,1580],grass:[[160,396],[480,659],[756,932]],wind:1,gems:[[100,'fire'],[453,'ice'],[786,'storm']],
  spawns:stepSpawns(['steppe-runner',252],['stone-drake',605,86],['steppe-runner',858],['cloud-serpent',745,345],['emreldon',1496])},
 {name:'The Roost',time:'Sunrise',hint:'Cross the mesa to reach the Volcano. Strike the low outcrops to break them.',
  width:3584,rocks:[470,1710,2890],wind:0,spawns:stepSpawns(['roost-boss',2640,260])},
 {name:'Sunwind Terraces',time:'Sunset',width:2064,wind:.8,scene:'terraces',horizon:.762,
  hint:'Follow the terraces up to the herb. Earth armor keeps you steady in a gust.',
  gems:[[114,'earth'],[320,'storm']],grass:[[205,457],[765,927],[1230,1540],[1700,1920]],
  ground:[[0,0],[390,0],[540,34],[775,34],[910,68],[1150,68],[1420,15],[1690,15],[1840,0],[2064,0]],
  shelves:[stepShelf(1000,1200,137),stepShelf(1265,1470,199),stepShelf(1540,1710,111)],herbs:[[1400,199]]},
 {name:'Saltglass Basin',time:'Twilight',width:2176,wind:1,scene:'salt',horizon:.789,
  hint:'Freeze the mud between the salt banks or leap across the shelves.',
  gems:[[115,'ice'],[279,'storm']],pits:[[389,557],[899,1070],[1508,1728]],
  shelves:[stepShelf(610,828,70),stepShelf(884,1078,138),stepShelf(1140,1334,81)],herbs:[[968,138]]},
 {name:'Starwell Pools',time:'Night',width:2192,wind:.4,scene:'pools',horizon:.763,
  hint:'Ride the three geysers to reach the herbs above the pools.',
  gems:[[146,'storm'],[246,'ice']],jets:[473,1072,1795],mist:[375,812,1490,1920],
  shelves:[stepShelf(413,640,185),stepShelf(1004,1220,198),stepShelf(1698,1925,178)],
  herbs:[[592,185],[1148,198],[1873,178]]},
 {name:'Echo Vault',time:'Night',width:2048,wind:0,scene:'vault',horizon:.75,
  hint:'Jump the gaps or cross the fractured stone before it gives way.',
  gaps:[[478,564],[1306,1470]],
  gems:[[137,'earth']],shelves:[stepShelf(260,460,65),stepShelf(516,672,128,'fragile'),
   stepShelf(741,937,186,'fragile'),stepShelf(996,1212,210),stepShelf(1282,1446,145,'fragile'),
   stepShelf(1526,1730,76)],herbs:[[1100,210]]},
 {name:'Cloudbreak Falls',time:'Pre-dawn',width:2384,wind:1.18,scene:'falls',horizon:.78,
  hint:'Time your double jump with the wind or take the mossy ledges.',
  gaps:[[604,744],[1448,1676]],
  gems:[[126,'storm'],[310,'earth']],grass:[[384,504],[1100,1340],[1810,2114]],
  shelves:[stepShelf(390,576,64),stepShelf(633,824,128),stepShelf(874,1080,187),
   stepShelf(1160,1346,145),stepShelf(1426,1660,209),stepShelf(1734,1925,136),stepShelf(2005,2160,69)],
  herbs:[[985,187],[1554,209]]},
 {name:'Obsidian Needles',time:'Pre-dawn',width:2320,wind:.7,scene:'glass',horizon:.776,
  hint:'Jump the chasms between flares. Fire form halves vent damage.',
  gaps:[[588,710],[1296,1498]],
  gems:[[150,'fire'],[317,'ice']],vents:[433,887,1158,1650,1960],
  ground:[[0,0],[250,0],[456,36],[602,36],[818,0],[980,0],[1152,42],[1284,42],[1500,78],[1675,78],[1920,24],[2055,24],[2210,0],[2320,0]],
  shelves:[stepShelf(718,930,100),stepShelf(990,1178,164),stepShelf(1250,1430,198)],herbs:[[1350,198]]},
 {name:'Ember Viaduct',time:'Dawn',width:2192,wind:.55,scene:'bridge',horizon:.776,
  hint:'Use the arches or save a running double jump for the broken span.',
  gaps:[[392,500],[1214,1480]],
  gems:[[145,'fire'],[296,'storm']],vents:[640,848,1060,1660,1940],
  shelves:[stepShelf(340,508,64),stepShelf(559,726,121,'fragile'),stepShelf(776,968,168),
   stepShelf(1022,1202,168,'fragile'),stepShelf(1260,1462,168),stepShelf(1510,1728,120,'fragile'),
   stepShelf(1800,1952,62)],herbs:[[1363,168]]}
].map((a,i)=>{
 // Preserve the original climb east of a new flat nesting ground.
 if(i===4){
  const dx=1040;
  a.width=1792+dx;
  for(const s of a.shelves){s.left+=dx;s.right+=dx}
  for(const egg of a.eggs)egg[0]+=dx;
  for(const s of a.spawns)if(s.kind!=='stone-drake')s.x+=dx;
  a.gems.push([222,'ice']);
 }
 const width=a.width||1792,gaps=a.gaps||[],stone=[];
 let left=0;
 for(const [lip,far] of gaps){
  stone.push(ruinsStone(left,lip,0,'plateau'));left=far;
 }
 stone.push(ruinsStone(left,width,0,'plateau'),...a.shelves||[]);
 return {spawns:[],...a,screen:SKYSCALE_ROUTE.indexOf(i)+1,width,gaps,stone};
});
const SKYSCALE_ART=Object.fromEntries([...SKYSCALE_AREAS.map((_,i)=>i),'props','ledges','chasms'].map(key=>
 [key,{src:'assets/skyscale/'+(typeof key==='number'?key+1:key)+'.webp'}]));
const STEPPE=Object.freeze({gust:90,warning:45,speed:1.5,galeWidth:520,galeHeight:140,freeze:300,crumble:45,
 fallDepth:322,protection:120});
class SkyscaleRun extends RuinsRun {
 get skyscale(){return true}
 get areas(){return SKYSCALE_AREAS}
 get scroll(){return W+this.camera}
 get roost(){return this.area===6}
 enter(g,index){
  super.enter(g,index,71);
  this.pitShieldUntil=0;
  const a=this.areaInfo;
  // Introduce the first gust within walking distance of the entrance stone.
  this.started=g.frame;this.gustAt=g.frame+123;this.windDir=1;this.used=false;this.gale=null;
  this.fire=[];this.rocks=(a.rocks||[]).map(x=>({x,broken:null}));
  this.eggs=(a.eggs||[]).map(([x,y],i)=>({x,y,loot:i!==1,broken:null}));
  this.pits=(a.pits||[]).map(([left,right])=>({left,right,frozen:0}));
  this.jets=(a.jets||[]).map((x,i)=>({x,at:g.frame+72+155*i,cycle:0,hit:new Set()}));
  this.bones=new Map();this.burnTicks=0;this.vents=new Set();this.shadows=[];this.events=[];
  const mist=a.mist||([2,3].includes(index)?[242,476,701,935,1182,1448,1610]:[]);
  this.steam=mist.map(x=>({x,clear:0}));
  const herbs=a.herbs||(index===3?[[1515,0]]:index===2?[[510,186],[1451,193]]:[]);
  this.pickups=herbs.map(([x,y])=>({x,y}));
  for(const [l,h] of a.grass||[])for(let x=l;x<h;x+=40)this.fire.push({x,patch:l,state:'dry'});
  if(index===5)this.ignite(320,g.frame);
  this.up=false;this.activeFight=false;
  const runners=a.spawns.filter(s=>s.active&&s.kind==='steppe-runner').map(s=>ruinsWorld(s.x));
  this.pack=runners.length?new RunnerPack(g,runners,this):null;
  this.drake=this.waitDrake=this.drakeAt=null;
  const marker=a.spawns.find(s=>s.active&&s.kind==='stone-drake');
  if(marker&&index===4)this.drake=new StoneDrake(g,this,marker.x,48,1170);
  if(marker&&index===5)this.waitDrake=[marker.x,605,1370];
  this.wyvern=null;
  this.wyvernQueue=a.spawns.filter(s=>s.active&&s.kind==='gilded-wyvern');
  if(this.wyvernQueue.length){
   this.activeFight=true;
   if(this.drake)void loadGildedWyvernArt();
   else this.nextWyvern(g);
  }
  this.emreldon=null;
  this.waitEmreldon=a.spawns.find(s=>s.active&&s.kind==='emreldon');
  if(this.waitEmreldon){
   void loadEmreldonArt(g.currentGem());
   this.checkEmreldon(g,false);
  }
  g.options.skyscaleArea=index;
 }
 // Preserve each existing fight, including the full defeat animation.
 // Later markers activate as Reina approaches, never on top of a pack.
 checkEmreldon(g,arriving){
  const point=this.waitEmreldon;
  if(!point||this.pack?.actors.length||this.waitDrake||this.drake&&!this.drake.done||
     this.wyvernQueue.length||this.wyvern&&!this.wyvern.done)return;
  if(ruinsLocal(g.p.x)<point.x-EMRELDON.trigger||point.x>this.camera+W-EMRELDON.margin)return;
  this.emreldon=new Emreldon(g,this,point,arriving);
  this.waitEmreldon=null;
  this.activeFight=true;
 }
 nextWyvern(g){
  this.wyvern=new GildedWyvern(g,this,this.wyvernQueue.shift());
 }
 ground(x){
  const pts=this.areaInfo.ground;if(!pts)return 0;
  for(let i=1;i<pts.length;i++){
   const [a,y]=pts[i-1],[b,z]=pts[i];
   if(x<=b)return y+(z-y)*clamp((x-a)/(b-a),0,1);
  }
  return pts.at(-1)[1];
 }
 ledgeTop(s,x){return s.kind==='plateau'?this.ground(x):s.top}
 gapAt(x){return this.areaInfo.gaps.find(([l,r])=>x>l&&x<r)}
 pitProtected(frame){return this.respawn?.kind==='pit'||frame<this.pitShieldUntil}
 solids(g){return this.areaInfo.stone.filter(s=>!(this.bones.get(s)+STEPPE.crumble<=g.frame))}
 floor(g,p){
  if(p!==g.p)return;
  const x=ruinsLocal(p.x);
  p.floorY=-STEPPE.fallDepth-60;
  for(const s of this.solids(g)){
   if(x<s.left||x>s.right)continue;
   if(s.kind==='plateau'||s.top<=p.y+.6)p.floorY=Math.max(p.floorY,this.ledgeTop(s,x));
  }
 }
 rememberLedge(g){
  const p=g.p,x=ruinsLocal(p.x);
  if(!onFloor(p)||p.vy||this.hang||p.hp<=0)return;
  for(const s of this.areaInfo.stone){
   if(s.kind==='fragile'||s.kind==='cracked'||x<s.left||x>s.right||Math.abs(this.ledgeTop(s,x)-p.y)>1)continue;
   const inset=Math.min(RUINS.setback,(s.right-s.left)/2),at=clamp(x,s.left+inset,s.right-inset);
   if(s.kind==='plateau'&&(this.areaInfo.vents?.some(u=>Math.abs(u-at)<46)||
     this.fire.some(q=>q.state==='burning'&&Math.abs(at-q.x)<32)))return;
   this.safe={x:ruinsWorld(at),y:this.ledgeTop(s,at)};
   return;
  }
 }
 recoverPit(g){
  const fall=this.respawn,target=fall.to;
  const camera=clamp(ruinsLocal(target.x)-W/2+86*g.p.face,0,this.areaInfo.width-W);
  fall.camera??=this.camera;
  const u=clamp((g.frame-fall.start)/(RUINS.fade+RUINS.drop),0,1);
  this.recover(g);
  this.camera=fall.camera+(camera-fall.camera)*u*u*(3-2*u);
  if(this.respawn)return;
  this.safe=target;
  this.protected=this.pitShieldUntil=g.frame+STEPPE.protection;
  // A crosswind must not push an idle player straight back off the ledge.
  this.gustAt=Math.max(this.gustAt,this.protected+STEPPE.warning);
  this.used=false;
 }
 travel(g,a,next){
  if(a!==g.p)return next;
  if(this.hang)return a.x;
  const x=ruinsLocal(a.x);let to=clamp(ruinsLocal(next),26,this.areaInfo.width-26);
  if(this.area===4)for(const s of this.areaInfo.shelves){
   if(s.kind==='pillar'&&a.y<s.top-1&&x<s.left&&to>=s.left)to=s.left-.5;
  }
  // No snapping up through the opposite wall when crossing below the lip.
  const gap=this.gapAt(x);
  if(gap){
   if(to>=gap[1]&&a.y<this.ground(gap[1])-.6)to=gap[1]-.5;
   if(to<=gap[0]&&a.y<this.ground(gap[0])-.6)to=gap[0]+.5;
  }else if(onFloor(a)&&a.vy<=0&&Math.abs(a.y-this.ground(x))<1&&!this.gapAt(to)){
   a.y=a.floorY=this.ground(to);
  }
  return ruinsWorld(to);
 }
 inMud(g){
  const p=g.p,x=ruinsLocal(p.x);
  return onFloor(p)&&p.y<=this.ground(x)+1&&this.pits.some(q=>q.frozen<=g.frame&&x>=q.left&&x<=q.right);
 }
 wind(g){return this.areaInfo.wind&&g.frame>=this.gustAt&&g.frame<this.gustAt+STEPPE.gust?this.windDir:0}
 gust(g){
  if(!this.areaInfo.wind)return;
  if(g.frame>=this.gustAt+STEPPE.gust){
   this.gustAt+=360+Math.floor(Math.random()*181);this.used=false;
   this.windDir=this.area<2||Math.random()<.5?1:-1;
  }
  const dir=this.wind(g);if(!dir)return;
  const p=g.p,strength=(this.area===4||this.areaInfo.scene==='falls')&&p.y>120?1.65:this.areaInfo.wind;
  if(g.currentGem()!=='earth'&&!this.hang)p.x=this.travel(g,p,p.x+dir*STEPPE.speed*strength*(onFloor(p)?1:1.5));
  for(const e of g.enemies())if(e.flyer||e.kind==='drakeling'||e.kind==='hatchling')
   e.x=clamp(e.x+dir*strength*(e.flyer?.8:1.5),W+26,W+this.areaInfo.width-26);
 }
 galeTurn(g){
  const p=g.p;
  if(!this.wind(g)||this.used||g.currentGem()!=='storm'||p.stormEnergy<OTATSU.cost||p.move||this.hang||this.respawn||!p.hp)return false;
  // Use the existing Storm spin animation. The wind wall replaces its tornado.
  this.catchingWind=true;
  try{if(!g.playerMove('hyper'))return false;}
  finally{this.catchingWind=false;}
  this.used=true;p.move.galeTurn=true;p.stormEnergy-=OTATSU.cost;
  return true;
 }
 spin(g,m){
  const age=g.frame-m.start;
  if(!onFloor(g.p)||g.p.vy)g.physics(g.p,30,WORLD-30,g.jumpGravity());
  if(age>=OTATSU.end){g.p.move=null;return}
  if(age===OTATSU.windup)g.sound?.('otatsuSpin1');
  if(age===OTATSU.release){
   this.gale={x:ruinsLocal(g.p.x),dir:m.dir,y:g.p.y,travel:0,hit:new Set()};
   g.sound?.('otatsuRelease');
  }
 }
 pushGale(g){
  const q=this.gale;if(!q)return;
  const step=Math.min(16,STEPPE.galeWidth-q.travel);
  q.x+=q.dir*step;q.travel+=step;q.y=Math.max(this.ground(q.x),q.y-3);
  for(const e of g.enemies()){
   const bottom=e.wyvern?.galeBottom??e.y;
   if(q.hit.has(e)||Math.abs(ruinsLocal(e.x)-q.x)>42||bottom>q.y+STEPPE.galeHeight||e.y+enemyHeight(e)<q.y)continue;
   q.hit.add(e);
   if(e.emreldon){e.emreldon.hurt(.12*e.max,'storm',{galeTurn:true});continue}
   if(e.wyvern){e.wyvern.hurt(.12*e.max,'storm','Gale Turn');continue}
   if(e.drake){e.drake.hurt(.12*e.max,'storm');continue}if(e.runner)e.runner.hurt(.12*e.max,'Gale Turn','storm');else e.hp=Math.max(0,e.hp-.12*e.max);
   if(e.flyer){e.y=this.ground(ruinsLocal(e.x));e.groundedUntil=g.frame+120;e.vy=0;}
   else e.x=clamp(e.x+q.dir*220,W+26,W+this.areaInfo.width-26);
  }
  for(const patch of this.fire)if(Math.abs(patch.x-q.x)<42&&patch.state==='burning')patch.state='dry';
  for(const cloud of this.steam)if(Math.abs(cloud.x-q.x)<80)cloud.clear=g.frame+240;
  if(q.travel>=STEPPE.galeWidth)this.gale=null;
 }
 ignite(x,f){
  for(const q of this.fire)if(q.state==='dry'&&Math.abs(q.x-x)<=24){q.state='burning';q.start=f;}
 }
 damage(g,rate){
  if(this.pitProtected(g.frame))return;
  if(!g.options.heroHP)g.p.hp=Math.max(0,g.p.hp-g.p.max*rate);
  g.p.flash=g.frame+8;g.sound?.('marshThud');
 }
 burn(g){
  const p=g.p,f=g.frame,x=ruinsLocal(p.x);
  let standing=false;
  for(const q of this.fire){
   if(q.state!=='burning')continue;
   const age=f-q.start;
   if(age>=300){q.state='ash';continue}
   if(age>0&&age%30===0){
    const next=this.fire.find(a=>a.patch===q.patch&&a.x===q.x+40*this.windDir);
    if(next?.state==='dry')this.ignite(next.x,f);
   }
   if(Math.abs(q.x-x)<21&&onFloor(p)&&p.y<=this.ground(x)+2)standing=true;
  }
  this.burnTicks=standing?this.burnTicks+1:0;
  if(this.burnTicks&&this.burnTicks%30===0&&g.currentGem()!=='fire')this.damage(g,.02);
 }
 impact(g,x,y,element,radius){
  const f=g.frame;
  const touches=(u,v)=>Math.abs(u-x)<=radius&&Math.abs(v-y)<108;
  for(const q of this.fire)if(touches(q.x,this.ground(q.x))){
   if(element==='fire')this.ignite(q.x,f);
   if(element==='ice'&&q.state==='burning')q.state='dry';
  }
  if(element==='ice')for(const q of this.pits)if(x+radius>=q.left&&x-radius<=q.right&&y<108)q.frozen=f+STEPPE.freeze;
  if(this.roost)for(const q of this.rocks)if(q.broken===null&&touches(q.x,30)){q.broken=f;g.sound?.('ruinsGrind');}
  for(const q of this.eggs)if(q.broken===null&&touches(q.x,q.y+30)){
   q.broken=f;g.sound?.('earthChip');
   if(q.loot)this.pickups.push({x:q.x,y:q.y});
   // Eggs only emit an event. They never trigger a marker encounter.
   this.events.push({kind:'egg-break',x:q.x,y:q.y,at:f});
  }
 }
 interactions(g){
  const p=g.p,m=p.move,f=g.frame,x=ruinsLocal(p.x),up=g.input.y<-.5;
  if(up&&!this.up&&onFloor(p))for(const [at,form] of this.areaInfo.gems||[])if(Math.abs(at-x)<28){
   g.activate(form);g.sound?.('ruinsGate');break;
  }
  this.up=up;
  if(m&&m.id!=='dodge'&&(phase(m,f).state.startsWith('Active')||m.landedAt===f))this.impact(g,x+65*(m.dir||p.face),p.y+55,m.form,86);
  const blade=g.kugutsu?.remote||g.magneticBlade;
  if(blade)this.impact(g,ruinsLocal(blade.x),blade.y-30,"magnetic",48);
  for(const a of g.projectiles)if(!a.enemy)this.impact(g,ruinsLocal(a.x),a.y,a.form||a.element,34);
  this.pickups=this.pickups.filter(q=>{
   if(Math.abs(x-q.x)>25||Math.abs(p.y-q.y)>36)return true;
   healReina(p,20);p.stormEnergy=Math.min(100,p.stormEnergy+20);g.sound?.('snakeCure');return false;
  });
  for(const s of this.areaInfo.shelves||[])if((s.kind==='cracked'||s.kind==='fragile')&&!this.bones.has(s)&&x>=s.left&&x<=s.right&&onFloor(p)&&p.y===s.top)this.bones.set(s,f);
  if(this.hang&&!this.solids(g).includes(this.hang.s))this.release(g);
 }
 geysers(g){
  for(const q of this.jets){
   const t=g.frame-q.at;
   if(t>=105){q.at=g.frame+240+Math.floor(Math.random()*121);q.hit.clear();continue}
   if(t<60)continue;
   if(t===60)g.sound?.('marshSplash');
   for(const a of [g.p,...g.enemies()]){
    const d=Math.abs(ruinsLocal(a.x)-q.x);
    if(d>59||a.y>this.ground(q.x)+195||q.hit.has(a))continue;
    q.hit.add(a);
    if(d<=28){a.leap=null;a.vy=Math.sqrt(2*g.jumpGravity()*220);a.jumpStart=g.frame;
     if(a!==g.p)a.hp=Math.max(0,a.hp-a.max*.06);
    }else if(a===g.p){this.damage(g,.06);a.recoil=Math.sign(ruinsLocal(a.x)-q.x)*320;}
   }
  }
 }
 heat(g){
  for(const [i,x] of (this.areaInfo.vents||[]).entries()){
   const age=g.frame-this.started+i*73,t=age%214;
   if(t<30||t>=70)continue;
   for(const a of [g.p,...g.enemies()]){
    const key=i+'/'+Math.floor(age/214)+'/'+(a.runner?this.pack.members.indexOf(a.runner):a.kind);
    if(a.drake||this.vents.has(key)||Math.abs(ruinsLocal(a.x)-x)>35||a.y>this.ground(x)+10||a===g.p&&this.pitProtected(g.frame))continue;
    this.vents.add(key);
    if(a===g.p)this.damage(g,g.currentGem()==='fire'?.04:.08);
    else if(a.runner)a.runner.hurt(.08*a.max,'Heat vent','fire');
    else a.hp=Math.max(0,a.hp-.08*a.max);
   }
  }
 }
 warnDive(g,x,dir){this.shadows.push({x,dir,at:g.frame});}
 advance(g){
  this.cleared.add(this.area);g.sound?.('ruinsGate');
  if(!this.roost){this.enter(g,SKYSCALE_ROUTE[this.areaInfo.screen]);return}
  this.done=true;g.options.start='volcano';g.options.volcanoArea=0;
  g.ruins=new VolcanoRun(g,true);
 }
 tick(g,update){
  if(this.emreldon?.paired){this.emreldon.tick();return}
  if(this.drake?.pinned){this.drake.tick();return}
  const p=g.p,f=g.frame;
  if(this.respawn?.kind==='pit'){this.recoverPit(g);return}
  if(p.hp<=0){this.respawn??={start:f};if(f-this.respawn.start>=72){p.hp=p.max;this.enter(g,this.area)}return}
  if(this.areaInfo.gaps.length)this.rememberLedge(g);
  if(!this.pack?.hold&&!this.climb(g))update();
  this.pack?.tick();
  tickStoneDrake(g,this);
  if(this.area===4&&!this.hang&&p.vy<0&&p.y>1)this.catchLedge(g);
  p.x=clamp(p.x,W+26,W+this.areaInfo.width-26);
  if(!this.pack?.hold)this.gust(g);
  if(this.areaInfo.gaps.length){
   if(p.y<=-STEPPE.fallDepth){
    this.startFall(g,'pit',this.pitShieldUntil>f?0:RUINS.fallDamage);
    p.double=p.gust=false;p.stormJumpHold=p.coverFloor=null;
    g.chargeGesture=g.comboLink=null;
    return;
   }
   this.rememberLedge(g);
  }
  this.pushGale(g);this.interactions(g);this.burn(g);this.geysers(g);this.heat(g);
  this.shadows=this.shadows.filter(s=>f-s.at<60);
  const x=ruinsLocal(p.x);
  if(this.wyvern||this.wyvernQueue.length){
   this.activeFight=!!this.wyvernQueue.length||!this.wyvern.done;
  }else if(this.drake||this.waitDrake)this.activeFight=!this.drake?.done;
  else if(this.pack)this.activeFight=this.pack.live.length>0;
  const limit=this.areaInfo.width-W,target=clamp(x-W/2+86*p.face,0,limit);
  const eased=this.camera+clamp((target-this.camera)*.084,-10,10);
  this.camera=clamp(clamp(eased,x-W+120,x-120),0,limit);
  // The two Cloudshadow markers are successive solo encounters. Wait for
  // the previous defeat animation, including the Stone Drake in the Crags.
  if(this.wyvernQueue.length&&(this.wyvern?.done||this.drake?.done)){
   this.drake=null;this.nextWyvern(g);
  }
  this.wyvern?.tick();
  if(this.waitEmreldon)this.checkEmreldon(g,true);
  if(this.emreldon){
   this.emreldon.tick();
   this.activeFight=!this.emreldon.done;
  }
  if(x>=this.areaInfo.width-55&&onFloor(p)&&!this.activeFight&&(this.area!==4||p.y>=203))this.advance(g);
 }
}

// Atlas rectangles include the untrimmed feathered edges of the painted props.
const STEPPE_RECTS=[[5,113,440,330],[460,110,512,340],[974,177,526,243],
 [450,490,525,490],[55,516,360,463],[1058,505,353,450],
 [0,1007,485,442],[482,1002,440,455],[920,1100,580,296]];
// Anchor the painted contact line, independently of the atlas padding.
function stepProp(c,id,x,y,w,anchor=1){
 const image=art.skyscale?.props?.image,rect=STEPPE_RECTS[id],h=w*rect[3]/rect[2];
 if(image)c.drawImage(image,...rect,x-w/2,y-h*anchor,w,h);
}
// Atlas bounds and local y of the walkable surface, including transparent padding.
const STEPPE_LEDGES={
 terraces:[0,80,627,255,161],salt:[627,80,627,255,157],
 pools:[0,371,627,235,426],vault:[627,371,627,235,426],
 falls:[0,644,627,255,710],glass:[627,644,627,255,712],
 bridge:[0,935,627,265,983],fracture:[627,935,627,265,983]
};
function stepLedge(c,scene,x,y,width,fragile){
 const key=scene==='bridge'&&fragile?'fracture':scene;
 const tile=STEPPE_LEDGES[key],im=art.skyscale?.ledges?.image;
 if(tile&&im){
  const [u,v,w,h,surface]=tile,scale=width/596;
  c.drawImage(im,u,v,w,h,x-w*scale/2,y-(surface-v)*scale,w*scale,h*scale);
 }else stepProp(c,1,x,y,width*1.05,.31);
 if(fragile&&key!=='fracture')for(const a of [-.24,.04,.26]){
  const u=x+width*a;
  stroke(c,u,y-4,u-7,y+8,'#271629',4);stroke(c,u-7,y+8,u+7,y+24,'#271629',4);
  stroke(c,u,y-4,u-7,y+8,'#ffc984',1.5);stroke(c,u-7,y+8,u+7,y+24,'#ffc984',1.5);
 }
}
function stepGlow(c,x,y,w,h,col){
 const a=c.createRadialGradient(0,0,0,0,0,1);
 a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00');
 c.save();c.translate(x,y);c.scale(w,h);c.fillStyle=a;c.fillRect(-1,-1,2,2);c.restore();
}
function stepFire(c,x,y,h,t){
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 stepGlow(c,0,-h*.45,41,h,'#ff510065');
 for(let i=0;i<9;i++){
  const u=Math.sin(i*2.21)*17,b=Math.cos(t*.19+i*51),rise=h*(.65+.26*b);
  c.beginPath();c.moveTo(u-9,0);c.quadraticCurveTo(u-2,-rise*.52,u+b*12+7,-rise);
  c.quadraticCurveTo(u+14,-rise*.41,u+7,0);c.fillStyle=i%2?'#ff500059':'#ff9d1059';c.fill();
  ellipse(c,u+8*Math.sin(t*.1+i),-((t*2+i*21)%(h+10)),1,2,'#ffcf62');
 }
 c.restore();
}
// Place moving details in the painting's coordinates so the camera carries
// reflections, falling water and sparks past the player with their landmarks.
function steppeDetails(c,scene,t,sx,sy,w,h){
 c.save();c.translate(-sx,sy);
 if(scene==='salt'||scene==='pools'||scene==='vault'){
  const pool=scene==='pools',cave=scene==='vault';
  for(let j=0;j<66;j++){
   const x=w*((j*.618)%1),y=h*((pool?.59:cave?.635:.55)+(j*31%101)*(cave?.00093:.00165));
   const pulse=Math.sin(t*.041+j*3.7);
   if(pulse<=0)continue;
   c.globalAlpha=pulse*.55;
   stroke(c,x,y,x+2+13*pulse,y,cave?'#ebaaff':pool?'#cfffff':'#ffe6db',1);
  }
  c.globalAlpha=1;
 }
 if(scene==='falls'||scene==='bridge'){
  const lava=scene==='bridge';
  // x at the lip, y at the lip, sideways drift, drop, width.
  const ribbons=lava?[[.264,.51,.011,.22,.036],[.333,.555,.019,.17,.037],[.777,.5,-.01,.21,.025]]:
   [[.852,.126,-.069,.57,.052],[.639,.389,-.018,.26,.018],[.477,.43,-.011,.16,.008]];
  for(const [left,top,dx,dy,width] of ribbons){
   for(let j=0;j<78;j++){
    const u=(t*(lava?.006:.012)+j*.344)%1;
    const x=w*(left+dx*u+width*((j*.619)%1)),y=h*(top+dy*u);
    c.globalAlpha=Math.sin(u*Math.PI)*.33;
    stroke(c,x,y,x+dx*w*.044,y+dy*h*.044,lava?'#ffdb66':'#eeffff',1+j%2);
   }
   c.globalAlpha=1;
   if(!lava)for(let j=0;j<5;j++)stepGlow(c,w*(left+dx)+Math.sin(t*.017+j)*47,h*(top+dy)-j*6,75,28,'#d2eeff30');
  }
 }
 if(scene==='terraces'||scene==='vault'){
  const cave=scene==='vault';
  for(let j=0;j<44;j++){
   const x=(j*157+t*(cave?.23:1.7))%w,y=h*(.74-(j*47%200)*.0018)+Math.sin(t*.032+j)*13;
   if(cave)stepGlow(c,x,y,7,7,'#da81ff9c');
   ellipse(c,x,y,cave?1.3:3,1.2,cave?'#fff3ff':'#ffd676cc');
  }
 }
 c.restore();
}
function steppeSky(c,g){
 const r=g.ruins,f=g.visualFrame,i=r.area,w=r.areaInfo.width,im=art.skyscale?.[i]?.image;
 if(!im){c.fillStyle='#554562';c.fillRect(0,0,W,H);return}
 // One continuous panorama per area. Pan through its overscan, never wrap it.
 const {scene,horizon}=r.areaInfo;
 const base=horizon??[.772,.79,.785,.75,.773,.783,.742][i];
 const lift=r.emreldon?.liftCamera??0;
 const skyHeight=scene?Math.ceil(Math.max(678,(H-FLOOR+2)/(1-base))):[676,666,670,640,652,660,651][i];
 const skyWidth=skyHeight*im.width/im.height;
 const sx=r.camera*(skyWidth-W)/(w-W),sy=FLOOR+(i===0?34:i===2?16:0)-base*skyHeight;
 // During the lift reveal additional sky, keeping the skyline registered
 // to the same world line and the gameplay layer at its original scale.
 const zoom=Math.max(1,1+(lift+sy)/(base*skyHeight));
 if(lift&&zoom>1){
  const pivot=sy+base*skyHeight;
  c.drawImage(im,W/2-(sx+W/2)*zoom,pivot-base*skyHeight*zoom,skyWidth*zoom,skyHeight*zoom);
 }else c.drawImage(im,-sx,sy,skyWidth,skyHeight);
 if(scene)steppeDetails(c,scene,f,sx,sy,skyWidth,skyHeight);
 // Flat crossings need only the original unbroken painting, including its floor.
 if(scene&&!r.areaInfo.ground)return;
 if(i<=1||r.roost){
  c.save();c.beginPath();c.rect(0,0,W,i===0?191:145);c.clip();
  for(let j=0;j<9;j++){
   const x=(j*417+f*(.27+.052*j))%1800-340,y=37+j*16;
   stepGlow(c,x,y,270,19,i===1?'#ff92a435':'#ffc57736');
   stepGlow(c,x-87,y+10,212,8,'#ffe3ae38');
  }
  c.restore();
 }
 // The near rock face has its own uniform scale. Offset narrow columns
 // vertically to follow the walkable profile without changing their scale.
 const rise=scene?Math.max(...r.areaInfo.ground.map(p=>p[1])):0;
 const scale=scene?Math.max(w/im.width,(H-FLOOR+rise)/((1-base)*im.height)):w/im.width;
 const step=r.areaInfo.ground?2:w,cam=Math.round(r.camera);
 for(let x=Math.floor(cam/step)*step;x<Math.min(w,cam+W+2);x+=step){
  const y=FLOOR-r.ground(x),source=base-(i===5?.052*x/w:0);
  const top=Math.floor(y-14),bottom=Math.round(y+(1-source)*im.height*scale);
  const h=bottom-top;
  c.drawImage(im,x/scale,im.height-h/scale,step/scale,h/scale,x-cam,top,step,h);
  if(bottom<H){c.fillStyle='#1b1322';c.fillRect(x-cam,bottom-1,step,H-bottom+1)}
 }
 if(i===5)for(let y=202;y<327;y+=2){
  const dx=Math.sin(f*.084+y*.14)*3;
  c.save();c.globalAlpha=.36*(327-y)/125;
  c.drawImage(im,0,(y-sy)*im.height/skyHeight,im.width,2*im.height/skyHeight,dx-sx,y,skyWidth,2);
  c.restore();
 }
 if(i===2||i===3)for(let j=0;j<62;j++)ellipse(c,(j*811)%W,10+j*47%147,1,1,rgb('232,251,255',.47+.4*Math.sin(j+f*.05)));
 if(i<2){
  for(let j=0;j<4;j++)stepGlow(c,(j*475+f*.67)%1960-370,475,340,98,'#18173972');
 }
 if(i===5||r.roost){
  for(let j=0;j<27;j++){
   const a=(f*.003+j*.393)%1;
   stepGlow(c,((i===5?.69:.32)*skyWidth-sx)+a*218,128-a*149+18*Math.cos(j*4),30+a*64,31+a*49,'#39244137');
  }
 }
}
// Each depth painting spans two gaps. Reveal a different side of the painting
// beneath each opening, keeping the near cliff edges fixed to collision space.
const STEPPE_CHASMS={
 vault:[0,0,'#251633','#784698','#eab5ff'],
 falls:[1,0,'#192d40','#537e83','#cafaff'],
 glass:[0,1,'#09111d','#285061','#89e6ff'],
 bridge:[1,1,'#391922','#94412b','#ffbb68']
};
function paintSteppeGap(c,r,left,right,index,t){
 if(right<r.camera-20||left>r.camera+W+20)return;
 const [col,row,stone,facet,light]=STEPPE_CHASMS[r.areaInfo.scene];
 const im=art.skyscale?.chasms?.image,yl=FLOOR-r.ground(left),yr=FLOOR-r.ground(right);
 const top=Math.min(yl,yr)-9,w=right-left,h=H-top;
 c.save();
 // Feather the transition into the distant landscape just above the lips.
 c.beginPath();c.moveTo(left,yl-9);c.lineTo(right,yr-9);c.lineTo(right,H);c.lineTo(left,H);c.clip();
 if(im){
  const cw=im.width/2-10,ch=im.height/2-10,scale=Math.max(h/ch,w/cw);
  const sx=col*im.width/2+5+index*(cw-w/scale),sy=row*im.height/2+5;
  const fade=Math.ceil(10+Math.abs(yl-yr));
  for(let y=0;y<fade;y++){
   c.globalAlpha=clamp((y+1)/10,0,1);
   c.drawImage(im,sx,sy+y/scale,w/scale,1/scale,left,top+y,w,1);
  }
  c.globalAlpha=1;
  c.drawImage(im,sx,sy+fade/scale,w/scale,(h-fade)/scale,left,top+fade,w,h-fade);
 }else{c.fillStyle=stone;c.fillRect(left,top,w,h)}
 const dark=c.createLinearGradient(0,top,0,H);
 dark.addColorStop(0,'#08031c00');dark.addColorStop(1,'#070417b8');
 c.fillStyle=dark;c.fillRect(left,top,w,h);
 stepGlow(c,left+w/2,(yl+yr)/2,w*.77,39,light+'66');
 for(let j=0;j<15;j++){
  const u=(j*.379+t*.006)%1;
  ellipse(c,left+w*(.12+.76*((j*.67)%1)),top+26+(h-26)*(row?1-u:u),1,1.7,light+'a8');
 }
 c.restore();
 for(const [x,y,dir] of [[left,yl,1],[right,yr,-1]]){
  c.save();c.translate(x,y);c.scale(dir,1);
  for(let j=0,dy=0;dy<H-y;j++){
   const d=25+10*Math.sin(x+j*4),lip=6+5*Math.sin(j*7+x);
   c.beginPath();c.moveTo(-2,dy);c.lineTo(lip,dy+9);c.lineTo(lip+4,dy+d*.63);
   c.lineTo(2,dy+d+7);c.lineTo(-9,dy+d);c.closePath();c.fillStyle=stone;c.fill();
   stroke(c,lip,dy+9,lip+3,dy+d*.63,facet,3);dy+=d;
  }
  stroke(c,-25,0,0,0,light,2);stroke(c,0,0,5,7,light,2);
  stepGlow(c,0,1,24,12,light+'ad');
  for(let j=0;j<4;j++){
   const age=(t*.013+j*.25)%1;
   ellipse(c,-4+age*(6+j),-24*age,1.2,2,light);
  }
  c.restore();
 }
}
function paintSkyscale(c,g){
 const r=g.ruins,f=g.frame,v=g.visualFrame,i=r.area,Y=x=>FLOOR-r.ground(x);
 if(r.emreldon?.liftCamera)c.translate(0,r.emreldon.liftCamera);
 c.save();steppeSky(c,g);c.translate(-r.camera,0);
 r.areaInfo.gaps.forEach(([left,right],n)=>paintSteppeGap(c,r,left,right,n,v));
 const gust=r.wind(g),warn=f>=r.gustAt-STEPPE.warning&&f<r.gustAt&&r.areaInfo.wind;
 if(r.areaInfo.grass)for(let j=0;j<74;j++){
  const x=j*137.47%r.areaInfo.width;
  if(i===5&&x>990)continue;
  if(r.areaInfo.scene&&!r.areaInfo.grass.some(([l,h])=>x>=l&&x<h))continue;
  const a=r.fire.find(q=>Math.abs(q.x-x)<20);
  if(a&&a.state!=='dry')continue;
  const h=[19,30,40][j%3];
  c.save();c.translate(x,Y(x)+5);c.transform(1,0,-(gust||warn?r.windDir*.78:.13)*(.9+.15*Math.sin(v*.12+j)),gust?.62:1,0,0);
  stepProp(c,6,0,0,h*1.2);c.restore();
 }
 for(const q of r.fire){
  if(q.state==='burning')stepFire(c,q.x,Y(q.x),62,v+q.x);
  if(q.state==='ash')ellipse(c,q.x,Y(q.x),24,6,'#281f28c6');
 }
 for(const rock of r.rocks){
  const t=rock.broken===null?0:f-rock.broken;
  if(rock.broken===null)stepProp(c,r.roost?7:0,rock.x,Y(rock.x)+8,r.roost?78:127);
  else if(t<25)for(let j=0;j<9;j++)stepProp(c,7,rock.x+(j-4)*t*1.2,Y(rock.x)-Math.sin(t*Math.PI/25)*(28+j%3*21),19);
 }
 for(const s of r.areaInfo.shelves||[]){
  const x=(s.left+s.right)/2,y=FLOOR-s.top,w=s.right-s.left,age=f-r.bones.get(s);
  if(age>=45){
   if(age<71)for(let n=0;n<7;n++)stepProp(c,2,s.left+n*w/7+7,y+9+(age-45)**2*.45+n*4,26);
   continue;
  }
  c.save();if(age>=0)c.translate(Math.sin(age*2)*age*.055,0);
  if(s.kind==='pillar'){
   const width=Math.max(w*1.44,(H-y+10)*360/463);
   c.save();c.translate(x,0);if(s.left%3===0)c.scale(-1,1);
   stepProp(c,4,0,y,width,.015);c.restore();
  }
  else if(s.kind==='spur')stepProp(c,1,x,y,w,.31);
  else if(s.kind==='shelf'||s.kind==='fragile')stepLedge(c,r.areaInfo.scene,x,y,w,s.kind==='fragile');
  else{
   stepProp(c,s.kind==='spine'?8:2,x,y,w*1.04,.22);
   if(s.kind==='cracked')for(const a of [-31,10,38]){
    stroke(c,x+a,y-4,x+a+7,y+6,'#2a1c26',3);
    stroke(c,x+a+7,y+6,x+a+1,y+13,'#342135',3);
   }
  }
  c.restore();
 }
 for(const q of r.eggs){
  const y=FLOOR-q.y;
  stepProp(c,3,q.x,y+14,84);
  if(q.broken===null){
   stepGlow(c,q.x,y-35,51,59,'#ffb74e85');stepProp(c,5,q.x,y-8,40+1.5*Math.sin(v*.09));
  }else if(f-q.broken<28)for(let j=0;j<15;j++){
   const t=f-q.broken;
   ellipse(c,q.x+t*3*Math.sin(j*5),y-22-t*(4+j%4)+.24*t*t,3,4,'#ffdb9e');
  }
 }
 for(const q of r.pits){
  const x=(q.left+q.right)/2,y=Y(x),w=(q.right-q.left)/2,ice=q.frozen>f;
  ellipse(c,x,y,w+6,15,'#593b36');ellipse(c,x,y,w,12,ice?'#99ebff':'#796360');
  for(let j=0;j<12;j++){
   const a=x+(w-6)*Math.sin(j*11),t=(f+j*17)%46;
   if(ice)stroke(c,a,y-5,a+10,y+2,'#e5ffff',2);
   else ellipse(c,a,y+5*Math.cos(j)-t*.11,1+t*.105,1+t*.065,t<40?'#bda392':'#46353b');
  }
 }
 for(const q of r.jets){
  const x=q.x,y=Y(x),t=f-q.at;
  ellipse(c,x,y,29,7,'#743d3c');
  if(t<0)continue;
  stepGlow(c,x,y,69,31,'#ff8528cb');
  for(let j=0;j<22;j++)ellipse(c,x+23*Math.sin(j*2),y-(f+j*39)%23,2,3,'#ffdead');
  if(t>=60){
   const h=218*clamp(Math.min(t-60,105-t)/6,0,1);
   for(let j=0;j<27;j++){
    const a=((j*27+v*5)%100)/100;
    stepGlow(c,x+Math.sin(j*13)*a*23,y-a*h,24+a*26,58,'#d1f6ff9d');
    stroke(c,x+12*Math.sin(j),y,x+Math.cos(j)*31,y-a*h,'#c7feff7b',1.8);
   }
  }
 }
 for(const [j,x] of (r.areaInfo.vents||[]).entries()){
  const a=(f-r.started+73*j)%214,y=Y(x);
  ellipse(c,x,y,38,5,'#3e2023');
  if(a<70){stepGlow(c,x,y,62,23,'#ff4616e6');stroke(c,x-34,y,x+32,y-3,'#ffce4f',3);}
  if(a>=30&&a<70)stepFire(c,x,y,135,v);
 }
 for(const s of r.shadows)ellipse(c,s.x+(f-s.at-30)*s.dir*4,Y(s.x),76,12,'#100d23d9');
 for(const [x,k] of r.areaInfo.gems||[]){
  stepGlow(c,x,Y(x)-34,32,45,GEM[k].color+'a2');
  paintElementGem(c,k,x,Y(x)-31+Math.sin(v*.09+x)*4,30);
 }
 for(const q of r.pickups){
  const y=FLOOR-q.y-24+4*Math.sin(f*.09);
  stepGlow(c,q.x,y,27,31,'#bdff68e6');
  // Keep the pickup legible on devices missing the heavy cross glyph.
  for(const [size,col] of [[8,'#2d5d34'],[5,'#ffffd5']]){
   stroke(c,q.x-8,y,q.x+8,y,col,size);stroke(c,q.x,y-8,q.x,y+8,col,size);
  }
 }
 const end=r.areaInfo.width-62,exitY=i===4?273:Y(end);
 for(let j=0;j<2;j++){
  const x=end+j*10+Math.sin(v*.08)*4;
  stroke(c,x,exitY-57,x+8,exitY-48,'#ffe092',3);stroke(c,x+8,exitY-48,x,exitY-39,'#ffe092',3);
 }
 c.restore();
}
function paintSteppeFront(c,g){
 const r=g.ruins,f=g.frame,v=g.visualFrame,wind=r.wind(g),p=g.p;
 c.save();c.translate(-r.camera,0);
 for(const q of r.steam)if(q.clear<=f)for(let j=0;j<12;j++){
  const a=(j*.269+f*.003)%1;
  stepGlow(c,q.x+Math.sin(j*6.81)*37+95*r.windDir*a,466-218*a,76+a*46,45+a*49,'#e4edf533');
 }
 if(r.inMud(g))ellipse(c,ruinsLocal(p.x),FLOOR-p.y-5,25,9,'#816f64cd');
 if(wind||r.areaInfo.wind&&f>=r.gustAt-STEPPE.warning||r.roost){
  for(let j=0;j<47;j++){
   const x=r.camera+((j*127+v*(wind?12:6)*r.windDir)%1300+1300)%1300-85;
   const y=r.roost?60+j*71%140:wind?102+j*53%370:FLOOR-r.ground(x)-j*47%37;
   stroke(c,x,y,x+r.windDir*(wind?117:42),y-6,'#ffefd877',1+j%2);
  }
 }
 if(r.area===5||r.roost||r.areaInfo.scene==='glass'||r.areaInfo.scene==='bridge'){
  for(let j=0;j<(r.roost?50:65+ruinsLocal(p.x)*.0625);j++){
   const x=r.camera+(j*731+v*1.9)%1176-23,y=(j*553+v*(.65+j%5*.36))%641;
   ellipse(c,x,y,1.8,1.3,j%5?'#d5c2adc4':'#ff8f49');
  }
 }
 const ready=wind&&!r.used&&g.currentGem()==='storm'&&p.stormEnergy>=OTATSU.cost;
 if(ready){const x=ruinsLocal(p.x)+45,y=FLOOR-p.y-150;stepGlow(c,x,y,37,37,'#4dffcda6');text(c,'↻',x,y+9,27+5*Math.sin(v*.17),'#f3ffbf','center',true);}
 const m=p.move,q=r.gale;
 if(q||m?.galeTurn&&f-m.start<OTATSU.release){
  const x=q?q.x:ruinsLocal(p.x),y=FLOOR-(q?q.y:p.y),t=q?1:clamp((f-m.start)/15,0,1);
  stepGlow(c,x,y-72,68,111,'#52ffb588');
  for(let i=0;i<16;i++){
   const a=i/16,b=a*140*t;
   c.strokeStyle=i%3?'#6affa6c9':'#e3ffe4';c.lineWidth=2+i%3;
   c.beginPath();c.ellipse(x+7*Math.sin(v*.17+a*4),y-b,11+33*a,6+a*6,-.18,v*.22+i,v*.22+i+3.7);c.stroke();
   if(i%2===0)stroke(c,x+24*Math.sin(v+i),y-b,x+29*Math.sin(v+i+2),y-b-18,'#fff269',3);
  }
 }
 c.restore();
}
function paintSteppeHUD(c,g){
 const r=g.ruins,a=r.areaInfo,p=g.p,k=g.currentGem(),x=ruinsLocal(p.x),stone=a.gems?.find(([at])=>Math.abs(at-x)<28);
 c.save();round(c,20,18,260,71,10,'#18182be6');if(!r.emreldon?.liftCamera)round(c,366,18,388,71,10,'#18182be6');
 text(c,'REINA',38,42,15,'#fff6db','left',true);text(c,GEM[k].name,262,42,14,GEM[k].color,'right',true);
 bar(c,38,52,224,p.hp/p.max,'#aadc83');
 text(c,Math.ceil(p.hp)+' / '+p.max+' HP',38,77,12,'#ede7d6','left',true);
 if(k==='storm')text(c,'Storm  '+Math.floor(p.stormEnergy),262,77,13,'#aeffe6','right',true);
 if(!r.emreldon?.liftCamera)text(c,'SKYSCALE STEPPE   /   '+String(a.screen).padStart(2,'0')+'    •    '+a.time.toUpperCase(),560,42,13,'#f3c37b','center',true);
 if(!r.emreldon?.liftCamera)text(c,a.name,560,72,24,'#fff5e0','center',true);
 let hint=a.hint;
 if(r.wind(g))hint=k==='storm'&&!r.used&&p.stormEnergy>=OTATSU.cost?'R2  /  E     Gale Turn':r.windDir>0?'Wind gust   →':'←   Wind gust';
 else if(stone)hint='↑   Take the '+GEM[stone[1]].name+' Stone';
 else if(r.inMud(g))hint='Mud slows movement. Use Ice to freeze a path.';
 if(!r.respawn&&p.y<0&&r.gapAt(x)){c.restore();return}
 if(r.respawn)hint=r.respawn.kind==='pit'&&!r.respawn.death?'Returning to the last safe ledge…':'Returning to checkpoint…';
 else if(r.pitShieldUntil>g.frame){
  const remaining=r.pitShieldUntil-g.frame;
  hint='Invulnerable   ·   '+(Math.ceil(remaining*10/HZ)/10).toFixed(1)+' s';
 }
 if(r.pack)runnerHUD(c,g,r.pack);
 const w=Math.min(1070,Math.max(312,hint.length*8.5+44));
 round(c,(W-w)/2,564,w,42,10,'#18182be8');text(c,hint,560,591,15,'#fff4d9','center',true);
 if(!r.respawn&&r.pitShieldUntil>g.frame){
  round(c,420,599,280,4,2,'#20324b');round(c,420,599,280*(r.pitShieldUntil-g.frame)/STEPPE.protection,4,2,'#8efaff');
 }
 c.restore();
}
