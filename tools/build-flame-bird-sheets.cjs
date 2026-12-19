// Articulated textured Flame Bird rig. Each drawing is baked as a right-facing cel.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),dest=path.join(dist,'assets/flame-bird');
const CW=440,CH=416,CX=314,CY=233,S=.75,PI=Math.PI,TAU=2*PI;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const parts={
 near:{pivot:[176,177],keep:43,poly:[[158,158],[143,130],[165,83],[214,28],[297,-8],[475,-8],[475,105],[395,177],[312,217],[248,230],[193,206]]},
 far:{pivot:[137,141],keep:33,poly:[[10,20],[130,-6],[155,53],[174,102],[151,148],[113,162],[84,146],[53,142],[24,108],[10,63]]},
 tail:{pivot:[164,234],keep:28,poly:[[149,211],[203,210],[242,221],[470,211],[478,340],[176,340],[152,280],[135,254]]},
 feet:{pivot:[115,252],keep:21,poly:[[47,266],[70,242],[108,236],[147,248],[158,274],[158,335],[48,335]]}
};
const sheet=(name,frames=12,info={})=>({file:name+'.png',frames,cols:6,...info});
const attack=(name)=>sheet(name,12,{tell:[0,4],active:[5,7],recover:[8,11],hit:5,motionCheck:true});
const moves={idle:sheet('idle',12,{loop:true,motionCheck:true}),flight:sheet('flight',12,{loop:true,motionCheck:true}),glide:sheet('glide',12,{loop:true,motionCheck:true}),
 hiyoku:attack('hiyoku'),charged:attack('charged'),haneya:sheet('haneya',18,{tell:[0,4],active:[5,13],recover:[14,17],hits:[5,8,11],motionCheck:true}),
 hifuri:sheet('hifuri',24,{tell:[0,5],active:[6,17],recover:[18,23],motionCheck:true}),
 dive:sheet('dive',12,{motionCheck:true}),climb:sheet('climb',12,{motionCheck:true}),
 hurt:sheet('hurt',6,{short:true,motionCheck:true}),downed:sheet('downed',12,{motionCheck:true}),frozen:sheet('frozen',12,{motionCheck:true}),
 rise:sheet('rise',12,{motionCheck:true}),defeat:sheet('defeat',12,{motionCheck:true})};
