// Offline textured spine rig for the existing Poison Spitter design.
// Rebuild: node tools/build-spitter-sheets.cjs
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const assets=path.resolve(__dirname,'../dist/assets'),dest=path.join(assets,'spitter');
const CW=416,CH=248,CX=192,BASE=230,S=1.45,TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const rest=[[-80,3],[-62,6],[-45,4],[-34,10],[-42,21],[-32,31],[-13,34],[5,31],[13,22],[5,13],[-15,11],[-33,16],[-28,25],[-9,31],[9,37],[14,51],[7,70],[-8,88],[-12,105],[-6,119],[9,128],[17,129]];
const low=rest.map((_,i)=>{const t=i/(rest.length-1);return [-91+t*145,5+7*Math.sin(t*TAU*2)**2+8*t]});
const bite=[[-74,3],[-57,5],[-44,6],[-36,10],[-39,19],[-27,28],[-10,30],[3,27],[10,20],[2,12],[-15,10],[-29,17],[-21,24],[-9,30],[3,37],[8,45],[14,51],[22,54],[29,53],[36,50],[42,47],[48,44]];
const coil=rest.map(([x,y],i)=>i<15?[x*.88,y*.93]:[x-18*(i-14)/7,y-27*(i-14)/7]);
const spit=rest.map(([x,y],i)=>i<15?[x,y]:[x+5*(i-14)/7,y-16*(i-14)/7]);
const whip=rest.map(([x,y],i)=>i<9?[lerp(126,-16,i/8),lerp(42,16,i/8)+10*Math.sin(i/8*Math.PI)]:[x-13,y*.83]);
const fallen=low.map(([x,y],i)=>[x*.96,y*.45+Math.sin(i*.7)*2+2]);
function blend(a,b,t){return a.map(([x,y],i)=>[lerp(x,b[i][0],t),lerp(y,b[i][1],t)]);}
function distort(a,phase,amp,which='idle'){
 return a.map(([x,y],i)=>{const t=i/(a.length-1);
 return which==='slither'?[x+amp*1.1*Math.sin(phase-t*TAU*2.2)*Math.sin(Math.PI*t),y+amp*Math.sin(phase-t*TAU*2.2)*Math.sin(Math.PI*t)]
 :[x+amp*Math.sin(phase-t*2.3)*t*t,y+amp*.35*Math.cos(phase-t*2)*t*t];});
}
const attack=(name,frames=12)=>({file:name+'.png',frames,cols:6,tell:[0,4],active:[5,7],recover:[8,11],hit:5,shifts:true});
const sequence={
 idle:{file:'idle.png',frames:12,cols:6,loop:true},
 slither:{file:'slither.png',frames:12,cols:6,loop:true,shifts:true},
 rear:{file:'rear.png',frames:12,cols:6,shifts:true},
 drop:{file:'drop.png',frames:12,cols:6,shifts:true},
 bite:attack('bite'),whip:attack('whip'),spit:{file:'spit.png',frames:12,cols:6,tell:[0,4],active:[5,7],recover:[8,11],launch:5,shifts:true},
 hurt:{file:'hurt.png',frames:12,cols:6,shifts:true},
 'hurt-low':{file:'hurt-low.png',frames:12,cols:6,shifts:true},
 frozen:{file:'frozen.png',frames:12,cols:6,shifts:true},
 defeat:{file:'defeat.png',frames:12,cols:6,shifts:true},
 'defeat-low':{file:'defeat-low.png',frames:12,cols:6,shifts:true}
};
function makePose(k,i){
 const u=i/11,p=i/12*TAU;
 if(k==='idle')return [distort(rest,p,4.6),.025];
 if(k==='slither')return [distort(low,p,4.5,'slither'),.015];
 if(k==='rear')return [blend(low,rest,smooth(u)),.015];
 if(k==='drop')return [blend(rest,low,smooth(u)),.015];
 if(k==='bite'){
  const v=[0,.24,.52,.78,1,1,.86,.65,.47,.26,.10,0][i];
  return [i<5?blend(rest,coil,v):i<8?blend(rest,bite,v):blend(rest,bite,v),[.025,.12,.30,.58,.95,.04,.27,.32,.20,.12,.05,.025][i]];
 }
 if(k==='whip'){
  const w=[0,.18,.40,.66,.9,1,.83,.69,.48,.26,.10,0][i];
  // Coil the tail back before it lashes across the front.
  const wind=rest.map(([x,y],j)=>j<7?[x+8*w*Math.sin(j*.6),y+52*w*(1-j/7)]:[x-5*w,y-6*w]);
  return [i<5?wind:blend(rest,whip,w),.025+.13*w];
 }
 if(k==='spit'){
  const w=[0,.22,.42,.72,.99,1,.85,.64,.43,.24,.09,0][i];
  return [i<5?blend(rest,coil,w*.65):blend(rest,spit,w),[.025,.08,.21,.36,.66,.99,.75,.49,.28,.15,.07,.025][i]];
 }
 if(k==='hurt'||k==='hurt-low'){
  const a=k==='hurt'?rest:low,b=k==='hurt'?low:fallen;
  return [distort(blend(a,b,k==='hurt'?smooth(u):Math.sin(Math.PI*u)*.55),i*.86,10*(1-u),k==='hurt-low'?'slither':'idle'),.02+.48*Math.sin(Math.PI*u)];
 }
 if(k==='frozen')return [distort(low,p,1.7,'slither'),.015];
 if(k==='defeat'||k==='defeat-low')return [distort(blend(k==='defeat'?rest:low,fallen,smooth(u)),i*.95,5*Math.sin(Math.PI*u),'slither'),.035+.26*Math.sin(Math.PI*u)];
 throw Error(k);
}
function curve(pts){
 const samples=[];
 for(let i=0;i<pts.length-1;i++){
  const a=pts[Math.max(i-1,0)],b=pts[i],c=pts[i+1],d=pts[Math.min(i+2,pts.length-1)];
  const n=Math.max(3,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*S/3));
  for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t*t2;
   samples.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)));
  }
 }
 samples.push(pts.at(-1));return samples;
}
function texFrom(im){
 const cv=createCanvas(im.width,im.height),c=cv.getContext('2d');c.drawImage(im,0,0);const pix=c.getImageData(0,0,im.width,im.height).data;
 // Straighten the existing scaled body, retaining dark blue scales and the chartreuse zigzag.
 const n=288,h=44,tex=createCanvas(n,h),ctx=tex.getContext('2d'),data=ctx.createImageData(n,h);
 for(let x=0;x<n;x++){const sx=60+x,ys=[];
  for(let y=0;y<im.height;y++)if(pix[(y*im.width+sx)*4+3]>180)ys.push(y);
  const lo=ys[0],hi=ys.at(-1);
  for(let y=0;y<h;y++){
   const v=clamp(Math.round(lerp(lo,hi,y/(h-1))),0,im.height-1),q=(v*im.width+sx)*4,o=(y*n+x)*4;
   for(let z=0;z<3;z++)data.data[o+z]=pix[q+z];
   data.data[o+3]=Math.round(255*clamp(Math.min(y,h-1-y)/1.1,0,1));
  }
 }
 ctx.putImageData(data,0,0);return tex;
}
function drawPose(tex,head,pts,jaw){
 const cv=createCanvas(CW,CH),c=cv.getContext('2d'),sp=curve(pts);
 let dist=0;const lengths=sp.map((p,i)=>{if(i)dist+=Math.hypot(p[0]-sp[i-1][0],p[1]-sp[i-1][1]);return dist;});
 const coords=sp.map(([x,y])=>[CX+x*S,BASE-y*S]),len=sp.length;
 // A connected ribbon mesh uses shared cross-section vertices and inverse
 // texture mapping. All cross-sections overlap only where the coil overlaps.
 const texture=tex.getContext('2d').getImageData(0,0,tex.width,tex.height).data;
 const img=c.createImageData(CW,CH),data=img.data;
 const pairs=coords.map((p,i)=>{
  const a=coords[Math.max(0,i-1)],b=coords[Math.min(len-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  const z=lengths[i]/dist,w=S*(z<.19?lerp(1.4,21,z/.19):z<.65?lerp(21,30,(z-.19)/.46):lerp(30,18.0,(z-.65)/.35));
  return [[p[0]+dy/l*w/2,p[1]-dx/l*w/2],[p[0]-dy/l*w/2,p[1]+dx/l*w/2]];
 });
 function raster(a,b,d,uv0,uv1,uv2){
  const bx=b[0]-a[0],by=b[1]-a[1],dx=d[0]-a[0],dy=d[1]-a[1],det=bx*dy-by*dx;
  if(Math.abs(det)<.001)return;
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1])));y<=Math.min(CH-1,Math.ceil(Math.max(a[1],b[1],d[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0])));x<=Math.min(CW-1,Math.ceil(Math.max(a[0],b[0],d[0])));x++){
   const px=x+.5-a[0],py=y+.5-a[1],u=(px*dy-py*dx)/det,v=(bx*py-by*px)/det;
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   const sx=(uv0[0]+u*(uv1[0]-uv0[0])+v*(uv2[0]-uv0[0]))%(tex.width*2-2),sy=clamp(uv0[1]+u*(uv1[1]-uv0[1])+v*(uv2[1]-uv0[1]),0,tex.height-1);
   const qx=sx>=tex.width?tex.width*2-2-sx:sx,ix=Math.floor(qx),iy=Math.floor(sy),fx=qx-ix,fy=sy-iy;
   const out=(y*CW+x)*4;let alpha=0,r=0,g=0,bl=0;
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const q=(Math.min(tex.height-1,iy+j)*tex.width+Math.min(tex.width-1,ix+i))*4,w=(i?fx:1-fx)*(j?fy:1-fy)*texture[q+3];
    alpha+=w;r+=w*texture[q];g+=w*texture[q+1];bl+=w*texture[q+2];
   }
   if(alpha<1)continue;const edge=.77+.23*Math.sin(sy/(tex.height-1)*Math.PI);
   const old=data[out+3],mix=old*(1-alpha/255),tot=alpha+mix;
   data[out]=(r*edge+mix*data[out])/tot;data[out+1]=(g*edge+mix*data[out+1])/tot;data[out+2]=(bl*edge+mix*data[out+2])/tot;data[out+3]=tot;
  }
 }
 for(let i=1;i<len;i++){
  const [a,b]=pairs[i-1],[d,e]=pairs[i],u=lengths[i-1]*1.6,v=lengths[i]*1.6,h=tex.height-1;
  raster(a,b,d,[u,0],[u,h],[v,0]);raster(b,e,d,[u,h],[v,h],[v,0]);
 }
 c.putImageData(img,0,0);
 // The head is sampled from the approved open-mouth artwork, with its lower
 // half closing via independently resampling the jaw rather than scaling the head.
 const hc=createCanvas(118,76),hx=hc.getContext('2d');
 hx.drawImage(head,255,0,118,27,0,0,118,27);
 hx.drawImage(head,255,27,118,49,0,27,118,49*(.14+.86*jaw));
 // Feather the root only; the rest retains the original painted teeth and eye.
 hx.globalCompositeOperation='destination-in';
 const gr=hx.createLinearGradient(0,0,19,0);gr.addColorStop(0,'transparent');gr.addColorStop(1,'black');hx.fillStyle=gr;hx.fillRect(0,0,118,76);
 const p=coords.at(-1),prev=coords.at(-3),a=clamp(Math.atan2(p[1]-prev[1],p[0]-prev[0]),-.62,.62);
 c.save();c.translate(...p);c.rotate(a);const scale=S*.40;c.drawImage(hc,-16*scale,-20*scale,118*scale,76*scale);c.restore();
 const mouth=[(p[0]-CX)/S+38*Math.cos(a),(BASE-p[1])/S-38*Math.sin(a)];
 // Register the grounded belly, never rescale the sprite.
 const image=c.getImageData(0,0,CW,CH);let yMax=0;
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)if(image.data[(y*CW+x)*4+3]>24)yMax=y;
 const fix=BASE-1-yMax,reg=createCanvas(CW,CH);reg.getContext('2d').drawImage(cv,0,fix);
 mouth[1]-=fix/S;
 return {cv:reg,mouth:mouth.map(v=>Math.round(v*10)/10)};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});const tex=texFrom(await loadImage(path.join(assets,'spitter-slither.webp'))),head=await loadImage(path.join(assets,'spitter-skill.webp'));
 for(const [k,m] of Object.entries(sequence)){
  const sheet=createCanvas(CW*6,CH*2),c=sheet.getContext('2d');m.mouth=[];
  for(let i=0;i<m.frames;i++){const {cv,mouth}=drawPose(tex,head,...makePose(k,i));c.drawImage(cv,CW*(i%6),CH*Math.floor(i/6));m.mouth.push(mouth);}
  fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));
 }
 const m={creature:'spitter',cell:[CW,CH],centerX:CX,baseline:BASE,idleHeight:198,scale:1/S,motionCheck:true,moves:sequence};
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(m,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
