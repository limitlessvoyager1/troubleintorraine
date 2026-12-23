// Distances use world pixels. Timings use the game's 60 Hz simulation clock.
const GILDED_WYVERN=Object.freeze({
 hp:400,body:254,meleeBody:144,radius:161,height:140,
 cruise:240,low:150,near:250,far:450,preferred:350,speed:300,
 fleeLift:28,bank:24,edge:280,lurch:10,
 limit:100,hit:12,earthHit:30,recoveryBonus:1.5,drain:12,delay:120,
 fall:28,stun:150,earthStun:180,rise:40,takeoff:30,defeat:48,
 decision:50,reposition:40,
 attacks:{
  sweep:{tell:40,active:70,damage:.12,width:60,height:120,recover:60},
  clip:{tell:24,active:36,pass:21,halfHeight:64,damage:.14,recover:40},
  orbs:{tell:30,active:24,damage:.13,radius:160,center:80,stagger:20,recover:50}
 }
});

class GildedWyvern{
 constructor(g,run,marker){
  const k=GILDED_WYVERN;
  this.g=g;this.run=run;
  const x=clamp(ruinsWorld(marker.x),run.scroll+k.edge,run.scroll+W-k.edge);
  this.side=Math.sign(x-g.p.x)||1;
  this.e={...freshActor(x,k.hp,-this.side),kind:'gilded-wyvern',wyvern:this,
   meleeBody:k.meleeBody,metalArmor:false,hasAxe:false};
  this.meter=0;this.lastHit=this.banked=-Infinity;
  this.altitude=k.cruise;
  this.next=g.frame+k.decision;this.history=[];
  this.scorches=[];this.orbs=[];this.blasts=[];
  this.set('cruise');this.position();
  void loadGildedWyvernArt();
 }
 get frame(){return this.g.frame}
 get age(){return this.frame-this.start}
 get airborne(){return this.state==='cruise'||this.state==='recover'||this.attacking}
 get done(){return this.state==='defeat'&&this.age>=this.duration}
 set(state,duration=Infinity){
  this.state=state;this.start=this.frame;this.duration=duration;
 }
 // A recovery holds its horizontal position even if Reina rushes in.
 recover(frames){
  this.climbing=this.state==='clip';
  if(this.climbing){
   this.returning=true;
   this.side=Math.sign(this.e.x-this.g.p.x)||this.e.face;
  }
  this.cast=null;
  this.set('recover',frames);
  this.altitude=this.climbing?114:GILDED_WYVERN.low;this.position();
 }
 position(){
  const e=this.e,k=GILDED_WYVERN;
  e.floorY=this.run.ground(ruinsLocal(e.x));
  // Keep the grounded opening through the entire takeoff beat.
  e.y=e.floorY+(this.airborne||this.state==='fall'?Math.max(0,this.altitude-k.height/2):0);
 }
 fly(){
  const g=this.g,p=g.p,e=this.e,k=GILDED_WYVERN;
  const left=this.run.scroll+k.edge,right=this.run.scroll+W-k.edge;
  // Bank across only when cornered. Keep the chosen destination through
  // the crossing, even while Reina is still on the old side.
  const room=this.side>0?right-p.x:p.x-left;
  if(room<k.near&&W-2*k.edge-room>=k.near){
   this.side*=-1;this.banked=this.frame;
  }
  const dir=Math.sign(p.x-e.x)||e.face;
  if(dir!==e.face){e.face=dir;this.banked=this.frame}
  const dash=p.move?.id==='flying'||p.move?.id==='dodge';
  const toward=(g.input.x||p.leap?.dir||(dash?p.move.dir:Math.sign(p.speed)))===-dir;
  const rushing=g.input.run||dash||p.leap||!onFloor(p);
  this.fleeing=Boolean(toward&&rushing&&Math.abs(p.x-e.x)<k.far);
  const gap=(e.x-p.x)*this.side;
  const distance=this.fleeing?k.far:this.retreatUntil>this.frame?k.preferred:clamp(gap,k.near,k.preferred);
  const speed=k.speed/HZ;
  const goal=clamp(p.x+this.side*distance,left,right);
  // A dive can finish inside the usual edge margin. Fly back into it
  // without snapping the actor hundreds of pixels on the next beat.
  this.returning=this.returning&&(e.x<left||e.x>right);
  e.x=clamp(e.x+clamp(goal-e.x,-speed,speed),this.returning?this.run.scroll:left,this.returning?this.run.scroll+W:right);
  const lift=this.fleeing||gap<k.near/2?k.fleeLift:0;
  this.altitude+=clamp(k.cruise+lift-this.altitude,-3,3);
 }
 separate(){
  const p=this.g.p,e=this.e,k=GILDED_WYVERN;
  if(p.move?.id==='dodge'||p.y-e.floorY>125||Math.abs(p.x-e.x)>=k.body)return;
  const floor=onFloor(p)&&Math.abs(p.y-this.run.ground(ruinsLocal(p.x)))<1,side=Math.sign(p.x-e.x)||e.face;
  p.x=clamp(e.x+side*k.body,W+26,W+this.run.areaInfo.width-26);
  if(floor)p.y=p.floorY=this.run.ground(ruinsLocal(p.x));
 }
 get attacking(){return Object.hasOwn(GILDED_WYVERN.attacks,this.state)}
 get protected(){return this.run.protected>this.frame||this.run.pitProtected(this.frame)}
 ground(x){return this.run.ground(ruinsLocal(x))}
 mouth(){
  const [name,i]=this.pose();
  // Generated jaw sockets also follow the hit-lurch drawing during a cast.
  const m=wyvernArt.manifest;
  const [dx,dy]=m?.moves[name].mouth?.[i]??[205,-104];
  const scale=GILDED_WYVERN.cruise/(m?m.baseline-m.centerY:286);
  return {x:this.e.x+this.e.face*dx*scale,y:this.e.floorY+this.altitude-dy*scale};
 }
 begin(id){
  const k=GILDED_WYVERN.attacks[id],p=this.g.p,e=this.e;
  if(!k||this.state!=='cruise'||this.protected||this.fleeing||!p.hp||!e.hp||
     this.history.length===2&&this.history.every(a=>a===id))return false;
  this.history.push(id);
  if(this.history.length>2)this.history.shift();
  this.set(id,k.tell+k.active);
  e.face=Math.sign(p.x-e.x)||e.face;
  this.cast={hit:false,high:this.altitude};
  if(id==='clip')this.g.sound?.('runnerCall');
  return true;
 }
 decide(){
  const p=this.g.p,r=this.run,x=ruinsLocal(p.x),gap=Math.abs(p.x-this.e.x);
  const clear=onFloor(p)&&Math.abs(p.y-r.ground(x))<1&&x>60&&x<r.areaInfo.width-60&&
   !r.rocks.some(q=>q.broken===null&&Math.abs(x-q.x)<95)&&
   !r.areaInfo.gaps.some(([l,h])=>x>=l-60&&x<=h+60);
  if(clear&&Math.random()<.30&&this.begin('sweep'))return;
  const roll=Math.random();
  if(gap>=300){
   if(roll<.30)this.begin('orbs');
   else if(roll<.60)this.begin('clip');
  }else if(roll<.40)this.begin('clip');
  else this.retreatUntil=this.frame+GILDED_WYVERN.decision;
 }
 strike(rate,dir,down=false,stagger=0){
  const g=this.g,p=g.p;
  if(!p.hp||this.protected||p.down>this.frame||p.move?.id==='dodge'||reinaTransforming(g))return;
  // These are neutral Steppe hits. They do not inherit Reina's active gem.
  this.run.damage(g,rate);
  p.move=p.leap=g.chargeGesture=g.comboLink=null;
  lowerGuard(g,true);
  if(down){
   p.downStart=this.frame;p.down=this.frame+48;p.downDir=dir;p.downLanded=false;
   p.recoil=dir*285;p.vy=125;
  }else{
   p.stagger=this.frame+stagger;
   if(this.state==='sweep')p.recoil=dir*510;
  }
 }
 sweep(t,k){
  const a=this.cast,p=this.g.p;
  if(t===0){
   a.left=this.run.scroll;
   a.travel=p.x<this.e.x?1:-1;
   this.g.sound?.('ruinsFlame');
  }
  const u=t/(k.active-1);
  const x=a.left+W*(a.travel===1?u:1-u),y=this.ground(x);
  a.impact={x,y};
  this.scorches.push({x,y,at:this.frame});
  // Only the moving spark column has collision. The ray and scorch are cosmetic.
  if(!a.hit&&Math.abs(p.x-x)<=k.width/2&&p.y<y+k.height&&p.y+150>y){
   a.hit=true;this.strike(k.damage,a.travel,false,14);
  }
 }
 clip(t,k){
  const a=this.cast,p=this.g.p,e=this.e;
  if(t===0){
   a.from=e.x;a.high=this.altitude;a.target=p.x;
   a.dir=e.face=Math.sign(p.x-e.x)||e.face;
   // Leave room for the extended snout on the far side of the dive.
   const edge=clamp((a.dir<0?p.x-this.run.scroll:this.run.scroll+W-p.x)-75,38,230);
   a.end=clamp(a.target+a.dir*205,this.run.scroll+edge,this.run.scroll+W-edge);
   a.low=clamp(p.y-this.ground(p.x)+83,83,215);
  }
  const u=t/(k.active-1),v=(t-k.pass)/(k.active-1-k.pass);
  // Reach the locked point exactly, independent of where Reina moves next.
  const approach=t/k.pass;
  e.x=v<=0?a.from+(a.target-a.from)*approach:a.target+(a.end-a.target)*v;
  this.altitude=a.low+(v<=0?(a.high-a.low)*(1-approach)**2:(114-a.low)*v*v);
  a.shadow=e.x+(a.end-e.x)*.42*Math.sin(Math.PI*u);
  const center=this.ground(e.x)+this.altitude;
  if(!a.hit&&Math.abs(p.x-e.x)<=GILDED_WYVERN.radius&&
     p.y<center+k.halfHeight&&p.y+145>center-k.halfHeight){
   a.hit=true;this.strike(k.damage,a.dir,true);
  }
 }
 launchOrbs(){
  const p=this.g.p,from=this.mouth();
  const target={x:p.x,y:onFloor(p)?p.y:this.ground(p.x)};
  this.g.sound?.('morwenBolt');
  for(const side of [-1,1]){
   this.orbs.push({...from,from,target,side,trail:[],start:this.frame,flight:side<0?48:60});
  }
 }
 explode(x,y){
  const k=GILDED_WYVERN.attacks.orbs,p=this.g.p;
  this.blasts.push({x,y,at:this.frame});
  this.g.sound?.('jiraiBlast');
  const distance=Math.hypot(p.x-x,Math.max(0,p.y-y,y-p.y-145));
  if(distance<=k.radius)this.strike(k.damage,Math.sign(p.x-x)||this.e.face,distance<=k.center,k.stagger);
 }
 effects(){
  this.scorches=this.scorches.filter(q=>this.frame-q.at<60);
  this.blasts=this.blasts.filter(q=>this.frame-q.at<24);
  const p=this.g.p;
  this.orbs=this.orbs.filter(q=>{
   const u=clamp((this.frame-q.start)/q.flight,0,1),arc=Math.sin(Math.PI*u);
   q.trail.unshift({x:q.x,y:q.y});if(q.trail.length>7)q.trail.pop();
   q.x=q.from.x+(q.target.x-q.from.x)*u+q.side*182*arc;
   q.y=q.from.y+(q.target.y-q.from.y)*u+106*arc;
   const floor=this.ground(q.x);
   const touch=Math.abs(q.x-p.x)<=36&&q.y>=p.y-19&&q.y<=p.y+157;
   if(!touch&&q.y>floor&&u<1)return true;
   this.explode(q.x,Math.max(floor,q.y));return false;
  });
 }
 attackTick(){
  const k=GILDED_WYVERN.attacks[this.state],t=this.age-k.tell;
  if(t<0)return;
  if(this.state!=='clip'){
   const u=clamp(1-(k.active-1-t)/14,0,1);
   this.altitude=this.cast.high+(GILDED_WYVERN.low-this.cast.high)*u*u*(3-2*u);
  }
  if(this.state==='sweep')this.sweep(t,k);
  if(this.state==='clip')this.clip(t,k);
  if(this.state==='orbs'&&t===0)this.launchOrbs();
 }
 hurt(raw,element){
  const e=this.e,k=GILDED_WYVERN;
  if(!e.hp||raw<=0)return false;
  e.hp=Math.max(0,e.hp-raw);
  if(!e.hp)this.die();
  else if(this.airborne){
   const earth=element==='earth',hit=earth?k.earthHit:k.hit;
   this.lastHit=this.frame;
   this.meter=Math.min(k.limit,this.meter+hit*(this.state==='recover'?k.recoveryBonus:1));
   if(this.meter>=k.limit){
    this.stunTime=earth?k.earthStun:k.stun;
    this.fallFrom=this.altitude;
    this.set('fall',k.fall);
   }
  }
  return true;
 }
 die(){
  if(this.state==='defeat')return;
  const k=GILDED_WYVERN;
  // Continue a tumble already in progress. A grounded defeat starts
  // at the crash drawing, never sending a downed wyvern back into the air.
  this.deathStart=this.airborne?0:this.state==='fall'?this.age:k.fall;
  if(this.airborne)this.fallFrom=this.altitude;
  this.orbs.length=0;this.blasts.length=0;this.scorches.length=0;
  this.set('defeat',k.defeat-this.deathStart);
 }
 tick(){
  const e=this.e,k=GILDED_WYVERN;
  if(!e.hp){this.die();return}
  if(this.protected){
   this.orbs.length=0;
   if(this.attacking){this.cast=null;this.set('cruise')}
  }
  this.effects();
  e.vy=e.recoil=e.stagger=0;
  if(this.age>=this.duration){
   if(this.attacking)this.recover(k.attacks[this.state].recover);
   else switch(this.state){
    case 'recover':this.next=this.frame+k.reposition;this.set('cruise');break;
    case 'fall':this.set('stun',this.stunTime);break;
    case 'stun':this.set('rise',k.rise);break;
    case 'rise':this.set('takeoff',k.takeoff);break;
    case 'takeoff':this.meter=0;this.altitude=k.cruise;this.next=this.frame+k.reposition;this.set('cruise');break;
   }
  }
  if(this.airborne){
   if(this.frame-this.lastHit>k.delay)this.meter=Math.max(0,this.meter-k.drain/HZ);
   if(this.state==='cruise'){
    this.fly();
    if(this.frame>=this.next&&!this.protected&&!this.fleeing){
     this.next=this.frame+k.decision;this.decide();
    }
   }else{
    if(this.attacking)this.attackTick();
    else if(this.climbing)this.altitude=114+(k.low-114)*this.age/(this.duration-1);
    // A running player can scroll the camera during a long cast or recovery.
    e.x=clamp(e.x,this.run.scroll+38,this.run.scroll+W-38);
   }
  }else if(this.state==='fall'){
   this.altitude=this.fallFrom*(1-(this.age/k.fall)**2);
  }else{
   this.altitude=this.state==='takeoff'?k.cruise*clamp(2*this.age/k.takeoff-1,0,1):0;
   this.separate();
  }
  this.position();
 }
 // Reuse the opaque impact and landing drawings for the grounded poses.
 // The lurch is entirely in the sheet. It never changes AI timing or spacing.
 pose(){
  const k=GILDED_WYVERN,t=this.age;
  if(this.state==='defeat')return ['defeat',Math.floor((t+this.deathStart)*12/k.defeat)];
  if(this.state==='fall')return ['defeat',Math.floor(t*7/k.fall)];
  if(this.state==='stun')return ['defeat',t<4?7:8];
  if(this.state==='rise')return ['land',8+Math.floor(t*4/k.rise)];
  if(this.state==='takeoff')return ['takeoff',Math.floor(t*12/k.takeoff)];
  const hit=this.frame-this.lastHit,turn=this.frame-this.banked;
  if(hit<k.lurch)return ['hitLurch',Math.round(hit*11/(k.lurch-1))];
  if(this.attacking){
   const {tell,active}=k.attacks[this.state],windup=t<tell;
   const [charge,fire]={sweep:['sweepCharge','sweepFire'],clip:['clipFold','clipDive'],orbs:['orbCharge','orbFire']}[this.state];
   const name=windup?charge:fire;
   const move=wyvernArt.manifest?.moves[name];
   const [first,last]=(windup?move?.tell:move?.active)??[0,11];
   const u=windup?t/tell:move?.loop||this.state==='sweep'?(t-tell)%24/24:(t-tell)/active;
   return [name,first+Math.floor((last-first+1)*u)];
  }
  if(this.state==='recover'&&this.climbing){
   const [first,last]=wyvernArt.manifest?.moves.clipClimb.recover??[0,11];
   return ['clipClimb',first+Math.floor((last-first+1)*t/this.duration)];
  }
  if(this.state==='recover')return ['hoverTired',Math.floor(t/4)%12];
  if(turn<k.bank)return ['glideTurn',Math.floor(turn*12/k.bank)];
  return ['fly',Math.floor(t/3)%12];
 }
}

