// The six paired variants share one clock. Only load the equipped form.
const runnerArt={path:'assets/steppe-runner/',images:new Map()};
function runnerSheet(name,form){
 const a=runnerArt,m=a.manifest?.moves[name];
 if(!m)return;
 const file=m.file.replace('{form}',form);
 if(!a.images.has(file)){
  const im=new Image();im.src=a.path+file;a.images.set(file,im);
 }
 const im=a.images.get(file);
 return im.naturalWidth?im:null;
}
async function loadRunnerArt(form){
 if(typeof Image==='undefined')return;
 const a=runnerArt;
 a.ready??=fetch(a.path+'manifest.json').then(r=>r.json());
 a.manifest=await a.ready;
 for(const move of Object.keys(a.manifest.moves))runnerSheet(move,form);
 await Promise.all([...a.images.values()].map(im=>im.decode()));
}
function paintRunner(c,g,e,offset){
 const r=e.runner,m=runnerArt.manifest;if(!m)return;
 const form=g.currentGem(),x=e.x-offset,y=FLOOR-e.y;
 const name=r.pose,def=m.moves[name],image=runnerSheet(name,form)??runnerSheet('idle',form);
 if(!image)return;
 const [w,h]=m.cell,scale=1/1.17,f=g.frame;
 let frame=def.loop?(r.age%r.duration)/r.duration*def.frames:clamp(r.age/Math.max(1,r.duration-1),0,1)*(def.frames-1);
 if(name==='turn')frame=r.age*6+2;
 if(name==='land')frame=Math.min(11,r.age*2);
 if(name==='skid')frame=11*clamp((r.age-6)/(r.duration-7),0,1);
 if(def.tell){
  const d=name==='maul'?30:r.duration,t=name==='maul'?(r.age+15)%30:r.age,at=name==='maul'?15:r.warning;
  const [first,last]=t<at?def.tell:t<at+3?def.active:def.recover;
  frame=first+(last-first)*clamp(t<at?t/at:t<at+3?(t-at+1)/3:(t-at-3)/Math.max(1,d-at-4),0,1);
 }
 const next=(Math.floor(frame)+1)%def.frames,fade=Math.max(0,(frame%1-.68)/.32);
 c.save();
 ellipse(c,x,FLOOR-g.ruins.ground(ruinsLocal(e.x)),82,9,'#1d122e73');
 if(e.hp>0){
  round(c,x-55,y-230,110,8,4,'#201322d9');bar(c,x-53,y-228,106,e.hp/e.max,e.slow>f?'#81dcff':'#ee6542');
 }
 if(e.flash>f)c.filter='brightness(1.55)';
 else if(e.slow>f)c.filter='brightness(1.2) hue-rotate(35deg)';
 if(r.state==='defeat')c.globalAlpha=clamp((r.duration-r.age)/25,0,1);
 c.translate(x,y);const breath=.008*Math.sin(f*.26);c.scale(scale*e.face*(1-breath),scale*(1+breath));
 const draw=i=>c.drawImage(image,i%def.cols*w,Math.floor(i/def.cols)*h,w,h,-m.centerX,-m.baseline,w,h);
 draw(Math.floor(frame));
 if(fade&&next!==0){c.globalAlpha*=fade;draw(next)}
 c.restore();
}

