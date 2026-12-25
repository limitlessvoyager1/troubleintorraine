// Original December Yellow Jacket cels; repack, don't redraw or stretch.
// node tools/build-yellow-jacket-sheets.cjs /path/to/original-pngs
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const source=path.resolve(process.argv[2]??'art-briefs/yellow-jacket-source'),out=path.resolve(__dirname,'../dist/assets/yellow-jacket');
const W=448,H=544,CX=224,CY=280,S=.44;
const attack=(tell,active,recover,hit,hits)=>({tell,active,recover,hit,...(hits?{hits}:{})});
const definitions={
 flight:['Yellow Jacket Wasp Flight Cycle Sprite Sheet.png',{loop:true}],
 evade:['Yellow Jacket Evasive Flight Loop.png',{loop:true}],
 strafe:['Yellow Jacket Strafe Sting Sprite Sheet.png',attack([0,3],[4,8],[9,11],6)],
 flurry:['Yellow jacket stinger flurry sprites.png',attack([0,3],[4,8],[9,11],4,[4,5,6,7,6])],
 drop:['Yellow Jacket Pollen Drop Attack.png',attack([0,3],[4,8],[9,11],4)],
 wall:['Yellow Jacket Pollen Wall Sprite Sheet.png',attack([0,3],[4,8],[9,11],4)],
 hurt:['Twelve-frame yellow jacket flinch sprite sheet.png',{}],
 fall:['Twelve-frame yellow jacket knockdown sprite sheet.png',{}],
 rise:['Yellow Jacket Rising Sprite Sheet.png',{}],
 defeat:['Twelve-Frame Yellow Jacket Defeat Sheet.png',{}]
};
function components(im){
 const w=im.width,h=im.height,cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(im,0,0);
 const rgba=c.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
 for(let p=0;p<w*h;p++){if(seen[p]||rgba[4*p+3]<=120)continue;let a=0,b=1;q[0]=p;seen[p]=1;let l=w,t=h,r=0,bt=0;
  while(a<b){const v=q[a++],x=v%w,y=v/w|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);for(const n of [x?v-1:-1,x<w-1?v+1:-1,y?v-w:-1,y<h-1?v+w:-1])if(n>=0&&!seen[n]&&rgba[4*n+3]>120){seen[n]=1;q[b++]=n;}}
  if(b>5000)parts.push({l,t,r:r+1,b:bt+1,pixels:q.slice(0,b)});
 }
 if(parts.length!==12)throw Error('expected 12 disconnected wasp bodies, got '+parts.length);
 parts.sort((a,b)=>Math.floor((a.b+a.t)/2/(h/3))-Math.floor((b.b+b.t)/2/(h/3))||a.l-b.l);
 return parts.map(p=>{
  const l=Math.max(0,p.l-2),t=Math.max(0,p.t-2),r=Math.min(w,p.r+2),b=Math.min(h,p.b+2),cw=r-l,ch=b-t;
  const cell=createCanvas(cw,ch),ctx=cell.getContext('2d'),d=ctx.createImageData(cw,ch),mask=new Uint8Array(cw*ch);
  // Preserve 2px of original antialiasing around each connected body, never the
  // matte or a neighboring drawing. This also fixes art crossing nominal grid lines.
  for(const i of p.pixels){const x=i%w-l,y=(i/w|0)-t;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const ix=x+dx,iy=y+dy;if(ix>=0&&ix<cw&&iy>=0&&iy<ch)mask[iy*cw+ix]=1;}}
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x,j=((y+t)*w+x+l)*4; if(mask[i]&&rgba[j+3]>24)for(let k=0;k<4;k++)d.data[i*4+k]=rgba[j+k];}
  ctx.putImageData(d,0,0);
  // Saturated yellow / dark brown body is the pivot reference, not the
  // enormous, independently changing translucent wing silhouette.
  let sx=0,sy=0,n=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const i=(y*cw+x)*4,[r,g,b,a]=d.data.subarray(i,i+4);
   if(a>120&&r>g*.95&&g>b*1.18&&r>b*1.36&&r>35){sx+=x;sy+=y;n++;}
  }
  if(!n)throw Error('No body pixels');
  return {cell,anchorX:sx/n,anchorY:sy/n+24};
 });
}
function bounds(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,d=c.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return [l,t,r,b];}
(async()=>{fs.mkdirSync(out,{recursive:true});const moves={};
 for(const [key,[file,meta]] of Object.entries(definitions)){
  const raw=components(await loadImage(path.join(source,file))),sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),boxes=[];
  for(let i=0;i<12;i++){
   const {cell,anchorX,anchorY}=raw[i],cv=createCanvas(W,H),ctx=cv.getContext('2d');
   ctx.drawImage(cell,Math.round(CX-anchorX),Math.round(CY-anchorY));
   const box=bounds(cv);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(key+': '+box);
   boxes.push(box);c.drawImage(cv,i%6*W,Math.floor(i/6)*H);
  }
  fs.writeFileSync(path.join(out,key+'.png'),sheet.toBuffer('image/png'));moves[key]={file:key+'.png',frames:12,cols:6,...meta,bounds:boxes,source:file};console.log(key,12);
 }
 // Frozen and thaw sheets are separate from the original source pack.
 const prior=path.join(out,'manifest.json');
 if(fs.existsSync(prior)){
  const previous=JSON.parse(fs.readFileSync(prior,'utf8')).moves;
  for(const key of ['frozen','thaw']){
   if(previous[key])moves[key]=previous[key];
  }
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'yellow-jacket',cell:[W,H],centerX:CX,baseline:CY,pivot:'center',grounded:false,idleHeight:310,scale:S,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
