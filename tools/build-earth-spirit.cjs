// Draw the Ruins Earth Spirit from joint positions, mineral facets and moving sand strands.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const dir='dist/assets/earth-spirit/',S=336;
fs.mkdirSync(dir,{recursive:true});
const manifest={creature:'earth-spirit',cell:[S,S],grounded:false,baseline:266,centerX:168,idleHeight:190,moves:{}};
const {sin,cos,PI}=Math;
for(const name of ['idle','drift','form','fade','lob','slap','drain','possess','hurt','defeat']){
 const attack=['lob','slap','drain','possess'].includes(name);
 const frames=name==='hurt'?8:name==='defeat'||name==='lob'?18:12;
 const m=manifest.moves[name]={file:name+'.png',frames,cols:6};
 if(name==='hurt')m.short=true;
 if(['idle','drift'].includes(name))m.loop=true;
 if(attack)Object.assign(m,name==='lob'?{tell:[0,7],active:[8,11],recover:[12,17],hit:8}:{tell:[0,4],active:[5,7],recover:[8,11],hit:6});
 const cv=createCanvas(6*S,Math.ceil(frames/6)*S),c=cv.getContext('2d');
 for(let i=0;i<frames;i++){
  const t=i/(frames-1),a=2*PI*i/frames,w=sin(a),b=cos(a);
  const cast=name==='lob',slap=name==='slap',drain=name==='drain',poss=name==='possess';
  const tell=attack&&i<=m.tell[1]?sin(PI*.5*i/m.tell[1]):0;
  const thrust=attack&&i>=m.active[0]?(cast?[1,1,.98,.89,.76,.57,.37,.21,.08,0]:[.82,1,.88,.69,.39,.12,0])[i-m.active[0]]:0;
  const recoil=name==='hurt'?sin(PI*Math.sqrt(t)):0,fly=name==='drift'?1:0;
  const death=name==='defeat'?t:0,scatter=name==='form'?(1-t)**2:name==='fade'?t*t:death**1.5;
  const swing=cast?(i===6?.42:i===7?.89:0):0;
  const bend=.55*swing+.22*fly-.28*tell+.37*thrust-.52*recoil;
  const gold='#ffc961',rim='#ffeca0',dark='#321c1b';
  c.save();c.translate(i%6*S+168,Math.floor(i/6)*S+157+5*w+7*tell-9*thrust);
  c.lineJoin=c.lineCap='round';
  function path(d,fill,stroke,width=1){
   const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  function glow(x,y,r){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'#fffad7');g.addColorStop(.24,'#ffc447e0');g.addColorStop(1,'#ed6c0900');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function rock(x,y,r,angle,scale=1){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(r/10,r*scale/10);
   path('M-10 -3L-5 -10 6 -8 11 -2 7 8 -3 10 -10 5Z','#7a462e',dark,1.25);
   path('M-10 -3L-5 -10 6 -8 3 -4 -5 0Z','#f6c679');
   path('M-5 0L3 -4 11 -2 7 8 -3 10Z','#553337');
   path('M-5 0L3 -4 7 1 2 6 -3 5Z','#a16a43');
   path('M-10 -3L-5 -10 6 -8M-5 0L3 -4 7 1',null,rim,.68);
   path('M-2 9L1 4 -1 2 2 -3',null,gold,.74);c.restore()
  }
  // Trailing grains flow along the same curved stream as the core of the tail.
  function stream(j,hair){
   const p=a+j*.39;
   const point=u=>{
    const wave=sin(7*u-p)*sin(PI*u);
    return hair?[-u*(59+fly*25+8*cos(p))+9,-59+j*3+u*(19+j*3)+7*wave]:
    [j*3+wave*(21+j)-u*(fly*45+thrust*42)+u*(10*sin(p)+j*4),u*(110-4*Math.abs(j))-6+4*cos(p)*u];
   };
   c.save();c.globalAlpha*=.8-.073*Math.abs(j);
   for(let k=0;k<34;k++){
    const u=k/34,[x,y]=point(u),[X,Y]=point(u+1/34);
    const width=(1-u)*(hair?3:8);
    path('M'+x+' '+y+'L'+X+' '+Y,null,j%2?'#a55a29':'#603232',width+1);
    path('M'+x+' '+y+'L'+X+' '+Y,null,j%3?gold:rim,width*.34+.42);
    const v=((k/34+i/frames)%1),[gx,gy]=point(v);
    c.fillStyle=rim;c.fillRect(gx+sin(k*32+j)*7,gy+cos(k*13)*4,1.5,1.5)
   }c.restore()
  }
  for(let j=-4;j<=4;j++){
   const q=a+j*2.4;
   rock(46*cos(q)*(1+.82*scatter),40+30*sin(q)-scatter*72,2.1+j%3*.4,q)
  }
  c.save();c.globalAlpha=1-.97*scatter;
  for(let j=-4;j<=4;j++)stream(j,false);
  c.rotate(bend);
  for(let j=0;j<7;j++)stream(j,true);
  function arm(side){
   const near=side<0;
   const sx=side*19,sy=-30;
   let x=side*34+11+6*w-side*fly*6-20*fly,y=17+side*7*b;
   if(cast){
    // The stone gathers above the palm, then leaves on the simulation's release tick.
    x+=(near?-21:7)*tell+(near?75:4)*thrust;
    y-=(near?86:49)*tell+(near?47:37)*thrust;
    if(near){x+=swing*83;y+=swing*68-sin(swing*PI)*35}
   }else{
    x+=tell*(slap&&near?-33:side*22)+thrust*(slap?(near?85:-50):poss?63-side*14:51-side*21);
    y-=tell*(poss?73:slap?50:29)+thrust*(slap?53-12*(i-5):drain?37+side*18:55+side*10)
   }
   x-=recoil*39;y-=recoil*25;
   const ex=(sx+x)*.5-10+side*(10+6*tell),ey=(sy+y)*.5+14-7*thrust;
   function limb(ax,ay,bx,by,r){
    const theta=Math.atan2(by-ay,bx-ax);
    path('M'+ax+' '+ay+'L'+bx+' '+by,null,dark,r*1.46);
    path('M'+ax+' '+ay+'L'+bx+' '+by,null,gold,3.6);
    rock((ax+bx)/2,(ay+by)/2,r,theta-PI/2,Math.hypot(bx-ax,by-ay)/r*.43)
   }
   limb(sx,sy,ex,ey,8);limb(ex,ey,x,y,9);rock(sx,sy,13,side*.33);
   c.save();c.translate(x,y);c.rotate(cast&&near&&tell?-.44:Math.atan2(y-ey,x-ex)*.85);
   rock(3,0,7,.12);
   for(let k=-1;k<=2;k++){
    const d=16+3*cos(k),yy=k*(4+thrust)-2;
    const line='M5 '+(k*2-1)+'L'+d+' '+yy+'l4 '+(cast&&tell?-6:4);
    path(line,null,dark,4.6);path(line,null,gold,2.4)
   }
   c.restore();
   if(cast&&near&&tell){glow(x+10,y-17,24*tell);rock(x+10,y-18,19*tell+.2,-tell)}
   if((poss||drain)&&thrust)glow(x,y,15*thrust);
  }
  arm(1);
  path('M-20 -34L0 -44 24 -34 13 -10 17 8 -4 38 -17 9 -13 -7Z','#48282a',gold,2);
  for(let j=0;j<5;j++){
   const d=22-j*2,y=-34+10*j;
   path('M-'+d+' '+y+'l'+d+' 8 '+d+' -10 -4 10 -'+(d-4)+' 10 -'+(d-3)+' -10Z',j%2?'#905038':'#724130',gold,1.4)
  }
  glow(3,-16,19+6*tell);
  path('M3 -28L11 -17 3 -6 -5 -17Z','#ffed9f',rim,1.4);
  arm(-1);
  c.translate(5,-54);c.rotate(-bend*.55+.065*w);
  path('M-26 1L-40 -14 -19 -12 -25 -26 -4 -20 10 -26 25 -16 27 -2 21 10 10 18 -3 12 -22 19 -16 8 -35 12Z','#754033',dark,2.2);
  path('M-40 -14L-13 -10 10 -26 25 -16 5 -16 -9 -4Z','#e8a354',rim,1.2);
  path('M-18 7L-1 -12 19 -16 26 -5 22 7 12 17 -2 7Z','#301d24',gold,1.65);
  path('M-23 -5L-2 -10 11 -3 26 -10 21 -14 6 -15Z','#af7240',rim,1.4);
  path('M-3 -4L9 0 6 3 0 1ZM16 0L24 -5 21 2 17 3Z','#fffbe0');
  glow(5,0,6+tell*3);glow(20,0,5+tell*3);
  path('M9 6L15 5 12 14Z',gold);
  c.restore();
  if(scatter>0)for(let k=0;k<36;k++){
   const q=k*2.4+a*.22,r=9+(k%9+1)*11*scatter;
   const x=cos(q)*r,y=sin(q)*r-18+death*29;
   c.globalAlpha=(1-.87*death)*Math.min(1,scatter*6);
   if(k%3===0)rock(x,y,3+k%5,q);else glow(x,y,3+k%5)
  }
  c.restore()
 }
 fs.writeFileSync(dir+m.file,cv.toBuffer('image/png'))
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n')
