/* Sunmirror Lake lionfish encounter, simulated at 60 Hz. */
(function(root){
'use strict';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const LIONFISH={
 hp:100, length:232, jetRange:1120/4, pullRange:325,
 jet:{tell:32,active:18,recovery:37,damage:15},
 suction:{tell:42,active:75,recovery:49},
 bite:{tell:20,active:10,recovery:38,damage:23,close:4},
 poisonDuration:300, poisonInterval:60, poisonDamage:3, contactDamage:10, contactInterval:45
};
const lionfishArt={manifest:null,images:{},ready:false,source:null};
let lionfishLoad;
const fallbackMoves={
 swim:{frames:12},jet:{frames:12,tell:[0,3],active:[4,7],recover:[8,11]},
 suction:{frames:16,tell:[0,3],active:[4,11],recover:[12,15],loopSection:[4,11]},
 bite:{frames:12,tell:[0,4],active:[5,8],recover:[9,11],hit:7},
 hurt:{frames:12},defeat:{frames:12}
};
function loadLionfishArt(){
 if(typeof Image==='undefined')return Promise.resolve(lionfishArt);
 if(lionfishLoad)return lionfishLoad;
 const base='assets/lionfish/';
 const image=file=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error(file));i.src=base+file;});
 lionfishLoad=(async()=>{
  try{
   const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
   const m=await r.json();
   const images=await Promise.all(Object.entries(m.moves).map(async ([name,move])=>[name,await image(move.file)]));
   lionfishArt.manifest=m;lionfishArt.images=Object.fromEntries(images);lionfishArt.ready=true;
  }catch(err){
   console.warn('Lionfish atlas unavailable, using concept fallback:',err.message);
   try{lionfishArt.source=await image('lionfish.png');}catch(e){console.warn('Lionfish source unavailable:',e.message);}
   lionfishLoad=null;
  }
  return lionfishArt;
 })();
 return lionfishLoad;
}
const rangeFrame=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
// Cel selection is a pure function of simulation state, never paint frequency.
function lionfishDrawing(e,frame){
 const age=Math.max(0,frame-e.started),state=e.state;
 const spec=lionfishArt.manifest?.moves[state]??fallbackMoves[state]??fallbackMoves.swim;
 if(state==='swim')return {name:'swim',index:Math.floor(e.swimClock??0)%spec.frames};
 if(state==='hurt'||state==='defeat')return {name:state,index:rangeFrame([0,spec.frames-1],age,state==='hurt'?28:60)};
 const move=LIONFISH[state],active=age-move.tell;
 if(active<0)return {name:state,index:rangeFrame(spec.tell,age,move.tell)};
 if(active>=move.active)return {name:state,index:rangeFrame(spec.recover,active-move.active,move.recovery)};
 if(state==='suction'){
  const [lo,hi]=spec.loopSection;return {name:state,index:lo+Math.floor(active/3)%(hi-lo+1)};
 }
 // Jaws snap at the exact gameplay contact tick; hold the closing drawing
 // through the impact beat, then follow through before recovery.
 if(state==='bite')return {name:state,index:active<2?5:active<move.close?6:active<7?spec.hit:8};
 return {name:state,index:rangeFrame(spec.active,active,move.active)};
}
function makeLionfish(x,y){
 return {kind:'lionfish',x,y,homeX:x,homeY:y,hp:LIONFISH.hp,maxHp:LIONFISH.hp,
  state:'swim',started:0,swimClock:0,cooldown:0,face:-1,angle:0,nextContact:0,lastAttack:null};
}

function mouth(e){
 const cosine=Math.cos(e.angle),sine=Math.sin(e.angle);
 // Both the atlas and fallback place the jaw hinge 89 px forward and 13 px down.
 return {x:e.x+e.face*(89*cosine-13*sine),y:e.y+89*sine+13*cosine};
}

function aim(e,p){
 const dx=p.x-e.x,dy=p.y-e.y;
 if(Math.abs(dx)>12)e.face=Math.sign(dx);
 e.angle=clamp(Math.atan2(dy,Math.abs(dx)),-.76,.76);
}

