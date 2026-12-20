/* A duel between two independent Reina controllers. Both use the same real
   movement, animation, phase windows, projectiles and hero damage resolver.
   The reflection is not a disguised troll or a second copy of the move data. */
const MIND_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const MIND_NAMES=['Regular','Fire','Ice','Storm','Magnetic','Earth'];
const MIND_THRESHOLDS=[435,350,265,180,95,0];
const MIND_VOICES=[
 'You cannot outrun yourself.',
 'Anger is easier than forgiveness.',
 'Let everything you feel turn to ice.',
 'You cannot control every storm.',
 'Let go of what you cannot control.',
 'You are stronger than the fear you carry.'
];
const MIND_REPLIES=[
 'I know who I am.','My anger does not define me.','I will not shut out the world.',
 'I can weather this.','My choices are my own.','I accept you. But you do not control me.'
];
// Every regular input slot remains available. Values are personality
// biases, not replacement attack definitions or damage/physics data.
const MIND_MOVES=Object.freeze({
 normal:{combo:1.5,charge:1.1,flying:1,slash:1,drop:1,dodge:1,dragon:1,hyper:1,spin:1,shot:1,power:1},
 fire:{combo:1.1,charge:1.7,flying:1.25,slash:1,drop:1.2,dodge:1.4,dragon:1.5,hyper:1.6,spin:1.1,shot:.8,power:1.1},
 ice:{combo:1.4,charge:1.6,flying:1.4,slash:1.15,drop:1.4,dodge:1.3,dragon:1.4,hyper:1.4,spin:1.2,shot:1,power:1.25,hyozan:1.8},
 storm:{combo:1.3,charge:1.5,flying:1.6,slash:1.3,drop:1.3,dodge:1.8,dragon:1.15,hyper:1.3,spin:1.6,shot:1.2,power:1.35},
 magnetic:{combo:1.65,charge:1.3,flying:1.35,slash:1.25,drop:1.1,dodge:1.4,dragon:1.65,hyper:1.6,spin:1.4,shot:1.3,power:1.5,jiraiThrow:2},
 earth:{combo:1.25,charge:1.7,flying:1.2,slash:1.4,drop:1.45,dodge:.9,dragon:1.7,hyper:1.7,spin:1.4,shot:.8,power:1.2}
});
const MIND_STYLE_FORM=Object.freeze({balanced:'normal',defensive:'fire',rush:'ice',mobile:'storm',ranged:'magnetic',heavy:'earth'});
const MIND_TIERS=[
 {name:'Observation',cooldown:900,decision:26,defend:.48},
 {name:'Adaptation',cooldown:780,decision:20,defend:.55},
 {name:'Domination',cooldown:660,decision:14,defend:.52},
 {name:'Desperation',cooldown:600,decision:10,defend:.22}
];
const MIND_TELL=36;
const MIND_AIR=['slash','drop','spin'];
function mindTier(hp,max){const r=hp/max;return r>.75?0:r>.40?1:r>.15?2:3;}
function mindStyle(scores){
 const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
 return ranked[0]&&ranked[0][1]>.8?ranked[0][0]:'balanced';
}
function mindRange(id,form){
 if(id==='shot'||id==='power'||id==='jiraiThrow')return [140,900];
 if(id==='flying')return [90,420];
 if(id==='hyozan')return [0,300];
 if(id==='hyper')return [0,['storm','magnetic','ice','earth'].includes(form)?620:245];
 if(id==='combo'&&form==='magnetic')return [0,410];
 if(id==='dragon'&&['magnetic','ice','storm','fire'].includes(form))return [0,480];
 if(id==='charge'&&['storm','magnetic','earth'].includes(form))return [0,310];
 if(id==='dodge')return [0,300];
 if(MIND_AIR.includes(id))return [0,id==='drop'?280:205];
 return [0,185];
}
function mindClamp(v,a,b){return Math.max(a,Math.min(b,v));}
function mindReactionControlled(g){
 const p=g.p,f=g.frame;
 return Boolean(p.frozenUntil>f||p.earthHeld||p.earthFlight||p.hikiHeld||p.denjiHalt?.until>f||
  p.hanpatsuFlight||p.magJumpReaction||p.ryuStallUntil>f||p.nadareSlide||p.sakuraFlight||p.iceSlip||
  p.kugutsuHeld>f||p.tornadoFlight||p.tenraiShock&&(p.tenraiShock.until>f||p.tenraiShock.drop)||
  p.manipulated||p.tornadoCarry||p.tatsumakiCarry||p.magneticCarry||p.tatsumakiFall);
}
function mindTickTargetReaction(g){
 const p=g.mindOpponent.p;
 if(!p.hp)return;
 // Advance captured-body trajectories using their native attacker-side
 // solver, without ever running a troll or dwarf's action selection.
 if(g.updateEarthFlight(p)||p.earthHeld||p.hikiHeld||p.denjiHalt?.until>g.frame)return;
 if(g.updateHanpatsuFlight(p)||g.updateMagJumpReaction(p))return;
 if(g.pauseRyuhyoActor(p)||g.updateNadareSlide(p)||g.updateSakuraFlight(p)||g.updateUsugoriSlip(p,W+45,W*2-45))return;
 if(p.kugutsuHeld>g.frame)return;
 if(g.updateOtatsuVictim(p)||g.updateTenraiTarget(p,W+45,W*2-45))return;
 g.updateTatsumakiFall(p);
}
// A mental portrait is a single authored normal-form cel, not the live
// fighter. Face coordinates in the 448px sheet keep the two eyes close to
// the divide even when a pose bows its head or leans. The elemental forms
// belong to the foreground fighters, not their inner selves.
const MIND_PORTRAIT_CELS=Object.freeze({
 composed: ['stage1_idle_0',244,238],
 determined: ['stage1_rest_16',226,242],
 strained: ['stage23_hurt-torso_2',245,260],
 overwhelmed: ['stage23_hurt-torso_3',257,279],
 reclaimed: ['stage1_rest_15',241,244],
 confident: ['stage1_idle_8',244,244],
 defiant: ['stage23_power_2',231,246],
 unsettled: ['stage23_stagger_2',221,260],
 faltering: ['stage23_stagger_3',229,264],
 subdued: ['stage1_rest_5',251,260],
 dominant: ['stage23_power_4',230,244]
});
const MIND_HERO_MOODS=['composed','determined','strained','overwhelmed'];
const MIND_DARK_MOODS=['confident','defiant','unsettled','faltering'];
function mindPortraitDamage(duel,side){
 const g=side<0?duel.hero:duel.boss,key=side<0?'hero':'dark';
 return mindClamp(Math.max(duel.portraitDamage?.[key]||0,1-g.p.hp/g.p.max),0,1);
}
function mindPortraitStates(duel){
 if(duel.state==='won')return {hero:'reclaimed',dark:'subdued'};
 if(duel.state==='lost')return {hero:'overwhelmed',dark:'dominant'};
 const mood=d=>d>=.76?3:d>=.45?2:d>=.12?1:0;
 return {hero:MIND_HERO_MOODS[mood(mindPortraitDamage(duel,-1))],
  dark:MIND_DARK_MOODS[mood(mindPortraitDamage(duel,1))]};
}
function mindPortraitPlacement(duel,side,assets=art.normal){
 const state=side<0?duel.portraits.hero:duel.portraits.dark;
 const [key,faceX,faceY]=MIND_PORTRAIT_CELS[state];
 const cel=assets?.[key]||assets?.stage1_idle_0||assets?.idle;
 if(!cel)return null;
 // Large, face-focused stationary crops, not live fighter sprites.
 const scale=cel.scale*7.2;
 return {state,key,cel:{...cel,scale},x:side*(83+(assets[key]?faceX-224:20)*scale),y:(432-faceY)*scale-38,mirror:side>0};
}
function mindSetActor(g,x,face,hp,max,dark){
 const p=g.p;
 Object.assign(p,{x,y:0,floorY:0,face,hp,max,mindActor:true,darkReina:dark,kind:'mind-reina'});
 // Ice and fire forms are protected against their own elemental status, not
 // against the physical weapon. Earth uses the native hero armour resolver.
 p.resistances=g.currentGem()==='ice'?['ice']:g.currentGem()==='fire'?['fire']:[];
 g.t.hp=g.d.hp=0;
 g.looseObjects=[];g.extraMoths=[];g.extraGuards=[];g.extraBeetles=[];g.extraJackets=[];
}
function initMindDuel(g){g.mindDuel=new MindDuel(g);}
class MindDuel{
 constructor(hero){
  this.hero=hero;this.boss=new Glade({start:'arena',gem:'normal',gemTime:'unlimited',ai:'idle',practiceEnemy:'both',factions:false});
  this.phase=0;this.age=0;this.phaseAge=0;this.state='intro';this.until=78;
  this.corruption=0;this.pressure=0;this.stepping=false;this.events=[];this.damageEvents=[];
  this.lastAction=null;this.wasAttacking=false;this.choices=0;this.nextDecision=0;this.guardUntil=0;this.evadeAt=-999;
  this.previousHeroMove=null;this.lastSeenMove=null;this.rejected=new WeakMap();
  this.portraitDamage={hero:0,dark:0};
  this.styleScores={defensive:0,rush:0,mobile:0,ranged:0,heavy:0};
  this.style='balanced';this.lastHeroX=hero.p.x;this.observedMove=null;
  this.lastSwitchAt=0;this.switchCount=0;this.pendingShift=null;this.retryShiftAt=0;
  this.attackMemory=new Map();this.activeAttempt=null;this.airPlan=null;
  this.charging=null;this.shieldUntil=0;this.evadeAt=-999;this.nextDecision=0;
  this.bind(300,520);
  this.portraits=mindPortraitStates(this);
  this.events.push({frame:0,type:'phase',form:'normal'});
 }
 bind(heroHP,bossHP){
  const a=this.hero,b=this.boss;
  a.mindDuel=this;a.mindDuelRef=b.mindDuelRef=this;
  a.mindOpponent=b;b.mindOpponent=a;
  mindSetActor(a,W+300,1,heroHP,300,false);
  mindSetActor(b,W+820,-1,bossHP,520,true);
  b.options.heroHP=Boolean(a.options.trollHP);b.sound=(...args)=>a.sound?.(...args);
 }
 get form(){return this.boss.currentGem();}
 get tier(){return mindTier(this.boss.p.hp,this.boss.p.max);}
 get live(){return this.state==='fight';}
 event(type,extra={}){
  this.events.push({frame:this.age,type,...extra});
  if(this.events.length>300)this.events.shift();
 }
 refreshPortraits(){
  const next=mindPortraitStates(this);
  if(next.hero===this.portraits.hero&&next.dark===this.portraits.dark)return;
  this.portraits=next;
  this.event('mind-portrait',next);
 }
 chooseForm(form){
  if(!MIND_FORMS.includes(form)||!this.live||mindReactionControlled(this.hero)||this.hero.p.move||this.hero.p.down>this.hero.frame||this.hero.p.stagger>this.hero.frame)return false;
  this.hero.options.gem=form;this.hero.activate(form);
  this.event('hero-form',{form});return true;
 }
 // Native move windows decide whether contact occurred in the attacker's
 // simulation. The other controller determines whether it blocks, dodges,
 // takes damage, loses guard, or falls; the health value exists only once.
 damage(attacker,target,raw,force,dir,move,launch,element,part,source){
  const victim=attacker.mindOpponent;
  if(!victim||target!==victim.p||!this.live||!target.hp)return false;
  if(victim===this.boss&&target.hp<=MIND_THRESHOLDS[this.phase])return false;
  if(source&&typeof source==='object'){
   const rejected=this.rejected.get(source);
   if(rejected?.target===target&&rejected.part===part&&this.age-rejected.at<10)return false;
  }
  const before=target.hp;
  const src=source&&typeof source==='object'?{...source,owner:attacker.p}:attacker.p;
  const scale=attacker===this.boss ? .48 : 1;
  // Preserve normal guard/counter behavior using the native hero resolver.
  const result=victim.applyDamage('hero',raw*scale,force,dir,move,launch,element,part,src);
  if(victim===this.boss&&this.phase<5)target.hp=Math.max(MIND_THRESHOLDS[this.phase],target.hp);
  const loss=Math.max(0,before-target.hp);
  if(loss){
   const side=victim===this.hero?'hero':'dark';
   this.portraitDamage[side]=mindClamp(this.portraitDamage[side]+loss/target.max,0,1);
   if(attacker===this.boss&&this.activeAttempt)this.activeAttempt.hit=true;
   this.damageEvents.push({frame:this.age,from:attacker===this.boss?'dark':'reina',form:attacker.currentGem(),move,damage:loss,part});
   if(this.damageEvents.length>500)this.damageEvents.shift();
   if(victim===this.hero)this.pressure=mindClamp(this.pressure+loss*.15,0,100);
   else this.pressure=Math.max(0,this.pressure-loss*.035);
   this.event('hit',{from:attacker===this.boss?'dark':'reina',move,loss});
  }else if(source&&typeof source==='object')this.rejected.set(source,{target,part,at:this.age});
  // Some native dodges return true to consume a shot. Do not apply the
  // attacker's succeeding enemy-only stun when the defender evaded it.
  return Boolean(result&&(loss>0||victim.options.heroHP));
 }
 transition(){
  // Keep the original resolve checkpoints, but never reset the arena,
  // reposition the fighters, destroy shots, or force an elemental change.
  this.phase++;this.phaseAge=0;
  this.pressure=Math.max(0,this.pressure-12);
  this.hero.p.hp=Math.min(this.hero.p.max,this.hero.p.hp+44);
  this.refreshPortraits();
  this.event('phase',{phase:this.phase+1,form:this.form,tier:MIND_TIERS[this.tier].name});
  this.hero.log('Dark Reina · '+MIND_TIERS[this.tier].name);
 }
 observe(){
  const a=this.hero,h=a.p,b=this.boss,p=b.p,f=a.frame;
  if(h.move!==this.lastSeenMove){this.lastSeenMove=h.move;this.noticeAt=f;}
  if(this.age%6!==0)return;
  for(const k of Object.keys(this.styleScores))this.styleScores[k]*=.987;
  const scores=this.styleScores,gap=Math.abs(h.x-p.x),toward=(h.x-this.lastHeroX)*Math.sign(p.x-h.x);
  // The same predicate that draws the visible guard arc, never an
  // uncommitted attack button, and only sampled after visible commitment.
  if(!h.move&&h.hp>0&&h.down<=f&&h.stagger<=f&&(a.input.guard||h.shield?.raisedAt<=f))scores.defensive+=.23;
  if(h.y>28||toward<-7||h.move?.id==='dodge')scores.mobile+=.17;
  if(toward>8&&gap<300)scores.rush+=.15;
  if(gap>280)scores.ranged+=.055;
  if(h.move&&h.move!==this.observedMove&&f-(this.noticeAt??f)>=9){
   this.observedMove=h.move;
   const id=h.move.id;
   if(['shot','power','jiraiThrow'].includes(id))scores.ranged+=id==='power'?1.8:1.1;
   else if(['charge','dragon','hyper','spin'].includes(id))scores.heavy+=1.25;
   else if(['combo','flying','slash','drop'].includes(id))scores.rush+=.85;
   else if(id==='dodge')scores.mobile+=.75;
  }
  this.lastHeroX=h.x;this.style=mindStyle(scores);
 }
 safeToShift(){
  const b=this.boss,p=b.p,f=b.frame;
  return !p.move&&!b.chargeGesture&&!p.leap&&p.y<=2&&p.vy<=0&&
   p.down<=f&&p.stagger<=f&&!mindReactionControlled(b)&&!p.transform&&
   !b.kugutsu&&!b.manipulation&&!b.metalLift&&!p.shield&&!b.raijinActive&&
   !b.magneticBlade&&!b.hikiyose&&!b.kusabi&&!b.jiraiInPlay()&&
   !b.projectiles.some(q=>q.life>0)&&!(p.infernal>f);
 }
 selectForm(){
  const current=this.form,hero=this.hero.currentGem(),preferred=MIND_STYLE_FORM[this.style];
  // Deliberate rivalry is occasional, not a guaranteed counter. A
  // counter already in use can give way to a different viable strategy.
  if((this.switchCount+1)%3===0&&hero!==current)return {form:hero,reason:'Mirror rivalry'};
  if(preferred!==current&&Math.random()<.76)return {form:preferred,reason:this.style};
  const alternatives=MIND_FORMS.filter(v=>v!==current&&v!==preferred);
  return {form:alternatives[Math.floor(Math.random()*alternatives.length)],reason:'Change of strategy'};
 }
 shift(){
  const b=this.boss,p=b.p;
  if(this.pendingShift){
   const q=this.pendingShift;
   if(q.stage==='tell'){
    if(p.down>b.frame||p.stagger>b.frame||mindReactionControlled(b)||p.hp<q.hp-3){
     this.event('shift-interrupted',{form:q.form});this.pendingShift=null;
     this.retryShiftAt=this.age+180;return true;
    }
    if(this.age<q.until)return true;
    if(!this.safeToShift()){this.pendingShift=null;this.retryShiftAt=this.age+120;return true;}
    if(this.form!=='normal'&&q.form!=='normal'){
     b.activate('normal');q.stage='revert';q.until=this.age+24;return true;
    }
   }else if(this.age<q.until||!this.safeToShift())return true;
   b.activate(q.form);this.lastSwitchAt=this.age;this.switchCount++;
   this.event('form-switch',{form:this.form,from:q.from,reason:q.reason,style:this.style});
   this.hero.log('Dark Reina · '+MIND_NAMES[MIND_FORMS.indexOf(this.form)]+' · '+q.reason);
   this.pendingShift=null;this.nextDecision=b.frame+22;return true;
  }
  if(this.age<this.retryShiftAt||this.age-this.lastSwitchAt<MIND_TIERS[this.tier].cooldown||!this.safeToShift())return false;
  const pick=this.selectForm();
  this.pendingShift={...pick,from:this.form,stage:'tell',until:this.age+MIND_TELL,hp:p.hp};
  this.event('shift-tell',{form:pick.form,reason:pick.reason});
  b.fx('gem',p.x,p.y+64,{form:pick.form==='normal'?this.form:pick.form,life:MIND_TELL});
  return true;
 }
 noteAttack(id){
  const b=this.boss,f=b.frame,form=this.form,move=b.p.move;
  if(!move)return false;
  id=move.id;
  const key=form+':'+id,m=this.attackMemory.get(key)||{uses:0,hits:0,last:-9999};
  m.uses++;m.last=this.age;this.attackMemory.set(key,m);
  this.activeAttempt={key,hit:false,start:this.age};this.lastAction=id;
  this.wasAttacking=true;this.choices++;this.event('attack',{form,move:id,name:move.def?.name});
  return true;
 }
 finishAttempt(){
  const q=this.activeAttempt;if(!q)return;
  if(q.hit)this.attackMemory.get(q.key).hits++;
  const gap=Math.abs(this.hero.p.x-this.boss.p.x);
  const miss=!q.hit&&!['dodge','dragon'].includes(this.lastAction)&&gap>110;
  this.nextDecision=Math.max(this.nextDecision,this.boss.frame+MIND_TIERS[this.tier].decision+(miss?(this.tier===3?29:13):0));
  this.activeAttempt=null;this.wasAttacking=false;
 }
 pickAttack(gap,air,threat){
  const b=this.boss,p=b.p,h=this.hero.p,form=this.form,table=MIND_MOVES[form];
  const candidates=Object.keys(table).filter(id=>{
   if(air)return MIND_AIR.includes(id)||form==='storm'&&id==='dodge';
   if(MIND_AIR.includes(id))return false;
   if(id==='hyozan')return !!p.shield;
   if(id==='jiraiThrow')return p.orbs>0;
   if(id==='dragon'&&form==='ice'&&p.shield)return false;
   if(id==='hyper'&&form==='fire'&&!p.engetsuMeter)return false;
   if(id==='dodge'&&!threat&&gap>160)return false;
   return true;
  });
  return candidates.map(id=>{
   const [lo,hi]=mindRange(id,form);const mem=this.attackMemory.get(form+':'+id);
   const reach=gap>=lo&&gap<=hi?1:.10;
   const recent=mem?mindClamp((this.age-mem.last)/210,.10,1):1;
   const diversity=mem?1/(1+mem.uses*.22):1.8;
   const accuracy=mem?(1+mem.hits)/(1+mem.uses):.8;
   let situational=1;
   if(threat&&id==='dodge')situational=2.8;
   if(h.y>80&&['shot','power','dragon','spin'].includes(id))situational*=1.35;
   if(this.style==='defensive'&&['charge','hyper','dragon'].includes(id))situational*=1.25;
   if(this.tier===3&&['charge','hyper','spin','dragon','power'].includes(id))situational*=1.55;
   if(form==='magnetic'&&id==='jiraiThrow')situational*=3;
   return {id,score:table[id]*reach*recent*diversity*(.7+accuracy*.4)*situational*(.7+Math.random()*.6)};
  }).sort((a,b)=>b.score-a.score).map(q=>q.id);
 }
 startAttack(id,dir){
  const b=this.boss,p=b.p,form=this.form;
  b.input.x=b.input.y=0;b.input.run=false;
  if(id==='flying'){b.input.x=dir;b.input.run=true;}
  if(id==='hyper'||id==='drop'||id==='hyozan')b.input.x=dir;
  if(id==='dodge')b.input.x= -dir;
  if(id==='charge'||id==='power'){
   b.actionInput(id,true,'mind-ai');
   if(!b.chargeGesture)return false;
   this.charging={id,until:b.visualFrame+64};
   this.event('charge-tell',{form,move:id});return true;
  }
  if(id==='jiraiThrow'){b.input.x=dir;if(!b.startJiraiThrow())return false;}
  else if(id==='hyozan'){b.iceSpecial('mind-ai');if(!p.move)return false;}
  else if(id==='dragon'&&form==='ice'){b.iceSpecial('mind-ai');if(!p.move)return false;this.shieldUntil=b.frame+70;}
  else if(id==='dodge'){
   b.actionInput('dodge',true,'mind-ai');
   if(!p.move)return false;
  }else if(!b.playerMove(id))return false;
  return this.noteAttack(id);
 }
 finish(state){
  this.state=state;this.until=Infinity;
  for(const g of [this.hero,this.boss]){
   g.input.x=g.input.y=0;g.input.run=g.input.guard=false;
   g.chargeGesture=null;g.comboLink=null;g.projectiles.length=0;
   g.p.move=null;g.p.recoil=0;g.p.vy=0;g.p.y=0;
  }
  this.refreshPortraits();
  this.event(state);this.hero.log(state==='won'?'Reina reclaimed her mind':'The reflection overwhelms Reina');
 }
 ai(){
  const a=this.hero,b=this.boss,p=b.p,h=a.p,f=b.frame;
  const gap=Math.abs(p.x-h.x),dir=Math.sign(h.x-p.x)||p.face;
  b.input.x=0;b.input.y=0;b.input.run=false;b.input.guard=false;b.input.jumpHeld=false;
  if(!this.live||!p.hp)return;
  this.observe();
  if(p.down>f||p.stagger>f||mindReactionControlled(b)){
   this.charging=null;this.airPlan=null;
   if(this.pendingShift?.stage==='tell')this.shift();
   if(!p.move&&this.activeAttempt)this.finishAttempt();
   return;
  }
  if(p.transform&&reinaTransforming(b))return;
  if(this.charging){
   const q=this.charging;
   if(p.move){this.charging=null;this.noteAttack(q.id);return;}
   if(!b.chargeGesture){this.charging=null;this.nextDecision=f+18;return;}
   if(b.visualFrame>=q.until){b.actionInput(q.id,false,'mind-ai');this.charging=null;
    if(!this.noteAttack(q.id))this.nextDecision=f+22;
   }
   return;
  }
  if(p.shield?.held&&f>=this.shieldUntil)b.releaseHyoheki('mind-ai');
  if(p.move||b.kugutsu){
   const m=p.move;
   if((m?.id==='combo'||b.kugutsu)&&f%7===0)b.command('attack');
   if(m&&isEngetsu(m)&&f%9===0)b.linkEngetsu(m);
   if(m&&isUsugori(m)&&f-m.start>=24)b.releaseUsugori('mind-ai');
   // Continue native projectile steering in the direction of the visible rival.
   if(m&&isMagneticLauncher(m)){b.input.x=dir;b.input.y=h.y>p.y+45?-1:0;}
   if(m&&isDenko(m))b.input.x=m.dir===dir?-dir:dir;
   return;
  }
  if(this.activeAttempt)this.finishAttempt();
  if(p.y<=2&&p.vy<=0&&this.shift())return;
  if(p.shield?.held)return;
  const threat=h.move&&f-(this.noticeAt??f)>=9&&gap<195&&h.move.dir===-dir;
  if(p.leap&&!p.leap.launched)return;
  if(p.y>4||p.vy>0){
   b.input.x=dir;
   if(p.y>42&&gap<285&&(!this.airPlan||!this.airPlan.used)){
    const pool=this.airPlan?[this.airPlan.id,...this.pickAttack(gap,true,threat)]:this.pickAttack(gap,true,threat);
    for(const id of new Set(pool))if(this.startAttack(id,dir)){if(this.airPlan)this.airPlan.used=true;return;}
   }
   return;
  }
  this.airPlan=null;p.face=dir;
  if(f<this.guardUntil){b.input.guard=true;return;}
  if(threat&&this.previousHeroMove!==h.move&&f-this.evadeAt>110&&Math.random()<MIND_TIERS[this.tier].defend){
   this.previousHeroMove=h.move;this.evadeAt=f;
   if(Math.random()<.42&&this.startAttack('dodge',dir))this.event('evade',{form:this.form});
   else{this.guardUntil=f+16;b.input.guard=true;this.event('guard',{form:this.form});}
   return;
  }
  if(f<this.nextDecision)return;
  const desired={normal:120,fire:125,ice:150,storm:185,magnetic:275,earth:115}[this.form];
  if(gap>desired+110&&Math.random()<.58){b.input.x=dir;b.input.run=true;this.nextDecision=f+12;return;}
  if(gap<desired-65&&['magnetic','storm','ice'].includes(this.form)&&Math.random()<.26){
   b.input.x=-dir;this.nextDecision=f+9;return;
  }
  // Grounded decisions can explicitly plan any of the three aerial
  // moves. Physics supplies the jump and native eligibility the release.
  if(gap<285&&(h.y>70||Math.random()<.20)){
   const aerial=this.pickAttack(gap,true,threat).filter(id=>MIND_AIR.includes(id));
   this.airPlan={id:aerial[0],used:false};b.input.x=this.airPlan.id==='drop'?dir:0;
   b.jump();this.event('jump',{form:this.form,plan:this.airPlan.id});return;
  }
  for(const id of this.pickAttack(gap,false,threat)){
   const [lo,hi]=mindRange(id,this.form);
   if(gap>hi+50||gap<lo-65)continue;
   if(this.startAttack(id,dir))return;
  }
  b.input.x=gap>desired?dir:0;b.input.run=gap>270;this.nextDecision=f+9;
 }
 tick(visualAdvanced=false){
  const a=this.hero,b=this.boss;
  this.age++;this.phaseAge++;
  if((this.state==='intro'||this.state==='shift')&&this.age>=this.until){this.state='fight';this.event('ready',{form:this.form});}
  if(this.state==='won'||this.state==='lost'){
   // Let the final defeat animation complete without restarting the AI.
   a.frame++;b.frame++;if(!visualAdvanced)a.visualFrame++;b.visualFrame=a.visualFrame;
   this.corruption=this.state==='won'?Math.max(0,this.corruption-.45):Math.min(100,this.corruption+.45);
   return;
  }
  b.options.heroHP=Boolean(a.options.trollHP);
  this.ai();
  // Both sides share the same simulation clock. The main loop owns hitstop
  // and slow motion; the reflection receives that same effective step.
  this.stepping=true;
  try{
   a.tick(visualAdvanced);b.visualFrame=a.visualFrame;b.tick(true);
  }finally{this.stepping=false;}
  a.hitstopFrames=Math.max(a.hitstopFrames,b.hitstopFrames);b.hitstopFrames=0;
  a.slowUntil=Math.max(a.slowUntil,b.slowUntil);b.slowUntil=0;
  for(const g of [a,b]){
   const p=g.p;p.x=mindClamp(p.x,W+45,W*2-45);
   p.y=Math.max(0,p.y);
   p.resistances=g.currentGem()==='ice'?['ice']:g.currentGem()==='fire'?['fire']:[];
  }
  // Keep overlapping grounded bodies readable without stopping cross-ups,
  // jumps, cartwheels, or the Storm teleport.
  if(!a.p.move&&!b.p.move&&a.p.y<15&&b.p.y<15){
   const delta=b.p.x-a.p.x;
   if(Math.abs(delta)<45){
    const side=Math.sign(delta)||1,mid=(a.p.x+b.p.x)/2;
    a.p.x=mindClamp(mid-side*22.5,W+45,W*2-45);
    b.p.x=mindClamp(mid+side*22.5,W+45,W*2-45);
   }
  }
  if(this.phase>0)b.p.hp=Math.min(b.p.hp,MIND_THRESHOLDS[this.phase-1]);
  const target=mindClamp((1-a.p.hp/a.p.max)*80+this.pressure+this.phase*4,0,100);
  this.corruption+=(target-this.corruption)*.055;
  if(a.p.hp<=0){this.finish('lost');return;}
  if(this.live&&b.p.hp<=MIND_THRESHOLDS[this.phase]){
   if(this.phase===MIND_FORMS.length-1)this.finish('won');else this.transition();
  }
  this.refreshPortraits();
 }
}
function mindDuelFreeze(g,target,duration){
 const v=g.mindOpponent;
 if(!v||target!==v.p)return duration;
 if(!g.mindDuelRef.live||v.currentGem()==='ice'||target.hp<=0)return 0;
 return Math.min(duration,v===g.mindDuelRef.boss?65:48);
}

