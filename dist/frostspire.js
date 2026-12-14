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
   elementRules:true,weaknesses:['fire'],golem:{start:g.frame,cycle:0,waves:[],pose:'guard'}};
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
    if(t===23){this.melt=f;g.sound?.('hyochuShatter');}
    if(t>=58)this.cast=null;
   }else{
    if(t===15){
     this.burst=f;this.dir=p.face;this.source=[ruinsLocal(p.x)+p.face*54,FLOOR-p.y-131];g.sound?.('hyochuCreak');
     for(const e of g.visibleEnemies()){
      if(e.ram){e.ram.move=null;e.ram.waves=[];}
      if(e.golem){e.golem.waves=[];e.golem.pose='guard';}
      g.applyIceFreeze(e,150,'blizzard');e.blizzard=true;
      if(e.golem)e.golem.start=e.frozenUntil;
     }
    }
    if(t>=61)this.cast=null;
   }
  }else update();
  p.x=this.travel(g,p,p.x);
  const x=ruinsLocal(p.x),up=g.input.y<-.5;
  if(up&&!this.up&&this.station&&x<207&&onFloor(p))g.activate(this.station);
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
   if(g.d.hp&&Math.abs(g.d.x-p.x)<114&&p.y<185)p.x=this.travel(g,p,g.d.x+(p.x>g.d.x?114:-114));
  }else if(x>1050&&onFloor(p)&&!this.cast){this.cleared.add(this.area);this.enter(g,a.secret?a.to:this.area+1);}
 }
}
function tickIceGolem(g,e){
 const b=e.golem,p=g.p,f=g.frame;
 e.y=e.floorY=e.vy=e.recoil=0;
 if(!e.hp||g.options.ai==='idle'||p.hp<=0)return;
 const t=f-b.start,dir=Math.sign(p.x-e.x)||-1;
 if(t<0)return;
 if(t<60){
  e.face=dir;b.pose='guard';
  if(Math.abs(p.x-e.x)>205)e.x=clamp(e.x+dir*2.6,W+147,W*2-148);
  b.aim=p.x;
 }else if(t<109)b.pose='raise';
 else if(t===109){
  b.pose='slam';g.sound?.('ruinsSlab');
  const at=e.x+e.face*149;
  if(Math.abs(p.x-at)<134&&p.y<122)g.applyDamage('hero',18,322,e.face,'Glacial hammer',280,'ice');
  for(const d of [-1,1])b.waves.push({x:at,dir:d});
 }else if(t>141)b.pose='guard';
 if(t===150&&b.cycle%2&&Math.abs(p.x-b.aim)<77)g.applyDamage('hero',14,170,dir,'Falling ice',70,'ice');
 for(const w of b.waves){
  w.x+=w.dir*7;
  if(!w.hit&&Math.abs(w.x-p.x)<33&&p.y<65){w.hit=true;g.applyDamage('hero',9,165,w.dir,'Frost wave',140,'ice');}
 }
 b.waves=b.waves.filter(w=>w.x>=W&&w.x<=2*W);
 if(t>=185){b.start=f;b.cycle++;}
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
function paintIceGolem(c,g,e){
 const b=e.golem,x=ruinsLocal(e.x),f=g.frame,t=f-b.start;
 const pose=e.hp<=0?'fallen':b.pose;
 const w={guard:309,raise:337,slam:414,fallen:337}[pose];
 const h={guard:318,raise:378,slam:255,fallen:220}[pose];
 ellipse(c,x,FLOOR,142,17,'#16244188');
 frostProp(c,pose,x+(pose==='slam'?e.face*59:0),FLOOR,w,h+(pose==='guard'?4*Math.sin(f*.09):0),e.face>0);
 if(!e.hp)return;
 templeGlow(c,x+e.face*35,FLOOR-h*.56,58,'19,222,255',.52+.32*Math.sin(f*.13));
 if(pose==='raise'){
  const at=x+e.face*149;
  ellipse(c,at,FLOOR,131,8,'#ff713abd');
  templeGlow(c,at,FLOOR,118,'255,93,21',.5);
 }
 if(b.cycle%2&&t>=60&&t<151){
  const xx=ruinsLocal(b.aim);
  ellipse(c,xx,FLOOR,77,7,'#81edffca');
  frostProp(c,'wall',xx,100+370*clamp((t-126)/24,0,1),107,145);
 }
 for(const w of b.waves)frostProp(c,'wall',ruinsLocal(w.x),FLOOR,92,72);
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
 const dx=r.ice-sx,dy=FLOOR-r.h(r.ice)-(r.areaInfo.gate?125:80)*(1-melt*melt)-sy;
 const len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
 const power=Math.min(1,(t-6)/4,(58-t)/6);
 if(len<1)return;
 const air=r.air??=document.createElement('canvas');
 if(air.width!==400){air.width=400;air.height=80;}
 const b=air.getContext('2d');
 b.save();b.clearRect(0,0,400,80);b.translate(0,40);b.rotate(-angle);
 b.drawImage(c.canvas,-sx,-sy);b.restore();
 c.save();c.translate(sx,sy);c.rotate(angle);
 for(let x=9;x<len;x+=3){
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
  text(c,'ICE GOLEM',831,40,15,'#ecfaff','left',true);
  c.fillStyle='#49627f';c.fillRect(831,52,250,7);c.fillStyle='#76e7ff';c.fillRect(831,52,250*g.d.hp/g.d.max,7);
 }
 let msg=r.passage?null:a.secret?'Exit right to '+FROST_ROOMS[a.to].name:r.done?'Temple secured  ·  Frostspire Mountain cleared':r.cast?.fire?'Melting ice':r.collected?'Frost cache recovered  ·  +35 HP':
  r.station&&x<207&&g.currentGem()!==r.station?'↑  Take the '+(r.station==='fire'?'Fire':'Ice')+' Stone':
  r.ice&&r.melt<0?'Fire R2  ·  Melt the ice around the '+(a.gate?'secret passage':'cache'):
  a.gate&&r.melt>=0?'↑  Enter '+FROST_ROOMS[a.to].name:
  a.snow&&g.currentGem()==='ice'?r.ready>f?'Blizzard   ·   '+Math.ceil((r.ready-f)/60)+' s':'Ice R2   ·   Summon a blizzard':a.boss?'Leap over the shockwave':null;
 if(msg){round(c,312,572,496,36,8,'#07162be0');text(c,msg,560,595,15,'#f2faff','center',true);}

 const fade=r.passage?clamp((f-r.passage.start-15)/24,0,1):clamp(1-(f-r.arrive)/26,0,1);
 if(fade){c.fillStyle='rgba(3,10,25,'+fade+')';c.fillRect(0,0,W,H);}
}
