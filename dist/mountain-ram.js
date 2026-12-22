// Regular cliff enemy. Durations are simulation frames at 60 Hz.
const MOUNTAIN_RAM=Object.freeze({
 hp:92,height:110,radius:62,speed:158,notice:560,
 charge:{tell:25,active:22,recover:32,speed:1100,damage:.14,force:1160},
 stomp:{tell:20,flight:26,recover:29,range:265,height:112,body:48,
  direct:.18,air:.07,wave:.07,waveSpeed:620,waveRange:245},
 pin:{tell:26,active:10,recover:37,speed:420,damage:.12,cooldown:210,hold:54,release:12},
 launcher:{tell:14,active:5,recover:17,range:104,damage:.07,force:690,launch:440}
});
const RAM_DOWN={speed:470,gravity:2.6,frames:49,dragAfter:5,drag:.74};
const RAM_KNOCKDOWN_MOVES=new Set(['Ram charge','Stomp crush','Stomp shockwave','Stomp air clip']);
const ramFallActive=(actor,frame)=>Boolean(actor.ramFall&&actor.ramFall.at===actor.fallAt&&actor.down>frame);
const RAM_PIN_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const RAM_PIN_CELL=[600,420],RAM_PIN_BASELINE=396,RAM_PIN_CENTER=170,RAM_PIN_SCALE=.8;
// Artist-reviewed horizontal Reina pivots are defined in the paired sheet manifest.
let ramPinPivots={"normal":[303,303,288,267,258,258,259,268,271,291,310,323],"fire":[303,303,288,267,258,258,259,268,271,291,310,323],"ice":[303,303,288,267,258,258,259,268,271,291,310,323],"storm":[303,303,288,267,258,258,259,268,271,291,310,323],"magnetic":[303,303,288,267,258,258,259,268,271,291,310,323],"earth":[303,303,288,267,258,258,259,268,271,291,310,323]},
 ramPinGrounds={"normal":[393,393,391,383,385,389,384,385,381,376,372,382],"fire":[389,392,389,388,392,392,388,387,384,372,370,381],"ice":[392,391,392,390,394,393,392,389,390,374,368,374],"storm":[390,390,392,387,387,389,390,388,382,373,368,378],"magnetic":[394,394,392,391,391,395,395,392,384,384,384,386],"earth":[390,394,390,388,389,391,388,389,382,374,375,380]};
