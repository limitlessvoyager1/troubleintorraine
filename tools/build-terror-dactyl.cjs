// Reassemble the painted Terror artwork with independently posed wings,
// weapon joints, string, legs and torso. Run from the repository root.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const fs=require('fs'),dir='dist/assets/terror-dactyl/';
fs.mkdirSync(dir,{recursive:true});
const art={},manifest={cell:[360,256],centerX:180,baseline:242,idleHeight:180,motionCheck:true,moves:{}};
const pi=Math.PI,s=Math.sin,cos=Math.cos;
let c;
function layer(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
function cut(key,x,y,mask){
 c.save();c.translate(-x,-y);
 if(mask)c.clip(new Path2D(mask));
 c.drawImage(art[key],0,0);c.restore();
}
function line(path,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(path))}
function fill(path,col){c.fillStyle=col;c.fill(new Path2D(path))}
function gradient(x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
}
// Membrane tension changes as the wrist folds. The rear wing leads the front.
function wing(phase,fold,far){
 const beat=cos(phase),reach=far?-1:1;
 c.save();c.scale(reach*(far?.77:1),1-.66*fold);
 const x=51+fold*32,y=-27+beat*48-fold*17;
 const tip=136+fold*15-22*beat*beat,ty=y+56*cos(phase-.58)-20+fold*6;
 const mx=x+47,my=y+36+26*cos(phase-.45),nx=x+13,ny=y+48+12*beat;
 const shape='M0 0 Q25 '+(y*.25-8)+' '+x+' '+y+' Q'+(x+32)+' '+(ty-9)+' '+tip+' '+ty+
 ' Q'+(x+32)+' '+(y+9)+' '+mx+' '+my+' Q'+(x+15)+' '+(y+21)+' '+nx+' '+ny+' Q36 30 0 13Z';
 fill(shape,gradient(x,y-18,x+11,my+14,'#31332a','#4a5846','#858562','#ad7849'));
 line(shape,'#3b251b',2);
 c.save();c.clip(new Path2D(shape));
 for(let i=0;i<1000;i++){
  c.fillStyle=i%2?'#ffeead38':'#32180944';
  c.fillRect(75+74*cos(74.74*i),y+100*s(3.376*i),1.4,1.4);
 }
 for(let i=0;i<84;i++){
  const t=i/84;
  line('M'+x+' '+y+' l'+(106*t-10)+' '+(99-148*t),'rgba(245,207,129,'+(.05+.14*s(i*43)**2)+')',.75);
 }
 c.restore();
 for(const [a,b] of [[tip,ty],[mx,my],[nx,ny]]){
  const p='M'+x+' '+y+' Q'+((a+x)/2)+' '+((b+y)/2-8)+' '+a+' '+b;
  line(p,'#35261c',3);line(p,'#deae6a',1);
 }
 const bone='M0 0 Q25 '+(y*.25-8)+' '+x+' '+y;
 line(bone,'#251b15',11);line(bone,'#81674b',8);line(bone,'#d1b083',2);
 line('M'+(x-5)+' '+(y+6)+' q4 -15 11 -5','#ccb089',2);
 c.restore();
}
function mount(k,i,t){
 const p=2*pi*i/12,attack=k==='sweep'||k==='dive',fold=attack?s(pi*t):0;
 if(k==='fallen'){
  layer(0,-3,.043*Math.exp(-2*t)*s(t*11),()=>{
   c.scale(1-.04*s(pi*t),1-.19*s(pi*t));cut('fallenMount',150,185);
  });return;
 }
 if(k==='fall'){
  layer(0,-70,.48-.84*t,()=>{c.scale(1,.9+.13*s(p));cut('fallingMount',146,119,'M0 0H280V143L225 180H0Z')});return;
 }
 const aim=k==='airArrow'&&i>=2&&i<=12;
 const key=aim?(i<7?'mountedAim':'mountedRelease'):fold>.53?k:k==='flinch'?'mountHit':'flight';
 const [ax,ay,mask]={
  flight:[145,92,'M0 0H191L183 65L168 78L170 100L207 120V140H126L119 103L100 98L0 140Z'],
  mountedAim:[145,141,'M70 0H183L176 117L162 131L165 149L208 173V198H140L117 156L75 147L0 190V133L77 98L100 90Z'],
  mountedRelease:[143,140,'M75 0H194L180 111L162 133L166 154L210 173V199H145L113 148L73 145L0 178V127L71 95Z'],
  sweep:[142,138,'M0 0H198L166 122L177 141L239 151V170H0Z'],
  dive:[132,116,'M0 138L81 81L100 0H160L148 70L147 123L200 110V165L61 194H0Z'],
  mountHit:[143,121,'M0 0H195L171 104L155 125L200 155V188H110L89 131L73 96L0 60Z']
 }[key];
 const angle=attack?(k==='dive'?-.18:-.06)*s(2*pi*t):k==='flinch'?.35*s(pi*t):.045*s(p);
 layer(0,-59+5*fold+4*cos(p),angle,()=>{
  layer(-14,2,0,()=>wing(p+.42,fold,true));
  const size=aim?.82:1;
  layer(0,0,0,()=>{c.scale(size,size);cut(key,ax,ay,mask)});
  layer(21,1,0,()=>wing(p,fold,false));
 });
}
function limb(x,y,u,v,w,kind){
 const length=Math.hypot(u-x,v-y);
 layer(x,y,Math.atan2(v-y,u-x),()=>{
  const colors=kind==='sleeve'?['#191b10','#85814b','#414827','#222013']:kind==='skin'?['#794026','#ffdaa3','#a05837']:['#2e1711','#966340','#553529','#20130f'];
  const d='M0 0H'+length;
  line(d,'#241611',w+2);line(d,gradient(0,-w/2,0,w/2,...colors),w);
  if(kind!=='skin')for(let i=4;i<length;i+=7)line('M'+i+' '+(-w*.42)+'l-2 '+w*.85,'#d6b68288',1);
 });
}
function arm(x,y,u,v,hx,hy){
 limb(x,y,u,v,15,'sleeve');limb(u,v,hx,hy,10);limb(hx-1,hy,hx+2,hy,9,'skin');
}
function blade(x,y,r){
 layer(x,y,r,()=>{
  line('M-15 0H9','#351a0c',5);line('M6 -9V9','#52311e',5);line('M6 -9V9','#deb472',2);
  const d='M9 -4L68 -2L86 0L68 2L9 4Z';
  fill(d,gradient(0,-4,0,4,'#fff9dd','#92867a','#49443f','#f8ebd4'));line(d,'#473325',1);line('M10 -3L78 0','#fff5da',1);
 });
}
function bow(x,y,r,pull,arrow){
 layer(x,y,r,()=>{
  const d='M18 -55C32 -47 -13 -31 0 0C-12 31 34 46 18 55';
  line(d,'#351d10',5);line(d,'#af7134',3);line(d,'#ffd386',1);
  line('M18 -55L'+pull+' 0L18 55','#c0ac85',1);
  if(arrow){line('M'+pull+' 0h-81','#382718',2);fill('M'+(pull-86)+' 0l10 -3v6Z','#c4b9a2')}
 });
}
function warrior(k,i,t,bare){
 const p=i*pi/6,bob=s(p),run=k==='walk'||k==='rush'&&i<10;
 if(k==='down'){
  layer(0,0,.09*(1-t)*cos(10*t),()=>{
   c.scale(.9,.9-.14*s(pi*t));cut('riderDown',150,190,bare?'M0 0H144L143 114L176 129L235 146H300V200H0Z':null);
  });return;
 }
 if(k==='dismount'||k==='tumble'){
  layer(0,-75,(k==='tumble'?.65:-.42)*(1-2*t),()=>{
   c.scale(.78,.78+.12*s(pi*t));
   cut(k==='tumble'?'riderAirHit':'dismount',150,106,bare?'M0 0H190L159 94L171 170L260 190H0Z':null);
  });return;
 }
 const archery=['arrow','airShot','bowStrike','ready'].includes(k),jump=k==='airShot'&&i<11;
 const bend=k==='rise'?(1-t)**2:k==='hurt'?s(pi*t):k==='rush'?s(pi*t):k==='slash'?.42*s(pi*t):0;
 const tilt=run?-.35:k==='guard'?-.16*s(pi*t):-.53*bend+.045*bob;
 const hip=-81+26*bend+(run?4*cos(2*p):3*bob);
 // Alternating knee lift and heel strike, with the two feet passing at mid-stride.
 if(run||jump){
  for(const side of [1,-1]){
   const q=p+(side===1?0:pi),x=jump?side*14:46*cos(q),y=jump?-21+side*10:-7-31*Math.max(0,s(q));
   const knee=(x/2)-Math.sqrt(Math.max(0,45**2-((hip-y)**2+x*x)/4)),h=(hip+y)/2-5;
   limb(0,hip,knee,h,21);limb(knee,h,x,y,15);limb(x,y,x-16,y+3,9);
  }
 }else{
  layer(0,hip,0,()=>{c.scale(1+bend*.24,-hip/81);cut('riderGuard',164,109,'M142 114L152 110H246V200H0V164L121 143L134 120Z')});
 }
 layer(0,hip,tilt,()=>{
  cut('riderGuard',164,109,'M127 0H220V56H125Z');
  cut('riderDrawBare',171,109,'M158 55L187 58L185 79L217 75L209 130H143L155 90L154 71Z');
  if(archery||k==='hurt'||k==='rise'){
   if(!bare)layer(15,-12,-.5,()=>{line('M0 0V60','#391e16',7);line('M0 0V60','#99654a',4);line('M-6 2H6','#e0ba89',3)});
   const shot=k==='arrow'||k==='airShot',strike=k==='bowStrike'?s(pi*t):0;
   const r=shot?-.91*Math.max(0,1-i/4)-.9*Math.max(0,(i-9)/5)+.04*bob:-.93+1.32*strike+.13*bob;
   const x=-34-26*cos(r)-28*strike+6*cos(p),y=-49-37*s(r)+5*bob+4*cos(p),pull=shot&&i<6?18+43*Math.min(1,i/5):18+3*bob;
   arm(-11,-53,(x-11)/2,y+6,x,y);
   bow(x,y,r,pull,shot&&i<6);
   arm(12,-53,shot&&i>=4?36:5,-24-31*(shot?1:0),shot&&i>=6&&i<10?16:x+pull*cos(r),shot&&i>=6&&i<10?-61+4*bob:y+pull*s(r));
  }else{
   let r=-.65+.16*bob,x=-20+4*cos(p),y=-10+5*bob;
   if(k==='guard'){r=1.13+.18*bob;x=-40+5*cos(p);y=-29+5*bob}
   if(k==='slash'||k==='rush'){
    const angles=k==='slash'?[-.6,-.9,-1.3,-1.65,-1.2,-.55,0,.52,1.02,1.37,1.05,.57,0,-.59,-.96,-1.12,-.95,-.7]:[-.6,-1.2,-2,-2.7,-3,-3.3,-3.5,-3.9,-4.55,-5.48,-6.28,-6.9,-7.22,-7.12,-6.99,-6.9,-6.87,-6.93];
    r=angles[i]-tilt;x=-13-40*cos(angles[i]);y=-39-31*s(angles[i]);
   }
   arm(-11,-53,-24,-31,x,y);arm(14,-53,13+12*cos(p),-23,x+5,y+3);blade(x,y,pi+r);
  }
 });
}
async function build(){
 for(const key of 'flight mountedAim mountedRelease sweep dive mountHit fallingMount fallenMount riderGuard riderDrawBare riderDown riderAirHit dismount'.split(' ')){
  const im=await loadImage('dist/assets/terror-'+key+'.webp'),scale=Math.min(290/im.width,180/im.height);
  const cv=art[key]=createCanvas(300,200);cv.getContext('2d').drawImage(im,150-im.width*scale/2,190-im.height*scale,im.width*scale,im.height*scale);
 }
 function sheet(k,mounted=false,bare=false){
  const name=k+(bare?'Bare':''),air=mounted&&k!=='fallen'||['dismount','tumble'].includes(k);
  const n=['rush','slash','airArrow','sweep','dive'].includes(k)?18:['arrow','airShot'].includes(k)?15:12;
  const w=mounted?420:360,h=mounted?392:256,base=h-14,pivot=mounted&&air?250:air?188:base;
  const cv=createCanvas(w*6,h*Math.ceil(n/6)),ctx=cv.getContext('2d'),tile=createCanvas(w,h);c=tile.getContext('2d');
  for(let i=0;i<n;i++){
   c.clearRect(0,0,w,h);c.save();c.translate(w/2,pivot);c.scale(-1,1);c.lineJoin=c.lineCap='round';
   if(mounted)mount(k,i,i/(n-1));else warrior(k,i,i/(n-1),bare);
   c.restore();
   let dy=0;
   if(!air){
    const pixels=c.getImageData(0,0,w,h).data;let j=pixels.length-1;while(j>=0&&pixels[j]<=32)j-=4;
    dy=base-Math.floor(j/(4*w));
   }
   ctx.drawImage(tile,i%6*w,Math.floor(i/6)*h+dy);
  }
  const def=manifest.moves[name]={file:name+'.png',frames:n,cols:6,cell:[w,h],baseline:base,centerX:w/2,pivotY:pivot};
  if(air)def.airborne=Array.from({length:n},(_,i)=>i);
  if(['flight','idle','walk','ready'].includes(k))def.loop=true;
  const phase={airArrow:[7,7],sweep:[6,11],dive:[6,11],slash:[6,13],rush:[6,11],bowStrike:[4,7],arrow:[6,6],airShot:[6,6]}[k];
  if(phase){const [a,b]=phase;Object.assign(def,{tell:[0,a-1],active:[a,b],recover:[b+1,n-1],hit:k==='rush'?10:a});}
  fs.writeFileSync(dir+def.file,cv.toBuffer('image/png'));
 }
 for(const k of ['flight','airArrow','sweep','dive','flinch','fall','fallen'])sheet(k,true);
 for(const k of ['idle','walk','guard','rush','slash','bowStrike','ready','arrow','airShot','dismount','hurt','tumble','down','rise']){
  sheet(k,false,['bowStrike','ready'].includes(k));
  if(['arrow','airShot','dismount','hurt','tumble','down','rise'].includes(k))sheet(k,false,true);
 }
 fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
}
build().catch(e=>{console.error(e);process.exitCode=1});
