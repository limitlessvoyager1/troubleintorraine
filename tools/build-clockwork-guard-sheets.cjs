// Articulated right-facing cells from the approved clockwork guard bronze textures.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),dest=path.join(dist,'assets/clockwork-guard');
const W=392,H=316,CX=196,BASE=300,S=.49,PI=Math.PI,T=2*PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t);return t*t*(3-2*t)},r=d=>d*PI/180;
const entry=(name,frames=12,m={})=>({file:name+'.png',frames,cols:6,...m});
const attack=(name,a,b,c,m={})=>entry(name,a+b+c,{tell:[0,a-1],active:[a,a+b-1],...(c?{recover:[a+b,a+b+c-1]}:{}),hit:a,shifts:true,...m});
const moves={idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),saw:attack('saw',6,6,6),
 laser:attack('laser',5,9,4), 'laser-high':attack('laser-high',5,9,4),
 punch:attack('punch',6,6,6),hop:attack('hop',6,12,0),
 hurt:entry('hurt',6,{short:true}),fall:entry('fall',12,{shifts:true}),down:entry('down',12,{loop:true,shifts:true}),rise:entry('rise',12,{shifts:true}),
 frozen:entry('frozen'),lift:entry('lift',12,{loop:true}),defeat:entry('defeat',12,{shifts:true})};
