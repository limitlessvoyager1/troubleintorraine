// Joint-driven Storm Spirit cels. All coordinates are relative to the waist.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const dir='dist/assets/storm-spirit/',S=352;
fs.mkdirSync(dir,{recursive:true});
const manifest={creature:'storm-spirit',cell:[S,S],grounded:false,baseline:284,centerX:176,idleHeight:205,moves:{}};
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
  const lean=.26*fly-.31*wind+push*(cast?.27:.45)-.56*hurt-.22*loss;
  const ink='#092e39',pine='#08635d',jade='#16bc70',lime='#a7fe5c',gold='#ffce23',white='#ffffcd';
  c.save();c.translate(i%6*S+176,Math.floor(i/6)*S+169+4*w+wind*5-6*push-7*hurt);
  c.lineJoin=c.lineCap='round';
  function shape(d,fill,stroke,width=1){
   const p=new Path2D(d);
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function spark(x,y,X,Y,phase,strength=1){
   let d='M'+x+' '+y;
   for(let k=1;k<7;k++){
    const u=k/7,b=(k%2?1:-1)*(.05+.046*sin(k*8+phase));
    d+='L'+(x+(X-x)*u+(Y-y)*b)+' '+(y+(Y-y)*u-(X-x)*b)
   }
   d+='L'+X+' '+Y;
   shape(d,null,'#d4ff3666',6*strength);shape(d,null,gold,3*strength);shape(d,null,white,1.5*strength)
  }
  // Wind ribbons sample a bent vortex axis. Near and far strands alternate.
  function gust(cx,cy,rx,ry,turn,span,thick,tilt,color){
   const lo=[],hi=[];
   for(let k=0;k<=32;k++){
    const u=k/32,q=turn+u*span,x=rx*cos(q),y=cy+ry*sin(q)+x*tilt,b=sin(PI*u)*thick;
    lo.push([cx+x,y-b]);hi.push([cx+x,y+b])
   }
   shape('M'+lo.join('L')+'L'+hi.reverse().join('L')+'Z',color);
   shape('M'+lo.join('L'),null,white,1)
  }
  for(let j=0;j<19;j++){
   const q=j*2.4+a,u=(j*.618+i/frames)%1,r=39+u*22+scatter*64;
   const x=r*cos(q),y=102-u*194+13*sin(q);
   c.globalAlpha=sin(PI*u)*(.8-.45*loss);
   if(j%4===0||scatter>.18)spark(x,y,x-9*sin(q),y-13-20*scatter,a+j,.58);
   else shape('M'+x+' '+y+'l-9 3 6 -6Z',lime)
  }
  c.globalAlpha=1-scatter*.99;
  const sweep=-fly*59-push*48+hurt*39;
  for(let j=0;j<4;j++){
   const l=[],r=[];
   for(let k=0;k<=38;k++){
    const u=k/38,q=11*u-a*2+j*PI/2,b=(1-u)*12;
    const x=(20-10*u)*sin(q)+sweep*u*u+10*sin(u*5-a)*u,y=-6+112*u+5*sin(q);
    l.push([x-b,y]);r.push([x+b,y])
   }
   shape('M'+l.join('L')+'L'+r.reverse().join('L')+'Z',[pine,jade,pine,jade][j],ink,1.6);
   shape('M'+l.join('L'),null,lime,2)
  }
  for(let j=0;j<5;j++){
   const u=(j+i/frames)/5;
   gust(sweep*u*u,7+87*u,44-27*u,10-5*u,a+j*2,4.8,4-.9*u,-.25,j%2?jade:lime)
  }
  spark(-13,8,sweep*.55+9*w,78,a,.8);
  c.rotate(lean);
  // Swept streamers trail behind the head, flaring apart under charge.
  for(let j=-3;j<=3;j++){
   const x=-75-18*cos(a+j)-fly*18,y=-57+j*(9+wind*3)+9*sin(a+j);
   const d='M-2 -46Q-32 '+(-91+j*5)+' '+x+' '+y+'Q-40 '+(y+12)+' -19 '+(-35+j*3)+'Z';
   shape(d,j%2?pine:jade,ink,1.8);
   shape('M-6 -56Q-34 '+(-85+j*6)+' '+x+' '+y,null,lime,1.8);
   if(j%3===0)spark(-13,-52,x,y,a+j,.74)
  }
  function arm(side){
   const near=side<0;
   let x=side*37+7+5*sin(a+side)-fly*32,y=near?14+5*w:-8+5*cos(a);
   if(cast){
    x=near?x-11*wind+70*push:x*(1-wind-push)+wind*15+push*43;
    y=near?y-67*wind-12*push:y*(1-wind-push)-wind*25-push*28;
   }else{
    x+=wind*(slap&&near?-25:side*25)+push*(slap?(near?94:-46):poss?61-side*16:52-side*19);
    y-=wind*(poss?69:drain?38:49)+push*(slap?67-14*(i-5):drain?26+side*16:46+side*13)
   }
   x-=hurt*30;y-=hurt*32;
   const sx=side*17,sy=-33,ex=(x+sx)/2+side*10-11,ey=(y+sy)/2+14-13*push;
   function limb(ax,ay,bx,by){
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));c.scale(Math.hypot(by-ay,bx-ax)/30,1);
    shape('M-4 0Q4 -12 16 -6L31 -3 32 4Q4 10 -4 0Z',pine,ink,2);
    shape('M0 -3Q11 -10 30 -2L12 1Z',lime);shape('M0 0L14 1 30 -1 14 5Z',jade);
    shape('M16 -6L22 0 16 6',null,gold,2.4);c.restore()
   }
   limb(sx,sy,ex,ey);limb(ex,ey,x,y);
   c.save();c.translate(x,y);c.rotate(cast?-.9*wind+(.8*(1-wind-push)):.77*Math.atan2(y-ey,x-ex));
   shape('M-4 -3L6 -6 12 1 8 6 0 4Z',jade,ink,2);
   for(let j=-2;j<=2;j++){
    const d='M6 '+j*2+'l'+(13-2*Math.abs(j))+' '+j*(2+push)+' 4 -3';
    shape(d,null,ink,3.5);shape(d,null,lime,1.8)
   }
   c.restore();
   if(cast||drain||poss)spark(ex,ey,x+10,y-6,a+side,.42+wind+.4*push);
   if(cast&&wind&&near)spark(x,y,15,-24,a,wind)
  }
  arm(1);
  shape('M-8 -52L8 -49 11 -43Q30 -44 18 -24L9 -7Q20 9 9 21L-5 41Q-3 28 -16 17L-12 -9 -25 -34 -12 -41Z',pine,ink,3);
  shape('M-20 -35Q-9 -35 4 -20L20 -36 10 -9 5 16 -9 5 -9 -11Z',jade,lime,1.7);
  shape('M-13 -33L5 -20 19 -32 3 -11Z',ink);
  shape('M8 -36L-4 -17 4 -19 -3 0 15 -24 7 -22 13 -36Z',gold,white,1.5);
  shape('M-13 -4Q-2 11 13 0L4 17 -7 28 0 12Z',lime);
  arm(-1);
  c.translate(4,-57);c.rotate(-lean*.58+.07*w);
  shape('M-22 -6Q-13 -27 6 -21L21 -14 16 -3 21 3 17 6 12 17 4 17 -8 9 -22 15 -15 2Z',jade,ink,2.7);
  shape('M-13 -10Q1 -6 19 -13L15 -2 19 3 14 5 11 14 3 11 -6 0Z',ink);
  shape('M-7 -5L8 -1 6 3 1 2ZM12 -1L18 -7 15 1 12 3Z',white,gold,1.4);
  shape('M-34 -25L-10 -18 -18 -32 7 -18 23 -29 17 -12 8 -6 -3 -13 -25 -8 -13 -17Z',pine,ink,2);
  shape('M-30 -24L-4 -15 -12 -27 7 -13 21 -24 9 -5 -2 -13 -20 -9 -11 -16Z',lime);
  shape('M-7 -7L-32 4 -19 4 -31 18 -8 1 -17 0Z',gold,white,1.1);
  c.restore()
 }
 fs.writeFileSync(dir+m.file,cv.toBuffer('image/png'));
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