const ramSolo={};
function loadMountainRamManifest(){
 if(ramSolo.images)return Promise.resolve();
 if(ramSolo.pending)return ramSolo.pending;
 return ramSolo.pending=readMountainRamSheets().finally(()=>{ramSolo.pending=null});
}
async function readMountainRamSheets(){
 if(typeof fetch==='undefined'||typeof location==='undefined'||location.protocol==='file:')return;
 try{
  const base='assets/mountain-ram/',r=await fetch(base+'manifest.json');
  if(!r.ok)return;
  const m=await r.json();
  ramPinPivots=m.moves.pin.reinaXByForm;ramPinGrounds=m.moves.pin.ramFootYByForm;
  if(!m.moves.walk||typeof loadImage!=='function')return;
  const entries=Object.entries(m.moves).filter(([,move])=>!move.paired);
  const images=await Promise.all(entries.map(async ([name,move])=>{
   const image=await loadImage(base+move.file),[w,h]=move.cell;
   if(image.width!==w*move.cols||image.height!==h*Math.ceil(move.frames/move.cols))throw Error(move.file);
   return [name,image];
  }));
  Object.assign(ramSolo,{moves:m.moves,images:Object.fromEntries(images)});
 }catch(error){console.warn('Mountain Ram fallback:',error.message)}
}
function ramDrawing(t,f,moves=ramSolo.moves){
 const ai=t.ram,m=ai.move;
 function span(name,age,duration,[lo,hi]=[0,moves[name].frames-1]){
  return {name,index:lo+clamp(Math.floor(age*(hi-lo+1)/Math.max(1,duration)),0,hi-lo)};
 }
 if(!t.hp)return span('defeat',f-(t.defeatAt??f),38);
 if(t.down>f){
  const age=f-(t.fallAt??t.down-49);
  if(t.y>(t.floorY??0)+3)return span('air',age,26);
  if(t.down-f<=14)return span('rise',14-(t.down-f),14);
  if(age<12)return span('fall',age,12);
  return span('down',(age-12)%36,36);
 }
 if(t.stagger>f||t.reel>f){
  const age=f-(ai.hitAt??t.hurtAt??f);
  return age<12?span('hurt',age,12):span('stagger',(age-12)%24,24);
 }
 if(m){
  const name=m.id==='pin'?'approach':m.id,v=moves[name],spec=MOUNTAIN_RAM[m.id];
  const age=f-m.start,u=age-spec.tell,d=spec.active??spec.flight;
  if(u<0)return span(name,age,spec.tell,v.tell);
  if(m.id==='charge'&&m.blocked){
   const start=m.brakeAt??f;
   return span('brake',f-start,Math.min(24,m.start+spec.tell+d+spec.recover-start));
  }
  if(u<d)return span(name,u,d,v.active);
  return span(name,u-d,spec.recover,v.recover);
 }
 if(t.y>(t.floorY??0)+3)return span('air',f%26,26);
 // One step spans 94 original art pixels. Lock the stance phase to travel.
 if(ai.walkAt===f)return span('walk',ai.distance%(188/3),188/3);
 return span('idle',f%60,60);
}
function drawRamSolo(c,g,t,x,y,deadAge){
 if(!ramSolo.images)return false;
 const {name,index}=ramDrawing(t,g.frame),m=ramSolo.moves[name],image=ramSolo.images[name];
 const [w,h]=m.cell,s=RAM_PIN_SCALE;
 c.save();c.translate(x,y);
 if(g.ruins?.frost&&Math.abs(t.y-t.floorY)<1){
  const floor=ramSupport(g,t),u=ruinsLocal(t.x);
  if(floor){
   const a=Math.max(floor.left,u-40),b=Math.min(floor.right,u+40);
   c.rotate(-Math.atan2(g.ruins.ledgeTop(floor,b)-g.ruins.ledgeTop(floor,a),b-a));
  }
 }
 c.scale(t.face*s,s);
 if(!t.hp)c.globalAlpha*=clamp((38-deadAge)/14,0,1);
 if(t.flash>g.frame)c.filter='brightness(1.3)';
 const draw=i=>c.drawImage(image,i%m.cols*w,Math.floor(i/m.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 if(name==='idle'&&g.frame%5===0){c.save();c.globalAlpha*=.15;draw((index+11)%12);c.restore()}
 draw(index);c.restore();return true;
}
const MOUNTAIN_RAM_ART={
 idle:{src:'./mountain-ram-idle.webp'},lower:{src:'./mountain-ram-lower.webp'},
 charge:{src:'./mountain-ram-charge.webp'},jump:{src:'./mountain-ram-jump.webp'},
 horn:{src:'./mountain-ram-horn.webp'},
 ...Object.fromEntries(RAM_PIN_FORMS.map(form=>['pin-'+form,{src:'./assets/mountain-ram/pin-'+form+'.png'}]))
};

function makeMountainRam(g,x){
 if(!ramSolo.images&&typeof Image!=='undefined')void loadMountainRamManifest();
 return {...freshActor(x,MOUNTAIN_RAM.hp,-1),kind:'dwarf',hasAxe:false,metalArmor:false,
  elementRules:true,weaknesses:['fire'],resistances:['earth'],
  ram:{ready:g.frame+30,waves:[],afterLauncher:false}};
}

// The ram brakes at its own footing. Reina's recoil uses the level's floor
// and recovery system, so a hit can send her past that same edge.
function ramSupport(g,t){
 if(!g.ruins)return null;
 const x=ruinsLocal(t.x);
 return g.ruins.solids(g).find(s=>
  x>=s.left&&x<=s.right&&Math.abs(g.ruins.ledgeTop(s,x)-(t.floorY??0))<10);
}
function moveMountainRam(g,t,speed,low,high){
 const supported=onFloor(t),ground=ramSupport(g,t);
 g.travel(t,speed,low,high);
 if(supported&&ground)t.y=t.floorY=g.ruins.ledgeTop(ground,ruinsLocal(t.x));
}
function ramHit(g,t,name,damage,force,dir,launch=0){
 const p=g.p,previous=g.last;
 if(p.down>g.frame||!p.hp)return false;
 g.applyDamage('hero',p.max*damage,force,dir,name,launch,'normal',0,t);
 if(g.last===previous||g.last?.who!=='hero'||g.last.damage<=0)return false;
 p.leap=null;p.speed=0;
 g.sound?.(g.last.knocked?'heavyImpact':'statueStep');
 return true;
}
function ramGround(g,x,y){
 if(!g.ruins)return y===0;
 const local=ruinsLocal(x);
 return g.ruins.solids(g).some(s=>local>=s.left&&local<=s.right&&Math.abs(g.ruins.ledgeTop(s,local)-y)<12);
}
function tickRamWaves(g,t){
 const p=g.p,c=MOUNTAIN_RAM.stomp;
 t.ram.waves=t.ram.waves.filter(w=>{
  const next=w.x+w.dir*c.waveSpeed*DT;
  if(Math.abs(next-w.origin)>c.waveRange||!ramGround(g,next,w.y)||g.earthBarrier(w.x,next,w.y+12))return false;
  if(!w.contact.hit&&(p.x-w.x)*w.dir>=-18&&(p.x-next)*w.dir<=18&&
     onFloor(p)&&p.vy<=0&&Math.abs(p.y-w.y)<18&&ramGround(g,p.x,w.y)){
   w.contact.hit=true;
   ramHit(g,t,'Stomp shockwave',c.wave,215,w.dir);
  }
  w.x=next;return true;
 });
}

// Pairs lock both actors on a single safe floor and render one composite.
function ramPinImage(form){return art.mountainRam?.['pin-'+form]?.image;}
function ramPinVisible(g){return !!(g.p.ramPin&&ramPinImage(g.p.ramPin.form));}
function ramPinSafe(g,t,dir){
 // The separate Duskrise platform controller has its own player physics.
 // Do not start a floor restraint there or on moving/narrow/steep footing.
 if(typeof g.currentGem!=='function'||g.room!==1||g.ruins&&!g.ruins.frost)return false;
 const x=t.x,y=t.floorY??0,l=x-78,r=x+78;
 const edge=x+dir*190,lo=Math.min(l,edge),hi=Math.max(r,edge);
 if(!g.ruins){const [a,b]=g.clockworkBounds();return y===0&&lo>=a&&hi<=b;}
 const support=ramSupport(g,t);
 if(!support)return false;
 const a=ruinsLocal(lo),b=ruinsLocal(hi);
 if(a<support.left||b>support.right)return false;
 const ya=g.ruins.ledgeTop(support,a),yb=g.ruins.ledgeTop(support,b),rise=(yb-ya)/(hi-lo);
 if(Math.abs(rise)>.22)return false;
 for(let u=a;u<=b;u+=12)if(Math.abs(g.ruins.ledgeTop(support,u)-(ya+(u-a)*rise))>5)return false;
 return true;
}
function ramPinEligible(g,t,dir){
 const p=g.p,f=g.frame;
 return typeof g.currentGem==='function'&&ramPinImage(g.currentGem())&&p.hp>0&&
  !p.ramPin&&!p.ringoStuck&&!p.mineWeb&&!p.transform&&!g.manipulation&&!g.kugutsu&&
  !g.ruins?.bearHold&&!g.ruins?.hang&&!g.ruins?.respawn&&!g.ruins?.passage&&
  p.down<=f&&p.stagger<=f&&onFloor(p)&&onFloor(t)&&Math.abs(p.y-t.y)<(g.ruins?.frost?35:5)&&
  !p.coverFloor&&!t.manipulated&&ramPinSafe(g,t,dir);
}
function ramPinCel(g,q){
 const age=g.frame-q.start;
 if(q.releaseAt!==null)return Math.min(11,10+Math.floor((g.frame-q.releaseAt)/6));
 return age<12?Math.min(3,Math.floor(age/3)):4+Math.floor((age-12)/4)%6;
}
function ramPinPlace(g,q){
 const pivot=ramPinPivots[q.form]?.[ramPinCel(g,q)]??(ramPinCel(g,q)>=10?340:300);
 g.p.x=q.x+q.dir*(pivot-RAM_PIN_CENTER)*RAM_PIN_SCALE;
 g.p.y=g.p.floorY=q.support?g.ruins.ledgeTop(q.support,ruinsLocal(g.p.x)):q.y;
}
function startRamPin(g,t,dir){
 const p=g.p,q={owner:t,form:g.currentGem(),start:g.frame,dir,x:t.x,y:t.y,releaseAt:null,taps:0,lastTap:-Infinity};
 q.support=ramSupport(g,t);
 q.tilt=q.support?Math.atan2(g.ruins.ledgeTop(q.support,ruinsLocal(t.x+dir*120))-t.y,dir*120):0;
 p.ramPin=t.ram.pin=q;t.ram.move=null;
 p.move=p.leap=p.ramFall=null;p.recoil=p.vy=p.speed=0;p.face=-dir;
 p.down=g.frame+MOUNTAIN_RAM.pin.hold+MOUNTAIN_RAM.pin.release+1;
 p.stagger=Math.max(p.stagger,p.down);p.knockAirborne=false;
 g.chargeGesture=g.comboLink=null;g.input.guard=false;
 ramPinPlace(g,q);
}
function releaseRamPin(g){
 const p=g.p,q=p.ramPin;if(!q)return;
 q.owner.ram.pin=null;q.owner.ram.ready=g.frame+45;
 q.owner.ram.pinReady=g.frame+MOUNTAIN_RAM.pin.cooldown;
 p.ramPin=null;p.down=g.frame;p.stagger=g.frame+5;p.recoil=p.vy=p.speed=0;
 p.knockAirborne=false;p.ramFall=null;
}
function ramPinTick(g){
 const p=g.p,q=p.ramPin;if(!q)return false;
 const t=q.owner,f=g.frame,d=MOUNTAIN_RAM.pin;
 if(!p.hp||!t.hp||t.stagger>f||t.down>f||t.reel>f||t.frozenUntil>f||t.manipulated||
    !g.enemies().includes(t)||!ramPinSafe(g,t,q.dir)||Math.abs(t.x-q.x)>1||Math.abs(t.y-q.y)>1){
  releaseRamPin(g);return false;
 }
 if(q.releaseAt===null&&(f-q.start>=d.hold||q.taps>=4&&f-q.start>=12||g.currentGem()!==q.form))q.releaseAt=f;
 if(q.releaseAt!==null&&f-q.releaseAt>=d.release){releaseRamPin(g);return true;}
 ramPinPlace(g,q);p.recoil=p.vy=p.speed=0;p.face=-q.dir;
 return true;
}
function ramPinInput(g,kind,pressed){
 const q=g.p.ramPin;if(!q)return false;
 if(pressed&&['attack','dodge','jump'].includes(kind)&&q.releaseAt===null&&g.frame-q.lastTap>=4){
  q.lastTap=g.frame;q.taps++;
 }
 return true;
}

function updateMountainRam(g,t){
 const ai=t.ram,p=g.p,c=MOUNTAIN_RAM,f=g.frame;
 if(g.room!==1)return;
 if(ai.pin)return;
 tickRamWaves(g,t);
 const ground=ramSupport(g,t);
 const [low,high]=!g.ruins?g.clockworkBounds():ground?
  [ruinsWorld(ground.left+9),ruinsWorld(ground.right-9)]:[t.x,t.x];
 t.speed=0;
 if(!t.hp||t.stagger>f||t.reel>f||t.down>f){
  if((t.stagger>f||t.reel>f)&&ai.lastHurt!==f-1)ai.hitAt=f;
  ai.lastHurt=f;
  ai.move=null;ai.afterLauncher=false;
  g.physics(t,low,high);
  if(t.down>f){g.finishTornadoSlam(t);g.finishTenkuLanding(t);}
  return;
 }
 if(ai.move){tickRamMove(g,t,low,high);return;}
 g.physics(t,low,high);
 if(g.options.ai==='idle'||!p.hp||p.down>f||!onFloor(t))return;
 const gap=Math.abs(p.x-t.x);
 if(gap>bleedNotice(p,c.notice))return;
 const dir=Math.sign(p.x-t.x)||t.face;
 t.face=dir;
 const close=Math.abs(p.y-t.y)<62&&gap<=c.launcher.range;
 const directLane=Math.abs(p.y-t.y)<42&&ramGround(g,p.x,t.y);
 const pinReady=(ai.last==='charge'||ai.last==='stomp')&&gap>=90&&gap<=165&&f>=(ai.pinReady??0)&&ramPinEligible(g,t,dir);
 const choice=ai.afterLauncher&&gap<385?'charge':pinReady?'pin':close?'launcher':
  gap<=c.stomp.range&&(!directLane||ai.last==='charge'||gap<165)?'stomp':
  directLane&&gap<=385?'charge':null;
 if(choice&&f>=ai.ready){
  const barrier=g.earthBarrier(t.x,p.x,t.y+30);
  const landing=clamp(barrier?barrier.x-dir*50:p.x,low,high);
  ai.move={id:choice,unblockable:choice==='pin'||choice==='stomp',dir,start:f,x:t.x,y:t.y,contact:{hit:false},landing,
   landY:ground?g.ruins.ledgeTop(ground,ruinsLocal(landing)):t.y};
  ai.afterLauncher=false;ai.last=choice;
  g.sound?.(choice==='stomp'?'ruinsSlab':'ringoWind');
  return;
 }
 if(!close&&gap>95){
  const speed=dir*c.speed*(t.slow>f?.6:1);
  const before=t.x;
  moveMountainRam(g,t,speed,low,high);
  if(before!==t.x){ai.distance=(ai.distance??0)+Math.abs(t.x-before);ai.walkAt=f;}
 }
}

function tickRamMove(g,t,low,high){
 const ai=t.ram,m=ai.move,c=MOUNTAIN_RAM[m.id],p=g.p,age=g.frame-m.start;
 const end=()=>{
  ai.move=null;ai.ready=g.frame+10;
 };
 if(age<c.tell){if(m.id==='pin'&&age%8===0)g.fx('dust',t.x+m.dir*38,t.y,{life:12});return;}
 const active=age-c.tell;
 if(m.id==='pin'){
  if(active>=c.active+c.recover){end();return;}
  if(active>=c.active||m.contact.hit)return;
  if(!ramPinSafe(g,t,m.dir)){m.contact.hit=true;return;}
  const gap=(p.x-t.x)*m.dir;
  if(gap>102)moveMountainRam(g,t,m.dir*c.speed,low,high);
  const ahead=(p.x-t.x)*m.dir;
  if(ahead<72||ahead>108||!ramPinEligible(g,t,m.dir))return;
  m.contact.hit=true;ai.pinReady=g.frame+c.cooldown;
  const guard=g.currentGem()==='earth'&&isEarthGuard(p.move)&&!p.move.slide&&g.frame-p.move.start>=EARTH.skinStart&&g.frame-p.move.start<EARTH.skinEnd;
  const hit=ramHit(g,t,'Ram pin',c.damage,150,m.dir);
  if(hit&&!guard&&p.hp&&!(p.shield))startRamPin(g,t,m.dir);
  return;
 }
 if(m.id==='charge'){
  if(active>=c.active+c.recover){end();return;}
  if(active>=c.active||m.blocked)return;
  if(active===0)g.sound?.('ringoSwing');
  const from=t.x,wanted=from+m.dir*c.speed*DT;
  moveMountainRam(g,t,m.dir*c.speed,low,high);
  m.blocked=Math.abs(t.x-wanted)>1;
  if(active%4===0)g.fx('dust',t.x-m.dir*48,t.y,{life:14});
  const ahead=(p.x-from)*m.dir;
  if(!m.contact.hit&&ahead>=0&&ahead<=(t.x-from)*m.dir+86&&p.y-t.y<76&&p.y-t.y>=-15){
   m.contact.hit=true;
   if(ramHit(g,t,'Ram charge',c.damage,c.force,m.dir))m.blocked=true;
  }
  if(m.blocked)m.brakeAt=g.frame;
  return;
 }
 if(m.id==='launcher'){
  if(active>=c.active+c.recover){end();return;}
  const ahead=(p.x-t.x)*m.dir;
  if(active<c.active&&!m.contact.hit&&ahead>=0&&ahead<=c.range&&p.y-t.y>=-12&&p.y-t.y<83){
   m.contact.hit=true;
   if(ramHit(g,t,'Horn launcher',c.damage,c.force,m.dir,c.launch)){
    p.stagger=Math.max(p.stagger,g.frame+29);
    ai.afterLauncher=p.vy>0;
   }
  }
  return;
 }
 if(active<c.flight){
  const u=active/c.flight;
  t.x=m.x+(m.landing-m.x)*u;
  t.y=m.y+(m.landY-m.y)*u+c.height*Math.sin(Math.PI*u);
  return;
 }
 if(active===c.flight){
  t.x=m.landing;t.y=t.floorY=m.landY;t.vy=0;
  g.sound?.('earthCrash');g.fx('dust',t.x,t.y,{life:28});
  const dx=p.x-t.x,dy=p.y-t.y,dir=Math.sign(dx)||m.dir;
  if(Math.abs(dx)<=c.body&&dy>=-12&&dy<110){
   const airborne=dy>18||!onFloor(p);
   m.contact.hit=true;
   if(airborne){
    ramHit(g,t,'Stomp air clip',c.air,800,dir);
   }else ramHit(g,t,'Stomp crush',c.direct,310,dir);
  }
  for(const dir of [-1,1])ai.waves.push({x:t.x,y:t.y,origin:t.x,dir,contact:m.contact});
 }
 if(active>=c.flight+c.recover)end();
}

function paintMountainRam(c,g,t,offset,shadow){
 const ai=t.ram,m=ai.move,f=g.frame;
 for(const w of ai.waves){
  const x=w.x-offset,y=FLOOR-w.y,u=1-Math.abs(w.x-w.origin)/MOUNTAIN_RAM.stomp.waveRange;
  c.save();c.globalAlpha=clamp(u,0,1);
  ellipse(c,x,y,25,6,'#d3b48b8c');
  for(let i=0;i<4;i++){
   const dx=i*9;
   stroke(c,x-w.dir*dx,y-((f+i*7)%13),x-w.dir*(dx+6),y-1,'#ddc7a2',2);
  }
  c.restore();
 }
 const hold=ai.pin,paired=hold&&ramPinImage(hold.form);
 if(paired){
  const i=ramPinCel(g,hold),[w,h]=RAM_PIN_CELL,x=t.x-offset,y=FLOOR-t.y;
  if(shadow){ellipse(c,x,y+2,49,5,'#25242066');ellipse(c,g.p.x-offset,FLOOR-g.p.y+2,40,4,'#25242066');}
  c.save();c.translate(x,y);c.rotate(-hold.tilt);c.scale(hold.dir,1);
  c.drawImage(paired,i%6*w,Math.floor(i/6)*h,w,h,-RAM_PIN_CENTER*RAM_PIN_SCALE,-(ramPinGrounds[hold.form]?.[i]??RAM_PIN_BASELINE)*RAM_PIN_SCALE,w*RAM_PIN_SCALE,h*RAM_PIN_SCALE);c.restore();
  if(hold.releaseAt===null&&g.frame-hold.start>=12)text(c,'TAP ATTACK / DODGE TO ESCAPE  '+Math.min(hold.taps,4)+'/4',x+hold.dir*45,y-172,12,'#fff4d4','center',true);
  return;
 }
 const age=m?f-m.start:0,q=m&&MOUNTAIN_RAM[m.id];
 const active=m&&age>=q.tell;
 const pose=m?.id==='charge'?(active&&!m.blocked&&age<q.tell+q.active?'charge':'lower'):
  m?.id==='stomp'?(active&&age<q.tell+q.flight?'jump':active?'lower':'idle'):
  m?.id==='pin'?'lower':m?.id==='launcher'?(active?'horn':'lower'):t.speed&&Math.floor(f/7)%2?'charge':'idle';
 const image=(art.mountainRam?.[pose]??art.mountainRam?.idle)?.image;
 if(!image&&!ramSolo.images)return;
 const x=t.x-offset,y=FLOOR-t.y,deadAge=t.hp?0:f-(t.defeatAt??f);
 if(deadAge>38)return;
 if(shadow&&ramGround(g,t.x,t.floorY??0))ellipse(c,x,FLOOR-(t.floorY??0)+2,49,5,'#25242066');
 if(drawRamSolo(c,g,t,x,y,deadAge))return;
 const scale=1/3;
 const width=image.width*scale,height=image.height*scale;
 c.save();
 c.globalAlpha*=t.hp?1:Math.max(0,1-deadAge/38);
 c.translate(x,y);c.scale(t.face,1);
 if(!t.hp)c.rotate(Math.min(.6,deadAge*.05));
 if(t.flash>f)c.filter='brightness(1.3)';
 c.drawImage(image,-width*.5,-height,width,height);
 c.restore();
}
