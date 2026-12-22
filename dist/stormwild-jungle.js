const jungleLedge=(left,right,top,kind='canopy')=>ruinsStone(left,right,top,kind,top-18);
const junglePool=(left,right,depth,channel)=>({left,right,depth,channel});
// Each trunk is a vertical path for Chromashade. Offsets run from the bark into cover.
const CHROMASHADE_TREES=[{x:266,side:1},{x:854,side:-1}].map(({x,side})=>{
 const heights=side===1?[78,158,234]:[81,154,231];
 const branches=heights.map((top,i)=>{
  const dir=i===1?-side:side,tip=x+dir*[186,191,204][i];
  return {...jungleLedge(Math.min(x,tip),Math.max(x,tip),top,'bough'),dir,marshPlatform:true};
 });
 const hides=[{x,y:0},...branches.map(b=>({x:x+b.dir*52,y:b.top}))];
 return {x,side,branches,hides,bush:{x:x-side*92,y:0}};
});
const STORMWILD_AREAS=[
 {name:'Stormbreak Trail',storm:'drizzle',hint:'Double jump onto the bridge for Cloudroot Span or stay low for Snare Hollow.',
  cover:[[40,188],[672,815]],vines:[],fork:11,
  pits:[[290,376,false],[816,937,true]],brambles:[[492,548,false],[640,681,false]],
  upper:[jungleLedge(122,440,162,"trunk"),jungleLedge(490,786,198,"trunk"),jungleLedge(830,1120,179,"trunk")],
  gems:[[105,'fire'],[211,'ice'],[632,'storm']],enemies:[['spitter',751,0]],targets:[[413,0],[752,0]]},
 {name:'Snare Hollow',storm:'downpour',dark:[165,977],flecks:[322,548,865],hint:'Use light shafts, lightning or Fire Form to spot enemies below the canopy.',
  cover:[[45,172],[631,754]],vines:[],pits:[[713,809,false]],
  upper:[],
  traps:[[308,365,true],[573,609,false],[861,860,false]],gems:[[95,'magnetic'],[205,'storm'],[251,'fire']],
  enemies:[['jacket',538,218],['jacket',817,250],['venom',916,0]],targets:[[352,0],[779,0]]},
 {name:'Thunder Rapids',storm:'downpour',hint:'Jump from rock to rock. Leap over the breaking waves before they sweep you off.',
  cover:[[35,144],[1000,1115]],vines:[],upper:[],
  river:{left:206,right:935,stones:[[319,94,36],[445,88,52],[570,94,35],[695,96,50],[824,92,31]]},
  water:[junglePool(206,370,'shallow','rapids'),junglePool(370,530,'waist','rapids'),
   junglePool(530,761,'deep','rapids'),junglePool(761,935,'waist','rapids')],
  gems:[[90,'ice'],[157,'storm']],enemies:[['croc',665,0]],targets:[[251,0],[510,0],[760,0]]},
 {name:'Sporefall Grove',storm:'downpour',hint:'Jump repeatedly in quicksand. Heavy impacts can open a hidden cave.',
  cover:[[45,186],[490,588]],vines:[[572,-122,0]],
  upper:[],
  sand:[[284,411,355],[715,838,768]],sinkhole:[548,617],
  fungi:[[227,0,'bile'],[470,0,'dream'],[664,0,'bile'],[897,0,'dream'],[1010,0,'dream']],
  gems:[[103,'earth'],[158,'fire'],[215,'ice']],enemies:[['poisonous',966,0],['constrictor',655,0]],
  targets:[[296,0],[685,0],[938,0]]},
 {name:'Mudslide Run',plate:13,storm:'tempest',hint:'Sprint for the ravine.',mud:true,
  cover:[],vines:[],upper:[],targets:[]},
 {name:'Emerald Hollow',plate:11,ground:412,deep:true,storm:'downpour',hint:'Double jump onto the bridge for Sunbird Shrine or follow the forest floor to Sinking Basin.',
  cover:[[0,105],[1018,1120]],vines:[],fork:12,upper:[jungleLedge(159,491,162,'trunk'),jungleLedge(540,780,176,'trunk'),jungleLedge(828,1120,189,'trunk')],gems:[[116,'ice']],enemies:[['venom',783,0]],targets:[]},
 {name:'Sinking Basin',plate:12,ground:405,deep:true,storm:'downpour',hint:'Jump the bubbling sand. Tap Jump repeatedly to escape or use Earth R2 to harden it.',
  cover:[[0,105],[1018,1120]],vines:[],upper:[],sand:[[287,437,355],[647,838,746]],gems:[[139,'earth']],targets:[]},
 {name:'Gale Pass',plate:7,ground:424,storm:'tempest',hint:'Watch the open trail for venom and lightning.',
  cover:[[35,147],[936,1080]],vines:[],
  upper:[],
  gems:[[98,'storm'],[249,'ice']],enemies:[['spitter',684,0],['jacket',926,218]],targets:[[336,0],[489,0],[749,0],[932,0]]},
 {name:'Twinveil Falls',plate:8,ground:416,storm:'downpour',hint:'Jump over the flood when lightning hits. A strike can electrify the entire pool.',
  cover:[[34,151],[935,1098]],vines:[],
  upper:[],
  water:[junglePool(319,781,'shallow','twinveil')],gems:[[93,'ice'],[233,'storm']],
  enemies:[['venom',559,0],['carnivorous',895,0]],targets:[[351,0],[576,0],[752,0]]},
 {name:'Tempest Gate',plate:9,ground:410,storm:'tempest',hint:'Stand near a strike in Storm Form to restore energy for Heaven’s Call.',
  cover:[[54,149],[963,1102]],vines:[],
  upper:[],
  traps:[[684,750,false]],gems:[[96,'storm'],[263,'fire']],enemies:[['constrictor',643,0],['jacket',874,196]],
  targets:[[296,0],[435,0],[601,0],[867,0]]},
 {name:'Storm Crown',plate:6,storm:'tempest',hint:'A nearby strike refuels Storm Form. Press R2 to use the charge under open sky.',
  cover:[[37,145],[495,620]],vines:[],
  upper:[],
  water:[junglePool(331,441,'shallow','crown-west'),junglePool(724,844,'shallow','crown-east')],
  gems:[[101,'storm'],[157,'ice']],enemies:[['spitter',397,0],['jacket',682,223],['constrictor',937,0]],
  targets:[[356,0],[561,0],[784,0],[941,0]],next:13},
 {name:'Cloudroot Span',plate:15,ground:458,next:2,storm:'downpour',hint:'Cross the high bridge to Thunder Rapids. Watch the air above the deck.',
  cover:[[0,160],[1010,1120]],vines:[],upper:[],gems:[[134,'storm']],enemies:[['jacket',735,193],['jacket',971,241],['carnivorous',994,0]],targets:[[412,0],[837,0]]},
 {name:'Sunbird Shrine',plate:16,ground:407,next:7,deep:true,storm:'downpour',hint:'Pass the sun disc and dodge the swinging log to reach Gale Pass.',
  cover:[[0,105],[1018,1120]],vines:[],upper:[],traps:[[489,607,false]],gems:[[202,'magnetic']],enemies:[['poisonous',905,0]],targets:[]},
 {name:'Twinveil Hollow',plate:17,storm:'downpour',final:true,trees:CHROMASHADE_TREES,
  hint:'Climb the alternating branches. Watch the leaves for signs of Chromashade.',
  gems:[[135,'fire'],[333,'ice'],[560,'storm'],[787,'magnetic'],[985,'earth']],
  cover:[[125,383],[737,995]],vines:[],targets:[],upper:CHROMASHADE_TREES.flatMap(t=>t.branches)}
].map((a,i)=>{
 if(!a.plate)a.plate=i+1;
 const cuts=[...(a.pits??[]).map(p=>p.slice(0,2)),...(a.river?[[a.river.left,a.river.right]]:[]),
  ...(a.sinkhole?[a.sinkhole]:[])].sort((x,y)=>x[0]-y[0]), lower=[];
 let left=0;
 for(const [lo,hi] of cuts){lower.push(ruinsStone(left,lo));left=hi;}
 lower.push(ruinsStone(left,1120));
 return {...a,screen:i+1,start:73,exit:Infinity,water:a.water??[],stone:[...lower,...a.upper]};
});
const JUNGLE_ART=Object.fromEntries([...STORMWILD_AREAS.map((a,i)=>[i,{src:'assets/jungle-'+(a.plate??i+1)+'.webp'}]),
 ...[['ridge',10],['debris',14]].map(([key,n])=>[key,{src:'assets/jungle-'+n+'.webp'}]),
 ...['bough','whitewater','crest','rock0','rock1','branch','trunk','spiked-log','bramble','bile','dream'].map(name=>[name,{src:'assets/jungle-'+name+'.webp'}])]);
