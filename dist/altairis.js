/* Altairis, the Tempest Emperor — two arenas, a vertical chase and a counter finish. */
const ALTAIRIS={name:'Altairis, the Tempest Emperor',hp:400,height:235,radius:103,scale:.82,phase2:200,desperation:80,superFirst:140,superLast:40,groundEarth:120,groundMagnetic:90,magneticCooldown:600,gloat:60,exhaust:300,announce:180,storm:360,eyeRadius:140,edgeNerves:120,teeter:90,catch:120};
const ALTAIRIS_TUNING=[{gap:[70,90],chain:1,charge:60,batch:1,tornado:1,bolts:1,rec:1},{gap:[50,70],chain:2,charge:50,batch:1,tornado:1,bolts:1,rec:1},{gap:[40,60],chain:2,charge:40,batch:2,tornado:2,bolts:2,rec:1},{gap:[30,30],chain:3,charge:28,batch:3,tornado:2,bolts:2,rec:1.5}];
// Tornado slam: a hard knockdown landing; Storm rides the wind down onto her feet; Earth is too heavy to lift.
const ALTAIRIS_HOVER={step:5,bob:7};
const ALTAIRIS_SLAM={hard:16,force:520,down:64,storm:7,earth:6};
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
 if(stun)p.stagger=Math.max(p.stagger,f+stun);if(element==='lightning'){p.altairisShock=f;p.stagger=Math.max(p.stagger,f+24);}if(wind)g.ruins?.windPush(g,dir,force>=400?150:95);altairisEvent(g,e,'hero-hit',{label,raw});return true;}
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
function altairisGrab(g,e,q){const a=e.altairis,p=g.p;if(g.currentGem()==='earth'){if(altairisAvoiding(g))return false;altairisStrike(g,e,ALTAIRIS_SLAM.earth,q.dir,'Tornado buffet',{force:150,unblockable:true});q.life=0;a.earthBreak={at:g.frame,x:q.x,y:q.y??p.floorY??0,seed:q.born??g.frame};g.activate('normal');altairisEvent(g,e,'earth-anchor');altairisEvent(g,e,'earth-cancelled');g.log('The wind tears away Earth form');return false;}if(a.hold||a.teeter||a.catch||altairisAvoiding(g))return false;a.hold={at:g.frame,x:q.x,y:p.y,dir:q.dir,taps:0,side:g.ruins?.edgeNear(p.x)?true:Math.random()<.5};p.move=null;p.leap=null;p.vy=p.recoil=0;q.life=0;altairisEvent(g,e,'tornado-grab');return true;}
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
  this.terrorEnemies=[];this.crumble=new Map();this.chaseBorn=g.frame;this.chaseNext=g.frame+85;this.chaseTell=null;this.slamAt=null;this.retryAt=0;this.protected=g.frame+45;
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
  if(a.hold){const q=a.hold,age=f-q.at;p.move=null;p.vy=p.recoil=0;p.x=altairisClamp(q.x+Math.sin(age*.22)*25,this.minX,this.maxX);p.y=q.y+(age<20?age*5:100+Math.sin((age-20)*.13)*15);
   if(q.taps>=5||age>=100){const fromX=p.x,fromY=p.y;a.lastHold={x:q.x,y:q.y,at:q.at};a.hold=null;p.y=Math.max(0,p.y);const storm=g.currentGem()==='storm';if(q.taps>=5){p.vy=100;altairisEvent(g,e,'tornado-break');}else if(storm){p.x=altairisClamp(p.x+q.dir*60,this.minX,this.maxX);p.y=0;altairisStrike(g,e,ALTAIRIS_SLAM.storm,q.dir,'Tornado throw',{force:180,unblockable:true});altairisEvent(g,e,'tornado-storm-landing');}else{p.x=altairisClamp(p.x+q.dir*(q.side?135:45),this.minX,this.maxX);p.y=0;altairisStrike(g,e,ALTAIRIS_SLAM.hard,q.dir,'Tornado slam',{force:ALTAIRIS_SLAM.force,big:true,unblockable:true});p.down=Math.max(p.down??0,f+ALTAIRIS_SLAM.down);this.slamAt=f+(q.side?20:10);altairisEvent(g,e,q.side?'tornado-slam-side':'tornado-slam-ground');}a.pairEnd={at:f,fromX,fromY,kind:q.taps>=5||storm?'tornado-break':q.side?'tornado-slam-side':'tornado-slam-ground'}; }return;}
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
 // align: per-frame body offsets (cell px) so every pose keeps the torso in one place and the bird doesn't jitter between drawings or moves
 const form=key.match(/-(normal|fire|ice|storm|magnetic|earth)$/)?.[1];const [ax,ay]=d.alignByForm?.[form]?.[k]??d.align?.[k]??[0,0];c.save();c.translate(x,y);c.scale(face,1);c.drawImage(img,k%d.cols*w,Math.floor(k/d.cols)*h,w,h,-((center??m.centerX)+ax)*scale,-(m.baseline+ay)*scale,w*scale,h*scale);c.restore();return true;
}
function altairisFX(c,key,index,x,y,w,h,dir=1){
 const d=altairisManifest?.projectiles?.[key],img=art.altairis?.['fx-'+key]?.image;if(!img||!d)return false;const [cw,ch]=d.cell,k=Math.abs(Math.floor(index))%d.frames;
 c.save();c.translate(x,y);c.scale(dir,1);c.drawImage(img,k%d.cols*cw,Math.floor(k/d.cols)*ch,cw,ch,-w/2,-h/2,w,h);c.restore();return true;
}
/* ---- Procedural storm effects: branching lightning, ground sparks, realistic tornadoes, body arcs ----
   Bolts follow GT's two lightning references: a bright white core, a cyan-blue glow, jagged forks
   that thin out, and fine blue sparkles around them. Shapes re-roll every 3 frames so they flicker. */
