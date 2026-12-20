// Original Caldera Brute art: articulated basalt plates, claws and legs.
// Each cel is rasterized independently from the approved texture; no frame
// translation, interpolation between flattened PNGs, or changes to the design.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const D=path.resolve(__dirname,'../dist/assets'),DEST=path.join(D,'caldera-brute');
const W=540,H=390,CX=270,BASE=365,S=216/306,TAU=Math.PI*2;
const rad=v=>v*Math.PI/180,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const entry=(k,n=12,other={})=>({file:k+'.png',frames:n,cols:6,...other});
const attack=(k,n,te,ac,other={})=>entry(k,n,{tell:[0,te-1],active:[te,te+ac-1],recover:[te+ac,n-1],hit:te,...other});
const moves={
 idle:entry('idle',12,{loop:true}),
 pools:attack('pools',24,6,12,{hits:[6,10,14]}),
 beam:attack('beam',18,6,6),
 bound:attack('bound',24,6,12,{shifts:true,airborne:[7,8,9,10,11,12,13,14,15,16]}),
 roll:attack('roll',24,6,12,{shifts:true,airborne:[7,8,9,10,11,12,13,14,15,16,17]}),
 'roll-spin':entry('roll-spin',12,{loop:true}),
 slap:attack('slap',18,6,6,{shifts:true}),
 hurt:entry('hurt',6,{short:true}),
 stagger:entry('stagger',12),
 frozen:entry('frozen',12),
 thaw:entry('thaw',12),
 knockdown:entry('knockdown',12,{shifts:true}),
 down:entry('down',12,{loop:true,shifts:true}),
 rise:entry('rise',12,{shifts:true}),
 defeat:entry('defeat',12,{shifts:true})
};
// Coordinates in caldera-idle.webp (529 x 306), left-facing source.
// These polygons follow the natural cracked basalt seams; each joint is
// backed with its own matching textured patch, never a solid-color hinge.
const P={
 body:[[84,111],[99,83],[121,71],[146,36],[186,0],[398,0],[425,46],[426,70],[430,112],[409,145],[390,162],[368,171],[349,187],[344,202],[315,218],[280,238],[242,228],[222,213],[211,190],[203,178],[191,165],[182,149],[164,176],[134,179],[113,151],[108,135],[91,116]],
 farUp:[[202,108],[219,124],[207,147],[178,171],[144,194],[116,203],[91,185],[89,163],[107,144],[140,128],[166,117]],
 farFore:[[116,168],[147,177],[140,202],[116,219],[90,229],[75,246],[47,260],[19,246],[15,231],[36,209],[45,187],[69,165],[87,158]],
 farHand:[[53,223],[84,231],[106,247],[132,254],[130,280],[112,301],[0,305],[0,260],[18,237],[35,229]],
 nearUp:[[319,65],[351,52],[386,54],[425,77],[441,107],[452,137],[437,160],[414,177],[381,170],[366,151],[338,130],[324,103]],
 nearFore:[[415,83],[445,70],[475,69],[490,91],[494,129],[508,147],[516,174],[511,207],[498,233],[467,245],[434,232],[404,218],[391,195],[386,174],[392,145],[405,116]],
 nearHand:[[418,206],[453,209],[483,202],[498,217],[516,235],[529,253],[529,306],[366,306],[365,269],[386,245],[401,226]],
 farThigh:[[224,171],[255,178],[275,199],[267,228],[239,244],[209,246],[185,229],[168,216],[170,195],[190,180]],
 farShin:[[186,220],[217,218],[247,234],[245,252],[228,269],[197,273],[180,252],[177,240]],
 farFoot:[[179,253],[211,251],[235,257],[241,278],[232,286],[140,286],[143,272],[161,260]],
 nearThigh:[[304,168],[332,171],[359,185],[377,207],[379,228],[365,245],[345,249],[321,235],[306,217],[294,200]],
 nearShin:[[333,228],[358,227],[373,240],[374,261],[360,277],[338,280],[314,272],[305,255],[310,240]],
 nearFoot:[[323,256],[350,252],[370,258],[385,270],[382,283],[302,285],[297,271],[312,262]]
};
const J={far:{s:[188,139],e:[103,180],w:[58,235],hip:[231,192],k:[204,231],a:[206,260]},
 near:{s:[353,103],e:[419,161],w:[447,221],hip:[320,191],k:[352,231],a:[344,264]}};