const jungleDepth=(r,x)=>r.areaInfo.water.find(p=>x>=p.left&&x<p.right);
const jungleInside=(x,left,right)=>x>=left&&x<=right;
const jungleMid=range=>(range[0]+range[1])/2;
const jungleFleck=(a,x,y)=>Math.min(...a.flecks.map(fleck=>Math.abs(x-fleck+y*.39)));
const jungleSmooth=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
const JUNGLE_WEATHER={drizzle:{rain:126,interval:600},downpour:{rain:330,interval:360},tempest:{rain:570,interval:180}};
class StormwildRun extends MirkmireRun {
 get jungle(){return true;}
 get areas(){return STORMWILD_AREAS;}
 enter(g,index,entryX=this.areas[index].start){
  super.enter(g,index,entryX);
  const a=this.areaInfo;
  this.snakes=[];this.colossi=[];this.plants=[];this.snakeDrops=[];this.bandageMoss=[];this.platforms=[];
  this.pits=(a.pits??[]).map(([left,right,deep])=>({left,right,deep,mat:jungleLedge(left,right,0,'leafMat'),at:Infinity}));
  this.brambles=(a.brambles??[]).map(([left,right,wall])=>({left,right,wall,hp:3,cut:null,burn:Infinity,touch:undefined,next:0}));
  this.logs=(a.traps??[]).map(([plate,x,chain])=>({plate,x,chain,at:Infinity,last:-Infinity,used:false,ice:0,pause:0,cut:Infinity}));
  this.sands=(a.sand??[]).map(([left,right,vine])=>({left,right,vine,stone:0}));
  this.fungi=(a.fungi??[]).map(([x,y,type])=>({x,y,type,at:Infinity,ready:0,ice:0}));
  this.clouds=[];this.stormFx=[];this.waveHit=-1;this.breakers=[];this.breakerId=0;this.nextSet=0;
  this.branch=new Map();this.climbVine=null;this.riverRide=null;this.secretOpen=false;this.secretReward=false;
  this.call=null;this.hail=null;this.hailReady=0;this.callReady=0;this.torchCharge=100;this.stoneCharge=100;
  this.started=g.frame;this.riverSafe=null;this.lastFloor=true;this.gemUp=false;this.insidePit=null;this.mud=null;this.slideSafe=false;
  if(a.mud)this.mud=new RidgeEscape(g);
  this.storm={state:a.storm,flashAt:-Infinity,skyAt:-Infinity,nextFlash:g.frame+(a.trees?480+Math.floor(241*ruinsNumber(index,49)):63+index*3),thunder:Infinity,
   gustAt:g.frame+620,gustDir:1,gustUntil:0,nextStrike:g.frame+145,strike:null,water:new Map(),litUntil:0};
  g.p.poison=null;g.p.asleep=null;g.p.sinking=null;
  this.chroma=null;delete g.p.chromaHeal;g.p.chromaDisarm=0;
  if(a.trees)chromaSpawn(g,this);
  for(const [kind,x,y] of a.enemies??[]){
   const world=ruinsWorld(x);
   if(kind==='jacket'){
    const e=g.makeYellowJacket(world,g.extraJackets.length);e.y=y;g.extraJackets.push(e);
   }
   else if(kind==='venom')this.snakes.push(makeVenomSnake(g,world,y));
   else if(kind==='spitter'||kind==='constrictor')this.snakes.push(makeSnakeVariant(g,kind,world,y));
   else if(kind==='croc')this.colossi.push(makeMarshColossus(g,world,true));
   else this.plants.push(makeMarshPlant(g,kind,world));
  }
 }
 dryFooting(g,actor){
  const x=ruinsLocal(actor.x);
  return this.solids(g).some(s=>s.kind==='stepStone'&&
   jungleInside(x,s.left,s.right)&&Math.abs(actor.y-s.top)<1.6);
 }
 // Local arena coordinates. Walk to the trunk, climb it, then slip into the leaves.
 canopyPath(from,to){
  const trees=this.areaInfo.trees;
  const tree=trees?.find(t=>t.hides.includes(to)||t.bush===to);
  if(!tree)return [];
  const start=trees.find(t=>t.hides.includes(from)||t.bush===from);
  const path=[];
  if(start)path.push({x:start.x,y:from.y});
  if(start!==tree){
   if(start)path.push({x:start.x,y:0});
   path.push({x:tree.x,y:0});
  }
  path.push({x:tree.x,y:to.y},to);
  return path.filter((p,i)=>p.x!==(path[i-1]??from).x||p.y!==(path[i-1]??from).y);
 }
 sheltered(x,y){
  const a=this.areaInfo;
  if(a.trees)return a.trees.some(tree=>Math.abs(x-tree.x)<118&&y<=tree.branches.at(-1).top);
  return y<-45||y<84&&(a.cover.some(([left,right])=>jungleInside(x,left,right))||
   a.dark&&jungleInside(x,...a.dark)&&jungleFleck(a,x,y)>32);
 }
 solids(g){
  const surfaces=this.areaInfo.stone.filter(s=>(this.branch.get(s)??Infinity)>g.frame);
  for(const pit of this.pits)if(g.frame<pit.at+8||pit.skimming)surfaces.push(pit.mat);
  const river=this.areaInfo.river;
  if(river){
   for(const [x,width,y] of river.stones)surfaces.push(jungleLedge(x-width/2,x+width/2,y,'stepStone'));
  }
  const secret=this.areaInfo.sinkhole;
  if(secret){
   if(!this.secretOpen)surfaces.push(jungleLedge(...secret,0,'sinkhole'));
   else surfaces.push(jungleLedge(secret[0]-46,secret[1]+32,-122,'cave'));
  }
  for(const q of this.sands)if(g.frame<q.stone)surfaces.push(jungleLedge(q.left,q.right,0,'sandStone'));
  for(const log of this.logs)if(g.frame>=log.cut+32)surfaces.push(jungleLedge(log.x-49,log.x+58,36,'trunk'));
  return surfaces;
 }
 travel(g,p,next){
  if(p===g.p){
   const x=ruinsLocal(p.x),bramble=this.brambles.some(b=>b.hp>0&&jungleInside(x,b.left-3,b.right+3)&&p.y<(b.wall?130:42));
   if(this.chroma?.freeze>g.frame)return p.x;
   if(this.chroma?.slow>g.frame)next=p.x+(next-p.x)*.6;
   let scale=this.call?.charged?.5:p.sinking?.2:bramble?.7:1;
   if(!this.sheltered(x,p.y)&&(p.move?.id==='dodge'||p.recoil))scale*=1.25;
   next=p.x+(next-p.x)*scale;
   for(const wall of this.brambles){
    if(!wall.wall||wall.hp<=0||p.y>=126)continue;
    if(x<wall.left&&ruinsLocal(next)>wall.left-8)next=ruinsWorld(Math.max(x,wall.left-8));
    else if(x>wall.right&&ruinsLocal(next)<wall.right+8)next=ruinsWorld(Math.min(x,wall.right+8));
   }
  }
  return super.travel(g,p,next);
 }
 // Local updraft lets heavy armor clear the canopy entrance on the second jump.
 entryLift(p){
  const a=this.areaInfo;
  return a.fork!==undefined&&p.floorY===0&&ruinsLocal(p.x)<a.upper[0].right?176:0;
 }
 catchLedge(g){
  if(this.areaInfo.trees&&g.p.vy>0)return;
  if(this.areaInfo.fork!==undefined&&g.p.y<150)return;
  super.catchLedge(g);
 }
 climb(g,jump=false){
  const p=g.p,x=ruinsLocal(p.x),f=g.frame;
  if(this.climbVine&&jump){this.climbVine=null;p.floorY=-340;p.vy=285;return true;}
  if(!this.climbVine&&g.input.y<-.5&&!p.move&&!p.asleep&&p.stagger<=f&&!this.hang){
   const vine=this.areaInfo.vines.find(([vx,bottom,top])=>Math.abs(vx-x)<30&&p.y>=bottom-9&&p.y<top-4&&
    (bottom>=0||this.secretOpen));
   if(vine){this.climbVine=vine;p.sinking=null;}
  }
  if(this.climbVine){
   const [vx,bottom,top]=this.climbVine;
   if(g.input.y>.5&&p.y<=bottom){this.climbVine=null;return false;}
   p.x=ruinsWorld(vx);p.vy=p.recoil=p.speed=0;
   p.y=p.floorY=clamp(p.y-g.input.y*3.8,bottom,top);
   if(p.y>=top)this.climbVine=null;
   return true;
  }
  return super.climb(g,jump);
 }
 unique(g,pressed){
  if(!pressed){
   if(!this.call)return false;
   if(this.call.charged)this.discharge(g);
   else this.call=null;
   return true;
  }
  const p=g.p,f=g.frame,x=ruinsLocal(p.x),form=g.currentGem(),a=this.areaInfo;
  if(this.mud?.active||p.asleep||p.hp<=0||this.respawn)return true;
  const vine=a.vines.find(([vx,bottom,top])=>Math.abs(vx-x)<=21&&p.y>=bottom-5&&p.y<top-4&&(bottom>=0||this.secretOpen));
  const sand=this.sands.find(q=>jungleInside(x,q.left-54,q.right+54)&&p.y<65&&q.stone<=f);
  const bramble=this.brambles.find(b=>b.hp>0&&p.y<144&&Math.abs(jungleMid([b.left,b.right])-x)<114);
  const chained=this.logs.find(l=>l.chain&&Math.abs(l.x-x)<190&&l.cut===Infinity);
  if(form==='earth'&&sand){
   if(this.stoneCharge<15)return this.notice(g,'Earth charge recovering');
   this.stoneCharge-=15;sand.stone=f+600;p.sinking=null;g.sound?.('earthCrash');return true;
  }
  if(form==='fire'&&bramble){
   if(this.torchCharge<10)return this.notice(g,'Fire charge recovering');
   if(bramble.burn===Infinity){this.torchCharge-=10;bramble.burn=f+120;g.sound?.('ruinsFlame');}
   return true;
  }
  if(form==='magnetic'&&chained){
   const active=chained.at<Infinity;
   if(active&&!chained.holdAt)chained.holdAt=f;
   chained.ice=f+180;g.sound?.('guardJam');return true;
  }
  if(vine&&!this.call){this.climbVine=vine;return true;}
  if(!['ice','storm'].includes(form))return false;
  if(this.sheltered(x,p.y)){g.sound?.('ruinsClick');return this.notice(g,'Find open sky for the storm action');}
  if(p.move||p.down>f||p.stagger>f||this.hang||this.climbVine||p.sinking)return true;
  if(form==='ice'){
   if(f<this.hailReady||p.iceEnergy<15)return this.notice(g,'Hailfall recharging');
   this.spendIce(g);
   const target=g.visibleEnemies().filter(e=>(e.x-p.x)*p.face>=0&&Math.abs(e.x-p.x)<=W/2)
    .sort((l,r)=>Math.abs(l.x-p.x)-Math.abs(r.x-p.x))[0];
   this.hail={hits:[],at:f,x:target?ruinsLocal(target.x):clamp(x+p.face*W/4,32,W-32),hurt:p.hurtAt,cast:true};
   g.sound?.('hyochuStart');return true;
  }
  if(f<this.callReady||p.stormEnergy<20)return this.notice(g,"Heaven’s Call recharging");
  this.call={at:f,hurt:p.hurtAt,charged:false};
  g.sound?.('raikoGather');return true;
 }
 notice(g,text){this.flash={until:g.frame+100,text};return true;}
 spendIce(g){
  g.p.iceEnergy-=15;g.p.iceEnergyUsed=g.frame;this.hailReady=g.frame+360;
 }
 action(g,kind,pressed){
  if(this.riverRide)return true;
  if(this.mud){
   if(pressed&&kind==='jump')this.mud.press(g,this);
   return true;
  }
  const p=g.p,f=g.frame;
  if(kind==='unique'&&p.asleep?.until>f){
   if(pressed)p.asleep.until=Math.max(p.asleep.min,p.asleep.until-13);
   return true;
  }
  if(p.asleep?.until>f){
   if(pressed)p.asleep.until=Math.max(p.asleep.min,p.asleep.until-13);
   return true;
  }
  if(kind==='unique'){
   if(this.respawn||this.snakeHold||this.crocHold||this.plantHold)return true;
   return this.unique(g,pressed);
  }
  if(p.sinking&&pressed){
   if(kind==='jump'){
    p.sinking.depth=Math.max(0,p.sinking.depth-(g.currentGem()==='storm'?32:23));
    if(!p.sinking.depth){p.sinking=null;p.vy=225;}
    return true;
   }
   if(kind==='dodge')return true;
  }
  if(this.climbVine&&kind==='jump'&&pressed)return this.climb(g,true);
  return Boolean(this.call||this.hail?.cast&&f-this.hail.at<36);
 }
 weather(g){
  const s=this.storm,f=g.frame,p=g.p,x=ruinsLocal(p.x),a=this.areaInfo;
  if(f>=s.nextFlash){
   s.skyAt=s.flashAt=f;s.thunder=f+18+Math.floor(72*ruinsNumber(f,this.area+17));
   s.nextFlash=f+(a.trees?480+Math.floor(241*ruinsNumber(f,49)):225+Math.floor(110*ruinsNumber(f,49)));
  }
  if(f===s.thunder)g.sound?.('ruinsBreath');
  if(f===s.gustAt-60)g.sound?.('ruinsBreath');
  if(f===s.gustAt){
   s.gustUntil=f+120;s.gustDir=ruinsNumber(f,this.area+23)>.5?1:-1;
  }
  if(f>=s.gustAt+120)s.gustAt=f+600+Math.floor(300*ruinsNumber(f,61));
  const gust=s.gustUntil>f?s.gustDir:0;
  if(gust&&g.currentGem()!=='earth'&&!this.sheltered(x,p.y)&&!this.climbVine&&!this.hang&&!p.sinking&&!p.asleep&&
     !this.snakeHold&&!this.plantHold&&!this.crocHold){
   p.x=super.travel(g,p,p.x+gust*(onFloor(p)?30:80)*DT);
  }
  if(f>=s.nextStrike&&!s.strike&&!this.slideSafe&&a.targets.length){
   const metal=g.manipulation?.metal??g.manipulation?.candidate?.object;
   const rod=g.currentGem()==='magnetic'&&metal?.metal&&Number.isFinite(metal.x)?[ruinsLocal(metal.x),metal.y??50]:null;
   const near=a.targets.filter(([tx])=>Math.abs(tx-x)<295);
   const pool=near.length?near:a.targets;
   const [tx,ty]=rod??pool[Math.floor(ruinsNumber(f,this.area+8)*pool.length)];
   guardHazard(g,ruinsWorld(tx),ty);s.strike={x:tx,y:ty,at:f+45};g.sound?.('spiritCharge');
  }
  if(s.strike&&f===s.strike.at){
   const q=s.strike,pool=jungleDepth(this,q.x);
   s.flashAt=f;g.sound?.('ruinsSlab');
   if(Math.abs(x-q.x)<=70&&!this.sheltered(x,p.y)&&Math.abs(p.y-q.y)<138){
    if(g.currentGem()==='storm'){
     p.stormEnergy=Math.min(100,p.stormEnergy+15);this.notice(g,'Lightning restored Storm energy');
     if(a.river&&jungleDepth(this,x)&&p.y<1)this.hurt(g,'Rapids lightning',32,q.x,135);
    }else this.hurt(g,'Lightning strike',16,q.x,165,'lightning');
   }
   if(pool)s.water.set(pool.channel,{until:f+60,hit:false,x:q.x});
   else if(q.y>0&&ruinsNumber(f,this.area+9)<.52)this.stormFx.push({kind:'branch',x:q.x,y:q.y,at:f+33});
   for(const cap of this.fungi)if(Math.abs(cap.x-q.x)<94)this.armFungus(g,cap);
  }
  if(s.strike&&f>=s.strike.at+12){
   s.strike=null;s.nextStrike=f+JUNGLE_WEATHER[s.state].interval;
  }
  for(const [channel,arc] of s.water){
   if(f>=arc.until){s.water.delete(channel);continue;}
   if(!arc.hit&&jungleDepth(this,x)?.channel===channel&&marshActorSurface(g,p)&&g.currentGem()!=='storm'){
    arc.hit=true;this.hurt(g,'Electrified water',8,arc.x,95,'lightning');
   }
  }
  for(const effect of this.stormFx)if(effect.kind==='branch'&&f===effect.at&&Math.abs(x-effect.x)<41&&p.y<54)
   this.hurt(g,'Burning branch',9,effect.x,168,'fire');
 }
 hurt(g,name,damage,x,force=0,element='normal',zone='torso'){
  return g.applyDamage('hero',damage,force,Math.sign(ruinsLocal(g.p.x)-x)||1,name,0,element,0,{unblockable:true,ruinsTrap:true,hurtZone:zone});
 }
 recoverAt(g,to,kind,damage=0,death=false){
  if(this.respawn)return;
  const p=g.p;
  if(!g.options.heroHP||death)p.hp=death?0:Math.max(0,p.hp-damage);
  const fatal=p.hp<=0;
  this.respawn={start:g.frame,kind,death:fatal,to:fatal?(this.chaseCheckpoint??this.entry):to};
  this.hang=null;this.climbVine=null;this.riverRide=null;this.insidePit=null;this.call=null;this.hail=null;
  Object.assign(p,{move:null,leap:null,vy:0,recoil:0,speed:0,sinking:null,asleep:null,poison:null});
  g.sound?.('ruinsFall');g.log(kind);
 }
 tickPits(g,x,ground){
  const p=g.p,f=g.frame,running=g.input.run&&Math.abs(p.speed)>230;
  for(const pit of this.pits){
   const over=jungleInside(x,pit.left+.15,pit.right-.15);
   if(over&&ground&&p.y<=1&&pit.at===Infinity){
    const side=p.x>=this.beforeX?-1:1;
    pit.safe={x:ruinsWorld(side<0?pit.left-22:pit.right+22),y:0};
    pit.at=f-(g.currentGem()==='earth'?8:0);
    g.sound?.('ruinsClick');
   }
   pit.skimming=over&&running&&g.currentGem()!=='earth'&&p.y>=-1;
   if(over&&f>=pit.at+8&&p.y<=1&&!pit.skimming){
    this.insidePit=pit;
    if(!this.hang)p.floorY=-340;
   }
   if(this.insidePit===pit&&p.y<(pit.deep?-169:-54)){
    this.recoverAt(g,pit.safe,pit.deep?'Deep pit · checkpoint':'Leaf pit · bank recovered',25,pit.deep);return;
   }
   if(!over&&p.y>=0&&this.insidePit===pit)this.insidePit=null;
   if(!over&&f>pit.at+225&&this.insidePit!==pit)pit.at=Infinity;
  }
 }
 tickBramble(g,x,ground){
  const p=g.p,f=g.frame,m=p.move;
  for(const b of this.brambles){
   if(b.hp<=0)continue;
   if(f>=b.burn){b.hp=0;continue;}
   const mid=jungleMid([b.left,b.right]);
   if(m&&b.cut!==m&&phase(m,f).state==='Active'&&!m.def.shot&&(mid-x)*m.dir>=-14&&
     Math.abs(x-mid)<124&&p.y<(b.wall?135:49)){
    b.cut=m;b.hp-=m.form==='ice'?3:1;
    g.fx('dust',ruinsWorld(mid),0,{life:21});
   }
   if(b.hp<=0)continue;
   if(jungleInside(x,b.left-7,b.right+7)&&p.y<(b.wall?128:32)&&!this.climbVine){
    b.touch??=f;
    if(f>=b.touch+30&&f>=b.next){
     b.next=f+30;const damage=g.currentGem()==='earth'?2/RUINS.earthDefense:4;
     this.hurt(g,'Brambles',damage,mid,ground&&!this.lastFloor?114:0,'normal','leg');
    }
   }else b.touch=undefined;
  }
 }
 tickLogs(g,x,ground){
  const p=g.p,f=g.frame;
  for(const log of this.logs){
   if(log.cut<Infinity||f<log.ice)continue;
   if(log.holdAt){log.at+=f-log.holdAt;log.holdAt=null;}
   const trigger=this.mud?.active?this.mud.x>=log.plate-198:ground&&p.y<7&&Math.abs(x-log.plate)<24;
   if(trigger&&f-log.last>240&&log.at===Infinity){
    guardHazard(g,ruinsWorld(log.plate),0);log.at=f+30;log.last=f;log.used=false;g.sound?.('ruinsGrind');
   }
   if(f>=log.at+68){log.at=Infinity;continue;}
   if(f<log.at)continue;
   const [lx,ly]=jungleLogPosition(log,f);
   if(!log.used&&Math.abs(x-lx)<54&&p.y+128>ly-31&&p.y<ly+24){
    log.used=this.hurt(g,'Spiked log',18,lx,595);
   }
  }
 }
 tickRiver(g,x){
  const a=this.areaInfo.river,p=g.p,f=g.frame;
  if(!a)return;
  if(x>=a.left-50&&!this.nextSet)this.nextSet=f+Math.floor((this.rapidRandom??Math.random)()*46);
  if(this.nextSet&&f>=this.nextSet)scheduleBreakers(this,f);
  this.breakers=this.breakers.filter(w=>f-w.at<108);
  if(this.breakers.some(w=>w.at-f===RAPID_WARNING))g.sound?.('marshSplash');
  const rock=a.stones.find(([cx,w,y])=>Math.abs(x-cx)<=w/2&&Math.abs(p.y-y)<1&&p.vy<=0);
  if(this.riverRide){
   const age=f-this.riverRide.at;
   p.x=Math.min(ruinsWorld(a.right-18),p.x+246*DT);
   p.y=p.floorY=-24;p.vy=0;
   if(age>=60||ruinsLocal(p.x)>=a.right-18)this.recoverAt(g,this.riverSafe??this.entry,'Swept downstream',10);
   return;
  }
  if(x<=a.left||x>=a.right)return;
  const hit=p.y<86&&p.y>=0&&!this.crocHold&&rapidWaves(this,f).find(w=>w.active&&!w.event.hit&&Math.abs(w.x-x)<32);
  if(hit){
   hit.event.hit=true;this.waveHit=hit.event.id;
   this.notice(g,'Swept off the rocks!');
  }else if(rock){
   this.riverSafe={x:ruinsWorld(rock[0]),y:rock[2]};return;
  }else if(p.y>0||p.vy>0||this.crocHold)return;
  this.riverRide={at:f};this.hang=null;
  Object.assign(p,{leap:null,move:null,recoil:0,vy:0,y:-24,floorY:-24,speed:0});
  marshFX(g,'splash',p.x,65,26);g.sound?.('marshStep');
 }
 tickSand(g,x,ground){
  const p=g.p,f=g.frame;
  const q=this.sands.find(item=>jungleInside(x,item.left,item.right)&&item.stone<=f&&(p.y<=0||p.sinking));
  if(!q||this.climbVine||p.vy>0){p.sinking=null;return;}
  if(!ground&&!p.sinking)return;
  p.sinking??={depth:0};
  if(p.sinking.depth===0)g.sound?.('marshStep');
  p.sinking.depth+=g.currentGem()==='earth'?2:1;
  if(p.sinking.depth>=240)this.recoverAt(g,this.entry,'Quicksand · checkpoint',0,true);
 }
 armFungus(g,cap){
  if(cap.at===Infinity&&g.frame>=cap.ice&&g.frame>=cap.ready){
   guardHazard(g,ruinsWorld(cap.x),cap.y??0);cap.at=g.frame+30;g.sound?.('snakeRustle');
  }
 }
 tickFungi(g,x,ground){
  const p=g.p,f=g.frame,m=p.move,wind=this.storm.gustUntil>f?this.storm.gustDir:0;
  for(const cap of this.fungi){
   if(!this.lastFloor&&ground&&Math.abs(cap.x-x)<40&&Math.abs(p.y-cap.y)<17||
      Math.abs(cap.x-x)<21&&Math.abs(p.y-cap.y)<20||
      m&&Math.abs(cap.x-x)<112&&Math.abs(p.y-cap.y)<62&&(cap.x-x)*m.dir>=-9&&phase(m,f).state==='Active')this.armFungus(g,cap);
   for(const q of g.projectiles)if(!q.hostile&&q.life>0&&Math.abs(q.x-ruinsWorld(cap.x))<23&&Math.abs(q.y-cap.y-23)<28)
    this.armFungus(g,cap);
   if(f>=cap.at){
    this.clouds.push({x:cap.x,y:cap.y,kind:cap.type,at:f,used:false});cap.at=Infinity;cap.ready=f+265;
    g.sound?.('snakeRattle');
   }
  }
  this.clouds=this.clouds.filter(q=>{
   const age=f-q.at;
   if(age>=180)return false;
   q.x+=wind*DT*56;
   if(Math.abs(q.x-x)>49+age*.22||Math.abs(p.y-q.y)>81)return true;
   if(g.currentGem()==='fire'){g.sound?.('snakeSizzle');return false;}
   if(q.used||this.protected>f)return true;
   q.used=true;
   if(q.kind==='bile')p.poison={until:f+300,next:f+20};
   else if(!p.asleep){
    p.asleep={until:f+150,min:f+72};p.move=null;p.vy=0;p.leap=null;p.recoil=0;
    this.call=null;
   }
   return true;
  });
  if(p.poison&&f>=p.poison.until)p.poison=null;
  if(p.poison&&f>=p.poison.next){
   p.poison.next+=20;
   if(!g.options.heroHP)p.hp=Math.max(0,p.hp-1);
  }
  if(p.asleep&&f>=p.asleep.until)p.asleep=null;
 }
 tickSecret(g,x,ground){
  const area=this.areaInfo,p=g.p,f=g.frame;
  if(!area.sinkhole)return;
  const [left,right]=area.sinkhole,m=p.move;
  if(!this.secretOpen&&Math.abs(x-(left+right)/2)<49&&p.y<12&&(
     !this.lastFloor&&ground&&g.currentGem()==='earth'||m?.id==='charge'&&phase(m,f).state==='Active'||
     this.stormFx.some(e=>e.kind==='branch'&&f===e.at&&Math.abs(e.x-(left+right)/2)<46))){
   this.secretOpen=true;p.floorY=-122;
   g.sound?.('ruinsSlab');this.notice(g,'Hidden cave · climb the vine to return');
  }
  if(this.secretOpen&&!this.secretReward&&!this.secretBonus&&p.y<-98&&Math.abs(x-right)<51&&!p.poison){
   p.max+=15;healReina(p,15);this.secretReward=this.secretBonus=true;
   g.sound?.('ruinsGate');this.notice(g,'Heartstone · +15 maximum HP');
  }
 }
 tickStormActions(g,x){
  const p=g.p,f=g.frame,h=this.hail,call=this.call;
  if(h){
   const age=f-h.at;
   if(age<18&&p.hurtAt!==h.hurt)this.hail=null;
   else if(age>=62)this.hail=null;
   else if(age>=32&&(age-32)%8===0){
    if(age===32)g.sound?.('hyochuShatter');
    for(const e of g.visibleEnemies()){
     if(Math.abs(ruinsLocal(e.x)-h.x)>114)continue;
     if(g.applyDamage(e,5,0,p.face,'Hyōraku · Hailfall',0,'ice',0,{snakeLow:true,hail:true})){
      h.hits.push({at:f,x:ruinsLocal(e.x),y:FLOOR-(e.y||0)-46});
      e.deepIceSlowUntil=Math.max(e.deepIceSlowUntil??0,f+60);
     }
    }
    for(const cap of this.fungi)if(Math.abs(cap.x-h.x)<115){cap.ice=f+360;cap.at=Infinity;}
    for(const log of this.logs)if(Math.abs(log.x-h.x)<115){
     if(log.at<Infinity&&!log.holdAt)log.holdAt=f;
     log.ice=f+120;
    }
    for(const s of this.areaInfo.upper)if(s.kind==='rotten'&&Math.abs((s.left+s.right)/2-h.x)<114)this.branch.set(s,f);
   }
  }
  if(!call)return;
  if(g.currentGem()!=='storm'||!call.charged&&p.hurtAt!==call.hurt){this.call=null;return;}
  if(!call.charged&&f-call.at>=40){
   if(p.stormEnergy<20){this.call=null;return;}
   p.stormEnergy-=20;call.charged=f;
   this.stormFx.push({kind:'bolt',x,y:p.y+130,at:f});g.sound?.('raijinStrike');
  }
  if(call.charged&&f-call.charged>=180)this.discharge(g);
 }
 discharge(g){
  const f=g.frame,p=g.p,x=ruinsLocal(p.x),pool=jungleDepth(this,x);
  this.call=null;this.callReady=f+480;
  this.stormFx.push({kind:'ring',x,y:p.y+84,at:f});
  this.storm.litUntil=f+120;g.sound?.('raijinStrike');
  for(const e of g.visibleEnemies()){
   const water=pool&&jungleDepth(this,ruinsLocal(e.x))?.channel===pool.channel&&marshActorSurface(g,e)&&marshActorSurface(g,p);
   if(!water&&Math.hypot(e.x-p.x,enemyCenter(e)-p.y-84)>W/3)continue;
   const weak=!waterStormWeak(g,e,'storm')&&e.weaknesses?.includes('lightning');
   if(g.applyDamage(e,14*(weak?1.4:1),0,p.face,"Heaven’s Call",0,'storm',0,{snakeLow:true,marshChain:true})){
    e.stagger=Math.max(e.stagger,f+(weak?83:60));e.shockStart=f;e.shockUntil=f+27;
   }
  }
  this.clouds=this.clouds.filter(q=>Math.abs(q.x-x)>W/3);
  for(const l of this.logs)if(!l.chain&&Math.abs(l.x-x)<W/3)l.cut=f;
 }
 hazards(g){
  const p=g.p,f=g.frame,x=ruinsLocal(p.x),ground=onFloor(p)&&p.vy<=0;
  this.stormFx=this.stormFx.filter(e=>f-e.at<60);
  this.weather(g);this.tickPits(g,x,ground);
  if(this.respawn)return;
  this.tickBramble(g,x,ground);this.tickLogs(g,x,ground);
  this.tickRiver(g,x);if(this.respawn)return;
  this.tickSand(g,x,ground);if(this.respawn)return;
  this.tickFungi(g,x,ground);this.tickSecret(g,x,ground);
  this.tickStormActions(g,x);if(this.respawn)return;
  for(const branch of this.areaInfo.upper){
   if(branch.kind==='rotten'&&ground&&jungleInside(x,branch.left,branch.right)&&p.y===branch.top&&!this.branch.has(branch)){
    guardHazard(g,ruinsWorld(x),branch.top);this.branch.set(branch,f+30);g.sound?.('ruinsGrind');
   }
  }
  if(this.hang&&!this.solids(g).some(s=>s===this.hang.s||s.kind===this.hang.s.kind&&s.top===this.hang.s.top&&Math.abs(s.left-this.hang.s.left)<6))this.release(g);
  const up=g.input.y<-.5,gem=(this.areaInfo.gems??[]).find(([gx])=>Math.abs(gx-x)<30&&p.y<18);
  if(up&&!this.gemUp&&gem&&ground&&!this.climbVine)g.activate(gem[1]);
  this.gemUp=up;this.lastFloor=ground;
  this.torchCharge=Math.min(100,this.torchCharge+.1);this.stoneCharge=Math.min(100,this.stoneCharge+.1);
  if(this.chroma){this.chroma.tickOnce();return;}
  if(x>=1058&&ground&&(!this.areaInfo.mud||this.slideSafe)&&!this.done)this.advance(g);
 }
 tick(g,update){
  if(this.mud){this.mud.tick(g,this);return;}
  this.beforeX=g.p.x;
  const p=g.p,previousY=p.y;
  super.tick(g,()=>{
   if(this.riverRide)return;
   if(p.asleep||this.call&&!this.call.charged||this.hail?.cast&&g.frame-this.hail.at<36){
    if(p.recoil||p.vy||!onFloor(p))g.physics(p,W+35,ARENA_END-29,g.jumpGravity());
   }else update();
  });
  if(this.riverRide&&!this.respawn&&p.y< -24){p.y=-24;p.floorY=-24;p.vy=0;}
  if(this.secretOpen&&previousY>=0&&p.y<0)g.sound?.('ruinsGrind');
 }
 advance(g){
  if(this.chroma?.e.hp>0)return;
  this.cleared.add(this.area);g.sound?.('ruinsGate');
  if(this.areaInfo.final){this.done=true;g.log('Stormwild Jungle cleared');return;}
  this.chaseCheckpoint=null;this.riverSafe=null;
  const a=this.areaInfo;
  const high=a.fork!==undefined&&g.p.y===a.upper.at(-1).top;
  this.enter(g,high?a.fork:(a.next??this.area+1));
 }
}
function jungleLogPosition(log,f){
 const age=f-log.at;
 if(log.cut<=f)return [log.x,36+Math.max(0,90-(f-log.cut)**2*.2)];
 const progress=log.at===Infinity?0:clamp(age/68,0,1);
 const swing=Math.sin(progress*Math.PI*2)*1.02;
 const tremble=age<0&&age>=-30?Math.sin(f*1.7)*5:0;
 return [log.x+156*Math.sin(swing)+tremble,231-156*Math.cos(swing)];
}
function paintJungleRain(c,g,layer){
 const r=g.ruins,f=g.visualFrame,s=r.storm,max=JUNGLE_WEATHER[s.state].rain;
 const wind=s.gustUntil>g.frame?s.gustDir:0,count=[.42,.35,.23][layer]*max;
 const velocity=[5.5,9,14][layer],length=[9,16,25][layer];
 c.strokeStyle=['#aac5c326','#b9ded849','#d9eeed66'][layer];
 c.lineWidth=[.65,1,1.4][layer];c.beginPath();
 for(let i=0;i<count;i++){
  const seed=i+700*layer;
  const x=(ruinsNumber(seed,21)*1410+f*(.61+wind*(2+layer))+1410*(1+Math.ceil(f/300)))%1410-145;
  const y=(ruinsNumber(seed,52)*(H+55)+velocity*f)%(H+55)-27;
  if(r.sheltered(x,FLOOR-y)||r.areaInfo.cover.some(([left,right])=>jungleInside(x,left,right)&&y>FLOOR-95))continue;
  if(r.hail&&Math.abs(x-r.hail.x)<110&&y<420&&g.frame-r.hail.at>=14&&g.frame-r.hail.at<54)continue;
  c.moveTo(x,y);c.lineTo(x+length*(.21+wind*.43),y-length);
 }
 c.stroke();
 if(layer===2&&s.gustAt-g.frame<=60&&s.gustAt+120>g.frame){
  for(let i=0;i<22;i++){
   const drift=(s.gustUntil>g.frame?s.gustDir:1)*(1+ruinsNumber(i,91))*f*3.1;
   const x=((i*93+drift)%W+W)%W,y=97+ruinsNumber(i,209)*363+Math.sin(f*.09+i*7)*11;
   poly(c,[[x-7,y+4],[x+1,y-2],[x+6,y-2],[x+1,y+4]],'#87975a69',.7,'#70865782');
  }
 }
 if(layer!==1)return;
 for(const [left,right] of r.areaInfo.cover){
  const x=right-5,y=FLOOR-90+(f*4.1)%99;
  stroke(c,x,y,x+1,y-6,'#d2ece58b',.9);
 }
 for(const s of r.solids(g).filter(s=>s.kind!=='leafMat')){
  for(let i=0;i<Math.min(8,(s.right-s.left)/30);i++){
   const x=s.left+ruinsNumber(i,s.left)*Math.max(1,s.right-s.left),u=(f+i*9)%24/24;
   if(!r.sheltered(x,s.top))ellipse(c,x,FLOOR-s.top,2+u*7,1.4+u*2,rgb('208,235,206',(1-u)*.33));
  }
 }
}
function jungleProp(c,name,x,y,w,h,flip=false){
 const image=art.jungle?.[name]?.image;
 if(!image)return false;
 if(flip){
  c.save();c.translate(x+w,y);c.scale(-1,1);c.drawImage(image,0,0,w,h);c.restore();
 }else c.drawImage(image,x,y,w,h);
 return true;
}
function paintJungleReina(c,g,draw){
 const p=g.p,depth=p.sinking?.depth;
 if(!depth){draw();return;}
 c.save();c.beginPath();c.rect(0,0,W,FLOOR+9);c.clip();c.translate(0,Math.min(115,depth*.5));
 draw();c.restore();
}
function paintHollowBough(c,s,g){
 const img=art.jungle?.bough?.image;
 if(!img)return paintJungleLedge(c,s);
 const f=g.frame,r=g.ruins,w=s.right-s.left,y=FLOOR-s.top;
 const root=s.dir>0?s.left:s.right;
 const disturbed=Math.abs(ruinsLocal(g.p.x)-root-s.dir*52)<64&&Math.abs(g.p.y-s.top)<32&&Math.abs(g.p.speed)>5;
 const wind=disturbed?6:r.storm.gustUntil>f?4:1.3;
 const height=72+Math.round(14*ruinsNumber(root,s.top));
 const sway=wind*Math.sin(f*(disturbed?.39:.055)+root+s.top);
 // Sway the leaves independently so the moss stays glued to the collision plane.
 c.save();c.translate(root,y);c.scale(s.dir,1);
 const split=Math.round(img.height*.47);
 c.drawImage(img,0,split,img.width,img.height-split,0,0,w,40);
 c.transform(1,0,sway/height,1,0,0);
 c.drawImage(img,0,0,img.width,split,0,-height,w,height);
 c.restore();
}
function paintJungleLedge(c,s){
 const x=s.left,y=FLOOR-s.top,w=s.right-x,ice=s.kind==='iceBridge',rock=['rock','stepStone','cave','sandStone'].includes(s.kind);
 if(s.kind==='canopy'||s.kind==='rotten'){
  if(jungleProp(c,'branch',x-5,y-11,w+10,s.top+15,Math.round(x/40)%2===0))return;
 }else if(['trunk','floatLog'].includes(s.kind)&&jungleProp(c,'trunk',x-4,y-7,w+8,s.kind==='floatLog'?30:31))return;
 const hue=ice?'#adcfe0':rock?'#84847a':'#605039';
 const depth=rock?28:ice?13:19;
 const shape=[[x,y+5],[x+Math.min(w*.18,17),y],[x+w*.47,y-2],[x+w-11,y],[x+w,y+7],
  [x+w*.93,y+depth],[x+w*.43,y+depth+3],[x+w*.08,y+depth-2]];
 const shade=c.createLinearGradient(0,y,0,y+depth+3);
 shade.addColorStop(0,hue);shade.addColorStop(.3,ice?'#6b9db3':rock?'#575c51':'#423929');
 shade.addColorStop(1,ice?'#355d78':'#1c221c');
 poly(c,shape,ice?'#d8f6eb86':'#313c2e',1.3,shade);
 for(let i=0;i<Math.max(2,w/9);i++){
  const tx=x+6+i*9,shift=ruinsNumber(i,x),dy=y+shift*depth;
  if(tx>w+x-4)break;
  stroke(c,tx,dy,tx+Math.min(16,w+x-tx),dy+1,ice?'#d4f6ff64':rock?'#a5ac8360':'#8e826148',.8+shift);
  if(!rock&&!ice&&i%3===0){
   ellipse(c,tx,y+1,3+shift*8,1.6+shift*2,'#657446');
   if(i%6===0)stroke(c,tx,y+3,tx-3,y+11+shift*19,'#3d5737',1.7);
  }
 }
 if(s.kind==='canopy'||s.kind==='trunk'||s.kind==='rotten'){
  const k=x+w*.27;
  poly(c,[[k-21,y+8],[k+8,y+8],[k+20,y+92],[k+3,y+121],[k+7,y+70]],
   '#273727',2,'#403b2ce8');
  stroke(c,k-5,y+17,k+12,y+74,'#776649',2);
 }
}
function paintJungleHazards(c,g){
 const r=g.ruins,p=g.p,f=g.frame,a=r.areaInfo,s=r.storm,flash=f-s.flashAt<6||s.gustUntil>f;
 for(const q of r.pits){
  const w=q.right-q.left,age=f-q.at,open=age>=8&&!q.skimming;
  ellipse(c,jungleMid([q.left,q.right]),FLOOR+13,w*.58,17,'#181711e9');
  if(open||flash){
   for(let x=q.left+8;x<q.right;x+=14){
    const height=12+ruinsNumber(x,7)*16;
    poly(c,[[x-5,FLOOR+22],[x,FLOOR+19-height],[x+7,FLOOR+22]],'#637266',1,'#334a3a');
   }
  }
  if(!open)for(let i=0;i<32;i++){
   const tx=q.left+ruinsNumber(i,q.left)*w,y=FLOOR+2+ruinsNumber(i,27)*12+clamp(age,0,8)*1.2;
   poly(c,[[tx-6,y+1],[tx,y-4],[tx+7,y-3],[tx+2,y+2]],'#3c4b27',.6,flash?'#839064':'#697443');
   if(i%8===0)ellipse(c,tx+Math.sin(f*.13+i)*9,y-12-Math.cos(f*.21+i)*6,1.5,1,'#e7d988b0');
  }
 }
 for(const q of r.sands){
  const w=q.right-q.left,mid=jungleMid([q.left,q.right]),solid=q.stone>f;
  if(!solid){paintSilt(c,q.left,q.right,f);continue;}
  ellipse(c,mid,FLOOR+6,w*.55,15,solid?'#5d6457':'#8e7b55c9');
 }
 if(a.sinkhole){
  const [left,right]=a.sinkhole,x=(left+right)/2;
  ellipse(c,x,FLOOR+10,(right-left)*.77,r.secretOpen?26:10,r.secretOpen?'#14201cf5':'#5d68507d');
  if(!r.secretOpen)for(let i=0;i<7;i++){
   const u=i*.91+f*.01;
   stroke(c,x+Math.cos(u)*7,FLOOR+4+Math.sin(u)*2,x+Math.cos(u)*29,FLOOR+4+Math.sin(u)*10,flash?'#d7e1b8':'#2e3c2ca9',1.2);
  }
  if(r.secretOpen&&!r.secretReward&&!r.secretBonus)paintElementGem(c,'earth',right,FLOOR+94,33);
 }
 for(const [vx,bottom,top] of a.vines){
  if(bottom<0&&!r.secretOpen)continue;
  const points=Array.from({length:11},(_,i)=>[vx+Math.sin(f*.08+i*.48)*5*i/10,FLOOR-top+(top-bottom)*i/10]);
  poly(c,points,'#263523',6);poly(c,points,'#8f9a60',2.2);
  for(let i=1;i<points.length;i+=2){
   const [x,y]=points[i],dir=i%4===1?1:-1;
   poly(c,[[x,y],[x+dir*9,y-6],[x+dir*16,y-5],[x+dir*8,y+1]],'#314c30',.8,'#667c41');
  }
  if(Math.abs(ruinsLocal(p.x)-vx)<42&&!r.climbVine)text(c,'UP · CLIMB',vx,FLOOR-bottom-39,11,'#efe3ae','center',true);
 }
 for(const log of r.logs){
  const frozen=log.ice>f,[x,h]=jungleLogPosition(log,frozen?(log.holdAt??f):f),y=FLOOR-h,warn=f<log.at&&log.at-f<=30;
  ellipse(c,log.plate,FLOOR+3,24,5,flash||warn?'#a2ae8b':'#726f54');
  if(log.cut>f){
   if(log.chain){
    for(let i=0;i<9;i++){
     const u=i/9,v=(i+1)/9;
     stroke(c,log.x+(x-log.x)*u,FLOOR-231+(y-FLOOR+231)*u,
      log.x+(x-log.x)*v,FLOOR-231+(y-FLOOR+231)*v,i%2?'#8c9380':'#434b42',4.5);
    }
   }else stroke(c,log.x,FLOOR-231,x,y,'#7b7851',4);
  }
  const shade=c.createLinearGradient(0,y-18,0,y+18);
  shade.addColorStop(0,frozen?'#c3eeee':'#79684b');shade.addColorStop(1,frozen?'#5c9daa':'#30281f');
  c.save();if(frozen)c.filter='brightness(1.26) saturate(.44)';
  const painted=jungleProp(c,'spiked-log',x-53,y-25,106,53);
  c.restore();
  if(!painted)round(c,x-39,y-15,78,30,9,shade);
  for(let i=-2;!painted&&i<=2;i++){
   stroke(c,x+i*13-5,y+3,x+i*13+3,y+11,'#98865b',1);
   poly(c,[[x+i*13-3,y+13],[x+i*13+4,y+13],[x+i*13,y+26]],'#4b4c44',.9,frozen?'#a5e3ef':'#a4a188');
  }
  if(warn)ellipse(c,log.plate,FLOOR+3,24+Math.sin(f*.8)*5,3.4,'#bfa67088');
 }
 for(const cap of r.fungi){
  const y=FLOOR-cap.y,green=cap.type==='bile',frozen=cap.ice>f,armed=cap.at<Infinity,x=cap.x;
  c.save();
  if(frozen)c.filter='brightness(1.22) saturate(.4)';
  const h=44+(armed?Math.sin(f*.75)*2.2:0);
  const painted=jungleProp(c,cap.type,x-24,y-h,48,h);
  c.restore();
  if(painted)continue;
  for(const [dx,h,wide] of [[-13,16,13],[0,29,18],[17,20,12]]){
   stroke(c,x+dx,y,x+dx*1.17,y-h,'#b4ac87',4);
   const skin=frozen?'#9fe6e8':green?'#96aa42':'#9b7fa8';
   ellipse(c,x+dx*1.17,y-h,wide,7+(armed?Math.sin(f*.75)*1.9:0),skin);
   for(let i=0;i<5;i++)ellipse(c,x+dx*1.17+(i-2)*4,y-h+(i%2?2:-2),1.3,1.1,green?'#e6d981':'#e2bdeb');
  }
 }
 for(const [x,form] of a.gems??[]){
  paintElementGem(c,form,x,FLOOR-20+3*Math.sin(f*.068+x),27);
  if(Math.abs(ruinsLocal(p.x)-x)<27&&p.y<26)text(c,'UP · '+(GEM[form].name??form).toUpperCase(),x,FLOOR-44,10,'#f4e6b2','center',true);
 }
 if(a.fork!==undefined){
  for(const high of [true,false]){
   const y=FLOOR-(high?a.upper.at(-1).top:0)-58;
   const label=r.areas[high?a.fork:r.area+1].name;
   round(c,912,y,192,32,8,'#0d201ef0');
   text(c,label+'   →',1008,y+21,15,high?'#ffe899':'#bbffe6','center',true);
  }
 }else if(!a.mud||r.slideSafe){
  const y=FLOOR-35;
  stroke(c,1048,y,1074,y,'#dfdfadac',2);
  poly(c,[[1067,y-7],[1074,y],[1067,y+7]],'#dfdfadb0',2);
 }
}
function paintHailMist(c,g,h,age){
 if(age<4||age>=32)return;
 const pose=heroPlacement(g,g.room*W);
 if(pose.pose!=='hyoka4'||!pose.key.sword)return;
 const [sx,sy]=effectPoint(pose,...pose.key.sword.slice(2));
 const [gx,gy]=effectPoint(pose,...pose.key.sword);
 const intensity=clamp((32-age)/9,0,1),head=clamp((age-4)/10,0,1);
 const cx=sx+(sx-gx)*1.35,cy=sy+(sy-gy)*1.35;
 c.save();c.globalCompositeOperation='lighter';
 templeGlow(c,sx,sy,48,'116,222,255',intensity*.92);
 for(let j=0;j<65;j++){
  const u=((age-4)*.061+j/65)%1;
  if(u>head)continue;
  const v=1-u,w=7+u*21+u*u*16,phase=(j*.618+age*.023)%1;
  const x=v*v*sx+2*v*u*cx+u*u*h.x+w*Math.sin(j*47+age*.07);
  const y=v*v*sy+2*v*u*cy+u*u*123+w*.6*Math.cos(j*13);
  paintHyochuMist(c,x,y,w*1.55,w,phase,.58*intensity,'92,191,255');
  if(j%3===0)ellipse(c,x,y,1.4,1.4,rgb('203,250,255',intensity*.9));
 }
 c.restore();
}
function paintJungleFront(c,g){
 const r=g.ruins,f=g.frame,s=r.storm,p=g.p;
 for(const b of r.brambles){
  if(b.hp<=0)continue;
  const y=FLOOR,mid=jungleMid([b.left,b.right]),burn=b.burn<Infinity;
  const h=b.wall?124:38;
  const painted=jungleProp(c,'bramble',b.left-7,y-h,b.right-b.left+14,h);
  for(let i=0;i<(burn?11:painted?0:11);i++){
   const x=b.left+ruinsNumber(i,b.left)*(b.right-b.left),h=(b.wall?99:27)*(1+ruinsNumber(i,5)*.58);
   const points=[[x,y+3],[x+(i%2?10:-10),y-h*.48],[x+(i%2?20:-20),y-h]];
   if(!painted){
    poly(c,points,'#2c3425',3);
    poly(c,points,burn?'#a36438':'#78805a',1.15);
   }
   for(let j=1;!painted&&j<3;j++){
    const [xx,yy]=points[j];
    poly(c,[[xx,yy],[xx+(j%2?-7:8),yy-3],[xx,yy+4]],'#726a4b',.8,'#8c8160');
   }
   if(burn)ellipse(c,x,y-(f*2+i*11)%Math.max(13,h),2.2,4.3,'#f7a447ad');
  }
  if(burn)ellipse(c,mid,y-10,(b.right-b.left)/2,10,'#e3742a67');
 }
 for(const q of r.clouds){
  const age=f-q.at,y=FLOOR-q.y,green=q.kind==='bile',alpha=(1-age/180)*.53;
  for(let i=0;i<11;i++){
   const x=q.x+Math.cos(i*2.1+age*.021)*(18+age*.32),h=y-20-ruinsNumber(i,45)*(22+age*.12),rad=12+ruinsNumber(i,57)*24+age*.065;
   const mist=c.createRadialGradient(x,h,0,x,h,rad);
   mist.addColorStop(0,rgb(green?'139,170,62':'162,113,192',alpha*.65));
   mist.addColorStop(1,rgb(green?'114,132,53':'115,78,157',0));
   c.fillStyle=mist;c.fillRect(x-rad,h-rad,rad*2,rad*2);
  }
 }
 const river=r.areaInfo.river;
 if(river)paintRapids(c,g,true);
 for(const [channel,arc] of s.water)for(const zone of r.areaInfo.water.filter(q=>q.channel===channel)){
  const y=marshWaterline(g,(zone.left+zone.right)/2);
  paintAssassinArc(c,zone.left,y,zone.right,y+3,f,'#d9f9c5b6',1.5);
 }
 if(r.hail)paintJungleHail(c,g,r.hail,p);
 if(r.call){
  const x=ruinsLocal(p.x),y=FLOOR-p.y;
  for(let i=0;i<4;i++){
   const a=f*.18+i*1.57;
   paintAssassinArc(c,x+Math.sin(a)*38,y-(r.call.charged?53:138),x+Math.cos(a)*52,y-(r.call.charged?110:198),f+i,'#d8f5a6',1.15);
  }
 }
 for(const effect of r.stormFx){
  const age=f-effect.at,x=effect.x,y=FLOOR-effect.y;
  if(effect.kind==='ring'&&age<25){
   c.save();c.globalAlpha=1-age/27;
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,len=48+(W/3-48)*clamp(age/9,0,1);
    paintAssassinArc(c,x,y,x+Math.cos(a)*len,y+Math.sin(a)*len,f+i*5,'#f6fbc1',3.1);
   }
   c.restore();
  }else if(effect.kind==='bolt'&&age<13)paintAssassinArc(c,x+32,-20,x,y,f,'#f8fff0',4);
  else if(effect.kind==='branch'&&age>=-33&&age<10){
   const h=age<0?Math.max(1,-age*3):0;
   stroke(c,x-17,FLOOR-h,x+19,FLOOR-h-9,'#554536',8);
   for(let i=0;i<7;i++)ellipse(c,x-15+i*4,FLOOR-h-7-(f+i*5)%12,2.8,4.5,'#f5a23e9c');
  }
 }
 paintJungleRain(c,g,2);
 if(s.strike){
  const q=s.strike,y=FLOOR-q.y,until=q.at-f;
  if(until>0){
   const glow=c.createRadialGradient(q.x,y,0,q.x,y,54);
   glow.addColorStop(0,rgb('217,251,234',.26+.24*Math.sin(f*.56)**2));glow.addColorStop(1,'#ddfbed00');
   c.fillStyle=glow;c.fillRect(q.x-54,y-54,108,108);
   ellipse(c,q.x,y,12+Math.sin(f*.68)*4,3,'#d9f2e9b3');
   if(Math.abs(ruinsLocal(p.x)-q.x)<120&&!r.sheltered(ruinsLocal(p.x),p.y))
    paintAssassinArc(c,ruinsLocal(p.x)-10,FLOOR-p.y-148,ruinsLocal(p.x)+17,FLOOR-p.y-172,f,'#e0f2d6',1.1);
  }else{
   const seed=q.at+r.area*83;
   templeGlow(c,q.x,y,148,'176,224,255',.9*(1+until/13));
   for(let j=0;j<14;j++){
    const u=-until/12,dx=(ruinsNumber(j,seed)-.5)*166;
    stroke(c,q.x+dx*u,y-94*u*(1-u),q.x+dx*u*.87,y-82*u*(1-u),rgb('222,251,255',1-u),2);
   }
  }
 }
 paintJungleCanopyShadow(c,g);
 const flash=f-s.flashAt;
 if(flash>=0&&flash<6){
  c.fillStyle=rgb('217,237,247',(1-flash/6)*.43);c.fillRect(0,0,W,H);
 }else if(s.litUntil<f&&!r.areaInfo.deep){
  c.fillStyle='#08151633';c.fillRect(0,0,W,H);
  const dark=c.createRadialGradient(W*.5,H*.45,H*.16,W*.5,H*.45,W*.57);
  dark.addColorStop(0,'#0d182600');dark.addColorStop(1,'#06101c64');
  c.fillStyle=dark;c.fillRect(0,0,W,H);
 }
}
function jungleLightAt(g,x,y){
 const r=g.ruins,a=r.areaInfo,s=r.storm,f=g.frame;
 if(!a.dark||!jungleInside(x,...a.dark)||y>105||f-s.flashAt<6||s.litUntil>f)return 1;
 if(g.currentGem()==='fire'&&Math.hypot(ruinsLocal(g.p.x)-x,(g.p.y-y)*1.4)<153)
  return clamp((153-Math.abs(ruinsLocal(g.p.x)-x))/57,.28,1);
 const beam=jungleFleck(a,x,Math.max(0,y));
 return .02+.98*(1-jungleSmooth((beam-13)/39));
}
function paintJungleEnemy(c,g,offset,e,draw){
 const light=jungleLightAt(g,e.x-offset,e.y);
 if(light>=1){draw();if(e.croc&&g.ruins.areaInfo.river)paintRapidRocks(c,g.ruins.areaInfo.river);return;}
 const warning=e.snake?.attack||e.jacket?.move||e.croc?.attack||e.plant?.attack;
 c.save();c.globalAlpha*=warning?Math.max(.31,light):light;draw();c.restore();
 if(warning&&light<.15)ellipse(c,e.x-offset,FLOOR-e.y-enemyHeight(e)*.73,2.2,1.5,'#dde4a5a8');
}
function paintJungleCanopyShadow(c,g){
 const r=g.ruins,a=r.areaInfo,f=g.frame;
 if(!a.dark||f-r.storm.flashAt<6||r.storm.litUntil>f)return;
 const [left,right]=a.dark;
 for(let x=left;x<right;x+=5){
  const taper=jungleSmooth(Math.min(x-left,right-x)/160);
  const dark=c.createLinearGradient(0,256,0,FLOOR+80);
  for(const [u,alpha] of [[0,0],[.24,.34],[.42,.55],[.57,.68],[.76,.73],[1,.75]]){
   const relative=FLOOR-(256+u*(FLOOR+80-256));
   const light=.02+.98*(1-jungleSmooth((jungleFleck(a,x,Math.max(0,relative))-10)/90));
   const fire=g.currentGem()==='fire'?
    .9*(1-jungleSmooth(Math.hypot(x-ruinsLocal(g.p.x),(relative-g.p.y-70)*.8)/167)):0;
   dark.addColorStop(u,rgb('3,15,20',taper*(1-Math.max(light,fire))*alpha));
  }
  c.fillStyle=dark;c.fillRect(x,256,5.15,H-256);
 }
 for(const x of a.flecks){
  const ray=c.createLinearGradient(0,160,0,FLOOR);
  ray.addColorStop(0,'#dcecc423');ray.addColorStop(1,'#dcecc405');
  poly(c,[[x-139,103],[x-121,100],[x+23,FLOOR+6],[x-24,FLOOR+5]],'#eff7cd09',.7,ray);
  const fleck=c.createRadialGradient(x,FLOOR,0,x,FLOOR,39);
  fleck.addColorStop(0,'#b1d59c4c');fleck.addColorStop(1,'#b1d59c00');
  c.fillStyle=fleck;c.fillRect(x-39,FLOOR-39,78,78);
 }
}
function paintJungle(c,g){
 const r=g.ruins,img=art.jungle?.[r.area]?.image;
 if(img){
  const base=r.areaInfo.ground;
  if(base){
   c.drawImage(img,0,0,img.width,base,0,0,W,FLOOR);
   c.drawImage(img,0,base,img.width,img.height-base,0,FLOOR,W,H-FLOOR);
  }else c.drawImage(img,0,0,W,H);
 }
 else{c.fillStyle='#203c34';c.fillRect(0,0,W,H);}
 paintStormwildSky(c,g);
 if(r.areaInfo.plate===15){
  templeFlow(c,[751,211,45,331],g.frame,false);
  templeFlow(c,[776,376,33,445],g.frame,false);
 }
 if(r.areaInfo.plate===16)templeGlow(c,765,262,90,'255,176,44',.5+.22*Math.sin(g.frame*.046));
 paintJungleRain(c,g,0);
 if(r.areaInfo.river)paintRapids(c,g,false);
 else for(const run of marshWaterRuns(r.areaInfo))paintMarshWater(c,g,run);
 for(const surface of r.solids(g))if(surface.kind!=='stepStone'&&surface.kind!=='stone'&&surface.kind!=='leafMat'&&surface.kind!=='sinkhole')
  if(surface.kind==='bough')paintHollowBough(c,surface,g);
  else if(r.areaInfo.fork!==undefined&&surface.kind==='trunk')paintForkBridge(c,surface);
  else paintJungleLedge(c,surface);
 paintJungleHazards(c,g);
 paintJungleRain(c,g,1);
 for(const e of r.colossi)if(colossusHidden(e))paintMarshColossus(c,g,0+W,e);
 paintSnakeTerrain(c,g,W);
}
function paintJungleHUD(c,g){
 const r=g.ruins,p=g.p,f=g.frame,form=g.currentGem(),x=ruinsLocal(p.x);
 c.save();
 if(r.areaInfo.trees)c.translate(0,484);
 round(c,22,18,238,65,8,'#172820ed');
 text(c,'REINA',38,40,13,'#f6eed9','left',true);
 text(c,Math.ceil(p.hp)+' / '+p.max+' HP',38,65,15,'#f6eed9','left',true);
 bar(c,39,47,205,p.hp/p.max,'#b3ce8e');bleedBarEdge(c,p,39,47,205);
 text(c,GEM[form].name??form,244,65,12,GEM[form].color,'right',true);
 round(c,346,18,428,69,8,'#172820eb');
 text(c,'STORMWILD JUNGLE · '+(r.areaInfo.trees?'BOSS ARENA':r.areaInfo.next<r.area?'UPPER ROUTE':r.areaInfo.fork!==undefined?'FORK':r.areaInfo.final?'FINAL AREA':'TRAIL '+(r.area+1)),W/2,41,11,'#dfcb9d','center',true);
 text(c,r.done?'Jungle cleared':r.areaInfo.name,W/2,66,24,'#f7edd6','center',true);
 round(c,881,18,217,52,8,'#172820eb');
 const weather=r.storm.state;
 const gust=f>=r.storm.gustAt-60&&f<r.storm.gustAt||r.storm.gustUntil>f;
 text(c,weather[0].toUpperCase()+weather.slice(1)+(gust?' · Gusts':''),895,39,13,'#e0f0d9','left',true);
 text(c,r.sheltered(x,p.y)?'Under cover':'Open to the storm',895,58,10,'#adcbc0','left',true);
 paintSnakeHUD(c,g);
 const label=p.sinking?'SINKING · JUMP':p.asleep?'ASLEEP · TAP TO WAKE':p.poison?'SPORE POISON':null;
 if(label){
  round(c,22,128,172,25,6,'#32352cec');
  text(c,label,34,145,11,'#e8e6b2','left',true);
 }
 if(form==='ice'||form==='storm'){
  const max=form==='ice'?360:480,until=form==='ice'?r.hailReady:r.callReady;
  const energy=form==='ice'?p.iceEnergy:p.stormEnergy;
  round(c,878,77,220,45,6,'#182620e9');
  c.save();if(r.sheltered(x,p.y))c.globalAlpha=.57;
  const ability=form==='ice'?'Hailfall':"Heaven’s Call";
  text(c,'R2 · '+ability+' · '+Math.ceil(energy)+'%',889,96,11,'#edf0ce','left',true);
  bar(c,890,105,194,1-clamp((until-f)/max,0,1),form==='ice'?'#9adaed':'#e3e193');
  c.restore();
 }
 c.restore();
 const hint=r.flash?.until>f?r.flash.text:r.mud?.active&&!r.slideSafe?'RUN · Stay ahead of the mudslide':r.areaInfo.hint;
 const inset=r.areaInfo.trees?268:218;
 round(c,inset,H-49,W-2*inset,30,7,'#15261ee9');text(c,hint,W/2,H-29,13,'#eee5c8','center',true);
}

