// Art rehearsal only: ?level=enchanted-forest&checkpoint=4&enemy=snicker-art
const impArt={};
async function loadImpArt(){
 await Promise.all(['snicker','snatch'].map(async id=>{
  const dir='assets/'+id+'/';
  const response=await fetch(dir+'manifest.json');
  if(!response.ok)throw Error('Missing '+id+' manifest');
  const manifest=await response.json(),images={};
  await Promise.all(Object.entries(manifest.moves).map(async ([key,m])=>{
   images[key]=await loadImage(dir+m.file);
  }));
  impArt[id]={manifest,images};
 }));
}
function drawImp(c,id,move,time,x,y,face){
 const {manifest:m,images}=impArt[id],a=m.moves[move];
 const [w,h]=m.cell,scale=.75;
 const position=Math.max(0,time)*a.frames;
 const index=Math.floor(position);
 c.save();c.translate(x,y);c.scale(face*scale,scale);
 function cel(i){
  i=a.loop?i%a.frames:Math.min(i,a.frames-1);
  c.drawImage(images[move],i%a.cols*w,Math.floor(i/a.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 }
 const blend=Math.max(0,(position-index-.84)/.16);
 c.globalAlpha*=1-blend;cel(index);
 c.restore();
 if(blend>0){
  c.save();c.translate(x,y);c.scale(face*scale,scale);
  c.globalAlpha*=blend;cel(index+1);c.restore();
 }
}
const impReel=[
 ['idle',120,2,'Giggle'],['hop',96,3,'Hop'],['backflip',60,1,'Backflip'],
 ['hurt',36,1,'Hit reaction'],['idle',60,1,'Recover'],['defeat',84,1,'Defeat']
];
function impReviewPose(frame){
 const length=impReel.reduce((n,s)=>n+s[1],0);
 const face=Math.floor(frame/length)%2?-1:1;
 let f=frame%length;
 for(const [move,duration,loops,label] of impReel){
  if(f<duration){
   const u=f/duration;
   const distance=move==='hop'?u:move==='backflip'?(1+Math.cos(Math.PI*u))/2:0;
   return {move,face,label,time:move==='defeat'?Math.min(1,u*1.45):u*loops,
    smoke:move==='defeat'?Math.max(0,(u-.65)/.35):0,dx:face*(distance-.5)*165};
  }
  f-=duration;
 }
}
function paintImpReview(c,g){
 const {move,face,label,time,smoke,dx}=impReviewPose(g.frame);
 const floor=FLOOR-g.ruins.areaInfo.floor;
 c.save();
 round(c,395,16,330,64,9,'#120f20ed');
 text(c,'SNICKER  &  SNATCH',560,40,17,'#ffdc97','center',true);
 text(c,label,560,64,16,'#fff6eb','center');
 for(const [id,center] of [['snicker',433],['snatch',803]]){
  const x=center+dx;
  c.save();c.globalAlpha*=Math.max(0,1-smoke*4);
  ellipse(c,x,floor,46,7,'#180d2370');
  drawImp(c,id,move,time,x,floor,face);
  c.restore();
  if(smoke)for(let j=0;j<17;j++){
   const r=smoke*(54+j*2),a=j*2.4;
   c.save();c.globalAlpha=(1-smoke)*.86;
   const size=(12+j%4*5)*(1+smoke);
   ellipse(c,x+r*Math.cos(a),floor-48+r*.55*Math.sin(a)-smoke*57,size,size,['#653490','#aa6ad2','#e6bdff'][j%3]);
   c.restore();
  }
 }
 c.restore();
}

// Both members and their projectiles share one elite rank.
const IMP_PAIR={hp:360,decision:40,near:140,flipDelay:120,smokeDelay:360,tell:20,freeze:45,stun:24};
// Only one object can be in transit. Every transfer has an explicit owner.
function impLootName(id){
 return POUCH_NAMES[POUCH_ROWS.indexOf(id)]??(Object.hasOwn(POUCH_COLORS,id)?id[0].toUpperCase()+id.slice(1)+' Gem':id);
}
function impPickItem(q,random){
 const pool=Object.keys(q.items).filter(id=>q.items[id]>0);
 if(q.spareGem&&(!pool.length||random()<.6))return q.spareGem;
 let choice=random()*pool.reduce((sum,id)=>sum+q.items[id],0);
 return pool.find(id=>(choice-=q.items[id])<0)??null;
}
function impEvading(g){
 const m=g.p.move;
 if(!m)return false;
 const age=g.frame-m.start;
 if(isDenko(m))return denkoBolt(age);
 if(isUsugori(m))return usugoriInvincible(age)&&m.brakeAt===undefined;
 if(isKasha(m))return age<KASHA.startup+KASHA.invincible;
 return m.id==='dodge'&&age<(m.form==='earth'?8:25);
}
class ImpLoot{
 constructor(pair){
  this.pair=pair;this.g=pair.g;
  this.held=null;this.drop=null;this.shots=[];
  this.haste=0;this.power=null;this.powerUntil=0;
 }
 get busy(){return Boolean(this.held||this.drop)}
 get full(){
  const q=this.g.p.pouch;
  return !!q.spareGem||Object.values(q.items).some(n=>n>0);
 }
 hold(id){
  this.held=id;this.since=this.g.frame;this.deadline=this.since+600;
 }
 steal(){
  if(this.busy||!this.pair.hp||this.pair.safe())return false;
  const g=this.g,q=g.p.pouch,id=impPickItem(q,this.pair.random);
  if(!id){pouchNotice(g,'Empty pouch!');return false}
  if(q.spareGem===id)q.spareGem=null;
  else q.items[id]--;
  if(g.p.itemUse?.item===id)g.p.itemUse=null;
  this.hold(id);
  pouchNotice(g,'Stolen · '+impLootName(id));return true;
 }
 recover(id,x){
  const g=this.g;
  if(!putInPouch(g.p.pouch,id)){
   g.ruins.pickups.push({x:ruinsLocal(x),id,loose:true});
   pouchNotice(g,'Pouch full · item dropped');return;
  }
  pouchNotice(g,'Recovered · '+impLootName(id));g.sound?.('ruinsGrip');
 }
 pull(){
  const g=this.g,b=this.pair.members[1],id=this.held;
  if(!id||!Object.hasOwn(POUCH_COLORS,id)||g.currentGem()!=='magnetic'||b.hidden||
     !g.p.hp||g.p.down>g.frame||g.p.stagger>g.frame||g.ruins.respawn)return false;
  this.pullTrail={id,at:g.frame,x:b.x,y:b.y+90};
  this.held=null;this.recover(id,g.p.x);return true;
 }
 knock(e,dir){
  if(!this.held||e!==this.pair.members[1])return;
  const to=clamp(e.x+(dir||1)*86,ruinsWorld(38),ruinsWorld(W-38));
  this.drop={id:this.held,from:e.x,x:e.x,height:94,at:this.g.frame,to};
  this.held=null;pouchNotice(this.g,'Loose · '+impLootName(this.drop.id));
 }
 loose(){
  const d=this.drop,g=this.g,a=this.pair.members[0],age=g.frame-d.at;
  const u=Math.min(1,age/24);
  d.x=d.from+u*(d.to-d.from);
  d.height=20+74*(1-u)+210*u*(1-u)+(age>24&&age<38?23*Math.sin((age-24)*Math.PI/14):0);
  if(age<12)return;
  if(Math.abs(g.p.x-d.x)<44&&Math.abs(g.p.y-this.pair.floor)<80&&putInPouch(g.p.pouch,d.id)){
   this.drop=null;pouchNotice(g,'Recovered · '+impLootName(d.id));return;
  }
  if(age>=24&&this.pair.ready(a)){
   if(Math.abs(a.x-d.x)<=52){
    this.drop=null;this.hold(d.id);
    pouchNotice(g,'Snicker reclaimed it!');
   }else if(age%8===0){
    a.face=Math.sign(d.x-a.x);this.pair.state(a,'hop',28,a.x+a.face*Math.min(146,Math.abs(d.x-a.x)));
   }
  }
 }
 end(fled=false){
  const q=this.pair,g=this.g,id=this.held??this.drop?.id;
  this.held=null;this.drop=null;this.shots=[];this.power=null;
  if(!id)return;
  if(fled){
   g.p.pouch.returnAtRest=id;
   q.leaveSpringFirst=Math.abs(ruinsLocal(g.p.x)-560)<190;
   pouchNotice(g,g.ruins.areaInfo.group===1?'Escaped · rest at the spring':'Escaped · recover at the next checkpoint');
  }else{
   this.shower={id,x:q.members[1].x,at:g.frame};
   this.recover(id,q.members[1].x);
  }
 }
 resolve(){
  const q=this.pair,g=this.g,f=g.frame,id=this.held;
  if(!id||f<this.deadline)return;
  const roll=Math.floor(q.random()*3);
  if(roll===2){this.deadline=f+600;this.since=f;return}
  if(!roll){
   this.end(true);q.fled=true;q.hp=0;q.defeatAt=f;q.bombs=[];q.pin=null;
   for(const e of q.members){e.hidden=false;q.state(e,'defeat',54)}
   return;
  }
  this.held=null;this.eaten={id,at:f};pouchNotice(g,'Consumed · '+impLootName(id));
  if(id==='redBerries')q.hp=Math.min(q.max,q.hp+.3*q.max);
  else if(id==='blueberries')this.haste=f+360;
  else if(id==='serum'){
   for(const e of q.members){
    e.stagger=e.shock=e.frozenUntil=e.down=e.parriedUntil=e.slow=e.thawUntil=0;
    e.frozenBy=e.statusBurn=e.fireBurn=e.hyokaFrost=null;e.frozenDrop=false;
   }
  }else if(Object.hasOwn(POUCH_COLORS,id)){
   this.power=id;this.powerUntil=f+360;this.nextShot=f+26;this.volley=0;
  }
  for(const e of q.members)if(!this.pair.locked(e)&&!q.ball)q.state(e,'eat',26);
 }
 fire(e){
  const g=this.g,x=e.x,y=e.y+e.height*.64;
  const angle=Math.atan2(g.p.y+68-y,g.p.x-x);
  this.shots.push({x,y,vx:12*Math.cos(angle),vy:12*Math.sin(angle),id:this.power,e,at:g.frame});
 }
 tick(){
  const g=this.g,q=this.pair,f=g.frame;
  if(this.drop)this.loose();
  this.resolve();
  if(!q.hp)return;
  if(f>=this.powerUntil)this.power=null;
  if(this.power&&f>=this.nextShot&&!q.safe()){
   const e=q.members[this.volley%2];
   if(!q.locked(e)&&e.action!=='drop'&&e.action!=='ball'){
    this.fire(e);this.volley++;this.nextShot=f+32;
   }
  }
  this.shots=this.shots.filter(s=>{
   s.x+=s.vx;s.y+=s.vy;
   if(f-s.at>100||ruinsLocal(s.x)<0||ruinsLocal(s.x)>W)return false;
   if(Math.abs(s.x-g.p.x)>29||s.y<g.p.y||s.y>g.p.y+144)return true;
   if(g.currentGem()!==s.id&&!q.safe()){
    g.applyDamage('hero',g.p.max*.05,70,Math.sign(s.vx),'Stolen Gem Shot',0,s.id,0,{owner:s.e,projectile:true});
   }
   return false;
  });
 }
}

const IMP_ATTACKS={
 ball:{name:'Imp Ball',damage:.15,force:175},
 bounce:{name:'Ricochet',damage:.05,force:85},
 return:{name:'Batted back!'},
 prank:{name:'Surprise Kick'},
 kick:{name:'Shin Kick and Snatch',who:['snicker'],tell:16,active:5,recovery:22,damage:.02,force:0},
 steal:{name:'Leaping Snatch',who:['snatch'],tell:24,active:5,recovery:16,damage:0,force:0},
 dart:{name:'Snatch',who:['snatch'],tell:10,active:4,recovery:12,damage:0,force:0},
 slap:{name:'Leaping Slap',who:['snicker','snatch'],tell:12,active:4,recovery:7,damage:.02,force:14,reach:89,height:152},
 toe:{name:'Toe Stomp',who:['snatch'],tell:10,active:4,recovery:16,damage:.02,force:0,reach:77,height:25},
 slide:{name:'Run and Slide',who:['snicker'],tell:18,active:20,recovery:21,damage:.05,force:540,reach:87,height:55},
 drop:{name:'Double Foot Stomp',who:['snicker'],tell:40,active:4,recovery:26,damage:.07,force:50},
 shot:{name:'Magic Shot',who:['snicker'],tell:14,active:4,recovery:20,damage:.05,force:85},
 frenzy:{name:'Bomb Frenzy',who:['snicker'],tell:20,recovery:24,damage:.05,force:85}
};
class ImpPair{
 constructor(g,floor,random=Math.random){
  this.g=g;this.floor=floor;this.random=random;
  this.loot=new ImpLoot(this);
  this.ballReady=0;this.bombs=[];this.grace=0;this.history=[];this.backOff=0;
  this.hp=this.max=IMP_PAIR.hp;this.next=g.frame;this.turn=0;this.defeatAt=null;
  this.members=['snicker','snatch'].map((id,i)=>{
   const e={...freshActor(ruinsWorld(i?845:475),this.hp,-1),kind:id,imp:this,[id]:true,
    height:i?98:131,reel:0,meleeBody:i?34:27,y:floor,floorY:floor,action:'idle',since:g.frame,
    flipReady:0,smokeReady:0,shock:0,noticeUntil:0,hidden:false};
   // Every generic HP reader sees the pair meter, including the targeting and shot systems.
   Object.defineProperty(e,'hp',{enumerable:true,get:()=>this.hp,set:value=>{
    this.hp=clamp(value,0,this.max);
    if(!this.hp&&this.defeatAt===null)this.defeatAt=g.frame;
   }});
   return e;
  });
 }
 get actors(){
  if(!this.hp)return [];
  const targets=this.members.filter(e=>!e.hidden&&e.y-this.floor<490);
  if(this.decoy)targets.push(this.decoy);
  return targets;
 }
 special(id){
  const {frame:f,p}=this.g,[a,b]=this.members;
  if(this.safe()||this.ball||this.rescue||this.history.slice(-2).join(',')===id+','+id)return false;
  const e=id==='dead'?a:b;
  if(!this.ready(e))return false;
  e.face=Math.sign(p.x-e.x)||e.face;
  if(id==='ball'){
   if(!this.ready(a)||f<this.ballReady)return false;
   a.face=Math.sign(p.x-a.x)||1;b.face=a.face;
   this.ballReady=f+720;
   this.ball={at:f,phase:'charge',bounces:0};
   this.state(a,'charge',40);this.state(b,'squeeze',40,a.x+a.face*63);
  }else if(id==='decoy'){
   if(b.smokeReady>f||this.decoy||this.loot.busy)return false;
   b.smokeReady=f+IMP_PAIR.smokeDelay;this.state(b,'smoke',20);b.feint=true;
  }else if(id==='dead')this.state(a,'dead',180);
  else if(id==='fake'&&!this.trap)this.state(b,'fake',36);
  else return false;
  this.history=[...this.history.slice(-1),id];
  if(id==='ball')this.caption={id,until:f+40};
  return true;
 }
 finishBall(dizzy){
  const [a,b]=this.members;
  this.ball=null;
  if(a.action==='charge')this.state(a,'idle');
  if(b.action==='ball'||b.action==='squeeze'){
   this.state(b,dizzy?'dizzy':'idle',dizzy);
   b.dizzyUntil=this.g.frame+dizzy;
  }
 }
 bat(){
  const s=this.ball,[,b]=this.members,p=this.g.p;
  if(!s||s.phase!=='flight'||s.checked)return false;
  const gap=(p.x-b.x)*Math.sign(s.vx)-48;
  if(gap<0||gap>8*Math.abs(s.vx)||Math.abs(p.y+79-b.y-41)>105)return false;
  s.phase='return';s.at=this.g.frame;
  this.caption={id:'return',until:s.at+42};
  return true;
 }
 tickBall(){
  const s=this.ball,[a,b]=this.members,{frame:f,p}=this.g;
  const age=f-s.at;
  if(s.phase==='charge'){
   if(this.safe()||a.action!=='charge'||b.action!=='squeeze'||this.locked(a)||this.locked(b))return this.finishBall(0);
   b.x=b.from+(b.to-b.from)*Math.min(1,age/13);
   b.y=this.floor+Math.min(1,age/13)*42*Math.sin(Math.min(1,age/13)*Math.PI)+age*1.45;
   if(age<40)return;
   this.state(a,'idle');this.state(b,'ball');b.y=this.floor+38;
   s.phase='flight';s.vx=18*(Math.sign(p.x-b.x)||a.face);s.at=f;return;
  }
  if(s.phase==='return'){
   const dx=a.x-b.x;
   if(Math.abs(dx)<=25){
    this.finishBall(60);this.hit(a,this.max*.15,'normal',Math.sign(dx),null);return;
   }
   b.x+=Math.sign(dx)*25;return;
  }
  b.x+=s.vx;
  if(ruinsLocal(b.x)<=42||ruinsLocal(b.x)>=W-42){
   b.x=clamp(b.x,ruinsWorld(42),ruinsWorld(W-42));
   if(s.bounces===3)return this.finishBall(40);
   s.bounces++;s.vx*=-1;s.checked=false;s.wall=f;
  }
  b.y=this.floor+38+(s.bounces?30*Math.sin((f-s.wall)*Math.PI/28):0);
  if(!s.checked&&Math.abs(p.x-b.x)<=48){
   s.checked=true;
   if(!this.safe()&&p.y<b.y+78&&!impEvading(this.g)&&this.hurtHero(b,s.bounces?'bounce':'ball',b.x-s.vx)){
    if(!s.bounces){
     this.finishBall(0);this.state(b,'taunt',40);
    }
   }
  }
 }
 help(){
  const f=this.g.frame,v=this.members.find(e=>e.frozenUntil>f||e.shock>f||e.down>f||e.stagger>f);
  if(this.safe()||!v||this.rescue||this.ball||v.hidden)return false;
  const h=this.members.find(e=>e!==v);
  if(!this.ready(h))return false;
  const away=Math.sign(v.x-this.g.p.x)||1;
  this.rescue={h,v,away,at:f};
  this.state(h,'hop',12,v.x+away*83);
  return true;
 }
 tickRescue(){
  const r=this.rescue,{h,v,away}=r,{frame:f,p}=this.g;
  const age=f-r.at;
  if(this.safe()||age<=12&&!this.locked(v)||this.locked(h)||h.action!==(age<=12?'hop':'drag')||v.hurtAt>r.at||v.hidden||v.manipulated||age>=36){
   if(h.action==='drag'||h.action==='hop')this.state(h,'idle');
   this.rescue=null;return;
  }
  if(age<12)return;
  if(age===12){
   if(Math.abs(v.x-p.x)<115){
    this.rescue=null;h.x=clamp(v.x+away*60,ruinsWorld(48),ruinsWorld(W-48));this.state(h,'idle');
    if(this.attack(h,'slap'))h.attack.rescue=true;
    return;
   }
   r.x=v.x;this.state(h,'drag',24);h.face=-away;
  }
  v.x=clamp(r.x+away*7*(age-12),ruinsWorld(away<0?140:55),ruinsWorld(W-(away>0?140:55)));
  h.x=v.x+away*82;
 }
 pop(){
  this.puff={x:this.decoy.x,at:this.g.frame};this.decoy=null;return true;
 }
 tickTricks(){
  const g=this.g,{frame:f,p}=g,[a,b]=this.members;
  if(this.decoy&&f-this.decoy.at>=150)this.pop();
  if(this.trap){
   const d=this.trap;
   if(f-d.at>480)this.trap=null;
   else if(!this.safe()&&Math.abs(p.x-d.x)<39&&p.y-this.floor<53&&!impEvading(g)){
    this.bombs.push({from:d.x,to:d.x,x:d.x,height:12,at:f-1,land:f,boom:f,id:'shot',e:a});
    this.trap=null;
   }
  }
  if(b.action==='fake'&&f-b.since===18)this.trap={at:f,x:clamp(b.x+b.face*74,ruinsWorld(45),ruinsWorld(W-45))};
  if(a.action==='dead'&&f-a.since>=24&&Math.abs(p.x-a.x)<132&&!this.safe()){
   this.state(a,'idle');
   if(this.attack(a,'kick',1)){
    a.attack.prank=true;this.caption={id:'prank',until:f+40};
   }
  }
 }

 state(e,action,duration=0,to=e.x){
  if(action!=='gone'&&action!=='smoke')e.feint=false;
  e.attack=null;e.since=this.g.frame;e.action=action;e.duration=duration;
  e.from=e.x;e.to=clamp(to,ruinsWorld(85),ruinsWorld(W-85));
  e.y=this.floor;e.vy=0;e.recoil=0;
 }
 freeze(e,frames,source){
  if(e===this.decoy||e.action==="ball")return false;
  if(!this.hp||e.hidden||e.kind==='decoy'||frames<=0)return false;
  const f=this.g.frame;
  e.frozenUntil=Math.max(e.frozenUntil,f+Math.min(IMP_PAIR.freeze,frames));
  e.frozenBy=source;e.lastIceFreeze=f;
  this.state(e,'idle');return true;
 }
 hit(e,raw,element,dir,source,force=0,launch=0){
  if(!this.hp||e.hidden||e.kind==='decoy'&&e!==this.decoy||!(raw>0))return false;
  const g=this.g,f=g.frame;
  if(e===this.decoy)return this.pop();
  if(e.action==='ball')return this.bat();
  if(this.ball?.phase==='charge')this.finishBall(0);
  if(e.action==='dead')this.yelp=f;
  const type=element==='normal'&&source?.form==='magnetic'?'magnetic':element;
  const resist=Boolean(type&&type!=='normal'&&type!=='physical');
  const damage=raw*(resist?.5:1);
  if(!g.options.trollHP)e.hp=Math.max(0,Math.round((this.hp-damage)*100)/100);
  e.hurtAt=f;e.noticeUntil=f+35;e.resisted=resist;e.face=-dir||e.face;
  g.fx('number',e.x,e.y+e.height,{amount:damage,which:'enemy',life:24});
  if(!this.hp){
   this.ball=this.rescue=this.decoy=this.trap=null;this.loot.end();
   this.bombs=[];this.pin=null;
   for(const [i,m] of this.members.entries()){
    m.hidden=false;m.frozenUntil=m.shock=m.stagger=0;
    this.state(m,'defeat',54);m.face=Math.sign(this.members[1-i].x-m.x)||1;
   }
   return true;
  }
  if(e.action==='taunt'||force>=350||launch>95||raw>=20||source?.heavy||source?.id==='charge')this.loot.knock(e,dir);
  this.state(e,'hurt',14);
  if(launch>95){e.downStart=f;e.down=f+36}
  if(type==='ice')this.freeze(e,IMP_PAIR.freeze,source);
  if(['storm','wind','lightning'].includes(type))e.shock=f+IMP_PAIR.stun;
  return true;
 }
 locked(e){
  const f=this.g.frame;
  return e.hidden||e.dizzyUntil>f||e.frozenUntil>f||e.shock>f||e.stagger>f||e.down>f||e.manipulated||e.tornadoCarry||e.tatsumakiCarry;
 }
 safe(){
  const {p,frame:f,ruins:r}=this.g;
  return !p.hp||r.respawn||r.protected>f||p.down>f||this.grace>f;
 }
 ready(e){return this.hp>0&&!this.locked(e)&&e.action==='idle'}
 attack(e,id,relay=0){
  const g=this.g,p=g.p,k=IMP_ATTACKS[id];
  if(!k?.who||!this.ready(e)||this.safe()||!k.who.includes(e.kind))return false;
  if(!relay&&['kick','steal','dart'].includes(id)&&this.loot.busy)return false;
  if(id==='kick'&&!relay&&(!this.ready(this.members[1])||Math.abs(this.members[1].x-p.x)>360))return false;
  if(!relay&&this.history.length===2&&this.history.every(m=>m===id))return false;
  if(!relay){this.history.push(id);this.history=this.history.slice(-2)}
  const count=id==='frenzy'?6+Math.floor(this.random()*3):1;
  const active=id==='frenzy'?(count-1)*14+1:k.active;
  const distance=Math.abs(e.x-p.x);
  e.face=Math.sign(p.x-e.x)||e.face;
  const travel=['kick','steal','dart'].includes(id)?Math.min(id==='kick'?112:id==='dart'?310:210,Math.max(0,distance-57)):id==='slap'?Math.min(138,Math.max(0,distance-62)):
   id==='toe'?Math.min(75,Math.max(0,distance-56)):id==='slide'?390:0;
  const fast=this.hasted&&id!=='drop';
  const tell=fast?Math.ceil(k.tell*.75):k.tell;
  this.state(e,id,tell+active+(fast?Math.ceil(k.recovery*.75):k.recovery),e.x+e.face*travel);
  e.attack={id,tell,active,relay,count,aim:p.x,unblockable:['toe','drop','steal'].includes(id)};
  if(e.attack.unblockable)warnGuard(g,e,e.attack);
  if(id!=='dart'&&(this.members[0].action!=='frenzy'||id==='frenzy'))this.caption={id,until:g.frame+Math.max(48,e.duration)};
  this.next=g.frame+this.interval;
  return true;
 }
 hurtHero(e,id,origin=e.x){
  const g=this.g,p=g.p,f=g.frame,k=IMP_ATTACKS[id],bomb=id==='shot'||id==='frenzy';
  if(!this.hp||!p.hp||g.ruins.respawn||g.ruins.protected>f||!bomb&&this.safe())return false;
  const dir=Math.sign(p.x-origin)||e.face;
  const before=p.hp,previous=p.hurtAt;
  const source=bomb?{owner:e,projectile:true}:e;
  g.applyDamage('hero',p.max*k.damage,k.force,dir,k.name,id==='slide'?164:0,'normal',0,source);
  // A dodge can return true in resolveHit. Only an unblocked impact applies a reaction.
  if(p.guardState?.blockAt===f||!(p.hp<before||p.hurtAt===f&&previous!==f))return false;
  if(id==='slap')p.face=-p.face;
  if(e.attack?.id===id)e.attack.hit=true;
  if(bomb&&this.ready(e))this.state(e,'taunt',40);
  if(id==='toe'){
   this.pin={x:p.x,until:f+40};
   p.stagger=Math.max(p.stagger,f+40);p.recoil=0;
  }
  if(id==='drop'){
   this.dazed=f+30;p.stagger=Math.max(p.stagger,this.dazed);
  }
  if(p.down>f){this.pin=null;this.grace=Math.max(this.grace,p.down+30)}
  return true;
 }
 toss(e,id,index){
  const g=this.g,spread=id==='shot'?0:[0,-94,94,-44,44,-138,138,0][index];
  const x=e.x+e.face*54;
  this.bombs.push({e,id,x,from:x,to:clamp(g.p.x+spread,ruinsWorld(24),ruinsWorld(W-24)),
   at:g.frame,land:g.frame+26,boom:g.frame+56,height:102});
 }
 tickBombs(){
  const {frame:f,p}=this.g;
  for(const b of this.bombs){
   const u=clamp((f-b.at)/(b.land-b.at),0,1);
   b.x=b.from+(b.to-b.from)*u;
   b.height=12+90*(1-u)+410*u*(1-u);
   if(f===b.boom&&Math.hypot(p.x-b.x,Math.max(0,p.y-this.floor))<=90)this.hurtHero(b.e,b.id,b.x);
  }
  this.bombs=this.bombs.filter(b=>f-b.boom<16);
 }
 get hasted(){return this.loot.haste>this.g.frame}
 get interval(){return this.hasted?30:IMP_PAIR.decision}
 theftStrike(e,partner,age,t){
  const g=this.g,p=g.p,a=e.attack,kick=a.id==='kick',dart=a.id==='dart';
  const u=clamp(age/a.tell,0,1);
  e.x=e.from+(e.to-e.from)*(dart?u:u*u);
  if(a.id==='steal')e.y=this.floor+38*Math.sin(Math.PI*clamp((t+6)/16,0,1));
  if(t===0){
   const gap=(p.x-e.x)*e.face;
   const contact=gap>=-10&&gap<=(kick?86:94)&&p.y-this.floor<(kick?32:61)&&!impEvading(g)&&!reinaTransforming(g);
   if(kick){
    if(a.prank){
     if(contact)this.hurtHero(e,'kick');
    }else if(contact&&this.ready(partner)&&this.hurtHero(e,'kick')){
     this.shinAt=g.frame;
     p.stagger=Math.max(p.stagger,g.frame+24);
     this.attack(partner,'dart',1);
    }
   }else{
    const permitted=contact&&(!dart||g.frame-this.shinAt<=16);
    a.missed=!permitted;
    if(permitted){a.caught=true;this.loot.steal()}
   }
  }
  if(age>=e.duration)this.state(e,a.caught||a.hit?'taunt':'idle',40);
 }
 strike(e,partner,age){
  const {frame:f,p}=this.g,a=e.attack,k=IMP_ATTACKS[a.id],t=age-a.tell;
  if((this.safe()&&!a.tried)||this.locked(e)){this.state(e,'idle');return}
  if(['kick','steal','dart'].includes(a.id))return this.theftStrike(e,partner,age,t);
  const dy=p.y-this.floor;
  if(a.id==='shot'||a.id==='frenzy'){
   if(t>=0&&t<a.active&&t%14===0)this.toss(e,a.id,t/14);
   if(a.id==='frenzy'&&t>=0&&t<a.active&&t%32===0&&this.ready(partner)){
    if(Math.abs(partner.x-p.x)<=190)this.attack(partner,Math.abs(partner.x-p.x)<=125&&t%64===0?'toe':'slap');
    else this.approach(partner);
   }
  }else if(a.id==='drop'){
   // The shadow stays at the committed point even when Reina moves.
   if(age<9)e.y=this.floor+560*(age/9)**2;
   else if(t<0){
    e.x=a.aim;e.y=this.floor+144+416*Math.min(1,-t/10);
   }else{
    if(!t){
     a.hit=Math.abs(e.x-p.x)<=54&&dy<220&&this.hurtHero(e,'drop');
     a.bounce=e.x<ruinsWorld(560)?1:-1;
    }
    const u=clamp(t/22,0,1);
    e.x=clamp(a.aim+a.bounce*142*u,ruinsWorld(48),ruinsWorld(W-48));
    e.y=this.floor+144*(1-u)+340*u*(1-u);
   }
  }else{
   const slide=a.id==='slide';
   const u=slide?clamp((t+1)/a.active,0,1):clamp(age/a.tell,0,1);
   e.x=e.from+(e.to-e.from)*u;
   if(a.id==='slap')e.y=this.floor+26*Math.sin(Math.PI*clamp((age-6)/16,0,1));
   const gap=(p.x-e.x)*e.face;
   if(t>=0&&t<a.active&&!a.tried&&gap>=-12&&gap<=k.reach&&dy<k.height){
    a.tried=true;
    const landed=this.hurtHero(e,a.id);
    if(slide){e.from=e.to=e.x}
    if(landed&&a.rescue)p.recoil=e.face*420;
    if(landed&&!a.rescue&&this.ready(partner)&&!this.safe()){
     const d=partner.x-p.x;
     if(a.id==='toe'&&Math.abs(d)<400)this.attack(partner,'slide');
     if(a.id==='slap'&&a.relay<3&&d*e.face>0&&Math.abs(d)<195)a.linked=this.attack(partner,'slap',a.relay+1);
    }
   }
  }
  if(age>=e.duration){
   if(a.id==='slap'&&a.relay===3)this.backOff=f+64;
   const celebrate=a.hit&&!a.linked;
   this.state(e,celebrate?'taunt':'idle',celebrate?40:0);
  }
 }
 approach(e){
  const delta=this.g.p.x-e.x;
  e.face=Math.sign(delta)||e.face;
  this.state(e,'hop',this.hasted?23:32,e.x+e.face*Math.min(137,Math.max(0,Math.abs(delta)-94)));
 }
 tryBall(){
  return this.hp<this.max*.33&&this.g.frame>=this.ballReady&&this.random()<.5&&this.special('ball');
 }
 decide(){
  const {frame:f,p}=this.g;
  if(this.ball||this.rescue||this.safe()||this.members.some(e=>e.attack&&e.action!=='shot'))return;
  const [snicker,snatch]=this.members;
  if(this.backOff>f){
   for(const e of this.members)if(this.ready(e))this.state(e,'hop',this.hasted?23:32,e.x-e.face*146);
   return;
  }
  const free=this.members.filter(e=>!this.locked(e)&&e.action==='idle')
    .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
  const attemptTheft=()=>{
   if(!this.loot.full||this.loot.busy||!this.ready(snatch))return false;
   const r=this.random(),red=Math.abs(p.x-snicker.x),purple=Math.abs(p.x-snatch.x);
   if(r<.35&&this.ready(snicker)&&red<=190&&purple<=360)return this.attack(snicker,'kick');
   if(r>=.35&&r<.6&&purple<294)return this.attack(snatch,'steal');
   return false;
  };
  const near=free.find(e=>Math.abs(e.x-p.x)<=IMP_PAIR.near);
  if(near){
   const e=near,away=Math.sign(e.x-p.x)||-e.face;
   const space=away>0?ruinsWorld(W-85)-e.x:e.x-ruinsWorld(85);
   if(e.kind==='snatch'&&f>=e.smokeReady&&(space<110||f<e.flipReady||this.random()<.45)){
    e.smokeReady=f+IMP_PAIR.smokeDelay;this.state(e,'smoke',IMP_PAIR.tell);return;
   }
   if(f>=e.flipReady){
    // With no landing room behind it, vault over Reina instead of stalling at a wall.
    const cornered=space<100;
    e.face=cornered?away:-away;e.flipReady=f+IMP_PAIR.flipDelay;
    this.state(e,'backflip',32,cornered?p.x-away*160:e.x+away*205);
   }else if(this.help()||this.tryBall()||attemptTheft())return;
   else if(e===snatch&&this.random()<.5)this.attack(e,'toe');
   else this.attack(e,'slap');
   return;
  }
  if(!free.length||this.help()||this.tryBall()||attemptTheft())return;
  if(this.ready(snicker)){
   const gap=Math.abs(p.x-snicker.x),roll=this.random();
   if(gap>140&&gap<=445){
    const id=roll<.2?'frenzy':roll<.5?'shot':roll<.7?'slide':null;
    if(id&&this.attack(snicker,id))return;
   }
   if(this.random()<.15&&this.attack(snicker,'drop'))return;
  }
  const trick=this.random();
  if(trick<.2&&this.special(['dead','fake','decoy'][Math.floor(trick*15)]))return;
  if(trick>=.2&&trick<.29){this.state(free[0],'taunt',40);return}
  const candidate=this.loot.full&&!this.loot.busy&&this.ready(snatch)&&Math.abs(snatch.x-p.x)>294?snatch:null;
  const e=candidate??free[this.turn++%free.length];
  if(Math.abs(p.x-e.x)>IMP_PAIR.near)this.approach(e);
 }
 advance(e,partner){
  const {frame:f,p}=this.g;
  if(['charge','squeeze','ball'].includes(e.action)||this.rescue?.v===e&&this.rescue.h.action==='drag')return;
  if(e.attack)return this.strike(e,partner,f-e.since);
  if(e.action==='gone'){
   if(f-e.since<7)return;
   const choices=Array.from({length:10},(_,i)=>ruinsWorld(100+100*i))
    .filter(x=>Math.abs(x-p.x)>115&&Math.abs(x-partner.x)>110&&Math.abs(x-e.x)>135);
   e.x=choices[Math.floor(this.random()*choices.length)]??ruinsWorld(560);
   const sneak=e.feint;
   if(sneak)e.x=clamp(p.x-p.face*180,ruinsWorld(75),ruinsWorld(W-75));
   e.hidden=false;e.appeared=f;this.state(e,'idle');
   if(sneak&&this.attack(e,'steal'))return;
  }
  if(e.dizzyUntil>f&&e.action==='dizzy')return;
  if(this.locked(e)){
   if(!e.manipulated&&!e.tornadoCarry&&!e.tatsumakiCarry&&e.action!=='idle'&&e.action!=='hurt')this.state(e,'idle');
   return;
  }
  const age=f-e.since;
  if(e.action==='idle'){e.y=this.floor;e.face=Math.sign(p.x-e.x)||e.face;return;}
  if(e.action==='smoke'&&age>=IMP_PAIR.tell){
   if(e.feint)this.decoy={...freshActor(e.x,1,e.face),kind:'decoy',imp:this,at:f,y:this.floor,floorY:this.floor,meleeBody:34,height:98};
   e.hidden=true;this.state(e,'gone',7);return;
  }
  if(e.action==='hop'||e.action==='backflip'){
   const u=clamp(age/e.duration,0,1);
   e.x=e.from+(e.to-e.from)*(.5-.5*Math.cos(Math.PI*u));
   // Lift is baked into the cells. Only the hurtbox follows this arc.
   e.y=this.floor+(e.action==='hop'?(e.kind==='snicker'?34:26):74)*Math.sin(Math.PI*u)**2;
  }
  if(age>=e.duration)this.state(e,'idle');
 }
 tick(){
  if(!this.hp)return;
  const g=this.g;
  if(g.p.down>g.frame)this.grace=Math.max(this.grace,g.p.down+30);
  if(this.pin&&(this.pin.until<=g.frame||g.p.down>g.frame))this.pin=null;
  if(this.pin){g.p.x=this.pin.x;g.p.recoil=0}
  this.loot.tick();if(!this.hp)return;
  this.tickTricks();this.tickBombs();
  if(this.ball)this.tickBall();
  if(!this.hp)return;
  if(this.rescue)this.tickRescue();
  for(const [i,e] of this.members.entries())this.advance(e,this.members[1-i]);
  const [a,b]=this.members;
  if(!this.ball&&!this.rescue&&!a.attack&&!b.attack&&!a.hidden&&!b.hidden&&Math.abs(a.y-b.y)<42&&Math.abs(a.x-b.x)<82){
   const dir=Math.sign(b.x-a.x)||1;
   const left=dir===1?a:b,right=left===a?b:a;
   if(!this.locked(right))right.x=Math.min(ruinsWorld(W-50),left.x+82);
   if(right.x-left.x<82&&!this.locked(left))left.x=Math.max(ruinsWorld(50),right.x-82);
  }
  for(const e of this.actors){
   if(e===this.decoy||e.action==='ball'||e.action==='squeeze'||e.action==='slide'||e.manipulated||e.tornadoCarry||e.tatsumakiCarry||e.y-this.floor>40||Math.abs(g.p.y-this.floor)>94)continue;
   const gap=e.x-g.p.x,body=e.meleeBody+24;
   if(Math.abs(gap)<body){
    const dir=Math.sign(gap)||-e.face;
    const x=g.p.x+body*dir;
    e.x=clamp(x,ruinsWorld(42),ruinsWorld(W-42));
    if(x!==e.x)g.p.x=e.x-body*dir;
   }
  }
  if(g.frame>=this.next){this.next=g.frame+this.interval;this.decide()}
 }
}
function impPuff(c,x,y,t){
 for(let j=0;j<14;j++){
  const r=t*(42+j*2),a=j*2.4,size=(10+j%4*4)*(1+t);
  c.save();c.globalAlpha*=.85*(1-t);
  ellipse(c,x+r*Math.cos(a),y-43+r*.55*Math.sin(a)-t*45,size,size,['#653490','#aa6ad2','#e6bdff'][j%3]);
  c.restore();
 }
}
function impAttackTime(e,age){
 const a=e.attack,k=IMP_ATTACKS[a.id],m=impArt[e.kind].manifest.moves[a.id];
 const segment=([first,last],u)=>(first+Math.min(.999,u)*(last-first+1))/m.frames;
 if(age<a.tell)return segment(m.tell,age/a.tell);
 const t=age-a.tell;
 if(t>=a.active)return segment(m.recover,(t-a.active)/(e.duration-a.tell-a.active));
 if(a.id==='frenzy'){
  const cycle=t%14;
  return cycle<6?segment(m.active,cycle/6):segment(m.recover,(cycle-6)/8);
 }
 return segment(m.active,t/a.active);
}
function paintImpBombs(c,pair,y){
 const f=pair.g.frame;
 for(const b of pair.bombs){
  const x=ruinsLocal(b.x),t=f-b.boom;
  c.save();
  if(t<0){
   const fuse=f>=b.land,blink=fuse&&Math.floor(t/(t<-10?5:2))%2===0;
   if(fuse){
    ellipse(c,x,y,90,10,'#ff4a275d');
    c.strokeStyle='#ffb269';c.lineWidth=2;c.beginPath();c.ellipse(x,y,90,10,0,0,Math.PI*2);c.stroke();
   }
   c.translate(x,y-b.height);c.shadowColor=blink?'#ff592e':'#ca68ff';c.shadowBlur=16;
   const gradient=c.createRadialGradient(-4,-6,1,0,0,15);
   gradient.addColorStop(0,'#fff4e6');gradient.addColorStop(.4,blink?'#ff7544':'#ad58f5');gradient.addColorStop(1,'#2a0e48');
   ellipse(c,0,0,14,14,gradient);
   stroke(c,0,-13,5,-21,'#ffe08f',3);
   text(c,'✦',5,-14,17+5*Math.sin(f),'#fffab2','center',true);
  }else{
   const u=t/16;
   c.globalAlpha=1-u;
   c.translate(x,y-10);
   const gradient=c.createRadialGradient(0,0,0,0,0,90);
   gradient.addColorStop(0,'#fffde6');gradient.addColorStop(.45,'#ffb654');
   gradient.addColorStop(.83,'#da56ffab');gradient.addColorStop(1,'#6c0e9f00');
   ellipse(c,0,0,90,90,gradient);
   for(let i=0;i<15;i++){
    const a=i*2.4,r=23+u*(55+i%4*12);
    ellipse(c,Math.cos(a)*r,-Math.abs(Math.sin(a))*r,5,5,i%2?'#ffefad':'#ea9bff');
   }
  }
  c.restore();
 }
}
function impItemIcon(c,id,x,y,scale=.68){
 c.save();c.translate(x,y);c.scale(scale,scale);
 paintPouchDrop(c,0,0,id,true);c.restore();
}
function paintImpLoot(c,g,q,y){
 const l=q.loot,f=g.frame,b=q.members[1],x=ruinsLocal(b.x);
 if(l.held&&!b.hidden){
  // The derivative rises throughout each ten-second interval. No visible clock.
  const elapsed=f-l.since,phase=elapsed*(.057+.00018*elapsed);
  const u=Math.abs(Math.sin(phase));
  const high=FLOOR-b.y-53-74*u;
  impItemIcon(c,l.held,x+b.face*(43+u*9),high);
 }
 if(l.drop)impItemIcon(c,l.drop.id,ruinsLocal(l.drop.x),y-l.drop.height,.84);
 if(l.pullTrail&&f-l.pullTrail.at<18){
  const u=(f-l.pullTrail.at)/18,from=ruinsLocal(l.pullTrail.x),to=ruinsLocal(g.p.x);
  const h=FLOOR-g.p.y-73;
  stroke(c,from,y-90,to,h,'#ecbaffaa',3);
  impItemIcon(c,l.pullTrail.id,from+(to-from)*u,y-90+(h-y+90)*u-50*Math.sin(Math.PI*u));
 }
 if(l.eaten&&f-l.eaten.at<16){
  const age=f-l.eaten.at;
  impItemIcon(c,l.eaten.id,x+b.face*(50-age*2.4),y-56-age*1.5,.75*(1-age/16));
 }
 if(l.shower&&f-l.shower.at<48){
  const u=(f-l.shower.at)/48,dx=ruinsLocal(l.shower.x);
  impItemIcon(c,l.shower.id,dx,y-70-90*Math.sin(u*Math.PI),.88);
  for(let i=0;i<9;i++)text(c,'✦',dx+u*113*Math.cos(i*2.4),y-30-(52+i*9)*Math.sin(u*Math.PI),15,'#ffe184','center',true);
 }
 for(const s of l.shots){
  const hue=POUCH_COLORS[s.id];
  c.save();c.translate(ruinsLocal(s.x),FLOOR-s.y);c.rotate(Math.atan2(-s.vy,s.vx));
  c.shadowBlur=13;c.shadowColor=hue;
  stroke(c,-38,0,0,0,hue+'aa',5);
  if(s.id==='fire'){
   ellipse(c,0,0,15,11,'#ff551f');ellipse(c,3,0,9,7,'#ffed81');
  }else if(s.id==='storm'){
   poly(c,[[-30,-6],[-3,-4],[-7,1],[16,1],[-16,11],[-10,4]],'#ffffc6',2,'#ffec32');
  }else if(s.id==='earth'){
   c.rotate((f-s.at)*.2);poly(c,[[-14,-3],[-5,-14],[10,-10],[14,6],[0,13],[-13,7],[-14,-3]],hue,2,'#855032');
   stroke(c,-5,-11,2,3,'#cd905f',3);
  }else{
   poly(c,[[-10,-9],[21,0],[-11,8],[-4,0],[-10,-9]],'white',1.5,hue);
   if(s.id==='magnetic')stroke(c,-14,7,11,-6,'#ff92eb',3);
  }
  c.restore();
 }
}
// The renderer and the roster coverage sweep use the same pose selector.
function impPose(g,e){
 const f=g.frame,age=f-e.since;
 if(!e.hp)return {name:'defeat',time:age/34};
 if(e.action==='ball'||e.action==='squeeze'&&age>=28)return {name:'ball',time:age/16};
 if(e.frozenUntil>f){
  const left=e.frozenUntil-f;
  return left<=9?{name:'thaw',time:1-left/9}:{name:'frozen',time:age/32};
 }
 if(e.down>f){
  const t=f-(e.downStart??e.hurtAt),left=e.down-f;
  if(left<=10)return {name:'rise',time:1-left/10};
  if(t<10)return {name:'fall',time:t/10};
  return {name:'down',time:t/32};
 }
 if(e.action==='dizzy')return {name:'dizzy',time:age/25};
 if(e.shock>f||e.stagger>f)return {name:'stunned',time:age/24};
 if(e.action==='hurt'||f-e.hurtAt<6)return {name:'hurt',time:(f-e.hurtAt)/14};
 if(e.attack)return {name:e.attack.missed&&e.action==='steal'?'miss':e.action,time:impAttackTime(e,age)};
 if(e.action==='idle'||e.action==='smoke'){
  return {name:e.kind==='snatch'&&e.imp.loot.held?'carry':'idle',time:(age+(e.kind==='snatch'?19:0))/55};
 }
 return {name:e.action,time:age/Math.max(1,e.duration)};
}
function paintImpPair(c,g,pair){
 const f=g.frame,death=pair.defeatAt===null?0:f-pair.defeatAt;
 if(death>=54)return;
 const y=FLOOR-pair.floor;
 c.save();
 if(pair.hp&&pair.decoy)drawImp(c,'snatch','wave',(f-pair.decoy.at)/32,ruinsLocal(pair.decoy.x),y,pair.decoy.face);
 if(pair.puff&&f-pair.puff.at<16)impPuff(c,ruinsLocal(pair.puff.x),y,(f-pair.puff.at)/16);
 if(pair.hp&&pair.trap){
  const x=ruinsLocal(pair.trap.x);
  impItemIcon(c,'fire',x,y-33+4*Math.cos(f*.16),.9);
  for(let i=0;i<3;i++)text(c,'✦',x+22*Math.cos(f*.08+i*2.1),y-32+23*Math.sin(f*.08+i*2.1),13,'#fff4aa','center',true);
 }
 if(pair.hp&&f-pair.yelp<28)text(c,'YIPE!',ruinsLocal(pair.members[0].x),y-150,17,'#ffe3af','center',true);
 for(const e of pair.members){
  const x=ruinsLocal(e.x),age=f-e.since;
  if(e.action==='ball'||e.action==='squeeze'&&age>=28){
   const cy=FLOOR-e.y-41,reflected=pair.ball?.phase==='return';
   c.save();c.translate(x,cy);
   c.shadowColor=reflected?'#75ffff':'#e78aff';c.shadowBlur=22;
   for(let i=0;i<3;i++){
    c.rotate(2.094);c.beginPath();c.arc(0,0,45+3*Math.sin(f*.5+i),f*.22,f*.22+1.74);
    c.strokeStyle=reflected?'#bcffff':'#ffd6ff';c.lineWidth=3;c.stroke();
   }
   c.restore();drawImp(c,'snatch','ball',age/16,x,cy+41,e.face);continue;
  }
  if(e.hidden){impPuff(c,x,y,age/10);continue;}
  if(e.action==='drop'&&age<40){
   const at=ruinsLocal(e.attack.aim),u=age/40;
   ellipse(c,at,y,18+49*u,4+9*u,'#200d26c8');
   c.strokeStyle='#ff826a';c.lineWidth=3;c.beginPath();c.ellipse(at,y,54,10,0,-Math.PI/2,Math.PI*(2*u-.5));c.stroke();
   text(c,'▼',at,y-183+6*Math.sin(age*.5),20,'#ff9473','center',true);
  }
  const frozen=e.frozenUntil>f,shock=e.shock>f;
  const {name:move,time}=impPose(g,e);
  if(death<35){
   if(e.action!=='drop'||age>=40)ellipse(c,x,y,42,6,'#1c0a1f85');
   c.save();
   if(pair.loot.power||pair.hasted){
    c.shadowBlur=21;c.shadowColor=POUCH_COLORS[pair.loot.power]??'#478eff';
   }
   if(frozen||shock||f-e.hurtAt<5){
    c.shadowBlur=13;c.shadowColor=frozen?'#65faff':shock?'#ffe762':'#ffb49b';
    c.filter=frozen?'brightness(1.4) saturate(.35)':'brightness(1.45)';
   }
   drawImp(c,e.kind,move,time,x,['drop','squeeze'].includes(e.action)?FLOOR-e.y:y,e.face);c.restore();
   if(e.attack&&!e.attack.prank&&age<e.attack.tell&&e.action!=='drop'&&pair.caption?.id!==e.action){
    const label=IMP_ATTACKS[e.action].name;
    c.save();c.font='bold 14px sans-serif';
    const w=c.measureText(label).width+16,tx=clamp(x,w/2+5,W-w/2-5);
    round(c,tx-w/2,y-e.height-47,w,23,6,'#22122ae9');
    text(c,label,tx,y-e.height-30,14,'#ffdea1','center',true);c.restore();
   }
   if(frozen){
    const w=e.meleeBody+13;
    poly(c,[[x-w,y],[x-w-5,y-65],[x-10,y-e.height-9],[x+w,y-e.height*.63],[x+w-6,y],[x-w,y]],'#bdf8ff',2,'#60e6ff62');
   }
   if(shock||move==='dizzy')for(let i=0;i<3;i++)text(c,'✦',x+29*Math.sin(f*.19+i*2.09),y-e.height-4+6*Math.cos(f*.19+i*2.09),18,'#fff37e','center',true);
   if(e.action==='smoke')impPuff(c,x,y,.48-age*.021);
   if(f-e.appeared<15)impPuff(c,x,y,(f-e.appeared)/15);
   if(e.resisted&&e.noticeUntil>f){
    const top=y-e.height-52-(35-e.noticeUntil+f)*.37;
    round(c,x-38,top,76,23,6,'#160d24ec');text(c,'RESIST',x,top+17,14,'#ffe5a8','center',true);
   }
  }else impPuff(c,x,y,(death-35)/19);
 }
 paintImpBombs(c,pair,y);
 paintImpLoot(c,g,pair,y);
 const px=ruinsLocal(g.p.x),py=FLOOR-g.p.y;
 if(pair.dazed>f)for(let j=0;j<3;j++)text(c,'✦',px+32*Math.cos(f*.2+j*2.09),py-178+7*Math.sin(f*.2+j*2.09),20,'#fff47b','center',true);
 if(pair.pin)text(c,'PINNED',px,py-174,15,'#ffe5a0','center',true);
 if(pair.loot.held&&pair.hp){
  round(c,395,115,330,27,8,'#170e26e0');
  text(c,'Snatch has '+impLootName(pair.loot.held)+(Object.hasOwn(POUCH_COLORS,pair.loot.held)&&g.currentGem()==='magnetic'?' · E / R2 to pull':''),560,134,15,'#ffda8c','center',true);
 }
 if(pair.caption?.until>f&&pair.hp){
  round(c,464,82,192,28,7,'#170e26e0');
  text(c,IMP_ATTACKS[pair.caption.id].name,560,102,16,'#ffe2ad','center',true);
 }
 round(c,355,16,410,61,9,'#170e26eb');
 text(c,pair.fled?'Escaped!':'Snicker & Snatch',560,43,20,'#ffe2ad','center',true);
 bar(c,373,53,374,pair.hp/pair.max,'#e2679e');
 c.restore();
}
