const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),root='dist/assets/stone-drake/';
const m=JSON.parse(fs.readFileSync(root+'manifest.json'));
m.projectiles={};
function sheet(name,w,h,x,y,draw){
 const a=createCanvas(w*6,h*2),c=a.getContext('2d');
 for(let i=0;i<12;i++){
  c.save();c.translate(i%6*w,Math.floor(i/6)*h);c.beginPath();c.rect(7,7,w-14,h-14);c.clip();draw(c,i,(i+1)/12);c.restore();
 }
 m.projectiles[name]={file:name+'.png',frames:12,cols:6,cell:[w,h],pivot:[x,y]};
 fs.writeFileSync(root+name+'.png',a.toBuffer('image/png'));
}
sheet('wave',190,132,142,100,(c,i)=>{
 for(let k=0;k<21;k++){
  const u=(k*7+i)%12/12,x=153-u*112,y=100-55*Math.sin(Math.PI*u)*(k%4+1)/4;
  const g=c.createRadialGradient(x,y,0,x,y,26);
  g.addColorStop(0,'#f9db9cdd');g.addColorStop(1,'#ab704300');c.fillStyle=g;c.fillRect(x-26,y-26,52,52);
  c.fillStyle='#654336';c.fillRect(x,y-k%5*5,4+k%6,4);
 }
 for(const [w,color] of [[7,'#ffb456'],[3,'#4d2424']]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(13,103);
  for(let j=1;j<13;j++)c.lineTo(13+j*12,104+Math.sin(i+j*12.8+j*j)*10);
  c.stroke();
 }
});
for(const name of ['forming','frost','shatter','melt'])sheet(name,280,120,140,90,(c,i,u)=>{
 const fade=name==='melt'||name==='shatter',n=name==='forming'?2+Math.round(u*24):26;
 c.globalAlpha=fade?1-.86*u:1;
 for(let j=0;j<n;j++){
  const x=30+j*8.4,y=89+6*Math.sin(j*31),a=(i+7*j)%12/12;
  c.save();c.translate(x,y);
  if(name==='shatter'){c.translate((j-13)*3*u,-(22+51*(j%8)/8)*Math.sin(u*3));c.rotate(u*j)}
  if(name==='melt')c.scale(1,1-u*.94);
  const h=8+18*Math.abs(Math.cos(j*4))+(1-a)*7;
  const grad=c.createLinearGradient(0,-h,0,7);
  grad.addColorStop(0,'#edffff');grad.addColorStop(.4,'#96ebff');grad.addColorStop(1,'#2476c9');
  c.fillStyle=grad;c.beginPath();c.moveTo(-6,4);c.lineTo(-4,-5);c.lineTo(4,-h);c.lineTo(8,3);c.closePath();c.fill();
  c.fillStyle='#eeffff';c.fillRect(-5,0,13,2);c.globalAlpha*=1-a;c.fillRect(0,-h-2,2,10);c.fillRect(-4,-h+2,10,2);c.restore();
 }
});
fs.writeFileSync(root+'manifest.json',JSON.stringify(m,null,2)+'\n');
