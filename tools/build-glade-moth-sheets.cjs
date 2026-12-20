// Articulated cels from the four approved Glade Moth textures. No gameplay code.
// Wing sections rotate at the thorax; antennae, abdomen and legs deform locally.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),dest=path.join(root,'assets/glade-moth');
const W=350,H=300,CX=175,BASE=275,S=.43,PI=Math.PI,TAU=2*PI;
const lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t),rad=d=>d*PI/180;
const entry=(name,frames=12,other={})=>({file:name+'.png',frames,cols:6,...other});
const air=n=>Array.from({length:n},(_,i)=>i);
const attack=(name,n,a,b)=>entry(name,n,{tell:[0,a-1],active:[a,a+b-1],recover:[a+b,n-1],hit:a,airborne:air(n),shifts:true});
const moves={hover:entry('hover',12,{loop:true,airborne:air(12),shifts:true}),
 approach:entry('approach',12,{loop:true,airborne:air(12),shifts:true}),
 mist:attack('mist',24,8,10),slam:attack('slam',24,8,8),fade:attack('fade',24,8,8),
 hurt:entry('hurt',6,{short:true,airborne:air(6),shifts:true}),stagger:entry('stagger',12,{airborne:air(12),shifts:true}),
 frozen:entry('frozen',12,{airborne:air(12),shifts:true}),thaw:entry('thaw',12,{airborne:air(12),shifts:true}),
 fall:entry('fall',12,{airborne:air(12),shifts:true}),ground:entry('ground',12,{loop:true,shifts:true}),
 down:entry('down',12,{loop:true,shifts:true}),rise:entry('rise',12,{airborne:air(12),shifts:true}),
 defeat:entry('defeat',12,{shifts:true}),shock:entry('shock',12,{loop:true,airborne:air(12),shifts:true})};
