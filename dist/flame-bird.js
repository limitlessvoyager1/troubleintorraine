// Enchō (炎鳥), the flame bird: a regular flying enemy for the Sunny Glade.
// Behaviour follows the "Enchō (Flame Bird) – enemy AI instructions" doc:
// Hiyoku (火翼) fire wing, Hifuri (火降り) fire-fall flyover and Haneya (羽矢)
// feather shots. Weak to ice, strong against fire. Numbers are in game
// pixels (floor-up heights) and 60 Hz frames; damage is a share of Reina's max HP.
const FLAME_BIRD=Object.freeze({
 hpCombos:1.6,height:90,radius:40,hover:[118,162],keep:360,tooClose:220,cruise:210,climb:3.2,
 decision:50,jitter:10,entryGrace:60,afterHit:40,
 hiyoku:{tell:22,speed:900,recovery:18,damage:.09,force:320,height:66,length:90},
 charged:{tell:40,recovery:26,damage:.13,force:560,height:96,length:125,cooldown:240},
 hifuri:{climb:30,speed:520,lane:360,touch:.04,force:260,touches:2,burn:90,burnDamage:.02,burnForce:200,burnGap:30,recovery:20,cooldown:360,height:205},
 haneya:{tell:14,count:3,gap:6,speed:1100,damage:.025,force:120,recovery:16},
 swoop:{y:44,dive:18,hold:60,climb:30},
 fire:.25,ice:1.75,iceGround:150,knockGround:90,iceBurst:18,iceWindow:90,
 flinch:12,staggerHits:3,staggerWindow:90,staggerLock:50,throwBack:140,
 // Weights: haneya, hiyoku, charged hiyoku, hifuri, reposition.
 weights:{close:[55,10,0,15,20],mid:[25,40,0,20,15],far:[15,20,35,10,20],air:[60,25,0,0,15],guard:[10,15,40,25,10]},
 sprite:{width:202,pivot:[109,223]}
});
const FLAME_BIRD_ACTIONS=['haneya','hiyoku','charged','hifuri','reposition'];

