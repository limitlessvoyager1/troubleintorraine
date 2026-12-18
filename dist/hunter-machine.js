/* E-Type-1000 "Eliminator" — persistent pursuit, 60Hz state machine. */
'use strict';
const ELIMINATOR_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const ELIMINATOR_HP=[120,140,160,180,300],ELIMINATOR_MULT={normal:.6,fire:.2,ice:.2,storm:1.25,magnetic:1.25,earth:1};
const ELIMINATOR_MOVES=['idle','walk','dash','turn','arrival','draw','slash-high','slash-low','slash-return','thrust','vent','chest-open','throw','chest-close','chest-hit','charge','wave','overheat','hurt','pull','scramble','overload','ice-legs','guard-stagger','kneel','fizz','grapple','limp','jet','repair','explode'];
const ELIMINATOR_PAIRS=['sweep','chop','roll'];
const ELIMINATOR_ART=Object.fromEntries(['standard','final'].flatMap(v=>[...ELIMINATOR_MOVES,...ELIMINATOR_PAIRS.flatMap(k=>ELIMINATOR_FORMS.map(f=>k+'-'+f))].map(k=>[v+'/'+k,{src:'assets/hunter-machine/'+v+'/'+k+'.webp'+(v==='standard'&&k==='slash-low'?'.b64':'')}])));
const ELIMINATOR_MANIFESTS={};
const ELIMINATOR_SAVE='torraine-eliminator-v1';
const eliminatorRandom=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1));
function eliminatorRead(g){if(g.options.eliminatorTest)return null;try{return JSON.parse(localStorage.getItem(ELIMINATOR_SAVE)||'null');}catch{return null;}}
function eliminatorPack(e){return e?.hp>0?{hp:e.hp,number:e.eliminator.number,usage:e.eliminator.usage,overload:e.eliminator.overload,repairUsed:e.eliminator.repairUsed}:null;}
function eliminatorSave(g){const h=g.eliminator;if(!h||g.options.eliminatorTest)return;try{localStorage.setItem(ELIMINATOR_SAVE,JSON.stringify({completed:h.completed,played:h.played,due:h.due,windows:h.windows,adapted:h.adapted,unlocked:h.unlocked,destroyed:h.destroyed,join:h.join,falseAlarm:h.falseAlarm,droneUsed:h.droneUsed,active:eliminatorPack(h.actor)||h.resume||null}));}catch{}}
function eliminatorSchedule(h,loss=false){h.due=h.played+eliminatorRandom(loss?180:480,loss?300:840)*60;h.windows=[eliminatorRandom(90,180),eliminatorRandom(40,90),eliminatorRandom(h.completed===4?30:15,h.completed===4?45:30)].map(x=>x*60);h.join=Math.random()<(h.completed>=3?.5:.25);h.falseAlarm=Math.random()<.25;h.droneUsed=false;h.drone=null;h.warning=0;}
function eliminatorInit(g){const old=g.eliminator,record=old&&!g.options.eliminatorTest?old:eliminatorRead(g);
 const h=g.eliminator={completed:0,played:0,due:Infinity,windows:[9000,3600,1200],adapted:null,unlocked:false,destroyed:false,join:false,falseAlarm:false,droneUsed:false,...(record||{}),actor:null,drone:null,waves:[],grenades:[],warning:0,flashAt:-Infinity,respawnAt:0,lastSave:0,otherHits:new Map(),location:null};
 h.resume=eliminatorPack(old?.actor)||(record?.active&&typeof record.active==='object'?record.active:record?.resume??null);
 if(h.resume)h.due=h.played;
 // 'active' is a serialized snapshot, not mutable runtime state. Never reuse it on a later reset.
 delete h.active;
 if(g.options.eliminatorTest){h.completed=clamp(Number(g.options.eliminatorEncounter||1)-1,0,4);h.resume=null;h.unlocked=true;h.due=0;h.respawnAt=-1801;}
 else if(g.ruins?.frost&&!g.ruins.areaInfo?.sanctuary&&!h.unlocked){h.unlocked=true;h.due=0;}
}
function eliminatorGround(g,x){const r=g.ruins;if(!r)return 0;const lx=clamp(x-W,0,W);if((r.frost||r.volcano)&&typeof r.h==='function')return r.h(lx);
 if(typeof r.solids==='function'){try{const ceiling=(g.p.floorY??0)+40,heights=r.solids(g).filter(a=>lx>=a.left-.01&&lx<=a.right+.01).map(a=>r.ledgeTop?.(a,lx)??a.top).filter(y=>Number.isFinite(y)&&y<=ceiling);return heights.length?Math.max(...heights):-340;}catch{return -340;}}
 return 0;}
