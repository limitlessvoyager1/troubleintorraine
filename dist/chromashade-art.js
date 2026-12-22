// Art coordinates are in stage pixels. Each limb solves its elbow from its shoulder and planted claw.
const ChromaArt=(()=>{
const palettes={
 normal:['#43eeae','#148c79','#164055','#43316e','#ffd955'],
 happy:['#fff36c','#f5ab17','#a75509','#89c930','#ffe931'],
 sad:['#69dfff','#225ee3','#11265b','#152573','#97d7fe'],
 fearful:['#ffffff','#b1f7eb','#50a9a6','#32c7bb','#d0fff4'],
 angry:['#ff8841','#e5311e','#720e26','#8b1320','#ffc43e'],
 psychotic:['#ff89f9','#992be6','#421275','#ff18b3','#ea96ff'],
 fire:['#bc6247','#51282b','#221628','#ff6721','#ffb032'],
 ice:['#f5ffff','#84d6fb','#2465a6','#4ca6e9','#dafcff'],
 storm:['#8af54a','#009259','#064343','#d0fa16','#b7f875'],
 magnetic:['#f2ebff','#747b95','#232640','#35304b','#e488ff'],
 earth:['#d1a365','#765739','#3c3332','#392b28','#ffce58']
};
const elements=['fire','ice','storm','earth','magnetic'];
const loops=['idle','crawl','climbUp','climbDown','branch','perch','sulk','retreat','stun','down'];
const moves=Object.fromEntries([...loops,'leap','drop','swipe','double','lash','pounce','cast','fade','appear','ambush','ambushDown','taunt','hit','fall','rise','defeat','lick','ripple','slash','thrust','kick','uppercut','spin','dive','volley','beam','summon','quake','charge','finisher','burst','guard','pull','tornado','wheel','boomerang','jumpKick','slam'].map(id=>[id,{file:id+'.png',frames:['ambush','ambushDown','double'].includes(id)?16:['pounce','defeat'].includes(id)?14:12,cols:6,loop:loops.includes(id)}]));
const TAU=Math.PI*2,ink='#10112b',sin=Math.sin,cos=Math.cos;
function pose(id,i){
 const m=moves[id],u=i/(m.frames-(m.loop?0:1)),a=u*TAU,s=sin(a),k=cos(a),wave=sin(Math.PI*u);
 const strike=Math.max(0,1-Math.abs(u-.56)*3.8),prep=Math.max(0,1-Math.abs(u-.32)*3.2);
 const walk=['crawl','branch','climbUp','climbDown','retreat'].includes(id);
 let lift=2*s,lean=2*k,tilt=.025*s,jaw=0,arm=0,high=0,tail=.14*s,roll=0,kick=0,tuck=0;
 if(walk){lift=4*sin(2*a)+(id==='branch'?-7:0);lean=6*s;tilt=.07*k}
 else if(id==='sulk'){lift=-18+3*s;tilt=.38+.08*k;tail=-.23+.14*s}
 else if(id==='perch'){lift=-9+3*s;tail=.29+.19*k;tilt=.12*s}
 else if(id==='stun'){lean=9*s;tilt=.3*k;lift=-9+4*sin(2*a);jaw=.45}
 else if(id==='taunt'||id==='lick'){lift=19*wave;tilt=-.28*wave;tail=.42*sin(2*a);jaw=.8*wave}
 else if(['down','rise','defeat'].includes(id)){
  const q=id==='down'?1:id==='rise'?(1-u)**1.5:Math.min(1,u*1.45);
  roll=Math.PI*q;lift=-9*q+2*s;tilt=.36*q+.07*s;lean=-13*q+3*k;tail=-.29*q+.09*s;tuck=q;jaw=.38*q;
 }else if(id==='fall'){roll=Math.PI*u;lift=-9*u;arm=30*wave;tuck=wave}
 else if(id==='hit'){lean=-31*wave;lift=8*sin(a);tilt=-.46*wave;arm=-16*wave;jaw=wave}
 else if(['leap','drop','pounce','dive','slam','jumpKick'].includes(id)){
  lift=wave*(id==='drop'?-6:14)-18*prep;lean=21*strike;tilt=.46*strike-.21*prep;arm=42*wave;high=23*wave;tail=.5*s;tuck=wave;jaw=strike;
  if(id==='jumpKick')kick=wave;
 }else if(!m.loop){
  const twice=['double','ambush','ambushDown','finisher'].includes(id);
  const hit=twice?Math.max(0,1-Math.abs(u-.36)*6,1-Math.abs(u-.68)*6):strike;
  const cast=['cast','summon','tornado','ripple','guard','burst'].includes(id);
  lift=(cast?26*wave:19*prep-8*hit)+3*s;lean=-19*prep+24*hit+3*s;tilt=.23*hit-.34*prep;tail=.37*s;
  jaw=id==='lash'||id==='beam'?Math.min(1,wave*1.7):hit;
  arm=hit*53-prep*18;high=prep*61+hit*32;
  if(cast){arm=wave*(id==='guard'?-13:28);high=wave*(id==='summon'?140:95)+14*s;tilt=-.36*wave}
  if(id==='lash'){arm=10*hit;high=0;lean=24*hit;lift=-10*prep;tilt=-.16*wave}
  if(id==='kick'){kick=hit;arm=-19*wave;high=20*wave}
  if(id==='uppercut'){high=133*strike;lift=34*strike;tilt=-.5*strike}
  if(id==='spin'||id==='wheel'){roll=TAU*u;arm=24*wave;tuck=wave}
  if(id==='quake'){high=125*prep;lift=24*prep-21*hit;arm=31*hit}
  if(id==='volley'||id==='thrust'){high=68*wave;arm=58*strike;tilt=-.08*wave}
  if(id==='charge'||id==='pull'){arm=(id==='pull'?-1:1)*40*s;high=65*wave;lift=11*s}
  if(id==='boomerang'){arm=48*sin(a-.3)*wave;high=98*wave;tilt=.2*s}
  if(id==='fade'||id==='appear'){lift=-16*wave;tail=.42*s;high=10*wave;arm=-15*wave}
  if(id==='slash'){high=102*prep+27*strike;arm=57*strike;tilt=.39*strike}
  if(id==='beam'){lift=26*prep;tilt=-.27*prep;lean=-18*strike;arm=6*wave}
  if(id==='burst'){high=90*wave;arm=51*sin(a);lift=26*strike}
  if(id==='tornado'){high=117*wave;tilt=-.4*wave;arm=41*sin(a)}
  if(id==='wheel'){roll=-TAU*u}
  if(id==='ambushDown'){tilt+=.4*wave;lift+=15*wave}
 }
 return {id,i,u,a,s,k,walk,lift,lean,tilt,jaw,arm,high,tail,roll,kick,tuck};
}
// Body-local units follow the 500-wide portrait, with the snout at left.
// Mirror once into the game convention. Each limb has a separate joint chain.
const rows=['normal','happy','sad','fearful','angry','psychotic','fire','ice','storm','magnetic','earth'];
let atlas;
if(typeof Image!=='undefined'){
 atlas=new Image();atlas.src='assets/chromashade/rig.webp';
}
function draw(c,id,i,mood='normal',element='',layer='full'){
 const p=pose(id,i),{a,s,k,walk,arm,high,roll,kick,tuck,jaw}=p;
 const key=element||mood,row=320*rows.indexOf(key),full=layer==='full',body=full||layer==='body',effects=!!element&&(full||layer==='overlay');
 const scale=.735,L=p.lean*.81,U=p.lift*1.13;
 const pivotY=217,rest=250,tx=rest-L,ty=pivotY+U;
 const part=(x,y,w,h,X,Y,W,H)=>c.drawImage(atlas,x,row+y,w,h,X,Y,W,H);
 const rot=(x,y,angle)=>{c.translate(x,y);c.rotate(angle);c.translate(-x,-y)};
 const local=(x,y)=>[(tx-x)*scale,(y-ty)*scale];
 const cap=(x,min,max)=>Math.min(max,Math.max(min,x));
 const path=(d,col,line,w=1)=>{const shape=new Path2D(d);c.fillStyle=col;c.fill(shape);if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(shape)}};
 const glow=(x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
 const energy=(x,y,count,span)=>{
  if(!effects)return;
  c.save();c.translate(x,y);
  for(let j=0;j<count;j++){
   const dx=span*(j/(count-1)-.5),v=sin(a*2+j*2.147),h=9+v*5+(j%3)*4;
   c.save();c.translate(dx,3*sin(j));
   if(element==='fire'){
    glow(0,-4,17,'#ff740080');
    path('M-6 3 Q-8 -3 0 -6 Q'+(6+v*4)+' -10 '+(7+7*v)+' '+(-h-4)+' C12 -8 4 -6 5 0Z','#ff6010cc');
    path('M-4 2 Q-3 -4 '+(6+v*3)+' '+(-h*.75)+' L1 1Z','#ffed91');
   }else if(element==='ice'){
    path('M-8 5 L0 -6 14 '+(-h)+' 7 1Z','#599cd9','#c8ffff',1.25);
    path('M-5 3 L14 '+(-h)+' 2 -2Z','#eefeff');
   }else if(element==='storm'||element==='magnetic'){
    c.strokeStyle=element==='storm'?'#e4ff63':'#e077ff';c.lineWidth=1.1;c.beginPath();c.moveTo(-10,5*v);c.lineTo(0,-7*v);c.lineTo(1,1);c.lineTo(12,-5+8*v);c.stroke();
   }
   c.restore();
  }
  c.restore();
 };
 const attackHand=['swipe','double','slash','finisher','ambush','ambushDown','thrust','uppercut','volley','beam','tornado','quake','guard','summon','burst','cast','boomerang','pull','charge'].includes(id);
 const windup=Math.max(0,1-Math.abs(p.u-.28)*4);
 const rearUp=(['uppercut','cast','summon','guard','quake','burst','tornado'].includes(id)?Math.sin(Math.PI*p.u)*.22:attackHand?.084*windup:id==='hit'?.14*Math.sin(Math.PI*p.u):0);
 const tailAngle=cap(p.tail*.45+.035*k+(id==='sulk'?.2:0),-.23,.27);
 const headAngle=cap(-p.tilt*.76+(id==='lash'?.12*jaw:0),-.37,.42);
 const neck=key==='happy'?[4,8]:key==='psychotic'?[1,1]:key==='sad'?[1,-4]:[0,0];
 const mouth=({happy:[65,87],angry:[70,166],sad:[88,184],fearful:[104,154],psychotic:[79,131]})[key]||[85,156];
 const point=(x,y,cx,cy,q)=>{
  const X=cx+(x-cx)*cos(q)-(y-cy)*sin(q),Y=cy+(x-cx)*sin(q)+(y-cy)*cos(q);
  return cx===127?local(350+(X-350)*cos(rearUp)-(Y-140)*sin(rearUp),140+(X-350)*sin(rearUp)+(Y-140)*cos(rearUp)):local(X,Y);
 };
 c.save();
 if(roll){c.translate(0,-73-89*Math.abs(sin(roll))+5*(1-cos(roll)));c.rotate(roll);c.translate(0,73)}
 if(id==='climbUp'||id==='climbDown'){c.translate(0,-120);c.rotate(id==='climbUp'?-Math.PI/2:Math.PI/2);c.translate(0,60)}
 c.scale(-scale,scale);c.translate(-tx,-ty);
 if(full||layer==='tail'){
  c.save();rot(356,142,tailAngle);part(204,30,257,244,339.375,18.75,160.625,152.5);c.restore();
 }
 function segment(which,x,y,X,Y,r,wide){
  const d=Math.hypot(X-x,Y-y);
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));
  const box=[[1024,0,200,88],[1024,94,184,90],[1240,0,224,100],[1240,110,210,73]][which];
  if(which===1){c.translate(d,0);c.scale(-1,1)}
  if(body)part(...box,-r,-wide/2,d+2*r,wide);
  if(effects&&element==='earth'&&(which===0||which===2||which===1))part(1238,195,132,66,-r,-wide*.76,d+r*2,wide*.93);
  if(which===1)energy(d*.48,-wide*.36,5,d*.9);
  c.restore();
 }
 function leg(front,near){
  const stride=walk?(id==='retreat'?-1:1)*a+((front===near)?0:Math.PI):0;
  const step=walk?sin(stride)*34:0,raise=walk?Math.max(0,cos(stride))*23:0;
  const reach=front?(near?1:id==='double'||id.startsWith('ambush')?.82:.32):0;
  const base=near?177:148;
  const ox=front?350+(base-350)*cos(rearUp)+4*sin(rearUp):(near?350:368),oy=front?140+(base-350)*sin(rearUp)-4*cos(rearUp):140;
  const side=front?1:-1;
  let x=(front?(near?176:59):(near?359:448))-L*.56+step-arm*reach;
  let y=(near?201:188)+U-raise-high*reach*.9;
  if(!front&&near){x-=kick*198;y-=kick*85}
  if(tuck>0){x+=tuck*(front?-22:22);y-=tuck*(near?24:33)}
  if(id==='pounce'||id==='dive'||id==='slam'){x-=front?25*jaw:0;y+=front?15*jaw:0}
  if(id==='double'&&!near){x-=33*Math.max(0,-s);y-=33*Math.max(0,-s)}
  if(front&&near&&attackHand){
   x-=Math.max(0,arm)*1.28;
   if(id==='uppercut')x-=22*jaw;
   if(['guard','summon','cast','tornado'].includes(id))x-=36*Math.sin(p.u*Math.PI);
  }
  x=cap(x,32-L,475-L);y=Math.min(y,ty-10);
  const dx=x-ox,dy=y-oy,len=Math.max(1,Math.hypot(dx,dy));
  const bend=near?side:-side;
  const height=cap(Math.sqrt(Math.max(0,(front?56:48)**2-len**2*.25)),6,front?42:35);
  const ex=ox+dx*.42+bend*dy/len*height,ey=oy+dy*.42-bend*dx/len*height;
  c.save();
  if(!near)c.filter='brightness(0.68)';
  segment(front?0:2,ox,oy,ex,ey,front?14:16,front?33:39);
  segment(front?1:3,ex,ey,x,y,9,front?28:24);
  c.translate(x,y);c.rotate(-.07-(raise>0?.36:0)+cap((high*reach)*.004,0,.5)-kick*.26);
  if(body)part(1024,194,178,95,-50,-12,58,27);
  if(effects&&element==='earth')part(1238,195,132,66,-30,-22,43,24);
  if(effects&&element==='fire')energy(-16,-9,4,32);
  c.restore();
 }
 leg(false,false);leg(true,false);
 c.save();rot(350,140,rearUp);
 if(body)part(465,4,550,170,113,90,264,85);
 if(effects&&element==='earth'){
  part(1382,218,207,82,240,86,131,52);part(1382,218,207,82,150,79,102,41);
 }
 energy(244,108,19,207);
 if(body){
  c.save();rot(149,111,.045*sin(a*2)+.04*s+.002*U);part(465,185,412,115,139,67-5*s,181,53);c.restore();
 }
 c.restore();leg(false,true);if(!attackHand)leg(true,true);
 c.save();rot(350,140,rearUp);
 if(full||layer==='head'){
  c.save();rot(127,133,headAngle);c.translate(...neck);
  part(0,0,196,320,30,0,122.5,200);
  if(jaw>.12&&!['sad','psychotic','happy','angry','fearful'].includes(key)){
   c.save();c.translate(87,155);c.rotate(-.54);c.beginPath();c.ellipse(12,1,16,4.6*jaw,0,0,TAU);c.fillStyle='#46101e';c.fill();
   c.beginPath();c.ellipse(10,2,11,2*jaw,0,0,TAU);c.fillStyle='#a12a38';c.fill();c.restore();
  }
  if(id==='lick'){c.beginPath();c.moveTo(mouth[0],mouth[1]);c.quadraticCurveTo(mouth[0]-25*jaw,mouth[1]-10*jaw,mouth[0]-8*jaw,mouth[1]-27*jaw);c.lineWidth=5;c.strokeStyle='#ff7188';c.stroke()}
  if(['normal','fire','magnetic','storm','ice','earth'].includes(key))glow(105+1.2*s,135,5+1.3*k,'#ffff96cd');
  c.restore();
 }
 c.restore();if(attackHand)leg(true,true);
 if(effects){
  if(element==='fire')energy(110,74,4,22);
  c.save();rot(356,142,tailAngle);
  if(element==='fire'||element==='storm'||element==='magnetic'){
   c.lineWidth=2;c.strokeStyle=element==='fire'?'#ffca4b':element==='storm'?'#c9ff53':'#f198ff';
   for(let j=0;j<3;j++){c.beginPath();c.arc(426,90,53+j*3,a+j*2,a+j*2+1.6);c.stroke()}
  }
  c.restore();
 }
 c.restore();
 return {tip:point(424,88,356,142,tailAngle),mouth:point(mouth[0]+neck[0],mouth[1]+neck[1],127,133,headAngle)};
}
return {moves,palettes,elements,pose,draw,load:image=>atlas=image,ready:()=>!!atlas?.width};
})();
