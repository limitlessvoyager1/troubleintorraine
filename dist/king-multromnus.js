// King Multromnus • 60 Hz. World coordinates in the seven 1920 x 1080 chambers.
(function(root){
'use strict';
const {UnderwaterPool}=root;
const W=1920,H=1080,zoom=.78,VW=1120/zoom,VH=630/zoom,TAU=2*Math.PI;
const {sin,cos,hypot}=Math,cap=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const rooms=[
 {id:'gate',name:'Beak Gate',hint:'Clear the passage. Avoid the green acid.',y:565,fish:[[968,540]],acid:[[1270,719,185,95]],arm:[1190,238,272],exit:556},
 {id:'siphon',name:'Siphon Chamber',hint:'Use the rising current to reach the upper vent.',y:632,fish:[[655,555],[1460,333]],acid:[[477,820,225,115],[1450,600,215,106]],exit:300},
 {id:'wreck',name:'Wreck Garden',hint:'Swim through the breach in the hull.',y:545,fish:[[776,565,'lion']],acid:[[649,797,215,105],[1538,792,218,116]],exit:570},
 {id:'ink',name:'Ink Sac',hint:'Dive below the ink. Follow the jellyfish.',y:505,fish:[[617,625],[1435,703]],acid:[[1000,895,216,111]],arm:[850,285,307],exit:674},
 {id:'spiral',name:'Spiral Labyrinth',hint:'Pass above or below the pearl shelf.',y:525,fish:[[715,508,'lion']],acid:[[992,833,150,96],[1464,199,131,89]],exit:438},
 {id:'heart',name:'Heart Vault',hint:'Clear the guard, then strike the glowing heart.',y:548,fish:[[739,512]],acid:[[870,821,235,102],[1338,744,136,82]],arm:[1120,138,347],exit:465},
 {id:'escape',name:'The Escape',hint:'Swim LEFT. Use strokes to outrun the collapse!',y:522,fish:[[1360,548]],acid:[[1257,782,207,135],[610,310,148,108]],arm:[1130,190,340],exit:516}
];
const art={},dir='assets/king-multromnus/';
// Offline review builds have no manifest server. Keep the same sheets and frame ranges.
const offline={"king-multromnus":{"creature":"king-multromnus","cell":[680,470],"centerX":340,"centerY":235,"pivot":"center","grounded":false,"idleHeight":280,"moves":{"defeat":{"file":"defeat.png","cols":6,"frames":24,"loop":false}}},"crimson-piranha":{"creature":"crimson-piranha","cell":[384,320],"centerX":192,"centerY":160,"pivot":"center","grounded":false,"drawLength":300,"moves":{"swim":{"file":"swim.png","frames":12,"cols":6,"loop":true},"snap":{"file":"snap.png","frames":12,"cols":6,"loop":false,"tell":[0,3],"active":[4,7],"recover":[8,11],"hit":7},"multi-bite":{"file":"multi-bite.png","frames":12,"cols":6,"loop":false,"tell":[0,1],"active":[2,7],"recover":[8,11],"hit":[3,5,7]},"hurt":{"file":"hurt.png","frames":12,"cols":6,"loop":false},"defeat":{"file":"defeat.png","frames":12,"cols":6,"loop":false}}},"lionfish":{"creature":"lionfish","cell":[512,440],"centerX":256,"centerY":220,"pivot":"center","grounded":false,"drawLength":384,"motionCheck":true,"moves":{"swim":{"file":"swim.png","frames":12,"cols":6,"loop":true},"jet":{"file":"jet.png","frames":12,"cols":6,"tell":[0,3],"active":[4,7],"recover":[8,11],"launch":4},"suction":{"file":"suction.png","frames":16,"cols":6,"tell":[0,3],"active":[4,11],"recover":[12,15],"loopSection":[4,11]},"bite":{"file":"bite.png","frames":12,"cols":6,"tell":[0,4],"active":[5,8],"recover":[9,11],"hit":7},"hurt":{"file":"hurt.png","frames":12,"cols":6},"defeat":{"file":"defeat.png","frames":12,"cols":6}}}};
async function offlineFish(id,bank){
 const manifest=offline[id];
 const images=await Promise.all(Object.entries(manifest.moves).map(([k,v])=>new Promise((ok,fail)=>{
  const im=new Image();im.onload=()=>ok([k,im]);im.onerror=()=>fail(Error(v.file));
  im.src='assets/'+id+'/'+v.file;
 })));
 Object.assign(bank,{manifest,images:Object.fromEntries(images),ready:true});
}
async function loadMultromnusArt(){
 const load=key=>new Promise((ok,fail)=>{
  const im=new Image();im.onload=()=>{art[key]=im;ok();};im.onerror=()=>fail(Error('King Multromnus '+key));
  im.src=dir+(key==='defeat'?art.manifest.moves.defeat.file:key+'.webp');
 });
 const local=typeof location!=='undefined'&&location.protocol==='file:';
 art.manifest=local?offline['king-multromnus']:await fetch(dir+'manifest.json').then(r=>r.json());
 await Promise.all([...rooms.map(r=>load(r.id)),load('abyss'),load('features'),load('defeat'),
  local?offlineFish('crimson-piranha',root.PIRANHA_ART):root.loadPiranhaArt(),
  local?offlineFish('lionfish',root.LIONFISH_ART):root.loadLionfishArt()]);
}
const heart={x:1474,y:405,r:168,hp:110};
const filmFrames=546;
class KingMultromnus extends UnderwaterPool{
 constructor(g,index=0){
  super(g,{x0:0,x1:W,surface:-240,floor:H});
  this.isMultromnus=true;
  this.checkpoint=cap(Math.trunc(Number(index)||0),0,rooms.length-1);
  g.options.multromnusArea=this.checkpoint;
  this.room=rooms[this.checkpoint];this.escape=this.checkpoint===6;
  this.wall.broken=this.treasure=this.wet=true;
  this.x=this.escape?W-155:146;this.y=this.room.y;
  this.swimFacing=this.face=this.escape?-1:1;
  this.resetSwimPosture();
  this.enemies=g.options.ai==='idle'?[]:this.room.fish.map(([x,y,k],i)=>k==='lion'?root.makeLionfish(x,y):root.makePiranha(x,y,i));
  this.core=this.checkpoint===5?heart.hp:0;
  this.nextBurn=0;this.burst=-999;this.note='';this.noteUntil=0;
  this.ending=0;this.cleared=false;this.leaving=0;this.broken=0;
  this.track(true);g.log?.('King Multromnus • '+this.room.name);
 }
 get locked(){return this.enemies.some(e=>e.hp>0);}
 get collapse(){return W+225-Math.max(0,this.frame-96)*2.40;}
 get exposed(){return !this.locked&&this.core>0;}
 track(snap=false){
  const ax=cap(this.x-VW*(this.escape ? .63 : .34),0,W-VW);
  const ay=cap(this.y-VH*.54,0,H-VH);
  this.cameraX=snap?ax:this.cameraX+(ax-this.cameraX)*.085;
  this.cameraY=snap?ay:this.cameraY+(ay-this.cameraY)*.063;
  this.g.p.x=this.x;this.g.p.y=0;
 }
 action(k,down){
  if(this.cleared&&down&&k==='jump'){this.g.options.multromnusArea=0;this.g.reset('multromnus');return;}
  if(!this.ending&&!this.leaving&&!this.broken)super.action(k,down);
 }
 onDefeat(){this.g.reset('multromnus');}
 updateEnemies(){
  root.tickLionfishPoison(this);
  const top=()=>142,bottom=()=>H-142;
  for(const e of this.enemies){
   if(e.kind==='lionfish')root.updateLionfish(e,this,top,bottom);
   else root.updatePiranha(e,this,top,bottom,this.enemies);
  }
 }
 hit(e,damage,kind){
  super.hit(e,damage,kind);
  if(e.kind==='lionfish')root.lionfishHit(e,this.frame);else root.piranhaHit(e,this.frame);
  if(!e.hp&&!this.locked){this.g.sound?.('ruinsGrip');this.openAt=this.frame;}
 }
 harmCore(damage){
  if(!this.exposed)return;
  this.core=Math.max(0,this.core-damage);this.burst=this.frame;
  this.g.sound?.('guardThud');
  if(!this.core){this.broken=Math.max(1,this.frame);this.impactFrame=this.frame;this.shots=[];}
 }
 // Reuse the sea's large-target hooks, including swept arrow contact.
 strikeBloom(kind,damage,reach,face,y,half,hit){
  if(!this.exposed||hit?.has(heart))return;
  const dx=heart.x-this.x,dy=heart.y-y;
  if(face&&face*dx<0)return;
  if(hypot(Math.max(0,Math.abs(dx)-reach),Math.max(0,Math.abs(dy)-half))>heart.r)return;
  if(!Number.isFinite(half)&&hypot(dx,dy)>heart.r+reach)return;
  hit?.add(heart);this.harmCore(damage);
 }
 bloomArrows(q,start,dir,travel,blocked,candidates){
  if(!this.exposed||q.hit.has(heart))return;
  let dy=heart.y-q.y;if(Math.abs(dy)>heart.r)return;
  let reach=Math.sqrt(heart.r**2-dy**2),dx=(heart.x-start)*dir;
  const contact=Math.max(0,dx-reach);
  if(dx+reach>=0&&contact<=travel)candidates.push({e:heart,contact,impact:damage=>this.harmCore(damage)});
 }
 warn(s,n=70){this.note=s;this.noteUntil=this.frame+n;}
 get arm(){
  if(!this.room.arm)return null;
  const [x,y,h]=this.room.arm,t=this.frame%210;
  const push=cap((t-100)/25)*cap((180-t)/42);
  return {x,y,reach:h+210*push,t,dx:68*sin(this.frame*.036),active:t>=112&&t<157};
 }
 get pulse(){return ((this.frame-(this.openAt||0))%170-39)*6;}
 // Surfaces follow the playable gaps in the painted chambers.
 walls(prev){
  let lo=164,hi=913;
  const gate=(x,width,top,bottom)=>{
   const k=cap((width-Math.abs(this.x-x))/92);
   lo=Math.max(lo,164+(top-164)*k);hi=Math.min(hi,913+(bottom-913)*k);
  };
  switch(this.checkpoint){
   case 0:gate(588,261,465,644);gate(1530,512,404,668);break;
   case 1:
    if(this.x>640&&this.x<1580&&Math.abs(this.y-(1150-.68*this.x))<190){
     const power=.68+.35*sin(this.frame*.042);this.x+=power;this.y-=power*1.6;
    }
    gate(1720,435,174,475);break;
   case 2:gate(1170,339,486,704);break;
   case 3:gate(966,469,549,845);break;
   case 4:{
    const d=(this.x-1135)/262;
    if(Math.abs(d)<1){
     const h=128*Math.sqrt(1-d*d);
     if(prev<529)hi=529-h;else lo=529+h;
    }
    break;
   }
   case 5:this.x=Math.min(this.x,heart.x-heart.r-35);break;
   case 6:gate(792,218,493,608);break;
  }
  if(this.y>hi||this.y<lo)this.vy=0;
  this.y=cap(this.y,lo,hi);this.x=cap(this.x,92,W-89);
 }
 hazards(){
  const f=this.frame;
  for(const [x,y,w,h] of this.room.acid){
   if(((this.x-x)/w)**2+((this.y-y)/h)**2<1&&f>=this.nextBurn){
    this.nextBurn=f+42;
    if(this.takeHit({x,y},8,{unavoidable:true,recoil:false})){
     this.warn('Digestive acid   −8 HP');this.fx.push({x:this.x,y:this.y,t:0,type:'player-hit'});
    }
   }
  }
  const a=this.arm;
  if(a?.active&&f>=this.hurtUntil&&f-(this.armAt??-90)>60){
   const k=cap((this.y-a.y)/a.reach);
   if(hypot(this.x-a.x-a.dx*k-45*sin(k*TAU),this.y-a.y-k*a.reach)<48){
    if(this.takeHit(a,12)){this.warn('Tentacle strike');this.armAt=f;}
   }
  }
  if(this.exposed&&this.pulse>0&&Math.abs(hypot(this.x-heart.x,this.y-heart.y)-this.pulse)<11&&f>=this.hurtUntil){
   if(this.takeHit(heart,7))this.warn('Dodge the pulse');
  }
  if(this.escape){
   this.x-=.64;
   if(this.x>this.collapse&&this.takeHit({x:this.x+10,y:this.y},this.g.p.max,{unavoidable:true}))this.warn('Caught in the collapse');
  }
 }
 tick(){
  if(this.ending){
   this.ending=Math.min(filmFrames,this.ending+1);
   this.cleared=this.ending===filmFrames;return;
  }
  if(this.leaving){
   this.frame++;
   if(this.frame-this.leaving>=26){
    const next=new KingMultromnus(this.g,this.checkpoint+1);
    this.g.underwaterTest=next;
    healReina(this.g.p,15);
    next.energy=Math.min(100,this.energy+30);
   }
   return;
  }
  if(this.broken){
   this.frame++;if(this.frame-this.broken>=90)this.leaving=this.frame;return;
  }
  const prev=this.y;
  super.tick();
  if(this.g.underwaterTest!==this||this.ko||this.broken)return;
  this.walls(prev);this.hazards();this.track();
  if(this.ko)return;
  if(this.escape){
   if(this.x<=146){this.ending=1;this.g.sound?.('ruinsGrip');}
  }else if(this.checkpoint<5&&this.x>=W-149){
   if(this.locked)this.warn('Defeat the remaining predators',32);
   else if(Math.abs(this.y-this.room.exit)>145)this.warn(this.y>this.room.exit?'Swim higher':'Swim lower',24);
   else this.leaving=this.frame;
  }
 }
 paintLakeBackground(c){
  c.scale(zoom,zoom);c.translate(0,-this.cameraY);c.save();c.translate(-this.cameraX,0);
  chamber(c,this);c.restore();
 }
 paintLakeForeground(c){foreground(c,this);}
 paintLakeHUD(c){hud(c,this);}
 paintEnding(c){ending(c,this);}
}

function ellipse(c,x,y,w,h,color,line=0){
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);
 if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke();}else{c.fillStyle=color;c.fill();}
}
function haze(c,x,y,r,color){
 const gradient=c.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2);
}
function text(c,s,x,y,size,color='#f4faf4',align='center',font='sans-serif'){
 c.font='bold '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);
}
function particles(c,t,w,h,count,rate=1){
 for(let i=1;i<=count;i++){
  const px=(i*149.53+sin(t*.012+i*45)*27+w)%w,py=h-(i*41.73+t*(.31+(i%10)*.14)*rate)%h;
  const r=1+i%4;
  if(i%3)ellipse(c,px,py,r*.5,r*.5,'#b4fbff88');
  else{ellipse(c,px,py,r,r,'#b0ffff68',1);ellipse(c,px-r*.22,py-r*.62,1,1,'#ffffffbd');}
 }
}
function acid(c,t,[x,y,w,h]){
 const pulse=1+sin(t*.04+x)*.024;
 const im=art.features;
 c.drawImage(im,0,im.height/2,im.width,im.height/2,x-w*pulse*1.08,y-h*1.42,w*pulse*2.16,h*2.69);
 for(let j=0;j<35;j++){
  const f=(t*.008+j*.371)%1,px=x+.86*w*sin(j*88+f*.31),py=y+h*(.52-1.98*f);
  const r=(3+j%10)*sin(f*Math.PI);
  ellipse(c,px,py,r,r,'#ddff766a');ellipse(c,px,py,r,r,'#eaff9396',1.6);
 }

}
function tentacle(c,a){
 const {x,y,reach,dx,t}=a;
 if(t>64&&t<112){
  ellipse(c,x+dx,y+reach+80,37,37,'#ffb974bb',2);
  text(c,'!',x+dx,y+reach+82,31,'#ffc88f');
 }
 const pts=[[x-70,-18,136],[x-54,y*.29,108],[x-15,y*.74,77]];
 for(let i=0;i<=48;i++){
  const k=i/48;pts.push([x+k*dx+45*sin(k*TAU),y+k*reach,54*(1-k)**.8+3]);
 }
 c.beginPath();
 for(const [px,py,r] of pts)c.lineTo(px-r,py);
 for(const [px,py,r] of pts.slice().reverse())c.lineTo(px+r,py);
 c.closePath();const g=c.createLinearGradient(x,y,x+dx,y+reach);
 g.addColorStop(0,'#32162e');g.addColorStop(.52,'#763665');g.addColorStop(1,a.active?'#ff966a':'#b37589');
 c.fillStyle=g;c.fill();c.strokeStyle='#ce99ae';c.lineWidth=2;c.stroke();
 for(let j=0;j<9;j++){
  c.beginPath();c.strokeStyle=j%3?'#edd7fc46':'#41152b89';c.lineWidth=1+(j%3);
  for(const [px,py,r]of pts)c.lineTo(px-r*(.26+.079*j)+sin(py*.025+j)*r*.04,py);
  c.stroke();
 }
 for(let i=3;i<50;i+=3){
  let [px,py,r]=pts[i];px+=r*.3;
  ellipse(c,px,py,r*.42,r*.24,'#dba0bc');
  ellipse(c,px,py,r*.31,r*.18,'#3c5174');
  ellipse(c,px,py-2,r*.2,r*.09,'#7bced7');
 }
}
function chamber(c,a){
 const f=a.frame,i=a.checkpoint;
 c.drawImage(art[a.room.id],0,0,W,H);
 // The heart is baked into the chamber. Feather the kick into the surrounding
 // tendons while leaving the room, pulse and damage radius fixed.
 if(i===5&&f>=a.burst&&f-a.burst<18){
  const t=(f-a.burst)/18,kick=22*(1-t)**2*sin(3*Math.PI*t);
  for(let j=1;j<=8;j++){
   c.save();c.beginPath();c.arc(heart.x,heart.y,heart.r+88-10*j,0,Math.PI*2);c.clip();
   c.drawImage(art.heart,kick*j/8,-kick*j/24,W,H);c.restore();
  }
 }
 particles(c,f,W,H,125);
 if(i===1){
  for(let j=0;j<65;j++){
   const k=(f*.007+j*.087)%1;
   const x=720+930*k+125*sin(j*49+k*5),y=768-660*k;
   ellipse(c,x,y,j%5+1,j%5+1,'#dbfffab0',1.7);
  }
 }
 if(i===3){
  for(let j=0;j<12;j++)haze(c,775+54*j+60*cos(f*.017+j),350+sin(f*.032+j*.7)*70,174,'#140b29cf');
 }
 if(i===4){
  const im=art.features;
  c.drawImage(im,0,0,im.width,im.height/2,845,344,580,370);
 }
 if(i===5){
  const {x,y}=heart,beat=sin(f*.09);
  haze(c,x,y,308+24*beat,a.exposed?'#ff8c1e81':'#9a395274');
  if(a.exposed&&a.pulse>0){
   ellipse(c,x,y,a.pulse,a.pulse,'#ff662a50',18);ellipse(c,x,y,a.pulse,a.pulse,'#ffe2a5c9',3);
  }
  if(f-a.burst<18)haze(c,x,y,285,'#ffffe3eb');
  if(a.broken){
   const r=(f-a.broken)*18;ellipse(c,x,y,r,r,'#ffcf9095',25);
   haze(c,x,y,500+r,'#ff9440ca');
  }
 }
 if(a.arm)tentacle(c,a.arm);
 for(const pool of a.room.acid)acid(c,f,pool);
 for(const e of a.enemies){
  (e.kind==='lionfish'?root.paintLionfish:root.paintPiranha)(c,e,f);
  if(e.hp>0){
   const x=e.x-39,y=e.y-(e.kind==='lionfish'?101:70);
   c.fillStyle='#100e22dd';c.fillRect(x-2,y-2,82,10);c.fillStyle='#ff9478';c.fillRect(x,y,78*e.hp/e.maxHp,6);
  }
 }
 if(i!==5&&!a.locked&&!a.escape){
  const x=W-102+sin(f*.06)*7,y=a.room.exit;
  haze(c,x,y,94,'#51ffccaa');
  for(let j=0;j<2;j++){
   c.beginPath();c.moveTo(x+j*21-21,y-20);c.lineTo(x+j*21,y);c.lineTo(x+j*21-21,y+20);
   c.lineWidth=5;c.strokeStyle='#dcfff9';c.stroke();
  }
 }
}
function foreground(c,a){
 const f=a.frame;
 particles(c,f,W,H,51,1.6);
 if(a.escape){
  let x=a.collapse;
  const fog=c.createLinearGradient(x-75,0,x+430,0);
  fog.addColorStop(0,'#ffcc8000');fog.addColorStop(.13,'#ffd89486');fog.addColorStop(.25,'#c33327c2');fog.addColorStop(1,'#200d21');
  c.fillStyle=fog;c.fillRect(x-75,0,W+1000,H);
  for(let i=0;i<45;i++){
   const dx=(f*(1+i%5)+i*113)%730;
   c.save();c.translate(Math.max(x,1540)-dx,((i*211.4+f*.9)%H));c.rotate(i+f*.013*(i%3-1));
   c.fillStyle=['#f8d49ca9','#deb8bba9','#411924b5'][i%3];
   c.beginPath();c.moveTo(-21,1);c.lineTo(7,-7);c.lineTo(25,4);c.closePath();c.fill();c.restore();
  }
 }
}
function wash(c,color,opacity){
 c.save();c.globalAlpha=cap(opacity);c.fillStyle=color;c.fillRect(0,0,1120,630);c.restore();
}
function hud(c,a){
 const p=a.g.p,t=a.frame;
 c.save();
 const shade=c.createLinearGradient(0,0,0,110);
 shade.addColorStop(0,'#020917f5');shade.addColorStop(1,'#04102a00');c.fillStyle=shade;c.fillRect(0,0,1120,110);
 text(c,'REINA',35,29,16,'#eaffff','left');
 text(c,Math.ceil(p.hp)+' HP',253,29,14,'#d1f8ed','right');
 for(const [y,val,col]of [[44,p.hp/p.max,'#5ee9c7'],[57,a.energy/100,'#82c6ff']]){
  c.fillStyle='#0c1327';c.fillRect(34,y-1,220,9);c.fillStyle=col;c.fillRect(35,y,218*val,6);
 }
 text(c,'KING MULTROMNUS',560,24,14,'#ffc993');
 text(c,a.room.name,560,53,26,'#ffffff','center','serif');
 text(c,'CHAMBER   0'+(a.checkpoint+1)+'   /   07',1084,29,15,'#f1f3fb','right');
 for(let j=0;j<7;j++){c.fillStyle=j<=a.checkpoint?'#ffbd78':'#8d90a385';c.fillRect(909+j*26,46,21,5);}
 if(a.checkpoint===5){
  c.fillStyle='#140e22';c.fillRect(400,77,320,11);c.fillStyle='#ff864a';c.fillRect(402,79,316*a.core/heart.hp,7);
 }
 const n=a.enemies.filter(e=>e.hp>0).length;
 let msg=a.broken?'Heart ruptured  •  Reverse course!':a.noteUntil>t?a.note:t<180?a.room.hint:
 a.escape?'◀   Escape      '+(Math.max(0,(a.collapse-146)/144)).toFixed(1)+' s':
 n?'Defeat the swallowed predators   ·   '+n+' left':a.exposed?'Strike the heart   ·   Dodge the pulse':'Swim to the glowing exit   ›';
 c.font='bold 17px sans-serif';const w=c.measureText(msg).width+46;
 c.fillStyle='#031126db';c.fillRect(560-w/2,565,w,41);
 text(c,msg,560,586,17,a.escape||a.noteUntil>t?'#ffd690':'#f0ffff');
 if(t<22)wash(c,'#001122',1-t/22);
 if(a.leaving)wash(c,'#030c1a',(t-a.leaving)/26);
 c.restore();
}
function ending(c,a){
 c.save();
 const f=a.ending,u=cap((f-36)/416),depth=.35*u+.65*u*u;
 c.drawImage(art.abyss,0,0,1120,630);
 particles(c,f,1120,630,160,.6);
 const {cell:[w,h],moves:{defeat:d}}=art.manifest;
 const frame=u*(d.frames-1),k=Math.floor(frame),scale=1.72-depth*1.19;
 c.save();c.translate(550+sin(u*7)*42,244+depth*552);
 c.rotate(-.06+.26*u+.055*sin(9*u));c.scale(scale,scale);
 function draw(n,alpha){
  c.globalAlpha=cap(alpha);c.drawImage(art.defeat,n%d.cols*w,Math.floor(n/d.cols)*h,w,h,-w/2,-h/2,w,h);
 }
 draw(k,1-depth*.68);if(k+1<d.frames)draw(k+1,(frame-k)*(1-depth*.68));c.restore();
 for(let i=0;i<94;i++){
  const j=(f+i*7)%270;
  let y=255+depth*600-j*2.48;
  ellipse(c,518+sin(i*47)*200+sin(j*.045+i)*15,y,2+i%6,2+i%7,'#c1faff90',1.15);
 }
 wash(c,'#010916',.14+depth*.53);wash(c,'#d6ffff',1-f/28);
 c.fillStyle='#020911';c.fillRect(0,0,1120,32);c.fillRect(0,598,1120,32);
 if(f>395){
  c.globalAlpha=cap((f-395)/75);
  text(c,'MAGNUS SEA',560,253,17,'#83e4e5');
  text(c,'The fall of King Multromnus',560,303,39,'#ffe6c0','center','serif');
  text(c,'All seven chambers cleared',560,354,18);
  if(a.cleared)text(c,'Space / Circle   ·   Swim again',560,547,16,'#9ed8d9');
 }
 c.restore();
}
Object.assign(root,{KingMultromnus,loadMultromnusArt,MULTROMNUS_ROOMS:rooms});
})(globalThis);
