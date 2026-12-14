const factoryDeck=(left,right,top=0,belt=0)=>({...ruinsStone(left,right,top,'factoryDeck',top-17),belt});
const factoryBelt=(left,right,top,belt,cargo,destination)=>({...factoryDeck(left,right,top,belt),cargo,destination});
const factoryGround=()=>ruinsStone(0,1120);
const FACTORY_AREA=[
 {name:'Factory Assembly Floor',plate:'plate',guards:true,exit:0,stone:[
  factoryGround(),factoryBelt(310,590,0,105,'parts','ASSEMBLY'),factoryBelt(900,1032,0,105,'crate','DISPATCH'),factoryDeck(195,330,92),factoryDeck(317,510,186)
 ]},
 {name:'Sorting Bay',plate:'sorting',exit:0,stone:[
  factoryGround(),factoryBelt(257,837,0,130,'crate','SORTER'),factoryBelt(272,477,102,115,'parts','INSPECTION'),factoryBelt(458,779,200,-140,'parts','REWORK'),
  factoryDeck(780,933,108)
 ],saw:{left:303,right:1002,top:0}},
 {name:'Freight Lift Shaft',plate:'freight',exit:225,stone:[
  factoryGround(),factoryDeck(715,855,86),factoryDeck(828,965,162),factoryDeck(945,1120,225)
 ],lift:{left:484,right:657,top:225,terminal:435},station:[221,'storm'],poweredExit:true},
 {name:'Maintenance Shop',plate:'maintenance',exit:0,stone:[
  factoryGround(),factoryDeck(235,367,90),factoryDeck(349,550,179),factoryDeck(615,835,179),factoryDeck(816,970,92)
 ],wires:[[368,495],[710,853]],breakdowns:[{x:544,kind:'robot'},{x:900,kind:'machine'}],station:[176,'storm']},
 {name:'Reactor Approach',plate:'approach',exit:163,stone:[
  factoryGround(),factoryBelt(220,595,0,-130,'crate','CORE RETURN'),factoryDeck(935,1120,163)
 ],lift:{left:710,right:903,top:163,terminal:670},station:[178,'storm'],poweredExit:true},
 {name:'Reactor Bay',plate:'plate',boss:true,exit:Infinity,stone:[factoryGround()]}
];
const FACTORY_ART={
 ...Object.fromEntries(FACTORY_AREA.filter(area=>area.plate!=='plate').map(({plate})=>
  [plate,{src:'assets/factory-'+plate+'.webp'}])),
 ...Object.fromEntries(['feed','intake','parts','crate'].map(prop=>
  [prop,{src:'assets/factory-conveyor-'+prop+'.webp'}]))
};
const FACTORY_STATIONS=[[190,'normal'],[320,'ice']];
const FACTORY_LIFT_STOP=105,FACTORY_LIFT_TRAVEL=125;
const FACTORY_SAW_TELL=39,FACTORY_SAW_TRAVEL=132,FACTORY_SAW_PERIOD=211;
const FACTORY_OVERLOAD_TELL=52,FACTORY_OVERLOAD_BLAST=18,FACTORY_OVERLOAD_PERIOD=269;

