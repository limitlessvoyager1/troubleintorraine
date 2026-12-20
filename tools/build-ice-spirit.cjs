// Joint-driven Ice Spirit cels. All coordinates are relative to the waist.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const dir='dist/assets/ice-spirit/',S=352;
fs.mkdirSync(dir,{recursive:true});
const manifest={creature:'ice-spirit',cell:[S,S],grounded:false,baseline:284,centerX:176,idleHeight:205,moves:{}};
const {sin,cos,PI}=Math;
for(const name of ['idle','drift','form','fade','lob','slap','drain','possess','hurt','defeat']){
 const cast=name==='lob',slap=name==='slap',drain=name==='drain',poss=name==='possess';
 const frames=name==='hurt'?8:cast||name==='defeat'?18:12;
 const m=manifest.moves[name]={file:name+'.png',frames,cols:6};
 if(name==='hurt')m.short=true;
 if(['idle','drift'].includes(name))m.loop=true;
 if(cast||slap||drain||poss)Object.assign(m,cast?{tell:[0,6],active:[7,10],recover:[11,17],hit:7}:{tell:[0,4],active:[5,7],recover:[8,11],hit:6});
 const cv=createCanvas(S*6,S*Math.ceil(frames/6)),c=cv.getContext('2d');
 for(let i=0;i<frames;i++){
  const a=2*PI*i/frames,t=i/(frames-1),w=sin(a),fly=Number(name==='drift');
  const wind=m.tell&&i<m.hit?sin(PI*.5*i/m.hit):0;
  const push=m.tell&&i>=m.hit?(cast?[.94,1,.97,.88,.78,.62,.45,.29,.15,.06,0]:[.81,1,.9,.65,.38,.14,0])[i-m.hit]:0;
  const hurt=name==='hurt'?sin(PI*Math.sqrt(t)):0,loss=name==='defeat'?t:0;
  const scatter=name==='fade'?t*t:name==='form'?(1-t)**2:loss**1.55;
  const lean=.26*fly-.31*wind+push*(cast?.17:.45)-.56*hurt-.22*loss;
  const ink='#102456',deep='#254b99',mid='#398cdc',cyan='#70e6ff',frost='#d6fcff';
  c.save();c.translate(i%6*S+176,Math.floor(i/6)*S+169+4*w+wind*4-6*push-8*hurt);
  c.lineJoin='round';
  function shape(d,fill,stroke,width=1){
   const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function crystal(x,y,angle,len,r){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(len/30,r/6);
   shape('M0 0L8 -6 30 0 10 6Z',mid,ink,1.25);
   shape('M0 0L8 -6 30 0 9 -1Z',frost);
   shape('M9 -1L30 0 10 6Z',cyan);shape('M0 0L9 -1 10 6Z',deep);c.restore()
  }
  function gleam(x,y,size){
   c.save();c.translate(x,y);c.scale(size,size);
   shape('M0 -1L.16 -.16 .75 0 .16 .16 0 1 -.16 .16 -.75 0 -.16 -.16Z','white');c.restore()
  }
  // Fragments separate radially, then accelerate downward as the core shatters.
  for(let j=0;j<42;j++){
   const u=(j*.618+t)%1,q=2.4*j,rad=26+17*sin(a+j)+scatter*(55+j%7*7);
   const x=cos(q)*rad-10,y=sin(q)*(74+scatter*24)+loss*loss*47+9*cos(a+j);
   c.globalAlpha=(.46+.5*sin(PI*u))*(1-.62*loss);
   if(j%3===0||scatter>.1)crystal(x,y,q+a,4+scatter*(8+j%11),1.6+scatter*3);
   else gleam(x,y,1+4*sin(PI*u))
  }
  c.globalAlpha=1-scatter*.99;
  // Braided trails share a root. The wave arrives later at each successive tip.
  for(let j=-2;j<=2;j++){
   const l=[],r=[],h=[];
   for(let k=0;k<=22;k++){
    const u=k/22,x=j*5+(17+3*j)*sin(u*6-a+j*.45)*u-(fly*59+push*50-hurt*35)*u*u;
    const y=u*(108-Math.abs(j)*9)+4*cos(a+j)*u;
    const b=(10+2*sin(7*u-a))*(1-u);
    l.push([x-b,y]);r.push([x+b,y]);h.push([x+.35*b,y])
   }
   shape('M'+l.join('L')+'L'+r.slice().reverse().join('L')+'Z',j%2?mid:deep,ink,1.4);
   shape('M'+h.join('L')+'L'+r.reverse().join('L')+'Z',cyan,frost,1);
  }
  c.rotate(lean);
  for(let j=0;j<7;j++){
   const d=sin(a+j*.66)*9;
   shape('M2 -64Q-36 '+(-83+d)+' '+(-82-20*fly+j*5)+' '+(-69+j*10+d)+'Q-42 '+(-82+9*j+d)+' 0 -39Z',j%2?deep:mid,ink,1.5);
   crystal(-8,-59+j*2,3.51-j*.15+.11*sin(a+j),52+9*cos(a+j),5)
  }
  function arm(side){
   const near=side<0;
   let x=side*37+8+6*sin(a+side)-35*fly,y=near?10+6*w:4+6*cos(a);
   if(cast){
    const q=wind+push;
    x=x*(1-q)+wind*(20+side*8)+push*(46+side*7);
    y=y*(1-q)-wind*(22+side*15)-push*(20+side*27);
   }else{
    x+=wind*(slap&&near?-31:side*19)+push*(slap?(near?96:-32):poss?64-side*13:53-side*19);
    y-=wind*(poss?70:drain?37:48)+push*(slap?60-14*(i-5):drain?26+side*14:45+side*12)
   }
   x-=hurt*33;y-=hurt*26;
   const sx=side*17,sy=-33,ex=(x+sx)/2+side*(10+wind*8)-9,ey=(y+sy)/2+14-9*push;
   function limb(ax,ay,bx,by){
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));c.scale(Math.hypot(by-ay,bx-ax)/30,1);
    shape('M-4 0L2 -7 14 -6 31 -3 32 4 8 7Z',deep,ink,2);
    shape('M1 -5L15 -5 30 -2 11 1Z',frost);shape('M11 1L30 -2 28 2 5 6Z',mid);c.restore()
   }
   limb(sx,sy,ex,ey);crystal(ex,ey,3.6+side*.24,17,5);limb(ex,ey,x,y);
   c.save();c.translate(x,y);c.rotate(cast?(.9*(1-wind-push)-side*.32*push):.75*Math.atan2(y-ey,x-ex));
   shape('M-3 -3L5 -6 10 -4 9 5 1 4Z',cyan,ink,1.5);
   for(let j=-2;j<=2;j++)crystal(6,j*1.8,j*(.12+.12*push),14-Math.abs(j)*2,1.6);
   c.restore();
   if((poss||drain)&&push)gleam(x,y,14*push)
  }
  arm(1);
  shape('M-8 -51L9 -49 13 -41 23 -35 16 -21 9 -7 18 8 8 29 -2 43 -14 19 -17 5 -12 -10 -24 -35 -9 -40Z',deep,ink,2.8);
  shape('M-19 -35L4 -25 20 -34 8 -10 4 9 -10 -7Z',mid,cyan,2);
  shape('M-17 -30L3 -20 18 -30 5 -10Z',frost);
  shape('M-13 1L2 10 15 1 5 21 -3 35 0 17Z',cyan);
  crystal(4,-31,1.57,23,6);gleam(4,-24,7+4*wind);
  for(let j=0;j<3;j++)crystal(-15,-31+j*3,3.94-j*.33+.08*w,29-j*4,6);
  arm(-1);
  c.translate(4,-58);c.rotate(-lean*.55+.08*w);
  shape('M-19 1L-13 -17 4 -22 19 -13 17 -1 21 5 16 7 12 16 4 17 -8 10 -17 14Z',mid,ink,2.4);
  shape('M-5 -8L17 -10 16 0 19 5 15 6 11 14 3 9Z',cyan);
  shape('M-9 -7L9 -3 18 -7 15 1 6 5 -2 2Z',ink);
  shape('M-3 -3L8 0 5 2 1 1ZM13 -1L17 -4 15 1Z','white');
  for(let j=-2;j<=2;j++)crystal(j*6,-9,4.35+j*.41,29-6*Math.abs(j)+2*w,6);
  shape('M-20 -13L-3 -10 8 -16 10 -9 19 -13 9 -4 -4 -8 -20 9Z',deep,cyan,1.5);
  crystal(-4,-3,2.67,22,4);gleam(8,-10,5+3*cos(a));
  c.restore()
 }
 fs.writeFileSync(dir+m.file,cv.toBuffer('image/png'));
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