// A seeded discharge grows along a fixed channel, then fades without changing shape.
function jungleChannel(x,y,tx,ty,seed,n){
 const length=Math.hypot(tx-x,ty-y)||1,points=[[x,y]];
 for(let j=1;j<n;j++){
  const u=j/n;
  const bend=Math.sin(Math.PI*u)*Math.min(length*.13,82)*
   (.58*Math.sin(12*u+seed)+.29*Math.sin(31*u+seed*3)+.55*(ruinsNumber(j,seed)-.5));
  points.push([x+(tx-x)*u-(ty-y)/length*bend,y+(ty-y)*u+(tx-x)/length*bend]);
 }
 points.push([tx,ty]);return points;
}
function jungleBolt(c,x,y,tx,ty,seed,progress,power){
 const main=jungleChannel(x,y,tx,ty,seed,64);
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 function trace(points,extent,size){
  const count=Math.min(points.length-1,Math.ceil(extent*(points.length-1)));
  if(count<=0)return;
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<=count;i++)c.lineTo(...points[i]);
  for(const [width,color,opacity] of [[22,'66,106,255',.11],[9,'102,166,255',.29],[4,'160,206,255',.62],[1.8,'247,254,255',1]]){
   c.lineWidth=width*size;c.strokeStyle=rgb(color,power*opacity);c.stroke();
  }
 }
 for(let j=0;j<11;j++){
  const at=6+5*j,u=(progress-at/64)*4;
  if(u<=0)break;
  const [a,b]=main[at],angle=Math.atan2(ty-y,tx-x)+(j%2?1:-1)*(.48+ruinsNumber(j,seed)*.84);
  const length=65+ruinsNumber(seed,j)*116;
  const fork=jungleChannel(a,b,a+Math.cos(angle)*length,b+Math.sin(angle)*length,seed+j+1,17);
  trace(fork,u,.44);
  const [h,k]=fork[8];
  trace(jungleChannel(h,k,h+52*Math.cos(angle+1),k+52*Math.sin(angle+1),seed+j+37,9),u*2-1,.21);
 }
 trace(main,progress,1);
 const [hx,hy]=main[Math.min(64,Math.ceil(64*progress))];
 templeGlow(c,hx,hy,110,'141,190,255',power*.6);
 c.restore();
}
let jungleMist;
// Sky openings traced in screen coordinates. The color key preserves small
// branches and leaves inside the openings without cutting through dark clouds.
const stormWindows={
 14:[[360,0],[405,108],[470,148],[536,210],[662,222],[748,139],[773,0]],
 0:[[525,0],[510,110],[620,46],[714,82],[886,11],[992,83],[1070,46],[1070,0]],
 1:[[450,0],[563,112],[659,47],[753,98],[982,20],[982,0]],
 2:[[535,0],[696,90],[807,118],[952,53],[1000,90],[1119,20],[1119,0]],
 3:[[455,0],[473,63],[552,68],[684,0]],
 5:[[348,0],[485,109],[672,58],[735,114],[915,0]],
 6:[[492,0],[547,104],[673,97],[762,0]],
 7:[[210,0],[271,132],[338,221],[481,272],[642,250],[808,193],[921,78],[1020,0]],
 8:[[124,0],[209,65],[326,135],[440,177],[567,242],[692,201],[801,159],[929,66],[1030,0]],
 9:[[290,0],[239,115],[307,202],[452,251],[598,265],[802,226],[875,119],[866,0]],
 10:[[222,0],[241,132],[386,190],[495,59],[695,0]],
 11:[[505,0],[523,102],[635,142],[726,169],[812,110],[926,63],[891,0]],
 12:[[466,0],[562,133],[739,105],[805,0]],
 13:[[161,0],[218,69],[353,131],[486,60],[535,132],[732,60],[753,0]]
};
let stormLayer,stormMask,stormImage;
function distantStorm(c,g,draw){
 const r=g.ruins,img=art.jungle?.[r.area]?.image,outline=stormWindows[r.area+1];
 if(!img?.width||!outline)return;
 if(!stormLayer){
  stormLayer=document.createElement('canvas');stormLayer.width=W;stormLayer.height=320;
  stormMask=document.createElement('canvas');stormMask.width=W;stormMask.height=320;
 }
 if(stormImage!==img){
  const m=stormMask.getContext('2d'),base=r.areaInfo.ground;
  m.clearRect(0,0,W,320);m.save();m.beginPath();
  for(const pt of outline)m.lineTo(...pt);
  m.closePath();m.clip();
  m.drawImage(img,0,0,img.width,base||img.height,0,0,W,base?FLOOR:H);m.restore();
  const pixels=m.getImageData(0,0,W,320),d=pixels.data;
  for(let k=0;k<d.length;k+=4){
   const blue=d[k+2],green=d[k+1];
   d[k+3]*=clamp((blue-50)/40,0,1)*clamp((blue-green+9)/12,0,1);
  }
  m.putImageData(pixels,0,0);stormImage=img;
 }
 const layer=stormLayer.getContext('2d');
 layer.clearRect(0,0,W,320);layer.save();draw(layer);
 layer.globalCompositeOperation='destination-in';layer.drawImage(stormMask,0,0);layer.restore();
 c.drawImage(stormLayer,0,0);
}
// Crest x/y, width, drop, horizontal throw, slope of the lip, atmospheric opacity.
// The upper ledges fall into mist behind the closer curtain.
const HOLLOW_FALLS=[
 [506,202,13,49,-2,1,.55],[686,227,6,29,-1,-1,.36],
 [591,234,72,110,-25,-8,.94],
 [417,335,17,45,4,3,.48],[477,348,13,65,6,3,.68],
 [700,347,24,54,-6,-5,.63],[548,384,15,34,5,4,.38]
];
function hollowWater(c,f,light){
 c.save();
 c.lineCap='round';
 for(const [x,y,w,h,dx,slope,depth] of HOLLOW_FALLS){
  const t=f/60,travel=Math.sqrt(h/138),count=Math.ceil(w*.79);
  c.globalAlpha=depth;
  // Project narrow ribbons over the lip. The water accelerates vertically as
  // the current fans out. Draw overlapping streaks at different speeds.
  const wash=c.createLinearGradient(0,y-6,0,y+h);
  wash.addColorStop(0,'#d9faffdf');wash.addColorStop(.28,'#79cee3cf');
  wash.addColorStop(.78,'#54b2cb96');wash.addColorStop(1,'#b4f7ff00');
  for(let j=0;j<count;j++){
   const u=(j+.5)/count,seed=ruinsNumber(j,x),speed=.88+.27*seed;
   const ax=x+w*u,ay=y+slope*u+1.1*Math.sin(t*5+u*12)+seed;
   const throwX=dx+(u-.5)*w*.19,drop=h*(.94+.09*seed);
   const px=v=>ax+throwX*v+v*1.6*Math.sin(t*3+seed*8-v*6);
   const py=v=>ay+drop*v*v;
   c.beginPath();c.moveTo(ax,ay);
   c.quadraticCurveTo(ax+throwX*.5,ay,ax+throwX,ay+drop);
   c.strokeStyle=wash;c.lineWidth=2.2+seed;c.stroke();
   for(let k=0;k<3;k++){
    const v=(t*speed/travel+seed*7+k/3)%1,b=Math.max(0,v-.06-.11*seed);
    const alpha=(.38+.52*seed+light*.35)*(1-v*v);
    stroke(c,px(b),py(b),px(v),py(v),rgb('224,252,255',alpha),.65+1.75*seed);
   }
  }
  // Plumes billow at the foot of the drops. Spray arcs out of the mist.
  for(let j=0;j<8;j++){
   const v=(t*.72+ruinsNumber(j,x+1))%1;
   const mx=x+dx+w*(j+.5)/8+v*7,my=y+h-4-v*12;
   templeGlow(c,mx,my,6+w*.24+v*9,'194,240,255',(.29+light*.3)*Math.sin(v*Math.PI));
  }
  for(let j=0;j<count;j++){
   const v=(t*1.7+ruinsNumber(j,y))%1,side=ruinsNumber(j,x)*2-1;
   const fx=x+dx+w*(j+.5)/count+side*v*12,fy=y+h-5-v*(1-v)*(16+40*Math.abs(side));
   ellipse(c,fx,fy,.8,1.2,rgb('221,250,255',.7*(1-v)));
  }
 }
 c.restore();
}
function hollowLightning(c,g,age){
 const seed=g.ruins.storm.skyAt;
 if(age<0||age>=32)return 0;
 const x=432+ruinsNumber(seed,23)*258,tx=489+ruinsNumber(seed,71)*177;
 const strength=Math.exp(-Math.max(0,age-6)/7);
 distantStorm(c,g,sky=>{
  templeGlow(sky,x,44,202,'138,188,255',strength*.75);
  jungleBolt(sky,x,-10,tx,194,seed,Math.min(1,(age+1)/5),strength);
 });
 templeGlow(c,tx,213,187,'159,213,255',strength*.53);
 return strength;
}
function paintStormwildSky(c,g){
 const r=g.ruins,a=r.areaInfo,s=r.storm,f=g.frame,t=f/60,i=({7:5,8:6,9:7,6:8,11:11,12:12,16:16})[a.plate]??r.area;
 const open=a.ground!==undefined||a.trees;
 jungleMist??=[gladeCloud(208),gladeCloud(387)];
 c.save();
 if(open){
  c.save();c.globalCompositeOperation='multiply';
  for(let j=0;j<9;j++){
   c.globalAlpha=.45;
   c.drawImage(jungleMist[j%2],(j*224+t*(28+4*j))%1850-680,-118+24*j,726,240);
  }
  c.restore();
 }
 if(a.trees)hollowWater(c,f,hollowLightning(c,g,f-s.skyAt));
 const falls={2:[[1050,83,67,183]],3:[[657,175,11,282]],5:[[148,167,7,247]],
  6:[[332,224,64,398],[806,309,38,399],[487,356,13,393]],8:[[417,315,14,414]]};
 for(const stream of falls[i]??[])templeFlow(c,stream,f,false);
 for(let j=0;j<8;j++){
  c.globalAlpha=(i===6?.29:.135)*(.78+.21*Math.cos(j+t));
  c.drawImage(jungleMist[j%2],(j*259+t*(17+j*4))%1700-479,286+18*(j%5),424,102);
 }
 c.globalAlpha=1;
 if(i===7)for(const [x,y] of [[173,56],[120,143],[124,250],[164,295],[936,56],[991,141],[1021,219],[979,277]])
  templeGlow(c,x,y,65,'186,74,255',.48+.31*Math.sin(t*3+x));
 if(s.strike&&f>=s.strike.at){
  const q=s.strike,seed=q.at+r.area*83;
  const origin=clamp(q.x+(ruinsNumber(seed,51)-.5)*620,130,W-130);
  distantStorm(c,g,sky=>jungleBolt(sky,origin,-8,q.x,FLOOR-q.y,seed,1,1+(q.at-f)/14));
 }
 const age=f-s.skyAt;
 if(!a.trees&&age>=0&&age<33){
  const seed=s.skyAt+i*79,reverse=ruinsNumber(seed,26)>.5;
  const progress=Math.min(1,(age+1)/13),power=age<13?.93:Math.exp(-(age-13)/7);
  const x=reverse?1020:92,tx=reverse?85:1036;
  const ceiling=[7,8,9].includes(r.area)?110:27;
  const y=ceiling+ruinsNumber(seed,36)*34,ty=ceiling+ruinsNumber(seed,38)*42;
  distantStorm(c,g,sky=>{
   templeGlow(sky,x+(tx-x)*progress,y,428,'123,157,255',power*.74);
   jungleBolt(sky,x,y,tx,ty,seed,progress,power);
  });
  for(let j=0;j<35;j++){
   const u=ruinsNumber(j,seed),px=100+u*908;
   if((reverse?1-u:u)>progress)continue;
   ellipse(c,px,FLOOR+ruinsNumber(j,76)*24,4+11*ruinsNumber(j,17),1,rgb('192,224,255',power*.67));
  }
 }
 c.restore();
}

