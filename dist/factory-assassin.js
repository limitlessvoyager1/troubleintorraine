const ASSASSIN_DURATION=15*60,ASSASSIN_IDLE_DELAY=5*60;
const ASSASSIN_COLOR={neutral:'#f4fbff',physical:'#ffe042',elemental:'#ff342c'};
const ASSASSIN_MOVES={
 dash:{label:'Dash slash',tell:25,active:17,recover:25,damage:12,force:355},
 thrust:{label:'Thrust stab',tell:25,active:9,recover:22,damage:13,force:290},
 spin:{label:'Rotary slash',tell:30,active:32,recover:29,damage:4,force:130},
 spray:{label:'Energy spray',tell:28,active:24,recover:25,damage:3,force:118},
 shotgun:{label:'Point-blank blast',tell:32,active:7,recover:34,damage:19,force:470},
 fireball:{label:'Reactor fireball',tell:18,active:8,recover:25,damage:13,force:320,element:'fire'},
 icebeam:{label:'Ice beam',tell:40,active:17,recover:34,damage:10,force:105,element:'ice'},
 taser:{label:'Twin-prong taser',tell:31,active:20,recover:39,damage:6,force:120,element:'lightning'},
 magnet:{label:'Magnet bomb',tell:31,active:9,recover:39,damage:10,force:170,element:'magnetic'},
 punch:{label:'Seismic punch',tell:24,active:42,recover:46,damage:21,force:570,element:'earth'}
};
// Atlas is loaded atomically only when the Factory is used; legacy poses remain a fallback.
const ASSASSIN_ATLAS={manifest:null,images:null,ready:false};
let assassinArtLoad;
function loadAssassinArt(){
 if(typeof Image==='undefined')return Promise.resolve(ASSASSIN_ATLAS);
 if(assassinArtLoad)return assassinArtLoad;
 const base='assets/a-type-900/';
 const load=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
 assassinArtLoad=(async()=>{
  try{
   const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
   const m=await r.json(),images=await Promise.all(Object.entries(m.moves).map(async ([k,v])=>[k,await load(v.file)]));
   Object.assign(ASSASSIN_ATLAS,{manifest:m,images:Object.fromEntries(images),ready:true});
  }catch(err){console.warn('A-Type-900 atlas unavailable; using legacy art',err.message);assassinArtLoad=null;}
  return ASSASSIN_ATLAS;
 })();return assassinArtLoad;
}
const assassinSpan=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
const ASSASSIN_PHASE_RANGES={
 dash:[[0,4],[5,7],[8,11]],thrust:[[0,4],[5,7],[8,11]],spin:[[0,4],[5,12],[13,17]],
 spray:[[0,4],[5,12],[13,17]],shotgun:[[0,4],[5,7],[8,11]],fireball:[[0,4],[5,7],[8,11]],
 icebeam:[[0,5],[6,12],[13,17]],taser:[[0,5],[6,12],[13,17]],magnet:[[0,4],[5,7],[8,11]],punch:[[0,5],[6,17],[18,23]]
};
function assassinDrawing(g,e){
 const s=e.assassin,m=s.move,f=g.frame,cel=(name,index)=>({name,index});
 const seq=(name,age,duration,count=12)=>cel(name,assassinSpan([0,count-1],age,duration));
 if(!e.hp)return seq('defeat',f-(e.defeatAt??f),39);
 if(e.frozenUntil>f)return seq('frozen',f-(s.freezeAt??f),24);
 if(e.down>f)return seq('down',f-(s.downAt??f),24);
 if(m){
  const spec=ASSASSIN_ATLAS.manifest?.moves[m.id],ranges=spec?[spec.tell,spec.active,spec.recover]:ASSASSIN_PHASE_RANGES[m.id];
  const age=f-m.at,a=age-m.tell;
  if(a<0)return cel(m.id,assassinSpan(ranges[0],age,m.tell));
  if(a<m.active){
   // Reserve the final seismic impact drawing for the actual impact tick.
   if(m.id==='punch')return cel(m.id,a===m.active-1?ranges[1][1]:assassinSpan([ranges[1][0],ranges[1][1]-1],a,m.active-1));
   return cel(m.id,assassinSpan(ranges[1],a,m.active));
  }
  return cel(m.id,assassinSpan(ranges[2],a-m.active,m.recover));
 }
 if(f-(s.getupAt??-Infinity)<24)return seq('getup',f-s.getupAt,24);
 if(f-(e.hurtAt??-Infinity)<12)return seq('hurt',f-e.hurtAt,12,6);
 if(e.stagger>f)return seq('stagger',f-(s.staggerAt??e.hurtAt??f),24);
 if(f-(s.adaptAt??-Infinity)<30)return seq('adapt',f-s.adaptAt,30);
 if(f-(s.walkAt??-Infinity)<2)return cel('walk',Math.floor(s.travel/7)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function paintAssassinAtlas(c,g,e,x,y){
 if(!ASSASSIN_ATLAS.ready)return false;
 const d=assassinDrawing(g,e),m=ASSASSIN_ATLAS.manifest,v=m.moves[d.name],im=ASSASSIN_ATLAS.images[d.name];
 if(!v||!im)return false;
 const [w,h]=m.cell,scale=m.scale,[rx,ry,rr]=v.reactor[d.index];
 const fade=e.hp?1:clamp(1-(g.frame-(e.defeatAt??g.frame))/40,0,1);
 ellipse(c,x,FLOOR-e.floorY+2,74,9,'#0c10118f');
 c.save();c.translate(x,y);c.scale(e.face,1);c.globalAlpha*=fade;
 if(e.frozenUntil>g.frame)c.filter='brightness(1.38) saturate(.43)';
 else if(e.flash>g.frame)c.filter='brightness(1.45)';
 c.drawImage(im,(d.index%v.cols)*w,Math.floor(d.index/v.cols)*h,w,h,-m.centerX*scale,-m.baseline*scale,w*scale,h*scale);
 c.filter='none';
 if(e.hp)paintAssassinReactor(c,(rx-m.centerX)*scale,(ry-m.baseline)*scale,rr*scale,ASSASSIN_COLOR[assassinMode(g,e)],.22+(e.assassin.flash>g.frame?.22:0)+Math.sin(g.frame*.14)*.05);
 c.restore();return true;
}
const ASSASSIN_ART=Object.fromEntries(['idle','blade','gun','leap','impact','charge'].map(pose=>[pose,{src:'assets/assassin-'+pose+'.webp'}]));
// Reactor anchors are fractions of the cropped cel; stance is the foot pivot.
const ASSASSIN_POSES={
 idle:[.526,.343,.075,208,.560],blade:[.549,.368,.078,162,.563],
 gun:[.492,.324,.090,192,.492],leap:[.651,.379,.061,206,.635],
 impact:[.495,.408,.088,173,.549],charge:[.515,.287,.074,211,.582]
};
class FactoryRun extends RuinsRun {
 get factory(){return true;}
 get areas(){return FACTORY_AREA;}
 enter(g,index,entryX=126){
  super.enter(g,index,entryX);
  if(!this.areaInfo.jackBoss)g.p.jackCancelledUntil=0;
  this.optiEyes=[];this.link=null;this.bot=null;this.car=null;this.coolUntil=0;
  if(this.areaInfo.plate==='repair'){
   this.bot={x:365,face:1,distance:0};
   g.d=g.makeClockworkGuard(ruinsWorld(728));
   g.extraGuards=[g.makeClockworkGuard(ruinsWorld(985))];
   g.d.guardAI.decision=g.frame+160;g.extraGuards[0].guardAI.decision=g.frame+218;
   g.looseObjects=['head','gear','fist'].map((part,i)=>({kind:'metal',metal:true,part,
    x:ruinsWorld([63,526,890][i]),y:0,vx:0,vy:0,angle:0,spin:0}));
  }
  if(this.areaInfo.plate==='shaft')this.car={...factoryDeck(451,673,-62),call:null,driving:false,docked:false};
  g.p.optiAmnesia=null;
  const {guards,boss,lift}=this.areaInfo;
  if(guards){
   g.d=g.makeClockworkGuard(ruinsWorld(550));
   const heavy=g.makeClockworkGuard(ruinsWorld(938),true);
   heavy.guardAI.decision+=55;
   g.extraGuards=[heavy];
   this.optiEyes=[makeOptiEye(g,ruinsWorld(742),118)];
  }else if(boss)g.d=makeFactoryAssassin(g,ruinsWorld(826));
  else if(this.areaInfo.jackBoss){g.d=makeJackTaylor(g,ruinsWorld(826));g.p.jackCancelledUntil=0;}
  this.lift=lift?{...factoryDeck(lift.left,lift.right),terminal:lift.terminal,height:lift.top,powerAt:null}:null;
  this.started=g.frame;
  this.deadline=this.areaInfo.escape?g.frame+FACTORY_ESCAPE:null;
  this.alarmAt=this.areaInfo.escape?g.frame:null;
  this.hazardReady=new Map();
  g.p.assassinFrostUntil=0;
  this.stationHeld=false;
 }
 stopLink(g,reason){
  if(!this.link)return;
  this.link=null;this.coolUntil=g.frame+180;
  this.flash={until:g.frame+96,text:reason};
  g.sound?.('guardJam');
 }
 magneticInput(g,key){
  if(jackMagneticInput(g,key))return true;
  const p=g.p,f=g.frame,x=ruinsLocal(p.x);
  if(this.link){
   if(key==='unique')this.stopLink(g,'Control released');
   if(key==='attack')this.link.punch=true;
   return true;
  }
  if(key!=='unique'||g.currentGem()!=='magnetic'||g.manipulation||p.move||p.hp<=0||
    p.stagger>f||p.down>f||this.respawn||this.hang||!onFloor(p))return false;
  if(this.bot&&Math.abs(x-this.bot.x)<158&&f>=this.coolUntil){
   this.link={end:f+480,ready:f+30,strike:null,punch:false};
   p.speed=0;p.face=Math.sign(this.bot.x-x)||1;g.sound?.('hikiPull');return true;
  }
  if(this.car){
   const car=this.car;
   if(car.driving){car.driving=false;return true;}
   if(car.docked||car.call!==null)return true;
   if(this.onDeck(g,car)&&car.top===0){
    car.driving=true;p.speed=0;p.face=1;g.sound?.('hikiPull');return true;
   }
   if(x>=840){car.left=618;car.right=840;car.top=0;car.bottom=-17;car.docked=true;g.sound?.('ruinsGate');return true;}
   if(x<=280){car.call=f;car.from=car.top;car.origin=car.left;g.sound?.('hikiPull');return true;}
  }
  return false;
 }
 updateLink(g){
  const b=this.bot,l=this.link,f=g.frame,p=g.p;
  if(f>=l.end||g.currentGem()!=='magnetic'||p.hp<=0||p.stagger>f||p.down>f){
   this.stopLink(g,f>=l.end?'Control expired':'Control broken');return;
  }
  const target=g.visibleEnemies().filter(e=>e.hp>0).sort((a,d)=>Math.abs(ruinsLocal(a.x)-b.x)-Math.abs(ruinsLocal(d.x)-b.x))[0];
  const gap=target?ruinsLocal(target.x)-b.x:0;
  const move=g.input.x||(!l.punch&&Math.abs(gap)>146?Math.sign(gap):0);
  p.face=Math.sign(b.x-ruinsLocal(p.x))||p.face;
  if(l.strike!==null){
   const age=f-l.strike;
   if(age===13){
    g.sound?.('guardJam');
    for(const e of g.visibleEnemies()){
     const d=(ruinsLocal(e.x)-b.x)*b.face;
     if(e.hp>0&&d>=-32&&d<=212&&e.y<176&&g.applyDamage(e,54,290,b.face,'Magnetic heavy fist',80,'magnetic')){
      g.fx('magImpact',e.x,e.y+92,{form:'magnetic',dir:b.face,heavy:true,life:24});
     }
    }
   }
   if(age>=29)l.strike=null;
  }else{
   b.face=Math.sign(g.input.x||gap)||b.face;
   if(f>=l.ready&&(l.punch||(!g.input.x&&target&&Math.abs(gap)<=161))){
    l.strike=f;l.ready=f+43;l.punch=false;
   }else if(f>=l.end-459){
    b.x=clamp(b.x+move*4.6,88,1030);b.distance+=Math.abs(move)*4.6;
   }
  }
 }
 updateCar(g){
  const c=this.car,p=g.p;
  if(c.call!==null){
   const t=clamp((g.frame-c.call)/68,0,1),u=t*t*(3-2*t);
   c.top=c.from*(1-u);c.left=c.origin+(280-c.origin)*u;c.right=c.left+222;c.bottom=c.top-17;
   if(t===1)c.call=null;
  }
  if(!c.driving)return;
  if(!this.onDeck(g,c)||g.currentGem()!=='magnetic'||p.hp<=0){c.driving=false;return;}
  const next=clamp(c.left+g.input.x*4.8,280,618);
  p.x+=next-c.left;c.left=next;c.right=next+222;
  if(next===618){c.driving=false;c.docked=true;g.sound?.('ruinsGate');}
 }
 solids(g){
  if(this.car&&this.car.top===0)return [...this.areaInfo.stone,this.car];
  return this.lift?[...this.areaInfo.stone,this.lift]:this.areaInfo.stone;
 }
 onDeck(g,s){
  const p=g.p,x=ruinsLocal(p.x);
  return x>=s.left&&x<=s.right&&Math.abs(p.y-s.top)<1&&onFloor(p)&&p.vy<=0&&!this.hang;
 }
 chargingLift(g){
  return this.lift?.powerAt!=null&&g.frame-this.lift.powerAt<54;
 }
 liftAction(g){
  const p=g.p,lift=this.lift;
  if(!lift||lift.powerAt!==null||g.currentGem()!=='storm'||this.respawn||this.hang||
    p.hp<=0||p.move||p.down>g.frame||p.stagger>g.frame||!ruinsStanding(p,lift.terminal,0,45)||!onFloor(p))return false;
  lift.powerAt=g.frame;p.face=1;p.speed=0;
  g.sound?.('spiritCharge');
  this.flash={until:g.frame+118,text:'Lift powered · Step onto the platform'};
  g.sound?.('ruinsGate');
  return true;
 }
 tick(g,update){
  const p=g.p,area=this.areaInfo;
  if(this.link)this.updateLink(g);
  if(this.car){
   this.updateCar(g);
   if(!this.respawn&&!this.car.driving&&p.hp>0&&onFloor(p)&&ruinsLocal(p.x)<=280&&g.input.y>.5){
    this.enter(g,11);return;
   }
  }
  if(this.car&&!this.car.docked)this.safe={...this.entry};
  if(this.link||this.car?.driving||this.chargingLift(g))return;
  if(!this.respawn&&p.hp>0){
   if(this.lift){
    const rider=this.onDeck(g,this.lift);
    this.lift.top=factoryLiftHeight(this.lift,g.frame);
    this.lift.bottom=this.lift.top-17;
    if(rider)p.y=p.floorY=this.lift.top;
   }
   const belt=area.stone.find(s=>s.belt&&this.onDeck(g,s));
   const braking=this.lift&&Math.abs(ruinsLocal(p.x)-this.lift.terminal)<=45&&!g.input.x;
   if(belt&&!braking&&!(this.lift&&this.onDeck(g,this.lift)))p.x=this.travel(g,p,p.x+belt.belt/60);
  }
  if(!this.respawn&&this.deadline!==null&&g.frame>=this.deadline){
   this.deadline=null;g.sound?.('ruinsSlab');g.log('Reactor breach · retry evacuation');
   this.respawn={start:g.frame,death:true,kind:'breach',to:this.entry};
  }
  super.tick(g,update);
  if(this.respawn||area!==this.areaInfo)return;
  if(this.lift&&ruinsLocal(p.x)>=1057&&onFloor(p)&&p.y===0){this.advance(g);return;}
  if(this.alarmAt!==null&&(g.frame-this.alarmAt)%75===0)g.sound?.('spiritCharge');
  if(area.boss&&this.alarmAt===null&&g.d.hp<=0){
   this.alarmAt=g.frame;this.deadline=g.frame+FACTORY_ESCAPE;g.log('A-Type-900 defeated');g.sound?.('ruinsGate');
  }
  const up=g.input.y<-.5;
  const station=factoryStation(g);
  if(up&&!this.stationHeld&&station&&!optiAmnesiaLocked(g,'items')&&onFloor(p)&&p.stagger<=g.frame&&p.down<=g.frame){
   g.activate(station[1]);g.sound?.('ruinsGate');
  }
  this.stationHeld=up;
 }
 advance(g){
  if(this.car&&!this.car.docked)return;
  if(this.areaInfo.boss&&this.alarmAt===null)return;
  const lower=this.lift&&g.p.y===0;
  if(g.encounterLocked()||!onFloor(g.p)||this.lift&&!lower&&(this.lift.powerAt===null||g.p.y<this.areaInfo.exit-16))return;
  this.cleared.add(this.area);
  g.sound?.('ruinsGate');
  if(this.areaInfo.final){this.done=true;g.log('Factory cleared');return;}
  const deadline=this.deadline,alarm=this.alarmAt;
  this.enter(g,lower?this.areaInfo.lower:(this.areaInfo.next??this.area+1));
  if(this.areaInfo.escape&&deadline!==null){this.deadline=deadline;this.alarmAt=alarm;}
 }
 hazardDamage(g,key,x,damage,force,element='normal'){
  if((this.hazardReady.get(key)??0)>g.frame)return;
  if(g.applyDamage('hero',damage,force,Math.sign(ruinsLocal(g.p.x)-x)||1,key,0,element,0,{unblockable:true,ruinsTrap:true})){
   this.hazardReady.set(key,g.frame+42);
   g.sound?.(element==='lightning'?'spiritImpact':'ruinsSlab');
  }
 }
 hazards(g){
  const p=g.p,area=this.areaInfo,x=ruinsLocal(p.x),age=g.frame-this.started;
  if(p.hp<=0||this.protected>g.frame)return;
  for(const [at,shift] of area.vents??[]){
   if(factorySteam(age,shift)&&Math.abs(x-at)<38&&p.y<84)this.hazardDamage(g,'Steam vent '+at,at,9,160,'fire');
  }
  for(const [at,shift] of area.presses??[]){
   const gap=factoryPress(age,shift);
   if(Math.abs(x-at)<76&&gap<p.y+138)this.hazardDamage(g,'Hydraulic press '+at,at,17,310);
  }
  if(area.saw){
   const saw=factorySaw(area,age);
   if(saw.active&&Math.abs(x-saw.x)<44&&p.y<saw.top+59&&p.y>=saw.top-5)
    this.hazardDamage(g,'Runaway saw',saw.x-saw.dir*48,12,270);
  }
  if(p.y<23&&g.currentGem()!=='storm'){
   for(const [left,right] of area.wires??[]){
    if(x>=left&&x<=right)this.hazardDamage(g,'Live wiring',(left+right)/2,8,145,'lightning');
   }
  }
  for(const [i,item] of (area.breakdowns??[]).entries()){
   const t=factoryOverload(age,i)-FACTORY_OVERLOAD_TELL;
   if(t===0)g.sound?.('ruinsSlab');
   if(t>=0&&t<FACTORY_OVERLOAD_BLAST&&p.y<80&&Math.abs(x-item.x)<25+t*4.5)
    this.hazardDamage(g,item.kind==='robot'?'Robot overload':'Machine overload',item.x,16,365,'fire');
  }
 }
}
function makeFactoryAssassin(g,x){
 if(typeof Image!=='undefined')loadAssassinArt();
 return {...freshActor(x,415,-1),floorY:0,kind:'dwarf',machine:true,hasAxe:false,metalArmor:false,slideWeight:'heavy',elementRules:true,
  assassin:{mode:'neutral',until:0,idleAt:g.frame+ASSASSIN_IDLE_DELAY,next:g.frame+63,shots:[],move:null,recent:[],travel:0}};
}
function assassinClass(element){return !element||element==='normal'?'physical':'elemental';}
function assassinMode(g,e){
 const s=e.assassin;
 return g.frame<s.until?s.mode:'neutral';
}
function assassinSetMode(g,e,mode){
 const s=e.assassin;
 if(mode===s.mode)return;
 s.mode=mode;s.flash=g.frame+33;s.adaptAt=g.frame;
 if(mode==='neutral'){
  s.idleAt=g.frame+ASSASSIN_IDLE_DELAY;
  s.move=null;s.tether=null;s.next=g.frame+22;
 }else{
  s.until=g.frame+ASSASSIN_DURATION;
  if(mode==='elemental'){
   e.frozenUntil=0;e.frozenBy=null;e.frozenDrop=false;e.ryuSlide=null;
  }
 }
 g.sound?.(mode==='neutral'?'statueClang':'guardJam');
 g.log(mode==='neutral'?'A-Type-900 reactor reset':('A-Type-900 · '+mode+' immunity'));
}
// This check runs before reactions, then the mode is committed only after the
// unadapted hit applies. Hits against an active weakness never refresh the timer.
function assassinIncoming(g,e,element){
 if(e.assassin.mode!=='neutral'&&g.frame>=e.assassin.until)assassinSetMode(g,e,'neutral');
 const mode=e.assassin.mode,kind=assassinClass(element);
 return {kind,blocked:mode===kind,factor:mode==='neutral'?1:1.5};
}
function assassinSelect(g,e,mode){
 const p=g.p,gap=Math.abs(p.x-e.x),recent=e.assassin.recent;
 let choices;
 if(mode==='elemental')choices=gap<150?['taser','punch','magnet','icebeam','fireball']:
  gap<345?['punch','magnet','icebeam','taser','fireball']:['fireball','icebeam','magnet','punch','taser'];
 else choices=gap<139?['spin','shotgun','thrust','dash','spray']:
  gap<290?['thrust','dash','shotgun','spin','spray']:['spray','dash','thrust','spin','shotgun'];
 return choices.find(id=>!recent.includes(id))??choices[0];
}
function startAssassinAttack(g,e,id){
 const s=e.assassin,base=ASSASSIN_MOVES[id],mode=assassinMode(g,e);
 if(!base||s.move||!e.hp||base.element&&mode!=='elemental')return;
 const speed=mode==='physical'?1.32:1;
 const timings=['tell','active','recover'].map(key=>Math.round(base[key]/speed));
 const [tell,active,recover]=timings;
 const dir=Math.sign(g.p.x-e.x)||e.face;
 s.move={id,base,mode,tell,active,recover,speed,dir,at:g.frame,aim:g.p.x,aimY:g.p.y+70,hits:new Set()};
 s.recent=[id,...s.recent].slice(0,3);e.face=dir;
 g.sound?.(base.element?'guardSteam':'guardWhir');
 return s.move;
}
function assassinAttackHit(g,e,m,dir,scale=1,force=m.base.force,launch=0){
 const hp=g.p.hp,at=g.p.hurtAt;
 g.applyDamage('hero',m.base.damage*scale*(m.mode==='physical'?1.28:1),force,dir,
  'A-Type-900 · '+m.base.label,launch,m.base.element??'normal',0,e);
 return hp!==g.p.hp||at!==g.p.hurtAt;
}
function assassinContact(g,e,m,radius,top,token=0,omni=false,bonus=0){
 const p=g.p,dx=(p.x-e.x)*m.dir;
 if(m.hits.has(token)||Math.abs(dx)>radius||!omni&&dx<-27||p.y>e.y+top||p.y+117<e.y)return;
 m.hits.add(token);
 assassinAttackHit(g,e,m,Math.sign(p.x-e.x)||m.dir,1,m.base.force,bonus);
}
function assassinNozzle(e,m){
 return {x:e.x+m.dir*(m.base.element?22:129),y:e.y+(m.base.element?119:132)};
}
function assassinShoot(g,e,m){
 const {x,y}=assassinNozzle(e,m);
 const dx=m.aim-x,dy=m.aimY-y;
 const speed=(m.id==='fireball'?18:m.id==='taser'?22:25)*m.speed;
 const angle=Math.atan2(dy,Math.max(28,Math.abs(dx)))+(m.id==='spray'?Math.sin(g.frame*1.67)*.07:0);
 e.assassin.shots.push({m,x,y,vx:m.dir*speed*Math.cos(angle),vy:speed*Math.sin(angle),until:g.frame+67});
 g.sound?.(m.id==='taser'?'guardLaser':m.id==='fireball'?'ruinsFlame':'guardSaw');
}
function assassinClearPath(g,q,x,y){
 const p=g.p,dx=x-q.x,dy=y-q.y;
 const cover=g.coverContact(q.x,q.y,dx,dy);
 const hit=segmentBoxEntry(q.x,q.y,dx,dy,p.x-26,p.x+26,p.y+5,p.y+124);
 if(cover!==undefined&&cover!==null&&(hit===null||cover<hit))return 'blocked';
 return hit===null?'clear':'hit';
}
function updateAssassinProjectiles(g,e){
 const s=e.assassin,f=g.frame,p=g.p;
 s.shots=s.shots.filter(q=>{
  const x=q.x+q.vx,y=q.y+q.vy;
  const state=assassinClearPath(g,q,x,y);
  if(state==='hit'){
   const landed=assassinAttackHit(g,e,q.m,Math.sign(q.vx));
   if(q.m.id==='taser'&&landed&&p.hp&&assassinMode(g,e)==='elemental'){
    s.tether={m:q.m,at:f};p.stagger=Math.max(p.stagger,f+53);p.recoil=0;
   }
  }
  q.x=x;q.y=y;
  return state==='clear'&&f<q.until&&x>W&&x<ARENA_END&&y>0&&y<625;
 });
 if(s.tether){
  const age=f-s.tether.at;
  if(age>=52||!p.hp||assassinMode(g,e)!=='elemental'||Math.abs(p.x-e.x)>490)s.tether=null;
  else if(age>0&&age%16===0){
   if(assassinAttackHit(g,e,s.tether.m,Math.sign(p.x-e.x)||e.face,.43,35)){
    p.stagger=Math.max(p.stagger,s.tether.at+53);p.recoil=0;
   }
  }
 }
 if(!s.bomb)return;
 const b=s.bomb,age=f-b.at;
 if(age===45&&Math.abs(p.x-b.x)<=105&&p.y<130){
  if(assassinAttackHit(g,e,b.m,Math.sign(p.x-b.x)||b.m.dir)){
   p.stagger=Math.max(p.stagger,f+56);p.recoil=0;
  }
 }
 if(age===45)g.sound?.('jiraiBlast');
 if(age>=67)s.bomb=null;
}
function updateFactoryAssassin(g,e){
 const s=e.assassin,p=g.p,f=g.frame;
 if(!e.hp){s.move=null;s.tether=null;s.bomb=null;s.shots=[];return;}
 if(s.mode!=='neutral'&&f>=s.until)assassinSetMode(g,e,'neutral');
 else if(s.mode==='neutral'&&f>=s.idleAt)assassinSetMode(g,e,Math.random()<.5?'physical':'elemental');
 updateAssassinProjectiles(g,e);
 if(e.frozenUntil>f){if(s.freezeAt==null)s.freezeAt=f;}else s.freezeAt=null;
 if(e.down>f){if(s.downAt==null)s.downAt=f;}else if(s.downAt!=null){s.downAt=null;s.getupAt=f;}
 if(e.stagger>f){if(s.staggerAt==null)s.staggerAt=f;}else s.staggerAt=null;
 if(e.stagger>f||e.down>f||e.frozenUntil>f){
  s.move=null;g.physics(e,W+68,ARENA_END-67);return;
 }
 if(!s.move){
  e.speed=0;
  g.physics(e,W+68,ARENA_END-67);
  e.face=Math.sign(p.x-e.x)||e.face;
  const gap=Math.abs(p.x-e.x);
  if(g.options.ai==='idle'||!p.hp||f<s.next)return;
  if(gap>530){
   const old=e.x;g.travel(e,e.face*134,W+68,ARENA_END-67);
   s.travel+=Math.abs(e.x-old);if(e.x!==old)s.walkAt=f;return;
  }
  startAssassinAttack(g,e,assassinSelect(g,e,s.mode));return;
 }
 const m=s.move,age=f-m.at-m.tell;
 if(age<0)return;
 if(age>=m.active){
  e.y=e.floorY;
  if(age>=m.active+m.recover){s.move=null;s.next=f+19;}
  return;
 }
 switch(m.id){
 case 'dash':
  g.travel(e,m.dir*680*m.speed,W+68,ARENA_END-67);
  assassinContact(g,e,m,146,153);break;
 case 'thrust':assassinContact(g,e,m,187,115);break;
 case 'spin':{
  const gap=Math.round(8/m.speed);
  if(age%gap===0)assassinContact(g,e,m,137,142,age,true);
  break;
 }
 case 'spray':
  if(age%Math.round(4/m.speed)===0)assassinShoot(g,e,m);
  break;
 case 'shotgun':
  if(age===0)g.sound?.('heavyMissile');
  assassinContact(g,e,m,205,158);break;
 case 'fireball':case 'taser':
  if(age===0)assassinShoot(g,e,m);
  break;
 case 'icebeam':{
  const loc=assassinNozzle(e,m),reach=(p.x-loc.x)*m.dir;
  if(age===0)g.sound?.('hyochuThrust');
  if(!m.hits.has(0)&&reach>=0&&reach<=615&&p.y<loc.y+16&&p.y+124>loc.y-16){
   m.hits.add(0);
   if(assassinAttackHit(g,e,m,m.dir)){p.stagger=Math.max(p.stagger,f+42);p.recoil=0;p.assassinFrostUntil=f+42;}
  }
  break;
 }
 case 'magnet':
  if(age===0)s.bomb={x:clamp(m.aim,W+62,ARENA_END-62),from:assassinNozzle(e,m),m,at:f};
  break;
 case 'punch':{
  if(age<29)m.aim=p.x;
  e.y=e.floorY+Math.sin(age/(m.active-1)*Math.PI)*162;
  e.x=clamp(e.x+clamp(m.aim-e.x,-16,16),W+68,ARENA_END-67);
  if(age===m.active-1){
   g.earthShake?.(16);g.fx('dust',e.x,e.floorY,{life:38});g.sound?.('earthCrash');
   m.impact=f;assassinContact(g,e,m,142,68,0,true,157);
  }
  break;
 }
 }
}

function assassinPose(g,e){
 const m=e.assassin.move;
 if(!e.hp||e.down>g.frame)return 'impact';
 if(!m)return e.speed?'charge':'idle';
 const age=g.frame-m.at-m.tell;
 if(age>=m.active&&m.id!=='punch')return 'idle';
 if(m.id==='punch')return age<0?'charge':age<m.active-1?'leap':'impact';
 if(m.id==='dash'||m.id==='thrust'||m.id==='spin')return age<0?'charge':'blade';
 if(m.id==='shotgun'||m.id==='spray')return 'gun';
 return 'charge';
}
function paintAssassinArc(c,x,y,tx,ty,frame,color,weight=2){
 const n=9,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;
 let last=[x,y];
 for(let i=1;i<=n;i++){
  const t=i/n,jitter=Math.sin(i*17+frame*1.1)*Math.sin(t*Math.PI)*8;
  const next=[x+dx*t-dy/len*jitter,y+dy*t+dx/len*jitter];
  stroke(c,...last,...next,color,weight);last=next;
 }
}
function paintAssassinReactor(c,x,y,r,color,light){
 c.save();c.translate(x,y);
 const glow=c.createRadialGradient(0,0,r*.3,0,0,r*2.9);
 glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
 c.globalAlpha=light;ellipse(c,0,0,r*2.9,r*2.9,glow);
 c.globalAlpha=1;
 ellipse(c,0,0,r*1.22,r*1.19,'#21272b');
 ellipse(c,0,0,r*.6,r*.57,color);
 for(let i=0;i<6;i++){
  c.beginPath();c.arc(0,0,r*.87,i*Math.PI/3+.09,(i+1)*Math.PI/3-.09);
  c.lineWidth=r*.26;c.strokeStyle=color;c.stroke();
 }
 c.restore();
}
function paintFactoryAssassin(c,g,offset,e){
 const s=e.assassin,m=s.move,f=g.frame,x=e.x-offset,y=FLOOR-e.y;
 const key=assassinPose(g,e),img=art.assassin?.[key]?.image;
 if(!paintAssassinAtlas(c,g,e,x,y)&&img){
  const [chestX,chestY,chestSize,height,stance]=ASSASSIN_POSES[key];
  const w=height*img.width/img.height,side=e.face>0?-1:1;
  ellipse(c,x,FLOOR-e.floorY+2,74,9,'#0c10118f');
  c.save();
  c.translate(x,y);c.scale(side,1);
  c.globalAlpha=e.hp?1:clamp(1-(f-(e.defeatAt??f))/40,0,1);
  if(e.frozenUntil>f)c.filter='brightness(1.38) saturate(.43)';
  else if(e.flash>f)c.filter='brightness(1.45)';
  c.drawImage(img,-w*stance,-height,w,height);
  c.filter='none';
  paintAssassinReactor(c,w*(chestX-stance),height*(chestY-1),height*chestSize,
   ASSASSIN_COLOR[assassinMode(g,e)],.22+(s.flash>f?.22:0)+Math.sin(f*.14)*.05);
  c.restore();
 }
 for(const q of s.shots){
  const px=q.x-offset,py=FLOOR-q.y,a=q.m.id;
  if(a==='taser'){
   for(const h of [-5,5]){
    stroke(c,px-q.vx*1.5,py+h,px+q.vx*.6,py+h,'#79bbff6a',4);
    stroke(c,px-q.vx,py+h,px+q.vx*.5,py+h,'#e4faff',1.8);
   }
  }else if(a==='fireball'){
   ellipse(c,px-q.vx*.35,py,27,17,'#ff522d70');
   ellipse(c,px,py,14,10,'#fb732d');ellipse(c,px,py,7,5,'#fff6b8');
  }else{
   stroke(c,px-q.vx*1.5,py-q.vy*1.5,px,py,'#64dbfc62',8);
   stroke(c,px-q.vx*1.12,py-q.vy*1.12,px,py,'#d7faff',2.2);
  }
 }
 if(s.tether){
  const p=g.p;
  for(const z of [-8,8])paintAssassinArc(c,x+z,y-108,p.x-offset+z,FLOOR-p.y-80+z,f+z,'#abe8ff',2.4);
 }
 if(s.bomb){
  const b=s.bomb,age=f-b.at,u=Math.min(1,age/23);
  const bx=b.from.x+(b.x-b.from.x)*u-offset,by=FLOOR-b.from.y*(1-u)-95*Math.sin(Math.PI*u);
  if(age<45){
   ellipse(c,bx,by,17,14,'#de75ff68');ellipse(c,bx,by,7,6,'#ebc4ff');
   if(age>22){
    c.strokeStyle='#e99afa';c.lineWidth=2;c.beginPath();c.ellipse(bx,FLOOR,107,14,0,0,Math.PI*2);c.stroke();
   }
  }else{
   const opacity=1-(age-45)/22;
   c.save();c.globalAlpha=opacity;ellipse(c,bx,FLOOR-38,107,58,'#aa4ae86f');
   for(let i=0;i<8;i++)paintAssassinArc(c,bx,FLOOR-24,bx+Math.cos(i*2.4)*102,FLOOR-38-Math.sin(i*.9)*51,f+i,'#e6a8ff');
   c.restore();
  }
 }
 if(!m)return;
 const age=f-m.at-m.tell,at=assassinNozzle(e,m),ax=at.x-offset,ay=FLOOR-at.y;
 if(age<0){
  const pulse=.47+Math.sin(f*.48)*.2;
  if(['icebeam','spray','shotgun','fireball','taser'].includes(m.id))ellipse(c,ax,ay,19,14,rgb('163,226,255',pulse));
  if(m.id==='icebeam'){
   c.save();c.setLineDash([12,10]);stroke(c,ax,ay,ax+m.dir*615,ay,'#92d9f484',1.5);c.restore();
  }
 }else if(age<m.active){
  if(m.id==='icebeam'){
   for(const [w,color] of [[37,'#62bffa48'],[23,'#72d5ffb0'],[10,'#afebff'],[3,'#f3ffff']])
    stroke(c,ax,ay,ax+m.dir*615,ay,color,w);
   for(let i=0;i<15;i++){
    const dx=(i*89+f*10)%615;
    ellipse(c,ax+dx*m.dir,ay+Math.sin(f+i*4)*23,1.8,1.4,'#c7fcff');
   }
  }else if(m.id==='dash'||m.id==='thrust'||m.id==='spin'){
   c.save();c.translate(x,y-105);c.rotate(m.id==='spin'?age*.71:0);
   c.strokeStyle='#7aeaffd0';c.lineWidth=6;c.beginPath();
   c.ellipse(m.id==='spin'?0:m.dir*75,0,m.id==='thrust'?103:81,28,0,0,Math.PI*1.59);c.stroke();c.restore();
  }else if(m.id==='shotgun'&&age<6){
   for(let i=0;i<7;i++)stroke(c,ax,ay,ax+m.dir*(115+age*15),ay+(i-3)*(12+age*2),'#b6effcb6',2.2);
  }else if(m.id==='punch')ellipse(c,m.aim-offset,FLOOR-3,72,8,'#ff925681');
 }
 if(m.impact!==undefined&&f-m.impact<18){
  const u=(f-m.impact)/18;
  c.strokeStyle=rgb('255,182,105',1-u);c.lineWidth=3;c.beginPath();
  c.ellipse(x,FLOOR-1,36+u*134,4+u*12,0,0,Math.PI*2);c.stroke();
 }
}
function paintFactory(c,g){
 const r=g.ruins,area=r.areaInfo,frame=g.frame-r.started;
 const background=art.factory?.[area.plate]?.image;
 c.fillStyle='#252a31';c.fillRect(0,0,W,H);
 if(background){
  const deck={plate:.59,sorting:.82,freight:.81,maintenance:.81,approach:.82,foundry:.765,press:.767,core:.79,turbine:.705,hangar:.742,landing:.715,coolant:.75,vault:.75,repair:.81,shaft:.74,yard:.741}[area.plate];
  const seam=Math.round(deck*background.height);
  c.drawImage(background,0,0,background.width,seam,0,0,W,FLOOR);
  c.drawImage(background,0,seam,background.width,background.height-seam,0,FLOOR,W,H-FLOOR);
 }
 paintProduction(c,g,area,frame);
 paintMagneticFactory(c,g,r);
 if(area.jackBoss){
  for(const x of [863,1014])machineMetal(c,x,FLOOR-90,13,90);
  stroke(c,870,FLOOR-12,1018,FLOOR-73,'#53606a',7);
 }
 for(const deck of area.stone)if(deck.kind==='factoryDeck')paintFactoryDeck(c,deck,frame);
 if(r.lift)paintFactoryLift(c,g,r.lift);
 if(area.saw)paintFactorySaw(c,factorySaw(area,frame),frame);
 if(area.wires)paintFactoryWires(c,area.wires,frame);
 if(area.breakdowns)paintFactoryBreakdowns(c,g,area.breakdowns,frame);
 if(Number.isFinite(area.exit)&&!g.encounterLocked()&&(!area.poweredExit||r.lift.powerAt!==null)){
  const y=FLOOR-area.exit-32;
  stroke(c,1035,y,1060,y,'#bdf4ff',3);
  stroke(c,1051,y-8,1060,y,'#bdf4ff',3);
  stroke(c,1051,y+8,1060,y,'#bdf4ff',3);
 }
 const stations=area.boss||area.guards?FACTORY_STATIONS:area.station?[area.station]:[];
 for(const [x,form] of stations){
  const normal=form==='normal',color=normal?'#ece7d9':'#a2e8ff';
  ellipse(c,x,FLOOR+1,19,5,color+'7f');
  if(normal){
   stroke(c,x-4,FLOOR-37,x+5,FLOOR-24,color,3);
   stroke(c,x-2,FLOOR-24,x+6,FLOOR-15,color,3);
   stroke(c,x-8,FLOOR-26,x+3,FLOOR-35,color,2);
  }else paintElementGem(c,form,x,FLOOR-27+Math.sin(g.visualFrame*.08)*3,34);
 }
}
function paintFactoryHUD(c,g){
 if(jackEncounter(g)){jackHUD(c,g);return;}
 const p=g.p,e=g.d,guards=g.ruins.areaInfo.guards||g.ruins.bot;
 const mode=e.assassin?assassinMode(g,e):'neutral',color=ASSASSIN_COLOR[mode],station=factoryStation(g);
 round(c,22,18,240,65,8,'#141b22ec');
 text(c,'REINA   '+Math.ceil(p.hp)+' / '+p.max+' HP',38,41,13,'#fff4e8','left',true);
 text(c,GEM[g.currentGem()].name??g.currentGem(),38,66,12,GEM[g.currentGem()].color,'left',true);
 round(c,345,18,430,63,8,'#141b22ec');
 text(c,g.ruins.done?'Factory cleared':g.ruins.areaInfo.name,W/2,55,22,'#fff4e8','center',true);
 text(c,g.ruins.bot||g.ruins.car?'FACTORY   ·   MAGNETIC WORKS':[11,12].includes(g.ruins.area)?'FACTORY   ·   LOWER ROUTE':'FACTORY  '+factoryRouteStep(g.ruins.area)+' / '+FACTORY_MAIN_ROUTE.length,W/2,31,10,'#d7c095','center',true);
 if(guards){
  const targets=[e,...g.extraGuards,...g.ruins.optiEyes];
  round(c,793,18,305,65+27*g.ruins.optiEyes.length,8,'#141b22ec');
  for(const [i,target] of targets.entries()){
   const y=36+i*27;
   text(c,target.optiEye?'OPTI-EYE':target.guardAI.config.name??(target.guardAI.heavy?'CLOCKWORK HEAVY':'CLOCKWORK GUARD'),809,y,12,'#fff4e8','left',true);
   round(c,809,y+6,272,4,2,'#674649');
   if(target.hp>0)round(c,809,y+6,272*target.hp/target.max,4,2,'#ef7858');
  }
 }else if(e.hp>0){
  round(c,793,18,305,65,8,'#141b22ec');
  text(c,'A-TYPE-900 ASSASSINATOR',809,40,13,'#fff4e8','left',true);
  round(c,809,48,272,5,2,'#674649');
  round(c,809,48,272*e.hp/e.max,5,2,'#ef7858');
  const label=mode==='neutral'?'WHITE · NO IMMUNITY':mode==='physical'?'YELLOW · PHYSICAL IMMUNITY':'RED · ELEMENTAL IMMUNITY';
  text(c,label,809,69,11,color,'left',true);
  if(mode!=='neutral')text(c,Math.ceil((e.assassin.until-g.frame)/60)+'s',1081,69,12,color,'right',true);
 }
 if(p.assassinFrostUntil>g.frame){
  const y=FLOOR-p.y;
  for(let i=0;i<8;i++)ellipse(c,ruinsLocal(p.x)+Math.sin(i*4.1)*30,y-12-i*13,1.8,2,'#cef7ffee');
 }
 const amnesia=p.optiAmnesia;
 if(amnesia?.until>g.frame){
  round(c,22,93,278,35,7,'#473309ec');
  text(c,'AMNESIA · '+OPTI_LABEL[amnesia.lock]+' locked',35,115,12,'#ffe682','left',true);
  text(c,Math.ceil((amnesia.until-g.frame)/60)+'s',284,115,12,'#ffe682','right',true);
 }
 const r=g.ruins,area=r.areaInfo;
 const casting=r.chargingLift(g);
 if(casting){
  const age=g.frame-r.lift.powerAt;
  const pose=heroPlacement(g,W),[x,y]=pose.key.palm?effectPoint(pose,...pose.key.palm):[ruinsLocal(p.x)+65,FLOOR-103];
  templeGlow(c,x,y,39,'114,229,255',.92);
  if(age>=12){
   const tx=r.lift.right-21,ty=FLOOR-r.lift.height-44;
   c.save();c.shadowColor='#36beff';c.shadowBlur=15;
   for(let i=0;i<4;i++)paintAssassinArc(c,x,y,tx,ty,g.frame+i*7,i===0?'#4cdfff':'#fffed7',i===0?6:1.7);
   c.restore();weldSpray(c,tx,ty,g.frame,'119,227,255');
  }
 }
 const prompt=casting?'Charging lift motor…':r.lift?.powerAt===null&&ruinsStanding(p,r.lift.terminal,0,45)?
  g.currentGem()==='storm'?'Storm Form · Lift motor in range':'Storm Form needed · Use the nearby Storm station':null;
 const route=area.hint??{
  sorting:'Follow the belts or climb above the runaway saw.',
  freight:'Lift to Maintenance Shop · Walk right to Coolant Gallery',
  maintenance:'Use the catwalks or cross live wiring in Storm Form.',
  approach:'Lift to Reactor Bay · Walk right to Transformer Vault'
 }[area.plate];
 const formName=station?.[1]==='normal'?'Regular':station?.[1]==='storm'?'Storm':station?.[1]==='magnetic'?'Magnetic':'Ice';
 const message=r.done?'Factory cleared · Skyrail secured':r.respawn?.kind==='breach'?'Reactor breach · Restarting evacuation':area.boss&&r.deadline!==null?'Core unstable! Run right through the emergency exit.':(r.bot||r.car)&&(!station||g.currentGem()==='magnetic'||r.link)?factoryMagneticHint(g,r):station&&!optiAmnesiaLocked(g,'items')?'Up / D-pad Up · Switch to '+formName+' Form':
  guards?(g.encounterLocked()?'Defeat the Clockworks and the Opti-eye.':'Assembly Floor clear · Continue right to Sorting Bay.'):
  prompt??(r.flash?.until>g.frame?r.flash.text:null)??route??(mode==='physical'?'Yellow reactor · Use elemental attacks.':mode==='elemental'?'Red reactor · Use physical attacks.':
  'White reactor · The next hit sets its immunity.');
 if(r.deadline!==null){
  round(c,821,19,268,58,8,'#410f16ef');
  text(c,'EVACUATE    '+(Math.max(0,r.deadline-g.frame)/60).toFixed(1)+' s',955,55,20,'#ffded0','center',true);
 }
 round(c,245,H-52,630,33,8,'#141b22ec');
 text(c,message,W/2,H-31,14,'#fff4e8','center',true);
}