function stormRng(seed){let s=(seed*2654435761)>>>0||1;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function stormJag(rand,x0,y0,x1,y1,rough,depth=6){let pts=[[x0,y0],[x1,y1]],off=rough;for(let d=0;d<depth;d++){const next=[pts[0]];for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1],[bx,by]=pts[i],len=Math.hypot(bx-ax,by-ay)||1,n=(rand()-.5)*2*off;next.push([(ax+bx)/2-(by-ay)/len*n,(ay+by)/2+(bx-ax)/len*n],[bx,by]);}pts=next;off*=.56;}return pts;}
// Returns segments [{pts,w}] for a bolt with forks; level controls how many generations of forks.
function stormBoltTree(rand,x0,y0,x1,y1,{rough=0,width=3,level=2,forks=5}={}){const len=Math.hypot(x1-x0,y1-y0);rough=rough||len*.09;const main=stormJag(rand,x0,y0,x1,y1,rough,len>500?7:6),out=[{pts:main,w:width}];if(level<=0)return out;
 const n=Math.max(1,Math.round(forks*(len/400)));for(let i=0;i<n;i++){const k=Math.floor((.12+rand()*.7)*(main.length-1)),[sx,sy]=main[k],[nx,ny]=main[Math.min(main.length-1,k+2)];const ang=Math.atan2(ny-sy,nx-sx)+(rand()<.5?-1:1)*(.35+rand()*.6),bl=len*(.12+rand()*.28);
  out.push(...stormBoltTree(rand,sx,sy,sx+Math.cos(ang)*bl,sy+Math.sin(ang)*bl,{width:width*(.42+rand()*.18),level:level-1,forks:Math.max(1,forks-2)}));}
 return out;}
function stormStrokeSegs(c,segs,scale){for(const s of segs){c.lineWidth=Math.max(.6,s.w*scale);c.beginPath();c.moveTo(s.pts[0][0],s.pts[0][1]);for(let i=1;i<s.pts.length;i++)c.lineTo(s.pts[i][0],s.pts[i][1]);c.stroke();}}
// Glow, mid and white-hot core passes, plus sparkles along the main channel.
function stormDrawBolt(c,segs,alpha=1,{tint='80,160,255',sparkle=true,seed=1}={}){if(alpha<=0||!segs.length)return;c.save();c.globalCompositeOperation='lighter';c.lineJoin=c.lineCap='round';
 c.shadowColor='rgba('+tint+','+(.9*alpha)+')';c.shadowBlur=22;c.strokeStyle='rgba('+tint+','+(.28*alpha)+')';stormStrokeSegs(c,segs,4.2);
 c.shadowBlur=9;c.strokeStyle='rgba(150,215,255,'+(.75*alpha)+')';stormStrokeSegs(c,segs,1.9);
 c.shadowBlur=0;c.strokeStyle='rgba(248,252,255,'+alpha+')';stormStrokeSegs(c,segs,.75);
 if(sparkle){const rand=stormRng(seed*31+7),main=segs[0].pts;for(let i=0;i<main.length;i+=2){if(rand()>.55)continue;const [px,py]=main[i],r=6+rand()*34,a=rand()*Math.PI*2,s=.8+rand()*1.8;c.fillStyle='rgba('+(rand()<.5?'150,220,255':'210,235,255')+','+(alpha*(.35+rand()*.55))+')';c.beginPath();c.arc(px+Math.cos(a)*r,py+Math.sin(a)*r,s,0,Math.PI*2);c.fill();}}
 c.restore();}
// Pre-strike warning: sparks spit up from the exact spot on the ground, getting busier as the strike nears.
function stormGroundSparks(c,x,y,u,f,seed){u=altairisClamp(u,0,1);c.save();c.globalCompositeOperation='lighter';
 const glow=c.createRadialGradient(x,y,0,x,y,18+26*u);glow.addColorStop(0,'rgba(200,235,255,'+(.35+.45*u)+')');glow.addColorStop(.45,'rgba(90,170,255,'+(.18+.3*u)+')');glow.addColorStop(1,'rgba(40,90,255,0)');c.fillStyle=glow;c.save();c.translate(x,y);c.scale(1,.32);c.translate(-x,-y);c.beginPath();c.arc(x,y,18+26*u,0,Math.PI*2);c.fill();c.restore();
 const crawl=stormRng(seed*13+Math.floor(f/2));for(let i=0;i<2+Math.round(3*u);i++){const dir=crawl()<.5?-1:1,l=12+crawl()*(20+26*u);stormDrawBolt(c,[{pts:stormJag(crawl,x,y-1,x+dir*l,y-2+crawl()*4,5,3),w:1.1}],.55+.4*u,{sparkle:false});}
 const n=4+Math.round(12*u);for(let i=0;i<n;i++){const life=14+(i%5)*3,t=((f+i*7+seed)%life)/life,r=stormRng(seed*97+i*17+Math.floor((f+i*7+seed)/life)),vx=(r()-.5)*5,vy=-(3+r()*5*(.6+u));
  const px=x+vx*t*life,py=y+vy*t*life+.18*(t*life)**2,tail=2.2;c.strokeStyle='rgba('+(i%3?'190,230,255':'255,255,255')+','+(1-t)+')';c.lineWidth=1.3;c.beginPath();c.moveTo(px,py);c.lineTo(px-vx*tail,py-(vy+.36*t*life)*tail);c.stroke();}
 c.restore();}
// Impact burst where a strike lands.
function stormImpact(c,x,y,age,seed){const u=altairisClamp(age/14,0,1);c.save();c.globalCompositeOperation='lighter';const r=30+70*u,glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'rgba(235,248,255,'+(.8*(1-u))+')');glow.addColorStop(.4,'rgba(110,190,255,'+(.45*(1-u))+')');glow.addColorStop(1,'rgba(60,120,255,0)');c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 const rand=stormRng(seed*53);for(let i=0;i<16;i++){const a=-Math.PI*rand(),sp=4+rand()*9,d=sp*age*.9,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d+.25*age*age;c.strokeStyle='rgba(215,240,255,'+(1-u)+')';c.lineWidth=1.4;c.beginPath();c.moveTo(px,py);c.lineTo(px-Math.cos(a)*7,py-Math.sin(a)*7);c.stroke();}
 c.restore();c.save();c.fillStyle='rgba(20,24,34,'+(.45*(1-u*.6))+')';c.beginPath();c.ellipse(x,y+2,26,6,0,0,Math.PI*2);c.fill();c.restore();}
