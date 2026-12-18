/* Kestrels share close combat, but deliberately have different aerial signatures. */
const KESTREL={hp:68,height:146,radius:52,cruise:5.4,fireFrames:108,earthFrames:132,range:140};
const KESTREL_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const KESTREL_POSES=['hover','perch','stare','cruise','turn','climb','wing-tell','wing-left','wing-right','wing-both','recover','exit','flyby','parry','dazed','glint','dive','stuck','hurt','burn','weighted','defeat'];
const KESTREL_ART=Object.fromEntries(['treetops','duskrise'].flatMap(v=>[...KESTREL_POSES,...KESTREL_FORMS.map(f=>'pester-'+f),...(v==='duskrise'?KESTREL_FORMS.map(f=>'impact-'+f):[])].map(p=>[v+'-'+p,{src:'assets/'+v+'-kestrel/'+p+'.png'}])));
const kestrelManifests={};
async function loadKestrelManifests(){
 await Promise.all(['treetops','duskrise'].map(async v=>{
  try{const response=await fetch('assets/'+v+'-kestrel/manifest.json');if(!response.ok)throw Error(response.status);kestrelManifests[v]=await response.json();}catch(e){console.warn('Kestrel atlas manifest',v,e);}
 }));
}
function makeKestrel(g,x){
 return {...freshActor(x,KESTREL.hp,-1),kind:'dwarf',y:136,hasAxe:false,elementRules:true,
  weaknesses:['fire','earth'],resistances:['storm','wind','lightning'],
  kestrel:{variant:'duskrise',ready:g.frame+48,cooldown:{},burnUntil:0,weightUntil:0,lane:1,phase:'cruise',events:[],feathers:[],completed:0,last:null}};
}
function makeTreetopsKestrel(g,x){const t=makeKestrel(g,x);t.kestrel.variant='treetops';return t;}
const kestrelName=t=>t.kestrel?.variant==='treetops'?'Treetops Kestrel':'Duskrise Kestrel';
const kestrelHidden=t=>['away','warning','circle','glint'].includes(t.kestrel?.phase);
const kestrelRoster=g=>g.enemies?.().filter(e=>e.kestrel&&e.hp>0)??(g.kestrels??[]);
const kestrelPaired=g=>kestrelRoster(g).find(t=>['latched','release','impact'].includes(t.kestrel.phase));
const kestrelHeld=(g,except)=>!!(g.p.down>g.frame||g.p.mineWeb||g.ruins?.crocHold||g.ruins?.plantHold||g.ruins?.snakeHold||g.ruins?.bearHold||g.ruins?.spiderHold||g.ruins?.hollowHold||kestrelRoster(g).some(t=>t!==except&&['latched','release','impact'].includes(t.kestrel.phase))||(typeof spiderPaired==='function'&&g.ruins?.mines&&spiderPaired(g)));
const kestrelSignature=id=>id==='flyby'||id==='plunge';
function kestrelEvent(g,t,name,detail={}){const events=t.kestrel.events;events.push({frame:g.frame,name,...detail});if(events.length>150)events.shift();}
function kestrelPhase(g,t,m,phase){m.phase=t.kestrel.phase=phase;m.at=g.frame;kestrelEvent(g,t,phase);}
function kestrelFloor(g,t){return g.kestrelFloor?.(t.x,t.y)??g.ruins?.kestrelPlatformFloor?.(t.x,t.y)??0;}
function kestrelMoveToward(t,x,y,speed){const dx=x-t.x,dy=y-t.y,d=Math.hypot(dx,dy);if(Math.abs(dx)>3)t.face=Math.sign(dx);if(d<=speed){t.x=x;t.y=y;return true;}t.x+=dx/d*speed;t.y+=dy/d*speed;return false;}
function kestrelRelease(g,t,reason='escaped'){
 const a=t.kestrel,m=a.move;if(!m||!['latched','release'].includes(a.phase))return;
 if(a.phase==='release')return;
 kestrelEvent(g,t,'pester-release',{reason,held:g.frame-m.latchAt});m.releaseReason=reason;kestrelPhase(g,t,m,'release');
 g.p.move=null;g.p.stagger=Math.min(g.p.stagger??0,g.frame);g.p.recoil=0;
}
function kestrelPesterInput(g,kind,pressed){
 const t=kestrelPaired(g);if(!t||t.kestrel.phase!=='latched')return false;
 const m=t.kestrel.move;if(!pressed)return ['attack','heavy','jump','special','charge','wind','power','dodge'].includes(kind);
 if(['jump','special','power','charge','wind'].includes(kind)){kestrelRelease(g,t,kind);return true;}
 if(kind==='attack'||kind==='heavy'){m.mash++;if(m.mash>=7)kestrelRelease(g,t,'mash');return true;}
 return false;
}
function kestrelDaze(g,t,frames=90){
 const a=t.kestrel;const m=a.move??{id:'daze'};if(kestrelSignature(m.id)){a.signatureEnd=g.frame;a.last=m.id;a.completed=0;}
 a.move=m;m.until=g.frame+frames;kestrelPhase(g,t,m,'dazed');t.y=Math.max(kestrelFloor(g,t)+12,t.y);g.sound?.('statueClang');
}
function kestrelHurt(g,t,element,damage){
 if(!t.kestrel||!damage)return;
 const a=t.kestrel,f=g.frame;
 for(let i=0;i<5&&a.feathers.length<18;i++)a.feathers.push({x:t.x,y:t.y+84,vx:(Math.random()-.5)*8,vy:1+Math.random()*5,at:f});
 if(!t.hp){if(kestrelSignature(a.move?.id))a.signatureEnd=f;a.move=null;return;}
 if(a.phase==='latched'){kestrelRelease(g,t,'hit');return;}
 if(['cross','dive'].includes(a.phase)&&a.move?.contactAt!==undefined&&Math.abs(f-a.move.contactAt)<=2){kestrelDaze(g,t);return;}
 if(element==='fire'||element==='earth'){
  if(kestrelSignature(a.move?.id)){a.signatureEnd=f;a.last=a.move.id;a.completed=0;}
  a.move=null;a.phase='cruise';a.ready=f+29;t.vy=t.recoil=0;
  if(element==='fire')a.burnUntil=f+KESTREL.fireFrames;
  else{a.weightUntil=f+KESTREL.earthFrames;a.weightX=t.x;}
 }else if(['wing-tell','pester-tell','stare','climb','depart'].includes(a.phase)){finishKestrel(g,t,a.move);a.ready=f+32;a.hurtUntil=f+12;}
}
function kestrelHit(g,t,damage,force,dir,move,knock=false){
 const p=g.p,f=g.frame;if(!p.hp||p.down>f||kestrelHeld(g,t)&&t.kestrel.phase!=='latched')return false;
 const before=p.hp;g.applyDamage('hero',damage,force,dir,move,knock?125:0,'normal',0,t);
 const landed=p.hp<before||g.options?.heroHP&&p.stagger>f;
 if(landed&&knock){p.down=Math.max(p.down??0,f+55);p.move=null;p.stagger=Math.max(p.stagger??0,f+50);p.knockAirborne=p.y>(p.floorY??0)+1;}
 if(landed)kestrelEvent(g,t,'hit',{move,damage:before-p.hp});return landed;
}
function kestrelTarget(g,head=false){return{x:clamp(g.p.x,W+25,2*W-25),y:g.p.y+(head?139:80)};}
function kestrelAvailable(g,t){
 const a=t.kestrel;
 return a.weightUntil<=g.frame&&a.burnUntil<=g.frame&&!kestrelSignature(a.last)&&!kestrelHeld(g,t)&&!kestrelRoster(g).some(o=>o!==t&&(kestrelSignature(o.kestrel.move?.id)||g.frame-(o.kestrel.signatureEnd??-999)<30));
}
function kestrelStart(g,t,id){
 const a=t.kestrel,p=g.p,f=g.frame;
 if(typeof windcutterKestrelBlocked==='function'&&windcutterKestrelBlocked(g,t))return null;
 if(kestrelSignature(id)&&!kestrelAvailable(g,t)||id==='pester'&&(kestrelHeld(g,t)||(a.cooldown.pester??0)>f))return null;
 const m=a.move={id,at:f,aim:kestrelTarget(g),phase:'approach',mash:0,spent:false};t.face=Math.sign(p.x-t.x)||t.face;
 if(id==='wings'){m.third=t.hp<t.max/2;kestrelPhase(g,t,m,'approach');}
 else if(id==='pester'){m.side=-p.face;kestrelPhase(g,t,m,'pester-approach');a.cooldown.pester=f+360;}
 else{
  m.loops=1;m.maxLoops=1+(Math.random()<.30?1:0)+(Math.random()<.12?1:0);
  m.depart=t.x<W*1.5?W-155:2*W+155;
  m.stareEnd=f+30+Math.floor(Math.random()*16);
  kestrelPhase(g,t,m,Math.random()<.4?'stare':id==='flyby'?'depart':'climb');
 }
 kestrelEvent(g,t,'start',{id});return m;
}
function kestrelPlan(g,t){
 const a=t.kestrel,p=g.p,f=g.frame,dx=Math.abs(p.x-t.x),front=(t.x-p.x)*p.face>=0;
 const weights=[['wings',front&&dx<=200?3:1],['pester',(a.cooldown.pester??0)<=f&&!kestrelHeld(g,t)?(!front||p.move||p.mineWeb?5:2):0],
 [a.variant==='treetops'?'flyby':'plunge',kestrelAvailable(g,t)?(dx>300?4:2)*(a.completed>=2?2:1):0]];
 let r=Math.random()*weights.reduce((sum,[,w])=>sum+w,0);for(const [id,w] of weights)if((r-=w)<0)return id;return 'wings';
}
function finishKestrel(g,t,m){
 if(!m)return;const a=t.kestrel;if(kestrelSignature(m.id)){a.signatureEnd=g.frame;a.completed=0;}else a.completed++;
 a.last=m.id;a.lastOffense=g.frame;a.move=null;a.phase='cruise';a.ready=g.frame+25;a.lane=-(Math.sign(t.x-g.p.x)||a.lane);
 kestrelEvent(g,t,'end',{id:m.id});
}
function kestrelEntry(g,t,m){
 const aim=kestrelTarget(g),floor=Math.max(kestrelFloor(g,t),g.p.floorY??0);
 const left=Math.random()<.5;const height=clamp(aim.y+(Math.random()-.5)*320,floor+65,470);
 const choices=[{x:W-130,y:height,edge:'left'},{x:2*W+130,y:height,edge:'right'},
 {x:clamp(aim.x+(left?-1:1)*220,W+105,2*W-105),y:600,edge:'top'}];
 const entry=choices.filter(v=>v.edge!==m.edge);const q=entry[Math.floor(Math.random()*entry.length)]??choices[0];
 m.edge=q.edge;m.entry=q;m.aim=aim;m.warning=t.hp<t.max/2?12:18;m.fake=m.loops>1&&Math.random()<.28;
 kestrelPhase(g,t,m,'warning');g.sound?.('jacketWindup');
}
function kestrelVector(g,t,m,velocity){
 t.x=m.entry.x;t.y=m.entry.y;const dx=m.aim.x-t.x,dy=m.aim.y-(t.y+45),len=Math.hypot(dx,dy)||1;
 m.vx=velocity*dx/len;m.vy=velocity*dy/len;m.spent=false;m.contactAt=g.frame+Math.round(len/velocity);t.face=Math.sign(dx)||t.face;
}
function kestrelParry(g,t,m){
 const p=g.p;if(Math.abs(g.frame-m.contactAt)>2)return false;
 return !!(g.kestrelParry?.(t)||(typeof phase==='function'&&p.move&&phase(p.move,g.frame).state==='Active'));
}
function kestrelSweep(g,t,m,plunge){
 const p=g.p,ox=t.x,oy=t.y+45;t.x+=m.vx;t.y+=m.vy;
 const hit=segmentBoxEntry(ox,oy,m.vx,m.vy,p.x-(plunge?40:126),p.x+(plunge?40:126),p.y+12,p.y+147)!==null;
 if(hit&&!m.spent){
  m.spent=true;m.contactAt=g.frame;
  if(kestrelParry(g,t,m)){kestrelEvent(g,t,'parry');kestrelDaze(g,t);return;}
  if(!kestrelHeld(g,t)){
   const landed=kestrelHit(g,t,plunge?20:12,plunge?440:410,Math.sign(m.vx)||t.face,plunge?'Kestrel · Talon Dive':'Kestrel · Flyby',plunge);
   if(landed&&plunge){m.impact=true;m.impactFace=p.face;kestrelPhase(g,t,m,'impact');return;}
   if(landed&&!plunge&&g.input?.guard&&p.face===-(Math.sign(m.vx)||t.face))p.recoil=(Math.sign(m.vx)||t.face)*135;
  }
 }
 if(plunge&&t.y<=kestrelFloor(g,t)+2){t.y=kestrelFloor(g,t);kestrelPhase(g,t,m,'stuck');return;}
 if(t.x<W-145||t.x>2*W+145||t.y>730||t.y<-100){
  if(!plunge&&m.loops<m.maxLoops){m.loops++;m.wait=40+Math.floor(Math.random()*51);kestrelPhase(g,t,m,'away');}
  else {t.x=clamp(t.x,W+72,2*W-72);t.y=Math.max(kestrelFloor(g,t)+120,Math.min(460,p.y+130));finishKestrel(g,t,m);}
 }
}
function tickKestrelMove(g,t,m){
 const p=g.p,a=t.kestrel,f=g.frame,age=f-m.at,dx=p.x-t.x;
 switch(m.phase){
 case 'approach':{
  const side=Math.sign(t.x-p.x)||-p.face;t.face=-side;
  if(kestrelMoveToward(t,clamp(p.x+side*112,W+45,2*W-45),p.y+20,7)||age>45){t.face=Math.sign(dx)||t.face;kestrelPhase(g,t,m,'wing-tell');}
  return;}
 case 'wing-tell':if(age>=14){m.attackAt=f;m.first=false;m.guarded=false;kestrelPhase(g,t,m,'wing-left');}return;
 case 'wing-left':case 'wing-right':case 'wing-both':{
  const elapsed=f-m.attackAt,idx=elapsed<10?0:elapsed<20?1:2;
  a.phase=m.phase=['wing-left','wing-right','wing-both'][idx];
  if(idx===2&&!m.third||elapsed>=(m.third?25:15)){kestrelPhase(g,t,m,'recover');return;}
  if(elapsed%10<5&&!m['hit'+idx]&&Math.abs(dx)<=140&&Math.sign(dx)===t.face&&Math.abs(p.y-t.y)<115){
   m['hit'+idx]=true;const dir=t.face,guarded=m.guarded||g.input?.guard&&p.face===-dir;
   if(idx===0)m.guarded=guarded;
   const prior=g.input?.guard;if(guarded&&g.input)g.input.guard=true;
   const oldFace=p.face;if(guarded)p.face=-dir;
   const hit=kestrelHit(g,t,idx===2?9:5,(idx===1&&m.first||idx===2)?270:35,dir,'Kestrel · Wing '+(idx+1));
   if(idx===0)m.first=hit&&!guarded;
   if(g.input)g.input.guard=prior;if(guarded)p.face=oldFace;
  }return;}
 case 'pester-approach':{
  if(kestrelHeld(g,t)){finishKestrel(g,t,m);return;}
  if(kestrelMoveToward(t,clamp(p.x+m.side*85,W+35,2*W-35),p.y+95,9)||age>60)kestrelPhase(g,t,m,'pester-tell');
  return;}
 case 'pester-tell':
  if(kestrelHeld(g,t)){finishKestrel(g,t,m);return;}
  if(age>=12&&Math.abs(dx)<135&&Math.abs(t.y-p.y-100)<115){
   m.latchAt=f;m.lastX=p.x;m.lastDir=0;m.originalFace=p.face;p.move=null;p.recoil=0;g.chargeGesture=null;
   kestrelPhase(g,t,m,'latched');
  }else if(age>25)finishKestrel(g,t,m);return;
 case 'latched':{
  if(kestrelHeld(g,t)){kestrelRelease(g,t,'interrupted');return;}
  const held=f-m.latchAt;const dir=Math.sign(g.input?.x??g.input?.move??0);
  if(dir&&m.lastDir&&dir!==m.lastDir)m.mash++;if(dir)m.lastDir=dir;
  p.x=m.lastX+clamp(p.x-m.lastX,-1.3,1.3);m.lastX=p.x;p.move=null;p.recoil=0;
  t.x=p.x;t.y=p.y+138;t.face=p.face;
  if(held>=180||m.mash>=7||!p.hp){kestrelRelease(g,t,held>=180?'timeout':'mash');return;}
  if(held>0&&held%20===0&&held<=80){kestrelHit(g,t,2,0,-p.face,'Kestrel · Head Rake');p.stagger=Math.min(p.stagger??0,f);p.recoil=0;}
  return;}
 case 'release':if(age>=12){t.x=clamp(p.x+p.face*80,W+40,2*W-40);t.y=p.y+155;m.until=f+40;kestrelPhase(g,t,m,'dazed');}return;
 case 'stare':if(f>=m.stareEnd)kestrelPhase(g,t,m,m.id==='flyby'?'depart':'climb');return;
 case 'depart':{
  const q=(m.depart-t.x)/Math.max(1,20-age);t.x+=q;t.y+=2;
  if(age>=20){m.wait=40+Math.floor(Math.random()*51);kestrelPhase(g,t,m,'away');}return;}
 case 'away':if(age>=m.wait&&!kestrelHeld(g,t)&&!(p.stagger>f))kestrelEntry(g,t,m);return;
 case 'warning':
  if(kestrelHeld(g,t)){m.wait=30;kestrelPhase(g,t,m,'away');return;}
  if(m.fake&&age===m.warning-6){m.fake=false;kestrelEntry(g,t,m);m.fake=false;m.warning=12;return;}
  if(age>=m.warning){kestrelVector(g,t,m,28);kestrelPhase(g,t,m,'cross');}return;
 case 'cross':kestrelSweep(g,t,m,false);return;
 case 'climb':
  t.y+=(640-t.y)/Math.max(1,24-age);
  if(age>=24){const r=Math.random();m.choice=r<.35?'quick':r<.65?'delayed':r<.85?'fake':'land';m.wait=m.choice==='quick'?40:m.choice==='delayed'?100+Math.floor(Math.random()*81):40;m.shadowX=p.x;kestrelPhase(g,t,m,'circle');}return;
 case 'circle':{
  m.shadowX+=(p.x-m.shadowX)*.03;
  const other=g.enemies?.().some(o=>o!==t&&o.hp>0);
  const distracted=p.move||p.mineWeb||p.stagger>f||p.slowUntil>f;
  if(age<m.wait||kestrelHeld(g,t)||p.stagger>f||other&&!distracted&&age<360)return;
  if(m.choice==='land'){t.x=clamp(p.x+180,W+60,2*W-60);t.y=Math.max(kestrelFloor(g,t)+12,p.y+35);kestrelPhase(g,t,m,'perch');return;}
  m.aim=kestrelTarget(g,true);m.entry={x:clamp(m.aim.x+(Math.random()-.5)*75,W+40,2*W-40),y:600};
  m.warning=14;kestrelPhase(g,t,m,'glint');g.sound?.('jacketWindup');return;}
 case 'glint':
  if(kestrelHeld(g,t)||p.stagger>f){m.wait=30;kestrelPhase(g,t,m,'circle');return;}
  if(age>=14){
   if(m.choice==='fake'){t.x=clamp(p.x-170,W+60,2*W-60);t.y=p.y+180;finishKestrel(g,t,m);return;}
   kestrelVector(g,t,m,34);kestrelPhase(g,t,m,'dive');
  }return;
 case 'dive':kestrelSweep(g,t,m,true);return;
 case 'impact':
  t.x=p.x;t.y=p.y+45;if(age>=12){t.x=clamp(p.x+t.face*105,W+40,2*W-40);t.y=p.y+72;kestrelPhase(g,t,m,'recover');}return;
 case 'perch':if(age>=25)finishKestrel(g,t,m);return;
 case 'stuck':if(age>=70)finishKestrel(g,t,m);return;
 case 'dazed':
  t.y=Math.max(kestrelFloor(g,t)+8,t.y-4);if(f>=m.until)finishKestrel(g,t,m);return;
 case 'recover':
  if(m.id!=='wings')t.y+=Math.min(3,Math.max(0,p.y+120-t.y));
  if(age>=24)finishKestrel(g,t,m);return;
 }
}
function updateKestrel(g,t){
 if(g.room!==1)return;const a=t.kestrel,p=g.p,f=g.frame;
 a.feathers=a.feathers.filter(q=>f-q.at<60);for(const q of a.feathers){q.x+=q.vx;q.y+=q.vy;q.vy-=.16;q.vx*=.97;}
 if(!t.hp){a.move=null;a.phase='defeat';t.vy=(t.vy??0)-.59;t.y=Math.max(kestrelFloor(g,t),t.y+t.vy);return;}
 if(a.weightUntil>f){a.phase='weighted';t.x=a.weightX;t.y+=clamp(kestrelFloor(g,t)+12-t.y,-6,3);return;}
 if(a.burnUntil>f){a.phase='burning';kestrelMoveToward(t,clamp(p.x+a.lane*210,W+60,2*W-60),Math.max(kestrelFloor(g,t)+28,p.y+35),2.6);return;}
 if(a.move){tickKestrelMove(g,t,a.move);return;}
 a.phase='cruise';if(g.options.ai==='idle'||!p.hp||kestrelHeld(g,t))return;
 if(f>=a.ready){const id=kestrelPlan(g,t);if(kestrelStart(g,t,id))return;}
 const x=clamp(p.x+a.lane*(170+Math.sin(f*.043)*55),W+68,2*W-68);
 if(Math.abs(x-t.x)<12)a.lane*=-1;
 kestrelMoveToward(t,x,Math.max(kestrelFloor(g,t)+40,p.y+90+Math.sin(f*.07)*30),KESTREL.cruise);t.face=Math.sign(p.x-t.x)||t.face;
}
function paintKestrel(c,g,t,offset,scale=1){
 const a=t.kestrel,m=a.move,f=g.frame,age=f-(m?.at??0),variant=a.variant;
 for(const q of a.feathers){c.save();c.globalAlpha=clamp(1-(f-q.at)/60,0,1);c.translate(q.x-offset,FLOOR-q.y);c.rotate((f-q.at)*.11);ellipse(c,0,0,7,2,variant==='duskrise'?'#d88b3b':'#b99b80');c.restore();}
 if(kestrelHidden(t)){
  if(a.phase==='warning'){
   const q=m.entry,x=q.edge==='left'?28:q.edge==='right'?W-28:clamp(q.x-offset,76,W-76),y=q.edge==='top'?90:clamp(FLOOR-q.y,105,H-54);
   const angle=Math.atan2(-(m.aim.y-q.y),m.aim.x-q.x);c.save();c.translate(x,y);c.rotate(angle);
   c.globalAlpha=.6+.4*Math.sin(age/m.warning*Math.PI*4)**2;c.fillStyle='#df8e48';c.strokeStyle='#ffdcaa';c.lineWidth=2;
   c.beginPath();c.moveTo(16,0);c.lineTo(-12,-12);c.lineTo(-5,0);c.lineTo(-12,12);c.closePath();c.fill();c.stroke();c.restore();
  }else if(a.phase==='circle'||a.phase==='glint'){
   const x=(a.phase==='glint'?m.aim.x:m.shadowX)-offset,y=FLOOR-(g.p.floorY??g.p.y);
   c.save();c.globalAlpha=a.phase==='glint'?.53:.17;ellipse(c,x,y,45,10,'#191a26');c.restore();
   if(a.phase==='glint'){const gx=m.entry.x-offset,gy=94+Math.sin(age*.5)*3;stroke(c,gx-12,gy,gx+12,gy,'#fff2c6',2);stroke(c,gx,gy-12,gx,gy+12,'#fff2c6',2);}
  }return;
 }
 if(!t.hp&&f-(t.defeatAt??f)>60)return;
 let pose=({cruise:'cruise',approach:'hover','pester-approach':'turn','pester-tell':'wing-tell',depart:'exit',cross:'flyby',burning:'burn',weighted:'weighted',dazed:age<12?'parry':'dazed',latched:'pester',release:'pester',impact:'impact'})[a.phase]??a.phase;
 if(a.hurtUntil>f&&!m)pose='hurt';
 if(!KESTREL_POSES.includes(pose)&&!['pester','impact'].includes(pose))pose='hover';
 const paired=pose==='pester'||pose==='impact',form=g.currentGem?.()??g.kestrelForm??'normal';
 let cel=Math.floor(f/3)%12;
 if(m)cel=clamp(Math.floor(age*12/({['wing-tell']:14,['wing-left']:5,['wing-right']:5,['wing-both']:5,exit:20,climb:24,dive:18,impact:12,stuck:70,recover:24,parry:12}[pose]??24)),0,11);
 if(pose==='pester'){const held=f-m.latchAt;cel=a.phase==='release'?36+Math.min(11,age):held<12?held:(Math.floor(held/40)%2?24:12)+Math.floor(held/2)%12;}
 if(pose==='wing-left'||pose==='wing-right'||pose==='wing-both')cel=Math.min(11,(f-m.attackAt)%10*2);
 const image=art.kestrel?.[variant+'-'+pose+(paired?'-'+form:'')]?.image;
 if(!image)return;
 const meta=kestrelManifests[variant],cw=meta?.cell[0]??420,ch=meta?.cell[1]??360,base=meta?.baseline??342,cx=meta?.centerX??210;
 const x=(paired?g.p.x:t.x)-offset,y=FLOOR-(paired?g.p.y:t.y);
 c.save();c.translate(x,y);c.scale((paired?g.p.face:t.face)*scale,scale);
 if(!t.hp)c.globalAlpha=clamp(1-(f-(t.defeatAt??f))/60,0,1);
 c.filter=t.flash>f&&f%3?'brightness(1.25)':'none';
 c.drawImage(image,(cel%6)*cw,Math.floor(cel/6)*ch,cw,ch,-cx,-base,cw,ch);c.restore();
 if(a.phase==='burning')for(let i=0;i<7;i++){const u=((f+i*7)%20)/20;ellipse(c,x+(i-3)*10,y-65-u*36,3+3*(1-u),5,'rgba(255,123,46,'+(.7*(1-u))+')');}
}