// World coordinates in pixels. The ground lane and both high lanes use the same clock.
const RIDGE={
 start:340,drain:6652.5,bank:6852.5,exit:7422.5,run:428,flow:408,surge:446,
 gaps:[[1030,1180,'empty'],[1495,1970,'spikes'],[3140,3300,'spikes'],[3680,4185,'empty'],[5300,5430,'spikes'],[6180,6330,'empty'],[6652.5,6852.5,'drain']],
 ledges:[[1440,1770,94],[1735,2010,182],[3600,3950,98],[3920,4230,182]],
 thorns:[[590,690],[4860,4975],[5765,5860]],ceiling:[[2290,2440],[4510,4650]],sand:[2670,2830]
};
class RidgeEscape{
 constructor(g){
  this.x=RIDGE.start;this.front=104;this.camera=0;this.age=0;this.phase='ridge';
  this.hp=g.p.hp;this.buffer=0;this.delay=0;this.silt=0;this.grounded=true;
  this.reason='';this.hit=-100;this.clock=0;
  Object.assign(g.p,{x:W+this.x,y:0,vy:0,speed:0,floorY:0,move:null,leap:null,double:false});
  g.sound?.('ruinsGrind');
 }
 setPhase(phase){this.phase=phase;this.age=0;}
 press(g,r){
  if(this.phase==='over'&&this.age>=30){
   g.p.hp=this.hp;r.enter(g,r.area);r.mud.setPhase('ready');
  }else if(this.phase==='ridge'&&this.age>25)this.setPhase('ready');
  else if(this.phase==='run'||this.phase==='safe'||this.phase==='spill')this.buffer=8;
 }
 lose(g,reason){
  this.reason=reason;g.p.hp=0;g.p.speed=0;this.setPhase('over');g.sound?.('earthCrash');
 }
 tick(g,r){
  const p=g.p;
  this.age++;this.clock++;
  if(this.phase==='over')return;
  if(this.phase==='ridge'){
   if(this.age===43||this.age===131)g.sound?.('earthCrash');
   if(this.age>=207)this.setPhase('ready');
   return;
  }
  if(this.phase==='ready'){
   if(this.age>=50){this.setPhase('run');g.sound?.('ruinsGrind');}
   return;
  }
  const running=this.phase==='run';
  if(running){
   if(!this.surging&&this.x>=(RIDGE.start+RIDGE.bank)/2){
    this.surging=true;this.surgeAt=this.clock;g.sound?.('earthCrash');
   }
   this.front=Math.min(RIDGE.drain,this.front+(this.surging?RIDGE.surge:RIDGE.flow)*DT);
  }
  if(this.phase==='spill'&&this.age>=104){
   this.setPhase('safe');r.slideSafe=true;g.sound?.('ruinsGate');
  }
  const prev=this.x,old=p.y;
  if(this.buffer&&this.grounded){
   p.vy=this.silt?530:645;this.silt=0;this.grounded=false;this.buffer=0;
   g.sound?.('jump');
  }
  this.buffer=Math.max(0,this.buffer-1);
  const dx=Math.sign(g.input.x||0);
  const speed=this.delay>0?65:this.silt?85:g.input.run?RIDGE.run:205;
  this.delay=Math.max(0,this.delay-1);
  this.x=clamp(prev+dx*speed*DT,running?40:RIDGE.bank+4,this.phase==='spill'?RIDGE.bank+260:RIDGE.exit);
  p.speed=(this.x-prev)/DT;p.distance+=Math.abs(this.x-prev);
  if(dx)p.face=dx;
  const x=this.x,inside=([l,h])=>x>=l&&x<h;
  const gap=RIDGE.gaps.find(inside);
  let floor=gap?-350:0;
  for(const ledge of RIDGE.ledges)if(inside(ledge)&&old>=ledge[2]-.01)floor=Math.max(floor,ledge[2]);
  p.vy-=1540*DT;p.y+=p.vy*DT;
  this.grounded=p.y<=floor&&p.vy<=0;
  if(this.grounded){p.y=floor;p.vy=0;}
  p.floorY=floor;
  this.camera=clamp(x-480,0,RIDGE.bank-500);p.x=W+x-this.camera;
  if(!running){
   if(this.phase==='safe'&&x>=RIDGE.exit&&this.grounded)r.advance(g);
   return;
  }
  if(this.front>=x-12){this.lose(g,'Caught in the mudslide');return;}
  if(gap&&p.y<(gap[2]==='spikes'?-12:-46)){
   this.lose(g,gap[2]==='spikes'?'Fell onto the spikes':'Fell into the ravine');return;
  }
  this.silt=inside(RIDGE.sand)&&this.grounded?this.silt+1:0;
  const hit=RIDGE.thorns.some(inside)&&p.y<42||RIDGE.ceiling.some(inside)&&p.y>28;
  if(hit&&this.clock-this.hit>32){
   this.hit=this.clock;this.delay=24;p.hp=Math.max(0,p.hp-18);g.sound?.('ruinsSlab');
   if(!p.hp){this.lose(g,'Caught in the traps');return;}
  }
  if(x>=RIDGE.bank&&this.grounded){
   this.setPhase('spill');g.sound?.('earthCrash');
  }
 }
}

