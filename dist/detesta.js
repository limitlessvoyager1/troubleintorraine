// The Silk Cathedral. Distances are world pixels and durations are 60 Hz ticks.
'use strict';
const DETESTA=Object.freeze({
 name:'Detesta',hp:2400,height:332,radius:107,body:275,meleeBody:182,
 speed:2.8,margin:252,wall:40,cling:50,corner:24,warning:30,drop:32,land:8,
 threshold:.4,decision:[40,32],climbInterval:[1200,720],
 shriek:36,push:200,hit:18,defeat:96,ceiling:52,vault:60
});

class Detesta {
 constructor(g,run,local){
  this.g=g;this.run=run;
  const k=DETESTA,x=ruinsWorld(local),y=mineTop(run.areaInfo,local);
  this.e={...freshActor(x,k.hp,-1),kind:'detesta',detesta:this,boss:true,
   mine:{id:'detesta',cfg:k,born:g.frame,travel:0,attack:null},y,floorY:y,
   meleeBody:k.meleeBody,elementRules:true,weaknesses:['ice'],resistances:[],
   freezeTier:'boss',slideWeight:'heavy',metal:false};
  this.phase=1;this.angle=0;this.hitAt=-Infinity;
  this.nextDecision=g.frame+k.decision[0];
  this.nextClimb=g.frame+k.climbInterval[0];
  this.safeUntil=0;
  this.set('stalk');
 }
 get frame(){return this.g.frame}
 get age(){return this.frame-this.start}
 get done(){return this.state==='defeat'&&this.age>=DETESTA.defeat}
 get floor(){return mineTop(this.run.areaInfo,ruinsLocal(this.e.x))}
 get protected(){return this.frame<this.run.protected}
 get interval(){return DETESTA.climbInterval[this.phase-1]}
 set(state){
  this.state=state;this.start=this.frame;
  this.e.speed=0;
 }
 // A rotated drawing pivots about the body, with the feet exactly one
 // half-height away. Keep the combat actor at the bottom of that body.
 vault(x){
  return DETESTA.ceiling+DETESTA.vault*(2*ruinsLocal(x)/W-1)**2;
 }
 ground(){
  this.angle=0;
  this.e.y=this.e.floorY=this.floor;
 }
 separate(){
  const p=this.g.p,e=this.e,k=DETESTA;
  if(p.move?.id==='dodge'||p.y>e.floorY+132||p.y<e.floorY-108)return;
  const side=Math.sign(p.x-e.x)||e.face;
  if(Math.abs(p.x-e.x)>=k.body)return;
  // Yield to a grounded player, including at both ends of the room.
  e.x=clamp(p.x-side*k.body,ruinsWorld(k.margin),ruinsWorld(W-k.margin));
  if((p.x-e.x)*side<k.body)p.x=this.run.travel(this.g,p,e.x+side*k.body);
  this.ground();
 }
 hurt(amount,which,dir){
  if(amount<=0)return false;
  const e=this.e;
  e.flash=this.frame+5;e.hurtAt=this.hitAt=this.frame;e.hurtDir=dir;
  mineNumber(this.g,e,amount,which);
  if(!e.hp)this.die();
  else if(this.state==='stalk')this.checkPhase();
  return true;
 }
 checkPhase(){
  const k=DETESTA,p=this.g.p;
  if(this.phase!==1||this.e.hp>this.e.max*k.threshold||this.protected||
     p.down>this.frame||this.frame<this.safeUntil||this.g.options.ai==='idle')return;
  this.phase=2;
  this.nextClimb=Math.min(this.nextClimb,this.frame+this.interval);
  this.nextDecision=this.frame+k.shriek+k.decision[1];
  this.pushDir=Math.sign(p.x-this.e.x)||this.e.face;
  this.set('shriek');
  this.run.notice(this.g,'DETESTA · PHASE 2');
 }
 shriek(){
  const k=DETESTA,g=this.g,p=g.p;
  // Distribute the displacement across the sound wave. No damage, stun
  // or persistent recoil; respect the room edges and the sloped floor.
  if(this.age>=9&&this.age<25&&!this.protected&&p.down<=this.frame){
   const x=clamp(p.x+this.pushDir*k.push/16,W+36,2*W-29);
   const floor=mineTop(this.run.areaInfo,ruinsLocal(x));
   p.x=x;if(onFloor(p))p.y=floor;
   p.floorY=floor;
  }
  if(this.age>=k.shriek)this.set('stalk');
 }
 walkTo(x){
  const e=this.e,dx=x-e.x,s=clamp(dx,-DETESTA.speed,DETESTA.speed);
  e.x+=s;e.speed=s*HZ;
  e.mine.travel+=Math.abs(s);
  if(s)e.face=Math.sign(s);
 }
 stalk(){
  const e=this.e,k=DETESTA,p=this.g.p;
  this.checkPhase();
  if(this.state!=='stalk')return;
  if(this.frame>=this.nextDecision){
   this.nextDecision=this.frame+k.decision[this.phase-1];
   // Count the run-up toward the climb interval, even at the far wall.
   const end=e.x>=p.x?2*W-k.margin:W+k.margin;
   const travel=Math.ceil(Math.abs(e.x-end)/k.speed);
   if(!this.protected&&this.frame+travel>=this.nextClimb){
    // Use the unobstructed wall. No running through Reina to get there.
    this.side=e.x>=p.x?1:-1;
    this.set('approach');
    return;
   }
  }
  e.face=Math.sign(p.x-e.x)||e.face;
  if(Math.abs(p.x-e.x)>k.body){
   this.walkTo(clamp(p.x-e.face*k.body,W+k.margin,2*W-k.margin));
  }else e.speed=0;
  this.ground();this.separate();
 }
 approach(){
  const k=DETESTA,e=this.e,p=this.g.p;
  if((p.x-e.x)*this.side>0)this.side*=-1;
  const end=this.side>0?2*W-k.margin:W+k.margin;
  this.walkTo(end);this.ground();this.separate();
  if(e.x!==end)return;
  this.base=this.floor;
  this.nextClimb=this.frame+this.interval;
  this.set('climb');
 }
 climb(){
  const e=this.e,k=DETESTA,h=k.height/2,u=Math.min(1,this.age/k.wall);
  const turn=Math.min(1,u*2);
  this.angle=-this.side*Math.PI/2*turn;
  e.face=this.side;
  const theta=turn*Math.PI/2;
  const inset=Math.max(k.margin*(1-turn)+h*turn,228*Math.cos(theta)+h*Math.sin(theta));
  e.x=this.side>0?2*W-inset:W+inset;
  e.floorY=this.floor;
  // During the quarter-turn the rear feet must clear the floor.
  const rise=FLOOR-this.base-h-W*.215;
  e.y=this.base+rise*(1-(1-u)**3)+24*Math.sin(turn*Math.PI);
  if(this.age>=k.wall)this.set('cling');
 }
 cross(){
  const k=DETESTA,e=this.e;
  const u=Math.min(1,this.age/k.corner);
  this.angle=-this.side*Math.PI/2*(1+u);
  // Turning around the corner carries the contact point onto the vault.
  const x=this.side>0?2*W-k.margin:W+k.margin;
  const y=FLOOR-this.vault(x)-k.height;
  const arc=Math.sin(u*Math.PI);
  e.x=this.origin+(x-this.origin)*u-this.side*65*arc;
  e.y=this.base+(y-this.base)*u-55*arc;
  e.floorY=this.floor;
  if(u===1){
   this.destination=this.side>0?W+k.margin:2*W-k.margin;
   this.set('ceiling');
  }
 }
 ceiling(){
  const e=this.e;
  // Stop early if the normal landing would overlap Reina. This keeps
  // the warning and shadow over the actual landing site.
  const p=this.g.p,k=DETESTA;
  if(Math.abs(this.destination-p.x)<k.body){
   this.destination=clamp(p.x+this.side*k.body,W+k.margin,2*W-k.margin);
   if((this.destination-e.x)*this.side>0)this.destination=e.x;
  }
  const dist=Math.min(k.speed,Math.abs(this.destination-e.x));
  e.x-=this.side*dist;e.mine.travel+=dist;e.speed=-this.side*dist*HZ;
  e.y=FLOOR-this.vault(e.x)-DETESTA.height;e.floorY=this.floor;
  if(e.x===this.destination)this.set('warning');
 }
 beginDrop(){
  this.base=this.e.y;this.origin=this.e.x;this.turn=this.angle;
  const p=this.g.p,k=DETESTA;
  // Clear Reina on the descent, not with an instantaneous push at landing.
  this.landing=this.origin;
  if(Math.abs(p.x-this.origin)<k.body){
   const safe=[p.x-k.body,p.x+k.body].filter(x=>x>=W+k.margin&&x<=2*W-k.margin);
   this.landing=safe.sort((a,b)=>Math.abs(a-this.origin)-Math.abs(b-this.origin))[0];
  }
  this.set('drop');
 }
 drop(){
  const e=this.e,k=DETESTA;
  const u=Math.min(1,this.age/(k.drop*k.land/12));
  this.angle=this.turn*(1-u);
  e.x=this.origin+(this.landing-this.origin)*u*u*(3-2*u);
  e.floorY=this.floor;e.y=this.base+(this.floor-this.base)*u*u;
  if(u===1){this.ground();this.separate();}
  if(this.age>=k.drop){
   this.nextDecision=this.frame+k.decision[this.phase-1];
   this.set('stalk');this.checkPhase();
  }
 }
 die(){
  if(this.state==='defeat')return;
  this.base=this.e.y;this.turn=this.angle;
  this.e.defeatAt=this.frame;
  this.set('defeat');
 }
 tick(){
  const e=this.e,k=DETESTA;
  if(!e.hp){
   this.die();
   const u=Math.min(1,this.age/20);
   this.angle=this.turn*(1-u);
   e.y=this.base+(this.floor-this.base)*u*u;
   return;
  }
  const p=this.g.p;
  if(p.down>this.frame)this.safeUntil=Math.max(this.safeUntil,p.down+30);
  if(this.g.options.ai==='idle'){e.speed=0;return;}
  switch(this.state){
   case 'stalk':this.stalk();break;
   case 'shriek':this.shriek();break;
   case 'approach':this.approach();break;
   case 'climb':this.climb();break;
   case 'cling':
    if(this.age>=k.cling){this.origin=e.x;this.base=e.y;this.set('corner');}
    break;
   case 'corner':this.cross();break;
   case 'ceiling':this.ceiling();break;
   case 'warning':if(this.age>=k.warning)this.beginDrop();break;
   case 'drop':this.drop();break;
  }
 }
 pose(){
  const k=DETESTA,e=this.e,age=this.age;
  if(this.state==='defeat')return ['defeat',age/k.defeat];
  // The opening cry of the defeat sheet returns to idle before the buckle.
  if(this.state==='shriek')return ['defeat',4*Math.sin(Math.PI*Math.min(1,age/k.shriek))/24];
  if(this.state==='drop')return ['drop',age/k.drop];
  if(this.state==='climb')return ['climb',age/k.wall];
  if(this.state==='cling'||this.state==='corner')return ['climb',.026*Math.abs(Math.sin(this.frame/15))];
  if(this.state==='warning'||this.state==='ceiling')return ['ceiling',e.mine.travel/63];
  if(this.frame-this.hitAt<k.hit)return ['hit',(this.frame-this.hitAt)/k.hit];
  if(e.speed)return ['stalk',e.mine.travel/63];
  return ['idle',this.frame/72];
 }
}

