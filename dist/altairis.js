/* Altairis, the Tempest Emperor — two arenas, a vertical chase and a counter finish. */
const ALTAIRIS={name:'Altairis, the Tempest Emperor',hp:400,height:235,radius:103,scale:.82,phase2:200,desperation:80,superFirst:140,superLast:40,groundEarth:120,groundMagnetic:90,magneticCooldown:600,gloat:60,exhaust:300,announce:180,storm:360,eyeRadius:140,edgeNerves:120,teeter:90,catch:120};
const ALTAIRIS_TUNING=[{gap:[70,90],chain:1,charge:60,batch:1,tornado:1,bolts:1,rec:1},{gap:[50,70],chain:2,charge:50,batch:1,tornado:1,bolts:1,rec:1},{gap:[40,60],chain:2,charge:40,batch:2,tornado:2,bolts:2,rec:1},{gap:[30,30],chain:3,charge:28,batch:3,tornado:2,bolts:2,rec:1.5}];
const ALTAIRIS_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const ALTAIRIS_POSES=['hover','glide','turn','climb','land','beak-tell','beak-fire','beak-recover','tornado-fast','tornado-grab','slice-tell','slice','slice-turn','return','parried','crescent','grand-pose','maelstrom','crash','exhausted','gloat','rage','wounded','impossible','desperate','hurt','earth-down','magnetic-down','frozen','absorb','last-dive','struck','plunge'];
const ALTAIRIS_PAIRS=['tornado-lift','tornado-spin','tornado-slam-side','tornado-slam-ground','tornado-break','finish'];
const ALTAIRIS_HEIGHTS=['wobble','worry','teeter','branch-catch','resolve'];
const ALTAIRIS_FX=['bolt','warning','charge','strike','tornado-fast','tornado-grab','maelstrom','eye','crescent','arcs','wind','sparks','smoke'];
const ALTAIRIS_ART=Object.fromEntries([...ALTAIRIS_POSES,...ALTAIRIS_FX.map(x=>'fx-'+x),...ALTAIRIS_PAIRS.flatMap(x=>ALTAIRIS_FORMS.map(f=>x+'-'+f)),...ALTAIRIS_HEIGHTS.flatMap(x=>ALTAIRIS_FORMS.map(f=>'height-'+x+'-'+f)), 'storm-sky','concept'].map(key=>[key,{src:'assets/altairis/'+key+(key==='storm-sky'?'.webp':'.png')} ]));
let altairisManifest=null,altairisHeightManifest=null;
async function loadAltairisManifest(){try{const [m,h]=await Promise.all(['manifest.json','heights-manifest.json'].map(async f=>{const r=await fetch('assets/altairis/'+f);if(!r.ok)throw Error(r.status);return r.json();}));altairisManifest=m;altairisHeightManifest=h;}catch(e){console.warn('Altairis art',e);}}
const altairisClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const altairisRange=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const altairisTuning=(e)=>ALTAIRIS_TUNING[e.altairis.stage===0?(e.hp>300?0:1):e.hp<80?3:2];
function altairisEvent(g,e,name,data={}){e.altairis.events.push({frame:g.frame,name,...data});if(e.altairis.events.length>400)e.altairis.events.shift();}
function altairisLine(g,e,line,frames=125,speaker='Altairis'){e.altairis.line={text:line,until:g.frame+frames,speaker};g.log(speaker+' · '+line);}
function makeAltairis(g,x,stage=0){return {...freshActor(x,400,-1),kind:'dwarf',y:95,floorY:0,hasAxe:false,metalArmor:false,elementRules:true,weaknesses:['earth'],resistances:['storm','wind','lightning'],hp:stage?200:400,altairis:{stage,phase:'hover',at:g.frame,ready:g.frame+90,attack:null,events:[],strikes:[],hazards:[],lastStrike:null,avoid:0,rage:0,chain:0,prideUntil:0,groundUntil:0,exhaustUntil:0,magReady:0,iceSlow:0,supers:[],bigHits:0,resolved:false,resolveAt:0,final:null,gloatDue:false,gloatDamage:0,lastDamage:-Infinity,lastMove:null,beat:0,chargeCount:0,hold:null,teeter:null,catch:null,eye:null}};}
function altairisBounds(g){return g.ruins?.altairisRun?[g.ruins.minX,g.ruins.maxX]:[W+42,ARENA_END-42];}
function altairisSceneCenter(g){const [lo,hi]=altairisBounds(g);return altairisClamp(g.p.x,lo+Math.min(260,(hi-lo)/2),hi-Math.min(260,(hi-lo)/2));}
function altairisAvoiding(g){const p=g.p,m=p.move;return !!(m?.id==='dodge'&&g.frame-m.start<25||p.dodgeUntil>g.frame);}
function altairisGuarded(g,e){return g.input.guard&&g.p.face===Math.sign(e.x-g.p.x)&&g.frame-(e.altairis.guardAt??-Infinity)<16;}
function altairisGround(g,e,duration,pose){const a=e.altairis;a.attack=null;a.phase=pose;a.at=g.frame;a.groundUntil=g.frame+duration;a.ready=a.groundUntil+45;e.y=Math.max(0,e.y);e.vy=0;altairisEvent(g,e,'grounded',{duration,pose});}
function altairisBigHit(g,e){const a=e.altairis;a.bigHits++;if(a.stage===2&&a.bigHits>=3)altairisResolve(g,e);}
function altairisResolve(g,e){const a=e.altairis;if(a.stage!==2||a.resolved||a.resolveAt)return; a.resolved=true;a.resolveAt=g.frame+90;a.teeter=null;a.catch=null;a.hold=null;a.attack=null;a.hazards=[];a.strikes=[];a.phase='impossible';a.at=g.frame;a.ready=a.resolveAt+35;g.p.move=null;g.p.vy=g.p.recoil=0;g.p.y=g.p.floorY=0;const [lo,hi]=altairisBounds(g);g.p.x=altairisClamp(g.p.x,lo+140,hi-140);altairisLine(g,e,'I’m not afraid of you, or of the sky.',90,'Reina');altairisEvent(g,e,'resolve');}
function altairisDamage(g,e,raw,force,dir,move,launch,element,source){const a=e.altairis,f=g.frame;if(a.stage===1){if(/arrow|shot|projectile/i.test(move)||source?.style||source?.shot){a.ready=Math.max(a.ready,f)+60;e.x=altairisClamp(e.x+(dir||1)*65,...altairisBounds(g));altairisEvent(g,e,'chase-arrow');g.log('Arrow delays Altairis');return true;}return false;}if(a.final||a.phase==='defeated'||a.resolveAt>f||a.phase==='climb'&&a.attack?.id==='dark')return false;if(!e.hp)return false;
 if(['storm','lightning','wind'].includes(element)){const old=e.hp;e.hp=Math.min(a.stage===2?200:400,e.hp+4);a.phase=a.attack?a.phase:'absorb';a.at=f;altairisLine(g,e,'Your storm belongs to me.',100);altairisEvent(g,e,'storm-absorb',{heal:e.hp-old});g.fx('number',e.x,e.y+ALTAIRIS.height,{amount:-(e.hp-old),which:'dwarf',life:35});return false;}
 let factor=element==='earth'?1.5:1;if(a.resolved)factor*=1.1;if(a.exhaustUntil>f)factor*=2;
 if(a.phase==='gloat'){a.prideUntil=f+90;a.attack=null;a.phase='wounded';a.at=f;a.ready=f+105;a.chain=0;altairisBigHit(g,e);altairisEvent(g,e,'wounded-pride');altairisLine(g,e,'How dare you!');}
 if(a.prideUntil>f)factor*=1.5;
 if(a.exhaustUntil>f&&!a.exhaustPunished){a.exhaustPunished=true;altairisBigHit(g,e);}
 const amount=Math.round(raw*factor*100)/100;if(amount<=0)return false;const before=e.hp;if(!g.options.trollHP)e.hp=Math.max(a.stage===0?200:0,e.hp-amount);e.flash=f+8;g.fx('number',e.x,e.y+ALTAIRIS.height,{amount,which:'dwarf',life:35});g.log(ALTAIRIS.name+' −'+amount+' HP',{who:'dwarf',damage:amount,move});altairisEvent(g,e,'damage',{amount,element});
 if(element==='earth'&&(force>=250||raw>=22||source?.earthKnock||source?.charged))altairisGround(g,e,120,'earth-down');else if(element==='ice'){a.iceSlow=f+200;if(!a.attack&&a.groundUntil<=f){a.phase='frozen';a.at=f;a.ready=Math.max(a.ready,f+35);}}
 if(a.stage===0&&e.hp<=200&&before>200){g.ruins?.enter(g,1);return true;}if(a.stage===2&&e.hp<=0){altairisBeginFinal(g,e);return true;}
 if(a.stage===2&&e.hp<80&&!a.resolved)altairisResolve(g,e);return true;}
