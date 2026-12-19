// Rebuild the right-facing Opti-Eye mechanical rig from its approved shell textures.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const assets=path.resolve(__dirname,'../dist/assets'),dest=path.join(assets,'opti-eye');
const C=288,P=144,U=220,PI=Math.PI,T=PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const sheet=(name,frames=12,info={})=>({file:name+'.png',frames,cols:6,...info});
const moves={idle:sheet('idle',12,{loop:true}),flight:sheet('flight',12,{loop:true}),
 laser:sheet('laser',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5}),
 amnesia:sheet('amnesia',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5}),
 sweep:sheet('sweep',24,{tell:[0,5],active:[6,17],recover:[18,23],hit:6}),
 shield:sheet('shield',18,{active:[0,11],recover:[12,17]}),
 repair:sheet('repair',18,{active:[0,11],recover:[12,17]}),
 reopen:sheet('reopen'),hurt:sheet('hurt',6,{short:true}),frozen:sheet('frozen',12),defeat:sheet('defeat',12)};
function pose(name,i,n){
 const t=i/(n-1),ph=i/n*T,s=Math.sin(ph),co=Math.cos(ph);
 const v={lid:.38+.040*s,tilt:2.3*s,vent:3+2.5*co,power:.5+.23*co,lens:0,hue:'red',port:0,frost:0,hatch:0,lock:0};
 if(name==='flight')Object.assign(v,{lid:.32+.055*s,tilt:8+4*s,vent:7+3*co,power:.8+.15*co});
 if(name==='laser'||name==='amnesia'){
  const open=[.38,.23,.12,.045,0,0,0,0,.06,.16,.28,.38][i];
  const strength=[0,.15,.36,.64,.90,1,.82,.57,.35,.20,.08,0][i];
  Object.assign(v,{lid:open,tilt:i<5?[-2,-3,-4,-2,0][i]:[0,0,0,2,3,1,0][i-5],vent:4+4*strength,power:.55+.45*strength,lens:strength,hue:name==='amnesia'?'amber':'red'});
 }
 if(name==='sweep'){
  const q=i<6?i/5:i<18?1:(23-i)/5;
  const phase=(i-6)/12*T,passing=i>=6&&i<18;
  Object.assign(v,{lid:1,tilt:i<6?-10*Math.sin(q*PI/2):passing?-2+2*Math.sin(phase):1.2-3*Math.sin(q*PI),vent:5+13*q+(passing?2.5*Math.cos(phase):0),port:passing?.84+.14*Math.cos(phase):q,power:passing?.8+.18*Math.sin(phase+.7):.45+.55*q});
 }
 if(name==='shield'||name==='repair'){
  const a=i<12?1:1-smooth((i-12)/5)*.72;
  Object.assign(v,{lid:1,tilt:name==='shield'?-5*a+1.4*Math.sin(i*.94):1.3*Math.sin(i*.6),vent:name==='shield'?2+2*a:5+5*(.5+.5*Math.sin(i*.77)),power:name==='repair'?.3+.7*(.5+.5*Math.sin(i*.86)):.85-.5*(i/17),hue:name==='repair'?'cyan':'amber',port:name==='repair'?.22+.2*Math.sin(i*.86):0,hatch:name==='repair'?(i<4?smooth(i/3):i<12?1:.9*(1-smooth((i-12)/5))):0,lock:name==='shield'?a:0});
 }
 if(name==='reopen')Object.assign(v,{lid:mix(1,.38,smooth(t)),tilt:0,vent:mix(2,5,smooth(t)),power:mix(.35,.7,t)});
 if(name==='hurt')Object.assign(v,{lid:[.80,.58,.94,.48,.72,.38][i],tilt:[-15,12,-10,8,-4,0][i],vent:4+10*(1-t),power:1-t*.5,lens:.45*(1-t)});
 if(name==='frozen')Object.assign(v,{lid:mix(.5,1,smooth(t)),tilt:-4*(1-t),vent:4*(1-t),power:.55*(1-t),frost:smooth(t)*.8});
 if(name==='defeat')Object.assign(v,{lid:mix(.38,1,smooth(Math.min(1,t*2))),tilt:72*smooth(t),vent:3+9*Math.sin(PI*t),power:(1-t)*(.25+.75*Math.abs(Math.sin(i*2))),lens:.25*(1-t)});
 return v;
}
const ellipse=(ctx,x,y,rx,ry,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,T);ctx.fill()};
function lensPath(ctx){ctx.beginPath();ctx.ellipse(60,99,51,54,-.055,0,T);}
function color(h){return h==='amber'?[255,181,36]:h==='cyan'?[95,210,255]:[255,44,30]}
function drawFrame(img,closed,name,i,n){
 const v=pose(name,i,n),canvas=createCanvas(C,C),c=canvas.getContext('2d');
 // Work in the original left-facing texture coordinates, then mirror the whole rig.
 c.translate(P,P);c.scale(-1,1);c.rotate(v.tilt*PI/180);c.translate(-U/2,-U/2);
 // Use the open shell at a fixed scale. Closing sector uses the actual shut-shell texture.
 c.drawImage(img,0,0,U,U);
 if(v.lens>0){
  c.save();lensPath(c);c.clip();
  const [r,g,b]=color(v.hue),grad=c.createRadialGradient(60,99,6,60,99,53);
  grad.addColorStop(0,`rgba(${r},${g},${b},${v.lens*.92})`);grad.addColorStop(.52,`rgba(${r},${g},${b},${v.lens*.48})`);grad.addColorStop(1,'rgba(255,146,30,0)');
  c.globalCompositeOperation='screen';ellipse(c,60,99,53,55,grad);
  if(v.lens>.65)ellipse(c,60,99,7+4*v.lens,8+3*v.lens,`rgba(255,251,204,${v.lens*.75})`);
  c.restore();
 }
 if(v.lid>=.995)c.drawImage(closed,0,0,U,U);
 else if(v.lid>0){
  // A curved steel blade covers the optical disk gradually; the thin beveled edge
  // moves with it, rather than cross-fading two complete poses.
  c.save();lensPath(c);c.clip();
  const y=43+116*v.lid;const curve=8*Math.sin(v.lid*PI);
  c.beginPath();c.moveTo(-4,-5);c.lineTo(128,-5);c.lineTo(128,y-curve);c.quadraticCurveTo(62,y+curve,0,y-curve);c.closePath();c.clip();
  c.drawImage(closed,0,0,U,U);
  c.strokeStyle='#777678';c.lineWidth=3;c.beginPath();c.moveTo(0,y-curve);c.quadraticCurveTo(62,y+curve,128,y-curve);c.stroke();
  c.strokeStyle='#262121';c.lineWidth=1.5;c.beginPath();c.moveTo(0,y+2-curve);c.quadraticCurveTo(62,y+2+curve,128,y+2-curve);c.stroke();c.restore();
 }
 // Repair actuator slides a real armor plate out of its socket, exposing the
 // illuminated diagnostic bus. The shutter remains shut throughout repair.
 if(v.hatch>0){
  const points=[[180,85],[210,98],[214,128],[187,130],[164,148],[148,146],[148,128]];
  const panel=()=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
  c.save();panel();c.clip();c.fillStyle='#171c22';c.fillRect(145,80,75,70);
  for(let j=0;j<4;j++){c.strokeStyle='#4b8393';c.lineWidth=2;c.beginPath();c.moveTo(157,105+j*8);c.lineTo(177,105+j*8);c.lineTo(190,94+j*8);c.stroke();ellipse(c,164+j*3,110+j*7,2.3,2.3,`rgba(92,231,255,${v.power})`);}
  c.restore();c.save();c.translate(v.hatch*13,-v.hatch*9);panel();c.clip();c.drawImage(closed,0,0,U,U);c.restore();
 }
 if(v.lock>0){
  // Two steel latch catches slide inward against the shutter rim as the block locks.
  for(const [x,y,angle] of [[30,52,-.68],[35,147,.82]]){
   c.save();c.translate(x+v.lock*8,y+(y<90?1:-1)*v.lock*6);c.rotate(angle);
   const grad=c.createLinearGradient(0,-6,0,6);grad.addColorStop(0,'#aaa6a2');grad.addColorStop(.35,'#5b595a');grad.addColorStop(1,'#232326');
   c.fillStyle=grad;c.strokeStyle='#272527';c.lineWidth=1;c.beginPath();c.roundRect(-12,-4,24,8,2);c.fill();c.stroke();ellipse(c,-7,0,2,2,'#272527');c.restore();
  }
 }
 // Hinged bottom exhaust: textured grille slides down on an articulated telescoping collar.
 if(v.vent>0){
  c.save();c.translate(0,v.vent);
  const ring=c.createLinearGradient(69,185,149,220);
  ring.addColorStop(0,'#292829');ring.addColorStop(.4,'#5d5c5b');ring.addColorStop(.63,'#292a2b');ring.addColorStop(1,'#101216');
  ellipse(c,110,198,42,15,ring);
  c.save();c.beginPath();c.ellipse(108,207,36,12,0,0,T);c.clip();c.drawImage(closed,0,0,U,U);c.restore();
  if(v.port>0){
   const a=clamp(v.port),cg=c.createRadialGradient(108,210,1,108,210,26);
   cg.addColorStop(0,`rgba(232,251,255,${a})`);cg.addColorStop(.45,`rgba(94,193,255,${a*.8})`);cg.addColorStop(1,'rgba(55,130,255,0)');
   ellipse(c,108,210,30,10,cg);ellipse(c,108,212,11,3.8,`rgba(220,251,255,${a})`);
  }
  c.restore();
 }
 // Physical indicator, not a painted external halo, using the original lamp recess.
 const rgb=color(v.hue==='cyan'?'cyan':'amber'),[r,g,b]=rgb;
 const status=c.createRadialGradient(65,180,1,65,180,13);
 status.addColorStop(0,`rgba(${r},${g},${b},${v.power})`);status.addColorStop(.4,`rgba(${r},${g},${b},${v.power*.55})`);status.addColorStop(1,'rgba(255,130,30,0)');
 ellipse(c,65,180,14,7,status);
 if(v.frost>0){
  c.save();c.globalAlpha=v.frost*.50;
  c.strokeStyle='#a4dbef';c.lineWidth=2;
  for(let j=0;j<8;j++){const a=j*.78,xx=110+93*Math.cos(a),yy=110+91*Math.sin(a);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-11*Math.cos(a),yy-12*Math.sin(a));c.lineTo(xx-9*Math.cos(a+.6),yy-18*Math.sin(a+.6));c.stroke();}
  c.restore();
 }
 c.setTransform(1,0,0,1,0,0);return canvas;
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 const [img,closed]=await Promise.all(['opti-eye-open.webp','opti-eye-closed.webp'].map(x=>loadImage(path.join(assets,x))));
 for(const [name,m] of Object.entries(moves)){
  const cv=createCanvas(C*6,C*Math.ceil(m.frames/6)),c=cv.getContext('2d');
  for(let i=0;i<m.frames;i++)c.drawImage(drawFrame(img,closed,name,i,m.frames),(i%6)*C,Math.floor(i/6)*C);
  fs.writeFileSync(path.join(dest,m.file),cv.toBuffer('image/png'));
 }
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'opti-eye',cell:[C,C],pivot:'center',baseline:P,centerX:P,idleHeight:U,scale:68/U,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
