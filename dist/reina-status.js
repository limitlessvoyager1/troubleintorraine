// Shared status effects (GT, 25 Dec 2026).
//
// Poison:  gradual damage, doesn't stack, wears off, Reina's attacks do half damage.
//          Switching to Fire form burns it off; healing and herbs cure it.
// Venom:   from the Venom Snake, the Venom Hunter and Detesta. Drains twice as fast as
//          poison, halves Reina's attack and her defence (she takes double damage), and
//          never wears off: only a herb, a rest or a checkpoint cures it. Every form can
//          be envenomed. Detesta's venom also forces Reina back to Normal form.
// Bleeding: marsh-bleeding.js. Fire and Ice form seal it, healing is halved, and any
//          attack she makes while bleeding doubles the loss (2% a tick).
// Burning: flame-bird.js. Enemy fire attacks set her alight unless she's in Fire form;
//          Ice form can't catch fire either. Now and then she pats the flames out,
//          cancelling her move. Reina's own fire
//          attacks can set enemies alight, which ticks damage and can interrupt them.
//
// Bleeding and burning come from hits by chance, by the attacker's tier: 10% for normal
// enemies, 35% for elites and mini-bosses, 50% for bosses. Every slashing, biting,
// clawing, cutting, stabbing or thrusting attack can cause bleeding; every fire attack
// can cause burning. Once a status wears off, the enemy that caused it can't cause the
// same status again for 15 seconds.
'use strict';
const REINA_STATUS=Object.freeze({
 poison:{duration:360,interval:60,rate:.01,attack:.5},
 venom:{interval:30,rate:.01,attack:.5,defense:2},
 burn:{pat:.25,patFrames:36},
 floor:.10,
 chance:{normal:.10,elite:.35,boss:.50},
 frogToxin:.20,
 relock:900,
 enemyBurn:{duration:180,interval:30,rate:.01,interrupt:.3,flinch:18,chance:.10},
 cutting:/\b(slash|slic|swip|cut|cleav|sword|blade|scythe|sab[er]|axe|chop|hack|claw|talon|rake|maul|bit(e|ing)|fang|chomp|jaw|stab|thrust|impal|gore|horn|spear|lance|pierc|pincer|skewer)/i,
 bossMarks:['jack','altairis','eliminator','detesta','frog','chromashade','darkReina','necromancer'],
 eliteMarks:['croc','earthGolem','emreldon','wyvern','drake','morwen','oreman','golem','riptide','boneColossus','dreadWerewolf','boneFiend','snicker','snatch'],
});

// Status rolls use their own seeded generator so a run (and every test) is repeatable.
// Tests can stand in a fixed roll with g.statusRandom=()=>value.
function statusRandom(g){
 if(typeof g.statusRandom==='function')return g.statusRandom();
 g.statusSeed=(Math.imul(g.statusSeed??0x2545f491,1664525)+1013904223)>>>0;
 return g.statusSeed/4294967296;
}
function statusSourceActor(source){
 if(!source||typeof source!=='object')return null;
 return source.owner&&typeof source.owner==='object'?source.owner:source;
}
function statusTier(g,source){
 const s=statusSourceActor(source);
 if(s?.statusTier)return s.statusTier;
 if(s){
  if(s.jackDrone||s.jacket)return 'normal';
  if(REINA_STATUS.bossMarks.some(k=>s[k]))return 'boss';
  if(REINA_STATUS.eliteMarks.some(k=>s[k]))return 'elite';
  return 'normal';
 }
 if(g?.mindDuel)return 'boss';
 if(g?.underwaterTest?.constructor?.name==='KingMultromnus')return 'boss';
 return 'normal';
}
function statusChance(g,source){return REINA_STATUS.chance[statusTier(g,source)];}

// Re-infliction locks: once a status ends, its source can't cause it again for 15 s.
const statusSourceIds=new WeakMap();let statusSourceNext=1;
function statusSourceKey(source){
 const s=statusSourceActor(source);
 if(s){if(!statusSourceIds.has(s))statusSourceIds.set(s,statusSourceNext++);return 'e'+statusSourceIds.get(s);}
 return 's'+String(source??'unknown');
}
function statusLocked(g,kind,source){
 return (g.p.statusLocks?.[kind+':'+statusSourceKey(source)]??-Infinity)>g.frame;
}
function lockStatus(g,kind,source){
 if(source===undefined)return;
 (g.p.statusLocks??={})[kind+':'+statusSourceKey(source)]=g.frame+REINA_STATUS.relock;
}

