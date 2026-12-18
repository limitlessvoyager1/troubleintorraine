const KESTREL={hp:68,height:146,radius:52,cruise:5.4,lunge:17,exit:15,gustSpeed:12.6,
 fireFrames:108,earthFrames:132,range:495};
const KESTREL_ART=Object.fromEntries(['up','down','talons','hover'].map(pose=>[pose,{src:'./kestrel-'+pose+'.webp'}]));

function makeKestrel(g,x){
 return {...freshActor(x,KESTREL.hp,-1),kind:'dwarf',y:136,hasAxe:false,elementRules:true,
  weaknesses:['fire','earth'],resistances:['storm','wind','lightning'],
  kestrel:{ready:g.frame+48,cooldown:{},gusts:[],burnUntil:0,weightUntil:0,lane:1,phase:'cruise'}};
}
// Treetops Kestrel: the canopy version of the Duskrise Kestrel. Same moves for now, its own
// name and a leaf-green tint until it gets drawings of its own (see tools/enemy-roster.json).
function makeTreetopsKestrel(g,x){
 const t=makeKestrel(g,x);t.kestrel.variant='treetops';return t;
}
const kestrelName=t=>t.kestrel?.variant==='treetops'?'Treetops Kestrel':'Duskrise Kestrel';
const kestrelHidden=t=>Boolean(t.kestrel?.phase==='offscreen');
function kestrelHurt(g,t,element,damage){
 if(!t.kestrel||!damage||!t.hp)return;
 const a=t.kestrel,f=g.frame;
 if(element==='fire'||element==='earth'){
  a.move=null;a.phase='cruise';a.ready=f+29;t.vy=t.recoil=0;
  if(element==='fire'){
   a.burnUntil=f+KESTREL.fireFrames;
   a.lane=Math.sign(t.x-g.p.x)||1;
  }else{
   a.weightUntil=f+KESTREL.earthFrames;
   a.weightX=t.x;
  }
 }
}
function kestrelFloor(g,t){return g.kestrelFloor?.(t.x,t.y)??g.ruins?.kestrelPlatformFloor?.(t.x,t.y)??0;}
function kestrelMoveToward(t,x,y,speed){
 const dx=x-t.x,dy=y-t.y,d=Math.hypot(dx,dy);
 if(d<=speed){t.x=x;t.y=y;return true;}
 t.x+=dx/d*speed;t.y+=dy/d*speed;
 if(Math.abs(dx)>3)t.face=Math.sign(dx);
 return false;
}
function kestrelHit(g,t,damage,force,dir,move){
 if(g.p.hp>0&&g.p.down<=g.frame)g.applyDamage('hero',damage,force,dir,move,0,'normal',0,t);
}
function kestrelTarget(g){
 const p=g.p;
 return {x:clamp(p.x+(p.speed??0)*.15,W+25,2*W-25),y:p.y+62};
}
function kestrelStart(g,t,id){
 const a=t.kestrel,p=g.p,f=g.frame,aim=kestrelTarget(g);
 const m=a.move={id,at:f,aim,phase:'tell',spent:false};
 a.phase='tell';t.face=Math.sign(p.x-t.x)||t.face;
 a.cooldown[id]=f+({gust:165,talons:110,reentry:350})[id];
 if(id==='gust'){
  m.shots=Math.abs(p.x-t.x)>290?3:Math.abs(p.x-t.x)>180?2:1;
  g.sound?.('jacketWindup');
 }else if(id==='reentry'){
  const edges=['left','right','top','lowLeft','lowRight'];
  if(g.kestrelLowerEntry)edges.push('bottom');
  const choices=edges.filter(edge=>edge!==a.lastEdge);
  m.edge=choices[Math.floor(Math.random()*choices.length)];
  a.lastEdge=m.edge;
  if(m.edge==='bottom')m.entryX=g.kestrelLowerEntry(p);
  m.depart=t.x<W*1.5?W-154:2*W+154;
  m.phase=a.phase='depart';
  m.y=t.y+55;
 }
 return m;
}
function kestrelPlan(g,t){
 const p=g.p,a=t.kestrel,f=g.frame,dx=Math.abs(p.x-t.x),dy=Math.abs(p.y+62-(t.y+28));
 const available=id=>(a.cooldown[id]??0)<=f;
 if(available('reentry')&&(a.completed>=2||p.y>t.y+105))return 'reentry';
 if(dx<212&&dy<245&&available('talons'))return 'talons';
 if(dx<=KESTREL.range&&available('gust'))return 'gust';
 if(dx<390&&available('talons'))return 'talons';
 return null;
}
function kestrelFireGust(g,t){
 const a=t.kestrel,aim=kestrelTarget(g),x=t.x+t.face*40,y=t.y+82;
 const dx=aim.x-x,dy=aim.y-y,d=Math.hypot(dx,dy)||1;
 a.gusts.push({x,y,vx:dx/d*KESTREL.gustSpeed,vy:dy/d*KESTREL.gustSpeed,life:53});
 a.flapAt=g.frame;g.sound?.('ringoSwing');
}
function kestrelProjectiles(g,t){
 const p=g.p;
 t.kestrel.gusts=t.kestrel.gusts.filter(q=>{
  const x=q.x,y=q.y;q.x+=q.vx;q.y+=q.vy;
  if(--q.life<=0||q.x<W-20||q.x>2*W+20||q.y<kestrelFloor(g,t)-14)return false;
  if(g.earthBarrier?.(x,q.x,q.y))return false;
  if(segmentBoxEntry(x,y,q.vx,q.vy,p.x-31,p.x+31,p.y+9,p.y+124)!==null){
   kestrelHit(g,t,7,190,Math.sign(q.vx)||t.face,'Kestrel · Wind Gust');
   return false;
  }
  return true;
 });
}
function kestrelDive(g,t,m){
 const p=g.p,oldX=t.x,oldY=t.y+26;
 const arrived=kestrelMoveToward(t,m.aim.x,m.aim.y-26,KESTREL.lunge);
 if(!m.spent&&segmentBoxEntry(oldX,oldY,t.x-oldX,t.y+26-oldY,p.x-45,p.x+45,p.y+6,p.y+120)!==null){
  m.spent=true;kestrelHit(g,t,12,380,Math.sign(t.x-oldX)||t.face,'Kestrel · Talon Swipe');
 }
 return arrived;
}
function finishKestrel(g,t,m){
 const a=t.kestrel;
 a.move=null;a.phase='cruise';a.lane=-(Math.sign(t.x-g.p.x)||a.lane);
 a.completed=m.id==='reentry'?0:(a.completed??0)+1;
 a.ready=g.frame+25;
}
function tickKestrelMove(g,t,m){
 const a=t.kestrel,f=g.frame,age=f-m.at;
 if(m.id==='gust'){
  const first=19,interval=17;
  if(age>=first&&(age-first)%interval===0&&(age-first)/interval<m.shots)kestrelFireGust(g,t);
  a.phase=age<first?'tell':'volley';
  if(age>=first+interval*(m.shots-1)+21)finishKestrel(g,t,m);
  return;
 }
 if(m.id==='reentry'){
  if(m.phase==='depart'){
   if(kestrelMoveToward(t,m.depart,m.y,KESTREL.exit)){a.phase=m.phase='offscreen';m.at=f;}
   return;
  }
  if(m.phase==='offscreen'){
   if(age<34)return;
   m.aim=kestrelTarget(g);
   const side=m.edge==='left'||m.edge==='lowLeft'?-1:1;
   t.x=m.edge==='top'?clamp(m.aim.x+(Math.random()-.5)*255,W+70,2*W-70):
    m.edge==='bottom'?m.entryX:side<0?W-152:2*W+152;
   const floor=Math.max(kestrelFloor(g,t),kestrelFloor(g,g.p));
   t.y=m.edge==='top'?650:m.edge==='bottom'?-375:m.edge.startsWith('low')?
    floor+24:Math.max(floor+86,m.aim.y+(Math.random()-.45)*230);
   m.phase=a.phase='reentry';m.at=f;
   g.sound?.('jacketWindup');
   return;
  }
 }else if(m.phase==='tell'){
  if(age<15)return;
  m.aim=kestrelTarget(g);m.phase=a.phase='dive';
 }
 if(m.phase==='recover'){
  kestrelMoveToward(t,m.recoverX,m.recoverY,8);
  if(age>=18)finishKestrel(g,t,m);
  return;
 }
 if(kestrelDive(g,t,m)){
  m.phase=a.phase='recover';m.at=f;
  m.recoverX=clamp(t.x+t.face*135,W+72,2*W-72);
  m.recoverY=Math.max(kestrelFloor(g,t)+120,t.y+94);
 }
}
function updateKestrel(g,t){
 if(g.room!==1)return;
 const a=t.kestrel,p=g.p,f=g.frame;
 kestrelProjectiles(g,t);
 if(!t.hp){
  a.move=null;a.phase='defeat';
  const floor=kestrelFloor(g,t);
  t.vy=(t.vy??0)-.59;t.y=Math.max(floor,t.y+t.vy);
  return;
 }
 if(a.weightUntil>f){
  a.phase='weighted';t.x=a.weightX;
  const target=kestrelFloor(g,t)+30+Math.sin(f*.24)*4;
  t.y+=clamp(target-t.y,-6,4);t.face=Math.sign(p.x-t.x)||t.face;
  return;
 }
 if(a.burnUntil>f){
  a.phase='burning';
  const edge=a.lane>0?2*W-76:W+76;
  if(Math.abs(t.x-edge)<20)a.lane*=-1;
  kestrelMoveToward(t,edge,Math.max(kestrelFloor(g,t)+125,p.y+137+Math.sin(f*.19)*38),8.2);
  return;
 }
 if(a.move){tickKestrelMove(g,t,a.move);return;}
 a.phase='cruise';
 if(g.options.ai==='idle'||!p.hp||p.down>f)return;
 if(f>=a.ready){
  const id=kestrelPlan(g,t);
  if(id){kestrelStart(g,t,id);return;}
 }
 const targetX=clamp(p.x+a.lane*(230+Math.sin(f*.043)*83),W+68,2*W-68);
 const targetY=Math.max(kestrelFloor(g,t)+55,p.y+115+Math.sin(f*.07)*62);
 if(Math.abs(targetX-t.x)<12)a.lane*=-1;
 kestrelMoveToward(t,targetX,targetY,KESTREL.cruise);
 t.face=Math.sign(p.x-t.x)||t.face;
}
function paintKestrel(c,g,t,offset,scale=1){
 const a=t.kestrel,f=g.frame,burning=a.burnUntil>f;
 for(const q of a.gusts){
  const x=q.x-offset,y=FLOOR-q.y;
  c.save();c.translate(x,y);c.rotate(Math.atan2(-q.vy,q.vx));
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(-55+i*5,(i-1)*9);c.quadraticCurveTo(-18,-(i+1)*6,13,-(i-1)*3);
   c.strokeStyle=i===1?'#f0fafddd':'#9fdbe9a0';c.lineWidth=i===1?3:1.5;c.stroke();
  }
  c.restore();
 }
 if(kestrelHidden(t)){
  const m=a.move;
  if(m&&f-m.at>=21){
   const left=m.edge==='left'||m.edge==='lowLeft',top=m.edge==='top',bottom=m.edge==='bottom';
   const x=top?clamp(g.p.x-offset,85,W-85):bottom?m.entryX-offset:left?27:W-27;
   const y=top?79:bottom?H-37:m.edge.startsWith('low')?FLOOR-35:clamp(FLOOR-g.p.y-135,109,FLOOR-71);
   const dx=top||bottom?0:left?1:-1,dy=top?1:bottom?-1:0;
   stroke(c,x-dx*11-dy*7,y-dy*11+dx*7,x+dx*5,y+dy*5,'#d1f1fb',2.2);
   stroke(c,x-dx*11+dy*7,y-dy*11-dx*7,x+dx*5,y+dy*5,'#d1f1fb',2.2);
  }
  return;
 }
 if(!t.hp&&f-(t.defeatAt??f)>50)return;
 const beat=burning?3:a.phase==='weighted'?9:7;
 const dive=['dive','reentry'].includes(a.phase);
 const sinceGust=f-(a.flapAt??-Infinity),gustAge=a.move?.id==='gust'?f-a.move.at:-1;
 const preparing=gustAge>=13&&gustAge<19+(a.move?.shots-1)*17&&((gustAge-13)%17)<6;
 const pose=dive?'talons':sinceGust<6?'down':preparing?'up':a.phase==='weighted'&&!burning?'hover':
  Math.floor(f/beat)%2?'up':'down';
 const image=art.kestrel?.[pose]?.image;
 if(!image)return;
 const width=({up:196,down:197,talons:206,hover:194}[pose])*scale,height=width*image.height/image.width;
 const x=t.x-offset,y=FLOOR-t.y;
 c.save();c.translate(x,y);c.scale(t.face>0?-1:1,1);
 if(!t.hp){c.rotate(.45);c.globalAlpha=clamp(1-(f-(t.defeatAt??f))/50,0,1);}
 const tint=a.variant==='treetops'?'hue-rotate(58deg) saturate(1.15)':'';
 c.filter=t.flash>f&&f%3?(tint+' brightness(1.25)').trim():tint||'none';
 c.drawImage(image,-width*.48,-height,width,height);c.restore();
 if(burning){
  for(let i=0;i<8;i++){
   const u=((f+i*7)%20)/20,px=x+t.face*(-34+i*7)-t.face*u*36,py=y-height*.53-u*29;
   ellipse(c,px,py,2+4*(1-u),3+5*(1-u),i%3?'rgba(255,141,45,'+((1-u)*.72)+')':'rgba(88,55,49,'+((1-u)*.48)+')');
  }
 }
 if(a.phase==='weighted'){
  for(let i=0;i<5;i++)ellipse(c,x+(i-2)*13,y-10+((f+i*5)%12),3,2,'#aa9279b0');
 }
}
