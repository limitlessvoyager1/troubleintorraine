// All coordinates are local to a 1120 × 630 screen. The scenery itself stays fixed.
const GLADE_SUN=[[432,92,152],[181,126,212],[437,139,281],[541,99,122]];
const GLADE_FALLS=[[321,219,33,403],[489,120,138,410],[758,221,32,404]];
const gladeLayers=new Map();
function gladeCanvas(w,h){
 const b=document.createElement('canvas');b.width=w;b.height=h;return b;
}
function cloudOffset(t){return ((t*29+484)%1160)-580;}
function gladeLight(room,t){
 const d=Math.min(Math.abs(cloudOffset(t)),Math.abs(cloudOffset(t+20)));
 return 1-.69*Math.exp(-d*d/2330);
}
function gladePuff(){
 const b=gladeCanvas(132,132),c=b.getContext('2d');
 const a=c.createRadialGradient(66,66,0,66,66,66);
 a.addColorStop(0,'#fff');a.addColorStop(.46,'#f1fdff9a');a.addColorStop(1,'#defaff00');
 c.fillStyle=a;c.fillRect(0,0,132,132);return b;
}
// Each puff has a lit rim and a cool underside. Build once, then translate.
function gladeCloud(seed){
 const b=gladeCanvas(300,134),c=b.getContext('2d');
 for(let i=0;i<150;i++){
  const x=35+fireRandom(seed+i*5)*230;
  const h=Math.sin(Math.PI*(x-35)/230);
  const y=92-(16+42*h)*fireRandom(seed+i*7+2);
  const r=5+fireRandom(seed+3+i*9)*(11+13*h);
  const a=c.createRadialGradient(x-2,y-r*.35,1,x,y,r);
  a.addColorStop(0,'#ffffffec');a.addColorStop(.6,'#fffef5c0');a.addColorStop(1,'#ecfaff00');
  ellipse(c,x,y,r,r*.92,a);
 }
 c.globalCompositeOperation='source-atop';
 const shade=c.createLinearGradient(0,52,0,111);
 shade.addColorStop(0,'#fffde500');shade.addColorStop(1,'#759dcfc4');
 c.fillStyle=shade;c.fillRect(0,0,300,134);return b;
}
function gladeLayer(room,image,sx,sw){
 if(gladeLayers.has(room))return gladeLayers.get(room);
 const h=GLADE_SUN[room][2],mask=gladeCanvas(W,h),mc=mask.getContext('2d');
 const layer={mask,sky:gladeCanvas(W,h),puff:gladePuff(),cloud:gladeCloud(83),far:gladeCloud(345),leaves:[]};
 mc.drawImage(image,sx,0,sw,image.height*h/H,0,0,W,h);
 try{
  const d=mc.getImageData(0,0,W,h),a=d.data;
  for(let y=0;y<h;y++)for(let x=0;x<W;x++){
   const k=4*(y*W+x),r=a[k],g=a[k+1],b=a[k+2];
   if(g>r+9&&g>b+33&&fireRandom(k)<.005)layer.leaves.push([x,y,r,g,b]);
   a[k+3]=255*clamp((b-165)/52,0,1)*clamp((b-g+12)/18,0,1)*clamp((h-y)/29,0,1);
  }
  mc.putImageData(d,0,0);
 }catch{
  // Some browsers disallow pixel reads on file URLs.
  mask.width=W;mc.fillStyle='white';ellipse(mc,...GLADE_SUN[room].slice(0,2),108,52,'white');
 }
 gladeLayers.set(room,layer);return layer;
}
function paintGladeSky(c,room,t,layer){
 const [x,y,h]=GLADE_SUN[room],sun=gladeLight(room,t),b=layer.sky.getContext('2d');
 b.clearRect(0,0,W,h);
 const sky=b.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#339fed');sky.addColorStop(1,'#aadeff');
 b.fillStyle=sky;b.globalAlpha=.85;b.fillRect(0,0,W,h);b.globalAlpha=1;
 for(let i=0;i<5;i++){
  const left=(i*319+t*12)%1540-240;
  b.drawImage(layer.far,left,h*.56-35+24*Math.sin(i*5),215,71);
 }
 b.drawImage(layer.puff,x-78,y-78,156,156);
 ellipse(b,x,y,19,19,'#fff8cd');
 for(const dx of [cloudOffset(t),cloudOffset(t+20)])
  b.drawImage(layer.cloud,x+dx-126,y-60,252,98);
 b.globalCompositeOperation='destination-in';b.drawImage(layer.mask,0,0);b.globalCompositeOperation='source-over';
 c.drawImage(layer.sky,0,0);
 c.save();c.globalCompositeOperation='screen';
 c.globalAlpha=.04+sun*.29;c.drawImage(layer.puff,x-77,y-77,154,154);
 for(let i=0;i<9;i++){
  const beam=x+Math.sin(i*8.1)*325+40+23*Math.sin(t*.31+i),w=12+fireRandom(i+5)*38;
  const grad=c.createLinearGradient(x,y,beam,493);
  grad.addColorStop(0,'#fffde953');grad.addColorStop(.74,'#fff6bf18');grad.addColorStop(1,'#fff6bf00');
  poly(c,[[x-5,y],[x+5,y],[beam+w,492],[beam-w,492]],null,1,grad);
 }
 c.restore();
}
function gladeWater(c,g,image,sx,sw,t){
 const room=g.room;
 if(!room||room===2&&g.lake.frozen)return;
 const [left,right,top,base]=room===2?[0,W,424,H]:room===3?[132,971,414,480]:[330,680,387,462];
 c.save();
 if(room===2)clipLakePath(c,LAKE_WATER_EDGE);
 else if(room===3)clipLakePath(c,[[132,447],[285,435],[349,414],[767,414],[906,434],[963,454],[889,479],[138,479]]);
 else clipLakePath(c,[[330,387],[520,387],[477,409],[619,431],[672,462],[430,462],[379,435],[432,420]]);
 for(let y=top;y<base;y+=2){
  const z=(y-top)/(base-top),dx=(2+5*z)*Math.sin(.45*y+t*2.6)+1.7*Math.cos(.19*y-t*3.3);
  const dy=1.45*Math.sin(.23*y+t*2.3);
  c.drawImage(image,sx,clamp(y+dy,0,H-2)*image.height/H,sw,2.1*image.height/H,dx-9,y,W+18,2.1);
 }
 for(let j=0;j<112;j++){
  const age=(t*.71+fireRandom(j*9+1))%1;
  const x=left+(right-left)*fireRandom(j*3+97)+age*29,y=top+(base-top)*fireRandom(j+4);
  const a=Math.sin(age*Math.PI)**3;
  stroke(c,x,y,x+3+13*a,y-.6,rgb('245,255,255',a*.86),1.2);
  if(j%8===0){
   c.strokeStyle=rgb('210,253,255',.6*(1-age));c.beginPath();c.ellipse(x,y,age*29,age*5,0,0,Math.PI*2);c.stroke();
  }
 }
 c.restore();
}
function gladeCascades(c,t,layer){
 for(const [x,top,w,base] of GLADE_FALLS){
  const height=base-top;
  c.save();
  clipLakePath(c,[[x,top],[x+w,top],[x+w+8,base],[x-9,base]]);
  // Staggered streams accelerate over the lip and spread at the foot.
  for(let j=0;j<w;j+=4){
   const speed=1+fireRandom(j+81)*.35;
   for(let i=0;i<4;i++){
    const u=(t*.67*speed+i*.25+fireRandom(j*29))%1;
    const y=top+height*(.37*u+.63*u*u),len=16+63*u;
    const xx=x+j+Math.sin(t*3+u*7+j)*2;
    const shade=c.createLinearGradient(0,y-len,0,y);
    const color=(j+i*7)%13>2?'255,255,255':'55,160,213';
    shade.addColorStop(0,rgb(color,0));shade.addColorStop(.83,rgb(color,.44));shade.addColorStop(1,rgb(color,0));
    stroke(c,xx,y-len,xx+(j/w-.5)*5,y,shade,3+j%7);
   }
  }
  c.restore();
  for(let j=0;j<55;j++){
   const age=(t*1.48+j*.618)%1;
   const xx=x+fireRandom(j)*w+(fireRandom(j+87)-.5)*age*75;
   const yy=base-4*age*(1-age)*(8+fireRandom(j+4)*36);
   ellipse(c,xx,yy,1.8,2.4,rgb('255,255,255',1-age));
  }
  c.save();
  for(let j=0;j<23;j++){
   const age=(t*.35+j*.618)%1,size=48+111*age;
   const xx=x+w*fireRandom(j+6)+(age-.2)*(j%2?76:-55);
   c.globalAlpha=Math.sin(age*Math.PI)*.38;
   c.drawImage(layer.puff,xx-size/2,base-size*.53-age*48,size,size*.86);
  }
  c.restore();
 }
 // A spray bow brightens when the sun clears the cloud.
 c.save();c.globalAlpha=.22*gladeLight(3,t);
 for(const [j,tint] of ['#ff8050','#ffbd42','#fff98c','#76ffac','#60deff','#9187ff'].entries()){
  c.beginPath();c.arc(593,515,237-j*5,.99*Math.PI,1.91*Math.PI);
  c.strokeStyle=tint;c.lineWidth=6;c.stroke();
 }
 c.restore();
}
function paintGladeDay(c,g,image,sx,sw,t){
 c.drawImage(image,sx,0,sw,image.height,0,0,W,H);
 if(typeof document==='undefined'||!image.naturalWidth)return;
 const layer=gladeLayer(g.room,image,sx,sw);
 paintGladeSky(c,g.room,t,layer);
 // Fixed trunks and skyline. Only individual foliage tips pivot in the breeze.
 for(const [x,y,r,green,b] of layer.leaves){
  const tilt=.6*Math.sin(x)+.32*Math.sin(t*1.9+x*.022+y*.05);
  const dx=canopyDisplacement(GLADE_SCENERY[g.room],x,y,t);
  c.beginPath();c.ellipse(x+dx,y+Math.sin(tilt)*2,4.8,2,tilt,0,Math.PI*2);
  c.fillStyle=rgb([r,green,b].join(','),.89);c.fill();
 }
 gladeWater(c,g,image,sx,sw,t);
 if(g.room===3)gladeCascades(c,t,layer);
}
function paintGladeForeground(c,g,t){
 const sunlight=gladeLight(g.room,t);
 c.save();
 // The cloud casts a cool, soft shadow over both scenery and actors.
 c.fillStyle=rgb('34,64,108',(1-sunlight)*.28);c.fillRect(0,0,W,H);
 // A few butterflies cluster over the flower beds and lift as Reina passes.
 const heroX=g.p.x-W*g.room;
 for(let i=0;i<6;i++){
  const bed=(i%2?W-130:140)+63*Math.sin(i*8+t*.94);
  const lift=72*Math.exp(-((heroX-bed)**2)/10400);
  const y=424+Math.sin(t*1.7+i*4)*26-lift-i*6;
  const span=2+5*Math.abs(Math.sin(t*10+i));
  c.save();c.translate(bed,y);c.rotate(Math.sin(i+t*1.4)*.42);
  for(const side of [-1,1]){
   ellipse(c,side*span*.6,-2,span*.7,4.4,'#303665');
   ellipse(c,side*span*.6,-2,span*.54,3.3,i%3?'#80dfff':'#ffac3e');
   ellipse(c,side*span*.46,2,span*.48,2.9,i%3?'#457bd7':'#ec7442');
  }
  c.restore();
 }
 for(let i=0;i<34;i++){
  const u=(t*(.044+i%4*.006)+i*.618)%1;
  const x=(i*177+t*20+28*Math.sin(i+t*.9)+60-(heroX-W/2)*.075)%(W+60)-30;
  const y=u*(g.room===2?405:505)-16;
  if(g.room===2&&x>216&&x<880)continue;
  const size=3+i%5;
  c.save();c.globalAlpha=Math.min(1,(1-u)*6);c.translate(x,y);c.rotate(i+Math.sin(i+t*1.7));
  c.scale(1,.22+.78*Math.abs(Math.sin(t*2+i)));
  poly(c,[[-size,0],[-2,-size*.47],[size,0],[1,size*.47]],null,1,['#aaca39','#eff18b','#639728','#ffc964'][i%4]);c.restore();
 }
 for(let i=0;i<105;i++){
  const x=fireRandom(i+17)*W;
  if(g.room===2&&x>125&&x<990)continue;
  const y=g.room===2?482:501+fireRandom(i+37)*9;
  const h=5+fireRandom(i+71)*14;
  const sway=2.2*Math.sin(t*1.75+x*.018)+1.1*Math.sin(t*.78+i)+Math.sin(i)*4;
  poly(c,[[x-1.5,y],[x+sway,y-h],[x+1.5,y]],null,1,i%2?'#7eb126':'#bed848');
  if(i%6===0){
   for(let k=0;k<5;k++)ellipse(c,x+sway+Math.sin(k*1.257)*3,y-h+Math.cos(k*1.257)*3,2,2,i%12?'#fffde6':'#d6b2ff');
   ellipse(c,x+sway,y-h,1.6,1.6,'#ffb824');
  }
 }
 c.restore();
}
