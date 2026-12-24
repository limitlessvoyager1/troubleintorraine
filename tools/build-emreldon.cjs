// Run from the repository root with node tools/build-emreldon.cjs
// Uses @napi-rs/canvas 0.1.100. Draw at twice sheet resolution for clean edges.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const {sin,cos,PI,atan2,hypot,max,min,sqrt}=Math;
const W=680,H=528,CX=340,FLOOR=512,N=12,tau=2*PI;
const out=path.resolve(__dirname,'../dist/assets/emreldon');
fs.mkdirSync(out,{recursive:true});
const ink='#071522',deep='#062634',rim='#82fbe5',white='#f4fffc';
const mix=(a,b,u)=>a+(b-a)*u;
const add=([x,y],dx,dy)=>[x+dx,y+dy];
const blend=([x,y],[u,v],t)=>[mix(x,u,t),mix(y,v,t)];
const dir=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]);
const local=([x,y],r,dx,dy)=>[x+dx*cos(r)-dy*sin(r),y+dx*sin(r)+dy*cos(r)];
let c;
function grad(x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
const steel=(x,y,X,Y)=>grad(x,y,X,Y,'#435474','#8ea9bf','#f4fff9','#91d3d2','#52677e');
const scale=(x,y,X,Y)=>grad(x,y,X,Y,'#051a29','#06453f','#018b67','#30d394','#044843','#061d31');
function shape(p,f,s=ink,w=1.45){
 if(f){c.fillStyle=f;c.fill(p)}
 if(s&&w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
const svg=(d,...args)=>shape(new Path2D(d),...args);
function stroke(d,col,w=1){svg(d,null,col,w)}
function at(a,r,draw){
 c.save();c.translate(...a);c.rotate(r);draw();c.restore();
}
function dot(x,y,a,b,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill();
}
// Silver-edged, overlapped lancet scales. The ridge stays on the lit edge.
function plate(x,y,r,w,h,metal=false){
 at([x,y],r,()=>{
  c.scale(w/10,h/15);
  svg('M-10 1 Q-7 -8 0 -10 Q10 -5 10 1 Q9 7 0 15 Q-8 9 -10 1',metal?steel(-10,-3,11,2):scale(-10,0,10,1),ink,1.45);
  stroke('M-9 -1 Q-8 8 0 14 Q8 8 10 1',metal?white:'#86cdc5',1.05);
  stroke('M-2 -7 L0 8 L2 -3',metal?'#ffffffc0':'#81f6c37e',.85);
 });
}
function horn(x,y,r,l,w){
 at([x,y],r,()=>{
  c.scale(l/60,w/10);
  svg('M0 8 C-17 4 -31 -10 -60 -4 C-38 -21 -16 -12 0 -8 Q6 0 0 8',steel(0,-14,0,7),ink,1.4);
  svg('M-58 -5 Q-25 -17 1 1 Q-22 -8 -58 -5',white,null);
  stroke('M-48 -9 Q-22 -18 -4 -9',white,1.05);
  for(let i=1;i<5;i++){
   const a=-i*7;stroke('M'+a+' '+(-6-i*1.3)+' q-4 4 -4 '+(13-1.5*i),'#1939567a',.8);
  }
 });
}
function skull(q){
 // Far horn, nape fan and swept-back silver mane.
 horn(5,-17,.86,62,8);
 for(let i=0;i<5;i++)horn(-9,2+i*5,.45-.17*i,42+9*sin(i*.7),6.4);
 svg('M-29 -14 L-13 -22 L7 -21 Q20 -14 21 -5 L39 3 L44 6 L43 14 L36 20 L13 17 Q-2 29 -17 17 L-25 3Z',scale(-8,19,2,-23),ink,2);
 at([7,11],q.mouth,()=>{
  svg('M-13 1 L34 0 Q37 9 29 11 L12 13 L-8 9 L-15 6',steel(0,2,1,13));
  svg('M-3 4 L33 2 L31 6 L9 9Z','#07172b',ink,.85);
  for(let j=0;j<5;j++)svg('M'+(7+5*j)+' 7 l2 -5 l1 5',white,null);
 });
 svg('M-19 -12 Q-5 -26 13 -14 L19 -6 L32 0 L39 -1 L46 5 L43 13 L25 12 L12 9 L3 10 L-18 6Z',
  grad(0,-21,0,14,'#5de2ad','#018060','#06463e','#022938'));
 svg('M13 10 L43 12 L40 15 L23 14 L12 12 L2 15',deep,ink,1);
 for(let i=0;i<4;i++)svg('M'+(20+i*5)+' '+(11+i*.35)+' l1.6 4 l2 -3.5',white,null);
 svg('M-9 -7 Q0 -10 14 -5 L16 2 L9 5 L-7 0Z',ink,ink,1);
 if(!q.closed){
  svg('M-4 -5 Q5 -3 13 -3 Q10 4 5 2Z','#24ffcd','#00a78b',.8);
  dot(8,-.9,3,2.05,white);dot(9,-1,1,2.1,ink);dot(10,-2,.85,.85,white);
 }
 svg('M-29 -20 Q-12 -26 12 -12 L18 -4 Q6 -4 -7 -7 L-2 -10Z',scale(0,-19,-3,-3));
 stroke('M-27 -20 L-4 -15 L14 -6',rim,1.55);
 svg('M-31 0 L-17 -5 L2 6 L15 6 L5 14 L-16 20 L-9 12 L-31 16 L-17 8 L-37 6 L-19 4Z',scale(-4,18,-10,-5));
 stroke('M-32 6 L-12 3 L0 8 L10 7 M-27 15 L-9 9 L3 10 M-15 19 L6 12','#bdeade',1.15);
 stroke('M17 -6 L32 1 L40 0 L45 5 M16 3 L25 6 L30 5',rim,1.4);
 svg('M33 5 L41 3 L37 7Z',ink,ink,.6);
 stroke('M3 -14 L10 -10 M11 -14 L21 -7 M24 2 L26 4 M29 4 L30 6','#abffe3',.9);
 horn(-11,-16,.58,71,10);
 plate(-14,-16,-.88,7.4,11);
 horn(-1,-19,1.08,28,5);
}
function torso(q){
 const a=q.hip,b=q.body;
 at(a,b,()=>{
  // The spinal plates overlap the base of the neck.
  for(let i=0;i<5;i++)horn(-19+i*7,-96-9*i,.25+.12*i,24-i*1.6,5.8);
  svg('M-18 14 Q-32 6 -25 -19 L-32 -68 Q-47 -93 -19 -109 Q-3 -116 7 -139 L36 -139 Q29 -114 46 -95 Q59 -83 38 -58 L26 -22 Q30 0 14 16Z',
    grad(-35,-80,42,-74,ink,'#074438','#06865a','#03433f','#102638'),ink,2.1);
  for(let i=0;i<6;i++)plate(-17+5*i,-100-i*7,.38,10,11);
  for(let i=0;i<4;i++)plate(29-i*2,-127+i*8,.1,10,10,true);
  svg('M0 -101 L28 -108 Q44 -105 47 -85 L35 -58 L22 -22 L14 10 L2 13 L6 -37 L-4 -76Z',steel(-6,-63,40,-53),ink);
  for(let i=0;i<7;i++){
   at([25-1.7*i,-83+i*13],.155,()=>{
    const w=20-1.4*i;
    svg('M-'+w+' -9 Q-5 -6 4 -1 L'+w+' -9 L'+(w-1)+' 2 L4 13 L-'+w+' 4Z',grad(0,-9,0,13,'#546f81','#a4c4cd','#f2fff9','#829ca9'),'#25465a',1.1);
    stroke('M-'+(w-1)+' 3 L4 11 L'+(w-1)+' 1',white,1);
   });
  }
  for(let i=0;i<5;i++)plate(-11+i*2,-57+i*12,-.54,14-i,15);
  svg('M-30 -84 Q-26 -110 9 -106 Q27 -104 32 -83 Q24 -65 -6 -72 Q-24 -76 -30 -84',
   grad(0,-108,-4,-69,'#74e0a6','#04955a','#005341','#041d2c'),ink,1.8);
  for(let i=0;i<3;i++)plate(-6+i*10,-95+i*5,-.98,8,14);
  stroke('M-23 -98 Q13 -120 31 -84 M4 -71 Q23 -70 31 -83','#a9ffed',1.5);
  plate(34,-89,-.27,8,16,true);
  for(let i=0;i<4;i++)plate(-22+i*1.8,-30+i*11,.26,9.3,13);
 });
 at(local(a,b,23,-133),q.head,()=>skull(q));
}
// Interpolated taper with a moving wave travelling from hip to fin.
function tail(q){
 const {hip:[x,y],t,fold}=q;
 const low=max(0,(y+168)/90),bend=sin(t-.7);
 const pts=[[x+1,y],[x-52,y+40],[x-107,y+69-low*39+10*bend],
  [x-172,y+75-low*59+13*sin(t-1.1)],[x-217,y+45-low*16+18*sin(t-1.8)],
  [x-244+7*bend,y+6+fold*12+20*sin(t-2.2)]];
 const p=[];
 for(let i=0;i<25;i++){
  const v=5*i/24,j=Math.min(4,Math.floor(v)),u=v-j;
  const [a,b,d,e]=[pts[Math.max(0,j-1)],pts[j],pts[j+1],pts[Math.min(5,j+2)]];
  p.push(b.map((s,k)=>s+.5*u*(d[k]-a[k]+u*(2*a[k]-5*s+4*d[k]-e[k]+u*(3*s-3*d[k]+e[k]-a[k])))));
 }
 for(let i=24;i>=0;i--){
  const w=20-15*i/24,r=dir(p[Math.max(0,i-1)],p[Math.min(24,i+1)]);
  at(p[i],r,()=>{
   c.scale(w/12,w/12);
   if(i%2===0)svg('M-4 8 L13 18 L6 6',steel(0,8,2,16),ink,1);
   svg('M-12 -11 Q-4 -15 6 -11 L17 0 L9 10 Q-2 14 -12 10Z',scale(0,-12,0,12),ink,1.35);
   stroke('M4 -11 L16 0 L8 10','#93d9c6',.9);
   stroke('M-5 6 L6 5 L0 1','#a5ffcb',1);
  });
 }
 at(p[24],dir(p[22],p[24])+.22*bend,()=>{
  for(let i=0;i<3;i++){
   at([0,0],-.38+i*.36,()=>{
    c.scale(i===1?1:.78,1);
    svg('M-4 0 Q22 -24 60 -4 Q28 -11 6 7Z',steel(10,-16,13,7),ink,1.35);
    stroke('M1 0 Q25 -17 55 -5',white,1.5);
   });
  }
 });
}

// Each wing has an upper arm, a hooked wrist and four flexible rays.
// The far wing is foreshortened. Only the leading ray lifts immediately.
function wing(q,far){
 const {beat,fold,t}=q;
 const root=local(q.hip,q.body,-22+(far?15:0),-86);
 let hand=[mix(97-17*beat,49,fold),mix(-76-62*beat,-36,fold)];
 let elbow=[41+10*beat,4-20*beat-15*fold];
 const fingers=[[271,-2],[216,58],[154,77],[95,59],[10,39]];
 const end=[[113,123],[92,128],[54,121],[27,92],[7,40]];
 let tips=fingers.map(([x,y],i)=>{
  const drag=sin(t-i*.28)*q.drag;
  const a=beat-.16*drag;
  const reach=far?x+17:x;
  return blend([min(CX+root[0]-24,reach-20*a),y-(i===0?106:91-18*i)*a+drag*8],end[i],fold);
 });
 // Fold the long rays across the chest in opposite diagonals. The
 // far wrist comes up under the near one to make a silver-edged X.
 if(q.cross){
  const f=q.cross,s=far?1:-1;
  const wrap=(p,x,y)=>blend(p,[x*s,y],f);
  const brace=q.brace||0;
  elbow=wrap(elbow,-21,far?75:41);
  hand=wrap(hand,far?81:64,(far?115:4)+brace*9);
  const fan=far?[[174,-45],[182,31],[155,90],[112,124],[25,117]]:
   [[170,155],[110,165],[51,133],[20,91],[3,44]];
  tips=tips.map((p,j)=>wrap(p,fan[j][0]-brace*(23-3*j)+3*sin(t-j*.4),fan[j][1]+3*cos(t-j*.6)));
 }
 at(root,0,()=>{
  // Pitch the wrist independently of the shoulder as the membrane
  // sweeps from behind the back through a foreshortened edge-on pose.
  const sweep=far?q.left:q.right;
  if(q.cross&&far)c.scale(.74+.26*q.cross,1);
  else if(sweep){
   const [spread,pitch]=sweep;
   c.rotate(pitch);
   c.scale(spread,1);
  }else c.scale(far?.74:-1,1);
  if(far)c.transform(1,0,.08,.95,0,0);
  function bow(a,b,i,k){
   const sag=(i===0?38:28)*(1-.7*fold);
   return add(blend(a,b,k),-9+5*beat,-sag);
  }
  for(let i=0;i<4;i++){
   const a=tips[i],b=tips[i+1],arc=new Path2D();
   arc.moveTo(...hand);
   arc.quadraticCurveTo(...add(blend(hand,a,.5),i?19:37,i?-7:-45),...a);
   const u=bow(a,b,i,.34),v=bow(a,b,i,.68);
   arc.bezierCurveTo(...u,...v,...b);
   arc.quadraticCurveTo(...add(blend(b,hand,.5),12,-9),...hand);
   const mid=blend(a,b,.5);
   const membrane=grad(...hand,...mid,'#021d30','#02505b','#019ca3','#19d7ca','#a2fff1');
   shape(arc,membrane,ink,1.6);
   c.save();c.clip(arc);
   for(let j=0;j<27;j++){
    const z=(j+.5)/27;
    const p=blend(a,b,z);
    const m=add(blend(p,hand,.53),12+8*sin(j),-14);
    const line=new Path2D();line.moveTo(...hand);line.quadraticCurveTo(...m,...p);
    shape(line,null,j%2?'#00293c29':'#c0fff226',1+(j%4)*.55);
   }
   for(let j=0;j<32;j++){
    const v=.31+.63*(.5+.5*sin(78.3*j));
    const p=blend(hand,blend(a,b,.5+.5*sin(5.47*j)),v);
    dot(p[0]+7,p[1]-6,.5+(j%3)*.34,.7,'#d4fff94d');
   }
   c.restore();
   const edge=new Path2D();edge.moveTo(...a);edge.bezierCurveTo(...u,...v,...b);
   shape(edge,null,'#c0fff2',1.25);
  }
  for(let i=3;i>=0;i--){
   const a=tips[i],b=add(blend(hand,a,.5),i?16:37,i?-9:-45);
   const ray=new Path2D();ray.moveTo(...hand);ray.quadraticCurveTo(...b,...a);
   shape(ray,null,ink,i===0?12:6);
   shape(ray,null,'#155858',i===0?8:3);
   shape(ray,null,'#78c7bc',1.15);
   if(!i)for(let j=1;j<11;j++){
    const u=j/11,loc=blend(blend(hand,b,u),blend(b,a,u),u);
    plate(...loc,dir(blend(hand,b,u),blend(b,a,u))-PI/2,4.5,9);
   }
   at(a,dir(b,a),()=>{
    svg('M-11 -4 Q6 -5 18 5 Q6 1 -9 3Z',steel(0,-5,0,5),ink,1.1);
   });
  }
  // Leading edges and thumb talons.
  for(const [a,b,w] of [[[0,0],elbow,13],[elbow,hand,11]]){
   const l=hypot(a[0]-b[0],a[1]-b[1]);
   at(a,dir(a,b),()=>{
    const spine=new Path2D();
    spine.moveTo(-4,w);spine.quadraticCurveTo(l*.47,-2,l,3);
    spine.lineTo(l,-5);spine.quadraticCurveTo(l*.45,-17,-6,-w);spine.closePath();
    shape(spine,scale(0,-14,0,6),ink,1.8);
    for(let i=8;i<l-6;i+=15)plate(i,-6+4*i/l,-1.32,5+i/l*1.4,11);
   });
  }
  at(hand,.35*beat,()=>{
   plate(0,0,-1,12,17);
   horn(6,-6,-.16,31,6);horn(6,-1,-.47,23,5);
   svg('M-5 -8 Q6 -22 31 -16 Q16 -15 7 -3Z',steel(0,-18,0,0));
  });
  for(let i=1;i<=3;i++){
   const u=i*.237,a=blend(hand,tips[0],u),b=2*u*(1-u);
   horn(a[0]+37*b,a[1]-45*b-3,2.59+.09*i,23-i*2,4);
  }
 });
}
// Joint-centred armour, with independent long bones and hooked extremities.
function bone(a,b,w,z,far,spikes=false){
 const l=hypot(a[0]-b[0],a[1]-b[1]);
 at(a,dir(a,b)-PI/2,()=>{
  const d='M-'+w+' 0 Q0 -'+(w*1.5)+' '+w+' 0 C'+(w*1.24)+' '+(.38*l)+' '+z+' '+(.7*l)+' '+z+' '+l+
   ' q-'+z+' '+(z*1.3)+' -'+(z*2)+' 0 Q-'+(w*1.3)+' '+(.34*l)+' -'+w+' 0Z';
  svg(d,far?grad(-w,0,w,0,'#041427','#125353','#022936'):scale(-w,0,w,0),ink,1.8);
  for(let j=0;j<3;j++){
   const u=.1+.27*j,r=mix(w,z,u);
   if(spikes&&j!==1)horn(-r*.5,l*u+.5*r,-.48,1.6*r,4);
   plate(-.13*r,l*u, .12,r*.72,r*.57+l*.12);
  }
  stroke('M'+(w*.73)+' -2 Q'+(w*1.25)+' '+(.23*l)+' '+(z*.68)+' '+(.84*l),far?'#096465':'#92ffd6',1.4);
 });
}
function hand(a,r,open){
 at(a,r,()=>{
  svg('M-8 -7 L7 -8 L13 5 L10 19 L-4 21 L-12 12Z',scale(-12,0,11,2));
  plate(-1,5,-.2,8,10);
  for(let i=0;i<4;i++){
   at([-7+i*5,14+sin(i)*3],(.18+open*.3)*(1.5-i)-.16,()=>{
    svg('M-4 -3 Q-6 6 -2 12 L3 10 L4 1Z','#076957',ink,1.2);
    svg('M-3 8 Q-4 18 7 23 Q2 16 4 8Z',steel(-3,9,5,10),ink,1);
   });
  }
  svg('M9 0 Q24 8 19 20 Q19 14 10 12Z',steel(9,5,19,9));
 });
}
function arm(q,far){
 const shoulder=local(q.hip,q.body,far?15:-17,-84);
 const [r,s,wrist]=far?q.farArm:q.arm;
 let elbow=local(shoulder,r,0,56),palm=local(elbow,s,0,52);
 if(q.grip){
  palm=add(q.grip,far?-20:5,far?-4:0);
  const d=hypot(palm[0]-shoulder[0],palm[1]-shoulder[1]);
  const bend=sqrt(max(9,55**2-d*d/4));
  elbow=local(blend(shoulder,palm,.5),dir(shoulder,palm),0,bend);
 }
 bone(shoulder,elbow,far?13:16,10,far);
 bone(elbow,palm,13,8,far,true);
 at(shoulder,r*.42,()=>{
  plate(-3,2,.24,19,20);plate(-5,-6,.63,16,15);
  horn(-12,-9,.35,17,4);
 });
 hand(palm,q.grip?(q.partner?-.15:-1.28):wrist,q.open);
}
function leg(q,far){
 const top=add(q.hip,far?10:-8,1);
 const [x,y,angle,lift]=far?q.front:q.back;
 const toe=[x,-y];
 const ankle=local(toe,angle,-9,-12);
 const kneel=far?0:q.kneel||0;
 const heel=blend(local(ankle,lift,-19,-34),add(toe,-10,-22),kneel);
 const length=hypot(heel[0]-top[0],heel[1]-top[1]);
 const mid=blend(top,heel,.52);
 const bend=sqrt(max(64,65**2-(length/2)**2));
 const knee=blend(add(mid,bend*(heel[1]-top[1])/length,-bend*(heel[0]-top[0])/length),add(q.hip,15,-q.hip[1]-17.1),kneel);
 bone(top,knee,21,14,far);
 bone(knee,heel,16,10,far,true);
 bone(heel,ankle,10,9,far);
 plate(knee[0]+5,knee[1]-2,-.18,12,16);
 plate(knee[0]+8,knee[1]-8,-.34,10,11);
 at(toe,angle,()=>{
  svg('M-19 -15 Q-10 -27 3 -14 L14 -9 L14 -3 L-9 -2 Q-20 -3 -19 -15',scale(-19,-10,11,-15));
  for(let i=2;i>=0;i--){
   at([-10+8*i,-2*i],0,()=>{
    svg('M-5 -9 Q5 -20 14 -7 L11 -3 L-4 -2Z',scale(1,-14,1,1),ink,1.2);
    svg('M6 -6 Q12 -15 23 -1 Q15 -4 8 -2Z',steel(9,-10,10,-1),ink,1.1);
   });
  }
 });
}
function draw(q){
 tail(q);
 wing(q,true);
 arm(q,true);
 leg(q,true);
 torso(q);
 leg(q,false);
 if(q.cross>.48)arm(q,false);
 wing(q,false);
 q.partner?.();
 if(!(q.cross>.48))arm(q,false);
 if(q.glint){
  const eye=local(q.hip,q.body,23,-133);
  at(local(eye,q.head,9,-1),-.17,()=>{
   c.globalAlpha=q.glint;
   const g=c.createRadialGradient(0,0,0,0,0,19);
   g.addColorStop(0,white);g.addColorStop(.35,'#93ffffac');g.addColorStop(1,'#62eaff00');
   dot(0,0,19,19,g);
   svg('M-26 0 L-3 -2 L0 -11 L2 -2 L29 0 L3 2 L0 10 L-3 2Z',white,null);
  });
 }
}

// Key poses are specified about the midline. Character travel between cells
// belongs to the level. The lift is drawn relative to the shared floor.
function pose(name,i){
 const t=tau*i/N,wave=sin(t),beat=cos(t);
 const q={t,hip:[0,-149],body:.065,head:.03,beat,fold:.1,drag:1,open:.5,
  front:[45,0,0,-.2],back:[-37,0,0,.32],
  arm:[.35,-.67,-.45],farArm:[-.51,-1.39,-1.04],mouth:0,alpha:1};
 if(name==='hoverForward'||name==='hoverBack'){
  const go=name==='hoverForward'?1:-1;
  const h=39-8*cos(t-.6);
  q.hip=[go*(4+3*wave),-148-h];q.body=.04+go*.125+.046*wave;
  q.head=.02+.065*go-.06*wave;
  q.front=[28+go*15+9*wave,h+30+go*17+10*sin(t-.8),.27-.16*go,-.18*go];
  q.back=[-34-11*go-9*sin(t-.55),h+9+(1-go)*.85,.37+.08*wave,.17];
  q.arm=[.26+go*.16+.14*wave,-.68+.18*wave,-.6+.15*wave];
  q.farArm=[-.45-go*.13-.1*wave,-1.46-.17*wave,-1.15-.19*wave];
  q.fold=.06+.05*wave;
 }else if(name.startsWith('wing')&&name!=='wingHop'){
  // The far wing cuts down, the near wing cuts up, both scissor in.
  const left=name!=='wingRight',right=name!=='wingLeft',both=left&&right;
  const coil=[0,.18,.47,.78,1,.44,0,0,0,0,0,0][i];
  const hit=[0,0,0,0,0,.48,1,.96,.72,.42,.16,0][i];
  const wind=[.74,.46,-.14,-.58,-.78,-.22,.73,.77,.54,.24,.39,.74][i];
  const swing=[-1,-.99,-.93,-.84,-.72,-.12,.75,.84,.46,-.26,-.84,-1][i];
  const pitch=[0,.08,.2,.28,.36,.17,.38,.55,.59,.38,.1,0][i];
  q.left=[left?wind:.74-coil*1.44-hit*1.32,left?pitch-(both?.52:.06)*hit:coil*.23];
  q.right=[right?swing:-1+.28*coil,right?pitch*.5+(both?.18:.22)*hit:coil*.36];
  q.hip=[3-9*coil+12*hit,-180+11*coil+9*hit+4*wave];
  q.body=.14-.32*coil+(both?.47:.34)*hit;
  q.head=.04-.19*coil+.19*hit;
  q.beat=.74+.18*coil-[0,.08,.15,.19,.26,.68,1.03,1.38,1.17,.69,.35,0][i];
  if(name==='wingRight')q.beat+=.67*hit;
  q.fold=.06+.11*coil+.45*(i===9?.87:i===8?.52:0);
  q.front=[42+24*hit,68+34*coil-19*hit,.19+.14*hit,-.2];
  q.back=[-44-22*hit,42+6*coil+10*hit,.36+.17*hit,.32];
  q.mouth=.26*hit;
  q.arm=[.32+.6*hit,-.7+.55*hit,-.49+.3*hit];
  q.farArm=[-.46+.56*hit,-1.4+.74*hit,-1+.37*hit];
 }else if(name==='gather'||name==='dash'||name==='skid'){
  const skid=name==='skid',rush=name==='dash';
  const u=i/11,drive=rush?1:skid?0:u*u*(3-2*u);
  const brake=skid?sin(PI*u)**.7:0;
  const h=skid?0:37-4*drive+4*wave;
  q.hip=[4+9*drive-12*brake,-145-h+15*drive+36*brake+4*wave];
  q.body=.13+.98*drive-.39*brake+.045*wave;
  q.head=.08+.1*drive-.22*brake-.05*wave;
  q.beat=.68-.66*drive+.22*wave-.83*brake;
  q.fold=.07+.38*drive+.33*brake;
  q.left=[.74-1.68*drive,.2*drive+.28*brake];
  q.right=[-.98,-.23*drive+.28*brake];
  q.front=[44-111*drive+49*brake,h+(skid?0:32+48*drive+9*wave),skid?0:.18+.73*drive,-.22+.52*drive];
  q.back=[-38-71*drive-5*brake,h+(skid?0:9+39*drive+8*beat),skid?0:.35+.77*drive,.27+.51*drive];
  q.arm=[.4+.98*drive-.96*brake,-.72+1.82*drive-.8*brake,-.59+1.58*drive-.79*brake];
  q.farArm=[-.52-1.1*drive+.89*brake,-1.41-.15*drive+.91*brake,-1.04-.39*drive+.51*brake];
  q.open=.65+.31*drive;q.mouth=.13*drive;
 }else if(name==='clawRush'){
  const a=[0,.26,.77,1,.61,.12,0,0,0,0,0,0][i];
  const b=[0,0,0,0,0,.08,.47,.83,1,.59,.18,0][i];
  const slash=a+b,wind=cos(t*2);
  q.hip=[4+18*slash,-174+11*slash-5*wave];q.body=.19+.61*slash;
  q.head=.1+.16*slash;q.mouth=.2*slash;
  q.beat=.45+.27*wind-.59*slash;q.fold=.19+.28*slash;
  q.left=[.74-1.51*slash,.21*slash];
  q.front=[47+22*slash,66+16*wave,.28-.14*wave,-.1];
  q.back=[-35-26*slash,42+11*slash,.4+.22*slash,.34];
  q.arm=[.3+.67*a-1.88*b,-.71+1.5*a-.72*b,-.52+1.4*a-.68*b];
  q.farArm=[-.51-1.2*a+1.61*b,-1.38-.22*a+1.96*b,-1.1-.59*a+1.5*b];
  q.open=1;
 }else if(name.startsWith('counter')){
  const catchHit=name==='counterCatch',drop=name==='counterDrop',hold=name==='counterHold';
  const slash=name==='counterRiposte';
  const brace=catchHit?[.12,.54,.9,1,.96,.87,.72,.55,.39,.28,.19,.13][i]:0;
  const u=i/11,r=drop?1-u:u;
  const cross=slash?[1,.98,.88,.6,.27,0,0,0,0,0,0,0][i]:
   catchHit||hold?1:r*r*(3-2*r);
  const blow=slash?[0,0,.08,.21,.48,.81,1,.93,.69,.4,.15,0][i]:0;
  const lift=drop?sin(PI*u):0;
  q.cross=cross;q.brace=brace;q.glint=cross*(.54+.4*cos(t)+.05*wave);
  q.hip=[3-4*cross-13*brace+17*blow,-182+14*cross+7*brace+11*blow+8*lift+2*wave];
  q.body=.13-.11*cross-.14*brace+.51*blow+.18*lift;
  q.head=.07+.02*cross-.21*brace+.18*blow+.27*lift;
  q.beat=.73-.6*cross-.2*brace-1.3*blow-1.03*lift+.12*wave;
  q.fold=.06+.19*cross+.49*lift;
  q.mouth=.24*blow+.08*brace;
  q.front=[43+11*cross+15*blow,72-24*cross+5*wave+8*brace,.16+.16*blow,-.19];
  q.back=[-43+19*cross-21*blow,42+4*brace+4*wave,.37+.1*blow,.25];
  q.arm=[.36-.99*cross+.58*blow,-.71-.92*cross+.66*blow,-.62-1.35*cross+.4*blow];
  q.farArm=[-.48-.66*cross+.77*blow,-1.4-1.06*cross+.63*blow,-1.12-1.15*cross+.63*blow];
  if(slash){
   q.left=[.74-1.48*blow,.2*blow];
   q.right=[[-1,-1,-1,-1,-.61,.45,.83,.83,.57,-.22,-.81,-1][i],.36*blow];
  }
 }else if(name==='wingHop'){
  const h=[0,0,15,68,112,136,132,108,59,16,0,0][i];
  const tuck=h/136;
  q.beat=[.3,1,.75,.05,-.73,-.32,.48,.99,.75,.04,-.41,.1][i];
  q.hip=[-4+12*wave,-[140,112,143,142,132,123,118,127,140,148,107,144][i]-h];
  q.body=.12+.21*wave+(i===1||i===10?.23:0);
  q.head=.08+.15*wave-.17*tuck;
  q.front=[42+20*wave,h+tuck*47,tuck*.19,-.2];
  q.back=[-37-23*wave,h+tuck*23,tuck*.67,.32];
  q.arm=[.38+.6*wave,-.58+.62*wave,-.39+.5*wave];
  q.farArm=[-.43-.4*wave,-1.4-.8*tuck,-1.4-.49*tuck];
  q.fold=.23*tuck;q.open=1;
 }else if(name.startsWith('vortex')){
  const u=i/11,spread=name==='vortexSpread',blast=name==='vortexBlast',drop=name==='vortexDrop';
  const flare=spread?u*u*(3-2*u):drop?1-u:1;
  const sweep=blast?[0,.27,.71,1,.94,.8,.63,.4,.2,.07,0,0][i]:0;
  const drawIn=name==='vortexPull'?.5-.5*beat:0;
  const tired=drop?sin(u*PI):0;
  const h=41-8*tired+4*wave;
  q.hip=[12*sweep-6*drawIn,-146-h+13*tired];
  q.body=.14-.23*flare+.56*sweep+.45*tired-.1*drawIn;
  q.head=.06-.19*flare+.36*sweep+.5*tired+.09*wave;
  q.beat=.44+.36*flare-1.46*sweep-1.07*drawIn-1.17*tired;
  q.fold=.13*(1-flare)+.44*tired;
  q.drag=.77;q.open=.51+.48*flare;
  // Lift both wrists, then cup the near wing inward or drive the far
  // wing forward across the plane of the torso to discharge the gust.
  q.left=[.74+.27*flare-.12*sweep,-.04*flare+.39*sweep+.09*drawIn];
  q.right=[-1+.49*sweep+.24*drawIn,.06*flare-.48*sweep-.19*drawIn];
  q.front=[42+25*flare-14*sweep,h+20+25*sweep+14*wave,.18+.51*sweep,-.2];
  q.back=[-42-16*flare+10*wave,h+5+16*drawIn,.27+.22*wave,.22];
  q.arm=[.31-.87*flare-.98*sweep+.85*drawIn,-.68-.78*flare-.26*sweep-.83*drawIn,-.62-.78*flare];
  q.farArm=[-.45-.66*flare-.58*sweep+.95*drawIn,-1.4-.48*flare+.46*sweep-.49*drawIn,-1.1-.38*flare];
  q.mouth=.05+.27*sweep+.08*drawIn;
 }else if(name==='hit'){
  const r=[.08,.56,.92,1,.93,.75,.53,.36,.2,.08,.015,0][i];
  q.hip=[-19*r,-182+11*r];q.body=.13-.45*r;q.head=.09-.76*r;
  q.beat=.69-1.29*r;q.fold=.13+.4*r;
  q.mouth=.04+.24*r;q.closed=i>1&&i<6;
  q.front=[41+21*r,67-18*r,.17+.14*r,-.21];
  q.back=[-42+12*r,42+24*r,.35,.37];
  q.arm=[.36-.14*r,-.7-.53*r,-.51-.82*r];
  q.farArm=[-.51-.37*r,-1.39+.73*r,-1.04+.74*r];
 }else if(name==='groundedHit'){
  const h=[38,31,16,0,0,0,0,0,0,0,0,0][i];
  const drop=[0,.05,.3,.75,1,.94,.8,.63,.5,.41,.37,.35][i];
  q.hip=[-10*drop,-149-h+43*drop];q.body=.1+drop*.32;q.head=.06+drop*.67;
  q.beat=[.45,.77,.98,.94,.62,.21,-.28,-.51,-.4,-.25,-.16,-.1][i];
  q.fold=.18+.56*drop;q.open=.93;
  q.arm=[.29+.08*wave,-.6+.57*drop,-.45+.43*drop];
  q.farArm=[-.45,-1.36+drop*.87,-1+.88*drop];
  q.front=[45,h*1.5,.003*h,-.2];q.back=[-37,h,.007*h,.32];
 }else if(name==='stagger'){
  q.hip=[-4+5*wave,-134+6*sin(t+.7)];q.body=.24+.11*wave;
  q.head=.35+.17*sin(t-.61);q.mouth=.1+.06*beat;
  q.beat=-.18+.14*beat;q.fold=.55+.11*wave;
  q.arm=[.3-.15*wave,-.28+.19*wave,-.24+.28*wave];
  q.farArm=[-.48+.11*wave,-.99+.23*wave,-.71+.16*wave];
 }else if(name==='defeat'){
  const fall=[0,.09,.28,.57,.88,1,.96,.94,.96,.99,1,1][i];
  const wrap=[0,.02,.04,.08,.16,.26,.4,.56,.71,.85,.95,1][i];
  q.hip=[-2-10*fall,-147+67*fall];
  q.body=.11+.36*fall+.3*wrap;q.head=.03+.52*fall+.54*wrap;
  q.closed=i>=4;q.beat=.61-.94*fall;q.fold=.1+.9*wrap;
  q.kneel=fall;q.open=.92;q.alpha=[1,1,1,1,1,1,1,.94,.83,.64,.42,.18][i];
  q.front=[45+20*fall,0,0,-.2];q.back=[-37-26*fall,0,0,.32];
  q.arm=[.33-.58*fall,-.66+.39*fall,-.27-.19*wrap];
  q.farArm=[-.56+.25*wrap,-1.41+fall*.62,-1.04+.29*wrap];
 }
 return q;
}
// Effects share the pose clock. Travel direction is mirrored by the game.
// Ribbon tips and debris travel in the same direction as the force.
// The wide field starts at the breast, with its own pivot on the grid.
function vortexAir(key,i){
 const t=tau*i/N,spread=key==='vortexSpread',push=key==='vortexBlast';
 if(spread){
  c.globalAlpha=.22+.78*i/11;
  for(let j=0;j<9;j++){
   const a=t+j*tau/9,r=190-90*i/11+15*sin(j);
   at([22,-250],a,()=>{
    svg(`M${r} 0 Q${r*.77} -48 14 0 Q${r*.68} -34 ${r} 0`,
     grad(14,0,r,0,'#fffce400','#aefff2db','#c9fcff00'),null);
    dot(r*.8,-13,4,1.8,'#fffac2');
   });
  }
  return;
 }
 c.translate(24-CX,0);
 // A corkscrew of elliptical wave fronts growing away from the chest.
 for(let j=0;j<5;j++){
  const u=(i/N+j*.2)%1,a=push?u:1-u;
  c.save();c.translate(39+548*a,-237+82*a);
  c.globalAlpha=.69*sin(PI*u);
  c.scale(.33+.60*a,.55+.6*a);
  const arc=new Path2D();
  arc.ellipse(0,0,43,116,.12,t*2+j,t*2+j+4.65);
  c.strokeStyle='#b0fffcaa';c.lineWidth=9;c.stroke(arc);
  c.strokeStyle='#f1ffff';c.lineWidth=2;c.stroke(arc);
  c.restore();
 }
 for(let j=0;j<20;j++){
  const a=(i/N+.618*j)%1,u=push?a:1-a;
  const x=60+487*u,phase=j*2.4+t,y=-237+88*u+(46+76*u)*sin(phase);
  const bend=cos(phase)*32;
  c.save();c.globalAlpha=.84*sin(PI*a);c.translate(x,y);c.scale(push?1:-1,1);
  svg(`M-71 ${bend} Q-8 -11 40 0 Q-3 -3 -71 ${bend}`,
   grad(-71,0,40,0,'#74e6ff00','#a4f8ffbb','#fffeee'),null);
  c.restore();
 }
 for(let j=0;j<48;j++){
  const a=(i/N+.382*j)%1,u=push?a:1-a;
  const x=37+588*u,y=-16-207*(1-u)**2-(17+(j%7)*26)*sin(PI*a);
  c.save();c.globalAlpha=sin(PI*a);
  if(j%3===0)dot(x,y,6+j%7,3+j%3,'#efc99299');
  else at([x,y],t+j*1.83,()=>{
   svg('M-12 0 Q-5 -7 12 -2 Q1 4 -12 0',j%2?'#cded67':'#ffd46d','#65532f',.85);
   stroke('M-11 0L9 -2','#fffbc2',.92);
  });
  c.restore();
 }
}
function gust(name,i){
 const t=i*tau/N,u=i/11;
 const gather=name==='gather',skid=name==='skid';
 const power=gather?.15+.85*u:skid?1-.9*u:1;
 c.globalAlpha=power;
 for(let j=0;j<15;j++){
  const a=(i/N+j*.618)%1;
  const y=skid?-34-j*2:-90-16*j+sin(t+j)*17;
  const x=gather?-274+141*a:146-340*a;
  const length=(gather?42:107)*(1+sin(j)*.29);
  const bend=skid?-27:sin(t+2*j)*29;
  c.save();c.translate(x,y);
  const path=new Path2D();
  path.moveTo(-length,0);path.quadraticCurveTo(-length*.36,bend,20,2);
  path.quadraticCurveTo(-length*.34,bend+7,-length,0);
  shape(path,grad(-length,0,19,0,'#b7ffff00','#b7ffff77','#edffffef'),null);
  c.restore();
 }
 for(let j=0;j<32;j++){
  const a=(i/N+j*.382)%1;
  const x=(gather?-120:85)-a*(gather?135:374);
  const y=-18-a*(38+44*(j%4))-sin(a*PI)*25;
  c.save();c.globalAlpha=power*(.16+.8*sin(a*PI));
  if(j%3===0)dot(x,y,5+j%4,3+j%3,'#f4dfb2bb');
  else at([x,y],t+j,()=>svg('M-10 0 Q-3 -6 12 -2 Q2 3 -10 0',j%2?'#b1db73':'#f9e279','#7a754d',.65));
  c.restore();
 }
}
function slash(name,i){
 const claw=name==='clawRush',both=name==='wingBoth';
 const up=claw?i>5:name==='wingRight';
 const dt=i-(claw?(up?8:3):6);
 if(dt< -1||dt>2)return;
 c.save();c.translate(0,-187+dt*(up?-20:15));
 c.globalAlpha=[.31,.98,.76,.27][dt+1];
 for(let j=0;j<(both?2:claw?3:1);j++){
  c.save();c.translate(0,both?-j*16:j*10);c.scale(1,up||j===1&&both?-1:1);
  const edge=grad(110,-105,219,84,'#56f9ee00','#86fff5bc','#ffffff','#bffdf000');
  svg(claw?'M120 -97 Q249 -85 230 62 Q218 -47 120 -97':'M129 -137 Q334 -49 215 102 Q297 -47 129 -137',edge,null);
  c.restore();
 }
 c.restore();
}
function ringingSpark(i){
 const u=i/11;
 at([135-10*sin(PI*u),-161],0,()=>{
  const size=9+74*u;
  c.globalAlpha=1-.94*u;
  c.beginPath();c.ellipse(0,0,size*.56,size,-.19,0,tau);
  c.lineWidth=4-3*u;c.strokeStyle='#fffbd0';c.stroke();
  for(let j=0;j<14;j++)at([0,0],j*tau/14+.18,()=>{
   const l=(j%2?61:95)*(1-.87*u);
   c.translate(3+u*64,0);c.scale(l/70,1-u*.7);
   svg('M0 0 L16 -4 L70 0 L15 4Z',j%2?'#8cfff6':'#ffd061',white,.85);
  });
  const g=c.createRadialGradient(0,0,1,0,0,47);
  g.addColorStop(0,white);g.addColorStop(.4,'#fff198cd');g.addColorStop(1,'#ffbc3900');
  dot(0,0,47,47,g);
 });
}
function leaves(i){
 const u=i/11;
 if(i<3)return;
 for(let k=0;k<19;k++){
  const r=k*2.4+6*u;
  const h=((k*.38197+u*.3)%1)*u;
  const p=[cos(r)*(70+145*u-40*h),-18-h*290-24*(1+sin(r))];
  at(p,r+2*PI*h,()=>{
   c.globalAlpha=min(1,(u-.21)*3.5)*(.69+.28*sin(r));
   c.scale(.72+.33*sin(2*r),.5+.5*cos(3*r)**2);
   svg('M-14 0 Q-4 -12 14 -1 Q1 9 -14 0',grad(-9,-2,8,3,'#27755d','#82f195','#fff4a3'),'#10483f',1);
   stroke('M-13 0 L10 -1',white,.9);
  });
 }
}
const data={creature:'emreldon',facing:'right',cell:[W,H],baseline:FLOOR,centerX:CX,
 idleHeight:324,drawHeight:249,motionCheck:true,moves:{}};
// Reina's authored reaction cels share Emreldon's 1.3x grid. Reuse the
// original equipment, silhouette and falling poses from each form.
const forms=['normal','fire','ice','storm','magnetic','earth'];
const grab=require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/emreldon.js'),'utf8')+'\nEMRELDON.grab');
const scaleToArt=data.idleHeight/data.drawHeight;
function shoulderPose(q,key,i,form,hero){
 const t=i*tau/N,u=i/11,beat=cos(2*t),wave=sin(t);
 const heavy=form==='earth',release=key==='grabRelease',wind=key==='grabLunge';
 const contact=!wind&&(!release||i<3);
 const strain=heavy?(release?max(0,1-i/4):sin(PI*u)*(.73+.27*wave*wave)):0;
 const load=wind?[0,.16,.4,.7,1,.95,.8,.63,.55,.42,.18,0][i]:0;
 const drive=wind?[0,0,.04,.1,.23,.63,.91,1,1,.73,.3,0][i]:0;
 const throwDown=release&&!heavy?[0,.26,.84,1,.91,.84,.65,.53,.45,.36,.25,.18][i]:0;
 const strainBack=release&&heavy?sin(PI*u):0;
 const landing=release&&!heavy?max(0,1-Math.abs(10-i)*.52):0;
 const y=release&&!heavy?grab.dragon[i]:0;
 const air=wind?0:heavy?0:release?min(1,y/80):min(1,i/3);
 const lean=wind?.14+.48*drive+.18*load:.55+.045*wave+.13*throwDown-.32*strain-.65*strainBack;
 const bend=wind?40*load+15*drive:17+4*wave+29*landing+6*throwDown-15*strain;
 q.hip=[3+10*drive-8*strainBack,-148+bend];
 q.body=lean;q.head=.05+.2*drive+.23*throwDown-.27*strain+.41*landing-.33*strainBack;
 q.beat=wind?.54+.42*load-.7*drive:heavy?.42+.53*beat-.74*strainBack:
   release?.75*cos(1.5*t)-.31*throwDown:.9*beat;
 q.fold=wind?.08+.26*drive:.08+.24*throwDown+.31*landing+.24*strainBack;
 q.left=[-.81+.16*wave,.23-.22*wave];q.right=[-.96,-.08+.17*wave];
 if(wind)q.left=[.74-.68*drive,.15*load];
 q.front=[44+17*load+17*drive+13*wave,air*(35+13*wave),air*.26,-.2];
 q.back=[-37-27*drive-8*strainBack,air*(10+6*beat),air*.37,.32];
 q.arm=[.3-.6*drive+.38*strainBack,-.58-.94*drive+.59*throwDown,-.47-.7*drive+.61*strainBack];
 q.farArm=[-.4-.35*drive,-1.5+.88*throwDown,-1.04+.59*throwDown];
 q.open=contact?.12:1;q.mouth=.25*strain+.18*throwDown+.12*load;
 if(wind){
  const reach=drive;
  q.grip=[mix(34,137,reach),-162+43*load-23*reach];
  q.open=1;
  return;
 }
 const heroY=release&&!heavy?grab.reina[i]:0;
 const gap=(release&&!heavy?grab.gap[i]:grab.grip)*scaleToArt;
 // Tilt around the shoulder line, not the sword or the cell centre.
 let id,atlas,angle=0;
 if(heavy){
  id=release?[1,1,2,3,3,2,2,1,1,0,5,5][i]:[0,1,1,2,2,1,1,2,2,1,1,1][i];
  atlas=hero.hurt;
 }else if(release){
  id=[1,2,2,3,4,5,6,7,7,8,9,10][i];atlas=hero.down;
 }else{
  id=[0,0,1,1,2,2,1,1,2,2,1,1][i];atlas=hero.down;
  angle=.085*wave-.04*sin(2*t);
 }
 // Once she's back on the ground after the throw, rest her body on it: her back
 // sits 6 px above that lowest solid row where she arches, so drop that too.
 const foot=atlas!==hero.down?0:release&&!heavy&&heroY===0&&i>=5?hero.body[id]+6:hero.lift[id];
 const pivot=atlas===hero.down&&id===2?144:165;
 // A swinging sword can extend below a tucked foot, especially in Storm.
 const height=(y-heroY)*scaleToArt-(angle?Math.ceil(126*Math.abs(sin(angle)))+1:0);
 const resting=release&&!heavy&&heroY===0&&i>=5;
 q.partner=()=>{
  c.save();
  // Lying flat, the sword under her goes behind her body: keep it above the floor line.
  if(resting){c.beginPath();c.rect(-2000,-3000,4000,3000+y*scaleToArt);c.clip();}
  c.translate(gap,height);
  c.translate(0,-pivot);c.rotate(angle);c.scale(-1,1);
  c.drawImage(atlas,id%6*448,Math.floor(id/6)*448,448,448,-224,-432+pivot+foot,448,448);
  c.restore();
 };
 if(contact)q.grip=[gap+(heavy?-5:10),height-pivot-14];
 c.translate(0,-y*scaleToArt);
}

// Reuse Reina's articulated armor, sword arm and boots. She plants the
// front foot and scrapes the trailing boot back into a low counterlean.
function windLean(source,form){
 const {rig,layers,segment,plate,pivot,sheet}=require('./build-reina-injury.cjs');
 const r=rig[form],heavy=form==='earth';
 const base=createCanvas(448,448);
 base.getContext('2d').drawImage(source,heavy?-448:-896,0);
 const parts=layers(base,r,form);
 const bytes=sheet((ctx,i)=>{
  const t=i*tau/N,wave=sin(t),load=.5-.5*cos(t);
  const cx=heavy?227:218,cy=327,lean=(heavy?-.14:-.27)-.095*wave;
  const dx=-7-8*load,dy=6+4*wave;
  plate(ctx,[cx-24+dx,330+dy,cx+20+dx,325+dy,cx+22+dx,339+dy,cx-17+dx,347+dy],heavy?'#604638':'#303043');
  for(const j of [1,0]){
   const {thigh,shin,foot}=parts.legs[j];
   const [hx,hy,kx,ky,ax,ay]=r.legs[j];
   const x=j?266:176+14*load,y=ay-(j?0:7*max(0,-wave));
   const u=hx+dx-lean*(hy-cy),v=hy+dy+lean*(hx-cx);
   const knee=u+(x-u)*.46+(j?7:17)+4*sin(t+.2),bend=v+(y-v)*.38;
   segment(ctx,shin,kx,ky,ax,ay,knee,bend,x,y);
   segment(ctx,thigh,hx,hy,kx,ky,u,v,knee,bend);
   ctx.drawImage(foot,x-ax,y-ay);
  }
  ctx.save();ctx.translate(dx,dy);pivot(ctx,cx,cy,lean);
  ctx.drawImage(parts.top,0,0);
  pivot(ctx,...r.arm,.37+.14*sin(t-.6));
  ctx.drawImage(parts.arm,0,0);ctx.restore();
 });
 fs.writeFileSync(path.join(out,'windLean-'+form+'.png'),bytes);
}
async function pairs(){
 const {loadImage}=require('@napi-rs/canvas');
 const poseKeys=['grabHold','grabRelease'];
 for(const form of forms){
  const dir=path.resolve(out,'../reina',form);
  const hero={down:await loadImage(path.join(dir,'knockdown.png')),hurt:await loadImage(path.join(dir,'hurt-torso.png')),lift:[],body:[]};
  const source=form==='earth'?await loadImage(path.join(dir,'stagger.png')):hero.hurt;
  windLean(source,form);
  const sample=createCanvas(448,448).getContext('2d');
  for(let i=0;i<N;i++){
   sample.clearRect(0,0,448,448);
   sample.drawImage(hero.down,-i%6*448,-Math.floor(i/6)*448);
   const pixels=sample.getImageData(0,0,448,448).data;
   let j=pixels.length-1;
   while(j>0&&pixels[j]<=32)j-=4;
   hero.lift.push(431-Math.floor(j/1792));
   // Where her back or hips touch: the lowest row with more than 25 solid
   // pixels, so a sword lying under her doesn't hold her off the ground.
   let row=447;
   for(;row>0;row--){
    let solid=0;
    for(let x=0;x<448;x++)if(pixels[(row*448+x)*4+3]>32)solid++;
    if(solid>25)break;
   }
   hero.body.push(431-row);
  }
  for(const key of poseKeys){
   const release=key==='grabRelease';
   const m=paintSheet(key,false,form,hero);
   if(form==='normal'){
    Object.assign(m,{paired:true,reinaX:CX+grab.grip*scaleToArt,shifts:true,
     file:key+'-{form}.png',earth:release?'letGo':'strain'});
    if(release)Object.assign(m,{impact:grab.impact,landing:grab.land,releaseX:CX+grab.landGap*scaleToArt});
   }
  }
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(data,null,2)+'\n');
}

const frame=createCanvas(W*2,H*2);
const sheet=createCanvas(W*6,H*2);
const tallFrame=createCanvas(W*2,864*2),tallSheet=createCanvas(W*6,864*2);
function paintSheet(key,fx=false,form,hero){
 const high=key==='grabRelease',height=high?864:H,line=height-16;
 const cell=high?tallFrame:frame,atlas=high?tallSheet:sheet,ctx=atlas.getContext('2d');
 ctx.clearRect(0,0,W*6,height*2);
 const bounds=[],airborne=[];
 for(let i=0;i<N;i++){
  c=cell.getContext('2d');c.resetTransform();c.clearRect(0,0,W*2,height*2);
  c.save();c.scale(2,2);c.translate(CX,line);c.lineJoin=c.lineCap='round';
  const q=pose(key,i);
  if(key.startsWith('grab'))shoulderPose(q,key,i,form,hero);
  if(fx){
   if(key.startsWith('vortex'))vortexAir(key,i);else if(key==='defeat')leaves(i);else if(key==='counterCatch')ringingSpark(i);else gust(key,i);
  }else{
   draw(q);
   if(key==='counterRiposte'||key==='clawRush'||key.startsWith('wing')&&key!=='wingHop')slash(key,i);
  }
  c.restore();
  const x=i%6*W,y=Math.floor(i/6)*height;
  ctx.globalAlpha=fx?1:q.alpha;
  ctx.drawImage(cell,x,y,W,height);
  if(fx)continue;
  const rgba=ctx.getImageData(x,y,W,height).data;
  let left=W,top=height,right=0,bottom=0;
  for(let a=3;a<rgba.length;a+=4)if(rgba[a]>32){
   const n=a>>2,u=n%W,v=(n/W)|0;
   left=min(left,u);top=min(top,v);right=max(right,u+1);bottom=max(bottom,v+1);
  }
  bounds.push([left,top,right,bottom]);
  if(bottom<line-4)airborne.push(i);
 }
 const file=key+(form?'-'+form:fx?'-fx':'')+'.png';
 fs.writeFileSync(path.join(out,file),atlas.toBuffer('image/png'));
 if(fx)data.moves[key].fx=file;
 else if(!form||form==='normal')data.moves[key]={file,frames:N,cols:6,
  ...(high?{cell:[W,height],baseline:line}:{}),loop:['hoverForward','hoverBack','stagger'].includes(key),airborne,bounds};
 return data.moves[key];
}
for(const name of ['hoverForward','hoverBack','wingHop','hit','stagger','groundedHit','defeat'])paintSheet(name);
paintSheet('defeat',true);
for(const key of ['wingLeft','wingRight','wingBoth','gather','dash','skid','clawRush']){
 paintSheet(key);
 const m=data.moves[key];
 if(key.startsWith('wing'))Object.assign(m,{tell:[0,4],active:[5,7],hit:6,recover:[8,11]});
 if(key==='gather')m.tell=[0,11];
 if(key==='dash'){m.loop=true;m.active=[0,11];}
 if(key==='skid')m.recover=[0,11];
 if(key==='clawRush')Object.assign(m,{tell:[0,1],active:[2,9],hits:[3,8],recover:[10,11]});
 if(['gather','dash','skid'].includes(key))paintSheet(key,true);
}
for(const key of ['counterCross','counterHold','counterCatch','counterRiposte','counterDrop']){
 paintSheet(key);
 const m=data.moves[key];
 if(key==='counterCross')m.tell=[0,11];
 if(key==='counterHold')m.loop=true;
 if(key==='counterCatch')paintSheet(key,true);
 if(key==='counterRiposte')Object.assign(m,{tell:[0,4],active:[5,7],hit:6,recover:[8,11]});
 if(key==='counterDrop')m.recover=[0,11];
}
const lunge=paintSheet('grabLunge');
Object.assign(lunge,{tell:[0,4],active:[5,8],recover:[9,11]});
for(const key of ['vortexSpread','vortexPull','vortexBlast','vortexDrop']){
 const m=paintSheet(key);
 if(key==='vortexSpread')m.tell=[0,11];
 else if(key==='vortexDrop')m.recover=[0,11];
 else Object.assign(m,{loop:true,active:[0,11],fxPivot:[24,FLOOR]});
 if(key!=='vortexDrop')paintSheet(key,true);
}
data.moves.windLean={file:'windLean-{form}.png',hero:true,cell:[448,448],centerX:224,baseline:432,
 frames:12,cols:6,loop:true,drawHeight:166,idleHeight:216};
pairs().catch(e=>{console.error(e);process.exitCode=1;});
