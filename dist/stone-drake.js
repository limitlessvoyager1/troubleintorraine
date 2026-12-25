// Asset cache shared by both levels. Plate poses come from the same joints as the body.
const drakeArt={images:new Map(),root:'assets/stone-drake/'};
async function loadStoneDrake(form='normal'){
 if(typeof Image==='undefined')return;
 const a=drakeArt;
 a.ready??=fetch(a.root+'manifest.json').then(r=>r.json());
 const m=a.m=await a.ready;
 await Promise.all([...Object.values(m.moves),...m.layers,...Object.values(m.projectiles??{})].map(def=>{
  const key=def.file.replace('{form}',form);
  if(!a.images.has(key)){
   const im=new Image();im.loaded=new Promise((ok,fail)=>{im.onload=ok;im.onerror=()=>fail(new Error('Stone Drake '+key))});a.images.set(key,im);im.src=a.root+key;
  }
  return a.images.get(key).loaded;
 }));
}
function drakeTile(c,def,i,x,y,w,h,form='normal'){
 const im=drakeArt.images.get(def.file.replace('{form}',form));if(!im?.naturalWidth)return;
 const [cw,ch]=def.cell??drakeArt.m.cell;
 c.drawImage(im,i%def.cols*cw,Math.floor(i/def.cols)*ch,cw,ch,x,y,w,h);
}
function paintStoneDrake(c,g,e,offset){
 const d=e.drake,m=drakeArt.m;if(!m)return;
 const def=m.moves[d.pose]??m.moves.idle;
 const [w,h]=def.cell??m.cell,x=e.x-offset,y=FLOOR-e.y,scale=.886;
 const frame=d.drawing(def),i=Math.floor(frame);
 function draw(j){
  c.save();c.translate(-(def.centerX??m.centerX),-(def.baseline??m.baseline));
  drakeTile(c,def,j,0,0,w,h,d.form);
  c.transform(...def.layers[j]);
  for(const id of [1,2,0]){
   const layer=m.layers[id],[cx,cy]=layer.anchor;
   if(d.plates[id]<60)drakeTile(c,layer,+(d.plates[id]>=30),cx-100,cy-100,200,200);
  }
  c.restore();
 }
 c.save();if(d.state==='defeat')c.globalAlpha=clamp((d.duration-d.age)/30,0,1);
 ellipse(c,x,y,170,13,'#1b101c85');
 c.save();c.translate(x,y);c.scale(e.face*scale,scale);
 draw(i);
 const fade=clamp((frame-i-.74)/.26,0,1);
 if(fade&&i+1<def.frames){c.globalAlpha*=fade;draw(i+1)}
 c.restore();
 if(e.hp>0){
  const top=Math.max(99,y-279);
  round(c,x-82,top,164,12,5,'#211925');bar(c,x-79,top+3,158,e.hp/e.max,d.open?'#ffd77c':'#e5683f');
 }
 d.effects?.(c,offset);
 c.restore();
}