function makeFlameBird(g,x,index=0){
 const c=FLAME_BIRD,hp=Math.round(c.hpCombos*HANAFUBUKI.reduce((sum,hit)=>sum+hit.damage,0));
 return {...freshActor(x,hp,-1),kind:'dwarf',y:c.hover[0]+index*30,flightHeight:c.hover[0],hasAxe:false,
  metalArmor:false,slideWeight:'light',elementRules:true,weaknesses:['ice'],resistances:['fire'],
  flameBird:{index,state:'hover',ready:{},decision:g.frame+c.decision+index*17,hits:[],ice:[],enteredAt:g.frame}};
}
function flameBirds(g){
 return [g.d,...g.extraJackets].filter(e=>e?.flameBird);
}
function flameBirdTokens(g){
 return flameBirds(g).filter(e=>e.hp>0&&e.flameBird.move&&e.flameBird.move.id!=='swoop').length;
}
function flameBirdElement(element){
 return element==='fire'?FLAME_BIRD.fire:element==='ice'?FLAME_BIRD.ice:1;
}
// Called from applyDamage with the final amount, before HP is taken.
function flameBirdHurt(g,t,amount,element){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame;
 if(!ai||amount<=0)return;
 ai.move=null;
 if(element==='fire'){ai.fireHitAt=f;return;}
 if(element==='ice'){
  ai.ice=ai.ice.filter(at=>f-at<c.iceWindow);ai.ice.push(f);
  if(amount>=c.iceBurst||ai.ice.length>=2)flameBirdGround(g,t,c.iceGround,true);
 }
 ai.hits=ai.hits.filter(at=>f-at<c.staggerWindow);ai.hits.push(f);
 if(ai.hits.length>=c.staggerHits){
  ai.hits=[];ai.lockUntil=f+c.staggerLock;
  t.recoil=Math.sign(t.x-g.p.x||-g.p.face)*c.throwBack*4.2;ai.throwUp=40;
 }
}
function flameBirdFreeze(g,t){flameBirdGround(g,t,FLAME_BIRD.iceGround,true);}
function flameBirdGround(g,t,frames,iced){
 const ai=t.flameBird;
 ai.move=null;ai.iced=iced||ai.iced;ai.groundedUntil=Math.max(ai.groundedUntil??0,g.frame+frames);
 ai.state=iced?'frozen':'downed';t.vy=Math.min(t.vy,0);
 if(iced)g.sound?.('iceCrack');
}
function flameBirdHitHero(g,t,share,force,dir,name,element){
 const p=g.p;
 if(p.down>g.frame||p.hp<=0)return false;
 const before=g.last;
 g.applyDamage('hero',p.max*share,force,dir,name,0,element,0,t);
 const landed=g.last!==before&&g.last?.who==='hero';
 if(landed)t.flameBird.decision=Math.max(t.flameBird.decision,g.frame+FLAME_BIRD.afterHit);
 return landed;
}
function flameBirdCanAttack(g,t){
 const ai=t.flameBird,p=g.p,f=g.frame;
 if(g.options.ai==='idle'||!p.hp||p.down>f||p.ringoStuck||f-ai.enteredAt<FLAME_BIRD.entryGrace||ai.lockUntil>f)return false;
 if(flameBirds(g).some(e=>e!==t&&e.hp>0&&e.flameBird.move&&e.flameBird.move.id!=='swoop'))return false;
 const slots=g.guardCombatSlots();
 return slots.active<slots.limit;
}
function startFlameBirdAttack(g,t,id){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p;
 if(!flameBirdCanAttack(g,t)||ai.ready[id]>f)return false;
 if(id==='hifuri'&&(ai.last==='hifuri'||flameBirds(g).some(e=>e.flameBird.move?.id==='hifuri')))return false;
 const dir=Math.sign(p.x-t.x)||t.face;
 ai.move={id,start:f,dir,shots:0,touches:0,laneX:p.x,charged:id==='charged'};
 ai.last=id;ai.state='tell';t.face=dir;
 if(id==='charged')ai.ready.charged=f+c.charged.cooldown;
 if(id==='hifuri'){ai.ready.hifuri=f+c.hifuri.cooldown;g.sound?.('jacketDrone');}
 else g.sound?.('jacketWindup');
 return true;
}
function flameBirdShoot(g,t,kind,cfg){
 const p=g.p,cx=t.x+t.face*30,cy=t.y+52;
 const tx=p.x,ty=p.y+(kind==='feather'?78:95),dx=tx-cx,dy=ty-cy,len=Math.hypot(dx,dy)||1;
 g.flameShots.push({kind,owner:t,x:cx,y:cy,vx:dx/len*cfg.speed,vy:dy/len*cfg.speed,born:g.frame,
  damage:cfg.damage,force:cfg.force,height:cfg.height??14,length:cfg.length??40,charged:Boolean(cfg.cooldown),hit:false});
}
// Flamethrower jet during Hifuri: from the beak, forward and down to the floor.
function flameJet(t){
 const dir=t.face||1,beakX=t.x+dir*46,beakY=t.y+FLAME_BIRD.height*.5+8;
 return {x0:beakX,y0:beakY,x1:beakX+dir*beakY*.42,y1:0,dir};
}
function updateFlameBird(g,t){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p,[low,high]=g.clockworkBounds();
 t.speed=0;
 if(g.room!==1){ai.move=null;return;}
 if(!t.hp){
  if(ai.death===undefined){ai.death=f;ai.move=null;t.vy=Math.min(t.vy,80);t.recoil=0;g.sound?.('jacketPollen');}
  if(t.y>0||t.vy){t.x=clamp(t.x+Math.sin((f-ai.death)*.3)*3.5,low,high);g.physics(t,low,high,GRAVITY*.55);}
  else if(ai.landed===undefined)ai.landed=f;
  return;
 }
 if(ai.fireHitAt>=f-1){t.stagger=0;t.down=0;t.recoil=0;t.vy=0;}
 const grounded=ai.groundedUntil>f||t.down>f;
 if(grounded){
  if(t.down>f&&!(ai.groundedUntil>f))flameBirdGround(g,t,c.knockGround,false);
  ai.move=null;
  if(t.y>0||t.vy)g.physics(t,low,high);else{t.y=0;t.vy=0;}
  return;
 }
 if(ai.state==='frozen'||ai.state==='downed'){ai.state='rise';ai.riseAt=f;ai.iced=false;t.down=0;ai.lockUntil=f+60;}
 if(t.recoil){t.x=clamp(t.x+t.recoil*DT,low,high);t.recoil*=.84;if(Math.abs(t.recoil)<8)t.recoil=0;}
 if(ai.throwUp){const step=Math.min(ai.throwUp,6);t.y+=step;ai.throwUp-=step;}
 t.vy=0;
 if(t.stagger>f){ai.move=null;ai.state='hit';return;}
 if(ai.move){updateFlameBirdMove(g,t,ai.move,low,high);return;}
 const gap=Math.abs(p.x-t.x);
 if(f>=ai.decision&&flameBirdCanAttack(g,t)){
  ai.decision=f+c.decision+Math.round((Math.random()*2-1)*c.jitter);
  const row=g.input?.guard&&onFloor(p)?c.weights.guard:heightAboveFloor(p)>20?c.weights.air:
   gap<c.tooClose?c.weights.close:gap<450?c.weights.mid:c.weights.far;
  const choices=FLAME_BIRD_ACTIONS.map((id,i)=>({id,weight:row[i]*(id===ai.last?.5:1)*(id==='hifuri'&&ai.last==='hifuri'?0:1)}));
  let roll=Math.random()*choices.reduce((a,b)=>a+b.weight,0);
  for(const {id,weight} of choices){
   roll-=weight;if(roll>=0||!weight)continue;
   if(id!=='reposition'&&startFlameBirdAttack(g,t,id))return;
   ai.dartUntil=f+30;break;
  }
 }
 flameBirdCruise(g,t,low,high);
}
// Hover at a distance, bobbing, and slide over her head rather than off-screen.
function flameBirdCruise(g,t,low,high,targetY=null){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p;
 const side=Math.sign(t.x-p.x)||(ai.index%2?1:-1);
 let wanted=p.x+side*(c.keep+40*Math.sin(f*.021+ai.index*2.1));
 if(wanted<low+60||wanted>high-60)wanted=p.x-side*c.keep;
 const others=flameBirds(g).filter(e=>e!==t&&e.hp>0);
 for(const o of others)if(Math.abs(o.x-wanted)<260)wanted+=Math.sign(wanted-o.x||1)*(260-Math.abs(o.x-wanted));
 const speed=c.cruise*DT*(ai.dartUntil>f?1.35:1);
 const oldX=t.x;
 t.x=clamp(t.x+clamp(wanted-t.x,-speed,speed),low+30,high-30);
 const band=ai.index%2?c.hover[1]:c.hover[0];
 const floor=Math.max(0,p.floorY??0);
 const y=targetY??(floor+band+12*Math.sin(f*2*Math.PI/96+ai.index));
 t.y+=clamp(y-t.y,-c.climb*(ai.state==='rise'?.7:1),c.climb);
 t.speed=(t.x-oldX)/DT;
 if(!ai.move||ai.move.id==='swoop')t.face=Math.sign(p.x-t.x)||t.face;
 if(!ai.move&&ai.state!=='rise')ai.state=ai.dartUntil>f?'reposition':'hover';
 if(ai.state==='rise'&&f-ai.riseAt>24)ai.state='hover';
}
function updateFlameBirdMove(g,t,m,low,high){
 const ai=t.flameBird,c=FLAME_BIRD,f=g.frame,p=g.p,age=f-m.start;
 const finish=(swoop)=>{
  ai.move=swoop?{id:'swoop',start:f,dir:t.face}:null;ai.state=swoop?'swoop':'hover';
  ai.decision=Math.max(ai.decision,f+(swoop?c.swoop.dive+c.swoop.hold+c.swoop.climb:c.decision/2));
 };
 if(m.id==='haneya'){
  const q=c.haneya;
  ai.state=age<q.tell?'tell':'shoot';
  t.face=Math.sign(p.x-t.x)||t.face;
  if(age>=q.tell&&m.shots<q.count&&(age-q.tell)%q.gap===0){flameBirdShoot(g,t,'feather',q);m.shots++;g.sound?.('jacketSting');}
  if(age>=q.tell+q.gap*(q.count-1)+q.recovery)finish(false);
  return;
 }
 if(m.id==='hiyoku'||m.id==='charged'){
  const q=m.charged?{...c.hiyoku,...c.charged}:c.hiyoku;
  ai.state=age<q.tell?'tell':'flap';
  if(age<q.tell)t.face=Math.sign(p.x-t.x)||t.face;
  if(age===q.tell){flameBirdShoot(g,t,'wing',q);g.sound?.('jacketStrafe');}
  if(age>=q.tell+q.recovery)finish(true);
  return;
 }
 if(m.id==='hifuri'){
  const q=c.hifuri;
  if(age<q.climb){
   ai.state='tell';
   t.y+=clamp(q.height-t.y,-6,6);
   m.dir=Math.sign(m.laneX-t.x)||m.dir;t.face=m.dir;
   m.from=t.x;
   return;
  }
  if(!m.end){m.end=clamp(m.laneX+m.dir*(q.lane/2+120),low+20,high-20);g.sound?.('jacketStrafe');}
  const passing=Math.sign(m.end-t.x)===m.dir&&Math.abs(m.end-t.x)>4;
  if(passing){
   ai.state='pass';t.face=m.dir;
   const prevJet=flameJet(t).x1;t.x=clamp(t.x+m.dir*q.speed*DT,low,high);
   t.y+=clamp(q.height-t.y,-3,3);
   const jet=flameJet(t);m.jetOn=true;
   const a=Math.min(prevJet,jet.x1),b=Math.max(prevJet,jet.x1),l0=m.laneX-q.lane/2,l1=m.laneX+q.lane/2;
   if(b>l0&&a<l1){
    // One burning strip per pass, stretched as the bird crosses the lane.
    if(!m.burn){m.burn={kind:'burn',x0:Math.max(a,l0),x1:Math.min(b,l1),born:f,until:f+q.burn,owner:t};g.flameShots.push(m.burn);}
    m.burn.x0=Math.min(m.burn.x0,Math.max(a,l0));m.burn.x1=Math.max(m.burn.x1,Math.min(b,l1));m.burn.until=f+q.burn;
   }
   const inLane=jet.x1>l0&&jet.x1<l1;
   // The jet hits anywhere along its slant, not just where it lands.
   const along=clamp((p.y+80-jet.y0)/(jet.y1-jet.y0),0,1),jx=jet.x0+(jet.x1-jet.x0)*along;
   if(inLane&&m.touches<q.touches&&Math.abs(p.x-jx)<44&&f-(m.touchAt??-99)>12){
    if(flameBirdHitHero(g,t,q.touch,q.force,m.dir,'Hifuri','fire')){m.touches++;m.touchAt=f;}
   }
   m.endAt=f;return;
  }
  ai.state='recover';
  if(f-m.endAt>=q.recovery)finish(true);
  return;
 }
 if(m.id==='swoop'){
  const q=c.swoop,floor=Math.max(0,p.floorY??0);
  const near=Math.abs(p.x-t.x)<60;
  const y=age<q.dive+q.hold&&!near?floor+q.y:floor+c.hover[ai.index%2];
  ai.state=age<q.dive+q.hold?'swoop':'hover';
  t.y+=clamp(y-t.y,-6,c.climb);
  t.face=Math.sign(p.x-t.x)||t.face;
  if(age>=q.dive+q.hold+q.climb||near&&age>q.dive){ai.move=null;ai.state='hover';}
  return;
 }
}
// Wings, feathers and floor fire keep flying after their bird dies.
function updateFlameShots(g){
 if(!g.flameShots?.length)return;
 const p=g.p,f=g.frame,left=g.room*W-160,right=g.room*W+W+160;
 for(const q of g.flameShots){
  if(q.kind==='burn'){
   if(f>=q.until){q.dead=true;continue;}
   if(heightAboveFloor(p)<8&&(p.floorY??0)<=0&&p.x>q.x0-18&&p.x<q.x1+18&&f-(g.flameBurnHitAt??-99)>=FLAME_BIRD.hifuri.burnGap){
    const q2=FLAME_BIRD.hifuri;
    if(flameBirdHitHero(g,q.owner,q2.burnDamage,q2.burnForce,Math.sign(p.x-(q.x0+q.x1)/2)||1,'Hifuri Embers','fire'))g.flameBurnHitAt=f;
    else g.flameBurnHitAt=f;
   }
   continue;
  }
  q.x+=q.vx*DT;q.y+=q.vy*DT;
  if(q.x<left||q.x>right||q.y<-60||q.y>H){q.dead=true;continue;}
  if(q.kind==='feather'&&q.y<=0){q.ang=Math.atan2(-q.vy,q.vx);q.y=0;q.vx=q.vy=0;q.kind='stuck';q.until=f+40;continue;}
  if(q.kind==='stuck'){if(f>=q.until)q.dead=true;continue;}
  if(q.kind==='wing'&&q.y<=8&&!q.streak){q.streak=true;g.flameShots.push({kind:'streak',x:q.x,born:f,until:f+20});}
  if(q.kind==='streak'){if(f>=q.until)q.dead=true;continue;}
  if(q.hit)continue;
  const half=q.kind==='wing'?q.height/2:8,reach=q.kind==='wing'?34:14;
  if(Math.abs(q.x-p.x)<reach&&q.y+half>p.y&&q.y-half<p.y+REINA_STANDING_HEIGHT*.95){
   q.hit=true;
   const name=q.kind==='wing'?(q.charged?'Hiyoku (charged)':'Hiyoku'):'Haneya';
   if(flameBirdHitHero(g,q.owner,q.damage,q.force,Math.sign(q.vx)||1,name,q.kind==='wing'?'fire':'normal')&&q.kind==='feather')q.dead=true;
   if(q.kind==='wing'&&!q.charged)q.dead=true;
  }
 }
 g.flameShots=g.flameShots.filter(q=>!q.dead);
}