function altairisMagnetic(g,e){const a=e.altairis,f=g.frame;if(a.stage===1||a.final||f<a.magReady)return false;a.magReady=f+600;if(a.attack?.id==='dark'&&a.strikes.length){const q=a.strikes.find(q=>q.at>=f);if(q){q.x=e.x;q.redirect=true;altairisEvent(g,e,'redirect-strike');}}altairisGround(g,e,90,'magnetic-down');altairisEvent(g,e,'magnetic-pull');return true;}
function altairisStrike(g,e,raw,dir,label,{force=200,stun=0,element='normal',big=false,wind=false,unblockable=false}={}){const a=e.altairis,p=g.p,f=g.frame;if(a.teeter||a.catch||a.resolveAt>f||a.final||a.hold&&!unblockable||altairisAvoiding(g))return false;const before=p.hp;let hit=g.applyDamage('hero',raw,force,dir,label,0,element,0,{owner:e,altairis:true,unblockable});if(!hit||p.hp>=before&&!g.options.heroHP)return false;
 if(a.attack)a.attack.hit=true;a.avoid=0;a.gloatDamage=(f-a.lastDamage<=100?a.gloatDamage:0)+raw;a.lastDamage=f;if((big||a.gloatDamage>=15)&&e.hp>=80&&a.stage!==1&&!a.final)a.gloatDue=true;
 if(stun)p.stagger=Math.max(p.stagger,f+stun);if(wind)g.ruins?.windPush(g,dir,force>=400?150:95);altairisEvent(g,e,'hero-hit',{label,raw});return true;}
function altairisGloat(g,e){const a=e.altairis;if(e.hp<80||a.stage===1||a.final){a.gloatDue=false;return false;}a.attack=null;a.phase='gloat';a.at=g.frame;a.ready=g.frame+60;a.chain=0;a.gloatDue=false;a.gloatDamage=0;e.y=Math.min(e.y,36);altairisLine(g,e,Math.random()<.5?'You are beneath me.':'Kneel to the storm.',60);altairisEvent(g,e,'gloat');return true;}
function altairisComplete(g,e,recovery=0){const a=e.altairis,m=a.attack;if(m&&!m.hit&&m.id!=='maelstrom'){if(++a.avoid>=3){a.avoid=0;a.rage=2;altairisLine(g,e,'Insolent!',95);altairisEvent(g,e,'rage');}}if(m)a.lastMove=m.id;a.attack=null;if(a.gloatDue&&altairisGloat(g,e))return;const t=altairisTuning(e);a.phase=a.rage?'rage':'hover';a.at=g.frame;a.chain++;const cap=t.chain;if(a.chain>=cap){a.chain=0;a.ready=g.frame+altairisRange(...t.gap)+recovery;}else a.ready=g.frame+14+recovery;}
function altairisStart(g,e,id){const a=e.altairis,p=g.p,f=g.frame;if(a.final||a.teeter||a.catch||a.hold||a.resolveAt>f||a.groundUntil>f||a.exhaustUntil>f||a.stage===1)return false;const t=altairisTuning(e),dir=Math.sign(p.x-e.x)||e.face;const windSlow=a.iceSlow>f?1.3:1;
 const timings={slice:[14,a.rage?22:30,a.rage?50:30],beak:[24,10,28],tornado:[26,1,28],return:[14,a.rage?26:35,a.rage?50:32],dark:[25,0,30],crescent:[16,1,24],maelstrom:[180,360,0]};let [tell,active,rec]=timings[id]??timings.slice; if(id!=='maelstrom'){tell=Math.round(tell*windSlow);active=Math.round(active*windSlow);rec=Math.round(rec*t.rec);}
 if(a.rage&&['slice','return'].includes(id)){a.rage--;tell=Math.max(8,Math.round(tell*.72));}
 const m=a.attack={id,at:f,tell,active,rec,dir,hit:false,launched:false,bolts:t.bolts,shot:0,targets:[],origin:e.x,aim:p.x,rage:rec>=50&&['slice','return'].includes(id)};e.face=dir;a.phase=id==='maelstrom'?'grand-pose':id==='beak'?'beak-tell':id==='slice'?'slice-tell':id==='dark'?'climb':id==='tornado'?'tornado-grab':id==='return'?'climb':'crescent';a.at=f;altairisEvent(g,e,'attack-start',{id,tell});
 if(id==='beak'){m.aimY=altairisClamp(p.y+90,45,280);m.ox=e.x+dir*65;m.oy=e.y+155;m.ey=m.aimY;}
 if(id==='dark'){m.remaining=e.hp<80?10:a.stage===2?8:6;m.next=f+tell;}
 if(id==='return'){const [lo,hi]=altairisBounds(g);m.edge=Math.random()<.5?-1:1;m.dir=-m.edge;m.aimY=altairisClamp(p.y+45,28,140);m.entry=altairisClamp(p.x+m.edge*620,lo-140,hi+140);}
 if(id==='maelstrom'){a.eye={x:altairisClamp(p.x,...altairisBounds(g)),y:80};a.supers.push(a.supers.includes(35)?10:35);altairisLine(g,e,'Witness the storm!',180);altairisEvent(g,e,'maelstrom-announcement');}
 return true;}
