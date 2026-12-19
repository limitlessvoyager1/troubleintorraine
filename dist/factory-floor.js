const factoryDeck=(left,right,top=0,belt=0)=>({...ruinsStone(left,right,top,'factoryDeck',top-17),belt});
const factoryBelt=(left,right,top,belt,cargo,destination)=>({...factoryDeck(left,right,top,belt),cargo,destination});
const factoryGround=()=>ruinsStone(0,1120);
const FACTORY_AREA=[
 {name:'Factory Assembly Floor',plate:'plate',guards:true,exit:0,stone:[
  factoryGround(),factoryBelt(-112,1232,0,105,'components',''),factoryDeck(195,330,92),factoryDeck(317,510,186)
 ]},
 {name:'Sorting Bay',plate:'sorting',exit:0,stone:[
  factoryGround(),factoryBelt(-112,1232,0,130,'components',''),factoryBelt(272,477,102,115,'parts','INSPECTION'),factoryBelt(458,779,200,-140,'parts','REWORK'),
  factoryDeck(780,933,108)
 ],saw:{left:303,right:1002,top:0}},
 {name:'Freight Lift Shaft',plate:'freight',exit:225,stone:[
  factoryGround(),factoryDeck(658,1120,225)
 ],lift:{left:484,right:657,top:225,terminal:435},station:[221,'storm'],poweredExit:true,lower:11},
 {name:'Maintenance Shop',plate:'maintenance',next:13,exit:0,stone:[
  factoryGround(),factoryDeck(235,367,90),factoryDeck(349,550,179),factoryDeck(615,835,179),factoryDeck(816,970,92)
 ],wires:[[368,495],[710,853]],breakdowns:[{x:544,kind:'robot'},{x:900,kind:'machine'}],station:[176,'storm']},
 {name:'Brassfall Foundry',plate:'foundry',exit:0,stone:[factoryGround()],vents:[[309,42],[798,126]],hint:'Jump the steam grates when they glow amber.'},
 {name:'Stamping Hall',plate:'press',exit:0,stone:[factoryGround()],presses:[[366,47],[764,121]],hint:'Watch the warning stripes. Run through when the presses lift.'},
 {name:'Reactor Approach',plate:'approach',exit:163,stone:[
  factoryGround(),factoryBelt(-112,1232,0,-130,'components',''),factoryDeck(935,1120,163)
 ],lift:{left:710,right:903,top:163,terminal:670},station:[178,'storm'],poweredExit:true,lower:12},
 {name:'Reactor Bay',plate:'core',boss:true,exit:0,stone:[factoryGround()]},
 {name:'Turbine Gallery',plate:'turbine',escape:true,exit:0,vents:[[324,47],[793,148]],stone:[factoryGround(),factoryBelt(-112,1232,0,92,'components','')],hint:'Clear the vents and follow the emergency lights.'},
 {name:'Dispatch Hangar',plate:'hangar',escape:true,next:15,exit:0,stone:[factoryGround()],wires:[[347,430],[724,812]],hint:'Jump the live cables and reach the daylight.'},
 {name:'Skyrail Landing',plate:'landing',final:true,exit:0,stone:[factoryGround()],hint:'Evacuation successful. Cross the landing to leave the Factory.'},
 {name:'Coolant Gallery',plate:'coolant',exit:0,next:4,stone:[factoryGround()],vents:[[322,55],[762,119]],hint:'Jump the pressure vents to reach Brassfall Foundry.'},
 {name:'Transformer Vault',plate:'vault',exit:0,next:7,stone:[factoryGround(),factoryDeck(280,467,93),factoryDeck(657,862,116)],wires:[[308,439],[681,830]],hint:'Clear the live rails to enter Reactor Bay.'},
 {name:'Sentinel Repair Bay',plate:'repair',exit:0,station:[128,'magnetic'],stone:[factoryGround()]},
 {name:'Induction Shaft',plate:'shaft',exit:0,next:4,station:[118,'magnetic'],stone:[ruinsStone(0,280),ruinsStone(840,1120)]},
 // Appended to preserve the saved indices of all established rooms. Dispatch routes here before Landing.
 {name:'Rear Loading Yard',plate:'yard',jackBoss:true,next:10,exit:0,stone:[factoryGround(),factoryDeck(850,1030,90)],hint:'Defeat Jack Taylor to reach Skyrail Landing.'}
];
// Keep stable checkpoint IDs, but number the story route in traversal order.
const FACTORY_MAIN_ROUTE=[0,1,2,3,4,5,6,7,8,9,15,10];
const factoryRouteStep=index=>FACTORY_MAIN_ROUTE.indexOf(index)+1;
const FACTORY_ART={
 ...Object.fromEntries(FACTORY_AREA.filter(area=>area.plate!=='plate').map(({plate})=>
  [plate,{src:'assets/factory-'+plate+'.webp'}])),
 ...Object.fromEntries(['feed','intake','parts','crate','ferry','fist','gear','head'].map(prop=>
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
 if(frame-lift.powerAt<12)return 0;
 const stop=FACTORY_LIFT_STOP,travel=FACTORY_LIFT_TRAVEL;
 const age=(frame-lift.powerAt-12)%(2*(stop+travel));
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
 if(!top){
  c.fillStyle='#10171ebd';c.fillRect(0,y+30,W,H-y);
  for(let x=27;x<W;x+=154){
   for(const d of [-1,1]){
    stroke(c,x,y+106,x+d*55,y+32,'#16191e',13);
    stroke(c,x,y+106,x+d*55,y+32,'#80593a',6);
    stroke(c,x,y+104,x+d*55,y+30,'#ddb478',1);
   }
   machineMetal(c,x-11,y+28,22,H-y-40);
   machineMetal(c,x-23,H-18,46,14,true);
   machineMetal(c,x-18,y+29,36,17,true);
   for(const dx of [-10,10])ellipse(c,x+dx,y+37,3,3,'#25232a');
  }
 }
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
  if(cargo==='components')robotComponent(c,i,x,y);
  else paintFactoryProp(c,cargo,x,y+1,width,dir<0);
  c.restore();
 }
 if(!top)return;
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
 const motorY=upper-44,motorX=right-21;
 stroke(c,mid,upper-63,motorX,motorY,"#705334",10);
 factoryRotor(c,motorX,motorY,37,online?Math.max(0,f-powerAt-12)*.09:0);
 templeGlow(c,motorX,motorY,45,online?'69,219,255':'255,137,49',.48);
 if(!online&&ruinsStanding(g.p,terminal,0,45)&&g.currentGem()==='storm'){
  round(c,terminal-100,FLOOR-208,200,35,8,'#071729fa');
  text(c,'Press R2  ·  Charge lift',terminal,FLOOR-186,16,'#a9f6ff','center',true);
 }
 for(const [id,h] of [[g.ruins.area+1,height],[g.ruins.areaInfo.lower,0]]){
  round(c,901,FLOOR-h-68,211,29,4,'#0d1925ed');
  text(c,FACTORY_AREA[id].name+'  →',1006,FLOOR-h-49,14,h?'#9cecfe':'#ffda8f','center',true);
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

const FACTORY_ESCAPE=18*60;
function factorySteam(f,shift){
 const t=(f+shift)%176;
 return t>=49&&t<89;
}
function factoryPress(f,shift){
 const t=(f+shift)%183;
 return 335-332*clamp(Math.min((t-54)/12,(119-t)/27),0,1);
}
function machineMetal(c,x,y,w,h,brass=false){
 const fill=c.createLinearGradient(x,0,x+w,0);
 const tones=brass?['#311c12','#ac6225','#f2b653','#874820','#3a2216']:['#121921','#62717a','#cbdbdf','#475767','#141d27'];
 tones.forEach((v,i)=>fill.addColorStop([0,.16,.31,.69,1][i],v));
 c.fillStyle=fill;c.fillRect(x,y,w,h);
 c.strokeStyle='#131418';c.lineWidth=2;c.strokeRect(x,y,w,h);
}
function factoryRotor(c,x,y,r,angle,fan=false){
 c.save();c.translate(x,y);c.rotate(angle);
 const ring=(radius,width,col)=>{c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=col;c.stroke()};
 ellipse(c,2,4,r,r,'#0c121bcc');
 for(let j=0;j<24;j++){
  if(!fan){c.fillStyle='#39281d';c.fillRect(-r*.078,-r*1.08,r*.156,r*.2);
   c.fillStyle='#91643b';c.fillRect(-r*.062,-r*1.08,r*.13,r*.14)}
  if(j%3===0){
   if(fan)poly(c,[[0,0],[-.27*r,-.49*r],[-.17*r,-.92*r],[.31*r,-.84*r],[.07*r,-.24*r]],'#89949a',1,'#384450');
   else machineMetal(c,-r*.057,-r*.88,r*.114,r*.8,true);
  }
  c.rotate(Math.PI/12);
 }
 ring(r*.91,r*.14,fan?'#37414d':'#795032');ring(r*.98,2,'#a89575');ring(r*.83,2,'#b68551');
 for(let i=0;i<12;i++){ellipse(c,0,-r*.91,2.3,2.3,'#1a1715');c.rotate(Math.PI/6)}
 ellipse(c,0,0,r*.26,r*.26,'#151a20');ring(r*.22,4,'#af8856');ring(r*.1,4,'#596774');c.restore();
}
function weldSpray(c,x,y,f,hue='255,142,36',count=26){
 c.save();c.globalCompositeOperation='lighter';
 templeGlow(c,x,y,65,hue,.72+.25*Math.sin(f*2.1));
 for(let i=0;i<count;i++){
  const u=(f*.048+ruinsNumber(i,24))%1,dx=(ruinsNumber(i,47)-.5)*168,dy=ruinsNumber(i,49)*94;
  const px=x+dx*u,py=y+u*(u*123-dy);
  stroke(c,px,py,px+dx*.046,py+(246*u-dy)*.046,rgb(hue,1-u),1.6);
 }
 c.restore();
}
// Index the carriers, hold them still while the tools engage, then advance.
function assemblyLine(c,f){
 const img=art.clockwork?.idle?.image;
 if(!img?.width)return;
 const phase=f%120,u=clamp((phase-75)/45,0,1),slide=u*u*(3-2*u);
 c.save();
 c.beginPath();c.rect(277,133,568,208);c.clip();
 c.fillStyle='#0e1b25aa';c.fillRect(277,139,568,179);
 machineMetal(c,277,312,568,23);
 for(let j=-1;j<24;j++)machineMetal(c,277+j*26+slide*130,313,24,7,true);
 for(let j=-1;j<5;j++){
  const x=365+(j+slide)*130;
  machineMetal(c,x-42,301,84,11,true);
  const stage=j+(phase>=51?1:0);
  if(stage<0)continue;
  const cut=[217,78,0,0,0,0][stage];
  c.drawImage(img,0,cut,216,472-cut,x-35,301-(472-cut)*.33,71,(472-cut)*.33);
  if(stage===0)machineMetal(c,x-16,214,32,7);
  if(stage>=2)templeGlow(c,x+13,159,13,'75,222,255',.84);
 }
 c.restore();
 assemblyArm(c,274,61,1,phase);
 assemblyArm(c,586,61,-1,phase,42);
}
function robotComponent(c,i,x,y){
 const img=art.clockwork?.idle?.image;
 if(!img?.width)return;
 const [sx,sy,w,h,size]=[[92,0,83,76,58],[0,135,72,149,35],[77,80,74,147,37],[65,325,62,147,31]][i%4];
 machineMetal(c,x-38,y-9,76,9,true);
 c.drawImage(img,sx,sy,w,h,x-size/2,y-9-size*h/w,size,size*h/w);
}
function assemblyArm(c,x,y,side,f,rise=0){
 const t=(f-36)*Math.PI/60,lift=clamp((Math.abs(f-36)-22)/13,0,1);
 const reach=99+15*Math.sin(t)-42*lift,drop=121-rise-51*lift;
 c.save();c.translate(x,y);c.scale(side,1);
 const link=(a,b,d,e,w)=>{
  c.save();c.translate(a,b);c.rotate(Math.atan2(e-b,d-a)-Math.PI/2);
  const l=Math.hypot(e-b,d-a);machineMetal(c,-w/2,0,w,l,true);
  machineMetal(c,-w*.72,3,w*.23,l-6);stroke(c,0,14,0,l-14,'#382d23',4);c.restore();
  ellipse(c,a,b,w*.79,w*.79,'#1b2024');ellipse(c,a,b,w*.57,w*.57,'#926735');
  ellipse(c,a,b,w*.34,w*.34,'#222e37');ellipse(c,a,b,3,3,'#ffba4c');
 };
 const ex=34+19*Math.sin(t+.7),ey=77+14*Math.cos(t);
 link(0,0,ex,ey,23);link(ex,ey,reach,drop,17);link(reach,drop,reach-8,drop+33,11);
 if(lift===0)weldSpray(c,reach-8,drop+33,f,'124,216,255');
 c.restore();
}
let factoryVapor;
function factoryPlume(c,x,y,f,power=1,dx=22){
 factoryVapor??=[gladeCloud(453),gladeCloud(317)];
 c.save();
 for(let j=0;j<12;j++){
  const u=(f*.019+j/12)%1,w=32+122*u;
  c.globalAlpha=(1-u)*power*.65;
  c.drawImage(factoryVapor[j%2],x-w/2+dx*u+9*Math.sin(u*9+j),y-u*162-w*.25,w,w*.53);
 }
 c.restore();
}
function factoryBeacon(c,x,y,f,red){
 const color=red?'255,46,15':'255,166,43',a=f*.079+x;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 const glow=c.createLinearGradient(0,0,0,133);
 glow.addColorStop(0,rgb(color,.47));glow.addColorStop(1,rgb(color,0));
 c.save();c.rotate(Math.sin(a)*1.5);c.fillStyle=glow;
 c.beginPath();c.moveTo(0,0);c.lineTo(53,133);c.lineTo(-53,133);c.fill();c.restore();
 templeGlow(c,0,0,63,color,.28+.63*Math.cos(a)**6);
 ellipse(c,0,0,7,5,rgb(color,.95));ellipse(c,Math.sin(a)*5,0,2,4,'#ffe9c9');c.restore();
}
function paintProduction(c,g,a,f){
 const r=g.ruins,k=a.plate,alarm=r.alarmAt!==null;
 if(k==='yard'){
  factoryPlume(c,340,91,f,.24,40);factoryPlume(c,613,64,f+71,.21,42);return;
 }
 if(k==='plate'){
  assemblyLine(c,f);
  for(const x of [102,1017]){
   templeGlow(c,x,306,147,'255,106,16',.58+.2*Math.sin(f*.18+x));
   factoryPlume(c,x,283,f+x,.56,21);
  }
 }
 if(k==='sorting'||k==='freight'||k==='maintenance'){
  const shaft=k==='freight';
  for(const [x,y,d] of shaft?[[306,154,1],[812,153,-1]]:k==='sorting'?[[188,315,1],[934,151,-1]]:[[155,196,1],[949,248,-1]]){
   factoryRotor(c,x,y,56,d*f*.021);
   factoryRotor(c,x+81*d,y+37,31,-d*f*.042);
  }
  if(shaft)for(const x of [379,751]){
   machineMetal(c,x,0,14,449);
   for(let j=0;j<16;j++)machineMetal(c,x-4,(j*29+f*2)%464,22,7,true);
  }
  if(k==='maintenance'){
   c.save();c.translate(72,-7);c.scale(.87,.87);assemblyLine(c,f+60);c.restore();
   factoryPlume(c,860,395,f,.82,56);
   if(f%112<37)weldSpray(c,276,223,f,'126,201,255');
  }
 }
 if(k==='coolant'){
  for(let j=0;j<90;j++){
   const t=(j*47+f*(.5+j%4*.25))%267;
   ellipse(c,45+((j%4)*277)+(j*173)%116+6*Math.sin(t*.06+j),397-t,1+j%3,1+j%3,'#abfaff88');
  }
 }
 if(k==='vault'){
  for(let i=0;i<3;i++)paintAssassinArc(c,314,34,812,34,f+i*9,'#d2b8ff',1.6);
 }
 if(k==='foundry'){
  const width=22+5*Math.sin(f*.07);
  for(let j=-3;j<=3;j++){
   const dx=j*width*.18;
   stroke(c,556+dx*1.4,245,556+dx+2*Math.sin(f*.19+j),369,['#e74207','#ff8813','#ffcf30','#ffffac'][3-Math.abs(j)],8);
  }
  templeFlow(c,[556,245,width,364],f,true);
  ellipse(c,556,367,34,6,'#ffbf27');weldSpray(c,556,372,f,'255,164,37',52);
  templeGlow(c,556,347,183,'255,95,8',.68+.12*Math.sin(f*.24));
  factoryPlume(c,558,361,f,.37,94);
 }
 for(const [x,shift] of a.vents??[]){
  const age=(f+shift)%176,live=factorySteam(f,shift);
  machineMetal(c,x-47,FLOOR-5,94,13);
  for(let j=-4;j<=4;j++)stroke(c,x+j*10-3,FLOOR-4,x+j*10+1,FLOOR+6,'#161419',6);
  if(age<49||live){
   templeGlow(c,x,FLOOR-8,78,'255,126,21',live?.92:.45+.42*Math.cos(f*.47));
   factoryPlume(c,x,FLOOR,f,live?1.6:.18,6);
   if(live)for(let j=-2;j<=2;j++)stroke(c,x+j*8,FLOOR,x+j*12,FLOOR-71+9*Math.sin(f+j),'#fffce775',5);
  }
 }
 for(const [x,shift] of a.presses??[]){
  const age=(f+shift)%183,y=FLOOR-factoryPress(f,shift);
  for(const dx of [-38,38])machineMetal(c,x+dx-15,-8,30,y-27);
  machineMetal(c,x-72,y-70,144,66,true);
  machineMetal(c,x-83,y-23,166,23);
  for(let j=-3;j<=3;j++){
   const l=x+j*20;
   poly(c,[[l-6,y-21],[l+5,y-21],[l-4,y-3],[l-15,y-3]],'#12181a',1,'#1a1e22');
   ellipse(c,l,y-50,4,4,'#32343a');
  }
  const pulse=age<66?Math.sin(f*.31)**2:.1;
  stroke(c,x-72,FLOOR,x+72,FLOOR,rgb('255,77,20',pulse),5);
  templeGlow(c,x,y-35,82,'255,45,14',pulse);
  if(age>=66&&age<77)weldSpray(c,x,FLOOR,f);
 }
 if(k==='approach'){
  for(let j=0;j<3;j++)paintAssassinArc(c,456,106,456+128*Math.sin(f*.054+j*2),272,f+j*44,'#aeffff',1.4);
  templeGlow(c,458,173,181,'66,218,244',.55+.29*Math.sin(f*.073));
 }
 if(k==='core')paintDynamo(c,f,alarm);
 if(k==='turbine'){
  for(const x of [263,591])factoryRotor(c,x,234,93,f*.074,true);
  factoryPlume(c,403,318,f,.63,-60);
  if(f%55<28)weldSpray(c,690,154,f,'139,212,255');
 }
 if(k==='hangar'){
  for(let j=0;j<3;j++){
   templeGlow(c,158+j*67,291,151,'255,96,19',.53+.22*Math.sin(f*.22+j));
   factoryPlume(c,142+81*j,304,f+j*79,.57,86);
  }
  weldSpray(c,267,264,f);
 }
 if(k==='landing'){
  for(let j=0;j<4;j++)factoryPlume(c,[514,573,631,712][j],237+j%2*17,f+31*j,.38,94);
  templeGlow(c,287,226,281,'255,192,112',.27+.04*Math.sin(f*.046));
  return;
 }
 for(const x of [67,1050])factoryBeacon(c,x,125,f,alarm);
 if(alarm){
  const phase=(g.frame-r.alarmAt)%75;
  c.fillStyle=rgb('239,31,12',.04+.18*Math.max(0,1-phase/27));c.fillRect(0,0,W,H);
  for(let j=0;j<3;j++){
   const x=954+j*30;
   poly(c,[[x,378],[x+15,394],[x,410]],rgb('255,222,126',.36+.64*((f/8+3-j)%3)/3),6);
  }
 }
}
function paintDynamo(c,f,alarm){
 const x=560,y=228,phase=f*(alarm?.16:.054),power=.6+.33*Math.sin(phase);
 const hue=alarm?'255,73,24':'66,234,255';
 if(alarm){
  c.save();c.globalCompositeOperation='color';
  ellipse(c,x,y,103,103,'#ef491b');c.restore();
 }
 templeGlow(c,x,y,233,hue,power);
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){
  const a=phase*(i===1?-.65:.51)+2.094*i;
  c.strokeStyle=rgb(hue,.86);c.lineWidth=3;
  c.beginPath();c.arc(0,0,106+11*i,a,a+1.01);c.stroke();
  for(let j=0;j<3;j++){
   const b=a+j*2.094;
   paintAssassinArc(c,0,0,Math.cos(b)*93,Math.sin(b)*93,f*.25+j,rgb(hue,.6),1.6);
  }
 }
 c.restore();
 if(alarm)weldSpray(c,552,306,f);
}

function factoryMagneticHint(g,r){
 const p=g.p,x=ruinsLocal(p.x);
 if(r.link)return 'Move to steer  ·  Attack to punch  ·  R2 to disconnect';
 if(r.flash?.until>g.frame)return r.flash.text;
 if(r.car){
  if(r.car.docked)return 'Platform secured  ·  Continue right to Brassfall Foundry';
  if(x>=840)return 'Magnetic R2 to secure the far dock';
  if(r.car.driving)return 'Steer left or right  ·  R2 to stop';
  if(r.car.call!==null)return 'Pulling platform into position';
  if(r.onDeck(g,r.car))return 'R2 to control platform  ·  Steer right to dock';
  return (r.car.left===280?'Board the platform':'Magnetic R2 to call platform')+'  ·  Down for Coolant Gallery';
 }
 if(!g.encounterLocked())return 'Repair bay clear  ·  Continue right to Induction Shaft';
 if(g.currentGem()!=='magnetic')return 'Use the Magnetic stone at the left to control the sentinel';
 if(Math.abs(x-r.bot.x)<158&&g.frame>=r.coolUntil)return 'R2 to activate sentinel  ·  Taking a hit breaks control';
 return 'Hold R2 near a part  ·  Release to throw it at a guard';
}
function paintMagneticFactory(c,g,r){
 const f=g.frame,b=r.bot,l=r.link,car=r.car;
 if(!b&&!car)return;
 const beam=(x,y)=>{
  const pose=heroPlacement(g,W),anchor=MAGNETIC_DISARM_HAND[pose.pose];
  if(!anchor)return;
  const [a,h]=effectPoint(pose,...anchor);
  templeGlow(c,a,h,28,'203,115,255',.98);
  magneticRay(c,a,h,x,y,f*.19,.94);magneticRay(c,a,h,x,y,-f*.13,.62);
 };
 if(b){
  for(const x of [155,558,964])templeGlow(c,x,142,47,'255,138,54',.36+.29*Math.sin(x+f*.08));
  const age=l?.strike!=null?f-l.strike:-1;
  const pose=!l?'down':f<l.end-459?'brace':age>=0?(age<10?'brace':age<19?'punch':'charge'):
   Math.floor(b.distance/23)%2?'walk':'idle';
  const s=art.clockworkHeavy?.[pose];
  ellipse(c,b.x,FLOOR,99,11,'#0c0917aa');
  if(s)sprite(c,s,b.x,FLOOR,b.face>0);
  if(l){
   beam(b.x,FLOOR-143);
   templeGlow(c,b.x,FLOOR-143,68,'186,63,255',.88);
   if(age>=10&&age<19)templeGlow(c,b.x+b.face*129,FLOOR-106,63,'208,97,255',.86);
  }
  const y=FLOOR-(l?272:174);
  round(c,b.x-81,y,162,30,6,'#180f26ed');
  text(c,l?'CONTROL  '+((l.end-f)/60).toFixed(1)+' s':f<r.coolUntil?'RECHARGING':'SENTINEL  ·  OFFLINE',b.x,y+18,13,'#f0cbff','center',true);
  if(l){c.fillStyle='#e594ff';c.fillRect(b.x-77,y+25,154*(l.end-f)/480,3);}
 }
 if(car){
  for(let i=0;i<16;i++){
   const t=f*.016+i*Math.PI/8;
   templeGlow(c,560+149*Math.cos(t),169+148*Math.sin(t),22,'198,108,255',.55+.38*Math.sin(t*3));
  }
  const im=art.factory.ferry?.image;
  if(!im)return;
  for(const x of [-14,840]){
   c.drawImage(im,x,FLOOR-2,294,61);
   for(let j=0;j<6;j++)machineMetal(c,x+12+j*47,FLOOR+49,28,131);
  }
  const y=FLOOR-car.top;
  c.drawImage(im,car.left,y-2,222,46);
  for(let i=0;i<3;i++)templeGlow(c,car.left+44+i*67,y+37,27,'173,70,255',.63+.2*Math.sin(f*.15+i));
  if(car.driving||car.call!==null)beam(car.left+111,y+26);
  round(c,15,291,210,31,6,'#141827ef');text(c,'↓   Coolant Gallery',120,311,16,'#ffd597','center',true);
  round(c,880,301,225,31,6,'#141827ef');text(c,'Brassfall Foundry   →',993,321,16,'#efcaff','center',true);
 }
}
