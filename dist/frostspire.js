// Frostspire Mountain. Trail heights and artwork share the same profile.
const FROST_ROOMS=[
 ['Golden Larch Pass',104,1],
 ['Cascade Path',143,2,{rams:[786]}],
 ['The Sealed Spring',42,0,{cache:675}],
 ['The Last Lodge',88,3,{rams:[849]}],
 ['Amethyst Hollow',113,0,{gate:648,to:15}],
 ['Windrope Gorge',81,4],
 ['Silverpine Woods',132,5,{rams:[594,912]}],
 ['Razorback Ridge',164,6,{steps:[364,622]}],
 ['The Blue Vault',67,0,{cache:573}],
 ['Bellwatch',87,7,{rams:[680,937]}],
 ['The Howling Teeth',157,8,{rams:[565,893]}],
 ['Cathedral of Ice',134,0,{gate:631,to:16}],
 ['The Fallen Warden',72,9,{steps:[370,716]}],
 ['Whiteout Ascent',153,10,{rams:[634,967]}],
 ['Temple of the First Frost',0,11,{boss:true}],
 ['Jadefall Grotto',54,0,{secret:true,to:7}],
 ['Moonshard Hollow',72,0,{secret:true,to:13}]
].map(([name,rise,snow,props],i)=>({name,rise,snow,...props,screen:i+1}));
const FROST_ART=Object.fromEntries([...FROST_ROOMS.map((a,i)=>String(i)), 'wall','chest','door','shelf','guard','raise','slam','fallen','vortex','heat'].map(k=>[k,{src:'assets/frost-'+k+'.webp'}]));
FROST_ART.splashReina={src:'assets/splash-reina.png'};
FROST_ART.construct={src:'assets/construct.png'};
function frostHeight(a,x){
 const u=clamp(x/W,0,1);
 return a.rise*u+(a.screen===6?-43:Math.sin(a.screen)*a.rise*.13)*Math.sin(Math.PI*u);
}
class FrostRun extends RuinsRun{
 get frost(){return true;}
 get areas(){return FROST_ROOMS;}
 enter(g,index){
  super.enter(g,index,82);
  const a=this.areaInfo;
  this.path=ruinsStone(0,W);this.shelves=(a.steps||[]).map((x,i)=>ruinsStone(x,x+157,this.h(x)+103+i*31));
  this.passage=null;this.arrive=-999;this.cast=null;this.burst=-999;this.melt=-999;this.collected=false;this.ready=0;this.started=g.frame;
  this.ice=a.cache||a.gate;this.station=this.ice?'fire':a.rams||a.boss?'ice':null;
  this.footprints=[];this.board=null;
  g.p.floorY=g.p.y=this.h(82);this.entry.y=this.safe.y=g.p.y;
  for(const [i,x] of (a.rams||[]).entries()){
   const e=makeMountainRam(g,ruinsWorld(x));e.floorY=e.y=this.h(x);
   if(!i)g.d=e;else g.extraGuards.push(e);
  }
  if(a.boss)g.d={...freshActor(ruinsWorld(841),520,-1),kind:'dwarf',hasAxe:false,metalArmor:false,
   elementRules:true,weaknesses:['fire'],golem:construct()};
 }
 h(x){return frostHeight(this.areaInfo,x);}
 solids(){return [this.path,...this.shelves];}
 ledgeTop(s,x){return s===this.path?this.h(x):s.top;}
 travel(g,p,x){return clamp(x,W+35,W*2-30);}
 floor(g,p,next){
  const x=ruinsLocal(p.x),h=this.h(x);
  let y=h;
  for(const s of this.shelves)if(x>=s.left&&x<=s.right&&p.y>=s.top-.1&&next<=s.top&&p.vy<=0)y=s.top;
  if(onFloor(p)&&p.vy===0&&Math.abs(p.y-y)<7)p.y=y;
  p.floorY=y;
 }
 invoke(g){
  const form=g.currentGem(),p=g.p,x=ruinsLocal(p.x);
  if(this.cast||p.move||p.hp<=0||p.down>g.frame||p.stagger>g.frame||this.respawn||!onFloor(p))return false;
  if(form==='fire'&&this.areaInfo.boss&&g.d.hp){
   const b=g.d.golem;
   p.face=Math.sign((b.bomb||g.d).x-p.x)||1;
   this.cast={start:g.frame,fire:true,boss:true,bomb:b.bomb};g.sound?.('spiritCharge');return true;
  }
  if(form==='fire'&&this.ice&&this.melt<0&&Math.abs(x-this.ice)<355){
   p.face=Math.sign(this.ice-x)||1;this.cast={start:g.frame,fire:true};g.sound?.('spiritCharge');return true;
  }
  if(form==='ice'&&this.areaInfo.snow&&g.frame>=this.ready){
   this.cast={start:g.frame};this.ready=g.frame+600;g.sound?.('spiritCharge');return true;
  }
  return false;
 }
 tick(g,update){
  const a=this.areaInfo,p=g.p,f=g.frame;
  if(g.d?.golem&&f-g.d.golem.crushed<92){
   const b=g.d.golem;
   p.x=b.fromX+(b.landX-b.fromX)*splashRecoil(f-b.crushed);
   p.y=p.floorY;p.vy=p.speed=p.recoil=0;return;
  }
  if(this.passage){
   const q=this.passage,t=clamp((f-q.start)/40,0,1);
   p.x=q.from+(ruinsWorld(a.gate)-q.from)*t;p.y=p.floorY=this.h(ruinsLocal(p.x));p.distance+=2;
   if(t===1){this.enter(g,a.to);this.arrive=f;this.up=true;}
   return;
  }
  if(this.respawn){this.recover(g);return;}
  if(p.hp<=0){this.cast=null;this.respawn={start:f,kind:'defeat',death:true,to:this.entry};return;}
  if(p.stagger>f||p.down>f||this.cast&&g.currentGem()!==(this.cast.fire?'fire':'ice'))this.cast=null;
  if(this.cast){
   const t=f-this.cast.start;
   p.speed=0;
   if(this.cast.fire){
    if(this.cast.boss){
     const b=g.d.golem;
     if(this.cast.bomb){
      if(t>=28&&b.bomb===this.cast.bomb){b.bomb=null;b.note='BOMB MELTED';b.notice=f+57;g.sound?.('hyochuShatter');this.cast=null;}
      else if(!b.bomb)this.cast=null;
     }else if(t>=10&&t%8===2)strikeConstruct(g,g.d,g.ragingFlames?6:4,'fire',{coreHit:true});
    }else if(t===23){this.melt=f;g.sound?.('hyochuShatter');}
    if(t>=58)this.cast=null;
   }else{
    if(t===15){
     this.burst=f;this.dir=p.face;this.source=[ruinsLocal(p.x)+p.face*54,FLOOR-p.y-131];g.sound?.('hyochuCreak');
     for(const e of g.visibleEnemies()){
      if(e.ram){e.ram.move=null;e.ram.waves=[];}
      if(e.golem){strikeConstruct(g,e,32,'ice');continue;}
      g.applyIceFreeze(e,150,'blizzard');e.blizzard=true;

     }
    }
    if(t>=61)this.cast=null;
   }
  }else update();
  p.x=this.travel(g,p,p.x);
  const x=ruinsLocal(p.x),up=g.input.y<-.5;
  if(a.boss&&up&&!this.up&&x<108&&onFloor(p))g.activate("fire");
  else if(up&&!this.up&&this.station&&x<207&&onFloor(p))g.activate(this.station);
  if(this.melt>=0&&f-this.melt>=36&&Math.abs(x-this.ice)<83){
   if(a.cache&&!this.collected){this.collected=true;p.hp=Math.min(p.max,p.hp+35);g.sound?.('ruinsGate');}
   if(a.gate&&up&&!p.move&&onFloor(p)){
    this.passage={start:f,from:p.x};p.face=Math.sign(a.gate-x)||p.face;
    p.speed=0;g.sound?.('ruinsGate');return;
   }
  }
  this.up=up;
  if(a.snow&&onFloor(p)&&Math.abs(p.speed)>50&&f%7===0)this.footprints.push([x,p.y,f]);
  this.footprints=this.footprints.filter(v=>f-v[2]<95);
  if(a.boss){
   if(!g.d.hp&&!this.done){this.done=true;this.cleared.add(this.area);g.sound?.('ruinsGate');}
   if(g.d.hp&&g.d.golem.mode!=='crash'&&g.d.golem.lift<80&&Math.abs(g.d.x-p.x)<114&&p.y<185)p.x=this.travel(g,p,g.d.x+(p.x>g.d.x?114:-114));
  }else if(x>1050&&onFloor(p)&&!this.cast){this.cleared.add(this.area);this.enter(g,a.secret?a.to:this.area+1);}
 }
}
const SPLASH_IMPACT=82; // 36 frames to aim, 46 to dive.
function construct(){
 return {mode:'walk',age:0,still:0,shots:[],rage:0,lock:0,hits:0,rest:{},lift:0,open:false,trail:[],face:-1};
}
function stance(b,m){
 b.mode=m;b.age=0;b.open=false;b.lift=0;b.hit=false;
}
function strikeConstruct(g,e,raw,el,source){
 if(e.hp<=0)return false;
 const b=e.golem,f=g.frame;
 const core=b.open&&(source?.coreHit||Math.abs((source?.y??g.p.y+103)-219)<48&&Math.abs((source?.x??g.p.x)-e.x)<220);
 let dmg=raw*(el==='ice'?-1:el==='fire'?1.8:b.open?1:.22);
 if(core&&dmg>0)dmg*=1.25;
 if(b.mode==='knee'&&dmg>0)dmg*=1.6;
 if(!g.options.trollHP)e.hp=clamp(e.hp-dmg,0,e.max);
 b.note=dmg<0?'ICE ABSORBED':core?'CORE  +25%':b.mode==='knee'?'VULNERABLE':el==='fire'?'FIRE WEAKNESS':'';
 b.notice=f+36;b.flash=f+5;
 if(!e.hp){stance(b,'dead');b.shots=[];b.bomb=null;g.sound?.('hyochuShatter');return true}
 if(el==='fire'&&!core&&b.mode!=='knee'&&f>=b.lock)b.pending=true;
 if(core&&dmg>0){
  b.hits=f-b.lastHit<65?b.hits+1:1;b.lastHit=f;
  if(b.hits>=4){stance(b,'knee');b.pending=false;b.hits=0;g.sound?.('ruinsSlab')}
 }
 return true;
}
function chooseConstruct(b,f,d,air,ice){
 const choices=[
 ['crash',air?110:ice&&d<340?90:28],
 ['bomb',ice||b.bomb?-1:d<255?98:0],
 ['beam',ice?-1:b.still>26&&d>250?96:d>255?34:0],
 ['slide',d>360?85:d>205?43:0]
 ];
 return choices.filter(([m,s])=>s>0&&!(b.rest[m]>f)).sort((a,z)=>z[1]-a[1])[0]?.[0];
}
function tickIceGolem(g,e){
 const b=e.golem,p=g.p,f=g.frame;
 e.y=e.floorY=e.vy=e.recoil=0;
 if(!e.hp||g.options.ai==='idle'||p.hp<=0)return;
 const dx=p.x-e.x,d=Math.abs(dx),dir=Math.sign(dx)||-1,hot=f<b.rage;
 b.still=Math.abs(p.x-b.prev)<1?b.still+1:0;b.prev=p.x;
 function hit(n,name,ice=false,freeze=false){
  if(ice&&g.currentGem()==='ice'){b.note='IMMUNE';b.notice=f+42;return;}
  const landed=g.applyDamage('hero',n*(hot?1.32:1),ice?110:430,dir,name,ice?0:160,ice?'ice':'normal');
  if(landed&&freeze&&Math.random()<.85){
   p.stagger=Math.max(p.stagger||0,f+84);b.frozen=f+84;
  }
  return landed;
 }
 if(f-b.crushed<216&&['walk','recover'].includes(b.mode))b.age=0;
 if(!(f-b.crushed<216)&&b.pending&&['walk','recover'].includes(b.mode)){
  b.pending=false;b.rage=f+335;b.lock=f+480;stance(b,'roar');g.sound?.('ruinsSlab');
  if(typeof AudioContext!=='undefined'&&navigator.userActivation.hasBeenActive){
   const a=construct.audio??=new AudioContext(),o=a.createOscillator(),v=a.createGain(),t=a.currentTime;
   o.type='sawtooth';o.frequency.setValueAtTime(91,t);o.frequency.exponentialRampToValueAtTime(29,t+.82);
   v.gain.setValueAtTime(.08,t);v.gain.exponentialRampToValueAtTime(.001,t+.84);o.connect(v).connect(a.destination);o.start();o.stop(t+.86);
  }
 }
 const m=b.mode,old=b.age,t=b.age+=hot&&m!=='roar'&&m!=='knee'?1.35:1;
 const crossed=n=>old<n&&t>=n;
 if(m==='walk'){
  e.face=dir;
  if(d>205&&!(f-b.crushed<216))e.x+=dir*(hot?1.75:1.04);
  if(t>43){
   const next=chooseConstruct(b,f,d,p.y>65,g.currentGem()==='ice');
   if(next){b.rise=null;stance(b,next);b.rest[next]=f+({beam:235,bomb:270,crash:230,slide:195})[next];b.target=p.x;}
  }
 }else if(m==='beam'){
  b.open=t<91;
  if(t<45)b.angle=Math.atan2(p.y+74-219,dx);
  if(crossed(58))g.sound?.('hyochuShatter');
  if(t>=58&&t<84&&!b.hit){
   const y=p.y+74-219,u=Math.cos(b.angle),v=Math.sin(b.angle);
   if(dx*u+y*v>0&&Math.abs(dx*v-y*u)<38+45*Math.abs(u)){hit(21,'Glacial ray',true,true);b.hit=true}
  }
  if(t>94)stance(b,'recover');
 }else if(m==='bomb'){
  b.open=t<62;
  if(crossed(33))b.bomb={x:e.x,y:219,v:e.face*5,start:f};
  if(t>66)stance(b,'recover');
 }else if(m==='slide'){
  if(t>32){
   b.trail.push([e.x,f]);e.x+=e.face*(t-old)*14;
   if(Math.abs(p.x-e.x)<153&&p.y<179&&!b.hit){hit(26,'Glacial charge');b.hit=true}
   if(t>94||e.x<W+160||e.x>2*W-160)stance(b,'recover');
  }
 }else if(m==='crash'){
  if(t<36)b.target=p.x;
  if(t>=36&&t<SPLASH_IMPACT){
   const u=(t-36)/(SPLASH_IMPACT-36);b.lift=167*4*u*(1-u);
   e.x+=(b.target-e.x)*.117;
  }
  if(crossed(SPLASH_IMPACT)){
   b.lift=0;g.sound?.('iceBodyCrash');g.sound?.('hyochuShatter');
   b.impact=f;b.marks??=[];b.marks.push(ruinsLocal(e.x));if(b.marks.length>5)b.marks.shift();
   b.hit=Boolean(Math.abs(p.x-e.x)<174&&p.y<152&&hit(31,'Body crash'));
   b.rise=SPLASH_IMPACT+(b.hit?42:117);
   if(b.hit){
    b.crushed=f;b.side=dir;
    b.fromX=p.x;b.bossX=e.x;
    b.landX=clamp(p.x+dir*Math.max(0,215-Math.abs(e.x-p.x)),W+115,2*W-115);
    b.restX=b.landX-dir*369;
    if(b.restX<W+148||b.restX>2*W-148){
     b.restX=clamp(b.restX,W+148,2*W-148);
     b.landX=b.restX+dir*369;
    }
    p.y=p.floorY;p.vy=p.recoil=p.speed=0;p.move=null;
    p.down=f+108;p.stagger=f+108;p.fallDir=dir;g.ruins.cast=null;
   }
   for(let i=0;i<11;i++)b.shots.push({x:W+54+i*101,y:655,vx:0,vy:-12,delay:(b.hit?144:24)+(i*13)%37,rain:true,warn:f+(b.hit?108:0)});
  }
  if(b.hit)e.x=b.bossX+(b.restX-b.bossX)*splashRecoil(f-b.crushed);
  if(t>=(b.rise??(SPLASH_IMPACT+117))+33)stance(b,'recover');
 }else if(t>({knee:119,roar:55,recover:29})[m])stance(b,'walk');
 e.x=clamp(e.x,W+148,2*W-148);
 b.trail=b.trail.filter(q=>f-q[1]<85);
 const q=b.bomb;
 if(q){
  const age=f-q.start;q.y=Math.max(42,219-age*age*.19);
  if(q.y>42)q.x=clamp(q.x+q.v,W+35,2*W-35);
  if(age>=102){
   for(let i=0;i<24;i++){let a=i*Math.PI/12;b.shots.push({x:q.x,y:q.y,vx:10*Math.cos(a),vy:10*Math.sin(a),delay:0})}
   b.bomb=null;g.sound?.('hyochuShatter');
  }
 }
 b.shots=b.shots.filter(q=>{
  if(q.delay-->0)return true;
  q.x+=q.vx;q.y+=q.vy;
  if(f-b.crushed<104&&Math.abs(q.x-p.x)<34)return q.y>0;
  if(Math.abs(q.x-p.x)<(q.rain?29:34)&&Math.abs(q.y-p.y-74)<82){if(!(b.shardLock>f))hit(q.rain?11:14,q.rain?'Icicle':'Ice bomb',true);b.shardLock=f+18;return false}
  return q.y>-20&&q.y<700&&q.x>W&&q.x<2*W;
 });
}
// A short impact recoil keeps the prone sprites apart, even against either wall.
function splashRecoil(age){return 1-(1-clamp(age/12,0,1))**3;}
function splashTilt(b){
 if(b.mode==='dead')return 1;
 if(b.mode!=='crash')return 0;
 const u=clamp(Math.min((b.age-42)/(SPLASH_IMPACT-46),1-((b.age-(b.rise??(SPLASH_IMPACT+117)))/33)),0,1);
 return u*u*(3-2*u);
}
function chestHeight(b){
 return b.lift+219-143*splashTilt(b)-(b.mode==='knee'?49:b.mode==='slide'?18:0);
}
function splashReina(c,g){
 const b=g.d?.golem,age=g.frame-b?.crushed;
 if(!(age>=0&&age<92))return false;
 const x=ruinsLocal(g.p.x);
 c.save();c.translate(x,FLOOR+9);c.scale(-b.side,1);
 ellipse(c,0,0,100,6,'#000000aa');
 const img=art.frost.splashReina.image;
 c.drawImage(img,-108,-60,216,72);
 c.restore();return true;
}
function paintIceGolem(c,g,e){
 const b=e.golem,f=g.frame,m=b.mode,t=b.age,x=ruinsLocal(e.x),y=FLOOR-b.lift,hot=f<b.rage;
 const prone=splashTilt(b);
 const raise=m==='roar'?Math.sin(t/55*Math.PI)**.45:0;
 const walk=m==='walk'?Math.sin(f*.13):0;
 c.save();
 for(const [a,s] of b.trail){
  c.globalAlpha=1-(f-s)/85;ellipse(c,ruinsLocal(a),FLOOR,154,10,'#6bc6ff');stroke(c,ruinsLocal(a)-128,FLOOR-5,ruinsLocal(a)+122,FLOOR-5,'#eaffff',3);
 }
 c.globalAlpha=1;ellipse(c,x,FLOOR,166,19,'#00000095');
 if(m==='crash'&&t<SPLASH_IMPACT)ellipse(c,ruinsLocal(b.target),FLOOR,178,14,'#00000099');
 for(const a of b.marks||[]){
  for(let i=0;i<12;i++){
   let px=a,py=FLOOR;
   for(let j=1;j<=7;j++){
    const u=a+Math.cos(i*2.4)*j*37+Math.sin(i+j*7)*10,v=FLOOR+Math.sin(i*2.4)*j*2+Math.cos(i*2+j*4)*4;
    stroke(c,px,py+2,u,v+2,'#b5faff',5-j*.55);stroke(c,px,py,u,v,'#0c2544',4-j*.49);px=u;py=v;
   }
  }
 }
 const age=f-b.impact;
 if(age>=0&&age<32){
  c.save();c.globalAlpha=1-age/32;
  for(let j=0;j<68;j++)ellipse(c,x+Math.sin(j*51)*(95+age*10),FLOOR-age*(4+j%9)+.34*age*age,2+j%5,3,'#dcfaff');
  c.restore();
 }
 c.save();c.beginPath();c.rect(0,-300,W,FLOOR+309);c.clip();
 c.translate(x,FLOOR-chestHeight(b));c.scale(-e.face*.69,.69);
 c.rotate(-Math.PI*.5*prone);c.translate(-384,-158);
 const im=art.frost.construct.image;
 function part(path,ax,ay,ang=0,h=0,shift=0){
  c.save();c.translate(ax+shift,ay+h);c.rotate(ang);c.translate(-ax,-ay);
  c.clip(new Path2D('M'+path+'Z'));c.drawImage(im,0,0,768,512);c.restore();
 }
 part('316 237L278 250 220 296 219 325 193 350 177 417 129 433 107 472 310 474 301 430 310 362 289 342 337 311',307,260,m==='knee'?.24:walk*.06,-Math.max(0,walk)*17+prone*36,prone*104);
 if(m==='knee'){c.save();c.translate(451,440);c.rotate(-1.27);c.translate(-449,-368)}
 part('385 257L440 231 496 250 535 311 518 341 551 408 605 436 628 474 416 474 433 413 423 361 433 342 400 305',443,255,-walk*.06,Math.min(0,walk)*17+prone*18,-prone*68);
 if(m==='knee')c.restore();
 const bob=(1-prone)*(4*Math.sin(f*.09)+Math.abs(walk)*7);
 part('263 96L211 93 164 129 157 215 123 217 91 299 94 322 54 364 62 410 118 428 154 415 179 351 169 326 212 301 220 238 204 222 234 203',218,155,raise*1.98+prone*2.81,bob,prone*64);
 part('230 102L283 67 310 66 318 60 364 48 392 58 422 55 493 89 520 132 481 217 455 226 442 287 344 303 308 238 254 222 235 173',383,199,0,bob);
 part('487 87L514 55 581 42 632 63 658 119 643 155 664 172 713 264 692 271 708 353 676 410 627 422 566 396 543 351 572 321 558 270 568 239 541 190 553 171 510 158',550,124,-raise*1.95-prone*2.93,bob,-prone*73);
 c.translate(0,bob);
 if(hot)for(const a of [325,347]){
  templeGlow(c,a,a===325?81:75,32,'255,0,0',1);ellipse(c,a,a===325?81:75,9,4,'#ff1414');ellipse(c,a,a===325?81:75,6,2,'white')
 }
 const pulse=.5+.5*Math.sin(f*.31);
 if(b.open){
  const r=65*Math.min(1,t/11);
  if(r>0){
   c.save();c.translate(355,160);
   templeGlow(c,0,0,135+20*pulse,'0,198,255',.88);
   ellipse(c,0,0,r+8,r+8,'#042452');
   const orb=c.createRadialGradient(-r*.31,-r*.44,1,0,0,r);
   for(const [u,col] of [[0,'white'],[.21,'#b8ffff'],[.47,'#27dbff'],[.78,'#0759b6'],[.92,'#189fe5'],[1,'#d7ffff']])orb.addColorStop(u,col);
   ellipse(c,0,0,r,r,orb);
   c.save();c.rotate(f*.017);
   for(let j=0;j<6;j++){
    c.rotate(Math.PI/3);stroke(c,0,0,0,-r*.74,'#daffffbd',3);
    for(const k of [-1,1])stroke(c,0,-r*.36,k*r*.21,-r*.57,'#ffffffaa',2);
   }
   c.restore();ellipse(c,-r*.36,-r*.46,r*.19,r*.095,'white');
   templeGlow(c,0,0,r*.91,'163,255,255',.36+.44*pulse);
   c.restore();
  }
 }
 if(f<b.flash&&!b.open)templeGlow(c,355,160,159,'255,143,54',1);
 c.restore();
 const sx=x+e.face*20,sy=FLOOR-chestHeight(b);
 if(m==='beam'&&t<84){
  c.save();c.translate(sx,sy);c.rotate(-b.angle);
  if(t<58){c.setLineDash([9,11]);stroke(c,0,0,1300,0,'#a5ffffaa',2)}
  else{
   c.globalCompositeOperation='lighter';
   for(const [w,col] of [[74,'#0071ff55'],[42,'#00cbff95'],[16,'white']])stroke(c,0,0,1300,0,col,w);
   for(let i=0;i<25;i++){let u=(f*39+i*63)%1290,h=Math.sin(i*12+f*.42)*29;stroke(c,u,h,u+48,h,'white',2)}
  }c.restore()
 }
 function shard(a,h,ang,s){
  c.save();c.translate(a,h);c.rotate(ang);c.scale(s,s);
  const path=new Path2D('M-16 0L-6 -7 25 0 -7 7Z');c.fillStyle='#459cfe';c.fill(path);c.strokeStyle='white';c.lineWidth=1;c.stroke(path);stroke(c,-11,0,19,0,'#deffff',2);c.restore()
 }
 if(b.bomb){
  const q=b.bomb,a=ruinsLocal(q.x),h=FLOOR-q.y;
  templeGlow(c,a,h,88,'0,172,255',.9);
  for(let i=0;i<12;i++)shard(a,h,i*Math.PI/6+f*.035,1.7);
  ellipse(c,a,h,20,20,f-q.start>74&&f%10<6?'#ff643c':'white');
 }
 for(const q of b.shots){
  const a=ruinsLocal(q.x);
  if(q.delay>0&&f<q.warn)continue;
  if(q.rain)ellipse(c,a,FLOOR,29,6,'#000000bf');
  if(q.delay<=0)shard(a,FLOOR-q.y,Math.atan2(-q.vy,q.vx),q.rain?2:1);
 }

 if(b.note&&b.notice>f){round(c,x-87,94,174,31,7,'#061b32df');text(c,b.note,x,115,15,'#ffecb7','center',true);}
 c.restore();
}
function frostProp(c,key,x,y,w,h,flip=false){
 const im=art.frost[key]?.image;if(!im?.width)return;
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.drawImage(im,-w/2,-h,w,h);c.restore();
}
function frostBackdrop(r){
 const bg=art.frost[r.area].image;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d'),seam=Math.round(bg.height*[.789,.76,.747,.748,.757,.775,.76,.76,.76,.835,.775,.747,.805,.812,.826,.75,.75][r.area]);
 // Cache the trail profile once. The upper skyline remains level.
 const cut=Math.floor(seam*.52);
 ctx.drawImage(bg,0,0,bg.width,cut,0,0,W,207);
 for(let x=0;x<W;x++){
  const y=Math.round(FLOOR-r.h(x)),sx=x*bg.width/W;
  ctx.drawImage(bg,sx,cut,1,seam-cut,x,207,1,y-207);
  ctx.drawImage(bg,sx,seam,1,bg.height-seam,x,y,1,H-y);
 }
 return cv;
}
function paintFrost(c,g){
 const r=g.ruins,a=r.areaInfo,f=g.frame,t=f/60;
 if(!r.board)r.board=frostBackdrop(r);
 c.drawImage(r.board,0,0);
 // Snow drifts, tumbling needles and the wind picking up over the pass.
 if(a.snow&&a.snow<=3)for(let j=0;j<19;j++){
  const px=(j*291+f*(1+j%3)+24*Math.sin(t+j))%1130,py=(j*47+f*(1+j%2))%521;
  c.save();c.translate(px,py);c.rotate(t*4+j);
  ellipse(c,0,0,4,1.7,j%2?'#fdb13b':'#ce651b');c.restore();
 }
 if(a.snow>=4){
  for(let j=0;j<25;j++){
   const px=((j*239-f*(1+a.snow*.44))%1410+1410)%1410-145;
   c.save();c.translate(px,FLOOR-r.h(px)-14-(j*73)%156);c.scale(4,.57);
   templeGlow(c,0,0,51,'202,231,255',.009*a.snow);c.restore();
  }
 }
 if(r.area===1||r.area===2||r.area===15){
  const cave=r.area===2;
  for(let j=0;j<95;j++){
   const px=(r.area===15?330:cave?391:483)+(j*113)%(r.area===15?120:cave?212:127),u=(j*37+f*5)%145;
   const y=(cave?139:158)+u;
   stroke(c,px,y,px-2,y+10+j%24,'#ccf7ff44',1+j%2);
  }
 }
 if(r.area===12&&f%180<12){
  c.fillStyle=f%180<4?'#deebff53':'#d7efff18';c.fillRect(0,0,W,H);
 }
 for(const [x,y,at] of r.footprints){
  c.save();c.globalAlpha=.53*(1-(f-at)/95);ellipse(c,x,FLOOR-y+3,10,3,'#30445b');c.restore();
 }
 for(const s of r.shelves)frostProp(c,'shelf',s.left+78,FLOOR-s.top+59,168,65);
 if(r.areaInfo.boss)paintElementGem(c,"fire",64,FLOOR-38,38);
 if(r.station)paintElementGem(c,r.station,159,FLOOR-r.h(159)-35+5*Math.sin(t*3),38);
 if(!a.snow){
  for(let i=0;i<36;i++){
   const x=(i*137+21)%W,y=(i*97+f*3)%711;
   stroke(c,x,y,x,y+8,'#c0f4ff66',1.5);
  }
  for(let i=0;i<5;i++)templeGlow(c,168+i*213,218+62*Math.sin(i*43),125,'84,212,255',.1+.08*Math.sin(t*2+i));
 }
 if(r.ice){
  const x=r.ice,y=FLOOR-r.h(x),u=r.melt<0?0:clamp((f-r.melt)/36,0,1);
  if(a.gate)frostProp(c,'door',x,y,197,209);
  if(a.cache&&!r.collected)frostProp(c,'chest',x,y,105,76);
  if(u<1){
   c.save();c.globalAlpha=(a.gate?.93:.64)*(1-u*u);
   frostProp(c,'wall',x,y, a.gate?252:187,(a.gate?234:164)*(1-u));c.restore();
  }
  if(u>0&&f-r.melt<72)for(let j=0;j<32;j++){
   const age=(f-r.melt+j*31)%72;
   templeGlow(c,x+Math.sin(j*87)*85+age*.38,y-age*3.8,14+age*.55,'223,250,255',.16*(1-age/72));
  }
 }
 if([2,3,14].includes(r.area))for(const x of r.area===14?[219,903]:r.area===2?[60,336,1000]:[286]){
  const y=FLOOR-r.h(x)-60;
  templeGlow(c,x,y,61,'255,139,36',.3+.15*Math.sin(f*.29+x));
  for(let j=0;j<13;j++){const u=(f+j*19)%41;ellipse(c,x+Math.sin(j*7+u*.05)*12,y-u,1,2,'#ffdb8b');}
 }
}
function frostPalm(g,fire){
 const placement=heroPlacement(g,W);
 return effectPoint(placement,...(fire?[259,65]:[244,43]));
}
// Refract only the narrow strip of air along the ray. Work in beam-local coordinates.
function frostHeatRay(c,g){
 const r=g.ruins,f=g.frame,t=f-r.cast.start;
 const [sx,sy]=frostPalm(g,true);
 const melt=clamp((t-23)/36,0,1),dir=g.p.face;
 const target=r.cast.bomb||g.d;
 const dx=r.cast.boss?ruinsLocal(target.x)+(r.cast.bomb?0:g.d.face*20)-sx:r.ice-sx,dy=r.cast.boss?FLOOR-(r.cast.bomb?target.y:chestHeight(target.golem))-sy:FLOOR-r.h(r.ice)-(r.areaInfo.gate?125:80)*(1-melt*melt)-sy;
 const len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
 const power=Math.min(1,(t-6)/4,(58-t)/6);
 if(len<1)return;
 const air=r.air??=document.createElement('canvas');
 if(air.width!==400){air.width=400;air.height=80;}
 const b=air.getContext('2d');
 b.save();b.clearRect(0,0,400,80);b.translate(0,40);b.rotate(-angle);
 b.drawImage(c.canvas,-sx,-sy);b.restore();
 c.save();c.translate(sx,sy);c.rotate(angle);
 for(let x=9;x<Math.min(len,396);x+=3){
  const shift=power*Math.sin(x*.19-t*.6)*Math.sin(Math.PI*x/len)*3;
  c.globalAlpha=.56*power;
  c.drawImage(air,x,12,3,56,x,-28+shift,3,56);
 }
 c.globalAlpha=power;
 const size=power*(1+.05*Math.sin(t*1.3));
 const blue=g.ragingFlames;
 c.globalCompositeOperation='screen';
 if(blue){
  const halo=c.createLinearGradient(0,-32*size,0,32*size);
  for(const [at,color] of [[0,'#003cff00'],[.32,'#005affaa'],[.44,'#269aff'],[.5,'#ffffff'],[.56,'#269aff'],[.68,'#005affaa'],[1,'#003cff00']])halo.addColorStop(at,color);
  c.fillStyle=halo;c.fillRect(0,-32*size,len,64*size);
 }else c.drawImage(art.frost.heat.image,0,-44*size,len,88*size);
 const layers=blue?[[19,'#074aff88'],[12,'#16a2ffdd'],[7,'#a4edff'],[4,'#ffffff']]:
  [[18,'#ff4c0c55'],[10,'#ff9410cc'],[5,'#fff19f'],[2.6,'#ffffff']];
 for(const [w,color] of layers)
  stroke(c,0,0,len,0,color,w*size);
 for(let j=0;j<9;j++){
  const x=(j*.317+t*.089)%1*len,y=Math.sin(j*5.2+t*.24)*10;
  stroke(c,Math.max(0,x-28),y,x,y,blue?'#aff5ffbc':'#ffeab588',.9);
 }
 templeGlow(c,0,0,24,blue?'52,152,255':'255,135,12',.95);
 templeGlow(c,len,0,58*size,blue?'19,95,255':'255,92,4',.98);
 ellipse(c,len,0,5*size,12*size,blue?'#ffffff':'#fffad4');
 c.restore();
 for(let j=0;j<17;j++){
  const u=((t+j*7)%23)/23;
  templeGlow(c,sx+dx+dir*Math.sin(37*j+u)*u*21,sy+dy-u*69,4+u*17,blue?'192,238,255':'255,232,197',power*(1-u)*.29);
 }
}
function frostWeather(c,g){
 const r=g.ruins,a=r.areaInfo,f=g.frame,p=g.p,x=ruinsLocal(p.x),age=f-r.burst;
 const burst=age>=0&&age<134?Math.min(1,(134-age)/45):0;
 const wind=a.snow**1.65*.127+burst*6;
 if(g.d?.golem?.frozen>g.frame){c.save();c.globalAlpha=.73;frostProp(c,'wall',ruinsLocal(g.p.x),FLOOR-g.p.y,128,182);c.restore()}
 if(r.cast?.fire&&f-r.cast.start>=7)frostHeatRay(c,g);
 if(burst){
  // Release the vortex from the last casting position when Reina can move again.
  const attached=r.cast&&!r.cast.fire;
  const [sx,sy]=attached?frostPalm(g,false):r.source;
  if(attached)r.source=[sx,sy];
  const dir=r.dir,reach=Math.max(640,dir>0?W-sx:sx);
  const open=1-(1-clamp((age+2)/19,0,1))**3;
  c.save();c.translate(sx+dir*Math.max(0,age-46)*7,sy);c.scale(dir,1);c.globalCompositeOperation='screen';
  const im=art.frost.vortex.image;
  c.globalAlpha=burst*(attached?1:.7);
  for(let j=0;j<2;j++){
   const w=reach*open*(1.1+.035*Math.sin(age*.15+j*4)),h=345+23*Math.sin(age*.11+j*3);
   c.save();c.rotate(j?.081*Math.cos(age*.1):-.016);
   c.globalAlpha*=j?.58:1;c.drawImage(im,-.047*w,-.757*h,w,h);c.restore();
  }
  templeGlow(c,0,0,41,'64,191,255',.99);
  for(let j=0;j<96;j++){
   const u=(f*1.65+j*17)%97/97,theta=j*1.37+u*9+age*.067;
   const x=u*reach*open,y=u*(-120+Math.sin(theta)*173);
   const size=3+u*(6+j%19);
   c.save();c.translate(x,y);c.rotate(-.56+.45*Math.sin(theta));c.globalAlpha=burst*(.55+.45*u);
   poly(c,[[-size,0],[0,-size*.28],[size,0],[0,size*.28]],'#efffff',1,'#59c9fa');
   stroke(c,-size*2.7,0,size,0,'#b2ecff99',1);c.restore();
  }
  c.restore();
 }
 if(a.snow)for(let i=0;i<36+36*a.snow+burst*340;i++){
  const d=.28+ruinsNumber(i,34),xx=((ruinsNumber(i,8)*1220-f*wind*d+18*Math.sin(i+f*.035))%1220+1220)%1220-50;
  const y=(ruinsNumber(55,i)*720+f*(1+a.snow*.14)*d)%720-40;
  stroke(c,xx,y,xx-wind*d*1.44,y+2*d,'rgba(244,252,255,'+(.22+d*.39)+')',d*2.1);
 }
 for(const e of g.enemies())if(e.hp>0){
  const ex=ruinsLocal(e.x),ey=FLOOR-e.y,ice=e.frozenUntil>f;
  if(ice){
   c.save();c.globalAlpha=.54;frostProp(c,'wall',ex,ey,e.golem?355:205,e.golem?350:162);c.restore();
  }
  if(ice||e.frostSlow>f){
   const yy=Math.max(102,ey-(e.golem?358:184));
   round(c,ex-48,yy,96,23,6,'#071b39e8');
   text(c,ice?'FROZEN':'SLOW  '+((e.frostSlow-f)/60).toFixed(1)+' s',ex,yy+15,12,'#bff8ff','center',true);
  }
 }
 round(c,19,17,226,58,8,'#07172ee5');
 text(c,'REINA    '+Math.ceil(p.hp)+' / '+p.max,34,38,14,'white','left',true);
 text(c,GEM[g.currentGem()].name,34,60,14,'#bcf3ff','left',true);
 round(c,369,17,382,58,8,'#081832e6');
 text(c,a.secret?'FROSTSPIRE    ·    SECRET CAVE':'FROSTSPIRE  MOUNTAIN    '+String(r.area+1).padStart(2,'0')+' / 15',560,35,11,'#ffdf9e','center',true);
 text(c,a.name,560,60,21,'white','center',true);
 if(a.boss){
  round(c,812,17,289,58,7,'#081832ed');
  text(c,(g.d.golem.rage>f?'ICE GOLEM   •   ENRAGED':'ICE GOLEM'),831,40,15,'#ecfaff','left',true);
  c.fillStyle='#49627f';c.fillRect(831,52,250,7);c.fillStyle='#76e7ff';c.fillRect(831,52,250*g.d.hp/g.d.max,7);
 }
 let msg=r.passage?null:a.secret?'Exit right to '+FROST_ROOMS[a.to].name:r.done?'Temple secured  ·  Frostspire Mountain cleared':a.boss&&f-g.d.golem.crushed>=108&&f-g.d.golem.crushed<220?'Icicles   ·   Move between the shadows':a.boss?({beam:'Core exposed   ·   Evade the ray',bomb:'Core exposed   ·   Ice bomb',slide:'Glacial charge   ·   Jump clear',crash:g.d.golem.age<SPLASH_IMPACT?'Body splash   ·   Clear the landing zone':g.d.golem.hit?'Crushing impact':'Missed splash   ·   Slow recovery',knee:'Staggered   ·   Strike now',roar:'Enraged   ·   Speed and damage increased'}[g.d.golem.mode]||(g.d.golem.bomb?'Fire R2   ·   Melt the bomb':'↑   Fire Stone at the left edge   ·   Ice restores the golem')):r.cast?.fire?'Melting ice':r.collected?'Frost cache recovered  ·  +35 HP':
  r.station&&x<207&&g.currentGem()!==r.station?'↑  Take the '+(r.station==='fire'?'Fire':'Ice')+' Stone':
  r.ice&&r.melt<0?'Fire R2  ·  Melt the ice around the '+(a.gate?'secret passage':'cache'):
  a.gate&&r.melt>=0?'↑  Enter '+FROST_ROOMS[a.to].name:
  a.snow&&g.currentGem()==='ice'?r.ready>f?'Blizzard   ·   '+Math.ceil((r.ready-f)/60)+' s':'Ice R2   ·   Summon a blizzard':null;
 if(msg){round(c,312,572,496,36,8,'#07162be0');text(c,msg,560,595,15,'#f2faff','center',true);}

 const fade=r.passage?clamp((f-r.passage.start-15)/24,0,1):clamp(1-(f-r.arrive)/26,0,1);
 if(fade){c.fillStyle='rgba(3,10,25,'+fade+')';c.fillRect(0,0,W,H);}
}
