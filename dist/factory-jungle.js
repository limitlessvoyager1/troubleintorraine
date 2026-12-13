// Heights are measured up from FLOOR, in game pixels.
const trailShelf=(l,r,h)=>ruinsStone(l,r,h,'bridge',h-28);
const newRoutes={
 factory:[
  ['Factory Assembly Floor','Defeat the Clockwork Guard and the Cyclops.',0],
  ['Sorting Bay','Follow the belt. Jump over the moving crates.',0],
  ['Freight Lift Shaft','Press Up by the terminal in Storm Form. Ride the lift to the right.',1],
  ['Maintenance Shop','Cross the live wires in Storm Form or take the catwalk.',2,[[152,418,132],[493,870,195]]],
  ['Reactor Approach','Power the lift with Storm Form and enter the upper door.',3]
 ],
 jungle:[
  ['Stormbreak Trail','Climb the roots and cross the canopy before lightning strikes.',0,[[180,375,115],[403,630,172],[670,886,143],[930,1115,108]]],
  ['Snare Hollow','Stay above the thorns. Watch for Yellow Jackets in the shadows.',1,[[168,355,105],[395,570,150],[627,810,162],[860,1118,119]]],
  ['Thunder Rapids','Jump across the logs. Ice Form protects against the current.',2,[[151,352,83],[372,610,130],[649,895,139],[924,1115,87]]],
  ['Sporefall Grove','Avoid the drifting spores and the venom snake.',1,[[184,358,98],[410,626,156],[662,899,140]]],
  ['Mudslide Run','Run against the mudslide and jump the spiked logs.',2,[[321,508,98],[604,815,145],[859,1068,177]]],
  ['Storm Crown','Evade lightning and defeat the swarm and snake.',0,[[211,409,103],[452,691,163],[715,928,155]]]
 ]
};
for(const [route,rooms] of Object.entries(newRoutes)){
 newRoutes[route]=rooms.map(([name,hint,bg,steps=[]],i)=>{
  const lift=route==='factory'&&(i===2||i===4);
  return {name,hint,bg,screen:i+1,start:75,exit:Infinity,lift,
   stone:[ruinsStone(0,1120),...steps.map(s=>trailShelf(...s)),...(lift?[trailShelf(802,1120,197)]:[])],
   gems:lift||route==='factory'&&i===3?[[149,'storm']]:route==='jungle'&&i===2?[[118,'ice']]:[],
   ice:[],pools:[],jets:[],debris:[]};
 });
}
const routeArt={};
for(const [stem,count] of Object.entries({plant:4,gear:2,rain:3,canopy:6})){
 for(let i=0;i<count;i++)routeArt[stem+i]={src:'assets/'+stem+i+'.webp'};
}
// Reuse the platform physics and combat setup from VolcanoRun.
class RouteRun extends VolcanoRun {
 get areas(){return newRoutes[this.route];}
 enter(g,i){
  super.enter(g,i);
  this.frameAge=0;this.powered=false;this.lift=trailShelf(602,796,0);this.cooldown=0;
  this.target=565;this.upHeld=false;
  if(this.route==='factory'&&i===0){
   g.d=g.makeClockworkGuard(ruinsWorld(555));
   g.spawnTroll();g.t.x=ruinsWorld(905);
  }
  if(this.route==='jungle'){
   if(i===1||i===5)g.extraJackets=[g.makeYellowJacket(ruinsWorld(565)),g.makeYellowJacket(ruinsWorld(836),1)];
   if(i===3||i===5)this.snakes.push(makeVenomSnake(g,ruinsWorld(688),0));
  }
 }
 solids(){return this.areaInfo.lift?[...this.areaInfo.stone,this.lift]:this.areaInfo.stone;}
 get age(){return this.frameAge||0;}
 get obstacle(){return 1190-(this.age*3.4)%1320;}
 locked(g){
  return (this.route==='factory'&&this.area===0||this.route==='jungle'&&this.area===5)&&
   [g.d,g.t,...g.extraJackets,...this.snakes].some(e=>e.hp>0&&!e.ruinsHidden);
 }
 hazards(g){
  const p=g.p,x=ruinsLocal(p.x),i=this.area,storm=g.currentGem()==='storm';
  const hit=(name,element)=>{
   if(g.frame<this.cooldown)return;
   this.cooldown=g.frame+65;
   g.applyDamage('hero',p.max*.12,260,-1,name,150,element,0,{ruinsTrap:true});
  };
  if(this.route==='factory'){
   if(i===1&&p.y<61&&Math.abs(x-this.obstacle)<45)hit('Freight crate','earth');
   if(i===3&&x>331&&x<814&&p.y<23&&!storm&&this.age%150<98)hit('Live wire','storm');
  }else{
   if(i===1&&p.y<42&&x>223&&x<901)hit('Thorns','earth');
   if(i===2&&p.y<15&&x>181&&x<932&&g.currentGem()!=='ice')hit('Rapids','ice');
   if(i===3&&Math.abs(x-511-198*Math.sin(this.age/70))<54&&p.y<88)hit('Spore cloud','earth');
   if(i===4&&onFloor(p)&&p.y===0){
    p.x=Math.max(W+35,p.x-1.25);
    if(Math.abs(x-this.obstacle)<64)hit('Spiked log','earth');
   }
   if(i===0||i===5){
    if(this.age%210===150)this.target=x;
    if(this.age%210>=194&&!storm&&Math.abs(x-this.target)<46)hit('Lightning','storm');
   }
  }
 }
 tick(g,update){
  if(this.done)return;
  this.frameAge=g.frame-this.started;
  const p=g.p,a=this.areaInfo,s=this.lift;
  if(this.powered&&!this.respawn){
   const carry=onFloor(p)&&p.y===s.top&&ruinsLocal(p.x)>=s.left&&ruinsLocal(p.x)<=s.right;
   s.top=Math.round(197*(1-Math.cos((g.frame-this.powered)*Math.PI/125))/2);
   s.bottom=s.top-28;
   if(carry)p.y=p.floorY=s.top;
  }
  RuinsRun.prototype.tick.call(this,g,update);
  if(this.respawn||p.hp<=0)return;
  const up=g.input.y<-.5,x=ruinsLocal(p.x);
  if(up&&!this.upHeld&&onFloor(p)){
   const gem=volcanoGemAt(g);
   if(gem)g.activate(gem[1]);
   if(a.lift&&!this.powered&&Math.abs(x-535)<57&&g.currentGem()==='storm'){
    this.powered=g.frame||1;g.sound?.('ruinsGate');
   }
  }
  this.upHeld=up;
  if(x<1050||!onFloor(p)||this.locked(g)||a.lift&&(!this.powered||p.y<196))return;
  this.cleared.add(this.area);g.sound?.('ruinsGate');
  if(this.area+1<this.areas.length)this.enter(g,this.area+1);
  else{this.done=true;g.log(a.name+' cleared');}
 }
}
class FactoryRun extends RouteRun {get route(){return 'factory';}}
class JungleRun extends RouteRun {get route(){return 'jungle';}}

