// Shade is a Moonveil spirit. Timing uses the 60 Hz simulation clock.
const SHADE_MOVES={
 claw:{tell:24,active:5,recover:24,cool:48,sheet:'slash',label:'Soul Rending Claws'},
 wave:{unblockable:true,tell:58,active:32,recover:32,cool:880,sheet:'cast',label:'Shadow Blight'},
 shot:{tell:32,active:6,recover:30,cool:130,sheet:'cast',label:'Dark Energy Shot'},
 grab:{unblockable:true,tell:35,active:9,recover:38,cool:420,sheet:'reach',label:'Soul Leech'},
 shift:{tell:18,active:28,recover:22,cool:230,sheet:'shift',label:'Shadow Shift'}
};
const shadeActive=g=>g.p.blight?.until>g.frame;
const shadeMeter=form=>({fire:['engetsuMeter',ENGETSU.capacity],ice:['iceEnergy',USUGORI.capacity],storm:['stormEnergy',100]})[form]??['shadeEnergy',100];
function shadeCap(g,form=g.currentGem()){
 const [,max]=shadeMeter(form);
 return shadeActive(g)?Math.floor(max*.7):max;
}
function shadeRestore(p){
 const b=p.blight;if(!b)return;
 p.max=b.max;
 if(p.hp>0)p.hp=Math.min(p.max,p.hp+b.reserve);
 for(const [key,[lost,max]] of Object.entries(b.energy))p[key]=Math.min(max,p[key]+lost);
 delete p.blight;
}
function shadeBlight(g){
 const p=g.p;if(!p.hp)return;
 if(!p.blight){
  const max=p.max,limit=Math.floor(max*.75);
  p.blight={max,reserve:Math.max(0,p.hp-limit),energy:{}};
  p.max=limit;p.hp=Math.min(limit,p.hp);
 }
 p.blight.until=g.frame+720;shadeResources(g);
}
function shadeResources(g){
 const p=g.p;
 if(p.blight&&!shadeActive(g))shadeRestore(p);
 p.shadeEnergy??=100;
 if(g.frame>(p.shadeRecharge??0))p.shadeEnergy=Math.min(100,p.shadeEnergy+.24);
 if(!p.blight)return;
 p.hp=Math.min(p.hp,p.max);
 for(const form of ['normal','storm','ice','fire']){
  const [key,max]=shadeMeter(form),cap=shadeCap(g,form);
  p.blight.energy[key]??=[Math.max(0,p[key]-cap),max];
  p[key]=Math.min(cap,p[key]);
 }
}
function shadeDrain(g,h){
 const p=g.p,[key,max]=shadeMeter(g.currentGem());
 const charge=key==='engetsuMeter'?Math.round(max*.4*h.pulses/6)-Math.round(max*.4*(h.pulses-1)/6):max*.4/6;
 p[key]=Math.max(0,p[key]-charge);p.shadeRecharge=g.frame+120;
 p.iceEnergyUsed=g.frame;
 if(key==='engetsuMeter')p.engetsuRefill=g.frame+ENGETSU.refill;
}
function shadeInit(e){
 e.max=e.hp=240;e.shade={next:0,ready:{},clouds:[],history:[]};
 e.spirit.spec={...e.spirit.spec,name:'Shade',weak:['fire'],color:'186,99,255'};
}
function shadeGround(g,e){
 const r=g.ruins,x=ruinsLocal(e.x);
 if(r.raft)return moonRaftDeck(r.raft,x);
 const s=r.surfaceAt(g,x);return s?r.ledgeTop(s,x):r.areaInfo.floor??0;
}
function shadeStart(g,e,id,remaining){
 const a=e.shade,cfg=SHADE_MOVES[id],p=g.p;
 e.face=Math.sign(p.x-e.x)||e.face;
 const m=a.move={...cfg,id,start:g.frame,remaining:remaining??(id==='claw'&&Math.random()<.3?3:1)};
 if(remaining)m.tell=12;
 a.ready[id]=g.frame+cfg.cool;a.history.push(id);if(a.history.length>8)a.history.shift();
 if(id==='shift'){
  const r=g.ruins.raft,l=r?ruinsWorld(r.x-220):W+54,h=r?ruinsWorld(r.x+220):2*W-54;
  m.from=e.x;m.to=p.x-p.face*106;
  if(m.to<l||m.to>h||Math.abs(m.to-e.x)<48)m.to=p.x+p.face*106;
  m.to=clamp(m.to,l,h);if(Math.abs(m.to-p.x)<78)m.to=clamp(p.x-p.face*106,l,h);
 }
 g.sound?.('spiritWhisper');
}
function shadeChoose(g,e,d){
 const a=e.shade,ok=id=>(a.ready[id]??0)<=g.frame,last=a.history.at(-1);
 if(d<=126&&ok('grab')&&(g.input.guard||e.hp<120||last==='claw'))return 'grab';
 if(d<=141&&ok('claw')&&last!=='claw')return 'claw';
 if(d<680&&ok('wave')&&!shadeActive(g))return 'wave';
 if(ok('shift')&&(d>380||shadeActive(g)||d<115||last==='shot'))return 'shift';
 if(d>156&&ok('shot'))return 'shot';
 if(d<=126&&ok('grab'))return 'grab';
 if(d<=141&&ok('claw'))return 'claw';
}
function shadeHit(g,e,amount,force,name,dir=e.face,source=e){
 const p=g.p;p.shadeContact=false;
 g.applyDamage('hero',amount,force,dir,name,0,'normal',0,source);
 return p.shadeContact;
}
function shadeFree(g,thrown=false){
 const r=g.ruins,h=r.shadeHold;if(!h)return;
 const p=g.p;r.shadeHold=null;h.e.shade.next=g.frame+48;h.e.shade.move=null;
 p.vy=0;p.recoil=0;p.speed=0;
 if(thrown&&p.hp>0){p.down=g.frame+49;p.fallAt=g.frame;p.fallDir=h.e.face;p.vy=110;p.recoil=h.e.face*235;}
 else if(p.hp>0)r.protected=Math.max(r.protected,g.frame+18);
}
function shadeHoldTick(g,h){
 const p=g.p,e=h.e,r=g.ruins,f=g.frame,age=f-h.start;
 if(!e.hp||!p.hp||r.respawn){shadeFree(g);return;}
 if(h.breakAt!=null&&f-h.breakAt>=12){shadeFree(g);return;}
 if(age>=180&&h.breakAt==null){shadeFree(g,true);return;}
 const origin=r.raft?ruinsWorld(r.raft.x):0;
 e.x=origin+h.anchor;e.y=shadeGround(g,e)+12;
 const release=h.breakAt==null?0:clamp((f-h.breakAt)/12,0,1);
 p.x=e.x+e.face*94;p.face=-e.face;p.y=e.y+24*(1-release);p.vy=p.speed=p.recoil=0;
 if(h.breakAt==null&&age>=15+30*h.pulses&&h.pulses<6){
  h.pulses++;
  if(shadeHit(g,e,5,0,'Soul Leech',e.face,{shadeDrain:true,unblockable:true,grab:true,spiritNoFlinch:true,spiritDrain:true})){
   e.hp=Math.min(e.max,e.hp+4);shadeDrain(g,h);h.pulse=f;
  }
  if(!p.hp)shadeFree(g);
 }
}
function shadeUpdate(g,e){
 if(e.parriedUntil>g.frame)return;
 const a=e.shade,p=g.p,r=g.ruins,f=g.frame;
 if(!e.hp){a.clouds=[];if(r.shadeHold?.e===e)shadeFree(g);return;}
 if(r.shadeHold?.e===e){shadeHoldTick(g,r.shadeHold);return;}
 a.clouds=a.clouds.filter(q=>{
  q.x+=q.dx;q.y+=q.dy;
  if(Math.hypot(q.x-p.x,q.y-p.y-78)<54){
   shadeHit(g,e,18,135,'Dark Energy Shot',Math.sign(q.dx),q);return false;
  }
  return f-q.start<150&&q.x>W&&q.x<2*W;
 });
 if(f<e.spirit.born+SPIRIT.spawn||e.frozenUntil>f||e.spirit.stun>f)return;
 const d=Math.abs(e.x-p.x),m=a.move;
 e.y=shadeGround(g,e)+12+4*Math.sin(f*.075);
 if(!m){
  e.face=Math.sign(p.x-e.x)||e.face;
  if(f<a.next||r.possession||r.shadeHold||p.hp<=0||p.down>f)return;
  const id=shadeChoose(g,e,d);
  if(id)shadeStart(g,e,id);else if(d>112)e.x+=2.4*e.face;
  return;
 }
 const age=f-m.start,t=age-m.tell;
 if(m.id==='shift'){
  a.hidden=t>=0&&t<m.active;
  if(t>=0)e.x=m.from+(m.to-m.from)*clamp(t/m.active,0,1);
  if(t>=m.active)e.face=Math.sign(p.x-e.x)||1;
 }else if(t>=0&&t<m.active&&!m.hit){
  const close=(p.x-e.x)*e.face>0&&Math.abs(p.y-e.y)<108;
  if(m.id==='claw'&&close&&d<=144){
   m.hit=true;
   if(shadeHit(g,e,12,m.remaining===1&&m.combo?545:70,m.label)&&p.guardState?.blockAt!==f){
    e.hp=Math.min(e.max,e.hp+4);a.feed=f;
   }
  }else if(m.id==='wave'&&d<=840*(t+1)/m.active&&Math.abs(p.y-e.y)<184){
   m.hit=true;if(shadeHit(g,e,16,130,m.label,Math.sign(p.x-e.x)||1))shadeBlight(g);
  }else if(m.id==='shot'){
   const x=e.x+65*e.face,y=e.y+90,angle=Math.atan2(p.y+78-y,p.x-x);
   a.clouds.push({x,y,dx:6*Math.cos(angle),dy:6*Math.sin(angle),start:f,owner:e});m.hit=true;
  }else if(m.id==='grab'&&close&&d<=126&&!r.swing&&!r.possession&&!r.shadeHold&&p.down<=f&&onFloor(p)&&!p.transform&&p.move?.id!=='dodge'){
   const x=e.x+e.face*94;if(x<W+30||x>2*W-30)return;
   m.hit=true;g.chargeGesture=null;g.comboLink=null;p.move=p.leap=null;g.breakKugutsu?.();
   r.shadeHold={e,start:f,pulses:0,mash:0,anchor:e.x-(r.raft?ruinsWorld(r.raft.x):0)};
   shadeHoldTick(g,r.shadeHold);return;
  }
 }
 if(m.id==='claw'&&m.remaining>1&&t>=m.active+6){
  shadeStart(g,e,'claw',m.remaining-1);a.move.combo=true;return;
 }
 if(t>=m.active+m.recover){a.hidden=false;a.move=null;a.next=f+12;}
}

