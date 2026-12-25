// Frostspire Mountain. Trail heights and artwork share the same profile.
const FROST_ROOMS=[
 ['Golden Larch Pass',104,1],
 ['Cascade Path',143,2,{wolverines:[786],burrowed:[786]}],
 ['The Sealed Spring',42,0,{cache:675}],
 ['The Last Lodge',88,3,{bear:849}],
 ['Amethyst Hollow',113,0,{gate:648,to:15}],
 ['Windrope Gorge',81,4,{wolverines:[470,820],steps:[340,690]}],
 ['Silverpine Woods',132,5,{rams:[594],wolverines:[912]}],
 ['Razorback Ridge',164,6,{steps:[364,622],spirits:[520]}],
 ['The Blue Vault',67,0,{cache:573}],
 ['Bellwatch',87,7,{rams:[680,937],spirits:[420]}],
 ['The Howling Teeth',157,8,{bear:565,rams:[893]}],
 ['Cathedral of Ice',134,0,{gate:631,to:16}],
 ['The Fallen Warden',72,9,{steps:[370,716],spirits:[540,880]}],
 ['Whiteout Ascent',153,10,{bear:634,wolverines:[917,1000]}],
 ['Temple of the First Frost',0,11,{boss:true}],
 ['Jadefall Grotto',54,0,{secret:true,to:7}],
 ['Moonshard Hollow',72,0,{secret:true,to:13}],
 ['Snowpeak Shrine',0,0,{sanctuary:true}],
].map(([name,rise,snow,props],i)=>({name,rise,snow,...props,screen:i+1}));
const FROST_ART=Object.fromEntries([...FROST_ROOMS.slice(0,17).map((a,i)=>String(i)), 'wall','chest','door','shelf','guard','raise','slam','fallen','vortex','heat'].map(k=>[k,{src:'assets/frost-'+k+'.webp'}]));
FROST_ART.wolverine={src:'assets/frost-wolverine.webp'};
FROST_ART.bear={src:'assets/frost-bear.webp'};
FROST_ART.wolverineAtlas={src:'assets/frost-wolverine-atlas.png'};
FROST_ART.bearAtlas={src:'assets/frost-bear-atlas.png'};
const FROST_WOLVERINE_SHEETS=['fall','down','rise','stagger','frozen','thaw','idle','walk','erupt','lunge','rake','hamstring','rising','spring','hop','hurt','defeat'];
const FROST_BEAR_SHEETS=['fall','down','rise','idle','walk','huff','growl','swipe','double','slam','charge-start','charge-run','charge-stop','grab-miss','stagger','stun','pant','sleep','defeat','slam-fx','charge-stop-fx'];
const frostArtKey=name=>{const camel=name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());return camel[0].toUpperCase()+camel.slice(1);};
for(const move of FROST_WOLVERINE_SHEETS)FROST_ART['wolverine'+frostArtKey(move)]={src:'assets/frost-wolverine/'+move+'.png'};
for(const move of FROST_BEAR_SHEETS)FROST_ART['bear'+frostArtKey(move)]={src:'assets/frost-bear/'+move+'.png'};
for(const form of ['normal','fire','ice','storm','magnetic','earth']){
 FROST_ART['wolverineLatch'+frostArtKey(form)]={src:'assets/frost-wolverine/latch-'+form+'.png'};
 FROST_ART['bearMaul'+frostArtKey(form)]={src:'assets/frost-bear/maul-'+form+'.png'};
}
FROST_ART.hall={src:'assets/snowpeak-hall.png'};
FROST_ART.lotus={src:'assets/rebirth.png'};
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
  this.sanctuary=!!a.sanctuary;this.scroll=0;this.ritual=-1000;this.triggerHeld=false;
  if(this.sanctuary){this.safe.x=this.entry.x=g.p.x=62;g.d.golem=null;}
  this.path=ruinsStone(0,this.sanctuary?4*W:W);this.shelves=(a.steps||[]).map((x,i)=>ruinsStone(x,x+157,this.h(x)+103+i*31));
  this.passage=null;this.bearHold=null;this.wolverineHold=null;this.arrive=-999;this.cast=null;this.burst=-999;this.melt=-999;this.collected=false;this.ready=0;this.started=g.frame;
  this.ice=a.cache||a.gate;this.station=this.ice?'fire':a.rams||a.wolverines||a.bear||a.boss?'ice':null;
  this.footprints=[];this.board=null;
  g.p.floorY=g.p.y=this.h(82);this.entry.y=this.safe.y=g.p.y;
  g.extraFrostWolverines=[];g.extraFrostBears=[];
  // Ice spirits haunt the high passes (Razorback Ridge, Bellwatch, The Fallen Warden), hovering above the snow.
  this.shots=[];this.bolts=[];this.patches=[];this.energyOrbs=[];this.lanterns=[];this.possession=null;this.possessReady=0;
  this.spirits=(a.spirits||[]).map(x=>makeSpirit(g,'ice',ruinsWorld(x),this.h(x)+45));
  const roomEnemies=[];
  for(const x of a.rams||[]){const e=makeMountainRam(g,ruinsWorld(x));e.floorY=e.y=this.h(x);roomEnemies.push(e);}
  for(const x of a.wolverines||[]){const e=makeFrostWolverine(g,ruinsWorld(x),(a.burrowed||[]).includes(x));e.floorY=e.y=this.h(x);roomEnemies.push(e);}
  if(a.bear){const e=makeFrostBear(g,ruinsWorld(a.bear));e.floorY=e.y=this.h(a.bear);roomEnemies.push(e);}
  if(a.boss){if(typeof Image!=='undefined')loadIceGolemArt();roomEnemies.push({...freshActor(ruinsWorld(841),520,-1),kind:'dwarf',hasAxe:false,metalArmor:false,
   elementRules:true,weaknesses:['fire'],golem:construct()});}
  if(roomEnemies.length){g.d=roomEnemies.shift();for(const e of roomEnemies){
   if(e.frostWolverine)g.extraFrostWolverines.push(e);
   else if(e.frostBear)g.extraFrostBears.push(e);
   else g.extraGuards.push(e);
  }}
 }
 h(x){return frostHeight(this.areaInfo,x);}
 solids(){return [this.path,...this.shelves];}
 ledgeTop(s,x){return s===this.path?this.h(x):s.top;}
 travel(g,p,x){if(this.sanctuary)return clamp(x,45,4*W-45);return clamp(x,W+35,W*2-30);}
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
  if(this.sanctuary){
   update();p.x=this.travel(g,p,p.x);this.scroll=clamp(p.x-W/2,0,3*W);
   const up=g.input.y<-.5;
   if(up&&!this.triggerHeld&&onFloor(p)&&Math.abs(p.x-2*W)<220&&f-this.ritual>300){
    this.ritual=f;g.sound?.('spiritCharge');
   }
   if(f-this.ritual===132)g.sound?.('ruinsGate');
   this.triggerHeld=up;return;
  }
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
   if(a.cache&&!this.collected){this.collected=true;this.cacheHeal=healReina(p,35);g.sound?.('ruinsGate');}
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
   if(this.done&&up&&onFloor(p)&&Math.abs(x-W/2)<185){this.enter(g,17);return;}
   if(g.d.hp&&g.d.golem.mode!=='crash'&&g.d.golem.lift<80&&Math.abs(g.d.x-p.x)<114&&p.y<185)p.x=this.travel(g,p,g.d.x+(p.x>g.d.x?114:-114));
  }else if(x>1050&&onFloor(p)&&!this.cast){this.cleared.add(this.area);this.enter(g,a.secret?a.to:this.area+1);}
 }
}
// Dedicated right-facing sprite sheets; load only for the temple encounter.
const GOLEM_ATLAS={manifest:null,images:null,ready:false};
let golemAtlasLoad;
function loadIceGolemArt(){
 if(typeof Image==='undefined')return Promise.resolve(GOLEM_ATLAS);
 if(golemAtlasLoad)return golemAtlasLoad;
 const base='assets/ice-golem/',load=file=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error(file));im.src=base+file;});
 golemAtlasLoad=(async()=>{
  try{
   const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');
   const manifest=await res.json(),images=await Promise.all(Object.entries(manifest.moves).flatMap(([k,m])=>[[k,m.file],...(m.fx?[[k+'-fx',m.fx]]:[]) ]).map(async ([k,file])=>[k,await load(file)]));
   Object.assign(GOLEM_ATLAS,{manifest,images:Object.fromEntries(images),ready:true});
  }catch(err){console.warn('Ice Golem atlas unavailable; using legacy art',err.message);golemAtlasLoad=null;}
  return GOLEM_ATLAS;
 })();return golemAtlasLoad;
}
const GOLEM_RANGES={beam:[[0,6],[7,12],[13,17]],bomb:[[0,6],[7,13],[14,17]],slide:[[0,5],[6,13],[14,17]],crash:[[0,5],[6,17],[18,29]],knee:[[0,4],[5,12],[13,17]],roar:[[0,5],[6,11],[12,17]]};
const golemSpan=(span,t,d)=>span[0]+clamp(Math.floor(t*(span[1]-span[0]+1)/Math.max(1,d)),0,span[1]-span[0]);
function golemDrawing(g,e){
 const b=e.golem,t=b.age,f=g.frame,cel=(name,index)=>({name,index});
 const seq=(name,age,duration,count=12)=>cel(name,golemSpan([0,count-1],age,duration));
 const phase=(name,n,age,duration)=>{const v=GOLEM_ATLAS.manifest?.moves[name],span=v?[v.tell,v.active,v.recover][n]:GOLEM_RANGES[name][n];return cel(name,golemSpan(span,age,duration));};
 if(!e.hp||b.mode==='dead')return seq('defeat',f-(b.deadAt??f),48);
 if(b.mode==='beam')return t<58?phase('beam',0,t,58):t<84?phase('beam',1,t-58,26):phase('beam',2,t-84,11);
 if(b.mode==='bomb')return t<33?phase('bomb',0,t,33):t<62?phase('bomb',1,t-33,29):phase('bomb',2,t-62,5);
 if(b.mode==='slide')return t<33?phase('slide',0,t,33):phase('slide',1,t-33,61);
 if(b.mode==='crash'){
  if(t<36)return phase('crash',0,t,36);
  if(t<SPLASH_IMPACT)return cel('crash',golemSpan([6,16],t-36,SPLASH_IMPACT-36));
  const age=f-(b.impact??f);
  if(age<=0)return cel('crash',17);
  const rise=b.rise??SPLASH_IMPACT+117;
  if(t>=rise)return phase('crash',2,t-rise,33);
  if(age<20)return seq('impact',age-1,19);
  return cel('prone',Math.floor((age-20)/2)%12);
 }
 if(b.mode==='knee')return t<20?phase('knee',0,t,20):t<96?phase('knee',1,t-20,76):phase('knee',2,t-96,24);
 if(b.mode==='roar')return t<17?phase('roar',0,t,17):t<38?phase('roar',1,t-17,21):phase('roar',2,t-38,18);
 if(f-(b.hurtAt??-Infinity)<12)return seq('hurt',f-b.hurtAt,12,6);
 if(f-(b.absorbAt??-Infinity)<30)return seq('absorb',f-b.absorbAt,30);
 if(b.mode==='recover'){
  if(b.previousMode==='slide'&&t<17)return phase('slide',2,t,17);
  return seq('recover',b.previousMode==='slide'?t-17:t,b.previousMode==='slide'?13:30);
 }
 if(f-(b.walkAt??-Infinity)<2)return cel('walk',Math.floor((b.travel??0)/7)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function paintIceGolemAtlas(c,g,e,x,y){
 if(!GOLEM_ATLAS.ready)return null;
 const b=e.golem,d=golemDrawing(g,e),a=GOLEM_ATLAS.manifest,v=a.moves[d.name],im=GOLEM_ATLAS.images[d.name];
 if(!v||!im)return null;
 const [w,h]=v.cell??a.cell,s=a.scale,cx=v.centerX??a.centerX,base=v.baseline??a.baseline;
 const [rx,ry]=v.chest[d.index];
 c.save();c.translate(x,y);c.scale(e.face,1);
 c.drawImage(im,(d.index%v.cols)*w,Math.floor(d.index/v.cols)*h,w,h,-cx*s,-base*s,w*s,h*s);
 if(e.hp&&g.frame<b.rage){
  for(const [ex,ey] of v.eyes[d.index]){
   const xx=(ex-cx)*s,yy=(ey-base)*s;templeGlow(c,xx,yy,20,'255,0,0',.9);ellipse(c,xx,yy,5.8,2.8,'#ff2222');ellipse(c,xx,yy,3,1.3,'#ffe0dc');
  }
 }
 if(e.hp&&g.frame<b.flash&&!b.open)templeGlow(c,(rx-cx)*s,(ry-base)*s,83,'255,143,54',.70);
 if(e.hp&&d.name==='absorb')templeGlow(c,(rx-cx)*s,(ry-base)*s,60,'114,229,255',.25+.4*Math.sin(d.index/11*Math.PI));
 c.restore();
 return [x+e.face*(rx-cx)*s,y+(ry-base)*s];
}
function paintIceGolemImpactFX(c,g,e){
 const b=e.golem,age=g.frame-b.impact,v=GOLEM_ATLAS.manifest?.moves.impact,im=GOLEM_ATLAS.images?.['impact-fx'];
 if(!v||!im||!Number.isFinite(age)||age<0||age>=32)return;
 const [w,h]=v.fxCell,[px,py]=v.fxPivot,i=golemSpan([0,v.frames-1],age,32),s=GOLEM_ATLAS.manifest.scale;
 c.drawImage(im,(i%v.cols)*w,Math.floor(i/v.cols)*h,w,h,ruinsLocal(b.impactX??e.x)-px*s,FLOOR-py*s,w*s,h*s);
}
const SPLASH_IMPACT=82; // 36 frames to aim, 46 to dive.
function construct(){
 return {mode:'walk',age:0,still:0,shots:[],rage:0,lock:0,hits:0,rest:{},lift:0,open:false,trail:[],face:-1};
}
function stance(b,m){
 b.previousMode=b.mode;b.mode=m;b.age=0;b.open=false;b.lift=0;b.hit=false;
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
 b.notice=f+36;b.flash=f+5;if(dmg<0)b.absorbAt=f;else if(dmg>0)b.hurtAt=f;
 if(!e.hp){b.deadAt=f;stance(b,'dead');b.shots=[];b.bomb=null;g.sound?.('hyochuShatter');return true}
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
 const fromX=e.x,dx=p.x-e.x,d=Math.abs(dx),dir=Math.sign(dx)||-1,hot=f<b.rage;
 b.still=Math.abs(p.x-b.prev)<1?b.still+1:0;b.prev=p.x;
 function hit(n,name,ice=false,freeze=false){
  if(ice&&g.currentGem()==='ice'){b.note='IMMUNE';b.notice=f+42;return;}
  const landed=g.applyDamage('hero',n*(hot?1.32:1),ice?110:430,dir,name,ice?0:160,ice?'ice':'normal',0,{owner:e,unblockable:name==='Body crash',projectile:ice});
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
   if(next){if(next==='crash')warnGuard(g,e,{unblockable:true});b.rise=null;stance(b,next);b.rest[next]=f+({beam:235,bomb:270,crash:230,slide:195})[next];b.target=p.x;}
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
   b.impact=f;b.impactX=e.x;b.marks??=[];b.marks.push(ruinsLocal(e.x));if(b.marks.length>5)b.marks.shift();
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
 if(m==='walk'&&e.x!==fromX){b.walkAt=f;b.travel=(b.travel??0)+Math.abs(e.x-fromX);}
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
  for(let j=0;j<68;j++)ellipse(c,ruinsLocal(b.impactX??e.x)+Math.sin(j*51)*(95+age*10),FLOOR-age*(4+j%9)+.34*age*age,2+j%5,3,'#dcfaff');
  c.restore();
 }
 const anchor=paintIceGolemAtlas(c,g,e,x,y);
 if(!anchor){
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
 }
 paintIceGolemImpactFX(c,g,e);
 const [sx,sy]=anchor??[x+e.face*20,FLOOR-chestHeight(b)];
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
let frostMotionClouds;
function paintFrostAtmosphere(c,g){
 const t=g.frame/60,area=g.ruins.area;
 frostMotionClouds??=[gladeCloud(611),gladeCloud(947),gladeCloud(1439),gladeCloud(2081)];
 c.save();c.beginPath();c.rect(0,0,W,431);c.clip();
 c.globalCompositeOperation='screen';
 // Separate cloud banks drift at different speeds across the mountain skyline.
 for(let layer=0;layer<3;layer++){
  const width=layer===0?398:layer===1?476:528;
  const height=width*.405,y=[84,151,222][layer];
  const speed=[7.5,12,17][layer],gap=W+width;
  c.globalAlpha=[.105,.078,.052][layer];
  for(let copy=-1;copy<2;copy++){
   const x=((copy*width*1.35+t*speed+area*137+layer*211)%gap+gap)%gap-width*.48;
   c.drawImage(frostMotionClouds[(copy+layer+4)%frostMotionClouds.length],x,y,width,height);
  }
 }
 // Low, translucent mist moves through the valleys beneath the clouds.
 c.globalAlpha=.055;
 for(let i=0;i<4;i++){
  const width=410+i%2*95,gap=W+width;
  const x=((i*397+t*(9+i*2)+area*83)%gap+gap)%gap-width*.5;
  c.drawImage(frostMotionClouds[(i+2)%frostMotionClouds.length],x,246+i%2*43,width,width*.38);
 }
 // A soft glacial sheen travels over the distant ridges over time.
 const sweep=((t*16+area*193)%(W+520))-260;
 const light=c.createLinearGradient(sweep-255,0,sweep+255,0);
 light.addColorStop(0,'rgba(218,241,255,0)');
 light.addColorStop(.5,'rgba(218,241,255,.075)');
 light.addColorStop(1,'rgba(218,241,255,0)');
 c.globalAlpha=1;c.fillStyle=light;c.fillRect(0,70,W,355);
 c.restore();
}
function paintFrost(c,g){
 const r=g.ruins,a=r.areaInfo,f=g.frame,t=f/60;
 if(!r.board)r.board=frostBackdrop(r);
 c.drawImage(r.board,0,0);
 paintFrostAtmosphere(c,g);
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
 c.globalAlpha=.7*power;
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
  if(ice&&!(e.frostWolverine&&frostCritterArtFrame(g,e)?.image)){
   c.save();c.globalAlpha=.54;frostProp(c,'wall',ex,ey,e.golem?355:205,e.golem?350:162);c.restore();
  }
  if(ice||e.frostSlow>f){
   const yy=Math.max(102,ey-(e.golem?358:184));
   round(c,ex-48,yy,96,23,6,'#071b39e8');
   text(c,ice?(e.frostWolverine&&e.frozenUntil-f<=18?'THAWING':'FROZEN'):'SLOW  '+((e.frostSlow-f)/60).toFixed(1)+' s',ex,yy+15,12,'#bff8ff','center',true);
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
 let msg=r.passage?null:a.secret?'Exit right to '+FROST_ROOMS[a.to].name:r.done?'Temple secured   ·   ↑ at the doors to enter Snowpeak Shrine':a.boss&&f-g.d.golem.crushed>=108&&f-g.d.golem.crushed<220?'Icicles   ·   Move between the shadows':a.boss?({beam:'Core exposed   ·   Evade the ray',bomb:'Core exposed   ·   Ice bomb',slide:'Glacial charge   ·   Jump clear',crash:g.d.golem.age<SPLASH_IMPACT?'Body splash   ·   Clear the landing zone':g.d.golem.hit?'Crushing impact':'Missed splash   ·   Slow recovery',knee:'Staggered   ·   Strike now',roar:'Enraged   ·   Speed and damage increased'}[g.d.golem.mode]||(g.d.golem.bomb?'Fire R2   ·   Melt the bomb':'↑   Fire Stone at the left edge   ·   Ice restores the golem')):r.cast?.fire?'Melting ice':r.collected?'Frost cache recovered  ·  +'+r.cacheHeal+' HP':
  r.station&&x<207&&g.currentGem()!==r.station?'↑  Take the '+(r.station==='fire'?'Fire':'Ice')+' Stone':
  r.ice&&r.melt<0?'Fire R2  ·  Melt the ice around the '+(a.gate?'secret passage':'cache'):
  a.gate&&r.melt>=0?'↑  Enter '+FROST_ROOMS[a.to].name:
  a.snow&&g.currentGem()==='ice'?r.ready>f?'Blizzard   ·   '+Math.ceil((r.ready-f)/60)+' s':'Ice R2   ·   Summon a blizzard':null;
 if(msg){round(c,312,572,496,36,8,'#07162be0');text(c,msg,560,595,15,'#f2faff','center',true);}

 const fade=r.passage?clamp((f-r.passage.start-15)/24,0,1):clamp(1-(f-r.arrive)/26,0,1);
 if(fade){c.fillStyle='rgba(3,10,25,'+fade+')';c.fillRect(0,0,W,H);}
}

// Snowpeak Shrine: fixed marble plane, distant gallery and individually lit altar.
const SHRINE_LIGHTS=[
 [149,97,208,248,'255,87,18','fire'],[408,166,464,287,'66,209,255','ice'],
 [1047,171,1072,292,'62,255,162','storm'],[1274,166,1216,286,'194,85,255','magnetic'],
 [1524,104,1458,253,'255,195,39','earth']
];
function shrineFlame(c,x,y,f,h){
 c.save();c.translate(x,y);
 templeGlow(c,0,-h*.5,h*2.35,'255,113,22',.64+.1*Math.sin(f*.28));
 for(let j=0;j<7;j++){
  const u=f*.16+j*11+x,tip=Math.cos(u)*h*.18,dx=Math.sin(j*31)*h*.29;
  const size=h*(.72+.33*Math.sin(u*.75));
  c.fillStyle=j<4?'#ff771da1':j===6?'#fffbd9':'#ffd350df';
  c.beginPath();c.moveTo(dx-h*.18,0);c.bezierCurveTo(dx-h*.41,-size*.54,dx+tip*2,-size*.58,dx+tip,-size);
  c.quadraticCurveTo(dx+h*.48,-size*.24,dx+h*.14,0);c.fill();
  ellipse(c,tip*2,-h*(f*.014+j*.57)% (2*h),1.2,1.8,'#fff2ba');
 }
 c.restore();
}
function shrineSilk(c,x,y,w,len,f){
 c.save();c.translate(x,y);
 const wind=Math.sin(f*.045+x)*12;
 const fold=c.createLinearGradient(0,0,w,0);
 ['#051842','#214e9d','#132966','#0a1c50','#30589f','#102766'].forEach((col,i)=>fold.addColorStop(i/5,col));
 c.fillStyle=fold;c.strokeStyle='#e3bd78';c.lineWidth=2;
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(0,len*.6,wind*2,len*.8,wind,len);
 c.lineTo(w*.5+wind,len+24);c.lineTo(w+wind,len);c.bezierCurveTo(w+wind*2,len*.8,w,len*.6,w,0);c.fill();c.stroke();
 c.translate(w*.5+wind,len-18);c.rotate(-wind*.016);
 for(let j=0;j<6;j++){c.rotate(Math.PI/3);stroke(c,0,0,0,-17,'#f9d998',1.8);stroke(c,-4,-12,0,-8,'#f9d998',1.5);stroke(c,4,-12,0,-8,'#f9d998',1.5)}
 c.restore();
}
function shrineAltar(c,g,age){
 const im=art.frost.lotus.image,f=g.frame;
 const power=clamp(Math.min(age/130,(315-age)/70),0,1);
 c.save();c.translate(836,499);c.scale(.426,.474);c.transform(1,.154,0,1,0,0);c.translate(-510,-790);
 c.save();
 c.clip(new Path2D('M183 592L230 574 238 537 353 525 487 521 641 523 728 535 812 562 830 517 847 565 865 578 854 618 854 696 865 710 865 731 249 834 211 839 211 670 220 650 184 636Z'));
 c.drawImage(im,0,0);c.restore();
 const stones=[[302,582],[424,569],[522,564],[620,562],[696,559]];
 for(const [i,[x,y]] of stones.entries()){
  const col=SHRINE_LIGHTS[i][4],on=age>=i*21&&age<285;
  const v=on?clamp((age-i*21)/30,0,1):0;
  templeGlow(c,x,y,76+v*80,col,.56+.42*v);
  c.save();c.globalCompositeOperation='lighter';
  for(let n=0;n<34;n++){
   const u=(f*.009+i*.15+n/34)%1,swirl=Math.sin(u*14+f*.08+i*2);
   const px=x+(510-x)*u+swirl*(9+35*v)*Math.sin(Math.PI*u);
   c.globalAlpha=(1-u*.58)*(.54+v*.45);
   ellipse(c,px,y-u*(100+v*(y-452)),3+v*4,5+v*9,'rgb('+col+')');
  }
  c.restore();
 }
 c.restore();
 templeGlow(c,836,294,98+power*145,'255,221,158',.17+.1*Math.sin(f*.07)+power*.09);
 if(power>0){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.7*power;
  for(let i=0;i<5;i++){
   const a=f*.042+i*Math.PI*.4;
   const [sx,sy,,,tone]=SHRINE_LIGHTS[i];
   c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo((sx+836)*.5,35+18*Math.sin(f*.05+i),836,294);
   c.strokeStyle='rgba('+tone+',.43)';c.lineWidth=2.2;c.stroke();
   for(let j=0;j<20;j++){
    const u=(f*.009+j*.05)%1,v=1-u;
    ellipse(c,sx*v*v+(sx+836)*v*u+836*u*u,sy*v*v+(70+36*Math.sin(f*.05+i))*v*u+294*u*u,2.4,2.4,'rgb('+tone+')');
   }
   templeGlow(c,836+Math.cos(a)*109,294+Math.sin(a)*87,32,SHRINE_LIGHTS[i][4],1);
  }
  for(const w of [106,48,14])stroke(c,836,-40,836,402,'#ffe9b80e',w);
  for(let j=0;j<80;j++){
   const a=j*7+f*.015,d=(j*31+f*2)%213;
   ellipse(c,836+Math.cos(a)*d,294+Math.sin(a)*d,1.5,3,'#fffacc');
  }
  c.restore();
 }
}
function shrineMarble(horizon){
 // One continuous world-space marble field, with no slab boundaries or baked reflections.
 const surface=document.createElement('canvas'),width=surface.width=4*W,depth=surface.height=H-horizon;
 const c=surface.getContext('2d'),mid=width/2;
 const field=new Float32Array(65536);
 let seed=9421;
 for(let i=0;i<field.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;field[i]=seed/4294967296-.5;}
 function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y),k=(v*257+u)&65535;
  let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b);
  return (field[k]*(1-a)+field[(k+1)&65535]*a)*(1-b)+(field[(k+257)&65535]*(1-a)+field[(k+258)&65535]*a)*b;
 }
 const pixels=c.createImageData(width,depth),data=pixels.data;
 for(let y=0;y<depth;y++){
  const t=y/depth,light=116-56*t+15*Math.exp(-t*9);
  for(let x=0;x<width;x++){
   const k=4*(y*width+x),u=(x-mid)/147,v=y/54;
   const fine=noise(u*21,v*21),grain=noise(u*7,v*7)+.42*fine;
   const flow=noise(u*.8,v*.7)+.26*noise(u*3,v*3)+.11*grain;
   const stone=noise(u+flow,v+.5*flow)+.17*grain;
   const vein=Math.max(0,1-Math.abs(stone+.08)*75);
   const l=light+flow*30+stone*21+grain*9+fine*4+vein*32;
   data[k]=l-18;data[k+1]=l+4;data[k+2]=l+55;data[k+3]=255;
  }
 }
 c.putImageData(pixels,0,0);
 c.save();c.translate(mid,101);c.scale(1,.207);
 c.strokeStyle='#ffdfa3b0';c.fillStyle='#ffe2a388';
 for(const radius of [171,181,279,288,351,358,446,451]){
  c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.lineWidth=radius===358?4:1.75;c.stroke();
 }
 for(let i=0;i<12;i++){
  c.rotate(Math.PI/6);c.lineWidth=2;
  if(i%2===0){
   stroke(c,0,0,0,-149,'#fff2c2d0',8);
   for(const side of [-1,1])for(let n=0;n<3;n++)stroke(c,0,-39-n*34,side*(36-n*5),-78-n*31,'#ffecbace',6);
  }
  c.stroke(new Path2D('M0 -181 Q-91 -228 0 -278 Q91 -228 0 -181Z'));
  c.fill(new Path2D('M0 -302 L13 -320 0 -340 -13 -320Z'));
  c.stroke(new Path2D('M0 -358 Q48 -424 116 -431 Q105 -386 0 -358Z'));
  c.stroke(new Path2D('M0 -358 Q-48 -424 -116 -431 Q-105 -386 0 -358Z'));
 }
 c.restore();
 for(const sign of [-1,1]){
  c.save();c.translate(mid,101);c.scale(sign,.207);
  for(let n=0;n<6;n++){
   c.translate(n?308:515,0);
   c.strokeStyle='#f9d59099';c.lineWidth=2;
   c.stroke(new Path2D('M0 0 Q154 -204 308 0 Q154 204 0 0Z M94 0L154 -54 214 0 154 54Z'));
   ellipse(c,154,0,10,10,'#ffe5ae9f');
  }
  c.restore();
 }
 return surface;
}
function drawSanctuary(c,g){
 const r=g.ruins,f=g.frame,age=f-r.ritual,im=art.frost.hall.image;
 const cam=r.scroll,pan=(cam/(3*W))*(1672*1.16-W),form=g.currentGem();
 c.save();c.translate(-pan,-64);c.scale(1.16,.83);
 c.drawImage(im,0,0,1672,551,0,0,1672,551);
 c.save();
 const windows=new Path2D();
 for(const [x,w] of [[4,85],[265,100],[493,54],[624,67],[966,59],[1112,59],[1315,76],[1588,83]]){
  windows.moveTo(x,433);windows.lineTo(x,157);windows.quadraticCurveTo(x+w*.5,-12,x+w,156);windows.lineTo(x+w,434);windows.closePath();
 }
 c.clip(windows);
 for(let j=0;j<1400;j++){
  const x=(j*143.73+f*(4+j%4)+28*Math.sin(f*.025+j))%1672,y=(j*55.83+f*(1+j%3))%460;
  if(x*1.16-pan>W+12||x*1.16<pan-12)continue;
  stroke(c,x,y,x-5-j%6,y-3,'#ffffffcd',1+j%2);
 }
 c.restore();
 for(const x of [299,555,1117,1356])shrineSilk(c,x,0,39,182+Math.sin(x)*43,f);
 for(const [i,[x,y,a,b,col,key]] of SHRINE_LIGHTS.entries()){
  const lit=form===key||age>=i*21&&age<304;
  templeGlow(c,a,b,lit?125:52,col,(lit?.88:.35)+.12*Math.sin(f*.09+i));
  templeGlow(c,x,y,lit?97:49,col,.66+.26*Math.cos(f*.13+i));
  for(let j=0;j<32;j++){
   const u=(f*.011+j/32)%1,angle=u*12+f*.07+i;
   const px=x+Math.sin(angle)*(23+12*Math.sin(Math.PI*u)),py=y+49-u*105;
   if(i===2&&f%47<8)stroke(c,x,y,px,py,'#d7ffecaf',1);
   ellipse(c,px,py,1.4,2.1,'rgba('+col+','+(1-u)+')');
  }
 }
 for(const [x,y] of [[24,477],[315,480],[547,475],[1146,475],[1360,480],[1648,476]])shrineFlame(c,x,y,f,34);
 shrineAltar(c,g,age);
 c.restore();
 // The entire floor shares Reina's world coordinates. Only the distant gallery has parallax.
 const horizon=384;
 const marble=r.marble??=shrineMarble(horizon);
 c.drawImage(marble,cam,0,W,H-horizon,0,horizon,W,H-horizon);
 // Mirror the live hall into the polished stone, fading with distance from its base.
 const reflection=r.hallReflection??=document.createElement('canvas');
 if(reflection.width!==W){reflection.width=W;reflection.height=H-horizon}
 const mirror=reflection.getContext('2d');
 mirror.clearRect(0,0,W,H-horizon);mirror.save();
 mirror.scale(1,-.72);mirror.translate(0,-horizon);
 mirror.drawImage(c.canvas,0,0,W,horizon,0,0,W,horizon);
 mirror.restore();mirror.save();mirror.globalCompositeOperation='destination-in';
 const fade=mirror.createLinearGradient(0,0,0,H-horizon);
 fade.addColorStop(0,'#00000086');fade.addColorStop(.35,'#00000049');fade.addColorStop(1,'#0000000c');
 mirror.fillStyle=fade;mirror.fillRect(0,0,W,H-horizon);mirror.restore();
 c.drawImage(reflection,0,horizon);
 const active=SHRINE_LIGHTS.find(a=>a[5]===form);
 if(active)templeGlow(c,g.p.x-cam,FLOOR-80,g.p.move?410:226,active[4],g.p.move?.46:.19);
 if(age>=0&&age<315)templeGlow(c,W/2,179,766,'255,213,147',.13*Math.sin(Math.PI*age/315));
}
function finishSanctuary(c,g,actors){
 const r=g.ruins,f=g.frame,age=f-r.ritual,x=g.p.x-r.scroll;
 const reflected=r.actorReflection??=document.createElement('canvas');
 if(reflected.width!==W){reflected.width=W;reflected.height=H-FLOOR}
 const mirror=reflected.getContext('2d');
 mirror.clearRect(0,0,W,H-FLOOR);mirror.save();
 mirror.scale(1,-1);mirror.drawImage(actors,0,-FLOOR);mirror.restore();
 const falloff=mirror.createLinearGradient(0,0,0,H-FLOOR);
 falloff.addColorStop(0,'#000000ad');falloff.addColorStop(.7,'#00000055');falloff.addColorStop(1,'#00000020');
 mirror.save();mirror.globalCompositeOperation='destination-in';mirror.fillStyle=falloff;
 mirror.fillRect(0,0,W,H-FLOOR);mirror.restore();c.drawImage(reflected,0,FLOOR);
 ellipse(c,x,FLOOR,54,6,'#03122f88');c.drawImage(actors,0,0);
 for(let j=0;j<119;j++){
  const px=((j*144.85+Math.sin(f*.021+j)*22-r.scroll*.52)%1210+1210)%1210-40,py=(j*79.65+f*(.21+j%4*.11))%604;
  ellipse(c,px,py,1+j%2*.5,1.4,'rgba(244,254,255,'+(.43+.38*Math.sin(j+f*.046))+')');
 }
 for(const a of [109,4*W-109]){
  const bx=a-r.scroll;
  if(bx<-95||bx>W+95)continue;
  c.save();c.translate(bx-109,567-752);
  c.clip(new Path2D('M50 754L56 742 73 746 76 730 94 733 111 712 130 738 153 739 166 755 151 769 133 775 132 793 147 802 147 809 76 809 76 797 90 786 87 776 66 772Z'));
  c.drawImage(art.frost.hall.image,0,0);c.restore();
  shrineFlame(c,bx,567,f,58);
 }
 round(c,22,18,202,52,8,'#071832df');
 text(c,'REINA    '+Math.ceil(g.p.hp)+' / '+g.p.max,37,40,14,'white','left',true);
 text(c,GEM[g.currentGem()].name,37,58,12,'#b4eaff','left',true);
 c.save();c.globalAlpha=clamp((155-(f-r.started))/55,0,1);
 round(c,403,18,314,44,8,'#071832d9');
 text(c,'S N O W P E A K    S H R I N E',560,45,15,'#ffe4a8','center',true);c.restore();
 if(Math.abs(g.p.x-W*2)<220){
  round(c,414,568,292,37,8,'#071832ec');
  text(c,age<301?'Rebirth   ·   '+Math.min(5,1+Math.floor(age/21))+' / 5':'↑   Awaken the Rebirth altar',560,592,15,'white','center',true);
 }
}
