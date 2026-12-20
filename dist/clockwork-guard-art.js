// Factory Clockwork Guard — manifest-backed visual states. Heavy units use their own art.
const CLOCKWORK_GUARD_ATLAS={ready:false,manifest:null,images:null};
let clockworkGuardLoading;
function loadClockworkGuardArt(){
 if(typeof Image==='undefined')return Promise.resolve(CLOCKWORK_GUARD_ATLAS);
 if(clockworkGuardLoading)return clockworkGuardLoading;
 const base='assets/clockwork-guard/';
 clockworkGuardLoading=(async()=>{
  try{
   const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');
   const manifest=await res.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok([name,img]);img.onerror=()=>no(Error(m.file));img.src=base+m.file;})));
   Object.assign(CLOCKWORK_GUARD_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
  }catch(err){console.warn('Clockwork Guard atlas unavailable; keeping legacy poses',err.message);clockworkGuardLoading=null;}
  return CLOCKWORK_GUARD_ATLAS;
 })();
 return clockworkGuardLoading;
}
// Identical phase ranges are available while the asynchronous manifest loads.
const CLOCKWORK_GUARD_RANGES={saw:[[0,5],[6,11],[12,17]],punch:[[0,5],[6,11],[12,17]],laser:[[0,4],[5,13],[14,17]],'laser-high':[[0,4],[5,13],[14,17]],hop:[[0,5],[6,17],null]};
function clockworkGuardDrawing(t,frame){
 const ai=t.guardAI,cel=(name,index)=>({name,index});
 const span=(range,age,duration)=>range[0]+clamp(Math.floor(age*(range[1]-range[0]+1)/Math.max(1,duration)),0,range[1]-range[0]);
 const seq=(name,age,duration,n=12)=>cel(name,span([0,n-1],age,duration));
 const phase=(name,k,age,duration)=>{const m=CLOCKWORK_GUARD_ATLAS.manifest?.moves[name],range=m?[m.tell,m.active,m.recover][k]:CLOCKWORK_GUARD_RANGES[name][k];return cel(name,span(range??(m?.active||CLOCKWORK_GUARD_RANGES[name][1]),age,duration));};
 if(t.hp<=0)return seq('defeat',frame-(t.defeatAt??ai.wreckAt??frame),44);
 if(t.frozenUntil>frame)return seq('frozen',frame-(t.lastIceFreeze??frame),24);
 if(t.manipulated||t.magneticCarry||t.tatsumakiCarry||t.tornadoCarry)return cel('lift',Math.floor(frame/4)%12);
 const down=knockdownMotion(t,frame);
 if(down){
  if(down.air)return seq('fall',down.age,15);
  if(t.down-frame<=REACTION_RECOVERY)return cel('rise',clamp(REACTION_RECOVERY-(t.down-frame),0,11));
  if(down.age<15)return seq('fall',down.age,15);
  return cel('down',Math.floor(down.age/5)%12);
 }
 const actions=ai.actions;
 const firing=actions.find(a=>a.id==='laser'&&a.def.windows.some(w=>w.first===frame-a.start));
 const release=actions.find(a=>a.id==='saw'&&a.sawReleaseAt===frame);
 const punch=actions.find(a=>a.id==='punch'),saw=actions.find(a=>a.id==='saw'&&frame-a.start<ai.config.saw.tell+ai.config.saw.active+(a.sawReleaseAt==null?0:Math.max(0,a.sawReleaseAt-a.start-ai.config.saw.tell)));
 const m=firing||release||punch||saw||actions.at(-1)||(t.move?.id==='punch'?t.move:null);
 if(m){
  const id=m.id,name=id==='laser'&&m.high?'laser-high':id;
  const cfg=id==='punch'&&!actions.includes(m)?{tell:m.def.windows[0].first,active:1,recovery:m.def.length-m.def.windows[0].first-1}:ai.config[id];
  if(cfg&&CLOCKWORK_GUARD_RANGES[name]){
   let age=frame-m.start;
   // A shared-saw-spacing delay holds the armed anticipation until the actual shot.
   if(id==='saw'){
    if(age>=cfg.tell&&!m.spent.has(0))return phase(name,0,cfg.tell-1,cfg.tell);
    if(m.sawReleaseAt!=null)age-=Math.max(0,m.sawReleaseAt-m.start-cfg.tell);
   }
   if(age<cfg.tell)return phase(name,0,Math.max(0,age),cfg.tell);
   if(age<cfg.tell+cfg.active)return phase(name,1,age-cfg.tell,cfg.active);
   if(cfg.recovery)return phase(name,2,age-cfg.tell-cfg.active,cfg.recovery);
  }
 }
 if(frame-(t.hurtAt??-Infinity)<12)return seq('hurt',frame-t.hurtAt,12,6);
 if(frame-(ai.walkAt??-Infinity)<2&&Math.abs(t.speed)>10){
  const step=Math.floor(t.distance/7.5)%12,forward=t.speed*t.face>0;
  return cel('walk',forward?step:(12-step)%12);
 }
 return cel('idle',Math.floor(frame/5)%12);
}
function clockworkGuardAtlasPoint(t,frame,name,draw=null){
 if(!CLOCKWORK_GUARD_ATLAS.ready||!t.guardAI||t.guardAI.heavy)return null;
 draw??=clockworkGuardDrawing(t,frame);
 const atlas=CLOCKWORK_GUARD_ATLAS.manifest,move=atlas.moves[draw.name],point=move[name]?.[draw.index];
 if(!point)return null;
 const scale=CLOCKWORK_VISUAL_HEIGHT/atlas.idleHeight,center=move.centerX??atlas.centerX,base=move.baseline??atlas.baseline;
 return {x:t.x+(point[0]-center)*scale*t.face,y:t.y+(base-point[1])*scale};
}
function paintClockworkGuardAtlas(c,t,frame,x,y,draw,flash=false){
 if(!CLOCKWORK_GUARD_ATLAS.ready)return false;
 const m=CLOCKWORK_GUARD_ATLAS.manifest,move=m.moves[draw.name],image=CLOCKWORK_GUARD_ATLAS.images[draw.name];
 const [w,h]=move.cell??m.cell,sc=CLOCKWORK_VISUAL_HEIGHT/m.idleHeight;
 c.save();c.translate(x,y);c.scale(t.face,1);
 if(flash)c.filter='brightness(1.2)';
 if(!t.hp){const age=frame-(t.defeatAt??t.guardAI.wreckAt??frame);const tail=Math.max(44,(t.guardAI.wreckAt??frame)-(t.defeatAt??frame)+14);c.globalAlpha*=clamp((tail+10-age)/10,0,1);}
 c.drawImage(image,draw.index%move.cols*w,Math.floor(draw.index/move.cols)*h,w,h,-(move.centerX??m.centerX)*sc,-(move.baseline??m.baseline)*sc,w*sc,h*sc);
 c.restore();return true;
}