function applyReinaStatus(g,kind,source,{chance=null}={}){
 const p=g.p,f=g.frame;
 if(!p.hp)return false;
 if(statusLocked(g,kind,source))return false;
 if(chance!=null&&!(statusRandom(g)<chance))return false;
 if(kind==='poison'){
  if(g.currentGem()==='fire')return false;
  if(p.poison){p.poison.until=f+REINA_STATUS.poison.duration;return true;}   // refresh, never stack
  p.poison={until:f+REINA_STATUS.poison.duration,next:f+REINA_STATUS.poison.interval,since:f,source};
  g.log('Reina is poisoned');return true;
 }
 if(kind==='venom'){
  if(!p.snakeVenom){
   p.snakeVenom={unblockable:true,stacks:1,at:f,next:f+REINA_STATUS.venom.interval,source};
   g.log('Reina is envenomed');
  }
  return true;
 }
 if(kind==='burn'){
  if(typeof startReinaBurn!=='function'||!startReinaBurn(g))return false;
  p.burning.source=source;return true;
 }
 if(kind==='bleed'){
  if(typeof startReinaBleed!=='function'||!startReinaBleed(g,source))return false;
  p.marshBleed.statusSource=source;return true;
 }
 throw new RangeError('Unknown status '+kind);
}
function cureReinaPoison(g,why){
 const p=g.p;if(!p.poison)return false;
 const source=p.poison.source;p.poison=null;lockStatus(g,'poison',source);
 if(why==='fire'){g.sound?.('snakeSizzle');g.log('Fire Form burned away the poison');}
 return true;
}
// Called whenever a hit lands on Reina.
function reinaStatusOnHit(g,move,element,source){
 const chance=statusChance(g,source),key=source??move;
 if(move&&REINA_STATUS.cutting.test(move))applyReinaStatus(g,'bleed',key,{chance});
 if(element==='fire')applyReinaStatus(g,'burn',key,{chance});
}
const reinaAttackFactor=(g,source)=>source?.mineProp?1:g.p.poison||g.p.snakeVenom?REINA_STATUS.poison.attack:1;
const reinaDefenseFactor=g=>g.p.snakeVenom?REINA_STATUS.venom.defense:1;

function statusDrain(g,rate){
 const p=g.p,floor=p.max*REINA_STATUS.floor;
 if(g.options.heroHP||p.hp<=floor)return 0;
 const before=p.hp;p.hp=Math.max(floor,Math.round((p.hp-p.max*rate)*100)/100);
 return before-p.hp;
}
function tickReinaStatus(g){
 const p=g.p,f=g.frame,k=REINA_STATUS;
 const prev=g.statusPrev??={};
 if(prev.bleed&&!p.marshBleed)lockStatus(g,'bleed',prev.bleed);
 if(prev.burn&&!p.burning)lockStatus(g,'burn',prev.burn);
 prev.bleed=p.marshBleed?p.marshBleed.statusSource:undefined;
 prev.burn=p.burning?p.burning.source:undefined;
 if(p.hp<=0){p.poison=null;p.snakeVenom=null;return;}   // a defeat clears poison and venom
 const q=p.poison;
 if(q){
  if(g.currentGem()==='fire'&&!g.underwaterTest?.wet)cureReinaPoison(g,'fire');
  else{
   if(f>=q.next&&q.next<=q.until){
    const lost=statusDrain(g,k.poison.rate);q.next+=k.poison.interval;
    if(lost&&g.ruins?.mines&&typeof mineNumber==='function'){p.mineStatusTick={at:f,kind:'poison'};mineNumber(g,p,lost,'hero');}
   }
   if(f>=q.until)cureReinaPoison(g,'timer');
  }
 }
 const v=p.snakeVenom;
 if(v){
  v.next??=f+k.venom.interval;
  if(f>=v.next){
   v.next+=k.venom.interval;g.sound?.('snakePulse');
   const lost=statusDrain(g,k.venom.rate);
   if(lost&&g.ruins?.mines&&typeof mineNumber==='function'){p.mineStatusTick={at:f,kind:'venom'};mineNumber(g,p,lost,'hero');}
  }
 }
 tickEnemyBurns(g);
}
// The burning tick in flame-bird.js calls this: now and then Reina pats the flames,
// which cancels whatever she was doing. Never in Fire form.
function reinaBurnPat(g){
 const p=g.p,f=g.frame,k=REINA_STATUS.burn;
 if(g.currentGem()==='fire'||!p.move||p.move.id==='dodge'||statusRandom(g)>=k.pat)return false;
 p.move=null;p.leap=null;p.recoil=0;g.chargeGesture=null;g.comboLink=null;
 p.burnPat={at:f};p.stagger=Math.max(p.stagger,f+k.patFrames);
 g.log('Reina pats out the flames');return true;
}