function paintRoute(c,g){
 const r=g.ruins,a=r.areaInfo,i=r.area,f=r.age,wild=r.route==='jungle';
 const sprite=(id,...args)=>{
  const img=art.routes?.[id]?.image;
  if(img?.naturalWidth)c.drawImage(img,...args);
 };
 c.save();
 c.fillStyle='#102126';c.fillRect(0,0,W,H);
 if(wild){
  sprite('rain'+a.bg,0,0,1120,254,-(i%3)*275,0,1830,H);
  if(i===1||i===3){c.fillStyle=i===1?'#001019be':'#0a14365c';c.fillRect(0,0,W,H);}
  if(i===1&&f%215>=194){c.fillStyle='#d1faff52';c.fillRect(0,0,W,H);}
  if(i===1)for(let j=0;j<6;j++)sprite('canopy3',216+j*113,416,125,67);
  if(i===3){
   sprite('canopy4',142,401,86,80);sprite('canopy5',826,390,108,91);
   for(let j=0;j<53;j++)ellipse(c,511+198*Math.sin(f/70)+Math.cos(j*13+f/34)*49,474-(f+j*17)%110,3,3,'#d3fc85b0');
  }
  if(i===4)sprite('canopy2',r.obstacle-69,405,138,84);
  if(i===2)for(let j=0;j<105;j++){
   const x=181+(j*127+f*4)%732,y=471+Math.sin(f*.08+j)*6+j%32;
   stroke(c,x,y,x+19,y-2,'#c0f6ff88',2);
  }
  for(const s of a.stone.slice(1))sprite('canopy1',s.left-7,FLOOR-s.top-12,s.right-s.left+14,56);
  if(i===0||i===5){
   const t=f%210;
   if(t>=150)ellipse(c,r.target,474,46,8,'#ffe95eaa');
   if(t>=194){
    c.fillStyle='#fffde840';c.fillRect(0,0,W,H);
    let x=r.target;
    for(let y=477;y>0;y-=24){
     const next=r.target+22*Math.sin(y+f);
     stroke(c,x,y,next,y-24,'#fffbd8',4);x=next;
    }
   }
  }
  for(let j=0;j<240;j++){
   const x=(j*137.33+f*2)%1145,y=(j*51.17+f*13)%650;
   stroke(c,x,y,x+3,y-19,'#b5edff42',1);
  }
 }else{
  sprite('plant'+a.bg,0,i===3?12:0,W,H);
  if(i===0)sprite('gear0',32,360,196,122);
  if(i===1)sprite('gear1',r.obstacle-36,414,72,66);
  for(const s of r.solids().slice(1)){
   const y=FLOOR-s.top;
   sprite('plant0',85,348,595,55,s.left,y,s.right-s.left,29);
   for(let x=s.left;x<s.right-15;x+=25)stroke(c,x,y+10,x+9,y+1,'#ffbd45',6);
  }
  if(a.lift){
   stroke(c,535,477,535,415,'#384454',9);
   round(c,516,395,38,30,4,'#18202b');
   round(c,521,400,28,19,3,r.powered?'#75ffab':'#ffbf42');
   text(c,r.powered?'ONLINE':'↑  STORM',535,381,14,'#fff3bd','center',true);
  }
  if(i===3&&f%150<98)for(let x=331;x<814;x+=9)
   stroke(c,x,467+9*Math.sin(x+f),x+9,467+9*Math.sin(x+9+f),'#b3eeff',3);
 }
 for(const [x,gem] of a.gems){
  paintElementGem(c,gem,x,445+Math.sin(f*.06)*4,34);
  text(c,'↑',x,412,18,'white','center',true);
 }
 if(!r.done&&!r.locked(g))text(c,'➜',1072,a.lift?249:445,27,'#ffefb8','center',true);
 c.restore();
}
function paintRouteEnemy(c,g,offset,enemy){
 const r=g.ruins;
 if(r?.route!=='jungle'||r.area!==1)return paintEnemy(c,g,offset,enemy);
 const distance=Math.abs(g.p.x-enemy.x);
 c.save();
 if(r.age%215<194&&distance>135&&g.currentGem()!=='fire'){
  c.globalAlpha=clamp(1-(distance-135)/310,.17,1);
  c.filter='brightness(30%)';
 }
 paintEnemy(c,g,offset,enemy);
 c.restore();
}
function paintRouteHUD(c,g){
 const form=GEM[g.currentGem()];
 round(c,22,18,238,59,9,'#06131adc');
 text(c,'REINA  ·  '+Math.ceil(g.p.hp)+' / '+g.p.max+' HP',36,39,13,'#f7e6d1','left',true);
 round(c,36,47,207,5,2,'#714738');
 if(g.p.hp>0)round(c,36,47,207*g.p.hp/g.p.max,5,2,form.color);
 text(c,form.name,36,68,12,form.color,'left',true);
 const r=g.ruins,a=r.areaInfo;
 round(c,365,13,390,66,10,'#06131adc');
 text(c,(r.route==='factory'?'FACTORY':'STORMWILD JUNGLE')+'   '+a.screen+' / '+r.areas.length,560,37,13,'#bddccc','center',true);
 text(c,a.name,560,64,21,'#fff0cc','center',true);
 round(c,174,578,772,37,8,'#07181ce0');
 text(c,r.done?'Level cleared':a.hint,560,602,16,'#fff2da','center',true);
}
