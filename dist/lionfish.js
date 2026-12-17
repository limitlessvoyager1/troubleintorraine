/* Sunmirror Lake lionfish encounter, simulated at 60 Hz. */
(function(root){
'use strict';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const LIONFISH={
 hp:100, length:232, jetRange:1120/4, pullRange:325,
 jet:{tell:32,active:18,recovery:37,damage:15},
 suction:{tell:42,active:75,recovery:49},
 bite:{tell:20,active:10,recovery:38,damage:23},
 poisonDuration:300, poisonInterval:60, poisonDamage:3, contactDamage:10, contactInterval:45
};
let lionfishImage;
function loadLionfishArt(){
 if(typeof Image==='undefined'||lionfishImage)return;
 const image=new Image();
 image.src='assets/lionfish/lionfish.png';
 lionfishImage=image;
}

function makeLionfish(x,y){
 return {kind:'lionfish',x,y,homeX:x,homeY:y,hp:LIONFISH.hp,maxHp:LIONFISH.hp,
  state:'swim',started:0,cooldown:0,face:-1,angle:0,nextContact:0,lastAttack:null};
}

function mouth(e){
 const cosine=Math.cos(e.angle),sine=Math.sin(e.angle);
 // The left-facing cutout places the mouth 89 px forward and 13 px below its center.
 return {x:e.x+e.face*(89*cosine-13*sine),y:e.y+89*sine+13*cosine};
}

function aim(e,p){
 const dx=p.x-e.x,dy=p.y-e.y;
 if(Math.abs(dx)>12)e.face=Math.sign(dx);
 e.angle=clamp(Math.atan2(dy,Math.abs(dx)),-.76,.76);
}

function lionfishHit(e,frame){
 e.state=e.hp?'hurt':'defeat';
 e.started=frame;
 e.cooldown=frame+48;
}

function tickLionfishPoison(p){
 const poison=p.lionfishPoison;
 if(!poison)return;
 if(p.wet&&!p.ko&&p.frame>=poison.next&&poison.next<=poison.until){
  p.takeHit(poison.source,LIONFISH.poisonDamage,{unavoidable:true,recoil:false});
  poison.next+=LIONFISH.poisonInterval;
 }
 if(p.frame>=poison.until||p.ko)delete p.lionfishPoison;
}

const SPINES={halfWidth:124,halfHeight:76,reinaClearance:34};
function sting(e,p,reachedSpines=false){
 // The envelope covers the fins as well as the torso and applies even while hurt.
 const ax=(p.x-e.x)*e.face,ay=p.y-e.y;
 const x=ax*Math.cos(e.angle)+ay*Math.sin(e.angle);
 const y=ay*Math.cos(e.angle)-ax*Math.sin(e.angle);
 if(!p.wet||p.ko||p.g.options.heroHP)return;
 if(!reachedSpines&&(x/SPINES.halfWidth)**2+((y+6)/SPINES.halfHeight)**2>1)return;
 if(!p.lionfishPoison){
  p.lionfishPoison={source:e,next:p.frame+LIONFISH.poisonInterval};
  p.g.log?.('Lionfish spines poisoned Reina');
 }
 p.lionfishPoison.until=p.frame+LIONFISH.poisonDuration;
 if(p.frame>=e.nextContact){
  if(p.takeHit(e,LIONFISH.contactDamage,{unavoidable:true})){
   const dx=p.x-e.x,dy=p.y-e.y;
   const distance=Math.hypot(dx,dy);
   p.vx=distance?dx/distance*9:e.face*9;
   p.vy=distance?dy/distance*9:0;
   if(e.state==='suction')e.suctionRepelled=true;
  }
  e.nextContact=p.frame+LIONFISH.contactInterval;
 }
}

function updateLionfish(e,p,surfaceAt,floorAt){
 const f=p.frame;
 const bound=()=>{
  e.x=clamp(e.x,Math.max(e.homeX-380,e.territory?.xMin??-Infinity),Math.min(e.homeX+330,p.zone.x1-118));
  e.y=clamp(e.y,surfaceAt(e.x)+94,floorAt(e.x)-68);
 };
 if(p.updateWaterKnock(e)){bound();if(e.hp>0)sting(e,p);return;}
 if(!e.hp){
  if(e.state!=='defeat')lionfishHit(e,f);
  if(f-e.started<85){e.y+=.31;bound();}
  return;
 }
 if(e.state==='hurt'){
  if(f>=Math.max(e.stun||0,e.started+28))e.state='swim';
  sting(e,p);
  return;
 }
 const engaged=p.wet&&!p.ko&&p.x>=(e.territory?.playerMin??-Infinity)&&Math.abs(p.x-e.homeX)<505;
 if(!engaged&&e.state!=='swim'){e.state='swim';e.started=f;e.cooldown=f+24;}
 if(e.state==='swim'){
  const goal=engaged?p:{x:e.homeX+Math.sin(f*.012)*98,y:e.homeY+Math.sin(f*.019)*33};
  aim(e,goal);
  const dx=goal.x-e.x,dy=goal.y-e.y,distance=Math.hypot(dx,dy);
  const m=mouth(e),gap=Math.hypot(p.x-m.x,p.y-m.y);
  if(engaged&&f>=e.cooldown&&gap<=LIONFISH.pullRange){
   const attack=gap<=88?'bite':gap<=LIONFISH.jetRange&&e.lastAttack!=='jet'?'jet':'suction';
   e.state=attack;e.started=f;e.lastAttack=attack;e.didHit=false;e.suctionRepelled=false;
   const length=gap||1;
   e.aim={x:(p.x-m.x)/length,y:(p.y-m.y)/length};
  }else if(distance>(engaged?130:4)){
   const speed=engaged?2.15:1.28;
   e.x+=dx/distance*speed;e.y+=dy/distance*speed;
  }
  bound();sting(e,p);return;
 }
 const attack=LIONFISH[e.state],age=f-e.started,active=age-attack.tell;
 if(active>=0&&active<attack.active){
  const m=mouth(e),dx=p.x-m.x,dy=p.y-m.y;
  const along=dx*e.aim.x+dy*e.aim.y, cross=Math.abs(dx*e.aim.y-dy*e.aim.x);
  if(e.state==='jet'){
   const speed=LIONFISH.jetRange/attack.active,head=(active+1)*speed,tail=Math.max(0,active*speed-44);
   if(!e.didHit&&along>=tail&&along<=head&&cross<=28){
    e.didHit=p.takeHit(e,attack.damage);
   }
  }else if(e.state==='suction'&&!e.suctionRepelled&&along>=-14&&Math.hypot(dx,dy)<=LIONFISH.pullRange&&cross<=31+Math.max(0,along)*.42){
   // Stop Reina's body at the rotated spine envelope, even when a pull step
   // would cross the surface. Use this contact to apply the ordinary sting.
   const cosine=Math.cos(e.angle),sine=Math.sin(e.angle);
   const centerX=e.x+e.face*6*sine,centerY=e.y-6*cosine;
   const deltaX=p.x-centerX,deltaY=p.y-centerY;
   const distance=Math.hypot(deltaX,deltaY);
   const ux=distance?deltaX/distance:e.face,uy=distance?deltaY/distance:0;
   const forward=ux*e.face*cosine+uy*sine;
   const vertical=uy*cosine-ux*e.face*sine;
   const radius=1/Math.hypot(forward/SPINES.halfWidth,vertical/SPINES.halfHeight);
   const stop=radius+SPINES.reinaClearance;
   const next=Math.max(stop,distance-5.4);
   p.x=clamp(centerX+ux*next,p.zone.x0,p.zone.x1);
   p.y=clamp(centerY+uy*next,surfaceAt(p.x)+36,floorAt(p.x)-43);
   if(next===stop)sting(e,p,true);
  }else if(e.state==='bite'){
   if(active<6&&Math.hypot(dx,dy)>40){e.x+=e.aim.x*5;e.y+=e.aim.y*5;bound();}
   const jaw=mouth(e);
   if(active>=3&&!e.didHit&&along>=-14&&Math.hypot(p.x-jaw.x,p.y-jaw.y)<=55)e.didHit=p.takeHit(e,attack.damage);
  }
 }else if(active>=attack.active+attack.recovery){
  e.state='swim';e.cooldown=f+24;
 }
 sting(e,p);
}

// Sample the source cutout on a mesh so joints stay attached as the fins flex.
const LIONFISH_DRAWINGS=12;
const lionfishCels=new Map();
let lionfishTexture;
const smoothstep=(lo,hi,value)=>{
 const t=clamp((value-lo)/(hi-lo),0,1);
 return t*t*(3-2*t);
};

function lionfishJawAt(state,age){
 const move=LIONFISH[state];
 if(!move)return 0;
 if(age<move.tell)return smoothstep(0,move.tell,age)*(state==='jet'?.52:1);
 const t=age-move.tell;
 if(state==='bite')return 1-smoothstep(1,6,t);
 if(t<move.active)return state==='suction'?1+Math.sin(t*.42)*.055:.68+Math.sin(t*.33)*.12;
 return .55*(1-smoothstep(0,12,t-move.active));
}

function lionfishWarp(x,y,phase,jaw){
 const tail=smoothstep(.67,.98,x);
 const dorsal=smoothstep(.38,.04,y)*smoothstep(.12,.31,x)*(1-smoothstep(.64,.78,x));
 const fan=smoothstep(.34,.69,x)*smoothstep(.47,.87,y)*(1-smoothstep(.73,.77,x));
 const tailWave=Math.sin(phase-x*3);
 const fanWave=Math.sin(phase-.9-x*4);
 const hinge=(1-smoothstep(.14,.25,x))*smoothstep(.575,.642,y)*(1-smoothstep(.69,.82,y));
 const upper=(1-smoothstep(.13,.24,x))*smoothstep(.49,.58,y)*(1-smoothstep(.58,.64,y));
 return [
  x-tail*(.028+.033*tailWave)+dorsal*.020*Math.sin(phase-y*5)+fan*.029*fanWave-jaw*hinge*.015,
  y+tail*.085*tailWave+dorsal*.018*Math.cos(phase+x*5)+fan*.063*fanWave+jaw*(hinge*.145-upper*.024)
 ];
}

function lionfishCel(swim,jaw){
 const key=swim+':'+jaw;
 if(lionfishCels.has(key))return lionfishCels.get(key);
 const canvas=document.createElement('canvas');
 const width=352,height=Math.round(width*lionfishImage.naturalHeight/lionfishImage.naturalWidth);
 if(!lionfishTexture){
  lionfishTexture=document.createElement('canvas');
  lionfishTexture.width=width;lionfishTexture.height=height;
  lionfishTexture.getContext('2d').drawImage(lionfishImage,0,0,width,height);
 }
 canvas.width=width+56;canvas.height=height+72;
 const c=canvas.getContext('2d');
 const columns=22, rows=18, dx=width/columns,dy=height/rows;
 const phase=swim*2*Math.PI/LIONFISH_DRAWINGS;
 const points=Array.from({length:rows+1},(_,row)=>Array.from({length:columns+1},(_,col)=>{
  const [x,y]=lionfishWarp(col/columns,row/rows,phase,jaw/11);
  return [28+x*width,36+y*height];
 }));
 const draw=(origin,right,bottom,sx,sy,sign)=>{
  c.save();
  const mx=(origin[0]+right[0]+bottom[0])/3,my=(origin[1]+right[1]+bottom[1])/3;
  c.beginPath();
  for(const [index,[x,y]] of [origin,right,bottom].entries()){
   const distance=Math.hypot(x-mx,y-my)||1;
   const point=[x+(x-mx)/distance*.65,y+(y-my)/distance*.65];
   if(index)c.lineTo(...point);else c.moveTo(...point);
  }
  c.closePath();c.clip();
  const ax=(right[0]-origin[0])/(dx*sign),ay=(right[1]-origin[1])/(dx*sign);
  const bx=(bottom[0]-origin[0])/(dy*sign),by=(bottom[1]-origin[1])/(dy*sign);
  c.setTransform(ax,ay,bx,by,origin[0]-ax*sx-bx*sy,origin[1]-ay*sx-by*sy);
  c.drawImage(lionfishTexture,0,0);
  c.restore();
 };
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const a=points[row][col],b=points[row][col+1],d=points[row+1][col],e=points[row+1][col+1];
  draw(a,b,d,col*dx,row*dy,1);
  draw(e,d,b,(col+1)*dx,(row+1)*dy,-1);
 }
 lionfishCels.set(key,canvas);
 return canvas;
}


// Draw in jaw-local coordinates. Every streamline ends inside the open mouth.
function paintLionfishSuction(c, tell, age, activeAge){
 const reach=tell?34+31*smoothstep(0,LIONFISH.suction.tell,age):LIONFISH.pullRange;
 const flow=c.createLinearGradient(0,0,reach,0);
 flow.addColorStop(0,'#ddfff0');
 flow.addColorStop(.16,'#a5f9e0d9');
 flow.addColorStop(.61,'#83e3d484');
 flow.addColorStop(1,'#71d9ca00');
 const lanes=[-1,-.62,-.28,.28,.62,1];
 for(const lane of lanes){
  const spread=reach*.31*lane;
  const ripple=Math.sin(Math.max(0,activeAge)*.27+lane*3)*reach*.034;
  c.beginPath();
  c.moveTo(-4,lane*2);
  c.bezierCurveTo(reach*.19,lane*3,reach*.52,spread*.45+ripple,reach,spread);
  c.strokeStyle='#103b4d8c';c.lineWidth=tell?3:4;c.stroke();
  c.strokeStyle=flow;c.lineWidth=tell?1.25:2.35;c.stroke();
 }
 if(tell)return;
 // Bubbles travel into the jaw along the same constricting stream.
 for(let i=0;i<16;i++){
  const x=((i*53-activeAge*13)%reach+reach)%reach;
  const lane=lanes[i%lanes.length],u=x/reach;
  const y=lane*(2+reach*.31*u*u);
  c.beginPath();c.arc(x,y,1.3+u*2.4,0,Math.PI*2);
  c.strokeStyle='#d8fff0c0';c.lineWidth=1.05;c.stroke();
 }
}


function paintLionfish(c,e,frame){
 const age=frame-e.started,move=LIONFISH[e.state];
 if(e.state==='defeat'&&age>=95)return;
 const active=move&&age>=move.tell&&age<move.tell+move.active;
 const tell=move&&age<move.tell;
 const m=mouth(e);
 c.save();
 if(e.state==='defeat')c.globalAlpha=clamp((95-age)/60,0,1);
 if(lionfishImage?.naturalWidth){
  c.save();c.translate(e.x,e.y);c.scale(-e.face,1);c.rotate(-e.angle);
  const h=LIONFISH.length*lionfishImage.naturalHeight/lionfishImage.naturalWidth;
  if(tell)c.filter='brightness(1.18) saturate(1.22)';
  if(e.state==='hurt')c.filter='brightness(1.4)';
  const swim=Math.floor(frame/(e.state==='swim'?4:5))%LIONFISH_DRAWINGS;
  const jaw=clamp(Math.round(lionfishJawAt(e.state,age)*11),0,11);
  const cel=lionfishCel(swim,jaw),scale=LIONFISH.length/352;
  c.drawImage(cel,-LIONFISH.length/2-28*scale,-h/2-36*scale,cel.width*scale,cel.height*scale);
  c.restore();
 }
 if(move&&(tell||active)){
  c.translate(m.x,m.y);c.rotate(Math.atan2(e.aim.y,e.aim.x));
  c.lineCap='round';
  const t=age-move.tell;
  if(e.state==='jet'){
   c.strokeStyle=tell?'#aaf9fc75':'#c1fcffcf';c.lineWidth=tell?2:9;
   if(tell)c.setLineDash([7,9]);
   const head=tell?LIONFISH.jetRange:Math.min(LIONFISH.jetRange,(t+1)/move.active*LIONFISH.jetRange);
   c.beginPath();c.moveTo(tell?0:Math.max(0,head-52),0);c.lineTo(head,0);c.stroke();
  }else if(e.state==='suction'){
   paintLionfishSuction(c,tell,age,t);
  }else{
   c.strokeStyle=tell?'#ffcf85a0':'#fff1bbdc';c.lineWidth=tell?2:4;
   c.beginPath();c.arc(15,0,28,-1,1);c.stroke();
  }
 }
 c.restore();
 if(e.hp>0&&e.hp<e.maxHp){
  c.save();c.fillStyle='#10252bdc';c.fillRect(e.x-38,e.y-82,76,5);
  c.fillStyle='#f28c70';c.fillRect(e.x-38,e.y-82,76*e.hp/e.maxHp,5);c.restore();
 }
}

const api={LIONFISH,makeLionfish,lionfishMouth:mouth,updateLionfish,paintLionfish,lionfishHit,tickLionfishPoison,loadLionfishArt};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