// A lightning bolt from the sky to the ground, with a screen flash on its first frames.
function stormSkyStrike(c,x,top,ground,age,seed){const alpha=age<3?1:Math.max(0,1-(age-3)/11);const rand=stormRng(seed*7+Math.floor(age/3));const segs=stormBoltTree(rand,x+(rand()-.5)*80,top,x,ground,{width:4.2,level:2,forks:5});stormDrawBolt(c,segs,alpha,{seed:seed+Math.floor(age/3)});stormImpact(c,x,ground,age,seed);}
// Realistic funnel: narrow at the ground, widening into the cloud. Built from soft turbulent puffs for volume,
// helical streaks that climb as they spin (no flat rings), a dust skirt at the base and debris in the wind.
function stormTornado(c,x,ground,f,{height=260,bottom=28,top=130,kind='fast',seed=1,alpha=1}={}){const fast=kind==='fast',spin=fast?.2:.12,sway=fast?14:24,steps=26;
 const col=fast?{body:'190,210,228',dark:'96,128,162',lite:'244,250,255'}:{body:'84,86,82',dark:'36,38,38',lite:'170,162,142'};
 const centre=u=>x+Math.sin(f*.045+u*3.1+seed)*sway*u+Math.sin(f*.11+seed)*3*(1-u),radius=u=>bottom/2+(top/2-bottom/2)*Math.pow(u,1.55);
 const rand=stormRng(seed*17+3),fadeTop=u=>u>.78?Math.max(0,(1-u)/.22):1;c.save();
 // faint silhouette so the funnel reads as one shape
 const left=[],right=[];for(let i=0;i<=steps;i++){const u=i/steps,cx=centre(u),r=radius(u)*.92,yy=ground-u*height;left.push([cx-r,yy]);right.push([cx+r,yy]);}
 const sil=c.createLinearGradient(0,ground-height,0,ground);sil.addColorStop(0,'rgba('+col.body+',0)');sil.addColorStop(.25,'rgba('+col.body+','+((fast?.24:.5)*alpha)+')');sil.addColorStop(1,'rgba('+col.body+','+((fast?.24:.5)*alpha)+')');c.save();if('filter' in c)c.filter='blur(5px)';c.fillStyle=sil;c.beginPath();c.moveTo(...left[0]);for(const q of left)c.lineTo(...q);for(const q of right.slice().reverse())c.lineTo(...q);c.closePath();c.fill();c.restore();
 // turbulent puffs rotating round the core and drifting upward
 for(let i=0;i<46;i++){const base=rand(),u=(base+f*(fast?.004:.0025))%1,cx=centre(u),r=radius(u),a=rand()*6.28+f*spin*(1.5-u),px=cx+Math.cos(a)*r*.55,py=ground-u*height+Math.sin(a)*r*.12,pr=r*(.45+rand()*.45)+4,front=Math.sin(a)>0;
  const g2=c.createRadialGradient(px,py,0,px,py,pr),al=(fast?.27:.4)*alpha*(1-.45*u)*fadeTop(u)*(front?1.2:.8);g2.addColorStop(0,'rgba('+(front?col.lite:col.body)+','+al+')');g2.addColorStop(.6,'rgba('+col.body+','+al*.5+')');g2.addColorStop(1,'rgba('+col.body+',0)');c.fillStyle=g2;c.beginPath();c.arc(px,py,pr,0,Math.PI*2);c.fill();}
 // helical streaks: back ones dim, front ones bright; each climbs as it wraps
 for(const front of [false,true]){for(let i=0;i<90;i++){const u0=rand(),ph=rand()*6.28+f*spin*(1.6-u0)+seed,len=.35+rand()*.75,rj=.85+rand()*.3,climb=(.04+rand()*.05)*height;
   c.strokeStyle='rgba('+(front?col.lite:col.dark)+','+((front?.75:.42)*alpha*(1-.35*u0)*(.55+rand()*.45)*fadeTop(u0))+')';c.lineWidth=(front?1:.8)+rand()*(fast?1.6:2.6)*(1-u0*.6);c.beginPath();let started=false;
   for(let k=0;k<=8;k++){const t=k/8,a=ph+len*t,s2=Math.sin(a),u=Math.min(1,u0+t*climb/height);if((s2>0)!==front){started=false;continue;}const r=radius(u)*rj,px=centre(u)+Math.cos(a)*r,py=ground-u*height+s2*r*.22;if(!started){c.moveTo(px,py);started=true;}else c.lineTo(px,py);}c.stroke();}}
 // the funnel feeds into the cloud above
 const capR=radius(1)*1.25,cap=c.createRadialGradient(centre(1),ground-height,0,centre(1),ground-height,capR);cap.addColorStop(0,'rgba('+col.body+','+(.2*alpha)+')');cap.addColorStop(1,'rgba('+col.body+',0)');c.fillStyle=cap;c.beginPath();c.ellipse(centre(1),ground-height,capR,capR*.3,0,0,Math.PI*2);c.fill();
 // dust skirt at the base
 for(let i=0;i<14;i++){const t=((f*(fast?1.6:1)+i*11)%60)/60,a=i*2.1+seed,d=8+t*(fast?55:85),px=x+Math.cos(a)*d,py=ground-2-t*(fast?18:30)-Math.abs(Math.sin(a))*6,rr=8+t*(fast?14:26);const g3=c.createRadialGradient(px,py,0,px,py,rr);g3.addColorStop(0,'rgba('+(fast?'214,226,236':'122,110,92')+','+(.38*(1-t)*alpha)+')');g3.addColorStop(1,'rgba('+(fast?'214,226,236':'122,110,92')+',0)');c.fillStyle=g3;c.beginPath();c.arc(px,py,rr,0,Math.PI*2);c.fill();}
 // debris caught in the funnel
 for(let i=0;i<(fast?10:18);i++){const u=((i*.37+seed*.11)%1)*.9+.05,cx=centre(u),r=radius(u)*1.05,a=i*1.7+f*spin*1.3*(1.6-u),s2=Math.sin(a),px=cx+Math.cos(a)*r,py=ground-u*height+s2*r*.22;c.save();c.translate(px,py);c.rotate(a*2);
  if(fast){c.fillStyle='rgba(240,250,255,'+(.7*alpha)+')';c.fillRect(-1.5,-1.5,3,3);}else{c.fillStyle=i%3?'rgba(86,118,52,'+(.9*alpha)+')':'rgba(118,84,48,'+(.9*alpha)+')';c.beginPath();c.ellipse(0,0,5,2.4,0,0,Math.PI*2);c.fill();}c.restore();}
 c.restore();}
// Composite the capture funnel as one translucent layer. Its many overlapping
// puffs would otherwise become opaque and hide the body-only hold animation.
let altairisGrabCanvas=null;
function paintAltairisGrabTornado(c,x,y,f,seed,alpha){
 const cfg={kind:'grab',height:330,bottom:50,top:250,seed,alpha:1};
 if(typeof document==='undefined'||!c.getTransform){stormTornado(c,x,y,f,{...cfg,alpha:alpha*.5});return;}
 const cv=altairisGrabCanvas??=document.createElement('canvas');
 if(cv.width!==c.canvas.width||cv.height!==c.canvas.height){cv.width=c.canvas.width;cv.height=c.canvas.height;}
 const o=cv.getContext('2d'),t=c.getTransform();o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,cv.width,cv.height);o.setTransform(t);
 stormTornado(o,x,y,f,cfg);
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha*=alpha*.57;c.drawImage(cv,0,0);c.restore();
}
// How charged Altairis is right now (0 to about 1.3): it builds through every lightning wind-up and peaks as the bolt fires.
function altairisSurge(g,e){const a=e.altairis,m=a.attack,f=g.frame;if(!m)return a.phase==='absorb'?.6:0;const age=f-m.at;
 if(m.id==='beak'){if(age<m.tell)return .35+.65*age/m.tell;if(age<m.tell+m.active)return 1.3;return Math.max(0,1-(age-m.tell-m.active)/18);}
 if(m.id==='dark')return age<m.tell?.5+.5*age/m.tell:.9;
 if(m.id==='maelstrom')return age<180?.4+.6*age/180:1;
 return 0;}
