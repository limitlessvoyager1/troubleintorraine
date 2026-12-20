// Vector cel rig. Run from the project root with @napi-rs/canvas installed.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const dir='dist/assets/hollow-spirit/';
fs.mkdirSync(dir,{recursive:true});
const S=320,manifest={creature:'hollow-spirit',cell:[S,S],grounded:false,baseline:252,centerX:160,idleHeight:182,moves:{}};
const {sin,cos,PI}=Math;
for(const name of ['idle','drift','form','fade','lob','slap','drain','possess','hurt','defeat']){
 const frames=name==='hurt'?8:name==='lob'?18:12;
 const m=manifest.moves[name]={file:name+'.png',frames,cols:6};
 if(name==='hurt')m.short=true;
 if(['idle','drift'].includes(name))m.loop=true;
 if(['lob','slap','drain','possess'].includes(name)){
  const end=name==='lob'?13:7;
  Object.assign(m,{tell:[0,4],active:[5,end],recover:[end+1,frames-1],hit:5});
 }
 const cv=createCanvas(6*S,Math.ceil(frames/6)*S),c=cv.getContext('2d');
 for(let i=0;i<frames;i++){
  const t=i/(frames-1),a=2*PI*i/frames,w=sin(a),b=cos(a);
  const load=m.tell?[0,.22,.52,.84,1][i]||0:0;
  const strike=m.active&&i>=5&&i<=m.active[1]?(name==='lob'?((i%2)?1:.54):[.79,1,.89][i-5]):0;
  const settle=m.recover&&i>=m.recover[0]?[.65,.36,.13,0][i-m.recover[0]]:0;
  const reach=strike+settle,hit=name==='hurt'?sin(PI*Math.sqrt(t)):0,fly=name==='drift'?1:0;
  const loss=name==='defeat'?t:0,fold=name==='form'?1-t:name==='fade'?t:loss;
  const lean=fly*.24-load*.27+reach*(name==='lob'?.18:.64)-hit*.65-loss*.5;
  c.save();c.translate((i%6+.5)*S,Math.floor(i/6)*S+147+4*w-16*fold);
  c.lineJoin=c.lineCap='round';
  const ink='#243746',white='#f2ffff',silver='#b2c8ce';
  function path(d,fill,stroke,width=1){
   const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  function silk(x,y,u,v){
   const g=c.createLinearGradient(x,y,u,v);
   ['#faffff','#a3bdc7','#4c6474','#7997a6','#d4e7e9','#ffffff'].forEach((s,j)=>g.addColorStop(j/5,s));return g
  }
  function spark(x,y,r){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'white');g.addColorStop(.26,'#b9ffffd0');g.addColorStop(1,'#66edff00');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // A tapered spline with independent trailing waves and rim lighting.
  function ribbon(x,y,dx,dy,width,amp,phase,alpha){
   c.save();c.globalAlpha*=alpha;
   const L=[],R=[],mid=[];
   const len=Math.hypot(dx,dy);
   for(let j=0;j<=28;j++){
    const u=j/28,v=amp*sin(7*u-phase)*sin(PI*u),r=width*(1-u)**1.22*(1+.24*sin(10*u+phase));
    const X=x+dx*u-dy*v/len,Y=y+dy*u+dx*v/len;
    L.push([X-dy*r/len,Y+dx*r/len]);R.push([X+dy*r/len,Y-dx*r/len]);mid.push([X,Y]);
   }
   path('M'+L.join('L')+'L'+R.reverse().join('L')+'Z',silk(x,y,x+dx,y+dy),white,.95);
   path('M'+mid.join('L'),null,'#deffffaa',1.2);c.restore()
  }
  c.globalAlpha=1-.84*loss;
  for(let j=-2;j<=2;j++){
   ribbon(j*5,1,17*sin(a+j)-38*fly-48*reach+j*(7+19*fold),105-10*Math.abs(j)+7*cos(a+j)-60*fold,14-Math.abs(j)*3,17+4*j,a+j*.55,.88-.16*Math.abs(j))
  }
  c.rotate(lean);
  for(let j=0;j<6;j++)ribbon(2,-57+j*5,-59-22*fly-7*sin(a+j)-j*3,10+j*7+11*sin(a+j*.5)+22*fold,9,8+j,a+j*.4,.57);
  function arm(side){
   const near=side===-1,slap=name==='slap',drain=name==='drain',take=name==='possess',cast=name==='lob';
   const X=side*14,Y=-27;
   const handX=side*(31+5*b)+8-fly*28+load*(slap&&near?-42:cast?18-side*30:side*24)+reach*(slap?(near?114:-45):take?70-side*21:drain?57-side*19:51-side*24)-hit*34+fold*side*28;
   const handY=20+side*7*w-12*fly-load*(slap?54:cast?44:take?67:27)-reach*(slap&&near?65-(i-5)*19:drain?35+side*21:take?55+side*14:45+side*7)-hit*22-fold*51;
   const elbowX=(X+handX)/2-12+side*(10+load*9),elbowY=(Y+handY)/2+13-8*reach;
   c.save();if(!near)c.globalAlpha*=.78;
   ribbon(elbowX,elbowY,-31+7*w,23+5*b,6,6,a,.65);
   function bone(x,y,u,v,r){
    c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));const d=Math.hypot(u-x);
    path('M-3 0 Q0 '+(-r*1.6)+' '+d+' -3 L'+(d+2)+' 3 Q-5 '+(r*1.4)+' -3 0',silk(0,-r,0,r),ink,1.35);
    path('M1 '+(-r*.6)+' L'+d+' -2',null,white,1.3);c.restore()
   }
   bone(X,Y,elbowX,elbowY,9);bone(elbowX,elbowY,handX,handY,7);
   c.translate(handX,handY);c.rotate(Math.atan2(handY-elbowY,handX-elbowX)*.84);
   path('M-3 -3 Q6 -8 11 -4 L11 5 Q5 7 -3 3Z',silver,ink);
   for(let k=-2;k<=2;k++){
    const yy=k*(4+reach*2),d=19+3*cos(k)-2*Math.abs(k);
    const line='M7 '+k*2+' L'+(d-5)+' '+yy+' Q'+d+' '+yy+' '+(d+1)+' '+(yy+4-3*reach);
    path(line,null,ink,3.2);path(line,null,white,1.65)
   }
   if((cast||drain||take)&&(load||strike))spark(12,0,8+10*(load+strike));
   c.restore()
  }
  arm(1);
  path('M-19 -34 Q-6 -46 16 -36 C31 -14 9 -12 16 8 Q21 21 -10 46 Q4 23 -13 10 C-24 -1 -27 -29 -19 -34Z',silk(-23,0,20,0),ink,1.6);
  for(let j=0;j<6;j++)path('M-16 '+(-26+j*6)+' Q6 '+(-11+j*5+w*3)+' 17 '+(-27+j*6),null,j%2?white:'#809eaf',2);
  spark(6,-20,13+load*9);
  arm(-1);
  c.translate(4,-50);c.rotate(-lean*.48+.09*w);
  path('M-27 -5 Q-16 -33 12 -24 Q29 -19 27 0 L21 19 L14 10 Q-9 19 -21 10 L-44 22 L-32 5 L-47 9Z',silk(-20,-17,9,21),ink,1.8);
  path('M-7 -4 Q5 -21 20 -12 Q29 -6 20 10 L12 17 Q-4 11 -7 -4Z','#102332','#efffff',2);
  path('M-33 2 Q-3 -32 21 -17 Q-2 -25 -25 8Z',white);
  for(const x of [5,19]){spark(x,-2,6+load*3);path('M'+(x-4)+' -5 l7 2 -2 4 -4 -1Z',white)}
  path('M11 6 Q14 '+(1-7*reach)+' 16 7 L13 '+(10+4*reach)+'Z','#6597a4');
  c.restore();
  if(fold>0){
   c.save();c.translate((i%6+.5)*S,Math.floor(i/6)*S+130);
   for(let j=0;j<24;j++){
    const q=j*2.4+a*.3,r=13+(j%8+1)*12*fold;
    c.globalAlpha=.94-.6*loss;const x=cos(q)*r,y=sin(q)*r;
    spark(x,y,4+j%5);path('M'+x+' '+y+' l3 -5 -1 6 -4 4Z',white)
   }c.restore()
  }
 }
 fs.writeFileSync(dir+m.file,cv.toBuffer('image/png'));
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