const P={
 head:[[89,0],[135,0],[164,18],[171,38],[161,72],[144,74],[117,69],[89,58],[92,43]],
 neck:[[101,54],[139,58],[151,91],[119,99],[99,83]],
 torso:[[104,66],[133,78],[151,75],[170,94],[176,125],[167,143],[161,172],[163,183],[135,202],[96,195],[83,165],[81,149],[92,129],[102,110],[106,81]],
 pelvis:[[89,172],[117,176],[143,174],[161,182],[166,218],[161,237],[137,254],[113,244],[95,230],[73,225],[72,204]],
 nearUpper:[[65,72],[87,71],[108,79],[111,97],[96,118],[78,124],[74,141],[65,163],[57,179],[42,184],[26,174],[29,157],[45,137],[43,122],[40,110],[43,89]],
 nearSaw:[[34,153],[54,154],[67,170],[71,201],[66,226],[69,245],[58,264],[45,280],[24,276],[9,261],[5,241],[11,224],[3,208],[11,193],[14,177],[24,167]],
 farUpper:[[147,85],[163,91],[174,109],[174,140],[167,168],[176,188],[157,196],[141,179],[144,153],[143,128]],
 farFore:[[158,169],[175,178],[184,202],[188,223],[191,231],[178,239],[166,228],[154,207],[147,187]],
 farFist:[[173,222],[188,223],[197,234],[201,247],[197,260],[188,270],[174,267],[164,257],[163,241]],
 nearThigh:[[84,188],[107,189],[122,212],[120,245],[112,267],[105,290],[94,315],[73,316],[67,302],[69,281],[71,257],[73,226],[68,216]],
 nearShin:[[71,288],[93,286],[105,301],[99,326],[87,344],[78,371],[73,401],[75,418],[58,428],[38,416],[38,396],[44,374],[45,352],[54,329],[61,315]],
 nearFoot:[[42,397],[67,397],[76,407],[76,426],[83,438],[87,452],[87,469],[26,469],[26,453],[31,438],[35,421],[35,409]],
 farThigh:[[121,207],[140,201],[156,208],[162,233],[167,266],[165,290],[158,317],[138,322],[126,310],[123,287],[121,267],[116,237]],
 farShin:[[135,286],[153,285],[167,298],[165,322],[157,350],[153,378],[160,404],[159,416],[138,425],[123,409],[121,390],[123,375],[118,350],[119,327],[124,311]],
 farFoot:[[127,394],[151,393],[165,406],[171,421],[187,432],[205,435],[215,445],[214,461],[122,463],[120,449],[125,432],[124,416]]
};
const V={root:[119,186],neck:[123,80],head:[123,57],eye:[152,42],nearShoulder:[73,104],nearElbow:[40,165],launcher:[30,242],farShoulder:[155,116],farElbow:[161,179],farWrist:[180,230],farHip:[138,221],farKnee:[148,307],farAnkle:[145,413],nearHip:[97,219],nearKnee:[84,307],nearAnkle:[57,417]};
const pt=(x,y)=>({x,y}),p=a=>pt(...a),add=(a,b)=>pt(a.x+b.x,a.y+b.y),sub=(a,b)=>pt(a.x-b.x,a.y-b.y),rot=(v,d)=>pt(v.x*Math.cos(r(d))-v.y*Math.sin(r(d)),v.x*Math.sin(r(d))+v.y*Math.cos(r(d))),tr=(q,o,a,h)=>add(h,rot(sub(q,o),a));
function poly(c,a){c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function piece(c,im,key,o,h,a){c.save();c.translate(h.x,h.y);c.rotate(r(a));c.translate(-o.x,-o.y);poly(c,P[key]);c.clip();c.drawImage(im,0,0);c.restore()}
function joint(c,q,rad){const g=c.createRadialGradient(q.x-rad*.3,q.y-rad*.3,0,q.x,q.y,rad);g.addColorStop(0,'#e1bc77');g.addColorStop(.2,'#9c7846');g.addColorStop(.7,'#54422f');g.addColorStop(.86,'#c09a58');g.addColorStop(1,'#302a26');c.fillStyle=g;c.beginPath();c.ellipse(q.x,q.y,rad,rad*.92,0,0,T);c.fill()}
function pose(name,i,m){
 const t=i/(m.frames-1),ph=i/m.frames*T,si=Math.sin(ph),co=Math.cos(ph);
 const v={lean:1.4*si,bob:2.2*co,shift:0,head:2.4*co,na:3.8*si,ne:3*co,fa:-4.5*si,fe:3.8*co,fw:1.5*si,footN:0,footF:0,legN:0,legF:0,roll:0,light:0,dim:0};
 if(name==='walk'){Object.assign(v,{gait:ph,lean:2.8+2*si,bob:3+3*co,head:-2*si,na:18*si,ne:7*co,fa:-20*si,fe:-7*co,fw:5*si});return v;}
 if(m.tell){
  const a=i<m.active[0],b=i<=m.active[1],u=a?i/m.tell[1]:b?(i-m.active[0])/(m.active[1]-m.active[0]):(i-m.recover[0]+1)/(m.recover[1]-m.recover[0]+1);
  const q=a?sm(u):b?1:1-sm(u);
  if(name==='saw'){
   const kick=!a&&b?[0,13,-8,10,-4,3][i-m.active[0]]:0;
   Object.assign(v,{lean:8*q,head:9*q+kick*.2,bob:42*q+kick*.4,na:-42*q+kick,ne:-7*q-kick*.6,fa:16*q,fe:-21*q,legN:-23*q,legF:38*q,light:.1*q});
  }else if(name==='laser'||name==='laser-high'){
   const high=name==='laser-high',firing=b&&[5,9,13].includes(i),recoil=b&&[6,10].includes(i)?1:0;
   Object.assign(v,{lean:-2*q-3*recoil,bob:3*q+3*recoil,head:(high?-23:9)*q-4*recoil,na:7*q,ne:-7*q,fa:-9*q,fe:-21*q,light:firing?1:a?q*.84:b?.36+.23*Math.sin(i*2):q*.35,legN:-5*q,legF:9*q});
  }else if(name==='punch'){
   if(a)Object.assign(v,{lean:-12*q,bob:10*q,shift:-13*q,head:4*q,fa:47*q,fe:-93*q,fw:16*q,na:13*q,ne:12*q,legN:-35*q,legF:28*q});
   else if(b){const e=1-.2*u;Object.assign(v,{lean:18*e,bob:12*e,shift:18*e,head:-9*e,fa:-95*e,fe:-11-15*u,fw:-10*e,na:17*e,ne:16*e,legN:-30*e,legF:56*e});}
   else Object.assign(v,{lean:12*q,bob:12*q,shift:9*q,head:-5*q,fa:-60*q,fe:-38*q,fw:-6*q,na:16*q,ne:7*q,legN:-30*q,legF:56*q});
  }else if(name==='hop'){
   const tuck=!a&&b?Math.sin(PI*u):0,launch=a?q:b?(u<.5?Math.max(0,1-tuck*1.5):Math.sin(PI*u)*.5):0;
   Object.assign(v,{lean:-9*launch-6*tuck,bob:36*launch-12*tuck,head:5*tuck,na:18*tuck+8*launch,ne:-18*tuck,fa:-25*tuck,fe:-32*tuck,legN:-30*launch-25*tuck,legF:25*launch+30*tuck,footN:-56*tuck,footF:-70*tuck});
  }
  // Mechanical recoil changes joint articulation on every cel, even at full charge.
  v.na+=2.4*Math.sin(i*1.06);v.fe+=2.9*Math.cos(i*1.2);v.ne+=2.1*Math.cos(i*.9);
  return v;
 }
 if(name==='hurt'){let q=(1-t)*Math.cos(i*1.23);Object.assign(v,{lean:-18*q,bob:4+10*Math.abs(q),head:12*q,na:16*q+4*si,ne:14*q,fa:-22*q,fe:-26*q+6*co,legN:-12*q,legF:16*q});}
 if(name==='fall'||name==='down'||name==='rise'||name==='defeat'){
  let q=name==='fall'?sm(t):name==='rise'?1-sm(t):name==='defeat'?sm(t):1;
  Object.assign(v,{roll:-90*q,bob:14*q,lean:5*q,head:9*q+3*si,na:-18*q+6*si,ne:-16*q+3*co,fa:13*q-6*si,fe:-35*q+5*co,fw:9*q,legN:-24*q+4*si,legF:12*q,footN:-14*q,footF:-10*q,dim:name==='defeat'?.50*q:0,light:name==='defeat'?.25*Math.abs(Math.cos(i*2))*(1-t):0});
  if(name==='rise'){v.roll=-88*Math.pow(q,1.7);v.bob=55*q;v.legN=-66*q;v.legF=49*q;v.na=52*Math.sin(PI*q);v.ne=-14*q;v.fa=-30*Math.sin(PI*q);v.fe=-38*q;}
 }
 if(name==='frozen')Object.assign(v,{head:-9*t+2*si,na:-13*t+3*si,ne:12*t+3*co,fa:9*t-3*si,fe:-12*t+4*co,lean:4*t,bob:3*t,dim:.11*t});
 if(name==='lift')Object.assign(v,{lean:7*si,head:-10+4*co,na:-13+12*si,ne:15+5*co,fa:17-13*si,fe:-25+7*co,footN:-22+8*si,footF:-24-8*si,legN:-18*co,legF:18*co});
 return v;
}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,u=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,u,r+1,b+1];}
function frame(im,name,i,m){
 const v=pose(name,i,m),raw=createCanvas(620,520),c=raw.getContext('2d'),OX=310,OY=320,ax=119,ay=248;
 c.translate(OX,OY);c.scale(S,S);c.rotate(r(v.roll));c.translate(-ax,-ay);
 const root=add(p(V.root),pt(v.shift,v.bob)),body=q=>tr(q,p(V.root),v.lean,root);
 function leg(near){
  const tag=near?'near':'far',hip=p(V[tag+'Hip']),knee=p(V[tag+'Knee']),ankle=p(V[tag+'Ankle']),h=body(hip);
  let f=add(ankle,pt(near?v.legN:v.legF,near?v.footN:v.footF)),tilt=0;
  if(v.gait!==undefined){const phase=v.gait+(near?0:PI),st=65;f=pt(106+Math.sin(phase)*st,414-Math.max(0,Math.cos(phase))*26);tilt=Math.max(0,Math.cos(phase))*-12;}
  const l1=Math.hypot(knee.x-hip.x,knee.y-hip.y),l2=Math.hypot(ankle.x-knee.x,ankle.y-knee.y),dx=f.x-h.x,dy=f.y-h.y,dist=Math.min(l1+l2-.5,Math.max(2,Math.hypot(dx,dy))),theta=Math.atan2(dy,dx);
  f=pt(h.x+dist*Math.cos(theta),h.y+dist*Math.sin(theta));
  const a=theta-Math.acos(clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1));
  const k=pt(h.x+l1*Math.cos(a),h.y+l1*Math.sin(a)),rot1=(a-Math.atan2(knee.y-hip.y,knee.x-hip.x))*180/PI,rot2=(Math.atan2(f.y-k.y,f.x-k.x)-Math.atan2(ankle.y-knee.y,ankle.x-knee.x))*180/PI;
  joint(c,h,17);piece(c,im,tag+'Thigh',hip,h,rot1);joint(c,k,19);piece(c,im,tag+'Shin',knee,k,rot2);joint(c,f,14);piece(c,im,tag+'Foot',ankle,f,tilt);
 }
 const farSh=body(p(V.farShoulder)),farEl=tr(p(V.farElbow),p(V.farShoulder),v.lean+v.fa,farSh),farWr=tr(p(V.farWrist),p(V.farElbow),v.lean+v.fa+v.fe,farEl);
 joint(c,farSh,13);piece(c,im,'farUpper',p(V.farShoulder),farSh,v.lean+v.fa);joint(c,farEl,15);piece(c,im,'farFore',p(V.farElbow),farEl,v.lean+v.fa+v.fe);joint(c,farWr,12);piece(c,im,'farFist',p(V.farWrist),farWr,v.lean+v.fa+v.fe+v.fw);
 leg(false);leg(true);
 piece(c,im,'pelvis',p(V.root),root,v.lean);piece(c,im,'torso',p(V.root),root,v.lean);
 const neck=body(p(V.neck)),ha=v.lean+v.head,head=tr(p(V.head),p(V.neck),ha,neck);
 piece(c,im,'neck',p(V.neck),neck,v.lean);piece(c,im,'head',p(V.head),head,ha);
 const eye=tr(p(V.eye),p(V.head),ha,head);
 if(v.light>0){const g=c.createRadialGradient(eye.x,eye.y,0,eye.x,eye.y,10);g.addColorStop(0,'rgba(220,253,255,'+v.light+')');g.addColorStop(.52,'rgba(65,218,255,'+v.light*.82+')');g.addColorStop(1,'rgba(0,110,255,0)');c.fillStyle=g;c.beginPath();c.arc(eye.x,eye.y,10,0,T);c.fill();}
 const sh=body(p(V.nearShoulder)),el=tr(p(V.nearElbow),p(V.nearShoulder),v.lean+v.na,sh),sa=v.lean+v.na+v.ne;
 joint(c,sh,20);piece(c,im,'nearUpper',p(V.nearShoulder),sh,v.lean+v.na);joint(c,el,18);piece(c,im,'nearSaw',p(V.nearElbow),el,sa);
 const launcher=tr(p(V.launcher),p(V.nearElbow),sa,el);
 c.resetTransform();
 const b=bounds(raw),dx=CX-OX,dy=BASE-b[3],out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 if(v.dim){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(20,26,28,'+v.dim+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}
 const box=bounds(out);
 if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(name+' '+i+' edge '+box);
 function anchor(q){const v1=rot(sub(q,pt(ax,ay)),v.roll);return [Math.round(CX+S*v1.x),Math.round(OY+S*v1.y+dy)];}
 return {out,box,eye:anchor(eye),launcher:anchor(launcher)};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});const im=await loadImage(path.join(dist,'clockwork-guard-idle.webp'));
 for(const [name,m] of Object.entries(moves)){
  const cells=Array.from({length:m.frames},(_,i)=>frame(im,name,i,m)),sheet=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=sheet.getContext('2d');
  m.eye=[];m.launcher=[];
  cells.forEach((f,i)=>{c.drawImage(f.out,i%6*W,Math.floor(i/6)*H);m.eye.push(f.eye);m.launcher.push(f.launcher);});
  fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));console.log(name,m.frames,cells[0].box);
 }
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'clockwork-guard',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:229,scale:166/(464*S),motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
