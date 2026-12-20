// Joint-driven Fire Spirit cels. All coordinates are relative to the waist.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const dir='dist/assets/fire-spirit/',S=352;
fs.mkdirSync(dir,{recursive:true});
const manifest={creature:'fire-spirit',cell:[S,S],grounded:false,baseline:284,centerX:176,idleHeight:205,moves:{}};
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
  const hit=name==='hurt'?sin(PI*Math.sqrt(t)):0;
  const loss=name==='defeat'?t:0,disperse=name==='fade'?t*t:name==='form'?(1-t)**2:loss**1.45;
  const lean=.24*fly-.32*wind+push*(cast?.2:.47)-.64*hit-.19*loss;
  c.save();c.translate(i%6*S+176,Math.floor(i/6)*S+169+4*w+wind*6-8*push-7*hit);
  c.lineJoin=c.lineCap='round';
  const ink='#310f25',lava='#ff4c14',hot='#ffbb31',light='#fff8ae';
  function path(d,fill,stroke,width=1){
   const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function glow(x,y,r){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'#fffcc9');g.addColorStop(.18,'#ffda52ed');g.addColorStop(.47,'#ff631789');g.addColorStop(1,'#ff330000');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  // Nested curves taper along a travelling wave. Each flame has an independent phase.
  function flame(x,y,dx,dy,r,phase,amp){
   const len=Math.hypot(dx,dy);
   for(const [fraction,width,col] of [[1,1,'#9b1c24'],[.96,.88,lava],[.79,.59,hot],[.54,.32,light]]){
    let l=[],h=[];
    for(let k=0;k<=24;k++){
     const u=k/24,v=u*fraction;
     const wave=amp*sin(8*v-phase)*sin(v*PI)+amp*.4*v*sin(12*v-phase);
     const X=x+dx*v-dy*wave/len,Y=y+dy*v+dx*wave/len;
     const z=r*width*(1-u)**.95*(1+.32*sin(u*11-phase));
     l.push([X-dy*z/len,Y+dx*z/len]);h.push([X+dy*z/len,Y-dx*z/len])
    }
    path('M'+l.join('L')+'L'+h.reverse().join('L')+'Z',col)
   }
  }
  // Embers lift clear of the flame tips as the body breaks apart.
  for(let j=0;j<48;j++){
   const u=(j*.618+i/frames)%1,theta=j*2.4+a*.3;
   const x=cos(theta)*(25+disperse*86+j%9*3)-u*35,y=86-u*204-19*disperse;
   c.globalAlpha=(.32+.68*sin(PI*u))*(1-loss*.8);
   const r=1+j%3+disperse*4;
   if(j%4===0)glow(x,y,r*2);
   path('M'+x+' '+y+'l'+r+' '+(-r*2)+' l0 '+(r*2)+' -'+r+' '+r+'Z',j%2?hot:lava)
  }
  c.globalAlpha=1-disperse*.99;
  const tail=-fly*51-push*53+hit*37;
  for(let j=-3;j<=3;j++){
   const q=a+j*.68;
   flame(j*4,-4,tail+13*sin(q)+j*7,112-11*Math.abs(j)+6*cos(q),11-Math.abs(j),q,19+2*j)
  }
  c.rotate(lean);
  for(let j=0;j<8;j++){
   const q=a+j*.72;
   flame(-4,-51+j*2,-56-21*fly-19*cos(q),-48+9*j+9*sin(q),11,q,10)
  }
  function arm(side){
   const near=side===-1;
   const x0=side*16,y0=-34;
   let x=side*34+6+7*sin(a+side)-fly*25,y=near?18+7*w:-3+6*cos(a);
   if(cast){
    x+=(near?34:-18)*wind+(near?65:-14)*push;
    y-=(near?44:22)*wind+(near?41:10)*push;
   }else{
    x+=wind*(slap&&near?-30:side*21)+push*(slap?(near?87:-37):poss?68-side*13:57-side*18);
    y-=wind*(poss?66:drain?40:47)+push*(slap?58-12*(i-5):drain?28+side*17:50+side*12)
   }
   x-=hit*38;y-=hit*28;
   const ex=(x+x0)*.5+side*(13+wind*10)-9,ey=(y+y0)*.5+11-10*push;
   flame(ex,ey,-24+7*w,-23+side*9,7,a+side,5);
   function segment(ax,ay,bx,by,r){
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));const d=Math.hypot(by-ay,bx-ax);
    path('M-3 0Q1 '+(-1.8*r)+' '+d+' -3L'+(d+2)+' 3Q3 '+(r*1.4)+' -3 0Z','#732037',ink,2);
    path('M0 -2Q7 '+(-r*1.4)+' '+d+' -2L'+d+' 0Q6 -3 0 2Z',lava,hot,1.3);
    path('M0 2L'+d*.45+' 0 '+d*.6+' 3 '+d+' 1',null,hot,1.3);c.restore()
   }
   segment(x0,y0,ex,ey,8);segment(ex,ey,x,y,7);
   c.save();c.translate(x,y);c.rotate(cast&&near?-.4*wind:Math.atan2(y-ey,x-ex)*.79);
   path('M-3 -3Q2 -8 10 -4L11 5Q5 8 -3 3Z','#942432',hot,1.5);
   for(let k=-2;k<=2;k++){
    const d=19+3*cos(k),yy=k*(3.4+push);
    const p='M6 '+k*2+'L'+(d-3)+' '+yy+'q5 0 6 '+(cast&&wind?-6:4);
    path(p,null,ink,3.7);path(p,null,hot,2);path(p,null,light,.75)
   }
   c.restore();
   if(cast&&near&&wind){
    const r=wind*14;glow(x+13,y-13,r*1.65);
    flame(x+13,y-12,-11,-r*1.65,r*.72,a,5);
    glow(x+13,y-13,r)
   }
   if((drain||poss)&&push)glow(x,y,push*19);
  }
  arm(1);
  path('M-24 -31Q-21 -43 -7 -43L12 -44Q30 -39 20 -20C10 -7 26 -3 10 19L-4 40Q6 22 -13 13Q-21 7 -15 -10Z','#4c162d',ink,3);
  path('M-21 -31Q-6 -31 3 -14Q7 -29 20 -31L11 -13 5 1 4 19 -4 27 -9 6 -15 -7 -7 -3Z','#da3324',lava,2);
  path('M-17 -18Q-1 -6 1 -1L16 -19 4 6 -4 20 -1 4Z',hot);
  flame(3,-18,-6,-25,9,a,4);glow(3,-20,15+wind*4);
  arm(-1);
  c.translate(4,-55);c.rotate(-lean*.46+.07*w);
  for(let j=-2;j<=2;j++)flame(6*j,-7,-21+7*j,-30-7*cos(a+j)+3*Math.abs(j),10,a+j,6);
  path('M-21 8Q-10 0 -23 -9L-11 -8 -15 -24 -2 -14 5 -28 11 -15 24 -20 19 -9 25 -6 19 9 11 18 3 13 -2 6 -13 17 -9 4Z','#9c2131',ink,2);
  path('M-8 -9L6 -5 20 -11 23 -4 18 8 11 16 2 8Z',ink,hot,1.5);
  path('M-19 -16L-3 -12 5 -20 9 -8 23 -15 12 -2 3 -5Z',lava,hot,1.7);
  path('M-4 -4L8 0 7 4 2 2ZM14 0L22 -5 19 2 15 4Z',light);
  glow(5,1,6+wind*3);glow(18,0,5+wind*3);
  path('M10 7L14 5 12 13Z',hot);
  c.restore()
 }
 fs.writeFileSync(dir+m.file,cv.toBuffer('image/png'));
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
