/* Crimson Piranha — independent, telegraphed bite strikes, 60 Hz. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PIRANHA=Object.freeze({hp:36,length:146,reach:64,contactRadius:46,aggro:300,
 snap:Object.freeze({windup:16,active:16,recover:28,damage:13,close:[12],speed:11.2}),
 multi:Object.freeze({windup:12,active:36,recover:24,damage:5,close:[6,18,30],speed:5.5})});
const phaseFrames={snap:{tell:[0,3],active:[4,7],recover:[8,11]},'multi-bite':{tell:[0,1],active:[2,7],recover:[8,11]}};
const piranhaArt={manifest:null,images:{},ready:false};
async function loadPiranhaArt(){
 if(piranhaArt.ready)return piranhaArt;
 const dir='assets/crimson-piranha/';
 try{
  const r=await fetch(dir+'manifest.json');if(!r.ok)throw Error('manifest');
  const m=await r.json();
  const pairs=await Promise.all(Object.entries(m.moves).map(([name,move])=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve([name,i]);i.onerror=()=>reject(Error(move.file));i.src=dir+move.file;})));
  piranhaArt.manifest=m;piranhaArt.images=Object.fromEntries(pairs);piranhaArt.ready=true;
 }catch(e){console.warn('Crimson Piranha art unavailable:',e.message);}
 return piranhaArt;
}
function makePiranha(x,y,id=0){
 return {kind:'crimson-piranha',id,x,y,homeX:x,homeY:y,hp:PIRANHA.hp,maxHp:PIRANHA.hp,face:id%2?1:-1,angle:0,state:'swim',started:0,cooldown:40+id*15,phase:0,stun:0,clock:0,attackCount:0};
}
function aim(e,p){
 const dx=p.x-e.x,dy=p.y-e.y;if(Math.abs(dx)>9)e.face=Math.sign(dx);
 e.angle=clamp(Math.atan2(dy,Math.abs(dx)),-.75,.75);
}
function forward(e){return [e.face*Math.cos(e.angle),Math.sin(e.angle)];}
function mouth(e){const [x,y]=forward(e);return [e.x+x*PIRANHA.reach,e.y+y*PIRANHA.reach];}
function beginPiranhaAttack(e,p,kind){
 if(!PIRANHA[kind]||!['snap','multi'].includes(kind)||e.hp<=0||e.state!=='swim')return false;
 aim(e,p);e.state=kind;e.started=p.frame;e.attackCount++;e.hitBeats=[];return true;
}
function piranhaHit(e,frame){
 e.state=e.hp>0?'hurt':'defeat';e.started=frame;e.hitBeats=[];e.cooldown=frame+60;e.angle*=.35;
}
function piranhaDrawing(e,frame){
 const age=Math.max(0,frame-e.started);
 if(e.state==='swim')return {name:'swim',index:Math.floor(e.clock/4)%12};
 if(e.state==='hurt'||e.state==='defeat')return {name:e.state,index:clamp(Math.floor(age/(e.state==='hurt'?3:5)),0,11)};
 const d=PIRANHA[e.state],name=e.state==='multi'?'multi-bite':'snap',a=age-d.windup;
 const m=piranhaArt.manifest?.moves[name]||phaseFrames[name];
 const select=(range,elapsed,duration)=>range[0]+clamp(Math.floor(elapsed*(range[1]-range[0]+1)/duration),0,range[1]-range[0]);
 return {name,index:a<0?select(m.tell,age,d.windup):a<d.active?select(m.active,a,d.active):select(m.recover,a-d.active,d.recover)};
}
function updatePiranha(e,p,surfaceAt,floorAt,school){
 const frame=p.frame,age=frame-e.started,dist=()=>Math.hypot(p.x-e.x,p.y-e.y);
 const bounds=()=>{e.x=clamp(e.x,p.zone.x0+85,Math.min(p.zone.x1-85,e.territory?.xMax??Infinity));e.y=clamp(e.y,surfaceAt(e.x)+57,floorAt(e.x)-53);};
 const move=speed=>{const [dx,dy]=forward(e);e.x+=dx*speed;e.y+=dy*speed;bounds();};
 if(e.hp<=0){if(e.state!=='defeat')piranhaHit(e,frame);if(p.updateWaterKnock(e)){bounds();return;}if(age<95){e.y-=.24;bounds();}return;}
 if(p.updateWaterKnock(e)){bounds();return;}
 if(e.state==='hurt'){if(frame<(e.stun||0)||age<36)return;e.state='swim';e.started=frame;}
 const canEngage=p.wet&&!p.ko&&p.x<=(e.territory?.playerMax??Infinity);
 if(!canEngage&&(e.state==='snap'||e.state==='multi')){e.state='swim';e.started=frame;e.cooldown=frame+35;}
 if(e.state==='snap'||e.state==='multi'){
  const d=PIRANHA[e.state],a=age-d.windup;
  if(a<0){aim(e,p);move(e.state==='snap'?-.7:-.15);return;}
  if(a<d.active){
   if(e.state==='snap'){
    if(a===0)e.lungeRemaining=clamp(dist()-75,0,d.speed*d.active);
    const speed=Math.min(d.speed,e.lungeRemaining);move(speed);e.lungeRemaining-=speed;
   }
   else{
    // Each rapid bite gets its own brief forward kick, then a jaw closure.
    // It can readjust at the start of the next beat, never drag Reina.
    const beat=a%12;if(beat===0)aim(e,p);
    const separation=dist();if(separation>88)move(Math.min(beat<6?d.speed:2.7,separation-85));
   }
   const beatIndex=d.close.indexOf(a);
   if(beatIndex>=0&&!e.hitBeats.includes(beatIndex)){
    e.hitBeats.push(beatIndex);
    const [mx,my]=mouth(e),[fx,fy]=forward(e);
    if((p.x-e.x)*fx+(p.y-e.y)*fy>0&&Math.hypot(mx-p.x,my-p.y)<=PIRANHA.contactRadius)p.takeHit(e,d.damage);
   }
   if(a%3===0){const [dx,dy]=forward(e);p.fx.push({x:e.x-dx*50,y:e.y-dy*50,t:0,type:'drag'});}
   return;
  }
  if(a<d.active+d.recover){move(-.75);return;}
  e.state='swim';e.started=frame;e.cooldown=frame+30+e.id*9;return;
 }
 e.clock++;
 const engaged=canEngage&&dist()<(p.g?.p?.isBleeding?bleedNotice(p.g.p,PIRANHA.aggro):PIRANHA.aggro);
 const other=school.some(f=>f!==e&&f.hp>0&&(f.state==='snap'||f.state==='multi')&&Math.hypot(f.x-p.x,f.y-p.y)<400);
 if(engaged){
  aim(e,p);
  const separation=dist();
  if(!other&&frame>=e.cooldown&&separation<=220){
   beginPiranhaAttack(e,p,separation<=135?'multi':'snap');return;
  }
  if(separation>128)move(2.55);else if(separation<82)move(-1.3);else bounds();
 }else{
  // Sinusoidal swim path, no cross-room pursuit when the player escapes.
  const target={x:e.homeX+Math.sin(frame*.009+e.id*2)*105,y:e.homeY+Math.sin(frame*.018+e.id)*39};
  if(Math.hypot(target.x-e.x,target.y-e.y)>4){aim(e,target);move(1.65);}else bounds();
 }
}
function paintPiranha(c,e,frame){
 if(!piranhaArt.ready){
  if(e.hp<=0)return;c.save();c.translate(e.x,e.y);c.scale(e.face,1);c.rotate(e.angle);c.fillStyle='#7f382f';c.beginPath();c.ellipse(3,0,56,31,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(-43,0);c.lineTo(-79,-25);c.lineTo(-79,25);c.closePath();c.fill();c.fillStyle='#f5dfb0';c.beginPath();c.arc(36,-9,4,0,Math.PI*2);c.fill();c.restore();return;
 }
 const age=frame-e.started;if(e.state==='defeat'&&age>=120)return;
 const d=piranhaDrawing(e,frame),m=piranhaArt.manifest,im=piranhaArt.images[d.name],move=m.moves[d.name];
 const [w,h]=m.cell,s=PIRANHA.length/m.drawLength;
 c.save();c.translate(e.x,e.y);c.scale(e.face,1);c.rotate(e.angle);
 if(e.state==='defeat'&&age>75)c.globalAlpha=clamp((120-age)/45,0,1);
 c.drawImage(im,(d.index%move.cols)*w,Math.floor(d.index/move.cols)*h,w,h,-m.centerX*s,-m.centerY*s,w*s,h*s);c.restore();
 if(e.hp>0&&e.hp<e.maxHp){c.save();c.fillStyle='rgba(11,25,26,.72)';c.fillRect(e.x-30,e.y-55,60,5);c.fillStyle='#f06b60';c.fillRect(e.x-30,e.y-55,60*e.hp/e.maxHp,5);c.restore();}
}
const api={PIRANHA,makePiranha,beginPiranhaAttack,updatePiranha,piranhaHit,piranhaDrawing,loadPiranhaArt,paintPiranha,PIRANHA_ART:piranhaArt};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
