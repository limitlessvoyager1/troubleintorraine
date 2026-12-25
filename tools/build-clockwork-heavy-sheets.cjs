// Repack the nine original December Clockwork Heavy source sheets. The pale
// matte on the walk source is removed by color/connected-component masking.
// Usage: node tools/build-clockwork-heavy-sheets.cjs /path/to/original-sheets
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const source=path.resolve(process.argv[2]??'art-briefs/clockwork-heavy-source'),out=path.resolve(__dirname,'../dist/assets/clockwork-heavy');
const W=512,H=392,CX=256,BASE=374,S=246/324;
const attack=(tell,active,recover,hit,hits)=>({tell,active,recover,hit,...(hits?{hits}:{})});
const definitions={
 idle:['Clockwork Heavy Idle Animation Sheet.png',1,{loop:true}],
 walk:['Clockwork Heavy: Twelve-Step Walk Cycle.png',1.048,{loop:true}],
 charge:['Clockwork Heavy Charge Animation Sheet.png',1.025,attack([0,3],[4,7],[8,11],4)],
 missiles:['Clockwork Heavy missile sequence sprite sheet.png',1.11,attack([0,3],[4,7],[8,11],4,[4,6])],
 flurry:['Clockwork Heavy Twelve-Pose Punch Flurry.png',1.06,attack([0,3],[4,7],[8,11],4,[4,6,4,6,4,6])],
 hammer:['Clockwork Heavy hammer-bash animation sheet.png',1.07,attack([0,3],[4,7],[8,11],5)],
 hurt:['Clockwork Heavy twelve-pose reaction sheet.png',1.025,{}],
 stun:['Clockwork Heavy Stun Recovery Sheet.png',1.0,{}],
 shutdown:['Clockwork Heavy Shutdown Sprite Sheet.png',1.035,{}]
};
function components(im,opaqueWalk=false){
 const w=im.width,h=im.height,cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(im,0,0);
 const rgba=c.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
 const solid=p=>{const i=p*4,lo=Math.min(rgba[i],rgba[i+1],rgba[i+2]),hi=Math.max(rgba[i],rgba[i+1],rgba[i+2]);return opaqueWalk?lo<225&&(hi-lo>10||hi<180):rgba[i+3]>120;};
 for(let p=0;p<w*h;p++){if(seen[p]||!solid(p))continue;let a=0,b=1;q[0]=p;seen[p]=1;let l=w,t=h,r=0,bt=0;
  while(a<b){const v=q[a++],x=v%w,y=v/w|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);for(const n of [x?v-1:-1,x<w-1?v+1:-1,y?v-w:-1,y<h-1?v+w:-1])if(n>=0&&!seen[n]&&solid(n)){seen[n]=1;q[b++]=n;}}
  if(b>20000)parts.push({l,t,r:r+1,b:bt+1,pixels:q.slice(0,b)});
 }
 if(parts.length!==12)throw Error('expected 12 disconnected Heavy bodies, got '+parts.length);
 parts.sort((a,b)=>Math.floor((a.b+a.t)/2/(h/3))-Math.floor((b.b+b.t)/2/(h/3))||a.l-b.l);
 return parts.map(p=>{
  const l=Math.max(0,p.l-2),t=Math.max(0,p.t-2),r=Math.min(w,p.r+2),b=Math.min(h,p.b+2),cw=r-l,ch=b-t;
  const cell=createCanvas(cw,ch),ctx=cell.getContext('2d'),d=ctx.createImageData(cw,ch),mask=new Uint8Array(cw*ch);
  // Preserve 2px of original antialiasing around each connected body, never the
  // matte or a neighboring drawing. This also fixes art crossing nominal grid lines.
  for(const i of p.pixels){const x=i%w-l,y=(i/w|0)-t;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const ix=x+dx,iy=y+dy;if(ix>=0&&ix<cw&&iy>=0&&iy<ch)mask[iy*cw+ix]=1;}}
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x,j=((y+t)*w+x+l)*4; if(mask[i]&&rgba[j+3]>24&&(!opaqueWalk||Math.min(rgba[j],rgba[j+1],rgba[j+2])<240))for(let k=0;k<4;k++)d.data[i*4+k]=rgba[j+k];}
  ctx.putImageData(d,0,0);
  // Plant the midpoint of the stance. Horizontal knockdown drawings use their
  // body centroid rather than their outstretched boots.
  let sum=0,n=0;for(let y=Math.floor(ch*.58);y<ch;y++)for(let x=0;x<cw;x++)if(d.data[(y*cw+x)*4+3]>120){sum+=x;n++;}
  return {cell,anchor: cw/ch>1.18?cw/2:sum/Math.max(1,n)};
 });
}
function bounds(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,d=c.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return [l,t,r,b];}
(async()=>{fs.mkdirSync(out,{recursive:true});const moves={};
 for(const [key,[file,scale,meta]] of Object.entries(definitions)){
  const raw=components(await loadImage(path.join(source,file)),key==='walk'),sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),boxes=[];
  for(let i=0;i<12;i++){const {cell,anchor}=raw[i],cv=createCanvas(W,H),ctx=cv.getContext('2d'),bbox=bounds(cell);
   ctx.drawImage(cell,CX-anchor*scale,BASE-bbox[3]*scale,cell.width*scale,cell.height*scale);
   const box=bounds(cv);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(key+': '+box);
   boxes.push(box);c.drawImage(cv,i%6*W,Math.floor(i/6)*H);
  }
  fs.writeFileSync(path.join(out,key+'.png'),sheet.toBuffer('image/png'));moves[key]={file:key+'.png',frames:12,cols:6,shifts:true,...meta,bounds:boxes,source:file};console.log(key,12);
 }
 // Frozen and thaw sheets are separate from the original source pack.
 const prior=path.join(out,'manifest.json');
 if(fs.existsSync(prior)){
  const previous=JSON.parse(fs.readFileSync(prior,'utf8')).moves;
  for(const key of ['frozen','thaw']){
   if(previous[key])moves[key]=previous[key];
  }
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'clockwork-heavy',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:324,scale:S,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
