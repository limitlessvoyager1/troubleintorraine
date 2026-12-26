// Arena only. Distances are measured from the Titan's pivot to Reina's.
const TITAN_MOVES={
 fury:{name:'Bone Fury',tell:20,active:48,opening:50,reach:200,damage:.04},
 stab:{name:'Long Stab',tell:24,active:9,opening:45,reach:340,damage:.10},
 throw:{name:'Bone Throw',tell:26,active:45,opening:40,damage:.07}
};
class BoneTitan {
 constructor(g,owner,x){
  this.g=g;this.owner=owner;
  this.e={...freshActor(x,3*SKELETON_WARRIOR.hp,Math.sign(g.p.x-x)||1),
   kind:'boneTitan',boneTitan:this,body:109,meleeBody:74,metalArmor:false};
  this.shots=[];this.hitAt=-Infinity;this.set('idle');this.next=g.frame+36;
 }
 set(id){this.state=id;this.start=this.g.frame;}
 get age(){return this.g.frame-this.start;}
 hurt(raw,element){
  if(!this.e.hp||raw<=0)return false;
  this.e.hp=Math.max(0,this.e.hp-raw*(SKELETON_WARRIOR.damage[element]??1));
  this.hitAt=this.g.frame;
  if(!this.e.hp){
   this.shots.length=0;this.set('dust');
   const n=this.owner;
   n.titanSpent=true;
   n.e.hp=Math.max(0,n.e.hp-.2*n.e.max);
   if(!n.e.hp){n.caster.defeat();n.cast=null;}
  }else if(this.state!=='fury'&&this.state!=='recover'){
   this.set('hurt');this.next=this.g.frame+12;
  }
  return true;
 }
 begin(id){
  this.set(id);this.count=id==='throw'&&this.owner.random()<.5?2:3;
 }
 impact(id,force,dir){
  const g=this.g,a=TITAN_MOVES[id];
  if(this.owner.safe(g))return;
  g.applyDamage('hero',g.p.max*a.damage,force,dir,a.name,0,'normal',0,{owner:this.e});
 }
 tick(){
  const {g,e}=this,p=g.p;
  if(!e.hp)return;
  if(!this.owner.e.hp){e.hp=0;this.shots=[];this.set('dust');return;}
  const gap=p.x-e.x,side=Math.sign(gap)||e.face;
  e.x=clamp(e.x,W+80,2*W-80);
  if(Math.abs(gap)<e.body&&p.y<235){
   p.x=clamp(e.x+side*e.body,W+30,2*W-30);
   e.x=p.x-side*e.body;
  }
  this.shots=this.shots.filter(b=>{
   b.x+=b.dx;b.y+=b.dy;b.dy-=.36;
   if(g.earthBarrier(b.x-b.dx,b.x,b.y))return false;
   if(Math.abs(b.x-p.x)<32&&Math.abs(b.y-p.y-78)<74){
    this.impact('throw',360,Math.sign(b.dx));return false;
   }
   return b.y>0&&b.x>W&&b.x<2*W;
  });
  const a=TITAN_MOVES[this.state],d=(p.x-e.x)*e.face;
  if(a){
   const t=this.age-a.tell;
   if(t<0)return;
   if(t>=a.active){this.set('recover');this.next=g.frame+a.opening;return;}
   if(this.state==='throw'){
    if(t%18===0&&t/18<this.count){
     const x=e.x+e.face*96,N=clamp(Math.abs(p.x-x)/12,28,64);
     this.shots.push({x,y:198,dx:e.face*Math.abs(p.x-x)/N,dy:(78-198)/N+.18*(N-1)});
    }
   }else if(t%12===0&&d>0&&d<=a.reach&&p.y<148&&!g.earthBarrier(e.x,p.x,110)){
    this.impact(this.state,this.state==='stab'||t===36?420:0,e.face);
   }
   return;
  }
  if(g.frame<this.next)return;
  e.face=side;
  const distance=Math.abs(p.x-e.x);
  if(distance<=200)this.begin('fury');
  else if(distance<=340)this.begin('stab');
  else if(this.state==='walk'&&this.age>=72)this.begin('throw');
  else{
   if(this.state!=='walk')this.set('walk');
   e.x+=side*1.15;
  }
 }
}

