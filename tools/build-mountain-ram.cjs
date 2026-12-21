// Articulated Mountain Ram. All joint coordinates are in original idle asset pixels.
// Charge 25/22/32 ticks, stomp 20/26/29, horn launcher 14/5/17, pin approach 26/10/37.
const fs=require('fs'),path=require('path'),{createCanvas,Path2D,loadImage}=require('@napi-rs/canvas');
const dir=path.join(__dirname,'../dist/assets/mountain-ram'),file=path.join(dir,'manifest.json');
const manifest=JSON.parse(fs.readFileSync(file)),S=1/(3*.8),W=352,H=260,X=176,Y=238;
const {sin,cos,PI,atan2,hypot}=Math,TAU=PI*2;
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,t)=>a+(b-a)*t;
const spec={
 idle:12,walk:12,charge:30,brake:12,stomp:24,launcher:18,approach:18,hurt:12,
 stagger:12,air:12,fall:12,down:12,rise:12,defeat:18
};
const phases={charge:[6,12],stomp:[6,12],launcher:[6,5],approach:[6,5]};
function cut(im,d){
 const cv=createCanvas(450,356),c=cv.getContext('2d');c.clip(new Path2D(d));c.drawImage(im,0,0);return cv
}
function parts(im){
 return {
  body:cut(im,'M10 49H202Q257 124 317 175Q320 212 274 233L215 226 190 239 121 226 82 211 17 209Z'),
  wool:cut(im,'M124 71Q199 10 234 37L231 48 237 42 235 60 243 56 242 72 249 68Q259 125 239 142L234 137 233 145 222 143 220 149Q131 145 124 71Z'),
  head:cut(im,'M261 0H450V178L375 172 331 159 290 161 260 131 249 68Z'),
  shoulder:cut(im,'M171 140L222 139 266 181 268 222 247 260 218 273 187 253 179 220Z'),
  rump:cut(im,'M11 99L97 98 124 166 111 224 71 252 33 246 29 193Z'),
  hind:cut(im,'M34 231L85 227 54 272 35 311 2 325 12 269Z'),
  backHoof:cut(im,'M9 299Q15 288 31 299L50 353H0V314Z'),
  fore:cut(im,'M206 237L252 237 237 277 246 323 207 324 210 289Z'),
  hoof:cut(im,'M215 305Q224 292 238 300L262 356H203Z')
 }
}
function pose(name,i,n){
 const t=i/(n-1),a=TAU*i/n,b=sin(a),pulse=sin(PI*t);
 let dx=0,dy=0,tilt=0,nod=0,bow=0,gait=0,stride=0,fold=0,lift=0,kick=0,paw=0;
 if(name==='idle'){dy=4*b;nod=.06*sin(a-.5);bow=.055*cos(a);paw=7*Math.max(0,sin(a))**3}
 if(name==='walk'){gait=a;stride=1;dy=5*cos(a*2);tilt=.025*sin(a*2);nod=.055*sin(a*2-.6)}
 if(['charge','approach','launcher','stomp'].includes(name)){
  const [tell,active]=phases[name],u=clamp((i-tell+1)/active),rec=smooth((i-tell-active+1)/(n-tell-active));
  const prep=smooth(i/(tell-1)),load=prep*(1-rec);
  dx=-20*load;dy=27*load;tilt=.14*load;bow=.99*load;nod=.56*load;
  if(i<tell){paw=sin(PI*i/(tell-1))*44;kick=-paw*.8}
  if(name==='stomp'){
   dy=60*load;tilt=-.08*load;bow=.38*load;nod=.22*load;
   if(i>=tell&&i<tell+active){
    const h=sin(PI*u);dy=20-32*h;tilt=-.38*sin(TAU*u);bow=.32-.44*h;nod=.16-.26*h;
    fold=h;lift=36*h;kick=34*sin(TAU*u);
   }else if(i>=tell+active){dy=76*load;tilt=.19*load;bow=.68*load;nod=.37*load;dx=18*load}
  }else if(name==='launcher'&&i>=tell){
   const heave=(.53+.47*sin(PI*u))*(1-rec);
   dx=17*(1-rec);dy=-12*heave;tilt=-.62*heave;bow=-.17*heave;nod=-.55*heave;
   fold=.75*heave;kick=25*heave;
  }else if(i>=tell&&i<tell+active){
   gait=u*TAU;stride=name==='charge'?1.52:1.08;
   dy=20+13*sin(gait*2);dx=9;bow=1.02+.09*cos(gait);nod=.53+.07*sin(gait);
   tilt=.05+.08*cos(gait);
  }else if(i>=tell+active){dx=22*load;dy=40*load;kick=27*load}
 }
 if(name==='brake'){const z=1-smooth(t);dx=14*z+19*pulse;dy=25*z+41*pulse;tilt=.07+.14*pulse;bow=.94*z+.13*pulse;nod=.5*z;kick=40*pulse}
 if(name==='hurt'){const z=sin(PI*Math.sqrt(t));dx=-29*z;tilt=-.14*z;bow=-.26*z;nod=-.34*z;dy=16*z;paw=26*z}
 if(name==='stagger'){dx=-10+8*b;dy=28+10*cos(a);tilt=.11+.085*b;bow=.63+.15*sin(2*a);nod=.23+.17*cos(a)}
 if(name==='air'){tilt=-.32+.56*t;bow=.5*t;nod=-.18+.4*t;fold=.64+.28*b;lift=29;kick=50*cos(a)}
 if(['fall','down','rise','defeat'].includes(name)){
  const z=name==='down'?1:name==='rise'?1-smooth(t):smooth(t*1.45);
  const settle=name==='down'?8*b:sin(t*PI*3)*11*z*(1-t);
  dy=125*z+settle;dx=-24*z;tilt=.04*z+.04*sin(a)*z;bow=.42*z+settle*.009;
  nod=.38*z+.11*cos(a)*z;fold=z;kick=53*z+8*sin(a)*z;
  if(name==='defeat'){nod+=.24*t;bow+=.03*t;dx-=t*19}
 }
 return {dx,dy,tilt,nod,bow,gait,stride,fold,lift,kick,paw}
}
function draw(parts,name,i,n){
 const p=pose(name,i,n),cv=createCanvas(W,H),c=cv.getContext('2d');
 c.translate(X,Y);c.scale(S,S);c.translate(-204,-356);c.imageSmoothingQuality='high';
 const anchor=(x,y)=>[190+p.dx+(x-190)*cos(p.tilt)-(y-155)*sin(p.tilt),155+p.dy+(x-190)*sin(p.tilt)+(y-155)*cos(p.tilt)];
 function place(im,x,y,at,angle=0,sx=1,sy=sx){
  c.save();c.translate(...at);c.rotate(angle);c.scale(sx,sy);c.drawImage(im,-x,-y);c.restore()
 }
 function bone(im,x,y,ex,ey,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  place(im,x,y,a,atan2(dy,dx)-atan2(ey-y,ex-x),1,hypot(dx,dy)/hypot(ex-x,ey-y))
 }
 function leg(front,far){
  const gallop=p.stride>1.2;
  const phase=(p.gait/TAU+(front?(gallop?.52:.25):0)+(far?(gallop?.16:.5):0))%1;
  const swing=phase<.5?0:sin((phase-.5)*TAU);
  const reach=phase<.5?1-4*phase:-cos((phase-.5)*TAU);
  const stride=p.stride*(gallop?69:47),tuck=p.fold*(front?1:.7);
  const hip=anchor((front?221:80)+(far?45:0),front?182:164);
  const fx=(front?(far?300:229):(far?119:23))+stride*reach+(front?p.kick:-.45*p.kick)+tuck*(front?17:64);
  const fy=356-swing*p.stride*39-(far?3:0)-p.lift-(front&&!far?p.paw:0)-Math.max(0,-p.tilt-.16)*(front?224:0);
  const crouch=['fall','down','rise','defeat'].includes(name)?p.fold:0;
  const footAngle=swing*.34+tuck*.25-crouch*(front?1.39:1.1);
  const ankle=[fx+44*sin(footAngle),fy-44*cos(footAngle)];
  const knee=[mix(hip[0],ankle[0],.48)+(front?1:-1)*(8+tuck*(44-32*crouch)+swing*16),mix(hip[1],ankle[1],.53)-tuck*14];
  c.save();if(far)c.filter='brightness(.69)';
  if(front){
   bone(parts.shoulder,219,172,225,248,hip,knee);
   bone(parts.fore,228,245,224,311,knee,ankle);
   place(parts.hoof,228,356,[fx,fy],footAngle)
  }else{
   bone(parts.rump,77,147,52,235,hip,knee);
   bone(parts.hind,51,242,18,308,knee,ankle);
   place(parts.backHoof,22,352,[fx,fy],footAngle)
  }
  c.restore()
 }
 leg(false,true);leg(true,true);
 place(parts.body,190,155,anchor(190,155),p.tilt);
 leg(false,false);leg(true,false);
 const neck=anchor(255+17*p.bow,106+63*p.bow-15*Math.max(0,(p.dy-76)/49));
 place(parts.wool,209,103,anchor(212,98+13*p.bow),p.tilt+.22*p.bow,1.04,1.08);
 place(parts.wool,206,97,neck,p.tilt+.34*p.bow,1.04,1.08);
 place(parts.head,300,101,[neck[0]+44,neck[1]-4],p.nod+p.tilt);
 // Register the lowest supporting hoof, retaining clearance in the flight phase.
 const data=c.getImageData(0,0,W,H).data;let bottom=0;
 for(let k=3;k<data.length;k+=4)if(data[k]>20)bottom=Math.floor((k-3)/4/W)+1;
 const result=createCanvas(W,H);
 result.getContext('2d').drawImage(cv,0,Y-bottom-Math.round(p.lift*S));return result
}
(async()=>{
 const rig=parts(await loadImage(path.join(dir,'../../mountain-ram-idle.webp')));
 for(const [name,frames] of Object.entries(spec)){
  const m=manifest.moves[name]={file:name+'.png',cell:[W,H],centerX:X,baseline:Y,frames,cols:6};
  if(['idle','walk','down','stagger'].includes(name))m.loop=true;
  if(phases[name]){
   const [tell,active]=phases[name];m.tell=[0,tell-1];m.active=[tell,tell+active-1];m.recover=[tell+active,frames-1];m.hit=name==='stomp'?tell+active:tell;
  }
  if(name==='stomp'||name==='air')m.airborne=Array.from({length:12},(_,i)=>name==='stomp'?6+i:i);
  const sheet=createCanvas(W*6,H*Math.ceil(frames/6)),c=sheet.getContext('2d');
  for(let i=0;i<frames;i++)c.drawImage(draw(rig,name,i,frames),i%6*W,Math.floor(i/6)*H);
  fs.writeFileSync(path.join(dir,m.file),sheet.toBuffer('image/png'))
 }
 fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1});