function paintSilt(c,l,r,f){
 const w=r-l,x=(l+r)/2;
 const grad=c.createRadialGradient(x,FLOOR+8,0,x,FLOOR+8,w*.56);
 grad.addColorStop(0,'#67401c');grad.addColorStop(.7,'#bb843d');grad.addColorStop(1,'#edc279');
 const rim=[];
 for(let j=0;j<80;j++){
  const a=j*Math.PI/40,k=.93+.14*ruinsNumber(j,31);
  rim.push([x+w*.55*k*Math.cos(a),FLOOR+8+20*k*Math.sin(a)]);
 }
 poly(c,rim,'#473220ab',3,grad);
 for(let j=0;j<152;j++){
  const a=j*2.4+f*.005,u=ruinsNumber(j,14),px=x+w*.49*u*Math.cos(a),py=FLOOR+8+17*u*Math.sin(a);
  stroke(c,px,py,px+3+4*Math.sin(j+f*.06),py+.6,j%2?'#542e18a1':'#edd49994',1.1);
 }
 for(let j=0;j<32;j++){
  const [px,py]=rim[(j*13)%80];
  ridgeRock(c,px,py,1+ruinsNumber(j,39)*4,j);
 }
 for(let j=0;j<35;j++){
  const u=(j*.371+f*.013)%1,a=j*7+f*.035;
  const px=x+w*.49*(1-u)*Math.cos(a),py=FLOOR+8+16*(1-u)*Math.sin(a);
  ellipse(c,px,py,4+u*8,1+u, j%3?'#ecc5809c':'#5a3817a0');
 }
 for(let j=0;j<9;j++){
  const u=(j*.43+f*.026)%1;
  ellipse(c,l+8+(w-16)*ruinsNumber(j,l),FLOOR+7-9*u,4*u,4*u,rgb('255,221,148',1-u));
 }
}

