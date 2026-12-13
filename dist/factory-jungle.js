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
 // Jungle: platforms only where a canopy route exists. A route that reaches the
 // right edge up high leads somewhere else (the area index in `high`).
 jungle:[
  ['Stormbreak Trail','Stay low for Snare Hollow, or climb the roots to take the canopy to the rapids.',0,[[520,700,105],[735,905,150],[940,1120,160]],{high:2}],
  ['Snare Hollow','Stay above the thorns. The canopy leads on to Sporefall Grove.',1,[[168,355,105],[395,570,150],[627,810,162],[860,1120,119]],{high:3}],
  ['Thunder Rapids','Wade the river. Rest on the rocks. Ice Form R2 freezes the water.',2,[],{river:true,rocks:[[300,352,30],[575,630,36],[790,842,30]]}],
  ['Sporefall Grove','Avoid the drifting spores and the venom snake. The high branches skip the mudslide.',1,[[184,358,98],[410,626,156],[662,899,140],[930,1120,150]],{high:5}],
  ['Mudslide Run','Run against the mudslide and jump the spiked logs.',2,[]],
  ['Storm Crown','Evade lightning and defeat the swarm and snake.',0,[[452,691,163]]]
 ]
};
for(const [route,rooms] of Object.entries(newRoutes)){
 newRoutes[route]=rooms.map(([name,hint,bg,steps=[],extra={}],i)=>{
  const lift=route==='factory'&&(i===2||i===4);
  return {name,hint,bg,screen:i+1,start:75,exit:Infinity,lift,...extra,
   stone:[ruinsStone(0,1120),...steps.map(s=>trailShelf(...s)),...(lift?[trailShelf(802,1120,197)]:[]),
    // rocks stand in the river: she can wade past them or climb onto them
    ...(extra.rocks??[]).map(([l,r,h])=>({...ruinsStone(l,r,h,'rock',h-26),rock:true,marshPlatform:true}))],
   gems:lift||route==='factory'&&i===3?[[149,'storm']]:route==='jungle'&&i===2?[[118,'ice']]:[],
   ice:[],pools:[],jets:[],debris:[]};
 });
}
const routeArt={};
for(const [stem,count] of Object.entries({plant:4,gear:2,rain:3,canopy:6})){
 for(let i=0;i<count;i++)routeArt[stem+i]={src:'assets/'+stem+i+'.webp'};
}
// Thunder Rapids: a murky river on Reina's plane. Depth is how far she sinks.
const JUNGLE_RIVER=Object.freeze({left:170,right:945,freeze:300,cooldown:360,undertow:20,
 bands:[[170,250,'shallow'],[250,360,'wading'],[360,520,'waist'],[520,700,'deep'],[700,820,'waist'],[820,945,'wading']]});