function wave(phase,style='idle'){
 const sin=Math.sin(phase),cos=Math.cos(phase);
 if(style==='flight')return {near:.27+.84*sin,far:.18+.69*Math.sin(phase-.32),fold:.94-.10*cos,tail:-.07-.14*sin,feet:.32+.12*cos,pitch:.06+.05*cos,bob:2.4*cos};
 if(style==='glide')return {near:.28+.17*sin,far:.20+.15*Math.sin(phase-.5),fold:.91+.05*cos,tail:.05-.13*cos,feet:.37+.07*sin,pitch:-.045+.025*cos,bob:1.4*cos};
 return {near:.13+.94*sin,far:.05+.78*Math.sin(phase-.46),fold:.94-.10*cos,tail:-.07-.13*sin,feet:.12+.14*cos,pitch:.22+.055*cos,bob:3.4*cos};
}
function blend(a,b,u){return Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],u)]));}
const rest=wave(0),settled={...rest,near:rest.near-.045,far:rest.far+.025,tail:rest.tail+.03,bob:rest.bob-.8},tuck={near:.94,far:.77,fold:.57,tail:.30,feet:-.20,pitch:-.42,bob:0};
function pose(name,i,n){
 const t=i/(n-1),phase=i/n*TAU;
 if(name==='idle'||name==='flight'||name==='glide')return wave(phase,name);
 if(name==='hiyoku'||name==='charged'){
  const power=name==='charged'?1.18:1;
  const b=[0,.26,.52,.77,1,1,.80,.55,.4,.22,.09,0][i];
  if(i<5)return blend(rest,{near:-.88*power,far:-.70*power,fold:.90,tail:.21,feet:.28,pitch:.40,bob:-3},smooth(b));
  return blend(settled,{near:1.26,far:1.03,fold:.98,tail:-.28,feet:.34,pitch:.035,bob:1},b);
 }
 if(name==='haneya'){
  if(i<5)return blend(rest,{near:-.47,far:-.56,fold:.87,tail:.18,feet:.30,pitch:.12,bob:-2},smooth(i/4));
  if(i<14){
   const beat=(i-5)%3,j=Math.floor((i-5)/3),v=[1,.48,.12][beat];
   return {near:mix(-.67,1.02,v)+j*.035,far:mix(-.57,.90,v)-j*.045,fold:.79+.18*v,tail:.11-.30*v+j*.025,feet:.24+.09*v,pitch:.10-.07*v+j*.015,bob:-3*v};
  }
  return blend({near:-.52,far:-.39,fold:.90,tail:.10,feet:.30,pitch:.14,bob:0},settled,smooth((i-14)/3));
 }
 if(name==='hifuri'){
  if(i<6)return blend(rest,{near:-.57,far:-.52,fold:.87,tail:-.15,feet:.35,pitch:.07,bob:-2},smooth(i/5));
  if(i<18){const p=(i-6)/12*TAU;return {near:.21+.55*Math.sin(p),far:.13+.46*Math.sin(p-.45),fold:.93+.07*Math.cos(p),tail:.06+.13*Math.cos(p),feet:.33+.05*Math.sin(p),pitch:-.055+.025*Math.cos(p),bob:1.8*Math.cos(p)};}
  return blend(wave(TAU*.91,'flight'),settled,smooth((i-18)/5));
 }
 if(name==='dive')return blend(rest,{near:.72,far:.63,fold:.64,tail:-.20,feet:.45,pitch:-.30,bob:0},smooth(t));
 if(name==='climb')return blend(wave(phase,'flight'),wave(phase),smooth(t));
 if(name==='hurt')return blend(rest,{near:1.26,far:-.55,fold:.78,tail:.32,feet:-.22,pitch:-.36,bob:-2},[.25,1,.72,.49,.22,0][i]);
 if(name==='downed')return blend(rest,tuck,smooth(t));
 if(name==='frozen')return blend(rest,{near:.82,far:.63,fold:.70,tail:.24,feet:-.16,pitch:-.31,bob:0},smooth(t));
 if(name==='rise')return blend(tuck,wave(phase),smooth(t));
 if(name==='defeat')return blend(rest,{near:1.43,far:1.02,fold:.59,tail:.40,feet:-.25,pitch:-.92,bob:0},smooth(t));
 throw Error(name);
}
function pathPoly(ctx,poly){ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();}
function rig(im){
 const make=()=>createCanvas(im.width,im.height);
 const extract=(part,minus=[])=>{
  const cv=make(),c=cv.getContext('2d');c.drawImage(im,0,0);
  c.globalCompositeOperation='destination-in';c.fillStyle='white';pathPoly(c,part.poly);c.fill();
  c.globalCompositeOperation='destination-out';for(const x of minus){pathPoly(c,x.poly);c.fill();}
  return cv;
 };
 const near=extract(parts.near),far=extract(parts.far,[parts.near]),tail=extract(parts.tail,[parts.near,parts.far]),feet=extract(parts.feet,[parts.near,parts.far,parts.tail]);
 const body=make(),b=body.getContext('2d');b.drawImage(im,0,0);b.globalCompositeOperation='destination-out';b.fillStyle='white';
 for(const p of Object.values(parts)){
  b.save();pathPoly(b,p.poly);b.clip();b.beginPath();b.rect(0,0,im.width,im.height);b.arc(...p.pivot,p.keep,0,TAU,true);b.fill('evenodd');b.restore();
 }
 return {near,far,tail,feet,body};
}
function draw(layers,p){
 const cv=createCanvas(CW,CH),c=cv.getContext('2d');c.translate(CX,CY+p.bob*S);c.scale(-S,S);
 c.rotate(p.pitch);c.translate(-110,-212);
 function pivot(key,angle,sx=1,sy=1){
  const [x,y]=parts[key].pivot;c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);c.translate(-x,-y);c.drawImage(layers[key],0,0);c.restore();
 }
 // The far wing starts at a steeper source angle; use its own larger
 // hinge excursion so both wings reach the downstroke together.
 pivot('far',p.far*1.8+.72,p.fold*.93,.96+.05*Math.cos(p.far));
 pivot('tail',p.tail,1,.93+.08*Math.cos(p.tail*2));
 pivot('feet',p.feet,1,1);
 c.drawImage(layers.body,0,0);
 pivot('near',p.near,p.fold,.96+.06*Math.cos(p.near));
 c.setTransform(1,0,0,1,0,0);
 return cv;
}
function lowest(cv){
 const {data}=cv.getContext('2d').getImageData(0,0,CW,CH);
 for(let y=CH-1;y>=0;y--)for(let x=0;x<CW;x++)if(data[(y*CW+x)*4+3]>32)return y+1;
 throw Error('empty cel');
}
// Bake the projectile flame texture at an independent centered registration.
function makeWingFx(im){
 const w=256,h=208,cols=6,frames=12,src=createCanvas(190,132),c=src.getContext('2d');
 c.drawImage(im,0,0,190,132);const original=c.getImageData(0,0,190,132);
 const atlas=createCanvas(w*cols,h*2),out=atlas.getContext('2d');
 for(let i=0;i<frames;i++){
  const cel=createCanvas(w,h),cx=cel.getContext('2d'),phase=i/frames*TAU,d=c.createImageData(190,132);
  for(let y=0;y<132;y++)for(let x=0;x<190;x++){
   const k=(y*190+x)*4,[r,g,b,a]=original.data.subarray(k,k+4);
   const lum=(r*.3+g*.6+b*.1)/255,u=clamp(.20+lum*.78+.10*Math.sin(x*.11+y*.13+phase));
   d.data[k]=255;d.data[k+1]=Math.round(65+u*185);d.data[k+2]=Math.round(14+Math.pow(u,2)*190);d.data[k+3]=a;
  }
  const tex=createCanvas(190,132),tc=tex.getContext('2d');tc.putImageData(d,0,0);
  const dx=33+3*Math.sin(phase),dy=38+3*Math.cos(phase);
  // Soft, independently moving flame fringe, then the hotter body texture.
  cx.save();cx.globalAlpha=.23;cx.filter='blur(5px)';cx.drawImage(tex,dx-8,dy-4,204,142);cx.restore();
  cx.drawImage(tex,dx,dy);out.drawImage(cel,i%cols*w,Math.floor(i/cols)*h);
 }
 fs.writeFileSync(path.join(dest,'wing-fx.png'),atlas.toBuffer('image/png'));
 return {file:'wing-fx.png',frames,cols,cell:[w,h],pivot:[166,104],referenceWidth:190};
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});const im=await loadImage(path.join(dist,'flame-bird.webp')),layers=rig(im);
 for(const [name,m] of Object.entries(moves)){
  const sheet=createCanvas(CW*m.cols,CH*Math.ceil(m.frames/m.cols)),c=sheet.getContext('2d');
  if(['downed','frozen','rise','defeat'].includes(name))m.groundY=[];
  for(let i=0;i<m.frames;i++){
   const cv=draw(layers,pose(name,i,m.frames));if(m.groundY)m.groundY.push(lowest(cv));
   c.drawImage(cv,CW*(i%m.cols),CH*Math.floor(i/m.cols));
  }
  fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));
 }
 const wing=makeWingFx(await loadImage(path.join(dist,'flame-bird-wing.webp')));
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'flame-bird',cell:[CW,CH],baseline:CY,centerX:CX,pivot:'center',idleHeight:335*S,scale:230/(470*S),moves,projectiles:{wing}},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