function beginLionfishAttack(e,p,attack){
 if(!['jet','suction','bite'].includes(attack)||e.state!=='swim'||e.hp<=0)return false;
 aim(e,p);const m=mouth(e),gap=Math.hypot(p.x-m.x,p.y-m.y)||1;
 Object.assign(e,{state:attack,started:p.frame,lastAttack:attack,didHit:false,biteSpent:false,suctionRepelled:false,
  aim:{x:(p.x-m.x)/gap,y:(p.y-m.y)/gap}});
 return true;
}
function lionfishHit(e,frame){
 e.state=e.hp?'hurt':'defeat';
 e.started=frame;
 e.cooldown=frame+48;
}

function tickLionfishPoison(p){}  // the shared Poison status ticks in reina-status.js
// The spines cause the shared Poison status (reina-status.js). Loaded on its own (tests),
// it just marks Reina as poisoned.
function lionfishPoisonReina(p,e){
 if(typeof applyReinaStatus==='function')return applyReinaStatus(p.g,'poison',e);
 const r=p.g.p??={};
 r.poison??={source:e};r.poison.until=p.frame+LIONFISH.poisonDuration;return true;
}

const SPINES={halfWidth:124,halfHeight:76,reinaClearance:34};
function sting(e,p,reachedSpines=false){
 // The envelope covers the fins as well as the torso and applies even while hurt.
 const ax=(p.x-e.x)*e.face,ay=p.y-e.y;
 const x=ax*Math.cos(e.angle)+ay*Math.sin(e.angle);
 const y=ay*Math.cos(e.angle)-ax*Math.sin(e.angle);
 if(!p.wet||p.ko||p.g.options.heroHP)return;
 if(!reachedSpines&&(x/SPINES.halfWidth)**2+((y+6)/SPINES.halfHeight)**2>1)return;
 const fresh=!p.g.p?.poison;
 if(lionfishPoisonReina(p,e)&&fresh)p.g.log?.('Lionfish spines poisoned Reina');
 if(p.frame>=e.nextContact){
  if(p.takeHit(e,LIONFISH.contactDamage,{unavoidable:true})){
   const dx=p.x-e.x,dy=p.y-e.y;
   const distance=Math.hypot(dx,dy);
   p.vx=distance?dx/distance*9:e.face*9;
   p.vy=distance?dy/distance*9:0;
   if(e.state==='suction')e.suctionRepelled=true;
  }
  e.nextContact=p.frame+LIONFISH.contactInterval;
 }
}