let altairisSurgeCanvas=null;
// Electric body glow: the current drawing tinted blue-white and added on top, flickering, plus a halo.
function altairisSurgeGlow(c,key,frame,x,y,face,surge,f){if(typeof document==='undefined')return;const cv=altairisSurgeCanvas??=document.createElement('canvas');cv.width=700;cv.height=440;const o=cv.getContext('2d');o.clearRect(0,0,700,440);
 if(!altairisDrawSheet(o,key,frame,350,410,face))return;o.globalCompositeOperation='source-atop';o.fillStyle='rgb(70,140,255)';o.fillRect(0,0,700,440);o.globalCompositeOperation='source-over';
 const flicker=.7+.3*Math.sin(f*1.7)*Math.sin(f*.53);c.save();c.globalCompositeOperation='lighter';
 const halo=c.createRadialGradient(x,y-140,20,x,y-140,260);halo.addColorStop(0,'rgba(120,190,255,'+(.22*surge*flicker)+')');halo.addColorStop(1,'rgba(60,120,255,0)');c.fillStyle=halo;c.beginPath();c.ellipse(x,y-140,300,180,0,0,Math.PI*2);c.fill();
 c.globalAlpha=Math.min(.45,.26*surge*flicker+.05);if('filter' in c)c.filter='blur(3px)';c.drawImage(cv,x-350,y-410);c.filter='none';c.globalAlpha=Math.min(.2,.12*surge*flicker);c.drawImage(cv,x-350,y-410);c.restore();}
// While the beak lightning charges and fires, bolts run from the wings into the beak.
function altairisBeakFeed(c,x,y,bx,by,f,surge){const n=Math.round(1+3*Math.min(1,surge));for(let i=0;i<n;i++){const r=stormRng(i*29+Math.floor(f/2)*13),side=i%2?1:-1,sx=x+side*(80+r()*150),sy=y-120-r()*90;stormDrawBolt(c,stormBoltTree(r,sx,sy,bx,by,{width:1.3+.8*Math.min(1,surge),level:1,forks:2}),Math.min(1,.45+.5*surge),{sparkle:true,seed:f+i});}}
// Electricity crawling over Altairis: short forked arcs on its plumage, stronger when it charges or rages.
function paintAltairisArcs(c,x,y,f,intensity,face,seed=3){if(intensity<=0)return;const n=1+Math.round(5*intensity),cy=y-128;for(let i=0;i<n;i++){const r=stormRng(seed+i*41+Math.floor((f+i*2)/3)*7);if(r()>.35+.65*intensity)continue;const a=r()*Math.PI*2,rx=40+r()*190,ry=20+r()*78,sx=x+Math.cos(a)*rx,sy=cy+Math.sin(a)*ry*.9,da=(r()-.5)*1.4,ex=x+Math.cos(a+da)*(rx+(r()-.3)*70),ey=cy+Math.sin(a+da)*ry*.9+(r()-.5)*30;
 stormDrawBolt(c,stormBoltTree(r,sx,sy,ex,ey,{width:1+.6*intensity,level:1,forks:2}),.55+.45*intensity,{sparkle:intensity>.6,seed:seed+i});}}
/* Phase II arena: a giant tree trunk rises through the clouds; thick branches grow out of it and carry
   plank decks lashed on with rope. Gaps between decks stay open (Reina is caught by a branch below if she falls). */
const ALTAIRIS_TRUNK={x:1182,w:340};
function altairisHash(n){n=Math.imul(n^61,2654435761)^Math.imul(n,40503);return ((n>>>0)%1000)/1000;}
let altairisTrunkCache=null;
function altairisTrunkArt(img){if(!img||typeof document==='undefined')return img||null;if(altairisTrunkCache?.src===img)return altairisTrunkCache.cv;const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const o=cv.getContext('2d');o.drawImage(img,0,0);o.globalCompositeOperation='source-atop';
 const side=o.createLinearGradient(0,0,img.width,0);side.addColorStop(0,'rgba(8,12,28,.6)');side.addColorStop(.35,'rgba(8,12,28,.1)');side.addColorStop(.7,'rgba(8,12,28,.15)');side.addColorStop(1,'rgba(8,12,28,.65)');o.fillStyle=side;o.fillRect(0,0,img.width,img.height);o.fillStyle='rgba(20,30,60,.18)';o.fillRect(0,0,img.width,img.height);altairisTrunkCache={src:img,cv};return cv;}