// Soft-edged samples of actual churned soil. Particles overlap as the flow tumbles.
let ridgeSamples;
function ridgeMaterial(){
 if(ridgeSamples)return ridgeSamples;
 const img=art.jungle.debris.image;
 if(!img?.width)return [];
 ridgeSamples=Array.from({length:20},(_,i)=>{
  const b=gladeCanvas(144,144),ctx=b.getContext('2d');
  ctx.drawImage(img,ruinsNumber(i,66)*1250,ruinsNumber(i,34)*255,248,248,0,0,144,144);
  ctx.globalCompositeOperation='destination-in';
  const mask=ctx.createRadialGradient(72,72,1,72,72,71);
  mask.addColorStop(0,'#fff');mask.addColorStop(.6,'#fffffff0');mask.addColorStop(1,'#ffffff00');
  ctx.fillStyle=mask;ctx.fillRect(0,0,144,144);return b;
 });
 return ridgeSamples;
}
function ridgeClod(c,i,x,y,w,h,angle){
 const img=ridgeMaterial()[i%20];if(!img)return;
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(img,-w/2,-h/2,w,h);c.restore();
}
function clayDust(c,x,y,r,a){
 const grad=c.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,rgb('220,188,146',a));grad.addColorStop(1,'#af8a5f00');
 c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
}
function ridgeRock(c,x,y,size,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 poly(c,[[-1,0],[-.5,-.78],[.51,-.58],[1,.17],[.36,.84],[-.7,.57]],'#453222',.06,'#513828');
 poly(c,[[-1,0],[-.5,-.78],[.51,-.58],[.19,-.05],[-.65,.26]],null,0,'#c09563');
 poly(c,[[.19,-.05],[.51,-.58],[1,.17],[.36,.84]],null,0,'#886043');c.restore();
}
function ridgeFilm(c,g,m){
 const f=m.age,t=f/60;
 c.save();
 const zoom=1.04+.14*f/207;
 c.translate(560-zoom*(470+f*.98)+Math.sin(f*2.5)*2,315-zoom*(252+f*.51)+Math.sin(f*3.7)*1.6);
 c.scale(zoom,zoom);
 c.drawImage(art.jungle.ridge.image,0,0,W,H);
 // Each bank releases in turn. Gravity accelerates the head down the scarp.
 for(let j=0;j<8;j++){
  const age=f-13-j*5;if(age<0)continue;
  const head=Math.min(1.12,age*age/17100),tail=Math.min(1.14,Math.max(0,age-72)**2/17100);
  for(let k=0;k<31;k++){
   const u=k*.036+((f*.006+j*.013)%.036);
   if(u>head||u<tail)continue;
   const x=84+j*45+u*u*670+Math.sin(u*14+j)*19,y=95+j*9+u*465-44*u*u;
   ridgeClod(c,k+j*31,x,y,85+u*115,65+u*45,Math.atan2(465,1340*u)+.26*Math.sin(f*.09+k));
  }
  if(head<1.08)clayDust(c,84+j*45+head*head*670,95+j*9+head*424,60+head*95,.64);
 }
 for(let j=0;j<230;j++){
  const u=(f-10-ruinsNumber(j,1)*106)/(94+ruinsNumber(j,4)*45);
  if(u<0||u>1.1)continue;
  const x=67+ruinsNumber(j,3)*345+720*u*u*u,y=89+ruinsNumber(j,7)*101+382*u*u;
  ridgeRock(c,x,y-28*Math.abs(Math.sin(13*u+j)),1+ruinsNumber(j,8)*6,u*19+j);
 }
 for(let j=0;j<82;j++){
  const u=(f-22-j*1.43)/110;
  if(u<0||u>1)continue;
  clayDust(c,110+ruinsNumber(j,4)*389+u*486,122+ruinsNumber(j,5)*180+u*136,28+u*124,.27*(1-u));
 }
 c.restore();
 c.fillStyle='#0d1415';c.fillRect(0,0,W,47);c.fillRect(0,H-47,W,47);
 text(c,'S T O R M W I L D    /    T H E   R I D G E',42,31,13,'#e7cfaa','left',true);
 text(c,'Jump to skip',1073,608,14,'#dfd4bf','right');
}
function ridgeFlood(c,m){
 const f=m.clock,drain=m.phase==='spill'||m.phase==='safe',over=m.phase==='over';
 if(m.phase==='safe')return;
 const edge=(drain?Math.min(RIDGE.drain,m.front+m.age*7):m.front)-m.camera+(over&&m.reason.startsWith('Caught in the mud')?Math.min(270,m.age*8):0);
 const time=drain?m.age:0;
 const height=(m.surging?283:230)*(1-jungleSmooth(time/85));
 c.save();
 if(drain){c.globalAlpha=1-jungleSmooth((time-67)/37);c.beginPath();c.rect(0,0,edge+195,H);c.clip();}
 for(let layer=0;layer<3;layer++){
  const w=height*(1-layer*.25);
  const crest=d=>FLOOR+26-w*(1-Math.exp(-Math.max(0,d)/77))+
   Math.sin((d+f*3)*.045+layer)*12+Math.sin((d+f*5)*.12)*7;
  const head=edge-layer*3;
  c.save();c.beginPath();c.moveTo(-50,H);
  for(let x=-50;x<head;x+=4)c.lineTo(x,crest(head-x));
  c.lineTo(head+15,FLOOR+42);c.lineTo(head+15,H);c.closePath();c.clip();
  const img=art.jungle.debris.image,offset=f*(5+layer*1.8)%858;
  for(let x=offset-858;x<head+30;x+=858)c.drawImage(img,x,FLOOR-270,859,445);
  c.fillStyle=layer===2?'#2e1e1996':'#78523155';c.fillRect(0,0,W,H);
  c.restore();
  for(let j=0;j<40;j++){
   const d=(j*71+2400-f*(3+layer*.67)%600)%600;
   if(d>head+85)continue;
   const size=48+ruinsNumber(j,layer)*75;
   ridgeClod(c,j+layer,head-d,crest(d)+6,size,size*.83,Math.sin(j+f*.08));
  }
 }
 for(let j=0;j<126;j++){
  const u=(f/(22+j%17)+ruinsNumber(j,87))%1;
  const x=edge-148+u*(85+ruinsNumber(j,22)*143);
  const y=FLOOR+23-height*(.49*(1-u)+(1.3+ruinsNumber(j,43)*2.2)*u*(1-u));
  if(j%7===0)ridgeRock(c,x,y,3+ruinsNumber(j,61)*12,u*14+j);
  else ellipse(c,x,y,1+ruinsNumber(j,2)*3,1.8,j%2?'#ebc08d':'#825233');
 }
 for(let j=0;j<26;j++){
  const u=(f*.019+j*.149)%1;
  clayDust(c,edge-255+u*278,FLOOR-height*(.62+ruinsNumber(j,78)*.53)-u*52,37+u*64,.27*(1-u));
 }
 if(drain){
  for(let j=0;j<120;j++){
   const u=(f*.039+j*.721)%1;
   const x=edge-25+u*122+ruinsNumber(j,4)*55;
   ridgeClod(c,j,x,FLOOR-29+u*u*235,103,79,1.6*u);
  }
  for(let j=0;j<15;j++)clayDust(c,edge+58+j*8,H-53*Math.sin(j+f*.07),60,.24);
  c.fillStyle=rgb('34,23,20',.65);c.fillRect(0,FLOOR+45,edge,H);
 }
 c.restore();
}
function ridgeSpikes(c,l,h,y,d){
 for(let x=l+9;x<h;x+=19){
  const top=y+d*(48+16*ruinsNumber(x,35));
  poly(c,[[x-10,y],[x,top],[x+10,y]],'#291d18',2,'#94462d');
  poly(c,[[x-9,y],[x,top],[x-1,y]],null,0,'#e9b975');
  poly(c,[[x-3,y+(top-y)*.69],[x,top],[x+3,y+(top-y)*.69]],null,0,'#fff0c6');
 }
}
function ridgeTrail(c,g,m){
 const cam=m.camera,f=m.clock,plate=art.jungle[4].image;
 function tile(speed,sy,sh,y,h,w){
  const shift=cam*speed;
  for(let j=Math.floor(shift/w);j*w-shift<W;j++){
   c.save();c.translate(j*w-shift+(j%2?w:0),0);if(j%2)c.scale(-1,1);
   c.drawImage(plate,0,sy,1536,sh,0,y,w+1,h);c.restore();
  }
 }
 tile(.34,0,383,0,FLOOR+2,1690);
 tile(1,377,129,FLOOR-5,158,1510);
 c.save();c.translate(-cam,0);
 for(const [l,h,type] of RIDGE.gaps){
  if(h<cam||l>cam+W)continue;
  const grad=c.createLinearGradient(0,FLOOR-4,0,H);
  grad.addColorStop(0,'#35271c');grad.addColorStop(.48,'#120e0c');grad.addColorStop(1,'#060607');
  const shape=[[l,FLOOR-5],[h,FLOOR-5]];
  for(let j=1;j<=16;j++)shape.push([h+ruinsNumber(j,h)*17,FLOOR+j*10]);
  for(let j=16;j>0;j--)shape.push([l-ruinsNumber(j,l)*17,FLOOR+j*10]);
  poly(c,shape,null,0,grad);
  if(type==='spikes')ridgeSpikes(c,l,h,FLOOR+69,-1);
  for(let j=0;j<10;j++){
   ridgeRock(c,l-6,FLOOR+9+j*17,9+ruinsNumber(j,8)*7,j);
   ridgeRock(c,h+6,FLOOR+9+j*17,10+ruinsNumber(j,6)*7,j);
  }
 }
 for(const [l,h,top] of RIDGE.ledges){
  if(h<cam||l>cam+W)continue;
  for(const x of [l+37,h-42]){
   stroke(c,x,FLOOR-top,x,H,'#261d17',21);stroke(c,x-5,FLOOR-top,x-4,H,'#6b4930',6);
  }
  jungleProp(c,'trunk',l,FLOOR-top-9,h-l,49);
  stroke(c,l+5,FLOOR-top,h-5,FLOOR-top,'#efb75e',3);
 }
 for(const [l,h] of RIDGE.ceiling){
  if(h<cam||l>cam+W)continue;
  for(const x of [l+24,h-24])stroke(c,x,-5,x,FLOOR-205,'#362518',9);
  jungleProp(c,'trunk',l-20,FLOOR-251,h-l+40,58);
  ridgeSpikes(c,l,h,FLOOR-202,1);
 }
 for(const [l,h] of RIDGE.thorns)jungleProp(c,'bramble',l,FLOOR-56,h-l,64);
 paintSilt(c,...RIDGE.sand,f);
 c.restore();
 if(m.phase!=='over'||m.age<24){
  c.save();
  if(m.silt){c.beginPath();c.rect(0,0,W,FLOOR+7);c.clip();c.translate(0,Math.min(75,m.silt*2));}
  if(m.phase==='over')c.translate(0,m.age*3);
  paintHero(c,g,W);c.restore();
 }
 ridgeFlood(c,m);
 paintJungleRain(c,g,2);
}
function paintRidgeEscape(c,g){
 const m=g.ruins.mud;
 if(m.phase==='ridge'){ridgeFilm(c,g,m);return;}
 ridgeTrail(c,g,m);
 if(m.phase==='over'){
  const fade=clamp((m.age-12)/22,0,1);
  c.fillStyle=rgb('15,10,9',fade*.72);c.fillRect(0,0,W,H);
  c.globalAlpha=fade;
  text(c,'GAME OVER',560,286,57,'#ffe6ba','center',true);
  text(c,m.reason,560,331,23,'#ffcc9b','center');
  text(c,'Press Jump to retry the chase',560,389,17,'#fff5e0','center');return;
 }
 const x=m.x;
 if(m.clock-m.surgeAt<70){
  round(c,405,105,310,36,8,'#5a210fea');
  text(c,'THE SLIDE IS ACCELERATING',560,129,15,'#ffe9b8','center',true);
 }
 const message=m.phase==='ready'?'HOLD RUN + RIGHT    /    JUMP TO CLEAR HAZARDS':
  m.phase==='safe'?'Safe ground   ·   Continue right at your own pace':
  m.phase==='spill'?'The ravine is taking the slide':m.silt?'QUICKSAND    ·    JUMP NOW':
  x<742?'Jump the brambles':x<1180?'Clear the open pit':
  x<1820||x>=3370&&x<4020?'Jump up both steps':
  x<2440||x>=4020&&x<4650?'Drop low under the spikes':
  x<2830?'Jump the quicksand':x<3370?'Clear the spike pit':x<4975?'Jump the brambles':
  x<5430?'Jump the spikes':x<5860?'Clear the thorn bed':x<6330?'Jump the open pit':'Leap across the ravine';
 round(c,26,21,1068,67,12,'#181913e0');
 text(c,m.surging&&m.phase==='run'?'SURGE   »   RUN!':'MUDSLIDE RUN',47,50,16,m.surging&&m.phase==='run'?'#ff9269':'#ffda98','left',true);
 text(c,message,560,52,18,'#fff8df','center',true);
 text(c,Math.ceil(g.p.hp)+' HP',1070,50,15,'#fff8df','right',true);
 round(c,48,65,1022,5,2,'#625745');
 round(c,48,65,1022*clamp(x/RIDGE.bank,0,1),5,2,'#f2ce88');
 if(m.phase==='run'||m.phase==='ready')round(c,48,65,1022*m.front/RIDGE.bank,5,2,'#b45d35');
}