/* The same mirror remains behind the fight. Its cracks are actual encounter
   state (resolve/corruption), not a decorative video or timed overlay. */
function mindLine(c,points,color,width=1){
 c.beginPath();for(const [i,[x,y]] of points.entries())i?c.lineTo(x,y):c.moveTo(x,y);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function mindGlow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function mindBackground(c,duel){
 const t=duel.age,phase=duel.phase,fracture=duel.state==='won'?duel.corruption/100:Math.max(duel.corruption/100,phase*.085);
 const center=560,cy=240,r=199;
 const base=c.createLinearGradient(0,0,W,H*.7);
 base.addColorStop(0,'#07172e');base.addColorStop(.47,'#101225');base.addColorStop(1,'#2b091d');c.fillStyle=base;c.fillRect(0,0,W,H);
 mindGlow(c,185,200,390,'#25578b40');mindGlow(c,940,210,420,'#93205638');mindGlow(c,center,cy,310,'#5c386a65');
 // Faint splinter planes and star-like fragments move behind the mirror.
 for(let i=0;i<34;i++){
  const sx=i%2?W:0,sy=(i*83.71)%FLOOR;
  const mx=center+Math.sin(i*2.31+t*.002)*210,my=cy+Math.cos(i*3.71)*120;
  c.beginPath();c.moveTo(sx,sy);c.lineTo(mx,my);c.lineTo(sx,i%3===0?FLOOR:sy+95);c.closePath();
  c.fillStyle=i%2?'#e2468b09':'#66bafa09';c.fill();c.strokeStyle=i%2?'#d17b9d22':'#a0ccf326';c.lineWidth=.65;c.stroke();
 }
 for(let i=0;i<112;i++){
  const x=((i*157.191+Math.sin(t*.011+i)*15)%W+W)%W,y=(i*91.791)%FLOOR;
  const alpha=.22+.35*(1+Math.sin(t*.035+i*2))*.5;c.globalAlpha=alpha;
  c.fillStyle=i%2?'#f4a0cc':'#98dffb';c.fillRect(x,y,i%15===0?2.7:1.2,i%15===0?2.7:1.2);
 }c.globalAlpha=1;
 c.save();c.translate(center,cy);
 // The concentric geometric lattice evokes a mind trying to stay ordered.
 for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,r+7+j*14,0,Math.PI*2);c.strokeStyle=['#f0d7b1a0','#acb7d270','#ca9aba50','#ba99cc38'][j];c.lineWidth=j===0?2:1;c.stroke();}
 for(let i=0;i<18;i++){
  const angle=i*Math.PI/9+t*.0007,tip=r+99+(i%3===0?20:0),a=angle-.16,b=angle+.16;
  mindLine(c,[[Math.cos(a)*(r+9),Math.sin(a)*(r+9)],[Math.cos(angle)*tip,Math.sin(angle)*tip],[Math.cos(b)*(r+9),Math.sin(b)*(r+9)]],i%2?'#efb5cc58':'#95c7ee69',.8);
  mindLine(c,[[Math.cos(angle)*(r+8),Math.sin(angle)*(r+8)],[Math.cos(angle+.43)*(r+53),Math.sin(angle+.43)*(r+53)]],'#a99bc848',.7);
 }
 for(let i=0;i<6;i++){
  const a=-Math.PI/2+i*Math.PI/3+t*.0012,x=Math.cos(a)*(r+31),y=Math.sin(a)*(r+31);
  const active=MIND_FORMS[i]===duel.form,colors=['#bc9cff','#ffd59a','#bde8ff','#ff9ecb','#d5a6ff','#fbd37c'];
  if(active)mindGlow(c,x,y,24,colors[i]+'88');
  c.fillStyle=active?colors[i]:'#5d506f';c.beginPath();c.moveTo(x,y-10);c.lineTo(x+6,y);c.lineTo(x,y+10);c.lineTo(x-6,y);c.closePath();c.fill();
 }
 // The two mental portraits are stationary. Only their discrete emotional
 // state selects a different still; fractures and light move over the glass.
 for(const side of [-1,1]){
  const split=3*side;
  c.save();c.translate(split,0);c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
  c.beginPath();c.rect(side<0?-r:0,-r,r,r*2);c.clip();
  const pane=c.createLinearGradient(-r,-r,r,r);
  if(side<0){pane.addColorStop(0,'#8ddcf1');pane.addColorStop(1,'#14617d');}
  else{pane.addColorStop(0,'#fa80b4');pane.addColorStop(1,'#742344');}
  c.fillStyle=pane;c.fillRect(-r,-r,r*2,r*2);
  mindGlow(c,side*85,-46,150,side<0?'#c5f7ffbb':'#ffc4c5b0');
  const portrait=mindPortraitPlacement(duel,side);
  if(portrait){
   const wear=mindPortraitDamage(duel,side);
   c.save();c.globalAlpha=.90;c.filter='brightness('+(1-wear*.32)+') saturate('+(0.72-wear*.31)+')';
   const cel=side>0?darkReinaAsset(portrait.cel,'normal'):portrait.cel;
   sprite(c,cel,portrait.x,portrait.y,portrait.mirror);
   c.restore();
  }
  // Each face accumulates its own damage. Cracked glass and displaced
  // fragments expand on the struck side only, and persist through healing.
  const wear=mindPortraitDamage(duel,side);
  const fractures=[
   [[190,-105],[135,-71],[101,-38],[65,-21],[19,9]],
   [[190,78],[151,44],[116,49],[81,16],[45,29]],
   [[96,-180],[88,-133],[104,-87],[71,-54],[40,-68]],
   [[170,142],[131,112],[102,72],[76,77],[32,104]],
   [[8,-130],[34,-94],[58,-69],[49,-33],[77,-7]],
   [[7,159],[36,125],[56,86],[90,61],[117,30]]
  ];
  for(let i=0;i<fractures.length;i++){
   const growth=mindClamp(wear*2.6-i*.32,0,1);if(growth<=0)continue;
   const raw=fractures[i],pts=raw.map(([x,y])=>[side*(raw[0][0]+(x-raw[0][0])*growth),raw[0][1]+(y-raw[0][1])*growth]);
   c.save();c.shadowBlur=5+wear*7;c.shadowColor=side<0?'#9beaff':'#ff9dcc';
   mindLine(c,pts,side<0?'#daf8ffe0':'#ffc9e8e5',.8+wear*1.9);
   c.shadowBlur=0;mindLine(c,pts.map(([x,y])=>[x+side*2,y+1]),'#241528b8',1.3+wear);
   if(growth>.55){
    const [x,y]=pts[2];mindLine(c,[[x,y],[x+side*19*growth,y+23*growth],[x+side*40*growth,y+34*growth]],'#f5e1e49c',1);
   }c.restore();
  }
  if(wear>.45){
   for(let i=0;i<4;i++){
    const alpha=Math.round(mindClamp((wear-.45)*.6,0,.35)*255).toString(16).padStart(2,'0');
    const x=side*(49+i*30),y=-100+(i*47)%130;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+side*24,y+16);c.lineTo(x+side*10,y+45);c.closePath();c.fillStyle='#241733'+alpha;c.fill();
   }
  }
  c.restore();
 }
 // Central fissure splits more as the corruption meter rises. Branch
 // growth is progressive and the edges pulse when damage lands.
 const crack=[[-4,-r],[7,-155],[-8,-112],[13,-66],[-4,-18],[9,25],[-8,64],[5,108],[-6,154],[3,r]];
 c.save();c.shadowBlur=9+fracture*20;c.shadowColor='#fff2c6';mindLine(c,crack,'#ffe9bd',1.6+fracture*2);
 c.restore();c.restore();
 // The ground is a real flat arena (at the game's shared foot baseline).
 const floor=c.createLinearGradient(0,FLOOR,0,H);floor.addColorStop(0,'#201a39');floor.addColorStop(1,'#080b1c');c.fillStyle=floor;c.fillRect(0,FLOOR,W,H-FLOOR);
 for(let i=-12;i<=12;i++)mindLine(c,[[center+i*52,FLOOR],[center+i*152,H]],'#8c87c43d',.8);
 for(const y of [484,496,512,535,566,607])mindLine(c,[[0,y],[W,y]],'#9b95ca38',.8);
 mindLine(c,[[0,FLOOR],[W,FLOOR]],'#e9c8d4',1.5);
 if(fracture>.16){
  for(let i=0;i<8;i++){
   const len=fracture*(75+i*19),side=i%2?-1:1;
   mindLine(c,[[center,FLOOR],[center+side*len*.35,FLOOR+9+i*3],[center+side*len,FLOOR+17+i*9]],'#ec9abd'+Math.round(fracture*150).toString(16).padStart(2,'0'),1.3);
  }
 }
 if(duel.state==='won')mindGlow(c,center,cy,340,'#b9f7ef30');
}
function mindCombatLayer(c,g,offset){
 // Identical game render functions for both combatants. World-space effects
 // are painted with their owner, then the reflection layer is recoloured.
 paintUsugoriSheet(c,g,offset);paintEarthEffects(c,g,offset,false);
 paintEclipseMoon(c,g,offset);paintShidare(c,g,offset,false);paintTenku(c,g,offset,false);
 paintSakuraCharge(c,g,offset,false);paintSoen(c,g,offset,false);paintEngetsu(c,g,offset,false);
 paintKasha(c,g,offset,false);paintRaijinSky(c,g,offset,false);paintRaijinGhosts(c,g,offset);
 paintDenjiBody(c,g,offset,false);
 paintReinaBody(c,g,offset);
 if(g.p.burning)paintReinaBurn(c,g,offset);
 paintEarthEffects(c,g,offset,true);effects(c,g,offset);
 paintHyakka(c,g,offset);paintHyoka(c,g,offset);paintHyochu(c,g,offset);
 paintIceJump(c,g,offset);paintUsugoriSpray(c,g,offset);paintRyuhyo(c,g,offset);
 paintFubukiHits(c,g,offset);paintIceArrowEffects(c,g,offset);paintStormArrowEffects(c,g,offset);
 paintKugutsu(c,g,offset);paintMagneticJumps(c,g,offset);paintJiraiEffects(c,g,offset);
 paintDenjiEffects(c,g,offset);paintHikiyoseEffects(c,g,offset);paintMagLauncherEffects(c,g,offset);
 paintBoomerangWall(c,g,offset);paintShippuEffects(c,g,offset);paintTatsumakiEffects(c,g,offset);
 paintOtatsuImpacts(c,g,offset);paintStormAirEffects(c,g,offset);paintTenrai(c,g,offset);
 paintDenkoEffects(c,g,offset);paintRaikoEffects(c,g,offset);paintRaijinEffects(c,g,offset);
 paintHyohekiEffects(c,g,offset);paintEngetsu(c,g,offset,true);paintKasha(c,g,offset,true);
 paintSakuraCharge(c,g,offset,true);paintSakuraEffects(c,g,offset);paintReinaAirEffects(c,g,offset);
 paintHienEffects(c,g,offset);paintTenku(c,g,offset,true);paintShidare(c,g,offset,true);
 paintEnbuEffects(c,g,offset);paintHanabi(c,g,offset);paintFireAir(c,g,offset);
 paintFireDash(c,g,offset);paintSoen(c,g,offset,true);
 for(const e of g.effects)if(e.kind==='hanafubukiSlash'||e.kind==='hanafubukiImpact')paintHanafubuki(c,g,e,offset);
 paintMagneticControl(c,g,offset);
 if(g.currentGem()==='magnetic'||g.p.move?.form==='magnetic'){const flight=magneticSword(g);if(flight.comboBlade||g.kusabi&&flight.outbound)paintMagneticComboBlade(c,offset,flight);}
 if(g.p.frozenUntil>g.frame){
  const x=g.p.x-offset,y=FLOOR-g.p.y;
  c.save();c.fillStyle='#9ae7fa29';c.strokeStyle='#9ceeff94';c.lineWidth=1.5;
  c.beginPath();c.moveTo(x-39,y);c.lineTo(x-53,y-58);c.lineTo(x-40,y-137);c.lineTo(x-9,y-176);c.lineTo(x+30,y-156);c.lineTo(x+50,y-62);c.lineTo(x+41,y);c.closePath();c.fill();c.stroke();c.restore();
 }
}
function paintMindDuel(c,duel){
 const a=duel.hero,b=duel.boss;
 mindBackground(c,duel);
 mindCombatLayer(c,a,W);
 paintDarkReinaActor(c,b,W,mindCombatLayer);
 const health=(g,x,dark)=>{
  c.fillStyle='#090c1eda';c.fillRect(x,12,340,83);
  c.textAlign='left';c.font='bold 16px system-ui';c.fillStyle=dark?'#ff83bc':'#88eef8';c.fillText(dark?'DARK REINA':'REINA',x+12,35);
  c.textAlign='right';c.fillStyle='#dfd8ef';c.font='bold 12px system-ui';c.fillText(MIND_NAMES[MIND_FORMS.indexOf(g.currentGem())].toUpperCase(),x+328,35);
  c.fillStyle='#292237';c.fillRect(x+12,43,316,7);
  c.fillStyle=dark?'#fa639c':'#73deec';c.fillRect(x+12,43,316*mindClamp(g.p.hp/g.p.max,0,1),7);
  c.textAlign='left';c.font='13px system-ui';c.fillStyle='#e6dbe7';c.fillText(dark?'Reflection':'Resolve',x+12,73);
  c.textAlign='right';c.fillText(Math.ceil(g.p.hp)+' / '+g.p.max,x+328,73);
 };
 health(a,16,false);health(b,W-356,true);
 c.textAlign='center';c.fillStyle='#0a0a1cdd';c.fillRect(390,12,340,63);
 c.fillStyle='#f9dfb5';c.font='bold 17px system-ui';c.fillText('INSIDE REINA’S MIND',560,34);
 c.fillStyle='#f79ac3';c.font='bold 14px system-ui';c.fillText('Corruption  '+Math.round(duel.corruption)+'%',560,57);
 const shifting=duel.state==='intro'||duel.pendingShift,finished=duel.state==='won'||duel.state==='lost';
 if(!finished){
  c.fillStyle='#080b1bdc';c.fillRect(350,510,420,85);
  c.fillStyle='#d2bdd8';c.font='bold 13px system-ui';c.fillText(MIND_TIERS[duel.tier].name.toUpperCase()+'  /  '+String(duel.phase+1).padStart(2,'0')+' OF 06',560,530);
  c.font='bold 16px system-ui';c.fillStyle='#8de9f6';c.fillText(MIND_NAMES[MIND_FORMS.indexOf(a.currentGem())],445,557);
  c.fillStyle='#f7dba0';c.fillText('VS',560,557);c.fillStyle='#ff90be';c.fillText(MIND_NAMES[MIND_FORMS.indexOf(duel.form)],675,557);
  c.fillStyle='#d8c4dd';c.font='12px system-ui';c.fillText('1–6: change form  ·  R: retry',560,579);
 }
 if(shifting){
  c.fillStyle='#0c0a1ee6';c.fillRect(227,391,666,65);
  c.font='italic 18px system-ui';c.fillStyle='#ffb2d1';c.fillText(duel.pendingShift?'Dark Reina prepares '+MIND_NAMES[MIND_FORMS.indexOf(duel.pendingShift.form)]:'“'+MIND_VOICES[0]+'”',560,417);
  c.fillStyle='#a8e6ee';c.font='14px system-ui';c.fillText(duel.pendingShift?duel.pendingShift.reason==='Mirror rivalry'?'“I can become what you become.”':'“I see how you fight.”':'“'+MIND_REPLIES[0]+'”',560,440);
 }
 if(a.chargeGesture&&!a.metalLift)paintChargeMeter(c,a,a.chargeGesture);
 if(b.chargeGesture&&!b.metalLift){c.save();c.translate(W-340,0);paintChargeMeter(c,b,b.chargeGesture);c.restore();}
 if(finished){
  // The final emotional portraits and healing/fracturing glass are the
  // resolution of the fight. Keep the outcome panel below them.
  c.fillStyle='#080a1be8';c.fillRect(220,500,680,114);c.font='bold 27px system-ui';
  c.fillStyle=duel.state==='won'?'#bceff4':'#ff83bc';c.fillText(duel.state==='won'?'REINA RECLAIMS HER MIND':'THE REFLECTION TAKES HOLD',560,533);
  c.fillStyle='#e8d8e9';c.font='16px system-ui';c.fillText(duel.state==='won'?'She accepts the darkness without surrendering to it.':'Hold on to who you are. Try again.',560,561);
  c.font='bold 13px system-ui';c.fillText('R / Developer reset · Fight again',560,589);
 }
 c.textAlign='left';
}