function eliminatorSafe(g,ignoreTime=false){const h=g.eliminator,r=g.ruins,p=g.p;
 if(!h||h.destroyed||!h.unlocked||g.underwaterTest||g.room!==1||p.hp<=0||p.hp<25||r?.respawn||r?.protected>g.frame||r?.sanctuary||r?.areaInfo?.boss||r?.altairisRun||r?.mud||r?.passage||r?.hang||r?.cast||r?.possession||r?.shadeHold||r?.raft||r?.crocHold||r?.snakeHold||r?.plantHold||r?.bearHold||r?.chase)return false;
 if(!ignoreTime&&g.frame-h.respawnAt<1800)return false;
 if(Math.abs(p.y-(p.floorY??0))>12||p.down>g.frame)return false;
 // Require a continuous stretch of traversable ground, not a ledge over a drop.
 const x=p.x,base=eliminatorGround(g,x);
 if(x<W+60||x>2*W-60||base<-200||Math.abs(base-(p.floorY??0))>24)return false;
 for(const d of [-65,65,-125,125])if(Math.abs(eliminatorGround(g,x+d)-base)>40)return false;
 const side=x<W*1.5?1:-1;for(let d=150;d<=350;d+=50){const dest=clamp(x+side*d,W+65,2*W-65),floor=eliminatorGround(g,dest);if(floor<-200||Math.abs(floor-base)>90)return false;}
 const a=g.visibleEnemies().filter(e=>!e.eliminator);
 if(a.some(e=>e.golem||e.altairis||e.guardian||e.assassin||e.croc||e.snake||e.frostBear||e.frostWolverine||e.hollow||e.weaver||e.terror||e.spirit?.spec?.possess||e.eliminator||e.hunter||e.venomHunter||e.plant||e.oreman||e.caldera||e.kind==='troll'||e.windcutter||e.max>=250))return false;
 return a.length<=2&&(!a.length||h.completed>0&&h.join);
}
function eliminatorNote(g,e,name){if(e){e.eliminator.events.push({frame:g.frame,name});if(e.eliminator.events.length>160)e.eliminator.events.shift();}g.log(name);}
function eliminatorLocation(g){return g.startPlace+':'+(g.ruins?.area??g.room);}
function eliminatorSpawn(g,number=g.eliminator.completed+1){const h=g.eliminator,p=g.p,final=number===5,dir=p.x<W*1.5?1:-1,x=clamp(p.x+dir*350,W+65,W*2-65),hp=ELIMINATOR_HP[number-1];
 const e={...freshActor(x,hp,-dir),kind:'eliminator',metalArmor:true,elementRules:true,hasAxe:false,
  eliminator:{number,final,at:g.frame,phase:'arrival',until:g.frame+48,arrived:g.frame,ready:{grenade:0,wave:0,jet:0},wavesUsed:0,overload:0,stormAt:-Infinity,legs:0,scrambled:0,next:0,combo:0,usage:{},adapted:number>=3?h.adapted:null,events:[],form:null,repairUsed:false}};
 e.y=e.floorY=eliminatorGround(g,x);if(h.resume&&h.resume.number===number){e.hp=Math.max(1,Math.min(e.max,h.resume.hp));Object.assign(e.eliminator,{usage:h.resume.usage??{},overload:h.resume.overload??0,repairUsed:!!h.resume.repairUsed});h.resume=null;}h.actor=e;h.location=eliminatorLocation(g);h.warning=0;h.drone=null;h.grenades=[];h.waves=[];h.otherHits.clear();
 if(typeof loadEliminatorAssets==='function'&&typeof art!=='undefined'&&art.eliminator)void loadEliminatorAssets(final?'final':'standard',g.currentGem());
 eliminatorNote(g,e,final?'Final protocol engaged.':['Target located.','Target reacquired.','Resistance analysed.','Termination imminent.'][number-1]);eliminatorSave(g);return e;
}
function eliminatorPhase(g,e,phase,duration){const s=e.eliminator;s.phase=phase;s.at=g.frame;s.until=g.frame+duration;eliminatorNote(g,e,phase);}
function eliminatorStart(g,e,id){const s=e.eliminator,f=g.frame,p=g.p;if(e.hp<=0)return false;e.face=Math.sign(p.x-e.x)||e.face;s.dir=e.face;
 switch(id){
 case 'sword':s.combo=0;s.count=s.final?6:s.number===1?eliminatorRandom(2,3):eliminatorRandom(2,4);eliminatorPhase(g,e,'draw',8);break;
 case 'grenade':s.ready.grenade=f+720;s.throws=s.number>=4&&!s.final?2:1;eliminatorPhase(g,e,'chest-open',20);break;
 case 'wave':g.sound?.('spiritCharge');s.ready.wave=f+1200;s.wavesUsed++;eliminatorPhase(g,e,'charge',30);break;
 case 'sweep':eliminatorPhase(g,e,'sweep-tell',12);break;
 case 'jet':s.ready.jet=f+360;eliminatorPhase(g,e,'jet-tell',12);break;
 case 'repair':s.repairUsed=true;eliminatorPhase(g,e,'repair',180);break;
 default:return false;
 }return true;
}
function eliminatorSlash(g,e){const s=e.eliminator;eliminatorPhase(g,e,['slash-high','slash-low','slash-return','thrust'][s.combo%4],17);}
function eliminatorDodge(g){return g.p.move?.id==='dodge'&&g.frame-g.p.move.start<29;}
function eliminatorRoll(g,e,dir){const p=g.p,s=e.eliminator;if(s.phase!=='chop'&&s.phase!=='sweep-hit')return false;
 p.x=clamp(p.x+dir*114,W+35,2*W-35);p.y=p.floorY=eliminatorGround(g,p.x);p.down=g.frame+22;p.stagger=0;p.recoil=p.vy=0;s.form=g.currentGem();eliminatorPhase(g,e,'roll',24);return true;}