function paintAltairisTree(c,g,r){const trunk=art.treetops?.trunk?.image,branch=art.treetops?.branch?.image,T=ALTAIRIS_TRUNK,deckY=FLOOR;
 // branches first so the trunk covers their roots and they appear to grow out of it
 const beams=[[20,T.x-40,1],[T.x+40,2226,-1],[855,T.x-60,1],[T.x+60,1510,-1]];
 for(const [x0,x1,dir] of beams){const w=x1-x0,h=Math.min(118,Math.max(70,w*.13));c.save();if(branch){if(dir<0){c.translate(x0+x1,0);c.scale(-1,1);}c.drawImage(branch,x0,deckY+12,w,h);}else{c.fillStyle='#5b4330';c.fillRect(x0,deckY+14,w,h*.7);}c.restore();
  // shade the underside so the branch reads as round
  const sh=c.createLinearGradient(0,deckY+12,0,deckY+12+h);sh.addColorStop(0,'rgba(10,14,30,0)');sh.addColorStop(1,'rgba(10,14,30,.45)');c.fillStyle=sh;c.fillRect(x0,deckY+12,w,h);}
 // the trunk, tiled from above the screen down into the clouds; shading is baked onto the bark only
 const bark=altairisTrunkArt(trunk);if(bark){const th=T.w*bark.height/bark.width;for(let y=-th+((deckY+140)%th);y<H+40;y+=th)c.drawImage(bark,T.x-T.w/2,y,T.w,th);}else{c.fillStyle='#5b4330';c.fillRect(T.x-T.w/2,-40,T.w,H+80);}
 const a=g.d.altairis;if(bark&&(a.attack?.id==='dark'||a.strikes.length)){c.save();c.globalAlpha=.1+.08*Math.sin(g.frame*.9);c.globalCompositeOperation='lighter';const th=T.w*bark.height/bark.width;for(let y=-th+((deckY+140)%th);y<H+40;y+=th)c.drawImage(bark,T.x-T.w/2,y,T.w,th);c.restore();}
}
function paintAltairisDeck(c,s,t){const y=FLOOR-s.top,x0=s.left,x1=s.right,th=24,seed=Math.round(x0);
 c.save();
 // shadow on the branch below
 c.fillStyle='rgba(8,10,20,.5)';c.fillRect(x0+6,y+th,x1-x0-12,9);
 // front edge: two long boards with grain running along them
 for(const [by,bh,base] of [[y+5,10,[122,84,50]],[y+15,9,[96,64,38]]]){const gr=c.createLinearGradient(0,by,0,by+bh);gr.addColorStop(0,'rgb('+base.map(v=>v+22).join(',')+')');gr.addColorStop(1,'rgb('+base.map(v=>v-26).join(',')+')');c.fillStyle=gr;c.fillRect(x0,by,x1-x0,bh);
  c.strokeStyle='rgba(52,32,16,.4)';c.lineWidth=1;for(let k=0;k<2;k++){c.beginPath();const gy=by+3+k*4;c.moveTo(x0,gy);for(let x=x0;x<=x1;x+=40)c.lineTo(x,gy+Math.sin(x*.05+k*2+seed)*1.2);c.stroke();}
  for(let x=x0+60+altairisHash(seed+by)*80;x<x1-10;x+=170+altairisHash(x|0)*120){c.fillStyle='rgba(40,24,12,.8)';c.fillRect(x,by,2,bh);}
  c.fillStyle='rgba(255,230,180,.16)';c.fillRect(x0,by,x1-x0,1);}
 // walking surface: plank tops seen at a low angle, with seams, tone changes and nails
 for(let x=x0,i=0;x<x1;x+=26,i++){const w=Math.min(26,x1-x),tone=(altairisHash(i*7+seed)-.5)*30;c.fillStyle='rgb('+(184+tone|0)+','+(140+tone|0)+','+(92+tone*.6|0)+')';c.fillRect(x,y-2,w,7);
  c.fillStyle='rgba(60,36,18,.75)';c.fillRect(x,y-2,1.5,7);c.fillStyle='rgba(255,236,196,.35)';c.fillRect(x+1.5,y-2,w-2,1.5);c.fillStyle='#3a2a1e';c.fillRect(x+12,y+2,2,1.5);}
 // joist ends under the deck
 for(let x=x0+30;x<x1-20;x+=96){c.fillStyle='#5d3f26';c.fillRect(x,y+th,14,10);c.fillStyle='rgba(30,18,10,.55)';c.fillRect(x,y+th+7,14,3);}
 // rope lashings binding the deck to its branch
 for(let x=x0+48;x<x1-30;x+=150){c.strokeStyle='#cfae74';c.lineWidth=2.4;for(let k=0;k<3;k++){c.beginPath();c.moveTo(x+k*4,y-1);c.quadraticCurveTo(x+k*4+5,y+th*.6,x+k*4+2,y+th+16);c.stroke();}}
 // moss along the deck in places
 for(let x=x0+10,i=0;x<x1-10;x+=55,i++){if(altairisHash(i*17+seed)<.55)continue;const len=14+altairisHash(i*3)*28;c.fillStyle='rgba(112,148,56,.95)';for(let m=0;m<len;m+=4){c.beginPath();c.ellipse(x+m,y-1+Math.sin(m+i)*.8,3.2,2.2,0,0,Math.PI*2);c.fill();}}
 // splintered ends at the open edges
 for(const [ex,d] of [[x0,1],[x1,-1]]){c.fillStyle='#3f2a19';c.beginPath();c.moveTo(ex,y-2);for(let k=0;k<6;k++)c.lineTo(ex+d*(k%2?8:1),y-2+k*(th+2)/5);c.lineTo(ex,y+th);c.closePath();c.fill();}
 // ivy hanging from the edge, swaying
 for(let x=x0+25,i=0;x<x1-20;x+=70+altairisHash(i*5+seed)*60,i++){const len=18+altairisHash(i*11+1)*34,sw=Math.sin(t*.03+i)*4;c.strokeStyle='#3f6a2e';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y+th-2);c.quadraticCurveTo(x+sw,y+th+len*.5,x+sw*1.6,y+th+len);c.stroke();c.fillStyle='#5f9a3e';for(let k=1;k<4;k++){c.beginPath();c.ellipse(x+sw*k*.5,y+th+len*k/3.4,3.4,2.2,k,0,Math.PI*2);c.fill();}}
 c.restore();}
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
 if(r.area===2)paintAltairisTree(c,g,r);
 for(const s of r.solids(g)){const moving=r.crumble.get(s);c.save();if(moving&&moving-g.frame<20)c.translate(Math.sin(g.frame*1.9)*4,0);
  if(r.area===2)paintAltairisDeck(c,s,g.visualFrame);else paintCanopyLedge(c,{...s,style:'branch',trunk:(s.left+s.right)/2});

  if(r.area===1&&s.draft){for(let j=0;j<4;j++)altairisFX(c,'wind',g.frame/4+j*2,(s.left+s.right)/2,FLOOR-s.top-30-j*28,130,38);}
  c.restore();}
 c.restore();
}
function paintAltairis(c,g,e,offset){
 const a=e.altairis,f=g.frame,x=e.x-offset,y=FLOOR-e.y,frame=Math.floor((f-a.at)/4),m=a.attack;
// maelstrom is drawn first so Altairis stays in front of its own storm
 if(m?.id==='maelstrom'&&f-m.at>=180&&a.eye){const eye=a.eye.x-offset,R=ALTAIRIS.eyeRadius,top=-g.ruins.cameraY,cy=FLOOR-210,age=f-m.at-180;
  // Outside the eye: dark storm, wind spiralling round the eye, slanting rain and lightning.
  c.save();c.beginPath();c.rect(-20,top-40,Math.max(0,eye-R+20),H+80);c.rect(eye+R,top-40,Math.max(0,W-eye-R+20),H+80);c.clip();
  c.fillStyle='rgba(5,14,34,'+Math.min(.62,age/40)+')';c.fillRect(-20,top-40,W+40,H+80);
  for(let j=0;j<44;j++){const rad=R+30+j*19,ang=j*2.3+f*(.012+2.2/rad),len=.35+(j%5)*.09;c.strokeStyle='rgba('+(j%6?'176,206,232':'226,240,255')+','+(.1+.16*((j*7)%5)/4)+')';c.lineWidth=1.5+(j%4)*1.4;c.beginPath();c.ellipse(eye,cy,rad,rad*.42,0,ang,ang+len);c.stroke();}
  c.strokeStyle='rgba(185,210,235,.28)';c.lineWidth=1;for(let j=0;j<70;j++){const xx=((j*83+f*9)%(W+200))-100,yy=((j*57+f*16)%(H+60))+top-30;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-9,yy+22);c.stroke();}
  for(let k=0;k<2;k++){const r=stormRng(Math.floor((f+k*3)/6)*19+k);if(r()<.55)continue;const side=r()<.5?-1:1,bx=altairisClamp(eye+side*(R+60+r()*420),10,W-10),life=((f+k*3)%6);stormSkyStrike(c,bx,top-20,FLOOR,life+2,Math.floor((f+k*3)/6)*7+k);}
  c.restore();
  // The eye: a calm shaft of light between two wind walls.
  c.save();c.globalCompositeOperation='lighter';const shaft=c.createLinearGradient(0,top,0,FLOOR);shaft.addColorStop(0,'rgba(200,228,255,.22)');shaft.addColorStop(1,'rgba(200,228,255,0)');c.fillStyle=shaft;c.fillRect(eye-R+18,top,2*R-36,FLOOR-top);c.restore();
  for(const side of [-1,1])stormTornado(c,eye+side*R,FLOOR+6,f+side*40,{kind:'fast',height:FLOOR-top+40,bottom:60,top:96,seed:side>0?11:23,alpha:Math.min(.5,age/25)});
  text(c,'EYE OF THE STORM',eye,FLOOR+28,13,'#e3faff','center',true);
 }
 if(a.final?.phase==='counter'){
  if(altairisDrawSheet(c,'finish-'+g.currentGem(),(f-a.final.at)/4,g.p.x-offset,FLOOR-g.p.y,g.p.face,.82,false,180))return;
 }
 if(a.phase!=='defeated'&&!(a.stage===1&&y+g.ruins.cameraY<-100)){
  const key=ALTAIRIS_POSES.includes(a.phase)?a.phase:'hover';
  // Hovering: a slower, steady wingbeat. The drawings keep the torso still and one smooth bob is added in time with
  // the beat (body lifts on the downstroke), so it floats instead of jittering between drawings.
  const hovering=key==='hover',beat=hovering?(g.visualFrame/ALTAIRIS_HOVER.step)%12:frame,drawY=y-(hovering?Math.sin(beat/12*Math.PI*2)*ALTAIRIS_HOVER.bob:0);
  if(!altairisDrawSheet(c,key,hovering?beat:frame,x-((e.face||1)*20),drawY,e.face||1)){
   const img=art.altairis?.concept?.image;if(img){c.save();c.translate(x,y);c.scale(e.face,1);c.drawImage(img,-250,-250,500,250);c.restore();}
  }
  if(a.phase==='frozen'){c.strokeStyle='#b9eeff95';c.lineWidth=5;c.beginPath();c.ellipse(x,y-98,105,82,0,0,Math.PI*2);c.stroke();}
  const charged=['absorb','rage','desperate','beak-tell','grand-pose','maelstrom','impossible'].includes(a.phase),surge=altairisSurge(g,e);
  if(surge>0)altairisSurgeGlow(c,key,frame,x-((e.face||1)*20),drawY,e.face||1,surge,f);
  paintAltairisArcs(c,x,drawY,f,a.phase==='exhausted'?.25:Math.max(charged?1:.32,surge*1.6),e.face||1,(e.x|0)%7);
  if(m?.id==='beak'&&surge>0)altairisBeakFeed(c,x,drawY,m.ox-offset,FLOOR-m.oy,f,surge);
 }
 for(const q of a.strikes){const qx=q.x-offset,sy=FLOOR-(q.y??0),delay=q.at-q.born,left=q.at-f,seed=Math.round(q.x)+q.born*3;if(left>0)stormGroundSparks(c,qx,sy,1-left/delay,f,seed);else stormSkyStrike(c,qx,-g.ruins.cameraY-20,sy,f-q.at,seed);}
 if(m?.id==='beak'&&f-m.at<m.tell+m.active){const age=f-m.at,active=age>=m.tell,lines=altairisBoltLines(g,e,m),seed=m.at+m.shot*5;
  if(!active){const u=age/m.tell,bx=m.ox-offset,by=FLOOR-m.oy;c.save();c.globalCompositeOperation='lighter';const glow=c.createRadialGradient(bx,by,0,bx,by,14+30*u);glow.addColorStop(0,'rgba(240,250,255,'+(.5+.5*u)+')');glow.addColorStop(.35,'rgba(110,190,255,'+(.45*u+.15)+')');glow.addColorStop(1,'rgba(60,120,255,0)');c.fillStyle=glow;c.beginPath();c.arc(bx,by,14+30*u,0,Math.PI*2);c.fill();c.restore();
   if(age%4<3)for(const [i,[x,y,xx,yy]] of lines.entries())stormDrawBolt(c,[{pts:stormJag(stormRng(seed+i*11+Math.floor(age/4)),x-offset,FLOOR-y,xx-offset,FLOOR-yy,10,5),w:.7}],.18+.22*u,{sparkle:false});}
  else{const rand=stormRng(seed*5+Math.floor((age-m.tell)/2)),alpha=Math.min(1,1.25-(age-m.tell)/m.active*.5);const segs=[];for(const [i,[x,y,xx,yy]] of lines.entries())segs.push(...stormBoltTree(rand,x-offset,FLOOR-y,xx-offset,FLOOR-yy,{rough:16,width:i?2.6:4.4,level:i?1:2,forks:i?3:6}));stormDrawBolt(c,segs,alpha,{seed:seed+age});}}
 if(m?.id==='return'&&f-m.at<m.tell){c.fillStyle='#f5d894';text(c,m.edge===1?'◀':'▶',m.edge===1?W-70:68,FLOOR-g.p.y-140,45,'#ffe899','center',true);}
 if(g.ruins.chaseTell){const q=g.ruins.chaseTell;c.strokeStyle='#a5dafd';c.setLineDash([9,12]);c.beginPath();c.moveTo(x,y-120);c.lineTo(q.x-offset,FLOOR-q.y);c.stroke();c.setLineDash([]);}
 for(const q of a.hazards){if(q.type==='crescent'){altairisFX(c,'crescent',f-q.born,q.x-offset,FLOOR-q.y,100,100,q.dir);}else{const fast=q.type==='fast';stormTornado(c,q.x-offset,FLOOR-q.y,f,{kind:fast?'fast':'grab',height:fast?250:320,bottom:fast?24:46,top:fast?130:240,seed:q.born%97,alpha:Math.min(1,(f-q.born)/12,q.life/20)});}}
 {const sl=g.ruins.slamAt;if(sl!=null&&f>=sl&&f-sl<26){const u=(f-sl)/26,px=g.p.x-offset,py=FLOOR-g.p.y;c.save();for(let i=0;i<14;i++){const ang=Math.PI*(i/13),d=18+u*(60+(i%3)*18),rr=8+u*20;c.fillStyle='rgba(190,170,140,'+(.5*(1-u))+')';c.beginPath();c.arc(px+Math.cos(ang)*d*1.4,py-Math.sin(ang)*d*.35-4,rr,0,Math.PI*2);c.fill();}
  c.strokeStyle='rgba(255,240,210,'+(.7*(1-u))+')';c.lineWidth=3*(1-u)+1;c.beginPath();c.ellipse(px,py,30+u*90,6+u*12,0,0,Math.PI*2);c.stroke();for(let i=0;i<8;i++){const ang=-Math.PI*(i+.5)/8,len=10+u*30;c.beginPath();c.moveTo(px+Math.cos(ang)*20,py+Math.sin(ang)*5);c.lineTo(px+Math.cos(ang)*(20+len),py+Math.sin(ang)*(5+len*.5));c.stroke();}c.restore();}}
 // Earth is not captured, so its vortex has no hold to fade. Collapse it
 // around the grounded actor rather than removing the effect in one frame.
 if(a.earthBreak&&f-a.earthBreak.at<20){const q=a.earthBreak,u=(f-q.at)/20;
  stormTornado(c,q.x-offset,FLOOR-q.y,f,{kind:'grab',height:Math.max(28,320*(1-u)),bottom:46*(1-u)+8,top:240*(1-u)+20,seed:q.seed%97,alpha:.65*(1-u)});}
 if(a.hold){const age=f-a.hold.at;a.lastHold={x:a.hold.x,y:a.hold.y,at:a.hold.at};paintAltairisGrabTornado(c,a.hold.x-offset,FLOOR-(g.ruins?.area===1?a.hold.y:0),f,a.hold.at%97,Math.min(1,age/8));}
 else if(a.pairEnd&&a.lastHold&&f-a.pairEnd.at<28){const q=a.lastHold;paintAltairisGrabTornado(c,q.x-offset,FLOOR-(g.ruins?.area===1?q.y:0),f,q.at%97,1-(f-a.pairEnd.at)/28);}

}
/* Electrocution: for about 2/3 of a second after a lightning hit, Reina flashes between an
   electric-white body and an x-ray frame showing her skeleton, with arcs crawling over her. */