// A crest moves with the current. The physics and foam use the same leading edge.
const RAPID_WARNING=42;
function scheduleBreakers(r,f){
 const random=r.rapidRandom??Math.random;
 const count=1+Math.floor(random()*3);
 let at=f+RAPID_WARNING;
 for(let i=0;i<count;i++){
  if(i)at+=56+Math.floor(random()*24);
  r.breakers.push({at,id:r.breakerId++,number:i+1,count,hit:false});
 }
 r.nextSet=at+128+Math.floor(random()*86);
}
function rapidWaves(r,f){
 return r.breakers.map(event=>{
  const age=f-event.at;
  return {event,age,x:183+age*8,active:age>=0&&age<=98};
 });
}

function paintRapidRocks(c,a){
  for(const [i,[x,width,y]] of a.stones.entries()){
   ellipse(c,x,FLOOR+12,width*.78,14,'#002b2c99');
   jungleProp(c,'rock'+i%2,x-width*.55,FLOOR-y-7,width*1.1,y+49);
  }
}
// Feather both edges of each current so the texture has no visible tile boundary.
let foamTile;
function currentTile(img){
 if(foamTile)return foamTile;
 const b=gladeCanvas(1254,620),ctx=b.getContext('2d');
 ctx.drawImage(img,0,0);ctx.globalCompositeOperation='destination-in';
 const fade=ctx.createLinearGradient(0,0,1254,0);
 fade.addColorStop(0,'#fff0');fade.addColorStop(.12,'#fff');fade.addColorStop(.88,'#fff');fade.addColorStop(1,'#fff0');
 ctx.fillStyle=fade;ctx.fillRect(0,0,1254,620);
 return foamTile=b;
}
function paintRapids(c,g,front){
 const r=g.ruins,a=r.areaInfo.river,f=g.frame-r.started,waves=rapidWaves(r,g.frame);
 const img=currentTile(art.jungle.whitewater.image);
 c.save();
 // The far current and the foreground channel move at different rates.
 c.beginPath();
 c.moveTo(0,422);c.lineTo(497,366);c.lineTo(1120,327);c.lineTo(1120,430);
 c.lineTo(936,466);c.lineTo(963,630);c.lineTo(170,630);c.lineTo(206,467);c.lineTo(0,469);
 c.closePath();c.clip();
 const stream=(y,height,speed,alpha,j)=>{
  c.save();c.globalAlpha=alpha;
  const w=647,offset=(f*speed+137*j)%w;
  const u=x=>y+Math.sin((x-f*speed)*.029+j)*7+Math.cos(x*.074-f*.31)*3;
  c.beginPath();c.moveTo(0,y+height);
  for(let x=0;x<=W+16;x+=14)c.lineTo(x,u(x));
  c.lineTo(W,y+height);c.closePath();c.clip();
  for(let k=-2;k<2;k++)c.drawImage(img,0,(j*89)%301,1254,305,offset+k*w,y-14,w+150,height+17);
  c.restore();
 };
 if(!front){
  stream(314,174,2.5,.35,1);stream(365,137,4.6,.46,2);
  stream(409,238,6.9,1,3);
  for(let j=0;j<4;j++)stream(434+j*48,76,8+j*1.6,.74,j+4);
  c.restore();c.save();
  paintRapidRocks(c,a);
 }else{
  stream(490,156,10.4,.95,7);stream(551,102,13,.72,8);
  for(let j=0;j<162;j++){
   const x=180+((j*173+f*(7+j%7))%797),y=495+ruinsNumber(j,27)*132+Math.sin(f*.22+j)*6;
   stroke(c,x,y,x+ruinsNumber(j,2)*47,y+Math.sin(f*.33+j)*4,rgb('218,253,255',.17+ruinsNumber(j,88)*.44),1.5);
  }
  for(const [x,w,y] of a.stones){
   for(let j=0;j<45;j++){
    const u=(j*.317+f/(13+j%16))%1;
    const px=x-w*.61+u*(25+ruinsNumber(j,x)*78);
    const py=FLOOR+15-4*u*(1-u)*(12+ruinsNumber(j,65)*42);
    ellipse(c,px,py,1+j%4,1+j%3,rgb('225,255,255',.85*(1-u)));
   }
  }
  c.restore();c.save();
  for(const wave of waves)if(wave.age>=-RAPID_WARNING&&wave.age<0){
   round(c,411,104,298,35,10,'#0e2934ed');
   text(c,'WAVE '+wave.event.number+' OF '+wave.event.count+'   ·   FROM THE LEFT  →',560,126,14,'#fff3c1','center',true);
   c.fillStyle='#f7d28a';c.fillRect(421,135,278*(-wave.age/RAPID_WARNING),3);
  }
  for(const wave of waves)if(wave.age>=-13&&wave.age<108){
   const x=wave.x,scale=clamp(Math.min((wave.age+13)/20,(108-wave.age)/16),0,1);
   const h=scale*(119+7*Math.sin(f*.37)),y=FLOOR-h;
   c.save();c.beginPath();c.rect(175,260,786,340);c.clip();
   c.globalAlpha=scale;
   jungleProp(c,'crest',x-219,y,428,h+43);
   c.globalCompositeOperation='screen';
   for(let j=0;j<105;j++){
    const u=(f/(13+j%18)+j*.247)%1;
    const px=x-121+u*221+ruinsNumber(j,29)*59;
    const py=y+35+u*u*h-4*u*(1-u)*ruinsNumber(j,39)*52;
    ellipse(c,px,py,1+j%5,1+j%3,rgb('220,249,255',.86*(1-u)));
   }
   c.restore();
  }
  if(r.riverRide){
   const x=ruinsLocal(g.p.x);
   for(let j=0;j<50;j++){
    const u=(j*.37+f*.064)%1;
    ellipse(c,x+Math.sin(j*9)*72*u,FLOOR-80*u*(1-u)*3,3,2,rgb('228,255,255',1-u));
   }
  }
 }
 c.restore();
}

