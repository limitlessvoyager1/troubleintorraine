/* Sunmirror Lake — three connected, living freshwater screens.
 * Simulation uses the existing 60Hz UnderwaterPool and original Reina atlases.
 * Wildlife is deliberately ambient (no hitboxes/HP/attacks); it steers away
 * from Reina rather than becoming target practice. All scenery layers are
 * independent of player state, and never advance in paint().
 */
(function(root){
'use strict';
const {UnderwaterPool,UNDERWATER}=typeof module!=='undefined'?require('./reina-underwater.js'):root;
const {makePiranha,updatePiranha,piranhaHit,loadPiranhaArt,paintPiranha}=typeof module!=='undefined'?require('./crimson-piranha.js'):root;
const {makeLionfish,updateLionfish,lionfishHit,tickLionfishPoison,loadLionfishArt,paintLionfish}=typeof module!=='undefined'?require('./lionfish.js'):root;
const W=1120,H=630,STEP=940,SPAN=STEP*2+W,OVERLAP=W-STEP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f;
const smooth=f=>{f=clamp(f,0,1);return f*f*(3-2*f);};
const rand=n=>{const v=Math.sin(n*78.233+11.731)*43758.5453;return v-Math.floor(v);};
const SCREENS=['Sunlit Shallows','Underwater Meadow','Sunken Ruins'];
// Keep the school west of the ruins so the lionfish can be read on its own.
const PIRANHA_TERRITORY={xMax:1950,playerMax:2075};
const LIONFISH_TERRITORY={xMin:2240,playerMin:2150};
const SPECIES=Object.freeze({
 minnow:{length:28,speed:1.2,cycle:42,depth:'school'},perch:{length:69,speed:.88,cycle:59,depth:'school'},
 carp:{length:98,speed:.54,cycle:84,depth:'swim'},pike:{length:145,speed:.77,cycle:70,depth:'swim'},
 turtle:{length:108,speed:.44,cycle:92,depth:'turtle'},eel:{length:156,speed:.62,cycle:75,depth:'bottom'},
 crayfish:{length:64,speed:.29,cycle:55,depth:'crawl'},snail:{length:35,speed:.085,cycle:100,depth:'crawl'},
 dragonfly:{length:34,speed:.65,cycle:15,depth:'air'}
});
const art={plates:[],wildlife:{},plants:[],ready:false};
function surfaceAt(x){return lerp(230,14,smooth((x-940)/180));}
function floorAt(x){
 // Sand/rock silhouettes are intentionally play-space guides, not exact
 // raster alpha. Room one slopes into the meadow; roots/rocks frame the route.
 return lerp(534,596,smooth((x-130)/550))+8*Math.sin(x*.008)+4*Math.sin(x*.019);
}
function screenAt(x){return clamp(Math.floor((x-OVERLAP/2)/STEP),0,2);}
function cameraFor(x){return clamp(x-460,0,SPAN-W);}
function loadImage(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Lake asset: '+src));i.src=src;});}
async function loadSunmirrorArt(){
 const lionfish=loadLionfishArt();
 if(art.ready){await Promise.all([loadPiranhaArt(),lionfish]);return art;}
 try{
  const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json();};
  const base='assets/sunmirror-lake/',m=await get(base+'manifest.json');
  const plates=await Promise.all(m.screens.map(async (s,index)=>{
   const src=await loadImage(base+s.file);
   // Fade only the first 180 px of later tiles; this preserves most of
   // each approved composition while eliminating a vertical cut on scroll.
   if(index===0||typeof document==='undefined')return src;
   const b=document.createElement('canvas');b.width=W;b.height=H;const c=b.getContext('2d');c.drawImage(src,0,0,W,H);
   c.globalCompositeOperation='destination-in';const a=c.createLinearGradient(0,0,OVERLAP,0);a.addColorStop(0,'#0000');a.addColorStop(1,'#000');c.fillStyle=a;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';return b;
  }));
  const wildlife=await Promise.all(Object.keys(SPECIES).map(async name=>{
   const dir='assets/lake-'+name+'/',d=await get(dir+'manifest.json'),move=d.moves[Object.keys(d.moves)[0]];
   return [name,{manifest:d,move,image:await loadImage(dir+move.file)}];
  }));
  const plants=await Promise.all(m.plants.map(async p=>({...p,image:await loadImage(base+p.file)})));
  await Promise.all([loadPiranhaArt(),lionfish]);
  art.plates=plates;art.wildlife=Object.fromEntries(wildlife);art.plants=plants;art.ready=true;
 }catch(e){console.warn('Sunmirror Lake art was not loaded',e.message);}
 return art;
}
function createWildlife(){
 const list=[];let id=0;
 function add(kind,x,y,room,depth=1,school=null){
  const n=++id,k=SPECIES[kind]; const face=rand(n+7)>.42?1:-1;
  list.push({id:n,kind,room,x,y,homeX:x,homeY:y,depth,school,face,vx:face*k.speed*.6,vy:0,clock:rand(n+139)*k.cycle,seed:rand(n+22)*Math.PI*2,scale:.83+rand(n+45)*.34,turn:1,flee:0});
 }
 // Separate depth bands, staggered animation phases, and group steering.
 for(let room=0;room<3;room++){
  const origin=room*STEP,top=room?70:288;
  for(let school=0;school<2;school++){
   const x=origin+350+school*410,y=top+31+school*105,count=school===0?11:8,spacing=school===0?34:62;
   for(let j=0;j<count;j++)add(school===0?'minnow':'perch',x+(j%5-2)*spacing+rand(j+room*14)*12,y+Math.floor(j/5)*(school===0?20:40)+rand(j*3+room)*12,room,school===0?.60:.86,room*2+school);
  }
  add('turtle',origin+440,top+125,room,.95);
  if(room!==2){add('carp',origin+645,top+180,room,1);add('carp',origin+900,top+110,room,.78);}
  if(room===2){add('pike',origin+625,top+85,room,.94);add('eel',origin+860,478,room,.9);add('pike',origin+265,top+220,room,.74);}
  add('crayfish',origin+400,floorAt(origin+400),room,1);
  add('crayfish',origin+825,floorAt(origin+825),room,.84);
  add('snail',origin+290,floorAt(origin+290),room,.93);
  add('snail',origin+925,floorAt(origin+925),room,.81);
 }
 add('dragonfly',365,166,0,1);add('dragonfly',615,193,0,.8);
 return list;
}
function updateWildlife(list,t,hero){
 const groups=new Map();
 for(const f of list)if(f.school!==null){
  let q=groups.get(f.school);if(!q)groups.set(f.school,q={x:0,y:0,vx:0,vy:0,n:0});q.x+=f.x;q.y+=f.y;q.vx+=f.vx;q.vy+=f.vy;q.n++;
 }
 for(const f of list){
  const s=SPECIES[f.kind],base=f.room*STEP,air=s.depth==='air',ground=s.depth==='crawl',bottom=s.depth==='bottom';
  const left=base+(f.room===0?220:65),right=air?680:Math.min(SPAN-65,base+W-65),dist=Math.hypot(f.x-hero.x,f.y-hero.y);
  const flee=hero.wet&&!air&&!ground&&dist<185;f.flee=flee?Math.min(1,f.flee+.16):Math.max(0,f.flee-.021);
  let tx=f.homeX+Math.sin(t*.004+f.seed)*140,ty=f.homeY+Math.sin(t*.012+f.seed)*24;
  if(f.school!==null){
   const g=groups.get(f.school),cx=g.x/g.n,cy=g.y/g.n;
   const dir=Math.cos(t*.006+f.school*.9)>=0?1:-1;
   tx=cx+dir*105+(f.homeX-cx)*.3;ty=cy+(f.homeY-cy)*.35+Math.sin(t*.012+f.seed)*18;
   // Separation avoids fish stacking into a single frozen silhouette.
   for(const other of list)if(other!==f&&other.school===f.school){
    const sx=f.x-other.x,sy=f.y-other.y,space=f.kind==='perch'?58:30,r=Math.hypot(sx,sy*1.75);
    if(r>0&&r<space){tx+=sx/r*(space-r)*1.7;ty+=sy/r*(space-r)*2.3;}
   }
  }else if(s.depth==='turtle'){
   const phase=(Math.sin(t*.0032+f.seed)+1)/2;ty=lerp(surfaceAt(f.x)+45,floorAt(f.x)-100,phase);
   tx=f.homeX+Math.sin(t*.004+f.seed)*210;
  }else if(bottom){ty=floorAt(f.x)-58+Math.sin(t*.009+f.seed)*28;tx=f.homeX+Math.sin(t*.005+f.seed)*180;}
  else if(ground){tx=f.homeX+Math.sin(t*.003+f.seed)*126;ty=floorAt(f.x);}
  else if(air){ty=surfaceAt(f.x)-55+Math.sin(t*.04+f.seed)*23;tx=f.homeX+Math.sin(t*.009+f.seed)*135;}
  if(flee){let dx=f.x-hero.x,dy=f.y-hero.y,r=Math.hypot(dx,dy)||1;tx=f.x+dx/r*240;ty=f.y+dy/r*175;}
  tx=clamp(tx,left+12,right-12);
  const top=air?90:surfaceAt(f.x)+32,low=air?surfaceAt(f.x)-16:floorAt(f.x)-(ground?0:29);
  ty=clamp(ty,top,Math.max(top,low));
  const dx=tx-f.x,dy=ground?0:ty-f.y,r=Math.hypot(dx,dy)||1,speed=s.speed*(1+f.flee*2.6);
  const gain=ground?.04:.045;
  f.vx=lerp(f.vx,dx/r*speed*Math.min(1,r/28),gain);f.vy=lerp(f.vy,dy/r*speed*Math.min(1,r/28),gain);
  f.x=clamp(f.x+f.vx,left,right);f.y=ground?floorAt(f.x):clamp(f.y+f.vy,top,Math.max(top,low));
  if(Math.abs(f.vx)>.09&&Math.sign(f.vx)!==f.face){f.face=Math.sign(f.vx);f.turn=.18;}
  f.turn=Math.min(1,f.turn+.105);
  f.clock+=(1+f.flee*1.8)*(ground?.55+Math.min(.45,Math.abs(f.vx)/s.speed):1);
 }
}
function wildlifeFrame(f,move){return Math.floor((f.clock%SPECIES[f.kind].cycle)/SPECIES[f.kind].cycle*move.frames)%move.frames;}
function paintAnimal(c,f){
 const a=art.wildlife[f.kind];if(!a)return;
 const d=a.manifest,m=a.move,[cw,ch]=d.cell,pivot=[d.centerX,d.grounded===false?d.centerY:d.baseline];
 const frame=wildlifeFrame(f,m),sc=SPECIES[f.kind].length*f.depth*f.scale/(d.drawLength||cw*.76);
 c.save();c.translate(f.x,f.y);c.globalAlpha=f.depth<.78?.62:.94;c.scale(f.face*f.turn,1);
 if(SPECIES[f.kind].depth!=='crawl'&&SPECIES[f.kind].depth!=='air')c.rotate(clamp(f.vy*.15*f.face,-.30,.30));
 c.drawImage(a.image,frame%m.cols*cw,Math.floor(frame/m.cols)*ch,cw,ch,-pivot[0]*sc,-pivot[1]*sc,cw*sc,ch*sc);c.restore();
}
function createPlants(){
 const list=[];let id=0;
 for(let room=0;room<3;room++){
  const origin=room*STEP;
  for(let i=0;i<15;i++){
   const x=origin+115+i*63+rand(++id)*35,kind=[0,1,2,3,7][Math.floor(rand(id+9)*5)];
   const h=50+rand(id+3)*75,front=i%5===0;
   list.push({x,y:floorAt(x)+10,height:h*(front?1.3:1),kind,front,seed:rand(id+77)*6.28,floating:false});
  }
 }
 // Shallows reeds, anchored stems and free-floating pads on the surface.
 for(const [x,k,h] of [[206,4,200],[380,5,145],[840,4,210],[980,4,190],[720,6,21],[818,6,25],[900,6,18]]){
  list.push({x,y:k===6?surfaceAt(x)+4:floorAt(x)+5,height:h,kind:k,front:k===6,seed:x*.02,floating:k===6});
 }
 return list;
}
function plantBend(p,t,u){if(u===0)return 0;return Math.sin(t*.022+p.seed+u*1.6)*u*u*p.height*.13+Math.sin(t*.011+p.x*.008)*u*u*p.height*.065;}
function paintPlant(c,p,t){
 const a=art.plants[p.kind];if(!a)return;const im=a.image,iw=im.width,ih=im.height,wide=p.height*iw/ih;
 const drift=p.floating?Math.sin(t*.019+p.seed)*7:0,bob=p.floating?Math.sin(t*.042+p.seed)*2.5:0;
 // Slice warp has fixed rooted base and increasing leaf displacement.
 const slices=Math.min(28,Math.ceil(p.height/3));
 c.save();c.globalAlpha=p.front?.98:.90;
 for(let i=slices-1;i>=0;i--){
  const u=1-i/slices,srcY=i*ih/slices,dy=p.y-p.height+i*p.height/slices+bob;
  c.drawImage(im,0,srcY,iw,Math.min(ih-srcY,ih/slices+1),p.x-wide/2+plantBend(p,t,u)+drift,dy,wide,p.height/slices+1);
 }
 c.restore();
}
class SunmirrorDive extends UnderwaterPool{
 constructor(game,{left=0,right=3000,far=false,checkpoint=0}={}){
  super(game,{x0:140,x1:SPAN-125,surface:230,floor:610});
  this.sharkSurface=surfaceAt;this.sharkFloor=floorAt;
  this.isSunmirror=true;this.landLeft=left;this.landRight=right;this.fromFar=far;this.checkpoint=clamp(Math.floor(checkpoint),0,2);
  this.x=far?SPAN-175:this.checkpoint?this.checkpoint*STEP+320:270;
  this.zone.surface=surfaceAt(this.x);this.y=this.zone.surface+94;this.face=far?-1:1;this.vx=far?-1:.75;
  // Idle AI keeps the developer tour peaceful.
  this.enemies=game.options.ai==='idle'?[]:[[1380,265],[1545,440],[1710,270],[1850,430]].map(([x,y],i)=>({...makePiranha(x,y,i),territory:PIRANHA_TERRITORY}));
  if(game.options.ai!=='idle')this.enemies.push({...makeLionfish(2470,360),territory:LIONFISH_TERRITORY});
  this.wall={x:Infinity,y:0,broken:true};this.treasure=true; // no test-only wall/chest
  this.wildlife=createWildlife();this.plants=createPlants();this.cameraX=cameraFor(this.x);
  this.exitShore=null;this.exitStart=null;this.scene=screenAt(this.x);
  this.enter();game.log?.('Entered Sunmirror Lake · '+SCREENS[this.scene]);
  // Explicit playtest URLs stage one attack in the live level for visual review.
  const review=typeof location!=='undefined'&&this.checkpoint===2
   ?new URLSearchParams(location.search).get('lionfish-review'):null;
  const lion=this.enemies.find(e=>e.kind==='lionfish');
  if(lion&&['jet','suction','bite'].includes(review)){
   this.lionfishReview=review;
   this.g.options.heroHP=false;
   this.enemies=[lion];
   this.x=lion.x-(review==='bite'?140:290);
   this.y=lion.y+13;
   this.vx=this.vy=0;this.transition=null;this.cameraX=cameraFor(this.x);
   lion.cooldown=38;
   if(review==='suction')lion.lastAttack='jet';
  }
 }
 updateEnemies(){
  tickLionfishPoison(this);
  for(const e of this.enemies){
   if(e.kind==='lionfish')updateLionfish(e,this,surfaceAt,floorAt);
   else updatePiranha(e,this,surfaceAt,floorAt,this.enemies);
  }
 }
 hit(e,damage,kind){super.hit(e,damage,kind);if(e.kind==='lionfish')lionfishHit(e,this.frame);else piranhaHit(e,this.frame);}
 get shore(){return this.x<350?'left':this.x>SPAN-270?'right':null;}
 onDefeat(){this.g.reset(this.g.options.start==='lake-dive'?'lake-dive':'lake');}
 exit(){
  const shore=this.shore;if(!shore){this.y=Math.max(this.y,surfaceAt(this.x)+UNDERWATER.bodyHalf-2);return;}
  if(this.exitShore)return;this.exitShore=shore;this.exitStart=this.frame;
  super.exit();this.vx=this.vy=0;
 }
 action(kind,pressed){if(!this.exitShore)super.action(kind,pressed);}
 finishExit(){
  const g=this.g,p=g.p,far=this.exitShore==='right';
  if(far){g.lake.swum=true;g.lake.crossed=true;}
  p.x=far?this.landRight+42:this.landLeft;p.y=0;p.vy=0;p.floorY=0;p.recoil=0;p.speed=0;p.move=null;p.face=far?1:-1;
  g.underwaterTest=null;g.log?.(far?'Sunmirror Lake crossed underwater':'Returned to Sunny Glade shore');
 }
 tick(){
  if(this.exitShore){
   this.frame++;this.fx=this.fx.filter(f=>++f.t<30);
   updateWildlife(this.wildlife,this.frame,this);
   if(this.frame-this.exitStart>=UNDERWATER.transitionFrames)this.finishExit();
   return;
  }
  this.zone.surface=surfaceAt(this.x);this.zone.floor=floorAt(this.x);
  if(this.lionfishReview&&this.frame>=420){this.g.reset('lake-dive');return;}
  const oldScene=this.scene;super.tick();
  if(this.g.underwaterTest!==this)return;
  if(this.wet){this.y=clamp(this.y,surfaceAt(this.x)+UNDERWATER.bodyHalf-4,floorAt(this.x)-43);}
  this.cameraX=cameraFor(this.x);this.scene=screenAt(this.x);
  if(this.scene!==oldScene)this.g.log?.('Sunmirror Lake · '+SCREENS[this.scene]);
  // Keep land game state in the lake room instead of leaking local swim coordinates.
  this.g.p.x=lerp(this.landLeft,this.landRight,clamp((this.x-this.zone.x0)/(this.zone.x1-this.zone.x0),0,1));this.g.p.y=0;
  updateWildlife(this.wildlife,this.frame,this);
 }
 paintLakeBackground(c){
  const t=this.frame,cam=this.cameraX;
  c.save();c.translate(-cam,0);
  if(art.plates.length===3){
   for(let i=0;i<3;i++)if(i*STEP+W>=cam&&i*STEP<=cam+W)c.drawImage(art.plates[i],i*STEP,0,W,H);
  }else{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#38a7b9');g.addColorStop(1,'#0a4560');c.fillStyle=g;c.fillRect(cam,0,W,H);}
  this.paintLight(c);
  for(const p of this.plants)if(!p.front&&Math.abs(p.x-cam-W/2)<W/2+160)paintPlant(c,p,t);
  for(const f of this.wildlife)if(f.depth<.93&&Math.abs(f.x-cam-W/2)<W/2+170)paintAnimal(c,f);
  for(const e of this.enemies)if(Math.abs(e.x-cam-W/2)<W/2+170)(e.kind==='lionfish'?paintLionfish:paintPiranha)(c,e,t);
  this.paintParticles(c,false);
  c.restore();
 }
 paintLight(c){
  const t=this.frame,cam=this.cameraX,light=.72+.24*Math.sin(t*.0065)+.09*Math.sin(t*.017);
  // Thin shifting, refracted columns of light over the existing illustration.
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.5;
  for(let i=0;i<18;i++){
   const base=i*177+65,top=surfaceAt(base),x=base+Math.sin(t*.007+i*1.71)*27,angled=x+Math.sin(t*.005+i*.43)*120-72;
   if(x<cam-250||x>cam+W+250)continue;
   const width=17+rand(i+8)*37,end=floorAt(base)-14;
   const grad=c.createLinearGradient(x,top,angled,end);
   grad.addColorStop(0,'#e4fff36b');grad.addColorStop(.44,'#b6f8e82c');grad.addColorStop(1,'#b2fff000');
   c.globalAlpha=light*.22;c.fillStyle=grad;c.beginPath();c.moveTo(x-width*.35,top);c.lineTo(x+width*.35,top);c.lineTo(angled+width,end);c.lineTo(angled-width,end);c.closePath();c.fill();
  }
  // Moving caustic network projected onto the floor, rippling independently
  // of the painted texture. A second dimmer stroke gives a soft light rim.
  for(let lane=0;lane<5;lane++){
   c.lineWidth=1.55-lane*.14;c.strokeStyle='rgba(216,255,195,'+(light*(.20-lane*.023))+')';
   for(let i=Math.floor(cam/57)-1;i<Math.ceil((cam+W)/57)+1;i++){
    const x=i*57+Math.sin(t*.028+i*.81+lane)*8,base=floorAt(x)-15-lane*15;
    c.beginPath();c.moveTo(x-35,base-4);c.quadraticCurveTo(x-11,base-18+Math.sin(t*.032+i)*10,x+5,base);
    c.quadraticCurveTo(x+26,base+12,x+45,base-9+Math.sin(t*.02+lane)*9);c.stroke();
   }
  }
  c.restore();
  // Rippling highlights along the physical surface in all three screens.
  c.save();c.strokeStyle='rgba(209,255,249,.48)';c.lineWidth=1.65;
  for(let lane=0;lane<3;lane++){
   for(const [left,right,y0] of [[0,940,230],[1120,SPAN,14]]){const lo=Math.max(left,cam-7),hi=Math.min(right,cam+W+7);if(hi<=lo)continue;c.beginPath();for(let x=lo;x<=hi;x+=7){const y=y0+lane*5+Math.sin(x*.031+t*.061+lane)*2.5+Math.sin(x*.01-t*.04)*1.5;if(x===lo)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();}
  }
  c.restore();
 }
 paintParticles(c,front){
  const t=this.frame,cam=this.cameraX;
  c.save();
  for(let i=0;i<(front?60:94);i++){
   const seed=i+(front?800:400),home=rand(seed)*SPAN,x=home+Math.sin(t*.007+seed)*22;
   if(x<cam-15||x>cam+W+15)continue;
   const top=surfaceAt(x),depth=floorAt(x)-top;const y=top+((rand(seed+3)*depth-t*(.11+rand(seed+2)*.28))%depth+depth)%depth;
   const r=(front?1.2:.65)+rand(seed+4)*(front?2.4:1.3);
   c.beginPath();if(i%4===0){c.strokeStyle='rgba(211,255,253,.46)';c.lineWidth=.8;c.arc(x+Math.sin(t*.032+seed)*3,y,r,0,Math.PI*2);c.stroke();}
   else{c.fillStyle='rgba(223,250,225,'+(front?.18:.12)+')';c.arc(x,y,r*.55,0,Math.PI*2);c.fill();}
  }
  c.restore();
 }
 paintLakeForeground(c){
  const t=this.frame,cam=this.cameraX;
  for(const f of this.wildlife)if(f.depth>=.93&&Math.abs(f.x-cam-W/2)<W/2+170)paintAnimal(c,f);
  for(const p of this.plants)if(p.front&&Math.abs(p.x-cam-W/2)<W/2+150)paintPlant(c,p,t);
  this.paintParticles(c,true);
 }
 paintLakeHUD(c){
  c.save();c.fillStyle='rgba(9,46,48,.74)';c.fillRect(22,16,280,60);c.fillStyle='#e9fff1';c.font='bold 19px system-ui';c.fillText(SCREENS[this.scene],35,39);c.font='13px system-ui';
  c.fillText('HP '+Math.ceil(this.g.p.hp)+'  ·  Special '+Math.floor(this.energy)+'  ·  '+(this.wet?'Gem paused':'Surfacing'),35,59);
  if(this.lionfishPoison){c.fillStyle='#c9fa85';c.fillText('POISONED · '+Math.ceil((this.lionfishPoison.until-this.frame)/60)+'s',325,42);}
  if(this.lionfishReview){c.fillStyle='#e9fff1';c.fillText('Attack review · '+{jet:'Water jet',suction:'Suction',bite:'Bite'}[this.lionfishReview],35,92);}
  const progress=clamp((this.x-140)/(SPAN-195),0,1);c.fillStyle='#c4eee24a';c.fillRect(35,68,252,3);c.fillStyle='#e0f8bd';c.fillRect(35,68,progress*252,3);
  c.fillStyle='rgba(9,46,48,.65)';c.fillRect(12,598,690,25);c.font='13px system-ui';c.fillStyle='#e8ffe9';c.fillText((this.shore?'Up + Space / Circle to surface  ·  ':'')+'Arrows / D-pad swim  ·  tap / hold Space or Circle to stroke / surge',22,616);
  c.restore();
 }
}
const api={SunmirrorDive,loadSunmirrorArt,createWildlife,updateWildlife,createPlants,plantBend,wildlifeFrame,surfaceAt,floorAt,cameraFor,screenAt,SUNMIRROR_SCREENS:SCREENS,SUNMIRROR_SPAN:SPAN,SUNMIRROR_SPECIES:SPECIES,SUNMIRROR_ART:art};
if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