function updateLionfish(e,p,surfaceAt,floorAt){
 const f=p.frame;
 const bound=()=>{
  e.x=clamp(e.x,Math.max(e.homeX-380,e.territory?.xMin??-Infinity),Math.min(e.homeX+330,p.zone.x1-118));
  e.y=clamp(e.y,surfaceAt(e.x)+94,floorAt(e.x)-68);
 };
 if(p.updateWaterKnock(e)){bound();if(e.hp>0)sting(e,p);return;}
 if(!e.hp){
  if(e.state!=='defeat')lionfishHit(e,f);
  if(f-e.started<85){e.y+=.31;e.angle*=.96;bound();}
  return;
 }
 if(e.state==='hurt'){
  if(f>=Math.max(e.stun||0,e.started+28)){e.state='swim';e.started=f;e.swimClock=0;}
  sting(e,p);
  return;
 }
 const engaged=p.wet&&!p.ko&&p.x>=(e.territory?.playerMin??-Infinity)&&Math.abs(p.x-e.homeX)<505;
 if(!engaged&&e.state!=='swim'){e.state='swim';e.started=f;e.swimClock=0;e.cooldown=f+24;}
 if(e.state==='swim'){
  const x0=e.x,y0=e.y;
  const goal=engaged?p:{x:e.homeX+Math.sin(f*.012)*98,y:e.homeY+Math.sin(f*.019)*33};
  aim(e,goal);
  const dx=goal.x-e.x,dy=goal.y-e.y,distance=Math.hypot(dx,dy);
  const m=mouth(e),gap=Math.hypot(p.x-m.x,p.y-m.y);
  if(engaged&&f>=e.cooldown&&gap<=LIONFISH.pullRange){
   const attack=gap<=88?'bite':gap<=LIONFISH.jetRange&&e.lastAttack!=='jet'?'jet':'suction';
   beginLionfishAttack(e,p,attack);
  }else if(distance>(engaged?130:4)){
   const speed=engaged?2.15:1.28;
   e.x+=dx/distance*speed;e.y+=dy/distance*speed;
  }
  bound();e.swimClock=(e.swimClock??0)+.14+.09*Math.hypot(e.x-x0,e.y-y0);sting(e,p);return;
 }
 const attack=LIONFISH[e.state],age=f-e.started,active=age-attack.tell;
 if(active>=0&&active<attack.active){
  const m=mouth(e),dx=p.x-m.x,dy=p.y-m.y;
  const along=dx*e.aim.x+dy*e.aim.y, cross=Math.abs(dx*e.aim.y-dy*e.aim.x);
  if(e.state==='jet'){
   const speed=LIONFISH.jetRange/attack.active,head=(active+1)*speed,tail=Math.max(0,active*speed-44);
   if(!e.didHit&&along>=tail&&along<=head&&cross<=28){
    e.didHit=p.takeHit(e,attack.damage);
   }
  }else if(e.state==='suction'&&!e.suctionRepelled&&along>=-14&&Math.hypot(dx,dy)<=LIONFISH.pullRange&&cross<=31+Math.max(0,along)*.42){
   // Stop Reina's body at the rotated spine envelope, even when a pull step
   // would cross the surface. Use this contact to apply the ordinary sting.
   const cosine=Math.cos(e.angle),sine=Math.sin(e.angle);
   const centerX=e.x+e.face*6*sine,centerY=e.y-6*cosine;
   const deltaX=p.x-centerX,deltaY=p.y-centerY;
   const distance=Math.hypot(deltaX,deltaY);
   const ux=distance?deltaX/distance:e.face,uy=distance?deltaY/distance:0;
   const forward=ux*e.face*cosine+uy*sine;
   const vertical=uy*cosine-ux*e.face*sine;
   const radius=1/Math.hypot(forward/SPINES.halfWidth,vertical/SPINES.halfHeight);
   const stop=radius+SPINES.reinaClearance;
   const next=Math.max(stop,distance-5.4);
   p.x=clamp(centerX+ux*next,p.zone.x0,p.zone.x1);
   p.y=clamp(centerY+uy*next,surfaceAt(p.x)+36,floorAt(p.x)-43);
   if(next===stop)sting(e,p,true);
  }else if(e.state==='bite'){
   if(active<6&&Math.hypot(dx,dy)>40){e.x+=e.aim.x*5;e.y+=e.aim.y*5;bound();}
   const jaw=mouth(e);
   if(active===attack.close&&!e.biteSpent){
    e.biteSpent=true;
    const jawAlong=(p.x-jaw.x)*e.aim.x+(p.y-jaw.y)*e.aim.y;
    if(jawAlong>=-14&&Math.hypot(p.x-jaw.x,p.y-jaw.y)<=55)e.didHit=p.takeHit(e,attack.damage);
   }
  }
 }else if(active>=attack.active+attack.recovery){
  e.state='swim';e.started=f;e.swimClock=0;e.cooldown=f+24;
 }
 sting(e,p);
}

