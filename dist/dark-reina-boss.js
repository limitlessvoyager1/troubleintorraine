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
const MIND_MOVES={
 normal:{close:['combo','charge','hyper','dragon'],mid:['flying','hyper'],far:['shot','power']},
 fire:{close:['combo','charge','dragon','hyper'],mid:['flying','hyper'],far:['shot','power']},
 ice:{close:['combo','charge','dodge','dragon'],mid:['flying','hyper'],far:['shot','power']},
 storm:{close:['combo','dragon','charge'],mid:['flying','hyper'],far:['shot','power']},
 magnetic:{close:['combo','charge','hyper'],mid:['combo','hyper','dragon'],far:['shot','power','combo']},
 earth:{close:['combo','charge','dragon','hyper'],mid:['flying','hyper'],far:['shot','power']}
};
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
 composed: ['stage1_idle_0',244],
 determined: ['stage1_rest_16',226],
 strained: ['stage23_hurt-torso_2',245],
 overwhelmed: ['stage23_hurt-torso_3',257],
 reclaimed: ['stage1_rest_15',241],
 confident: ['stage1_idle_8',244],
 defiant: ['stage23_power_2',231],
 unsettled: ['stage23_stagger_2',221],
 faltering: ['stage23_stagger_3',229],
 subdued: ['stage1_rest_5',251],
 dominant: ['stage23_power_4',230]
});
const MIND_HERO_MOODS=['composed','determined','strained','overwhelmed'];
function mindPortraitStates(duel){
 if(duel.state==='won')return {hero:'reclaimed',dark:'subdued'};
 if(duel.state==='lost')return {hero:'overwhelmed',dark:'dominant'};
 const risk=Math.max(duel.corruption,100*(1-duel.hero.p.hp/duel.hero.p.max));
 const previous=Math.max(0,MIND_HERO_MOODS.indexOf(duel.portraits?.hero));
 // Separate rising/falling thresholds prevent single-hit or recovery
 // boundary flicker. Phase progress keeps a surviving Reina determined.
 let level=Math.max(previous,duel.phase>0?1:0);
 const enter=[0,16,45,76],leave=[0,10,37,67];
 while(level<3&&risk>=enter[level+1])level++;
 while(level>(duel.phase>0?1:0)&&risk<leave[level])level--;
 const reflection=duel.boss.p.hp/duel.boss.p.max;
 const dark=duel.phase>=5||reflection<=.20?'faltering':
  duel.phase>=3||reflection<=.52?'unsettled':
  duel.phase>=1||reflection<=.90?'defiant':'confident';
 return {hero:MIND_HERO_MOODS[level],dark};
}
function mindPortraitPlacement(duel,side,assets=art.normal){
 const state=side<0?duel.portraits.hero:duel.portraits.dark;
 const [key,faceX]=MIND_PORTRAIT_CELS[state];
 const cel=assets?.[key]||assets?.stage1_idle_0||assets?.idle;
 if(!cel)return null;
 const scale=cel.scale*2.5;
 return {state,key,cel:{...cel,scale},x:side*(51+(assets[key]?faceX-224:20)*scale),y:310,mirror:side>0};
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
 get form(){return MIND_FORMS[this.phase];}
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
  const a=this.hero,b=this.boss;
  this.phase++;this.phaseAge=0;this.state='shift';this.until=this.age+78;
  this.pressure=Math.max(0,this.pressure-12);
  const remaining=b.p.hp,resolve=Math.min(a.p.max,a.p.hp+44),form=a.currentGem();
  const input=a.input;
  // A clean arena on each beat prevents lingering projectiles or captured
  // targets from the previous form striking through the transformation.
  a.reset('arena');a.startPlace='mind-duel';a.options.gem=form;a.activate(form);
  b.options.gem=this.form;b.reset('arena');
  // Starting from normal plays the authored transformation sequence.
  b.activate('normal');b.activate(this.form);
  this.bind(resolve,remaining);a.input={...input,x:0,y:0,run:false,guard:false};
  this.nextDecision=0;this.guardUntil=0;this.evadeAt=-999;this.previousHeroMove=null;this.lastSeenMove=null;this.lastAction=null;this.wasAttacking=false;this.rejected=new WeakMap();
  this.refreshPortraits();
  this.event('phase',{form:this.form});a.log('Dark Reina · '+MIND_NAMES[this.phase]);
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
  if(!this.live||!p.hp||p.down>f||p.stagger>f||mindReactionControlled(b))return;
  if(p.transform&&reinaTransforming(b))return;
  if(p.move){
   this.wasAttacking=true;
   if(p.move.id==='combo'&&f%8===0)b.command('attack');
   return;
  }
  if(this.wasAttacking){this.wasAttacking=false;this.nextDecision=Math.max(this.nextDecision,f+25);return;}
  if(p.y>4||p.vy>0){b.input.x=dir;
   if(gap<140&&p.vy<0&&f>=this.nextDecision){b.playerMove('slash');this.nextDecision=f+24;}
   return;
  }
  p.face=dir;
  if(f<this.guardUntil){b.input.guard=true;return;}
  // She reads only visible committed motion, not the player's key inputs or
  // future position. A reaction delay and cooldown leave openings.
  if(h.move!==this.lastSeenMove){this.lastSeenMove=h.move;this.noticeAt=f;}
  const threat=h.move&&f-(this.noticeAt??f)>=9&&gap<195&&h.move.dir===-dir;
  if(threat&&this.previousHeroMove!==h.move&&f-this.evadeAt>95){
   this.previousHeroMove=h.move;this.evadeAt=f;
   if((this.choices++ +this.phase)%3===0){b.input.x=-dir;b.playerMove('dodge');this.event('evade',{form:this.form});}
   else{this.guardUntil=f+18;b.input.guard=true;this.event('guard',{form:this.form});}
   return;
  }
  if(f<this.nextDecision){
   // Close distance naturally with real stride/run frames. Magnetic is a
   // ranged fighter, and Ice maintains a slightly longer spacing.
   const desired=this.form==='magnetic'?225:this.form==='ice'?140:105;
   if(gap>desired+18){b.input.x=dir;b.input.run=gap>260;}
   return;
  }
  if(h.y>135&&gap<210&&this.choices%3===1){
   b.input.x=dir;b.jump();this.nextDecision=f+25;this.event('jump',{form:this.form});this.choices++;return;
  }
  if(gap>340&&this.choices%3!==0){b.input.x=dir;b.input.run=true;this.nextDecision=f+16;this.choices++;return;}
  if(gap>175&&gap<340&&this.form!=='magnetic'&&this.choices%3===0){b.input.x=dir;b.input.run=true;this.nextDecision=f+14;this.choices++;return;}
  const table=MIND_MOVES[this.form],band=gap<150?'close':gap<350?'mid':'far';
  const pool=table[band];let id=pool[this.choices++%pool.length];
  if(id==='flying'){b.input.x=dir;b.input.run=true;}
  if(id==='dodge')b.input.x=dir;
  if(id==='hyper')b.input.x=dir;
  if(id==='dragon'&&this.form==='storm')b.input.x=0;
  if(b.playerMove(id)){
   this.lastAction=id;this.wasAttacking=true;this.nextDecision=f+18;this.event('attack',{form:this.form,move:id});
  }else{b.input.x=gap>110?dir:0;this.nextDecision=f+10;}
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
 const center=560,cy=242,r=132;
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
  const active=i<=phase,colors=['#bc9cff','#ffd59a','#bde8ff','#ff9ecb','#d5a6ff','#fbd37c'];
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
   c.save();c.globalAlpha=.88;c.filter='brightness(.49) saturate(.52)';
   sprite(c,portrait.cel,portrait.x,portrait.y,portrait.mirror);
   c.restore();
  }
  c.strokeStyle=side<0?'#d4f7ff8a':'#ffb2d789';c.lineWidth=2;
  for(let i=0;i<4;i++){
   const v=fracture*20+Math.sin(t*.047+i)*4;
   mindLine(c,[[0,-125+i*82],[side*(38+v),-95+i*66],[side*(99+v*.5),-73+i*52]],side<0?'#ceefff48':'#f7b5d95a',1);
  }
  c.restore();
 }
 // Central fissure splits more as the corruption meter rises. Branch
 // growth is progressive and the edges pulse when damage lands.
 const crack=[[-4,-r],[7,-108],[-8,-77],[13,-45],[-4,-13],[9,17],[-8,40],[5,73],[-6,98],[3,r]];
 c.save();c.shadowBlur=9+fracture*20;c.shadowColor='#fff2c6';mindLine(c,crack,'#ffe9bd',1.6+fracture*2);
 for(let i=0;i<7;i++){
  const grow=mindClamp(fracture*2.2+i*.075-.25,0,1),s=i%2?1:-1,[x,y]=crack[i+1];
  if(grow<=0)continue;
  mindLine(c,[[x,y],[x+s*(18+8*i)*grow,y-12*grow],[x+s*(39+i*16)*grow,y+(i%3-1)*29*grow],[x+s*(75+9*i)*grow,y-27*grow]],'#ffe6d7a0',.8+grow);
 }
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
 const shifting=duel.state==='intro'||duel.state==='shift',finished=duel.state==='won'||duel.state==='lost';
 if(!finished){
  c.fillStyle='#080b1bdc';c.fillRect(350,510,420,85);
  c.fillStyle='#d2bdd8';c.font='bold 13px system-ui';c.fillText('FORM DUEL  /  '+String(duel.phase+1).padStart(2,'0')+' OF 06',560,530);
  c.font='bold 16px system-ui';c.fillStyle='#8de9f6';c.fillText(MIND_NAMES[MIND_FORMS.indexOf(a.currentGem())],445,557);
  c.fillStyle='#f7dba0';c.fillText('VS',560,557);c.fillStyle='#ff90be';c.fillText(MIND_NAMES[duel.phase],675,557);
  c.fillStyle='#d8c4dd';c.font='12px system-ui';c.fillText('1–6: change form  ·  R: retry',560,579);
 }
 if(shifting){
  c.fillStyle='#0c0a1ee6';c.fillRect(227,391,666,65);
  c.font='italic 18px system-ui';c.fillStyle='#ffb2d1';c.fillText('“'+MIND_VOICES[duel.phase]+'”',560,417);
  c.fillStyle='#a8e6ee';c.font='14px system-ui';c.fillText('“'+MIND_REPLIES[duel.phase]+'”',560,440);
 }
 if(a.chargeGesture&&!a.metalLift)paintChargeMeter(c,a,a.chargeGesture);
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