function altairisChoose(g,e){const a=e.altairis,p=g.p;if(a.stage===2&&e.hp<=140&&!a.supers.includes(35))return 'maelstrom';if(a.stage===2&&e.hp<=40&&!a.supers.includes(10))return 'maelstrom';if(a.rage)return a.lastMove==='slice'?'return':'slice';if(a.stage===2&&!a.resolved&&g.ruins?.edgeNear(p.x))return Math.random()<.6?'tornado':'crescent';const dx=Math.abs(p.x-e.x);let choices=a.stage===0?['slice','beak','tornado','return','dark','crescent']:['beak','tornado','return','dark','crescent','slice'];if(dx<180)choices=['slice','tornado','return'];choices=choices.filter(x=>x!==a.lastMove);return choices[altairisRange(0,choices.length-1)]??'slice';}
// All warning columns are placed away from a reachable safe lane around Reina; no consecutive repeated column.
function altairisScheduleStrikes(g,e,count=altairisTuning(e).batch,delay=altairisTuning(e).charge,chase=false){const a=e.altairis,p=g.p,[lo,hi]=altairisBounds(g),safe=altairisClamp(p.x+(p.face||1)*70,lo+55,hi-55);const used=[];const positions=[];for(let x=lo+50;x<=hi-40;x+=125)if(Math.abs(x-safe)>115&&Math.abs(x-(a.lastStrike??-9999))>65)positions.push(x);for(let n=0;n<count&&positions.length;n++){const eligible=positions.filter(x=>used.every(u=>Math.abs(x-u)>125));if(!eligible.length)break;const x=eligible[altairisRange(0,eligible.length-1)];used.push(x);a.lastStrike=x;let y=0,plat=null;if(chase){plat=g.ruins.solids(g).filter(s=>s.top<=p.y+20&&Math.abs((s.left+s.right)/2+W-x)<220).sort((a,b)=>b.top-a.top)[0];y=plat?.top??Math.round(p.y/65)*65;}
 const q={x,y,at:g.frame+delay,born:g.frame,safe,plat,chase,hit:false};a.strikes.push(q);altairisEvent(g,e,'charge',{x,delay,safe});}return used;}
