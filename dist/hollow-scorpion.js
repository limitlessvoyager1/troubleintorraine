/* Hollow Scorpion: underground ambush, directional shell and paired pincer combat. 60 Hz. */
'use strict';
const HOLLOW_SCORPION=Object.freeze({name:'Hollow Scorpion',hp:285,height:94,radius:104,speed:205*.7/60,burrowSpeed:352*1.5/60,
 chill:180,daze:90,flip:180,turn:20,guard:60,burrow:{dig:30,min:60,max:120,lock:30,warn:40,earthWarn:70,active:12,cooldown:360,damage:16},
 grab:{range:90,tell:24,active:10,miss:40,cooldown:300,squeeze:30,presses:12,extra:2,sting:120,damage:4,stingDamage:23},
 tail:{min:200,max:450,tell:30,active:8,stuck:50,recover:28,damage:13},
 spit:{tell:24,recover:35,damage:7},counter:{active:12,range:132,damage:10},poison:{duration:240,interval:60,damage:3}});
const HOLLOW_FORMS=['normal','fire','ice','storm','magnetic','earth'],HOLLOW_PAIRED=['hold-lift','hold-squeeze','hold-sting','hold-throw','hold-escape'];
const HOLLOW_MOVES=['idle','walk','turn','dig','surface','grab-warn','lunge','grab-miss','tail-warn','tail-strike','tail-stuck','spit','shell-up','counter','hit-front','hit-back','flip','flipped','right-itself','dazed','defeat'];
const HOLLOW_PATH='assets/enemies/hollow-scorpion/';
Object.assign(MINE_ART,Object.fromEntries([...HOLLOW_MOVES,...HOLLOW_PAIRED.flatMap(k=>HOLLOW_FORMS.map(f=>k+'-'+f)),'ridge','venom','sand','sparks','tail-joint','tail-tip','tail-strike-body','tail-stuck-body'].map(k=>['hollow-scorpion-'+k,{src:HOLLOW_PATH+k+'.png'}])));
async function loadHollowScorpionManifest(){
 MINE_MANIFESTS['hollow-scorpion']=await fetch(HOLLOW_PATH+'manifest.json').then(r=>{if(!r.ok)throw Error('Missing Hollow Scorpion atlas');return r.json();});
}
function hollowNote(g,e,name,extra={}){e.hollow.events.push({frame:g.frame,name,...extra});if(e.hollow.events.length>160)e.hollow.events.shift();g.log(name);}
function makeHollowScorpion(g,r,local){
 const y=mineTop(r.areaInfo,local);
 return {...freshActor(ruinsWorld(local),HOLLOW_SCORPION.hp,-1),kind:'hollow-scorpion',mine:{id:'hollow-scorpion',cfg:HOLLOW_SCORPION,born:g.frame,travel:0},
  hollow:{phase:'stalk',at:g.frame,ready:g.frame+55,burrowReady:0,grabReady:0,lastBurrow:g.frame,front:0,rear:0,chain:0,tailCount:0,behindAt:null,chilled:0,hold:null,events:[]},y,floorY:y,elementRules:true,weaknesses:['ice'],resistances:['earth'],metal:false,metalArmor:false,slideWeight:'heavy'};
}
function hollowPhase(g,e,phase,duration=0){const s=e.hollow;s.phase=phase;s.at=g.frame;s.until=g.frame+duration;hollowNote(g,e,phase);}
function hollowFloor(r,e){e.y=e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));}
function hollowDaze(g,e,anim='dazed',duration=HOLLOW_SCORPION.daze){const s=e.hollow;s.dazeUntil=g.frame+duration;s.chain=s.front=s.rear=0;hollowPhase(g,e,anim,Math.min(duration,anim==='tail-stuck'?50:anim==='grab-miss'?40:duration));}
function hollowRelease(g,r,e,escape=false,interrupted=false){
 const s=e.hollow,h=s.hold;if(!h)return;const p=g.p;s.hold=null;
 const man=MINE_MANIFESTS['hollow-scorpion'],spec=man?.moves[h.stage],scale=HOLLOW_SCORPION.height/(man?.idleHeight??186),release=(spec?.reinaReleaseX??(escape?485:513))-(man?.centerX??225);
 p.x=clamp(e.x+h.dir*(interrupted?85:release*scale),W+30,2*W-30);p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(p.x));p.move=null;p.recoil=interrupted?0:h.dir*(escape?150:330);p.vy=interrupted?0:escape?110:170;p.stagger=g.frame+(escape?8:24);if(!escape&&!interrupted)p.down=g.frame+58;
 if(escape||interrupted)hollowDaze(g,e);else{hollowPhase(g,e,'recover',36);s.ready=g.frame+36;}
 hollowNote(g,e,escape?'grab escaped':interrupted?'grab interrupted':'grab threw Reina');
}
function hollowInput(g,kind,pressed){const e=spiderPaired(g),h=e?.hollow?.hold;if(!h)return false;
 if(pressed&&kind==='attack'&&(h.stage==='hold-lift'||h.stage==='hold-squeeze')){h.presses++;if(h.presses>=HOLLOW_SCORPION.grab.presses+HOLLOW_SCORPION.grab.extra*h.squeezes){h.stage='hold-escape';h.at=g.frame;hollowNote(g,e,'escape reached');}}
 return true;
}
function hollowCanGrab(g,r,e){const p=g.p;return !r.detesta?.paired&&!r.detesta?.wrapped&&p.hp>0&&p.down<=g.frame&&!p.mineWeb&&!spiderPaired(g)&&!['dodge','evade'].includes(p.move?.id)&&Math.abs(p.y-e.floorY)<38&&(p.x-e.x)*e.face>=0&&(p.x-e.x)*e.face<=HOLLOW_SCORPION.grab.range+20;}
function hollowGrab(g,r,e){
 if(!hollowCanGrab(g,r,e))return false;
 const p=g.p,s=e.hollow,f=g.frame;
 s.hold={stage:'hold-lift',start:f,at:f,dir:e.face,form:g.currentGem(),presses:0,squeezes:0};p.move=null;p.recoil=p.vy=p.speed=0;g.comboLink=g.chargeGesture=null;hollowNote(g,e,'grab captured');return true;
}
function hollowPoison(g){
 const p=g.p,f=g.frame;if(p.hollowPoison?.until>f)return false;
 p.hollowPoison={unblockable:true,until:f+HOLLOW_SCORPION.poison.duration,next:f+HOLLOW_SCORPION.poison.interval};g.log('Hollow Scorpion · poisoned');return true;
}
function hollowTickPoison(g){
 const p=g.p,q=p.hollowPoison,f=g.frame;if(!q)return;
 if(f>=q.next&&q.next<=q.until){if(!g.options.heroHP){p.hp=Math.max(0,p.hp-HOLLOW_SCORPION.poison.damage);p.mineStatusTick={at:f,kind:'poison'};mineNumber(g,p,HOLLOW_SCORPION.poison.damage,'hero');}q.next+=HOLLOW_SCORPION.poison.interval;g.log('Hollow poison tick');}
 if(f>=q.until||p.hp<=0)delete p.hollowPoison;
}
function hollowHit(g,e,damage,move,launch=0,poison=false){
 const p=g.p,before=p.hp,old=p.hurtAt,dir=Math.sign(p.x-e.x)||e.face;
 const hit=g.applyDamage('hero',damage,launch?290:135,dir,move,launch,'normal',0,e);
 if(hit&&(p.hurtAt!==old||p.hp<before)){if(poison)hollowPoison(g);hollowNote(g,e,'hit '+move);return true;}return false;
}
function hollowHoldStep(g,r,e){
 const s=e.hollow,h=s.hold,p=g.p,f=g.frame,d=HOLLOW_SCORPION.grab;
 if(!p.hp||!e.hp){hollowRelease(g,r,e,false,true);return;}
 const man=MINE_MANIFESTS['hollow-scorpion'],scale=HOLLOW_SCORPION.height/(man?.idleHeight??186),spec=man?.moves[h.stage],release=(spec?.reinaReleaseX??(h.stage==='hold-throw'?513:485))-(man?.centerX??225),base=(spec?.reinaX??401)-(man?.centerX??225),u=clamp((f-h.at)/24,0,1),moving=h.stage==='hold-throw'||h.stage==='hold-escape';const x=clamp(e.x+h.dir*(moving?base+(release-base)*u:base)*scale,W+30,2*W-30);p.x=x;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(x));p.move=null;p.face=-h.dir;p.recoil=p.vy=p.speed=0;p.stagger=Math.max(p.stagger,f+2);g.input.guard=false;
 if(h.stage==='hold-escape'){if(f-h.at>=24)hollowRelease(g,r,e,true);return;}
 if(h.stage==='hold-throw'){if(f-h.at>=24)hollowRelease(g,r,e);return;}
 if(h.stage==='hold-sting'){if(f-h.at>=24){h.stage='hold-throw';h.at=f;}return;}
 const age=f-h.start;if(age>=18&&h.stage==='hold-lift'){h.stage='hold-squeeze';h.at=f;}
 if(age>=d.sting){h.stage='hold-sting';h.at=f;hollowHit(g,e,d.stingDamage,'Pincer hold venom sting',0,true);hollowNote(g,e,'hold sting');return;}
 if(age>0&&age%d.squeeze===0){h.squeezes++;hollowHit(g,e,d.damage,'Pincer squeeze');hollowNote(g,e,'squeeze',{presses:d.presses+d.extra*h.squeezes});}
}
function hollowStart(g,r,e,id){
 const s=e.hollow,f=g.frame,p=g.p,d=HOLLOW_SCORPION;
 if(e.hp<=0||s.hold||s.phase!=='stalk'||f<s.ready)return false;
 if(id==='grab'){if(f<s.grabReady||p.down>f||spiderPaired(g))return false;s.grabReady=f+d.grab.cooldown;hollowPhase(g,e,'grab-warn',d.grab.tell);warnGuard(g,e,{unblockable:true});}
 else if(id==='tail'){s.tailCount++;hollowPhase(g,e,'tail-warn',d.tail.tell);}
 else if(id==='spit'){hollowPhase(g,e,'spit',d.spit.tell+d.spit.recover);s.shot=false;}
 else if(id==='guard'){s.front=0;hollowPhase(g,e,'shell-up',d.guard);}
 else if(id==='burrow'){if(f<s.burrowReady)return false;s.lastBurrow=f;s.burrowReady=f+d.burrow.cooldown;s.chain=0;s.tailCount=0;hollowPhase(g,e,'dig',d.burrow.dig*(s.chilled>f?2:1));}
 else if(id==='turn'){hollowPhase(g,e,'turn',d.turn*(s.chilled>f?2:1));}
 else return false;
 s.hit=false;return true;
}
function hollowUnderground(e){return ['travel','warning'].includes(e.hollow.phase);}
function hollowDamage(g,e,raw,force,dir,move,launch,element,source){
 const s=e.hollow,f=g.frame,d=HOLLOW_SCORPION;if(e.hp<=0)return false;
 if(hollowUnderground(e)){if(element==='ice'){s.chilled=f+d.chill;hollowDaze(g,e);s.sandUntil=f+24;hollowNote(g,e,'ice surfaced early');}return false;}
 const origin=source?.hollowHitX??(Number.isFinite(source?.x)?source.x:g.p.x),top=g.p.y>e.y+d.height*.65&&!source?.mineProp&&!(Number.isFinite(source?.x)),front=top||(origin-e.x)*e.face>=0;
 const flipped=s.phase==='flipped'||s.phase==='flip',dazed=s.dazeUntil>f;
 if(s.phase==='surface'&&element!=='earth')hollowDaze(g,e);
 if(element==='ice')s.chilled=f+d.chill;
 const open=flipped||dazed||s.dazeUntil>f;const factor=flipped?2:open||!front?1:s.phase==='shell-up'?0:element==='ice'?.25:.10;
 const amount=Math.round(raw*factor*enemyElementMultiplier(e,element)*100)/100;
 if(!g.options.trollHP)e.hp=Math.max(0,e.hp-amount);
 if(front&&!open){s.frontSpark=f+18;g.fx('guardSpark',e.x+e.face*30,e.y+60,{dir,life:18});g.sound?.('earthGuard');s.front++;s.rear=0;if(element==='storm')s.stun=f+30;}
 else if(!flipped&&!open){s.rear++;s.front=0;if(s.rear>=3){s.rear=0;s.stun=f+20;e.hurtAt=f;s.hitBack=f+18;}}
 if(amount>0)mineNumber(g,e,amount,g.enemyKey(e));s.chain++;s.lastHit=f;hollowNote(g,e,'damage',{amount,front,element,factor});
 if(launch&&element!=='earth'&&element!=='magnetic'&&(s.dazeUntil>f||s.chilled>f)&&!flipped){if(s.hold)hollowRelease(g,g.ruins,e,false,true);s.dazeUntil=0;hollowPhase(g,e,'flip',18);s.flipUntil=f+d.flip;}
 if(e.hp<=0){e.defeatAt=f;if(s.hold)hollowRelease(g,g.ruins,e,false,true);hollowPhase(g,e,'defeat');}
 return true;
}
function hollowStep(g,r,e){
 const s=e.hollow,p=g.p,f=g.frame,d=HOLLOW_SCORPION;let age=f-s.at,dx=p.x-e.x,dist=Math.abs(dx),front=dx*e.face>=0,chill=s.chilled>f?.5:1;
 e.speed=0;e.recoil=e.vy=0;e.magneticCarry=e.manipulated=e.hikiHeld=false;hollowFloor(r,e);
 if(s.hold){hollowHoldStep(g,r,e);return;}if(e.hp<=0)return;
 // Chill is a dedicated status: the shell does not become a generic suspended ice block.
 e.frozenUntil=0;e.down=e.stagger=e.reel=0;
 const move=delta=>{const nx=clamp(e.x+delta,W+45,2*W-45);if(r.surfaceAt(ruinsLocal(nx))){e.x=nx;hollowFloor(r,e);e.speed=delta*60;e.mine.travel+=Math.abs(delta);}};
 const stalk=()=>{hollowPhase(g,e,'stalk');s.ready=f+12;};
 const phase=s.phase;
 if(phase==='flip'){if(f>=s.until)hollowPhase(g,e,'flipped',Math.max(1,s.flipUntil-f));return;}
 if(phase==='flipped'){if(f>=s.flipUntil){hollowPhase(g,e,'right-itself',24);if(dist<130)hollowHit(g,e,3,'Shell rollover',105);}return;}
 if(phase==='right-itself'){if(f>=s.until)stalk();return;}
 if(['tail-stuck','grab-miss','dazed'].includes(phase)){if(f>=s.dazeUntil){stalk();}else if(f>=s.until&&phase!=='dazed')hollowPhase(g,e,'dazed',s.dazeUntil-f);return;}
 if(s.stun>f&&!hollowUnderground(e))return;
 if(phase==='dig'){if(f>=s.until){s.travelTime=clamp(Math.round(dist/(d.burrowSpeed*chill))+30,d.burrow.min,d.burrow.max);hollowPhase(g,e,'travel',s.travelTime);}return;}
 if(phase==='travel'){if(age<s.travelTime-d.burrow.lock)move(clamp(dx,-d.burrowSpeed*chill,d.burrowSpeed*chill));if(f>=s.until){hollowPhase(g,e,'warning',g.currentGem()==='earth'?d.burrow.earthWarn:d.burrow.warn);s.lockX=e.x;g.earthShake?.(5);g.sound?.('earthCrash');}return;}
 if(phase==='warning'){if(f>=s.until){hollowPhase(g,e,'surface',d.burrow.active);s.sandUntil=f+24;s.hit=false;}return;}
 if(phase==='surface'){if(!s.hit&&dist<105&&p.y-e.y<95){s.hit=hollowHit(g,e,d.burrow.damage,'Burrow eruption',250);}if(f>=s.until){if(!s.hit)hollowDaze(g,e);else hollowPhase(g,e,'recover',30);}return;}
 if(phase==='turn'){if(f>=s.until){e.face=Math.sign(dx)||e.face;s.behindAt=null;stalk();}return;}
 if(phase==='grab-warn'){if(f>=s.until)hollowPhase(g,e,'lunge',d.grab.active);return;}
 if(phase==='lunge'){
  if(!s.hit){const advance=Math.max(0,Math.min(11,dist-82));move(e.face*advance);if(age>=3&&hollowGrab(g,r,e)){s.hit=true;return;}}
  if(f>=s.until)hollowDaze(g,e,'grab-miss');return;}
 if(phase==='tail-warn'){if(f>=s.until){s.tailX=clamp(p.x,e.x+Math.min(0,e.face*d.tail.max),e.x+Math.max(0,e.face*d.tail.max));s.tailY=p.y+64;hollowPhase(g,e,'tail-strike',d.tail.active);}return;}
 if(phase==='tail-strike'){if(!s.hit&&age>=2&&age<=5&&front&&hollowTailContact(g,e,p))s.hit=hollowHit(g,e,d.tail.damage,'Tail strike',0,true);
  if(f>=s.until){if(!s.hit)hollowDaze(g,e,'tail-stuck');else hollowPhase(g,e,'recover',d.tail.recover);}return;}
 if(phase==='spit'){if(!s.shot&&age>=d.spit.tell){s.shot=true;const x=e.x+e.face*27,y=e.y+90,tx=p.x,ty=p.y+80;(r.hollowShots??=[]).push({x,y,x0:x,y0:y,tx,ty,at:f,time:Math.max(24,Math.ceil(Math.abs(tx-x)/6)),source:e});hollowNote(g,e,'venom spit launched');}if(f>=s.until)stalk();return;}
 if(phase==='shell-up'){if(f>=s.until)hollowPhase(g,e,'counter',d.counter.active);return;}
 if(phase==='counter'){if(!s.hit&&front&&dist<d.counter.range&&p.y-e.y<90)s.hit=hollowHit(g,e,d.counter.damage,'Pincer counter');if(f>=s.until)hollowPhase(g,e,'recover',26);return;}
 if(phase==='recover'){if(f>=s.until)stalk();return;}
 if(g.options.ai==='idle'||r.protected>f||f<s.ready||p.hp<=0)return;
 if(s.lastHit!==undefined&&f-s.lastHit>150){s.chain=s.rear=0;}
 if(!front){s.behindAt??=f;if(f-s.behindAt>=60){if(f>=s.burrowReady&&Math.random()<.5)hollowStart(g,r,e,'burrow');else hollowStart(g,r,e,'turn');}return;}else s.behindAt=null;
 if(s.front>=2&&hollowStart(g,r,e,'guard'))return;
 if((s.chain>=3||f-s.lastBurrow>=480||dist>650)&&hollowStart(g,r,e,'burrow'))return;
 if(dist<=d.grab.range&&hollowStart(g,r,e,'grab')){s.tailCount=0;return;}
 if(dist>=d.tail.min&&dist<=d.tail.max&&s.tailCount<2&&hollowStart(g,r,e,'tail'))return;
 if(s.tailCount>=2&&f>=s.burrowReady&&dist>150&&hollowStart(g,r,e,'burrow'))return;
 if(dist>d.tail.max&&dist<=650&&s.tailCount<2&&hollowStart(g,r,e,'spit')){s.tailCount++;return;}
 if(dist>78)move(e.face*d.speed*chill);
}
function hollowTickShots(g,r){const p=g.p,f=g.frame;r.hollowShots=(r.hollowShots??[]).filter(q=>{
 const u=clamp((f-q.at)/q.time,0,1);q.x=q.x0+(q.tx-q.x0)*u;q.y=q.y0+(q.ty-q.y0)*u+Math.sin(Math.PI*u)*100;
 if(Math.abs(q.x-p.x)<33&&q.y>p.y&&q.y<p.y+150){hollowHit(g,q.source,HOLLOW_SCORPION.spit.damage,'Venom glob',0,true);(r.hollowSplashes??=[]).push({x:q.x,y:q.y,at:f});return false;}if(u===1)(r.hollowSplashes??=[]).push({x:q.x,y:mineTop(r.areaInfo,ruinsLocal(q.x)),at:f});return u<1;});}
