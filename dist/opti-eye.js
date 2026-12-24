const OPTI_EYE_HEIGHT=68;
const OPTI_EYE_SCALE=OPTI_EYE_HEIGHT/55;
const OPTI_EYE={hp:74,radius:Math.round(26*OPTI_EYE_SCALE),amnesia:360,flinch:32,repairLimit:20};
const OPTI_EYE_ART=Object.fromEntries(['idle','open','closed'].map(pose=>[pose,{src:'assets/opti-eye-'+pose+'.webp'}]));
const OPTI_ATTACKS={
 laser:{tell:27,active:10,recover:19,cooldown:93,damage:8,label:'Red laser'},
 amnesia:{tell:43,active:9,recover:32,cooldown:250,damage:5,label:'Amnesia beam'},
 sweep:{tell:45,active:57,recover:56,cooldown:300,damage:21,label:'Overhead beam'},
 shield:{tell:0,active:44,recover:12,cooldown:180,label:'Shutter block'},
 repair:{tell:0,active:138,recover:30,cooldown:415,label:'Repair program'}
};
// Registered, right-facing mechanical cels. Load atomically so a partial failure
// cannot leave the encounter without a sprite; legacy poses remain the fallback.
const OPTI_ATLAS={manifest:null,images:null,ready:false};
let optiArtLoad;
function loadOptiEyeArt(){
 if(typeof Image==='undefined')return Promise.resolve(OPTI_ATLAS);
 if(optiArtLoad)return optiArtLoad;
 const base='assets/opti-eye/';
 const load=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
 optiArtLoad=(async()=>{
  try{
   const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
   const m=await r.json(),images=await Promise.all(Object.entries(m.moves).map(async ([k,v])=>[k,await load(v.file)]));
   Object.assign(OPTI_ATLAS,{manifest:m,images:Object.fromEntries(images),ready:true});
  }catch(err){console.warn('Opti-Eye atlas unavailable; using legacy art',err.message);optiArtLoad=null;}
  return OPTI_ATLAS;
 })();return optiArtLoad;
}
const optiCelSpan=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
function optiEyeDrawing(g,e){
 const a=e.optiEye,m=a.move,f=g.frame;
 const cel=(name,index)=>({name,index});
 const seq=(name,age,duration,count=12)=>cel(name,optiCelSpan([0,count-1],age,duration));
 if(!e.hp)return seq('defeat',f-(e.defeatAt??a.deathAt??f),44);
 if(e.frozenUntil>f)return seq('frozen',f-(a.freezeAt??f),20);
 if(m){
  const def=OPTI_ATTACKS[m.id],spec=OPTI_ATLAS.manifest?.moves[m.id]??(m.id==='sweep'?{tell:[0,5],active:[6,17],recover:[18,23]}:
   ['shield','repair'].includes(m.id)?{active:[0,11],recover:[12,17]}:{tell:[0,4],active:[5,7],recover:[8,11]});
  const age=f-m.at,t=age-def.tell;
  if(t<0)return cel(m.id,optiCelSpan(spec.tell,age,def.tell));
  if(t<def.active)return cel(m.id,optiCelSpan(spec.active,t,def.active));
  return cel(m.id,optiCelSpan(spec.recover,t-def.active,def.recover));
 }
 if(e.stagger>f||f-(e.hurtAt??-Infinity)<12||e.flash>f)return seq('hurt',f-(e.hurtAt??a.hurtAt??f),12,6);
 if(f-(a.reopenAt??-Infinity)<12)return seq('reopen',f-a.reopenAt,12);
 if(f-(a.flightAt??-Infinity)<2)return cel('flight',Math.floor(f/3)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function paintOptiEyeAtlas(c,g,e,x,y,fade){
 if(!OPTI_ATLAS.ready)return false;
 const d=optiEyeDrawing(g,e),m=OPTI_ATLAS.manifest,v=m.moves[d.name],im=OPTI_ATLAS.images[d.name];
 if(!im||!v)return false;
 const [w,h]=m.cell,s=m.scale??OPTI_EYE_HEIGHT/m.idleHeight;
 c.save();c.translate(x,y-OPTI_EYE_HEIGHT/2);c.scale(e.face,1);c.globalAlpha*=fade;
 if(e.frozenUntil>g.frame)c.filter='saturate(.5) hue-rotate(165deg) brightness(1.25)';
 else if(e.flash>g.frame)c.filter='brightness(1.45)';
 c.drawImage(im,(d.index%v.cols)*w,Math.floor(d.index/v.cols)*h,w,h,-m.centerX*s,-m.baseline*s,w*s,h*s);
 c.restore();return true;
}
const OPTI_LOCKS=['combo','special','dash','dodge','items'];
const OPTI_LABEL={combo:'Normal combo',special:'Special moves',dash:'Dash',dodge:'Dodge',items:'Items'};

function makeOptiEye(g,x,y=109){
 return {...freshActor(x,OPTI_EYE.hp,-1),kind:'Opti-eye',y,floorY:0,hasAxe:false,elementRules:true,
  optiEye:{ready:g.frame+74,cooldown:{},move:null,cruiseAt:g.frame,target:null,lastPlayerMove:null,repeat:0}};
}
function optiEyePose(g,e){
 const m=e.optiEye.move;
 if(!e.hp)return 'closed';
 if(!m)return 'idle';
 const age=g.frame-m.at,def=OPTI_ATTACKS[m.id];
 if(['shield','repair','sweep'].includes(m.id))return 'closed';
 return age>=5&&age<def.tell+def.active?'open':'idle';
}
function optiEyeIncoming(g,e,element,dir){
 const pose=optiEyePose(g,e);
 const rear=dir?Math.sign(dir)===e.face:(g.p.x-e.x)*e.face<0;
 return {
  blocked:pose==='closed'&&!rear,
  // Open eye: a weak spot for every hit, and weak to magnetism.
  factor:pose==='open'?1.25*(element==='magnetic'?1.5:1):1,
  rear
 };
}
function optiEyeDamaged(g,e,amount,hit){
 const a=e.optiEye,m=a.move;
 if(!m||m.id!=='repair'||!hit.rear)return;
 m.rearDamage=(m.rearDamage??0)+amount;
 if(m.rearDamage>=OPTI_EYE.repairLimit){
  a.move=null;a.reopenAt=g.frame;a.ready=g.frame+38;g.sound?.('guardJam');g.log('Opti-eye repair interrupted');
 }
}

function optiAmnesiaLocked(g,action){
 const a=g.p.optiAmnesia;
 return a?.lock===action&&g.frame<a.until;
}
function optiInputBlocked(g,kind){
 return optiAmnesiaLocked(g,kind)||(kind==='unique'&&optiAmnesiaLocked(g,'items')&&g.currentGem()==='magnetic');
}
function applyOptiAmnesia(g,lock){
 const p=g.p,f=g.frame;
 const available=OPTI_LOCKS.filter(k=>k!==p.optiAmnesia?.lock||!optiAmnesiaLocked(g,k));
 const chosen=lock??available[Math.floor(Math.random()*available.length)];
 p.optiAmnesia={lock:chosen,at:f,until:f+OPTI_EYE.amnesia};
 p.stagger=Math.max(p.stagger,f+OPTI_EYE.flinch);
 p.move=null;p.recoil=0;g.chargeGesture=null;g.comboLink=null;
 g.cancelManipulation();
 g.log('Amnesia · '+OPTI_LABEL[chosen]+' unavailable');
}

function optiEyeObserve(g,e){
 const a=e.optiEye,m=g.p.move;
 if(!m||m===a.lastPlayerMove)return;
 a.lastPlayerMove=m;
 a.repeat=m.id===a.lastId?Math.min(5,a.repeat+1):0;
 a.lastId=m.id;
}
function optiEyePlan(g,e){
 const p=g.p,a=e.optiEye,f=g.frame,dx=p.x-e.x,gap=Math.abs(dx);
 const ready=id=>(a.cooldown[id]??0)<=f;
 if(e.hp<e.max*.57&&ready('repair')&&gap>330)return 'repair';
 if(gap<151&&dx*e.face>0&&p.move&&ready('shield'))return 'shield';
 if(gap<270&&ready('sweep')&&(a.last==='shield'||a.last==='laser'||p.y>38))return 'sweep';
 if(gap>=123&&gap<=480&&ready('amnesia')&&!(p.optiAmnesia?.until>f)&&
    (a.repeat>=1||g.input.guard||a.last==='laser'))return 'amnesia';
 if(gap<=545&&ready('laser'))return 'laser';
 if(gap<300&&ready('sweep'))return 'sweep';
 return null;
}
function startOptiEyeMove(g,e,id){
 const a=e.optiEye,p=g.p,def=OPTI_ATTACKS[id];
 if(a.move||!def||!e.hp)return;
 const side=Math.sign(p.x-e.x)||e.face;
 e.face=side;
 const m=a.move={id,at:g.frame,aimX:p.x,aimY:p.y+67,from:e.x,dir:side,hit:false};
 a.last=id;a.cooldown[id]=g.frame+def.cooldown;
 if(id==='sweep'){
  const left=W+35,right=ARENA_END-35;
  m.end=clamp(p.x+side*200,left,right);
  m.dir=Math.sign(m.end-e.x)||side;
 }
 g.sound?.(id==='repair'?'guardSteam':id==='shield'?'statueClang':'guardWhir');
 return m;
}
function optiEyeMoveTo(e,x,y,speed){
 const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy)||1;
 const step=Math.min(d,speed);
 e.x+=dx/d*step;e.y+=dy/d*step;
}
function optiEyeAim(e,m){
 const x=e.x+e.face*10*OPTI_EYE_SCALE,y=e.y+29*OPTI_EYE_SCALE,dx=m.aimX-x,dy=m.aimY-y,len=Math.hypot(dx,dy)||1;
 return {x,y,vx:dx/len,vy:dy/len};
}
function optiEyeHit(g,e,m,qx,qy,dx,dy){
 const p=g.p;
 if(m.hit||!p.hp)return;
 const hit=segmentBoxEntry(qx,qy,dx,dy,p.x-25,p.x+25,p.y+5,p.y+127);
 if(hit===null)return;
 const cover=g.coverContact(qx,qy,dx,dy);
 const obstacle=g.earthBarrier(qx,qx+dx,qy);
 if(cover!==null&&cover<hit||obstacle&&Math.abs(obstacle.x-qx)<Math.abs(dx*hit))return;
 const def=OPTI_ATTACKS[m.id],hp=p.hp,hurt=p.hurtAt,dir=Math.sign(dx)||Math.sign(p.x-e.x)||e.face;
 m.hit=true;
 g.applyDamage('hero',def.damage,m.id==='sweep'?410:145,dir,'Opti-eye · '+def.label,m.id==='sweep'?118:0,'normal',0,
  {owner:e,projectileType:'energy'});
 if(m.id==='amnesia'&&(p.hp<hp||p.hurtAt!==hurt)&&p.hp&&p.guardState?.blockAt!==g.frame)applyOptiAmnesia(g);
}
function tickOptiEyeMove(g,e,m){
 const a=e.optiEye,p=g.p,f=g.frame,def=OPTI_ATTACKS[m.id],age=f-m.at,active=age-def.tell;
 if(active>=def.active+def.recover){
  if(['shield','repair','sweep'].includes(m.id))a.reopenAt=f;
  a.move=null;a.target=null;a.ready=f+12;return;
 }
 if(m.id==='repair'){
  if(active<def.active&&age%15===0&&age>=15)e.hp=Math.min(e.max,e.hp+4);
  return;
 }
 if(m.id==='shield')return;
 if(m.id==='sweep'){
  if(active<0){
   optiEyeMoveTo(e,m.from,258,8);
  }else if(active<def.active){
   if(active===0)g.sound?.('ruinsFlame');
   e.x=m.from+(m.end-m.from)*(active+1)/def.active;
   e.y=258;
   optiEyeHit(g,e,m,clamp(p.x,e.x-22,e.x+22),e.y-2,0,-e.y);
  }else{
   const settle=clamp((active-def.active+1)/12,0,1);
   e.y=258+(116-258)*settle*(2-settle);
  }
  return;
 }
 if(active<0&&age<def.tell-10){
  m.aimX=p.x;m.aimY=p.y+67;
 }
 if(active>=0&&active<def.active){
  if(active===0)g.sound?.(m.id==='laser'?'guardLaser':'guardJam');
  const q=optiEyeAim(e,m),range=m.id==='laser'?715:530;
  optiEyeHit(g,e,m,q.x,q.y,q.vx*range,q.vy*range);
 }
}
function updateOptiEye(g,e){
 const a=e.optiEye,p=g.p,f=g.frame;
 if(!e.hp){a.deathAt??=f;a.move=null;g.physics(e,W+35,ARENA_END-35);return;}
 // Closed-shell moves tolerate shallow rear hits; the repair threshold handles its own interrupt.
 if(e.frozenUntil>f||optiEyePose(g,e)!=='closed'&&e.down>f){
  if(e.frozenUntil>f)a.freezeAt??=f;
  a.move=null;a.ready=f+22;
  if(e.frozenUntil<=f)g.physics(e,W+35,ARENA_END-35);
  return;
 }
 if(a.freezeAt!==undefined){a.freezeAt=undefined;a.reopenAt=f;}
 if(a.move){tickOptiEyeMove(g,e,a.move);return;}
 if(g.options.ai==='idle'||!p.hp)return;
 if(e.stagger>f)return;
 optiEyeObserve(g,e);
 const oldX=e.x,oldY=e.y;
 const dx=p.x-e.x,gap=Math.abs(dx),repair=e.hp<e.max*.57&&(a.cooldown.repair??0)<=f;
 e.face=Math.sign(dx)||e.face;
 const id=f>=a.ready?optiEyePlan(g,e):null;
 if(id&&(!repair||gap>330||id==='shield'&&gap<110)){startOptiEyeMove(g,e,id);return;}
 if(repair&&gap<=330){
  const retreat=p.x<W*1.5?ARENA_END-72:W+72;
  optiEyeMoveTo(e,retreat,123,9.3);
 }else{
  if(f>=a.cruiseAt||!a.target){
   a.target={x:clamp(p.x+(Math.random()<.54?-1:1)*(205+Math.random()*180),W+56,ARENA_END-56),y:62+Math.random()*114};
   a.cruiseAt=f+24+Math.floor(Math.random()*20);
  }
  optiEyeMoveTo(e,a.target.x,a.target.y,6.8);
 }
 if(Math.hypot(e.x-oldX,e.y-oldY)>.2)a.flightAt=f;
}

function paintOptiBeamColumn(c,x,top,bottom,f,tell=false){
 const half=tell?10:29;
 const glow=c.createLinearGradient(x-half,0,x+half,0);
 glow.addColorStop(0,'#2b8dff00');glow.addColorStop(.21,'#89d4ff57');
 glow.addColorStop(.43,'#e1faffef');glow.addColorStop(.57,'#ffffff');
 glow.addColorStop(.81,'#7ebeffa5');glow.addColorStop(1,'#2b8dff00');
 c.save();c.globalAlpha=tell?.35:1;
 c.fillStyle=glow;
 c.beginPath();c.moveTo(x-half*.72,top);c.lineTo(x+half*.72,top);
 c.lineTo(x+half,bottom);c.lineTo(x-half,bottom);c.closePath();c.fill();
 if(!tell){
  for(let i=0;i<12;i++){
   const u=(f*.088+i*.175)%1,dx=Math.sin(i*9.5+f*.08)*(5+i%4*4);
   const y=top+(bottom-top)*u;
   stroke(c,x+dx,y,x+dx*.92,Math.min(bottom,y+19+i%5*5),'#d0f7ff8f',.7+i%3*.45);
  }
  ellipse(c,x,bottom,37+3*Math.sin(f*.6),9,'#94d9ff65');
  ellipse(c,x,bottom,25,5,'#eeffffe5');
 }
 c.restore();
}
function paintOptiEye(c,g,offset,e){
 const a=e.optiEye,m=a.move,f=g.frame,x=e.x-offset,ground=FLOOR-e.floorY,y=FLOOR-e.y;
 const pose=optiEyePose(g,e),img=art.optiEye?.[pose]?.image;
 if(e.hp||f-(e.defeatAt??f)<45){
  ellipse(c,x,ground+3,16*OPTI_EYE_SCALE+e.y*.024,4,'#10172264');
  const fade=e.hp?1:clamp(1-(f-(e.defeatAt??a.deathAt??f))/45,0,1);
  if(!paintOptiEyeAtlas(c,g,e,x,y,fade)&&img){
   const h=OPTI_EYE_HEIGHT,w=h*img.width/img.height;
   c.save();c.translate(x,y);c.scale(e.face>0?-1:1,1);
   c.globalAlpha=fade;
   if(e.flash>f)c.filter='brightness(1.48)';
   c.drawImage(img,-w/2,-h,w,h);c.restore();
  }
 }
 if(!m||!e.hp)return;
 const def=OPTI_ATTACKS[m.id],age=f-m.at,active=age-def.tell;
 if(m.id==='repair'){
  if(active>=def.active)return;
  c.save();
  // Outline the repair field instead of covering the moving hatch with an opaque glow.
  c.shadowBlur=7;c.shadowColor='#36aaff';c.strokeStyle='rgba(95,202,255,.50)';c.lineWidth=1.5;
  c.beginPath();c.ellipse(x,y-OPTI_EYE_HEIGHT/2,38*OPTI_EYE_SCALE,34*OPTI_EYE_SCALE,0,0,Math.PI*2);c.stroke();
  c.shadowBlur=3;
  for(let i=0;i<6;i++){
   const a0=i*1.04+age*.12;
   ellipse(c,x+Math.cos(a0)*33*OPTI_EYE_SCALE,y+(-28+Math.sin(a0*1.5)*24)*OPTI_EYE_SCALE,1.8,1.8,'#bdecff');
  }
  c.restore();return;
 }
 if(m.id==='sweep'){
  if(active<def.active)paintOptiBeamColumn(c,x,y,FLOOR,f,active<0);
  else if(active<def.active+22)ellipse(c,x,y,10,5,'#a4d6ff4b');
  return;
 }
 if(m.id==='shield'||active>=def.active)return;
 const aim=optiEyeAim(e,m),ax=aim.x-offset,ay=FLOOR-aim.y;
 const range=m.id==='laser'?715:530;
 const tx=ax+aim.vx*range,ty=ay-aim.vy*range;
 if(active<0){
  const color=m.id==='laser'?'#ff3e37':'#ffce5c';
  c.save();c.shadowBlur=14;c.shadowColor=color;
  ellipse(c,ax,ay,5+Math.sin(age*.48)*2.1,5,color);
  c.setLineDash([6,9]);c.globalAlpha=.35;stroke(c,ax,ay,tx,ty,color,1.5);c.restore();
 }else if(m.id==='laser'){
  c.save();c.shadowColor='#ff312b';c.shadowBlur=12;
  stroke(c,ax,ay,tx,ty,'#ef211da6',10);stroke(c,ax,ay,tx,ty,'#ff4538',5);
  stroke(c,ax,ay,tx,ty,'#fff0d4',1.8);c.restore();
 }else{
  c.save();c.shadowBlur=13;c.shadowColor='#ffc53e';
  for(let j=0;j<2;j++)optiSpark(c,ax,ay+j*3,tx,ty+j*4,f+j*5,j?'#fffbd2':'#ffd350',j?1.5:4);
  c.restore();
 }
}
function optiSpark(c,x,y,tx,ty,f,color,width,segments=12){
 let px=x,py=y;
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;
 for(let i=1;i<=segments;i++){
  const t=i/segments,shake=Math.sin(i*14.19+f*.94)*Math.sin(t*Math.PI)*(segments<6?6:15);
  const nx=x+dx*t-dy/len*shake,ny=y+dy*t+dx/len*shake;
  stroke(c,px,py,nx,ny,color,width);px=nx;py=ny;
 }
}
function paintOptiAmnesia(c,g,offset){
 const p=g.p,a=p.optiAmnesia,age=g.frame-(a?.at??-Infinity);
 if(age>=OPTI_EYE.flinch||p.hp<=0)return;
 const x=p.x-offset+p.face*11,y=FLOOR-p.y-136;
 c.save();c.globalAlpha=clamp((OPTI_EYE.flinch-age)/14,0,1);
 c.shadowColor='#ffe649';c.shadowBlur=8;
 for(let i=0;i<7;i++){
  const angle=i*Math.PI/6+Math.sin(age*.19+i)*.15;
  const length=19+Math.sin(age*.67+i*3)*6;
  optiSpark(c,x+Math.cos(angle)*9,y-Math.sin(angle)*9,x+Math.cos(angle)*(19+length),
   y-Math.sin(angle)*(19+length),age+i,'#ffe253',1.5,4);
 }
 c.restore();
}
