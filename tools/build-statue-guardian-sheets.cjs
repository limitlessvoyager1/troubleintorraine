// Repack recovered December 19 Guardian art, preserving all original poses.
// Bronze equipment is separately attached to the registered wrists at runtime.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const rig=require('./statue-guardian-rig.cjs');
const source=path.resolve(process.argv[2]),out=path.resolve(__dirname,'../dist/assets/statue-guardian');
const W=512,H=416,CX=256,BASE=394,S=.65;
const attack=(tell,active,recover,hit)=>({tell,active,recover,hit});
const definitions={
 idle:['Stone Guardian Idle Loop Sprite Sheet.png',1,{loop:true}],
 walk:['Ancient Stone Guardian Walk Cycle.png',.95,{loop:true}],
 awaken:['Stone Guardian Awakening Sprite Sheet.png',.96,{}],
 slash:['Twelve-Frame Stone Guardian Slash Sheet.png',.99,attack([0,4],[5,7],[8,11],5)],
 slashDown:['Stone Guardian 12-Pose Slash Sprite Sheet.png',1.02,attack([0,4],[5,8],[9,11],5)],
 slashUp:['Stone Guardian 12-Pose Sprite Sheet.png',1.035,attack([0,3],[4,7],[8,11],4)],
 thrust:['Twelve-pose stone guardian sprite sheet.png',.98,attack([0,3],[4,7],[8,11],4)],
 shield:['Twelve-Pose Stone Guardian Sprite Sheet(2).png',1.02,attack([0,3],[4,7],[8,11],4)],
 ground:['Stone Guardian Ground Bash Sprite Sheet.png',.98,attack([0,4],[5,7],[8,11],5)],
 stomp:['Stone Guardian Stomp Pose Sheet.png',.96,attack([0,4],[5,7],[8,11],5)],
 hurt:['Twelve-Pose Stone Guardian Sprite Sheet(1).png',.96,{}],
 break:['Stone Guardian 12-Pose Sprite Sheet(1).png',.94,{}],
 kneel:['Twelve-pose stone guardian kneeling cycle.png',.94,{}],
 rise:['Twelve-Pose Stone Guardian Sprite Sheet(3).png',.98,{}],
 turn:['Twelve-Pose Stone Guardian Sprite Sheet(4).png',.97,{}],
 defeat:['Stone Guardian Defeat Pose Sheet.png',.94,{}]
};
function components(im,defeat=false){
 const w=im.width,h=im.height,cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(im,0,0);
 const rgba=c.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
 if(defeat)return Array.from({length:12},(_,i)=>{
  const l=i%4*362,t=Math.floor(i/4)*362,cell=createCanvas(362,362),ctx=cell.getContext('2d');
  ctx.drawImage(im,l,t,362,362,0,0,362,362);const b=bounds(cell);
  // Pivot follows the original central body/stone pile, not detached fragments.
  return {cell,l,t,anchor:(b[0]+b[2])/2};
 });
 const solid=p=>rgba[p*4+3]>120;
 for(let p=0;p<w*h;p++){if(seen[p]||!solid(p))continue;let a=0,b=1;q[0]=p;seen[p]=1;let l=w,t=h,r=0,bt=0;
  while(a<b){const v=q[a++],x=v%w,y=v/w|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);for(const n of [x?v-1:-1,x<w-1?v+1:-1,y?v-w:-1,y<h-1?v+w:-1])if(n>=0&&!seen[n]&&solid(n)){seen[n]=1;q[b++]=n;}}
  if(b>8000)parts.push({l,t,r:r+1,b:bt+1,pixels:q.slice(0,b)});
 }
 if(parts.length!==12)throw Error('expected 12 disconnected Guardian bodies, got '+parts.length);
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
  return {cell,l,t,anchor: cw/ch>1.18?cw/2:sum/Math.max(1,n)};
 });
}
function bounds(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,d=c.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return [l,t,r,b];}
(async()=>{fs.mkdirSync(out,{recursive:true});const moves={};
 for(const [key,[file,scale,meta]] of Object.entries(definitions)){
  const raw=components(await loadImage(path.join(source,file)),key==='defeat'),sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),boxes=[],attachments=[];
  for(let i=0;i<12;i++){const {cell,anchor,l,t}=raw[i],cv=createCanvas(W,H),ctx=cv.getContext('2d'),bbox=bounds(cell);
   const dx=CX-anchor*scale,dy=BASE-bbox[3]*scale;
   ctx.drawImage(cell,dx,dy,cell.width*scale,cell.height*scale);
   const box=bounds(cv);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(key+': '+box);
   const [rx,ry,lx,ly,angle]=rig[key][i],k=362/240,ox=i%4*362,oy=Math.floor(i/4)*362;
   const point=(x,y)=>[Math.round(dx+(ox+x*k-l)*scale),Math.round(dy+(oy+y*k-t)*scale)];
   attachments.push({grip:point(rx,ry),wrist:point(lx,ly),eye:point(...rig.eyes[key][i]),angle});
   boxes.push(box);c.drawImage(cv,i%6*W,Math.floor(i/6)*H);
  }
  fs.writeFileSync(path.join(out,key+'.png'),sheet.toBuffer('image/png'));moves[key]={file:key+'.png',frames:12,cols:6,shifts:true,...meta,bounds:boxes,attachments,source:file};console.log(key,12);
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'statue-guardian',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:305,scale:S,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