function eliminatorHeroHit(g,e,damage,range,down=false,guardChip=false){const p=g.p,s=e.eliminator,dir=s.scrambled>g.frame?-e.face:e.face;
 if(p.hp<=0||Math.abs(p.y-e.y)>90||(p.x-e.x)*dir< -25||Math.abs(p.x-e.x)>range||eliminatorDodge(g))return false;
 if(!down&&g.eliminator.otherHits.size&&p.down>g.frame)return false;
 const guard=g.input.guard&&p.face===-dir&&!(p.eliminatorDisorient>g.frame)&&guardChip;
 if(guard&&s.combo===s.count-1&&g.frame-(p.eliminatorGuardAt??-Infinity)<=9){s.fullHit=true;eliminatorPhase(g,e,'guard-stagger',40);return false;}
 const hp=p.hp;g.applyDamage('hero',guard?damage/5/.35:damage,guard?0:down?0:100,dir,'Eliminator '+s.phase,0,'normal',0,e);
 if(down&&(p.hp<hp||g.options.heroHP)){p.move=null;p.x=clamp(e.x+e.face*86,W+35,2*W-35);p.floorY=eliminatorGround(g,p.x);p.recoil=p.vy=0;p.y=p.floorY;p.down=g.frame+80;p.stagger=0;p.eliminatorSweep=true;p.eliminatorRollNeutral=!g.input.x;s.form=g.currentGem();}
 return p.hp<hp||g.options.heroHP;
}
function eliminatorOtherSlash(g,e,range){for(const o of g.visibleEnemies())if(o!==e&&Math.abs(o.x-e.x)<range&&(o.x-e.x)*e.face>=-10)g.applyDamage(o,5,85,e.face,'Eliminator friendly fire',0,'normal',0,e);}
function eliminatorMove(g,e,delta){if(e.eliminator.legs>g.frame)return;const x=clamp(e.x+delta,W+50,2*W-50),floor=eliminatorGround(g,x);if(floor<-200||Math.abs(floor-e.floorY)>45)return;e.x=x;e.y=e.floorY=floor;}
function eliminatorBusy(g,e){return g.visibleEnemies().some(o=>o!==e&&(o.move&&g.frame-o.move.start<35||o.guardAI?.move||o.beetle?.move||o.jacket?.move));}
function eliminatorDecision(g,e){const s=e.eliminator,p=g.p,f=g.frame,form=g.currentGem(),dist=Math.abs(p.x-e.x),dir=Math.sign(p.x-e.x)||e.face;
 if(s.final&&!s.repairUsed&&e.hp<=150){eliminatorStart(g,e,'repair');return;}
 if(form!=='normal'&&f-s.arrived>=300&&f>=s.ready.wave&&(s.number!==1||s.wavesUsed===0)&&(['magnetic','storm'].includes(form)||s.overload>=3||Math.random()<.65)){eliminatorStart(g,e,'wave');return;}
 if(dist>=140&&dist<=400&&f>=s.ready.grenade&&!eliminatorBusy(g,e)){eliminatorStart(g,e,'grenade');return;}
 if(dist<125){eliminatorStart(g,e,'sword');return;}
 if(s.final&&dist>220&&f>=s.ready.jet){eliminatorStart(g,e,'jet');return;}
 e.face=dir;eliminatorPhase(g,e,'walk',18);
}
function eliminatorGrenade(g,e){const p=g.p,s=e.eliminator,h=g.eliminator,q={x:e.x+e.face*38,y:e.y+117,fromX:e.x+e.face*38,fromY:e.y+117,toX:clamp(p.x+g.input.x*25,W+35,2*W-35),born:g.frame,land:g.frame+26,burst:g.frame+66,returned:false};h.grenades.push(q);eliminatorNote(g,e,'grenade-thrown');}
function eliminatorBurst(g,q){const h=g.eliminator,e=h.actor,p=g.p;h.flashAt=g.frame;h.flashX=q.x;h.flashY=q.y;g.sound?.('statueClang');
 if(q.returned){for(const a of g.visibleEnemies())if(Math.abs(a.x-q.x)<=140){if(a===e){a.eliminator.scrambled=g.frame+360;eliminatorPhase(g,a,'scramble',180);}else a.stagger=g.frame+180;}return;}
 for(const a of g.visibleEnemies())if(a!==e&&Math.abs(a.x-q.x)<=140)a.stagger=g.frame+90;
 if(Math.abs(p.x-q.x)<=140&&!eliminatorDodge(g)&&p.hp>0){p.eliminatorDisorient=g.frame+90;g.input.guard=false;eliminatorNote(g,e,'disoriented');if(e?.hp>0&&!eliminatorBusy(g,e))eliminatorStart(g,e,'sweep');}
}
function eliminatorWave(g,e,high=false){g.eliminator.waves.push({x:e.x,at:g.frame,high,hit:false,y:e.y});}
function eliminatorCancel(g){if(g.currentGem()==='normal'||g.p.eliminatorCancelled>g.frame)return false;g.activate('normal');g.p.eliminatorCancelled=g.frame+360;g.p.transform=null;g.p.move=null;eliminatorNote(g,g.eliminator.actor,'gem-cancelled');return true;}
function eliminatorHazards(g){const h=g.eliminator,p=g.p,f=g.frame;for(const q of h.grenades){
 if(f<q.land){const t=clamp((f-q.born)/(q.land-q.born),0,1);q.x=q.fromX+(q.toX-q.fromX)*t;q.y=q.fromY*(1-t)+eliminatorGround(g,q.toX)*t+108*Math.sin(Math.PI*t);}else{q.x=q.toX;q.y=eliminatorGround(g,q.x)+10;}
 if(f>=q.burst&&!q.done){q.done=true;eliminatorBurst(g,q);}
 }h.grenades=h.grenades.filter(q=>!q.done);
 for(const q of h.waves){const r=(f-q.at)*16,dist=Math.abs(p.x-q.x);if(!q.hit&&Math.abs(dist-r)<=22){q.hit=true;const alt=p.y-(p.floorY??0);if(q.high?!eliminatorDodge(g)&&alt<210:alt<40)eliminatorCancel(g);}}
 h.waves=h.waves.filter(q=>f-q.at<75);
}
function eliminatorDamage(g,e,raw,force,dir,move,launch,element,source){const s=e.eliminator,f=g.frame;if(!e.hp||s.phase==='arrival')return false;
 const form=ELIMINATOR_FORMS.includes(element)?element:element==='lightning'||element==='wind'?'storm':'normal',front=Math.sign(g.p.x-e.x)===e.face;
 const open=['chest-open','repair'].includes(s.phase)&&front,vent=['vent','overheat'].includes(s.phase)&&!front,weak=open||vent||s.fullHit;
 let amount=raw*(weak?1:ELIMINATOR_MULT[form])*(s.adapted===form&&!weak?.8:1)*(s.phase==='overload'?2:1);
 s.usage[form]=(s.usage[form]||0)+Math.max(0,amount);s.fullHit=false;
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-amount)*100)/100);e.flash=f+8;
 g.log('Eliminator · '+amount.toFixed(1)+' HP',{who:'eliminator',move,amount});g.fx('dust',e.x,e.y+102,{life:12});g.sound?.('statueClang');
 if(e.hp<=0){eliminatorPhase(g,e,s.final?'explode':'kneel',s.final?84:36);g.eliminator.grenades=[];g.eliminator.waves=[];g.p.eliminatorSweep=false;return true;}
 if(open){eliminatorPhase(g,e,'chest-hit',40);return true;}
 if(form==='storm'){s.stormAt=f;s.overload=Math.min(8,s.overload+1);if(s.overload>=8){s.overload=8;eliminatorPhase(g,e,'overload',240);return true;}}
 if(form==='magnetic'&&(force>=150||launch>0||/pull|hikiyose|kurogane|magnetic lift|denji|suction/i.test(move))){eliminatorMove(g,e,Math.sign(g.p.x-e.x)*Math.max(0,Math.min(75,Math.abs(e.x-g.p.x)-40)));eliminatorPhase(g,e,'pull',40);}
 else if(form==='earth'&&(force>=210||launch>=100||/heavy|charge|stomp/i.test(move)))eliminatorPhase(g,e,'hurt',32);
 return true;
}
function eliminatorInput(g,kind,pressed){const h=g.eliminator,p=g.p,e=h?.actor;if(!h)return false;
 if(kind==='guard'&&pressed){if(p.eliminatorDisorient>g.frame)return true;p.eliminatorGuardAt=g.frame;}
 if(!pressed||kind!=='unique'||!e?.hp)return false;
 if(g.currentGem()==='magnetic'&&p.eliminatorCancelled<=g.frame||g.currentGem()==='magnetic'&&!p.eliminatorCancelled){
  const q=h.grenades.find(o=>!o.returned&&Math.abs(o.x-p.x)<350);if(q){q.fromX=q.x=p.x+p.face*40;q.fromY=q.y=p.y+105;q.toX=e.x;q.born=g.frame;q.land=g.frame+20;q.burst=g.frame+35;q.returned=true;p.eliminatorCatch=g.frame+35;eliminatorNote(g,e,'magnetic-grenade-return');return true;}}
 if(g.currentGem()==='ice'&&Math.abs(e.x-p.x)<400){e.eliminator.legs=g.frame+120;eliminatorNote(g,e,'ice-legs');return true;}return false;
}
function eliminatorUpdate(g,e){const s=e.eliminator,h=g.eliminator,p=g.p,f=g.frame,age=f-s.at,done=f>=s.until,dist=Math.abs(p.x-e.x);
 if(s.overload>0&&s.phase!=='overload'&&f-s.stormAt>240&&f%180===0)s.overload=Math.max(0,s.overload-1);
 if(e.hp<=0){
  if(s.phase==='kneel'&&done)eliminatorPhase(g,e,'fizz',144);
  else if(s.phase==='fizz'&&done)eliminatorPhase(g,e,s.number%2?'grapple':'limp',75);
  else if(s.phase==='limp')eliminatorMove(g,e,-e.face*4);
  if((['grapple','limp','explode'].includes(s.phase))&&done){h.completed=s.number;h.resume=null;h.adapted=Object.keys(s.usage).sort((a,b)=>s.usage[b]-s.usage[a])[0]??null;h.destroyed=s.final;h.actor=null;h.grenades=[];h.waves=[];h.location=null;if(s.final){g.log('Eliminator destroyed · core recovered');p.hp=Math.min(p.max,p.hp+25);}else{g.log('Mission… incomplete · scrap recovered');p.hp=Math.min(p.max,p.hp+10);eliminatorSchedule(h);}eliminatorSave(g);}return;
 }
 switch(s.phase){
 case 'arrival':if(done)eliminatorPhase(g,e,'idle',1);break;
 case 'idle':if(g.options.ai!=='idle')eliminatorDecision(g,e);break;
 case 'walk':if(age===8)g.sound?.('statueStep');if(dist>100)eliminatorMove(g,e,e.face*(s.number>=4?3.7:2.9));if(done||dist<=100)eliminatorPhase(g,e,'idle',1);break;
 case 'draw':if(done)eliminatorSlash(g,e);break;
 case 'slash-high':case 'slash-low':case 'slash-return':case 'thrust':
  if(age<8&&dist>87)eliminatorMove(g,e,e.face*3.5);
  if(age===8){eliminatorHeroHit(g,e,5,s.final?154:130,false,true);eliminatorOtherSlash(g,e,130);}
  if(done&&s.phase!=='guard-stagger'){s.combo++;if(s.combo<s.count)eliminatorSlash(g,e);else eliminatorPhase(g,e,'vent',30);}break;
 case 'chest-open':if(done){eliminatorGrenade(g,e);eliminatorPhase(g,e,'throw',12);}break;
 case 'throw':if(done)eliminatorPhase(g,e,'chest-close',16);break;
 case 'chest-close':if(done){if(--s.throws>0&&!eliminatorBusy(g,e))eliminatorPhase(g,e,'chest-open',20);else eliminatorPhase(g,e,'idle',1);}break;
 case 'sweep-tell':if(done){s.dir=Math.sign(p.x-e.x)||e.face;e.face=s.dir;eliminatorPhase(g,e,'dash',Math.min(22,Math.ceil(dist/(s.number>=4?20:15))+2));}break;
 case 'dash':if(dist>85)eliminatorMove(g,e,e.face*(s.number>=4?20:15));if(done||dist<=85){if(eliminatorHeroHit(g,e,12,120,true)){eliminatorPhase(g,e,'sweep-hit',10);}else eliminatorPhase(g,e,'vent',30);}break;
 case 'sweep-hit':case 'chop':
  if(g.input.x&&p.eliminatorRollNeutral){eliminatorRoll(g,e,Math.sign(g.input.x));break;}if(!g.input.x)p.eliminatorRollNeutral=true;
  if(s.phase==='sweep-hit'&&done){eliminatorPhase(g,e,'chop',34);p.eliminatorRollNeutral=!g.input.x;}
  else if(s.phase==='chop'){if(age===24&&p.down>f&&dist<146)eliminatorHeroHit(g,e,18,150,true);if(done){p.eliminatorSweep=false;eliminatorPhase(g,e,'vent',30);}}break;
 case 'roll':if(done){p.eliminatorSweep=false;eliminatorPhase(g,e,'vent',30);}break;
 case 'charge':if(done){eliminatorWave(g,e);eliminatorPhase(g,e,'wave',s.final?36:8);}break;
 case 'wave':if(s.final&&age===22)eliminatorWave(g,e,true);if(done)eliminatorPhase(g,e,'overheat',45);break;
 case 'jet-tell':if(done)eliminatorPhase(g,e,'jet',28);break;
 case 'jet':if(dist>85)eliminatorMove(g,e,e.face*22);if(done||dist<=85){eliminatorHeroHit(g,e,8,124);eliminatorStart(g,e,'sword');}break;
 case 'repair':if(done){e.hp=Math.min(e.max,e.hp+e.max*.15);eliminatorPhase(g,e,'vent',30);}break;
 case 'overload':if(done){s.overload=0;eliminatorPhase(g,e,'vent',30);}break;
 default:if(done)eliminatorPhase(g,e,'idle',1);break;
 }
}
function eliminatorTick(g){const h=g.eliminator,p=g.p,f=g.frame;if(!h)return;
 if(g.input.guard&&!p.eliminatorGuardHeld){p.eliminatorGuardAt=f;p.eliminatorGuardHeld=true;}else if(!g.input.guard)p.eliminatorGuardHeld=false;
 if(p.eliminatorDisorient>f)g.input.guard=false;
 if(g.ruins?.respawn||p.hp<=0){h.respawnAt=f;if(h.actor?.hp>0){h.actor=null;h.resume=null;h.waves=[];h.grenades=[];eliminatorSchedule(h,true);eliminatorSave(g);}return;}
 if(h.actor&&h.location!==eliminatorLocation(g)){if(h.actor.hp<=0){const defeated=h.actor;defeated.eliminator.phase=defeated.eliminator.final?'explode':'grapple';defeated.eliminator.until=f;eliminatorUpdate(g,defeated);}else{h.resume=eliminatorPack(h.actor);h.actor=null;h.grenades=[];h.waves=[];h.due=h.played;eliminatorSave(g);}}
 if(h.destroyed||!h.unlocked)return;
 if(g.underwaterTest||g.ruins?.passage||g.ruins?.mud||g.ruins?.possession||g.ruins?.cast)return;
 h.played++;if(f-h.lastSave>=300){h.lastSave=f;eliminatorSave(g);}
 if(h.actor){eliminatorUpdate(g,h.actor);eliminatorHazards(g);return;}
 const left=h.due-h.played;
 if(h.due===0&&(h.completed>0||h.resume||g.ruins?.frost||g.options.eliminatorTest)&&eliminatorSafe(g,!!g.options.eliminatorTest)){eliminatorSpawn(g);return;}
 if(h.completed>0||h.due>0){
 const stage=left<=h.windows[2]?3:left<=h.windows[1]?2:left<=h.windows[0]?1:0;
 if(stage!==h.warning){h.warning=stage;if(stage){g.log(['','Distant signal…','Hostile scan detected','Eliminator approaching'][stage]);g.sound?.(stage===3?'statueRumble':stage===2?'statueClang':'statueTurn');}if(stage===2&&!h.droneUsed&&g.room===1){h.drone={x:g.p.x-340,y:(p.floorY??0)+220,dir:1,until:f+240};h.droneUsed=true;}}
 if(h.drone){h.drone.x+=4;if(f>=h.drone.until){h.drone=null;if(h.falseAlarm){h.falseAlarm=false;h.due=h.played+eliminatorRandom(60,120)*60;h.warning=0;eliminatorSave(g);}}}
 if(left<=0&&(h.completed>0||h.resume||g.ruins?.frost||g.options.eliminatorTest)&&eliminatorSafe(g,!!g.options.eliminatorTest))eliminatorSpawn(g);
 }
}
function eliminatorProjectile(g,q){const h=g.eliminator,d=h?.drone;if(!d||q.hostile||q.life<=0)return false;const arrow=/arrow|shot|bolt|fletch/i.test((q.style||'')+' '+(q.name||''));if(!arrow||Math.abs(q.x-d.x)>35||Math.abs(q.y-d.y)>35)return false;
 q.life=0;h.drone=null;h.warning=0;h.falseAlarm=false;h.due=Math.max(h.played,h.due)+7200;g.log('Scout disabled · pursuit delayed');eliminatorSave(g);return true;}