const wyvernArt={root:'assets/gilded-wyvern/',images:{}};
async function loadGildedWyvernArt(){
 if(typeof Image==='undefined')return;
 const a=wyvernArt;
 return a.ready??=fetch(a.root+'manifest.json').then(r=>r.json()).then(async m=>{
  await Promise.all(Object.entries({...m.moves,...m.projectiles}).map(([key,def])=>new Promise((resolve,reject)=>{
   const image=a.images[key]=new Image();
   image.onload=resolve;image.onerror=()=>reject(new Error('Gilded Wyvern '+def.file));
   image.src=a.root+def.file;
  })));
  a.manifest=m;
 });
}
// All projectile coordinates are world space. The flash, light streaks and
// trail draw independently of the collision shapes and never enter the HUD.
function wyvernEffect(c,key,i,x,y,s=1,angle=0,sy=s){
 const def=wyvernArt.manifest.projectiles[key],[w,h]=def.cell,[px,py]=def.pivot;
 const j=Math.floor(i)%def.frames;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,sy);
 c.drawImage(wyvernArt.images[key],j%def.cols*w,Math.floor(j/def.cols)*h,w,h,-px,-py,w,h);
 c.restore();
}
function wyvernGroundFX(c,d,offset){
 for(const q of d.scorches){
  const age=d.frame-q.at;
  c.save();c.globalAlpha=1-age/60;
  wyvernEffect(c,'scorch',age/5,q.x-offset,FLOOR-q.y,.6);
  c.restore();
 }
 if(d.orbs.length){
  const {target,start}=d.orbs[0];
  wyvernEffect(c,'target',(d.frame-start)/3,target.x-offset,FLOOR-target.y,.8);
 }
}
function wyvernAttackFX(c,d,offset){
 const f=d.frame;
 if(d.state==='sweep'||d.state==='orbs'){
  const k=GILDED_WYVERN.attacks[d.state],t=d.age-k.tell;
  const mouth=d.mouth(),x=mouth.x-offset,y=FLOOR-mouth.y;
  if(d.state==='sweep'){
   const q=d.cast.impact;
   if(q){
    const dx=q.x-mouth.x,dy=mouth.y-q.y,length=Math.hypot(dx,dy);
    const end=t-(k.active-12),key=t<12?'beamStart':end>=0?'beamEnd':'beamLoop';
    wyvernEffect(c,key,end>=0?end:t,x+dx/2,y+dy/2,length/370,Math.atan2(dy,dx),.84);
    wyvernEffect(c,'sparks',t,q.x-offset,FLOOR-q.y,.8);
   }
   wyvernEffect(c,'orb',f/2,x,y,t<0?.14+.72*d.age/k.tell:.62);
  }else if(t<0){
   const u=d.age/k.tell,a=u*Math.PI*2;
   for(const side of [-1,1]){
    const dx=side*Math.cos(a)*(46-25*u),dy=side*Math.sin(a)*(38-18*u);
    wyvernEffect(c,'orb',f/2,x+dx,y+dy,.19+.37*u);
   }
  }
 }
 for(const orb of d.orbs){
  for(let i=orb.trail.length-1;i>=0;i--){
   const p=orb.trail[i],a=1-i/7;
   c.save();c.globalAlpha=.43*a;
   wyvernEffect(c,'orb',f,p.x-offset,FLOOR-p.y,.51*a);c.restore();
  }
  wyvernEffect(c,'orb',f,orb.x-offset,FLOOR-orb.y,.82);
 }
 for(const q of d.blasts)wyvernEffect(c,'blast',(f-q.at)/2,q.x-offset,FLOOR-q.y,.8);
}
function paintGildedWyvern(c,e,offset){
 const m=wyvernArt.manifest,d=e.wyvern,k=GILDED_WYVERN;
 if(!m||d.done)return;
 const [name,i]=d.pose(),def=m.moves[name],[w,h]=m.cell;
 const scale=k.cruise/(m.baseline-m.centerY),x=e.x-offset,y=FLOOR-e.floorY;
 // Landing, takeoff and the complete fall are already drawn relative to the baseline.
 let height=d.airborne?d.altitude:k.cruise,altitude=d.altitude;
 if(name==='defeat'&&i<7){
  height+=((d.fallFrom??k.cruise)-k.cruise)*(1-i/7);
  altitude=d.fallFrom*(1-(i/7)**2);
 }else if(name==='defeat')altitude=0;
 const low=clamp(1-altitude/k.cruise,0,1);
 c.save();
 if(!e.hp)c.globalAlpha=clamp((d.duration-d.age)/12,0,1);
 wyvernGroundFX(c,d,offset);
 const shadow=d.state==='clip'&&d.cast.shadow!=null?d.cast.shadow:e.x;
 ellipse(c,shadow-offset,FLOOR-d.ground(shadow),118+72*low,12+6*low,'rgba(23,14,31,'+(.47+.25*low)+')');
 c.save();c.translate(x,y-height);c.scale(e.face*scale,scale);
 c.drawImage(wyvernArt.images[name],i%def.cols*w,Math.floor(i/def.cols)*h,w,h,-m.centerX,-m.centerY,w,h);
 c.restore();
 wyvernAttackFX(c,d,offset);
 c.restore();
}
