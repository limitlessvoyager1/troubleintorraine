const SNAKE_VARIANTS={
 spitter:{name:'Poison Spitter',hp:78,height:141,low:35,radius:38,body:82,speed:275,
  moves:{
   bite:{name:'Spitter Bite',tell:16,active:7,recover:29,reach:109,damage:7,force:96,cooldown:83},
   whip:{name:'Spitter Tail Whip',tell:24,active:9,recover:32,reach:148,damage:8,force:307,cooldown:132},
   spit:{name:'Poison Spit',tell:37,active:6,recover:32,reach:415,damage:6,cooldown:142}
  }},
 constrictor:{name:'Constrictor',hp:126,height:198,low:47,radius:55,body:116,speed:200,
  moves:{
   bite:{name:'Constrictor Bite',tell:22,active:8,recover:35,reach:148,damage:11,force:265,cooldown:94},
   slam:{name:'Body Slam',tell:38,active:10,recover:42,reach:201,damage:17,force:525,cooldown:160},
   grab:{name:'Constrict',tell:26,active:8,recover:58,reach:132,damage:4,cooldown:245}
  }}
};
const SNAKE_VARIANT_CELS={
 spitter:{slither:[189,36,.49],rear:[132,141,.61],tell:[135,139,.61],strike:[205,58,.71],skill:[137,148,.61],finish:[185,95,.54]},
 constrictor:{slither:[249,52,.53],rear:[185,198,.58],tell:[198,189,.58],strike:[249,82,.70],skill:[189,218,.55],finish:[188,148,.50]}
};
const SNAKE_VARIANT_ART=Object.fromEntries(Object.entries(SNAKE_VARIANT_CELS).map(([type,cels])=>
 [type,Object.fromEntries(Object.keys(cels).map(pose=>[pose,{src:'assets/'+type+'-'+pose+'.webp'}]))]));