const ALTAIRIS_SHOCK=40;let altairisShockCanvas=null;
function altairisSkeleton(c,top,bottom,body,face,lw){const h=bottom-top,Y=v=>top+v*h,hx=body.head?.c??body.chest?.c,cx=body.chest?.c??hx,px=body.hip?.c??cx,cw=Math.min(h*.085,(body.chest?.w??h*.17)*.42);
 c.save();c.lineCap=c.lineJoin='round';c.strokeStyle='#f3fbff';c.fillStyle='#f3fbff';c.shadowColor='rgba(140,210,255,.95)';c.shadowBlur=lw*4;c.lineWidth=lw;
 const seg=(pts)=>{c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))c.lineTo(q[0],q[1]);c.stroke();};
 // skull with eye sockets and jaw, turned the way she faces
 c.beginPath();c.ellipse(hx,Y(.068),h*.043,h*.052,0,0,Math.PI*2);c.fill();c.fillStyle='#0b1f4c';for(const ex of [-.004,.024]){c.beginPath();c.ellipse(hx+ex*h*face,Y(.066),h*.01,h*.012,0,0,Math.PI*2);c.fill();}
 seg([[hx-h*.018*face,Y(.104)],[hx+h*.006*face,Y(.116)],[hx+h*.03*face,Y(.104)]]);
 // spine from neck to hips, with vertebrae
 const sp=v=>hx+(px-hx)*Math.min(1,Math.max(0,(v-.12)/.4));seg([[hx,Y(.118)],[sp(.3),Y(.3)],[px,Y(.52)]]);for(let v=.14;v<.51;v+=.028)seg([[sp(v)-h*.011,Y(v)],[sp(v)+h*.011,Y(v)]]);
 // collarbones, ribs, pelvis
 seg([[cx-cw*1.1,Y(.172)],[sp(.165),Y(.165)],[cx+cw*1.1,Y(.172)]]);
 for(let i=0;i<5;i++){const v=.2+i*.032,w=cw*(1-i*.07);for(const sd of [-1,1]){c.beginPath();c.moveTo(sp(v),Y(v));c.quadraticCurveTo(sp(v)+sd*w*1.15,Y(v-.004),sp(v)+sd*w,Y(v+.028));c.stroke();}}
 c.beginPath();c.moveTo(px-cw*.9,Y(.5));c.quadraticCurveTo(px-cw*.7,Y(.565),px,Y(.555));c.quadraticCurveTo(px+cw*.7,Y(.565),px+cw*.9,Y(.5));c.quadraticCurveTo(px,Y(.53),px-cw*.9,Y(.5));c.stroke();
 // arms hang along her sides from the shoulders
 for(const sd of [-1,1]){const sx=cx+sd*cw*1.15;seg([[sx,Y(.18)],[sx+sd*h*.02,Y(.335)],[sx+sd*h*.028,Y(.47)]]);for(const fd of [-.012,0,.012])seg([[sx+sd*h*.028,Y(.47)],[sx+sd*h*(.028+fd),Y(.505)]]);}
 // legs: follow the two leg shapes she has at the knees and feet
 const kn=body.knee?.length>=2?[body.knee[0],body.knee.at(-1)]:[px-h*.035,px+h*.035],ft=body.foot?.length>=2?[body.foot[0],body.foot.at(-1)]:kn;
 for(const i of [0,1]){const hipx=px+(i?1:-1)*cw*.55;seg([[hipx,Y(.55)],[kn[i],Y(.76)],[ft[i],Y(.95)],[ft[i]+h*.045*face,Y(.975)]]);c.beginPath();c.arc(kn[i],Y(.76),h*.011,0,Math.PI*2);c.stroke();}
 c.restore();}