function hollowFrame(g,e){
 const s=e.hollow,f=g.frame,age=f-s.at;let key=s.phase,i=0;
 if(s.hold){key=s.hold.stage+'-'+s.hold.form;i=s.hold.stage==='hold-squeeze'?Math.floor((f-s.hold.at)/3)%12:clamp(Math.floor((f-s.hold.at)*12/(s.hold.stage==='hold-lift'?18:24)),0,11);return {key,i};}
 if(key==='stalk'||key==='recover'){key=Math.abs(e.speed)>1?'walk':'idle';i=key==='walk'?Math.floor(e.mine.travel/2.5)%12:Math.floor(f/5)%12;if(s.hitBack>f){key='hit-back';i=clamp(6-Math.ceil((s.hitBack-f)/3),0,5);}return {key,i};}
 if(key==='warning'||key==='travel')return {key:'ridge',i:Math.floor(f/4)%12};
 if(key==='flipped'||key==='dazed'||key==='shell-up')i=Math.floor(f/5)%12;
 else if(key==='defeat')i=clamp(Math.floor(age/5),0,11);
 else if(key==='spit')i=age<24?Math.min(4,Math.floor(age/5)):clamp(5+Math.floor((age-24)/5),5,11);
 else i=clamp(Math.floor(age/Math.max(1,s.until-s.at)*12),0,11);
 return {key,i};
}
function paintHollowScorpion(c,g,offset,e){
 const man=MINE_MANIFESTS['hollow-scorpion'],s=e.hollow;if(!man)return;
 const q=hollowFrame(g,e),key=q.key==='tail-strike'||q.key==='tail-stuck'?q.key+'-body':q.key,im=art.mines?.['hollow-scorpion-'+key]?.image,x=e.x-offset,y=FLOOR-e.y,scale=HOLLOW_SCORPION.height/man.idleHeight;
 if(hollowUnderground(e)){
  const warn=s.phase==='warning',pulse=Math.sin(g.frame*.32),h=warn?18+4*pulse:12+3*pulse;
  ellipse(c,x,y+1,60,5,'#201707bb');
  c.save();const gr=c.createLinearGradient(x,y-h,x,y+3);gr.addColorStop(0,'#c9a06b');gr.addColorStop(.55,'#8e653c');gr.addColorStop(1,'#36251a');c.fillStyle=gr;c.beginPath();c.moveTo(x-63,y);c.quadraticCurveTo(x-28,y-8,x-13,y-h);c.quadraticCurveTo(x+7,y-h-5,x+25,y-8);c.quadraticCurveTo(x+44,y-2,x+64,y);c.closePath();c.fill();c.restore();
  if(warn){mineGlow(c,x,y,100,'245,192,103',.48);for(let j=0;j<7;j++)stroke(c,x,y,x+Math.cos(j*2.39)*75,y+Math.sin(j*2.39)*8,'#e1ba7c',2);}
  if(im)c.drawImage(im,(q.i%6)*man.cell[0]+man.centerX-170,Math.floor(q.i/6)*man.cell[1]+man.baseline-60,340,65,x-88,y-40,176,44);
  for(let j=0;j<10;j++){const v=((g.frame+j*7)%29)/29;ellipse(c,x+Math.cos(j*2.39)*(20+v*55),y-6-v*(warn?45:24),2+v*2,2,'rgba(215,176,109,'+(.75*(1-v))+')');}return;}
 if(!im)return;const shadow=c.createRadialGradient(x+12*e.face,y+2,0,x+12*e.face,y+2,91);shadow.addColorStop(0,'#090909b0');shadow.addColorStop(1,'#09090900');ellipse(c,x+12*e.face,y+2,91,8,shadow);
 const [w,h]=man.cell;c.save();c.translate(x,y);c.scale(s.hold?.dir??e.face,1);if(s.chilled>g.frame)c.filter='brightness(1.13) saturate(.63) hue-rotate(135deg)';
 if(s.phase==='defeat')c.globalAlpha=clamp(1-(g.frame-s.at-60)/40,0,1);
 c.drawImage(im,(q.i%6)*w,Math.floor(q.i/6)*h,w,h,-man.centerX*scale,-man.baseline*scale,w*scale,h*scale);c.restore();
 if(s.phase==='tail-strike'||s.phase==='tail-stuck')hollowPaintTail(c,g,offset,e);
 if(s.sandUntil>g.frame){const z=art.mines?.['hollow-scorpion-sand']?.image,i=clamp(12-Math.ceil((s.sandUntil-g.frame)/2),0,11);if(z)c.drawImage(z,(i%6)*w,Math.floor(i/6)*h,w,h,x-100,y-90,200,94);}
 if(s.frontSpark>g.frame){const z=art.mines?.['hollow-scorpion-sparks']?.image,i=clamp(12-Math.ceil((s.frontSpark-g.frame)*2/3),0,11);if(z)c.drawImage(z,(i%6)*w,Math.floor(i/6)*h,w,h,x-78,y-67,156,55);}
 if(s.phase==='tail-warn'||s.phase==='spit')mineGlow(c,x-e.face*25,y-80,38,'91,255,90',.4);
 if(e.hp>0){const by=y-HOLLOW_SCORPION.height-22;round(c,x-64,by-17,128,26,4,'#161211cc');text(c,'Hollow Scorpion',x,by-4,10,'#f8e6c6','center',true);round(c,x-51,by+1,102,5,2,'#332823');round(c,x-51,by+1,102*e.hp/e.max,5,2,'#d7a665');}
}
// Shared geometry for contact and rendering; no damage can occur beyond the visible stinger.
function hollowTailPoint(g,e){
 const s=e.hollow,age=g.frame-s.at,stuck=s.phase==='tail-stuck',u=stuck?1-Math.max(0,(age-40)/10):clamp(age/2,0,1)*clamp((8-age)/3,0,1);
 return {u,x:e.x+e.face*45+(s.tailX-e.x-e.face*45)*u,y:e.y+74+((stuck?mineTop(g.ruins.areaInfo,ruinsLocal(s.tailX)):s.tailY)-(e.y+74))*u};
}
function hollowTailContact(g,e,p){const t=hollowTailPoint(g,e);return Math.abs(t.x-p.x)<=28&&t.y>=p.y+20&&t.y<=p.y+145;}
function hollowPaintTail(c,g,offset,e){
 const s=e.hollow,age=g.frame-s.at,dir=e.face,x=e.x-offset,y=FLOOR-e.y;
 const segment=art.mines?.['hollow-scorpion-tail-joint']?.image,tip=art.mines?.['hollow-scorpion-tail-tip']?.image;if(!segment||!tip)return;
 const point=hollowTailPoint(g,e),u=point.u,tx=point.x-offset,ty=FLOOR-point.y;
 let a={x:x-dir*42,y:y-26};
 const draw=(img,a,b,th)=>{const dx=b.x-a.x,dy=b.y-a.y;c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(Math.atan2(dy,dx));c.drawImage(img,-Math.hypot(dx,dy)/2-3,-th/2,Math.hypot(dx,dy)+6,th);c.restore();};
 for(let j=1;j<=10;j++){const v=j/10,b={x:x-dir*42+(tx-x+dir*42)*v-dir*25*Math.sin(Math.PI*v),y:(y-26)+(ty-y+26)*v-(76+u*18)*Math.sin(Math.PI*v)};draw(j===10?tip:segment,a,b,j===10?24:20-j*.55);a=b;}
 mineGlow(c,tx,ty,24,'111,255,48',.42);
}
function hollowPaintFX(c,g){const r=g.ruins,p=g.p,f=g.frame;for(const q of r.hollowShots??[]){const x=q.x-W,y=FLOOR-q.y,ground=FLOOR-mineTop(r.areaInfo,ruinsLocal(q.x));ellipse(c,x,ground+2,14,4,'#10180d88');mineGlow(c,x,y,27,'111,255,48',.48);
 const dir=Math.sign(q.tx-q.x0)||1;for(let j=1;j<=4;j++)ellipse(c,x-dir*j*9,y+j*5,Math.max(1,6-j),Math.max(2,7-j),'rgba(136,230,51,'+(1-j*.19)+')');
 ellipse(c,x,y,13,12,'#233216');ellipse(c,x,y,11,10,'#9be73c');ellipse(c,x-4,y-4,4,3,'#e3ffac');}
 r.hollowSplashes=(r.hollowSplashes??[]).filter(q=>f-q.at<24);for(const q of r.hollowSplashes){const t=(f-q.at)/24,x=q.x-W,y=FLOOR-q.y;for(let j=0;j<9;j++){const a=j*Math.PI*2/9;ellipse(c,x+Math.cos(a)*t*28,y+Math.sin(a)*t*19,3*(1-t),3*(1-t),'rgba(150,243,65,'+(1-t)+')');}}
 if(p.hollowPoison){const x=p.x-W,y=FLOOR-p.y;for(let j=0;j<9;j++){const a=f*.04+j*2.4;ellipse(c,x+Math.sin(a)*23,y-20-(f+j*14)%120,2,3,'#9deb70ad');}}
}
function hollowPaintHUD(c,g){const p=g.p,h=spiderPaired(g)?.hollow?.hold;
 if(p.hollowPoison)text(c,'POISON · '+Math.ceil((p.hollowPoison.until-g.frame)/60)+'s',32,135,13,'#9fef67','left',true);
 if(h){const total=12+2*h.squeezes;round(c,390,106,340,40,8,'#1c1917ed');text(c,'MASH ATTACK TO ESCAPE · '+Math.min(h.presses,total)+' / '+total,560,120,14,'#f8e6ca','center',true);round(c,409,136,302,5,2,'#534233');round(c,409,136,302*clamp(h.presses/total,0,1),5,2,'#f4af62');}
}
