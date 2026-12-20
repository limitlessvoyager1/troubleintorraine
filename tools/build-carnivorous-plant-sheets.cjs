// Offline source-preserving articulated plant / six-form paired pull atlas rig.
// Rebuild: node tools/build-carnivorous-plant-sheets.cjs
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),dest=path.join(root,'assets/carnivorous-plant');
const CW=640,CH=300,CX=180,B=280,S=1.45,SK=.51,TAU=Math.PI*2,FORMS=['normal','fire','ice','storm','magnetic','earth'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
const move=(name,n=12,extra={})=>({file:name+'.png',cols:6,frames:n,...extra});
const attack=(name,n=12,extra={})=>move(name,n,{tell:[0,4],active:[5,n-5],recover:[n-4,n-1],hit:5,shifts:true,...extra});
const moves={
 idle:move('idle',12,{loop:true}),
 swipe:attack('swipe',21,{active:[5,16],recover:[17,20],hits:[5,9,13]}),
 snap:attack('snap'),
 snare:attack('snare'),pull:move('pull',12,{shifts:true}),
 'snare-pull':move('snare-pull',12,{file:'snare-pull-{form}.png',paired:true,reinaX:CX+Math.round(194*S),reinaRegion:[370,0,270,300],referenceGap:194,shifts:true,hit:11}),
 'snare-reina':move('snare-reina',12,{file:'snare-reina-{form}.png',centerX:CX+Math.round(194*S),shifts:true}),
 'snare-release':move('snare-release',12,{shifts:true}),
 hurt:move('hurt',12,{shifts:true}),defeat:move('defeat',12,{shifts:true})
};
const pose=(jaw=.08,lean=0,tilt=0,phase=0,collapse=0,vines=null)=>({jaw,lean,tilt,phase,collapse,vines});
function poses(k){
 if(k==='idle')return Array.from({length:12},(_,i)=>pose(.09+.045*Math.sin(i*TAU/12),5*Math.sin(i*TAU/12),.025*Math.sin(i*TAU/12),i*TAU/12));
 if(k==='snap')return [
  pose(),pose(.20,-4,-.04,.6),pose(.42,-10,-.09,1.2),pose(.8,-15,-.14,1.8),pose(1,-17,-.15,2.4),
  pose(.045,27,.07,3.1),pose(.12,27,.06,3.8),pose(.26,27,.04,4.4),pose(.26,7,.02,5.0),pose(.18,4,0,5.4),pose(.12,2,0,5.9),pose()
 ];
 if(k==='swipe'){
  const list=[0,.12,.27,.50,.84].map((v,i)=>pose(.09,-11*v,-.09*v,i*.65,0,{reach:25+v*60,y:36+v*67,curve:-32*v}));
  for(let pulse=0;pulse<3;pulse++)for(let j=0;j<4;j++){
   const last=pulse===2,reach=(last?[188,188,188,188]:[188,188,112,49])[j],w=(last?[1,.9,.86,.8]:[1,.9,.54,.21])[j];
   list.push(pose(.08+.22*w,13*w,.045*w,pulse*2.4+j*.7,0,{reach,y:[48,37,66,79][j],curve:[-22,13,31,-24][j]*(pulse%2?-1:1)}));
  }
  return list.concat([pose(.20,9,.03,1,0,{reach:115,y:42,curve:23}),pose(.13,4,0,2,0,{reach:65,y:55,curve:17}),pose(.09,0,0,3,0,{reach:25,y:41,curve:2}),pose()]);
 }
 if(k==='snare')return Array.from({length:12},(_,i)=>{
  const r=[26,39,56,75,93,226,226,226,116,62,37,0][i];
  return pose(.1+(i<5?i*.035:Math.max(0,8-i)*.045),i<5?-i*3:i<8?14:0,i<5?-.06*i/4:.03,i*.64,0,r?{reach:r,y:68,curve:i<5?-29:5}:null);
 });
 if(k==='pull'||k==='snare-pull')return Array.from({length:12},(_,i)=>{
  const u=i/11,open=Math.sin(Math.PI*u)*.88;
  return pose(i===11?.045:.13+open,lerp(-4,26,u),lerp(-.06,.09,u),i*.71);
 });
 if(k==='snare-release')return Array.from({length:12},(_,i)=>pose(lerp(.045,.08,i/11)+.34*Math.sin(i/11*Math.PI),26*(1-i/11),.09*(1-i/11),i*.68));
 if(k==='hurt')return Array.from({length:12},(_,i)=>pose(.10+.48*Math.sin(Math.PI*i/11),-18*Math.cos(i*.68)*(1-i/11),-.14*Math.cos(i*.59)*(1-i/11),i*.72));
 if(k==='defeat')return Array.from({length:12},(_,i)=>pose(.08+.55*Math.sin(Math.PI*i/11),lerp(0,23,i/11),.18*i/11,i*.62,smooth(0,1,i/11)));
 throw Error(k);
}
function warp(x,y,p){
 // Keep the root web and the closed/open source texture at a single scale.
 // The rear tendril bends separately; the two toothed jaw margins close
 // around the throat hinge, retaining the painted teeth and green leaves.
 const stem=smooth(345,100,y),head=smooth(270,390,x)*smooth(330,100,y);
 const tendril=smooth(250,60,x)*smooth(257,10,y);
 let u=x+stem*p.lean*2.80+tendril*14*Math.sin(p.phase+y*.028),v=y+tendril*10*Math.cos(p.phase+x*.031);
 const hingeX=310,hingeY=201,close=1-p.jaw;
 const upper=smooth(211,125,y)*smooth(305,430,x);
 const lower=smooth(197,235,y)*smooth(305,444,x)*smooth(335,263,y);
 const turn=close*(upper*.59-lower*.23)+p.tilt*head;
 const dx=x-hingeX,dy=y-hingeY;
 u+=dx*(Math.cos(turn)-1)-dy*Math.sin(turn);
 v+=dx*Math.sin(turn)+dy*(Math.cos(turn)-1);
 const throat=smooth(320,470,x)*smooth(79,145,y)*smooth(266,230,y);
 v+=(201-y)*close*.36*throat;
 if(p.collapse&&v<330){u+=62*p.collapse*(330-v)/330;v=330-(330-v)*(1-.80*p.collapse);}
 return [CX+(u-305)*SK,B-(420-v)*SK];
}
function mesh(texture,sw,sh,p){
 const cv=createCanvas(CW,CH),c=cv.getContext('2d'),img=c.createImageData(CW,CH),data=img.data,NX=46,NY=34;
 const dx=sw/NX,dy=sh/NY,points=Array.from({length:NY+1},(_,j)=>Array.from({length:NX+1},(_,i)=>warp(i*dx,j*dy,p)));
 function sample(sx,sy,out){
  sx=clamp(sx-.5,0,sw-1);sy=clamp(sy-.5,0,sh-1);
  const ix=Math.floor(sx),iy=Math.floor(sy),u=sx-ix,v=sy-iy;let alpha=0,r=0,g=0,b=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const k=(Math.min(sh-1,iy+j)*sw+Math.min(sw-1,ix+i))*4,weight=(i?u:1-u)*(j?v:1-v)*texture[k+3];
   alpha+=weight;r+=weight*texture[k];g+=weight*texture[k+1];b+=weight*texture[k+2];
  }
  if(alpha>1){data[out]=r/alpha;data[out+1]=g/alpha;data[out+2]=b/alpha;data[out+3]=alpha;}
 }
 function tri(a,b,d,sx,sy,sign){
  const bx=b[0]-a[0],by=b[1]-a[1],tx=d[0]-a[0],ty=d[1]-a[1],det=bx*ty-by*tx;
  if(Math.abs(det)<.001)return;
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1])));y<=Math.min(CH-1,Math.ceil(Math.max(a[1],b[1],d[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0])));x<=Math.min(CW-1,Math.ceil(Math.max(a[0],b[0],d[0])));x++){
   const px=x+.5-a[0],py=y+.5-a[1],u=(px*ty-py*tx)/det,v=(bx*py-by*px)/det;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)sample(sx+u*dx*sign,sy+v*dy*sign,(y*CW+x)*4);
  }
 }
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const a=points[j][i],b=points[j][i+1],d=points[j+1][i],e=points[j+1][i+1];
  tri(a,b,d,i*dx,j*dy,1);tri(e,d,b,(i+1)*dx,(j+1)*dy,-1);
 }
 c.putImageData(img,0,0);
 let max=0;for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)if(data[(y*CW+x)*4+3]>35)max=y;
 const fix=B-1-max,reg=createCanvas(CW,CH);reg.getContext('2d').drawImage(cv,0,fix);
 const mouth=warp(505,197,p);mouth[1]+=fix;
 return {cv:reg,mouth:[Math.round((mouth[0]-CX)/S*10)/10,Math.round((B-mouth[1])/S*10)/10]};
}
function vine(c,x,y,tx,ty,phase,curve=0,width=9){
 const points=Array.from({length:41},(_,i)=>{const t=i/40;return [lerp(x,tx,t),lerp(y,ty,t)+Math.sin(Math.PI*t)*(curve+9*S*Math.sin(t*6+phase))];});
 c.save();c.lineCap='round';c.lineJoin='round';
 for(let i=0;i<40;i++){
  const [a,b]=points[i],[u,v]=points[i+1],t=i/40,w=(width*(1-.76*t))*S;
  for(const [color,th,off] of [['#292b16',w+2.2,0],['#536036',w,0],['#97a166',w*.35,-w*.23],['#c8bc83',w*.12,-w*.37]]){
   c.strokeStyle=color;c.lineWidth=th;c.beginPath();c.moveTo(a,b+off);c.lineTo(u,v+off);c.stroke();
  }
  if(i%4===1){const sign=i%8===1?1:-1;c.fillStyle='#8c9255';c.strokeStyle='#333921';c.lineWidth=.8;c.beginPath();c.moveTo(a,b);c.lineTo(a-6*S,b+sign*(w*.8+3));c.lineTo(a+3*S,b+sign*w*.3);c.closePath();c.fill();c.stroke();}
 }
 c.restore();
}
function vines(c,v,phase){
 if(!v)return;
 for(let i=1;i>=0;i--)vine(c,CX+7*S,B-(30+i*15)*S,CX+v.reach*S*(i?.86:1),B-(v.y+i*8)*S,phase+i,v.curve*S*(i?-.6:1),i?7.5:10);
}
function box(cv){
 const t=cv.getContext('2d').getImageData(0,0,CW,CH).data;
 let x0=CW,y0=CH,x1=0,y1=0;
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)if(t[(y*CW+x)*4+3]>0){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
 if(x0>=x1||y0>=y1)throw Error('empty cel');
 return [x0,y0,x1-x0,y1-y0];
}
function readCell(img,m,move,i){
 const [w,h]=m.cell,d=m.moves[move],cv=createCanvas(w,h);cv.getContext('2d').drawImage(img,i%d.cols*w,Math.floor(i/d.cols)*h,w,h,0,0,w,h);return cv;
}
async function heroSource(form){
 const dir=path.join(root,'assets/reina',form),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))),im=await loadImage(path.join(dir,m.moves.stagger.file));
 return {m,im,form};
}
function pairedHero(src,i,x,y){
 const {m,im}=src,[w,h]=m.cell,scale=166/m.idleHeight*S;
 const seq=[0,1,2,3,2,1,2,3,4,3,2,1],f=Math.min(seq[i],m.moves.stagger.frames-1);
 const frame=readCell(im,m,'stagger',f);if(src.form==='magnetic')frame.getContext('2d').clearRect(340,0,w-340,h);const lean=[.11,.16,.12,.07,.12,.17,.13,.07,.04,.06,.11,.20][i];
 const raw=createCanvas(CW,CH),lc=raw.getContext('2d');
 lc.translate(x,y);lc.rotate(lean);lc.scale(-scale,scale);lc.drawImage(frame,-m.centerX,-m.baseline);
 const pix=lc.getImageData(0,0,CW,CH).data;let bottom=0;
 for(let yy=0;yy<CH;yy++)for(let xx=0;xx<CW;xx++)if(pix[(yy*CW+xx)*4+3]>35)bottom=yy;
 const hero=createCanvas(CW,CH),hc=hero.getContext('2d');hc.drawImage(raw,0,B-1-bottom);
 const hp=hc.getImageData(0,0,CW,CH).data;
 // Pick the solid torso rather than the sword, hair or reaching hand. Register
 // the wrap centers from the actual transformed pixels for each form/cel.
 const coils=[];
 for(let j=0;j<2;j++){
  const wy=Math.round(B-(92-j*14)*S+(i%3)*1.2),counts=[];
  for(let xx=Math.round(x-25*S);xx<Math.round(x+70*S);xx++){
   let n=0;for(let yy=wy-6;yy<=wy+6;yy++)if(hp[(yy*CW+xx)*4+3]>110)n++;
   counts.push({x:xx,n});
  }
  const solid=counts.filter(v=>v.n>=8);
  const center=solid.length?solid.reduce((a,b)=>a+b.x*b.n,0)/solid.reduce((a,b)=>a+b.n,0):x+22*S;
  const rad=clamp((solid.at(-1)?.x-solid[0]?.x||40)*.48,17*S,24*S);
  coils.push({x:center,y:wy,rad});
 }
 const result=createCanvas(CW,CH),c=result.getContext('2d');
 const wrap=(v,j,back)=>{
  c.save();c.lineCap='round';c.strokeStyle='#2e311b';c.lineWidth=(j?6:7)*S;
  c.beginPath();c.ellipse(v.x,v.y,v.rad,6.5*S,.2,back?Math.PI:0,back?TAU:Math.PI);c.stroke();
  c.strokeStyle='#778548';c.lineWidth=(j?3.5:4.4)*S;c.stroke();
  c.strokeStyle='#b2bf79';c.lineWidth=1.3*S;c.stroke();c.restore();
 };
 coils.forEach((v,j)=>wrap(v,j,true));c.drawImage(hero,0,0);coils.forEach((v,j)=>wrap(v,j,false));
 return {cv:result,coils:coils.map(v=>[(v.x-x-v.rad)/S,(B-v.y)/S])};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 const im=await loadImage(path.join(root,'marsh-plant-carnivorousBite.webp')),sw=im.width,sh=im.height;
 const textureCV=createCanvas(sw,sh),t=textureCV.getContext('2d');t.drawImage(im,0,0);const tex=t.getImageData(0,0,sw,sh).data;
 // Keep the original root web, stalk, leaf, mouth and rear tendril. The long
 // fore-tendril's portion beyond the mouth is replaced by articulated vines.
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(x>510&&y<325)tex[(y*sw+x)*4+3]*=1-smooth(510,536,x);
 const built={};
 for(const [name,m] of Object.entries(moves)){
  if(m.paired||name==='snare-reina')continue;
  const keys=poses(name);if(keys.length!==m.frames)throw Error(name+': frame count');
  const sheet=createCanvas(CW*6,CH*Math.ceil(m.frames/6)),c=sheet.getContext('2d');m.mouth=[];m.boxes=[];built[name]=[];
  keys.forEach((p,i)=>{const {cv,mouth}=mesh(tex,sw,sh,p);vines(cv.getContext('2d'),p.vines,p.phase);m.mouth.push(mouth);m.boxes.push(box(cv));built[name].push(cv);c.drawImage(cv,CW*(i%6),CH*Math.floor(i/6));});
  fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));
 }
 const pair=moves['snare-pull'],layer=moves['snare-reina'],px=pair.reinaX;pair.grip={};pair.boxes={};layer.boxes={};pair.reinaXs=Array.from({length:12},(_,i)=>Math.round(CX+lerp(194,72,smooth(0,1,i/11))*S));
 for(const form of FORMS){
  const source=await heroSource(form),sheet=createCanvas(CW*6,CH*2),c=sheet.getContext('2d'),heroSheet=createCanvas(CW*6,CH*2),hc=heroSheet.getContext('2d');pair.grip[form]=[];pair.boxes[form]=[];layer.boxes[form]=[];
  for(let i=0;i<12;i++){
   const cell=createCanvas(CW,CH),ctx=cell.getContext('2d');ctx.drawImage(built.pull[i],0,0);
   const heroine=pairedHero(source,i,px,B);pair.grip[form].push(heroine.coils);
   const gap=lerp(194,72,smooth(0,1,i/11)),hx=CX+gap*S;
   for(let j=1;j>=0;j--){const [gx,gy]=heroine.coils[j];vine(ctx,CX+7*S,B-(30+j*15)*S,hx+gx*S,B-gy*S,i*.65+j,12*S*(j?1:-1),j?7:9);}
   ctx.drawImage(heroine.cv,hx-px,0);pair.boxes[form].push(box(cell));layer.boxes[form].push(box(heroine.cv));c.drawImage(cell,i%6*CW,Math.floor(i/6)*CH);
   hc.drawImage(heroine.cv,i%6*CW,Math.floor(i/6)*CH);
  }
  fs.writeFileSync(path.join(dest,pair.file.replace('{form}',form)),sheet.toBuffer('image/png'));
  fs.writeFileSync(path.join(dest,layer.file.replace('{form}',form)),heroSheet.toBuffer('image/png'));
 }
 const manifest={creature:'carnivorous-plant',cell:[CW,CH],baseline:B,centerX:CX,idleHeight:211,scale:1/S,motionCheck:true,moves};
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
