// Rebuild from the checkout root with node tools/build-gilded-wyvern.cjs
// Requires @napi-rs/canvas (rendered with 0.1.100).
// Gilded Wyvern. All measurements are in unscaled sheet pixels.
// Art coordinates are relative to the thorax. The ground plane sits at +286.
const {createCanvas, Path2D} = require('@napi-rs/canvas');
const fs = require('node:fs'), path = require('node:path');
const W=680,H=640,CX=W/2,CY=H/2, floor=286, tau=2*Math.PI;
const {sin,cos,atan2,hypot,PI,min,max} = Math;
const mix=(a,b,t)=>a+(b-a)*t, clamp=t=>max(0,min(1,t));
const lerp=(a,b,u)=>a.map((n,i)=>mix(n,b[i],u));
const add=(a,x,y)=>[a[0]+x,a[1]+y];
const ink='#100f19',night='#10182c', bronze='#6d381b',gold='#f9c547',sun='#fff5b2';
let c;
function grad(x,y,X,Y,...colors) {
 const g=c.createLinearGradient(x,y,X,Y);
 colors.forEach((co,i)=>g.addColorStop(i/(colors.length-1),co));return g;
}
function pathPaint(p,f,s,w){
 if(f){c.fillStyle=f;c.fill(p)}
 if(s&&w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
const svg=(d,f,s=ink,w=1.25)=>pathPaint(new Path2D(d),f,s,w);
function poly(points,f,s=ink,w=1){
 let p=new Path2D();p.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)p.lineTo(...points[i]);
 p.closePath();pathPaint(p,f,s,w);
}
function line(pts,col,width=1) {
 c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++) c.lineTo(...pts[i]);
 c.lineWidth=width;c.strokeStyle=col;c.stroke();
}
function dot(x,y,r,col,ry=r){
 c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fillStyle=col;c.fill();
}
function at(a,angle,draw){
 c.save();c.translate(...a);c.rotate(angle);draw();c.restore();
}
function spline(nodes,t){
 const s=clamp(t)*(nodes.length-1),i=min(nodes.length-2,Math.floor(s)),u=s-i;
 const a=nodes[max(i-1,0)],b=nodes[i],d=nodes[i+1],e=nodes[min(nodes.length-1,i+2)];
 return b.map((v,k)=>v+.5*u*(d[k]-a[k]+u*(2*a[k]-5*v+4*d[k]-e[k]+u*(3*(v-d[k])+e[k]-a[k]))));
}
// The surface of each curved limb is tiled along its own arc length.
function sweep(nodes){
 const pts=[],lengths=[0];
 for(let i=0;i<=100;i++){
  let p=spline(nodes,i/100);pts.push(p);
  if(i)lengths.push(lengths[i-1]+hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]));
 }
 const len=lengths[100],samples=[];
 for(let i=0,j=1;i<=200;i++){
  let a=len*i/200;while(j<100&&lengths[j]<a)j++;
  samples.push(lerp(pts[j-1],pts[j],(a-lengths[j-1])/(lengths[j]-lengths[j-1])));
 }
 function frame(t){
  const a=clamp(t)*200,i=min(199,Math.floor(a)),p=lerp(samples[i],samples[i+1],a-i);
  const e=samples[max(0,i-1)],f=samples[min(200,i+2)],theta=atan2(f[1]-e[1],f[0]-e[0]);
  return [...p,theta];
 }
 function pt(t,v=0){
  const [x,y,r,a]=frame(t);return [x-sin(a)*r*v,y+cos(a)*r*v];
 }
 const edge=(v,start=0,end=1,n=50)=>Array.from({length:n+1},(_,i)=>pt(mix(start,end,i/n),v));
 return {frame,pt,edge,len};
}
function thorn(base,tip,wide,curve=0,dark=false){
 const dx=tip[0]-base[0],dy=tip[1]-base[1],l=hypot(dx,dy);
 at(base,atan2(dy,dx),()=>{
  const m=.52*l;
  const g=dark?grad(0,-wide,0,wide,'#fddd92','#546585','#171b28','#070815','#aa7530'):grad(0,-wide,0,wide,'#fff7af','#ffcf49','#c47816','#6c3412');
  svg(`M0 ${-wide} Q${m} ${curve-wide*.72} ${l} 0 Q${m} ${curve+wide*.55} 0 ${wide} Q${-wide} 0 0 ${-wide}Z`,g,ink,1.2);
  svg(`M0 ${-wide*.88} Q${m} ${curve-wide*.67} ${l} 0 Q${m} ${curve-wide*.38} 1 0Z`,dark?'#a2b2c995':sun,null);
  svg(`M0 ${wide*.77} Q${m} ${curve+wide*.46} ${l} 0 Q${m} ${curve*.9} 0 0Z`,dark?'#040718':'#91441399',null);
 });
}
function plate(s,t,v,dt,dv,shade,accent=false){
 const {pt}=s;
 let a=pt(t-dt*.7,v),b=pt(t-.13*dt,v-dv),d=pt(t+.68*dt,v-dv*.9),
 e=pt(t+.86*dt,v),f=pt(t+.52*dt,v+dv),g=pt(t-.08*dt,v+dv);
 const hue=accent?'#a06a2f':shade;
 poly([a,b,d,e,f,g],hue,ink,.78);
 poly([a,b,d,pt(t+.17*dt,v-.26*dv)],accent?'#edd188':'#a6c9e748',null);
 poly([a,g,f,pt(t+.13*dt,v+.17*dv)],'#03071765',null);
 line([a,b,d],accent?'#ffde76':'#adceeb80',.73);
}
function tube(nodes,count,rows=3){
 const s=sweep(nodes), {pt,edge}=s;
 poly([...edge(-1),...edge(1,1,0)],night,ink,2);
 for(let i=0;i<count;i++){
  for(let j=0;j<rows;j++){
   let v=-1+(j+.5)*2/rows, t=(i+.52+.32*(j%2))/count;
   plate(s,t,v,1/count,1.05/rows,['#374666','#263654','#1a2740','#101522'][min(3,j)],j===0&&i%5===2);
  }
 }
 line(edge(-.98), '#e3ac57',1.1);
 line(edge(.98),ink,1.45);
 return s;
}
function fin(x,y,angle){
 at([x,y],angle,()=>{
  svg('M3 -4 Q-7 -3 -18 -23 Q-16 -12 -23 -13 Q-39 -14 -46 -30 Q-43 -18 -47 -15 Q-58 -18 -68 -25 Q-60 -15 -62 -13 Q-86 -13 -101 5 Q-78 -5 -68 4 L-76 17 Q-55 9 -47 11 L-52 21 Q-34 15 -26 8 L-28 17 Q-8 8 3 4Z',grad(0,-19,-4,16,bronze,'#ffcb37','#ffe88a','#d58a19','#ffdc4b'),ink,1.7);
  for(let [a,b,d] of [[-12,-18,-23],[-25,-45,-28],[-41,-67,-24],[-8,-28,16],[-20,-51,20],[-38,-74,15]]){
   svg(`M${a} 0 Q${b+9} ${d*.4} ${b} ${d} Q${b+5} ${d*.44} ${a-9} 0Z`,'#994815','#ffec92',.85);
  }
  svg('M3 -4 C-25 2 -67 -17 -99 4 C-64 -10 -25 8 3 4Z','#b46620','#5e3116',1);
  svg('M2 -3 Q-64 -11 -92 1 Q-67 -7 1 1Z',sun,null);
 });
}
function core(nodes){
 const s=sweep(nodes),{pt,edge,frame}=s;
 const count=46;
 for(let i=0;i<34;i++){
  let t=.025+.968*i/34, [x,y,r,ang]=frame(t);
  let h=(7+r*.39)*(i%3===1?1.24:.86);
  at(pt(t,-.86),ang,()=>thorn([0,0],[-h*1.08,-h],h*.34,-h*.17));
 }
 poly([...edge(-1,0,1,130),...edge(1,1,0,130)],night,ink,2.7);
 // Interlocking gold scutes along the keel.
 for(let i=0;i<count;i++){
  let t=i/count,dt=1/count;
  let a=pt(t,.26),b=pt(t+dt,.21),d=pt(t+dt*1.22,.78),e=pt(t+dt,1),f=pt(t,1),g=pt(t+.24*dt,.76);
  poly([a,b,d,e,f,g],grad(...a,...f,'#502616','#975719','#ffc63c','#ffe382','#bb7219'),bronze,1.2);
  line([g,pt(t+.36*dt,.86),pt(t+.87*dt,.94)],'#fff1a3',1.5);
  line([a,g,f],'#673818',.8);
 }
 const palette=['#24324b','#415476','#344768','#243450','#17233b','#131a2b'];
 for(let i=0;i<count;i++){
  for(let j=0;j<6;j++){
   const t=(i+.54+(j%2)*.43)/count,v=-.87+j*.249;
   plate(s,t,v,1/count,.16,palette[j],(j===4&&i%4===0)||(j===1&&i%9===3));
  }
 }
 line(edge(-.99,0,1,130),'#e3b566',1.15);
 line(edge(.38,0,1,130),'#f5bf56',1.2);
 for(let i=2;i<count-3;i+=4){
  let t=i/count;line([pt(t-.026,.41),pt(t,.07),pt(t-.008,-.12),pt(t+.015,-.31)],'#eab04b',1.35);
  dot(...pt(t,.08),1.35,sun);
 }
 return s;
}
function horn(x,y,len,h){
 const s=sweep([[x,y,8],[x-len*.38,y-h*.4,6.8],[x-len*.83,y-h*.65,3.5],[x-len,y-h,.1]]);
 poly([...s.edge(1),...s.edge(-1,1,0)],grad(x,y,x-20,y-35,ink,'#374360','#080815'),ink,2);
 for(let i=0;i<8;i++){
  const t=(i+.15)/10;
  line([s.pt(t,-.95),s.pt(t+.026,0),s.pt(t,.97)],'#080915',1.8);
  line([s.pt(t+.016,-.94),s.pt(t+.042,0),s.pt(t+.022,.94)],'#dcae68',.75);
 }
 line(s.edge(.92),'#ffe3a2',1.15);line(s.edge(.52),'#adcfef98',1);
}
function head(pos,angle,gape,closed){
 at(pos,angle,()=>{
  const slate=grad(0,-20,5,18,'#586685','#1b2b43','#0c1427','#374058');
  horn(23,-15,50,51);
  // Cheek fins and serrations.
  for(let [i,j,r] of [[-36,-32,8],[-55,-17,9],[-61,-2,8],[-51,9,8],[-35,19,7],[-22,23,6]]){
   thorn([4,j*.26],[i,j],r,-6);
  }
  svg('M9 0 L49 1 L18 6 L45 6 L14 13 Z','#481524',ink,1);
  at([14,4],gape,()=>{
   svg('M-9 8 L4 0 Q30 4 48 -1 L52 3 L50 8 L42 11 L34 10 L9 14 L-10 18 L-4 13 L-15 14Z',slate,ink,1.9);
   svg('M0 4 Q26 5 47 0 L46 4 L9 10Z','#b45e42',bronze,.9);
   for(let i=0;i<7;i++){
    let x=16+i*4.9,y=5-i*.55;poly([[x,y],[x-1,y-4-(i%3===0?2:0)],[x+3,y]],sun,bronze,.65);
   }
   line([[1,10],[26,8],[47,5]],gold,1.4);
   for(let i=0;i<6;i++)line([[6+i*6,9-i*.45],[3+i*6,13-i*.56]],'#c0a16b',1);
   thorn([45,8],[49,15],2,1,true);
  });
  svg('M-22 -2 L-7 -17 L9 -23 L24 -20 L37 -15 L46 -10 L59 -10 L65 -7 L69 0 L63 5 L46 4 Q23 -1 13 6 L0 12 L-15 17 L-6 8 L-26 9 L-12 2Z',slate,ink,2);
  for(let i=0;i<7;i++){
   const x=26+i*5.9,y=1+i*.5;
   poly([[x,y],[x+2,y+(i===5||i===1?7:4)],[x+4,y]],'#fff2c5',bronze,.65);
  }
  horn(8,-13,57,41);
  thorn([8,-9],[-31,-22],6,-4,true);
  svg('M-17 1 L5 -11 L22 -12 L6 1 L-20 11 L-6 1Z','#263951','#0b0d16',1.2);
  svg('M-13 6 L7 -4 L15 -4 L1 3Z','#c28b38',null);
  svg('M9 -9 Q22 -16 40 -6 Q27 6 15 0Z','#080c17',ink,1.6);
  if(!closed){
   const g=c.createRadialGradient(27,-6,0,27,-6,17);g.addColorStop(0,'#fffb85');g.addColorStop(.4,'#fa9600');g.addColorStop(1,'#ee630000');dot(27,-6,17,g,13);
   svg('M17 -10 Q25 -9 36 -5 Q20 4 17 -10Z','#ffe861','#e9971a',.9);
   dot(26,-5.7,1.35,ink,3.7);dot(29,-5.6,1.35,'#ffffde');
  }else line([[18,-7],[25,-3],[35,-5]],'#d4aa57',1.5);
  svg('M-3 -24 L19 -20 L36 -12 L41 -5 Q27 -9 13 -12Z',grad(0,-21,0,-7,'#1b2236','#536681','#182036'),ink,1.2);
  line([[1,-21],[22,-15],[35,-8]],'#ffdc78',1.8);
  for(let i=0;i<4;i++){
   let x=24+i*7,y=-18+i*3;
   thorn([x,y],[x-9+i,y-11+i],2.8,1);
   line([[x-1,y],[x+6,y+5],[x+2,y+6]],'#7188a3',1);
  }
  svg('M37 -6 L45 -10 L56 -11 L65 -8 L58 -8 L50 -5 L48 -2 L40 -1Z','#465370',ink,1);
  svg('M55 -5 Q57 -11 63 -6 L59 -3Z','#04030a','#e2b96a',.85);
  thorn([62,-7],[63,-15],2,2);
  line([[9,5],[20,1],[32,0],[48,2],[63,3],[67,0]],gold,1.3);
  for(let i=0;i<4;i++)line([[35+4*i,0],[39+4*i,-4],[42+4*i,-3]],'#c8d2e0',.8);
  line([[-12,14],[0,6],[9,4]],'#e0af5c',1.4);
 });
}
function talon(x,y,a,len){
 at([x,y],a,()=>{
  c.scale(len/24,len/24);
  svg('M-3 -6 C9 -8 19 -4 22 13 Q12 1 2 5 L-5 4Z',grad(6,-6,7,6,'#987140','#4f505a','#110e16','#050509'),ink,1.9);
  svg('M-2 -5 Q12 -7 20 8 Q12 -4 0 -2Z','#ffefc0',null);
  line([[-3,-5],[0,0],[-3,4]],'#bc8233',2);
 });
}
function leg(hip,knee,hock,foot,stance,fold,far){
 const flip=far?-1:1;
 const toe=add(foot,3,0);
 // Metatarsus, shin and muscular thigh.
 tube([[...hock,8],[...lerp(hock,toe,.5),6],[...toe,8]],6,3);
 tube([[...knee,13],[...add(lerp(knee,hock,.55),2,-3),12],[...hock,8]],5);
 thorn(hock,add(hock,-15,-5),4,2);
 tube([[...add(hip,-8,-12),17],[...add(lerp(hip,knee,.46),-3,0),24],[...knee,13]],7,4);
 at(knee,0,()=>{
  svg('M-14 -1 Q-10 16 5 14 L16 2 L14 -10 Q6 2 -5 3Z',grad(0,-5,0,15,'#556785','#132035',ink),ink,1.1);
  line([[-8,7],[3,9],[14,0]],'#dab56a',1.4);
 });
 at(foot,mix(.54+.16*flip,0,stance),()=>{
  talon(-5,-3,2.65,15);
  for(let j=2;j>=0;j--){
   let x=11+7*j-6*fold, y=1-(j===1?1:0)-3*j*(1-stance);
   let ph=[[0,0,7],[x*.52,y-3,5],[x,y,4.7]];
   tube(ph,4,2);
   talon(x,y,mix(.48-.2*j,.02,stance),17+(j===1?3:0));
  }
 });
}
// The wrist leads the power stroke. Each membrane has a bowed spar on
// either side and a scalloped trailing edge pulled taut between fingers.
function wing(far,q){
 const {stroke,tip,fold,bank,crash,flex}=q;
 const sign=far?-1:1;
 const root=far?[52,-25]:[48,-5],hip=[-76,4];
 let up=stroke-sign*bank, end=tip-sign*bank;
 if(far){up=up*.81+.15;end=end*.83+.12}
 const sweepBack=far?clamp((.28-end)*1.45):0;
 const elbow=lerp(far?[83,-34-63*up]:[-24,-25-65*up],[1,-60+crash*22],fold);
 const wrist=lerp(far?[151-40*flex-51*sweepBack,-44-120*up+39*sweepBack]:[-16-54*flex,-23-144*up],[61-sign*9,-105+crash*74],fold);
 const s=max(-1,min(1,up*3.5+.24));
 const tips=far?[
  [302-64*flex-96*sweepBack,-42-147*end+49*sweepBack],[225-55*flex-67*sweepBack,-14-89*end+6*sweepBack],[144-42*flex-25*sweepBack,-5-59*end+4*sweepBack],[64-15*flex,1-39*up],hip
 ]:[
  [-303+65*flex,-26-182*end],[-249+57*flex,-15-111*end],
  [-188+45*flex,-12-67*end],[-135+29*flex,-5-34*end],hip
 ];
 const folded=[[-189,-63+crash*75],[-173,-28+crash*51],[-141,0+crash*30],[-102,21+crash*14],hip];
 const fingers=tips.map((p,i)=>lerp(p,add(folded[i],far?19:0,far?-12:0),fold));
 // The far wing sweeps down and the near one cuts back up. Rotate the
 // leading spar forward from the shoulder while the other wing braces.
 const slash=q.slash;
 if(slash&&far!==slash.right){
  const {reach,sweep}=slash;
  const height=far?mix(-152,41,sweep):mix(45,-183,sweep);
  const aim=(pt,x,y)=>{
   pt[0]=mix(pt[0],x,reach);pt[1]=mix(pt[1],y,reach);
  };
  aim(elbow,106,-78+height*.22);
  aim(wrist,195,-57+height*.44);
  for(let j=0;j<4;j++){
   aim(fingers[j],[314,251,162,63][j],height*(1-j*.21)+[0,26,32,21][j]);
  }
 }
 const bulge=(1-fold)*s;
 const spars=fingers.map((p,i)=>{
  const mid=lerp(wrist,p,.52),bend=[-65,-40,-26,-14,0][i];
  return add(mid,(far?1:-1)*(i===0?-8:19)*bulge+fold*16,bend*bulge-(i===0?30:10)*fold);
 });
 // Draw the underside beyond the far elbow first.
 const keel=lerp(hip,root,.4);
 const web=new Path2D();
 web.moveTo(...root);web.lineTo(...elbow);web.lineTo(...wrist);
 web.quadraticCurveTo(...spars[4],...fingers[4]);web.closePath();
 pathPaint(web,grad(...wrist,...keel,'#632b13','#be650f','#f7ab19','#ffdf5c','#cb7114'),bronze,1);
 c.save();c.clip(web);
 for(let n=1;n<15;n++){
  const b=lerp(fingers[4],root,n/15),m=lerp(wrist,b,.58);
  const p=new Path2D();p.moveTo(...wrist);p.quadraticCurveTo(...add(m,-8,4),...b);
  p.quadraticCurveTo(...add(m,-4,3),...wrist);
  pathPaint(p,n%2?'#ffef8c66':'#8c431537',null);
 }
 line([wrist,elbow,root],'#4e221654',47);
 line([fingers[4],root],'#84351755',18);
 c.restore();
 for(let j=3;j>=0;j--){
  const a=fingers[j],b=fingers[j+1],r=spars[j],t=spars[j+1];
  const scallop=lerp(lerp(a,b,.5),wrist,.25+.14*flex);
  const p=new Path2D();p.moveTo(...wrist);p.quadraticCurveTo(...r,...a);
  p.quadraticCurveTo(...scallop,...b);p.quadraticCurveTo(...t,...wrist);p.closePath();
  const middle=lerp(a,b,.5);
  let g=grad(...wrist,...middle,'#7f4010','#cd7912','#f6aa17','#ffce32','#fff396','#dc8e16');
  pathPaint(p,g,'#4c2918',1.8);
  c.save();c.clip(p);
  for(let k=1;k<17;k++){
   let h=k/17;
   let t1=lerp(r,t,h),ep=lerp(a,b,h);
   let l=new Path2D();l.moveTo(...wrist);l.quadraticCurveTo(...add(t1,6*sin(k*4),5*cos(k)),...ep);
   l.quadraticCurveTo(...t1,...wrist);
   pathPaint(l,k%2?'#ffe99655':'#97451c2e',null);
  }
  // Reflected light along the sail and small radial creases.
  for(let k=0;k<2;k++){
   const u=k?t:r, v=k?b:a;
   let l=new Path2D();l.moveTo(...wrist);l.quadraticCurveTo(...u,...v);
   pathPaint(l,null,'#7d361338',18);pathPaint(l,null,'#62291844',8);
  }
  let l=new Path2D();l.moveTo(...a);l.quadraticCurveTo(...scallop,...b);
  pathPaint(l,null,'#fff6ab',5);pathPaint(l,null,'#9e5a16',2);
  c.restore();
 }
 for(let i=0;i<5;i++){
  const d=fingers[i],m=spars[i];
  const limb=sweep([[...wrist,i?5:9],[...lerp(lerp(wrist,d,.5),m,.5),i?2:5],[...d,.55]]);
  poly([...limb.edge(-1),...limb.edge(1,1,0)],i?bronze:night,ink,1);
  line(limb.edge(.68),i?gold:'#c79455',1.2);
  if(!i){
   line(limb.edge(-.7),'#ffe097',1);
   for(let n=1;n<22;n++){
    let a=n/23;
    line([limb.pt(a,-.92),limb.pt(a+.018,-.15),limb.pt(a,.8)],n%4===0?'#ffc34d':'#6e7a90',1);
   }
  }
 }
 tube([[...root,18],[...elbow,11],[...wrist,7]],19,4);
 at(wrist,0,()=>{
  dot(0,0,10,ink);dot(0,-1,8,'#46526a');dot(0,1,6,night);
  line([[-8,-3],[-1,2],[6,1]],gold,1.2);
  talon(6,-6,-.21,31);
 });
}
function shadeLayer(draw){
 const target=c, tmp=createCanvas(target.canvas.width,target.canvas.height);
 const mat=target.getTransform();
 c=tmp.getContext('2d');c.setTransform(mat.a,mat.b,mat.c,mat.d,mat.e,mat.f);c.lineJoin='round';c.lineCap='round';
 draw();c.resetTransform();c.globalCompositeOperation='source-atop';c.fillStyle='#14152e54';c.fillRect(0,0,tmp.width,tmp.height);
 c=target;c.save();c.resetTransform();c.drawImage(tmp,0,0);c.restore();
}
function pose(move,i){
 const u=i/11,t=tau*i/12,arc=sin(PI*u);
 let pitch=0,stroke=cos(t),tip=cos(t-.49),flex=max(0,-sin(t))*.68;
 let fold=0,bank=0,jaw=.07,lower=0,back=0,lean=0,stance=0,crash=0,alpha=1;
 let x=0,y=0,fall=0,turn=0,wave=t,breath=sin(t);
 if(move==='hitLurch'){
  const hit=[.14,.63,1,.97,.9,.83,.78,.69,.54,.36,.18,.05][i];
  x=-19*hit;back=hit;pitch=-.14*hit;
  stroke=[.96,.72,.36,.16,.1,.07,.03,-.09,-.13,.16,.6,.93][i];
  tip=[.97,.96,.81,.69,.54,.27,.04,-.11,-.22,-.11,.2,.68][i];
  bank=.31*hit;flex=.84*hit;jaw+=hit*.44;
  wave=t*.78+1;
 }else if(move==='glideTurn'){
  turn=arc**2;bank=.85*turn;pitch=.17*sin(tau*u)*arc;
  stroke=.49+.11*cos(2*PI*u);tip=.32+.1*cos(tau*u+.7);flex=.4*turn;
  back=.5*turn;lean=.55*turn;wave=tau*u;
 }else if(move==='hoverTired'){
  pitch=.045*sin(t-.3);lower=.8+.17*cos(t-.8);jaw=.26+.18*cos(t-.7);
  stroke=.44+.58*cos(t);tip=.38+.59*cos(t-.8);
  flex=.28+.37*max(0,-sin(t));lean=.72;breath=sin(t-.7)*1.6;
 }else if(move==='sweepCharge'){
  back=.68*arc;lower=.95*u*u;pitch=-.14*arc+.18*u;
  jaw=.07+.55*u;stroke=.76*cos(t);tip=.71*cos(t-.71);
  flex=.16+.65*arc;bank=.15*sin(t);lean=.4*u;
 }else if(move==='sweepFire'){
  pitch=.18+.034*sin(t);lower=.95+.07*sin(t-.5);back=.08+.06*cos(t);
  jaw=.64+.06*sin(2*t);stroke=.74*cos(t);tip=.68*cos(t-.64);
  flex=.29+.17*sin(t);bank=.1;lean=.4;wave=t+.4;
 }else if(move==='clipFold'){
  fold=.91*u*u;pitch=-.21*arc+.18*u;bank=.3*arc;back=.84*arc;
  jaw=.08+.78*arc;stroke=.8*cos(t);tip=.81*cos(t-.5);
  flex=.35+.48*arc;lean=-.55*u;
 }else if(move==='clipDive'){
  fold=.91-.21*u;pitch=.18-.30*u;bank=.21*sin(t);
  jaw=.08+.24*arc;lower=.25*arc;stroke=.79*cos(t);tip=.74*cos(t-.7);
  lean=-.55-.21*arc;flex=.34+.42*arc;wave=t+.4;
 }else if(move==='clipClimb'){
  fold=.7*(1-u)**3;pitch=-.12-.16*arc+.16*u;
  lean=-.55+.98*u;lower=.74*u;jaw=.08+.29*u;
  stroke=.85*cos(2*t);tip=.83*cos(2*t-.85);
  bank=.19*arc;flex=.35+.17*sin(t);wave=t+.7;
 }else if(move==='orbCharge'){
  back=.94*u;pitch=-.24*u;bank=.23*arc;fold=.24*u;lean=.78*u;
  stroke=.84*cos(t);tip=.75*cos(t-.6);flex=.37+.35*arc;jaw=.08+.7*u;
 }else if(move==='orbFire'){
  const thrust=clamp(u*3);
  back=.94*(1-thrust)+.26*arc;pitch=-.24+.29*thrust;lower=.71*u;
  jaw=.78-.46*u;fold=.24*(1-thrust);lean=.78-.34*u;
  stroke=.8*cos(t);tip=.77*cos(t-.52);flex=.37+.22*arc;wave=t+.7;
 }else if(move.startsWith('ground')){
  stance=lean=1;y=174;fold=1;lower=.32;stroke=.8;tip=.8;wave=PI;
  if(move==='groundPlant'){
   y+=14*arc;pitch=.07*arc;lower+=.19*arc;
   fold-=.17*arc;back=.48*u;jaw=.07+.13*u;wave+=u*PI;
  }else if(move==='groundRear'){
   const pull=sin(PI*u)**.72;
   y-=19*pull;pitch=-.22*pull;back=.48*(1-u)+.56*pull;
   fold-=.42*pull;lower-=.33*pull;jaw=.2+.54*u;
   stroke=.7-.35*arc;tip=.78-.52*arc;wave=tau+u*PI;
  }else if(move==='groundFire'){
   y+=2*cos(t);wave=t+PI;fold=.84+.08*cos(t);
   back=.08+.05*cos(2*t);jaw=.72+.05*sin(t*2);lower=.36;
   stroke=.64+.26*sin(t);tip=.62+.31*sin(t-.72);
  }else{
   const pant=clamp(4*u)*clamp(4*(1-u));
   jaw=.07+.66*(1-clamp(u*4))+(.18+.11*sin(3*t))*pant;
   lower+=.44*pant;pitch=.024*pant;wave=PI+2*tau*u;
   y+=pant*(8+4*sin(3*t));fold-=.12*(1-u);back=.12*(1-u);
  }
 }else if(move.startsWith('wing')||move.startsWith('hoverWing')){
  const ground=move.startsWith('wing'),right=move.endsWith('Right'),end=move.endsWith('Fold');
  stance=ground?1:0;y=ground?174:0;lean=ground?1:.61;
  const open=end?1-u:right?1:clamp(2.8*u);
  fold=ground?1-.97*open:.14*open;
  const reach=end?0:[0,.02,.07,.14,.33,.72,1,1,.95,.67,.28,0][i];
  const sweep=end?0:[0,0,0,0,0,.15,.42,.68,.91,1,1,1][i];
  const stride=clamp((i-3)/3);
  stroke=ground?.82-.19*arc:.56+.34*cos(t);
  tip=ground?.79-.32*arc:.53+.29*cos(t-.6);
  bank=(right?-.16:.16)*arc;flex=.18+.21*arc;wave=PI+tau*u;
  pitch=.03*reach-.046*arc;back=.48*reach;lower=.32+.31*reach;
  jaw=.08+.38*arc;breath=2*sin(t);
  y+=ground?8*reach:0;
  return {stroke,tip,flex,fold,pitch,bank,lean,stance,crash,x,y,turn,fall,lower,back,jaw,alpha,wave,breath,
   slash:{right,reach,sweep,step:ground&&!end?stride:0}};
 }else if(move==='land'){
  y=[0,22,45,72,104,135,165,181,193,183,176,174][i];
  stance=[0,.08,.24,.53,.76,.94,1,1,1,1,1,1][i];
  stroke=[.69,.42,.25,.47,.83,1,.77,.36,.18,.4,.65,.8][i];
  tip=[.56,.32,.21,.22,.5,.85,.96,.74,.37,.25,.4,.72][i];
  fold=[0,0,0,0,0,0,.04,.19,.42,.71,.93,1][i];
  pitch=-.21*arc+.16*(i===8?1:0);lower=.32*stance+.32*(i===8?1:0);
  lean=stance;flex=.26*arc;wave=PI*u;
 }else if(move==='takeoff'){
  y=[174,181,194,189,176,162,131,92,54,25,8,0][i];
  stance=[1,1,1,1,1,1,.91,.67,.42,.17,.05,0][i];
  fold=[1,.94,.81,.55,.23,0,0,0,0,0,0,0][i];
  stroke=[.8,.7,.64,.81,1,.67,.21,-.14,-.25,.07,.53,.93][i];
  tip=[.72,.68,.66,.77,.96,.95,.74,.23,-.06,-.14,.01,.61][i];
  lean=stance;flex=.35*arc;pitch=-.22*arc;lower=.32*stance+.33*(i===2?1:0);
  wave=PI+PI*u;
 }else if(move==='defeat'){
  fall=[0,.25,.66,1,.85,.41,.12,0,0,0,0,0][i];
  pitch=[0,-.16,.17,.51,.48,.24,.09,0,0,0,0,0][i];
  y=[0,6,22,45,66,110,168,237,219,233,237,238][i];
  stroke=[1,.69,.22,-.15,.14,.57,.84,.41,.52,.8,.96,1][i];
  tip=[.9,1,.7,.11,-.18,.16,.74,.86,.45,.39,.75,.9][i];
  crash=[0,0,0,0,0,.12,.53,1,.86,.97,1,1][i];
  fold=[0,.08,.19,.32,.31,.3,.36,.5,.65,.82,.96,1][i];
  jaw=[.06,.46,.53,.36,.31,.2,.13,.06,.03,.02,.01,0][i];
  alpha=[1,1,1,1,1,1,1,1,1,.84,.52,.18][i];
  flex=.58*arc;bank=.64*fall;lower=crash;back=.52*arc;wave=t*1.2;
 }
 return {stroke,tip,flex,fold,pitch,bank,lean,stance,crash,x,y,turn,fall,lower,back,jaw,alpha,wave,breath};
}
function draw(q){
 const {x,y,stance,breath,crash,pitch,fall,turn,lower,back,wave,lean}=q;
 const ay=sin(wave-.8);
 const hip=[-67,7+ay*3], neck=[137-15*back,-52+37*lower+4*breath-29*back];
 const skull=[197-33*back-14*turn-8*lower,-15+68*lower+6*ay-41*back-37*crash];
 const snoutAngle=.18+.26*lower-.52*back-.18*turn-.39*crash;
 const pc=cos(pitch),ps=sin(pitch);
 const bodyPos=([X,Y])=>[x+pc*X-ps*Y,y+ps*X+pc*Y];
 const tail=[[-220+29*back,-39+42*sin(wave-2)+31*cos(wave),6],[-254+12*back,-22+46*sin(wave-1.7),8],
  [-237,23+42*sin(wave-1.2),10],[-185,44+27*sin(wave-.9),14],[-131,30+12*sin(wave-.4),19]];
 const collapsed=[[-218,-25,6],[-252,-17,8],[-235,8,10],[-185,18,14],[-131,14,19]];
 const curl=tail.map((p,i)=>lerp([p[0],p[1]-[8,18,27,23,11][i]*stance,p[2]],collapsed[i],crash));
 // Round the return bend where the tail doubles back toward the fin.
 const bend=lerp(curl[0],curl[1],.64);
 bend[1]-=max(0,(curl[0][1]-curl[1][1])*.66+5);
 bend[0]-=3;
 curl[1][0]-=10;
 const nodes=[curl[0],bend,...curl.slice(1),[...hip,33],[-18,3,34],
  [40,1,43+breath],[83,-13+14*lower,34],[...neck,23],[...skull,17]];
 // Separate right and left tarsi, pinned to world coordinates during contact.
 function hind(far){
  const impact=clamp((crash-.53)/.33);
  const d=far?1:-1;
  const base=bodyPos(add(hip,12*d,0));
  const air=bodyPos([-77+33*d+27*lean+8*ay,81-9*d+6*breath+23*lean]);
  const foot=lerp(lerp(air,[-41+d*34,min(floor-12,y+128)],stance),[-68+d*54,floor-12],impact);
  // Each 60 px step trades the planted foot for the trailing foot.
  if(q.slash&&stance){
   const step=q.slash.step;
   const moving=far===q.slash.right;
   const sign=q.slash.right?-1:1;
   foot[0]=-41+sign*d*34+(moving?1:-1)*68*step;
   if(moving)foot[1]-=31*sin(PI*step);
  }
  const knee=lerp(add(base,31+9*stance+9*lean,37-6*breath-15*crash),[-27+36*d,floor-23],impact);
  const hock=lerp(lerp(add(base,-21+4*ay,57+5*d),[foot[0]-29,foot[1]-44+max(0,y-175)*.46],stance),[-107+52*d,floor-16],impact);
  leg(base,knee,hock,foot,max(stance,impact),fall,far);
 }
 const body=fn=>at([x,y],pitch,fn);
 shadeLayer(()=>{body(()=>wing(true,q));hind(true)});
 body(()=>{
  // Tail streams behind the body and curls forward into the fin.
  const angle=atan2(nodes[1][1]-nodes[0][1],nodes[1][0]-nodes[0][0]);
  fin(nodes[0][0],nodes[0][1],angle);
  core(nodes);
  head(skull,snoutAngle,q.jaw,crash>.6);
 });
 hind(false);
 body(()=>wing(false,q));
 // A point between the jaws, in unscaled pixels from the flight pivot.
 const a=snoutAngle+.33*q.jaw;
 return bodyPos(add(skull,58*cos(a)-5*sin(a),58*sin(a)+5*cos(a))).map(Math.round);
}
const moves={
 fly:{loop:true},hitLurch:{shifts:true},glideTurn:{},hoverTired:{loop:true},
 land:{airborne:[0,1,2,3,4,5]},takeoff:{airborne:[6,7,8,9,10,11]},
 defeat:{airborne:[0,1,2,3,4,5,6]},
 sweepCharge:{tell:[0,11]},sweepFire:{loop:true,active:[0,11]},
 clipFold:{tell:[0,11]},clipDive:{active:[0,11]},clipClimb:{recover:[0,11]},
 orbCharge:{tell:[0,11]},orbFire:{active:[0,11],hit:0},
 groundPlant:{airborne:[],tell:[0,11]},groundRear:{airborne:[],tell:[0,11]},
 groundFire:{airborne:[],active:[0,11],loop:true},groundRest:{airborne:[],recover:[0,11]},
 wingLeft:{airborne:[],tell:[0,5],active:[6,8],recover:[9,11],hit:6},
 wingRight:{airborne:[],tell:[0,5],active:[6,8],recover:[9,11],hit:6},
 wingFold:{airborne:[],recover:[0,11]},
 hoverWingLeft:{tell:[0,5],active:[6,8],recover:[9,11],hit:6},
 hoverWingRight:{tell:[0,5],active:[6,8],recover:[9,11],hit:6},
 hoverWingFold:{recover:[0,11]}
};
const out=process.argv[2]||'dist/assets/gilded-wyvern';
const data={creature:'gilded-wyvern',cell:[W,H],centerX:CX,centerY:CY,baseline:CY+floor,
 idleHeight:0,motionCheck:true,facing:'right',moves:{}};
