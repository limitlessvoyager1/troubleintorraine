// Constrictor cel production from the approved scale-painted poses.
// Run: node tools/build-constrictor-sheets.cjs [move-name]
// Mesh warps preserve the painted scale pattern; the paired sheet layers actual
// Reina hurt cels between the back arch and foreground constricting coils.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const assets=path.resolve(__dirname,'../dist/assets'),out=path.join(assets,'constrictor');
const W=560,H=344,CX=260,BASE=316,S=.75,TAU=2*Math.PI;
const clamp=(u,a=0,b=1)=>Math.max(a,Math.min(b,u)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>clamp(u)**2*(3-2*clamp(u));
const keys={slither:[249,52,.53],rear:[185,198,.58],tell:[198,189,.58],strike:[249,82,.70],skill:[189,218,.55],finish:[188,148,.50]};
const forms=['normal','fire','ice','storm','magnetic','earth'];
const entry=(name,frames=12,extra={})=>({file:name+'.png',frames,cols:6,shifts:true,...extra});
const attack=(name,a,b)=>entry(name,24,{tell:[0,a-1],active:[a,a+b-1],recover:[a+b,23],hit:a});
const moves={idle:entry('idle',12,{loop:true}),slither:entry('slither',12,{loop:true}),rear:entry('rear'),drop:entry('drop'),
 bite:attack('bite',8,8),slam:attack('slam',10,8),grab:attack('grab',8,8),
 hurt:entry('hurt',6,{short:true}),'hurt-low':entry('hurt-low',6,{short:true}),
 frozen:entry('frozen'),'frozen-low':entry('frozen-low'),thaw:entry('thaw'),
 defeat:entry('defeat'),'defeat-low':entry('defeat-low'),
 wrap:entry('wrap',24,{file:'wrap-{form}.png',paired:true,reinaX:CX+10,tell:[0,5],active:[6,17],recover:[18,23],hit:6})};
function poly(c,p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function tri(c,img,src,dst){
 const [a,b,z]=src,[A,B,Z]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=z[0]-a[0],vy=z[1]-a[1],det=ux*vy-uy*vx;
 const U=[B[0]-A[0],B[1]-A[1]],V=[Z[0]-A[0],Z[1]-A[1]],xx=(U[0]*vy-V[0]*uy)/det,xy=(U[1]*vy-V[1]*uy)/det,yx=(V[0]*ux-U[0]*vx)/det,yy=(V[1]*ux-U[1]*vx)/det;
 c.save();const mid=[(A[0]+B[0]+Z[0])/3,(A[1]+B[1]+Z[1])/3];poly(c,dst.map(q=>[q[0]+(q[0]-mid[0])*.025,q[1]+(q[1]-mid[1])*.025]));c.clip();
 c.transform(xx,xy,yx,yy,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();
}
function mesh(c,img,map,nx=12,ny=10){const w=img.width,h=img.height;for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
 const a=[x*w/nx,y*h/ny],b=[(x+1)*w/nx,y*h/ny],d=[x*w/nx,(y+1)*h/ny],e=[(x+1)*w/nx,(y+1)*h/ny];
 for(const t of [[a,b,e],[a,e,d]])tri(c,img,t,t.map(q=>map(...q)));
}}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,t,r+1,b+1];}
// Vary the unsupported neck independently of the low planted coil. The
// slither wave bends different segments in succession instead of translation.
function pose(k,i,m){
 const t=i/(m.frames-1),p=i/m.frames*TAU,s=Math.sin(p),co=Math.cos(p);
 let v={key:'rear',wide:1,high:1,lean:4*s,arch:3*co,wave:2*s,phase:p,offset:0,pivot:null};
 if(k==='idle')return v;
 if(k==='slither')return {...v,key:'slither',wave:5.8,lean:5*s,arch:2*co,wide:1+.035*s,high:1+.06*co};
 if(k==='rear'||k==='drop'||k==='hurt'||k==='defeat'){
  const u=k==='rear'?ease(t):1-ease(t),q=k==='hurt'?Math.sin(t*Math.PI):0;
  return {...v,key:u<.13?'slither':'rear',wide:lerp(1.17,1,u),high:u<.13?lerp(1,1.6,u/.13):lerp(.36,1,u),lean:lerp(27,0,u)-q*38,arch:7*s,offset:k==='hurt'?-8*q:0,wave:3+4*(1-u),phase:p};
 }
 if(k==='hurt-low'||k==='defeat-low'||k==='frozen-low'||k==='thaw'){
  const q=k==='hurt-low'?Math.sin(t*Math.PI):k==='defeat-low'?ease(t):k==='thaw'?1-ease(t):ease(t);
  return {...v,key:'slither',wide:1-.16*q,high:1-.28*q,lean:-18*q,arch:5*Math.sin(i*.8)*(1-q*.4),wave:2.5+4.5*(1-q),phase:i*.75};
 }
 if(k==='frozen')return {...v,lean:-8*ease(t)+2.5*s,arch:5*ease(t),high:1-.035*ease(t),wave:1.8*s};
 const phase=i<m.active[0]?0:i<m.recover[0]?1:2;
 const u=phase===0?i/(m.active[0]-1):phase===1?(i-m.active[0])/(m.active[1]-m.active[0]):(i-m.recover[0])/(23-m.recover[0]);
 const q=ease(u);
 if(phase===0){
  if(k==='slam')return {...v,key:i<3?'rear':'skill',high:i<3?1+.08*q:.92+.11*q,wide:1-.09*q,lean:-24*q,arch:7*q,wave:5*s};
  return {...v,key:i<2?'rear':'tell',wide:1-.10*q,high:1-.11*q,lean:-20*q,arch:11*q,wave:5*q};
 }
 if(phase===1){
  // The advancing body is already moved by the simulation. The head's
  // visible extension matches the existing contact reach, without extra hitboxes.
  const pull=ease(u),extension=1-.30*pull;
  return {...v,key:'strike',pivot:k==='slam'?.39:k==='bite'?.48:.51,wide:(k==='slam'?1.13:1.01)*extension,
   high:(k==='slam'?1.12:1.15)*(1-.24*pull),lean:lerp(8,-25,pull),arch:11*Math.sin(Math.PI*u),slam:k==='slam'?1-.50*pull:0,wave:3.5*Math.sin(i*1.7),offset:4*(1-pull)};
 }
 if(k==='grab'&&u<.28)return {...v,key:'finish',wide:lerp(.80,.95,q),high:.87+q*.3,lean:10-22*q,arch:4*s,wave:4*s};
 return {...v,key:u<.2?'tell':'rear',wide:lerp(1.08,1,q),high:lerp(.55,1,q),lean:lerp(20,0,q)+3*s,arch:6*co,wave:4*(1-q)};
}
function mapFor(im,v,ox=CX,oy=BASE){
 const [ww,hh,a]=keys[v.key],width=ww*v.wide/S,height=hh*v.high/S,pivot=v.pivot??a;
 return (x,y)=>{
  const u=x/im.width,n=y/im.height,z=1-n,neck=v.key==='slither'||v.key==='strike'?Math.pow(u,2):z*z;
  const wave=v.wave*Math.sin(v.phase-u*TAU*1.6)*Math.sin(Math.PI*u);
  const arch=v.arch*Math.sin(u*Math.PI)*z;
  return [ox+width*(u-pivot)+(v.offset+neck*v.lean+wave*.67)/S,oy-height*z+(wave+arch+(v.slam??0)*(32*Math.pow(u,4)-17*Math.sin(u*Math.PI)))/S];
 };
}
function render(imgs,k,i,m){
 const cv=createCanvas(W,H),c=cv.getContext('2d'),v=pose(k,i,m),im=imgs[v.key];
 mesh(c,im,mapFor(im,v));const box=bounds(cv),reg=createCanvas(W,H),d=reg.getContext('2d');d.drawImage(cv,0,BASE-box[3]);
 return reg;
}
function cutFront(im){const cv=createCanvas(im.width,im.height),c=cv.getContext('2d');poly(c,[[0,188],[100,196],[155,225],[210,250],[275,255],[335,215],[430,199],[430,361],[0,361]]);c.clip();c.drawImage(im,0,0);return cv;}
function cutBelt(im){
 const cv=createCanvas(350,112),c=cv.getContext('2d');
 // Cut a tapered curved section from the original painted front coil.
 c.beginPath();c.moveTo(4,28);c.bezierCurveTo(64,5,106,35,177,39);c.bezierCurveTo(235,42,289,16,346,4);
 c.bezierCurveTo(349,36,350,69,334,83);c.bezierCurveTo(280,106,218,111,169,107);
 c.bezierCurveTo(104,100,45,79,4,62);c.closePath();c.clip();c.drawImage(im,-77,-244);return cv;
}
function pair(im,front,belt,hero,i){
 const cv=createCanvas(W,H),c=cv.getContext('2d'),phase=i<6?0:i<18?1:2;
 const u=phase===0?i/5:phase===1?(i-6)/12:(i-18)/5;
 const tension=phase===0?ease(u):phase===1?.74+.26*(.5+.5*Math.cos(u*TAU)):1-ease(u);
 const ph=i/12*TAU,sway=3.5*Math.sin(ph);
 const v={key:'finish',wide:1.22-.25*tension,high:1.04+.10*tension,lean:4*Math.sin(ph),arch:4*sway*.25,wave:2.4,phase:ph,offset:0};
 // The gap is deliberately at Reina's pivot; her head remains above the
 // forward coil, with the lower loop covering the legs and waist.
 const map=mapFor(im,v,CX-4,BASE);mesh(c,im,map);
 const frame=phase===0?Math.min(5,i):phase===1?[1,2,3,4,5,4,3,2,1,2,3,2][i-6]:[3,2,2,1,0,0][i-18];
 c.save();c.translate(CX+10,BASE-1);c.rotate((sway+3.6*tension)*Math.PI/180);c.scale(-166/216/S,166/216/S);
 c.drawImage(hero,frame%6*448,Math.floor(frame/6)*448,448,448,-224,-432,448,448);c.restore();
 mesh(c,front,map);
 // A separate painted foreground turn closes across Reina's waist. Its
 // tapered ends meet the existing side coils; same scale texture and lighting.
 const bw=(178-19*tension)/S,bh=(36+4*tension)/S;
 c.save();c.translate(CX+13,BASE-(63+34*tension)/S);c.rotate(-.07+.035*Math.sin(ph));c.drawImage(belt,-bw/2,-bh/2,bw,bh);c.restore();
 const b=bounds(cv),reg=createCanvas(W,H);reg.getContext('2d').drawImage(cv,0,BASE-b[3]);return reg;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const imgs=Object.fromEntries(await Promise.all(Object.keys(keys).map(async k=>[k,await loadImage(path.join(assets,'constrictor-'+k+'.webp'))])));
 const front=cutFront(imgs.finish),belt=cutBelt(imgs.finish),only=process.argv[2],manifest=only?JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')):{creature:'constrictor',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:Math.round(198/S),scale:S,motionCheck:true,moves};
 for(const [k,m] of Object.entries(moves)){
  if(only&&only!==k)continue;
  for(const form of k==='wrap'?forms:['']){
   const cv=createCanvas(W*m.cols,H*Math.ceil(m.frames/m.cols)),c=cv.getContext('2d'),hero=form?await loadImage(path.join(assets,'reina',form,'hurt-torso.png')):null;
   for(let i=0;i<m.frames;i++){
    const cel=form?pair(imgs.finish,front,belt,hero,i):render(imgs,k,i,m),b=bounds(cel);
    if(b[0]<4||b[1]<4||b[2]>W-4||b[3]>H-4)throw Error(k+' '+form+' '+i+' clipped '+b);
    if(k==='idle'&&i===0)manifest.idleHeight=b[3]-b[1];
    c.drawImage(cel,i%6*W,Math.floor(i/6)*H);
   }
   const file=m.file.replace('{form}',form);fs.writeFileSync(path.join(out,file),cv.toBuffer('image/png'));console.log(file,m.frames);
  }
  manifest.moves[k]=m;
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exit(1);});
