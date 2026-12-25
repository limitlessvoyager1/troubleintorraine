// Repack original December dwarf drawings (the Library source images are named below).
// node tools/build-axe-dwarf-sheets.cjs /path/to/original-pngs
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const source=path.resolve(process.argv[2]??'art-briefs/axe-dwarf-source'),out=path.resolve(__dirname,'../dist/assets/axe-dwarf');
const W=512,H=392,CX=256,BASE=374,S=.395;
const attack=(tell,active,recover,hit,hits)=>({tell,active,recover,hit,...(hits?{hits}:{})});
const definitions={
 idle:['Twelve-Frame Dwarven Warrior Axe Sprite Sheet.png',1,{loop:true}],
 walk:['Dwarven warrior walking sprite sheet.png',1,{loop:true}],
 unarmedIdle:['Dwarven warrior idle combat sprite sheet.png',1.025,{loop:true}],
 unarmedWalk:['Unarmed dwarf warrior walking sprite sheet.png',1,{loop:true}],
 combo:['Dwarven Warrior Axe Combo Sprite Sheet.png',1.08,attack([0,1],[2,9],[10,11],2,[2,5,8])],
 chop:['Dwarven warrior overhead axe leap sprites.png',1.08,{...attack([0,1],[2,8],[9,11],8),airborne:[2,3,4,5,6,7]}],
 throw:['Dwarven warrior axe-throw sprite sheet.png',1.025,attack([0,4],[5,5],[6,11],5)],
 disarm:['Dwarven warrior resisting an invisible axe pull.png',1,{}],
 retrieve:['Dwarf Retrieves His Lost Axe.png',.98,{}],
 hurt:['Axe-wielding dwarf reaction sprite sheet.png',1,{}],
 stagger:['Dwarven Warrior Hit-Reaction Sprite Sheet.png',1,{}],
 air:['Airborne Dwarven Warrior Sprite Sheet.png',.99,{airborne:Array.from({length:12},(_,i)=>i)}],
 fall:['Dwarven warrior fall animation sprite sheet.png',.95,{}],
 rise:['Dwarven Warrior Rising Sprite Sheet.png',.94,{}],
 defeat:['Dwarven Warrior Defeat Sprite Sheet.png',.92,{}],
 unarmedHurt:['Disarmed Dwarven Warrior Reaction Sprite Sheet.png',1,{}],
 unarmedAir:['Disarmed Dwarven Warrior Tumble Sprite Sheet.png',1,{airborne:Array.from({length:12},(_,i)=>i)}],
 unarmedFall:['Disarmed dwarven warrior knockdown sprite sheet.png',.94,{}],
 unarmedRise:['Empty-Handed Armored Dwarf Sprite Sheet.png',.94,{}],
 unarmedDefeat:['Disarmed Dwarven Warrior Defeat Animation Sheet.png',.96,{}]
};
function components(im){
 const w=im.width,h=im.height,cv=createCanvas(w,h),c=cv.getContext('2d');c.drawImage(im,0,0);
 const rgba=c.getImageData(0,0,w,h).data,seen=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
 for(let p=0;p<w*h;p++){if(seen[p]||rgba[4*p+3]<=120)continue;let a=0,b=1;q[0]=p;seen[p]=1;let l=w,t=h,r=0,bt=0;
  while(a<b){const v=q[a++],x=v%w,y=v/w|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y);for(const n of [x?v-1:-1,x<w-1?v+1:-1,y?v-w:-1,y<h-1?v+w:-1])if(n>=0&&!seen[n]&&rgba[4*n+3]>120){seen[n]=1;q[b++]=n;}}
  if(b>20000)parts.push({l,t,r:r+1,b:bt+1,pixels:q.slice(0,b)});
 }
 if(parts.length!==12)throw Error('expected 12 disconnected dwarf bodies, got '+parts.length);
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
  return {cell,anchor: cw/ch>1.18?cw/2:sum/Math.max(1,n)};
 });
}
function bounds(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,d=c.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}return [l,t,r,b];}
(async()=>{fs.mkdirSync(out,{recursive:true});const moves={};
 for(const [key,[file,scale,meta]] of Object.entries(definitions)){
  const raw=components(await loadImage(path.join(source,file))),sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),boxes=[];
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
  for(const key of ['frozen','thaw','unarmedFrozen','unarmedThaw']){
   if(previous[key])moves[key]=previous[key];
  }
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({creature:'axe-dwarf',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:315,scale:S,motionCheck:true,moves},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
