// Visual-only selection and gear rig for Ishimori / Statue Guardian.
const STATUE_GUARDIAN_ATLAS={ready:false,manifest:null,images:null,cache:new Map()};
let statueGuardianAtlasLoading;
function loadStatueGuardianArt(){
 if(typeof Image==='undefined')return Promise.resolve(STATUE_GUARDIAN_ATLAS);
 if(statueGuardianAtlasLoading)return statueGuardianAtlasLoading;
 const base='assets/statue-guardian/';
 statueGuardianAtlasLoading=(async()=>{try{
  const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
  const manifest=await r.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok([name,im]);im.onerror=()=>no(Error(m.file));im.src=base+m.file;})));
  Object.assign(STATUE_GUARDIAN_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
 }catch(err){console.warn('Statue Guardian atlas unavailable; using legacy art',err.message);statueGuardianAtlasLoading=null;}return STATUE_GUARDIAN_ATLAS;})();
 return statueGuardianAtlasLoading;
}
function statueGuardianDrawing(g,e){
 const s=e.guardian,f=g.frame,m=s.move,c=STATUE_GUARDIAN;
 const cel=(name,index)=>({name,index:clamp(Math.floor(index),0,11)});
 const range=(name,lo,hi,a,d)=>cel(name,lo+clamp(Math.floor(a*(hi-lo+1)/Math.max(1,d)),0,hi-lo));
 if(s.death!==undefined)return range('defeat',0,11,f-s.death,60);
 if(s.state==='dormant')return cel('awaken',0);
 if(s.state==='awakening')return range('awaken',0,11,f-s.awakeStarted,c.awake);
 if(m?.id!=='ground'&&s.kneelEnd>f){
  const remaining=s.kneelEnd-f,age=f-s.kneelStart;
  if(remaining<=c.storm.stand)return range('rise',0,11,c.storm.stand-remaining,c.storm.stand);
  return age<40?range('kneel',0,7,age,40):cel('kneel',8+Math.floor((age-40)/8)%4);
 }
 if(m){
  const id=(index)=>m.id==='slash'?['slash','slashDown','slashUp'][index]:m.id;
  const recovery=name=>STATUE_GUARDIAN_ATLAS.manifest?.moves[name].recover??[name==='slashDown'?9:8,11];
  const part=m.windows.find(w=>f<w.end);
  if(part){
   const name=id(part.index),spec=STATUE_GUARDIAN_ATLAS.manifest?.moves[name];
   const tell=spec?.tell??[0,name==='slash'||name==='slashDown'||name==='ground'||name==='stomp'?4:3];
   const active=spec?.active??[tell[1]+1,7];
   const prev=m.windows[part.index-1],start=prev?.end??m.start;
   if(f<part.start){
    // The next slash tell includes four follow-through ticks of the previous
    // stroke. Actual contact times and inter-hit delay are unchanged.
    const transition=prev?4:0;
    if(prev&&f<start+transition)return range(id(part.index-1),...recovery(id(part.index-1)),f-start,transition);
    return range(name,...tell,f-start-transition,part.start-start-transition);
   }
   return range(name,...active,f-part.start,part.end-part.start);
  }
  const last=m.windows.at(-1);
  return range(id(last.index),...recovery(id(last.index)),f-last.end,m.end-last.end);
 }
 if(s.broken>f)return range('break',0,11,f-(s.breakStart??f),c.block.broken);
 if(s.stagger>f)return range('hurt',0,11,f-(s.staggerStart??f),s.stagger-(s.staggerStart??f));
 if(g.manipulation?.candidate?.object===e&&guardianWeaponType(g.manipulation.candidate.type))
  return range('break',0,5,f-g.manipulation.start,c.disarm.hold);
 if(s.turn)return range('turn',0,11,f-s.turn.start,s.turn.end-s.turn.start);
 if(s.guardHit!=null&&f-s.guardHit>=0&&f-s.guardHit<12)return range('shield',0,3,f-s.guardHit,12);
 if(s.state==='walk')return cel('walk',Math.floor(e.distance/10)%12);
 return cel('idle',Math.floor(f/7)%12);
}
function statueGuardianAtlasKey(g,e){
 const a=STATUE_GUARDIAN_ATLAS;if(!a.ready)return null;
 const draw=statueGuardianDrawing(g,e),m=a.manifest.moves[draw.name],i=draw.index,tag=draw.name+':'+i;
 if(a.cache.has(tag))return a.cache.get(tag);
 const [w,h]=a.manifest.cell,[l,t,r,b]=m.bounds[i],im=document.createElement('canvas');
 im.width=r-l;im.height=b-t;im.getContext('2d').drawImage(a.images[draw.name],i%m.cols*w+l,Math.floor(i/m.cols)*h+t,r-l,b-t,0,0,r-l,b-t);
 const key={image:im,scale:a.manifest.scale,px:a.manifest.centerX-l,py:a.manifest.baseline-t,draw,
  attachment:m.attachments[i],cx:a.manifest.centerX,baseline:a.manifest.baseline};
 a.cache.set(tag,key);return key;
}
function statueGuardianGear(g,e,key){
 const a=key.attachment,dying=key.draw.name==='defeat',collapsed=dying&&key.draw.index>=6;
 // The shield's quarter-health loss and both independent Magnetic equipment
 // flags are consulted directly. No equipment sprites are baked into body art.
 return {sword:e.guardian.sword,shield:guardianShield(e),collapsed,grip:[a.grip[0]-key.cx,a.grip[1]-key.baseline],
  wrist:[a.wrist[0]-key.cx,a.wrist[1]-key.baseline],angle:a.angle*Math.PI/180};
}
function paintStatueGuardianAtlasBody(c,g,e,key){
 const gear=statueGuardianGear(g,e,key),sword=art.statueGuardian?.sword?.image,shield=art.statueGuardian?.shield?.image;
 const body=()=>c.drawImage(key.image,-key.px,-key.py);
 c.save();c.scale(key.scale,key.scale);body();
 if(gear.shield&&shield){
  const [wx,wy]=gear.wrist,h=144,w=(key.draw.name==='shield'&&key.draw.index>=4&&key.draw.index<=7?67:61);
  c.save();c.translate(gear.collapsed?49:wx-5,gear.collapsed?-17:Math.min(wy+22,-h/2-1));c.rotate(gear.collapsed?1.25:key.draw.name==='shield'&&key.draw.index>=4&&key.draw.index<=7?-.16:-.10);
  c.drawImage(shield,-w/2,-h/2,w,h);c.restore();
 }
 if(gear.sword&&sword){
  const [gx,gy]=gear.collapsed?[-37,-13]:gear.grip,h=172,w=h*sword.width/sword.height,pivot=h*.14;
  // Prevent a held sword from clipping through the floor during kneels or
  // overhead-to-ground impact; rotate about the actual right fist.
  let angle=gear.collapsed?-1.53:gear.angle;
  if(gy+(h-pivot)*Math.cos(angle)>-1)angle=(Math.sign(angle)||1)*Math.acos(clamp((-1-gy)/(h-pivot),-1,1));
  c.save();c.translate(gx,gy);c.rotate(angle);c.drawImage(sword,-w/2,-pivot,w,h);c.restore();
  if(!gear.collapsed){
   // Composite the original stone fist over the hilt. The blade and bronze
   // crossguard remain visible, instead of passing through the closed fingers.
   c.save();c.beginPath();c.ellipse(gx,gy,8,10,0,0,Math.PI*2);c.clip();body();c.restore();
  }
 }
 c.restore();
}