const smoothstep=(lo,hi,value)=>{
 const t=clamp((value-lo)/(hi-lo),0,1);
 return t*t*(3-2*t);
};
// Draw in jaw-local coordinates. Every streamline ends inside the open mouth.
function paintLionfishSuction(c, tell, age, activeAge){
 const reach=tell?34+31*smoothstep(0,LIONFISH.suction.tell,age):LIONFISH.pullRange;
 const flow=c.createLinearGradient(0,0,reach,0);
 flow.addColorStop(0,'#ddfff0');
 flow.addColorStop(.16,'#a5f9e0d9');
 flow.addColorStop(.61,'#83e3d484');
 flow.addColorStop(1,'#71d9ca00');
 const lanes=[-1,-.62,-.28,.28,.62,1];
 for(const lane of lanes){
  const spread=reach*.31*lane;
  const ripple=Math.sin(Math.max(0,activeAge)*.27+lane*3)*reach*.034;
  c.beginPath();
  c.moveTo(-4,lane*2);
  c.bezierCurveTo(reach*.19,lane*3,reach*.52,spread*.45+ripple,reach,spread);
  c.strokeStyle='#103b4d8c';c.lineWidth=tell?3:4;c.stroke();
  c.strokeStyle=flow;c.lineWidth=tell?1.25:2.35;c.stroke();
 }
 if(tell)return;
 // Bubbles travel into the jaw along the same constricting stream.
 for(let i=0;i<16;i++){
  const x=((i*53-activeAge*13)%reach+reach)%reach;
  const lane=lanes[i%lanes.length],u=x/reach;
  const y=lane*(2+reach*.31*u*u);
  c.beginPath();c.arc(x,y,1.3+u*2.4,0,Math.PI*2);
  c.strokeStyle='#d8fff0c0';c.lineWidth=1.05;c.stroke();
 }
}


function paintLionfish(c,e,frame){
 const age=frame-e.started,move=LIONFISH[e.state];
 if(e.state==='defeat'&&age>=95)return;
 const active=move&&age>=move.tell&&age<move.tell+move.active;
 const tell=move&&age<move.tell;
 const m=mouth(e);
 c.save();
 if(e.state==='defeat'&&age>=65)c.globalAlpha=clamp((95-age)/30,0,1);
 if(lionfishArt.ready){
  const {name,index}=lionfishDrawing(e,frame),m=lionfishArt.manifest,spec=m.moves[name],im=lionfishArt.images[name];
  const [cw,ch]=m.cell,scale=LIONFISH.length/m.drawLength;
  c.save();c.translate(e.x,e.y);c.scale(e.face,1);c.rotate(e.angle);
  if(tell)c.filter='brightness(1.10) saturate(1.12)';
  if(e.state==='hurt'&&age<8)c.filter='brightness(1.35)';
  c.drawImage(im,index%spec.cols*cw,Math.floor(index/spec.cols)*ch,cw,ch,-m.centerX*scale,-m.centerY*scale,cw*scale,ch*scale);
  c.restore();
 }else if(lionfishArt.source){
  const im=lionfishArt.source,h=LIONFISH.length*im.height/im.width;
  c.save();c.translate(e.x,e.y);c.scale(-e.face,1);c.rotate(-e.angle);
  c.drawImage(im,-LIONFISH.length/2,-h/2,LIONFISH.length,h);c.restore();
 }
 if(move&&(tell||active)){
  c.translate(m.x,m.y);c.rotate(Math.atan2(e.aim.y,e.aim.x));
  c.lineCap='round';
  const t=age-move.tell;
  if(e.state==='jet'){
   c.strokeStyle=tell?'#aaf9fc75':'#c1fcffcf';c.lineWidth=tell?2:9;
   if(tell)c.setLineDash([7,9]);
   const head=tell?LIONFISH.jetRange:Math.min(LIONFISH.jetRange,(t+1)/move.active*LIONFISH.jetRange);
   c.beginPath();c.moveTo(tell?0:Math.max(0,head-52),0);c.lineTo(head,0);c.stroke();
  }else if(e.state==='suction'){
   paintLionfishSuction(c,tell,age,t);
  }else if(active&&t>=move.close&&t<move.close+3){
   c.strokeStyle='#fff1bbdc';c.lineWidth=3;
   c.beginPath();c.arc(15,0,28,-1,1);c.stroke();
  }
 }
 c.restore();
 if(e.hp>0&&e.hp<e.maxHp){
  c.save();c.fillStyle='#10252bdc';c.fillRect(e.x-38,e.y-82,76,5);
  c.fillStyle='#f28c70';c.fillRect(e.x-38,e.y-82,76*e.hp/e.maxHp,5);c.restore();
 }
}

const api={LIONFISH,makeLionfish,lionfishMouth:mouth,beginLionfishAttack,lionfishDrawing,LIONFISH_ART:lionfishArt,updateLionfish,paintLionfish,lionfishHit,tickLionfishPoison,loadLionfishArt};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