// The wing cel recoloured as pure flame, cached per size and redrawn every
// 3 frames so the fire churns as the wing flies.
const fireWingCache=new Map();
function fireWingImage(wing,length,height,frame){
 if(!wing||typeof document==='undefined')return null;
 const tick=Math.floor(frame/3)%4,key=length+':'+height+':'+tick;
 let cv=fireWingCache.get(key);
 if(cv)return cv;
 const w=Math.round(length),h=Math.round(wing.height*length/wing.width),pad=Math.round(w*.18);
 // Silhouette filled with flame: white-hot at the leading edge, red at the tips.
 const body=document.createElement('canvas');body.width=w;body.height=h;
 const b=body.getContext('2d');
 b.drawImage(wing,0,0,w,h);b.globalCompositeOperation='source-in';
 const grad=b.createLinearGradient(w*.95,h*.05,w*.05,h*.95);
 grad.addColorStop(0,'#fffbe0');grad.addColorStop(.28,'#ffd84e');grad.addColorStop(.6,'#ff8a1c');grad.addColorStop(1,'#e03a0c');
 b.fillStyle=grad;b.fillRect(0,0,w,h);
 // A faint trace of the feather lines, so it still reads as a wing of fire.
 b.globalCompositeOperation='multiply';b.globalAlpha=.32;
 b.filter='grayscale(1) brightness(1.7) contrast(1.6)';b.drawImage(wing,0,0,w,h);b.filter='none';b.globalAlpha=1;
 cv=document.createElement('canvas');cv.width=w+pad*2;cv.height=h+pad*2;
 const c=cv.getContext('2d');
 // Flame fringe: soft copies licking upward and back, cycling every few frames.
 for(let i=3;i>=1;i--){
  c.save();c.globalAlpha=.32/i+.06;c.filter=`blur(${2+i*1.5}px)`;
  c.drawImage(body,pad-i*3-(tick%2)*2,pad-i*4-((tick>>1)%2)*2);c.restore();
 }
 c.drawImage(body,pad,pad);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){
  const px=pad+((i*53+tick*23)%w),py=pad+((i*37+tick*31)%h),r=3+((i*7+tick*3)%6);
  const s=c.createRadialGradient(px,py,0,px,py,r);
  s.addColorStop(0,'rgba(255,245,200,.55)');s.addColorStop(1,'rgba(255,200,80,0)');
  c.fillStyle=s;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
 }
 cv.pad=pad;
 fireWingCache.set(key,cv);
 return cv;
}
function paintFlameBird(c,g,t,offset){
 const ai=t.flameBird,f=g.frame,image=art.flameBird?.idle?.image;
 const x=t.x-offset,cy=FLOOR-t.y-FLAME_BIRD.height/2;
 const dead=!t.hp,deathAge=dead?f-(ai.death??f):0;
 if(dead&&ai.landed!==undefined&&f-ai.landed>70)return;
 const fade=dead&&ai.landed!==undefined?Math.max(0,1-(f-ai.landed)/70):1;
 const grounded=ai.state==='frozen'||ai.state==='downed';
 ellipse(c,x,FLOOR+4,Math.max(26,64-t.y*.18),5,`rgba(30,20,15,${.35*fade})`);
 const s=FLAME_BIRD.sprite,scale=image?s.width/image.width:1;
 const flap=ai.state==='tell'?0:Math.sin(f*.42+ai.index);
 let tilt=0,squash=grounded?.9:1-.1*Math.max(0,flap);
 if(ai.state==='tell')tilt=-.22;
 if(ai.state==='flap'||ai.state==='shoot')tilt=.16;
 if(ai.state==='swoop')tilt=.12;
 if(ai.state==='pass')tilt=.08;
 if(ai.state==='hit')tilt=-.3*Math.sin(Math.PI*clamp((t.stagger-f)/FLAME_BIRD.flinch,0,1));
 if(grounded)tilt=-.5;
 if(dead)tilt=deathAge*.18;
 c.save();
 c.globalAlpha*=fade;
 c.translate(x,grounded?FLOOR-26:cy);c.scale(t.face>0?-1:1,1);c.rotate(tilt);c.scale(1,squash);
 // Wing glow while winding up Hiyoku, brighter for the charged wing.
 const m=ai.move;
 if(ai.state==='tell'&&m){
  const q=m.charged?FLAME_BIRD.charged:m.id==='hifuri'?FLAME_BIRD.hifuri:m.id==='haneya'?FLAME_BIRD.haneya:FLAME_BIRD.hiyoku;
  const u=clamp((f-m.start)/(m.id==='hifuri'?FLAME_BIRD.hifuri.climb:q.tell),0,1);
  const glow=c.createRadialGradient(20,-20,4,20,-20,90+40*u);
  const col=m.id==='haneya'?'255,250,230':'255,150,40';
  glow.addColorStop(0,`rgba(${col},${.55*u+(m.charged?.25:0)})`);glow.addColorStop(1,`rgba(${col},0)`);
  c.fillStyle=glow;c.beginPath();c.arc(20,-20,130,0,Math.PI*2);c.fill();
 }
 if(image){
  if(ai.iced)c.filter='saturate(.25) hue-rotate(170deg) brightness(1.35)';
  else if(t.flash>f||ai.state==='hit')c.filter='brightness(1.6)';
  c.drawImage(image,-s.pivot[0]*scale,-s.pivot[1]*scale,image.width*scale,image.height*scale);
  c.filter='none';
 }else{
  c.fillStyle='#e0561d';c.beginPath();c.ellipse(0,0,60,26,0,0,Math.PI*2);c.fill();
 }
 if(ai.iced){
  c.strokeStyle='rgba(220,245,255,.85)';c.lineWidth=2;
  for(let i=0;i<5;i++){c.beginPath();c.moveTo(-40+i*22,-30);c.lineTo(-30+i*22,10);c.stroke();}
 }
 c.restore();
 if(dead&&ai.landed===undefined)for(let i=0;i<5;i++){
  const a=deathAge*.3+i*1.3,r=20+i*9;
  ellipse(c,x+Math.cos(a)*r,cy+Math.sin(a)*r*.6,2.4,2.4,`rgba(255,${150+i*15},60,${.8-i*.12})`);
 }
}
function paintFlameShots(c,g,offset){
 const f=g.frame,wing=art.flameBird?.wing?.image;
 c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;c.filter='none';
 // Hifuri telegraph: a red line along the fire lane while the bird climbs.
 for(const t of flameBirds(g)){
  const m=t.flameBird.move;
  if(m?.id!=='hifuri'||f-m.start>=FLAME_BIRD.hifuri.climb)continue;
  const half=FLAME_BIRD.hifuri.lane/2,u=(f-m.start)/FLAME_BIRD.hifuri.climb;
  c.save();c.globalAlpha=.35+.45*Math.abs(Math.sin(u*Math.PI*3));
  c.fillStyle='#ff3b1f';c.fillRect(m.laneX-half-offset,FLOOR-3,half*2,6);c.restore();
 }
 for(const q of g.flameShots??[]){
  if(q.kind==='burn'){
   const life=Math.min(1,(q.until-f)/FLAME_BIRD.hifuri.burn),grow=Math.min(1,(f-q.born)/6);
   ellipse(c,(q.x0+q.x1)/2-offset,FLOOR+1,(q.x1-q.x0)/2+10,7,`rgba(255,120,30,${.35*life})`);
   for(let x=q.x0+6;x<q.x1;x+=17){
    const seed=Math.sin(x*12.9898)*43758.5453%1,flick=Math.sin(x*.21+f*(.28+.1*Math.abs(seed)));
    const h=(30+26*Math.abs(seed)+14*flick)*Math.min(1,life*1.5)*grow,sx=x-offset,w=7+4*Math.abs(seed);
    const grad=c.createLinearGradient(sx,FLOOR+2,sx,FLOOR-h);
    grad.addColorStop(0,`rgba(205,50,10,${.8*life})`);grad.addColorStop(.4,`rgba(255,120,25,${.7*life})`);
    grad.addColorStop(.8,`rgba(255,200,70,${.45*life})`);grad.addColorStop(1,'rgba(255,230,120,0)');
    c.fillStyle=grad;c.beginPath();c.moveTo(sx-w,FLOOR+2);
    c.bezierCurveTo(sx-w,FLOOR-h*.45,sx+4*flick,FLOOR-h*.7,sx+2*flick,FLOOR-h);
    c.bezierCurveTo(sx+w*.6,FLOOR-h*.6,sx+w,FLOOR-h*.35,sx+w,FLOOR+2);c.fill();
   }
   continue;
  }
  if(q.kind==='streak'){
   const u=(q.until-f)/20;ellipse(c,q.x-offset,FLOOR-2,40,4,`rgba(255,140,40,${.6*u})`);continue;
  }
  const x=q.x-offset,y=FLOOR-q.y;
  if(q.kind==='wing'){
   // A wing made only of fire: the wing silhouette filled with flame colours,
   // hottest along the leading edge, with flame tongues licking off every
   // feather tip and a heat glow around it. No feathers or bird colours.
   const ang=Math.atan2(-q.vy,q.vx);
   c.save();c.translate(x,y);c.rotate(ang);if(q.vx<0)c.scale(1,-1);
   const flame=fireWingImage(wing,q.length,q.height,f);
   const glow=c.createRadialGradient(0,0,4,0,0,q.length*.62);
   glow.addColorStop(0,'rgba(255,150,40,.32)');glow.addColorStop(1,'rgba(255,80,10,0)');
   c.fillStyle=glow;c.beginPath();c.ellipse(-q.length*.1,0,q.length*.7,q.height*.62,0,0,Math.PI*2);c.fill();
   if(flame)c.drawImage(flame,-(flame.width-2*flame.pad)*.7-flame.pad,-flame.height*.5);
   // Tongues of flame trailing off the feather tips.
   for(let i=0;i<9;i++){
    const u=((f*.11+i/9)%1),k=i/8,tx=-q.length*(.25+.55*u)+Math.sin(i*4.1+f*.4)*3,ty=(k-.5)*q.height*.8*(1-u*.4);
    const r=(5+7*(1-u))*(q.height/66);
    const fl=c.createRadialGradient(tx,ty,0,tx,ty,r);
    fl.addColorStop(0,`rgba(255,235,150,${.85*(1-u)})`);fl.addColorStop(.5,`rgba(255,120,25,${.6*(1-u)})`);fl.addColorStop(1,'rgba(220,40,10,0)');
    c.fillStyle=fl;c.beginPath();c.arc(tx,ty,r,0,Math.PI*2);c.fill();
   }
   c.restore();continue;
  }
  if(q.kind==='feather'||q.kind==='stuck'){
   const ang=q.kind==='stuck'?(q.ang??-1.2):Math.atan2(-q.vy,q.vx);
   const alpha=q.kind==='stuck'?Math.max(0,(q.until-f)/40):1;
   c.save();c.translate(x,y);c.rotate(ang);c.globalAlpha*=alpha;
   c.fillStyle='#b4421a';c.beginPath();c.ellipse(-8,0,16,3.6,0,0,Math.PI*2);c.fill();
   c.fillStyle='#f6a04a';c.beginPath();c.ellipse(-4,0,10,1.6,0,0,Math.PI*2);c.fill();
   c.strokeStyle='#fff6dc';c.lineWidth=1.2;c.beginPath();c.moveTo(6,0);c.lineTo(10,0);c.stroke();
   if(q.kind==='feather'){c.strokeStyle='rgba(255,240,210,.35)';c.lineWidth=2;c.beginPath();c.moveTo(-30,0);c.lineTo(-14,0);c.stroke();}
   c.restore();
  }
 }
 // Flamethrower: a pressurised jet from the beak that widens, churns and
 // splashes along the floor, with a white-hot core and smoke at the edges.
 for(const t of flameBirds(g)){
  const m=t.flameBird.move;
  if(t.flameBird.state!=='pass'&&!(m?.id==='hifuri'&&t.flameBird.state==='recover'&&f-(m.endAt??f)<6))continue;
  const j=flameJet(t),x0=j.x0-offset,y0=FLOOR-j.y0,x1=j.x1-offset,y1=FLOOR-j.y1;
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
  const fade=t.flameBird.state==='recover'?1-(f-(m.endAt??f))/6:1;
  c.save();
  // Smoke first, underneath.
  for(let k=0;k<10;k++){
   const u=((f*.045+k*.1)%1),r=10+u*30,px=x0+dx*u+nx*Math.sin(k*3.1+f*.2)*r*.6,py=y0+dy*u+ny*Math.sin(k*1.7+f*.2)*r*.6-u*10;
   c.fillStyle=`rgba(60,40,35,${.22*(1-u)*fade})`;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
  }
  // Turbulent flame body: puffs racing down the jet, growing and cooling.
  // Drawn opaque so it reads as fire on a bright sky, not a white beam.
  for(let k=0;k<34;k++){
   const u=((f*.08+k/34)%1),spread=5+u*30,wob=Math.sin(k*7.3+f*.55)*spread*.8;
   const px=x0+dx*u+nx*wob,py=y0+dy*u+ny*wob-u*u*8,r=7+u*24;
   const outer=u<.25?'255,170,50':u<.6?'240,95,20':'190,45,12';
   const grad=c.createRadialGradient(px,py,0,px,py,r);
   grad.addColorStop(0,`rgba(255,${200-u*90},${90-u*60},${(.9-.35*u)*fade})`);
   grad.addColorStop(.55,`rgba(${outer},${(.75-.4*u)*fade})`);grad.addColorStop(1,`rgba(${outer},0)`);
   c.fillStyle=grad;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
  }
  c.globalCompositeOperation='lighter';
  // Hot core along the first half of the jet.
  const core=c.createLinearGradient(x0,y0,x0+dx*.55,y0+dy*.55);
  core.addColorStop(0,`rgba(255,250,200,${.85*fade})`);core.addColorStop(1,'rgba(255,190,70,0)');
  c.strokeStyle=core;c.lineCap='round';c.lineWidth=9;
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+dx*.55,y0+dy*.55);c.stroke();
  // Muzzle flare at the beak.
  const flare=c.createRadialGradient(x0,y0,0,x0,y0,18);
  flare.addColorStop(0,`rgba(255,250,220,${.9*fade})`);flare.addColorStop(1,'rgba(255,150,40,0)');
  c.fillStyle=flare;c.beginPath();c.arc(x0,y0,18,0,Math.PI*2);c.fill();
  // Splash where the jet hits the floor, rolling forward.
  for(let k=0;k<7;k++){
   const u=((f*.12+k/7)%1),sx=x1+j.dir*u*46+Math.sin(k*5+f*.3)*6,sy=y1-4-u*16,r=8+u*12;
   const grad=c.createRadialGradient(sx,sy,0,sx,sy,r);
   grad.addColorStop(0,`rgba(255,200,80,${.7*(1-u)*fade})`);grad.addColorStop(1,'rgba(240,70,15,0)');
   c.fillStyle=grad;c.beginPath();c.arc(sx,sy,r,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 c.restore();
}
if(typeof module!=='undefined')module.exports={FLAME_BIRD};