function altairisTickStrikes(g,e){const a=e.altairis,p=g.p,f=g.frame;for(const q of a.strikes){if(q.at===f){altairisEvent(g,e,'strike',{x:q.x});if(q.redirect){const raw=12;e.hp=Math.max(a.stage===0?200:1,e.hp-raw);g.log('Magnetic redirection · '+raw+' HP');}else if(Math.abs(p.x-q.x)<45&&(!q.chase||Math.abs(p.y-q.y)<150))altairisStrike(g,e,10,Math.sign(p.x-q.x)||1,'Darkened Sky',{element:'lightning',stun:12});if(q.plat&&p.y>q.plat.top+65&&!q.plat.safe)g.ruins.crumble.set(q.plat,f+60);}}a.strikes=a.strikes.filter(q=>q.at+14>f);}
function altairisSpawnCrescent(g,e,dir,aimX,aimY){const a=e.altairis,x=e.x+dir*100,y=e.y+110,dx=aimX-x,dy=aimY-y,len=Math.hypot(dx,dy)||1;a.hazards.push({type:'crescent',x,y,vx:dx/len*10,vy:dy/len*10,dir:Math.sign(dx)||dir,life:150,born:g.frame});altairisEvent(g,e,'crescent');}
function altairisTornado(g,e,type,dir){const a=e.altairis,[lo,hi]=altairisBounds(g);a.hazards.push({type,x:altairisClamp(e.x+dir*90,lo,hi),y:0,dir,vx:dir*(type==='fast'?6:3),life:360,born:g.frame,next:g.frame,count:0});altairisEvent(g,e,'tornado',{type});}
function altairisGrab(g,e,q){const a=e.altairis,p=g.p;if(g.currentGem()==='earth'){altairisEvent(g,e,'earth-anchor');q.next=g.frame+70;return false;}if(a.hold||a.teeter||a.catch||altairisAvoiding(g))return false;a.hold={at:g.frame,x:q.x,y:p.y,dir:q.dir,taps:0,side:g.ruins?.edgeNear(p.x)?true:Math.random()<.5};p.move=null;p.leap=null;p.vy=p.recoil=0;q.life=0;altairisEvent(g,e,'tornado-grab');return true;}
function altairisTickHazards(g,e){const a=e.altairis,p=g.p,f=g.frame,[lo,hi]=altairisBounds(g);for(const q of a.hazards){q.life--;q.x+=q.vx??0;q.y+=q.vy??0;if(q.type==='crescent'){const m=p.move,age=m?f-m.start:0;if(m&&['combo','charge','slash','dragon','spin'].includes(m.id)&&age>=3&&age<25&&Math.abs(p.x-q.x)<105&&Math.abs(p.y+85-q.y)<95){q.life=0;altairisEvent(g,e,'crescent-cut');continue;}if(Math.abs(p.x-q.x)<35&&Math.abs(p.y+70-q.y)<80){altairisStrike(g,e,8,q.dir,'Wind Crescent',{force:205,wind:true});q.life=0;}}else if(q.type==='fast'||q.type==='grab'){if(q.x<lo-70||q.x>hi+70){q.life=0;continue;}if(f>=q.next&&Math.abs(p.x-q.x)<(q.type==='fast'?45:78)&&p.y<130){if(q.type==='grab'){altairisGrab(g,e,q);q.next=f+35;}else if(q.count<5){if(altairisStrike(g,e,3,q.dir,'Multi-hit Tornado',{force:80,wind:true})){q.count++;q.next=f+19;if(q.count>=5)q.life=0;}else q.next=f+6;}}}}a.hazards=a.hazards.filter(q=>q.life>0&&q.x>=lo-180&&q.x<=hi+180&&q.y>=-160);}
function altairisBoltLines(g,e,m){const [lo,hi]=altairisBounds(g),ex=m.dir>0?hi+40:lo-40;const mid=altairisClamp(m.ox+(ex-m.ox)*.52,lo,hi);return [[m.ox,m.oy,ex,m.ey],[mid,(m.oy+m.ey)/2,ex,m.ey+190],[mid,(m.oy+m.ey)/2,ex,m.ey-135]];}
function altairisBoltHits(g,e,m){const p=g.p;for(const [x,y,xx,yy]of altairisBoltLines(g,e,m)){if(Math.abs(xx-x)<1)continue;const u=(p.x-x)/(xx-x);if(u>=0&&u<=1&&Math.abs(p.y+78-(y+(yy-y)*u))<56)return true;}return false;}
function altairisAttackTick(g,e){const a=e.altairis,m=a.attack,p=g.p,f=g.frame,t=altairisTuning(e),[lo,hi]=altairisBounds(g);if(!m)return;
 const age=f-m.at,active=age-m.tell;let total=m.tell+m.active+m.rec;
 if(m.id==='maelstrom'){e.y=age<180?Math.min(260,e.y+3):190;a.phase=age<180?'grand-pose':'maelstrom';if(age===180)altairisEvent(g,e,'maelstrom-active');if(age>=180&&age<540){let eye=a.eye;const desired=altairisClamp(altairisSceneCenter(g)+Math.sin(active/95)*195,lo+145,hi-145);eye.x+=altairisClamp(desired-eye.x,-1.35,1.35);if(Math.abs(p.x-eye.x)>ALTAIRIS.eyeRadius&&active%20===0)altairisStrike(g,e,2,Math.sign(eye.x-p.x)||1,'Maelstrom',{force:45,wind:false});if(Math.abs(p.x-eye.x)>ALTAIRIS.eyeRadius&&g.currentGem()!=='earth')p.x=altairisClamp(p.x+altairisClamp((eye.x-p.x)*.006,-2.5,2.5),lo,hi);}if(age>=540){a.attack=null;a.eye=null;a.phase='crash';a.at=f;a.exhaustUntil=f+300;a.exhaustPunished=false;a.ready=a.exhaustUntil+25;e.y=0;altairisEvent(g,e,'maelstrom-exhaustion');altairisLine(g,e,'This... cannot be!',105);}return;}
 if(m.id==='dark'){if(age<m.tell){e.y+=18;return;}if(m.remaining>0&&f>=m.next){const n=Math.min(t.batch,m.remaining);altairisScheduleStrikes(g,e,n,t.charge);m.remaining-=n;m.next=f+t.charge+18;}if(m.remaining<=0&&!a.strikes.length){e.y=85;altairisComplete(g,e,m.rec);if(!a.gloatDue&&a.phase!=='gloat')a.ready=Math.min(a.ready,f+18);}return;}
 if(m.id==='return'){if(age<m.tell){e.x=m.entry;e.y=m.aimY;a.phase='climb';return;}if(active<m.active){a.phase='return';const previous=e.x;e.x=m.entry+m.dir*(active+1)*(m.rage?41:35);e.y=m.aimY;e.face=m.dir;if(!m.hit&&Math.min(previous,e.x)-110<=p.x&&Math.max(previous,e.x)+110>=p.x&&Math.abs(p.y+40-e.y)<145){if(altairisGuarded(g,e)){altairisGround(g,e,90,'parried');a.avoid++;altairisBigHit(g,e);altairisEvent(g,e,'parry');return;}m.hit=altairisStrike(g,e,12,m.dir,'Return Slice',{force:490});}}else {e.x=altairisClamp(e.x,lo+100,hi-100);a.phase='slice-turn';} }
 if(m.id==='slice'){e.y+=altairisClamp(p.y+28-e.y,-7,7);if(active>=0&&active<m.active){a.phase='slice';const previous=e.x;e.x=altairisClamp(e.x+m.dir*(m.rage?25:18),lo-60,hi+60);if(!m.hit&&Math.min(previous,e.x)-125<=p.x&&Math.max(previous,e.x)+125>=p.x&&Math.abs(p.y+40-e.y)<110){m.hit=altairisStrike(g,e,10,m.dir,'Wing Slice',{force:470});if(m.hit)p.windSliceSpin=f+24;}}else if(active>=m.active)a.phase='slice-turn';}
 if(m.id==='beak'){if(age<m.tell){a.phase='beak-tell';}else if(active<m.active){a.phase='beak-fire';if(!m.hit&&altairisBoltHits(g,e,m))m.hit=altairisStrike(g,e,14,m.dir,'Beak Lightning',{element:'lightning',force:140,stun:32,big:true});}else a.phase='beak-recover';if(age>=m.tell+m.active+10&&m.bolts>1&&m.shot===0&&!a.gloatDue){m.shot=1;m.at=f;m.hit=false;m.ey=altairisClamp(p.y+80,45,280);m.dir=Math.sign(p.x-e.x)||m.dir;m.ox=e.x+m.dir*65;m.oy=e.y+155;altairisEvent(g,e,'second-bolt');return;}}
 if(m.id==='tornado'&&active>=0&&!m.launched){m.launched=true;const first=t.tornado===1&&Math.random()<.5?'grab':'fast';altairisTornado(g,e,first,m.dir);if(t.tornado===2)altairisTornado(g,e,'grab',m.dir);}
 if(m.id==='crescent'&&active>=0&&!m.launched){m.launched=true;altairisSpawnCrescent(g,e,m.dir,p.x,p.y+80);}
 if(age>=total)altairisComplete(g,e);
}
function altairisBeginFinal(g,e){const a=e.altairis;a.final={phase:'tell',at:g.frame,tries:0};a.attack=null;a.hazards=[];a.strikes=[];a.hold=null;a.teeter=null;a.catch=null;a.resolveAt=0;a.phase='last-dive';a.at=g.frame;e.hp=0;g.p.hp=Math.max(1,g.p.hp);altairisLine(g,e,'I am the storm!',100);altairisEvent(g,e,'last-dive');}
function altairisFinishInput(g,e){const a=e.altairis,z=a.final;if(!z||z.phase!=='prompt')return false;z.phase='counter';z.at=g.frame;g.p.move=null;g.p.vy=0;e.x=g.p.x+g.p.face*125;e.y=0;a.phase='struck';altairisEvent(g,e,'final-counter');return true;}
function altairisFinalTick(g,e){const a=e.altairis,z=a.final,p=g.p,f=g.frame,age=f-z.at;if(z.phase==='tell'){e.y=150;e.x=p.x+p.face*350;if(age>=75){z.phase='prompt';z.at=f;g.slowUntil=g.visualFrame+45;altairisEvent(g,e,'finish-prompt');}}else if(z.phase==='prompt'){e.x=p.x+p.face*Math.max(120,350-age*5);if(age>=48){z.phase='tell';z.at=f;z.tries++;p.x=altairisClamp(p.x-p.face*55,...altairisBounds(g));p.hp=Math.max(1,p.hp);altairisEvent(g,e,'finish-retry');}}else if(z.phase==='counter'){if(age>=55){z.phase='plunge';z.at=f;a.phase='plunge';}}else if(z.phase==='plunge'){e.x+=p.face*5;e.y-=12;if(age>=72){z.phase='done';z.at=f;a.phase='defeated';g.ruins.done=true;g.log('Altairis defeated · the storm breaks');altairisEvent(g,e,'defeated');}}}
function updateAltairis(g,e){const a=e.altairis,p=g.p,f=g.frame;if(a.phase==='defeated')return;if(a.final){altairisFinalTick(g,e);return;}if(a.resolveAt){if(a.resolveAt>f)return;a.resolveAt=0;altairisLine(g,e,'Impossible!',90);a.phase='impossible';a.at=f;}
 if(g.input.guard&&!a.wasGuard)a.guardAt=f;a.wasGuard=g.input.guard;
 if(a.stage===1){g.ruins.chaseAttack(g,e);altairisTickStrikes(g,e);altairisTickHazards(g,e);return;}
 if(a.teeter||a.catch||a.hold)return;
 altairisTickStrikes(g,e);altairisTickHazards(g,e);
 if(a.exhaustUntil>f){a.phase='exhausted';e.y=0;return;}if(a.groundUntil>f){e.y=Math.max(0,e.y-12);return;}
 if(a.groundUntil&&a.groundUntil<=f){a.groundUntil=0;e.y=65;a.phase='hover';}
 if(a.attack){altairisAttackTick(g,e);return;}
 if(a.gloatDue&&altairisGloat(g,e))return;if(f<a.ready){if(!['gloat','wounded','exhausted','frozen','absorb','rage','impossible'].includes(a.phase)){a.phase='hover';e.y+=altairisClamp(75-e.y,-2,2);}return;}
 if(g.options.ai==='idle')return;
 const [lo,hi]=altairisBounds(g),dx=p.x-e.x;e.face=Math.sign(dx)||e.face;e.y+=altairisClamp(p.y+60-e.y,-5,5);if(Math.abs(dx)>580)e.x=altairisClamp(e.x+Math.sign(dx)*Math.min(5,Math.abs(dx)-550),lo+70,hi-70);
 altairisStart(g,e,altairisChoose(g,e));}