function paintForkBridge(c,s){
 const y=FLOOR-s.top,l=s.left,h=s.right;
 for(const x of [l+18,h-18]){
  stroke(c,x,0,x,y+19,'#1b2017',6);
  stroke(c,x-1,0,x-1,y+19,'#a59362',2);
  for(let j=0;j<5;j++)stroke(c,x-6,y+6+j*3,x+6,y+5+j*3,'#d2b774',2);
  for(let j=0;j<7;j++)ellipse(c,x+(j%2?4:-4),y-91-j*9,5,2,'#829a41');
 }
 for(let j=0;j<2;j++){
  c.beginPath();c.moveTo(l+18,y-60+j*12);
  c.quadraticCurveTo((l+h)/2,y-9+j*12,h-18,y-60+j*12);
  c.strokeStyle=j?'#574b2e':'#b6a16c';c.lineWidth=3;c.stroke();
 }
 paintJungleLedge(c,s);
}

function paintJungleHail(c,g,h,p){
  const f=g.frame,a=f-h.at-14,x=h.x;
  if(p===g.p)paintHailMist(c,g,h,a+14);
  const freeze=clamp(a/10,0,1),fade=clamp((48-a)/6,0,1);
  templeGlow(c,x,138,177,'102,222,255',.55*freeze*fade);
  templeGlow(c,ruinsLocal(p.x),FLOOR-p.y-87,125,'108,214,255',.8*clamp(1-(a+14)/28,0,1));
  // Four volleys. Liquid streaks contract into faceted points before release.
  for(let i=0;i<48;i++){
   const t=a-8*Math.floor(i/12),u=clamp((t-3)/6,0,1);
   if(t<0||t>19)continue;
   const dx=(ruinsNumber(i,18)-.5)*216;
   const v=clamp((t-9)/10,0,1),start=48+ruinsNumber(i,11)*130;
   const y=start+Math.min(t,5)*6+(FLOOR-start-30)*v*v;
   const px=x+dx-8*(1-u),size=(.65+ruinsNumber(i,89)*.55)*u;
   stroke(c,px+4*(1-u),y-19-v*52,px,y,rgb('174,237,255',.78-.4*v),1.7);
   if(!size)continue;
   c.save();c.translate(px,y);c.scale(size,size);
   poly(c,[[0,-19],[6,-6],[1,15],[-6,-4]],'#ecffff',1.4,'#4ea7e9');
   poly(c,[[0,-19],[1,15],[-6,-4]],'#d6ffff',1,'#c1faff');
   stroke(c,0,-17,4,-6,'#fff',1.7);c.restore();
  }
  for(const hit of h.hits){
   const t=f-hit.at;if(t>=10)continue;
   templeGlow(c,hit.x,hit.y,82,'144,240,255',.95-t*.09);
   for(let j=0;j<16;j++){
    const dx=(ruinsNumber(j,hit.at)-.5)*18,dy=ruinsNumber(j,33)*12;
    stroke(c,hit.x+dx*t,hit.y-dy*t+t*t*.64,hit.x+dx*(t+1),hit.y-dy*(t+1)+t*t*.64,rgb('206,252,255',1-t/10),2.8);
   }
  }
 }
