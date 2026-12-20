// Offline right-facing drawings, articulated from the approved Oreman rock texture.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist/assets'),dest=path.join(root,'oreman');
const W=600,H=450,CX=300,BASE=434,S=.68,PI=Math.PI,T=2*PI,r=d=>d*PI/180;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t);return t*t*(3-2*t)};
const entry=(name,frames=12,m={})=>({file:name+'.png',frames,cols:6,...m});
const attack=(n,a,b,c,m={})=>entry(n,a+b+c,{tell:[0,a-1],active:[a,a+b-1],recover:[a+b,a+b+c-1],hit:a,shifts:true,...m});
const moves={
 idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),
 stomp:attack('stomp',6,12,6,{hit:17}),bash:attack('bash',6,6,6),
 ore:attack('ore',6,6,6),ram:attack('ram',6,12,6),
 'armor-break':entry('armor-break',12),kneel:entry('kneel',12,{loop:true}),rise:entry('rise',12),
 armor:entry('armor',6,{short:true}),hurt:entry('hurt',6,{short:true}),frozen:entry('frozen',12),lift:entry('lift',12,{loop:true}),defeat:entry('defeat',12,{shifts:true})
};
const P={
 torso:[[68,41],[83,23],[108,11],[135,1],[160,0],[194,1],[218,12],[234,21],[248,39],[261,64],[277,89],[274,110],[263,138],[263,165],[249,181],[232,204],[216,216],[194,222],[164,213],[149,206],[130,206],[106,195],[89,176],[83,154],[78,137],[70,106],[79,84],[76,67],[70,63]],
 farUpper:[[80,87],[104,91],[122,117],[131,141],[115,172],[91,189],[73,196],[51,181],[43,170],[54,155],[66,137],[72,110]],
 farFore:[[48,161],[66,162],[87,176],[84,196],[70,215],[55,237],[31,247],[12,235],[11,213],[19,193],[34,180]],
 farHand:[[12,204],[35,200],[54,211],[68,231],[66,252],[55,278],[38,290],[15,292],[4,277],[0,254],[0,233]],
 nearUpper:[[197,51],[214,28],[240,22],[260,28],[277,54],[296,61],[319,73],[335,92],[338,117],[325,137],[307,148],[283,148],[268,136],[243,126],[219,111],[199,90]],
 nearFore:[[306,124],[327,118],[344,121],[359,134],[370,151],[380,177],[389,198],[379,222],[365,238],[346,247],[323,239],[300,221],[289,196],[290,168]],
 nearHand:[[316,205],[339,202],[362,213],[382,226],[390,246],[389,268],[378,290],[358,307],[332,309],[307,298],[286,282],[277,264],[283,245],[297,226]],
 thighF:[[110,185],[134,188],[157,201],[172,220],[174,247],[161,270],[140,285],[113,286],[88,275],[73,253],[70,232],[80,212],[93,198]],
 shinF:[[88,252],[107,250],[132,261],[146,282],[152,303],[147,324],[139,343],[113,351],[90,339],[76,320],[75,294]],
 footF:[[80,322],[105,320],[129,328],[148,342],[167,357],[174,378],[162,384],[57,384],[45,377],[45,362],[57,345]],
 thighN:[[211,186],[236,189],[257,204],[275,228],[282,249],[277,269],[259,280],[235,281],[213,270],[203,253],[197,231],[199,207]],
 shinN:[[217,253],[240,247],[264,260],[280,278],[291,301],[295,322],[283,340],[262,346],[239,340],[219,323],[210,299],[209,277]],
 footN:[[242,317],[267,316],[290,325],[318,339],[341,357],[353,371],[351,384],[225,384],[222,370],[229,352],[235,337]]
};
const V={root:[192,199],head:[117,61],shoulderF:[97,129],elbowF:[53,182],wristF:[30,231],shoulderN:[266,94],elbowN:[331,165],wristN:[329,235],hipF:[139,199],kneeF:[109,254],ankleF:[109,332],hipN:[234,199],kneeN:[234,257],ankleN:[272,330]};
const pt=(x,y)=>({x,y}),p=a=>pt(...a),add=(a,b)=>pt(a.x+b.x,a.y+b.y),sub=(a,b)=>pt(a.x-b.x,a.y-b.y),rot=(a,d)=>pt(a.x*Math.cos(r(d))-a.y*Math.sin(r(d)),a.x*Math.sin(r(d))+a.y*Math.cos(r(d)));
const transform=(q,o,d,to)=>add(to,rot(sub(q,o),d));
function poly(c,a){c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function piece(c,im,points,o,d,a){c.save();c.translate(d.x,d.y);c.rotate(r(a));c.translate(-o.x,-o.y);poly(c,points);c.clip();c.drawImage(im,0,0);c.restore();}
function joint(c,q,rad){const g=c.createRadialGradient(q.x-4,q.y-4,2,q.x,q.y,rad);g.addColorStop(0,'#9a7654');g.addColorStop(.35,'#66503e');g.addColorStop(.78,'#3b302c');g.addColorStop(1,'#241c21');c.fillStyle=g;c.beginPath();c.ellipse(q.x,q.y,rad,rad*.87,0,0,T);c.fill();}
function pose(name,i,m){
 const t=i/(m.frames-1),ph=i/m.frames*T,si=Math.sin(ph),co=Math.cos(ph);
 const v={lean:1.6*si,bob:2.2*co,shift:0,fa:3.2*si,fe:2.8*co,fw:2.4*si,na:-3.1*si,ne:-2.6*co,nw:-2.5*si,footF:0,footN:0,legF:0,legN:0,near:0,flat:0,ore:0,dim:0};
 if(name==='walk'){Object.assign(v,{gait:ph,stride:79,bob:3*co,lean:3*si,fa:15*si,fe:6*co,na:-15*si,ne:-6*co,fw:5*co,nw:-5*co});return v;}
 if(m.tell){
  const tell=i<=m.tell[1],active=i>=m.active[0]&&i<=m.active[1],u=active?(i-m.active[0])/(m.active[1]-m.active[0]):tell?i/m.tell[1]:(i-m.recover[0]+1)/(m.recover[1]-m.recover[0]+1);
  const q=tell?sm(u):active?1:1-sm(u),arc=Math.sin(PI*u);
  if(name==='stomp'){
   if(tell||!active)Object.assign(v,{bob:29*q,lean:-7*q,fa:-13*q,fe:25*q,na:14*q,ne:-23*q,legF:-13*q,legN:15*q});
   if(active){
    const take=Math.sin(PI*u),impact=sm(clamp((u-.70)/.30)),crouch=1-take;
    Object.assign(v,{bob:27*crouch-6*take,lean:5*take-8*impact,fa:27*take-12*impact,fe:25*take+15*impact,na:-30*take+13*impact,ne:-25*take-12*impact,legF:-26*take,legN:26*take,footF:-53*take,footN:-46*take});
   }
  }else if(name==='bash'){
   if(tell)Object.assign(v,{lean:6*q,bob:-14*q,fa:108*q,fe:40*q,fw:8*q,na:-134*q,ne:-33*q,nw:-6*q,legF:-9*q,legN:9*q});
   else if(active){const a=1-.18*u;Object.assign(v,{lean:-16*a,bob:63*a,fa:-28*a,fe:-7*a,fw:7*a,na:28*a,ne:7*a,nw:-7*a,near:-22*a,legF:-26*a,legN:25*a});}
   else Object.assign(v,{lean:-16*q,bob:63*q,fa:-28*q,fe:-7*q,fw:7*q,na:28*q,ne:7*q,nw:-7*q,near:-22*q,legF:-26*q,legN:25*q});
  }else if(name==='ore'){
   if(tell)Object.assign(v,{lean:8*q,bob:-2*q,fa:77*q,fe:64*q,fw:16*q,na:-10*q,ne:13*q,ore:1,legF:-5*q,legN:6*q});
   else if(active){const a=1-.26*u;Object.assign(v,{lean:-16*a,bob:10*a,fa:47*a,fe:3*a,fw:-9*a,na:18*a,ne:-17*a,shift:-9*a,legF:-8*a,legN:10*a});}
   else Object.assign(v,{lean:-11*q,bob:8*q,fa:38*q,fe:2*q,fw:-6*q,na:18*q,ne:-14*q,shift:-5*q,legF:-7*q,legN:8*q});
  }else if(name==='ram'){
   if(tell||!active)Object.assign(v,{lean:-16*q,bob:30*q,fa:14*q,fe:37*q,na:30*q,ne:37*q,near:-37*q,legF:-12*q,legN:12*q});
   else{const ph=u*T*1.98;Object.assign(v,{lean:-20,bob:18+3*Math.cos(ph),fa:22+5*Math.sin(ph),fe:35,na:36-3*Math.sin(ph),ne:30,near:-40,gait:ph,stride:80,shift:-13});}
  }
  v.fa+=1.7*Math.sin(i*.97);v.na+=1.8*Math.cos(i*.87);v.fe+=1.4*Math.sin(i*1.27);v.ne+=1.4*Math.cos(i*1.38);
  return v;
 }
 if(['armor-break','kneel','rise','defeat'].includes(name)){
  const q=name==='armor-break'?sm(t):name==='rise'?1-sm(t):name==='defeat'?sm(t):1;
  const wobble=name==='kneel'?Math.sin(ph)*3:0;
  Object.assign(v,{lean:-13*q,bob:68*q+wobble,fa:-22*q+3*si,fe:17*q+3*co,na:18*q-3*si,ne:-7*q-3*co,fw:-4*q,nw:7*q,kneel:q,near:-12*q,legF:-13*q,legN:18*q,flat:name==='defeat'?.28*q:0,dim:name==='defeat'?q*.38:0});
 }
 if(name==='armor'||name==='hurt'){const q=(1-t)*Math.cos(i*1.23),a=name==='armor'?6:14;Object.assign(v,{lean:a*q,bob:4*Math.abs(q),fa:13*q+3.8*Math.sin(i*1.54),fe:9*q+3*Math.cos(i*.93),na:-13*q+3.7*Math.cos(i*1.19),ne:-9*q+2.5*Math.sin(i*1.37),legF:5*q,legN:-5*q});}
 if(name==='hurt'){Object.assign(v,{kneel:1,bob:68+7*Math.abs(Math.sin(i)),lean:-13+8*(1-t)*Math.cos(i*1.4),fa:-22+6*Math.sin(i*1.7),fe:17+5*Math.cos(i),na:18-6*Math.sin(i*1.35),ne:-7-5*Math.cos(i*.91),near:-12});}
 if(name==='frozen'){const q=sm(t);Object.assign(v,{lean:5*q+1.7*si,bob:8*q,fa:-6*q+2*si,fe:9*q+2*co,na:7*q-2*si,ne:-8*q-2*co});}
 if(name==='lift'){Object.assign(v,{lean:8*si,bob:6*co,fa:10*si,fe:14*co,na:-10*si,ne:-14*co,footF:-21+6*si,footN:-27-6*si,legF:-16*co,legN:16*co});}
 return v;
}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return [x0,y0,x1+1,y1+1];}
function frame(img,ore,name,i,m){
 const v=pose(name,i,m),raw=createCanvas(1050,850),c=raw.getContext('2d'),OX=525,OY=480,depth=1-v.flat;
 c.translate(OX,OY);c.scale(-S,S*depth);c.translate(-195,-384);
 const root=add(p(V.root),pt(v.shift,v.bob)),body=q=>transform(q,p(V.root),v.lean,root);
 function leg(isNear,up,shin,foot,h0,k0,a0,moveX,moveY){
  const h=body(p(h0)),kOrig=p(k0),aOrig=p(a0),hOrig=p(h0);
  let z=add(aOrig,pt(moveX,moveY)),footAngle=0;
  if(v.gait!==undefined){
   const phase=v.gait+(isNear?PI:0),stride=v.stride??75;
   z=pt((isNear?228:162)+Math.sin(phase)*stride,331-Math.max(0,Math.cos(phase))*31);
   footAngle=-Math.max(0,Math.cos(phase))*11;
  }
  if(v.kneel!==undefined){
   const q=v.kneel,kt=isNear?pt(356,318):pt(104,320);
   z=pt(lerp(aOrig.x,kt.x,q),lerp(aOrig.y,kt.y,q));footAngle=isNear?-62*q:0;
  }
  const l1=Math.hypot(kOrig.x-hOrig.x,kOrig.y-hOrig.y),l2=Math.hypot(aOrig.x-kOrig.x,aOrig.y-kOrig.y);
  const dx=z.x-h.x,dy=z.y-h.y,dist=Math.min(l1+l2-.2,Math.max(2,Math.hypot(dx,dy))),theta=Math.atan2(dy,dx);
  z=pt(h.x+dist*Math.cos(theta),h.y+dist*Math.sin(theta));
  const a=theta+Math.acos(clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1));
  const k=pt(h.x+l1*Math.cos(a),h.y+l1*Math.sin(a)),rot1=(a-Math.atan2(kOrig.y-hOrig.y,kOrig.x-hOrig.x))*180/PI;
  const rot2=(Math.atan2(z.y-k.y,z.x-k.x)-Math.atan2(aOrig.y-kOrig.y,aOrig.x-kOrig.x))*180/PI;
  joint(c,h,24);piece(c,img,P[up],hOrig,h,rot1);joint(c,k,22);piece(c,img,P[shin],kOrig,k,rot2);joint(c,z,18);piece(c,img,P[foot],aOrig,z,footAngle);
 }
 leg(false,'thighF','shinF','footF',V.hipF,V.kneeF,V.ankleF,v.legF,v.footF);
 leg(true,'thighN','shinN','footN',V.hipN,V.kneeN,V.ankleN,v.legN,v.footN);
 let grip;
 function arm(near,up,fore,hand,sh,el,wr,a,b,d){
  const h=add(body(p(sh)),pt(near?v.near:0,0)),k=transform(p(el),p(sh),a,h),z=transform(p(wr),p(el),a+b,k);
  joint(c,h,25);piece(c,img,P[up],p(sh),h,a);joint(c,k,23);piece(c,img,P[fore],p(el),k,a+b);joint(c,z,20);piece(c,img,P[hand],p(wr),z,a+b+d);
  if(!near)grip=transform(pt(29,258),p(wr),a+b+d,z);
 }
 arm(false,'farUpper','farFore','farHand',V.shoulderF,V.elbowF,V.wristF,v.lean+v.fa,v.fe,v.fw);
 piece(c,img,P.torso,p(V.root),root,v.lean);
 arm(true,'nearUpper','nearFore','nearHand',V.shoulderN,V.elbowN,V.wristN,v.lean+v.na,v.ne,v.nw);
 // Stone held in the far fist during the tell, only; actual ore projectile is independent.
 if(v.ore&&grip){c.save();c.translate(grip.x,grip.y);c.rotate(r(v.lean+v.fa+v.fe+v.fw));c.drawImage(ore,-37,-28,74,58);c.restore();}
 c.resetTransform();const b=bounds(raw),dx=CX-OX,dy=BASE-b[3];
 const out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 if(v.dim){d.save();d.globalCompositeOperation='source-atop';d.fillStyle='rgba(31,23,29,'+v.dim+')';d.fillRect(0,0,W,H);d.restore();}
 const box=bounds(out);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(name+' '+i+' edge '+box+' raw '+b);
 const anchor=[Math.round(OX-S*(grip.x-195)+dx),Math.round(OY+S*depth*(grip.y-384)+dy)];
 return {out,box,grip:anchor};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});const img=await loadImage(path.join(root,'oreman-idle.webp')),ore=await loadImage(path.join(root,'oreman-ore.webp'));
 const mf=path.join(dest,'manifest.json'),part=path.join(dest,'.partial.json'),only=process.argv.find(x=>x.startsWith('--only='))?.slice(7).split(','),resume=process.argv.includes('--resume');
 const old=only?JSON.parse(fs.readFileSync(mf)).moves:resume&&fs.existsSync(part)?JSON.parse(fs.readFileSync(part)):{},done={...old};
 for(const [name,m] of Object.entries(moves)){
  if(only&&!only.includes(name)||resume&&old[name]){moves[name]=old[name];continue;}
  const cells=Array.from({length:m.frames},(_,i)=>frame(img,ore,name,i,m)),trim=Math.max(0,Math.floor((Math.min(...cells.map(a=>a.box[1]))-8)/8)*8),h=H-trim;
  m.cell=[W,h];m.centerX=CX;m.baseline=BASE-trim;m.grip=[];
  const sheet=createCanvas(W*6,h*Math.ceil(m.frames/6)),c=sheet.getContext('2d');
  for(let i=0;i<m.frames;i++){const a=cells[i];c.drawImage(a.out,0,trim,W,h,i%6*W,Math.floor(i/6)*h,W,h);m.grip.push([a.grip[0],a.grip[1]-trim]);}
  fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));done[name]=m;fs.writeFileSync(part,JSON.stringify(done));console.log(name,m.frames,m.cell);
 }
 fs.writeFileSync(mf,JSON.stringify({creature:'oreman',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:261,scale:199/(384*S),motionCheck:true,moves},null,2)+'\n');fs.rmSync(part,{force:true});
})().catch(e=>{console.error(e);process.exitCode=1;});
