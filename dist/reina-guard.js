// Simulation time is in 60 Hz ticks. Input is sampled once, even on multi-hit frames.
const REINA_GUARD=Object.freeze({
 capacity:100,hold:3/60,cost:1.5,minimum:6,bleeding:1.5,damage:.5,push:.5,walk:.45,
 lower:4,refillDelay:40,refill:30/60,low:25,breakTime:60,restart:40,
 warning:16,spark:10,shatter:28,fragments:18
});
const REINA_PARRY=Object.freeze({
 window:8,miss:20,refund:10,stagger:45,boss:25,boost:1.5,freeze:6,flash:4,
 ring:18,radius:90,text:40,knock:165,
 colors:{normal:'#ffdb68',fire:'#ff792b',ice:'#aceaff',storm:'#fff23a',magnetic:'#ff7cdb',earth:'#e0af73'}
});
function resetReinaGuard(p){
 p.guardEnergy=REINA_GUARD.capacity;
 p.guardState={held:false,lowerUntil:0,pressUntil:0,lockUntil:0,brokenUntil:0,refillAt:0,spent:0};
}
function guardAllowed(g){
 if(g.ruins?.drake?.pinned||g.ruins?.emreldon?.paired)return false;
 if(g.ruins?.frog?.locked()||g.ruins?.detesta?.wrapped||g.ruins?.detesta?.paired)return false;
 if(g.p.chromaDisarm>g.frame)return false;
 const p=g.p,r=g.ruins,f=g.frame;
 if(g.cliff)return p.ground&&!p.hurt&&!p.dodge&&!p.swing&&!p.ledge&&!g.cliff.cast&&!g.latched&&p.guardState.brokenUntil<=f;
 return !r?.bound&&!(p.bleedRecoverUntil>f)&&!g.underwaterTest?.wet&&!g.underwaterTest?.craft&&p.hp>0&&onFloor(p)&&p.vy<=0&&!p.move&&!p.leap&&
  !p.shield&&!p.ringoStuck&&!p.ramPin&&!p.mineWeb&&!p.spiritFall&&!p.asleep&&!p.sinking&&
  !r?.snakeHold&&!r?.possession&&!r?.hang&&!r?.crocHold&&!r?.wolverineHold&&!r?.bearHold&&!r?.shadeHold&&!r?.plantHold&&
  !r?.respawn&&!r?.mud&&!g.manipulation&&!(p.eliminatorDisorient>f||p.stagger>f||p.down>f||p.guardState.brokenUntil>f)&&
  !sneezeActing(p);
}
function guarding(g){
 const p=g.p,s=p.guardState;
 return !!s&&p.guardEnergy>0&&!s.cancelled&&(g.input.guard||s.held||s.lowerUntil>g.frame)&&guardAllowed(g);
}
function guardCost(p,n){return n*(p.isBleeding?REINA_GUARD.bleeding:1);}
function lowerGuard(g,cancel){
 const s=g.p.guardState;
 s.lowerUntil=g.frame+(cancel?0:REINA_GUARD.lower);
 s.refillAt=g.frame+REINA_GUARD.refillDelay;
 if(cancel){
  if(s.pressUntil)s.lockUntil=s.pressUntil+REINA_PARRY.miss;
  s.cancelled=true;s.pressUntil=0;
 }
}
function guardStopsAction(g,id){
 const s=g.p.guardState;
 if(!s||g.underwaterTest?.wet)return false;
 if(s.brokenUntil>g.frame||g.p.bleedRecoverUntil>g.frame)return true;
 if(!guarding(g))return false;
 if(id!=='dodge')return true;
 lowerGuard(g,true);return false;
}
function tickReinaGuard(g){
 const p=g.p,f=g.frame,s=p.guardState,k=REINA_GUARD,q=REINA_PARRY;
 if(!s)return;
 const held=!!g.input.guard&&!g.underwaterTest?.wet;
 const pressed=held&&!s.held,released=!held&&s.held;
 s.held=held;
 if(!held)s.cancelled=false;
 if(s.brokenUntil){
  if(f<s.brokenUntil){p.stagger=Math.max(p.stagger??0,s.brokenUntil);return;}
  s.brokenUntil=0;p.guardEnergy=k.restart;s.refillAt=f+1;
  return;
 }
 if(s.pressUntil&&f>=s.pressUntil){s.lockUntil=s.pressUntil+q.miss;s.pressUntil=0;}
 if(released&&s.active)lowerGuard(g,false);
 if(pressed&&guarding(g)&&!s.pressUntil&&f>=s.lockUntil){
  s.pressUntil=f+q.window;s.spent=0;
 }
 const active=guarding(g);
 if(active){
  if(!s.active||pressed)s.raisedAt=f;
  g.chargeGesture=g.comboLink=null;
  if(held){
   const cost=guardCost(p,k.hold);
   p.guardEnergy=Math.max(0,Math.round((p.guardEnergy-cost)*1000)/1000);
   if(s.pressUntil)s.spent+=cost;
   if(!p.guardEnergy)lowerGuard(g,true);
  }
 }else{
  if(s.active&&!s.cancelled&&s.lowerUntil!==f)lowerGuard(g,true);
  if(f>=s.refillAt)p.guardEnergy=Math.min(k.capacity,p.guardEnergy+k.refill);
 }
 s.active=active;
}
// Atlas clocks follow simulation ticks so hit-stop also freezes the drawing.
function reinaGuardFrame(g,form,atlas){
 const p=g.p,s=p.guardState,m=atlas?.stage23Moves,f=g.frame;
 if(!m?.block||!s||p.hp<=0||p.move||g.underwaterTest?.wet)return null;
 const fx=s.effect,age=f-fx?.at;
 function cel(name,t){
  const def=m[name];if(!def)return null;
  let i=Math.floor(t/def.ticks);
  if(def.loop)i%=def.frames;
  const key='stage23_'+name+'_'+i;
  return atlas[key]?key:null;
 }
 if(s.brokenUntil>f&&fx?.kind==='guardBreak')return cel('guard-break',age);
 if(g.cliff?p.hurt||p.dodge||p.swing||!p.ground:p.stagger>f||!onFloor(p)||p.vy>0)return null;
 if(fx?.form===form&&fx.kind==='guardParry'&&age<m.parry.frames*m.parry.ticks)return cel('parry',age);
 if(!guarding(g))return null;
 const elapsed=f-(s.raisedAt??f);
 if(fx?.kind==='guardThud'&&age<=elapsed&&age<m['block-hit'].frames*m['block-hit'].ticks)return cel('block-hit',age);
 const start=m['block-start'],duration=start.frames*start.ticks;
 if(!s.held&&s.lowerUntil>f)return cel('block-start',Math.min(elapsed,Math.floor((s.lowerUntil-f-1)*(duration-1)/(REINA_GUARD.lower-1))));
 return elapsed<duration?cel('block-start',elapsed):cel('block',elapsed-duration);
}
function guardEffect(g,kind,dir){
 const p=g.p;
 p.guardState.effect={kind,at:g.frame,dir,x:p.x-dir*58,y:g.cliff?FLOOR-p.y+50:p.y+88,form:g.currentGem()};
 g.sound?.(kind);
}
function parryReina(g,source,dir,projectile){
 const p=g.p,s=p.guardState,k=REINA_PARRY,f=g.frame;
 s.pressUntil=0;s.lockUntil=0;
 p.guardEnergy=Math.min(REINA_GUARD.capacity,p.guardEnergy+s.spent+k.refund);
 g.hitstopFrames=Math.max(g.hitstopFrames??0,k.freeze);
 guardEffect(g,'guardParry',dir);
 const e=source?.owner??source;
 if(source?.witchOrb){source.back=true;return;}
 if(projectile){
  if(source&&!source.hp&&Number.isFinite(source.life)){source.life=0;source.hit=true;}
  return;
 }
 if(!e||e===p||!(e.hp>0))return;
 const boss=e.boss||e.oreman||e.darkReina||e.isBoss||e.golem||e.altairis||e.jack||e.hollow||e.windcutter||e.croc||
  e.eliminator?.final||e.mine?.boss||e===g.mindOpponent?.p;
 e.parriedUntil=f+(boss?k.boss:k.stagger);
 e.stagger=Math.max(e.stagger??0,e.parriedUntil);e.flash=f+k.flash;
 if(e.guardian)interruptGuardian(g,e,e.parriedUntil);
 if(e.hollow)hollowDaze(g,e,'dazed',e.parriedUntil-f);
 if(e.jack){jackInterrupt(g,e);e.jack.staggerUntil=e.parriedUntil;}
 if(e.altairis)altairisGround(g,e,k.boss,'grounded');
 e.recoil=-dir*k.knock;e.move=null;
 s.counter={target:e,until:e.parriedUntil};
}
function defendReina(g,damage,dir,move,source){
 const p=g.p,s=p.guardState,k=REINA_GUARD;
 if(s)s.blockAt=null;
 if(!damage||p.face!==-dir||!guarding(g)||guardUnblockable(source,move))return;
 if(s.pressUntil>g.frame){
  parryReina(g,source,dir,guardProjectile(source,move));return 'parry';
 }
 const cost=source?.breakGuard?p.guardEnergy:guardCost(p,Math.max(k.minimum,damage*k.cost));
 p.guardEnergy=Math.max(0,p.guardEnergy-cost);
 if(!p.guardEnergy){
  lowerGuard(g,true);s.brokenUntil=g.frame+k.breakTime;
  p.stagger=s.brokenUntil;g.chargeGesture=g.comboLink=null;
  guardEffect(g,'guardBreak',dir);return 'break';
 }
 guardEffect(g,'guardThud',dir);return 'block';
}