const ALTAIRIS_CHASE=Array.from({length:72},(_,i)=>{const x=470+Math.sin(i*.48)*315;return {...ruinsStone(x-118,x+118,(i+1)*70,'stone',(i+1)*70-28),crumble:i%6===4,draft:i%5===3};});
const ALTAIRIS_ARENAS=[
 {name:'Altairis · Summit Arena',stone:[ruinsStone(24,1096,0,'stone',-105)]},
 {name:'Altairis · Into the Storm',stone:[ruinsStone(30,1090,0,'stone',-105),...ALTAIRIS_CHASE]},
 {name:'Altairis · Above the Clouds',stone:[ruinsStone(38,810,0,'stone',-70),ruinsStone(865,1500,0,'stone',-70),ruinsStone(1550,2200,0,'stone',-70)]}
];
class AltairisRun extends RuinsRun {
 constructor(g,checkpoint=0){super(g,false);if(checkpoint)this.enter(g,checkpoint,72,true);}
 get treetops(){return true;}
 get altairisRun(){return true;}
 get areas(){return ALTAIRIS_ARENAS;}
 enter(g,index,entryX=72,retry=false){
  super.enter(g,index,entryX);this.minX=W+(index===2?25:55);this.maxX=W+(index===2?2*W-25:W-55);
  this.scroll=W;this.cameraY=0;this.windStart=g.frame;this.wind={dir:1,strength:.15};this.windNext=g.frame+altairisRange(480,720);
  this.terrorEnemies=[];this.crumble=new Map();this.chaseBorn=g.frame;this.chaseNext=g.frame+85;this.chaseTell=null;this.retryAt=0;this.protected=g.frame+45;
  g.d=makeAltairis(g,W+(index===2?770:800),index);g.d.ruinsHidden=false;
  if(index===1){g.p.x=W+470;g.d.y=350;}
  if(index===2){g.p.x=W+220;g.d.y=75;}
  if(retry)g.p.hp=g.p.max;
  altairisLine(g,g.d,index===0?'A groundling dares challenge the emperor?':index===1?'Climb, if you dare!':'Behold the kingdom beneath my wings.',150);
 }
 solids(g){if(this.area===1)for(const [s,at] of this.crumble)if(at<=g.frame&&g.p.y<s.top-90&&g.frame-at>180)this.crumble.delete(s);return this.areaInfo.stone.filter(s=>(this.crumble.get(s)??Infinity)>g.frame);}
 travel(g,a,next){if(a!==g.p)return next;return altairisClamp(next,this.minX,this.maxX);}
 floor(g,a){if(a!==g.p)return;const x=a.x-W;a.floorY=Math.max(-340,...this.solids(g).filter(s=>x>=s.left&&x<=s.right&&a.y>=s.top-.7).map(s=>s.top));}
 edgeNear(x){if(this.area!==2)return false;return this.areaInfo.stone.some(s=>Math.min(Math.abs(x-W-s.left),Math.abs(x-W-s.right))<120);}
 closestEdge(x){return this.areaInfo.stone.flatMap(s=>[{x:W+s.left,inside:1},{x:W+s.right,inside:-1}]).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];}
 windPush(g,dir,amount){const a=g.d.altairis,p=g.p;if(this.area===2&&!a.resolved&&this.edgeNear(p.x)){const edge=this.closestEdge(p.x);if(dir===-edge.inside){a.teeter={at:g.frame,...edge};p.x=edge.x+edge.inside*3;p.y=p.floorY=0;p.move=null;p.recoil=p.vy=0;altairisEvent(g,g.d,'teeter');return;}}p.x=altairisClamp(p.x+dir*amount*.32,this.minX,this.maxX);}
 startCatch(g,edge){const a=g.d.altairis,p=g.p;a.teeter=null;a.catch={at:g.frame,...edge};p.x=edge.x+edge.inside*6;p.y=-125;p.vy=p.recoil=0;p.move=null;if(!g.options.heroHP)p.hp=Math.max(0,p.hp-10);altairisEvent(g,g.d,'branch-catch');}
 chaseAttack(g,e){
  const a=e.altairis,p=g.p,f=g.frame;e.y=Math.max(p.y+110+125*(.5+.5*Math.sin(f*.035)),160);e.x=altairisClamp(p.x+Math.sin(f*.027)*310,this.minX+90,this.maxX-90);e.face=Math.sign(p.x-e.x)||1;a.phase='hover';
  if(f<Math.max(a.ready,this.chaseNext))return;
  if(this.chaseTell){if(f>=this.chaseTell.at){const q=this.chaseTell;altairisSpawnCrescent(g,e,e.face,q.x,q.y);this.chaseTell=null;this.chaseNext=f+altairisRange(60,90);}return;}
  if(Math.random()<.54){altairisScheduleStrikes(g,e,1,40,true);this.chaseNext=f+altairisRange(60,90);}else{this.chaseTell={x:p.x,y:p.y+80,at:f+16};a.phase='crescent';}
 }
 tick(g,update){
  const p=g.p,e=g.d,a=e.altairis,f=g.frame;
  if(p.hp<=0){if(!this.retryAt)this.retryAt=f+100;if(f>=this.retryAt)this.enter(g,this.area,72,true);else update();return;}
  if(a.final){if(a.final.phase==='done')this.done=true;return;}
  if(a.resolveAt>f)return;
  if(a.hold){const q=a.hold,age=f-q.at;p.move=null;p.vy=p.recoil=0;p.x=altairisClamp(q.x+Math.sin(age*.22)*25,this.minX,this.maxX);p.y=q.y+(age<20?age*5:105+Math.sin(age*.13)*15);
   if(q.taps>=5||age>=100){a.hold=null;p.y=Math.max(0,p.y);if(q.taps>=5){p.vy=100;altairisEvent(g,e,'tornado-break');}else{p.x=altairisClamp(p.x+q.dir*(q.side?135:45),this.minX,this.maxX);p.y=0;altairisStrike(g,e,16,q.dir,'Tornado slam',{force:490,big:true,unblockable:true});altairisEvent(g,e,q.side?'tornado-slam-side':'tornado-slam-ground');}a.pairEnd={at:f,kind:q.taps>=5?'tornado-break':q.side?'tornado-slam-side':'tornado-slam-ground'}; }return;}
  if(a.teeter){const q=a.teeter;p.x=q.x+q.inside*3;p.y=p.floorY=0;if(Math.sign(g.input.x)===q.inside){a.teeter=null;p.x+=q.inside*60;altairisEvent(g,e,'teeter-recover');}else if(f-q.at>=90||Math.sign(g.input.x)===-q.inside)this.startCatch(g,q);return;}
  if(a.catch){const q=a.catch,u=altairisClamp((f-q.at)/120,0,1);p.x=q.x+q.inside*(5+u*55);p.y=-125+125*u;if(u>=1){a.catch=null;p.y=p.floorY=0;}return;}
  if(f>=this.windNext){this.wind.dir*=-1;this.windNext=f+altairisRange(480,720);altairisEvent(g,e,'wind-change',{dir:this.wind.dir});}
  const before=p.x,ix=g.input.x;
  update();
  if(this.area===2){if(!a.resolved&&this.edgeNear(before)){p.x=before+(p.x-before)*.8;if(f%160===0&&Math.abs(ix)>0&&Math.random()<.3)this.windPush(g,this.wind.dir,75);}if(p.y>p.floorY+2||p.move?.id==='dodge')p.x+=(p.x-before)*.15*this.wind.dir*(Math.sign(p.x-before)||1);if(p.y<-50)this.startCatch(g,this.closestEdge(p.x));this.scroll=altairisClamp(p.x-W/2,W,2*W);}
  if(this.area===1){for(const s of ALTAIRIS_CHASE){if(Math.abs(p.y-s.top)<5&&p.x-W>s.left&&p.x-W<s.right){if(s.crumble&&!this.crumble.has(s))this.crumble.set(s,f+65);if(s.draft&&g.input.y<0&&p.vy>0)p.vy+=14;}}if(p.y<-70){p.x=W+470;p.y=p.floorY=0;p.vy=0;}this.cameraY=Math.max(0,p.y-180);if(p.y>=ALTAIRIS_CHASE.at(-1).top-10){this.enter(g,2);return;}}
  p.x=altairisClamp(p.x,this.minX,this.maxX);
 }
}
function altairisInput(g,kind,pressed){if(!g.ruins?.altairisRun)return false;const e=g.d,a=e.altairis;if(!a)return false;if(a.final){if(pressed&&kind==='attack')altairisFinishInput(g,e);return true;}if(a.hold){if(pressed&&kind==='attack')a.hold.taps++;return true;}if(a.teeter||a.catch||a.resolveAt>g.frame)return true;if(pressed&&kind==='unique'&&g.currentGem()==='magnetic'&&altairisMagnetic(g,e))return true;return false;}
function altairisPlayerProjectile(g,q){if(!g.ruins?.altairisRun||q.hostile||q.owner===g.d)return false;const e=g.d,a=e.altairis;if(q.form==='fire'&&['slice','return','tornado','maelstrom'].includes(a.attack?.id)&&Math.abs(q.x-e.x)<260&&Math.abs(q.y-e.y-85)<140){q.life=0;a.hazards.push({type:'crescent',x:q.x,y:q.y,vx:-q.dir*11,vy:0,dir:-q.dir,life:100,born:g.frame});altairisEvent(g,e,'fire-reflected');return true;}return false;}
function altairisDrawSheet(c,key,index,x,y,face=1,scale=.82,heights=false,center=null){
 const m=heights?altairisHeightManifest:altairisManifest,d=m?.moves?.[key]??m?.moves?.[key.replace(/-(normal|fire|ice|storm|magnetic|earth)$/,'')],img=art.altairis?.[key]?.image;
 if(!img||!d)return false;const [w,h]=m.cell,k=((Math.floor(index)%d.frames)+d.frames)%d.frames;
 c.save();c.translate(x,y);c.scale(face,1);c.drawImage(img,k%d.cols*w,Math.floor(k/d.cols)*h,w,h,-(center??m.centerX)*scale,-m.baseline*scale,w*scale,h*scale);c.restore();return true;
}
function altairisFX(c,key,index,x,y,w,h,dir=1){
 const d=altairisManifest?.projectiles?.[key],img=art.altairis?.['fx-'+key]?.image;if(!img||!d)return false;const [cw,ch]=d.cell,k=Math.abs(Math.floor(index))%d.frames;
 c.save();c.translate(x,y);c.scale(dir,1);c.drawImage(img,k%d.cols*cw,Math.floor(k/d.cols)*ch,cw,ch,-w/2,-h/2,w,h);c.restore();return true;
}
function paintAltairisBackdrop(c,g){
 const r=g.ruins,e=g.d,a=e.altairis,t=g.visualFrame/60,sky=art.altairis?.['storm-sky']?.image;const dim=a.attack?.id==='dark'||a.attack?.id==='maelstrom';
 if(sky)c.drawImage(sky,0,0,W,H);else{const grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#1b243e');grad.addColorStop(1,'#7899ad');c.fillStyle=grad;c.fillRect(0,0,W,H);}
 if(r.area===2||r.area===1){const cloud=c.createLinearGradient(0,270,0,H);cloud.addColorStop(0,'#c7dce500');cloud.addColorStop(1,'#dbe6f28e');c.fillStyle=cloud;c.fillRect(0,270,W,H-270);}
 if(dim){c.fillStyle='#080d29a0';c.fillRect(0,0,W,H);}
 if(r.done){c.fillStyle='#f9d68e5c';c.fillRect(0,0,W,H);}
 for(let j=0;j<14;j++){let x=((j*153+t*54*r.wind.dir)%1250+1250)%1250-80,y=80+j*33+Math.sin(t+j)*8;c.strokeStyle='#e2f5ff31';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+66,y-12,x+132,y);c.stroke();}
 c.translate(0,r.cameraY);
 c.save();c.translate(W-r.scroll,0);
 if(r.area===1){const trunk=art.treetops?.trunk?.image;if(trunk){for(let top=-450;top<ALTAIRIS_CHASE.at(-1).top+380;top+=460)c.drawImage(trunk,485,FLOOR-top-460,145,470);}}
 for(const s of r.solids(g)){const moving=r.crumble.get(s);c.save();if(moving&&moving-g.frame<20)c.translate(Math.sin(g.frame*1.9)*4,0);
  paintCanopyLedge(c,{...s,style:r.area===2?'deck':'branch',trunk:(s.left+s.right)/2});
  if(r.area===2){const y=FLOOR-s.top,wood=c.createLinearGradient(0,y,0,y+26);wood.addColorStop(0,'#e1ba78');wood.addColorStop(.24,'#97673e');wood.addColorStop(.8,'#513620');wood.addColorStop(1,'#291c13');c.fillStyle=wood;c.fillRect(s.left,y,s.right-s.left,24);
   for(let x=s.left;x<s.right;x+=27){c.fillStyle='#372718aa';c.fillRect(x,y+3,2,20);c.fillStyle='#f0c992';c.fillRect(x+3,y+1,19,3);c.fillStyle='#30261c';c.fillRect(x+7,y+11,3,3);}
   for(const x of [s.left+22,s.right-22]){c.fillStyle='#735137';c.fillRect(x-5,y+24,10,57);}}

  if(r.area===1&&s.draft){for(let j=0;j<4;j++)altairisFX(c,'wind',g.frame/4+j*2,(s.left+s.right)/2,FLOOR-s.top-30-j*28,130,38);}
  c.restore();}
 c.restore();
}
function paintAltairis(c,g,e,offset){
 const a=e.altairis,f=g.frame,x=e.x-offset,y=FLOOR-e.y,frame=Math.floor((f-a.at)/4),m=a.attack;
 if(a.final?.phase==='counter'){
  if(altairisDrawSheet(c,'finish-'+g.currentGem(),(f-a.final.at)/4,g.p.x-offset,FLOOR-g.p.y,g.p.face,.82,false,180))return;
 }
 if(a.phase!=='defeated'&&!(a.stage===1&&y+g.ruins.cameraY<-100)){
  const key=ALTAIRIS_POSES.includes(a.phase)?a.phase:'hover';let drawY=y+(a.phase==='hover'?Math.sin(f*.095)*8:0);
  if(!altairisDrawSheet(c,key,frame,x-((e.face||1)*20),drawY,e.face||1)){
   const img=art.altairis?.concept?.image;if(img){c.save();c.translate(x,y);c.scale(e.face,1);c.drawImage(img,-250,-250,500,250);c.restore();}
  }
  if(a.phase==='frozen'){c.strokeStyle='#b9eeff95';c.lineWidth=5;c.beginPath();c.ellipse(x,y-98,105,82,0,0,Math.PI*2);c.stroke();}
  if(a.phase==='absorb'||a.phase==='rage'||a.phase==='desperate')altairisFX(c,'arcs',frame,x,y-130,300,210);
 }
 for(const q of a.strikes){const qx=q.x-offset,sy=FLOOR-(q.y??0),delay=q.at-q.born,left=q.at-f;if(left>0){c.fillStyle='rgba(78,158,255,'+(.12+.25*(1-left/delay))+')';c.fillRect(qx-34,-g.ruins.cameraY,68,sy+g.ruins.cameraY);c.strokeStyle='#b5e0ff';c.lineWidth=2;c.strokeRect(qx-30,sy-7,60,8);}else altairisFX(c,'strike',f-q.at,qx,(sy-g.ruins.cameraY)/2,80,sy+g.ruins.cameraY+15);}
 if(m?.id==='beak'&&f-m.at<m.tell+m.active){const active=f-m.at>=m.tell;for(const [x,y,xx,yy]of altairisBoltLines(g,e,m)){c.save();c.strokeStyle=active?'#ceebff':'#8fc3ff95';c.lineWidth=active?8:2;c.setLineDash(active?[]:[10,10]);c.beginPath();c.moveTo(x-offset,FLOOR-y);for(let i=1;i<=13;i++){const u=i/13;c.lineTo(x+(xx-x)*u-offset,FLOOR-(y+(yy-y)*u)+(active&&i<13?Math.sin(i*9+f)*15:0));}c.stroke();if(active){c.lineWidth=2;c.strokeStyle='#fff5ad';c.stroke();}c.restore();}}
 if(m?.id==='return'&&f-m.at<m.tell){c.fillStyle='#f5d894';text(c,m.edge===1?'◀':'▶',m.edge===1?W-70:68,FLOOR-g.p.y-140,45,'#ffe899','center',true);}
 if(g.ruins.chaseTell){const q=g.ruins.chaseTell;c.strokeStyle='#a5dafd';c.setLineDash([9,12]);c.beginPath();c.moveTo(x,y-120);c.lineTo(q.x-offset,FLOOR-q.y);c.stroke();c.setLineDash([]);}
 for(const q of a.hazards){if(q.type==='crescent'){altairisFX(c,'crescent',f-q.born,q.x-offset,FLOOR-q.y,100,100,q.dir);}else{let h=q.type==='fast'?240:310,w=q.type==='fast'?115:220;altairisFX(c,'tornado-'+(q.type==='fast'?'fast':'grab'),f/3,q.x-offset,FLOOR-q.y-h/2,w,h);}}
 if(m?.id==='maelstrom'&&f-m.at>=180&&a.eye){const eye=a.eye.x-offset;
  c.save();c.beginPath();c.rect(0,0,Math.max(0,eye-140),H);c.rect(eye+140,0,Math.max(0,W-eye-140),H);c.clip();c.fillStyle='#07193090';c.fillRect(0,0,W,H);
  for(let j=0;j<34;j++){const u=(j/34+f*.009)%1,yy=42+u*510,shift=Math.sin(f*.055+j*.83)*72,ww=340+360*(1-u),opacity=.08+.2*Math.sin(Math.PI*u);
   for(const side of [-1,1]){const xx=eye+side*(135+Math.sin(j*.9)*30);const grd=c.createLinearGradient(xx,yy,xx+side*ww,yy);grd.addColorStop(0,'rgba(177,223,246,0)');grd.addColorStop(.35,'rgba(177,223,246,'+opacity+')');grd.addColorStop(.8,'rgba(224,243,255,'+opacity*.75+')');grd.addColorStop(1,'rgba(177,223,246,0)');c.strokeStyle=grd;c.lineWidth=10+16*(1-u);c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+side*ww*.28,yy-96+shift,xx+side*ww*.55,yy+40,xx+side*ww,yy-62);c.stroke();}}
  for(let j=0;j<55;j++){const side=j%2?1:-1,xx=eye+side*(155+((j*91+f*12)%600)),yy=(j*47+f*5)%H;c.strokeStyle=j%4?'#b9dce991':'#d6a86aaf';c.lineWidth=j%4?1:3;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+side*(15+j%19),yy-5);c.stroke();}
  c.restore();c.save();c.strokeStyle='#b0f2ffb0';c.setLineDash([15,10]);c.lineWidth=2;c.strokeRect(eye-140,70,280,407);c.restore();text(c,'EYE OF THE STORM',eye,90,16,'#e3faff','center',true);
 }
}
function paintAltairisHero(c,g,offset){if(!g.ruins?.altairisRun)return false;const p=g.p,a=g.d.altairis,f=g.frame,form=g.currentGem(),x=p.x-offset,y=FLOOR-p.y;
 if(a.final?.phase==='counter')return !!art.altairis?.['finish-'+form]?.image;
 if(a.hold){const age=f-a.hold.at;return altairisDrawSheet(c,(age<20?'tornado-lift':'tornado-spin')+'-'+form,age/3,x,y,p.face);}
 if(a.pairEnd&&f-a.pairEnd.at<28)return altairisDrawSheet(c,a.pairEnd.kind+'-'+form,(f-a.pairEnd.at)/2,x,y,p.face);
 let key=a.teeter?'teeter':a.catch?'branch-catch':a.resolveAt>f?'resolve':!a.resolved&&!p.move&&g.ruins.edgeNear(p.x)?(Math.abs(g.input.x)>0?'wobble':'worry'):null;
 if(key)return altairisDrawSheet(c,'height-'+key+'-'+form,f/4,x,y,p.face,.82,true);return false;
}
function paintAltairisHUD(c,g){const r=g.ruins,e=g.d,a=e.altairis,p=g.p;round(c,20,18,320,49,6,'#101d2be8');text(c,'REINA',32,36,13,'#ecf5f8','left',true);c.fillStyle='#324459';c.fillRect(32,44,292,11);c.fillStyle='#70cf94';c.fillRect(32,44,292*altairisClamp(p.hp/p.max,0,1),11);
 round(c,385,18,714,70,7,'#101d2be8');text(c,ALTAIRIS.name,742,40,20,'#f3e7d0','center',true);c.fillStyle='#334d70';c.fillRect(403,51,678,15);c.fillStyle='#6b9bda';c.fillRect(403,51,678*e.hp/400,15);c.fillStyle='#edf6ff';c.fillRect(741,48,2,21);text(c,Math.ceil(e.hp)+' / 400',1067,81,12,'#e7edf5','right');text(c,r.area===0?'PHASE I · THE SUMMIT':r.area===1?'CHASE · CLIMB TO THE CLOUDS':'PHASE II · ABOVE THE CLOUDS',405,81,12,'#cfe4fd');
 if(r.area===1){let u=altairisClamp(p.y/ALTAIRIS_CHASE.at(-1).top,0,1);round(c,1000,111,85,200,7,'#102339cf');c.fillStyle='#607c98';c.fillRect(1034,147,12,140);c.fillStyle='#a3edff';c.fillRect(1034,287-u*140,12,u*140);text(c,Math.round(u*100)+'%',1040,135,15,'#edfaff','center',true);}
 if(r.area===2)text(c,'WIND '+(r.wind.dir===1?'→':'←')+(!a.resolved&&r.edgeNear(p.x)?'   ·   HEIGHT FEAR':''),25,95,13,'#ecf1ff','left',true);
 if(a.line?.until>g.frame){round(c,240,548,640,58,8,'#0c1826e9');text(c,a.line.speaker.toUpperCase(),258,568,13,'#efca86','left',true);text(c,a.line.text,258,591,19,'#fff6e3');}
 let prompt=a.final?.phase==='prompt'?'PRESS ATTACK · RISING COUNTER':a.hold?'MASH ATTACK · '+a.hold.taps+'/5':a.teeter?'MOVE '+(a.teeter.inside>0?'RIGHT →':'← LEFT')+' TO RECOVER':a.catch?'CLIMBING BACK':a.resolveAt>g.frame?'REINA OVERCOMES HER FEAR':r.done?'TEMPEST EMPEROR DEFEATED':null;
 if(prompt){round(c,285,112,550,43,9,'#182539f0');text(c,prompt,560,140,21,'#fff1c7','center',true);}
 if(a.final?.phase==='prompt'){c.strokeStyle='#ffec8a';c.lineWidth=5;c.strokeRect(290,155,540*(1-altairisClamp((g.frame-a.final.at)/48,0,1)),4);}
}