const STONE_DRAKE=Object.freeze({
 // Speeds are px per second. The charge runs like a truck (about 1.5 s for 700 px), well above
 // the slow walk, so dodging it is about timing, not walking away.
 hp:560,body:262,meleeBody:165,walk:48,chargeSpeed:480,turn:40,rest:50,decision:40,angryDecision:32,
 plate:60,armor:.25,storm:1.5,resist:.5,low:.3,slash:352,lunge:120,cut:18,pounce:22,bleed:.4,
 charge:36,fury:24,range:700,overrun:250,crash:120,skid:40,fling:260,
 rear:30,wave:480,aftershock:300,interval:30,waveSpeed:9,near:160,
 // Tail Slam reaches past the body spacing, so a knockdown at standing distance can be followed.
 tail:302,windup:24,slams:4,period:26,immune:90,cooldown:600,
 iceWidth:220,iceReach:600,form:12,iceCD:480,iceLife:360,hotLife:240,learn:600,fall:20,up:60
});
class StoneDrake{
 constructor(g,run,x,left,right){
  this.g=g;this.run=run;this.left=ruinsWorld(left);this.right=ruinsWorld(right);
  this.e={...freshActor(ruinsWorld(x),STONE_DRAKE.hp,-1),kind:'stone-drake',drake:this,
   meleeBody:STONE_DRAKE.meleeBody,metalArmor:false,hasAxe:false};
  this.form=g.currentGem();this.plates=[0,0,0];this.events=[];this.history=[];this.waves=[];
  this.next=this.f+1;this.tailAt=this.safe=this.iceAt=0;this.learned=-Infinity;
  this.move(this.e.x);this.set('idle',60);void loadStoneDrake(this.form);
 }
 get f(){return this.g.frame}
 get age(){return this.f-this.start}
 get angry(){return this.e.hp<this.e.max*STONE_DRAKE.low}
 get open(){return ['stun','crash','rear','belly'].includes(this.state)||this.state==='rise'&&this.age<30}
 get pinned(){return this.state==='windup'||this.state==='slam'}
 // Only the drawing changes. Keep the opening's original start and duration.
 get flinching(){return this.open && this.f-this.flinchAt<12}
 get pose(){
  if(this.flinching)return this.flinchPose;
  if(this.state==='slide')return 'skid';
  return this.state==='rest'?'idle':this.state;
 }
 get done(){return this.state==='defeat'&&this.age>=this.duration}
 get direction(){return Math.sign(this.g.p.x-this.e.x)||this.e.face}
 get distance(){return Math.abs(this.g.p.x-this.e.x)}
 height(x){
  const r=this.run,u=ruinsLocal(x);
  return r.skyscale?r.ground(u):r.ledgeTop(r.areaInfo.stone[0],u);
 }
 move(x){
  this.x=this.e.x=clamp(x,this.left,this.right);
  this.e.floorY=this.e.y=this.height(this.x);
 }
 set(state,duration){
  this.state=state;this.duration=duration;this.start=this.f;
 }
 drawing(def){
  if(this.flinching)return Math.floor((this.f-this.flinchAt)/2);
  const t=this.age;
  if(this.state==='slam')return 12*Math.floor(t/26)+((t%26+13)%26)*12/26;
  if(this.state==='stun')return t%36/3;
  if(this.state==='defeat')return Math.min(11,t/5);
  if(['slash','lunge'].includes(this.state)){
   const hit=this.state==='slash'?18:32;
   return t<=hit?6*t/hit:Math.min(11,6+(t-hit)*5/12);
  }
  if(def.loop)return (t%this.duration)*def.frames/this.duration;
  return clamp(t/Math.max(1,this.duration-1),0,1)*(def.frames-1);
 }
 separate(){
  const p=this.g.p,e=this.e,k=STONE_DRAKE;
  if(this.thrown||this.pinned||p.down>this.f||!e.hp||p.move?.id==='dodge'||p.y-e.y>125||this.distance>=k.body)return;
  const side=this.direction,ground=onFloor(p);
  p.x=clamp(e.x+side*k.body,W+26,W+(this.run.skyscale?this.run.areaInfo.width:W)-26);
  if(this.distance<k.body)this.move(p.x-side*k.body);
  if(ground)p.y=p.floorY=this.height(p.x);
 }
 hurt(raw,element,source){
  const e=this.e,k=STONE_DRAKE,p=this.g.p;
  if(!e.hp||raw<=0)return false;
  const point=Number.isFinite(source?.x)?source.x:p.x+p.face*129;
  // Ground hits from the front land on the shoulder and from behind on the hip; the flank is the
  // middle of the back, reached by jumping attacks and projectiles over the body.
  const local=(point-e.x)*e.face,id=local>90?0:local< -90?2:1;
  const storm=element==='storm'||element==='lightning'||element==='wind',resist=['fire','earth'].includes(element);
  const n=raw*(storm?k.storm:resist?k.resist:1),armor=!this.open&&this.plates[id]<k.plate;
  if(armor){
   this.plates[id]=Math.min(k.plate,this.plates[id]+n);
   if(this.plates[id]>=k.plate){
    this.events.push({plate:id,x:e.x+e.face*(1-id)*88,at:this.f,y:e.y});
    this.g.sound?.('guardParry');
   }
  }
  e.hp=Math.max(0,e.hp-n*(armor&&!storm?k.armor:1));
  this.events.push({at:this.f,x:e.x+e.face*clamp(local,-182,182),y:e.y+118,
   text:resist?'RESIST':storm?'⚡':armor?'CLANK':'',color:storm?'#78efff':this.open?'#ffcf53':armor?'#c1c7da':'#fff6ca'});
  if(e.hp&&this.open){
   this.flinchAt=this.f;
   const inverted=this.state==='belly'||this.state==='rise'&&this.age<27;
   const low=this.state==='rise'||this.state==='rear'&&this.age<14||this.state==='crash'&&this.age<8;
   this.flinchPose=inverted?'flinchBelly':low?'flinchLow':'flinch';
  }
  if(!e.hp&&!this.pinned)this.die();
  return true;
 }
 die(){
  if(this.state==='defeat')return;
  this.set('defeat',114);this.waves=[];this.g.sound?.('ringoDeath');
 }
 effects(c,offset){
  this.paintAttack?.(c,offset);
  for(const q of this.events){
   const t=this.f-q.at,x=q.x-offset,y=FLOOR-q.y;
   if(q.plate!==undefined){
    const u=t/50,dy=u<.58?128*(u/.58)**2:128-34*Math.sin((u-.58)*Math.PI/.42);
    c.save();c.globalAlpha=clamp((50-t)/10,0,1);
    drakeTile(c,drakeArt.m.layers[q.plate],2+Math.min(9,Math.floor(t/5)),x-56+t,y-220+dy,120,120);c.restore();
   }else if(t<23){
    c.save();c.globalAlpha=1-t/23;
    stepGlow(c,x,y,64,55,q.color+'aa');
    for(let i=0;i<10;i++){
     const a=i*2.4,r=4+t*(1+i%4);stroke(c,x+r*Math.cos(a),y+r*Math.sin(a),x+(r+14)*Math.cos(a),y+(r+14)*Math.sin(a),q.color,3);
    }
    if(q.text)text(c,q.text,x,y-55-t*2,20,q.color,'center',true);c.restore();
   }
  }
 }
 walk(){
  const e=this.e,k=STONE_DRAKE;
  if(this.distance<=k.body+1){
   if(this.state!=='idle')this.set('idle',65);return;
  }
  if(this.state!=='walk')this.set('walk',93);
  this.move(e.x+e.face*k.walk/60);
 }
 rest(){this.set('rest',STONE_DRAKE.rest);this.next=this.f+STONE_DRAKE.rest}
 canRun(){
  const r=this.run,x=ruinsLocal(this.x),to=x+this.e.face*Math.min(700,this.distance+250);
  const crosses=s=>s.right>=Math.min(x,to)&&s.left<=Math.max(x,to);
  if([...(r.areaInfo.pools||[]),...(r.pits||[])].some(crosses))return false;
  return r.solids(this.g).some(s=>s.left<=ruinsLocal(this.left)&&s.right>=ruinsLocal(this.right)&&!['lava','crumble','water'].includes(s.kind));
 }
 begin(id){
  const k=STONE_DRAKE,h=this.history;
  if(id==='paw'&&!this.canRun())return false;
  if(h.length===2&&h.every(a=>a===id)){
   if(id==='paw')return false;
   id=id==='rear'?'slash':'rear';
  }
  h.push(id);if(h.length>2)h.shift();
  this.hit=false;
  this.set(id,({paw:this.angry?k.fury:k.charge,slash:k.cut+13,lunge:k.pounce+23,rear:k.rear})[id]);
  this.origin=this.x;this.dir=this.e.face;
  if(id==='paw')this.g.sound?.('drakeGrowl');
  return true;
 }
 decide(){
  const p=this.g.p,k=STONE_DRAKE,d=this.distance,on=onFloor(p),roll=Math.random();
  this.next=this.f+(this.angry?k.angryDecision:k.decision);
  if(d>420&&Math.abs(p.y-this.e.y)<36)return roll<.6&&this.begin('paw');
  // The lunge covers k.lunge, so it is only tried when it can actually reach her.
  if(d>k.slash)return d<=k.slash+k.lunge&&roll<.5&&this.begin('lunge');
  const long=this.closeAt!=null&&this.f-this.closeAt>120;
  if(!on||roll<(long?.5:.55))return this.begin('slash');
  return (long||roll<.85)&&this.begin('rear');
 }
 damage(rate,down=0,stagger=0){
  const g=this.g,p=g.p;
  if(!p.hp||this.safe>this.f||this.run.protected>this.f)return false;
  if(!g.options.heroHP)p.hp=Math.max(0,p.hp-p.max*rate);
  p.flash=this.f+7;g.sound?.('marshThud');
  if(down||stagger){
   p.move=p.leap=g.chargeGesture=g.comboLink=null;
   lowerGuard(g,true);
   if(down){p.downStart=this.f;p.downDir=this.direction;p.down=this.f+down;p.vy=0}
   if(stagger)p.stagger=this.f+stagger;
  }
  return true;
 }
 slash(){
  const g=this.g,p=g.p,k=STONE_DRAKE;
  if(this.direction!==this.dir||this.distance>k.slash||p.y-this.e.y>175||p.move?.id==='dodge')return;
  const block=guarding(g);
  if(block&&p.guardState.pressUntil>this.f){
   parryReina(g,null,this.dir,true);stopReinaBleed(g,'parry');return;
  }
  if(block)guardEffect(g,'guardThud',this.dir);
  if(this.damage(block?.045:.09,0,block?0:15)&&!block&&(this.state==='lunge'||Math.random()<.4))startReinaBleed(g,'Stone Drake');
 }
 quake(){
  const k=STONE_DRAKE;
  this.waves.push({x:this.x+this.e.face*114,at:this.f,range:k.wave});
  if(this.angry)this.waves.push({x:this.x+this.e.face*114,at:this.f+k.interval,range:k.aftershock});
  this.g.sound?.('ringoBoom');this.set('stomp',26);
 }
 waveTick(){
  const g=this.g,p=g.p,k=STONE_DRAKE;
  this.waves=this.waves.filter(q=>{
   const radius=(this.f-q.at)*k.waveSpeed;
   if(radius<0)return true;
   if(radius>=q.range+k.waveSpeed)return false;
   const d=Math.abs(p.x-q.x);
   if(this.sheet&&Math.abs(this.sheet.x-q.x)<=radius+110)this.endIce('shatter');
   if(!q.passed&&d<=radius&&d<=q.range){
    q.passed=true;
    if(onFloor(p)&&p.vy<=0){
     const earth=g.currentGem()==='earth',near=d<=k.near;
     const rate=q.range===k.wave?.10-.05*d/k.wave:.05;
     if(this.damage(rate*(earth?.5:1),near&&!earth?66:0,!near&&!earth?20:0)&&near&&!earth&&this.distance<=k.body+1)
      p.x=this.x+this.direction*k.tail;
    }
   }
   return true;
  });
 }
 chargeTick(){
  const g=this.g,p=g.p,k=STONE_DRAKE;
  const dx=this.dir*k.chargeSpeed*(this.angry?1.15:1)/60;
  const next=this.x+dx;
  const obstacle=this.run.rocks?.some(q=>q.broken===null&&Math.abs(ruinsWorld(q.x)-next-this.dir*238)<=34);
  const edge=ruinsLocal(next)+this.dir*202,limit=this.run.skyscale?this.run.areaInfo.width:W;
  if(obstacle||edge<=0||edge>=limit||next<=this.left||next>=this.right){
   this.set('crash',18);g.sound?.('ringoBoom');return;
  }
  this.move(next);
  if(this.iceContact())return;
  const gap=(p.x-this.x)*this.dir;
  // A cartwheel through the leading edge avoids this pass, even if the
  // long body is still travelling past her when the cartwheel ends.
  if(!this.hit&&gap<=k.body&&gap>=0&&p.move?.id==='dodge')this.hit=true;
  // Carry the cartwheel through the entire body before solid contact resumes.
  if(this.hit&&!this.thrown&&gap>-k.body&&gap<=k.body&&p.move?.id==='dodge'&&p.move.dir===-this.dir)
   p.x=clamp(p.x-this.dir*14,W+26,W+limit-26);
  if(!this.hit&&gap<=k.body&&gap>=0&&p.y-this.e.y<180&&this.damage(.14,84)){
   this.hit=true;this.thrown={x:p.x,at:this.f,dir:this.dir};
  }
  if(Math.abs(this.x-this.origin)>=this.runLength){
   this.origin=this.x;this.set('skid',k.skid);
  }
 }
 fling(){
  const p=this.g.p,q=this.thrown,u=Math.min(1,(this.f-q.at)/30);
  p.x=clamp(q.x+q.dir*STONE_DRAKE.fling*u,W+26,W+(this.run.skyscale?this.run.areaInfo.width:W)-26);
  p.floorY=this.height(p.x);p.y=p.floorY+116*4*u*(1-u);p.vy=p.recoil=0;
  if(u>=1)this.thrown=null;
 }
 layIce(){
  const g=this.g,p=g.p,k=STONE_DRAKE,r=this.run;
  if(g.currentGem()!=='ice'||!onFloor(p)||p.down>this.f||!this.e.hp||this.sheet||this.f<this.iceAt||this.distance>k.iceReach)return false;
  const x=p.x+p.face*k.iceWidth/2,l=ruinsLocal(x)-110,h=l+220;
  if(!r.solids(g).some(s=>s.left<=l&&s.right>=h&&!['lava','water','mud','crumble','bone'].includes(s.kind)))return false;
  for(const a of ['pools','water','mud','pits','bones']){
   const group=r.areaInfo[a];if(Array.isArray(group)&&group.some(s=>(s.right??s[1])>=l&&(s.left??s[0])<=h))return false;
  }
  for(let i=-110;i<=110;i++)if(Math.abs(this.height(x+i)-p.y)>.01)return false;
  this.sheet={x,face:p.face,y:p.y,at:this.f,until:this.f+(r.skyscale?k.iceLife:k.hotLife),learned:this.f-this.learned<k.learn};
  this.iceAt=this.f+k.iceCD;this.fade=null;g.sound?.('iceBodyCrash');return true;
 }
 endIce(kind){
  if(!this.sheet)return;
  this.fade={...this.sheet,at:this.f,kind};this.sheet=null;
  if(kind==='shatter')this.g.sound?.('iceBodyCrash');
 }
 iceContact(){
  const s=this.sheet,k=STONE_DRAKE;
  if(!s||this.f<s.at+k.form||Math.abs(this.x+this.e.face*151-s.x)>110)return false;
  if(s.learned){
   this.set('rear',k.rear);this.learned=this.f;return true;
  }
  this.sliding=this.state==='gallop';this.waves=[];
  if(this.sliding){this.from=this.x;this.to=s.x-this.e.face*41;this.set('slide',19)}
  else{this.endIce('shatter');this.set('slip',k.fall)}
  return true;
 }
 iceTick(){
  const g=this.g,p=g.p,k=STONE_DRAKE,t=this.age,s=this.sheet;
  if(s){
   const fire=g.currentGem()==='fire'&&p.move&&Math.abs(p.x+p.face*124-s.x)<=110&&onFloor(p);
   if(this.f>=s.until||fire||g.projectiles.some(q=>(q.element==='fire'||q.form==='fire')&&Math.abs(q.x-s.x)<=110&&Math.abs(q.y-s.y)<60))this.endIce('melt');
  }
  switch(this.state){
   case 'walk':case 'idle':return this.iceContact();
   case 'slide':
    this.move(this.from+(this.to-this.from)*t/19);
    if(t>=19){this.endIce('shatter');this.set('slip',k.fall)}break;
   case 'slip':if(t>=k.fall)this.set('belly',this.sliding?180:150);break;
   case 'belly':if(t>=this.duration)this.set('rise',k.up);break;
   case 'rise':if(t>=k.up){this.learned=this.f;this.rest()}break;
   default:return false;
  }
  this.separate();return true;
 }
 paintIce(c,offset){
  const s=this.sheet||this.fade;if(!s)return;
  const t=this.f-s.at;if(s.kind&&t>=12)return;
  const key=s.kind||(t<12?'forming':'frost');
  c.save();c.translate(s.x-offset,FLOOR-s.y);c.scale(s.face||1,1);
  drakeTile(c,drakeArt.m.projectiles[key],key==='frost'?Math.floor(t/4)%12:t,-140,-90,280,120);c.restore();
 }
 tryTail(){
  const p=this.g.p,k=STONE_DRAKE;
  if(!p.hp||this.thrown||!(p.down>=this.f+20)||this.distance>k.tail||!onFloor(p)||this.f<this.tailAt)return false;
  this.e.face=this.direction;this.form=this.g.currentGem();this.set('windup',k.windup);
  p.move=p.leap=this.g.comboLink=this.g.chargeGesture=null;lowerGuard(this.g,true);
  p.down=this.f+k.windup+k.slams*k.period+18;this.pinTick();return true;
 }
 pinTick(){
  const g=this.g,p=g.p,k=STONE_DRAKE;
  p.x=this.x+this.e.face*205;p.y=p.floorY=this.e.y;p.vy=p.recoil=0;
  if(this.state==='windup'){
   if(this.age<k.windup)return;
   this.set('slam',k.slams*k.period);
  }
  if(this.age>=this.duration){
   this.tailAt=this.f+k.cooldown;this.safe=this.run.protected=this.f+k.immune;
   p.down=this.f+18;this.rest();if(!this.e.hp)this.die();return;
  }
  if(this.age%k.period===0){
   this.damage(.06);g.sound?.('ringoBoom');
   this.events.push({at:this.f,x:p.x,y:p.y+45,color:'#ffc875'});
  }
 }
 updateAttack(){
  const g=this.g,p=g.p,k=STONE_DRAKE,t=this.age,d=this.distance;
  if(this.pinned){this.pinTick();return true}
  if(this.state==='stomp'&&this.tryTail())return true;
  if(this.iceTick())return true;
  if(d<=k.slash)this.closeAt??=this.f;else this.closeAt=null;
  if(['walk','idle','rest'].includes(this.state)){
   if(this.tryTail())return true;
   if(this.state==='rest'&&t<this.duration){this.separate();return true}
   if(this.direction!==this.e.face)return false;
   if(this.f>=this.next&&this.decide())return true;
   return false;
  }
  switch(this.state){
   case 'paw':
    if(t>=this.duration){this.runLength=Math.min(k.range,d+k.overrun);this.set('gallop',30)}
    break;
   case 'gallop':this.chargeTick();return true;
   case 'skid':
    if(t>=k.skid)this.rest();
    break;
   case 'crash':if(t>=18)this.set('stun',k.crash-18);break;
   case 'stun':if(t>=this.duration)this.rest();break;
   case 'rear':if(t>=k.rear)this.quake();break;
   case 'stomp':if(t>=this.duration)this.rest();break;
   case 'lunge':case 'slash':{
    const lunge=this.state==='lunge',at=lunge?k.pounce+10:k.cut;
    if(lunge&&t>=k.pounce&&t<=at)this.move(this.origin+this.dir*k.lunge*(t-k.pounce)/10);
    if(t===at)this.slash();
    if(t>=this.duration)this.rest();
    break;
   }
  }
  if(!this.thrown)this.separate();
  return true;
 }
 paintAttack(c,offset){
  const x=this.x-offset,y=FLOOR-this.e.y,f=this.f,t=this.age;
  for(const q of this.waves){
   const radius=(f-q.at)*9;if(radius<0)continue;
   for(const dir of [-1,1]){
    const at=q.x+radius*dir,xx=at-offset,yy=FLOOR-this.height(at);
    c.save();c.translate(xx,yy);c.scale(dir,q.range===300?.7:1);
    drakeTile(c,drakeArt.m.projectiles.wave,Math.floor(radius/12)%12,-142,-100,190,132);c.restore();
   }
  }
  if(this.state==='gallop'||this.state==='skid'||this.state==='crash'||this.state==='paw'){
   const dir=this.e.face;
   for(let j=0;j<19;j++){
    const u=((t+j*11)%23)/23,hit=this.state==='crash',front=hit||this.state==='paw';
    const px=x+dir*((front?169:-125)-u*120+j%3*15),py=y-5-Math.sin(u*Math.PI)*(hit?139:32);
    stepGlow(c,px,py,16+26*u,12+20*u,'#ffddad66');
    if(hit)ellipse(c,px,py,6,4,'#51372d');
   }
  }
  if(this.open){
   const at=x+this.e.face*52;
   stepGlow(c,at,y-107,125,80,'#ffcc535e');
   text(c,'BELLY EXPOSED',x,Math.max(125,y-298),14,'#ffe490','center',true);
  }
  if(this.state==='stun')for(let j=0;j<3;j++)text(c,'✦',x+this.e.face*145+52*Math.cos(t*.09+j*2),y-286+13*Math.sin(t*.09+j*2),23,'#ffdb5f','center',true);
  if(['lunge','slash'].includes(this.state)){
   const n=t-(this.state==='lunge'?32:18);
   if(n>=-2&&n<=5){
    c.save();c.translate(x,y);c.scale(this.dir,1);
    for(let j=0;j<3;j++){c.strokeStyle='#ffefbeba';c.lineWidth=4;c.beginPath();c.moveTo(178+j*9,-175);c.quadraticCurveTo(302,-131,349-j*11,-45+n*6);c.stroke()}
    c.restore();
   }
  }
  this.paintIce(c,offset);
 }
 tick(){
  const g=this.g,p=g.p,e=this.e,k=STONE_DRAKE;
  this.events=this.events.filter(q=>this.f-q.at<50);
  if(!e.hp&&!this.pinned){this.die();return}
  if(!this.pinned&&this.form!==g.currentGem()){this.form=g.currentGem();void loadStoneDrake(this.form)}
  e.recoil=e.stagger=e.frozenUntil=e.vy=0;this.move(this.x);this.waveTick();if(this.thrown)this.fling();
  if(this.run.protected>this.f){e.face=this.direction;this.walk();this.separate();return}
  if(this.state==='turn'){
   if(this.age>=k.turn){e.face*=-1;this.set('idle',60)}
  }else if(this.updateAttack?.())return;
  else if(e.face!==this.direction)this.set('turn',k.turn);
  else this.walk();
  this.separate();
 }
}
// Deferred encounters keep the Brute and the pack separate from the Stone Drake.
function tickStoneDrake(g,r){
 if(r.waitDrake){
  if(r.pack?r.pack.actors.length:g.d.hp>0)return;
  r.drakeAt??=g.frame+60;
  if(g.frame<r.drakeAt)return;
  const [x,l,h]=r.waitDrake;
  r.drake=new StoneDrake(g,r,x,l,h);r.waitDrake=null;
  r.drake.e.face=r.drake.direction;r.protected=g.frame+55;
 }
 r.drake?.tick();
}