const STEPPE_RUNNER=Object.freeze({
 // Its head reaches about 183 px in front of its centre: Reina stays outside that (body),
 // and its bite and tail reach past it. Her sword counts as hitting once it reaches the
 // neck and chest, meleeBody px in front of the centre.
 hp:260,pairHP:430,meleeBody:90,sprint:352*1.3,body:196,near:189,bite:239,mid:444,whip:222,hop:80,retreat:120,hits:3,combo:90,
 ice:1.5,earth:.5,slow:.7,slowTime:90,arrow:12,turn:2,retaliate:90,quick:8,punish:10,
 patience:150,decision:30,cooldown:40,feint:12,hiss:20,biteTell:14,whipTell:10,crouch:18,
 snap:.06,tail:.07,guard:.5,parry:40,double:16,follow:.4,confirmed:.7,skid:45,
 jumpChance:.4,fakeChance:.15,biteChance:.5,whipChance:.25,closeWhip:.5,
 pin:.04,hold:100,period:30,bites:3,mash:8,throwStun:20,immune:30,bleed:.75,partial:.4,rate:2,
 low:.25,callChance:.2,both:.45,call:50,cancel:30,pack:2,swap:20,leapGap:60,flankMin:229,flankMax:364,
 // Dodge counter: a dodge near an idle drake is answered by a tail whip that lands as the dodge ends.
 counterRange:60,counterLate:2,
 flight:23,rise:156,contact:60,knockdown:42,escape:12,offset:76,stalk:79,stalkGap:214
});
class SteppeRunner{
 constructor(pack,x,backup=false){
  this.pack=pack;this.g=pack.g;this.backup=backup;
  this.e={...freshActor(x,pack.placedPair?STEPPE_RUNNER.pairHP:STEPPE_RUNNER.hp,Math.sign(this.g.p.x-x)||1),kind:'steppe-runner',runner:this,meleeBody:STEPPE_RUNNER.meleeBody};
  this.e.y=pack.run.ground(ruinsLocal(x));
  this.hits=[];this.history=[];this.last=this.turnAt=-Infinity;
  this.since=this.f;this.next=this.f;this.misses=0;this.set('idle',42);
 }
 get f(){return this.g.frame}
 get age(){return this.f-this.start}
 get pose(){return this.crossing?'leap':this.state==='skid'&&this.age<6?'land':this.turnAt===this.start&&this.age<2?'turn':this.state==='feint'?'crouch':this.state}
 get dist(){return Math.abs(this.e.x-this.g.p.x)}
 get free(){return ['idle','stalk','sprint'].includes(this.state)}
 set(state,duration){
  this.state=state;this.start=this.f;this.duration=duration;
  if(['call','crouch','hiss'].includes(state))this.g.sound?.(state==='call'?'runnerCall':'runnerHiss',this.e.x<this.g.p.x?-.7:.7);
 }
 move(x){
  const e=this.e,r=this.g.ruins;
  e.x=clamp(x,W+26,W+r.areaInfo.width-26);e.y=r.ground(ruinsLocal(e.x));
 }
 walk(dir,fast=false){
  const k=STEPPE_RUNNER,e=this.e,rate=e.slow>this.f?k.slow:1;
  const state=fast?'sprint':dir?'stalk':'idle';
  if(this.state!==state)this.set(state,(fast?19:dir?39:48)/rate);
  this.move(e.x+dir*(fast?k.sprint:k.stalk)*rate/60);
 }
 hurt(raw,move,element,source){
  const e=this.e,k=STEPPE_RUNNER;
  if(!e.hp||raw<=0)return false;
  const ice=element==='ice';
  if(ice)e.slow=this.f+k.slowTime;
  e.hp=Math.max(0,e.hp-raw*(ice?k.ice:element==='earth'?k.earth:1));
  e.flash=this.f+5;
  if(!e.hp){this.die();return true}
  this.hits=this.hits.filter(f=>this.f-f<=k.combo);this.hits.push(this.f);
  if(this.state==='call'){this.finish('stagger',k.cancel);return true}
  if(this.state==='sprint'&&(/arrow|fletch/i.test(move)||source?.speed||source?.style?.includes('Arrow'))){this.finish('stumble',k.arrow);return true}
  if(this.crossing||this.pack.hold===this||['skid','stagger','stumble','leap'].includes(this.state))return true;
  // A drake met alone (not one of a placed pair) answers a full combo: it hops back, then dashes straight back in to bite.
  if(this.hits.length>=k.hits&&this.state!=='hop'){this.hits=[];this.hop(k.retreat);this.answer=!this.pack.placedPair}
  else if(this.free)this.finish('hit',9);
  return true;
 }
 die(){
  if(this.state==='defeat')return;
  this.move(this.e.x);this.pack.lost(this);this.set('defeat',66);
 }
 hop(amount){
  this.from=this.e.x;this.to=this.e.x-this.e.face*amount;
  this.finish('hop',18);
 }
 finish(state='idle',duration=42){
  this.pack.release(this);this.since=this.f;this.next=this.f;
  this.set(state,duration);
 }
 attack(id,tell){
  const k=STEPPE_RUNNER,e=this.e,h=this.history;
  if(h.length>=2&&h.at(-1)===id&&h.at(-2)===id){
   if(this.dist>k.whip){this.closing=true;this.walk(e.face);return false}
   id=id==='bite'?'whip':'bite';
  }
  if(id==='crouch'&&(this.f<this.pack.safe||this.f-this.pack.leapAt<k.leapGap))return false;
  if(!this.pack.claim(this,id))return false;
  if(id==='crouch')this.pack.leapAt=this.f;
  if(id==='call')this.called=true;
  this.last=this.f;this.landed=false;
  this.warning=tell??({bite:k.biteTell,whip:k.whipTell,crouch:k.crouch})[id];
  this.set(id,({feint:k.feint,call:k.call,crouch:this.warning})[id]??this.warning+12);
  h.push(id);if(h.length>2)h.shift();
  return true;
 }
 strike(tail){
  const g=this.g,p=g.p,e=this.e,k=STEPPE_RUNNER;
  if(p.move?.id==='dodge'||this.dist>(tail?k.whip:k.bite)||p.y-e.y>(tail?38:120)||(!tail&&(p.x-e.x)*e.face<0))return false;
  const block=guarding(g),dir=Math.sign(p.x-e.x)||e.face;
  if(!tail&&block&&p.guardState.pressUntil>this.f){
   parryReina(g,e,dir,false);e.stagger=e.parriedUntil=this.f+k.parry;this.finish('stagger',k.parry);return false;
  }
  g.ruins.damage(g,(tail?k.tail:k.snap)*(block?k.guard:1));
  if(!block){
   p.move=null;g.chargeGesture=null;g.comboLink=null;p.stagger=this.f+12;
   if(tail){p.down=this.f+k.knockdown;p.recoil=dir*440;p.vy=130;}
  }else guardEffect(g,'guardThud',dir);
  return true;
 }
 tick(){
  const g=this.g,p=g.p,e=this.e,k=STEPPE_RUNNER,t=this.age,f=this.f,d=this.dist;
  if(!e.hp){this.die();return}
  if(this.pack.paired(this))return;
  if(this.entering){
   const dir=Math.sign(p.x-e.x);
   e.face=dir||e.face;e.x+=dir*k.sprint/60;e.y=g.ruins.ground(ruinsLocal(e.x));
   this.entering=e.x<W+26||e.x>W+g.ruins.areaInfo.width-26||this.dist>k.mid;
   return;
  }
  if(this.crossing){
   const q=this.crossing,u=Math.min(1,(f-q.start)/34);
   this.move(q.from+(q.to-q.from)*u);e.y+=189*Math.sin(Math.PI*u);
   if(u===1){this.crossing=null;e.face=Math.sign(p.x-e.x)||e.face;this.set('stalk',39)}
   return;
  }
  if(this.state!=='leap')this.move(e.x);
  if(this.free){this.think();return}
  if(['hiss','hit','stagger','stumble','idle'].includes(this.state)&&e.face*(p.x-e.x)<0){
   e.face*=-1;this.turned=f;
  }
  switch(this.state){
   case 'bite':case 'double':case 'whip':
    if(t===this.warning){
     const first=this.state==='bite',landed=this.strike(this.state==='whip');
     if(this.state==='stagger')return;
     this.landed||=landed;
     if(first&&Math.random()<(landed?k.confirmed:k.follow)){
      this.set('double',k.double+12);this.warning=k.double;return;
     }
    }
    if(t>=this.duration)this.landed?this.finish('hiss',k.hiss):this.finish();
    return;
   case 'crouch':
    if(t>=this.duration){
     this.from=e.x;this.target=p.x;this.to=p.x-e.face*k.offset;
     this.set('leap',k.flight);
    }return;
   case 'leap':{
    const u=Math.min(1,t/k.flight);this.move(this.from+(this.to-this.from)*u);
    e.y+=k.rise*4*u*(1-u);
    if(u>=1){
     if(Math.abs(p.x-this.target)<=k.contact&&p.y-e.y<82&&p.move?.id!=='dodge'&&p.down<=f&&f>=this.pack.safe)this.pack.pin(this);
     // A drake met alone whose leap was dodged comes in on foot next time instead of leaping again.
     else{this.from=e.x;this.finish('skid',k.skid);this.closing=!this.pack.placedPair}
    }return;
   }
   case 'call':if(t===this.duration)this.pack.summon(this);break;
   case 'hop':this.move(this.from+(this.to-this.from)*Math.sin(Math.PI*.5*Math.min(1,t/this.duration)));break;
   case 'skid':this.move(this.from+e.face*38*(1-(1-t/k.skid)**3));break;
  }
  if(t>=this.duration)this.finish();
 }
 // Called only while the drake is free (not attacking), and only if its partner is free too,
 // so dodging a partner's leap or bite is never punished. It waits for the last frames of the
 // dodge, then whips so the tail lands just after it ends. Dodging away out of range escapes it.
 counter(m){
  const g=this.g,p=g.p,k=STEPPE_RUNNER,f=this.f;
  if(m?.id!=='dodge'||this.countered===m||p.y-(p.floorY??0)>40)return false;
  const left=Math.max(0,Math.round((m.def?.duration??.5)*60)-moveAge(m,f));
  if(left>k.whipTell)return false;
  this.countered=m;
  if(this.dist>k.whip+k.counterRange||this.pack.hold||this.pack.live.some(q=>q!==this&&!q.free))return false;
  const h=this.history;if(h.at(-1)==='whip'&&h.at(-2)==='whip')h.shift();
  this.e.face=Math.sign(p.x-this.e.x)||this.e.face;
  return this.attack('whip',Math.max(4,left+k.counterLate));
 }
 think(){
  const g=this.g,p=g.p,e=this.e,k=STEPPE_RUNNER,f=this.f,d=this.dist,m=p.move;
  const dir=Math.sign(p.x-e.x)||e.face,turn=e.face!==dir;
  e.face=dir;
  if(p.hp<=0||g.ruins.protected>f||e.frozenUntil>f||e.stagger>f){this.walk(0);return}
  if(this.counter(m))return;
  if(this.answer&&d>k.bite)this.closing=true;
  if(this.pack.position(this))return;
  if(d>k.mid){this.walk(dir,true);this.since=f;return}
  if(this.closing){
   if(d>k.bite){this.walk(dir,this.answer);return}
   this.closing=false;this.next=f;
  }
  if(this.answer){this.answer=false;if(this.attack('bite'))return}
  if((turn||f-this.turned<=k.turn)&&f-this.turnAt>=k.retaliate){
   if(this.attack(d<=k.bite?'whip':'bite',k.quick)){this.turnAt=f;return}
  }
  const recovery=m?.def&&m.id!=='dodge'&&phase(m,f).state.toLowerCase().includes('recovery');
  if(recovery&&!m.contacts?.size&&!m.hit&&this.seen!==m){
   this.seen=m;
   if(++this.misses>=3){this.misses=0;this.finish('hiss',k.hiss);return}
   if(this.attack(d<=k.bite?'bite':'crouch',k.punish))return;
  }
  const slow=m?.def?.windows?.[0]?.first>=14&&phase(m,f).state==='Startup';
  if(d<=k.whip&&(g.chargeGesture||slow)&&this.interrupt!==(g.chargeGesture||m)){
   this.interrupt=g.chargeGesture||m;if(this.attack(d>k.bite?'whip':'bite',k.quick))return;
  }
  if(f-this.last>=k.cooldown&&f>=this.next){
   this.next=f+k.decision;
   if(this.pack.canCall(this)&&this.attack('call'))return;
   const roll=Math.random(),forced=f-this.since>=k.patience;
   if(d>k.bite){
    if(forced||!m||p.face===dir||p.vy<0||m.id==='item'){
     if(forced||roll<k.jumpChance){if(this.attack('crouch'))return}
     else if(roll<k.jumpChance+k.fakeChance&&this.attack('feint'))return;
    }
   }else if(d<k.near){
    if(!forced&&roll>=k.closeWhip){this.hop(k.hop);return}
    if(this.attack('whip'))return;
   }else if(forced||roll<k.biteChance+k.whipChance){
    if(this.attack(roll<k.biteChance?'bite':'whip'))return;
   }
  }
  this.walk(dir*Math.sign(d-(d>k.bite?k.bite+26:k.stalkGap)+21*Math.sin(f*.06)));
 }
}