// Attack instances carry the same flag for the first-frame cue and contact.
// Detached hazards and status ticks can outlive the attack that created them.
const GUARD_BYPASS=Object.freeze({unblockable:true});
const GUARD_TELLS=Object.freeze({
 kestrel:['pester'],croc:['maul','roll'],snake:['grab','slam'],plant:['snare','spew'],shade:['grab','wave'],
 ram:['stomp','pin'],frostWolverine:['latch'],frostBear:['slam','grab'],guardian:['ground','stomp'],
 oreman:['stomp','bash'],caldera:['bound','pools'],spirit:['drain','possess'],mine:['leap','grab'],
 altairis:['tornado','maelstrom'],moth:['mist','slam'],jack:['emp'],guardAI:['hammer']
});
function guardAttack(e){
 if(!e)return;
 for(const key in GUARD_TELLS){
  const a=e[key];
  if(!a||typeof a!=='object')continue;
  if(key==="kestrel"&&!["pester-tell","latched"].includes(a.phase))continue;
  const m=a.move??a.attack??a.attacks?.find?.(v=>v.id==='emp')??a.actions?.find?.(v=>v.id==='hammer');
  if(m&&(m.unblockable||GUARD_TELLS[key].includes(m.id)))return m;
 }
 return e.move?.unblockable?e.move:null;
}
function guardUnblockable(source,name){
 const actor=source?.owner??source;
 return !!(/^(Binding Curse|Soul Siphon|Forbidden Chapter)$/i.test(name)||source?.unblockable||source?.grab||source?.shadeDrain||source?.snakeGrip||source?.spiritDrain||
  source?.ruinsTrap||source?.mothMist||source?.attackType==='grab'||source?.move?.id==='grab'||
  (!actor?.jack&&!source?.projectile&&guardAttack(actor)?.unblockable)||/\b(grab|shockwave|slam|pin|stomp|squeeze|maelstrom|geyser)\b|death roll|maul bite|soul leech|leg latch|ground bash|body crash|spider tackle|ground venom bite|polar bear gnaw|emp pulse|shadow blight|lava pool|tornado (lift|slam|buffet)|hammer bash/i.test(name));
}
function guardProjectile(source,name){
 return !!(source?.projectile||source?.projectileType||source?.shot||source?.style||source?.def?.shot||
  /arrow|shot|missile|projectile|bolt|spit|bomb|ore throw|laser|barrage|wind blast|icicle|dark sphere/i.test(name));
}
function warnGuard(g,e,attack){
 if(g.cliffDefense){warnGuard(g.cliffDefense,{...e,x:e.x-W,y:FLOOR-g.cliffBase+e.y},attack);return;}
 if(!attack?.unblockable||attack.guardWarned)return;
 attack.guardWarned=true;
 (g.guardWarnings??=[]).push({e,at:g.frame});
 g.sound?.('guardWarning');
}
function tickGuardTells(g){
 if(g.guardWarnings)g.guardWarnings=g.guardWarnings.filter(w=>g.frame-w.at<REINA_GUARD.warning);
 for(const e of g.enemies()){
  const m=guardAttack(e);
  if(m){if(!m.unblockable)m.unblockable=true;warnGuard(g,e,m);}
  if(e.parriedUntil>g.frame){
   e.stagger=Math.max(e.stagger??0,e.parriedUntil);
   e.move=null;
  }
 }
}
function guardHazard(g,x,y){
 warnGuard(g,{x,y,hazard:true},{...GUARD_BYPASS});
}
function paintGuardSignals(c,g,offset){
 const p=g.p,f=g.frame,k=REINA_GUARD,q=REINA_PARRY;
 function star(x,y,r,color){
  c.save();c.translate(x,y);c.fillStyle=color;c.beginPath();
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,d=i%2?r*.2:r;
   c.lineTo(d*Math.cos(a),d*Math.sin(a));
  }
  c.closePath();c.fill();c.restore();
 }
 for(const {e,at} of g.guardWarnings??[]){
  const age=f-at;if(age>=k.warning)continue;
  const x=e.x-offset,h=e.hazard?55:enemyHeight(e),y=FLOOR-e.y-h*.5,r=e.hazard?30:enemyRadius(e);
  c.save();c.globalAlpha=1-age/k.warning;c.shadowBlur=12;c.shadowColor='#ff1717';
  c.lineWidth=3;c.strokeStyle='#ff2929';c.beginPath();c.ellipse(x,y,r+9,h*.55,0,0,2*Math.PI);c.stroke();
  const tip=x+(e.face??0)*r;
  star(tip,y,29,'#f22');star(tip,y,14,'#fff5cf');c.restore();
 }
 const fx=p.guardState?.effect;if(!fx)return;
 const age=f-fx.at,x=fx.x-offset,y=FLOOR-fx.y,parry=fx.kind==='guardParry',broken=fx.kind==='guardBreak';
 const life=broken?k.shatter:parry?q.ring:k.spark,u=age/life;
 if(age>=q.text)return;
 const color=broken?'#ff8f59':parry?q.colors[fx.form]:'#b1c8c8';
 c.save();
 if(u<1){
  c.globalAlpha=1-u;c.shadowColor=color;c.shadowBlur=parry?17:6;
  if(parry){
   c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.arc(x,y,q.radius*Math.sqrt(u),0,2*Math.PI);c.stroke();
  }
  star(x,y,(parry?62:16)*(1-u),color);star(x,y,(parry?40:8)*(1-u),'white');
  const count=broken?k.fragments:parry?12:4;
  for(let i=0;i<count;i++){
   const a=i*2.4,r=(12+u*(48+i%5*12))*(parry||broken?1:.35);
   c.save();c.translate(x+Math.cos(a)*r,y+Math.sin(a)*r+(broken?u*u*94:0));c.rotate(a+u*4);
   c.fillStyle=c.strokeStyle=color;
   if(parry&&fx.form==='magnetic'){c.beginPath();c.arc(0,0,8,0,Math.PI*.8);c.stroke();}
   else if(parry&&fx.form==='ice'){c.beginPath();c.moveTo(-4,3);c.lineTo(10,0);c.lineTo(-4,-3);c.fill();}
   else if(parry&&fx.form==='fire'){c.beginPath();c.ellipse(0,0,5,3,0,0,2*Math.PI);c.fill();}
   else c.fillRect(-2,-2,broken?12:fx.form==='earth'?6:9,broken||fx.form==='earth'?5:2);
   c.restore();
  }
 }
 if(parry||broken){
  c.globalAlpha=Math.min(1,(q.text-age)/10);
  text(c,parry?'PARRY!':'GUARD BREAK',p.x-offset,(g.cliff?p.y-120:FLOOR-p.y-190)-age*.6,21,parry?'#ffdf72':color,'center',true);
 }
 c.restore();
}
function paintGuardBar(c,g,x,y,w){
 const p=g.p,k=REINA_GUARD;
 if(g.underwaterTest?.wet||!p.guardState)return;
 const broken=p.guardState.brokenUntil>g.frame,low=p.guardEnergy<k.low;
 c.save();
 round(c,x-8,y-15,w+16,29,5,'#0b1c24eb');
 text(c,'GUARD',x,y-4,10,'#dbedf3','left',true);
 text(c,broken?'BROKEN':String(Math.ceil(p.guardEnergy)),x+w,y-4,10,low?'#ff8974':'#dbedf3','right',true);
 bar(c,x,y,w,p.guardEnergy/k.capacity,low?(g.frame%18<9?'#ff5955':'#ffc181'):'#77dddf');
 if(broken){
  c.strokeStyle='#ff856e';c.lineWidth=2;c.beginPath();
  for(let i=1;i<8;i++){const dx=x+w*i/8;c.moveTo(dx,y-1);c.lineTo(dx-4,y+4);c.lineTo(dx+2,y+5);c.lineTo(dx-2,y+9);}
  c.stroke();
 }
 c.restore();
}
function guardSample(cue,t){
 const wave=hz=>Math.sin(Math.PI*2*hz*t);
 if(cue==='guardParry')return (.5*wave(1140)+.32*wave(1813)+.14*wave(2730))*Math.exp(-5*t);
 if(cue==='guardBreak')return (.6*(Math.random()*2-1)+.28*wave(112))*Math.exp(-9*t);
 if(cue==='guardThud')return .35*wave(110)*Math.exp(-22*t);
 if(cue==='guardWarning')return (.25*wave(125)+.16*wave(155))*Math.exp(-8*t);
}
