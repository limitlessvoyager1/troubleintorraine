// Offline, source-preserving sprite rig. No per-frame canvas mesh work in gameplay.
// Rebuild with: node tools/build-lionfish-sheets.cjs
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const dir=path.resolve(__dirname,'../dist/assets/lionfish');
const W=384,CW=512,CH=440,CX=256,CY=220,TAU=2*Math.PI,cols=6;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const spec=(name,frames,extra={})=>({file:name+'.png',frames,cols,...extra});
const moves={
 swim:spec('swim',12,{loop:true}),
 jet:spec('jet',12,{tell:[0,3],active:[4,7],recover:[8,11],launch:4}),
 suction:spec('suction',16,{tell:[0,3],active:[4,11],recover:[12,15],loopSection:[4,11]}),
 bite:spec('bite',12,{tell:[0,4],active:[5,8],recover:[9,11],hit:7}),
 hurt:spec('hurt',12),defeat:spec('defeat',12)
};
const manifest={creature:'lionfish',cell:[CW,CH],centerX:CX,centerY:CY,pivot:'center',grounded:false,drawLength:W,motionCheck:true,moves};
const pose=(phase,jaw=.06,flare=0,kick=0,tilt=0,roll=1)=>({phase,jaw,flare,kick,tilt,roll});
// Keyed poses modulate independent caudal, dorsal, pectoral and mandibular rigs.
// Each attacking keyframe has a different silhouette, not a translated still.
function poses(name){
 if(name==='swim')return Array.from({length:12},(_,i)=>pose(TAU*i/12,.055+.045*Math.sin(i*TAU/12),.045*Math.cos(i*TAU/12)));
 if(name==='jet')return [
  pose(0,.08),pose(.75,.17,-.09,.035),pose(1.6,.31,-.24,.08),pose(2.4,.43,-.34,.13,-.035),
  pose(3.2,.72,.28,-.15,.07),pose(4,.63,.19,-.11,.04),pose(4.8,.48,.11,-.06),pose(5.6,.39,.04,-.03),
  pose(6.4,.29,-.07,.05),pose(7.2,.20,-.11,.03),pose(8,.11,.07,.01),pose(0,.06,0,0)
 ];
 if(name==='suction')return [
  pose(0,.08),pose(.8,.27,.10,.01),pose(1.6,.55,.25,.045),pose(2.4,.88,.39,.075),
  ...Array.from({length:8},(_,i)=>pose(3.2+i*TAU/8,.94+.05*Math.sin(i*TAU/8),.30+.15*Math.cos(i*TAU/8),.05*Math.sin(i*TAU/8),.015*Math.cos(i*TAU/8))),
  pose(2.4,.74,.24,.05),pose(3.3,.47,.15,.03),pose(4.6,.22,-.10,.02),pose(0,.06)
 ];
 if(name==='bite')return [
  pose(0,.07),pose(.65,.21,-.05,.05),pose(1.3,.44,-.15,.09),pose(2,.75,-.25,.14,-.025),pose(2.7,1,-.34,.19,-.04),
  pose(3.5,1,.26,-.14,.06),pose(4.2,.75,.39,-.20,.04),pose(4.9,.045,.32,-.13,.015),pose(5.5,.09,.16,-.06,-.02),
  pose(6.2,.13,-.12,.04),pose(7,.08,.08,.01),pose(0,.06)
 ];
 if(name==='hurt')return Array.from({length:12},(_,i)=>{
  const u=i/11,d=1-u,p=i*.92;
  return pose(p,.18+.29*d*Math.abs(Math.cos(p)), -.53*d*Math.cos(p*.65), .12*d*Math.sin(p),.18*d*Math.cos(p),1);
 });
 if(name==='defeat')return Array.from({length:12},(_,i)=>{
  // Roll around the lengthwise axis; foreshortening at edge-on, then belly-up.
  const u=i/11,turn=Math.cos(Math.PI*smooth(0,.82,u));
  return pose(i*.6,.18+.28*u,-.25-.19*u,.025*Math.sin(i*.6)*(1-u),.13*Math.sin(Math.PI*u)-.10*u,Math.sign(turn)*Math.max(.32,Math.abs(turn)));
 });
 throw Error(name);
}
function warp(x,y,p,H){
 const tail=smooth(.61,.99,x);
 const dorsal=smooth(.43,.03,y)*smooth(.12,.30,x)*(1-smooth(.64,.81,x));
 const fan=smooth(.24,.62,x)*smooth(.46,.91,y)*(1-smooth(.74,.80,x));
 const caudal=Math.sin(p.phase-x*4.6),fin=Math.sin(p.phase-.9-x*4);
 // Keep the teeth attached to the jaw. The lower lip and beard drop about 25px
 // at full extension; the armored eye and upper snout hardly move.
 const lower=(1-smooth(.15,.28,x))*smooth(.603,.675,y)*(1-smooth(.82,.94,y));
 const lip=(1-smooth(.13,.22,x))*smooth(.49,.573,y)*(1-smooth(.594,.649,y));
 const cheek=(1-smooth(.20,.42,x))*smooth(.53,.69,y)*(1-smooth(.75,.90,y));
 const head=(1-smooth(.17,.38,x))*smooth(.20,.49,y);
 const u=x+tail*(-.023-.041*caudal)+dorsal*.040*Math.sin(p.phase-y*5)+fan*(.042*fin+p.flare*.075)
    -lower*p.jaw*.018+head*p.kick*.105;
 const v=y+tail*.124*caudal+dorsal*(.036*Math.cos(p.phase+x*5)-.12*p.flare)+fan*(.090*fin+.125*p.flare)
    +p.jaw*(lower*.143-lip*.028+cheek*.027);
 return [(u-.5)*W,(v-.5)*H];
}
function drawMesh(texture,p,H){
 const canvas=createCanvas(CW,CH),c=canvas.getContext('2d'),dest=c.createImageData(CW,CH),pixels=dest.data;
 const NX=28,NY=24,dx=W/NX,dy=H/NY;
 const ca=Math.cos(p.tilt),sa=Math.sin(p.tilt);
 // Original concept faces left. Mirror the complete rig exactly once.
 const raw=(x,y)=>{
  const [a,b0]=warp(x,y,p,H),b=b0*p.roll;
  return [CX-(a*ca-b*sa),CY+(a*sa+b*ca)];
 };
 const points=Array.from({length:NY+1},(_,j)=>Array.from({length:NX+1},(_,i)=>raw(i/NX,j/NY)));
 // Inverse affine rasterization of each mesh triangle. Bilinear, alpha-weighted
 // sampling keeps fine spine tips crisp and prevents dark fringe or clip seams.
 function sample(sx,sy,out){
  sx=clamp(sx-.5,0,W-1);sy=clamp(sy-.5,0,H-1);
  const ix=Math.floor(sx),iy=Math.floor(sy),u=sx-ix,v=sy-iy;
  let alpha=0,r=0,g=0,b=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const k=(Math.min(H-1,iy+j)*W+Math.min(W-1,ix+i))*4;
   const weight=(i?u:1-u)*(j?v:1-v)*texture[k+3];
   alpha+=weight;r+=weight*texture[k];g+=weight*texture[k+1];b+=weight*texture[k+2];
  }
  if(alpha>.01){pixels[out]=r/alpha;pixels[out+1]=g/alpha;pixels[out+2]=b/alpha;pixels[out+3]=alpha;}
 }
 function triangle(a,b,d,sx,sy,sign){
  const bx=b[0]-a[0],by=b[1]-a[1],cx=d[0]-a[0],cy=d[1]-a[1],det=bx*cy-by*cx;
  if(Math.abs(det)<.001)return;
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),x1=Math.min(CW-1,Math.ceil(Math.max(a[0],b[0],d[0])));
  const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),y1=Math.min(CH-1,Math.ceil(Math.max(a[1],b[1],d[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const px=x+.5-a[0],py=y+.5-a[1],u=(px*cy-py*cx)/det,v=(bx*py-by*px)/det;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)sample(sx+u*dx*sign,sy+v*dy*sign,(y*CW+x)*4);
  }
 }
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const a=points[j][i],b=points[j][i+1],d=points[j+1][i],e=points[j+1][i+1];
  triangle(a,b,d,i*dx,j*dy,1);
  triangle(e,d,b,(i+1)*dx,(j+1)*dy,-1);
 }
 c.putImageData(dest,0,0);return canvas;
}
(async()=>{
 const source=await loadImage(path.join(dir,'lionfish.png'));
 const H=Math.round(W*source.height/source.width),texture=createCanvas(W,H);
 texture.getContext('2d').drawImage(source,0,0,W,H);
 const pixels=texture.getContext('2d').getImageData(0,0,W,H).data;
 for(const [name,move] of Object.entries(moves)){
  const sheet=createCanvas(cols*CW,Math.ceil(move.frames/cols)*CH),c=sheet.getContext('2d');
  const keys=poses(name);
  if(keys.length!==move.frames)throw Error(name+' frame count');
  keys.forEach((p,i)=>c.drawImage(drawMesh(pixels,p,H),(i%cols)*CW,Math.floor(i/cols)*CH));
  fs.writeFileSync(path.join(dir,move.file),sheet.toBuffer('image/png'));
  console.log(name,keys.length);
 }
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
