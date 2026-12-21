// Magnus Sea uses world pixels, positive Y down. Only the dry platform adapter
// converts to the ground-relative coordinates used by the land controller.
(function(root){
'use strict';
const {UnderwaterPool}=typeof module!=='undefined'?require('./reina-underwater.js'):root;
const Crown=typeof module!=='undefined'?require('./abyssal-crown.js'):root;
const Shark=typeof module!=='undefined'?require('./riptide-shark.js'):root;
const {current,gel}=Crown.ABYSSAL_CROWN,cycle=current.on+current.off;
const MAGNUS_GATES=true;
const W=1120,H=630,WIDTH=12*W,HEIGHT=6*H,SEA=310,TWILIGHT=1260,MIDNIGHT=2200,HADAL=3150;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bands=[
 ['Surface',0,'#90d7e5'],['Sunlit shallows',SEA,'#1ca7af'],['Twilight depths',TWILIGHT,'#225680'],
 ['Midnight zone',MIDNIGHT,'#152347'],['Hadal depths',HADAL,'#0b1023']
];
// The lighthouse is one area across two bands. The ship remains an exterior marker.
const areas=[
 ['dock','Seafarers’ anchorage',0,WIDTH,0,SEA],
 ['reef','Coral reef',0,3300,SEA,TWILIGHT],
 ['kelp','Kelp forest',3300,6700,SEA,TWILIGHT],
 ['wreck','Wreck field',6700,10900,SEA,TWILIGHT],
 ['light','Lighthouse shaft',10900,WIDTH,SEA,MIDNIGHT],
 ['caves','Sea caverns',0,4050,TWILIGHT,MIDNIGHT],
 ['city','City ruins',4050,7900,TWILIGHT,MIDNIGHT],
 ['whale','Whale fall',7900,10900,TWILIGHT,MIDNIGHT],
 ['bloom','Jellyfish bloom',0,3150,MIDNIGHT,HADAL],
 ['vents','Vent field',3150,6100,MIDNIGHT,HADAL],
 ['brine','Brine lake',6100,9200,MIDNIGHT,HADAL],
 ['plain','Abyssal plain',9200,WIDTH,MIDNIGHT,HADAL],
 ['trench','The trench',10400,11600,HADAL,3570],
 ['floor','Trench floor',10400,11600,3570,HEIGHT]
].map(([id,name,left,right,top,bottom])=>({id,name,left,right,top,bottom}));
function areaAt(x,y){
 return areas.find(a=>x>=a.left&&x<a.right&&y>=a.top&&y<a.bottom);
}
const checkpoints=[
 [380,SEA],[1400,810],[3600,1090],[5750,785],[7900,950],[10050,820],[12600,980],
 [850,1740],[2800,1950],[4700,1830],[6800,1790],[9000,1870],[11200,1960],[1300,2840],
 [3600,2720],[5800,2930],[8000,2680],[9900,2910],[12600,2760],[11000,3520]
].map(([x,y],i)=>({x,y,half:i?170:330,name:i?areaAt(x,y).name:'Seafarers’ anchorage'}));
const streams=[
 // left, top, width, height, velocity, pulsing
 [950,550,6400,180,current.speed,0,false],[3750,1010,2250,160,-current.speed,0,true],
 [5700,1490,3340,160,current.speed,0,false],[9510,1840,220,760,0,current.strong,true],
 [11710,665,280,1250,0,-current.speed,false],[4400,1800,210,1280,0,-current.strong,true],
 [5300,2360,190,720,0,-current.speed,false],[125,2400,4000,200,current.speed,0,true],
 [5800,2760,3830,135,-current.speed,0,false],[10910,2960,180,730,0,current.speed,true]
].map(([x,y,w,h,vx,vy,pulse])=>({x,y,w,h,vx,vy,pulse}));
function strength(s,f){return !s.pulse||f%cycle<current.on?1:0;}
function currentAt(x,y,f){
 let dx=0,dy=0;
 for(const s of streams)if(x>=s.x&&x<s.x+s.w&&y>=s.y&&y<s.y+s.h&&strength(s,f)){
  dx+=s.vx;dy+=s.vy;
 }
 return {x:dx,y:dy};
}
const gates=[
 {id:'hatch',name:'Lighthouse hatch',x:11700,y:1160,w:300,h:50,side:'below'},
 {id:'wall',name:'City wall',x:7110,y:1570,w:64,h:380,side:'east'},
 {id:'keel',name:'Keel breach',x:3690,y:1320,w:320,h:55,side:'below'}
];
const rocks=[
 [11610,650,90,1280],[12000,650,90,1280], // lighthouse
 [3540,1260,150,385],[4010,1260,130,385], // cavern chimney
 [6550,1500,1090,70],[6550,1950,1090,70], // drowned arcade
 [0,HADAL,10400,HEIGHT-HADAL],[11600,HADAL,WIDTH-11600,HEIGHT-HADAL]
].map(([x,y,w,h])=>({x,y,w,h}));
// Ship rooms use their own coordinates. Each link has a landing on both sides.
const SHIP_W=1820,SHIP_H=1060;
const decks=[
 {id:'upper',name:'Upper deck',walls:[[610,330,82,940,-.22],[1140,800,85,720,.23]]},
 {id:'crew',name:'Crew quarters',walls:[[485,804,90,740,.17],[1310,241,95,760,-.18]]},
 {id:'cargo',name:'Cargo hold',walls:[[840,45,95,645,-.22],[918,998,100,620,.24]]},
 {id:'breach',name:'Keel breach',walls:[[526,238,86,813,-.28],[1060,830,78,765,.29]]}
];
const [upper,crew,cargo,breach]=decks;
const cabin={x:900,y:430,half:170,name:'Crew quarters',deck:crew};
const seaPockets=checkpoints.slice();
checkpoints.push(cabin);
const log={x:1550,y:260,name:'Captain’s log'};
const lantern={id:'lantern',name:'Deep lantern',x:1440,y:840,deck:cargo};
const seal={id:'seal',name:'Pressure seal',x:6200,y:1700,deck:null};
const items=[lantern,seal];
const doors=[];
function passage(from,x,y,to,u,v,exit,keel=false){
 const a={deck:from,x,y,name:to.name,keel};
 const b={deck:to,x:u,y:v,name:from?.name||exit,keel};
 a.target=b;b.target=a;doors.push(a,b);
 return a;
}
const mainHatch=passage(null,7770,1240,upper,200,210,'Wreck field');
const gash=passage(null,8080,1390,cargo,1590,240,'Hull gash');
const cavern=passage(null,3850,1490,breach,1550,845,'Sea caverns',true);
const downCrew=passage(upper,1600,835,crew,210,820);
const downCargo=passage(crew,1600,800,cargo,220,205);
const downKeel=passage(cargo,245,860,breach,205,210);
doors.push({deck:null,name:'Living beast',x:2850,y:2840});
function locked(a,d){return !d.target||d===cavern&&!a.opened.has('keel');}
function bearing(a){
 if(!a.deck){
  if(!a.lantern)return dist(a,gash)<dist(a,mainHatch)?gash:mainHatch;
  return !a.seal?seal:{name:'Trench floor',x:11000,y:3680};
 }
 if(a.deck===upper)return a.readLog?downCrew:log;
 if(a.deck===crew)return downCargo;
 if(a.deck===cargo)return a.lantern?downKeel:lantern;
 return a.lantern?cavern.target:downKeel.target;
}
// Sea moss stays anchored to individual depth bands, not the world floor.
function seaMoss(){
 const plants=[{x:510,y:393,ready:0}];
 for(const area of areas.slice(1)){
  const step=area.top>=MIDNIGHT?520:910;
  const count=Math.ceil((area.right-area.left)/step);
  for(let i=0;i<count;i++){
   const x=area.left+(area.right-area.left)*(i+.5)/count;
   const y=area.top+(area.bottom-area.top)*(i%2 ? .34 : .76);
   if(!rocks.some(r=>inside(x,y,r)))plants.push({x,y,ready:0});
  }
 }
 return plants;
}
const spawnSlots=[
 ['city eel',6310,1830],['scavenger',9340,1770],
 ['tube-worm lurker',4510,2930],['anglerfish',10200,2580],['trench predator',10700,3420]
].map(([kind,x,y])=>({kind,x,y,enemy:null}));
const inside=(x,y,r)=>x>r.x-33&&x<r.x+r.w+33&&y>r.y-42&&y<r.y+r.h+42;

class MagnusSea extends UnderwaterPool{
 constructor(game,checkpoint=0){
  // The pool's automatic exit is disabled. Only the dock and pockets have dry floors.
  super(game,{x0:0,x1:WIDTH,surface:-H,floor:HEIGHT});
  game.gem.type='normal';game.gem.limit=0;
  this.bloom=Crown.makeBloom(currentAt);
  this.glowGel=0;this.lanternLight=1;
  this.patrols=[[3390,805],[6520,910],[5280,1580],[10080,2660],[12220,2560]]
   .map(([x,y])=>({x,y,hp:Shark.RIPTIDE_SHARK.hp}));
  this.plants=seaMoss();
  this.cabinMoss=decks.map(()=>[{x:910,y:512,ready:0}]);
  this.isMagnus=true;this.wall.broken=true;this.treasure=true;this.enemies=[];
  this.spawnSlots=spawnSlots.map(s=>({...s}));
  this.spawnSlots.push({kind:'cargo eel',deck:cargo.id,x:1160,y:540,enemy:null});
  this.visited=new Set();this.chart=new Set();this.opened=new Set();
  this.checkpoint=clamp(Math.trunc(Number(checkpoint)||0),0,checkpoints.length-1);
  const deep=checkpoints[this.checkpoint].y>=MIDNIGHT;
  this.lantern=this.seal=deep||!MAGNUS_GATES;
  this.respawn();
 }
 get pockets(){return this.deck===crew?[cabin]:this.deck?[]:seaPockets;}
 get nearby(){
  if(!this.wet)return null;
  if(this.deck===upper&&dist(this,log)<110)return log;
  return doors.find(d=>d.deck===this.deck&&dist(this,d)<108);
 }
 setDeck(deck){
  if(this.deck!==deck){
   this.riptide=null;this.sharkCloud=null;
   this.sharkMoss=deck?this.cabinMoss[decks.indexOf(deck)]:this.plants;
  }
  this.deck=deck;
  this.zone.x1=deck?SHIP_W:WIDTH;
  this.zone.floor=deck?SHIP_H:HEIGHT;
 }
 useDoor(d){
  if(d===log){
   this.readLog=true;
   this.notice('“The hold’s lantern still burns. The city seal lies west.”');
   this.messageUntil=this.frame+300;
   return;
  }
  if(locked(this,d)){this.notice(d===cavern?'Open the breach from inside the ship':'Closed');return;}
  const dest=d.target;
  if(d.keel)this.opened.add('keel');
  this.setDeck(dest.deck);
  this.x=this.g.p.x=dest.x;this.y=dest.y;
  this.vx=this.vy=this.glide=0;this.divingUntilY=null;
  this.shots=[];this.fx=[];this.holds={};this.attackDown=false;
  this.transition=null;this.clearSwimAction();this.resetSwimPosture();
  this.track(true);
  this.notice(d===cavern.target?'Keel breach opened • Sea caverns':this.area.name);
 }
 // Resolve against the timber's local axes so its tilted edges can be followed.
 resolveShip(){
  for(const [x,y,w,h,angle] of this.deck.walls){
   const cs=Math.cos(angle),sn=Math.sin(angle),dx=this.x-x,dy=this.y-y;
   const u=dx*cs+dy*sn,v=dy*cs-dx*sn;
   const du=w/2+35-Math.abs(u),dv=h/2+42-Math.abs(v);
   if(du<=0||dv<=0)continue;
   const nx=du<dv?cs*Math.sign(u):-sn*Math.sign(v);
   const ny=du<dv?sn*Math.sign(u):cs*Math.sign(v);
   this.x+=nx*Math.min(du,dv);this.y+=ny*Math.min(du,dv);
   const speed=Math.min(0,this.vx*nx+this.vy*ny);
   this.vx-=nx*speed;this.vy-=ny*speed;
  }
  this.x=clamp(this.x,45,SHIP_W-45);this.y=clamp(this.y,59,SHIP_H-65);
 }
 get area(){return this.deck||areaAt(this.x,this.y)||areaAt(this.cameraX+W/2,this.cameraY+H/2)||areas[0];}
 get band(){return bands.findLastIndex(b=>this.y>=b[1]);}
 get lightRadius(){
  const darkness=clamp((this.y-1950)/700,0,1);
  return 840+(this.lantern||!MAGNUS_GATES?225*this.lanternLight-840:58-840)*darkness;
 }
 notice(text){this.message=text;this.messageUntil=this.frame+145;}
 respawn(){
  if(this.crownPair){
   Object.assign(this.crownPair,{state:'pulse',age:0,next:70,attack:null,releasing:false});
  }
  this.crownPair=null;this.sharkCarried=false;this.riptide=null;this.bloom.blindUntil=0;
  this.ko=null;this.g.p.hp=this.g.p.max;
  this.setDeck(checkpoints[this.checkpoint].deck||null);
  this.x=checkpoints[this.checkpoint].x;this.land(checkpoints[this.checkpoint]);
  this.track(true);
 }
 onDefeat(){this.respawn();}
 land(place){
  if(this.wet)super.exit();
  this.divingUntilY=null;this.platform=place;this.transition=null;this.vx=this.vy=0;
  this.y=place.y-83;
  const g=this.g,p=g.p;
  Object.assign(p,{x:W/2+this.x-place.x,y:0,floorY:0,vy:0,face:this.face,move:null,leap:null,recoil:0,speed:0});
  this.checkpoint=checkpoints.indexOf(place);g.options.magnusArea=this.checkpoint;
  this.notice(this.checkpoint?'Air pocket • Checkpoint '+(this.checkpoint+1):'Walk right or hold Down to dive');
 }
 dive(){
  this.divingUntilY=this.platform.y+52;
  this.platform=null;this.g.p.move=null;this.g.p.vy=0;this.g.p.x=this.x;this.g.p.y=0;
  this.enter();this.vy=2.8;this.vx=this.face*.75;
 }
 // As in Aqualis, run land physics in a local screen around the dry ledge.
 onLand(fn){
  const g=this.g,run=g.underwaterTest,room=g.ruins;
  g.underwaterTest=null;g.cityLand=true;
  g.ruins={city:true,guardians:[],spirits:[],climb:()=>false,travel:(_g,_p,x)=>x,floor:(_g,p)=>{p.floorY=0;}};
  try{fn();}finally{g.underwaterTest=run;g.cityLand=false;g.ruins=room;}
 }
 action(kind,pressed){
  if(Crown.crownInput(this,kind,pressed))return;
  if(Shark.sharkPaired(this.riptide))return super.action(kind,pressed);
  if(this.wet&&this.hurtUntil>this.frame)return;
  if(this.wet&&kind==='unique'){
   const target=this.nearby;
   if(pressed&&target&&!this.ko&&!this.move&&this.hurtUntil<=this.frame)this.useDoor(target);
   return;
  }
  if(this.wet)return super.action(kind,pressed);
  if(kind==='special'||kind==='unique'||kind==='guard')return;
  this.onLand(()=>this.g.actionInput(kind,pressed,'magnus'));
 }
 track(snap=false){
  const x=clamp(this.x-W/2,0,this.zone.x1-W),y=clamp(this.y-H/2,0,this.zone.floor-H);
  this.cameraX=snap?x:this.cameraX+(x-this.cameraX)*.12;
  this.cameraY=snap?y:this.cameraY+(y-this.cameraY)*.12;
  this.visited.add(this.area.id);
  if(!this.deck)this.chart.add(Math.floor(this.x/W)+12*Math.floor(this.y/H));
 }
 resolve(x,y){
  if(this.deck)return this.resolveShip();
  for(const r of [...rocks,...gates.filter(q=>!this.opened.has(q.id))]){
   if(!inside(this.x,this.y,r))continue;
   if(y<=r.y-42||y>=r.y+r.h+42){
    this.y=y<=r.y-42?r.y-42:r.y+r.h+42;this.vy=0;
   }else{
    this.x=x<=r.x-33?r.x-33:r.x+r.w+33;this.vx=0;
   }
  }
 }
 interact(){
  if(this.deck===cargo&&!this.lantern&&dist(this,lantern)<90){
   this.lantern=true;this.notice('Deep lantern recovered');
  }
  if(this.deck)return;
  for(const gate of gates){
   if(gate.id==='keel')continue;
   if(this.opened.has(gate.id))continue;
   const dx=this.x-gate.x-gate.w/2,dy=this.y-gate.y-gate.h/2;
   if(Math.abs(dx)>gate.w/2+105||Math.abs(dy)>gate.h/2+105)continue;
   if(gate.side==='below'?dy>gate.h/2:dx>gate.w/2){
    this.opened.add(gate.id);this.notice(gate.name+' opened');
   }else this.notice(gate.name+' • Opens from '+gate.side);
  }
  if(!this.seal&&dist(this,seal)<90){this.seal=true;this.notice('Pressure seal recovered');}
 }
 strikeBloom(...args){Crown.strikeBloom(this,...args);}
 bloomArrows(...args){Crown.bloomArrows(this,...args);}
 sharkSurface(){return this.deck?0:SEA;}
 sharkFloor(x){return this.deck?SHIP_H:x>=10400&&x<=11600?HEIGHT:HADAL;}
 tickSharks(){
  if(this.g.options.ai==='idle')return;
  if(!this.deck&&!this.riptide){
   const site=this.patrols.find(s=>s.hp>0&&dist(s,this)<550);
   if(site){
    this.riptide=Shark.makeRiptideShark(site.x,site.y,this.frame);
    this.riptide.site=site;this.riptide.hp=site.hp;
    this.riptide.face=Math.sign(this.x-site.x)||1;
    this.riptide.frenzy=!!this.g.p.isBleeding;
   }
  }
  Shark.tickRiptide(this);
  const s=this.riptide;
  if(s?.site){
   s.site.hp=s.hp;
   if(!Shark.sharkPaired(s)&&dist(this,s.site)>1100)this.riptide=null;
  }
 }
 tick(){
  const g=this.g,p=g.p;
  if(!this.wet){
   g.input.guard=false;
   this.frame++;
   this.onLand(()=>{p.speed=0;g.updatePlayer();});
   this.x=clamp(this.platform.x+p.x-W/2,35,WIDTH-35);
   this.y=Math.max(0,this.platform.y-83-p.y);this.face=p.face;
   g.effects=g.effects.filter(e=>g.frame-e.start<e.life);
   if(Math.abs(this.x-this.platform.x)>this.platform.half||g.input.y>.5&&!p.move)this.dive();
  }else{
   const x=this.x,y=this.y;
   if(this.crownPair){
    this.frame++;Crown.tickBloom(this);this.track();return;
   }
   const sharkPair=Shark.sharkPaired(this.riptide);
   super.tick();
   if(sharkPair){if(!this.ko&&this.riptide?.state!=='kill')this.track();return;}
   if(this.ko||!this.wet)return;
   if(this.divingUntilY!==null){
    this.y=Math.max(this.y,y+3);
    if(this.y>=this.divingUntilY)this.divingUntilY=null;
   }
   const flow=this.deck?{x:0,y:0}:currentAt(this.x,this.y,this.frame);
   // A full opposing stroke can still make headway in a strong shaft.
   if(Math.abs(flow.y)>2&&this.swimFree&&flow.y*g.input.y<0)
    this.y+=g.input.y*.95;
   this.x=clamp(this.x+flow.x,35,WIDTH-35);this.y=Math.min(HEIGHT-65,this.y+flow.y);
   if(MAGNUS_GATES&&!this.seal&&this.y>=MIDNIGHT-44){
    this.y=MIDNIGHT-44;this.vy=-4;this.notice('Pressure barrier • Find the seal in the city ruins');
   }
   this.resolve(x,y);
   this.interact();
   if(this.lantern&&this.y>=MIDNIGHT&&!this.deck)
    this.lanternLight=Math.max(gel.minLight,this.lanternLight-gel.drain);
   Crown.tickBloom(this);
   if(!this.crownPair&&!this.ko)this.tickSharks();
   if(this.crownPair||Shark.sharkPaired(this.riptide)||this.ko){this.track();return;}
   const shore=this.pockets.find(q=>Math.abs(q.x-this.x)<=q.half&&this.y>=q.y-110&&this.y<=q.y+50);
   if(this.divingUntilY===null&&shore&&g.input.y<-.5&&this.y<=shore.y-70)this.land(shore);
   else{
    if(!this.deck&&!shore&&this.y<SEA+45){this.y=Math.max(this.y,Math.min(y+4,SEA+45));this.vy=Math.max(0,this.vy);}
    if(shore&&this.y<shore.y-80){this.y=shore.y-80;this.vy=Math.max(0,this.vy);}
    p.x=this.x;
   }
  }
  this.track();
 }
 paintLakeBackground(c){background(c,this);c.translate(0,-this.cameraY);}
 paintLakeForeground(c){foreground(c,this);}
 paintLakeHUD(c){
  hud(c,this);Crown.paintBloomHUD(c,this);if(!this.crownPair)Shark.paintRiptideHUD(c,this);
 }
 paintDry(c,hero,effects){
  background(c,this);
  c.save();c.translate(-this.cameraX,-this.cameraY);
  c.save();c.translate(this.platform.x-W/2,this.platform.y-477);
  hero(c,this.g,0);effects(c,this.g,0);c.restore();
  foreground(c,this);c.restore();hud(c,this);
 }
 paintMap(c){map(c,this);}
}

// Shared drawing helpers for animated scenery and the chart.
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function line(c,color,width,...points){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
 for(const p of points.slice(1))c.lineTo(...p);
 c.stroke();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');oval(c,x,y,r,r,g);
}
function label(c,x,y,str,size=16,color='#e1fffb'){
 c.font='bold '+size+'px sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(str,x,y);
}
// The middle distance is one continuous painting cut on shared pixel edges.
// Round the camera once per layer, never stretch individual tiles to fit a room.
const middle=.66,far=.30;
const plates=areas.map(r=>({
 id:r.id,
 x:r.top>=HADAL?Math.round(W/2+(9760-W/2)*middle):r.left?Math.round(W/2+(r.left-W/2)*middle):0,
 y:r.top?Math.round(H/2+(r.top-H/2)*middle):0
}));
const art={};
let loading;
function loadMagnusArt(){
 const names=[...decks.map(d=>d.id),'horizon','galleon','beacon','chasm','refuge','cutter',...plates.map(p=>p.id)];
 return loading??=Promise.all(names.map(name=>new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>{art[name]=img;resolve();};
  img.onerror=()=>reject(new Error('Magnus Sea plate: '+name));
  img.src='assets/magnus-sea/'+name+'.webp';
 })));
}
function scenery(c,a){
 const x=a.cameraX,y=a.cameraY,sea=SEA-y;
 c.save();c.translate(x,y);
 // Pin the waterline to the dock. Scroll the distant depths once submerged.
 const left=Math.round(x*far);
 if(sea>0)c.drawImage(art.horizon,left,y,W,sea,0,0,W,sea);
 const top=Math.max(0,sea);
 c.drawImage(art.horizon,left,SEA+Math.max(0,-sea)*far,W,(H-top)*.64,0,top,W,H-top);
 const dx=Math.round(x*middle),dy=Math.round(y*middle);
 for(const p of plates){
  // Coastal buildings follow the waterline vertically, like the boat.
  const img=art[p.id],u=p.x-dx,v=p.y-(p.id==='dock'?Math.round(y):dy);
  if(u<W&&v<H&&u+img.width>0&&v+img.height>0)c.drawImage(img,u,v);
 }
 c.restore();
}
function landmarks(c,a){
 const t=a.frame/45;
 if(a.cameraY<SEA){
  c.save();c.beginPath();c.rect(0,0,WIDTH,SEA);c.clip();
  c.drawImage(art.cutter,711,89+3*Math.sin(t),410,232);
  c.restore();
  line(c,'#543c35',3,[785,SEA-44+3*Math.sin(t)],[736,SEA-16],[690,SEA-31]);
  rect(c,0,SEA-3,WIDTH,5,'#d1ffff');
  for(let i=0;i<64;i++){
   const x=Math.floor(a.cameraX/20)*20+i*20;
   oval(c,x,SEA+Math.sin(x*.025+t)*3,15,3,'#edffffa8');
  }
 }
 if(a.cameraY<TWILIGHT){
  for(let x=Math.floor(a.cameraX/230)*230-230;x<a.cameraX+W+440;x+=230){
   const shift=35*Math.sin(t*.32+x);
   const ray=c.createLinearGradient(0,SEA,0,TWILIGHT);
   ray.addColorStop(0,'#e3ffff40');ray.addColorStop(1,'#d6ffff00');
   c.fillStyle=ray;c.beginPath();c.moveTo(x+shift,SEA);c.lineTo(x+43+shift,SEA);
   c.lineTo(x-243,TWILIGHT);c.lineTo(x-410,TWILIGHT);c.fill();
   if(x<3300)for(let i=0;i<11;i++){
    const u=x+90*Math.sin(t*.4+x)+i*11,v=730+180*Math.sin(x)+30*Math.cos(i*4+t);
    oval(c,u,v,9,4,'#ffe99a');oval(c,u+4,v,2,2,'#123858');
   }
   if(x>3300&&x<6700){
    let last=[x,TWILIGHT];
    for(let y=1230;y>495+(x%313);y-=28){
     const u=x+Math.sin(t*.6+y/91+x)*28+currentAt(x,y,a.frame).x*23;
     line(c,'#145c59',6,last,[u,y]);last=[u,y];
     const sign=y%56<28?-1:1;
     c.save();c.translate(u,y);c.rotate(sign*.62);
     c.fillStyle='#2d926a';c.beginPath();c.moveTo(0,0);
     c.bezierCurveTo(-25,-25,5,-42,0,-85);c.quadraticCurveTo(28,-35,0,0);c.fill();
     line(c,'#87c974',1.5,[0,0],[3,-50]);c.restore();
    }
   }
  }
 }
 c.drawImage(art.galleon,7210,747);
 c.drawImage(art.beacon,11601,610);
 glow(c,11850,1940,157,'#ffd379');
 for(const r of rocks){
  if(r.x===11610||r.x===12000)continue;
  if(r.y===HADAL){
   rect(c,r.x,r.y,r.w,r.h,'#060d20');
   c.save();c.translate(r.x===0?10400:11600,HADAL);
   if(r.x)c.scale(-1,1);
   c.drawImage(art.chasm,-392,-53);c.restore();
   continue;
  }
  rect(c,r.x,r.y,r.w,r.h,'#081524');
  for(let i=0;i<r.h;i+=35)for(let j=0;j<r.w;j+=74){
   const w=Math.min(72,r.w-j-1),h=Math.min(33,r.h-i-1);
   rect(c,r.x+j,r.y+i,w,h,(i+j)%3?'#223b53':'#1a3044');
   rect(c,r.x+j,r.y+i,w,4,'#517481');
  }
 }
 if(a.cameraY+H>MIDNIGHT){
  for(const x of [4500,5395])for(let i=0;i<24;i++){
   const age=(a.frame*1.6+i*31)%730;
   glow(c,x+Math.sin(i+age*.016)*52,3090-age,38+age*.08,'#ff713428');
   oval(c,x+Math.sin(i+age*.016)*46,3090-age,2,4,'#ffaa6fbb');
  }
  for(let i=0;i<45;i++){
   const x=6200+i*65,y=2910+24*Math.sin(t*.4+i*.16);
   oval(c,x,y,51,3,'#77ffc985');glow(c,x,y,84,'#49ffab31');
  }
  for(let i=0;i<27;i++)glow(c,9350+i*155,2600+247*Math.sin(i*23+t*.14),30+12*Math.cos(t+i),'#59dcff');
 }
}
function drawDoors(c,a){
 for(const d of doors)if(d.deck===a.deck){
  if(!locked(a,d)){
   glow(c,d.x,d.y,130,'#56ede7a8');
   oval(c,d.x,d.y,55,77,'#ca9854');oval(c,d.x,d.y,49,70,'#042034');
   oval(c,d.x,d.y,39,59,'#10617b');glow(c,d.x,d.y,53,'#8cffff');
   label(c,d.x,d.y-88,d.name,16);continue;
  }
  oval(c,d.x,d.y,48,70,'#b18855');oval(c,d.x,d.y,41,64,'#101526');
  for(let i=0;i<14;i++)oval(c,d.x+44*Math.cos(i*Math.PI/7),d.y+67*Math.sin(i*Math.PI/7),2,2,'#ffe4a0');
  line(c,'#bb8350',7,[d.x-32,d.y-32],[d.x+32,d.y+32]);
  line(c,'#bb8350',7,[d.x+32,d.y-32],[d.x-32,d.y+32]);
 }
}
function shipBackground(c,a){
 c.drawImage(art[a.deck.id],0,0);
 for(const [x,y,w,h,r] of a.deck.walls){
  c.save();c.translate(x,y);c.rotate(r);
  rect(c,-w/2,-h/2,w,h,'#160f1c');
  for(let j=-1;j<=1;j++){
   rect(c,j*w/3-w/6+3,-h/2,w/3-6,h,'#643e36');
   rect(c,j*w/3-w/6+3,-h/2,4,h,'#ad7151');
  }
  for(let v=-h/2;v<h/2-12;v+=116){
   rect(c,-w/2,v,w,14,'#283344');rect(c,-w/2,v,w,3,'#c0a775');
   for(const side of [-1,1])oval(c,side*w*.37,v+7,3,3,'#efb761');
  }
  c.restore();
 }
 for(let i=0;i<23;i++){
  const x=60+i*78,y=510+315*Math.sin(x*.004+decks.indexOf(a.deck));
  glow(c,x,y,25+6*Math.sin(i+a.frame*.04),'#38ffe077');
  oval(c,x,y,3,4,'#8fffee');
 }
 if(a.deck===upper){
  glow(c,log.x,log.y,100,'#ffca65');
  for(const side of [-1,1]){
   rect(c,log.x+side*17-17,log.y-20,32,41,'#ffdf97');
   for(let j=-13;j<=13;j+=6)rect(c,log.x+side*17-11,log.y+j,21,2,'#835337');
  }
  label(c,log.x,log.y-43,log.name);
 }
}
function shipMap(c,a){
 c.save();rect(c,0,0,W,H,'#02111dfa');
 label(c,W/2,57,'SUNKEN SHIP',27,'#ffdea2');
 for(const [i,d] of decks.entries()){
  const y=93+i*108;
  label(c,160,y+46,d.name,18,d===a.deck?'#ffcf75':'#bee8ee');
  rect(c,271,y,760,91,d===a.deck?'#23556b':'#102b42');
  if(!a.visited.has(d.id))continue;
  const X=x=>271+x*760/SHIP_W,Y=v=>y+v*91/SHIP_H;
  for(const [u,v,w,h,r] of d.walls){
   const dx=Math.sin(r)*h/2,dy=Math.cos(r)*h/2;
   line(c,'#ad8668',6,[X(u+dx),Y(v-dy)],[X(u-dx),Y(v+dy)]);
  }
  for(const door of doors)if(door.deck===d)label(c,X(door.x),Y(door.y)+5,door.name,13);
  const point=d===upper?log:d===crew?cabin:d===cargo&&!a.lantern?lantern:null;
  if(point)label(c,X(point.x),Y(point.y),point===cabin?'Air pocket':point.name,14,'#ffcf75');
  if(d===a.deck)oval(c,X(a.x),Y(a.y),6,6,'#ffd860');
 }
 label(c,W/2,560,a.lantern?'Deep lantern recovered':'Deep lantern • Cargo hold',17,'#ffdea2');
 label(c,W/2,596,'E / R2   Use door or read log      ·      P   Resume',16);
 c.restore();
}
function background(c,a){
 c.save();c.translate(-a.cameraX,-a.cameraY);
 if(a.deck)shipBackground(c,a);
 else{scenery(c,a);landmarks(c,a);}
 drawDoors(c,a);
 for(const q of a.pockets){
  if(Math.abs(q.x-a.cameraX-W/2)>W/2+360||q.y<a.cameraY-100||q.y>a.cameraY+H+320)continue;
  if(q.y!==SEA)c.drawImage(art.refuge,q.x-278,q.y-286);
  else{
   for(let j=0;j<12;j++){
    const x=q.x-q.half+j*55;
    rect(c,x,q.y,54,23,j%2?'#975132':'#b46b40');
    rect(c,x,q.y,54,5,'#ffcb89');
    for(let i=0;i<4;i++)rect(c,x+5+i*6,q.y+7+i*4,27,1,'#502c27');
    if(j%3===0){
     rect(c,x,q.y-31,20,139,'#5f322a');
     for(let i=0;i<5;i++)rect(c,x-3,q.y-27+i*4,26,3,'#e4af73');
    }
   }
  }
  const x=q.x-q.half+35;
  rect(c,x,q.y-105,6,105,'#3c3236');
  rect(c,x,q.y-105,44,24,q===checkpoints[a.checkpoint]?'#ffda69':'#65ffee');
 }
 if(!a.deck)for(const r of gates)if(!a.opened.has(r.id)){
  rect(c,r.x,r.y,r.w,r.h,'#996747');
  for(let i=0;i<5;i++)rect(c,r.x+r.w*i/5,r.y,5,r.h,'#fab869');
 }
 for(const q of items)if(q.deck===a.deck&&!a[q.id]){
  glow(c,q.x,q.y,105,'#ffed83');oval(c,q.x,q.y,21,24,'#8c5326');
  rect(c,q.x-11,q.y-14,22,28,'#ffff93');label(c,q.x,q.y-41,q.name);
 }
 if(!a.deck)for(const s of streams){
  if(s.x>a.cameraX+W||s.x+s.w<a.cameraX||s.y>a.cameraY+H||s.y+s.h<a.cameraY)continue;
  const active=strength(s,a.frame),t=s.pulse?Math.floor(a.frame/cycle)*current.on+Math.min(current.on,a.frame%cycle):a.frame;
  rect(c,s.x,s.y,s.w,s.h,active?'#7bffff18':'#7bffff08');
  for(let i=0;i<(s.w+s.h)/13;i++){
   const x=s.x+((i*137+s.vx*t)%s.w+s.w)%s.w,y=s.y+((i*83+s.vy*t)%s.h+s.h)%s.h;
   line(c,active?'#adffff9c':'#adffff45',2,[x,y],[x+s.vx*(active?9:2),y+s.vy*(active?9:2)]);
  }
 }
 if(a.wet)Crown.paintBloom(c,a);
 c.restore();
}
function foreground(c,a){
 const x=a.cameraX,y=a.cameraY;
 for(let i=0;i<95;i++){
  const u=(i*1537+Math.sin(a.frame/70+i)*13-x*.3+WIDTH)%W;
  const v=(i*71-a.frame*.32-y*.3)%H;
  oval(c,x+u,y+(v+H)%H,1+i%3,1+i%3,'#ccffff52');
 }
 const dim=a.deck ? .63 : clamp((a.y-1500)/1100,0,1);
 if(!dim)return;
 const r=a.deck?(a.lantern?530:380):a.lightRadius,shade=c.createRadialGradient(a.x,a.y,r*.42,a.x,a.y,r);
 shade.addColorStop(0,'#02061800');shade.addColorStop(1,'rgba(1,3,14,'+dim*(a.lantern ? .85 : .98)+')');
 rect(c,x,y,W,H,shade);
}
function hud(c,a){
 c.save();
 rect(c,20,18,280,83,'#031729dc');
 label(c,160,44,a.area.name,20);label(c,160,68,(a.deck?'Sunken ship':bands[a.band][0])+'  ·  P  Map',15,'#83dada');
 rect(c,40,81,240,7,'#331d2f');rect(c,40,81,240*a.g.p.hp/a.g.p.max,7,'#6fffc4');
 const q=bearing(a);
 const angle=Math.atan2(q.y-a.y,q.x-a.x);
 rect(c,869,18,230,49,'#031729dc');
 label(c,1000,49,q.name,17,'#ffe49d');
 c.save();c.translate(898,42);c.rotate(angle);line(c,'#ffe49d',4,[-6,-8],[6,0],[-6,8]);c.restore();
 const door=a.nearby;
 if(door)label(c,560,524,door!==log&&locked(a,door)?door.name+' • Locked':'E / R2   '+door.name,19,'#ffdf90');
 const near=a.pockets.some(q=>Math.abs(q.x-a.x)<q.half&&Math.abs(q.y-a.y)<190);
 const hint=a.frame<a.messageUntil?a.message:!a.wet?'↓  Dive':near?'↑  Surface at checkpoint':'';
 if(hint){rect(c,280,551,560,47,'#031729da');label(c,560,581,hint,18);}
 c.restore();
}
function map(c,a){
 if(a.deck)return shipMap(c,a);
 c.save();rect(c,0,0,W,H,'#02111df7');
 label(c,W/2,56,'MAGNUS SEA',27,'#ffdea2');
 const X=x=>176+x*910/WIDTH,Y=y=>90+y*420/HEIGHT;
 for(const [i,[name,y,color]] of bands.entries()){
  const h=Y(bands[i+1]?.[1]??HEIGHT)-Y(y);
  label(c,90,Y(y)+h/2+5,name,14,color==='#0b1023'?'#92aad2':'#bee8ee');
  rect(c,X(0),Y(y),910,h-1,color+'55');
 }
 for(const k of a.chart)rect(c,X(k%12*W),Y(Math.floor(k/12)*H),910/12-1,69,'#5ba9c566');
 for(const r of areas)if(a.visited.has(r.id)){
  const x=X((r.left+r.right)/2),y=Y((r.top+r.bottom)/2);
  label(c,r.top>=HADAL?x+94:x,y+4,r.name,r.top>=HADAL?13:15);
 }
 for(const q of seaPockets)if(a.chart.has(Math.floor(q.x/W)+12*Math.floor(q.y/H)))
  oval(c,X(q.x),Y(q.y),4,4,'#97e7ff');
 for(const g of gates)if(a.opened.has(g.id))label(c,X(g.x),Y(g.y),'✓ '+g.name,13,'#7cffaf');
 oval(c,X(a.x),Y(a.y),8,8,'#ffca66');oval(c,X(a.x),Y(a.y),4,4,'#fff');
 label(c,W/2,558,'Reina  •  gold     /     Air pockets  •  blue     /     Open shortcuts  •  green',15);
 label(c,W/2,594,'Checkpoint '+(a.checkpoint+1)+'    ·    '+items.filter(q=>a[q.id]).map(q=>q.name).concat('P  Resume').join('    ·    '),16,'#ffdea2');
 c.restore();
}
const api={MagnusSea,loadMagnusArt,MAGNUS_GATES,MAGNUS_CHECKPOINTS:checkpoints,MAGNUS_AREAS:areas,magnusCurrentAt:currentAt};
if(typeof module!=='undefined')module.exports=api;
else Object.assign(root,api);
})(globalThis);
