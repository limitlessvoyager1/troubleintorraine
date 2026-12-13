// Scenic coordinates are in backdrop space. Rain splashes use gameplay surfaces.
const TEMPLE_SCENES=[
 {sun:[394,118],falls:[[439,389,39,475]],rain:.38,leaves:21},
 {sun:[340,66],rain:.23,leaves:15},
 {sun:[632,45],rain:.87,fog:365},
 {rain:.48,leaves:43,petals:true,lamps:[[181,326],[548,264],[1040,242]],falls:[[751,356,11,410],[826,356,9,411],[695,410,9,489],[864,410,9,489]]},
 {sun:[425,39],rain:.33,falls:[[316,393,17,516],[447,267,20,480]],torches:[[950,421,46],[1108,424,42]]},
 {hot:true,torches:[[115,302,115],[1017,302,112],[283,459,63],[844,461,63]]},
 {storm:true,rain:1,fog:361,leaves:13},
 {hot:true,lava:[[133,189,14,376],[153,373,18,603],[421,270,11,611],[973,277,16,585],[950,63,10,270],[392,145,7,270]]},
 {sun:[565,20],relic:true,lamps:[[168,412],[216,440],[284,405],[358,472],[783,470],[929,430],[973,453]]},
 {sun:[538,29],rain:.57,fog:444,falls:[[267,145,42,452],[535,233,73,453],[518,95,51,230],[1021,340,28,481]]},
 {sun:[564,163],green:true,lamps:[[179,381],[290,408],[522,405],[614,414],[724,433],[864,397],[971,384]]},
 {storm:true,rain:1,gate:true,fog:402},
 {sun:[748,47],aqueduct:true,fog:470,falls:[[334,137,46,426],[353,428,33,485],[768,182,21,447],[1010,242,21,465]]}
];
function templeGlow(c,x,y,size,color,alpha){
 c.save();c.globalCompositeOperation='screen';
 const glow=c.createRadialGradient(x,y,0,x,y,size);
 glow.addColorStop(0,rgb(color,alpha));glow.addColorStop(.46,rgb(color,alpha*.33));glow.addColorStop(1,rgb(color,0));
 c.fillStyle=glow;c.fillRect(x-size,y-size,2*size,2*size);c.restore();
}
function templeFlow(c,stream,f,lava){
 const [x,y,w,end]=stream;
 c.save();
 const tint=lava?'255,176,48':'204,248,255';
 for(let j=0;j<Math.ceil(w*.68);j++){
  const speed=(lava?.006:.019)*(1+ruinsNumber(j,x)*.55);
  const u=(f*speed+ruinsNumber(j,y))%1,py=y+(end-y)*(.45*u+.55*u*u);
  const px=x+w*(ruinsNumber(j,307)-.5)*(.88+u*.16)+1.1*Math.sin(j+f*.068);
  const len=Math.min(py-y+1,(end-y)*.36);
  const grad=c.createLinearGradient(0,py-len,0,py);
  grad.addColorStop(0,rgb(tint,0));grad.addColorStop(.8,rgb(tint,(lava?.82:.57)*Math.sin(u*Math.PI)));grad.addColorStop(1,rgb(tint,0));
  stroke(c,px,py-len,px+Math.sin(j)*1.7,py,grad,1+j%4);
 }
 if(lava)templeGlow(c,x,end-50,w*5,tint,.42+.19*Math.sin(f*.066+x));
 else{
  for(let i=0;i<18;i++){
   const u=(f*.036+i*.618)%1;
   ellipse(c,x+(ruinsNumber(i,x)-.5)*w*(.7+u),end-4*u*(1-u)*(4+i%16),1,1.8,rgb(tint,.81*(1-u)));
  }
  templeGlow(c,x,end,w*1.52,tint,.38+.11*Math.sin(f*.063+x));
 }
 c.restore();
}
function templeFlash(f){
 const age=(f+277)%359;
 return age<30?Math.exp(-age/8):0;
}
function templeStorm(c,f,gate){
 const flash=templeFlash(f);
 if(!flash)return;
 const cycle=Math.floor((f+277)/359);
 const origin=(gate?610:669)+94*(ruinsNumber(cycle,8)-.5);
 c.save();c.globalCompositeOperation='screen';
 for(let b=0;b<4;b++){
  let x=origin,y=0;
  for(let j=0;j<21;j++){
   const fork=b>0&&j>=4*b;
   const dx=(ruinsNumber(j+cycle*97,fork?b:0)-.5)*48+(fork?(b%2?13:-13):-2);
   const dy=11+ruinsNumber(j,3)*9;
   if(!b||fork){
    stroke(c,x,y,x+dx,y+dy,rgb('121,174,255',flash*.35),fork?4:10);
    stroke(c,x,y,x+dx,y+dy,rgb('233,248,255',flash*(1-j/23)),fork?1:2.5);
   }
   x+=dx;y+=dy;
   if(y>(gate?257:224))break;
  }
 }
 templeGlow(c,origin,145,331,'148,198,255',flash*.92);c.restore();
}
function templeBackdropFX(c,g,image){
 const r=g.ruins,s=TEMPLE_SCENES[r.area],f=g.visualFrame;
 if(!s)return;
 c.save();
 const pulse=.5+.5*Math.sin(f*.034+r.area),flicker=.55+.16*Math.sin(f*.23)+.1*Math.sin(f*.47);
 if(s.aqueduct){
  for(let y=488;y<626;y+=2){
   const dx=4*Math.sin(y*.44+f*.08)+3*Math.cos(y*.18-f*.044);
   c.drawImage(image,0,y*image.height/H,image.width,2.1*image.height/H,dx-8,y,W+16,2.1);
  }
  for(let i=0;i<46;i++){
   const x=90+ruinsNumber(i,68)*860,y=492+ruinsNumber(i,32)*55;
   const a=(f*.012+i*.618)%1;
   stroke(c,x+a*17,y,x+a*17+22,y,rgb('125,251,255',Math.sin(a*Math.PI)*.54),1.1);
  }
 }
 if(s.sun){
  const [x,y]=s.sun,tint=s.green?'175,255,123':s.aqueduct||s.rain>.5?'161,226,255':'255,217,133';
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<10;i++){
   const tx=x+(ruinsNumber(i,31)-.5)*466+42*Math.sin(f*.009+i*.45);
   const w=9+ruinsNumber(i,16)*58;
   const grad=c.createLinearGradient(x,y,tx,530);
   grad.addColorStop(0,rgb(tint,.07+pulse*.18));grad.addColorStop(1,rgb(tint,0));
   poly(c,[[x-13,y],[x+14,y],[tx+w,530],[tx-w,530]],null,1,grad);
  }
  templeGlow(c,x,y,190,tint,.23+.4*pulse);c.restore();
 }
 if(s.fog){
  for(let i=0;i<14;i++){
   const x=((f*(.42+i%3*.43)+i*133)%1580)-230;
   c.save();c.translate(x,s.fog+Math.sin(i*2+f*.018)*32);c.scale(1,.34);
   templeGlow(c,0,0,158+i%4*30,'171,215,226',.17);c.restore();
  }
 }
 for(const v of s.falls??[])templeFlow(c,v,f,false);
 for(const v of s.lava??[])templeFlow(c,v,f,true);
 for(const [x,y,h] of s.torches??[]){
  templeGlow(c,x,y-h*.48,h*1.7,'255,105,24',flicker);
  paintRuinsFire(c,x,y,h,f+x,.81);
 }
 for(const [x,y] of s.lamps??[]){
  templeGlow(c,x,y,83,'255,156,47',.54+.23*Math.sin(f*.17+x)+.09*Math.sin(f*.47+x));
  ellipse(c,x+Math.sin(f*.2+x),y,2.1,4+Math.sin(f*.25+x),'#fff5b5');
 }
 if(s.hot){
  templeGlow(c,553,525,456,'247,72,9',.14+.22*pulse);
  for(let i=0;i<82;i++){
   const t=(i*.618+f*(.002+i%4*.001))%1;
   const x=ruinsNumber(i,38)*W+29*Math.sin(i+t*7),y=540-t*445;
   stroke(c,x,y,x+2,y+3+i%6,rgb('255,173,52',.84*Math.sin(t*Math.PI)),1+i%2);
  }
 }
 if(s.relic||s.green){
  for(let i=0;i<30;i++){
   const t=f*.018+i*4.16;
   const x=562+Math.sin(t*.47+i)*(130+i*12),y=301+Math.cos(t*.7)*144+56*Math.sin(i);
   const a=Math.max(0,Math.sin(t*2.5)),color=s.green?'90,255,202':'255,216,91';
   templeGlow(c,x,y,21,color,a*.79);ellipse(c,x,y,2,2,rgb('255,255,202',a));
  }
 }
 if(!s.hot&&!s.relic){
  // Swivel the leaf stems about fixed anchors, leaving the masonry still.
  for(const root of [64,137,873,1048]){
   const length=135+ruinsNumber(root,r.area)*113;
   const at=t=>root+10*Math.sin(t*4+root)+t*t*(s.storm?19:6)*Math.sin(f*.025+root);
   c.beginPath();c.moveTo(at(0),0);
   for(let i=1;i<=16;i++)c.lineTo(at(i/16),length*i/16);
   c.strokeStyle='#233422ce';c.lineWidth=2.3;c.stroke();
   for(let i=1;i<=16;i++){
    const t=i/16,side=i%2?1:-1;
    c.save();c.translate(at(t),t*length);c.rotate(side*(.49+.1*Math.sin(f*.037+i)));
    c.scale(side,1);
    poly(c,[[0,0],[7,-4],[17,1],[6,5]],null,1,s.petals?'#754d87d9':i%3?'#4a672fec':'#273f26de');
    stroke(c,0,0,13,1,'#bed7817f',.75);c.restore();
   }
   if(s.rain){
    const t=((f+root)%91)/91;
    ellipse(c,at(1),length+t*t*218,1.5,2+4*t,rgb('200,249,255',1-t));
   }
  }
 }
 if(s.storm)templeStorm(c,f,s.gate);
 if(s.gate)templeGlow(c,988,361,220,'255,214,112',.18+pulse*.47);
 c.restore();
}
function templeForegroundFX(c,g,s){
 const f=g.visualFrame,r=g.ruins;
 c.save();
 if(s.storm){
  c.fillStyle=rgb('187,221,255',templeFlash(f)*.39);c.fillRect(0,-150,W,930);
 }
 if(s.hot){
  c.save();c.globalCompositeOperation='screen';
  const light=c.createLinearGradient(0,630,0,245);
  light.addColorStop(0,rgb('255,81,14',.34+.14*Math.sin(f*.083)));light.addColorStop(1,'#ff7f0a00');
  c.fillStyle=light;c.fillRect(0,245,W,410);c.restore();
 }
 if(s.rain||s.aqueduct){
  const surfaces=r.solids(g);
  for(let i=0;i<41;i++){
   const x=ruinsNumber(i,53)*W,age=(f*.032+i*.618)%1;
   const top=Math.max(...surfaces.filter(t=>x>t.left+8&&x<t.right-8).map(t=>t.top));
   if(!Number.isFinite(top))continue;
   const y=FLOOR-top;
   c.beginPath();c.ellipse(x,y,2+age*13,.5+age*1.7,0,0,Math.PI*2);
   c.strokeStyle=rgb('193,237,248',.44*(1-age));c.lineWidth=.8;c.stroke();
   if(age<.37)for(const d of [-1,1])ellipse(c,x+d*age*15,y-Math.sin(age*8)*4,1,1.35,'#c2ecff86');
  }
 }
 for(let j=0;j<(s.leaves||0);j++){
  const t=(f*(.0022+j%4*.0004)+j*.618)%1;
  const x=ruinsNumber(j,57)*W+Math.sin(t*7+j)*39+60*t;
  c.save();c.translate(x,-51+t*544);c.rotate(j+t*11);c.globalAlpha=Math.min(.85,(1-t)*5);
  c.scale(1,.26+.74*Math.abs(Math.sin(j+f*.035)));
  ellipse(c,0,0,4+j%4,2.6,s.petals?(j%2?'#ffc4f8':'#bf8cd6'):j%2?'#b6be62':'#d7a047');
  c.restore();
 }
 c.restore();
}