function altairisPaintShock(c,g,offset){if(typeof document==='undefined'||!c.getTransform)return false;const p=g.p,f=g.frame,age=f-p.altairisShock,cv=altairisShockCanvas??=document.createElement('canvas');
 if(cv.width!==c.canvas.width||cv.height!==c.canvas.height){cv.width=c.canvas.width;cv.height=c.canvas.height;}const o=cv.getContext('2d'),T=c.getTransform();o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.clearRect(0,0,cv.width,cv.height);o.setTransform(T);
 g._altairisShockPass=true;try{paintHero(o,g,offset);}finally{g._altairisShockPass=false;}o.setTransform(1,0,0,1,0,0);
 // her outline on screen, in device pixels: restore full opacity (the hurt flicker fades her) and read her body shape
 const hp=T.transformPoint({x:p.x-offset,y:FLOOR-p.y}),sx=Math.hypot(T.a,T.b),sy=Math.hypot(T.c,T.d),rx=Math.max(0,Math.floor(hp.x-230*sx)),ry=Math.max(0,Math.floor(hp.y-400*sy)),rw=Math.min(cv.width-rx,Math.ceil(460*sx)),rh=Math.min(cv.height-ry,Math.ceil(430*sy));
 let top=Infinity,bottom=-Infinity,body=null;
 if(rw>0&&rh>0){const img=o.getImageData(rx,ry,rw,rh),d=img.data;for(let i=3;i<d.length;i+=4)if(d[i]>8)d[i]=Math.min(255,d[i]*6);o.putImageData(img,rx,ry);
  const x0=Math.max(0,Math.floor(hp.x-rx-90*sx)),x1=Math.min(rw,Math.ceil(hp.x-rx+90*sx));
  for(let yy=0;yy<rh;yy+=2)for(let xx=x0;xx<x1;xx+=2)if(d[(yy*rw+xx)*4+3]>120){top=Math.min(top,yy);bottom=Math.max(bottom,yy);break;}
  // widest run of body pixels on a row (ignores the thin sword blade)
  const run=v=>{const yy=Math.round(top+(bottom-top)*v);let best=null,st=-1;for(let xx=x0;xx<=x1;xx++){const on=xx<x1&&d[(yy*rw+xx)*4+3]>120;if(on&&st<0)st=xx;if(!on&&st>=0){if(!best||xx-st>best[1]-best[0])best=[st,xx];st=-1;}}return best&&{c:rx+(best[0]+best[1])/2,w:best[1]-best[0]};};
  const runs=v=>{const yy=Math.round(top+(bottom-top)*v),out=[];let st=-1;for(let xx=x0;xx<=x1;xx++){const on=xx<x1&&d[(yy*rw+xx)*4+3]>120;if(on&&st<0)st=xx;if(!on&&st>=0){if(xx-st>6*sx)out.push(rx+(st+xx)/2);st=-1;}}return out;};
  if(top<bottom)body={head:run(.075),chest:run(.27),hip:run(.52),knee:runs(.76),foot:runs(.95)};}
 const xray=age>=2&&Math.floor(age/3)%2===1;c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 if(!xray){c.drawImage(cv,0,0);o.globalCompositeOperation='source-atop';o.fillStyle='rgba(190,230,255,1)';o.fillRect(0,0,cv.width,cv.height);c.globalAlpha=age<2?.85:.45;c.drawImage(cv,0,0);c.globalAlpha=1;}
 else{o.globalCompositeOperation='source-atop';o.fillStyle='#0b1f4c';o.fillRect(0,0,cv.width,cv.height);c.shadowColor='rgba(120,200,255,.95)';c.shadowBlur=16*sx;c.drawImage(cv,0,0);c.shadowBlur=0;
  if(body)altairisSkeleton(c,ry+top+3*sy,ry+bottom,body,p.face||1,Math.max(1.5,2.4*sx));}
 // arcs crawling over her
 if(top<bottom){const r=stormRng(f*3+7),h=bottom-top,cx=body?.chest?.c??hp.x;for(let i=0;i<3;i++){const ax=cx+(r()-.5)*h*.22,ay=ry+top+r()*h,bx=ax+(r()-.5)*h*.3,by=ay+(r()-.5)*h*.25;stormDrawBolt(c,[{pts:stormJag(r,ax,ay,bx,by,10,4),w:1.4*sx}],.9,{sparkle:true,seed:f+i});}}
 c.restore();return true;}
