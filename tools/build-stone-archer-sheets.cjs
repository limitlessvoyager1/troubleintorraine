// Repack the original December moss-covered stone elf source drawings.
// Usage: node tools/build-stone-archer-sheets.cjs /path/to/original-sheets
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const source=path.resolve(process.argv[2]??'art-briefs/stone-archer-source'),out=path.resolve(__dirname,'../dist/assets/stone-archer');
const W=384,H=368,CX=192,BASE=352,TARGET=320;
// Rear-hand centres measured in a 240x240 display of each source cell.
// The forehand/sole registrations are derived from connected alpha.
const definitions={
 idle:{file:'Stone Archer Sentinel Sprite Sheet.png',order:[0,1,2,3,4,5,6,7,8,9,10,11],hand:[[115,38],[112,44],[113,44],[109,47],[108,45],[109,45],[109,43],[105,44],[111,43],[111,40],[111,41],[113,39]],loop:true},
 draw:{file:'Stone Elf Archery Motion Sheet.png',order:[7,8,6,9,10,11,0,1,2,3,4,5],hand:[[102,55],[112,47],[103,39],[98,39],[97,40],[97,36],[78,29],[60,33],[54,36],[60,45],[92,49],[98,53]],tell:[0,11]},
 volley:{file:'Stone Archer Double-Volley Sprite Sheet.png',order:[0,1,2,3,4,5,6,7,8,9,10,11],hand:[[89,32],[111,42],[112,52],[111,59],[106,58],[99,48],[80,37],[90,42],[93,45],[98,47],[104,28],[105,34]],active:[0,4],tell:[5,11],hit:0},
 recover:{file:'Stone elf archers on transparent grid.png',order:[0,1,2,3,4,5,6,7,8,9,10,11],hand:[[85,29],[64,30],[55,26],[64,40],[65,45],[82,49],[95,47],[99,44],[105,45],[105,38],[106,39],[106,39]],active:[0,2],recover:[3,11],hit:0}
};
function components(im){
 const w=im.width,h=im.height,cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(im,0,0);
 const rgba=c.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
 const solid=p=>{const i=p*4,lo=Math.min(rgba[i],rgba[i+1],rgba[i+2]),hi=Math.max(rgba[i],rgba[i+1],rgba[i+2]);return rgba[i+3]>120;};
 for(let p=0;p<w*h;p++){if(seen[p]||!solid(p))continue;let a=0,b=1;q[0]=p;seen[p]=1;let l=w,t=h,r=0,bt=0;
  while(a<b){const v=q[a++],x=v%w,y=v/w|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);for(const n of [x?v-1:-1,x<w-1?v+1:-1,y?v-w:-1,y<h-1?v+w:-1])if(n>=0&&!seen[n]&&solid(n)){seen[n]=1;q[b++]=n;}}
  if(b>20000)parts.push({l,t,r:r+1,b:bt+1,pixels:q.slice(0,b)});
 }
 if(parts.length!==12)throw Error('expected 12 disconnected Archer bodies, got '+parts.length);
 parts.sort((a,b)=>Math.floor((a.b+a.t)/2/(h/3))-Math.floor((b.b+b.t)/2/(h/3))||a.l-b.l);
 return parts.map(p=>{
  const l=Math.max(0,p.l-2),t=Math.max(0,p.t-2),r=Math.min(w,p.r+2),b=Math.min(h,p.b+2),cw=r-l,ch=b-t;
  const cell=createCanvas(cw,ch),ctx=cell.getContext('2d'),d=ctx.createImageData(cw,ch),mask=new Uint8Array(cw*ch);
  // Preserve 2px of original antialiasing around each connected body, never the
  // matte or a neighboring drawing. This also fixes art crossing nominal grid lines.
  for(const i of p.pixels){const x=i%w-l,y=(i/w|0)-t;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const ix=x+dx,iy=y+dy;if(ix>=0&&ix<cw&&iy>=0&&iy<ch)mask[iy*cw+ix]=1;}}
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x,j=((y+t)*w+x+l)*4; if(mask[i]&&rgba[j+3]>24)for(let k=0;k<4;k++)d.data[i*4+k]=rgba[j+k];}
  ctx.putImageData(d,0,0);
  // Plant the midpoint of the stance. Horizontal knockdown drawings use their
  // body centroid rather than their outstretched boots.
  let sum=0,n=0;for(let y=Math.floor(ch*.58);y<ch;y++)for(let x=0;x<cw;x++)if(d.data[(y*cw+x)*4+3]>120){sum+=x;n++;}
  // The forehand is the farthest-right upper limb; its centre is a few
  // pixels inside the contour. Rear hand coordinates are reviewed below.
  let tip=0;for(let y=0;y<ch*.43;y++)for(let x=0;x<cw;x++)if(d.data[(y*cw+x)*4+3]>120)tip=Math.max(tip,x);
  let ys=0,yn=0;for(let y=0;y<ch*.43;y++)for(let x=tip-10;x<=tip-3;x++)if(d.data[(y*cw+x)*4+3]>120){ys+=y;yn++;}
  if(!yn)throw Error('Forehand missing');
  return {cell,anchor:sum/Math.max(1,n),grip:[tip-6,ys/yn],l,t};
 });
}
function bounds(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,d=c.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return [l,t,r,b];}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const moves={};
 for(const [name,d] of Object.entries(definitions)){
  const raw=components(await loadImage(path.join(source,d.file))),sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),boxes=[],attachments=[];
  const heights=raw.map(r=>{const b=bounds(r.cell);return b[3]-b[1]}).sort((a,b)=>a-b);
  // Sources differ by crop/scan scale. Normalise each source globally; never
  // scale its individual poses.
  const scale=TARGET/((heights[5]+heights[6])/2);
  for(let i=0;i<12;i++){
   const srcIndex=d.order[i],{cell,anchor,grip,l,t}=raw[srcIndex],cv=createCanvas(W,H),ctx=cv.getContext('2d'),bbox=bounds(cell);
   const x=CX-anchor*scale,y=BASE-bbox[3]*scale;
   ctx.drawImage(cell,x,y,cell.width*scale,cell.height*scale);
   const rear=d.hand[srcIndex],rx=(srcIndex%4*240+rear[0])*362/240-l,ry=(Math.floor(srcIndex/4)*240+rear[1])*362/240-t;
   const point=([xx,yy])=>[Math.round(x+xx*scale),Math.round(y+yy*scale)];
   attachments.push({grip:point(grip),drawHand:point([rx,ry])});
   const box=bounds(cv);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(name+': '+box);
   boxes.push(box);c.drawImage(cv,i%6*W,Math.floor(i/6)*H);
  }
  fs.writeFileSync(path.join(out,name+'.png'),sheet.toBuffer('image/png'));
  const {order,file,hand,...meta}=d;moves[name]={file:name+'.png',frames:12,cols:6,...meta,bounds:boxes,attachments,source:file,sourceOrder:order};console.log(name,scale,JSON.stringify(attachments));
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'stone-archer',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:TARGET,scale:74*323/360/TARGET,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