const SHADE_FILES=['idle','slash','cast','shift','reach','hurt','defeat',...['normal','fire','ice','storm','magnetic','earth'].map(form=>'leech-'+form)];
let shadeAtlas;
async function loadShadeAtlas(){
 if(location.protocol==='file:'){shadeAtlas=SHADE_FALLBACK;return;}
 const response=await fetch('assets/shade/manifest.json');
 if(!response.ok)throw Error('Missing Shade sprite manifest');
 shadeAtlas=await response.json();
}
function shadePose(g,e){
 const s=e.spirit,m=e.shade.move,f=g.frame,h=g.ruins.shadeHold;
 if(s.death)return ['defeat',Math.min(11,Math.floor((f-s.death.at)/3))];
 if(h?.e===e){
  const age=f-h.start,{loop,escape}=shadeAtlas.moves.leech;
  return ['leech-'+g.currentGem(),h.breakAt!=null?escape[0]+Math.min(5,Math.floor((f-h.breakAt)/2)):age<12?Math.floor(age/3):loop[0]+Math.floor((age-12)/4)%(loop[1]-loop[0]+1)];
 }
 if(f-s.hurtAt<12)return ['hurt',Math.floor((f-s.hurtAt)/2)];
 if(!m)return ['idle',Math.floor(f/5)%12];
 const t=f-m.start,def=shadeAtlas.moves[m.sheet],phase=t<m.tell?'tell':t<m.tell+m.active?'active':'recover';
 const [first,last]=def[phase],start=phase==='tell'?0:m.tell+(phase==='recover'?m.active:0);
 return [m.sheet,first+Math.floor(clamp((t-start)/m[phase],0,.99999)*(last-first+1))];
}
function shadeGlow(c,x,y,r,color){
 const grd=c.createRadialGradient(x,y,0,x,y,r);grd.addColorStop(0,color);grd.addColorStop(1,'rgba(77,0,131,0)');
 c.fillStyle=grd;c.fillRect(x-r,y-r,r*2,r*2);
}
function paintShade(c,g,offset,e){
 if(!shadeAtlas)return;
 const f=g.frame,a=e.shade,m=a.move,x=e.x-offset,y=FLOOR-e.y,h=g.ruins.shadeHold;
 if(e.spirit.death&&f-e.spirit.death.at>=36)return;
 const [name,i]=shadePose(g,e),im=art.moonveil['shade-'+name]?.image;
 if(!im)return;
 c.save();
 for(const q of a.clouds){
  const cx=q.x-offset,cy=FLOOR-q.y;
  for(let k=10;k>=0;k--)shadeGlow(c,cx-k*q.dx,cy+k*q.dy+Math.sin(k+f*.21)*8,36-k,'#170826ed');
  for(let k=0;k<6;k++)shadeGlow(c,cx+Math.cos(f*.1+k)*17,cy+Math.sin(f*.1+k)*16,19,'#ab55faaf');
  shadeGlow(c,cx,cy,16,'#fff2ff');
 }
 if(m&&e.hp){
  const t=f-m.start-m.tell,progress=clamp(1+t/m.tell,0,1);
  if(m.id==='shift'){
   const dest=m.to-offset;
   ellipse(c,dest,y+8,40,8,'#b24ff996');ellipse(c,dest,y+8,34,6,'#190629');
   if(a.hidden){for(let k=0;k<8;k++)ellipse(c,x-(m.to-m.from)*k/90,y+8+Math.sin(f*.3+k)*3,48-k*4,9-k*.7,'#140523bb');}
  }
  if(m.id==='wave'&&t>=0&&t<m.active){
   const rad=840*(t+1)/m.active;
   for(const dir of [-1,1]){
    const edge=x+dir*rad,trail=edge-dir*Math.min(180,rad);
    const wash=c.createLinearGradient(trail,0,edge,0);wash.addColorStop(0,'#1b042100');wash.addColorStop(.85,'#1b0421ca');wash.addColorStop(1,'#d584ff');
    c.fillStyle=wash;c.fillRect(trail,y-202,edge-trail,223);
    for(let k=0;k<16;k++)shadeGlow(c,edge+9*Math.cos(k+f*.2),y-k*12,26,'#a76bffac');
   }
  }
  if(t<0&&!h){
   const hue=m.id==='grab'?'#ff8d8d':'#e5baff';
   shadeGlow(c,x+e.face*53,y-88,14+36*progress,hue+'a0');
   text(c,m.label,x,y-199,14,hue,'center',true);
   bar(c,x-55,y-191,110,progress,hue);
  }
 }
 c.save();c.translate(x,y);c.scale(-e.face*.82,.82);
 const [w,b]=shadeAtlas.cell;
 if(a.hidden)c.globalAlpha=0;
 else if(!e.moonBoard)c.globalAlpha*=clamp((f-e.spirit.born)/SPIRIT.spawn,0,1);
 const draw=k=>c.drawImage(im,k%6*w,Math.floor(k/6)*b,w,b,-shadeAtlas.centerX,-shadeAtlas.baseline,w,b);
 if(a.prev===name&&a.cel!==i){a.prior=a.cel;a.changed=f;}
 if(a.prev===name&&f-a.changed<2&&a.prior!==undefined){c.save();c.globalAlpha*=.22;draw(a.prior);c.restore();}
 a.prev=name;a.cel=i;
 if(name==='idle'){c.rotate(.018*Math.sin(f*.09));c.scale(1+.012*Math.sin(f*.1),1-.01*Math.sin(f*.1));}
 draw(i);c.restore();
 if(h?.e===e||f-a.feed<17){
  const from=g.p.x-offset,fy=FLOOR-g.p.y-90;
  for(let j=0;j<3;j++){
   const dy=22*Math.sin(f*.19+j*2);
   c.beginPath();c.moveTo(from,fy);c.bezierCurveTo(from+35*e.face,fy+dy,x+40*e.face,y-97-dy,x+12*e.face,y-104);c.lineWidth=2;c.strokeStyle=['#9feaff','#bd63ff','#ff8acb'][j];c.stroke();
   const v=(f%18)/18;shadeGlow(c,from+(x-from)*v,fy+(y-104-fy)*v+dy*.25,14,'#ffeaff');
  }
 }
 if(e.hp&&!a.hidden)bar(c,x-45,y-210,90,e.hp/e.max,'#c482fa');
 c.restore();
}
function shadeHUD(c,g){
 const p=g.p,h=g.ruins.shadeHold;
 if(shadeActive(g)){
  c.fillStyle='#321a49';c.fillRect(34+214*p.max/p.blight.max,47,214*(1-p.max/p.blight.max),9);
  const [,max]=shadeMeter(g.currentGem()),cap=shadeCap(g)/max;
  c.fillRect(103+145*cap,85,145*(1-cap),8);
  round(c,20,110,208,29,6,'#1b082ffe');text(c,'◆  SHADOW BLIGHT   '+Math.ceil((p.blight.until-g.frame)/60)+'s',32,130,13,'#e1b5ff','left',true);
 }
 if(h){round(c,395,505,330,58,8,'#1c092ef0');text(c,h.breakAt==null?'SOUL LEECH   ·   TAP ATTACK TO ESCAPE':'GRIP BROKEN',560,529,15,'#f6dfff','center',true);bar(c,430,541,260,h.mash/8,'#af75ff');}
}
const SHADE_FALLBACK={"creature":"shade","cell":[416,272],"centerX":278,"baseline":250,"grounded":false,"idleHeight":200,"moves":{"idle":{"file":"idle.png","frames":12,"cols":6,"loop":true},"defeat":{"file":"defeat.png","frames":12,"cols":6},"hurt":{"file":"hurt.png","frames":6,"cols":6,"short":true},"slash":{"file":"slash.png","frames":12,"cols":6,"tell":[0,6],"active":[7,9],"recover":[10,11]},"cast":{"file":"cast.png","frames":12,"cols":6,"tell":[0,6],"active":[7,9],"recover":[10,11]},"shift":{"file":"shift.png","frames":12,"cols":6,"tell":[0,4],"active":[5,6],"recover":[7,11]},"reach":{"file":"reach.png","frames":12,"cols":6,"tell":[0,3],"active":[4,6],"recover":[7,11]},"leech":{"file":"leech-{form}.png","frames":18,"cols":6,"paired":true,"reinaX":163,"loop":[4,11],"escape":[12,17]}}};
