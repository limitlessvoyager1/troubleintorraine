// Articulated mesh cels from the six approved Marsh Colossus textures and
// the current six Reina knockdown sheets. No simulation or damage logic.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.join(dist,'assets/marsh-colossus');
const W=680,H=352,CX=362,BASE=328,S=.90,TAU=2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>clamp(t)**2*(3-2*clamp(t));
const keys={idle:[498,128,.51],stride:[496,128,.51],bite:[522,118,.49],crouch:[502,104,.52],rear:[463,251,.60],flip:[495,158,.52]};
const forms=['normal','fire','ice','storm','magnetic','earth'];
const entry=(name,frames=12,other={})=>({file:name+'.png',frames,cols:6,shifts:true,...other});
const attack=(name,a=8,b=8)=>entry(name,24,{tell:[0,a-1],active:[a,a+b-1],recover:[a+b,23],hit:a});
const pair=(name,n,extra={})=>entry(name,n,{file:name+'-{form}.png',paired:true,reinaX:Math.round(CX+165/S),...extra});
const moves={idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),surface:entry('surface'),dive:entry('dive'),
 ambush:attack('ambush'),bite:attack('bite'),tail:attack('tail'),maul:attack('maul',10,8),roll:attack('roll',10,8),charge:attack('charge',7,11),
 hurt:entry('hurt',6,{short:true}),frozen:entry('frozen'),thaw:entry('thaw'),rage:entry('rage'),flip:entry('flip'),belly:entry('belly',12,{loop:true}),rise:entry('rise'),defeat:entry('defeat'),sink:entry('sink'),
 pin:pair('pin',24,{tell:[0,5],active:[6,17],recover:[18,23],hit:6}),
 'pin-break':pair('pin-break',12),
 'death-roll':pair('death-roll',30,{tell:[0,11],active:[12,23],recover:[24,29],hit:12})};
