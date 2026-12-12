// Regular cliff enemy. Durations are simulation frames at 60 Hz.
const MOUNTAIN_RAM=Object.freeze({
 hp:92,height:110,radius:62,speed:158,notice:560,
 charge:{tell:25,active:22,recover:32,speed:1100,damage:.14,force:1160},
 stomp:{tell:20,flight:26,recover:29,range:265,height:112,body:48,
  direct:.18,air:.07,wave:.07,waveSpeed:620,waveRange:245},
 launcher:{tell:14,active:5,recover:17,range:104,damage:.07,force:690,launch:440}
});
const RAM_DOWN={speed:470,gravity:2.6,frames:49,dragAfter:5,drag:.74};
const RAM_KNOCKDOWN_MOVES=new Set(['Ram charge','Stomp crush','Stomp shockwave','Stomp air clip']);
const ramFallActive=(actor,frame)=>Boolean(actor.ramFall&&actor.ramFall.at===actor.fallAt&&actor.down>frame);
const MOUNTAIN_RAM_ART={
 idle:{src:'./mountain-ram-idle.webp'},lower:{src:'./mountain-ram-lower.webp'},
 charge:{src:'./mountain-ram-charge.webp'},jump:{src:'./mountain-ram-jump.webp'},
 horn:{src:'./mountain-ram-horn.webp'}
};

function makeMountainRam(g,x){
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

function updateMountainRam(g,t){
 const ai=t.ram,p=g.p,c=MOUNTAIN_RAM,f=g.frame;
 if(g.room!==1)return;
 tickRamWaves(g,t);
 const ground=ramSupport(g,t);
 const [low,high]=!g.ruins?g.clockworkBounds():ground?
  [ruinsWorld(ground.left+9),ruinsWorld(ground.right-9)]:[t.x,t.x];
 t.speed=0;
 if(!t.hp||t.stagger>f||t.reel>f||t.down>f){
  ai.move=null;ai.afterLauncher=false;
  g.physics(t,low,high);
  if(t.down>f){g.finishTornadoSlam(t);g.finishTenkuLanding(t);}
  return;
 }
 if(ai.move){tickRamMove(g,t,low,high);return;}
 g.physics(t,low,high);
 if(g.options.ai==='idle'||!p.hp||p.down>f||!onFloor(t))return;
 const gap=Math.abs(p.x-t.x);
 if(gap>c.notice)return;
 const dir=Math.sign(p.x-t.x)||t.face;
 t.face=dir;
 const close=Math.abs(p.y-t.y)<62&&gap<=c.launcher.range;
 const directLane=Math.abs(p.y-t.y)<42&&ramGround(g,p.x,t.y);
 const choice=ai.afterLauncher&&gap<385?'charge':close?'launcher':
  gap<=c.stomp.range&&(!directLane||ai.last==='charge'||gap<165)?'stomp':
  directLane&&gap<=385?'charge':null;
 if(choice&&f>=ai.ready){
  const barrier=g.earthBarrier(t.x,p.x,t.y+30);
  const landing=clamp(barrier?barrier.x-dir*50:p.x,low,high);
  ai.move={id:choice,dir,start:f,x:t.x,y:t.y,contact:{hit:false},landing,
   landY:ground?g.ruins.ledgeTop(ground,ruinsLocal(landing)):t.y};
  ai.afterLauncher=false;ai.last=choice;
  g.sound?.(choice==='stomp'?'ruinsSlab':'ringoWind');
  return;
 }
 if(!close&&gap>95){
  const speed=dir*c.speed*(t.slow>f?.6:1);
  moveMountainRam(g,t,speed,low,high);
 }
}

function tickRamMove(g,t,low,high){
 const ai=t.ram,m=ai.move,c=MOUNTAIN_RAM[m.id],p=g.p,age=g.frame-m.start;
 const end=()=>{
  ai.move=null;ai.ready=g.frame+10;
 };
 if(age<c.tell)return;
 const active=age-c.tell;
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
 const age=m?f-m.start:0,q=m&&MOUNTAIN_RAM[m.id];
 const active=m&&age>=q.tell;
 const pose=m?.id==='charge'?(active&&!m.blocked&&age<q.tell+q.active?'charge':'lower'):
  m?.id==='stomp'?(active&&age<q.tell+q.flight?'jump':active?'lower':'idle'):
  m?.id==='launcher'?(active?'horn':'lower'):t.speed&&Math.floor(f/7)%2?'charge':'idle';
 const image=(art.mountainRam?.[pose]??art.mountainRam?.idle)?.image;
 if(!image)return;
 const x=t.x-offset,y=FLOOR-t.y,deadAge=t.hp?0:f-(t.defeatAt??f);
 if(deadAge>38)return;
 if(shadow&&ramGround(g,t.x,t.floorY??0))ellipse(c,x,FLOOR-(t.floorY??0)+2,49,5,'#25242066');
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
