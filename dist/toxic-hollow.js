// Toxic Hollow uses the same local 1120px plane as the other marsh plates.
const frogArt=new Map();
function frogSheet(key){
 if(typeof Image==='undefined')return;
 if(!frogArt.has(key)){
  const im=new Image();im.src='./assets/frantic-frog/'+key+'.png';frogArt.set(key,im);
 }
 return frogArt.get(key);
}
function frogReady(key){return !!frogSheet(key)?.naturalWidth}
function warmFrog(){
 for(const k of ['idle','hop','change','lash','spit','drop','slide','stop','crouch','airborne','landing','frozen','hit','stunned','sink','burst','defeat'])frogSheet(k);
}
function frogLaugh(g){
 if(typeof sakuraAudio==='undefined'||!sakuraAudio||!g.options.sound)return;
 const a=sakuraAudio;
 for(let i=0;i<4;i++){
  const t=a.currentTime+i*.18,o=a.createOscillator(),v=a.createGain();
  o.type='triangle';o.frequency.setValueAtTime(233-i*16,t);o.frequency.exponentialRampToValueAtTime(102,t+.18);
  v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(.14,t+.04);v.gain.exponentialRampToValueAtTime(.001,t+.19);
  o.connect(v);v.connect(a.destination);o.start(t);o.stop(t+.2);
 }
}
function hollowOval(c,x,y,w,h,col,edge){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill();
 if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke()}
}
function hollowLine(c,col,w,...pts){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.stroke();
}
function hollowGlow(c,x,y,r,col){
 const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
}
function paintHollow(c,g){
 const b=g.ruins.frog,f=g.frame,img=art.marsh?.[7]?.image;
 c.save();if(img)c.drawImage(img,0,0,W,647);
 if(b.fast){
  c.fillStyle='#110c2d60';c.fillRect(0,0,W,H);
  c.save();c.translate(580,521);c.scale(1,.45);hollowGlow(c,0,0,280,'#71ed2577');c.restore();
 }
 for(let i=0;i<36;i++){
  const x=365+(i*111)%421+Math.sin(i+f*.025)*8,y=431+(i*67)%179;
  hollowOval(c,x,y,3+5*Math.abs(Math.sin(f*.025+i)),1,'#a5ffea59');
 }
 if(b.state!=='clear'){
  if(b.state!=='intro'||b.age>=64)for(const x of [40,1080])for(let j=0;j<4;j++){
   const d=Math.sin(f*.04+j)*7;
   hollowLine(c,'#c080ff83',2,[x,480],[x+d,389],[x-d,300],[x,207]);
   hollowGlow(c,x+d,475-(f+j*73)%260,12,'#de9fffaa');
  }
  for(let i=0;i<12;i++)hollowGlow(c,(i*117+f*.45)%1240-60,431+13*Math.sin(i+f*.02),b.fast?125:72,b.fast?'#91df6235':'#cfffc925');
 }
 if(b.state==='intro'&&b.age>=59&&b.age<357)paintNoctrya(c,b.age);
 c.restore();
}
// Noctrya (placeholder until her full design): a hooded sorceress in layered violet robes.
// Her hand grips the staff, which pivots in that grip as she raises it and casts.
function paintNoctrya(c,t){
 const fade=clamp(Math.min((t-59)/39,(357-t)/63),0,1);if(fade<=0)return;
 const lift=clamp((t-111)/29,0,1),ease=lift*lift*(3-2*lift),cast=t>=140&&t<180,sway=Math.sin(t*.06);
 c.save();c.globalAlpha=fade;c.translate(965,461+3*sway);
 // Mist pooled at her feet and drifting up around her.
 for(let i=0;i<9;i++)hollowGlow(c,-70+i*18+8*Math.sin(t*.05+i),-4,34,'#7d3cc455');
 for(let i=0;i<10;i++)hollowGlow(c,60*Math.sin(i*2.1+t*.04),-((t*1.6+41*i)%220),26,'#a45cff38');
 // Back of the cloak, then the robe with folds and a tattered hem.
 const robe=c.createLinearGradient(-70,-170,60,0);robe.addColorStop(0,'#2b1745');robe.addColorStop(.55,'#1a0f2c');robe.addColorStop(1,'#09060f');
 c.beginPath();c.moveTo(-26,-158);c.bezierCurveTo(-62,-120,-70,-60,-84,-2);
 for(let k=0;k<8;k++){const x=-84+k*21.5;c.lineTo(x+7,6+4*Math.sin(k*1.7+t*.08));c.lineTo(x+14,-3);}
 c.lineTo(88,-2);c.bezierCurveTo(70,-60,54,-120,30,-160);c.closePath();
 c.fillStyle=robe;c.fill();c.lineWidth=1.6;c.strokeStyle='#5d3c86';c.stroke();
 c.lineCap='round';
 // Inner robe panel with gold rune embroidery, deep fold shadows, and violet rim light on the side facing the orb.
 c.beginPath();c.moveTo(-10,-120);c.quadraticCurveTo(-16,-60,-26,-2);c.lineTo(20,-2);c.quadraticCurveTo(14,-60,10,-120);c.closePath();
 const panel=c.createLinearGradient(0,-120,0,0);panel.addColorStop(0,'#3d2263');panel.addColorStop(1,'#1d1032');c.fillStyle=panel;c.fill();
 hollowLine(c,'#c9a35a',1.2,[-12,-112],[-22,-4]);hollowLine(c,'#c9a35a',1.2,[12,-112],[18,-4]);
 for(let k=0;k<4;k++){const y=-74+k*18,x=-2-k*1.2;c.globalAlpha=fade*(.55+.3*Math.sin(t*.1+k));hollowLine(c,'#e4c27a',1.2,[x-5,y],[x,y-6],[x+5,y],[x,y+6],[x-5,y]);}
 c.globalAlpha=fade;
 for(const [x0,x1] of [[-30,-62],[-20,-40],[24,40],[34,66]]){c.globalAlpha=fade*.7;hollowLine(c,'#0b0614',3,[x0,-130],[(x0+x1)/2,-70],[x1,-6]);c.globalAlpha=fade*.45;hollowLine(c,'#7b52ad',1.4,[x0+3,-130],[(x0+x1)/2+3,-70],[x1+3,-6]);}
 c.globalAlpha=fade*(.55+.25*ease);hollowLine(c,'#c08cff',2.4,[-28,-156],[-62,-110],[-82,-6]);
 c.globalAlpha=fade;
 // Gold-trimmed sash and a hanging charm.
 c.beginPath();c.moveTo(-36,-96);c.quadraticCurveTo(0,-88,38,-98);c.lineTo(38,-90);c.quadraticCurveTo(0,-80,-36,-88);c.closePath();c.fillStyle='#3b1f5a';c.fill();
 hollowLine(c,'#c9a35a',1.4,[-36,-96],[0,-88],[38,-98]);hollowLine(c,'#c9a35a',1.2,[6,-86],[8,-62]);hollowGlow(c,8,-58,9,'#c77dffcc');hollowOval(c,8,-58,3,4,'#f2ddff');
 // Her right hand (the near side, screen right) holds the staff; it rises across her body to aim at the frog.
 const shoulder=[30,-122],grip=[42-72*ease,-92-34*ease],ang=-.05+.82*ease,d=[-Math.sin(ang),-Math.cos(ang)];
 // Shoulder mantle.
 c.beginPath();c.moveTo(-40,-150);c.quadraticCurveTo(0,-178,42,-150);c.quadraticCurveTo(46,-128,30,-120);c.quadraticCurveTo(0,-132,-34,-118);c.quadraticCurveTo(-48,-130,-40,-150);
 c.fillStyle='#24133b';c.fill();c.strokeStyle='#7a52a8';c.lineWidth=1.4;c.stroke();
 // Hood, its opening turned toward the frog (her left).
 c.beginPath();c.moveTo(-34,-150);c.bezierCurveTo(-44,-190,-14,-226,10,-224);c.bezierCurveTo(34,-218,44,-186,36,-150);c.quadraticCurveTo(0,-140,-34,-150);
 const hood=c.createLinearGradient(-30,-224,30,-150);hood.addColorStop(0,'#3a2160');hood.addColorStop(1,'#160c26');c.fillStyle=hood;c.fill();c.strokeStyle='#8a62bb';c.stroke();
 c.beginPath();c.moveTo(-30,-156);c.bezierCurveTo(-34,-186,-16,-206,2,-204);c.bezierCurveTo(10,-190,8,-168,-2,-152);c.closePath();c.fillStyle='#07040d';c.fill();
 // Glowing eyes and a pale chin in the hood's shadow.
 for(const x of [-18,-8]){hollowGlow(c,x,-182,7,'#d58cffcc');hollowOval(c,x,-182,2.4,1.3,'#fbe9ff');}
 c.globalAlpha=fade*.6;hollowLine(c,'#8d7aa3',1.4,[-24,-162],[-15,-157],[-6,-161]);c.globalAlpha=fade;
 c.globalAlpha=fade*(.5+.3*ease);hollowLine(c,'#c08cff',2,[-34,-152],[-38,-186],[-14,-220]);c.globalAlpha=fade;
 // The near sleeve hangs from the mantle's lower edge, so it reads as part of the cloak, and flares at the cuff.
 const wrist=[grip[0]+6,grip[1]+8],nx=wrist[1]-shoulder[1],ny=shoulder[0]-wrist[0],nl=Math.hypot(nx,ny)||1,ux=nx/nl,uy=ny/nl;
 c.beginPath();c.moveTo(shoulder[0]+ux*14,shoulder[1]+uy*14);c.quadraticCurveTo((shoulder[0]+wrist[0])/2+ux*16,(shoulder[1]+wrist[1])/2+uy*16,wrist[0]+ux*17,wrist[1]+uy*17);
 c.quadraticCurveTo(wrist[0]+(wrist[0]-shoulder[0])/nl*10,wrist[1]+(wrist[1]-shoulder[1])/nl*10,wrist[0]-ux*17,wrist[1]-uy*17);
 c.quadraticCurveTo((shoulder[0]+wrist[0])/2-ux*12,(shoulder[1]+wrist[1])/2-uy*12,shoulder[0]-ux*12,shoulder[1]-uy*12);c.closePath();
 const sl=c.createLinearGradient(shoulder[0],shoulder[1],wrist[0],wrist[1]);sl.addColorStop(0,'#24133b');sl.addColorStop(1,'#33204f');
 c.fillStyle=sl;c.fill();c.strokeStyle='#7a52a8';c.lineWidth=1.4;c.stroke();
 hollowLine(c,'#c9a35a',1.4,[wrist[0]+ux*16,wrist[1]+uy*16],[wrist[0]-ux*16,wrist[1]-uy*16]);
 c.globalAlpha=fade*.6;hollowLine(c,'#0b0614',2,[shoulder[0],shoulder[1]+4],[(shoulder[0]+wrist[0])/2,(shoulder[1]+wrist[1])/2+6],[wrist[0],wrist[1]+2]);c.globalAlpha=fade;
 c.beginPath();c.moveTo(14,-130);c.quadraticCurveTo(30,-136,46,-128);c.quadraticCurveTo(40,-118,30,-116);c.quadraticCurveTo(18,-118,14,-130);c.fillStyle='#24133b';c.fill();
 hollowLine(c,'#7a52a8',1.4,[14,-130],[30,-122],[46,-128]);
 // The staff: it pivots in her grip, from resting upright to aimed at the frog.

 const top=[grip[0]+d[0]*112,grip[1]+d[1]*112],foot=[grip[0]-d[0]*120,grip[1]-d[1]*120];
 hollowLine(c,'#1c0f12',9,foot,top);hollowLine(c,'#5a3a2a',6,foot,top);hollowLine(c,'#8a6244',1.6,[foot[0]+1,foot[1]],[top[0]+1,top[1]]);
 for(let k=0;k<4;k++){const u=.25+k*.15,x=foot[0]+(top[0]-foot[0])*u,y=foot[1]+(top[1]-foot[1])*u;hollowOval(c,x,y,4,2,'#3a2418');}
 // Gnarled head: two curled prongs cradling a crystal orb.
 const orb=[top[0]+d[0]*16,top[1]+d[1]*16],px=-d[1],py=d[0];
 for(const sgn of [-1,1])hollowLine(c,'#2a1712',4,top,[top[0]+px*sgn*12+d[0]*8,top[1]+py*sgn*12+d[1]*8],[orb[0]+px*sgn*9+d[0]*10,orb[1]+py*sgn*9+d[1]*10]);
 hollowGlow(c,orb[0],orb[1],cast?70:44,'#b04bffdd');
 const gem=c.createRadialGradient(orb[0]-3,orb[1]-3,1,orb[0],orb[1],10);gem.addColorStop(0,'#fff4ff');gem.addColorStop(.5,'#c77dff');gem.addColorStop(1,'#5a1a9a');
 c.beginPath();c.arc(orb[0],orb[1],9,0,Math.PI*2);c.fillStyle=gem;c.fill();c.strokeStyle='#e8c8ff';c.lineWidth=1.2;c.stroke();
 c.save();c.translate(grip[0],grip[1]);c.rotate(-ang);
 c.beginPath();c.ellipse(0,0,8,10,0,0,Math.PI*2);c.fillStyle='#b9a8cc';c.fill();c.strokeStyle='#5c4a70';c.lineWidth=1.2;c.stroke();
 for(let k=0;k<3;k++)hollowLine(c,'#7d6a92',1.2,[-7,-6+k*5],[6,-5+k*5]);
 hollowOval(c,-6,2,3,5,'#a897bb','#5c4a70');
 c.restore();
 // The corrupting beam.
 if(cast){const tx=-255,ty=-45;hollowLine(c,'#7a1fd6',16,orb,[tx,ty]);hollowLine(c,'#c77dff',8,orb,[tx,ty]);hollowLine(c,'#fff2ff',3,orb,[tx,ty]);hollowGlow(c,tx,ty,90,'#df84ffcc');
  for(let k=0;k<8;k++){const u=((t*3+k*13)%40)/40;hollowGlow(c,orb[0]+(tx-orb[0])*u,orb[1]+(ty-orb[1])*u+6*Math.sin(k+t),10,'#f0c8ffaa');}}
 c.restore();
}
function paintHollowGround(c,g,front){
 const r=g.ruins,b=r.frog,f=g.frame,p=g.p,X=ruinsLocal,Y=FLOOR;
 c.save();
 if(front){
  for(const q of b.globs)if(Number.isFinite(q.x)){
   hollowGlow(c,X(q.x),Y-q.y,35,'#8cff00cd');hollowOval(c,X(q.x),Y-q.y,15,14,'#78c300','#eaff79');
   hollowOval(c,X(q.x)-5,Y-q.y-5,5,3,'#fffdd5');
  }
  for(const q of b.waves)for(let i=0;i<12;i++)hollowOval(c,X(q.x)-q.dir*i*4,Y-6-i*2,5,4+(i*17+f)%17,'#c6faffbb');
  if(b.until.arc>f+90)for(let i=0;i<20;i++)hollowLine(c,'#fff588',3,[360+22*i,Y-14],[370+22*i,Y-32*Math.sin(i+f)],[382+22*i,Y-14]);
  if(b.until.stun>f)for(let i=0;i<4;i++)text(c,'★',X(p.x)+35*Math.sin(f*.13+i*1.57),Y-p.y-163+9*Math.cos(f*.13+i*1.57),20,'#fff47e','center',true);
  if(p.frogPoison)for(let i=0;i<11;i++)hollowOval(c,X(p.x)+42*Math.sin(i*5+f*.04),Y-p.y-(i*53+f)%161,4,4,'#b1fd5245','#b6fa59');
  if(b.state==='clear')text(c,'EXIT  →',1040,392,22,'#ffeda0','center',true);
  c.restore();return;
 }
 for(const q of r.frozenWater){
  const x=X(q.left),w=q.right-q.left;
  c.save();c.globalAlpha=clamp((f-q.at+1)/12,0,1);
  hollowOval(c,x+w/2,Y-10,w/2,16,'#95eaffdb','#eaffff');
  for(let j=0;j<12;j++)hollowLine(c,q.until-f<90?'#21527e':'#d8ffff',2,[x+18+j*20,Y-19],[x+30+j*20,Y-11],[x+23+j*20,Y-3]);
  c.restore();
 }
 for(const q of r.platforms){
  const x=q.waterX,rune=q.kind==='rune',rise=q.back?clamp((f-q.back)/40,0,1):1;
  c.save();c.translate(x,Y-q.current+(q.underwater?Math.min(40,(f-q.back+(rune?600:120))*2):(1-rise)*30));
  if(q.underwater)c.globalAlpha=clamp(1-(f-q.back+(rune?600:120))/20,0,1);
  if(rune){
   const col=b.fast?'#eb8fff':'#69ffee';
   round(c,-39,0,78,37,9,'#25342e');round(c,-36,0,72,27,7,'#455244');
   for(let j=0;j<6;j++)hollowLine(c,'#293629',3,[-32+j*12,5],[-34+j*12,22+j%3*4]);
   hollowOval(c,0,1,40,10,'#647658','#aabc72');c.shadowColor=col;c.shadowBlur=8;
   hollowLine(c,col,2,[-19,0],[0,-6],[18,0],[0,7],[-19,0]);hollowLine(c,col,3,[0,9],[0,22],[7,17]);
   if(q.underwater||x===710&&b.state==='intro'&&b.age>233&&b.age<318)hollowLine(c,'#0c1719',5,[-9,-6],[7,5],[-3,15],[12,33]);
  }else{
   const tilt=Math.max(0,(q.stand||0)-60)/30;c.rotate(tilt*.25+.018*Math.sin(f*.07));
   const lily=art.marshProps?.lily?.image;
   if(lily)c.drawImage(lily,-55,-16,110,33);else hollowOval(c,0,0,55,9,'#6fa433','#d2f35a');
   if(tilt)for(let j=0;j<5;j++)hollowOval(c,20+j*5,-(f+j*9)%26,3,3,'#ccffff77','#aff');
  }
  c.restore();
 }
 for(const q of b.puddles){
  const x=X(q.x),y=Y-(q.surface==='marsh'?10:0);
  hollowOval(c,x,y,50,10+Math.sin(f*.1),'#80a708de','#d6ff35');
  for(let i=0;i<7;i++)hollowOval(c,x+36*Math.sin(i*13),y-(f+i*17)%17,3,4,'#d6ff39');
 }
 for(const h of b.herbs)if(h.ready<=f){
  const x=X(h.x);hollowGlow(c,x,449,33,'#ecff87ab');
  for(let i=-2;i<=2;i++)hollowOval(c,x+i*6,458+Math.abs(i)*4,5,12,'#95d047','#2a7027');
  text(c,'✚',x,442,20,'#fff3cf','center',true);
 }
 for(const x of r.bandageMoss)hollowOval(c,x,472,14,6,'#bddd95','#669e52');
 text(c,'◆',137,404,25,'#85faff','center',true);
 for(const q of b.flies){
  c.save();c.translate(X(q.x),Y-q.y);c.rotate(.21*Math.sin(f*.07));
  for(const d of [-1,1])for(const j of [-1,1]){c.save();c.rotate(j*d*(.44+.31*Math.sin(f*.65)));hollowOval(c,d*10,0,12,3,'#c8faffc9');c.restore()}
  hollowOval(c,0,0,3,12,'#ff9a27','#53352c');c.restore();
 }
 for(const q of b.pops)for(let j=0;j<8;j++){const t=f-q.at;hollowOval(c,X(q.x)+t*Math.sin(j*3),Y-q.y-t*(2+Math.cos(j*3)),q.steam?9:3,q.steam?8:2,q.steam?'#fffffe6a':'#ffd955');}
 if(b.state==='leap'){
  const x=X(b.target);hollowOval(c,x,Y-5,140,20,'#ff4f324d','#ffdc68');
  hollowLine(c,'#ffeab2',3,[x-12,417],[x,434],[x+12,417]);
 }
 c.restore();
}
// A fleshy tongue drawn live, so its width and sticky tip never stretch with its length.
function frogTongue(c,x0,y0,x1,y1,sag,z,f){
 const n=20,w0=24*z,w1=14*z,pts=[];
 for(let i=0;i<=n;i++){const t=i/n;pts.push([x0+(x1-x0)*t,y0+(y1-y0)*t+sag*4*t*(1-t)+3*z*Math.sin(t*9-f*.5)*t,w0+(w1-w0)*t]);}
 const side=k=>pts.map(([x,y,w],i)=>{const a=pts[Math.min(n,i+1)],b=pts[Math.max(0,i-1)],dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1;return [x-dy/l*w/2*k,y+dx/l*w/2*k]});
 const L=side(1),R=side(-1).reverse();
 c.save();c.beginPath();c.moveTo(...L[0]);for(const q of L)c.lineTo(...q);for(const q of R)c.lineTo(...q);c.closePath();
 const grad=c.createLinearGradient(x0,y0-w0,x0,y0+w0);grad.addColorStop(0,'#ff8fae');grad.addColorStop(.5,'#e2466f');grad.addColorStop(1,'#8e1f45');
 c.fillStyle=grad;c.fill();c.lineWidth=2;c.strokeStyle='#5c1230';c.stroke();
 c.lineWidth=1.6;c.strokeStyle='#a52a52';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 c.globalAlpha=.7;c.lineWidth=2.4;c.strokeStyle='#ffd3de';c.beginPath();L.slice(2,n-2).forEach(([x,y],i)=>i?c.lineTo(x,y+2*z):c.moveTo(x,y+2*z));c.stroke();c.globalAlpha=1;
 const [tx,ty]=pts[n],tip=c.createRadialGradient(tx-3*z,ty-4*z,1,tx,ty,w1*1.3);tip.addColorStop(0,'#ffc0cf');tip.addColorStop(.55,'#ec5a80');tip.addColorStop(1,'#8e1f45');
 c.beginPath();c.ellipse(tx,ty,w1*1.3,w1*1.1,0,0,Math.PI*2);c.fillStyle=tip;c.fill();c.lineWidth=2;c.strokeStyle='#5c1230';c.stroke();
 c.fillStyle='#fff3f6';c.globalAlpha=.85;c.beginPath();c.ellipse(tx-w1*.4,ty-w1*.45,w1*.35,w1*.2,-.5,0,Math.PI*2);c.fill();
 c.globalAlpha=.6;c.fillStyle='#ffd0dc';for(let i=0;i<3;i++){const d=(f*1.3+i*9)%18;c.beginPath();c.ellipse(tx+(i-1)*5*z,ty+w1+d*z,2*z,3*z,0,0,Math.PI*2);c.fill();}
 c.restore();
}
// Recolour only the gold markings. Cache a single cel, never duplicate the atlas.
let frogTone;
function paintFranticFrog(c,g){
 const b=g.ruins.frog,e=b.e,s=b.state,t=b.age,f=g.frame;
 if(s==='clear'||s==='intro'&&t<97)return;
 let x=ruinsLocal(e.x),y=FLOOR-e.y,z=.82,dir=e.face,key=s,progress=t/b.duration;
 if(s==='intro'){
  const a=clamp((t-97)/43,0,1),u=clamp((t-180)/90,0,1),v=clamp((t-295)/54,0,1);
  x=846-136*a+220*v;y-=35*(1-v)+58*Math.sin(a*Math.PI)+95*Math.sin(v*Math.PI);
  z*=.115+.885*u;key=t<140||v>0&&v<1?'hop':u<1?'change':'idle';progress=key==='hop'?(v||a):u;
 }
 if(s==='defeat'){
  const u=clamp((t-16)/65,0,1),a=clamp((t-98)/46,0,1);
  z*=1-.89*u;dir=Math.sign(580-x)||1;x+=(580-x)*a;y-=64*Math.sin(Math.PI*a);
  progress=Math.min(1,t/32);if(t>91){key='hop';progress=a;}
 }
 if(s==='leap'){key=t<b.tell?'crouch':'airborne';progress=t<b.tell?t/b.tell:(t-b.tell)/(b.duration-b.tell);}
 if(s==='recover'||s==='gap')key=b.pose;
 if(s==='slide'){key=t<b.tell?'drop':'slide';progress=t/b.tell;}
 if(s==='lurk'){key='sink';y+=Math.min(214,t*14);}
 if(s==='croak')key='inflate';
 if(s==='reel'||s==='held'||s==='escape'){
  if(b.paired())key=s+'-'+g.currentGem();else key='lash';
 }
 if(s==='idle')key=b.trapped?'frozen':b.until.flash>f?'hit':'idle';
 const loop=['idle','slide','frozen','stunned'].includes(key);
 const count=['change','defeat'].includes(key)?16:key==='inflate'?14:12;
 const i=loop?Math.floor(f/4)%12:Math.min(count-1,Math.floor(progress*count));
 const ready=frogReady(key),im=frogSheet(ready?key:'idle'),frame=ready?i:0;
 if(e.y<=0)y+=5*z/.82;
 c.save();hollowOval(c,x,FLOOR-2,196*z,17*z,'#00110e99');hollowOval(c,x+dir*10*z,FLOOR-1,150*z,8*z,'#00080799');
 if(s==='lurk'){
  c.beginPath();c.rect(0,0,W,FLOOR-13);c.clip();
  for(let j=0;j<15;j++)hollowOval(c,x+46*Math.sin(j*2),FLOOR-16-(j*23+f)%39,5,5,'#d1fffa66','#daffef');
 }
 if(s==='spit'||s==='croak'||s==='lash'&&t<b.tell){
  hollowGlow(c,x+dir*90,y-88,52,'#d9ff58ac');
  if(s==='spit')for(let i=0;i<4;i++)hollowOval(c,x+dir*(133-i*7),y-106+(f*2+13*i)%40,3,6,'#a8fa21');
 }
 if(b.mist){const back=clamp((f-(b.until.fire??-1e9))/90,0,1);c.save();c.globalAlpha=back;hollowGlow(c,x,y-77,215,'#a4ed13b5');c.restore();}
 if(b.burnAt>f-36)for(let j=0;j<14;j++){const a=(f-b.burnAt)/36;hollowGlow(c,x+170*a*Math.sin(j*2.4),y-77-120*a*Math.cos(j*2.4),40*(1-a)+8,'#ff9a3cc0');}
 // The tongue is drawn before the body, so its root disappears inside the mouth.
 if(s==='lash'&&t>=b.tell||s==='reel'||s==='snack'&&b.fly||s==='held'&&!b.paired()){
  const u=x+dir*118*z/.82,v=y-121*z/.82;
  const tx=s==='snack'?ruinsLocal(b.fly.x):s==='lash'?x+dir*Math.min(420,165+(t-b.tell)*42):ruinsLocal(g.p.x);
  const ty=s==='snack'?FLOOR-b.fly.y:s==='lash'?FLOOR-Math.min(136,g.p.y+80):FLOOR-g.p.y-80;
  frogTongue(c,u,v,tx,ty,s==='lash'?18:8,z,f);
 }
 if(s==='slide'&&t>=b.tell){
  const wet=!!marshWaterAt(g,e.x)&&!b.ice(e.x),col=wet?'#d6fbffcc':'#8c7a52bb';
  for(let j=0;j<14;j++){const a=((f*2+j*17)%24)/24;hollowOval(c,x+dir*(150+60*a)*z,y-6-60*z*Math.sin(Math.PI*a)*(.5+j%3*.25),(4+j%3)*z,(3+j%2)*z,col);}
  for(let j=0;j<6;j++)hollowOval(c,x-dir*(120+j*34)*z,FLOOR-3,(30-j*4)*z,(5-j*.6)*z,wet?'#cffaff55':'#6b5a3a55');
 }
 if(z>.19&&s!=='lurk')for(let j=0;j<16;j++){
  const a=(f*1.6+j*21)%93;
  hollowGlow(c,x+z*(139*Math.sin(j*3.5)+26*Math.sin(a*.046)),y-z*(192+a),24,s==='defeat'?'#c784ffa0':'#bcff425e');
 }
 if(im?.naturalWidth){
  c.save();c.translate(x,y);c.scale(dir*z,z);
  if(b.until.flash>f)c.filter='brightness(1.65)';else if(b.trapped)c.filter='saturate(.45) brightness(1.15)';
  const sx=frame%6*680,sy=Math.floor(frame/6)*330;
  if(b.fast&&s!=='defeat'){
   if(!frogTone){const el=document.createElement('canvas');el.width=680;el.height=330;frogTone=el.getContext('2d',{willReadFrequently:true});}
   const a=frogTone;
   if(a.last!==key+i||s==='change'){
    a.clearRect(0,0,680,330);a.drawImage(im,sx,sy,680,330,0,0,680,330);
    const pix=a.getImageData(0,0,680,330),d=pix.data;
    for(let j=0;j<d.length;j+=4)if(d[j]>155&&d[j+1]>100&&d[j+2]<95&&d[j]>=d[j+1]&&j%2720<1992)d[j+1]*=1-.58*(s==='change'?progress:1);
    a.putImageData(pix,0,0);a.last=key+i;
   }
   c.drawImage(a.canvas,-270,-319);
  }else c.drawImage(im,sx,sy,680,330,-270,-319,680,330);
  c.restore();
 }
 if(s==='stunned')for(let i=0;i<4;i++)text(c,'★',x+dir*83+48*Math.cos(i*1.57+f*.12),y-194+8*Math.sin(i*1.57+f*.12),19,'#ffe154','center',true);
 if(b.trapped){
  // Frozen in: a block of marsh ice around its legs and belly, with frost and sparkles.
  c.save();const w=170*z,h=78*z,ice=c.createLinearGradient(0,y-h,0,y);ice.addColorStop(0,'#e9fdffcc');ice.addColorStop(1,'#7fd3ffd9');
  c.beginPath();c.moveTo(x-w,y+4);for(let j=0;j<=10;j++){const u=x-w+j*w/5;c.lineTo(u,y-h*(.55+.45*Math.abs(Math.sin(j*1.9))));}c.lineTo(x+w,y+4);c.closePath();
  c.fillStyle=ice;c.fill();c.lineWidth=2;c.strokeStyle='#ffffff';c.stroke();
  c.globalAlpha=.8;c.strokeStyle='#ffffff';c.lineWidth=1.5;for(let j=0;j<6;j++){const u=x-w*.8+j*w*.32;hollowLine(c,'#ffffffaa',1.5,[u,y-h*.7],[u+12*z,y-h*.35],[u+4*z,y-6]);}
  for(let j=0;j<8;j++){const a=(f*.05+j)%1;text(c,'✦',x-w+((j*97)%(2*w)),y-h*(.3+.7*a),12,'#ffffff','center',true);}
  c.restore();
 }
 if((s==='recover'||s==='gap')&&b.pose==='croak')for(let j=0;j<3;j++){
  const a=Math.max(1,t*24-j*52);if(a<375)hollowOval(c,x,y-107,a,a*.68,'#f0ffba09','#eeff9f');
 }
 c.restore();
}
function hollowHUD(c,g){
 const b=g.ruins.frog,s=b.state,p=g.p;
 c.save();round(c,335,17,762,74,9,'#0f2024eb');
 text(c,'MIRKMIRE MARSH    /    08     •     TOXIC HOLLOW',356,39,12,'#a7e5cb','left',true);
 text(c,s==='clear'?'Hollow restored':'Frantic Frog — The Toxic Maw',356,66,20,'#ffedc2','left',true);
 bar(c,684,53,387,b.e.hp/b.e.max,b.fast?'#ff803c':'#c1d948');c.fillStyle='#fff';c.fillRect(780,48,2,20);
 text(c,b.fast?'FRANTIC':s==='clear'?'CLEARED':Math.ceil(b.e.hp)+' / 2400',1070,40,13,b.fast?'#ffb267':'#edf7df','right',true);
 if(p.frogPoison)text(c,'☠  POISONED',230,118,13,'#c4ff71','center',true);
 const title=s==='intro'&&b.age>=360;
 const hint=title?'Frantic Frog — The Toxic Maw':s==='intro'?'Press any button to skip':s==='clear'?'Toxic Hollow cleared   •   Exit east':s==='held'?'Mash attack or jump to escape':b.until.stun>g.frame?'Stunned':b.trapped?'Legs frozen':({change:'Frantic!',lash:'Tongue Lash',leap:'Crushing Leap',slide:'Belly Slide',spit:'Glob Spit',lurk:'Lurk',croak:'Screeching Croak',snack:'Fly Snack',defeat:'The spell is broken'})[s];
 if(g.ruins.respawn){c.fillStyle='#0c1023aa';c.fillRect(0,0,W,H);text(c,'Returning to Toxic Hollow',560,322,26,'#ffedc7','center',true);}
 else if(hint){round(c,285,title?186:553,550,title?65:41,10,'#0d2025e6');text(c,hint,560,title?228:580,title?30:19,'#fff1c5','center',true);}
 c.restore();
}