function paintTitanFusion(c,g,n,a,q,glow){
 const x=a.x-W,f=g.frame;
 for(const w of a.pair){
  c.beginPath();c.moveTo(n.x,FLOOR-n.y-95);
  c.quadraticCurveTo(w.e.x-W,120,w.e.x-W,FLOOR-24);
  c.strokeStyle='#73ffacaa';c.lineWidth=2;c.stroke();
 }
 for(let i=0;i<66;i++){
  const k=(i/66+f/60)%1,r=(30+155*(1-q))*(1-.5*k),angle=k*13+f*.14;
  glow(x+Math.cos(angle)*r,FLOOR-310*q*k+Math.sin(angle)*12,5+10*(1-k));
 }
 if(q>.6&&a.kind!=='bone-titan')drawMoonRig(c,x,FLOOR,Math.sign(g.p.x-a.x)||1,a.kind,'form',Math.floor((q-.6)*30),f,a.kind==='bone-fiend',null);
 else if(q>.6)drawTitanRig(c,x,FLOOR,Math.sign(g.p.x-a.x)||1,f,'form',Math.floor((q-.6)*30));
}
function paintBoneTitan(c,t,offset){
 const {e,g,state,age}=t,x=e.x-offset;
 if(state==='dust'&&age>=48)return;
 drawTitanRig(c,x,FLOOR,e.face,g.frame,state,age);
 if(e.hp){
  c.save();c.fillStyle='#110f1a';c.fillRect(x-65,FLOOR-350,130,7);
  c.fillStyle='#7decac';c.fillRect(x-64,FLOOR-349,128*e.hp/e.max,5);
  text(c,'Bone Titan',x,FLOOR-356,15,'#fff1cc','center',true);c.restore();
 }
 for(const b of t.shots){
  c.save();c.translate(b.x-offset,FLOOR-b.y);c.rotate(g.frame*.31);
  titanBone(c,-32,0,32,0,9);c.restore();
 }
}
function titanBone(c,x,y,X,Y,w){
 c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
 const l=Math.hypot(X-x,Y-y);
 c.lineCap='round';
 for(const [col,r,dy] of [['#171c20',1.4,0],['#775440',1,0],['#c69966',.74,-w*.09],['#f3db9f',.4,-w*.22],['#fff1cc',.12,-w*.3]]){
  c.strokeStyle=col;c.lineWidth=w*r;c.beginPath();c.moveTo(0,dy);c.lineTo(l,dy);c.stroke();
  for(const a of [0,l]){
   c.beginPath();c.moveTo(a,dy-w*.28);c.lineTo(a,dy+w*.28);c.stroke();
  }
 }
 c.restore();
}
function drawTitanRig(c,x,y,dir,f,id,age){
 const {sin,cos,PI}=Math,walk=id==='walk',phase=(age+0.001)*PI/32;
 const dust=id==='dust',form=id==='form',loss=dust?Math.floor(age/4)/12:form?1-age/12:0;
 const t=age-(TITAN_MOVES[id]?.tell||0),hurt=id==='hurt'?sin(Math.floor(age/2)*PI/6):0;
 const stab=id==='stab',fury=id==='fury',toss=id==='throw';
 const thrust=stab?Math.max(0,Math.min(1,(t+5)/5,(9-t)/6)):0;
 const sway=walk?sin(phase)*6:sin(f*.067)*3;
 c.save();c.translate(x,y);c.scale(dir,1);c.lineJoin=c.lineCap='round';
 function oval(X,Y,a,b,col,edge='#191921',line=2){
  c.beginPath();c.ellipse(X,Y,a,b,0,0,PI*2);c.fillStyle=col;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke();}
 }
 function shape(points,col,edge='#1d1b22',width=2){
  c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();
  c.fillStyle=col;c.fill();c.strokeStyle=edge;c.lineWidth=width;c.stroke();
 }
 function shade(X,Y,r,metal=false){
  const grad=c.createRadialGradient(X-r*.34,Y-r*.48,1,X,Y,r);
  (metal?['#e9c590','#aa5931','#55352c','#21202b']:['#fff4cf','#e6c58a','#96633d','#382b28']).forEach((v,i)=>grad.addColorStop(i/3,v));
  return grad;
 }
 function armor(X,Y,r){
  oval(X,Y,r,r*.72,shade(X,Y,r,true));
  shape([[X-r,Y],[X-r*.48,Y-4],[X+r,Y+3],[X+r*.8,Y+11],[X-r,Y+7]],'#613d31');
  for(let i=-2;i<=2;i++)oval(X+i*r*.35,Y+3,2.1,2.1,'#eca35c','#372524',1);
  for(let i=-2;i<3;i++)oval(X+i*r*.29,Y-r*(.22+.12*cos(i*3)),1.6,1,'#432c24',null);
 }
 const bone=(...a)=>titanBone(c,...a);
 oval(0,-3,90,11,'#08131b77',null);
 if(loss){
  for(let i=0;i<65;i++){
   const k=(f*.014+i*.383)%1;
   oval(sin(i*9+loss*3)*(34+72*loss),-5-k*155*loss,1+i%4,1+i%3,i%3?'#dbb17c88':'#68ffb988',null);
  }
  c.globalAlpha=1-loss*.94;c.translate(0,loss*45);
 }
 function segment(i,h){
  c.save();c.translate(loss*(i%2?1:-1)*i*14,loss*loss*(h-54));
  c.rotate(loss*(i%2?1:-1)*.22);
 }
 const hip=-142+sway,lean=thrust*44-23*hurt,cy=hip-86+thrust*31;
 for(const side of [1,-1]){
  segment(side===1?1:2,110);
  const a=phase+(side<0?PI:0),foot=walk?37*(1-2*(a%PI)/PI)*Math.sign(sin(a)||1):side*54;
  const lift=walk?Math.max(0,-sin(a))*27:0,knee=foot*.57+19+lift*.55,ky=-80-lift*.53;
  bone(side*18,hip,knee,ky,23);bone(knee,ky,foot,-19-lift,19);
  bone(knee-12,ky,foot-11,-19-lift,8);oval(knee,ky,16,14,shade(knee,ky,18));
  armor((knee+foot)/2,-54-lift*.8,19);
  for(let j=0;j<4;j++)bone(foot-10+j*6,-18-lift,foot-9+j*10,-6-lift,7);
  c.restore();
 }
 segment(3,188);
 for(let j=0;j<9;j++)oval(lean*j/9,hip-j*10,17-j*.5,8,shade(0,hip-j*10,19));
 for(const d of [-1,1]){
  bone(0,hip+4,d*31,hip-12,15);bone(d*31,hip-12,d*18,hip+12,12);
  bone(d*18,hip+12,0,hip+4,10);
 }
 c.translate(lean,cy);
 const rip=toss?(t<0?Math.max(0,t+5):(t+5)%18):0;
 function arm(near,hx,hy){
  const s=near?-1:1,ex=(s*51+hx)/2+(near?-42:21),ey=(hy-20)/2+43;
  bone(s*50,-22,ex,ey,19);bone(ex,ey,hx,hy,14);bone(ex+10,ey-3,hx+7,hy-6,8);
  armor(s*51,-22,27);armor(hx*.76+ex*.24,hy*.76+ey*.24,17);
 }
 const ax=toss?(rip<5?30+13*rip:96-(rip-5)*5):87,ay=toss?(26-53*sin(rip*PI/10)):82+sway;
 arm(false,ax,ay);
 if(toss&&rip<5)bone(ax,ay,ax+30,ay-33,8);
 for(let j=0;j<4;j++)bone(ax+j*6-10,ay,ax+j*7-15,ay+15+j*2,5);
 oval(2,2,53,46,'#162924');
 for(const d of [-1,1])for(let i=0;i<5;i++){
  const yy=-22+i*14,r=54-i*4;
  for(const [color,width,dy] of [['#261e20',13,0],['#b08050',9,0],['#ffe8ac',3,-2]]){
   c.beginPath();c.moveTo(3,yy+dy);c.bezierCurveTo(d*r,yy-30+dy,d*(r+26),yy+dy,d*16,yy+17+dy);
   c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
 }
 c.shadowColor='#00ff85';c.shadowBlur=23;
 oval(3,1,18,19,'#126643','#ce9b5b',4);oval(3,1,11+sin(f*.2),12,'#32ff95',null);oval(2,0,6,6,'#ecffe1',null);
 c.shadowBlur=0;
 c.save();c.translate(10,-59+sway);c.rotate(.12-hurt*.4-(fury&&t<0?.34:0));
 oval(0,-1,29,30,shade(0,0,32));
 const jaw=fury&&t<0?14:3;
 oval(8,17,18,10+jaw,'#1a1618');bone(-6,25+jaw,23,24+jaw,7);
 for(let j=0;j<6;j++){bone(-3+j*5,12,-3+j*5,17,3);bone(-3+j*5,24+jaw,-3+j*5,20+jaw,3);}
 for(const d of [-1,1]){
  oval(7+d*12,-1,9,8,'#131d16');c.shadowColor='#22ff72';c.shadowBlur=9;
  oval(9+d*12,0,4,3,'#73ff85',null);c.shadowBlur=0;
 }
 shape([[8,3],[4,11],[13,11]],'#271d19');
 armor(0,-27,35);c.restore();
 let hx=-17,hy=86+sway,angle=-.93;
 if(stab){hx=-29+153*thrust;hy=101;angle=.03;}
 if(fury){
  const u=t<0?Math.min(1,age/14):1;
  angle=t<0?-.93-1.06*u:.29+1.07*sin(t*PI/12);
  hx=-17+51*u;hy=t<0?86-130*u:79+12*sin(angle);
  if(t>=0){c.beginPath();c.arc(hx,hy,155,angle-.38,angle+.38);c.strokeStyle='#ecffbd74';c.lineWidth=11;c.stroke();}
 }
 arm(true,hx,hy);
 c.save();c.translate(hx,hy);c.rotate(angle);
 bone(-37,0,127,0,13);
 shape([[91,-6],[135,-13],[175,0],[133,10],[91,6]],'#dcaf75');
 shape([[103,-4],[137,-11],[172,0],[130,-3]],'#ffefbb','#ffefbb',1);
 for(let j=-2;j<2;j++)bone(j*7,-10,j*7+2,9,6);
 c.restore();c.restore();c.restore();
}
