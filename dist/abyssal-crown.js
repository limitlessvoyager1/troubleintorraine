// Magnus Sea encounters. World pixels and 60 Hz simulation frames.
(function(root){
'use strict';
const node=typeof module!=='undefined';
const shark=node?require('./riptide-shark.js'):root;
const bleed=node?require('./marsh-bleeding.js'):{startReinaBleed,stopReinaBleed};
const bleedRoll=(g,source,tier)=>typeof applyReinaStatus==='function'?applyReinaStatus(g,'bleed',source,{chance:REINA_STATUS.chance[tier]}):Math.random()<{normal:.1,elite:.35,boss:.5}[tier]&&bleed.startReinaBleed(g,source);

const ABYSSAL_CROWN=Object.freeze({
 hp:180,height:240,bell:150,gap:[100,140],giant:{hp:600,height:420,bell:260,reach:1.4,gap:[80,110],ring:300,curtain:400,grabs:2},
 revealRange:250,reveal:40,hide:40,thresholds:[2/3,1/3],flicker:[180,240],flickerLength:14,swarmRange:250,
 pulse:70,speed:3,drift:.6,keep:[180,260],closeChance:.6,grabChance:.3,lashChance:.5,flashChance:.25,
 core:{radius:20,multiplier:2,pulse:10,recovery:30},cut:{hits:3,loss:.1,max:4,regrow:900},
 shark:{damage:20,stun:90},death:150,gel:{refill:1,radius:57,minLight:.75,drain:1/36000},
 current:{speed:1.2,strong:2.5,on:180,off:120},
 jelly:{height:70,hp:6,damage:4,flinch:10,immune:40,return:600,pop:24,touch:35,drift:.16},
 attacks:{
  lash:{tell:24,active:12,recover:30,damage:10,range:260,color:'#348aff'},
  grab:{tell:40,active:30,hold:100,recover:30,range:240,damage:8,interval:20,shocks:5,presses:6,stun:45,color:'#ff8529'},
  arms:{tell:20,active:10,recover:40,range:120,damage:16,bleed:.25,color:'#bc64ff'},
  discharge:{tell:36,active:14,recover:40,range:200,damage:12,stun:20,color:'#ffffff'},
  chain:{tell:40,active:20,recover:40,range:200,jump:160,links:4,damage:9,color:'#57ffff'},
  curtain:{tell:30,active:240,recover:30,range:260,damage:6,rise:46,color:'#2149ed'},
  flash:{tell:30,active:120,recover:30,range:300,damage:0,color:'#ffcf39'}
 }
});
const K=ABYSSAL_CROWN,A=K.attacks,J=K.jelly;
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const random=([lo,hi])=>lo+Math.floor(Math.random()*(hi-lo+1));
const live=j=>j.hp>0;
function makeAbyssalCrown(x,y,giant=false){
 const stats=giant?K.giant:K;
 return {kind:'abyssalCrown',x,y,home:{x,y},hp:stats.hp,maxHp:stats.hp,giant,scale:stats.height/K.height,
  state:'drift',age:0,face:1,pulse:0,exposed:0,history:[],threshold:0,cuts:[],slashes:0,
  flicker:random(K.flicker),hitUntil:0,next:0,flashUntil:0};
}
function makeStingJelly(x,y,tint=0){
 return {kind:'stingJelly',x,y,home:{x,y},tint,phase:Math.random()*Math.PI*2,hp:J.hp,returnAt:0};
}
function change(e,state){e.state=state;e.age=0;}
function swarm(e,pool){return pool.jellies.some(j=>live(j)&&distance(j,e)<=K.swarmRange);}
function range(e,id=e.attack){
 const size=e.giant?(id==='discharge'?K.giant.ring:id==='curtain'?K.giant.curtain:A[id].range*K.giant.reach):A[id].range;
 return ['lash','grab','curtain'].includes(id)?size*(1-K.cut.loss*e.cuts.length):size;
}
// Breadth-first so a dead end nearer the bell cannot mask a valid chain.
function lightningPath(e,a,jellies){
 const queue=[[e]],seen=new Set(),hop=A.chain.jump;
 while(queue.length){
  const path=queue.shift(),last=path.at(-1);
  if(last!==e&&distance(last,a)<=hop)return [...path,a];
  if(path.length>A.chain.links)continue;
  for(const j of jellies)if(live(j)&&!seen.has(j)&&distance(last,j)<=hop){
   seen.add(j);queue.push([...path,j]);
  }
 }
 return distance(e,a)<=range(e,'chain')?[e,a]:[];
}
function chooseCrownAttack(e,a,jellies){
 const d=distance(e,a),r=Math.random();
 const near=jellies.some(j=>live(j)&&distance(j,a)<=A.chain.jump);
 const candidates=d<A.arms.range?[r<K.closeChance?'arms':'discharge','arms','discharge']:
  near&&lightningPath(e,a,jellies).length>2?['chain',d<=K.keep[1]?'lash':'flash','advance']:
  d<=K.keep[1]?[r<K.grabChance?'grab':r<K.grabChance+K.lashChance?'lash':'curtain','lash','curtain']:
  [r<K.flashChance?'flash':'advance','advance'];
 return candidates.find(id=>id==='advance'||!(e.history.at(-1)===id&&(id==='grab'||e.history.at(-2)===id)));
}
function aim(e,a){
 const d=distance(e,a)||1;
 e.face=Math.sign(a.x-e.x)||e.face;
 e.dir={x:(a.x-e.x)/d,y:(a.y-e.y)/d};
}
function startCrownAttack(e,a,id){
 aim(e,a);e.attack=id;e.history=[e.history.at(-1),id];e.landed=false;e.touching=false;
 e.path=[];e.curtainSide=Math.abs(e.dir.x)>.68;e.releasing=false;e.exposed=0;
 change(e,'tell');
}
function finish(e){
 change(e,'pulse');e.exposed=K.core.recovery;e.next=random(e.giant?K.giant.gap:K.gap);
 e.attack=null;e.path=[];e.releasing=false;e.pulse=K.core.pulse;
}
function segments(e){
 if(e.state!=='active'||!['lash','grab','curtain'].includes(e.attack))return [];
 const r=range(e);
 if(e.attack==='curtain'){
  const x=e.x+(e.curtainSide?e.face*110*e.scale:0),y=e.y+(e.curtainSide?-r*.36:0);
  return [[{x,y},{x,y:y+r}]];
 }
 const l=r*Math.min(1,(e.age+1)/(A[e.attack].active*.72));
 const tip={x:e.x+e.dir.x*l,y:e.y+e.dir.y*l};
 const lines=[[e,tip]];
 if(e.giant&&K.giant.grabs===2&&e.attack==='grab')lines.push([e,{x:2*e.x-tip.x,y:tip.y}]);
 return lines;
}
function nearest([p,q],v){
 const x=q.x-p.x,y=q.y-p.y,t=clamp(((v.x-p.x)*x+(v.y-p.y)*y)/(x*x+y*y||1),0,1);
 return {x:p.x+x*t,y:p.y+y*t};
}
function hitAbyssalCrown(e,a,damage,part='bell'){
 if(!e.hp)return;
 if(part==='tentacle'&&segments(e).length&&e.cuts.length<K.cut.max){
  if(++e.slashes===K.cut.hits){
   e.slashes=0;e.cuts.push(a.frame+K.cut.regrow);
   a.notice?.('Tentacle cut');
  }
 }
 e.hp=Math.max(0,e.hp-damage*(part==='core'&&e.exposed>0?K.core.multiplier:1));
 e.hitUntil=a.frame+6;
 if(!e.hp){e.exposed=0;change(e,'defeat');return;}
 if(e.state==='drift'||e.state==='hide')change(e,'reveal');
 while(e.threshold<K.thresholds.length&&e.hp<=e.maxHp*K.thresholds[e.threshold]){
  e.threshold++;
  if(swarm(e,a.bloom)&&!a.crownPair){change(e,'hide');e.exposed=0;e.attack=null;e.path=[];}
 }
}
function hurt(a,e,damage,stun){
 if(a.hurtUntil>a.frame||a.crownPair||shark.sharkPaired(a.riptide)||!a.takeHit(e,damage))return false;
 if(stun)a.hurtUntil=a.frame+stun;
 return true;
}
function catchReina(e,a){
 if(a.invulnerable()||a.hurtUntil>a.frame||a.crownPair||a.g.options.heroHP||shark.sharkPaired(a.riptide))return;
 change(e,'hold');a.crownPair=e;e.face=Math.sign(a.x-e.x)||e.face;
 e.presses=e.cancel=e.shocks=0;e.down=false;e.origin={x:a.x,y:a.y};
 a.holds={};a.move=a.moveRenderPose=a.transition=null;a.attackDown=false;a.clearSwimAction();
 a.shots=[];a.vx=a.vy=0;a.swordOut=true;
}
function release(e){change(e,'recover');e.releasing=true;}
function crownInput(a,kind,pressed){
 const e=a.crownPair;
 if(!e)return false;
 if(kind==='attack'&&e.state==='hold'){
  if(pressed&&!e.down){
   e.cancel++;
   if(++e.presses>=A.grab.presses)release(e);
  }
  e.down=pressed;
 }
 return true;
}
function pairTick(e,a){
 const d=A.grab;
 if(e.state==='hold'){
  if(e.age%d.interval===0&&e.age>0&&e.shocks<d.shocks){
   e.shocks++;
   if(e.cancel)e.cancel--;
   else{
    a.takeHit(e,d.damage,{unavoidable:true,recoil:false});e.flashUntil=a.frame+6;
    if(a.ko){a.crownPair=null;finish(e);return;}
   }
  }
  if(e.age>=d.hold)release(e);
 }
 // Limb motion is baked into the hold sheet. Only move the anchor on release.
 const f=pairFrame(e),p=e.releasing?atlas.crown?.moves[f.name].reinaCenters?.[f.i]??[499,424]:[468,395];
 const k=K.height/312,progress=Math.min(1,e.age/12);
 const x=e.x+e.face*((p[0]-320)*k+(e.giant?65:0)),y=e.y+(p[1]-320)*k;
 a.x=e.state==='hold'?e.origin.x+(x-e.origin.x)*progress:x;
 a.y=e.state==='hold'?e.origin.y+(y-e.origin.y)*progress:y;
 a.g.p.x=a.x;
 if(e.releasing&&e.age>=d.recover){
  a.crownPair=null;a.hurtUntil=a.frame+d.stun;a.readySince=a.hurtUntil;
  a.vx=e.face*2;finish(e);
 }
}
function active(e,a,pool){
 const id=e.attack,d=A[id],r=range(e),gap=distance(e,a);
 if(e.landed&&id!=='flash')return;
 let contact=false;
 if(id==='chain'){
  if(!e.age)e.path=lightningPath(e,a,pool.jellies);
  contact=e.path.length>0&&e.age===0;
 }else if(id==='flash'){
  if(!e.landed&&gap<=r&&!a.invulnerable()){pool.blindUntil=a.frame+d.active-e.age;e.landed=true;}
  e.x-=e.face*K.drift;return;
 }else if(id==='discharge'){
  contact=Math.abs(gap-r*(e.age+1)/d.active)<32&&gap<=r;
 }else if(id==='arms'){
  contact=gap<r&&(a.x-e.x)*e.face>=-10;
 }else{
  contact=segments(e).some(line=>distance(a,nearest(line,a))< (id==='curtain'?32:24)&&
   (id==='curtain'||gap<=r));
 }
 if(id==='curtain'){
  if(contact&&!e.touching)hurt(a,e,d.damage);
  e.touching=contact&&!a.invulnerable();return;
 }
 if(!contact)return;
 if(id==='grab'){catchReina(e,a);return;}
 if(hurt(a,e,d.damage,d.stun)){
  e.landed=true;
  if(d.bleed)bleedRoll(a.g,e,'normal');
 }
}
function tickCrown(e,a,pool){
 const f=a.frame;
 e.age++;if(e.exposed>0)e.exposed--;
 while(e.cuts.length&&e.cuts[0]<=f)e.cuts.shift();
 if(e.state==='defeat'){
  if(e.age>=K.death){pool.gel.push({x:e.x,y:e.y+88});change(e,'gone');}
  return;
 }
 if(e.state==='gone')return;
 if(a.crownPair===e){pairTick(e,a);return;}
 const gap=distance(e,a);
 if(e.state==='drift'){
  e.face=Math.sign(a.x-e.x)||e.face;
  if(e.age>=e.flicker){e.flicker=e.age+random(K.flicker);e.flashUntil=f+K.flickerLength;}
  e.y+=.1*Math.sin(f*.05);
  if(gap<=K.revealRange)change(e,'reveal');
  return;
 }
 if(e.state==='hide'){
  e.x+=Math.sign(e.x-a.x)*K.drift;
  if(e.age>=K.hide){change(e,'drift');e.flicker=random(K.flicker);}
  return;
 }
 if(e.state==='reveal'){
  aim(e,a);
  if(e.age>=K.reveal){change(e,'pulse');e.pulse=K.core.pulse;e.next=1;}
  return;
 }
 const flow=pool.flow(e.x,e.y,f);
 e.x+=flow.x;e.y+=flow.y;
 if(e.state==='pulse'){
  aim(e,a);
  e.pulse=(e.pulse+1)%K.pulse;
  if(!e.pulse)e.exposed=Math.max(e.exposed,K.core.pulse);
  const speed=K.drift+(K.speed-K.drift)*(1-e.pulse/K.pulse)**4;
  const dir=gap<K.keep[0]?-1:gap>K.keep[1]&&gap<650?1:0;
  e.x+=dir?dir*speed*e.dir.x:-e.dir.y*K.drift;
  e.y+=dir?dir*speed*e.dir.y:e.dir.x*K.drift;
  if(--e.next<=0&&!e.exposed&&gap<650){
   const id=chooseCrownAttack(e,a,pool.jellies);
   if(id==='advance'){e.pulse=K.pulse-1;e.next=K.pulse;}
   else startCrownAttack(e,a,id);
  }
  return;
 }
 const d=A[e.attack];
 if(e.state==='tell'){
  if(e.attack==='curtain')e.y-=d.rise/d.tell;
  if(e.age<d.tell)return;
  change(e,'active');
 }
 if(e.state==='active'){
  // Keep the entire reach visible before the paired hold takes over.
  if(e.attack==='grab'&&e.age<d.active)return;
  if(e.age<d.active||e.attack==='grab')active(e,a,pool);
  if(e.state==='active'&&e.age>=d.active)change(e,'recover');
 }else if(e.state==='recover'&&e.age>=d.recover)finish(e);
}

function popJelly(j,a,damage){
 j.hp=Math.max(0,j.hp-damage);
 if(!j.hp)j.returnAt=a.frame+J.return;
}
function tickJelly(j,a,pool){
 const f=a.frame;
 if(!j.hp){
  if(f<j.returnAt)return;
  j.hp=J.hp;
  // Re-enter upstream outside the viewport, never pop into contact.
  j.x=j.home.x;j.y=j.home.y;
  if(Math.abs(j.x-a.cameraX-560)<600&&Math.abs(j.y-a.cameraY-315)<360){
   const side=a.cameraX<70?1:a.cameraX>12250?-1:j.x<a.x?-1:1;
   j.x=a.cameraX+560+side*606;
  }
 }
 const flow=pool.flow(j.x,j.y,f),t=f/K.pulse*Math.PI*2+j.phase;
 j.x+=flow.x+J.drift*Math.sin(t)+clamp((j.home.x-j.x)*.002,-.45,.45);
 j.y+=flow.y+J.drift*Math.cos(t)+clamp((j.home.y-j.y)*.002,-.45,.45);
 if(j.x>j.home.x+850&&Math.abs(j.x-a.x)>640){j.x=Math.max(40,j.home.x-700);j.y=j.home.y;}
 if(f>=pool.stingReady&&Math.hypot(j.x-a.x,j.y+18-a.y)<J.touch&&hurt(a,j,J.damage,J.flinch))
  pool.stingReady=f+J.immune;
}
function shockShark(e,a){
 const s=a.riptide;
 if(!s||!s.hp||s.stun>a.frame||!e.hp||distance(s,e)>660)return;
 const lines=segments(e);
 lines.push([{x:e.x,y:e.y+27*e.scale},{x:e.x-32*e.face*e.scale,y:e.y+163*e.scale}]);
 for(const line of lines){
  const p=nearest(line,s),q=shark.sharkContact(s,p.x,p.y);
  if(q&&distance(nearest(line,q),q)<=51){
   shark.shockRiptideShark(s,a,K.shark.damage,K.shark.stun,q);
   e.spark={point:q,until:a.frame+10};break;
  }
 }
}
function makeBloom(flow){
 const crowns=[[620,2470],[1610,2560,true],[2680,2700],[5490,1750],[10000,2510],[11000,3340]]
  .map(args=>makeAbyssalCrown(...args));
 const jellies=[];
 for(const e of crowns){
  const count=e.giant?24:e.home.x<3150?13:6;
  for(let i=0;i<count;i++){
   const angle=i*2.4,r=80+Math.sqrt(i)*87;
   jellies.push(makeStingJelly(e.x+r*Math.cos(angle),e.y+r*.68*Math.sin(angle),i%3));
  }
 }
 return {crowns,jellies,gel:[],flow,stingReady:0,blindUntil:0};
}
function tickBloom(a){
 if(!a.wet||a.ko||a.deck||(!a.crownPair&&a.g.options.ai==='idle')||shark.sharkPaired(a.riptide))return;
 const pool=a.bloom;
 for(const j of pool.jellies)tickJelly(j,a,pool);
 for(const e of pool.crowns){
  if(a.ko)break;
  if(distance(e,a)>960&&['pulse','drift'].includes(e.state)&&!e.cuts.length)continue;
  tickCrown(e,a,pool);
  e.x=clamp(e.x,e.home.x-520,e.home.x+520);
  e.y=clamp(e.y,e.home.y-278,e.home.y+278);
  shockShark(e,a);
 }
 pool.gel=pool.gel.filter(g=>{
  if(distance(g,a)>K.gel.radius)return true;
  a.lanternLight=K.gel.refill;a.glowGel++;a.notice('Glow gel • Lantern replenished');return false;
 });
}
// A folded Crown occupies only the silhouette visible in the swarm.
function bellScale(e){
 const small=J.height*1.18/K.height;
 if(e.state==='drift')return small;
 if(e.state==='hide'||e.state==='reveal'){
  const t=e.state==='hide'?1-e.age/K.hide:e.age/K.reveal;
  return small+(e.scale-small)*t;
 }
 return e.scale;
}
function strikeBloom(a,kind,damage,reach,face,y,half,hit){
 if(a.deck)return;
 const hand={x:a.x,y},sword=['combo','rising','spin'].includes(kind);
 function inRange(p,r){
  const dx=p.x-hand.x,dy=p.y-y;
  if(face&&dx*face< -12-r)return false;
  return half===Infinity?Math.hypot(dx,dy)<=reach+r:Math.abs(dx)<=reach+r&&Math.abs(dy)<=half+r;
 }
 for(const e of a.bloom.crowns){
  if(!e.hp||hit?.has(e))continue;
  let part;
  if(e.exposed&&inRange(e,K.core.radius*e.scale))part='core';
  else if(sword&&segments(e).some(line=>inRange(nearest(line,hand),8)))part='tentacle';
  else if(inRange(e,K.bell*.36*bellScale(e)))part='bell';
  if(part){hit?.add(e);hitAbyssalCrown(e,a,damage,part);}
 }
 if(sword)for(const j of a.bloom.jellies){
  if(j.hp&&!hit?.has(j)&&inRange(j,22)){hit?.add(j);popJelly(j,a,damage);}
 }
}
function bloomArrows(a,q,start,dir,travel,blocked,candidates){
 if(a.deck)return;
 for(const e of a.bloom.crowns){
  const dy=Math.abs(e.y-q.y),r=K.bell*.5*bellScale(e);
  if(!e.hp||q.hit.has(e)||dy>r*.64)continue;
  const along=(e.x-start)*dir,half=Math.sqrt(r*r-(dy/.64)**2);
  if(along+half<0)continue;
  const contact=Math.max(0,along-half);
  if(contact<=travel&&(!blocked||contact<travel)){
   const part=dy<=K.core.radius*e.scale?'core':'bell';
   candidates.push({e,contact,impact:damage=>hitAbyssalCrown(e,a,damage,part)});
  }
 }
}

const atlas={};
let loading;
function loadAbyssalCrownArt(){
 if(typeof Image==='undefined')return Promise.resolve();
 return loading??=Promise.all([['crown','abyssal-crown'],['jelly','sting-jelly']].map(async ([key,folder])=>{
  const url='assets/'+folder+'/',res=await fetch(url+'manifest.json');
  if(!res.ok)throw Error('Missing '+folder+' manifest');
  const m=await res.json();
  await Promise.all(Object.values(m.moves).map(d=>new Promise((resolve,reject)=>{
   const img=new Image();img.onload=()=>{d.img=img;resolve();};
   img.onerror=()=>reject(Error(url+d.file));img.src=url+d.file;
  })));
  atlas[key]=m;
 }));
}
const frame=(age,duration,n=12)=>Math.min(n-1,Math.floor(age*n/duration));
function pairFrame(e){
 return e.releasing?{name:'grab-release',i:frame(e.age,A.grab.recover)}:{name:'grab-hold',i:frame(e.age%A.grab.interval,A.grab.interval)};
}
function drawing(e,f){
 const {age,state,attack}=e;
 if(e.releasing||state==='hold')return pairFrame(e);
 if(state==='defeat')return {name:state,i:frame(age,K.death)};
 if(state==='reveal'||state==='hide')return {name:state,i:frame(age,K[state])};
 if(e.hitUntil>f)return {name:'hurt',i:6-(e.hitUntil-f)};
 if(state==='drift')return {name:state,i:frame(age%K.pulse,K.pulse)};
 if(state==='pulse')return {name:state,i:e.exposed?6:(frame(e.pulse,K.pulse)+5)%12};
 const name=attack==='chain'?'discharge':attack,d=A[attack];
 if(state==='tell')return {name,i:frame(age,d.tell,5)};
 if(attack==='curtain')return {name,i:state==='active'?Math.min(8,5+frame(age,d.active,4)):11-frame(age,d.recover)};
 if(attack==='grab')return {name,i:state==='active'?5+frame(age,d.active,7):11-frame(age,d.recover)};
 return {name,i:state==='active'?5+frame(age,d.active,3):8+frame(age,d.recover,4)};
}
function sprite(c,m,name,i,x,y,face,scale){
 const d=m.moves[name],[w,h]=m.cell;
 c.save();c.translate(x,y);c.scale(face*scale,scale);
 c.drawImage(d.img,i%d.cols*w,Math.floor(i/d.cols)*h,w,h,-m.centerX,-m.centerY,w,h);c.restore();
}
function glow(c,p,r,color){
 const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);
}
function arc(c,p,q,color,f,width=3){
 c.beginPath();c.moveTo(p.x,p.y);
 for(let i=1;i<12;i++)c.lineTo(p.x+(q.x-p.x)*i/12+6*Math.sin(i*76+f),p.y+(q.y-p.y)*i/12+6*Math.cos(i*29+f));
 c.lineTo(q.x,q.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 c.lineWidth=1;c.strokeStyle='#ffffff';c.stroke();
}
function ring(c,e,r,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(e.x,e.y,r,0,Math.PI*2);c.stroke();
}
function paintCrown(c,e,a){
 const f=a.frame,{name,i}=drawing(e,f),id=e.attack,d=A[id];
 const k=bellScale(e)*K.height/atlas.crown.idleHeight;
 c.save();
 if(e.giant&&k>1&&e.state!=='defeat')for(let j=-3;j<=3;j++){
  c.strokeStyle='#7e9fff91';c.lineWidth=3;
  c.beginPath();c.moveTo(e.x,e.y+30);
  c.bezierCurveTo(e.x+j*65,e.y+105,e.x-j*13,e.y+177,e.x+j*43+24*Math.sin(f*.06+j),e.y+159*k);c.stroke();
 }
 if(e.state==='tell'){
  glow(c,e,126*e.scale,d.color+'c0');
  ring(c,e,(54+12*e.age/d.tell)*e.scale,d.color,2.5);
  for(let i=1;i<6;i++)glow(c,{x:e.x+24*Math.sin(i+f*.08),y:e.y+i*26*e.scale},36*e.scale,d.color+'99');
 }
 if(a.crownPair===e){
  const unit=K.height/312,p=atlas.crown.moves[name].reinaCenters[i];
  const x=a.x-e.face*((e.releasing?p[0]:468)-320)*unit,y=a.y-((e.releasing?p[1]:395)-320)*unit;
  if(e.giant){
   sprite(c,atlas.crown,'pulse',frame(f%K.pulse,K.pulse),e.x,e.y,e.face,k);
   c.beginPath();c.rect(x+e.face*69,0,e.face*250,4000);c.clip();
  }
  sprite(c,atlas.crown,name,i,x,y,e.face,unit);
 }else sprite(c,atlas.crown,name,i,e.x,e.y,e.face,k);
 c.restore();
 if(e.flashUntil>f)glow(c,e,e.state==='drift'?16:70,'#ff9627e6');
 if(e.exposed>0)ring(c,e,K.core.radius*e.scale,'#ffcf68',2);
 if(e.spark?.until>f)arc(c,e,e.spark.point,'#80dfff',f);
 if(a.crownPair===e&&e.flashUntil>f)arc(c,e,a,'#ffaa44',f,7);
 if(e.state==='active'&&id==='flash')glow(c,e,range(e),'#ffec8aaa');
 if(e.state==='active'){
  if(id==='discharge')ring(c,e,range(e)*(e.age+1)/d.active,d.color,5);
  if(id==='chain'&&!e.path.length)arc(c,e,{x:e.x+e.dir.x*range(e),y:e.y+e.dir.y*range(e)},d.color,f);
  if(id==='chain')for(let n=1;n<e.path.length;n++)arc(c,e.path[n-1],e.path[n],d.color,f,6);
  if(id==='arms')arc(c,e,{x:e.x+e.face*range(e),y:e.y+36},d.color,f);
  for(const [p,q] of segments(e)){
   const n=id==='curtain'?4:0;
   for(let j=-n;j<=n;j++)arc(c,{x:p.x+j*7,y:p.y},{x:q.x+j*7,y:q.y},d.color,f+j,5);
  }
 }
}
function paintBloom(c,a){
 if(!atlas.crown||!atlas.jelly||a.deck)return;
 const pool=a.bloom,f=a.frame;
 for(const j of pool.jellies){
  const age=f-j.returnAt+J.return;
  if(!j.hp&&age>=J.pop||distance(j,a)>1220)continue;
  const tint=['lilac','cyan','rose'][j.tint],name=atlas.jelly.tints[tint][j.hp?'drift':'pop'];
  glow(c,j,67,['#ba92ff55','#5afffe55','#ff97ab55'][j.tint]);
  sprite(c,atlas.jelly,name,j.hp?frame((f+Math.floor(j.phase*10))%K.pulse,K.pulse):frame(age,J.pop),j.x,j.y,1,J.height/atlas.jelly.idleHeight);
 }
 for(const g of pool.gel){glow(c,g,44,'#7affec');ring(c,g,9,'#cefff8',3);}
 for(const e of pool.crowns)if(e.state!=='gone'&&distance(a,e)<1220)paintCrown(c,e,a);
}
function paintBloomHUD(c,a){
 if(a.deck)return;
 if(a.lantern&&a.lanternLight<1){
  c.save();c.fillStyle='#13273d';c.fillRect(879,70,210,5);
  c.fillStyle='#ffe393';c.fillRect(879,70,210*a.lanternLight,5);c.restore();
 }
 const blind=a.bloom.blindUntil-a.frame;
 if(blind>0){c.fillStyle='rgba(255,251,211,'+Math.min(.98,blind/30)+')';c.fillRect(0,0,1120,630);}
 const e=a.crownPair||a.bloom.crowns.find(e=>live(e)&&distance(a,e)<560&&!['drift','hide'].includes(e.state));
 if(!e||a.riptide&&!a.crownPair)return;
 c.save();c.textAlign='center';c.font='bold 16px sans-serif';c.fillStyle='#081228df';c.fillRect(386,17,348,55);
 c.fillStyle=e.exposed?'#ffdf8b':'#bcfaff';
 c.fillText(a.crownPair?(e.releasing?'RELEASED':'CUT FREE   '+e.presses+' / '+A.grab.presses):(e.giant?'Giant ':'')+'Abyssal Crown'+(e.exposed?' • Core exposed':''),560,42);
 c.fillStyle='#ab75ef';c.fillRect(404,54,312*e.hp/e.maxHp,7);c.restore();
}
const api={ABYSSAL_CROWN,makeAbyssalCrown,makeStingJelly,makeBloom,loadAbyssalCrownArt,
 chooseCrownAttack,startCrownAttack,lightningPath,hitAbyssalCrown,crownInput,tickBloom,strikeBloom,bloomArrows,paintBloom,paintBloomHUD};
if(node)module.exports=api;else Object.assign(root,api);
})(globalThis);
