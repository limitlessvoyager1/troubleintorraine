// Stoneborne elite. Constructed by an encounter owner only. No level spawns it.
const EARTH_GOLEM = Object.freeze({
  hp: 620, body: 145, meleeBody: 94, height: 310, speed: 1.7, turn: 30,
  decision: 45, enraged: 36, walkAfter: 30, grace: 30, flinch: 14, defeat: 60,
  slow: 120, thaw: 240, freeze: 45, magneticCooldown: 480, flat: 60,
  smash: {name:'Sledgehammer Smash', tell:30, min:60, reach:230, rate:.16, recovery:70},
  swing: {name:'Sledgehammer Swing', tell:26, reach:300, rate:.12, recovery:55},
  crash: {name:'Running Crash', tell:28, speed:6, distance:500, flight:22, radius:142, run:.06, rate:.22, recovery:90},
  combo: {name:'1-2-3 Combo', tell:16, gap:12, reach:170, rates:[.05,.05,.10], recovery:45}
});

class EarthGolem {
  constructor(g,x,{left=W+145,right=2*W-145,ground=()=>0,random=Math.random,
    allies=()=>[],onEvent=()=>{},hp=EARTH_GOLEM.hp}={}) {
    Object.assign(this,{g,left,right,ground,random,allies,onEvent});
    this.e={...freshActor(x,hp,Math.sign(g.p.x-x)||1),kind:'earth-golem',
      earthGolem:this,elite:true,meleeBody:EARTH_GOLEM.meleeBody};
    this.place(x);
    this.next=this.slowUntil=this.iceReady=this.lockUntil=this.magReady=0;
    this.clock=this.walkClock=this.repeat=0;
    this.hitAt=this.coreAt=this.resistAt=-Infinity;
    this.set('walk');
  }
  get dx(){return this.g.p.x-this.e.x}
  get ahead(){return this.dx*this.e.face}
  get altitude(){return this.g.p.y-this.e.floorY}
  get low(){return this.e.hp<this.e.max*.30}
  get frozen(){return this.g.frame<this.lockUntil}
  get slowed(){return this.g.frame<this.slowUntil}
  get flat(){return this.g.frame<this.flatUntil}
  get done(){return this.state==='defeat' && this.age>=EARTH_GOLEM.defeat}
  get armored(){return ['tell','run','flight','combo','recover'].includes(this.state)}
  get exposed(){
    return this.attack==='smash'&&this.state==='tell' ||
      this.attack==='crash'&&this.state==='recover'&&this.age>=30;
  }
  place(x){
    const e=this.e;
    e.x=Math.max(this.left,Math.min(this.right,x));
    e.floorY=e.y=this.ground(e.x);
  }
  set(state){this.state=state;this.age=0}
  safe(){
    const {frame:f,p,ruins}=this.g;
    return !p.hp || ruins?.protected>f || this.flat || p.down>0&&f<p.down+EARTH_GOLEM.grace;
  }
  iceUnique(){
    const f=this.g.frame;
    if(!this.e.hp||f<this.iceReady||this.safe()||this.g.p.stagger>f)return false;
    this.slowUntil=f+EARTH_GOLEM.slow;
    this.iceReady=this.slowUntil+EARTH_GOLEM.thaw;
    this.onEvent('slow');return true;
  }
  hurt(raw,element,dir,source,part=0){
    const {g,e}=this,f=g.frame,k=EARTH_GOLEM;
    if(!e.hp||raw<=0)return false;
    const front=dir?dir===-e.face:this.ahead>=0;
    const core=front&&this.exposed;
    const mult=element==='storm'?1.5:['earth','fire'].includes(element)?.5:1;
    if(mult<1){this.resistAt=f;this.onEvent('RESIST')}
    if(core){this.coreAt=f;this.onEvent('core')}
    const damage=raw*mult*(core?1.5:1);
    if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-damage)*100)/100);
    this.hitAt=e.hurtAt=f;e.flash=f+6;
    this.onEvent('damage',damage);
    if(!e.hp){
      this.set('defeat');this.place(e.x);this.lockUntil=this.slowUntil=0;
      this.onEvent('defeat');return true;
    }
    if(element==='magnetic'&&f>=this.magReady){
      this.lockUntil=f+k.freeze;this.magReady=f+k.magneticCooldown;this.onEvent('freeze');
    }
    const heavy=source?.heavy||source?.charged||source?.finisher||source?.id==='charge'||
      source?.id==='power'||source?.id==='combo'&&part===(source.comboCount??5)-1;
    if(!this.armored&&heavy&&!this.frozen)this.set('flinch');
    return true;
  }
  choose(){
    const d=Math.abs(this.dx),p=this.g.p,k=EARTH_GOLEM;
    const airborne=p.y>(p.floorY??0)+1;
    if(this.ahead>=0&&d<=k.swing.reach&&airborne)return 'swing';
    const busy=p.move&&this.allies().some(a=>a.hp>0&&Math.abs(p.x-a.x)<175);
    if(busy&&d<=300)return 'swing';
    const roll=this.random();
    if(d<=170)return roll<.5?'combo':roll<.8?'smash':null;
    if(d<=300)return roll<.45?'smash':roll<.8?'swing':null;
    if(d>350&&!airborne&&Math.abs(this.altitude)<12&&(busy||roll<.5))return 'crash';
    return null;
  }
  begin(id){
    if(!id||this.safe()||this.frozen||this.armored||!this.e.hp)return false;
    if(this.last===id&&this.repeat>=2)return false;
    this.repeat=this.last===id?this.repeat+1:1;this.last=this.attack=id;
    this.runVictim=false;this.set('tell');this.onEvent(id);
    this.source={owner:this.e,unblockable:id==='smash'||id==='crash'};
    if(this.source.unblockable)warnGuard(this.g,this.e,this.source);
    return true;
  }
  hit(name,rate,{follow=false,force=0,launch=0,breakGuard=false}={}){
    const {g,e}=this,p=g.p;
    if(this.safe()&&!(follow&&this.runVictim&&p.down>g.frame&&p.hp>0&&!(g.ruins?.protected>g.frame)))return false;
    const source={...this.source,breakGuard};
    const landed=g.applyDamage('hero',p.max*rate,force,e.face,name,launch,'normal',0,source);
    // A successful dodge can consume an attack without ever damaging Reina.
    if(!landed||p.guardState?.blockAt===g.frame||p.hurtAt!==g.frame)return false;
    this.onEvent('contact',name);return true;
  }
  down(flat){
    const {g,e}=this,p=g.p,f=g.frame;
    p.move=p.leap=g.chargeGesture=g.comboLink=null;
    p.fallAt=f;p.fallDir=e.face;p.down=f+(flat?EARTH_GOLEM.flat:49);
    p.y=p.floorY??0;p.vy=p.recoil=p.speed=0;
    if(flat){this.flatUntil=p.down;p.stagger=p.down;this.onEvent('flatten')}
  }
  recover(){
    this.set('recover');this.onEvent('recover',this.attack);
  }
  impact(){
    const k=EARTH_GOLEM[this.attack],d=this.ahead,y=this.altitude;
    if(this.attack==='combo'){this.set('combo');this.punch(0);return}
    if(this.attack==='crash'){
      this.set('run');this.traveled=0;return;
    }
    if(this.attack==='smash'){
      this.impactX=this.e.x+this.e.face*155;this.impactAt=this.g.frame;
      this.wave=this.low;
      if(d>=k.min&&d<=k.reach&&y>=-35&&y<220&&this.hit(k.name,k.rate))this.down(true);
      else if(this.wave&&Math.abs(d-155)<=120&&Math.abs(y)<=4)
        this.hit('Smash Shockwave',.04);
      this.g.sound?.('statueFall');
    }else if(d>=0&&d<=k.reach&&y>=-45&&y<390){
      const v=Math.sqrt(2*this.g.jumpGravity()*260);
      if(this.hit(k.name,k.rate,{force:280,launch:v})){
        this.g.p.vy=v;this.g.p.recoil=0;
        this.launch={x:this.g.p.x,dir:this.e.face,at:this.g.frame};
      }
    }
    this.recover();
  }
  punch(i){
    const k=EARTH_GOLEM.combo;
    if(this.ahead>=0&&this.ahead<=k.reach&&Math.abs(this.altitude)<147)
      this.hit(i===2?'Stone Cross':'Stone Jab',k.rates[i],{breakGuard:i===2,force:i===2?395:0});
    this.g.sound?.('ringoSwing');
    if(i===2)this.recover();
  }
  run(){
    const k=EARTH_GOLEM.crash,e=this.e;
    const prev=e.x;
    this.place(prev+e.face*Math.min(k.speed,k.distance-this.traveled));
    this.traveled+=Math.abs(e.x-prev);
    if(this.ahead>=-6&&this.ahead<=EARTH_GOLEM.body&&Math.abs(this.altitude)<130&&
       this.hit('Charging Golem',k.run)){
      this.runVictim=true;this.down(false);
    }
    if(this.traveled>=k.distance||this.ahead<=0||this.runVictim||e.x===prev){
      this.takeoff=e.x;
      const target=this.runVictim?this.g.p.x:e.x+e.face*95;
      this.landing=Math.max(this.left,Math.min(this.right,target));
      this.set('flight');this.onEvent('jump');
    }
  }
  flight(){
    const k=EARTH_GOLEM.crash,t=Math.min(1,this.age/k.flight);
    this.place(this.takeoff+(this.landing-this.takeoff)*t);
    this.e.y+=Math.sin(Math.PI*t)*104;
    if(t<1)return;
    this.e.y=this.e.floorY;
    if(Math.abs(this.dx)<=k.radius&&Math.abs(this.altitude)<134&&
       this.hit(k.name,k.rate,{follow:true}))this.down(true);
    this.impactX=this.e.x;this.impactAt=this.g.frame;this.wave=false;
    this.g.sound?.('statueFall');this.recover();
  }
  walk(){
    const k=EARTH_GOLEM;
    if(Math.abs(this.dx)<=k.body||this.ahead<0)return;
    this.place(this.e.x+this.e.face*Math.min(k.speed,this.ahead-k.body));
    if(++this.walkClock%20===0){
      this.g.fx('dust',this.e.x,this.e.y,{life:14,dir:-this.e.face});this.g.sound?.('statueStep');
    }
  }
  step(){
    const k=EARTH_GOLEM;
    this.clock++;this.age++;
    switch(this.state){
      case 'defeat':return;
      case 'turn':
        if(this.age>=k.turn){this.e.face=Math.sign(this.dx)||this.e.face;this.set('walk')}
        return;
      case 'flinch':if(this.age>=k.flinch)this.set('walk');return;
      case 'tell':
        if(this.attack==='crash'&&[7,19].includes(this.age))this.g.sound?.('statueStep');
        if(this.age>=k[this.attack].tell)this.impact();
        return;
      case 'combo':if(this.age%k.combo.gap===0)this.punch(this.age/k.combo.gap);return;
      case 'run':return this.run();
      case 'flight':return this.flight();
      case 'recover':
        if(this.age>=k[this.attack].recovery){
          this.next=this.clock+k.walkAfter;this.set('walk');
        }
        return;
    }
    if(this.ahead<0)return this.set('turn');
    if(this.clock>=this.next&&!this.safe()){
      this.next=this.clock+(this.low?k.enraged:k.decision);
      const choice=this.choose();
      if(this.begin(choice))return;
      // Do not strand the AI repeating an ineligible attack at one distance.
      if(choice&&this.repeat>=2&&choice===this.last&&this.ahead<=k.swing.reach&&this.altitude<=1){
        if(this.begin(choice==='smash'?'swing':'smash'))return;
      }
    }
    this.walk();
  }
  tick(){
    const {e,g}=this;
    if(!e.hp){this.age++;return}
    if(g.ruins?.protected>g.frame&&this.state!=='walk'){
      this.set('walk');this.place(e.x);this.runVictim=false;
    }
    if(this.launch){
      const {x,dir,at}=this.launch,p=g.p,t=Math.min(1,(g.frame-at)/36);
      if(g.ruins?.protected>g.frame||!p.hp||p.down>g.frame)this.launch=null;
      else{
        p.x=Math.max(this.left-EARTH_GOLEM.body+1,Math.min(this.right+EARTH_GOLEM.body-1,x+dir*260*t*(2-t)));
        if(t===1)this.launch=null;
      }
    }
    if(this.frozen)return;
    // Integer fifths avoid drift in long sequences of slowed attacks.
    this.credit=(this.credit??0)+(this.slowed?3:5);
    if(this.credit>=5){this.credit-=5;this.step()}
  }
  separate(){
    const p=this.g.p,k=EARTH_GOLEM;
    if(!this.e.hp||this.flat||this.state==='run'||this.state==='flight'||
       p.move?.id==='dodge'||p.down>this.g.frame||this.altitude>105)return;
    const dir=Math.sign(this.dx)||this.e.face;
    if(Math.abs(this.dx)<k.body){
      p.x=Math.max(this.left-k.body+1,Math.min(this.right+k.body-1,this.e.x+dir*k.body));
    }
  }
}