function factorySaw(area,frame){
 const saw=area.saw,leg=Math.floor(frame/FACTORY_SAW_PERIOD);
 const age=frame%FACTORY_SAW_PERIOD,progress=clamp((age-FACTORY_SAW_TELL)/FACTORY_SAW_TRAVEL,0,1);
 const dir=leg%2?-1:1;
 return {...saw,age,dir,x:saw.left+(saw.right-saw.left)*(dir===1?progress:1-progress),
  active:age>=FACTORY_SAW_TELL&&age<FACTORY_SAW_TELL+FACTORY_SAW_TRAVEL};
}
function factoryOverload(frame,index){return (frame+index*123)%FACTORY_OVERLOAD_PERIOD;}
function factoryLiftHeight(lift,frame){
 if(lift.powerAt===null)return 0;
 const stop=FACTORY_LIFT_STOP,travel=FACTORY_LIFT_TRAVEL;
 const age=(frame-lift.powerAt+35)%(2*(stop+travel));
 const motion=age<stop+travel?(age-stop)/travel:1-(age-2*stop-travel)/travel;
 const u=clamp(motion,0,1);
 return lift.height*u*u*(3-2*u);
}
function factoryStation(g){
 const r=g.ruins,x=ruinsLocal(g.p.x),stations=r.areaInfo.boss||r.areaInfo.guards?FACTORY_STATIONS:
  r.areaInfo.station?[r.areaInfo.station]:[];
 return stations.find(([at])=>Math.abs(x-at)<=33&&Math.abs(g.p.y)<8);
}
function paintFactoryBeltFrame(c,s){
 const {left,right,top,belt}=s,y=FLOOR-top;
 const width=right-left;
 c.fillStyle='#192327';c.fillRect(left-14,y+3,width+28,28);
 c.fillStyle='#806a4d';c.fillRect(left-14,y+27,width+28,2);
 for(let x=left+35;x<right-16;x+=88){
  if(top){
   poly(c,[[x-5,y+21],[x+5,y+21],[x+5,y+67],[x+32,y+26],[x+42,y+26],[x+6,y+82],[x-5,y+82]],'#233039',2,'#303a3e');
   stroke(c,x+3,y+79,x+31,y+36,'#726351',1);
  }else{
   stroke(c,x-26,y+16,x+26,y+16,'#73756d',2);
  }
  ellipse(c,x,y+22,2.4,2.3,'#c29c66');
 }
 const dir=Math.sign(belt),feed=dir>0?left:right,intake=dir>0?right:left;
 stroke(c,feed,y+22,intake,y+22,'#977243',2.4);
}
function paintFactoryProp(c,name,x,y,width,mirror=false){
 const image=art.factory?.[name]?.image;
 if(!image)return;
 const height=width*image.height/image.width;
 c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
 c.drawImage(image,-width/2,-height,width,height);c.restore();
}
function paintFactoryCargo(c,s,f){
 const {left,right,top,belt,cargo,destination}=s;
 const y=FLOOR-top,dir=Math.sign(belt);
 const feed=dir>0?left:right,intake=dir>0?right:left;
 const length=right-left,width=cargo==='parts'?48:36,spacing=135;
 const count=Math.ceil(length/spacing);
 for(let i=0;i<count;i++){
  const u=(f*Math.abs(belt)/60+i*length/count)%length;
  const x=feed+dir*u,alpha=clamp(Math.min(u,length-u)/23,0,1);
  c.save();c.globalAlpha=alpha;
  ellipse(c,x,y+1,width*.52,3,'#100e0c9a');
  paintFactoryProp(c,cargo,x,y+1,width,dir<0);
  c.restore();
 }
 paintFactoryProp(c,'feed',feed-dir*13,y+20,66,dir<0);
 paintFactoryProp(c,'intake',intake+dir*11,y+20,72,dir<0);
 const sx=intake+dir*10;
 round(c,sx-30,y-39,60,13,2,'#211d19e8');
 text(c,destination,sx,y-30,7,'#ffe0a6','center',true);
}
function paintFactoryDeck(c,s,f){
 const {left,right,top,belt}=s,y=FLOOR-top,w=right-left;
 if(s.cargo)paintFactoryBeltFrame(c,s);
 c.fillStyle='#192227';c.fillRect(left,y,w,17);
 c.fillStyle='#879092';c.fillRect(left,y,w,2);
 c.fillStyle='#38464a';c.fillRect(left,y+4,w,9);
 if(belt){
  c.save();
  c.beginPath();c.rect(left,y,w,19);c.clip();
  const shift=((f*belt/60)%40+40)%40;
  for(let x=left-40+shift;x<right+20;x+=40){
   stroke(c,x-belt/25,y+5,x,y+9,'#e1bd6e',1.8);
   stroke(c,x,y+9,x-belt/25,y+13,'#e1bd6e',1.8);
  }
  c.restore();
  for(const x of [left+9,right-9])ellipse(c,x,y+9,6,6,'#977449');
 }
 if(s.cargo)paintFactoryCargo(c,s,f);
 if(!belt){
  for(let x=left+14;x<right-8;x+=36){
   ellipse(c,x,y+9,2,2,'#aa8c61');
   if(x%2===0)stroke(c,x,y+17,x+19,y+34,'#3b4548',4);
  }
 }
}
function paintFactoryLift(c,g,lift){
 const {left,right,top,height,terminal,powerAt}=lift,mid=(left+right)/2;
 const y=FLOOR-top,upper=FLOOR-height,online=powerAt!==null,f=g.frame;
 for(const x of [left+6,right-6]){
  stroke(c,x,upper-72,x,FLOOR+18,'#252c30',12);
  stroke(c,x-3,upper-72,x-3,FLOOR+18,'#778387',2);
  stroke(c,x,upper-72,x,y,'#b19e7f',2);
 }
 c.fillStyle='#3d464a';c.fillRect(mid-45,upper-75,90,22);
 c.fillStyle='#9e7750';c.fillRect(mid-40,upper-72,80,2);
 paintFactoryDeck(c,lift,f);
 for(let x=left+9;x<right-8;x+=15)stroke(c,x,y+14,x+7,y+6,'#ebae49',3);
 for(const x of [left+12,right-13])ellipse(c,x,y+6,3,3,online?'#c9ff9b':'#ffa55c');
 const tx=terminal,ty=FLOOR-50;
 stroke(c,tx,ty+9,tx,FLOOR-4,'#42362e',7);
 stroke(c,tx,FLOOR-4,left+6,FLOOR-4,'#66543e',5);
 round(c,tx-18,ty-15,36,32,4,'#333b40');
 round(c,tx-13,ty-10,26,22,3,online?'#8acf79':'#bb8950');
 poly(c,[[tx+3,ty-7],[tx-5,ty+1],[tx+2,ty+1],[tx-2,ty+9]],'#f5ffe7',2);
 if(online&&f-powerAt<22){
  const [x,h]=stormBladeTip(g);
  paintAssassinArc(c,x-ruinsWorld(0),h,tx,ty,f,'#fff37c',2.4);
 }
}
function paintFactorySaw(c,s,f){
 const y=FLOOR-s.top;
 c.save();
 c.translate(s.x,y-29);c.rotate(s.active?s.dir*s.age*.26:0);
 c.beginPath();
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30,r=[30,33,26,26][i%4];
  const x=Math.cos(a)*r,h=Math.sin(a)*r;
  if(i===0)c.moveTo(x,h);else c.lineTo(x,h);
 }
 c.closePath();
 const metal=c.createLinearGradient(-28,-20,29,25);
 metal.addColorStop(0,'#e9ede6');metal.addColorStop(.32,'#859496');
 metal.addColorStop(.58,'#303a3e');metal.addColorStop(1,'#a9a596');
 c.fillStyle=metal;c.fill();c.strokeStyle='#d5ccab';c.lineWidth=1.2;c.stroke();
 for(let i=0;i<6;i++)ellipse(c,Math.cos(i*Math.PI/3)*17,Math.sin(i*Math.PI/3)*17,3.8,3.8,'#3c4849');
 ellipse(c,0,0,8,8,'#383136');ellipse(c,0,0,4,4,'#d8b274');
 c.restore();
 if(s.active){
  for(let i=0;i<11;i++){
   const k=(f*3+i*11)%38,x=s.x-s.dir*k,h=y-2-Math.sin(k/39*Math.PI)*(5+i*2);
   stroke(c,x,h,x-s.dir*(3+i%4),h+2,rgb('255,182,89',1-k/39),1.6);
  }
 }else if(s.age<FACTORY_SAW_TELL)ellipse(c,s.x,y+3,32,4,s.age%12<8?'#fa795aa0':'#fdc67350');
}
function paintFactoryWires(c,wires,f){
 for(const [left,right] of wires){
  const points=Array.from({length:13},(_,i)=>[left+(right-left)*i/12,FLOOR+Math.sin(i*1.63)*5-1]);
  poly(c,points,'#252829',6);
  poly(c,points,'#af8760',1.5);
  for(const x of [left+19,(left+right)/2,right-12]){
   const y=FLOOR-7,dy=f%19<12?13:6;
   paintAssassinArc(c,x,y,x+13,y-dy,f+x,'#b3edff',2);
   ellipse(c,x,y,10,3,'#7fcaff42');
  }
 }
}
function paintFactoryBreakdowns(c,g,items,frame){
 for(const [i,{x,kind}] of items.entries()){
  const y=FLOOR,age=factoryOverload(frame,i),tell=age<FACTORY_OVERLOAD_TELL;
  const time=age-FACTORY_OVERLOAD_TELL;
  const body=art.clockwork?.down?.image;
  if(kind==='robot'&&body)c.drawImage(body,x-65,y-56,130,56);
  else{
   const casing=c.createLinearGradient(x-40,y-47,x+40,y-8);
   casing.addColorStop(0,'#677277');casing.addColorStop(.45,'#373f42');casing.addColorStop(1,'#20292e');
   round(c,x-44,y-48,88,48,5,casing);
   round(c,x-10,y-57,24,14,4,'#42312b');
   for(let j=0;j<4;j++)stroke(c,x-34,y-35+j*6,x-13,y-35+j*6,'#a49580',2);
   stroke(c,x+39,y-4,x+50,y-4,'#826449',7);
  }
  if(tell){
   const pulse=age%Math.max(4,17-Math.floor(age/4))<5;
   ellipse(c,x,y-27,12,10,pulse?'#ff3e24':'#8c3630');
   for(let j=0;j<7;j++){
    const drift=(frame*2+j*9)%48;
    ellipse(c,x+Math.sin(j*3.7+drift/12)*drift*.5,y-30-drift,5+drift*.12,3+drift*.09,
     rgb('141,138,130',(1-drift/48)*.35));
   }
  }else if(time<34){
   const spread=24+time*3.3,cy=y-22;
   const glow=c.createRadialGradient(x,cy,1,x,cy,spread);
   glow.addColorStop(0,rgb('255,248,207',1-time/34));
   glow.addColorStop(.35,rgb('255,139,56',.88*(1-time/34)));
   glow.addColorStop(1,'#fa572800');
   c.fillStyle=glow;c.fillRect(x-spread,cy-spread,spread*2,spread*2);
   for(let j=0;j<15;j++){
    const angle=Math.PI*j/14,dx=Math.cos(angle)*spread,dy=Math.sin(angle)*spread*.72;
    stroke(c,x+dx*.84,cy-dy*.84,x+dx,cy-dy,rgb('255,174,88',1-time/34),2);
   }
  }
 }
}
