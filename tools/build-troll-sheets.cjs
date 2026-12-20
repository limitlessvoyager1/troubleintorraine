// Recovered December 19 attack drawings and new articulated cels from the
// approved embedded Troll art. Reproduction: node tools/build-troll-sheets.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),out=path.join(root,'assets/troll'),source=path.resolve(__dirname,'../art-briefs/troll-source');
const W=488,H=448,CX=244,BASE=424,S=.6962,TAU=Math.PI*2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),e=t=>{t=cl(t);return t*t*(3-2*t)};
const entry=(k,n=12,opt={})=>({file:k+'.png',frames:n,cols:6,shifts:true,...opt});
const moves={idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),charge:entry('charge',12,{loop:true}),swing:entry('swing',12,{tell:[0,5],active:[6,8],recover:[9,11],hit:6}),bash:entry('bash',12,{tell:[0,2],active:[3,9],recover:[10,11],hit:3,hits:[3,6,9]}),belly:entry('belly',18,{tell:[0,5],active:[6,12],recover:[13,17],hit:8}),hurt:entry('hurt',6,{short:true}),stagger:entry('stagger'),fall:entry('fall'),down:entry('down',12,{loop:true}),rise:entry('rise'),frozen:entry('frozen'),thaw:entry('thaw'),defeat:entry('defeat')};
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,t,r+1,b+1];}
function normalized(cv,x,scale=1){const box=bounds(cv),w=cv.width,h=cv.height,board=createCanvas(W,H),c=board.getContext('2d');const left=CX-x*scale,top=BASE-box[3]*scale;c.drawImage(cv,left,top,w*scale,h*scale);const b=bounds(board);if(b[0]<4||b[1]<4||b[2]>W-4||b[3]>H-4)throw Error('edge '+b+' source '+box);return {board,b};}
function clean(cv){const c=cv.getContext('2d'),{width:w,height:h}=cv,im=c.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){if(d[i]>95&&d[i]>1.55*d[i+1]&&d[i]>1.7*d[i+2])d[i+3]=0;}
 // Remove disconnected chroma-key flecks; keep components connected to the main body.
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let best=[];
 for(let i=0;i<w*h;i++){if(seen[i]||d[i*4+3]<=18)continue;let head=0,tail=1;queue[0]=i;seen[i]=1;while(head<tail){const p=queue[head++],x=p%w,y=Math.floor(p/w);for(const q of [x?p-1:-1,x<w-1?p+1:-1,y?p-w:-1,y<h-1?p+w:-1]){if(q>=0&&!seen[q]&&d[q*4+3]>18){seen[q]=1;queue[tail++]=q;}}}if(tail>best.length)best=Array.from(queue.subarray(0,tail));}
 const keep=new Uint8Array(w*h);for(const i of best)keep[i]=1;for(let i=0;i<w*h;i++)if(!keep[i])d[i*4+3]=0;c.putImageData(im,0,0);}
function rawMove(im,i,k){const cw=362,ch=362,x=i%4*cw,y=Math.floor(i/4)*ch,cv=createCanvas(cw,ch);cv.getContext('2d').drawImage(im,x,y,cw,ch,0,0,cw,ch);clean(cv);const centers=k==='swing'?[156,190,201,198,203,200,188,196,176,170,161,158]:[150,172,177,188,154,161,183,175,162,184,173,153];return normalized(cv,centers[i],k==='swing'?1.075:1.145);}
function loadLegacy(){const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),scripts=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(root,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];const ctx={};vm.runInNewContext(scripts.split('const $=q=>')[0]+'\nthis.troll=ASSETS.troll;',ctx);return ctx.troll;}
const pose=(k,i,n)=>{const t=i/(n-1),ph=i/n*TAU,s=Math.sin(ph),co=Math.cos(ph);
 let v={key:'idle',lean:0,arm:0,leg:0,hip:0,head:0,compress:0,roll:0,dim:0,phase:ph};
 if(k==='idle'){v.arm=5*s;v.head=3*co;v.hip=3*s;v.compress=2*co;}
 if(k==='walk'){v.key=['walk0','walk0','walk1','walk1','walk2','walk2','walk0','walk0','walk1','walk1','walk2','walk2'][i];v.leg=15*s;v.arm=6*co;v.hip=4*co;v.head=2*s;v.compress=2*Math.cos(2*ph);}
 if(k==='charge'){v.key=i%6<3?'run0':'run1';v.leg=18*s;v.arm=12*co;v.lean=4*s;v.compress=5*Math.cos(ph*2);}
 if(k==='belly'){if(i<6){v.key=i<3?'idle':'bash0';v.compress=10*e(t*3);v.lean=-9*e(t*3);v.head=8*e(t*3);v.arm=-12*e(t*3);}
  else if(i<8){v.key=i===6?'run0':'run1';v.leg=18*co;v.lean=8;}
  else if(i<=12){v.key='belly';v.lean=7-4*(i-8);v.arm=14*Math.sin(i*.9);v.hip=8*s;v.compress=9*co;}
  else {v.key=i<16?'bash3':'idle';v.lean=-10*(1-e((i-13)/4));v.arm=9*s;v.compress=4*co;}}
 if(k==='hurt'){const u=1-t;v.lean=-13*u;v.arm=19*u;v.hip=12*u;v.head=-9*u;v.compress=10*u;}
 if(k==='stagger'){v.key=i<7?'stagger':'bash0';v.lean=13*(1-t)*Math.cos(i*.75);v.arm=14*s;v.head=7*co;v.compress=7*s;v.leg=6*co;}
 if(k==='fall'||k==='rise'||k==='defeat'||k==='down'){const u=k==='fall'||k==='defeat'?e(t):k==='rise'?1-e(t):1;v.key=k==='rise'&&i>=7&&i<=9?'stagger':'idle';v.roll=90*u;v.leg=18*Math.sin(t*Math.PI)*u+(k==='down'?7*s:0);v.arm=15*Math.sin((t+.15)*Math.PI)*u+(k==='down'?8*co:0);v.head=6*s;v.compress=5*s;v.dim=k==='defeat'?.18*t:0;}
 if(k==='frozen'){v.lean=-5*e(t);v.arm=9*(1-t)*Math.sin(i*.5);v.head=3*co;v.hip=5*s;v.compress=4*co;}
 if(k==='thaw'){v.lean=8*(1-t)*Math.cos(i*.6);v.arm=13*(1-t)*Math.sin(i*.75);v.head=6*s;v.hip=5*co;v.compress=6*(1-t);}
 return v;};