function eliminatorPair(g){const e=g.eliminator?.actor,s=e?.eliminator;if(!s||!g.p.eliminatorSweep||!['sweep-hit','chop','roll'].includes(s.phase))return null;return e;}
function eliminatorArtKey(g,e){const s=e.eliminator,k=s.phase,form=s.form||g.currentGem();if(k==='sweep-hit')return 'sweep-'+form;if(k==='chop'||k==='roll')return k+'-'+form;
 if(k==='sweep-tell'||k==='jet-tell')return k==='jet-tell'?'jet':'slash-low';if(s.legs>g.frame&&['idle','walk'].includes(k))return 'ice-legs';return ELIMINATOR_MOVES.includes(k)?k:'idle';}
function eliminatorPaint(c,g,e,offset){const s=e.eliminator,v=s.final?'final':'standard',key=eliminatorArtKey(g,e),age=g.frame-s.at,duration=Math.max(1,s.until-s.at),pair=eliminatorPair(g)===e,loop=['idle','walk','limp','fizz','overload','scramble','repair','ice-legs'].includes(s.phase);
 const m=ELIMINATOR_MANIFESTS[v],atlas=art.eliminator?.[v+'/'+key]?.image,neutral=art.eliminator?.[v+'/idle']?.image;let idx=loop?Math.floor(age/4)%12:Math.min(11,Math.floor(age/duration*12));
 if(s.phase==='chop')idx=age<24?Math.min(7,Math.floor(age/3)):Math.min(11,8+Math.floor((age-24)/2.5));
 const im=atlas||neutral;if(!im||!m)return;
 const [cw,ch]=m.cell,cx=m.centerX,b=m.baseline,scale=442/510,x=e.x-offset,y=FLOOR-e.y;
 if(!atlas)idx=0;
 c.save();c.translate(x,y);c.scale(e.face,1);
 if(s.phase==='arrival'&&g.ruins&&!g.ruins.frost){c.translate(0,-Math.max(0,38-age)*5);}
 if(s.phase==='grapple'){c.strokeStyle='#c7d7e3';c.lineWidth=2;c.beginPath();c.moveTo(0,-95);c.lineTo(0,-H);c.stroke();c.translate(0,-age*6);}
 if(s.phase==='explode')c.globalAlpha=Math.max(0,1-age/84);
 c.drawImage(im,(idx%6)*cw,Math.floor(idx/6)*ch,cw,ch,-cx*scale,-b*scale,cw*scale,ch*scale);
 if(['idle','walk','charge','arrival'].includes(s.phase)){const vx=Math.sin(g.frame*.17)*8;c.save();c.shadowColor=s.final?'#ff3e3a':'#77caff';c.shadowBlur=6;c.fillStyle=s.phase==='charge'?'#ffffff':s.final?'#ff4c4a':'#8de6ff';c.fillRect(6+vx,-(s.final?228:204),8,2);c.restore();}
 if(s.number>1&&!s.final){c.strokeStyle='#b59575';c.lineWidth=1.5;for(let i=1;i<s.number;i++){c.beginPath();c.moveTo(-17+i*8,-118+i*7);c.lineTo(-8+i*8,-110+i*7);c.stroke();}}
 if(s.overload>0){c.strokeStyle='#ffed87';c.lineWidth=1.4;for(let i=0;i<Math.ceil(s.overload);i++){const x=Math.sin(i*8+g.frame*.4)*35,y=-40-i*16;c.beginPath();c.moveTo(x,y);c.lineTo(x+10,y-9);c.lineTo(x+5,y-14);c.stroke();}}
 c.restore();
 if(s.phase==='explode'){const radius=20+age*2.7,a=Math.max(0,1-age/84);c.save();c.globalAlpha=a;const glow=c.createRadialGradient(x,y-75,0,x,y-75,radius);glow.addColorStop(0,'#ffffff');glow.addColorStop(.3,'#ffb64f');glow.addColorStop(1,'#ff521400');c.fillStyle=glow;c.fillRect(x-radius,y-75-radius,radius*2,radius*2);c.restore();}
}
function eliminatorPaintEffects(c,g,offset){const h=g.eliminator;if(!h)return;for(const q of h.grenades){const x=q.x-offset,y=FLOOR-q.y;c.save();c.fillStyle=q.returned?'#c963ff':'#273743';c.strokeStyle=g.frame%10<5?'#ff8b3c':'#d6f4ff';c.lineWidth=3;c.beginPath();c.arc(x,y,10,0,7);c.fill();c.stroke();c.restore();}
 for(const q of h.waves){const r=(g.frame-q.at)*16;for(const dir of [-1,1]){const x=q.x+dir*r-offset,y=FLOOR-eliminatorGround(g,q.x+dir*r);c.save();c.shadowColor='#88cfff';c.shadowBlur=15;c.fillStyle='#b7e9ffad';c.fillRect(x-9,y-(q.high?195:40),18,q.high?195:40);c.fillStyle='#e3f7ff';c.fillRect(x-2,y-(q.high?195:40),4,q.high?195:40);c.restore();}}
 const flash=g.frame-h.flashAt;if(flash>=0&&flash<20){c.save();c.globalAlpha=.78*(1-flash/20);c.fillStyle='#fff';c.fillRect(0,0,W,H);c.restore();}
 if(h.drone){const d=h.drone,x=d.x-offset,y=FLOOR-d.y;c.fillStyle='#414e57';c.beginPath();c.ellipse(x,y,24,10,0,0,7);c.fill();c.fillStyle='#ff4545';c.fillRect(x-5,y-3,10,6);c.fillStyle='#ff30302a';c.beginPath();c.moveTo(x,y);c.lineTo(x-80,FLOOR);c.lineTo(x+80,FLOOR);c.fill();}
 if(h.warning>=2&&!h.actor){c.fillStyle='#ff322014';const x=(Math.sin(g.frame/90)*.5+.5)*W;c.fillRect(x-12,0,24,FLOOR);}
 if(g.p.eliminatorCatch>g.frame){const q=h.grenades.find(o=>o.returned);if(q){c.save();c.strokeStyle='#d9a1ff';c.lineWidth=3;c.shadowColor='#ad64ff';c.shadowBlur=12;c.beginPath();c.moveTo(g.p.x-offset+g.p.face*34,FLOOR-g.p.y-90);c.quadraticCurveTo(g.p.x-offset+70,FLOOR-g.p.y-150,q.x-offset,FLOOR-q.y);c.stroke();c.restore();}}
 if(g.p.eliminatorDisorient>g.frame){c.save();c.strokeStyle='#fff4a8a0';c.lineWidth=2;for(let i=0;i<4;i++){const a=g.frame*.12+i*Math.PI/2,x=g.p.x-offset+Math.cos(a)*42,y=FLOOR-g.p.y-138+Math.sin(a)*8;c.beginPath();c.arc(x,y,4,0,7);c.stroke();}c.restore();}
}
function eliminatorHUD(c,g){const h=g.eliminator,p=g.p;if(!h)return;
 if(h.warning){round(c,22,148,174,25,5,'#182431dd');text(c,['','SIGNAL · DISTANT','HOSTILE SCAN','PURSUER INBOUND'][h.warning],32,165,11,['','#c3cdd5','#ffae52','#ff6363'][h.warning],'left',true);}
 if(p.eliminatorCancelled>g.frame){round(c,22,179,174,30,6,'#511b29ed');text(c,'GEM LOCKED · '+Math.ceil((p.eliminatorCancelled-g.frame)/60)+'s',32,198,12,'#ffd3ce','left',true);}
 if(p.eliminatorDisorient>g.frame){round(c,22,213,174,25,5,'#52401de8');text(c,'DISORIENTED · NO GUARD',32,230,10,'#fff0bd','left',true);}
 if(h.actor){const e=h.actor,s=e.eliminator;round(c,797,18,302,68,9,'#122331ed');text(c,'E-TYPE-1000 · ELIMINATOR'+(s.final?' Ω':''),809,38,12,'#e1f3fc','left',true);bar(c,809,48,276,e.hp/e.max,s.final?'#f5544c':'#63b2e8');text(c,'ENCOUNTER '+s.number+'/5 · OVERLOAD '+Math.floor(s.overload)+'/8',809,77,11,'#facd83','left',true);}
}
async function loadEliminatorManifests(){for(const v of ['standard','final'])ELIMINATOR_MANIFESTS[v]=await fetch('assets/hunter-machine/'+v+'/manifest.json').then(r=>r.json());}
