// Rebuild the Detesta sheets with node tools/build-detesta.cjs (@napi-rs/canvas 0.1.100).
// All pose coordinates are in the same surface-local space: +x forward, y=0 at contact.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const {PI,sin,cos,atan2,hypot,min,max,abs}=Math;
const OUT=path.resolve(__dirname,'../dist/assets/detesta');
const W=680,H=600,CX=340,BASE=576,SS=2,SCALE=.934,TAU=2*PI;
const black='#100c20',gold='#e5ab68',pearl='#ffedbd',lilac='#cbb9ff';
const mix=(a,b,u)=>a+(b-a)*u;
const norm=u=>min(1,max(0,u));
const smooth=u=>norm(u)**2*(3-2*norm(u));
const add=([x,y],u,v)=>[x+u,y+v];
const lerp=([x,y],[a,b],u)=>[mix(x,a,u),mix(y,b,u)];
const angle=([x,y],[a,b])=>atan2(b-y,a-x);
const offset=(p,a,x,y)=>add(p,cos(a)*x-sin(a)*y,sin(a)*x+cos(a)*y);
const curve=(a,b,d,e,u)=>lerp(lerp(lerp(a,b,u),lerp(b,d,u),u),lerp(lerp(b,d,u),lerp(d,e,u),u),u);
const parts={};
let c;
function at(p,a,f){
 c.save();c.translate(...p);c.rotate(a);f();c.restore();
}
function pathFill(d,fill,stroke,width=1){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function line(d,color,w){pathFill(d,null,color,w)}
function grad(x,y,a,b,...colors){
 const g=c.createLinearGradient(x,y,a,b);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function oval(x,y,w,h,f){
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=f;c.fill();
}
function light(p,r,rgb){
 const g=c.createRadialGradient(...p,0,...p,r);
 g.addColorStop(0,rgb+'c0');g.addColorStop(.5,rgb+'40');g.addColorStop(1,rgb+'00');
 oval(...p,r,r,g);
}
function slice(atlas,key,box,pivot,s,clip){
 const [x,y,w,h]=box,im=createCanvas(w,h),ctx=im.getContext('2d');
 if(clip){ctx.translate(-x,-y);ctx.clip(new Path2D(clip));ctx.translate(x,y)}
 ctx.drawImage(atlas,x,y,w,h,0,0,w,h);
 parts[key]={im,rect:[(x-pivot[0])*s,(y-pivot[1])*s,w*s,h*s]};
}
function textures(atlas){
 slice(atlas,'head',[0,45,570,442],[423,360],.255);
 slice(atlas,'crown',[600,15,507,407],[906,253],.258);
 slice(atlas,'armor',[1150,0,366,567],[1364,438],.38);
 slice(atlas,'abdomen',[0,521,522,498],[262,777],.455);
 slice(atlas,'barb',[1130,566,400,338],[1181,650],.24,
  'M1131 570H1530V900H1450V871L1366 853L1140 714Z');
 // Lower mandible hinges at the rear of the serrations.
 const cut='M532 779L696 792L754 789L811 774L836 798L1000 784L1120 784';
 slice(atlas,'jaw',[528,572,600,351],[626,760],.245,cut+'V570H532Z');
 slice(atlas,'mandible',[528,572,600,351],[626,760],.245,cut+'V932H532Z');
}
function sprite(key){const p=parts[key];c.drawImage(p.im,...p.rect)}
function armor(r,far){
 return far?grad(0,-r,0,r,'#927698','#48304d','#25162e','#0c0c18','#31152d'):
  grad(0,-r,0,r,'#dcc5e8','#75618b','#3c2246','#220e29','#53132c','#160e22');
}
function trim(d,w=1.7){
 line(d,'#351728',w+1.5);line(d,grad(0,-10,0,11,pearl,gold,'#a55938','#ffcb88'),w);
}
// Overlapping shoulder, elbow and shin shells. Rotate each on its own joint,
// with independently posed spurs and a narrow specular edge.
function shell(a,b,r,z,far=false,barbs=0){
 const l=hypot(b[0]-a[0],b[1]-a[1]);
 at(a,angle(a,b),()=>{
  oval(0,0,r*.88,r*.84,black);
  pathFill(`M${-r*.53} 0 Q${-.25*r} ${-1.4*r} ${l*.26} ${-r}
    L${l*.84} ${-z*.88} L${l+z*.48} ${-z*1.12} Q${l-2} 0 ${l+z*.45} ${z}
    Q${l*.52} ${r*.68} ${l*.25} ${r} Q0 ${r*1.14} ${-r*.53} 0Z`,armor(r,far),black,1.6);
  for(let j=0;j<barbs;j++){
   const x=l*(.25+j*.55/barbs),v=mix(r,z,x/l);
   pathFill(`M${x+v} ${-v*.37} l${-v*1.9} ${-v*1.28} q${v*.46} ${v*.9} ${v*.16} ${v*1.48}`,armor(v,far),black,1);
   line(`M${x-v*.9} ${-v*1.65}l${1.7*v} ${v*1.13}`,far?'#715473':gold,.95);
  }
  pathFill(`M1 0 Q${l*.38} ${-r} ${l*.84} ${-z*.52} Q${l*.58} ${-r*.15} 1 0`,
   grad(0,0,l,0,'#5a254e',far?'#8f4963':'#d14568','#420f2d'));
  line(`M2 ${-r*.56} Q${l*.28} ${-1.12*r} ${l*.78} ${-z*.75}`,far?'#c6b1db66':'#ffe0f0ae',1.1);
  const rim=`M${l-z*.52} ${-z} Q${l-1.47*z} 0 ${l-z*.32} ${z*.89} L${l-1.65*z} ${z*.38}`;
  if(far)line(rim,'#a06c56',1.2);else trim(rim);
  for(let k=0;k<4;k++)oval(l*(.18+.085*k),-r*.53+1.7*sin(k*3),1.6-k*.25,.74,'#ffe4f089');
 });
}
function foot(a,b,far,hook){
 const l=hypot(a[0]-b[0],a[1]-b[1]);
 at(a,angle(a,b),()=>{
  const r=far?10:13;
  pathFill(`M-8 -2 Q0 ${-r*1.7} ${l*.52} ${-r*.48} L${l} 0
    Q${l*.72} -1 ${l*.5} 4 Q-2 ${r*1.48} -8 -2Z`,armor(r,far),black,1.6);
  line(`M0 -8 Q${l*.32} -12 ${l*.8} -2`,far?'#6c536c':lilac,1.5);
  trim(`M${l*.28} -8 Q${l*.18} -1 ${l*.31} 7`,1.15);
  line(`M${l*.65} 1L${l-.8} 0`,gold,1.25);
  if(hook)pathFill(`M${l-16} 2l12 5 -7 -7Z`,gold,black,.8);
 });
}
function leg(q,j,far){
 const {t,walk,climb,ceiling,roll,fold,drop,flail}=q;
 const side=j<2?-1:1;
 const root=add(q.pelvis,[-97,-59,-25,5][j]+(far?14:-5),far?-5:7);
 const phase=(t/TAU+((j+Number(far))%2)*.5+j*.055)%1;
 // The two alternating tetrapods support her continuously. During each
 // stance a planted tip travels backward at the same speed as the floor.
 const swing=phase>.6?smooth((phase-.6)/.4):0;
 const stride=walk?(climb?99:88):0;
 const x=(far?[-224,-70,143,287]:[-273,-148,73,223])[j];
 const lift=walk?(climb?57:36)*sin(PI*norm((phase-.6)/.4)):
  10*max(0,sin(t+j*1.62+(far?PI:0))-.36);
 const dx=stride*(.3-phase+swing)+(walk?0:4*sin(t+j*2));
 let toe=[x+dx,-1-lift];
 const kx=(far?[-180,-55,138,219]:[-222,-121,64,157])[j];
 let knee=[kx+dx*.46,-[179,143,162,186][j]+lift*-.56+(far?16:0)+q.sink*.55];
 if(q.attack.step){
  const lead=(j+Number(far))%2===Number(q.attack.high);
  const u=q.attack.step;
  const swing=lead?sin(PI*norm(u*1.45)):sin(PI*norm((u-.43)*1.76));
  toe[0]+=lead?25*swing:-19*swing;
  toe[1]-=43*swing;
  knee[0]+=lead?19*swing:-13*swing;
  knee[1]-=20*swing;
 }
 if(climb||ceiling){
  knee[1]+=climb?22:32;
  toe[0]+=side*min(8,abs(dx*.23));
 }
 if(drop){
  toe=lerp(toe,add(root,side*(103+26*cos(t+j)),-8+64*sin(t+j*.52)),drop);
  knee=lerp(knee,add(root,side*(70+15*j),-115+26*sin(t+j)),drop);
 }
 if(roll){
  const dir=(j+.35+(far?.3:0))*PI/4;
  const a=dir+.22*flail*sin(t+2*j+(far?PI:0));
  knee=lerp(knee,add(root,-118*cos(a),-78-43*sin(a)),roll);
  toe=lerp(toe,add(root,-184*cos(a),-151-78*sin(a)+39*flail*cos(t+j*1.7+(far?PI:0))),roll);
 }
 if(fold){
  knee=lerp(knee,[mix(root[0],x,.60),-42-5*j],fold);
  toe=lerp(toe,[mix(root[0],x,.43),-1],fold);
 }
 const v=q.attack;
 if(j===3&&v.spread){
  const reach=v.spread;
  knee=lerp(knee,[far?220:116,-243-57*reach],reach);
  toe=lerp(toe,[far?324:102,far?-74:-98],reach);
 }
 if(j===3&&v.hook){
  const target=offset(v.ankles,v.rotation,far?-35:33,0);
  toe=lerp(toe,target,v.hook);
  knee=lerp(knee,[(far?177:100)+25*cos(t),min(-180,target[1]-39)],v.hook);
 }
 if(v.press&&j>=2){
  const front=j===3;
  knee=lerp(knee,[front?182:49,front?-147:-133],v.press);
  toe=lerp(toe,[front?238:78,front?-53:-8],v.press);
 }
 const ankle=offset(lerp(knee,toe,.49),angle(knee,toe),0,
   -side*(15+10*walk*sin(phase*TAU)));
 ankle[1]=mix(ankle[1],-27-2*j,fold);
 shell(root,knee,far?14:18,11,far,2);
 shell(knee,ankle,far?12:16,10,far,3);
 foot(ankle,toe,far,climb||ceiling||v.hook);
 if(j===3&&v.hook>.5)at(toe,v.rotation,()=>{
  pathFill('M-13 -11 Q-18 7 5 13 L14 4 Q-5 10 -8 -12Z',gold,black,2);
 });
}
// Tail plates follow two continuous splines. Bending is distributed from
// the bulb through the articulated metasoma, out to the independent hook.
function tail(q){
 const {t,hit,shriek,fold,roll}=q;
 const w=sin(t),h=cos(t);
 const down=max(fold,roll);
 const a=add(q.bulb,-49,-6);
 const b=lerp([-285-12*w,-225+q.sink],[-246,-48],down);
 const d=lerp([-316+6*h,-401+21*w],[-333,-95],down);
 const e=lerp([-193+13*h,-418+8*w-24*shriek],[-286,-181+12*h],down);
 const f=lerp([-151+11*h,-435+8*w-20*shriek],[-262,-221],down);
 const tip=lerp([-121+12*h-25*hit,-400+11*w+6*hit-26*shriek],[-195,-184+14*w],down);
 const joint=lerp([-130+12*h,-421+11*w-26*shriek],[-228,-214],down);
 if(q.attack.spray){
  const u=q.attack.spray,arc=sin(PI*u);
  for(const [p,target] of [[d,[-241,-485]],[e,[43,-469]],[f,[146,-457]],
    [joint,[190,-359]],[tip,[193,-266]]]){
   p[0]=mix(p[0],target[0],u);
   p[1]=mix(p[1],target[1],u)-arc*60;
  }
 }
 const v=q.attack;
 if(v.arch){
  for(const [p,target] of [[d,[-225,-497]],[e,[-31,-488]],[f,[74,-488]],
     [joint,[100,-447]],[tip,[109,-416]]]){
   [p[0],p[1]]=lerp(p,target,v.arch);
  }
  if(v.pierce){
   const end=add(v.chest,-54,-71);
   for(const [p,target] of [[e,[-15,-476]],[f,[119,-471]],
       [joint,add(end,-33,-70)],[tip,end]]){
    [p[0],p[1]]=lerp(p,target,v.pierce);
   }
  }
 }
 const point=u=>u<.71?curve(a,b,d,e,u/.71):curve(e,f,joint,tip,(u-.71)/.29);
 for(let j=0;j<10;j++){
  const u=j/10,A=point(u),B=point(u+.1);
  const r=30-11*u;
  shell(A,B,r,r*.86,false,1);
  at(A,angle(A,B),()=>{
   const n=hypot(B[0]-A[0],B[1]-A[1]);
   pathFill(`M0 0 L${n*.31} ${-r*.45} L${n*.81} -1 L${n*.36} ${r*.55}Z`,
    grad(0,-r,0,r,'#c78cad','#891435','#230d2c'),'#e9977866',1);
   line(`M1 0L${n*.38} ${-r*.31} L${n*.56} -4`,'#ff8c97',1);
  });
 }
 const turn=v.arch?mix(.56+.19*sin(t-.5),.22,v.arch):
  mix(.56+.19*sin(t-.5)+q.hit*.39-.67*down,.58,q.attack.spray);
 if(v.pierce)v.barb={tip,turn};
 at(tip,turn,()=>{
  sprite('barb');
  const u=(t/TAU+.28)%1;
  const p=[68,58];
  light([51,31],35,'#c4ff10');
  if(q.attack.spray)light(p,44*q.attack.spray,'#caff19');
  if(down<.64&&!v.pierce){
   const falling=max(0,(u-.72)/.28);
   const a=offset(p,-turn+(q.ceiling?PI:0),0,4+falling*falling*38);
   at(a,-turn+(q.ceiling?PI:0),()=>{
    c.globalAlpha*=min(1,1.15-falling);
    const size=.38+.75*min(1,u/.72);
    c.scale(size,size);
    pathFill('M0 -9Q10 6 0 6Q-9 6 0 -9',grad(-4,0,4,0,'#678300','#b8f211','#efff54'),'#ffff9f',.9);
    oval(-1,1,1.3,2.4,'#faffd7');
   });
  }
 });
}
function fist(q,p,rot,flip,far){
 let tip;
 at(p,rot,()=>{
  c.scale(1,flip);
  const flesh=grad(0,-9,0,8,'#edc6e0','#a675ac','#4f2c5c','#2d142e');
  pathFill('M-6 -6 Q6 -7 14 -11L21 5Q13 11 -5 5Z',flesh,black,1.3);
  for(let k=3;k>=0;k--){
   const a=-.84+.48*k+.13*sin(q.t+k*.78);
   const reach=k===3?13:21-abs(k-1)*2;
   at([12,-8+k*4.6],a,()=>{
    pathFill(`M-1 -3L${reach*.52} -6L${reach} -3L${reach+3} 0 L${reach*.54} -1 L1 3Z`,
     flesh,black,1.1);
    pathFill(`M${reach-1} -3 q7 2 10 12 l-12 -9Z`,far?'#b37664':pearl,'#361c37',1);
   });
   if(k===1)tip=offset(p,rot,12+cos(a)*reach,flip*(sin(a)*reach-5));
  }
 });
 return tip;
}
function arm(q,far,high){
 const {torso,tilt,t,roll,fold,hit,shriek}=q;
 const root=offset(torso,tilt,far?22:-27,high?-118:-80);
 const swing=t+(far?0:PI)+(high?0:1.1);
 const w=sin(swing),h=cos(swing);
 let elbow,palm,turn;
 if(high){
  elbow=add(root,far?61:-53,24+12*w-28*shriek);
  palm=add(elbow,far?36+10*w:-28+18*w,-60+9*h);
  turn=far?-.81+.39*h:-1.03+.47*h;
 }else{
  elbow=add(root,far?64:23,35+13*w-27*shriek);
  palm=add(elbow,far?65:72,-27+17*h-31*shriek);
  turn=-.2+.34*w;
 }
 elbow=lerp(add(elbow,-23*hit,-28*hit),add(root,far?46:-25,-56+24*w),roll);
 palm=lerp(add(palm,-40*hit,-28*hit),add(elbow,41*w,-65+11*h),roll);
 const bend=far?1:-1;
 elbow=lerp(elbow,[root[0]+bend*31,-39-(high?40:8)],fold);
 palm=lerp(palm,[elbow[0]+63,-24-(high?20:0)],fold);
 turn=mix(turn,-1.1+.69*w,roll);turn=mix(turn,.16,fold);
 if(q.attack.press){
  const weight=q.attack.press;
  elbow=lerp(elbow,high?[ far?175:62,-136+13*w ]:[far?185:114,-151],weight);
  palm=lerp(palm,high?[far?221:31,-71+10*h]:[far?204:192,-85+6*w],weight);
  turn=mix(turn,high?1.67:1.15,weight);
 }
 // Upper arms are violet skin between black and gilt armbands.
 at(root,angle(root,elbow),()=>{
  const l=hypot(root[0]-elbow[0],root[1]-elbow[1]);
  const skin=grad(0,-11,0,11,'#f1cce9','#9b77ad','#765484','#49294e','#331e3b');
  pathFill(`M-4 -10 Q${l*.4} -16 ${l} -7 L${l+4} 6 Q${l*.4} 14 -5 10Z`,skin,black,1.4);
  shell([0,0],[l*.47,0],15,11,far,1);
 });
 shell(elbow,palm,12,7,far,2);
 return fist(q,palm,turn,high?1:-1,far);
}
function silk(q,a,b,end,far){
 const w=sin(q.t+(far?PI:0));
 const alpha=(1-q.fold)*(1-q.roll)*(1-q.hit)*(1-(q.attack.clear||0));
 if(alpha<=.01)return;
 c.save();c.globalAlpha*=alpha;
 const side=far?1:-1;
 for(let j=0;j<5;j++){
  const target=lerp(b,end,j/4),via=lerp(a,target,.5);
  const mid=add(via,side*(9*j+8*w),14+10*j);
  const str=`M${a} Q${mid} ${target}`;
  line(str,'#aaaff24a',2.5);
  line(str,j===0?'#edfdffed':'#e4eaffae',j===0?1.2:.78);
  if(!(j%2)){
   const t=.45+.27*sin(q.t+j*.8),p=lerp(lerp(a,mid,t),lerp(mid,target,t),t);
   oval(...p,1.4,1.4,'#fff');
  }
 }
 c.restore();
}
function pincer(q,far){
 const {t,pelvis,fold,roll,hit,shriek}=q;
 const w=sin(t+(far?PI:0)),h=cos(t+(far?PI:0));
 const base=add(pelvis,far?25:4,-23);
 let elbow=add(base,far?67:11,far?-8:49);
 let wrist=add(elbow,far?65:79,far?-16:2-20*q.ceiling-14*q.impact);
 elbow=add(elbow,7*h-19*hit,10*w-35*shriek-14*hit);
 wrist=add(wrist,14*h-22*hit,12*w-62*shriek-32*hit);
 elbow=lerp(elbow,add(base,48,-48+12*h),roll);
 wrist=lerp(wrist,add(elbow,(far?18:-40)+20*w,far?-72:-95),roll);
 elbow=lerp(elbow,[far?122:57,-20],fold);
 wrist=lerp(wrist,[far?159:101,-44],fold);

 let turn=(far?-.11:.13)+.11*w-.31*shriek-.42*hit;
 turn=mix(turn,(far?-1:-1.94)+.25*h,roll);turn=mix(turn,-.09,fold);
 const {raise,strike,high,cross,cast}=q.attack;
 const sign=far?-1:1;
 let gape=-.17+.17*h+.18*shriek;
 if(raise||strike){
  const lead=far===high;
  elbow=lerp(elbow,[lead?101:50,-187+sign*41],raise);
  wrist=lerp(wrist,[lead?176:112,-248+sign*44],raise);
  turn=mix(turn,lead?-.85:-.57,raise);
  gape=mix(gape,.54,raise);
  elbow=lerp(elbow,[lead?153:113,-146+sign*55],strike);
  wrist=lerp(wrist,[lead?222:192,-122+(q.attack.level||0)+(cross?-1:1)*sign*(cross?64:42)],strike);
  turn=mix(turn,sign*(cross?.66:-.17),strike);
  gape=mix(gape,-.26,strike);
 }
 if(cast){
  elbow=lerp(elbow,[56,-92+sign*24],cast);
  wrist=lerp(wrist,[122,-105+sign*43],cast);
  turn=mix(turn,.21+sign*.11,cast);
 }
 if(q.attack.clear){
  const u=q.attack.clear;
  elbow=lerp(elbow,[far?74:-24,-128+14*w],u);
  wrist=lerp(wrist,[far?144:-77,-107+14*h],u);
  turn=mix(turn,far?-.21:-2.94,u);
 }
 shell(base,elbow,22,17,far,2);shell(elbow,wrist,19,15,far,1);
 at(wrist,turn,()=>{
  sprite('jaw');
  at([22,6],gape,()=>sprite('mandible'));
 });
}
function face(q){
 const {neck,tilt,t,hit,fold,shriek,roll,slip}=q;
 const a=tilt+.045*sin(t+.6)-.36*hit-.49*shriek-.72*roll-.38*fold;
 at(neck,a,()=>{
  sprite('head');
  const lid=hit>.66||fold>.6||q.blink;
  if(lid){
   pathFill('M8 -42Q14 -46 21 -39L18 -37L11 -38Z','#855979','#381d39',.7);
   line('M7 -42Q16 -35 21 -39',black,1.75);
  }else{
   light([16,-41],10,'#ff9c00');
   oval(17,-41,2.8,1.45,'#fff968');oval(18,-41,.63,1.5,'#6b1f23');
  }
  for(const [x,y] of [[12,-55],[17,-52],[20,-49],[23,-48]]){
   oval(x,y,2.35,2.05,'#a40021');oval(x-.65,y-.8,.9,.87,'#ffdfd2');
  }
  if(q.attack.fangs){
   const gape=q.attack.fangs;
   pathFill('M16 -23 Q25 -31 32 -23 Q26 -11 16 -23Z','#440c23',black,1.3);
   for(const x of [20,28])pathFill(`M${x} -24 l5 0 q3 ${8+gape*9} -3 ${9+gape*11}Z`,pearl,black,.9);
   light([29,-14],18*gape,'#bcff38');
  }
  if(hit+shriek>.21){
   const g=hit+shriek;
   pathFill(`M22 -24L29 -24L28 ${-24+9*g} Q22 -19 22 -24`,'#31081e','#5a1934',1.2);
   pathFill('M23 -24L26 -24L25 -20Z',pearl);
  }
 });
 const crown=offset(neck,a,-6,-57);
 at(lerp(crown,[223,-50],slip),a-.17+slip*1.63,()=>sprite('crown'));
}
// The silver underlocks trail the head rather than inheriting every rotation.
function hair(q){
 const {neck,t,fold,roll}=q;
 const limp=max(fold,roll);
 for(let j=0;j<11;j++){
  const a=offset(neck,q.tilt-.72*roll-.38*fold,-14-j*1.6,-42+2*j);
  const w=sin(t-.38*j),s=cos(t-.31*j);
  const b=add(a,-70+12*w,7+3*j);
  const d=lerp(add(neck,-42+16*s,47-3*j),add(neck,-65,-103+18*w),q.ceiling?1:0);
  const e=lerp(add(d,-84+5*j,-5+27*w),add(neck,-125+26*s,-23+16*w-3*j),limp);
  const hair=grad(...a,...e,'#716188','#cec3dd','#fcf7ff','#877298','#d7c6ee');
  pathFill(`M${a}C${b} ${d} ${e}C${add(d,15,-9)} ${add(b,4,-11)} ${a}Z`,hair,'#533957',.6);
  line(`M${a}C${b} ${d} ${e}`,'#fff5ffb0',1);
 }
}
function draw(q){
 const {t,pelvis,torso,bulb,tilt}=q;
 tail(q);
 c.save();c.globalAlpha*=.91;
 for(let j=0;j<4;j++)leg(q,j,true);
 pincer(q,true);
 const upper=arm(q,true,true),lower=arm(q,true,false);
 silk(q,upper,lower,add(torso,51,-66),true);
 c.restore();
 at(bulb,-.09+.048*sin(t)+.51*q.roll,()=>sprite('abdomen'));
 at(pelvis,.04+.08*q.hit,()=>{
  const f=c.createRadialGradient(-16,-33,3,-32,0,127);
  f.addColorStop(0,'#9c4269');f.addColorStop(.51,'#3a162f');f.addColorStop(1,'#100819');
  oval(-23,3,122,58,f);
  for(let j=0;j<5;j++)shell([-102+j*32,-26],[-86+j*34,33],24,13,false,1);
 });
 if(q.attack.pin)leg(q,3,false);
 hair(q);
 at(torso,tilt,()=>sprite('armor'));
 face(q);
 if(q.hero&&q.attack.pin)drawCaptive(q);
 for(let j=0;j<4;j++){
  if(q.attack.pin&&j===3)continue;
  if(q.hero&&q.attack.invert&&j===3)drawCaptive(q);
  leg(q,j,false);
 }
 arm(q,false,false);const nearHigh=arm(q,false,true);
 silk(q,nearHigh,add(q.bulb,40,-40),add(q.pelvis,-28,-13),false);
 pincer(q,false);
 if(q.attack.barb){
  const {tip,turn}=q.attack.barb;
  at(tip,turn,()=>sprite('barb'));
 }
 if(q.attack.burst){
  const v=q.attack;
  at(v.chest,0,()=>{
   c.globalAlpha*=v.burst;
   light([0,0],51,'#c4ff19');
   for(let n=0;n<11;n++)at([0,0],t+n*TAU/11,()=>{
    pathFill(`M6 -2L${16+21*abs(sin(n*83))} 0L6 2Z`,n%2?'#fffcc3':'#c8ff46');
   });
  });
 }
 if(q.attack.web){
  c.save();c.globalAlpha*=q.attack.web;
  const knot=[168,-202];
  light(knot,71,'#b9dfff');
  for(let j=0;j<10;j++){
   const h=sin(j*3+t),r=12+8*sin(j+t);
   const start=add(bulb,-38+8*j,-18+17*h);
   light(start,23,'#c3bdff');
   line('M'+start+' Q-24 '+(-119+53*h)+' '+add(knot,r*h,12*cos(j+t)),'#edeaffb0',1.8);
   at(knot,j+.4*t,()=>line('M-25 0 Q0 '+(r*2)+' 25 0Q0 '+(-2*r)+' -25 0','#fffaff',1.7));
  }
  c.restore();
 }
 if(q.silk)silkHeap(q);
}
function silkHeap(q){
 const {silk:u,fade,t}=q;
 // Spun layers gather from the buckled knees upwards. The last threads
 // break into curls and leave a thin residue at the original contact line.
 c.save();c.globalAlpha=u*(1-.89*fade);
 const y=-8-184*u+166*fade;
 for(let j=0;j<30;j++){
  const f=j/30,v=j*2.39996;
  const x=258*cos(v)+14*sin(t+v);
  const h=y*(.45+.52*(1-abs(x)/280))*(.56+.44*f);
  const p=`M${-249+38*sin(v)} -2 Q${x} ${h*2.2} ${236+35*cos(v)} -2 Q${x} ${h*1.52} ${-249+38*sin(v)} -2Z`;
  pathFill(p,'#e4e3ff18',j%3?'#e2deffa3':'#f6f2ff',1+j%3*.55);
 }
 for(let j=0;j<27;j++){
  const x=234*sin(j*6.2+t*.16),h=(1+sin(j*.57))*55+60;
  const p=add([x,y],42*cos(j+t),-h*fade);
  line(`M${p}q15 -16 33 -9t22 -14`,'#dadcfa',1.25);
  oval(...p,2,2,'white');
 }
 c.restore();
}
// Captures share the same rig as the floor moves. The two front feet
// track the ankle sockets throughout the swing. The stinger uses the
// captive's rotated chest, so neither contact depends on screen direction.
function capturePose(key,i,u,a){
 const wave=sin(TAU*u);
 if(key==='rush'){
  const wind=smooth(i/4)*(1-smooth((i-4)/3));
  const run=smooth((i-4)/2)*(1-smooth((i-8)/3));
  a.fangs=wind+run;a.sink=-21*wind+26*run;
  a.tilt=-.31*wind+.64*run;a.clear=.82*run;a.step=u;
 }else if(key==='lunge'){
  a.spread=smooth(i/4)*(1-smooth((i-4)/3));
  a.hook=smooth((i-4)/2)*(1-smooth((i-8)/3));
  a.ankles=[282,-21];a.rotation=0;
  a.arch=a.clear=smooth(i/4)*(1-smooth((i-8)/3));
  a.tilt=-.18*a.spread+.27*a.hook;a.sink=-15*a.spread+29*a.hook;
 }else if(key==='pin'||key==='bite'){
  a.pin=true;
  const bite=key==='bite',down=bite?1:smooth(i/6),release=bite?smooth((i-7)/4):0;
  const lean=bite?smooth(i/6)*(1-release):0;
  a.press=down*(1-release);
  a.clear=(.82+.18*down)*(1-release);
  a.tilt=(.61+.19*down+.61*lean+.054*wave)*(1-release);
  a.sink=(28+12*down+8*lean+4*wave)*(1-release);
  a.retreat=33*lean;a.fangs=(.62+.36*lean)*(1-release);
  a.chest=[145,-48];a.burst=bite&&i>=6&&i<9?1-(i-6)/3:0;
 }else if(key==='lift'||key==='stab'){
  const stab=key==='stab',drop=stab?smooth((i-7)/4):0;
  a.invert=true;
  a.hook=1-(stab?smooth((i-7)/2):0);
  a.arch=a.clear=1-drop;
  a.tilt=stab?-.32*(1-drop)+.07*wave:.28-.6*smooth(u);
  a.sink=stab?-14*(1-drop)+6*wave:29-43*smooth(u);
  a.rotation=stab?-PI+.11*sin(2*TAU*u)+drop*PI/2:
    [0,-.17,-.42,-.78,-1.15,-1.55,-1.98,-2.42,-2.86,-3.14,-3.23,-3.14][i];
  a.ankles=stab?[211+wave*9+82*drop,-330+12*sin(2*TAU*u)+278*drop]:
    [[282,-21],[277,-52],[267,-90],[263,-132],[256,-174],[244,-220],
     [231,-269],[213,-307],[200,-326],[202,-338],[208,-334],[211,-330]][i];
  a.chest=offset(a.ankles,a.rotation,0,-135);
  a.pierce=stab?smooth((i-2)/4)*(1-smooth((i-7)/3)):0;
  a.burst=stab&&i>=6&&i<9?1-(i-6)/3:0;
 }
}
// Current Reina atlases are at the same 1.3x density. Use the actual
// struggle and knockdown drawings, including each form's clothing and hair.
function drawCaptive(q){
 const {attack:v,hero,key,i}=q;
 let source,n,origin,rotation=0,pivot;
 if(v.pin||key==='stab'&&i>=9){
  const falling=key==='pin'&&i<6,heavy=hero.form==='earth';
  source=falling||heavy||key==='stab'?hero.down:hero.pin;
  n=falling?i+1:key==='stab'?i:heavy?[6,7,6,5,6,7,6,8,7,8,9,10][i]:
    (key==='pin'?[0,0,0,0,0,0,1,3,4,5,4,3]:[3,4,5,7,5,4,2,1,2,3,1,0])[i];
  const y=falling?32*sin(PI*i/6):key==='stab'?(11-i)**2*18:0;
  origin=[key==='stab'?202:190+(falling?60*(1-i/6)**1.7:0),-2-y];
  pivot=[224,source===hero.down?hero.bottom[n]:432];
 }else{
  source=hero.bound;
  n=key==='lift'?i:[11,9,7,5,3,2,1,3,5,7,8,9][i];
  origin=v.ankles;rotation=v.rotation;pivot=[216,414];
 }
 const magnetic=hero.form==='magnetic',w=magnetic?358:448;
 // Magnetic's independent sword keeps floating point down during the lift.
 if(magnetic)at([316,-226+8*sin(q.t)],0,()=>{
  c.scale(1/SCALE,1/SCALE);
  c.drawImage(hero.bound,358,0,90,448,-32,-280,90,448);
 });
 at(origin,rotation,()=>{
  c.scale(1/SCALE,1/SCALE);
  c.drawImage(source,n%6*448,Math.floor(n/6)*448,w,448,-pivot[0],-pivot[1],w,448);
 });
}
function attackPose(key,i,u){
 const a={raise:0,strike:0,cast:0,web:0,spray:0,tuck:0,sink:0,tilt:0};
 if(key==='weave'){
  const spread=sin(PI*u);
  a.raise=.84*spread;a.web=spread;a.sink=-18*spread;
  a.tilt=-.34*spread+.17*sin(TAU*u);a.high=true;
 }else if(key==='ascend'){
  a.tuck=.42+.25*sin(TAU*u);a.raise=.46+.36*sin(2*TAU*u);
  a.tilt=-.36+.18*cos(TAU*u);a.sink=6*sin(2*TAU*u);
  a.web=.43+.25*cos(2*TAU*u);
 }else if(key==='powerSlash'){
  a.tuck=.55+.29*sin(PI*u);a.raise=1-smooth((i-5)/5);
  a.high=true;a.cross=true;a.strike=smooth((i-3)/3)*(1-smooth((i-7)/4));
  a.tilt=-.24+.96*a.strike;a.sink=12+22*a.strike;
 }else if(key==='dazed'){
  a.sink=44+7*cos(TAU*i/12);a.tilt=.48+.16*sin(TAU*i/12);
  a.cast=.83+.17*cos(TAU*i/12);a.clear=.51+.15*sin(TAU*i/12);
 }else if(key.startsWith('snap')){
  const n=Number(key.at(-1));
  a.high=n%2===0;
  a.step=u;
  a.level=[0,-16,26,-8][n-1];
  a.raise=smooth(i/3)*(1-smooth((i-5)/5));
  a.strike=smooth((i-3)/2)*(1-smooth((i-6)/5));
  a.sink=-19*a.raise+(n===4?44:27)*a.strike;
  a.tilt=[.38,.27,.48,.54][n-1]*a.strike-.24*a.raise;
 }else if(key==='crouch'){
  a.tuck=.24*smooth(u);a.sink=48*smooth(u);a.tilt=.46*smooth(u);
  a.raise=smooth(u)*.55;
 }else if(key==='leap'||key==='dive'){
  const dive=key==='dive';
  a.tuck=.28+.58*sin(PI*u);a.raise=.55+.45*sin(PI*u);
  a.sink=32-37*sin(PI*u);
  a.tilt=dive?.37+.38*sin(PI*u):.42-.65*sin(PI*u);
  a.cross=true;a.strike=.83*smooth((u-.67)/.33);
 }else if(key==='cross'){
  a.cross=true;a.strike=1-smooth((i-3)/8);
  a.sink=44*a.strike;a.tilt=.51*a.strike;
 }else if(key==='web'||key==='acid'){
  const wind=smooth(i/5)*(1-smooth((i-8)/3));
  a.cast=wind;
  if(key==='web')a.web=wind*(1-smooth((i-5)/2));
  else a.spray=wind;
  a.sink=(key==='web'?-27:12)*wind;
  a.tilt=key==='web'?-.39*wind+.52*sin(PI*norm((i-5)/5)):-.26*wind;
 }
 capturePose(key,i,u,a);
 return a;
}
function pose(key,i,n){
 const u=i/(n-1),idle=key==='idle',climb=key==='climb',ceiling=key==='ceiling',walk=key==='stalk'||climb||ceiling;
 // Loop phases omit the repeated endpoint.
 const t=TAU*i/n;
 const hit=key==='hit'?[0,.54,.92,1,.93,.79,.61,.42,.23,.1,.03,0][i]:0;
 const defeat=key==='defeat',turn=key==='knockdown',flail=key==='flail'?1:turn?smooth((u-.66)/.34):0;
 const shriek=defeat?smooth(u/.17)*(1-smooth((u-.21)/.18)):0;
 const fold=defeat?smooth((u-.19)/.39):0;
 const slip=defeat?smooth((u-.36)/.31):0;
 const silk=defeat?smooth((u-.43)/.31):0;
 const fade=defeat?smooth((u-.70)/.3):0;
 const roll=turn?smooth((u-.07)/.68):flail;
 const attack=attackPose(key,i,u);
 const falling=key==='drop';
 const drop=falling?smooth(u/.26)*(1-smooth((u-.43)/.29)):attack.tuck;
 const impact=falling?max(0,sin((u-.69)*PI/.31))*(u>.69):0;
 const sink=(walk?5*sin(t*2):4*sin(t))+22*hit+67*fold-23*shriek+
  (climb?27:ceiling?40:0)+impact*48+attack.sink;
 const pelvis=lerp([36-29*hit-(attack.retreat||0),-130+sink],[0,-116+5*sin(t)],roll);
 const bulb=lerp(add(pelvis,-145,-66+9*sin(t-.85)+fold*10),[-114,-108+3*sin(t)],roll);
 const torso=add(pelvis,20,-26);
 const tilt=.092+.04*sin(t-.34)+.18*walk+.20*climb+.31*ceiling-.36*hit+
  .92*fold-.17*shriek+1.16*roll+impact*.26+attack.tilt;
 const neck=offset(torso,tilt,6,-146);
 return {key,i,attack,t,walk,climb,ceiling,hit,shriek,fold,slip,silk,fade,roll,flail,drop,impact,
  sink,pelvis,bulb,torso,neck,tilt,blink:idle&&i===8||key==='dazed'&&i<8};
}
const moves={
 idle:{loop:true},stalk:{loop:true,stride:88},
 climb:{loop:true,stride:99,surface:'wall'},
 ceiling:{loop:true,stride:88,surface:'ceiling'},
 drop:{airborne:[1,2,3,4,5,6,7],land:8},
 hit:{peak:3},knockdown:{airborne:[1,2,3,4,5,6,7,8],land:9},
 flail:{loop:true,surface:'back'},
 defeat:{frames:24,buckle:5,collapse:13,dissolve:[17,23]}
};
const snap={tell:[0,4],active:[5,6],hit:5,recover:[7,11]};
const air={airborne:Array.from({length:12},(_,i)=>i)};
Object.assign(moves,{
 snap1:snap,snap2:snap,snap3:snap,snap4:snap,
 crouch:{tell:[0,11]},leap:air,dive:air,cross:{hit:0,active:[0,1],recover:[2,11]},
 web:{tell:[0,5],release:6,recover:[7,11]},acid:{tell:[0,4],active:[5,8],recover:[9,11]}
});
Object.assign(moves,{
 rush:{tell:[0,4],active:[5,8],recover:[9,11]},
 lunge:{tell:[0,4],active:[5,8],recover:[9,11]}
});
Object.assign(moves,{
 weave:{tell:[0,3],active:[4,9],recover:[10,11]},
 ascend:{...air,loop:true},powerSlash:{...air,tell:[0,4],active:[5,7],hit:6,recover:[8,11]},
 dazed:{loop:true}
});
const captures={
 pin:{paired:true,reinaX:517},bite:{paired:true,reinaX:517,hit:6},
 lift:{paired:true,reinaX:537},stab:{paired:true,reinaX:537,hit:6,releaseX:529}
};
const manifest={creature:'detesta',facing:'right',cell:[W,H],centerX:CX,baseline:BASE,
 idleHeight:432,drawHeight:332,motionCheck:true,moves:{}};
const cell=createCanvas(W*SS,H*SS),sample=createCanvas(W,H),small=sample.getContext('2d');
function bounds(ctx,x,y){
 const pixels=ctx.getImageData(x,y,W,H).data;
 let l=W,r=0,a=H,b=0;
 for(let i=3;i<pixels.length;i+=4){
  if(pixels[i]<=32)continue;
  const n=i>>2,X=n%W,Y=(n/W)|0;
  l=min(l,X);r=max(r,X+1);a=min(a,Y);b=max(b,Y+1);
 }
 return [l,a,r,b];
}
function sheet(key,opts,hero){
 const frames=opts.frames||12,cols=6,boundsList=[];
 const atlas=createCanvas(W*cols,H*(frames/cols)),ctx=atlas.getContext('2d');
 for(let i=0;i<frames;i++){
  c=cell.getContext('2d');c.resetTransform();c.clearRect(0,0,W*SS,H*SS);
  c.save();c.scale(SS,SS);c.translate(CX,BASE-58);c.scale(SCALE,SCALE);
  c.lineCap=c.lineJoin='round';
  const q=pose(key,i,frames);
  q.hero=hero;
  c.globalAlpha=1-q.fade;
  draw(q);
  c.restore();
  small.clearRect(0,0,W,H);small.drawImage(cell,0,0,W,H);
  const [l,a,r,b]=bounds(small,0,0);
  const air=opts.airborne?.includes(i);
  const lift=air?(opts.land?Math.round((key==="drop"?46:66)*sin(i*PI/opts.land)):12)+max(0,BASE-58-b):0;
  const x=i%cols*W,y=Math.floor(i/cols)*H;
  // Keep the edge antialiasing, excluding faint matte residue below contact.
  if(l<5||r>W-5||a+BASE-b-lift<5||a===0||b===H)throw Error(key+" exceeds cell at "+i+" "+[l,a,r,b,lift]);
  ctx.save();ctx.beginPath();ctx.rect(x+4,y+4,W-8,BASE-lift);ctx.clip();
  ctx.drawImage(sample,x,y+BASE-b-lift);ctx.restore();
  const box=bounds(ctx,x,y);
  boundsList.push(box);
  if(process.env.DEBUG)console.log(key,i,[l,a,r,b],box);
 }
 const file=key+(hero?'-{form}':'')+'.png';
 fs.writeFileSync(path.join(OUT,file.replace('{form}',hero?.form)),atlas.toBuffer('image/png'));
 if(!hero||hero.form==='normal')manifest.moves[key]={file,frames,cols,loop:false,...opts,bounds:boundsList};
}
function effect(key,cell,pivot,loop,drawFrame){
 const [w,h]=cell,atlas=createCanvas(w*6,h*2);
 c=atlas.getContext('2d');c.lineCap='round';
 for(let i=0;i<12;i++){
  at(add(pivot,i%6*w,Math.floor(i/6)*h),0,()=>drawFrame(TAU*i/12,i));
 }
 const file=key+'.png';
 fs.writeFileSync(path.join(OUT,file),atlas.toBuffer('image/png'));
 manifest.projectiles[key]={frames:12,cols:6,cell,pivot,loop,file};
}
// One continuous silk filament. Both endpoints stay pinned as the wave
// propagates, while smaller fibres oscillate independently around it.
function trapEffects(){
 for(const mode of ['still','vibrating','burning','frozen','shattering']){
  const fire=mode==='burning',ice=mode==='frozen',split=mode==='shattering',pluck=mode==='vibrating';
  effect('strand-'+mode,[336,96],[8,48],!fire&&!split,(t,i)=>{
   const u=i/11,phase=pluck?2*t:t;
   const wave=x=>sin(PI*x/320)*((pluck?19:ice?1:3)*sin(phase+x/67)+2*cos(x/41-phase));
   if(!split){
    for(let j=0;j<4;j++){
     const strand=[];
     for(let x=0;x<=320;x+=4){
      const y=wave(x)+(j===0?0:sin(x/12+j*2+t)*(j+.5)*sin(PI*x/320));
      strand.push([x,y]);
     }
     const d='M'+strand.join('L');
     if(!j)line(d,'#1f1736ac',5);
     line(d,j===0?'#fffdf8':ice?'#99eaff':pluck?'#ff7186':fire?'#ffa721':'#c8c7ff',j===0?2.3:1.1);
    }
   }
   for(let j=0;j<22;j++){
    const x=10+j*14+3*cos(t+j),y=wave(x);
    if(ice||split){
     const sign=j%2?-1:1;
     at([x,y+(split?sign*22*u+7*u*u:0)],(split?j+u*7:sin(j+t)*.35),()=>{
      const size=split?1-.82*u:1;
      c.scale(size,size*sign);
      pathFill('M-6 -1L-1 -6L6 0L1 11Z',grad(-4,-1,5,2,'#69b2ff','#ffffff','#65dcff'),'#d8fcff',.9);
     });
    }else if(fire){
     const h=8+18*(.5+.5*sin(t*2+j*38));
     const bend=6*cos(j+t);
     at([x,y],0,()=>{
      pathFill(`M-7 2Q-7 -7 ${bend} ${-h}Q${bend+9} -4 7 2Q0 7 -7 2`,grad(0,3,0,-h,'#fff9ab','#ff7c08','#e21635a0'));
      oval(bend,-h-4,1.1,2.4,'#ffdc65');
     });
    }else{
     const r=1.5+1.15*sin(j*4+t);
     oval(x,y,r,1.3*r,'#fffef7');
     if(j%4===i%4)light([x,y],9,pluck?'#ff4747':'#e4faff');
    }
   }
  });
 }
 // Opening sacs. Separate silk strands pull apart as the hatchling falls.
 effect('eggSac',[152,162],[76,79],false,(t,i)=>{
  const u=smooth((i-1)/10);
  for(const side of [-1,1]){
   at([0,-58],-side*.38*u,()=>{
    c.scale(side,1);c.translate(0,58);
    const shell=grad(0,0,38,8,'#361933','#876486','#dfd1ed','#634e70');
    pathFill('M0 -64Q8 -42 24 -29C52 4 39 55 0 61Z',shell,'#b9accc',1.3);
    for(let j=0;j<14;j++){
     const y=-44+j*7;
     line(`M0 ${y+7*sin(j)} Q${35-abs(y)*.43} ${y+17*cos(j)} ${max(6,42-abs(y)*.61)} ${y+9}`,'#f8ecff99',1.2);
    }
    for(let j=0;j<5;j++){
     const y=j*17-37;
     const x=10+11*sin(j*.8);
     oval(x,y,6,9,'#42354b9c');oval(x-2,y-3,2,3,'#ffe1e69a');
    }
   });
  }
  for(let j=0;j<8;j++){
   const y=j*11-29,w=(y+58)*u*.34+9;
   line(`M${-w} ${y} Q0 ${y+18*cos(t+j)} ${w} ${y-8}`,'#fff2fcac',1.2);
  }
 });
}
function effects(){
 manifest.projectiles={};
 trapEffects();
 effect('silkBall',[112,112],[56,56],true,t=>{
  light([0,0],48,'#8b8eff');
  oval(0,0,22+3*cos(t),21,'#7c74b8');
  for(let j=0;j<20;j++){
   at([0,0],t+j*2.4,()=>{
    const r=19+6*sin(t+j),b=12+9*cos(t*2+j*1.7);
    line(`M${-r} 0Q3 ${2*b} ${r} 0Q0 ${-2*b} ${-r} 0`,j%3?'#ffffff':'#b7bcff',1.7);
    if(j%4===0)line(`M-11 -13 Q-40 9 -31 ${21+8*sin(t+j)}`,'#dbe7ff',1.5);
   });
  }
  light([-4,-4],20,'#ffffff');
 });
 effect('acidCone',[328,186],[12,18],false,(t,i)=>{
  const fill=grad(0,0,299,109,'#eaff8f','#aef824cb','#479c05a8','#97dd3611');
  pathFill('M0 -5 Q169 13 299 33 L292 133 Q161 117 0 5Z',fill);
  for(let j=0;j<56;j++){
   const u=(i/8+j*.618)%1,v=.08+.91*(.5+.5*sin(j*78));
   const x=295*u,y=(31+101*v)*u+6*sin(t+j)*u;
   const r=1.5+3.7*v;
   line(`M${max(0,x-32*u)} ${y*.89}L${x} ${y}`,j%2?'#dbff6899':'#76c212cc',r);
   oval(x,y,r,r,'#9bdc1b');oval(x-1,y-1,r*.6,r*.46,'#f2ff94');
  }
  light([13,6],18,'#ecff4a');
 });
 effect('acidPool',[244,96],[122,72],true,t=>{
  oval(0,0,103+4*cos(t),12,'#477514');
  oval(0,-2,99+4*cos(t),9,grad(0,-11,0,8,'#b0f131','#50940b','#d3ff3b'));
  for(let j=0;j<25;j++){
   const u=(t/TAU+j*.37)%1,x=92*sin(73*j)+5*sin(t+j),y=4*cos(j)-3-u*u*(18+25*sin(j)**2);
   const r=(1+7*sin(PI*u))*(1-.5*(j%2));
   oval(x,y,r,r,'#7ac115cd');oval(x-.3*r,y-.3*r,.48*r,.38*r,'#e9ff72');
   oval(x,4*cos(j)-3,9*(1-u),1.4,'#bcff42');
  }
 });
}
async function pairedSheets(form){
 const dir=path.join(OUT,'../reina',form);
 const load=key=>loadImage(path.join(dir,key+'.png'));
 const hero={form,down:await load('knockdown'),bound:await load('bound'),bottom:[]};
 if(form!=='earth')hero.pin=await load('pinned');
 const sample=createCanvas(448,448).getContext('2d');
 for(let n=0;n<12;n++){
  sample.clearRect(0,0,448,448);
  sample.drawImage(hero.down,-(n%6)*448,-Math.floor(n/6)*448);
  const pixels=sample.getImageData(0,0,448,448).data;
  let j=pixels.length-1;
  while(j>0&&pixels[j]<=32)j-=4;
  hero.bottom.push(Math.floor(j/1792)+1);
 }
 for(const [key,options] of Object.entries(captures))sheet(key,options,hero);
}
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 textures(await loadImage(path.join(__dirname,'art/detesta/parts.png')));
 for(const [key,options] of Object.entries(moves))sheet(key,options);
 effects();
 for(const form of ['normal','fire','ice','storm','magnetic','earth'])await pairedSheets(form);
 fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