// Only the Mines route needs these large sheets. Preload in the Bone Pits
// and await the same promise when booting directly at checkpoint six.
const detestaArt={};
const DETESTA_SHEETS=['idle','stalk','climb','ceiling','drop','hit','defeat'];
function loadDetestaArt(){
 if(typeof Image==='undefined')return;
 const dir='assets/detesta/',a=detestaArt;
 return a.ready??=(async()=>{
  const local=typeof location!=='undefined'&&location.protocol==='file:';
  const m=local?{
   cell:[680,600],centerX:340,baseline:576,idleHeight:432,drawHeight:332,
   moves:Object.fromEntries(DETESTA_SHEETS.map(key=>
    [key,{file:key+'.png',cols:6,frames:key==='defeat'?24:12,loop:['idle','stalk','climb','ceiling'].includes(key)}]))
  }:await fetch(dir+'manifest.json').then(r=>{
   if(!r.ok)throw Error('Missing Detesta manifest');
   return r.json();
  });
  const images={};
  await Promise.all(DETESTA_SHEETS.map(key=>
   new Promise((resolve,reject)=>{
    const im=images[key]=new Image();
    im.onload=resolve;im.onerror=()=>reject(Error('Missing Detesta '+key));
    im.src=dir+m.moves[key].file;
   })));
  MINE_MANIFESTS.detesta=m;
  a.manifest=m;a.images=images;
 })();
}

