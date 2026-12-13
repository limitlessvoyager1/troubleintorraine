const MARSH_DEPTH = Object.freeze({
 shallow:{name:'Ankle-deep',height:13,speed:.85,jump:1,dodge:.9},
 wading:{name:'Knee-deep',height:39,speed:.65,jump:.85,dodge:.75},
 waist:{name:'Waist-deep',height:79,speed:.45,jump:.6,dodge:.55},
 deep:{name:'Chest-deep',height:111,speed:.30,jump:0,dodge:0}
});
const marshPool=(left,right,depth,channel)=>({left,right,depth,channel});
const MARSH_AREAS=[
 {name:'Sedgebank Approach',note:'Dry banks offer solid footing. Jump over the deeper channels.',exit:0,
  water:[marshPool(223,417,'shallow','brook'),marshPool(493,583,'shallow','wash'),marshPool(583,738,'wading','wash'),marshPool(738,807,'shallow','wash')]},
 {name:'Drowned Cypress',note:'Ripples in deep water can give away what is underneath.',exit:0,
  water:[marshPool(132,355,'shallow','cypress'),marshPool(355,440,'wading','cypress'),marshPool(440,500,'waist','cypress'),marshPool(500,754,'deep','cypress'),marshPool(754,807,'waist','cypress'),marshPool(807,880,'wading','cypress'),marshPool(880,948,'shallow','cypress')]},
 {name:'Colossus Basin',note:'Press Up at the Ice Stone. Watch for bubbles near the bank.',exit:0,iceGem:137,
  water:[marshPool(184,218,'shallow','basin'),marshPool(218,289,'wading','basin'),marshPool(289,412,'waist','basin'),marshPool(412,704,'deep','basin'),marshPool(704,755,'waist','basin'),marshPool(755,817,'wading','basin'),marshPool(817,860,'shallow','basin')]}
].map((area,index)=>({...area,screen:index+1,stone:[ruinsStone(0,1120)],arena:index===2}));
class MirkmireRun extends RuinsRun {
 get areas(){return MARSH_AREAS;}
 get marsh(){return true;}
 enter(g,index,entryX=72){
  stopReinaBleed(g,'checkpoint');
  super.enter(g,index,entryX);
  this.marshFX=[];this.marshDrops=[];this.frozenWater=[];this.colossi=[];
  this.snakes=[];this.wadeAirborne=false;
  this.plantHold=null;
  this.plants=index===0?[makeMarshPlant(g,'carnivorous',ruinsWorld(898))]:
   index===1?[makeMarshPlant(g,'poisonous',ruinsWorld(960))]:[];
  this.bandageMoss=[[],[1002],[157,928]][index].slice();
  this.platforms=makeMarshPlatforms(g,index,this.areaInfo);
  this.iceTakeoff=true;
  this.depthLabel={value:'dry',candidate:'dry',frames:0};
  this.motion={speed:1,target:1,from:1,frame:g.frame,lastInput:0,lastSpeed:0,slide:0};
  g.p.marshRecoveryUntil=0;
  if(index===0){
   this.snakes=[makeVenomSnake(g,ruinsWorld(465),0)];
   this.snakeDrops=[{x:ruinsWorld(886),y:0,herb:true}];
  }
  if(index===1){
   this.snakes=[makeVenomSnake(g,ruinsWorld(325),0),makeVenomSnake(g,ruinsWorld(790),0,true)];
   this.snakeDrops=[{x:ruinsWorld(951),y:0,herb:true}];
  }
  if(index===2){
   this.wave=1;
   this.colossi=[makeMarshColossus(g,ruinsWorld(533),true)];
   this.snakeDrops=[{x:ruinsWorld(112),y:0,herb:true}];
   if(colossusRules(g)===COLOSSUS.difficulty.hard)this.colossi.push(makeMarshColossus(g,ruinsWorld(909),false));
  }
 }
 solids(g){return super.solids(g).concat(marshPlatformSurfaces(this));}
 // R2 at a marked spot by the water: Ice Form freezes the channel (and anything
 // swimming in it), Storm Form calls lightning into it.
 iceAction(g){
  const p=g.p,f=g.frame,spot=marshR2Spot(g);
  if(!spot||this.done||this.respawn||p.move||p.hp<=0||p.down>f||p.stagger>f)return false;
  const form=g.currentGem();
  if(form!=='ice'&&form!=='storm'){this.flash={until:f+70,text:'Ice or Storm Form can use this spot'};return true;}
  if((this.r2Ready??0)>f){g.sound?.('marshSplash');return true;}
  const water=marshWaterAt(g,ruinsWorld(spot.water));
  if(!water)return false;
  if(form==='ice'){
   if(p.iceEnergy<USUGORI.capacity*.15){this.flash={until:f+70,text:'Not enough ice energy'};return true;}
   p.iceEnergy-=USUGORI.capacity*.15;
   this.frozenWater.push({channel:water.channel,until:f+MARSH_R2.freeze});
   for(const e of this.colossi)if(e.hp&&marshWaterAt(g,e.x,e.y)?.channel===water.channel){
    e.croc.attack=null;e.croc.freeze=f+MARSH_R2.freeze;e.croc.shock=0;colossusState(g,e,'frozen');
   }
   for(const s of this.snakes)if(s.hp&&marshWaterAt(g,s.x)?.channel===water.channel)s.snake.coldUntil=f+MARSH_R2.freeze;
   marshFX(g,'ice',ruinsWorld(spot.water),205,42);g.sound?.('hyochuCreak');
   this.flash={until:f+80,text:'The water freezes solid'};
  }else{
   if(p.stormEnergy<20){this.flash={until:f+70,text:'Not enough storm energy'};return true;}
   p.stormEnergy-=20;
   this.shock={at:f,x:spot.water,channel:water.channel};
   for(const e of this.colossi)if(e.hp&&marshWaterAt(g,e.x,e.y)?.channel===water.channel){
    e.croc.attack=null;e.croc.freeze=f+MARSH_R2.stun;e.croc.shock=f+MARSH_R2.stun;
    g.applyDamage(e,e.max*MARSH_R2.shockDamage,0,Math.sign(e.x-p.x)||1,'Tenrai shock',0,'storm',0,null);
   }
   for(const s of this.snakes)if(s.hp&&marshWaterAt(g,s.x)?.channel===water.channel)
    g.applyDamage(s,s.max*.5,120,Math.sign(s.x-p.x)||1,'Tenrai shock',0,'storm',0,null);
   g.sound?.('ringoBat');g.fx?.('dust',ruinsWorld(spot.water),4,{life:24});
   this.flash={until:f+80,text:'Lightning runs through the water'};
  }
  this.r2Ready=f+MARSH_R2.cooldown;
  return true;
 }
 tick(g,update){
  if(marshWaterLanding(g,g.p))this.iceTakeoff=false;
  else if(onFloor(g.p)&&g.p.vy<=0)this.iceTakeoff=marshIceFooting(g);
  if(!this.respawn)tickMarshPlatforms(g);
  super.tick(g,update);
 }
 advance(g){
  if(this.area===this.areas.length-1){
   this.done=true;this.cleared.add(this.area);
   g.log('Mirkmire Marsh cleared');g.sound?.('ruinsGate');
  }else this.enter(g,this.area+1);
 }
}
const MARSH_R2=Object.freeze({freeze:300,stun:110,shockDamage:.12,cooldown:360,reach:70});
// Marked spots (screen x) where R2 acts on the water: [where she stands, where the water is].
const MARSH_R2_SPOTS=[[],[[300,360],[700,780]],[[280,340],[652,575],[800,740]]];
function marshR2Spot(g){
 const r=g.ruins,x=ruinsLocal(g.p.x);
 const list=MARSH_R2_SPOTS[r.area]??[];
 const hit=list.find(([stand])=>Math.abs(x-stand)<MARSH_R2.reach);
 return hit?{stand:hit[0],water:hit[1]}:null;
}
function paintMarshR2Spots(c,g){
 const r=g.ruins,f=g.visualFrame,form=g.currentGem(),ready=(r.r2Ready??0)<=g.frame;
 for(const [stand,water] of MARSH_R2_SPOTS[r.area]??[]){
  const near=Math.abs(ruinsLocal(g.p.x)-stand)<MARSH_R2.reach,y=marshWaterline(g,water);
  const glow=.35+.25*Math.sin(f*.08+stand);
  c.save();c.globalAlpha=near?.95:glow;
  c.strokeStyle=form==='storm'?'#f6f28a':'#a8ecff';c.lineWidth=1.6;
  c.beginPath();c.ellipse(water,y+2,26,5,0,0,Math.PI*2);c.stroke();
  c.beginPath();c.ellipse(water,y+2,14,2.6,0,0,Math.PI*2);c.stroke();
  c.restore();
  if(near)text(c,form==='ice'?(ready?'R2 · FREEZE THE WATER':'R2 · RECHARGING'):form==='storm'?(ready?'R2 · CALL LIGHTNING':'R2 · RECHARGING'):'R2 · ICE OR STORM FORM',
   stand,FLOOR-Math.max(0,g.p.y)-200,12,form==='storm'?'#fff6b0':'#c8f2ff','center',true);
 }
 if(r.flash?.until>g.frame)text(c,r.flash.text,W/2,150,15,'#f4ffe0','center',true);
 const s=r.shock;
 if(s&&g.frame-s.at<34){
  const age=g.frame-s.at,run=marshRunAt(g,s.x);
  if(age<10){
   c.save();c.globalAlpha=1-age/10;let x=s.x;
   for(let y=0;y<FLOOR;y+=26){const nx=s.x+Math.sin(y*.7+s.at)*18;stroke(c,x,y,nx,y+26,'#fffbd6',4);x=nx;}
   c.fillStyle='rgba(255,252,220,.25)';c.fillRect(0,0,W,H);c.restore();
  }
  if(run){
   const a=run[0].left,b=run.at(-1).right;
   for(let k=0;k<14;k++){
    let x=a+ruinsNumber(k,s.at)*(b-a),y=FLOOR-2;c.save();c.globalAlpha=(1-age/34)*.9;
    c.beginPath();c.moveTo(x,y);
    for(let j=0;j<4;j++){x+=(ruinsNumber(j,k+age)-.5)*40;y+=(ruinsNumber(k,j+age)-.5)*10;c.lineTo(x,y);}
    c.strokeStyle='#f8f5a0';c.lineWidth=1.6;c.stroke();c.restore();
   }
  }
 }
}
function marshWaterAt(g,x,y=0){
 if(!g.ruins?.marsh)return null;
 const point=ruinsLocal(x);
 return g.ruins.areaInfo.water.find(pool=>point>=pool.left&&point<pool.right&&y<MARSH_DEPTH[pool.depth].height)??null;
}
function marshFrozen(g,pool){
 return pool&&g.ruins.frozenWater.some(ice=>ice.channel===pool.channel&&ice.until>g.frame);
}
function marshDepthZone(g,actor){
 if(marshPlatformBelow(g,actor))return 'dry';
 const pool=marshWaterAt(g,actor.x,actor.y);
 if(!pool)return 'dry';
 return marshFrozen(g,pool)?'frozen':pool.depth;
}
function marshWaterLanding(g,p){
 const pool=marshWaterAt(g,p.x,p.y);
 return p.vy<0&&pool&&!marshFrozen(g,pool)&&!marshPlatformBelow(g,p);
}
function tickMarshDepthLabel(g){
 const label=g.ruins.depthLabel,p=g.p;
 if((!onFloor(p)||p.vy>0)&&!marshPlatformBelow(g,p)&&!marshWaterLanding(g,p)){
  label.candidate=label.value;label.frames=0;return;
 }
 const depth=marshDepthZone(g,p);
 if(marshPlatformBelow(g,p)){label.value=label.candidate='dry';label.frames=4;return;}
 if(label.candidate!==depth){label.candidate=depth;label.frames=1;}
 else label.frames=Math.min(4,label.frames+1);
 if(label.frames>=4)label.value=depth;
}
const MARSH_MOTION=Object.freeze({
 easeFrames:8,mudSpeed:.90,stormSlowdown:.5,earthFactor:.85,iceBrake:.76,waistRecovery:.15
});
function marshPlayerRules(g){
 if(!g.ruins?.marsh)return {zone:'dry',speed:1,jump:1,dodge:1};
 const p=g.p,zone=marshDepthZone(g,p),form=g.currentGem();
 if(zone==='dry'){
  const x=ruinsLocal(p.x);
  const wet=onFloor(p)&&!marshPlatformBelow(g,p)&&g.ruins.areaInfo.water.some(q=>Math.abs(x-q.left)<14||Math.abs(x-q.right)<14);
  return {zone,speed:wet?MARSH_MOTION.mudSpeed:1,jump:1,dodge:1};
 }
 if(zone==='frozen')return {zone,speed:1,jump:1,dodge:1};
 const spec=MARSH_DEPTH[zone];
 let speed=spec.speed;
 if(form==='storm')speed=1-(1-speed)*MARSH_MOTION.stormSlowdown;
 if(form==='earth'&&zone!=='shallow')speed*=MARSH_MOTION.earthFactor;
 return {zone,speed,jump:spec.jump,dodge:spec.dodge};
}
function tickMarshMotion(g){
 if(!g.ruins?.marsh)return;
 const p=g.p,rules=marshPlayerRules(g),state=g.ruins.motion;
 if(state.target!==rules.speed){
  state.from=state.speed;state.target=rules.speed;state.frame=g.frame-1;
 }
 const age=clamp((g.frame-state.frame)/MARSH_MOTION.easeFrames,0,1);
 const eased=age*age*(3-2*age);
 state.speed=age===1?state.target:state.from+(state.target-state.from)*eased;
 if(!g.input.x&&rules.zone==='frozen'&&state.lastInput){
  state.slide=state.lastSpeed*.72;
 }
 if(rules.zone!=='frozen')state.slide=0;
 else if(Math.abs(state.slide)<1)state.slide=0;
 else state.slide*=MARSH_MOTION.iceBrake;
 if(p.move||p.down>g.frame||p.stagger>g.frame)state.slide=0;
 state.lastInput=g.input.x;
}
function marshGroundSpeed(g,speed,move){
 if(!g.ruins?.marsh)return speed;
 const state=g.ruins.motion;
 if(move?.id==='dodge')return speed*(move.marshDodge??marshPlayerRules(g).dodge);
 const eased=speed?speed*state.speed:state.slide;
 state.lastSpeed=eased;
 return eased;
}
function marshActionAllowed(g,kind){
 const rules=marshPlayerRules(g);
 return rules.zone!=='deep'||kind==='combo'||kind==='attack';
}
function marshGroundMove(g,m){
 if(!g.ruins?.marsh)return;
 if(m.form==='ice')m.marshIceEligible=marshIceFooting(g);
 const rules=marshPlayerRules(g);
 if(m.id==='dodge')m.marshDodge=rules.dodge;
 if(rules.zone!=='waist'||!onFloor(g.p)||m.id==='dodge')return;
 const last=m.def.windows.at(-1)?.last??m.def.length*.62;
 const bonus=Math.max(1,Math.round((m.def.length-last)*MARSH_MOTION.waistRecovery));
 m.marshRecovery=bonus;
 if(m.id==='combo'||m.form==='earth'){
  m.def={...m.def,length:m.def.length+bonus};
  m.marshRecovery=0;
 }
}
function moveReinaInMarsh(g){
 const p=g.p,m=p.move;
 if((p.marshRecoveryUntil??0)>g.frame){
  g.physics(p,30,WORLD-30,g.jumpGravity());return;
 }
 g.updatePlayer();
 if(m?.marshRecovery&&!p.move)p.marshRecoveryUntil=g.frame+m.marshRecovery;
}
function marshWadePose(g,form){
 const p=g.p,zone=marshDepthZone(g,p);
 if(!g.ruins?.marsh||p.move||p.leap||!onFloor(p)||!['wading','waist','deep'].includes(zone))return null;
 if(Math.abs(p.speed)<11){
  if(zone==='waist'&&(form==='ice'||form==='storm'))return {pose:'walk0',cycle:0,heavy:false,brace:null};
  return null;
 }
 const cycle=Math.floor(p.distance/(zone==='deep'?12:zone==='waist'?17:21))%6;
 const walk=(form==='earth'?'earthWalk':'walk')+[0,1,1,2,1,1][cycle];
 const brace={normal:'hana0',fire:'soen1',ice:'fubuki0',storm:'charge3',magnetic:'hanpatsuCross',earth:'earthBrace'}[form];
 return {pose:zone==='wading'||cycle===1||cycle===4?walk:brace,cycle,heavy:zone!=='wading',brace};
}
function marshFX(g,kind,x,width=20,life=36){
 g.ruins.marshFX.push({kind,x,width,life,at:g.frame});
}
function marshIceFooting(g){
 const r=g.ruins,p=g.p;
 if(!r?.marsh)return true;
 if(marshPlatformBelow(g,p))return true;
 if(!onFloor(p)||p.vy>0)return r.iceTakeoff&&!marshWaterLanding(g,p);
 const pool=marshWaterAt(g,p.x,p.y);
 return !pool||Boolean(marshFrozen(g,pool));
}
function freezeMarshWater(g,water,cast=g.p.move){
 const r=g.ruins,f=g.frame;
 if(!water||marshFrozen(g,water))return;
 if((cast?.marshIceEligible??marshIceFooting(g))===false){
  if(!cast||!cast.marshIceMelt){
   if(cast)cast.marshIceMelt=true;
   const x=marshWaterAt(g,g.p.x)?g.p.x:ruinsWorld((water.left+water.right)/2);
   marshFX(g,'iceMelt',x,25,24);g.sound?.('marshSplash');
  }
  return;
 }
 r.frozenWater.push({channel:water.channel,until:f+120});
 marshFX(g,'ice',g.p.x,205,42);g.sound?.('hyochuCreak');
 for(const e of r.colossi){
  if(e.hp&&marshWaterAt(g,e.x,e.y)?.channel===water.channel){
   e.croc.attack=null;e.croc.freeze=f+120;colossusState(g,e,'frozen');
  }
 }
}
function tickMarsh(g){
 const r=g.ruins,f=g.frame,p=g.p;
 r.frozenWater=r.frozenWater.filter(ice=>ice.until>f);
 r.marshFX=r.marshFX.filter(effect=>f-effect.at<effect.life);
 const pool=marshWaterAt(g,p.x,p.y);
 tickMarshDepthLabel(g);
 if(pool&&!marshFrozen(g,pool)&&!marshPlatformBelow(g,p)&&p.move?.form==='fire'&&f%14===0)
  marshFX(g,'fireBubbles',p.x,24,24);
 if(pool&&!marshFrozen(g,pool)&&Math.abs(p.speed)>15&&f%9===0){
  marshFX(g,'step',p.x,15+MARSH_DEPTH[pool.depth].height*.25+Math.abs(p.speed)*.045,25);
  g.sound?.('marshStep',p.face*.17);
 }
 if(r.wadeAirborne&&onFloor(p)&&pool&&!marshFrozen(g,pool)){
  marshFX(g,'splash',p.x,47+MARSH_DEPTH[pool.depth].height*.33,31);g.sound?.('marshStep');
 }
 r.wadeAirborne=!onFloor(p);
 const m=p.move;
 if(m?.form==='ice'&&(['slash','drop','spin','hyper','charge','dragon'].includes(m.id)||pool?.depth==='deep'&&m.id==='combo')&&
  (phase(m,f).state==='Active'||m.landedAt===f)&&!m.marshFreeze){
  const contact=pool??marshWaterAt(g,p.x+(m.dir||p.face)*95,0);
  if(contact){m.marshFreeze=true;freezeMarshWater(g,contact,m);}
 }
 for(const e of r.colossi)tickColossus(g,e);
 for(const e of r.plants)tickMarshPlant(g,e);
 r.marshDrops=r.marshDrops.filter(item=>{
  if(Math.abs(item.x-p.x)>40||p.y>40||p.hp<=0)return true;
  p.hp=Math.min(p.max,p.hp+30);g.marshTeeth=(g.marshTeeth??0)+1;
  g.log('Marsh Colossus tooth recovered · +30 HP');g.sound?.('snakeCure');
  return false;
 });
}
// The painted cypress trunks are the fixed layer. These windows isolate the
// distant canopy and reed beds so the wind never slides the trunks or banks.
const MARSH_BACKDROPS=[
 {groves:[[44,154,183,120],[248,102,216,119],[589,130,264,126],[1038,108,187,115]],
  reeds:[98,169,290,332,459,518,651,784,863,960,1064],mist:341,water:407,light:'204,218,191'},
 {groves:[[163,99,150,108],[305,148,142,146],[699,89,116,85],[841,127,166,135],[1093,157,129,117]],
  reeds:[62,117,185,531,601,696,782,930,1052],mist:321,water:414,light:'161,190,152'},
 {groves:[[60,137,156,135],[292,126,185,105],[525,151,154,117],[770,129,202,105],[1031,153,184,111]],
  reeds:[76,132,205,900,974,1049,1097],mist:293,water:368,light:'185,213,208'}
];
const marshGroveCache=new WeakMap();
function marshGroveLayers(image,setting){
 if(marshGroveCache.has(image))return marshGroveCache.get(image);
 const sx=image.width/W,sy=image.height/(H*.89);
 const layers=setting.groves.map(([x,y,rx,ry])=>{
  const left=Math.max(0,Math.floor(x-rx)),top=Math.max(0,Math.floor(y-ry));
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(Math.min(W,x+rx)-left);canvas.height=Math.ceil(Math.min(H*.89,y+ry)-top);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,left*sx,top*sy,canvas.width*sx,canvas.height*sy,0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation='destination-in';
  ctx.translate(x-left,y-top);ctx.scale(rx,ry);
  const soft=ctx.createRadialGradient(0,0,0,0,0,1);
  soft.addColorStop(0,'#000');soft.addColorStop(.58,'#000d');soft.addColorStop(1,'#0000');
  ctx.fillStyle=soft;ctx.fillRect(-1,-1,2,2);
  return {canvas,left,top};
 });
 marshGroveCache.set(image,layers);return layers;
}
function paintMarshBackground(c,g){
 const index=g.ruins.area,img=art.marsh?.[index]?.image,setting=MARSH_BACKDROPS[index];
 const f=g.visualFrame;
 if(!img||!setting){c.fillStyle='#344b3e';c.fillRect(0,0,W,H);return;}
 c.drawImage(img,0,0,W,H*.89);
 const gust=Math.sin(f*.042)*.6+Math.sin(f*.018+1.6)*.4;
 for(const [i,{canvas,left,top}] of marshGroveLayers(img,setting).entries()){
  const wind=(gust*.69+Math.sin(f*.047+i*1.72)*.31)*(index===2?4:6);
  for(let row=0;row<8;row++){
   const start=Math.floor(canvas.height*row/8),end=Math.floor(canvas.height*(row+1)/8),h=end-start;
   const shift=wind*(1-row/8)**1.43;
   c.drawImage(canvas,0,start,canvas.width,h,left+shift,top+start,canvas.width,h);
  }
 }
 for(const [i,x] of setting.reeds.entries()){
  const ground=setting.water+Math.sin(x*.013+i)*19;
  marshReeds(c,x,ground,9+ruinsNumber(i,index+19)*16,f*.06+i*.43,false,i+72);
 }
 for(let i=0;i<8;i++){
  const radius=164+(i%4)*52,thickness=12+(i%3)*15;
  const speed=.15+.042*i,x=((i*203+f*speed)%(W+radius*2))-radius;
  const y=setting.mist+(i-2)*16+Math.sin(f*.016+i)*8;
  c.save();c.translate(x,y);c.scale(1,thickness/radius);
  const mist=c.createRadialGradient(0,0,0,0,0,radius);
  mist.addColorStop(0,rgb(setting.light,.14+i%3*.045));
  mist.addColorStop(.47,rgb(setting.light,.09));mist.addColorStop(1,rgb(setting.light,0));
  ellipse(c,0,0,radius,radius,mist);c.restore();
 }
 paintMarshBackgroundReflections(c,setting,f,index);
 // Rain is faint behind the actors and varies by distance.
 for(let band=0;band<3;band++){
  c.beginPath();
  for(let i=band;i<92;i+=3){
   const scale=ruinsNumber(i,43),x=(i*167+f*(.36+band*.18))%(W+16)-8;
   const y=((i*59+f*(5+band*2+scale*2))%(setting.water+35))-35;
   c.moveTo(x,y);c.lineTo(x+2+band,y+7+band*3+scale*7);
  }
  c.lineWidth=.48+band*.15;c.strokeStyle=rgb('202,228,209',.06+band*.037);c.stroke();
 }
}
function paintMarshBackgroundReflections(c,setting,f,index){
 for(let band=0;band<3;band++){
  c.beginPath();
  for(let i=band;i<45;i+=3){
   const u=ruinsNumber(i,index+27),o=ruinsNumber(i,67);
   const x=(u*W+f*(.12+band*.055))%W,y=setting.water+6+o*87;
   const length=11+o*57,dy=Math.sin(f*.065+i)*1.1;
   c.moveTo(x,y);c.quadraticCurveTo(x+length*.48,y+dy,x+length,y-dy*.31);
  }
  c.lineWidth=.6+band*.24;c.strokeStyle=rgb(setting.light,.06+band*.035);c.stroke();
 }
}
const marshWaterRunCache=new WeakMap();
function marshWaterRuns(area){
 if(!marshWaterRunCache.has(area)){
  const runs=new Map();
  for(const pool of area.water){
   if(!runs.has(pool.channel))runs.set(pool.channel,[]);
   runs.get(pool.channel).push(pool);
  }
  marshWaterRunCache.set(area,[...runs.values()]);
 }
 return marshWaterRunCache.get(area);
}
// Water is one flat surface on the fighters' plane (2.5D). Depth is how far a
// wader sinks below that surface, not how high the water stands above the floor.
const MARSH_SURFACE_LIFT=4;
const marshRunAt=(g,x)=>marshWaterRuns(g.ruins.areaInfo).find(pools=>x>=pools[0].left-18&&x<=pools.at(-1).right+18);
function marshDepthAt(g,x,run=marshRunAt(g,x)){
 if(!run?.length)return 0;
 let depth=0;
 for(let i=-2;i<=2;i++){
  const at=x+i*6,pool=run.find(q=>at>=q.left&&at<q.right);
  if(pool)depth+=MARSH_DEPTH[pool.depth].height*(3-Math.abs(i));
 }
 return depth/9;
}
function marshWaterline(g,x,run=marshRunAt(g,x)){
 const depth=marshDepthAt(g,x,run);
 if(!depth)return FLOOR;
 return FLOOR-MARSH_SURFACE_LIFT*Math.min(1,depth/13)+Math.sin(x*.085+g.visualFrame*.067)*Math.min(.85,depth*.008);
}
function marshSurfaceRim(g,run){
 const a=run[0].left-18,b=run.at(-1).right+18,w=b-a;
 const count=Math.ceil(w/5);
 return Array.from({length:count+1},(_,i)=>{
  const x=a+i*w/count;return [x,marshWaterline(g,x,run)];
 });
}
function marshReeds(c,x,y,size,phase,front,seed){
 c.save();c.translate(x,y);
 const tones=front?['#25372b','#384934','#727c46']:['#3a4c38','#596747','#87916a'];
 for(let j=0;j<8;j++){
  const dx=(ruinsNumber(j,seed)-.5)*size;
  const len=size*(.35+ruinsNumber(j+6,seed)*.68);
  const bend=dx*.72+Math.sin(phase+j*.53)*size*.08;
  c.beginPath();c.moveTo(dx*.38,0);c.quadraticCurveTo(dx,-len*.71,bend,-len);
  c.strokeStyle=tones[j%3];c.lineWidth=front?2.1:1.25;c.stroke();
  if(j%3===0)ellipse(c,bend,-len,1.7,size*.097,front?'#57462c':'#7d6950');
 }
 c.restore();
}
function marshKnee(c,x,y,w,h){
 const image=art.marshProps?.stump?.image;
 if(image){c.drawImage(image,x-w*1.17,y-h,w*2.34,h+4);return;}
 const shade=c.createLinearGradient(x-w,y,x+w,y-h);
 shade.addColorStop(0,'#211f17');shade.addColorStop(.38,'#55513b');shade.addColorStop(.74,'#796b4d');shade.addColorStop(1,'#434f37');
 c.beginPath();c.moveTo(x-w*1.25,y+1);
 c.bezierCurveTo(x-w*.73,y-h*.16,x-w*.38,y-h*.89,x-w*.12,y-h);
 c.bezierCurveTo(x+w*.42,y-h*1.06,x+w*.37,y-h*.48,x+w*1.16,y+1);
 c.fillStyle=shade;c.fill();
 stroke(c,x-w*.24,y-h*.76,x-w*.53,y-2,'#27271ec9',1.4);
 stroke(c,x+w*.10,y-h*.82,x+w*.40,y-5,'#a18a5959',1);
}
function paintMarshBanks(c,g,front){
 const f=g.visualFrame,r=g.ruins;
 if(!front){
  const bank=c.createLinearGradient(0,FLOOR-35,0,H);
  bank.addColorStop(0,'#3d3a2700');bank.addColorStop(.40,'#4a4b35b0');
  bank.addColorStop(.78,'#383a28eb');bank.addColorStop(1,'#242c21');
  c.fillStyle=bank;c.fillRect(0,FLOOR-35,W,H-FLOOR+35);
  for(let i=0;i<174;i++){
   const x=ruinsNumber(i,8)*W,y=FLOOR-8+ruinsNumber(i,11)*57,w=2+ruinsNumber(i,3)*18;
   const puddle=marshWaterAt(g,ruinsWorld(x));
   ellipse(c,x,y,w,1+ruinsNumber(i,4)*2,rgb(puddle?'62,69,43':'149,132,89',.09+ruinsNumber(i,5)*.20));
   if(i%7===0&&!puddle)marshReeds(c,x,y-4,9+ruinsNumber(i,6)*19,f*.037,false,i+1);
  }
  for(const x of [68,187,928,1070]){
   const xx=(x+r.area*17)%W,yy=FLOOR-6;
   marshKnee(c,xx,yy,6+x%9,16+x%23);
   poly(c,[[xx-1,yy-3],[xx-18,yy+1],[xx-26,yy+10]],'#4c4a33',4);
  }
  return;
 }
 for(const [i,base] of [12,154,386,738,999,1110].entries()){
  const x=(base+r.area*27)%W,y=FLOOR+23+i%3*11;
  marshReeds(c,x,y,17+i%4*9,f*.031,true,i+41);
  if(i%2===0)marshKnee(c,x+17,y+3,7+i,19+i*2);
 }
 for(const anchor of [8,W-16]){
  for(let i=0;i<15;i++){
   const x=anchor+(ruinsNumber(i,anchor)-.5)*63,tip=FLOOR-108+ruinsNumber(i,2)*65;
   c.beginPath();c.moveTo(x,tip-33);c.quadraticCurveTo(x+Math.sin(f*.024+i)*10,tip-12,x+4,tip);
   c.strokeStyle=rgb('72,84,47',.24+ruinsNumber(i,9)*.31);c.lineWidth=1.1+i%2;c.stroke();
  }
 }
}
function paintMarshWater(c,g,run){
 const r=g.ruins,f=g.visualFrame,ice=marshFrozen(g,run[0]),crest=marshSurfaceRim(g,run);
 const a=crest[0][0],b=crest.at(-1)[0],w=b-a;
 for(let x=a;x<b;x+=5){
  const edge=reactionEase(clamp(Math.min((x-a)/62,(b-x)/62),0,1));
  const depth=(marshDepthAt(g,x-24,run)+marshDepthAt(g,x+2.5,run)+marshDepthAt(g,x+24,run))/3;
  const deep=clamp(depth/111,0,1),y=FLOOR-14;
  // murky, flat water: thin sheen at the surface, thickening toward the viewer
  const water=c.createLinearGradient(0,y,0,FLOOR+70);
  const color=ice?'141,180,185':'44,58,40';
  water.addColorStop(0,rgb(color,0));
  water.addColorStop(.17,rgb(ice?'190,222,224':'120,138,104',edge*(ice?.35:.18+deep*.14)));
  water.addColorStop(.24,rgb(color,edge*(ice?.3:.5+deep*.25)));
  water.addColorStop(.8,rgb(ice?'103,154,158':'48,60,38',edge*(ice?.42:.62+deep*.22)));
  water.addColorStop(1,rgb(color,0));
  c.fillStyle=water;c.fillRect(x,y,5.25,FLOOR+70-y);
  if(r.area===1&&!ice){
   // Water is a foreground surface here. Fade the boundary, then cover the submerged background.
   const lip=FLOOR-MARSH_SURFACE_LIFT+9,murk=c.createLinearGradient(0,lip-7,0,FLOOR+42);
   const cover=clamp(edge*1.35,0,1),plunge=clamp(35/(FLOOR+49-lip),.17,.73);
   murk.addColorStop(0,rgb('46,60,44',0));
   murk.addColorStop(plunge,rgb('48,62,43',cover));
   murk.addColorStop(.69,rgb('50,65,44',cover));
   murk.addColorStop(.85,rgb('54,65,41',cover*.88));
   murk.addColorStop(1,rgb('51,60,37',0));
   c.fillStyle=murk;c.fillRect(x,lip-7,5.25,FLOOR+49-lip);
  }
 }
 for(let j=0;j<32;j++){
  const x=a+((ruinsNumber(j,31)*w+f*(ice?0:.15))%w);
  const surface=marshWaterline(g,x,run),y=surface+ruinsNumber(j,a)*Math.max(0,FLOOR+13-surface);
  const curl=Math.sin(f*.051+j*.55),length=5+ruinsNumber(j,73)*35;
  stroke(c,x,y,x+length,y+curl*.66,ice?'#d1e3db59':'#bcc7a23b',.7+ruinsNumber(j,2)*.4);
  if(!ice&&j%5===0){
   for(let k=0;k<5;k++)ellipse(c,x+k*3+curl,y+Math.sin(k)*1.7,1.6,1,k%2?'#929b51a0':'#646b36af');
   if(j%10===0){
    ellipse(c,x+9,y+2,6.6,2.55,'#73804aaa');
    poly(c,[[x+9,y+2],[x+15,y-1],[x+18,y+0.4]],null,1,'#465540ac');
   }
  }
  if(r.area>0&&!ice&&j%9===0){
   const age=((f+j*13)%63)/63;
   c.beginPath();c.ellipse(x,y,2+age*13,1+age*3,0,0,Math.PI*2);
   c.strokeStyle=rgb('202,217,179',(1-age)*.57);c.stroke();
  }
 }
 if(r.area===1&&!ice){
  for(let i=0;i<12;i++){
   const x=a+w*(.07+i*.077)+Math.sin(f*.025+i)*12;
   const y=marshWaterline(g,x,run)+24+(i%4)*9;
   ellipse(c,x,y,18+ruinsNumber(i,18)*33,1.9+ruinsNumber(i,7)*2,'#9baf8728');
  }
 }
 if(ice){
  for(let i=0;i<29;i++){
   const x=a+ruinsNumber(i,32)*w,y=marshWaterline(g,x,run)+ruinsNumber(i,41)*18;
   const spread=12+ruinsNumber(i,4)*26;
   const facets=[[x-7,y],[x+spread*.4,y-2],[x+spread,y+6],[x+spread*.35,y+11]];
   poly(c,facets,'#c8e6e466',.8,i%3?'#bfd9ce29':'#92bcc638');
   poly(c,[[x+spread*.4,y-2],[x+spread*.35,y+6],[x+spread*.35,y+11],[x+spread*.77,y+16]],'#e0f3dd76',.8);
  }
 }
 if(ice)poly(c,crest,'#d2ece965',1);
 for(let i=0;i<3;i++){
  const x=a+w*(.24+i*.27)+Math.sin(f*.013+i)*24,y=FLOOR-9-i*6;
  const fog=c.createRadialGradient(x,y,0,x,y,w*.18);
  fog.addColorStop(0,'#c5cbb026');fog.addColorStop(1,'#c5cbb000');
  ellipse(c,x,y,w*.18,6+i*3,fog);
 }
}
function marshActorSurface(g,actor){
 if(marshPlatformBelow(g,actor))return null;
 const pool=marshWaterAt(g,actor.x,actor.y);
 if(!pool||marshFrozen(g,pool)&&!actor.croc)return null;
 const x=ruinsLocal(actor.x);
 return {x,y:marshWaterline(g,x),depth:pool.depth,pool};
}
function clipMarshCombat(c,g){
 if(!g.ruins?.marsh)return;
 c.beginPath();c.moveTo(-W,-H);c.lineTo(W*2,-H);c.lineTo(W*2,H);
 for(let x=W;x>=0;x-=4){
  const pool=marshWaterAt(g,ruinsWorld(x));
  c.lineTo(x,pool&&!marshFrozen(g,pool)?marshWaterline(g,x):H);
 }
 c.lineTo(-W,H);c.closePath();c.clip();
}
function paintMarshActor(c,g,actor,draw){
 if(actor.croc){draw();return;}
 // Rivers outside the marsh (the jungle rapids) use the same wading look.
 if(!g.ruins?.marsh&&g.ruins?.wadeDepth){
  const x=ruinsLocal(actor.x),sink=Math.max(0,g.ruins.wadeDepth(x)-Math.max(0,actor.y));
  if(sink>1){
   const y=FLOOR-4,render=()=>{c.translate(0,sink);draw();};
   c.save();c.beginPath();c.rect(-W,-H,W*3,H+y);c.clip();render();c.restore();
   c.save();c.beginPath();c.rect(-W,y,W*3,H-y);c.clip();
   c.globalAlpha*=sink>90?.08:sink>60?.13:.22;c.filter='brightness(.5) sepia(.5) hue-rotate(60deg)';render();c.restore();
   const f=g.visualFrame;
   for(let i=0;i<2;i++){const u=((f+i*11)%39)/39;
    c.beginPath();c.ellipse(x,y+1,25+u*21,2.4+u*4.4,0,0,Math.PI*2);c.strokeStyle=rgb('214,228,205',(1-u)*.55);c.lineWidth=1.2;c.stroke();}
   return;
  }
  draw();return;
 }
 const water=g.ruins?.marsh?marshActorSurface(g,actor):null;
 if(!water){
  const ice=g.ruins?.marsh&&marshWaterAt(g,actor.x,actor.y);
  if(ice&&marshFrozen(g,ice)&&!actor.croc&&!marshPlatformBelow(g,actor)){
   c.save();c.translate(0,marshWaterline(g,ruinsLocal(actor.x))-FLOOR);draw();c.restore();
  }else draw();
  return;
 }
 const {x,y,depth}=water,f=g.visualFrame;
 if(actor.snake?.state==='hidden')return;
 if(actor.snake&&actor.hp&&!actor.snake.up&&(!actor.snake.attack||actor.snake.attack.id==='ankle')){
  paintMarshSnakeSwim(c,g,actor,x,y);return;
 }
 // Wading: the body sinks below the flat surface by the water's depth (minus any
 // jump height), so knee-, waist- and chest-deep water hide that much of her.
 // A rearing snake comes partway up out of the water instead.
 const deepHere=marshDepthAt(g,x);
 const rise=actor.snake?{shallow:0,wading:18,waist:34,deep:44}[depth]:0;
 const sink=Math.max(0,deepHere-Math.max(0,actor.y)-rise);
 const render=()=>{c.translate(0,sink);draw();};
 c.save();c.beginPath();c.rect(-W,-H,W*3,H+y);c.clip();render();c.restore();
 // what is under the surface stays faintly visible through murky water
 const murk={shallow:.3,wading:.2,waist:.13,deep:.08}[depth];
 if(murk&&sink>2){
  c.save();c.beginPath();c.rect(-W,y,W*3,H-y);c.clip();
  c.globalAlpha*=murk;c.filter='brightness(.55) sepia(.6) hue-rotate(35deg) saturate(.8)';render();c.restore();
 }
 if(!actor.hp)return;
 if(actor===g.p){
  const silt=c.createRadialGradient(x,y+3,0,x,y+3,44);
  silt.addColorStop(0,'#a6aa6c58');silt.addColorStop(.43,'#767b4d48');silt.addColorStop(1,'#686d4100');
  ellipse(c,x,y+4,44,7,silt);
 }
 const radius=actor.snake?19:25;
 for(let i=0;i<2;i++){
  const u=((f+i*11)%39)/39;
  c.beginPath();c.ellipse(x,y+1,radius+u*21,2.4+u*4.4,0,0,Math.PI*2);
  c.strokeStyle=rgb('208,221,179',(1-u)*.57);
  c.lineWidth=1.2;c.stroke();
 }
}
function paintMarshSnakeSwim(c,g,e,x,y){
 const f=g.visualFrame,dir=e.face,phase=f*.22;
 c.save();c.beginPath();
 c.moveTo(x-dir*87,y-1);c.quadraticCurveTo(x-dir*27,y-6,x+dir*27,y-12);
 c.lineTo(x+dir*95,y-34);c.lineTo(x+dir*104,y+1);c.lineTo(x-dir*90,y+1);c.closePath();c.clip();
 if(e.snake.coldUntil>g.frame)c.filter='brightness(1.13) saturate(.9) hue-rotate(24deg)';
 snakeCel(c,'slither',x,y+9+Math.sin(phase)*1.5,dir<0,{wave:3.5,phase});c.restore();
 for(let j=0;j<2;j++){
  const points=Array.from({length:31},(_,i)=>{
   const u=i/30,xx=x+dir*(47-u*144);
   return [xx,y+4+j*3+Math.sin(u*11-phase)*(1+u*5)];
  });
  poly(c,points,j?'#526f6894':'#c6dec7a0',j?.95:1.55);
  if(!j){const [hx,hy]=points[0];ellipse(c,hx,hy,7,1.9,'#d7e5cd77');}
 }
}
function paintMarshGround(c,g,offset,front=false){
 const r=g.ruins,f=g.visualFrame;
 paintMarshBanks(c,g,front);
 if(!front){
  for(const run of marshWaterRuns(r.areaInfo))paintMarshWater(c,g,run);
  paintMarshPlatforms(c,g);
 }
 if(front){
  const stone=r.areaInfo.iceGem;
  if(stone){
   ellipse(c,stone,FLOOR+1,16,4,'#1b2c28b0');
   paintElementGem(c,'ice',stone,FLOOR-20+Math.sin(f*.078)*3,28);
   if(Math.abs(ruinsLocal(g.p.x)-stone)<72)text(c,'UP · ICE STONE',stone,FLOOR-62,12,'#bcf1ff','center',true);
  }
  paintMarshMoss(c,g);
  paintMarshR2Spots(c,g);
  paintReinaBleeding(c,g,offset);
  for(const q of r.marshFX)paintMarshSplash(c,g,offset,q);
  for(const item of r.marshDrops){
   const x=item.x-offset,y=FLOOR-18+3*Math.sin(f*.14);
   c.save();c.shadowColor='#ffeea6';c.shadowBlur=14;
   poly(c,[[x-7,y-5],[x+8,y-7],[x+4,y+8],[x,y+11],[x-2,y+2]],'#cbbf8e',1.4,'#fff0ab');c.restore();
  }
  if(r.done)text(c,'MIRKMIRE MARSH CLEARED',560,FLOOR-158,24,'#f5e8b0','center',true);
  else if(r.area<2)poly(c,[[1036,FLOOR-79],[1046,FLOOR-70],[1036,FLOOR-61]],'#e6c785',2);
 }
}
function paintMarshSplash(c,g,offset,q){
 const u=clamp((g.frame-q.at)/q.life,0,1),x=q.x-offset,pool=marshWaterAt(g,q.x),y=pool?marshWaterline(g,x):FLOOR-2;
 if(q.kind==='fireBubbles'){
  for(let i=0;i<5;i++){
   c.beginPath();c.arc(x+(i-2)*(4+u*5),y+5-i%2*4-u*6,.8+i*.35+u*1.5,0,Math.PI*2);
   c.lineWidth=.85;c.strokeStyle=rgb('201,215,179',(1-u)*.55);c.stroke();
  }
  return;
 }
 if(q.kind==='iceMelt'){
  for(let i=0;i<8;i++){
   const drift=(i-3.5)*(3+u*5);
   ellipse(c,x+drift,y-3-Math.sin(u*Math.PI)*(5+i%3*3),2+u*6,1+u*3,rgb('200,232,224',(1-u)*.25));
  }
  return;
 }
 const tint=q.kind==='ice'?'188,241,251':q.kind==='arc'?'255,238,136':q.kind==='dust'?'168,145,99':'180,216,190';
 if(q.kind==='arc'){
  const points=Array.from({length:21},(_,i)=>[x+(i-10)*q.width*.1,y-9-ruinsNumber(i,q.at)*19]);
  poly(c,points,rgb(tint,(1-u)*.36),8);poly(c,points,rgb('255,249,193',1-u),2);return;
 }
 for(let i=0;i<(q.kind==='step'?8:24);i++){
  const dir=Math.cos(i*12.12),rise=ruinsNumber(i,q.at),dx=dir*q.width*u*(.47+rise*.66);
  const dy=Math.sin(Math.PI*u)*rise*q.width*.62;
  stroke(c,x+dx,y-dy,x+dx-dir*3,y-dy+2+rise*7,rgb(tint,(1-u)*.83),1.2+rise*2);
 }
}
const MARSH_NUMBER=Object.freeze({chain:12,life:44,fade:14});
function marshDamageNumber(g,target,amount,which){
 const live=g.effects.filter(f=>f.kind==='number'&&f.marshTarget===target);
 const current=live.findLast(f=>g.frame-f.start<=MARSH_NUMBER.chain);
 if(current){
  current.amount=Math.round((current.amount+amount)*100)/100;
  current.start=g.frame;
  current.hits++;
  return;
 }
 let slot=0;
 while(live.some(f=>f.slot===slot))slot++;
 const height=which==='hero'?REINA_STANDING_HEIGHT+11:enemyHeight(target)+18;
 g.fx('number',target.x,target.y+height,{amount,which,life:MARSH_NUMBER.life,marshTarget:target,
  birth:g.frame,height,slot,hits:1,side:slot===0?0:Math.ceil(slot/2)*(slot%2?27:-27),lift:slot*27});
}
function paintMarshDamageNumber(c,g,f,offset){
 const x=f.marshTarget.x-offset+f.side;
 const water=marshActorSurface(g,f.marshTarget);
 const top=Math.min(FLOOR-f.marshTarget.y-f.height,water?water.y-25:FLOOR);
 const y=top-f.lift-Math.min(24,(g.frame-f.birth)*.55);
 const left=f.life-(g.frame-f.start);
 c.save();c.globalAlpha=clamp(left/MARSH_NUMBER.fade,0,1);
 const size=f.hits>1?25:22,amount=Math.round(f.amount);
 c.font='bold '+size+'px sans-serif';c.textAlign='center';
 c.lineWidth=3;c.strokeStyle='#1c2119';c.strokeText('−'+amount,x,y);
 text(c,'−'+amount,x,y,size,f.which==='hero'?'#ffe9d0':'#fff2bd','center',true);
 if(f.hits>1)text(c,'×'+f.hits,x,y+15,11,'#f9e0a5','center',true);
 c.restore();
}
function paintMarshDebug(c,g,offset){
 const zoneColor={shallow:'#9ce682',wading:'#4edcc7',waist:'#68a7ff',deep:'#d39aff'};
 c.save();
 for(const zone of g.ruins.areaInfo.water){
  const {left,right,depth}=zone,level=FLOOR-MARSH_DEPTH[depth].height,color=zoneColor[depth];
  c.strokeStyle=color;c.fillStyle=color+'20';c.lineWidth=1.5;
  c.fillRect(left,level,right-left,FLOOR-level);
  c.strokeRect(left,level,right-left,FLOOR-level);
  text(c,depth==='wading'?'knee':depth,(left+right)/2,FLOOR+19,10,color,'center',true);
 }
 for(const platform of g.ruins.platforms){
  const y=FLOOR-platform.current,color=marshPlatformSolid(platform)?'#ffda97':'#b79766';
  stroke(c,platform.left,y,platform.right,y,color,2);
  text(c,platform.kind,(platform.left+platform.right)/2,y-6,10,color,'center',true);
 }
 const draw=(bounds,color)=>{
  if(!bounds)return;
  const x=bounds.left-offset,y=FLOOR-bounds.top,w=bounds.right-bounds.left,h=bounds.top-bounds.bottom;
  c.strokeStyle=color;c.fillStyle=color+'28';c.lineWidth=1.5;
  c.strokeRect(x,y,w,h);c.fillRect(x,y,w,h);
 };
 paintSnakeDebug(c,g,offset);
 for(const e of g.ruins.plants){
  if(e.hp>0)draw({left:e.x-47,right:e.x+47,bottom:e.y,top:e.y+148},'#66ff8e');
  draw(marshPlantHitbox(g,e),'#ff6672');
  if(e.hp>0)text(c,e.plant.attack?.id??e.plant.variety,e.x-offset,FLOOR-154,11,'#f3ffc7','center',true);
 }
 for(const e of g.ruins.colossi){
  draw(colossusHurtbox(e),'#66ff8e');
  draw(colossusAttackBounds(g,e),'#ff6672');
  if(e.hp)text(c,e.croc.attack?.id??e.croc.state,e.x-offset,FLOOR-COLOSSUS.height-9,12,'#f3ffc7','center',true);
 }
 for(const q of g.projectiles){
  const sx=q.radius??7,sy=q.height??5;
  draw({left:q.x-sx,right:q.x+sx,bottom:q.y-sy,top:q.y+sy},'#ff6672');
 }
 const mph=Math.round(g.ruins.motion.speed*100),rules=marshPlayerRules(g);
 round(c,W-239,18,217,45,6,'#112218dc');
 text(c,'MARSH DEBUG',W-224,35,11,'#f9e5b9','left',true);
 text(c,'Speed '+mph+'% · '+rules.zone,W-224,53,13,'#c8edd7','left',true);
 c.restore();
}
function paintMarshHUD(c,g){
 const r=g.ruins,p=g.p,form=g.currentGem(),depth=r.depthLabel.value;
 round(c,22,17,260,74,8,'#172a24ef');
 text(c,'REINA',38,42,15,'#fff0d0','left',true);
 text(c,form.toUpperCase(),266,42,12,'#f1d699','right',true);
 bar(c,38,51,228,p.hp/p.max,'#a4d278');
 text(c,Math.ceil(p.hp)+' / '+p.max+' HP',38,75,13,'#f5eccf','left',true);
 const status=depth==='dry'?'Dry':depth==='frozen'?'Frozen surface':MARSH_DEPTH[depth].name;
 text(c,status,266,75,12,'#bfe7da','right',true);
 round(c,325,17,470,82,8,'#172a24ed');
 text(c,'MIRKMIRE MARSH  /  '+(r.area+1)+' OF 3',560,40,13,'#ddc997','center',true);
 text(c,r.areaInfo.name,560,72,27,'#fff0d0','center',true);
 round(c,170,H-63,780,37,7,'#172a24ee');
 text(c,r.done?'Marsh cleared.':r.areaInfo.note,560,H-39,15,'#f3e9cd','center');
 paintSnakeHUD(c,g);paintReinaBleedHUD(c,g);
 if(r.respawn){
  c.fillStyle=rgb('4,12,8',clamp((g.frame-r.respawn.start)/13,0,.8));c.fillRect(0,0,W,H);
 }
}