// ---- Enemies set alight by Reina's fire attacks ----
function maybeBurnEnemy(g,e,raw,before,source){
 if(!e||e===g.p||!(raw>0)||e.hp<=0)return false;
 // Only enemies that don't resist fire: the hit must have done at least 75% of its raw damage.
 if(!(before-e.hp>=raw*.75))return false;
 if(source?.mineProp||!(statusRandom(g)<REINA_STATUS.enemyBurn.chance))return false;
 const f=g.frame,k=REINA_STATUS.enemyBurn;
 e.statusBurn={until:f+k.duration,next:e.statusBurn?.next??f+k.interval};
 return true;
}
function tickEnemyBurns(g){
 const f=g.frame,k=REINA_STATUS.enemyBurn;
 for(const e of g.enemies?.()??[]){
  const b=e.statusBurn;if(!b)continue;
  if(e.hp<=0||f>=b.until){e.statusBurn=null;continue;}
  if(f<b.next)continue;
  b.next+=k.interval;
  const max=e.max??e.maxHp??e.hp;
  e.hp=Math.max(1,Math.round((e.hp-max*k.rate)*100)/100);
  g.fx?.('number',e.x,(e.y??0)+130,{amount:Math.round(max*k.rate*10)/10,which:'burn',life:24});
  // Burning can throw an enemy off its move, but never through an armoured attack.
  if(!e.superArmor&&!e.earthGolem&&!e.boss&&statusRandom(g)<k.interrupt)e.stagger=Math.max(e.stagger??0,f+k.flinch);
 }
}
function paintEnemyBurns(c,g,offset){
 const f=g.visualFrame??g.frame;
 for(const e of g.enemies?.()??[]){
  if(!e.statusBurn||e.hp<=0)continue;
  const x=e.x-offset,top=FLOOR-(e.y??0)-(typeof enemyHeight==='function'?enemyHeight(e):120);
  for(let i=0;i<6;i++){
   const u=((f+i*11)%40)/40,px=x+Math.sin(i*2.1+f*.15)*18,py=top+60+i*12-u*40;
   ellipse(c,px,py,5*(1-u)+2,9*(1-u)+3,`rgba(255,${120+i*15},40,${.75*(1-u)})`);
  }
 }
}

// ---- Antidote herbs: cure poison and venom; regrow 15 s after they're picked ----
// The mines had no cure, so the areas with venom (the Venom Hunter's galleries and
// Detesta's cathedral) grow these.
const ANTIDOTE_HERB=Object.freeze({regrow:900,reach:26,height:24});
function placeAntidoteHerbs(r,spots){r.antidotes=spots.map(([x,y])=>({x,y,ready:0}));}
function tickAntidoteHerbs(g){
 const r=g.ruins,p=g.p,f=g.frame;if(!r?.antidotes)return;
 for(const h of r.antidotes){
  if(f<h.ready||!p.hp||!(p.poison||p.snakeVenom))continue;
  if(Math.abs(p.x-h.x)>ANTIDOTE_HERB.reach||Math.abs(p.y-h.y)>ANTIDOTE_HERB.height)continue;
  if(p.snakeVenom&&typeof cureSnakeVenom==='function')cureSnakeVenom(g,'herb');
  if(p.poison)cureReinaPoison(g,'herb');
  h.ready=f+ANTIDOTE_HERB.regrow;
 }
}
function paintAntidoteHerbs(c,g,offset){
 const r=g.ruins,f=g.visualFrame??g.frame;if(!r?.antidotes)return;
 for(const h of r.antidotes){
  if(g.frame<h.ready)continue;
  const x=h.x-offset,y=FLOOR-h.y-13-Math.sin(f*.1)*3;
  c.save();c.shadowBlur=12;c.shadowColor='#e4ffe5';
  stroke(c,x-3,y+13,x,y+2,'#9bca88',2);
  ellipse(c,x-6,y,6,3,'#8fd96f');ellipse(c,x+6,y-3,6,3,'#a7ee7f');ellipse(c,x,y-8,4,6,'#c9ffb0');
  c.restore();
 }
}

// Keep each ailment's normal cleanup and immunity bookkeeping.
function useReinaSerum(g){
 const p=g.p;
 if(!(p.poison||p.snakeVenom||p.isBleeding||p.burning||p.fear))return false;
 cureReinaPoison(g,'serum');
 cureSnakeVenom(g,'serum');
 stopReinaBleed(g,'serum');
 stopReinaBurn(g);
 p.burnPat=null;
 clearFear(p);
 return true;
}