function paintDetesta(c,g,offset,e){
 const d=e.detesta,k=DETESTA,m=detestaArt.manifest;
 if(!m||d.done)return;
 const [key,progress]=d.pose(),move=m.moves[key],im=detestaArt.images[key];
 const [w,h]=m.cell,scale=m.drawHeight/m.idleHeight;
 const x=e.x-offset,y=FLOOR-e.y-k.height/2,ground=FLOOR-e.floorY;
 const fade=d.state==='defeat'?clamp(1-d.age/k.defeat,0,1):1;
 const warning=d.state==='warning'?d.age/k.warning:d.state==='drop'?1:0;
 const shade=clamp(1-(e.y-e.floorY)/190,0,1);
 ellipse(c,x,ground,70+75*Math.max(warning,shade),7,'rgba(13,5,22,'+(.24+.36*Math.max(shade,warning))*fade+')');
 if(['climb','cling','corner','ceiling','warning'].includes(d.state)){
  // Threads and grit trace the point of attachment, falling in world space.
  const ax=x-k.height/2*Math.sin(d.angle),ay=y+k.height/2*Math.cos(d.angle);
  for(let i=0;i<12;i++){
   const t=(g.frame+13*i)%55/55,dx=(mineRand(i+3)-.5)*140;
   const X=ax+dx*Math.cos(d.angle)+9*Math.sin(t*4+i);
   const Y=ay+dx*Math.sin(d.angle)+t*t*214;
   if(Y>ground)continue;
   if(i%3===0)stroke(c,X,Y,X+4,Y+22,'rgba(231,229,255,'+(.7*(1-t))+')',1.4);
   else ellipse(c,X,Y,2,2,'rgba(235,207,166,'+(1-t)+')');
  }
 }
 c.save();c.translate(x,y);c.rotate(d.angle);c.scale(e.face,1);c.translate(0,k.height/2);
 c.scale(scale,scale);
 if(d.frame-d.hitAt<5)c.filter='brightness(1.65)';
 const frame=progress*move.frames,i=Math.floor(frame);
 function draw(index,alpha){
  const n=move.loop?index%move.frames:Math.min(index,move.frames-1);
  c.globalAlpha=alpha;
  c.drawImage(im,n%move.cols*w,Math.floor(n/move.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 }
 const blend=clamp((frame-i-.72)/.28,0,1);
 draw(i,1-blend);
 if(blend)draw(i+1,blend);
 c.restore();
 if(d.state==='shriek'){
  for(let j=0;j<3;j++){
   const t=(d.age-j*5)/25;
   if(t>0&&t<1){
    c.save();c.strokeStyle='rgba(248,175,222,'+(1-t)+')';c.lineWidth=3;
    c.beginPath();c.arc(x+e.face*70,y-83,24+260*t,0,Math.PI*2);c.stroke();c.restore();
   }
  }
 }
}