// Poison Spitter atlas: the other snake variants retain their existing art.
const SPITTER_ART={manifest:null,images:null,ready:false};
let spitterLoad;
function loadSpitterArt(){
 if(typeof Image==='undefined')return Promise.resolve(SPITTER_ART);
 if(spitterLoad)return spitterLoad;
 const base='assets/spitter/';
 const image=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
 spitterLoad=(async()=>{
  try{
   const response=await fetch(base+'manifest.json');if(!response.ok)throw Error('manifest');
   const m=await response.json(),images=await Promise.all(Object.entries(m.moves).map(async ([k,v])=>[k,await image(v.file)]));
   Object.assign(SPITTER_ART,{manifest:m,images:Object.fromEntries(images),ready:true});
  }catch(err){console.warn('Spitter atlas unavailable; using legacy poses',err.message);spitterLoad=null;}
  return SPITTER_ART;
 })();return spitterLoad;
}
const SPITTER_RISE=12,SPITTER_DROP=12;
const spitterSpan=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
function spitterDrawing(e,f){
 const s=e.snake,a=s.attack,age=Math.max(0,f-s.at),cel=(name,index)=>({name,index});
 const seq=(name,duration)=>cel(name,spitterSpan([0,11],age,duration));
 if(!e.hp)return seq(s.defeatRaised?'defeat':'defeat-low',VENOM_SNAKE.death);
 if(s.freezeUntil>f)return seq('frozen',18);
 if(a){
  const m=SNAKE_VARIANTS.spitter.moves[a.id],v=SPITTER_ART.manifest?.moves[a.id]??{tell:[0,4],active:[5,7],recover:[8,11]};
  const t=f-a.start-a.tell;
  return cel(a.id,t<0?spitterSpan(v.tell,t+a.tell,a.tell):t<m.active?spitterSpan(v.active,t,m.active):spitterSpan(v.recover,t-m.active,m.recover));
 }
 if(s.state==='rear')return seq('rear',SPITTER_RISE);
 if(s.state==='drop')return seq('drop',SPITTER_DROP);
 if(s.state==='hurt')return seq(s.hurtRaised?'hurt':'hurt-low',VENOM_SNAKE.hurt);
 if(s.up)return cel('idle',Math.floor(f/4)%12);
 return cel('slither',Math.floor((s.spitterDistance??0)/10+f/10)%12);
}
function spitterMouth(e,drawing){
 const m=SPITTER_ART.manifest?.moves[drawing.name],local=m?.mouth?.[drawing.index]??[49,112];
 return {x:e.x+e.face*local[0],y:e.y+local[1]};
}
function paintSpitterAtlas(c,e,f,x,y){
 if(!SPITTER_ART.ready)return false;
 const d=spitterDrawing(e,f),m=SPITTER_ART.manifest,v=m.moves[d.name],im=SPITTER_ART.images[d.name];
 if(!v||!im)return false;
 const [w,h]=m.cell,scale=m.scale;
 c.save();c.translate(x,y);c.scale(e.face,1);
 c.drawImage(im,(d.index%v.cols)*w,Math.floor(d.index/v.cols)*h,w,h,-m.centerX*scale,-m.baseline*scale,w*scale,h*scale);
 c.restore();return true;
}
const snakeSpec=e=>SNAKE_VARIANTS[e.snake.variant]??VENOM_SNAKE;
function makeSnakeVariant(g,type,x,y=0){
 const e=makeVenomSnake(g,x,y),spec=SNAKE_VARIANTS[type];
 e.hp=e.max=spec.hp;
 e.kind=type;e.snake.variant=type;e.slideWeight=type==='constrictor'?'heavy':'light';
 return e;
}
function snakeCelMetrics(type,key){
 const item=SNAKE_VARIANT_CELS[type]?.[key];
 return item?{width:item[0],height:item[1],pivot:item[2]}:snakeCels[key];
}
function chooseSnakeVariantMove(g,e,gap){
 const s=e.snake,spec=snakeSpec(e),ready=id=>g.frame>=(s.ready[id]??0);
 if(s.variant==='spitter'){
  if(gap>=158&&gap<=spec.moves.spit.reach&&ready('spit'))return 'spit';
  if(gap<=spec.moves.whip.reach&&ready('whip')&&(s.last==='bite'||g.p.move||gap>spec.moves.bite.reach))return 'whip';
 }else{
  if(gap<=spec.moves.grab.reach&&g.currentGem()!=='ice'&&ready('grab')&&g.p.y-e.y<24&&
     (s.last==='bite'||g.p.move||g.input.guard))return 'grab';
  if(gap<=spec.moves.slam.reach&&ready('slam')&&(gap>spec.moves.bite.reach||g.p.y-e.y>30||s.last==='bite'))return 'slam';
 }
 return gap<=spec.moves.bite.reach&&ready('bite')?'bite':null;
}
function tickSnakeVariantDecision(g,e){
 const s=e.snake,p=g.p,f=g.frame,spec=snakeSpec(e);
 const dx=p.x-e.x,gap=Math.abs(dx),dir=Math.sign(dx)||e.face;
 const range=s.variant==='spitter'?410:202;
 if(s.up&&gap>range+18){snakeState(g,e,'drop');return;}
 if(!s.up){
  if(gap<=range&&Math.abs(p.y-e.y)<155){e.face=dir;snakeState(g,e,'rear');return;}
  e.face=dir;
  const moved=snakeTravel(g,e,dir*spec.speed*DT*(s.coldUntil>f?VENOM_SNAKE.iceSlow:1));
  if(moved&&f%5===0)g.ruins.snakeTraces.push({x:e.x,y:e.y,f,wet:snakeWet(g,e)});
  return;
 }
 e.face=dir;
 if(f>=s.decision&&Math.abs(p.y-e.y)<152){
  s.decision=f+VENOM_SNAKE.decision;
  const id=chooseSnakeVariantMove(g,e,gap);
  if(id&&startSnakeAttack(g,e,id))return;
 }
 const want=s.variant==='spitter'?(s.ready.spit??0)<=f?195:101:111;
 if(gap>want+4)snakeTravel(g,e,dir*spec.speed*.42*DT);
 else if(s.variant==='spitter'&&want===195&&gap<145)snakeTravel(g,e,-dir*spec.speed*.30*DT);
}
function snakeVariantBox(g,e,a){
 const m=snakeSpec(e).moves[a.id],age=g.frame-a.start-a.tell;
 if(age<0||age>=m.active||a.id==='spit')return null;
 // The Spitter's first active drawing is the bite closure / full tail extension.
 if(e.snake.variant==='spitter'&&a.id!=='spit'&&age!==0)return null;
 const reach=e.snake.variant==='spitter'?(a.id==='bite'?87:126):m.reach-21.99,from=e.x+a.dir*22,tip=e.x+a.dir*reach;
 return {left:Math.min(from,tip),right:Math.max(from,tip),bottom:e.y,
  top:e.y+({bite:e.snake.variant==='spitter'?75:102,whip:96,slam:132,grab:84}[a.id])};
}
function tickSnakeVariantMove(g,e){
 const s=e.snake,a=s.attack,p=g.p,f=g.frame,m=snakeSpec(e).moves[a.id],age=f-a.start-a.tell;
 if(age>=m.active+m.recover){
  s.attack=null;snakeState(g,e,'upright');return;
 }
 if(age<0)return;
 if(age===0)g.sound?.(a.id==='slam'?'marshThud':a.id==='whip'?'snakeRattle':'snakeSnap',a.dir*.35);
 if(a.id==='spit'){
  if(age===0){
   const mouth=s.variant==='spitter'?spitterMouth(e,spitterDrawing(e,f)):{x:e.x+a.dir*49,y:e.y+112};
   const eyeY=mouth.y,x=mouth.x,travel=Math.max(1,Math.abs(p.x-x));
   const vx=a.dir*560,vy=clamp((a.aimY-eyeY)/travel*560,-325,270);
   g.ruins.snakeShots.push({x,y:eyeY,vx,vy,dir:a.dir,owner:e,at:f,until:f+49});
  }
  return;
 }
 if(a.id==='bite'||a.id==='slam'){
  const stride=a.id==='bite'?6:7;
  const extend=age<m.active?stride*Math.min(age+1,m.active-age):0;
  snakeTravel(g,e,a.origin+a.dir*extend-e.x);
 }
 if(age===0&&a.id==='slam')g.fx('dust',e.x+a.dir*88,e.y,{life:26,dir:a.dir});
 if(a.struck||!snakeCanAttackReina(p,f)||!snakeBoxesOverlap(snakeVariantBox(g,e,a),snakeHeroHurtbox(p)))return;
 if(g.ruins.cover(g,e.x,e.y+45,p.x-e.x,p.y-e.y)!==null||g.earthBarrier(e.x,p.x,p.y+62))return;
 a.struck=1;
 if(a.id==='grab'){
  if(g.currentGem()==='ice'||g.ruins.snakeHold||p.vy!==0||!onFloor(p))return;
  const hurt=p.hurtAt;
  if(!g.applyDamage('hero',m.damage,0,a.dir,m.name,0,'normal',0,{owner:e,grab:true,snakeGrip:true,unblockable:true})||p.hurtAt===hurt||p.hp<=0)return;
  g.ruins.snakeHold={e,x:p.x,y:p.y,at:f,next:f+32,until:f+136};
  Object.assign(p,{move:null,leap:null,vx:0,vy:0,recoil:0,speed:0});
  g.cancelManipulation();g.chargeGesture=null;g.comboLink=null;
  g.log('Reina caught in the constrictor’s coils');
  return;
 }
 g.applyDamage('hero',m.damage,m.force,a.dir,m.name,0,'normal',0,e);
}
function releaseSnakeHold(g,ice=false){
 const h=g.ruins?.snakeHold;
 if(!h)return;
 g.ruins.snakeHold=null;
 const e=h.e,p=g.p,dir=Math.sign(e.x-p.x)||p.face;
 if(ice&&e.hp){
  g.applyDamage(e,18,205,dir,'Ice escape',0,'ice',0,{snakeLow:true});
  g.sound?.('hyochuShatter');
  if(g.ruins.marsh)marshFX(g,'ice',e.x,49,24);
  g.log('Ice Form broke the constriction');
 }
 if(e.hp&&e.snake.attack){e.snake.attack=null;snakeState(g,e,'upright');}
 e.snake.canAttack=g.frame+55;
 p.stagger=Math.min(p.stagger,g.frame+7);
}
function tickSnakeHold(g){
 const h=g.ruins.snakeHold;
 if(!h)return;
 const {e}=h,f=g.frame,p=g.p;
 if(g.currentGem()==='ice'){releaseSnakeHold(g,true);return;}
 if(!e.hp||!p.hp||g.ruins.respawn||f>=h.until||!e.snake.attack||e.stagger>f){releaseSnakeHold(g);return;}
 Object.assign(p,{x:h.x,y:h.y,floorY:h.y,vy:0,recoil:0,speed:0,move:null});
 if(f<h.next)return;
 h.next=f+32;
 const hp=p.hp;
 g.applyDamage('hero',9,0,Math.sign(p.x-e.x)||1,'Constrictor Squeeze',0,'normal',0,{owner:e,grab:true,snakeGrip:true,unblockable:true});
 if(p.hp<hp)g.sound?.('snakeRattle',.12);
 if(!p.hp)releaseSnakeHold(g);
}
function tickSnakeShots(g){
 const r=g.ruins,p=g.p;
 r.snakeShots=r.snakeShots.filter(q=>{
  if(g.frame>=q.until||p.hp<=0)return false;
  const dx=q.vx*DT,dy=q.vy*DT,box=snakeHeroHurtbox(p);
  const wall=r.cover(g,q.x,q.y,dx,dy);
  const hit=segmentBoxEntry(q.x,q.y,dx,dy,box.left-10,box.right+10,box.bottom-8,box.top+8);
  if(wall!==null&&(hit===null||wall<hit)||g.earthBarrier(q.x,q.x+dx,q.y))return false;
  if(hit!==null){
   const old=p.hurtAt;
   const landed=g.applyDamage('hero',6,55,q.dir,'Poison Spit',0,'normal',0,q.owner);
   if(landed&&p.hurtAt===g.frame&&old!==p.hurtAt&&p.guardState?.blockAt!==g.frame)applySnakeVenom(g,q.dir);
   g.fx('dust',q.x+dx*hit,q.y+dy*hit,{life:18,dir:q.dir});return false;
  }
  q.x+=dx;q.y+=dy;
  return q.y>=0&&q.x>=W&&q.x<=ARENA_END;
 });
}
function paintSnakeShots(c,g,offset){
 for(const q of g.ruins.snakeShots??[]){
  const x=q.x-offset,y=FLOOR-q.y;
  c.save();c.shadowBlur=9;c.shadowColor='#a7f95f';
  for(let i=3;i>=0;i--){
   ellipse(c,x-q.dir*i*8,y+i*q.vy/78,9-i*1.55,5-i*.82,rgb('152,222,67',1-i*.22));
  }
  ellipse(c,x+q.dir*1.5,y-1.4,3.8,1.8,'#e6ffad');c.restore();
 }
}
function paintSnakeWrap(c,g,offset){
 const h=g.ruins?.snakeHold,image=art.constrictor?.finish?.image;
 if(constrictorPairedReady(g,h)){paintMarshActor(c,g,g.p,()=>paintConstrictorPair(c,g,offset));return;}
 if(!h||!image||!g.p.hp)return;
 const throb=1+.034*Math.sin((g.frame-h.at)*.29);
 const x=h.x-offset,y=FLOOR-h.y,w=133*throb,hh=101*throb;
 c.save();c.globalAlpha=.98;
 c.drawImage(image,0,image.height*.53,image.width,image.height*.47,x-w/2,y-hh*.79,w,hh*.47);
 c.restore();
}
function paintSnakeVariant(c,g,e,x,y){
 const s=e.snake,a=s.attack,f=g.frame,age=a?f-a.start-a.tell:0,type=s.variant,draw=(pose,options={})=>snakeCel(c,pose,x,y,e.face<0,{variant:type,...options});
 if(g.ruins.snakeHold?.e===e){
  const h=g.ruins.snakeHold;
  if(constrictorPairedReady(g,h))return;
  snakeCel(c,'finish',h.x-(e.x-x),FLOOR-h.y,e.face<0,{variant:type,lift:.69,wide:.75});return;
 }
 if(type==='constrictor'&&paintConstrictorAtlas(c,e,f,x,y))return;
 if(type==='spitter'&&paintSpitterAtlas(c,e,f,x,y)){
  if(a?.id==='spit'&&age<0&&age>-a.tell*.58){
   const mouth=spitterMouth(e,spitterDrawing(e,f)),u=1+age/a.tell;
   c.save();c.shadowColor='#b3ee49';c.shadowBlur=11;
   ellipse(c,x+mouth.x-e.x,y-mouth.y+e.y,2.6+u*2.2,2.2,rgb('192,250,79',u));c.restore();
  }
  return;
 }
 const transitioning=s.state==='rear'||s.state==='drop';
 const u=transitioning?clamp(s.state==='rear'?(f-s.at)/VENOM_SNAKE.rise:1-(f-s.at)/VENOM_SNAKE.drop,0,1):s.up?1:0;
 if(!a){draw(u>.17?'rear':'slither',u>.17?{lift:.37+.63*u}:{wave:3,phase:f*.28});return;}
 const m=snakeSpec(e).moves[a.id];
 if(age<0){
  const t=1+age/a.tell;
  const tall=a.id==='spit'||a.id==='slam';
  draw(tall&&t>.35?'skill':'tell',{lift:.92+.08*t});
  if(a.id==='spit'&&t>.42){
   c.save();c.shadowColor='#b3ee49';c.shadowBlur=11;
   ellipse(c,x+e.face*43,y-112,2.6+t*2.2,2.2,rgb('192,250,79',t));c.restore();
  }
 }else if(age<m.active){
  if(a.id==='whip')draw('finish',{wide:1.05});
  else if(a.id==='spit')draw('skill');
  else draw('strike',{lift:a.id==='slam'?.78:1,wide:a.id==='slam'?1.14:1});
 }else draw('rear',{lift:.88+.12*clamp((age-m.active)/m.recover,0,1)});
}