function polygon(c,p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
const P={
 far:[[171,225],[184,172],[214,67],[248,0],[275,0],[294,55],[294,146],[267,190],[225,239],[199,259],[173,251]],
 hind:[[205,246],[260,219],[316,205],[396,211],[445,218],[445,316],[365,320],[304,304],[257,283],[211,268]],
 near:[[182,259],[199,226],[220,187],[288,104],[352,38],[413,0],[445,0],[445,144],[426,199],[385,224],[331,244],[266,256],[223,261]],
 body:[[0,123],[140,120],[151,184],[169,208],[187,221],[201,228],[206,245],[224,255],[242,272],[263,282],[300,309],[350,336],[370,385],[357,437],[263,437],[263,492],[55,492],[55,396],[29,350],[30,275],[0,252]]
};
const axis=[196,245];
function isolate(img,poly){const cv=createCanvas(img.width,img.height),c=cv.getContext('2d');polygon(c,poly);c.clip();c.drawImage(img,0,0);return cv;}
function part(c,img,pivot,angle,sx=1,sy=1){c.save();c.translate(...pivot);c.rotate(rad(angle));c.scale(sx,sy);c.translate(-pivot[0],-pivot[1]);c.drawImage(img,0,0);c.restore();}
function tri(c,img,src,dst){
 const [a,b,z]=src,[A,B,Z]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=z[0]-a[0],vy=z[1]-a[1],det=ux*vy-uy*vx;
 const U=[B[0]-A[0],B[1]-A[1]],V=[Z[0]-A[0],Z[1]-A[1]],xx=(U[0]*vy-V[0]*uy)/det,xy=(U[1]*vy-V[1]*uy)/det,yx=(V[0]*ux-U[0]*vx)/det,yy=(V[1]*ux-U[1]*vx)/det;
 c.save();const mid=[(A[0]+B[0]+Z[0])/3,(A[1]+B[1]+Z[1])/3];polygon(c,dst.map(q=>[q[0]+(q[0]-mid[0])*.015,q[1]+(q[1]-mid[1])*.015]));c.clip();
 c.transform(xx,xy,yx,yy,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();
}
function mesh(c,img,map,nx=10,ny=10){const w=img.width,h=img.height;for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
 const a=[x*w/nx,y*h/ny],b=[(x+1)*w/nx,y*h/ny],d=[x*w/nx,(y+1)*h/ny],e=[(x+1)*w/nx,(y+1)*h/ny];
 for(const t of [[a,b,e],[a,e,d]])tri(c,img,t,t.map(q=>map(...q)));
}}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,t,r+1,b+1];}
const neutral={wing:0,lean:0,leg:0,ant:0,abd:0,fold:0,dim:0};
function pose(k,i,m){const t=i/(m.frames-1),ph=i/m.frames*TAU,s=Math.sin(ph),co=Math.cos(ph);
 let v={...neutral,wing:30*(1-co),leg:9*s,ant:8*Math.sin(ph+.3),abd:7*co};
 if(k==='approach'){v.wing=33*(1-co);v.lean=-9+3*s;v.leg=16*s;v.abd=11*co;}
 if(k==='mist'||k==='slam'||k==='fade'){
  const [phase,u]=i<m.active[0]?[0,i/(m.active[0]-1)]:i<m.recover[0]?[1,(i-m.active[0])/(m.active[1]-m.active[0])]:[2,(i-m.recover[0])/(m.recover[1]-m.recover[0])];
  const q=phase===0?ease(u):phase===1?1:1-ease(u);
  if(k==='mist'){v.wing=12+q*17+17*Math.sin(i*1.62);v.lean=phase===1?-12+4*Math.sin(i*1.5):q*8;v.leg=19*q*Math.sin(i*1.5);v.ant=15*Math.sin(i*.8);v.abd=phase===1?24+13*Math.sin(i*1.5):13*q;}
  if(k==='slam'){v.wing=phase===0?lerp(35,-13,q):phase===1?lerp(28,72,ease(u)):lerp(64,15,ease(u));v.lean=phase===0?12*q:phase===1?-22+10*u:-12*q;v.leg=phase===1?30-50*u:-15*q;v.ant=-18*q;v.abd=16*q;}
  if(k==='fade'){v.wing=phase===1?65+12*u:10+q*48+13*Math.sin(i);v.lean=q*9;v.leg=-26*q;v.ant=10*Math.sin(i*.9);v.abd=q*16;v.fold=phase===1?1:0;}
 }
 if(k==='hurt'){const q=1-t;v.wing=30+q*15*Math.cos(i*1.2);v.lean=26*q;v.leg=28*q;v.ant=-19*q;v.abd=-15*q;}
 if(k==='stagger'){const q=(1-t)*Math.cos(i*.9);v.wing=36+34*q;v.lean=28*q;v.leg=30*q;v.ant=23*q;v.abd=19*q;}
 if(k==='frozen'||k==='thaw'){const q=k==='frozen'?ease(t):1-ease(t);v.wing=12+40*q;v.lean=8*q;v.leg=-25*q;v.ant=8*Math.sin(i)*q;v.fold=q;v.abd=-9*q;}
 if(k==='fall'){v.wing=40+35*ease(t)+15*s;v.lean=22*ease(t);v.leg=-24*ease(t);v.fold=t;}
 if(k==='rise'){v.wing=62*(1-ease(t))+15*Math.sin(i);v.lean=12*(1-t);v.leg=25*(1-t);v.fold=1-t;}
 if(k==='shock'){v.wing=12+50*(.5+.5*Math.sin(i*2.3));v.lean=8*Math.sin(i*2.3);v.leg=15*Math.cos(i*2.1);v.ant=20*Math.sin(i*1.9);}
 if(k==='ground'||k==='down'||k==='defeat'){v.wing=8+8*s;v.lean=k==='defeat'?12*t:k==='down'?8:0;v.leg=k==='ground'?11*s:5*s;v.ant=8*Math.sin(ph+.5);v.abd=6*co;v.fold=k==='defeat'?ease(t):k==='down'?.78:0;v.dim=k==='defeat'?.32*t:0;if(k==='ground'){v.wing=26+24*s;v.lean=3*co;v.leg=25*Math.sin(ph+.8);v.ant=21*Math.sin(ph+1.1);v.abd=14*co;}}
 return v;
}
function render(imgs,parts,k,i,m){const v=pose(k,i,m),raw=createCanvas(720,590),c=raw.getContext('2d'),ox=360,oy=285;
 const t=i/(m.frames-1),ph=i/m.frames*TAU;
 let key=(k==='ground'||k==='down'||k==='defeat')?'ground':k==='slam'&&i>=m.active[0]&&i<=m.active[1]?'hover1':
   (k==='fade'&&i>=m.active[0]&&i<=m.active[1]||k==='frozen'&&t>.58||k==='thaw'&&t<.42||k==='fall'&&t>.67||k==='rise'&&t<.35)?'folded':'hover0';
 const im=imgs[key],anchors={hover0:[196,490],hover1:[191,360],folded:[172,350],ground:[262,436]}[key];
 c.translate(ox,oy);c.scale(-S,S);c.rotate(rad(v.lean));c.translate(-anchors[0],-anchors[1]);
 if(key==='hover0'){
  part(c,parts.far,[187,237],v.wing*.90+4*Math.sin(ph),.98,.98);
  part(c,parts.hind,[204,253],v.wing*.28-4*Math.cos(ph));
  mesh(c,parts.body,(x,y)=>{
   const leg=Math.max(0,(y-308)/180),ant=Math.max(0,(205-y)/90)*Math.max(0,1-x/170),abd=Math.max(0,(x-220)/140)*Math.max(0,(y-280)/145);
   return [x+leg*v.leg*Math.sin(x*.027)+ant*v.ant+abd*v.abd*.42,y+leg*v.leg*.7*Math.cos(x*.033)+ant*v.ant*.4+abd*v.abd];
  });
  part(c,parts.near,[196,245],v.wing,1,1-.08*Math.sin(rad(v.wing)));
 }else{
  mesh(c,im,(x,y)=>{
   const u=x/im.width,n=y/im.height,wing=Math.max(0,(u-.31)/.69)*Math.max(0,(.70-n)/.70),leg=Math.max(0,(n-.68)/.32),ant=Math.max(0,1-u/.27)*Math.max(0,(.66-n)/.66);
   const fold=v.fold,ground=key==='ground';
   return [x+wing*(v.wing*.32+20*fold)+leg*v.leg*Math.sin(u*12)+ant*v.ant+fold*(u-.5)*-22,
    y+wing*(v.wing*.56+(ground?175:26)*fold)+leg*v.leg*.78*Math.cos(u*12)+ant*v.ant*.35+v.abd*Math.max(0,u-.55)*.4+(ground?fold*25*(1-n):0)];
  });
 }
 c.resetTransform();const box=bounds(raw),out=createCanvas(W,H),d=out.getContext('2d'),dx=Math.max(6-box[0],Math.min(CX-ox,W-6-box[2])),dy=BASE-box[3];
 d.drawImage(raw,dx,dy);if(v.dim){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(46,34,39,'+v.dim+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}
 const b=bounds(out);if(b[0]<5||b[1]<5||b[2]>W-5||b[3]>H-5)throw Error(k+' '+i+' clipped '+b);
 return {out,support:[[b[0],b[3]],[b[2],b[3]]],height:b[3]-b[1]};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 if(!process.argv[2]||process.argv[2].startsWith('--only=')){
  const {spawnSync}=require('node:child_process'),os=require('node:os'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'moth-keys-'));
  try{
   const ctx={window:{}};
   for(const f of fs.readdirSync(path.join(root,'assets')).filter(x=>/^playtest-134-art-\d+.js$/.test(x)).sort())vm.runInNewContext(fs.readFileSync(path.join(root,'assets',f),'utf8'),ctx);
   const arr=vm.runInNewContext('TORRAINE_SPRITE_DATA',ctx);
   for(const [k,n] of [['hover1',452],['folded',453]])fs.writeFileSync(path.join(temp,k+'.webp'),Buffer.from(arr[n].split(',')[1],'base64'));
   const only=process.argv[2]?.split('=')[1],prior=only?JSON.parse(fs.readFileSync(path.join(dest,'manifest.json'))):null;
   let idleHeight=prior?.idleHeight;
   for(const k of only?[only]:Object.keys(moves)){const r=spawnSync(process.execPath,[__filename,k],{stdio:'inherit',env:{...process.env,MOTH_BUILD_KEYS:temp}});if(r.status)throw Error('build '+k);const p=path.join(dest,'.'+k+'.json'),v=JSON.parse(fs.readFileSync(p));moves[k]=v.move;if(k==='hover')idleHeight=v.height;fs.unlinkSync(p);}
   fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'glade-moth',cell:[W,H],centerX:CX,baseline:BASE,idleHeight,scale:.31/S,motionCheck:true,moves:prior?{...prior.moves,[only]:moves[only]}:moves},null,2)+'\n');return;
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
 const temp=process.env.MOTH_BUILD_KEYS;if(!temp)throw Error('Run builder without arguments');
 const imgs={hover0:await loadImage(path.join(root,'moth-hover0.webp')),hover1:await loadImage(path.join(temp,'hover1.webp')),folded:await loadImage(path.join(temp,'folded.webp')),ground:await loadImage(path.join(root,'moth-ground.webp'))};
 const k=process.argv[2],m=moves[k],parts=Object.fromEntries(Object.entries(P).map(([key,p])=>[key,isolate(imgs.hover0,p)]));
 const cv=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=cv.getContext('2d');m.support=[];let height;
 for(let i=0;i<m.frames;i++){const f=render(imgs,parts,k,i,m);c.drawImage(f.out,i%6*W,Math.floor(i/6)*H);m.support.push(f.support);if(i===0)height=f.height;}
 fs.writeFileSync(path.join(dest,m.file),cv.toBuffer('image/png'));fs.writeFileSync(path.join(dest,'.'+k+'.json'),JSON.stringify({move:m,height}));console.log(k,m.frames,height);
})().catch(e=>{console.error(e);process.exit(1)});
