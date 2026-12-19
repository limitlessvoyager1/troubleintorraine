// Texture-articulated mechanical cel drawings from the approved A-Type-900 model.
// Original model faces left. Every exported drawing faces right, at one scale.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist/assets'),DEST=path.join(ROOT,'a-type-900');
const W=640,H=500,CX=320,BASE=481,S=.605,PI=Math.PI,rad=a=>a*PI/180;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
const move=(name,frames=12,other={})=>({file:name+'.png',frames,cols:6,...other});
const moves={idle:move('idle',12,{loop:true}),walk:move('walk',12,{loop:true}),
 dash:move('dash',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5,shifts:true}),
 thrust:move('thrust',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5,shifts:true}),
 spin:move('spin',18,{tell:[0,4],active:[5,12],recover:[13,17],hit:5,shifts:true}),
 spray:move('spray',18,{tell:[0,4],active:[5,12],recover:[13,17],hit:5}),
 shotgun:move('shotgun',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5}),
 fireball:move('fireball',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5}),
 icebeam:move('icebeam',18,{tell:[0,5],active:[6,12],recover:[13,17],hit:6}),
 taser:move('taser',18,{tell:[0,5],active:[6,12],recover:[13,17],hit:6}),
 magnet:move('magnet',12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5}),
 punch:move('punch',24,{tell:[0,5],active:[6,17],recover:[18,23],hit:17,shifts:true}),
 hurt:move('hurt',6,{short:true}),stagger:move('stagger'),down:move('down',12,{shifts:true}),getup:move('getup',12,{shifts:true}),
 frozen:move('frozen'),adapt:move('adapt'),defeat:move('defeat',12,{shifts:true})};