// Piecewise-affine mesh. Branches of the mesh move independent lower legs,
// club arm, head and hips; no copied/translated raster frame is emitted.
function tri(c,img,src,dst){const [a,b,z]=src,[A,B,Z]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=z[0]-a[0],vy=z[1]-a[1],det=ux*vy-uy*vx;
 const U=[B[0]-A[0],B[1]-A[1]],V=[Z[0]-A[0],Z[1]-A[1]],xx=(U[0]*vy-V[0]*uy)/det,xy=(U[1]*vy-V[1]*uy)/det,yx=(V[0]*ux-U[0]*vx)/det,yy=(V[1]*ux-U[1]*vx)/det;
 c.save();const mx=(A[0]+B[0]+Z[0])/3,my=(A[1]+B[1]+Z[1])/3;c.beginPath();for(let i=0;i<3;i++){const [x,y]=dst[i];const X=x+(x-mx)*.025,Y=y+(y-my)*.025;i?c.lineTo(X,Y):c.moveTo(X,Y);}c.closePath();c.clip();c.transform(xx,xy,yx,yy,A[0]-xx*a[0]-yx*a[1],A[1]-xy*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();}
function mesh(c,img,v,anchor){const w=img.width,h=img.height;function map(x,y){const n=y/h,leg=cl((n-.60)/.35),club=cl((anchor-x)/(.55*w))*cl((n-.23)/.35),head=cl((.36-n)/.36),side=Math.tanh((x-anchor)/20);return [x+v.leg*leg*side+v.arm*club+v.hip*Math.sin(n*Math.PI)+v.head*head,v.compress*Math.sin(n*Math.PI)+y+v.leg*.25*leg*Math.sin((x-anchor)*.05)+v.arm*.4*club];}
 for(let iy=0;iy<10;iy++)for(let ix=0;ix<10;ix++){const a=[ix*w/10,iy*h/10],b=[(ix+1)*w/10,iy*h/10],d=[ix*w/10,(iy+1)*h/10],z=[(ix+1)*w/10,(iy+1)*h/10];for(const tr of [[a,b,z],[a,z,d]])tri(c,img,tr,tr.map(p=>map(...p)));}}
function legacyFrame(keys,imgs,k,i,m){const v=pose(k,i,m.frames),meta=keys[v.key],im=imgs[v.key],raw=createCanvas(720,720),c=raw.getContext('2d'),ox=360,oy=350,sc=meta.scale/S;
 c.translate(ox,oy);c.scale(-sc,sc);c.rotate((v.lean+v.roll)*Math.PI/180);c.translate(-meta.px,-meta.py);mesh(c,im,v,meta.px);
 c.resetTransform();const box=bounds(raw),falling=['fall','rise','down','defeat'].includes(k);const f=normalized(raw,falling?(box[0]+box[2])/2:ox);if(v.dim){const d=f.board.getContext('2d');d.globalCompositeOperation='source-atop';d.fillStyle='rgba(25,22,14,'+v.dim+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}return f;}
(async()=>{fs.mkdirSync(out,{recursive:true});const keys=loadLegacy(),imgs={};for(const [k,v] of Object.entries(keys))imgs[k]=await loadImage(Buffer.from(v.src.split(',')[1],'base64'));
 const sources={swing:await loadImage(path.join(source,'club-swing-original.png')),bash:await loadImage(path.join(source,'triple-bash-original.png'))};let idleHeight=0;
 for(const [k,m] of Object.entries(moves)){const sheet=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=sheet.getContext('2d');m.bounds=[];for(let i=0;i<m.frames;i++){const f=sources[k]?rawMove(sources[k],i,k):legacyFrame(keys,imgs,k,i,m);if(k==='idle'&&!i)idleHeight=f.b[3]-f.b[1];m.bounds.push(f.b);c.drawImage(f.board,i%6*W,Math.floor(i/6)*H);}fs.writeFileSync(path.join(out,m.file),sheet.toBuffer('image/png'));console.log(k,m.frames);}
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'troll',cell:[W,H],centerX:CX,baseline:BASE,idleHeight,scale:S,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