class RunnerPack{
 constructor(g,points,run=g.ruins){
  this.run=run;this.placedPair=points.length===2;
  this.g=g;this.members=[];this.safe=this.ready=0;this.leapAt=-Infinity;
  for(const x of points)this.members.push(new SteppeRunner(this,x));
  this.called=points.length>1;this.form=g.currentGem();void loadRunnerArt(this.form);
 }
 get live(){return this.members.filter(r=>r.e.hp>0)}
 get actors(){return this.members.filter(r=>r.state!=='defeat'||r.age<r.duration).map(r=>r.e)}
 tick(){
  const g=this.g,p=g.p;
  if(this.form!==g.currentGem()){this.form=g.currentGem();void loadRunnerArt(this.form)}
  const live=this.live;
  // Keep roles stable while a flanker passes the lead. Otherwise the two
  // continually exchange roles at the same x and never reach opposite sides.
  if(!live.includes(this.lead)||(this.lead.e.x-p.x)*p.face<0&&!live.some(r=>r.crossing))
   this.lead=live.filter(r=>(r.e.x-p.x)*p.face>=0).sort((a,b)=>a.dist-b.dist)[0]??live[0];
  for(const r of [...this.members])r.tick();
  this.separate();
 }
 // Solid bodies: Reina can't stand inside a drake. Against a wall the drake gives way instead.
 separate(){
  const g=this.g,p=g.p,k=STEPPE_RUNNER,lo=W+26,hi=W+g.ruins.areaInfo.width-26;
  if(this.hold||p.move?.id==='dodge'||p.y-(p.floorY??0)>40)return;
  for(const r of this.live){
   const e=r.e;
   if(r.crossing||r.entering||['leap','skid','defeat','maul','escape'].includes(r.state)||e.y-g.ruins.ground(ruinsLocal(e.x))>8)continue;
   const dx=p.x-e.x;if(Math.abs(dx)>=k.body)continue;
   const dir=Math.sign(dx)||-e.face;
   p.x=clamp(e.x+dir*k.body,lo,hi);
   const left=k.body-Math.abs(p.x-e.x);
   if(left>0)r.move(e.x-dir*left);
  }
 }
 claim(r,id){
  if(this.owner||this.hold||this.g.frame<this.ready||this.g.p.down>this.g.frame)return false;
  this.owner=r;this.play=id;
  if(this.live.length>1&&r!==this.lead){
   this.warning=r;this.warnUntil=this.g.frame+30;
   this.g.sound?.('runnerCall',r.e.x<this.g.p.x?-1:1);
  }
  return true;
 }
 release(r){
  if(this.owner!==r)return;
  this.owner=null;
  if(this.live.length===2){
   this.turn=this.live.find(q=>q!==r);this.ready=this.g.frame+STEPPE_RUNNER.swap;
   this.combo=this.play==='bite'?'pincer':this.play==='feint'?'bait':null;
  }
 }
 lost(r){
  if(this.hold===r)this.releasePin(r);
  this.release(r);this.turn=this.combo=this.warning=null;this.ready=0;
  const other=this.live[0];
  if(other){if(other.free)other.finish('hiss',STEPPE_RUNNER.hiss);else other.partnerLost=true}
 }
 canCall(r){
  const k=STEPPE_RUNNER,p=this.g.p;
  if(this.called||r.backup||r.called||this.live.length>=k.pack)return false;
  const weak=r.e.hp<=r.e.max*k.low,low=p.hp<=p.max*k.low;
  return (weak||low)&&Math.random()<(weak&&low?k.both:k.callChance);
 }
 summon(r){
  if(this.called||this.live.length!==1)return;
  this.called=true;
  const g=this.g,x=g.ruins.scroll+(g.p.face===1?-95:W+95);
  const other=new SteppeRunner(this,x,true);this.members.push(other);
  other.entering=true;other.set('sprint',19);this.turn=other;
 }
 position(r){
  const g=this.g,p=g.p,e=r.e,k=STEPPE_RUNNER,f=g.frame;
  if(this.hold||p.down>f||p.getupUntil>f||this.recover>f){r.walk(0);return true}
  if(r.partnerLost){r.partnerLost=false;r.finish('hiss',k.hiss);return true}
  if(this.live.length<2)return false;
  const lead=this.lead===r,side=lead?p.face:-p.face;
  const pos=clamp(p.x+side*(lead?k.stalkGap:(k.flankMin+k.flankMax)/2),W+34,W+g.ruins.areaInfo.width-34);
  if(!lead&&(e.x-p.x)*side<0&&r.dist<310&&Math.abs(pos-p.x)>54){
   r.crossing={from:e.x,to:pos,start:f};r.set('vault',34);return true;
  }
  const blocked=this.owner||f<this.ready||r!==(this.turn??this.lead);
  if(blocked||r.dist>k.mid||(e.x-p.x)*side<0&&Math.abs(pos-p.x)>45){
   const dx=pos-e.x;
   r.walk(Math.abs(dx)>6?Math.sign(dx):0,r.dist>k.mid||Math.abs(dx)>130);return true;
  }
  if(this.combo&&f-r.last>=k.cooldown){
   if(this.combo==='bait'&&p.move?.id==='dodge')return true;
   const id=r.dist<=k.bite?'bite':'crouch';
   if(r.attack(id)){this.combo=null;return true}
  }
  // The flanker only whips when Reina backs into it, never from across the gap.
  if(!lead&&r.dist<=k.body+12&&f-r.last>=k.cooldown&&r.attack('whip'))return true;
  return false;
 }
 pin(r){
  const g=this.g,p=g.p,k=STEPPE_RUNNER;
  this.hold=r;r.bites=0;r.limit=k.hold;r.set('maul',k.period);
  lowerGuard(g,true);g.chargeGesture=g.comboLink=p.move=p.leap=null;
  p.recoil=p.vy=p.speed=0;p.face=-r.e.face;this.align(r);
  g.ruins.damage(g,k.pin);
 }
 align(r){
  const g=this.g,p=g.p;
  p.x=clamp(r.e.x+STEPPE_RUNNER.offset*r.e.face,W+26,W+g.ruins.areaInfo.width-26);
  p.y=p.floorY=g.ruins.ground(ruinsLocal(p.x));
 }
 input(key){
  const r=this.hold;if(!r)return false;
  if(r.state==='maul'&&(key==='attack'||key==='jump')){
   r.limit-=STEPPE_RUNNER.mash;
   if(r.age>=r.limit)this.endMaul(r,true);
  }
  return true;
 }
 endMaul(r,escape){
  const k=STEPPE_RUNNER,g=this.g,chance=r.bites===k.bites?k.bleed:r.bites?k.partial:0;
  if(chance&&Math.random()<chance)startReinaBleed(g,'Steppe Runner',{rate:k.rate});
  if(escape)r.set('escape',k.escape);
  else{this.releasePin(r);r.finish('hiss',k.hiss)}
 }
 releasePin(r){
  this.hold=null;const g=this.g,p=g.p;
  p.down=g.frame+16;p.stagger=p.down;p.vy=0;
  this.recover=p.down;this.safe=this.recover+STEPPE_RUNNER.immune;
 }
 paired(r){
  if(this.hold!==r)return false;
  const k=STEPPE_RUNNER,g=this.g;
  this.align(r);
  if(r.state==='escape'){
   if(r.age>=k.escape){
    this.releasePin(r);r.move(r.e.x-r.e.face*52);r.finish('stumble',k.throwStun);
   }
  }else{
   if(r.age>=r.limit&&r.limit<k.hold){this.endMaul(r,true);return true}
   if(r.age>0&&r.age%k.period===0&&r.bites<k.bites){r.bites++;g.ruins.damage(g,k.pin)}
   if(r.age>=k.hold)this.endMaul(r,false);
  }
  return true;
 }
}
function runnerHUD(c,g,pack){
 const r=pack.warning;
 if(r&&pack.warnUntil>g.frame){
  const x=r.e.x-g.ruins.scroll;
  if(x<0||x>W)text(c,x<0?'◀':'▶',x<0?38:W-38,240,36,'#ffcc60','center',true);
 }
 if(pack.hold?.state==='maul'){
  const a=pack.hold;
  round(c,367,102,386,54,10,'#201222ef');
  text(c,'Break free   •   Tap Attack or Jump',560,126,17,'#ffeda4','center',true);
  bar(c,398,138,324,Math.max(0,(a.limit-a.age)/STEPPE_RUNNER.hold),'#ff8055');
 }
}