const O=[268,204],CORE=[266,177];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const rotate=(a,d)=>[a[0]*Math.cos(rad(d))-a[1]*Math.sin(rad(d)),a[0]*Math.sin(rad(d))+a[1]*Math.cos(rad(d))];
const transform=(a,o,at,d)=>add(at,rotate(sub(a,o),d));
function poly(c,p){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function part(c,img,key,o,at,d){c.save();c.translate(...at);c.rotate(rad(d));c.translate(-o[0],-o[1]);poly(c,P[key]);c.clip();c.drawImage(img,0,0);c.restore();}
function joint(c,img,src,dst,r){c.save();c.beginPath();c.ellipse(...dst,r,r*.86,0,0,TAU);c.clip();c.drawImage(img,src[0]-r,src[1]-r,r*2,r*2,dst[0]-r,dst[1]-r,r*2,r*2);c.restore();}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,t,r+1,b+1];}
const neutral={lean:0,bob:0,shift:0,fa:0,fe:0,fh:0,na:0,ne:0,nh:0,fl:0,fk:0,nl:0,nk:0,fall:0,glow:0,dim:0};
const mix=(a,b,q)=>Object.fromEntries(Object.keys(neutral).map(k=>[k,lerp(a[k]??0,b[k]??0,q)]));
function phase(m,i){return i<=m.tell[1]?[0,i/(m.tell[1]||1)]:i<=m.active[1]?[1,(i-m.active[0])/Math.max(1,m.active[1]-m.active[0])]:[2,(i-m.recover[0])/Math.max(1,m.recover[1]-m.recover[0])];}
const coil={lean:12,bob:14,fa:-9,fe:16,fh:-8,na:13,ne:-15,nh:10,fl:19,fk:-30,nl:-21,nk:31};
const raise={lean:13,bob:-13,fa:100,fe:27,fh:10,na:-115,ne:-45,nh:-10,fl:8,fk:-11,nl:-12,nk:15};
const slap={lean:-14,bob:22,fa:20,fe:28,fh:-20,na:104,ne:-30,nh:-12,fl:-18,fk:20,nl:14,nk:-14,shift:-6};
const bound={lean:-16,bob:0,fa:28,fe:40,fh:-19,na:102,ne:12,nh:-30,fl:-54,fk:35,nl:-55,nk:28,shift:-10};
const tucked={lean:25,bob:38,fa:44,fe:-75,fh:18,na:57,ne:112,nh:25,fl:61,fk:-75,nl:-64,nk:87,fall:17,dim:.05};
const fallen={lean:12,bob:6,fa:-7,fe:22,fh:-10,na:81,ne:25,nh:-16,fl:-35,fk:37,nl:-33,nk:45,fall:-13,dim:.18};
function pose(k,i,m){
 const t=i/(m.frames-1),ph=i/m.frames*TAU,s=Math.sin(ph),co=Math.cos(ph);
 let v={...neutral};
 if(k==='idle'){Object.assign(v,{lean:1.4*s,bob:2*co,fa:4.8*s,fe:5*co,fh:-2*s,na:-4.8*s,ne:4.5*co,nh:2*s,fl:2*s,fk:-3*co,nl:-2*s,nk:3*co,glow:.05+.025*co});}
 else if(k==='pools'||k==='beam'){
  const [p,u]=phase(m,i),charge={...coil,lean:5,fa:-12,fe:9,na:11,ne:-9,bob:9,fl:5,fk:-8,nl:-5,nk:8,glow:.68};
  const emit={lean:-5,fa:8,fe:5,fh:-2,na:-7,ne:5,nh:3,fl:-3,fk:4,nl:3,nk:-4,glow:1};
  if(p===0)v=mix(neutral,charge,smooth(u));
  else if(p===1){const pulse=k==='pools'?[1,.55,.18,.05][(i-m.active[0])%4]:.82+.18*Math.sin(u*TAU*2);v=mix(charge,emit,pulse);v.glow=.68+.32*pulse;if(k==='pools'){const j=i-m.active[0],beat=Math.floor(j/4),wave=Math.sin(j*1.37);v.fa+=12*wave+beat*3;v.fe-=10*wave;v.na-=9*wave+beat*4;v.ne+=8*Math.cos(j*.82);v.lean+=4*Math.sin(j*.59);v.fh+=6*Math.cos(j);}}
  else v=mix(k==='pools'?charge:emit,neutral,smooth(u));
 }else if(k==='slap'){
  const [p,u]=phase(m,i);
  if(p===0)v=mix(neutral,raise,smooth(u));
  else if(p===1){const follow={...slap,lean:-9,na:92,ne:-22,fa:12,fe:20,bob:17};v=mix(slap,follow,smooth(u));}
  else v=mix({...slap,na:92,ne:-22,lean:-9},neutral,smooth(u));
 }else if(k==='bound'){
  const [p,u]=phase(m,i);
  if(p===0)v=mix(neutral,coil,smooth(u));
  else if(p===1){
   const mid={...bound,lean:-8,fa:18,fe:14,na:88,ne:17,fl:-61,fk:20,nl:-49,nk:55};
   const land={...slap,lean:-8,na:83,ne:-15,bob:17};
   v=u<.56?mix(bound,mid,smooth(u/.56)):mix(mid,land,smooth((u-.56)/.44));
  }else v=mix({...slap,lean:-8,na:83,ne:-15,bob:17},neutral,smooth(u));
 }else if(k==='roll'){
  const [p,u]=phase(m,i);
  if(p===0)v=mix(neutral,tucked,smooth(u));
  else if(p===2)v=mix(tucked,neutral,smooth(u));
 }else if(k==='hurt'){
  v=mix(neutral,{lean:15,fa:9,fe:-12,na:-17,ne:18,fl:9,fk:-12,nl:-10,nk:14,bob:7,glow:.15},(1-t)*Math.cos(t*Math.PI/2));
 }else if(k==='stagger'){
  const q=(1-t)*Math.cos(i*.8);v=mix(neutral,{lean:26,fa:-18,fe:20,na:-43,ne:29,fl:11,fk:-21,nl:-10,nk:19,bob:18},q);v.bob=18*Math.abs(q);
 }else if(k==='frozen'||k==='thaw'){
  const q=k==='frozen'?smooth(t):1-smooth(t);v=mix(neutral,{lean:7,bob:9,fa:-9,fe:10,na:-10,ne:13,fl:4,nl:-4,glow:-.55},q);v.fe+=3*Math.sin(i*.9)*(1-q);v.ne-=3*Math.sin(i*1.2)*(1-q);
 }else if(k==='knockdown'||k==='down'||k==='rise'||k==='defeat'){
  const q=k==='knockdown'?smooth(t):k==='rise'?1-smooth(t):k==='defeat'?smooth(t):1;
  v=mix(neutral,fallen,q);v.fa+=k==='down'?3.5*s:4*Math.sin(i*.9)*q*(1-q);v.na+=k==='down'?4*co:0;v.fe+=k==='down'?3*co:0;v.ne+=k==='down'?4*s:0;v.dim=k==='defeat'?.5*q:.12*q;
 }
 return v;
}
function renderRig(img,k,i,m){
 const v=pose(k,i,m),raw=createCanvas(920,780),c=raw.getContext('2d'),ox=460,oy=365,root=add(O,[v.shift,v.bob]),body=a=>transform(a,O,root,v.lean);
 c.translate(ox,oy);c.scale(-S,S);c.rotate(rad(v.fall));c.translate(-O[0],-O[1]);
 function leg(tag){const j=J[tag],f=tag==='far',a=f?v.fl:v.nl,b=f?v.fk:v.nk,h=body(j.hip),kn=transform(j.k,j.hip,h,a),ank=transform(j.a,j.k,kn,a+b);
  joint(c,img,j.hip,h,19);part(c,img,tag+'Thigh',j.hip,h,a);joint(c,img,j.k,kn,13);part(c,img,tag+'Shin',j.k,kn,a+b);joint(c,img,j.a,ank,11);part(c,img,tag+'Foot',j.a,ank,f?v.fl*.3:v.nl*.3);}
 function arm(tag){const j=J[tag],f=tag==='far',a=v.lean+(f?v.fa:v.na),b=a+(f?v.fe:v.ne),h=body(j.s),el=transform(j.e,j.s,h,a),wr=transform(j.w,j.e,el,b);
  joint(c,img,j.s,h,25);part(c,img,tag+'Up',j.s,h,a);joint(c,img,j.e,el,23);part(c,img,tag+'Fore',j.e,el,b);joint(c,img,j.w,wr,23);part(c,img,tag+'Hand',j.w,wr,b+(f?v.fh:v.nh));return wr;}
 leg('far');leg('near');const far=arm('far');part(c,img,'body',O,root,v.lean);const near=arm('near');
 // Retain chest detail; only light the existing molten cavity during its attacks.
 if(v.glow){const center=body(CORE),g=c.createRadialGradient(center[0],center[1],3,center[0],center[1],42);
  if(v.glow>0){g.addColorStop(0,'rgba(255,215,116,'+v.glow*.5+')');g.addColorStop(.46,'rgba(255,91,13,'+v.glow*.42+')');g.addColorStop(1,'rgba(255,80,0,0)');}
  else{g.addColorStop(0,'rgba(32,24,20,'+(-v.glow)+')');g.addColorStop(1,'rgba(32,24,20,0)');}
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(center[0]-42,center[1]-42,84,84);c.restore();}
 c.resetTransform();const b=bounds(raw),dx=CX-ox,dy=BASE-b[3],out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 if(v.dim){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(38,25,22,'+v.dim+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}
 const map=a=>{const q=rotate(sub(a,O),v.fall);return [Math.round(CX-S*q[0]),Math.round(oy+S*q[1]+dy)];};
 return {out,core:map(body(CORE)),hands:[map(far),map(near)]};
}
// Pose-specific reference keys are the approved raise, slap and leap artwork.
// Local mesh controls independently move the wrists, head, shoulders and rear
// legs on these keys. Texture is sampled directly (not generated or redrawn as
// a different creature). Shared triangle edges overlap slightly to avoid seams.
function triangle(c,img,src,dst){
 const [a,b,z]=src,[A,B,Z]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=z[0]-a[0],vy=z[1]-a[1],det=ux*vy-uy*vx;
 const U=sub(B,A),V=sub(Z,A),xx=(U[0]*vy-V[0]*uy)/det,xy=(U[1]*vy-V[1]*uy)/det,yx=(V[0]*ux-U[0]*vx)/det,yy=(V[1]*ux-U[1]*vx)/det;
 c.save();const mid=[(A[0]+B[0]+Z[0])/3,(A[1]+B[1]+Z[1])/3];poly(c,dst.map(q=>[q[0]+(q[0]-mid[0])*.012,q[1]+(q[1]-mid[1])*.012]));c.clip();
 c.transform(xx,xy,yx,yy,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();
}
function renderKey(img,key,t,collapse=0){
 const dims={raise:[235,212],slap:[334,157],leap:[325,137],coil:[285,154]}[key],iw=img.width,ih=img.height;
 const raw=createCanvas(840,590),c=raw.getContext('2d'),origin=420,top=130,w=dims[0]*216/166,h=dims[1]*216/166;
 const phase=t*TAU,front=Math.sin(phase),bend=Math.sin(phase*.75),step=Math.cos(phase);
 function v(x,y){const u=x/iw,n=y/ih,arm=Math.exp(-(((u-.15)/.24)**2))*Math.max(0,(n-.22)/.78),rear=Math.exp(-(((u-.87)/.16)**2))*Math.max(0,(n-.25)/.75),head=Math.exp(-(((u-.43)/.27)**2))*Math.max(0,1-n);
  let dx=arm*(key==='raise'?14:24)*front-rear*13*step+head*5*bend;
  let dy=arm*(key==='raise'?16:13)*step-rear*18*front+head*8*bend;
  if(key==='raise'){dx+=Math.sin(u*Math.PI*2)*12*(1-n)*front;dy-=22*(1-n)*Math.abs(front);}
  if(key==='leap'){dx-=arm*15*bend;dy+=rear*12*step;}
  if(collapse){dy+=collapse*(head*72+Math.sin(u*Math.PI)*Math.max(0,1-n)*48);dx+=collapse*(u-.5)*24;}
  return [origin-(u-.49)*w-dx,top+n*h+dy];
 }
 const nx=8,ny=6;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const A=[i*iw/nx,j*ih/ny],B=[(i+1)*iw/nx,j*ih/ny],C=[(i+1)*iw/nx,(j+1)*ih/ny],D=[i*iw/nx,(j+1)*ih/ny];
  for(const tri of [[A,B,C],[A,C,D]])triangle(c,img,tri,tri.map(p=>v(...p)));
 }
 const b=bounds(raw),out=createCanvas(W,H),d=out.getContext('2d'),dx=CX-origin,dy=BASE-b[3];d.drawImage(raw,dx,dy);
 if(collapse){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(26,17,15,'+collapse*.35+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}
 const q=v(iw*.52,ih*.60);return {out,core:[q[0]+dx,q[1]+dy],hands:[]};
}
// The compact curled silhouette is the original, approved roll pose, at its
// original 156 x 152 world dimensions. Each spin cel shows a separate angle.
function renderBall(img,i,m){
 const raw=createCanvas(W,H),c=raw.getContext('2d'),ang=i/m.frames*TAU;
 const w=156*216/166,h=152*216/166;
 c.translate(CX,H/2);c.rotate(ang);c.scale(-1,1);c.drawImage(img,-w/2,-h/2,w,h);
 const b=bounds(raw),out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,0,BASE-b[3]);return {out,core:[CX,BASE-h/2],hands:[]};
}
(async()=>{
 fs.mkdirSync(DEST,{recursive:true});
 const selected=process.argv[2];
 if(!selected){
  const {spawnSync}=require('node:child_process');let idleHeight=0;
  for(const k of Object.keys(moves)){const r=spawnSync(process.execPath,[__filename,k],{stdio:'inherit'});if(r.status!==0)throw Error(k+' worker failed');const file=path.join(DEST,'.'+k+'.json'),meta=JSON.parse(fs.readFileSync(file));moves[k]=meta.move;if(k==='idle')idleHeight=meta.height;fs.unlinkSync(file);}
  fs.writeFileSync(path.join(DEST,'manifest.json'),JSON.stringify({creature:'caldera-brute',cell:[W,H],centerX:CX,baseline:BASE,idleHeight,scale:166/idleHeight,motionCheck:true,moves},null,2)+'\n');return;
 }
 const k=selected,m=moves[k];if(!m)throw Error('unknown sheet '+k);
 const art=await loadImage(path.join(D,'caldera-idle.webp')),ball=await loadImage(path.join(D,'caldera-roll.webp'));
 const keys=Object.fromEntries(await Promise.all(['raise','slap','leap','coil'].map(async k=>[k,await loadImage(path.join(D,'caldera-'+k+'.webp'))])));
 const cv=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=cv.getContext('2d');m.anchors=[];let height;
 for(let i=0;i<m.frames;i++){
  let f=k==='roll-spin'?renderBall(ball,i,m):k==='roll'&&i>=m.active[0]&&i<=m.active[1]?renderBall(ball,i-m.active[0],{frames:12}):renderRig(art,k,i,m);
  if(k==='slap'){
   if(i>=4&&i<=5)f=renderKey(keys.raise,'raise',.17+(i-4)*.17);
   if(i>=6&&i<=13)f=renderKey(keys.slap,'slap',.04+(i-6)*.103);
  }
  if(k==='bound'){
   if(i>=6&&i<=9)f=renderKey(keys.slap,'slap',.03+(i-6)*.11);
   if(i>=10&&i<=16)f=renderKey(keys.leap,'leap',.05+(i-10)*.116);
   if(i>=17&&i<=19)f=renderKey(keys.slap,'slap',.3+(i-17)*.18);
  }
  if(k==='knockdown'&&i>=5)f=renderKey(keys.slap,'slap',i*.08,.4+(i-5)*.09);
  if(k==='down')f=renderKey(keys.slap,'slap',i/12,.94+.04*Math.sin(i/12*TAU));
  if(k==='rise'&&i<6)f=renderKey(keys.slap,'slap',i*.15,1-i*.15);
  if(k==='defeat'&&i>=5)f=renderKey(keys.slap,'slap',i*.08,.42+(i-5)*.095);
  const b=bounds(f.out);if(i===0)height=b[3]-b[1];if(b[0]<4||b[1]<4||b[2]>W-4||b[3]>H-4)throw Error(k+' '+i+' bounds '+b);
  c.drawImage(f.out,i%6*W,Math.floor(i/6)*H);m.anchors.push({core:f.core,hands:f.hands});
 }
 fs.writeFileSync(path.join(DEST,m.file),cv.toBuffer('image/png'));
 fs.writeFileSync(path.join(DEST,'.'+k+'.json'),JSON.stringify({move:m,height}));console.log(k,m.frames,height);
})().catch(e=>{console.error(e);process.exitCode=1});
