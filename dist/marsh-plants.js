const MARSH_PLANTS=Object.freeze({
 carnivorous:{name:'Carnivorous Plant',hp:98,color:'140,171,91',toxic:false},
 poisonous:{name:'Poisonous Plant',hp:115,color:'172,225,96',toxic:true}
});
const MARSH_PLANT_MOVES=Object.freeze({
 swipe:{label:'Vine Swipe',tell:23,active:5,recover:36,reach:188,damage:.03,cooldown:97},
 snare:{label:'Vine Snare',tell:32,active:6,recover:47,reach:226,damage:.14,cooldown:157},
 snap:{label:'Snap',tell:17,active:6,recover:31,reach:102,damage:.10,cooldown:73},
 spew:{label:'Poison Spew',tell:39,active:22,recover:46,reach:334,damage:.08,cooldown:160}
});
const MARSH_PLANT_PULL=25;
// Reina stops at the edge of the plant's stalk and leaves instead of walking
// into the middle of the sprite.
const MARSH_PLANT_GAP=72;
function makeMarshPlant(g,variety,x){
 const spec=MARSH_PLANTS[variety];
 return {...freshActor(x,spec.hp,-1),kind:'marshPlant',floorY:0,
  plant:{variety,decision:g.frame+32,since:g.frame,ready:{},attack:null,hold:null}};
}
function plantMoveName(e,id){
 if(!MARSH_PLANTS[e.plant.variety].toxic)return MARSH_PLANT_MOVES[id].label;
 return {swipe:'Poisonous Swipe',snap:'Toxic Snap',snare:'Toxic Snare',spew:'Poison Spew'}[id];
}
function marshPlantLimitReina(g,from,to,y){
 if(y>=120||g.ruins?.plantHold)return to;
 for(const e of g.ruins?.plants??[]){
  if(!e.hp)continue;
  const side=Math.sign(from-e.x)||-e.face,edge=e.x+side*MARSH_PLANT_GAP;
  if((to-from)*side<0&&(to-edge)*side<0)to=(from-edge)*side<0?from:edge;
 }
 return to;
}
function releaseMarshPlant(g,e){
 const q=e.plant;
 if(g.ruins?.plantHold===q.hold)g.ruins.plantHold=null;
 q.hold=null;q.attack=null;
 q.decision=g.frame+20;
}
function startMarshPlantMove(g,e,id){
 const q=e.plant,spec=MARSH_PLANTS[q.variety],m=MARSH_PLANT_MOVES[id],p=g.p;
 if(!m||e.hp<=0||q.attack||q.hold||g.ruins?.plantHold||g.ruins?.crocHold||
  p.hp<=0||p.down>g.frame||g.frame<(q.ready[id]??0)||id==='spew'&&!spec.toxic)return false;
 const dir=Math.sign(p.x-e.x)||e.face;
 e.face=dir;q.attack={id,at:g.frame,dir,hits:new Set()};q.ready[id]=g.frame+m.cooldown;
 g.sound?.(id==='spew'?'marshBubbles':'marshScrape',dir*.25);
 return true;
}
function marshPlantContact(g,e,a,damage,label,poison,force){
 const p=g.p,prior=p.hurtAt,shield=g.input.guard&&p.face===-a.dir;
 const ok=g.applyDamage('hero',p.max*damage,force,a.dir,label,0,'normal',0,e);
 const hit=ok&&p.hurtAt===g.frame&&prior!==g.frame;
 if(hit&&poison&&!shield)applySnakeVenom(g,a.dir);
 return hit;
}
function marshPlantHitbox(g,e){
 const a=e.plant.attack;
 if(!a)return null;
 const m=MARSH_PLANT_MOVES[a.id],elapsed=g.frame-a.at-m.tell;
 const pulse=a.id==='swipe'?Math.floor(elapsed/12):0;
 const active=elapsed>=0&&(a.id==='swipe'?pulse<3&&elapsed%12<m.active:elapsed<m.active);
 if(!active)return null;
 const start=e.x+a.dir*14,end=e.x+a.dir*(a.id==='spew'?Math.min(m.reach,95+elapsed*13):m.reach);
 return {left:Math.min(start,end),right:Math.max(start,end),bottom:e.y,top:e.y+(a.id==='spew'?82:a.id==='snap'?129:88),pulse};
}
function beginMarshPlantHold(g,e,a){
 const p=g.p;
 const hold={owner:e,at:g.frame,from:p.x,to:e.x+a.dir*MARSH_PLANT_GAP,dir:a.dir};
 e.plant.hold=hold;g.ruins.plantHold=hold;
 Object.assign(p,{move:null,leap:null,recoil:0,vy:0,stagger:0,speed:0});
 g.chargeGesture=null;g.comboLink=null;
 g.log(plantMoveName(e,'snare')+' caught Reina');
}
function tickMarshPlantHold(g,e){
 const q=e.plant,h=q.hold,p=g.p,age=g.frame-h.at;
 if(!p.hp||g.ruins.crocHold||g.ruins.respawn){releaseMarshPlant(g,e);return;}
 const u=clamp(age/MARSH_PLANT_PULL,0,1),t=u*u*(3-2*u);
 p.x=g.ruins.move(g,p,clamp(h.from+(h.to-h.from)*t,W+35,ARENA_END-29));
 if(age<MARSH_PLANT_PULL)return;
 const toxic=MARSH_PLANTS[q.variety].toxic;
 releaseMarshPlant(g,e);
 if(Math.abs(p.x-e.x)>104)return;
 g.sound?.('marshSnap',h.dir*.2);
 marshPlantContact(g,e,{dir:h.dir},MARSH_PLANT_MOVES.snare.damage+(toxic?.04:0),
  toxic?'Toxic Snare Bite':'Snare Bite',toxic,330);
 q.decision=g.frame+MARSH_PLANT_MOVES.snare.recover;
}
function plantChoose(g,e){
 const q=e.plant,p=g.p,distance=Math.abs(p.x-e.x),spec=MARSH_PLANTS[q.variety];
 if(distance>350||g.ruins.crocHold||g.ruins.plantHold||
  g.ruins.colossi?.some(other=>other.croc.attack)||g.ruins.snakes.some(other=>other.hp&&other.snake.attack))return;
 const cycle=q.cycle??0;
 q.cycle=cycle+1;
 const order=distance<100?['snap','swipe','snare']:distance<205?
  (cycle%2?['snare','swipe','spew']:['swipe','snare','spew']):['spew','snare'];
 for(const id of order)if((id!=='spew'||spec.toxic)&&distance<=MARSH_PLANT_MOVES[id].reach&&startMarshPlantMove(g,e,id))break;
}
function tickMarshPlant(g,e){
 const q=e.plant,p=g.p,f=g.frame;
 if(!e.hp)return;
 e.vy=e.recoil=0;e.y=e.floorY;
 if(q.hold){tickMarshPlantHold(g,e);return;}
 const a=q.attack;
 if(!a){
  if(g.options.ai!=='idle'&&p.hp>0&&f>=q.decision){
   q.decision=f+24;plantChoose(g,e);
  }
  return;
 }
 const m=MARSH_PLANT_MOVES[a.id],age=f-a.at-m.tell;
 const active=a.id==='swipe'?24+m.active:m.active;
 // A short rest after every attack gives Reina a window to answer back.
 if(age>=active+m.recover){q.attack=null;q.decision=f+45;return;}
 if(age===0||a.id==='swipe'&&age>0&&age<=24&&age%12===0)
  g.sound?.(a.id==='snap'?'marshSnap':a.id==='spew'?'marshBubbles':'snakeRattle',a.dir*.25);
 const box=marshPlantHitbox(g,e);
 if(!box||a.hits.has(box.pulse)||p.x<box.left||p.x>box.right||p.y>box.top||
  p.hp<=0||p.down>f||g.ruins.plantHold||
  marshBiteBlocked(g,e.x,a.id==='spew'?63:29,p.x-e.x,p.y+23-(a.id==='spew'?63:29)))return;
 const dodging=p.move?.id==='dodge'&&phase(p.move,f).age<25;
 if(dodging)return;
 a.hits.add(box.pulse);
 if(a.id==='snare'){
  if(!g.input.guard)beginMarshPlantHold(g,e,a);
  return;
 }
 const toxic=MARSH_PLANTS[q.variety].toxic;
 const damage=m.damage+(toxic&&a.id==='snap'?.04:0);
 marshPlantContact(g,e,a,damage,plantMoveName(e,a.id),toxic,a.id==='snap'?270:56);
}
function hurtMarshPlant(g,e,raw,move,element){
 if(!e.hp)return false;
 const q=e.plant,amount=Math.round(raw*(waterStormWeak(g,e,element)?ELEMENT_RULES.weak:enemyElementMultiplier(e,element))*100)/100;
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-amount)*100)/100);
 if(amount>0)e.flash=g.frame+8;
 if(e.hp<=0||q.hold&&amount>0){
  releaseMarshPlant(g,e);
  if(e.hp<=0)e.defeatAt=g.frame;
 }
 marshDamageNumber(g,e,amount,e.kind);
 g.log(MARSH_PLANTS[q.variety].name+' −'+amount+' HP',{who:e.kind,move,amount});
 return true;
}
function paintPlantVine(c,x,y,tipX,tipY,phase,toxic,index,alpha=1){
 const points=Array.from({length:15},(_,i)=>{
  const t=i/14,wave=Math.sin(t*7.2+phase+index)*Math.sin(t*Math.PI)*(index?17:25);
  return [x+(tipX-x)*t,y+(tipY-y)*t+wave];
 });
 c.save();c.globalAlpha*=alpha;c.lineCap='round';c.lineJoin='round';
 poly(c,points,toxic?'#24192c':'#293021',8.5-index*1.5);
 poly(c,points,toxic?'#6c426e':'#647441',4.6-index*.8);
 poly(c,points.map(([a,b])=>[a,b-1.6]),toxic?'#b68a9c88':'#c0c58290',1.25);
 for(let i=2;i<points.length-1;i+=2){
  const [a,b]=points[i],d=Math.sign(tipX-x)||1;
  poly(c,[[a-d*3,b-1],[a-d*8,b-8-index],[a+2,b+1]],toxic?'#331f3e':'#39462a',.6,toxic?'#ac80b0':'#a2ad68');
 }
 c.restore();
}
function paintPlantSpray(c,g,e,x,y,a,age){
 const q=e.plant,spec=MARSH_PLANT_MOVES.spew,reach=Math.min(spec.reach,95+age*13);
 const muzzleX=x+a.dir*49,muzzleY=y-68,tip=x+a.dir*reach;
 const stream=c.createLinearGradient(muzzleX,muzzleY,tip,muzzleY+19);
 stream.addColorStop(0,'#bfdb79e0');stream.addColorStop(.4,'#a4c26c9c');stream.addColorStop(1,'#78964c00');
 c.save();c.lineCap='round';
 for(let i=0;i<5;i++){
  const points=Array.from({length:16},(_,j)=>{
   const u=j/15;
   return [muzzleX+(tip-muzzleX)*u,muzzleY+u*u*22+Math.sin(j*.71+g.visualFrame*.46+i)*u*(5+i*4)];
  });
  poly(c,points,stream,6-i*.65);
 }
 for(let i=0;i<30;i++){
  const t=(ruinsNumber(i,q.since)+age*.075)%1;
  const px=muzzleX+(tip-muzzleX)*t,py=muzzleY+t*t*22+(ruinsNumber(i,13)-.5)*t*54;
  ellipse(c,px,py,1+ruinsNumber(i,17)*3,1+ruinsNumber(i,9)*2,rgb('173,207,104',(1-t)*.69));
 }
 c.restore();
}
function paintMarshPlant(c,g,offset,e){
 const q=e.plant,spec=MARSH_PLANTS[q.variety],a=q.attack,h=q.hold;
 const age=a?g.frame-a.at-MARSH_PLANT_MOVES[a.id].tell:0;
 const down=e.hp<=0?clamp((g.frame-e.defeatAt)/42,0,1):0;
 if(down>=1)return;
 const x=e.x-offset,y=FLOOR-e.y,breathe=Math.sin((g.visualFrame+e.x)*.092);
 const active=a&&age>=0&&age<(a.id==='swipe'?29:MARSH_PLANT_MOVES[a.id].active);
 const pull=a?.id==='snare'&&q.hold;
 const lunging=active&&(a.id==='snap'||a.id==='spew')||Boolean(pull&&g.frame-h.at>MARSH_PLANT_PULL*.58);
 const frame=art.marshPlants?.[q.variety+(lunging?'Bite':'Idle')];
 if(!frame?.image)return;
 c.save();c.globalAlpha*=1-down;
 if(g.frame<e.flash)c.filter='brightness(1.22)';
 ellipse(c,x,y+1,43,5,'#18241bc0');
 const visibleHeight=(lunging?137:151)*(1-down*.52);
 const sx=visibleHeight/frame.image.height;
 const width=frame.image.width*sx;
 c.save();c.translate(x,y+down*7);c.scale(e.face,1);
 c.rotate(breathe*(a?.id==='snap'&&age<0?.035:.011));
 c.drawImage(frame.image,-width*(lunging?.43:.49),-visibleHeight,width,visibleHeight);
 c.restore();
 if(h){
  const p=g.p;
  for(let i=0;i<2;i++)paintPlantVine(c,x,y-33-i*11,p.x-offset,y-p.y-44-i*17,g.visualFrame*.19,spec.toxic,i);
 }else if(a&&['swipe','snare'].includes(a.id)&&age<(a.id==='swipe'?35:10)){
  const m=MARSH_PLANT_MOVES[a.id],pulse=Math.max(0,age%12),wind=clamp(1+age/m.tell,0,1);
  const reach=age<0?34+wind*38:Math.max(28,m.reach*(1-pulse*.047));
  for(let i=0;i<2;i++)paintPlantVine(c,x,y-29-i*16,x+a.dir*reach*(i?.84:1),y-(age<0?61:31)-i*15,
   g.visualFrame*.43,spec.toxic,i,age<0?.69:.96);
 }else if(a?.id==='spew'&&active)paintPlantSpray(c,g,e,x,y,a,age);
 if(a&&age<0&&a.id==='spew'){
  const power=clamp((age+39)/39,0,1),mx=x+a.dir*38,my=y-106;
  const glow=c.createRadialGradient(mx,my,1,mx,my,30);
  glow.addColorStop(0,rgb(spec.color,.22+power*.65));glow.addColorStop(1,rgb(spec.color,0));
  ellipse(c,mx,my,27,22,glow);
  for(let i=0;i<6;i++){
   const k=(i*.17+g.visualFrame*.04)%1;
   ellipse(c,mx+a.dir*k*(13+power*20),my+k*k*23,1.9,1.8,rgb(spec.color,(1-k)*power*.9));
  }
 }
 c.restore();
}