fs.mkdirSync(out,{recursive:true});
const ss=2;
function render(name,i){
 const q=pose(name,i);
 let canvas=createCanvas(W*ss,H*ss);c=canvas.getContext('2d');
 c.scale(ss,ss);c.translate(CX,CY);c.lineJoin='round';c.lineCap='round';
 const mouth=draw(q);
 let target=createCanvas(W,H),ctx=target.getContext('2d');
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha=q.alpha;
 ctx.drawImage(canvas,0,0,W,H);
 const pix=ctx.getImageData(0,0,W,H).data;
 let x0=W,y0=H,x1=0,y1=0;
 for(let j=3;j<pix.length;j+=4)if(pix[j]>32){
  const px=(j>>2)%W,py=Math.floor((j>>2)/W);
  x0=min(x0,px);y0=min(y0,py);x1=max(x1,px+1);y1=max(y1,py+1);
 }
 return {target,mouth,bounds:[x0,y0,x1,y1]};
}
for(let [name,m] of Object.entries(moves)){
 const sheet=createCanvas(W*6,H*2),ctx=sheet.getContext('2d');
 const meta={file:name+'.png',frames:12,cols:6,airborne:Array.from({length:12},(_,i)=>i),...m,bounds:[]};
 if(!m.airborne)meta.pivot=[CX,CY];
 for(let i=0;i<12;i++){
  const {target,mouth,bounds}=render(name,i);meta.bounds.push(bounds);
  if(name.startsWith('ground')||['sweepCharge','sweepFire','orbCharge','orbFire','hitLurch'].includes(name))
   (meta.mouth??=[]).push(mouth);
  ctx.drawImage(target,(i%6)*W,Math.floor(i/6)*H);
 }
 if(name==='fly')data.idleHeight=meta.bounds[0][3]-meta.bounds[0][1];
 data.moves[name]=meta;
 console.log(name,JSON.stringify(meta.bounds));
 fs.writeFileSync(path.join(out,meta.file),sheet.toBuffer('image/png'));
}
// Independent effect cells, including the three phases of the sweep.
function glare(x,y,r,hot=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 for(const [n,color] of [[0,'#ffffff'],[.15,'#ffffdd'],[.31,'#fff16de6'],[.54,'#ffc02e90'],[1,'#ff850000']])g.addColorStop(n,color);
 c.save();c.globalAlpha*=hot;dot(x,y,r,g);c.restore();
}
function ring(r,a,b,color,w){
 c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function star(x,y,r,t){
 at([x,y],t,()=>{
  const pts=Array.from({length:8},(_,i)=>{
   const d=i%2?r*.14:r;return [d*cos(i*PI/4),d*sin(i*PI/4)];
  });
  poly(pts,'#fffdee',null);
 });
}
data.projectiles={};
function effect(name,w,h,draw,loop=true,px=w/2,py=h/2){
 const sheet=createCanvas(w*6,h*2);c=sheet.getContext('2d');
 c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<12;i++){
  c.save();c.translate((i%6)*w+px,Math.floor(i/6)*h+py);
  draw(tau*i/12,i/11);c.restore();
 }
 const file=name+'.png';
 data.projectiles[name]={file,cols:6,frames:12,cell:[w,h],pivot:[px,py],loop};
 fs.writeFileSync(path.join(out,file),sheet.toBuffer('image/png'));
}
for(const phase of ['beamStart','beamLoop','beamEnd']){
 effect(phase,404,96,(t,u)=>{
  const b=phase==='beamLoop'?1:.22+.78*(phase==='beamStart'?u:1-u);
  c.scale(1,b);
  c.fillStyle=grad(0,-42,0,42,'#ff9d0000','#ffb51452','#ffd92ce8','#fffeca','#ffd92ce8','#ffb51452','#ff970000');
  c.fillRect(-185,-42,370,84);
  for(let s of [-1,1])for(let j=0;j<3;j++){
   const pts=Array.from({length:38},(_,n)=>[n*10-185,s*(10+j*6+(2+j)*sin(n*.39-t*2+j)+3*cos(n*1.15+t+s))]);
   line(pts,['#fffde1','#fff372','#ffb31b'][j],3-j*.9);
  }
  line([[-185,0],[185,0]],'#ffffff',14+3*cos(t*2));
  for(let i=0;i<8;i++)star(-172+344*((i*.618+t/tau)%1),(-1)**i*(13+7*sin(t+i)),4+2*cos(i+t),.25*t);
 },phase==='beamLoop');
}
effect('sparks',164,244,t=>{
 glare(0,-21,61);
 for(let i=0;i<34;i++){
  const u=(i*.618+t/tau)%1,x=sin(7*i)*(14+u*u*46),y=-u*(64+91*(.5+.5*sin(i*17)));
  const point=[x,y],base=[x*.64,y*.64];
  line([point,base],i%2?'#ffd31c':'#ff981c',3.5*(1-u)+.5);
  line([point,base],'#fffee3',1.6*(1-u)+.4);
  if(i%3===0)star(x,y,2+3*u,t+i);
 }
 for(let i=0;i<5;i++)poly([[-13+i*5,0],[-8+i*5,-66-41*sin(i+t)],[-2+i*5,0]],'#ffffc9',null);
},true,82,174);
effect('scorch',80,44,(t,u)=>{
 c.globalAlpha=1-.88*u;
 dot(0,0,33,'#451728b0',7);
 dot(0,0,31,'#ff8e17',5);dot(0,0,26,'#fff79b',2);
 for(let j=0;j<5;j++)star(j*11-22,-5-8*u+3*sin(t+j),2.4-.9*u,t+j);
},false);
effect('orb',128,128,t=>{
 glare(0,0,59);glare(0,0,38);
 for(let j=0;j<3;j++){
  const a=t+j*tau/3;
  ring(28+3*sin(t+j),a,a+1.58,'#ffad17',4);
  ring(29+3*sin(t+j),a,a+1.37,'#ffffdb',2);
  ring(38,a+.55,a+1.59,'#ffd945',1.6);
  star(33*cos(a),33*sin(a),7+3*sin(t+j),-t);
 }
 star(0,0,22+4*sin(t),t*.5);
});
effect('blast',464,464,(t,u)=>{
 const r=34+168*(1-(1-u)**2);
 c.globalAlpha=1-.84*u*u;
 glare(0,0,r+18);ring(r*.86,0,tau,'#ffad1399',18*(1-u)+3);
 ring(r*.88,0,tau,'#fff9ad',6*(1-u)+1);
 for(let j=0;j<36;j++){
  const a=j*tau/36,d=r*(.79+.21*sin(7*j+u));
  at([0,0],a,()=>{
   poly([[d*.33,-3],[d+11,0],[d*.43,4]],j%2?'#fffbb1':'#ffbd32',null);
   if(j%3===0)star(d,0,9-6*u,t*.5);
  });
 }
},false);
effect('target',452,116,t=>{
 c.scale(1,.205);dot(0,0,196,'#ffb7172f');
 ring(199,0,tau,'#80220ccb',14);ring(199,0,tau,'#fff284',8);
 ring(174,0,tau,'#ffaf12',4);
 for(let j=0;j<8;j++){
  const a=t/4+j*PI/4;
  ring(185,a,a+.4,'#ffffff',5);
  at([0,0],a,()=>poly([[168,-15],[132,0],[168,15]],'#fff997','#bf5e0d',2));
 }
 ring(57+20*cos(t),0,tau,'#fff686',6);
});
effect('smoke',216,204,t=>{
 for(let j=0;j<13;j++){
  const u=(t/tau+j*.618)%1;
  const x=(18+31*sin(u*4.4+1)+11*sin(12*j))*u+5*sin(j),y=-139*u;
  const r=8+30*u;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fff8d5');g.addColorStop(.57,'#cdc6ccbb');g.addColorStop(1,'#645c7800');
  c.globalAlpha=.73*(1-u);dot(x,y,r,g);
 }
},true,108,182);
effect('wingArc',260,344,(t,u)=>{
 c.globalAlpha=.99-.86*u;
 for(let j=0;j<3;j++){
  const x=86-23*j,top=-139+16*j+93*u,bottom=96-18*j+42*u;
  const p=new Path2D();p.moveTo(x-110,top);
  p.quadraticCurveTo(x+76,-18,x-44,bottom);
  p.quadraticCurveTo(x+43+u*31,-12,x-110,top);
  pathPaint(p,grad(x,top,x,bottom,'#fff48700','#ffe376','#ffffe6','#ffb90d77'),null);
  star(x-12, -46+116*u+5*j,8-j*2,t);
 }
},false);
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(data,null,2)+'\n');
