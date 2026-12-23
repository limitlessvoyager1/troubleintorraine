// All clocks use simulation frames. Actor positions are world coordinates.
const FRANTIC_FROG=Object.freeze({
 hp:2400,threshold:.25,change:40,wait:90,fastWait:60,damage:1.3,chain:15,
 warning:Object.freeze({lash:24,leap:30,spit:20,slide:16,lurk:45,croak:40,snack:22,hop:14}),
 power:Object.freeze({lash:.06,leap:.18,wave:.08,spit:.06,slide:.12,lurk:.1,croak:.04,chomp:.1}),
 range:420,reel:20,hold:90,mash:8,sweep:40,immune:60,parry:60,air:140,lock:24,leapCD:300,
 wave:400,break:120,regrow:600,rise:40,sink:120,slide:14,skid:1.5,lurkCD:480,
 ring:360,stun:90,follow:.7,guard:50,snack:400,heal:.03,meals:3,mealCD:900,
 poison:.25,mist:200,clear:600,arc:30,arcCD:120,shock:1.5,trap:180,fastTrap:120,
 puddle:360,radius:50,drift:.3,cap:6,herb:2700,flies:4,spawn:1200
});
const FROG_TOXIN=Object.freeze({duration:360,interval:60,rate:.015});
function poisonReina(g){
 const p=g.p,f=g.frame;
 p.frogPoison={until:f+FROG_TOXIN.duration,next:p.frogPoison?.next??f+FROG_TOXIN.interval};
}
function tickFrogPoison(g){
 const p=g.p,q=p.frogPoison;if(!q)return;
 if(g.frame>=q.next){
  if(!g.options.heroHP&&p.hp>1)p.hp=Math.max(1,p.hp-p.max*FROG_TOXIN.rate);
  q.next+=FROG_TOXIN.interval;
 }
 if(g.frame>=q.until||!p.hp)p.frogPoison=null;
}
class FranticFrog {
 constructor(g,r){
  this.g=g;this.r=r;this.e={...freshActor(ruinsWorld(930),FRANTIC_FROG.hp,-1),frog:true,boss:true,slideWeight:'boss',kind:'frog',floorY:0};
  this.entryAxis=g.input?.x||g.input?.y;this.phase=1;this.queue=[];this.history=[];this.until={};this.meals=0;
  this.globs=[];this.waves=[];this.puddles=r.puddles=[];this.flies=[];this.pops=[];
  this.herbs=[112,1010].map(x=>({x:ruinsWorld(x),ready:0}));
  for(let i=0;i<4;i++)this.spawn();
  this.start('intro',420);
  if(r.frogSeen)this.since-=360;
  if(r.cleared.has(r.area)){this.e.hp=0;this.start('clear');}
  else warmFrog();
 }
 get f(){return this.g.frame}
 get age(){return this.f-this.since}
 get fast(){return this.phase===2}
 get trapped(){return this.until.ice>this.f}
 get mist(){return this.fast&&this.e.hp>0&&!(this.until.fire>this.f)}
 get gap(){return Math.abs(this.g.p.x-this.e.x)}
 ice(x){return this.r.frozenWater.some(a=>a.until>this.f&&x>=a.left&&x<=a.right)}
 wet(a){return a.y<=0&&!!marshWaterAt(this.g,a.x)&&!this.ice(a.x)}
 // Storm shocks and ice traps need Reina out of the water: on a bank, a stone, a lily pad or ice.
 solid(){return marshIceFooting(this.g)}
 paired(){return ['held','escape'].includes(this.state)&&frogReady(this.state+'-'+this.g.currentGem())}
 locked(){return ['intro','reel','held','escape','defeat'].includes(this.state)||this.until.stun>this.f}
 input(k){
  if(this.state==='intro'){if(k)this.begin();return true}
  if(this.r.respawn||!this.g.p.hp)return true;
  if(this.state==='held'&&['attack','jump','combo'].includes(k)){
   this.duration-=FRANTIC_FROG.mash;
   if(this.age>=this.duration)this.start('escape',12);
  }
  if(this.locked())return true;
  if(k==='unique'&&this.g.currentGem()==='ice'&&this.state!=='clear'&&!this.r.respawn){
   const p=this.g.p;
   if(!(this.until.cast>this.f)&&!p.move&&p.down<=this.f&&p.stagger<=this.f&&marshIceFooting(this.g)){
    this.freeze(clamp(p.x+p.face*210,ruinsWorld(361),ruinsWorld(799)));
    this.until.cast=this.f+60;
   }
   return true;
  }
  return false;
 }
 start(state,duration=Infinity){
  this.state=state;this.since=this.f;this.duration=duration;this.from=this.e.x;this.hit=false;
 }
 begin(){
  this.g.p.x=ruinsWorld(this.r.frogSeen?72:200);this.g.p.speed=0;this.r.frogSeen=true;
  frogSheet('held-'+this.g.currentGem());frogSheet('escape-'+this.g.currentGem());
  this.start('idle',FRANTIC_FROG.wait);this.g.sound?.('ruinsGate');
 }
 freeze(x,cast){
  const g=this.g,k=this.r.areaInfo.icePatch;
  if(!marshIceFooting(g)||cast?.marshIceEligible===false||!(x>=ruinsWorld(360)&&x<=ruinsWorld(800))||cast?.hollowIce)return false;
  if(cast)cast.hollowIce=true;
  const inWater=this.wet(this.e);
  const left=clamp(x-k.width/2,ruinsWorld(360),ruinsWorld(800)-k.width);
  const patches=this.r.frozenWater;
  patches.push({left,right:left+k.width,at:this.f,until:this.f+k.life,channel:'hollow'});
  if(patches.length>k.max)patches.shift();
  this.puddles.splice(0,this.puddles.length,...this.puddles.filter(q=>!this.ice(q.x)));
  if(inWater&&this.e.x>=left&&this.e.x<=left+k.width&&!['intro','change','defeat','clear'].includes(this.state)){
   this.queue=[];this.until.ice=this.f+(this.fast?120:180);
   if(['slide','leap','hop','lurk'].includes(this.state))this.pause(20);
  }
  g.sound?.('hyochuCreak');return true;
 }
 hurt(raw,element,source){
  const e=this.e,g=this.g,k=FRANTIC_FROG;
  if(!e.hp||raw<=0||['intro','change','lurk'].includes(this.state))return false;
  if(this.state==='held'&&source&&!source.projectile&&!source.style){
   this.duration-=24;if(this.age>=this.duration)this.start('escape',12);return true;
  }
  const storm=['storm','lightning','wind'].includes(element),shocked=storm&&this.wet(e)&&this.solid();
 const n=raw*(element==='ice'?1.5:this.trapped?1.2:element==='earth'?.5:1)*(shocked?k.shock:1);
  if(!g.options.trollHP)e.hp=Math.max(0,e.hp-n);
  g.fx('number',e.x,e.y+153,{amount:Math.round(n),which:'frog',life:32});this.until.flash=this.f+6;
  if(shocked){this.until.shock=this.f+30;g.fx('number',e.x,e.y+196,{label:'SHOCK',life:30,which:'immune'});}
  if(!e.hp){
   this.start('defeat',144);e.y=0;this.globs=[];this.waves=[];this.puddles.length=0;
   this.until={};g.p.frogPoison=null;g.sound?.('ruinsGrind');return true;
  }
  if(element==='fire'){
   this.burnCloud();
   for(const q of this.puddles)if(Math.abs(q.x-e.x)<q.radius+126){q.until=this.f;this.pops.push({...q,y:16,steam:true,at:this.f});}
  }
  if(element==='ice'&&this.wet(e))this.freeze(e.x,source||g.p.move);
  if(shocked&&!(this.until.arc>this.f)){
   this.until.arc=this.f+k.arcCD;this.pause(k.arc);
  }
  return true;
 }
 pause(n){this.queue=[];this.e.y=0;this.start('stunned',n)}
 // Fire burns the frantic toxic cloud away for 10 seconds; it then thickens back.
 burnCloud(){
  if(!this.fast||this.until.fire>this.f)return false;
  this.until.fire=this.f+FRANTIC_FROG.clear;this.burnAt=this.f;this.g.sound?.('marshSplash');return true;
 }
 stun(n){
  const p=this.g.p;if(this.until.immune>this.f)return;
  this.until.stun=this.f+n;this.until.immune=this.until.stun+60;
  p.move=null;p.stagger=this.until.stun;lowerGuard(this.g,true);
 }
 damage(rate,poison=false){
  const p=this.g.p,k=FRANTIC_FROG;
  if(!this.g.options.heroHP)p.hp=Math.max(0,p.hp-p.max*rate*(this.fast?k.damage:1));
  if(poison&&this.fast&&Math.random()<k.poison)poisonReina(this.g);
 }
 strike(id,tip=false){
  const g=this.g,p=g.p,e=this.e,k=FRANTIC_FROG,dir=Math.sign(p.x-e.x)||e.face;
  if(p.move?.id==='dodge'||!p.hp||this.state==='intro')return;
  const block=guarding(g)&&!['wave','slide','chomp'].includes(id);
  if(block&&p.guardState.pressUntil>this.f&&['lash','spit'].includes(id)){
   parryReina(g,null,dir,true);
   if(id==='lash')this.pause(k.parry);
   else {this.hurt(e.max*.05);if(e.hp)this.pause(20);}
   return;
  }
  if(id==='lash'&&tip){
   const blade=p.move&&phase(p.move,this.f).state==='Active'&&!['shot','power','dodge'].includes(p.move.id);
   this.cut=blade?24:0;
   frogSheet('held-'+g.currentGem());frogSheet('escape-'+g.currentGem());
   this.reelFrom=p.x;this.reelY=p.y;p.move=null;lowerGuard(g,true);this.start('reel',k.reel);return;
  }
  if(id==='slide'&&guarding(g)){
   guardEffect(g,"guardBreak",dir);p.guardEnergy=0;p.guardState.brokenUntil=this.f+REINA_GUARD.breakTime;lowerGuard(g,true);
  }
  if(block&&id==='croak')p.guardEnergy=Math.max(0,p.guardEnergy-k.guard);
  this.damage(k.power[id]*(block&&id!=='croak'?.5:1),true);p.flash=this.f+8;
  if(block)return;
  p.move=null;
  if(id==='lash'||id==='croak')this.stun(id==='lash'?k.sweep:k.stun);
  if(id==='lurk')p.vy=640;
  if(id==='lash'&&marshPlatformAt(g,p)){p.y=p.floorY=0;p.vy=0;}
  if(id==='leap'||id==='chomp'){p.down=this.f+36;p.vy=-540;p.floorY=0;}
  if(id==='slide'||id==='chomp')p.recoil=dir*(g.currentGem()==='earth'&&id==='slide'?330:660);
 }
 spawn(){
  const i=[0,1,2,3].find(i=>!this.flies.some(q=>q.i===i));
  if(i!==undefined)this.flies.push({i,x:ruinsWorld(150+i*260),y:220});
 }
 pop(q){
  const i=this.flies.indexOf(q);if(i<0)return false;
  this.flies.splice(i,1);this.pops.push({...q,at:this.f});
  this.until.spawn??=this.f+1200;return true;
 }
 sink(q){
  if(q.underwater)return;
  q.underwater=true;q.back=this.f+(q.kind==='rune'?600:120);q.stand=0;
  if(Math.abs(this.g.p.y-q.current)<2&&Math.abs(this.g.p.x-ruinsWorld(q.waterX))<56)this.g.p.floorY=0;
 }
 smash(leap){
  for(const q of this.r.platforms)if(leap&&q.kind==='lily'||Math.abs(ruinsWorld(q.waterX)-this.e.x)<=(leap?120:44))this.sink(q);
 }
 puddle(x){
  if(this.ice(x))return;
  const k=FRANTIC_FROG;
  this.puddles.push({x,radius:k.radius,surface:marshWaterAt(this.g,x)?'marsh':'bank',until:this.f+k.puddle});
  if(this.puddles.length>k.cap)this.puddles.shift();
 }
 terrain(){
  const g=this.g,p=g.p,f=this.f,k=FRANTIC_FROG,rider=marshPlatformAt(g,p);
  for(const q of this.r.platforms){
   if(q.underwater&&f>=q.back)q.underwater=false;
   if(q.kind==='lily'){q.stand=q===rider?(q.stand||0)+1:0;if(q.stand>=q.sinkAfter)this.sink(q);}
  }
  for(const h of this.herbs)if(f>=h.ready&&Math.abs(p.x-h.x)<26&&p.y<25&&(p.hp<p.max||p.frogPoison)){
   healReina(p,30);h.ready=f+k.herb;g.sound?.('snakeCure');
  }
  if(f>=this.until.spawn){this.spawn();this.until.spawn=this.flies.length<4?f+k.spawn:undefined;}
  this.pops=this.pops.filter(q=>f-q.at<18);
  for(const q of this.flies){q.x=ruinsWorld(150+q.i*260+90*Math.sin(f*.018+q.i));q.y=220+40*Math.sin(f*.035+q.i*4);}
  const m=p.move,active=m&&phase(m,f).state==='Active';
  const strikes=g.projectiles.filter(a=>!a.enemy&&a.life!==0);
  if(active)strikes.push({x:p.x+p.face*91,y:p.y+78,form:m.form,melee:true});
  for(const s of strikes){
   for(const q of [...this.flies])if(Math.hypot(s.x-q.x,s.y-q.y)<(s.melee?102:38))this.pop(q);
   if((s.form||s.element)==='ice'&&s.y<115&&marshWaterAt(g,s.x))this.freeze(s.x,s.melee?m:s);
   if((s.form||s.element)==='fire'&&this.mist&&Math.hypot(s.x-this.e.x,s.y-this.e.y-77)<=k.mist)this.burnCloud();
   if((s.form||s.element)==='fire'&&s.y<124)for(const q of this.puddles)if(Math.abs(q.x-s.x)<(s.melee?133:66)){
    q.until=f;this.pops.push({...q,at:f,y:16,steam:true});
   }
  }
  let toxic=false;
  for(let i=this.puddles.length-1;i>=0;i--){
   const q=this.puddles[i];
   if(q.surface==='marsh')q.x+=clamp(ruinsWorld(580)-q.x,-k.drift,k.drift);
   if(q.until<=f||this.ice(q.x)){this.puddles.splice(i,1);continue}
   toxic||=p.y<=0&&onFloor(p)&&Math.abs(q.x-p.x)<=q.radius;
  }
  this.exposure=toxic?(this.exposure||0)+1:0;
  if(this.exposure&&this.exposure%30===0)this.damage(.015);
  this.cloud=this.mist&&Math.hypot(this.gap,p.y-this.e.y)<=k.mist?(this.cloud||0)+1:0;
  if(this.cloud&&this.cloud%30===0)this.damage(.01);
 }
 projectiles(){
  const p=this.g.p;
  this.globs=this.globs.filter(q=>{
   if(!this.e.hp)return false;
   const t=(this.f-q.at)/q.time;q.x=q.from+(q.to-q.from)*t;q.y=113*(1-t)+4*t*(1-t)*q.height;
   if(Math.abs(q.x-p.x)<37&&q.y>p.y&&q.y<p.y+151&&p.move?.id!=='dodge'){
    const reflect=guarding(this.g)&&p.guardState.pressUntil>this.f;
    this.strike('spit');if(!reflect)this.puddle(q.x);return false;
   }
   if(t>=1){this.puddle(q.to);return false}return true;
  });
  this.waves=this.waves.filter(q=>{
   q.x+=q.dir*10;
   if(Math.abs(q.x-q.from)>400)return false;
   if(!q.hit&&p.y<45&&Math.abs(q.x-p.x)<29){q.hit=true;this.strike('wave');}
   return true;
  });
 }
 pick(){
  const p=this.g.p,e=this.e,d=this.gap,f=this.f,k=FRANTIC_FROG;
  if(this.trapped)return d<=k.range?'lash':'spit';
  this.fly=this.flies.find(q=>Math.hypot(q.x-e.x,q.y-e.y)<k.snack);
  if(this.fast&&this.fly&&this.meals<k.meals&&!(this.until.meal>f))return 'snack';
  if(this.wet(p)&&this.wet(e)&&!(this.until.lurk>f))return 'lurk';
  if(p.y>0)return this.until.leap>f?'lash':'leap';
  if(this.fast&&Math.random()<.5){
   this.queue=[['croak'],['spit','slide'],['lash','leap'],['leap','leap'],['slide','spit']][Math.floor(Math.random()*5)].slice();
   if(this.queue.length===2&&Math.random()<.33)this.queue.push('lash');
   return this.queue.shift();
  }
  const u=Math.random();
  return d>420?(u<.6?'spit':'slide'):d>=200?(u<.5?'lash':u<.8?'spit':'slide'):u<.4?'slide':u<.7?'lash':'hop';
 }
 attack(id){
  const k=FRANTIC_FROG,e=this.e,p=this.g.p;
  if(this.history.length===2&&this.history.every(a=>a===id))id=id==='spit'?'lash':'spit';
  this.lower=id==='leap'&&this.history.at(-1)==='leap';
  this.history=[...this.history,id].slice(-2);
  e.face=Math.sign(p.x-e.x)||1;
  const n=k.warning[id];this.tell=this.fast&&id!=='croak'?Math.max(14,Math.round(n*2/3)):n;
  this.start(id,this.tell);this.target=p.x;this.skid=false;this.skidEnd=this.skidStart=null;
  if(id==='lurk')this.until.lurk=this.f+k.lurkCD;
  if(id==='leap'){
   this.until.leap=this.f+k.leapCD;
   this.duration=Math.max(this.tell+(this.lower?36:54),(this.followLock||0)-this.f+k.lock);this.followLock=0;
  }
  if(id==='hop'){
   const dir=this.gap<200?-e.face:Math.sign(ruinsWorld(580)-e.x)||1;
   const step=dir*(120+Math.random()*80),to=ruinsLocal(e.x+step);
   this.target=e.x+(to<90||to>1030?-step:step);
  }
  if(id==='snack'&&this.fly)e.face=Math.sign(this.fly.x-e.x)||1;
 }
 recover(n=30){
  this.pose=({leap:'landing',slide:'stop',lurk:'burst',croak:'croak'})[this.state]||'idle';
  if(this.queue.length&&this.state!=='leap'){this.start('gap',FRANTIC_FROG.chain);return;}
  this.start('recover',this.state==='leap'?(this.fast?30:40):this.fast?Math.round(n*2/3):n);
 }
 tick(){
  const g=this.g,p=g.p,e=this.e,k=FRANTIC_FROG,f=this.f,t=this.age,id=this.state;
  if(id==='clear')return;
  if(id==='intro'){
   if(t<64){p.x=ruinsWorld(72+2*t);p.speed=120;p.distance+=2;}else p.speed=0;
   if(t===140)g.sound?.('ruinsGate');if(t===270)g.sound?.('ruinsGrind');
   if(t===300)frogLaugh(g);
   const axis=g.input.x||g.input.y;
   if(t>=420||g.input.guard||axis&&!this.entryAxis)this.begin();
   this.entryAxis=axis;return;
  }
  if(id==='defeat'){
   if(t>=this.duration){this.start('clear');this.r.cleared.add(this.r.area);this.phase=1;this.r.frozenWater=[];for(const q of this.r.platforms){q.underwater=false;q.back=0;}}
   return;
  }
  this.terrain();this.projectiles();
  if(this.state!==id)return;
  if(e.hp&&this.e.y===0&&this.ice(e.x)&&id==='slide')this.skid=true;
  if(!this.fast&&e.hp<e.max*k.threshold&&!['held','reel','escape'].includes(id)){
   this.phase=2;this.queue=[];e.y=0;
   for(const key of ['snack','inflate','croak','defeat'])frogSheet(key);
   this.start('change',k.change);g.sound?.('ruinsGrind');return;
  }
  if(id==='reel'){
   const a=t/k.reel;p.x=this.reelFrom+(e.x+e.face*197-this.reelFrom)*a;p.y=this.reelY*(1-a);p.floorY=p.vy=0;
   if(t>=k.reel)this.start('held',k.hold-(this.cut||0));return;
  }
  if(id==='leap'){
   if(t<=this.duration-k.lock)this.target=clamp(p.x,ruinsWorld(90),ruinsWorld(1030));
   if(t>this.tell){
    const a=(t-this.tell)/(this.duration-this.tell);
    e.x=this.from+(this.target-this.from)*a;e.y=4*a*(1-a)*(this.lower?144:257);
   }
  }
  if(id==='hop'){e.x=this.from+(this.target-this.from)*t/this.duration;e.y=65*Math.sin(Math.PI*t/this.duration);}
  if(id==='lurk')e.x+=clamp(clamp(p.x,ruinsWorld(360),ruinsWorld(800))-e.x,-10,10);
  if(t<this.duration)return;
  switch(id){
   case 'idle':case 'gap':case 'stunned':case 'change':
    if(g.options.ai!=='idle')this.attack(!this.trapped&&this.queue.length?this.queue.shift():this.pick());
    break;
   case 'recover':this.start('idle',this.queue.length?k.chain:this.fast?k.fastWait:k.wait);break;
   case 'escape':p.recoil=e.face*350;this.recover();break;
   case 'held':this.strike('chomp');this.recover();break;
   case 'hop':e.y=0;this.recover(15);break;
   case 'lash':
    if(t<this.tell+9){
     if(!this.hit&&this.gap<=420&&p.y<169&&(p.x-e.x)*e.face>=0&&this.gap<=165+42*(t-this.tell)){
      this.hit=true;this.strike('lash',this.gap>=344);
     }
    }else this.recover();
    break;
   case 'spit':
    for(const i of [-1,0,1])this.globs.push({at:f,time:48+7*i,from:e.x+e.face*126,to:clamp(this.target+i*126,ruinsWorld(40),ruinsWorld(1080)),height:122+i*39});
    this.recover();break;
   case 'leap':
    e.y=0;this.smash(true);g.sound?.('marshSplash');
    if(this.gap<=k.air)this.strike('leap');
    for(const dir of [-1,1])this.waves.push({from:e.x,x:e.x,dir,hit:this.gap<=k.air});
    this.recover();break;
   case 'slide':{
    const on=this.ice(e.x);
    if(on&&!this.skidStart){this.skidStart=e.x;this.skidWidth=260;}
    if(on)this.skidWidth=Math.max(this.skidWidth,Math.abs(e.x-this.skidStart));
    this.skid||=on;
    e.x+=e.face*k.slide*(on?k.skid:1);this.smash(false);
    if(!this.hit&&this.gap<121&&p.y<96){this.hit=true;this.strike('slide');}
    const wall=clamp(e.x,ruinsWorld(86),ruinsWorld(1034));
    if(wall!==e.x||this.skid&&this.skidEnd&&Math.abs(e.x-clamp(e.x,ruinsWorld(170),ruinsWorld(950)))>0){e.x=wall;if(this.skid)this.pause(60);else this.recover();}
    else if(this.skid&&!this.ice(e.x)){this.skidEnd??=e.x+e.face*(this.skidWidth||260)/2;if((e.x-this.skidEnd)*e.face>=0)this.recover();}
    break;
   }
   case 'lurk':
    if(this.wet(p)){e.x=p.x;this.strike('lurk');}
    else e.x=ruinsWorld(ruinsLocal(p.x)<580?302:856);
    this.recover();break;
   case 'croak':
    if(Math.hypot(this.gap,p.y-e.y)<=k.ring)this.strike('croak');
    if(Math.random()<k.follow){this.queue=['leap'];this.followLock=(this.until.stun||f)+10;}
    this.recover();break;
   case 'snack':
    if(this.meals<k.meals&&!(this.until.meal>f)&&this.pop(this.fly)){
     e.hp=Math.min(e.max,e.hp+e.max*k.heal);this.meals++;this.until.meal=f+k.mealCD;g.sound?.('snakeCure');
    }
    this.recover();break;
  }
 }
}