const earthGolemArt={images:new Map()};
async function loadEarthGolem(){
  if(typeof Image==='undefined')return;
  const art=earthGolemArt,root='assets/earth-golem/';
  return art.ready??=(async()=>{
    const res=await fetch(root+'manifest.json');
    if(!res.ok)throw Error('Missing Earth Golem manifest');
    const m=await res.json();
    for(const [id,d] of Object.entries(m.moves)){
      const image=new Image();image.src=root+d.file;
      try{await image.decode()}catch(error){throw Error(d.file+": "+error)}
      art.images.set(id,image);
    }
    art.manifest=m;
  })().catch(err=>{art.ready=null;throw err});
}
function earthGolemPose(h){
  const t=h.age,a=h.attack,k=EARTH_GOLEM,f=h.g.frame;
  const phase=(name,i,n)=>[name,Math.min(11,i*12/n)];
  switch(h.state){
    case 'tell':
      if(a==='crash')return phase('stamp',t,k.crash.tell);
      if(a==='combo')return t<11?phase('raise',t,11):['jab',t-11];
      if(a==='smash')return t<20?phase('lift',t,20):phase('smash',t-20,10);
      return t<15?phase('lower',t,15):phase('swing',t-15,11);
    case 'run':return ['run',t/1.8];
    case 'flight':return t<10?phase('jump',t,10):phase('flop',t-10,12);
    case 'combo':return [['jab','second','cross'][Math.floor((t+5)/12)],(t+5)%12];
    case 'recover':
      if(a==='smash')return t<52?phase('stuck',t,52):phase('wrench',t-52,18);
      if(a==='crash')return t<30?phase('prone',t,30):phase('push',t-30,60);
      if(a==='combo')return t<7?['cross',t+5]:phase('relax',t-7,38);
      return phase('follow',t,k.swing.recovery);
    case 'turn':return phase('turn',t,k.turn);
    case 'defeat':return phase('defeat',t,47);
    case 'flinch':return phase('flinch',t,k.flinch);
    default:
      if(f-h.hitAt<12&&!h.frozen)return ['hit',f-h.hitAt];
      if(Math.abs(h.dx)<=k.body)return ['idle',h.clock/5];
      return ['walk',h.walkClock*12/40];
  }
}
function earthGolemCell(c,name,time,x,y,face,scale){
  const m=earthGolemArt.manifest,d=m.moves[name],img=earthGolemArt.images.get(name);
  const [w,height]=d.cell??m.cell,idx=Math.floor(time)%d.frames;
  c.save();c.translate(x,y);c.scale(scale*face,scale);
  const draw=i=>c.drawImage(img,i%d.cols*w,Math.floor(i/d.cols)*height,w,height,
      -(d.centerX??m.centerX),-(d.baseline??m.baseline),w,height);
  draw(idx);
  if(time%1>.76&&(d.loop||idx<d.frames-1)){
    c.globalAlpha*=(time%1-.76)/.24;draw((idx+1)%d.frames);
  }
  c.restore();
  return d.anchors?.[idx];
}
function paintEarthFlattened(c,h,offset){
  if(!earthGolemArt.manifest)return false;
  const g=h.g,p=g.p,t=EARTH_GOLEM.flat-(h.flatUntil-g.frame);
  const name=(t<42?'flatten-':'dizzy-')+g.currentGem();
  if(!earthGolemArt.images.has(name))return false;
  earthGolemCell(c,name,t<42?t*12/42:(t-42)*12/18,p.x-offset,FLOOR-p.y,p.face,166/216);
  return true;
}
function paintEarthGolem(c,h,offset){
  if(h.done||!earthGolemArt.manifest)return;
  const {g,e}=h,x=e.x-offset,y=FLOOR-e.y,base=FLOOR-e.floorY,f=g.frame;
  const [id,t]=earthGolemPose(h);
  c.save();
  if(!e.hp)c.globalAlpha=Math.min(1,(EARTH_GOLEM.defeat-h.age)/14);
  ellipse(c,x,base,122,13,'#2a192c66');
  if(h.state==='flight'){
    const land=h.landing-offset;
    ellipse(c,land,FLOOR-h.ground(h.landing),EARTH_GOLEM.crash.radius,17,'#41193497');
    c.strokeStyle='#ffc769';c.lineWidth=3;c.stroke();
  }
  c.save();
  if(e.hp&&f-h.hitAt<5)c.filter='brightness(1.85)';
  else if(h.slowed)c.filter='sepia(40%) hue-rotate(155deg) saturate(175%)';
  const [hx,hy,angle,cx,cy]=earthGolemCell(c,id,t,x,y,e.face,1/1.08);
  c.restore();
  c.save();c.translate(x,y);c.scale(e.face,1);
  if(h.frozen){
    c.save();c.translate(hx,hy);c.rotate(angle);
    c.shadowColor='#b200ff';c.shadowBlur=14;c.strokeStyle='#e19bff';c.lineWidth=5+Math.sin(f*.45);
    for(const [u,v] of [[9,-31],[22,-74],[34,-111],[-6,22]]){
      c.beginPath();c.moveTo(u-13,v-4);c.lineTo(u+13,v+4);c.stroke();
    }
    c.restore();
  }
  if(e.hp&&(h.low||h.exposed||f-h.coreAt<9)){
    const radius=f-h.coreAt<9?75:43+10*Math.sin(f*.28);
    const light=c.createRadialGradient(cx,cy,0,cx,cy,radius);
    light.addColorStop(0,'#fffacd');light.addColorStop(.44,'#ffa514ac');light.addColorStop(1,'#ff620000');
    c.fillStyle=light;c.fillRect(cx-radius,cy-radius,radius*2,radius*2);
    if(h.low){
      c.beginPath();c.moveTo(cx,cy);c.lineTo(cx-25,cy-8);c.lineTo(cx-39,cy+3);c.lineTo(cx-59,cy-16);
      c.strokeStyle='#ffbf46';c.lineWidth=2;c.stroke();
    }
  }
  c.restore();
  const age=f-h.hitAt;
  if(age<16)for(let j=0;j<9;j++){
    c.fillStyle=j%2?'#765e48':'#b7a682';
    c.fillRect(x+e.face*(60+age*(j-3)),y-173+j*8-age*(8-j)+age*age*.42,5+j%4,6);
  }
  const shock=f-h.impactAt;
  if(shock<24){
    c.save();c.translate(h.impactX-offset,base);c.globalAlpha*=1-shock/24;
    for(const sign of [-1,1]){
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=6;i++)c.lineTo(i*sign*19,(i%2?6:-6));
      c.strokeStyle='#412a22';c.lineWidth=4;c.stroke();
      if(h.wave){
        c.strokeStyle='#ffc961';c.lineWidth=7;c.beginPath();
        c.arc(sign*Math.min(120,shock*10),0,22,Math.PI,2*Math.PI);c.stroke();
      }
    }
    c.restore();
  }
  if(f-h.resistAt<26)text(c,'RESIST',x,y-275-(f-h.resistAt),19,'#fff5b3','center',true);
  c.restore();
}
function paintEarthGolemBar(c,h){
  if(h.done)return;
  const e=h.e;
  round(c,718,17,380,74,9,'#151c23ef');
  text(c,'EARTH GOLEM   ·   ELITE',735,42,15,'#ffd787','left',true);
  text(c,Math.ceil(e.hp)+' / '+e.max,1080,42,13,'#fff2dc','right',true);
  bar(c,735,53,346,e.hp/e.max,h.frozen?'#bc73ff':h.slowed?'#73dcff':h.low?'#ff7749':'#eda945');
  const hint=h.frozen?'MAGNETIC LOCK':h.exposed?'CORE EXPOSED':h.state==='tell'?EARTH_GOLEM[h.attack].name:'';
  if(hint)text(c,hint,906,113,16,'#ffebb3','center',true);
}
