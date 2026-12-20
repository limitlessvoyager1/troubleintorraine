// Sunny Glade: manifest-backed, right-facing Ringo Oni animation art.
const RINGO_ONI_ATLAS={ready:false,manifest:null,images:null};
let ringoOniLoading;
function loadRingoOniArt(){
 if(typeof Image==='undefined')return Promise.resolve(RINGO_ONI_ATLAS);
 if(ringoOniLoading)return ringoOniLoading;
 const base='assets/ringo-oni/';
 ringoOniLoading=(async()=>{
  try{
   const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');
   const manifest=await res.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const image=new Image();image.onload=()=>ok([name,image]);image.onerror=()=>no(Error(m.file));image.src=base+m.file;})));
   Object.assign(RINGO_ONI_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
  }catch(err){console.warn('Ringo Oni atlas unavailable; using existing poses',err.message);ringoOniLoading=null;}
  return RINGO_ONI_ATLAS;
 })();
 return ringoOniLoading;
}
// The ranges match the art manifest. Gameplay ticks and damage remain in updateRingoMove.
const RINGO_ATLAS_RANGES={thrash:{tell:[0,5],active:[6,17],recover:[18,23]},fruit:{tell:[0,5],active:[6,9],recover:[10,13]},sap:{tell:[0,5],active:[6,10],recover:[11,15]},spear:{tell:[0,5],active:[6,15],hold:[16,27],recover:[28,39]}};
function ringoOniDrawing(t,f){
 const ai=t.tree,m=ai.move,c=RINGO_ONI,age=f-(m?.start??f);
 const cel=(name,index)=>({name,index}),span=(age,duration,n=12)=>clamp(Math.floor(age*n/Math.max(1,duration)),0,n-1);
 const range=(name,phase,age,duration)=>{const r=RINGO_ONI_ATLAS.manifest?.moves[name]?.[phase]??RINGO_ATLAS_RANGES[name][phase];return cel(name,r[0]+span(age,duration,r[1]-r[0]+1));};
 if(t.hp<=0)return cel('defeat',span(f-(ai.death??t.defeatAt??f),34));
 if(ringoDazed(t,f)){
  const left=Math.max(ai.dazeUntil??0,t.down)-f,elapsed=f-(ai.dazeStart??f);
  if(left<=REACTION_RECOVERY)return cel('rise',span(REACTION_RECOVERY-left,REACTION_RECOVERY));
  if(elapsed<12)return cel('daze',span(elapsed,12));
  return cel('dazed',Math.floor((elapsed-12)/3)%12);
 }
 if(t.frozenUntil>f)return cel('frozen',span(f-(t.lastIceFreeze??f),24));
 if(ai.staggerEnd>f)return cel('stagger',span(f-(ai.staggerAt??f),(ai.staggerEnd-(ai.staggerAt??f))));
 if(m&&RINGO_ATLAS_RANGES[m.id]){
  const q=c[m.id],id=m.id;
  if(age<q.tell)return range(id,'tell',age,q.tell);
  const step=age-q.tell;
  if(id==='thrash'){
   if(step<q.active){const beat=Math.floor(step/q.interval),part=span(step%q.interval,q.interval,6);return cel(id,6+beat%2*6+part);}
   return range(id,'recover',step-q.active,q.recover);
  }
  if(id==='fruit'){
   let part=step;
   if(m.count===2&&step>=q.throw&&step<q.volleyGap)return range(id,'tell',step-q.throw,q.volleyGap-q.throw);
   if(m.count===2&&step>=q.volleyGap)part-=q.volleyGap;
   return part<4?range(id,'active',part,4):range(id,'recover',part-4,4);
  }
  if(id==='sap')return step<5?range(id,'active',step,5):range(id,'recover',step-5,q.spit-5);
  if(step<q.extend)return range(id,'active',step,q.extend);
  if(step<q.extend+q.hold)return range(id,'hold',step-q.extend,q.hold);
  return range(id,'recover',step-q.extend-q.hold,q.retract);
 }
 if(ai.turn)return cel('turn',span(f-ai.turn.start,c.turn));
 if(f-(t.hurtAt??-Infinity)>=0&&f-(t.hurtAt??-Infinity)<12)return cel('hurt',span(f-t.hurtAt,12,6));
 if(ai.state==='lumber'&&Math.abs(t.speed)>1)return cel('walk',Math.floor(t.distance/7)%12);
 if(t.fireBurn?.until>f)return cel('burn',Math.floor(f/3)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function ringoVisualFace(t){
 const m=t.tree.move;
 return m&&['fruit','sap','spear'].includes(m.id)?m.visualDir??m.dir??t.face:t.face;
}
function ringoAtlasAnchor(t,f,key,face=ringoVisualFace(t),draw=ringoOniDrawing(t,f)){
 const a=RINGO_ONI_ATLAS.manifest,m=a?.moves[draw.name],pt=m?.anchors?.[draw.index]?.[key];
 return pt?[(pt[0]-(m.centerX??a.centerX))*a.scale*face,(pt[1]-(m.baseline??a.baseline))*a.scale]:null;
}
// Attach render-only muzzle offsets to a launched seed. The simulated trajectory,
// combat reach, fuse and collision position are not changed.
function registerRingoSeed(t,seed,f){
 const key=seed.kind==='fruit'?'near':'mouth',anchor=ringoAtlasAnchor(t,f,key,seed.dir);
 if(anchor){seed.drawDx=t.x+anchor[0]-seed.x;seed.drawDy=t.y-anchor[1]-seed.y-(seed.kind==='fruit'?10:0);seed.drawAt=f;}
}
function paintRingoOniAtlas(c,g,t,x,y,shadow){
 if(!RINGO_ONI_ATLAS.ready)return false;
 const ai=t.tree,m=ai.move,f=g.frame,draw=ringoOniDrawing(t,f),a=RINGO_ONI_ATLAS.manifest,move=a.moves[draw.name],im=RINGO_ONI_ATLAS.images[draw.name],sc=a.scale,[w,h]=move.cell??a.cell,face=ringoVisualFace(t);
 const dead=draw.name==='defeat',dazed=['daze','dazed','rise'].includes(draw.name),phase=dead?clamp((f-(ai.death??f))/34,0,1):0;
 if(shadow)ellipse(c,x,FLOOR+5,91+phase*26,7,'#332d215d');
 const anchor=key=>{const pt=ringoAtlasAnchor(t,f,key,face,draw);return [x+pt[0],y+pt[1]];};
 // The magical branch can span up to half the viewport. Render that dynamic
 // extension separately, from the registered animated hand to the actual hit tip.
 if(m?.id==='spear'&&m.tip!==undefined&&!dead&&!dazed){
  const q=RINGO_ONI.spear,age=f-m.start,settle=clamp((age-q.tell-q.extend-q.hold)/q.retract,0,1),joint=anchor('near');
  paintRingoBranch(c,joint[0],joint[1],m.tip-(t.x-x),y-q.height-(1-clamp((age-q.tell+1)/5,0,1))*25-settle*25,m.dir,g.visualFrame);
 }
 c.save();c.translate(x,y);c.scale(face,1);
 if(dazed)c.filter='brightness(.88) saturate(.80)';
 else if(draw.name==='frozen')c.filter='saturate(.48) brightness(1.24)';
 else if(t.flash>f&&!dead)c.filter='brightness(1.31)';
 // A small cross-fade on slower locomotion keeps root and foliage movement
 // continuous. Attack contacts always display their exact registered drawing.
 const prev=ringoOniDrawing(t,f-1),blend=['idle','walk','dazed','burn'].includes(draw.name)&&prev.name===draw.name&&prev.index!==draw.index;
 const paintCel=(index)=>c.drawImage(im,index%move.cols*w,Math.floor(index/move.cols)*h,w,h,-(move.centerX??a.centerX)*sc,-(move.baseline??a.baseline)*sc,w*sc,h*sc);
 if(blend){c.save();c.globalAlpha*=.18;paintCel(prev.index);c.restore();}
 paintCel(draw.index);c.restore();
 if(dazed&&!dead){
  const [cx,cy]=anchor('crown'),time=g.visualFrame*.17;
  for(let i=0;i<3;i++){const ang=time+i*2.094,sx=cx+Math.cos(ang)*56,sy=cy-5+Math.sin(ang)*9;
   const star=Array.from({length:10},(_,j)=>{const theta=j*Math.PI/5+g.visualFrame*.065,r=j%2?3:8;return [sx+Math.cos(theta)*r,sy+Math.sin(theta)*r];});poly(c,star,'#fff0a3b8',1,'#ffcd51eb');
  }
 }
 if(draw.name==='fruit'&&draw.index>=2&&draw.index<=5&&ai.fruit>0){const [hx,hy]=anchor('near');paintRingoApple(c,hx+face*6,hy-6,11,f-(m?.start??f),true);}
 if(draw.name==='sap'&&draw.index<6){
  const [mx,my]=anchor('mouth'),u=clamp((f-m.start)/RINGO_ONI.sap.tell,0,1);
  for(let i=0;i<7;i++){const a=(g.visualFrame*.086+i*.155)%1;ellipse(c,mx+(i-3)*5,my+a*24,2.8+a*3,2+a*2,rgb('255,180,51',u*(1-a*.53)));}
 }
 if(!dead)paintElementHits(c,t,f,x,y,(dx,dy)=>[x+dx*1.38,y+dy*1.38],g.ragingFlames);
 return true;
}