function poly(c,p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function tri(c,img,src,dst){
 const [a,b,z]=src,[A,B,Z]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=z[0]-a[0],vy=z[1]-a[1],det=ux*vy-uy*vx;
 const U=[B[0]-A[0],B[1]-A[1]],V=[Z[0]-A[0],Z[1]-A[1]],xx=(U[0]*vy-V[0]*uy)/det,xy=(U[1]*vy-V[1]*uy)/det,yx=(V[0]*ux-U[0]*vx)/det,yy=(V[1]*ux-U[1]*vx)/det;
 c.save();const mid=[(A[0]+B[0]+Z[0])/3,(A[1]+B[1]+Z[1])/3];poly(c,dst.map(q=>[q[0]+(q[0]-mid[0])*.025,q[1]+(q[1]-mid[1])*.025]));c.clip();
 c.transform(xx,xy,yx,yy,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();
}
function mesh(c,img,map,nx=16,ny=10){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
 const w=img.width,h=img.height,a=[x*w/nx,y*h/ny],b=[(x+1)*w/nx,y*h/ny],d=[x*w/nx,(y+1)*h/ny],e=[(x+1)*w/nx,(y+1)*h/ny];
 for(const t of [[a,b,e],[a,e,d]])tri(c,img,t,t.map(q=>map(...q)));
}}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,t,r+1,b+1];}
function register(cv){const b=bounds(cv),reg=createCanvas(W,H);reg.getContext('2d').drawImage(cv,0,BASE-b[3]);return reg;}
const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function pose(k,i,m){
 const t=i/(m.frames-1),p=i/m.frames*TAU,s=Math.sin(p),co=Math.cos(p);
 const v={key:'idle',wide:1,high:1,tail:5*s,head:3*co,jaw:2*s,gait:0,phase:p,offset:0,pivot:null,feet:0};
 if(k==='idle')return {...v,high:1+.015*s,head:2.8*co,tail:6*s,feet:1.5*co};
 if(k==='walk')return {...v,key:'stride',gait:1,tail:8*s,head:3*co,high:1.01,feet:2,liftScale:8};
 if(k==='surface'||k==='dive'){const u=k==='surface'?ease(t):1-ease(t);return {...v,key:u<.62?'crouch':'idle',high:.82+.18*u,head:lerp(6,0,u)+4*s,tail:6*co,wide:1-.025*(1-u)};}
 if(k==='hurt'){const u=(1-t)*(.76+.24*Math.cos(i*.78));return {...v,key:'idle',head:-24*u+5*s,jaw:-4*u,tail:16*u+7*co,wide:1-.055*u,high:1-.09*u,offset:-6*u,feet:5*s};}
 if(k==='frozen'||k==='thaw'){const u=k==='frozen'?ease(t):1-ease(t);return {...v,tail:7*u+2*s,high:1-.07*u,head:8*u-3*co,wide:1-.025*u,jaw:3*s};}
 if(k==='rage'){const u=Math.sin(Math.PI*t);return {...v,key:i<2||i>9?'idle':'rear',high:i<2||i>9?1+.37*u:.69+.31*u,head:8*s,jaw:-6*co,tail:12*s};}
 if(k==='flip'||k==='rise'){const u=k==='flip'?ease(t):1-ease(t);return {...v,key:u<.42?'idle':'flip',high:u<.42?1-.58*u:.58+.44*u,head:5*co,tail:16*s,feet:12*s};}
 if(k==='belly')return {...v,key:'flip',high:1+.045*s,tail:10*co,head:8*s,feet:13,gait:.55,jaw:7*co};
 if(k==='defeat'||k==='sink'){const u=ease(t);return {...v,key:k==='defeat'?(t<.40?'idle':'flip'):'crouch',high:k==='defeat'?lerp(1,.82,u):lerp(1,.65,u),wide:1-.025*u,head:9*u,tail:8*s*(1-u),feet:6*(1-u),jaw:7*u};}
 const phase=i<m.active[0]?0:i<m.recover[0]?1:2;
 const u=phase===0?i/(m.active[0]-1):phase===1?(i-m.active[0])/(m.active[1]-m.active[0]):(i-m.recover[0])/(23-m.recover[0]),q=ease(u);
 if(phase===0){
  if(k==='maul')return {...v,key:u<.22?'idle':'rear',high:u<.22?1+.4*q:.65+.35*q,wide:1-.025*q,head:-8*q,tail:8*s,jaw:-2*q};
  if(k==='tail')return {...v,key:'stride',tail:-28*q-7*s,head:8*q,gait:.28,wide:1-.03*q};
  return {...v,key:u<.32?'idle':'crouch',high:1-.10*q,wide:1-.04*q,head:7*q,tail:7*s,jaw:-4*q};
 }
 if(phase===1){
  if(k==='tail')return {...v,key:'stride',wide:1.025,tail:lerp(28,-14,q),tailReach:lerp(26,2,q),head:-4*q,gait:.30,feet:6*s};
  return {...v,key:'bite',wide:1+.012*Math.sin(Math.PI*u),pivot:k==='ambush'?.47:.49,
   high:k==='ambush'?1.20-.20*q:k==='charge'?.90+.08*Math.sin(p):1-.035*q,head:k==='maul'?13*q:k==='charge'?12*q:-8*(1-q),
   jaw:lerp(-3,24,q),tail:11*co,gait:k==='charge'?1:.12,feet:k==='charge'?5:0};
 }
 if(k==='tail')return {...v,key:'stride',tail:lerp(-16,0,q)+4*s,gait:.25*(1-q),head:3*co};
 return {...v,key:u<.35?'crouch':'idle',wide:1-.035*(1-q),high:1-.06*(1-q),head:9*(1-q)+3*s,jaw:3*(1-q),tail:7*co*(1-q)};
}
function mapFor(im,v,ox=CX,oy=BASE){
 const [ww,hh,a]=keys[v.key],width=ww*v.wide/S,height=hh*v.high/S,pivot=v.pivot??a;
 return (x,y)=>{
  const u=x/im.width,n=y/im.height,tail=clamp((.43-u)/.43)**1.6,head=clamp((u-.70)/.30),leg=clamp((n-.48)/.52);
  const hind=gauss(u,.38,.11),fore=gauss(u,.70,.12),foot=v.key==='flip'?clamp((.56-n)/.56):leg;
  const walk=v.gait*(hind*Math.sin(v.phase)+fore*Math.sin(v.phase+Math.PI));
  const lift=v.gait*(hind*Math.max(0,Math.cos(v.phase))+fore*Math.max(0,-Math.cos(v.phase)));
  const jaw=v.key==='bite'?head*clamp((n-.38)/.45):0;
  return [ox+width*(u-pivot)+(v.offset-tail*(v.tailReach??0)+walk*31*foot+head*v.head*.23)/S,
   oy-height*(1-n)+(tail*v.tail+head*v.head-jaw*v.jaw-lift*(v.liftScale??17)*foot+foot*v.feet*Math.sin(v.phase+u*9))/S];
 };
}
function drawSolo(imgs,k,i,m){const cv=createCanvas(W,H),c=cv.getContext('2d'),v=pose(k,i,m);mesh(c,imgs[v.key],mapFor(imgs[v.key],v));return register(cv);}
function frontJaw(im){const cv=createCanvas(im.width,im.height),c=cv.getContext('2d');poly(c,[[im.width*.84,0],[im.width,0],[im.width,im.height],[im.width*.85,im.height],[im.width*.79,im.height*.53]]);c.clip();c.drawImage(im,0,0);return cv;}
function largest(cv){const c=cv.getContext('2d'),data=c.getImageData(0,0,cv.width,cv.height),a=data.data,w=cv.width,h=cv.height,label=new Int32Array(w*h),stack=[];let best=0,bn=0,id=0;for(let i=0;i<w*h;i++){if(label[i]||a[i*4+3]<24)continue;label[i]=++id;stack.push(i);let n=0;while(stack.length){const j=stack.pop();n++;const x=j%w,y=(j/w)|0;for(const k of [x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(k>=0&&!label[k]&&a[k*4+3]>=24){label[k]=id;stack.push(k);}}if(n>bn){bn=n;best=id;}}
 for(let i=0;i<label.length;i++)if(label[i]!==best)a[i*4+3]=0;c.putImageData(data,0,0);return cv;}
function heroFrames(hero,form){const result=[];for(let i=0;i<12;i++){const cv=createCanvas(448,448);cv.getContext('2d').drawImage(hero,i%6*448,Math.floor(i/6)*448,448,448,0,0,448,448);result.push(form==='magnetic'?largest(cv):cv);}return result;}
function drawPair(imgs,front,hero,k,i,m){
 const cv=createCanvas(W,H),c=cv.getContext('2d'),p=i/m.frames*TAU;
 let v={key:'bite',wide:.954,high:.9,tail:5*Math.sin(p),head:20,jaw:0,gait:0,phase:p,offset:0,pivot:.60,feet:0};
 let cel=9,heroTilt=0,turn=1,breakOut=0;
 if(k==='pin'){
  if(i<6){const u=ease(i/5);v.offset=-36*(1-u);v.pivot=.52+.08*u;v.high=1.12-.22*u;v.head=lerp(-1,22,u);v.jaw=lerp(-3,18,u);cel=[4,5,6,7,8,9][i];heroTilt=-.1*(1-u);}
  else if(i<18){const u=(i-6)/12;v.jaw=22*(.5+.5*Math.cos(u*TAU));v.head=20+5*Math.cos(u*TAU);v.tail=7*Math.sin(u*TAU);cel=[9,8,7,8,9,10,11,10,9,8,7,8][i-6];heroTilt=.07*Math.sin(u*TAU);}
  else{const u=ease((i-18)/5);v.jaw=18*(1-u);v.head=20-22*u;v.high=.9+.11*u;cel=[9,8,9,10,11,11][i-18];heroTilt=-.07*u;}
 }else if(k==='pin-break'){
  const u=ease(i/11);v.key=i<7?'bite':'idle';v.jaw=19*(1-u);v.head=18-27*u;v.high=.9+.1*u;v.offset=-14*u;cel=[9,8,7,6,7,8,9,10,11,11,10,9][i];heroTilt=-.13*Math.sin(Math.PI*u);breakOut=-9*u;
 }else{
  if(i<6){const u=ease(i/5);v.offset=-36*(1-u);v.pivot=.52+.08*u;v.high=1.12-.22*u;v.jaw=19*u;cel=[4,5,6,7,8,9][i];}
  else if(i<12){v.jaw=18+4*Math.sin(p*2);v.head=19+5*Math.sin(p*2);cel=[9,8,7,8,9,10][i-6];}
  else if(i<24){const a=(i-12)/12*TAU;turn=Math.cos(a);v.key=turn>=0?'bite':'flip';v.high=(v.key==='flip'?1:.88)*(.60+.40*Math.abs(turn));v.head=10*Math.sin(a);v.tail=17*Math.sin(a);v.feet=9*Math.sin(a);v.jaw=19;cel=8+(i%4);heroTilt=.13*Math.sin(a);}
  else{const u=ease((i-24)/5);v.jaw=17*(1-u);v.head=20-17*u;cel=[8,9,10,11,10,9][i-24];}
 }
 const im=imgs[v.key],map=mapFor(im,v);mesh(c,im,map);
 c.save();const rx=m.reinaX+breakOut/S,ry=BASE-1;const hs=166/216/S;
 c.translate(rx,ry-24/S);c.rotate(heroTilt);c.scale(-hs,hs*Math.sign(turn||1)*Math.max(.55,Math.abs(turn)));c.drawImage(hero[cel],-224,-432+24/S/hs);c.restore();
 // In the mouth, upper and lower jaws stay in front of the held Reina.
 // Keep her head, knees and arms visible outside the transparent opening.
 if(v.key==='bite')mesh(c,front,map,16,10);
 return register(cv);
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const imgs=Object.fromEntries(await Promise.all(Object.keys(keys).map(async k=>[k,await loadImage(path.join(dist,'marsh-colossus-'+k+'.webp'))]))),front=frontJaw(imgs.bite);
 const only=process.argv[2],manifest=only?JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')):{creature:'marsh-colossus',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:Math.round(128/S),scale:S,motionCheck:true,moves};
 for(const [k,m] of Object.entries(moves)){
  if(only&&only!==k)continue;
  m.boxes=m.paired?{}:[];
  for(const form of m.paired?forms:['']){
   const boxes=[];
   const cv=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=cv.getContext('2d'),hero=form?heroFrames(await loadImage(path.join(dist,'assets/reina',form,'knockdown.png')),form):null;
   for(let i=0;i<m.frames;i++){
    const cel=form?drawPair(imgs,front,hero,k,i,m):drawSolo(imgs,k,i,m),b=bounds(cel);
    if(b[0]<4||b[1]<4||b[2]>W-4||b[3]>H-4)throw Error(k+' '+form+' '+i+' clipped '+b);
    if(k==='idle'&&i===0)manifest.idleHeight=b[3]-b[1];boxes.push([b[0]-2,b[1]-2,b[2]-b[0]+4,b[3]-b[1]+4]);c.drawImage(cel,i%6*W,Math.floor(i/6)*H);
   }
   if(form)m.boxes[form]=boxes;else m.boxes=boxes;
   const file=m.file.replace('{form}',form);fs.writeFileSync(path.join(out,file),cv.toBuffer('image/png'));console.log(file,m.frames);
  }
  manifest.moves[k]=m;
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exit(1);});