// Timeline is in simulation ticks, not atlas frames. Play all twelve lift
// drawings within 20 ticks, loop the spin, and never wrap a slam back to frame 0.
function altairisHoldPose(a,p,f){
 if(a.hold){const age=f-a.hold.at;return {kind:age<20?'tornado-lift':'tornado-spin',index:age<20?Math.min(11,Math.floor(age*12/20)):Math.floor((age-20)*12/40)%12,x:p.x,y:p.y};}
 const q=a.pairEnd,age=f-q.at,index=Math.min(11,Math.floor(age*12/24));
 // The combat state resolves damage immediately. Interpolate the drawing from
 // the released position to the real actor position so no teleport is visible.
 const t=altairisClamp(age/(q.kind==='tornado-slam-side'?20:10),0,1),u=t*t*(3-2*t);
 const fx=q.fromX??p.x,fy=q.fromY??p.y;
 const slide=q.kind==='tornado-slam-side'?Math.min(1,age/8):u;
 const bounce=q.kind==='tornado-slam-ground'&&age>=12&&age<=18?Math.sin((age-12)*Math.PI/6)*9:0;
 return {kind:q.kind,index,x:fx+(p.x-fx)*slide,y:fy+(p.y-fy)*u+bounce};
}
function paintAltairisHero(c,g,offset){if(!g.ruins?.altairisRun)return false;const p=g.p,a=g.d.altairis,f=g.frame,form=g.currentGem(),x=p.x-offset,y=FLOOR-p.y;
 if(a.final?.phase==='counter')return !!art.altairis?.['finish-'+form]?.image;
 if(a.hold||a.pairEnd&&f-a.pairEnd.at<28){const q=altairisHoldPose(a,p,f);return altairisDrawSheet(c,q.kind+'-'+form,q.index,q.x-offset,FLOOR-q.y,p.face);}
 if(!g._altairisShockPass&&p.altairisShock!=null&&f-p.altairisShock>=0&&f-p.altairisShock<ALTAIRIS_SHOCK&&altairisPaintShock(c,g,offset))return true;
 let key=a.teeter?'teeter':a.catch?'branch-catch':a.resolveAt>f?'resolve':!a.resolved&&!p.move&&!(p.down>f)&&g.ruins.edgeNear(p.x)?(Math.abs(g.input.x)>0?'wobble':'worry'):null;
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