const A={
 body:[[176,140],[174,65],[274,4],[370,0],[536,0],[629,14],[634,82],[575,105],[528,116],[504,138],[475,175],[448,216],[411,251],[397,296],[348,296],[320,247],[298,227],[279,202],[272,170],[248,160],[239,132],[210,136]],
 bu:[[226,116],[274,121],[267,177],[235,209],[193,238],[154,218],[169,187],[191,161]],
 bl:[[195,171],[247,197],[248,235],[211,263],[177,282],[156,298],[3,413],[0,405],[108,265],[134,220],[152,188]],
 gu:[[494,78],[558,74],[591,123],[590,159],[556,191],[521,163],[506,135]],
 gl:[[552,132],[612,116],[651,133],[665,160],[681,215],[679,270],[655,291],[613,294],[571,260],[534,202],[534,166]],
 lt:[[319,214],[361,241],[352,278],[321,311],[280,332],[236,312],[216,279],[243,250],[276,231]],
 ls:[[280,284],[337,301],[325,340],[293,370],[277,399],[239,419],[204,398],[212,365],[228,339],[240,311]],
 lf:[[211,372],[276,375],[295,402],[354,422],[355,448],[143,449],[142,430],[165,410],[190,387]],
 rt:[[412,204],[462,207],[493,238],[518,279],[518,319],[485,354],[456,331],[430,293],[401,253]],
 rs:[[475,288],[535,282],[551,318],[576,354],[594,393],[575,422],[514,414],[492,387],[474,353],[456,322]],
 rf:[[525,369],[577,366],[607,391],[626,415],[632,448],[458,449],[461,427],[485,406],[498,385]]
};
const V={hipL:[324,243],kneeL:[268,309],ankleL:[231,396],hipR:[433,240],kneeR:[491,316],ankleR:[551,394],shoulderL:[238,138],elbowL:[193,211],shoulderR:[531,111],elbowR:[557,166],core:[354,154],pelvis:[380,253]};
const point=(x,y)=>({x,y}),P=a=>point(...a),rot=(p,a)=>point(p.x*Math.cos(rad(a))-p.y*Math.sin(rad(a)),p.x*Math.sin(rad(a))+p.y*Math.cos(rad(a))),add=(a,b)=>point(a.x+b.x,a.y+b.y),sub=(a,b)=>point(a.x-b.x,a.y-b.y);
const at=(p,pivot,ang,dst)=>add(dst,rot(sub(p,pivot),ang));
function clip(c,poly){c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip()}
function segment(c,img,poly,source,dst,angle,scale=1,flip=1){c.save();c.translate(dst.x,dst.y);c.rotate(rad(angle));c.scale(scale*flip,scale);c.translate(-source.x,-source.y);clip(c,poly);c.drawImage(img,0,0);c.restore()}
function joint(c,pos,r){c.save();c.translate(pos.x,pos.y);let g=c.createRadialGradient(-r*.25,-r*.3,1,0,0,r);g.addColorStop(0,'#65656a');g.addColorStop(.5,'#393739');g.addColorStop(1,'#15151a');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill();c.restore()}
function pose(name,i,m){
 const p=i/m.frames*2*PI,t=i/(m.frames-1),s=Math.sin(p),co=Math.cos(p);
 const v={lean:1.2*s,bob:2*co,dx:0,L:2*s,LK:-3*s,LF:0,R:-2*s,RK:3*s,RF:0,blade:2.1*s,bladeEl:2*co,gun:-2.4*s,gunEl:2*co,aim:0,fire:0,core:0,fall:0};
 if(name==='walk')Object.assign(v,{lean:3+1.5*s,bob:1.5*co,gait:s,step:co,blade:-9*s,bladeEl:4*co,gun:8*s,gunEl:4*co});
 if(m.tell){
  const inTell=i<=m.tell[1],active=i>=m.active[0]&&i<=m.active[1];
  const q=inTell?ease(i/m.tell[1]):active?1:1-ease((i-m.recover[0]+1)/(m.recover[1]-m.recover[0]+1));
  const beat=active?(i-m.active[0])/Math.max(1,m.active[1]-m.active[0]):0;
  const strike=active?Math.sin((.2+beat*.75)*PI):0;
  if(name==='dash')Object.assign(v,{lean:(inTell?-13:18)*q,bob:18*q,L:inTell?-15*q:22*q,R:inTell?14*q:-24*q,LK:-12*q,RK:15*q,blade:(inTell?-35:18+5*strike)*q,bladeEl:(inTell?-48:3)*q,gun:20*q,gunEl:-15*q,dx:(inTell?15:-20)*q});
  if(name==='thrust')Object.assign(v,{lean:(inTell?-10:22)*q,bob:24*q,L:20*q,R:-16*q,LK:-16*q,RK:16*q,blade:(inTell?10:14)*q,bladeEl:(inTell?-65:2+3*strike)*q,gun:-8*q,dx:(inTell?18:-17)*q});
  if(name==='spin')Object.assign(v,{lean:(inTell?-16:14*Math.sin(beat*4*PI))*q,bob:15*q,L:18*q*(active?Math.sin(beat*4*PI):1),R:-18*q*(active?Math.sin(beat*4*PI):1),LK:-10*q,RK:10*q,blade:(inTell?-60:47+55*Math.sin(beat*4*PI))*q,bladeEl:17*q,gun:(inTell?15:-38*Math.sin(beat*4*PI))*q,gunEl:-10*q,dx:12*Math.sin(beat*4*PI)*q});
  if(name==='spray'||name==='shotgun')Object.assign(v,{lean:-8*q+(active?5*Math.sin(beat*5*PI):0),bob:18*q,L:12*q,R:-12*q,LK:-9*q,RK:10*q,blade:-32*q,bladeEl:-16*q,gun:18*q,aim:q,fire:active?(name==='shotgun'?1-beat:Math.abs(Math.cos(beat*5*PI))):0});
  if(name==='fireball')Object.assign(v,{lean:-9*q+strike*14,bob:9*q,L:7*q,R:-12*q,blade:-24*q,bladeEl:-20*q,gun:-14*q,gunEl:-17*q,core:q});
  if(name==='icebeam')Object.assign(v,{lean:-12*q,bob:14*q,L:15*q,R:-22*q,LK:-9*q,RK:12*q,blade:-32*q,bladeEl:-21*q,gun:-32*q,gunEl:12*q,core:q});
  if(name==='taser')Object.assign(v,{lean:-4*q,bob:22*q,L:15*q,R:-12*q,LK:-14*q,RK:12*q,blade:-16*q,bladeEl:-25*q,gun:9*q,gunEl:16*q,core:q});
  if(name==='magnet')Object.assign(v,{lean:-14*q,bob:7*q,L:10*q,R:-10*q,blade:12*q,bladeEl:-50*q,gun:-30*q,gunEl:24*q,core:q});
  if(name==='punch'){
   const air=active?Math.sin(beat*PI):0,impact=active&&i===m.active[1];
   Object.assign(v,{lean:(inTell?-11:impact?35:12)*q,bob:(inTell?38:impact?56:14)*q,L:25*q+air*33,R:-20*q-air*22,LK:-24*q-25*air,RK:20*q+36*air,blade:(inTell?-33:34+air*82)*q,bladeEl:-24*q,gun:(inTell?-18:impact?46:-25-40*air)*q,gunEl:(impact?28:-18)*q,core:q});
  }
 }
 if(m.tell){const u=Math.sin(i*1.33);v.blade+=3*u;v.gun+=4*Math.sin(i*.88);v.gunEl+=3*Math.cos(i*1.07);v.L+=2*u;v.R-=2*u;if(i===m.frames-1)Object.assign(v,{lean:0,bob:0,L:0,R:0,LK:0,RK:0,blade:0,bladeEl:2,gun:0,gunEl:2,aim:0,dx:0});}
 if(name==='hurt'||name==='stagger'){
  const a=(1-t)*Math.cos(i*1.27);
  Object.assign(v,{lean:18*a,bob:15*Math.abs(a),blade:-18*a,bladeEl:19*a,gun:18*a,gunEl:-17*a,L:-10*a,R:10*a});
 }
 if(name==='adapt')Object.assign(v,{lean:-6*Math.sin(PI*t),bob:12*Math.sin(PI*t),gun:-15*Math.sin(PI*t),blade:-14*Math.sin(PI*t),bladeEl:-22*Math.sin(PI*t),L:9*Math.sin(PI*t),R:-9*Math.sin(PI*t),core:Math.sin(PI*t)});
 if(name==='frozen')Object.assign(v,{lean:lerp(3,-7,ease(t)),bob:lerp(0,13,t),blade:lerp(3,-19,t),gun:lerp(-2,13,t),bladeEl:lerp(0,-8,t),L:lerp(0,8,t),R:lerp(0,-8,t)});
 if(['down','getup','defeat'].includes(name)){
  const d=name==='getup'?1-ease(t):ease(t);
  Object.assign(v,{lean:3*d,bob:35*d,L:-34*d,R:33*d,LK:5*d,RK:-5*d,blade:-35*d,bladeEl:-8*d,gun:35*d,gunEl:13*d,fall:(name==='defeat'?92:87)*d,dx:12*d});
 }
 return v;
}
function bbox(canvas){const {width:w,height:h}=canvas,c=canvas.getContext('2d'),d=c.getImageData(0,0,w,h).data;let lo=w,hi=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){lo=Math.min(lo,x);hi=Math.max(hi,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return [lo,y0,hi+1,y1+1]}
function frame(img,gun,name,i,m){
 const v=pose(name,i,m),raw=createCanvas(1100,850),c=raw.getContext('2d');
 // Keep a stable art pivot at the original cropped stance and pelvis.
 c.translate(550,485);c.scale(-S,S);c.rotate(rad(v.fall));c.translate(-381,-449);
 const pelvic=add(P(V.pelvis),point(v.dx,v.bob));
 const root=p=>add(p,point(v.dx,v.bob)),torso=p=>at(p,P(V.pelvis),v.lean,pelvic);
 function leg(which,upper,lower,foot,hip,knee,ankle,a,b){
  const h=root(P(hip));let k,z;
  if(v.gait!==undefined){
   const sign=which==='l'?1:-1,ph=v.gait*sign,fl=v.step*sign;
   z=point(hip[0]+ph*90,ankle[1]-Math.max(0,fl)*27);
   const h0=P(hip),k0=P(knee),z0=P(ankle),l1=Math.hypot(k0.x-h0.x,k0.y-h0.y),l2=Math.hypot(z0.x-k0.x,z0.y-k0.y);
   const dist=Math.min(l1+l2-.5,Math.hypot(z.x-h.x,z.y-h.y));
   const theta=Math.atan2(z.y-h.y,z.x-h.x)+sign*Math.acos(clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1));
   k=point(h.x+l1*Math.cos(theta),h.y+l1*Math.sin(theta));
   a=(theta-Math.atan2(k0.y-h0.y,k0.x-h0.x))*180/PI;
   b=(Math.atan2(z.y-k.y,z.x-k.x)-Math.atan2(z0.y-k0.y,z0.x-k0.x))*180/PI-a;
  }else{k=at(P(knee),P(hip),a,h);z=at(P(ankle),P(knee),a+b,k);}
  joint(c,h,34);segment(c,img,A[upper],P(hip),h,a);joint(c,k,27);segment(c,img,A[lower],P(knee),k,a+b);joint(c,z,19);segment(c,img,A[foot],P(ankle),z,0);
 }
 leg('r','rt','rs','rf',V.hipR,V.kneeR,V.ankleR,v.R,v.RK);leg('l','lt','ls','lf',V.hipL,V.kneeL,V.ankleL,v.L,v.LK);
 const bladeShoulder=torso(P(V.shoulderL)),gunShoulder=torso(P(V.shoulderR));
 function arm(up,low,sp,ep,shoulder,a,b){const elbow=at(P(ep),P(sp),a,shoulder);joint(c,shoulder,27);segment(c,img,A[up],P(sp),shoulder,a);joint(c,elbow,23);segment(c,img,A[low],P(ep),elbow,a+b);}
 // Blade arm folds behind the breastplate on gun attacks, retaining its real texture.
 arm('bu','bl',V.shoulderL,V.elbowL,bladeShoulder,v.lean+v.blade,v.bladeEl);
 if(v.aim<.45)arm('gu','gl',V.shoulderR,V.elbowR,gunShoulder,v.lean+v.gun+v.aim*72,v.gunEl+v.aim*47);
 segment(c,img,A.body,P(V.pelvis),pelvic,v.lean);
 if(v.aim>=.45){
  // The approved forward-facing rotary cannon is re-registered at its shoulder;
  // the recoil carriage actually retracts along the bore, not a whole-body jitter.
  const shoulder=torso(point(246+(1-v.aim)*350,143+(1-v.aim)*20));
  const angle=lerp(-38,4,v.aim)+v.fire*6,retract=v.fire*12;
  const gunPoly=[[0,68],[68,60],[170,63],[215,66],[234,76],[231,122],[196,139],[141,150],[65,149],[0,133]];
  joint(c,shoulder,28);segment(c,gun,gunPoly,point(210,98),add(shoulder,point(retract,0)),angle,1.20);
 }
 c.resetTransform();const bounds=bbox(raw);const dx=CX-550,dy=BASE-bounds[3];
 const out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 // Runtime reactor overlay uses the actual transformed reactor center on every cel.
 const core=torso(P(V.core)),delta=rot(sub(core,point(381,449)),v.fall);
 const anchor=[Math.round(550-S*delta.x+dx),Math.round(485+S*delta.y+dy),Math.round(34*S)];
 if(name==='defeat'){d.save();d.globalAlpha=ease(i/(m.frames-1));d.fillStyle='#262b2e';d.beginPath();d.ellipse(anchor[0],anchor[1],anchor[2]*1.22,anchor[2]*1.22,0,0,2*PI);d.fill();d.restore();}
 const q=bbox(out);if(q[0]<4||q[1]<4||q[2]>W-4||q[3]>H-4)throw Error(`${name} ${i} edge ${q}, original ${bounds}`);
 return {out,anchor};
}
(async()=>{
 fs.mkdirSync(DEST,{recursive:true});const [img,gun]=await Promise.all(['assassin-idle.webp','assassin-gun.webp'].map(x=>loadImage(path.join(ROOT,x))));
 const only=process.argv.find(v=>v.startsWith('--only='))?.slice(7);const previous=only?JSON.parse(fs.readFileSync(path.join(DEST,'manifest.json'))).moves:null;
 for(const [name,m] of Object.entries(moves)){
  if(only&&name!==only){moves[name]=previous[name];continue;}
  const out=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=out.getContext('2d');m.reactor=[];
  for(let i=0;i<m.frames;i++){const f=frame(img,gun,name,i,m);c.drawImage(f.out,(i%6)*W,Math.floor(i/6)*H);m.reactor.push(f.anchor)}
  fs.writeFileSync(path.join(DEST,m.file),out.toBuffer('image/png'));console.log(name,m.frames);
 }
 fs.writeFileSync(path.join(DEST,'manifest.json'),JSON.stringify({creature:'a-type-900',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:272,scale:208/272,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