function jungleRiverDepth(x){
 const R=JUNGLE_RIVER;
 if(x<R.left||x>R.right)return 0;
 let sum=0,weight=0;
 for(let i=-3;i<=3;i++){
  const at=x+i*10,band=R.bands.find(([l,r])=>at>=l&&at<r);
  const w=4-Math.abs(i);weight+=w;if(band)sum+=MARSH_DEPTH[band[2]].height*w;
 }
 return sum/weight;
}
function jungleRiverZone(x){return JUNGLE_RIVER.bands.find(([l,r])=>x>=l&&x<r)?.[2]??null;}
// Reuse the platform physics and combat setup from VolcanoRun.
class RouteRun extends VolcanoRun {
 get areas(){return newRoutes[this.route];}
 enter(g,i){
  super.enter(g,i);
  this.frameAge=0;this.powered=false;this.lift=trailShelf(602,796,0);this.cooldown=0;
  this.target=565;this.upHeld=false;this.riverFrozen=0;this.riverReady=0;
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
 // depth Reina is standing in (0 when dry, on a rock, or on frozen water)
 wadeDepth(x){
  if(!this.areaInfo.river||this.riverFrozen>(this.frameNow??0))return 0;
  return jungleRiverDepth(x);
 }
 // R2 by the river in Ice Form freezes it for a few seconds
 iceAction(g){
  const p=g.p,f=g.frame,x=ruinsLocal(p.x);
  if(!this.areaInfo.river||x<JUNGLE_RIVER.left-80||x>JUNGLE_RIVER.right+40||p.move||p.hp<=0)return false;
  if(g.currentGem()!=='ice'||this.riverReady>f||p.iceEnergy<USUGORI.capacity*.15)return false;
  p.iceEnergy-=USUGORI.capacity*.15;
  this.riverFrozen=f+JUNGLE_RIVER.freeze;this.riverReady=f+JUNGLE_RIVER.cooldown;
  g.sound?.('hyochuCreak');g.log('Ice Form freezes the rapids');
  return true;
 }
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
  this.frameAge=g.frame-this.started;this.frameNow=g.frame;
  const p=g.p,a=this.areaInfo,s=this.lift;
  const wadeFrom=p.x,wading=a.river&&p.y<8?this.wadeDepth(ruinsLocal(p.x)):0;
  if(this.powered&&!this.respawn){
   const carry=onFloor(p)&&p.y===s.top&&ruinsLocal(p.x)>=s.left&&ruinsLocal(p.x)<=s.right;
   s.top=Math.round(197*(1-Math.cos((g.frame-this.powered)*Math.PI/125))/2);
   s.bottom=s.top-28;
   if(carry)p.y=p.floorY=s.top;
  }
  RuinsRun.prototype.tick.call(this,g,update);
  if(this.respawn||p.hp<=0)return;
  if(wading&&!p.move?.id?.includes('dodge')){
   // water drags her stride, and the deep channel pulls her back upstream
   const zone=jungleRiverZone(ruinsLocal(p.x)),spec=MARSH_DEPTH[zone]??MARSH_DEPTH.shallow;
   let speed=spec.speed;if(g.currentGem()==='storm')speed=1-(1-speed)*.5;
   p.x=wadeFrom+(p.x-wadeFrom)*speed;
   if(zone==='deep'||zone==='waist')p.x-=JUNGLE_RIVER.undertow*(zone==='deep'?1:.4)*DT;
  }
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
  const next=a.high!==undefined&&p.y>=60?a.high:this.area+1;
  if(next<this.areas.length)this.enter(g,next);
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
  if(a.river)paintJungleRiver(c,g,false);
  for(const s of a.stone.slice(1)){
   if(s.rock){paintJungleRock(c,s);continue;}
   sprite('canopy1',s.left-7,FLOOR-s.top-12,s.right-s.left+14,56);
  }
  // a high route that leads elsewhere is marked at its far end
  if(a.high!==undefined)text(c,'➜ '+newRoutes.jungle[a.high].name,1050,FLOOR-a.stone.at(-1).top-26,12,'#d8ffd0','center',true);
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
function paintJungleRock(c,s){
 // a wet river boulder: dark base, mossy cap, a wet highlight on top
 const x=s.left,w=s.right-s.left,y=FLOOR-s.top,cx=x+w/2;
 c.save();
 ellipse(c,cx,FLOOR,w*.7,6,'rgba(10,30,30,.55)');
 const body=c.createLinearGradient(0,y,0,FLOOR+8);
 body.addColorStop(0,'#5c6a62');body.addColorStop(.45,'#3b4842');body.addColorStop(1,'#1b2421');
 c.fillStyle=body;c.beginPath();
 c.moveTo(x-6,FLOOR+6);c.quadraticCurveTo(x-4,y+10,x+w*.25,y+1);c.quadraticCurveTo(cx,y-5,x+w*.78,y+1);
 c.quadraticCurveTo(x+w+4,y+8,x+w+6,FLOOR+6);c.closePath();c.fill();
 c.strokeStyle='rgba(15,22,20,.8)';c.lineWidth=1.2;c.stroke();
 c.fillStyle='rgba(98,128,72,.75)';c.beginPath();c.ellipse(cx-w*.08,y+3,w*.33,4,0,0,Math.PI*2);c.fill();
 stroke(c,x+w*.3,y+1,x+w*.62,y-1,'rgba(220,235,230,.55)',1.6);
 c.restore();
}
function paintJungleRiver(c,g,front){
 const r=g.ruins,R=JUNGLE_RIVER,f=g.visualFrame,frozen=r.riverFrozen>g.frame;
 const a=R.left-20,b=R.right+20;
 for(let x=a;x<b;x+=5){
  const edge=clamp(Math.min((x-a)/50,(b-x)/50),0,1),deep=clamp(jungleRiverDepth(x+2)/111,0,1);
  const top=FLOOR-6,gr=c.createLinearGradient(0,top,0,H);
  // teal, churning water that lets the painted rapids show through
  gr.addColorStop(0,rgb(frozen?'215,240,245':'170,214,205',edge*.55));
  gr.addColorStop(.05,rgb(frozen?'160,205,214':'40,96,92',edge*(frozen?.55:.42+deep*.18)));
  gr.addColorStop(.45,rgb(frozen?'120,170,182':'24,66,66',edge*(frozen?.5:.48+deep*.2)));
  gr.addColorStop(1,rgb('14,40,40',edge*.35));
  c.fillStyle=gr;c.fillRect(x,top,5.25,H-top);
 }
 if(front)return;
 // surface: flowing streaks, foam around the rocks, rain rings
 for(let j=0;j<70;j++){
  const x=a+((j*97.3+(frozen?0:f*1.6))%(b-a)),y=FLOOR-5+(j%5)*7+Math.sin(f*.07+j)*1.2;
  stroke(c,x,y,x+12+j%3*8,y-.6,frozen?'#e8fbff90':'#c9dcc055',1.1);
 }
 for(const s of r.areaInfo.stone)if(s.rock&&!frozen){
  const t=(f%40)/40;
  c.beginPath();c.ellipse((s.left+s.right)/2,FLOOR-2,(s.right-s.left)*.6+t*14,4+t*3,0,0,Math.PI*2);
  c.strokeStyle=rgb('230,240,225',(1-t)*.5);c.lineWidth=1.2;c.stroke();
 }
 if(!frozen)for(let j=0;j<14;j++){
  const u=((f+j*17)%50)/50,x=a+ruinsNumber(j,9)*(b-a);
  c.beginPath();c.ellipse(x,FLOOR-3+ruinsNumber(j,4)*14,1+u*8,.6+u*2,0,0,Math.PI*2);
  c.strokeStyle=rgb('210,225,205',(1-u)*.45);c.lineWidth=1;c.stroke();
 }
 const p=g.p,x=ruinsLocal(p.x);
 if(g.currentGem()==='ice'&&x>R.left-80&&x<R.right+40&&!frozen)
  text(c,r.riverReady>g.frame?'R2 · RECHARGING':'R2 · FREEZE THE RIVER',x,FLOOR-Math.max(0,p.y)-200,12,'#c8f2ff','center',true);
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
