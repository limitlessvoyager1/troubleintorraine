// Forest patrols and summoned warriors. Movement is in world pixels per second.
const SKELETON_WARRIOR = Object.freeze({
  hp: 155, height: 179, meleeBody: 40, body: 68, speed: 205 / 3,
  turn: 24, walkMin: 300, walkMax: 480, stumble: 30,
  window: 120, limit: 4, overload: 60, buckle: 12, block: 12, hurt: 12,
  lives: Object.freeze([1, .8, .6]), raiseDelay: 15 * 60, cast: 90, broken: 60,
  collapse: 30, fadeAfter: 180, fade: 36, dust: 36,
  fall: 12, down: 25, rise: 12, impact: 4, slamRate: .25,
  slots: 2, wallGap: 76, cover: 138,
  decision: 40, resume: 30, grace: 30, guardHold: 60,
  attacks: Object.freeze({
    stab:  {name: 'Quick Stab',   tell: 12, reach: 120, height: 102, rate: .05, force: 130, opening: 25},
    slash: {name: 'Slash',        tell: 18, reach: 150, height: 166, rate: .07, force: 240, opening: 35},
    lunge: {name: 'Lunging Stab', tell: 20, reach: 120, height: 102, rate: .07, force: 260, opening: 45, step: 120},
    shove: {name: 'Shield Shove', tell: 14, reach: 100, height: 116, rate: .03, force: 220, opening: 30}
  }),
  damage: Object.freeze({storm: 1.5, wind: 1.5, lightning: 1.5, earth: 1.5, fire: .5})
});

// Explicitly supplied by a boss encounter. Ordinary level enemies have no caster.
class SkeletonRaiseController {
  constructor(g) {
    this.g = g;
    this.alive = true;
    this.minions = new Set();
    this.target = null;
    this.reelUntil = 0;
  }
  begin(warrior) {
    const f = this.g.frame;
    if (!this.alive || this.target || f < this.reelUntil || !this.minions.has(warrior) ||
        !warrior.canRaise || f < warrior.raiseAt) return;
    this.target = warrior;
    this.lightHits = 0;
    warrior.set('reassemble');
  }
  hit(heavy = false) {
    const target = this.target;
    if (!target || (!heavy && ++this.lightHits < 3)) return false;
    this.reelUntil = this.g.frame + SKELETON_WARRIOR.broken;
    target.retire();
    return true;
  }
  defeat() {
    this.alive = false;
    for (const w of this.minions) if (!w.e.hp && w.raiseAt !== null) w.retire();
  }
}

function skeletonHeavy(move) {
  return move?.heavy || move?.thrown || move?.id === 'charge' ||
    (move?.id === 'combo' && move.comboIndex === 4 && move.form === 'normal');
}

// Plan once, before anyone moves. The two attack slots include wind-up and recovery.
function planSkeletonGroup(g) {
  if (g.skeletonPlanFrame === g.frame) return;
  g.skeletonPlanFrame = g.frame;
  const k = SKELETON_WARRIOR, p = g.p;
  const living = g.skeletonWarriors.filter(w => w.e.hp > 0);
  const active = w => Boolean(k.attacks[w.state]);
  const ready = w => !active(w) && !w.exposed && w.e.frozenUntil <= g.frame &&
    !['turn','hurt','block','lift','rise','stumble','reel','buckle'].includes(w.state);
  const sameScreen = e => Math.floor(e.x / W) === Math.floor(p.x / W);
  const allies = (g.ruins?.protected > g.frame ? [] : g.enemies()).filter(e => e.hp > 0 && !e.skeleton && sameScreen(e) && !e.ruinsHidden);
  const pressure = g.skeletonWarriors.some(w => w.canRaise && sameScreen(w.e));
  const distance = w => Math.abs(p.x - w.e.x);
  const front = living.filter(w => sameScreen(w.e) && w.e.down <= g.frame && !w.e.manipulated &&
    !w.e.magneticCarry && Math.abs(w.e.y - (p.floorY ?? 0)) < k.height);
  for (const w of living) {
    w.wall = null;
    w.waitForWall = false;
    w.support = allies.some(e => Math.abs(e.y - w.e.y) < k.height);
    w.priority = true;
    w.pressure = pressure;
    if (!front.includes(w) || front.length < 2 || !ready(w) || w.safe()) w.flank = 0;
  }
  if (front.length < 2) return;
  const sides = [-1,1].map(side => front.filter(w => (Math.sign(w.e.x - p.x) || -w.e.face) === side)
    .sort((a,b) => distance(a) - distance(b)));
  const line = sides.find(side => side.length === front.length);
  // One warrior passes behind Reina in the side view. Keep marching until clear
  // of her body, then play the usual turn instead of snapping to the new facing.
  if (line && !front.some(w => w.flank) && (line.length > 2 || distance(line[0]) <= k.attacks.stab.reach)) {
    const runner = line.findLast(w => ready(w) && !w.safe() && w.gap > 0 && !w.support);
    const edge = p.x + (runner?.e.face ?? 0) * (k.body + 30);
    if (runner && sameScreen({x:edge}) && Math.abs(runner.ground(edge) - runner.e.y) < 20)
      runner.flank = runner.e.face;
  }
  for (const side of sides) {
    const [a,b] = side.filter(w => !w.flank && ready(w) && w.gap > 0);
    if (!b || Math.abs(a.e.y - b.e.y) > 20 || distance(a) <= k.attacks.stab.reach) continue;
    const spacing = distance(b) - distance(a);
    if (spacing > k.wallGap * 2) continue;
    if (spacing > k.wallGap + 2) {
      a.waitForWall = true;
    } else {
      a.wall = b;
      b.wall = a;
    }
  }
  const free = Math.max(0, k.slots - living.filter(active).length - (g.necroMotion?.beasts?.filter(b=>b.hp&&b.attacking).length||0));
  const queue = front.filter(w => !w.flank && !w.wall && !w.waitForWall && ready(w) && w.gap >= 0 && w.gap <= 260 && w.hasAttackLane() &&
    w.nextDecision <= g.frame && (!w.lastAttack || guarding(g)))
    .sort((a,b) => a.lastSwing - b.lastSwing || distance(a) - distance(b));
  queue.forEach((w,i) => { w.priority = i < free; });
}

// Restore spacing after a shove, a landing or a change of sides. Only the
// skeletons give ground. A flanker is passing behind the front line.
function separateSkeletonGroup(g) {
  const k = SKELETON_WARRIOR;
  const line = g.skeletonWarriors.filter(w => w.e.hp && !w.flank && !w.yielding && !w.exposed &&
    w.e.frozenUntil <= g.frame && Math.abs(w.e.y - g.p.y) < 50);
  const distance = w => Math.abs(w.e.x - g.p.x);
  for (const side of [-1,1]) {
    let minimum = k.body;
    for (const w of line.filter(w => (Math.sign(w.e.x-g.p.x) || -w.e.face) === side)
        .sort((a,b) => distance(a) - distance(b))) {
      const e = w.e;
      if (!k.attacks[w.state] && distance(w) < minimum) {
        const x = e.x + side * Math.min(4, minimum - distance(w));
        if (Math.floor(x / W) === Math.floor(e.x / W) && Math.abs(w.ground(x)-e.y) < 20) {
          e.x = x;
          e.y = e.floorY = w.ground(x);
        }
      }
      minimum = distance(w) + k.wallGap;
    }
  }
}

function skeletonOpening(g) {
  const {p,frame:f,ruins:r} = g;
  return p.stagger > f || p.guardState?.brokenUntil > f || p.ramPin || p.mineWeb ||
    p.ringoStuck || p.asleep || r?.bound || r?.snakeHold || r?.plantHold ||
    (p.move?.def?.windows && phase(p.move, f).state === 'Recovery');
}

// A physical attack can overlap the raised shield and more than one target.
// Charge the blocking shield once per swing, even on its fourth (buckling) hit.
function interceptSkeletonHit(g,target,raw,dir,element,part,source) {
  if (!raw || !target.hp || target === g.p || (element && element !== 'normal' && element !== 'physical') ||
      (source?.owner && source.owner !== g.p) || source?.unblockable) return false;
  const origin = source?.x ?? g.p.x;
  const direction = dir || Math.sign(target.x - origin);
  if (!direction || !g.enemies().includes(target)) return false;
  let nearest = null, gap = 0;
  for (const w of g.skeletonWarriors) {
    const e = w.e, behind = (target.x - e.x) * direction;
    if (e === target || e.face !== -direction || (e.x - origin) * direction < 0 ||
        behind <= 0 || behind > SKELETON_WARRIOR.cover || Math.abs(e.y - target.y) > 55 ||
        Math.abs(e.y - g.p.y) > 115) continue;
    if (e.hp > 0 && w.alreadyBlocked(source,part)) return true;
    if (w.canCover && behind > gap) { nearest = w; gap = behind; }
  }
  if (!nearest) return false;
  nearest.hurt(raw,element,direction,source,false,0,part);
  return true;
}

class SkeletonWarrior {
  constructor(g, x, {random = Math.random, ground = () => 0, onEvent = () => {}, necromancer = null} = {}) {
    const k = SKELETON_WARRIOR;
    Object.assign(this, {g, random, ground, onEvent});
    if (typeof Image !== "undefined" && typeof fetch !== "undefined") loadSkeletonWarrior().catch(error => console.error(error));
    this.e = {...freshActor(x, k.hp, Math.sign(g.p.x - x) || 1),
      skeleton: this, kind: 'skeleton-warrior', metalArmor: true, meleeBody: k.meleeBody, y: ground(x), floorY: ground(x)};
    this.caster = necromancer;
    if (necromancer) {
      if (necromancer.g !== g) throw Error('Skeleton and caster must share the same encounter');
      necromancer.minions.add(this);
    }
    this.life = 1;
    this.raiseAt = null;
    this.fadeAt = Infinity;
    this.blocks = [];
    this.history = [];
    this.lastSwing = -Infinity;
    this.flank = 0;
    this.priority = true;
    this.blockedMoves = new WeakMap();
    this.nextDecision = g.frame;
    this.recoverUntil = 0;
    this.lastAttack = false;
    this.distance = 0;
    this.openUntil = this.stumbleUntil = 0;
    this.resistAt = this.stormAt = this.earthAt = -Infinity;
    this.resetStride();
    this.set('idle');
  }
  get age() { return this.g.frame - this.start; }
  get exposed() {
    const {e,g} = this;
    return e.manipulated || e.magneticCarry || g.frame < Math.max(e.down, this.openUntil,
      this.stumbleUntil, this.recoverUntil, e.parriedUntil ?? 0);
  }
  set(state) { this.state = state; this.start = this.g.frame; this.e.speed = 0; }
  get controlled() { return Boolean(this.caster?.alive); }
  get canRaise() { return this.controlled && !this.e.hp && this.raiseAt !== null; }
  get visible() { return this.g.frame < this.fadeAt + SKELETON_WARRIOR.fade; }
  get glow() { return this.controlled && (this.e.hp > 0 || (this.canRaise && ['pile','spread','reassemble'].includes(this.state))); }
  retire() {
    if (this.caster?.target === this) this.caster.target = null;
    this.raiseAt = null;
    this.fadeAt = this.g.frame + SKELETON_WARRIOR.fadeAfter;
    if (this.state === 'reassemble') {
      // Pull the partially raised body back down from the drawing it reached.
      this.collapseFrom = Math.min(11, this.age * 12 / SKELETON_WARRIOR.cast);
      this.set('crumble');
    }
  }
  die(scattered) {
    const k = SKELETON_WARRIOR;
    if (this.g.manipulation?.candidate.object === this.e) this.g.cancelManipulation();
    this.release();
    this.e.down = 0;
    if (this.life === k.lives.length) {
      this.fadeAt = this.g.frame + k.dust;
      this.set('dust');
    } else {
      this.set(scattered ? 'scatter' : 'crumble');
      if (this.controlled) this.raiseAt = this.g.frame + k.raiseDelay;
      else this.retire();
    }
  }
  scatter(move) {
    if (!this.canRaise || !['pile','spread','reassemble'].includes(this.state) ||
        (move && this.lastScatter === move)) return false;
    if (this.caster.target === this) this.caster.target = null;
    this.lastScatter = move;
    this.raiseAt = this.g.frame + SKELETON_WARRIOR.raiseDelay;
    this.set('scatter');
    return true;
  }
  revive() {
    const {g,e} = this, k = SKELETON_WARRIOR;
    this.caster.target = null;
    this.raiseAt = null;
    this.fadeAt = Infinity;
    this.life++;
    const hp = Math.round(k.hp * k.lives[this.life - 1]);
    // Preserve the actor reference used by targeting, but clear all old status timers.
    const fresh = freshActor(e.x, hp, Math.sign(g.p.x - e.x) || e.face);
    for (const key of Object.keys(e)) delete e[key];
    Object.assign(e, fresh, {skeleton:this, kind:'skeleton-warrior', metalArmor:true, meleeBody:k.meleeBody});
    this.blocks.length = this.history.length = 0;
    this.flank = 0;
    this.lastSwing = -Infinity;
    this.hold = this.lastAttack = false;
    this.guardSince = this.lastScatter = null;
    this.openUntil = this.stumbleUntil = this.recoverUntil = this.distance = 0;
    this.resetStride();
    this.release();
  }
  tickRemains() {
    const k = SKELETON_WARRIOR;
    if (!this.controlled && this.raiseAt !== null) this.retire();
    if (this.state === 'reassemble') {
      if (this.age >= k.cast) this.revive();
      return;
    }
    if (this.age >= k.collapse) {
      if (this.state === 'crumble') this.set('pile');
      else if (this.state === 'scatter') this.set('spread');
    }
    if (this.canRaise && !this.caster.owner && this.g.frame >= this.raiseAt) this.caster.begin(this);
  }
  resetStride() {
    const k = SKELETON_WARRIOR;
    this.stepsLeft = k.walkMin + Math.floor(this.random() * (k.walkMax - k.walkMin + 1));
  }
  expire() {
    while (this.blocks.length && this.g.frame - this.blocks[0] >= SKELETON_WARRIOR.window)
      this.blocks.shift();
  }
  lift() {
    this.guardSince = null;
    this.hold = false;
    this.e.down = this.e.vy = 0;
    this.openUntil = this.stumbleUntil = this.recoverUntil = 0;
    this.set('lift');
  }
  release() {
    const {e,g} = this;
    e.y = e.floorY = this.ground(e.x);
    e.vy = 0;
    if (!e.hp) return;
    this.nextDecision = g.frame + SKELETON_WARRIOR.resume;
    this.set('idle');
  }
  knockdown(launch = 0, slam = false) {
    const {g,e} = this, k = SKELETON_WARRIOR;
    this.guardSince = null;
    this.hold = false;
    this.blocks.length = 0;
    e.floorY = this.ground(e.x);
    e.y = Math.max(e.y, e.floorY);
    e.vy = Math.max(launch, 0);
    e.fallAt = g.frame;
    e.down = g.frame + (slam ? k.impact : k.fall) + k.down + k.rise;
    this.set(slam ? 'slam' : 'fall');
  }
  updateFall() {
    const {g,e} = this, k = SKELETON_WARRIOR;
    if (e.vy || e.y > e.floorY) {
      e.vy -= GRAVITY * DT;
      e.y = Math.max(e.floorY, e.y + e.vy * DT);
      if (e.y === e.floorY) e.vy = 0;
      // A long launch still gets the full grounded pause and stand-up.
      e.down = Math.max(e.down, g.frame + k.down + k.rise);
    }
    const remaining = e.down - g.frame;
    if (remaining <= 0) {
      e.down = 0;
      this.release();
    } else if (remaining <= k.rise) {
      if (this.state !== 'rise') this.set('rise');
    } else if (remaining <= k.down + k.rise && e.y <= e.floorY && this.state !== 'down') {
      this.set('down');
    }
  }
  get yielding() {
    const owner = this.caster?.owner;
    return !!owner && this.controlled && (owner.raiseDeadline <= this.g.frame + 60 ||
      !!this.caster.target || this.g.frame < this.caster.reelUntil);
  }
  get canCover() {
    if (this.yielding) return false;
    return this.e.hp > 0 && !this.exposed && !this.flank && !(this.e.frozenUntil > this.g.frame) &&
      ['idle','walk','block'].includes(this.state);
  }
  alreadyBlocked(source,part) {
    return source && this.blockedMoves.get(source)?.has(part);
  }
  hurt(raw, element, dir, source, knock = false, launch = 0, part = 0) {
    const {e, g} = this, f = g.frame, k = SKELETON_WARRIOR;
    if (raw <= 0) return false;
    if (!e.hp) return Boolean((knock || skeletonHeavy(source)) && this.scatter(source));
    const front = dir ? dir === -e.face : ((source?.x ?? g.p.x) - e.x) * e.face >= 0;
    if (front && this.alreadyBlocked(source, part) && (!element || element === 'normal' || element === 'physical')) return false;
    if (front && (!element || element === 'normal' || element === 'physical') && !this.exposed) {
      this.expire();
      this.blocks.push(f);
      if (source && typeof source === 'object') {
        if (!this.blockedMoves.has(source)) this.blockedMoves.set(source,new Set());
        this.blockedMoves.get(source).add(part);
      }
      g.sound?.('statueClang');
      if (this.blocks.length >= k.limit) {
        this.blocks.length = 0;
        this.openUntil = f + k.overload;
        this.set('buckle');
      } else this.set('block');
      return false;
    }
    const amount = raw * (k.damage[element] ?? 1);
    if (element === 'fire') {
      this.resistAt = f;
      this.onEvent('RESIST');
    }
    if (element === 'earth') this.earthAt = f;
    if (['storm','wind','lightning'].includes(element)) this.stormAt = f;
    if (!g.options?.trollHP) e.hp = Math.max(0, Math.round((e.hp - amount) * 100) / 100);
    e.hurtAt = f;
    e.flash = f + 6;
    if (!e.hp) {
      this.die(source?.magneticSlam);
    } else if (!e.manipulated && !e.magneticCarry) {
      if (knock || source?.heavy || source?.thrown || source?.id === 'charge') {
        this.knockdown(launch, source?.magneticSlam);
      } else if (e.down <= f) this.set('hurt');
    }
    return true;
  }
  get gap() { return (this.g.p.x - this.e.x) * this.e.face; }
  safe() {
    const {p, frame, ruins} = this.g;
    return p.hp <= 0 || frame < (ruins?.protected ?? 0) ||
      (p.down > 0 && frame < p.down + SKELETON_WARRIOR.grace);
  }
  begin(id) {
    const k = SKELETON_WARRIOR;
    if ((this.g.necroMotion?.beasts?.filter(b=>b.hp&&b.attacking).length||0) + this.g.skeletonWarriors.filter(w => w !== this && w.e.hp && k.attacks[w.state]).length >= k.slots)
      return false;
    this.lastSwing = this.g.frame;
    this.set(id);
    this.struck = false;
    this.lastAttack = true;
    this.history.push(id);
    if (this.history.length > 2) this.history.shift();
    this.guardSince = null;
    this.nextDecision = this.start + SKELETON_WARRIOR.decision;
    return true;
  }
  decide(guard) {
    const k = SKELETON_WARRIOR, gap = this.gap;
    this.nextDecision = this.g.frame + k.decision;
    const skip = this.lastAttack && !guard;
    this.lastAttack = false;
    this.hold = false;
    if (skip || !this.priority || !this.hasAttackLane()) return;
    let id;
    if (this.support) {
      if (gap <= k.attacks.stab.reach && skeletonOpening(this.g)) id = 'stab';
    } else if (this.guardSince != null && this.g.frame - this.guardSince > k.guardHold) id = 'shove';
    else if (gap <= k.attacks.stab.reach) {
      const roll = this.random();
      id = roll < .45 ? 'stab' : roll < .75 ? 'slash' : null;
      if (!id && this.pressure) id = 'stab';
      this.hold = !id;
    } else if (gap <= 260 && this.random() < .35) id = 'lunge';
    if (id && !(this.history.length === 2 && this.history.every(last => last === id))) {
      return this.begin(id);
    }
  }
  hasAttackLane() {
    // An ally in the path can stop a lunge short, wasting a shared attack slot.
    return this.gap <= SKELETON_WARRIOR.attacks.stab.reach ||
      this.gap - this.forwardRoom() <= SKELETON_WARRIOR.attacks.lunge.reach;
  }
  forwardRoom() {
    let room = Math.max(0, this.gap - SKELETON_WARRIOR.body);
    for (const w of this.g.skeletonWarriors) {
      if (w === this || !w.e.hp || w.flank || w.e.down > this.g.frame || Math.abs(w.e.y-this.e.y) > 35) continue;
      const ahead = (w.e.x - this.e.x) * this.e.face;
      if (ahead > 0 && ahead < this.gap) room = Math.min(room, Math.max(0, ahead - SKELETON_WARRIOR.wallGap));
    }
    return room;
  }
  attack(spec) {
    const {g, e} = this, k = SKELETON_WARRIOR;
    if (!this.struck && this.safe()) {
      this.set('idle');
      this.nextDecision = g.frame + k.decision;
      return;
    }
    // The feet travel in world space. Stop short of Reina and never turn mid-thrust.
    if (spec.step && this.age > spec.tell - 5 && this.age <= spec.tell) {
      const step = Math.min(spec.step / 5, this.forwardRoom());
      e.x += step * e.face;
      e.y = e.floorY = this.ground(e.x);
    }
    if (this.age < spec.tell) return;
    if (!this.struck) {
      this.struck = true;
      this.recoverUntil = g.frame + spec.opening;
      this.nextDecision = this.recoverUntil + k.resume;
      if (this.gap >= 0 && this.gap <= spec.reach && Math.abs(g.p.y - e.y) <= spec.height) {
        g.applyDamage('hero', g.p.max * spec.rate, spec.force, e.face, spec.name,
          0, 'normal', 0, {owner: e, breakGuard: this.state === 'shove'});
      }
    }
    if (g.frame >= this.recoverUntil) this.set('idle');
  }
  tick() {
    const {e, g} = this, k = SKELETON_WARRIOR;
    if (!e.hp) return this.tickRemains();
    if (e.manipulated || e.magneticCarry) {
      if (this.state !== 'lift') this.lift();
      return;
    }
    if (this.state === 'lift') this.release();
    if (e.down || ['fall','slam','rise','down'].includes(this.state)) return this.updateFall();
    this.expire();
    if (this.yielding && !this.exposed) {
      // Leave an approach lane on both sides of the caster.
      const boss = this.caster.owner.e;
      const side = Math.sign(e.x - boss.x) || e.face;
      // Keep the side chosen on approach even if the gliding boss passes us.
      const retreat = this.retreatSide ??= side;
      const x = clamp(e.x + retreat * 3, W + 50, 2 * W - 50);
      this.flank = Math.abs(e.x - g.p.x) < 130 ? retreat : 0;
      this.nextDecision = g.frame + 20;
      const inWay = Math.abs(e.x - boss.x) < 270 || Math.abs(e.x - g.p.x) < 120 ||
        g.skeletonWarriors.some(w => w.canRaise && Math.abs(w.e.x - e.x) < 115);
      if (inWay && x !== e.x) {
        if (this.state !== 'walk') this.set('walk');
        e.face = retreat;
        this.distance += Math.abs(x - e.x);
        e.x = x;
      } else if (this.state !== 'idle') this.set('idle');
      return;
    }
    if (this.retreatSide) {
      this.retreatSide = null;
      this.flank = 0;
    }
    planSkeletonGroup(g);
    const safe = this.safe(), guard = !safe && guarding(g);
    if (guard && this.gap >= 0 && this.gap <= k.attacks.shove.reach) this.guardSince ??= g.frame;
    else this.guardSince = null;
    if (k.attacks[this.state]) return this.attack(k.attacks[this.state]);
    if ((this.state === 'block' || this.state === 'hurt') && this.age < k[this.state]) return;
    if (this.exposed) {
      if (this.state === 'buckle' && this.age < k.buckle) return;
      const state = g.frame < this.stumbleUntil ? 'stumble' : 'reel';
      if (this.state !== state) this.set(state);
      return;
    }
    if (this.state === 'turn') {
      if (this.age < k.turn) return;
      e.face = Math.sign(g.p.x - e.x) || e.face;
    }
    const gap = (g.p.x - e.x) * e.face;
    if (this.flank && gap <= -k.body) this.flank = 0;
    if (!this.flank && gap < 0) return this.set('turn');
    if (safe || this.flank || this.wall || this.pressure) this.hold = false;
    if (!safe && !this.flank && !this.wall && !this.waitForWall && g.options.ai !== 'idle' && g.frame >= this.nextDecision && this.decide(guard)) return;
    const room = this.flank ? gap + k.body : this.forwardRoom();
    if (room <= 0 || this.hold || (this.waitForWall && !safe)) {
      if (this.state !== 'idle') this.set('idle');
      return;
    }
    if (!this.stepsLeft) {
      this.resetStride();
      this.stumbleUntil = g.frame + k.stumble;
      return this.set('stumble');
    }
    if (this.state !== 'walk') this.set('walk');
    // Two weight transfers per stride. Count only frames spent advancing.
    const clock = this.wall ? g.frame : this.age;
    const step = Math.min(room, k.speed * DT * (1 + .47 * Math.sin(clock * Math.PI / 20)));
    e.x += e.face * step;
    e.speed = e.face * step * HZ;
    e.y = e.floorY = this.ground(e.x);
    this.distance += step;
    this.stepsLeft--;
  }
  pose() {
    const k = SKELETON_WARRIOR;
    let state = this.state;
    if (!this.e.hp) {
      if (state === 'crumble' && this.collapseFrom != null) {
        return ['reassemble', Math.max(0, this.collapseFrom * (1 - this.age / k.collapse))];
      }
      if (state === 'pile' || state === 'spread') return [state, this.age / 6 % 12];
      if (state === 'reassemble') return [state, Math.min(11, this.age * 12 / k.cast)];
      if (state === 'dust') return [state, Math.min(11, this.age * 12 / k.dust)];
      state = state === 'scatter' ? 'scatter' : 'crumble';
    }
    else if (this.e.manipulated || this.e.magneticCarry) {
      const lock = this.g.manipulation;
      if (lock?.candidate.object === this.e && lock.slam) {
        const elapsed = this.g.frame - lock.slam.start - MAGNETIC_BODY.rise - MAGNETIC_BODY.hang;
        if (elapsed >= 0) return ['slam', Math.min(7, elapsed * 8 / MAGNETIC_BODY.drop)];
      }
      return ['lift', this.age / 2 % 12];
    } else if (this.e.down > this.g.frame) {
      const left = this.e.down - this.g.frame;
      if (left <= k.rise) return ['rise', (k.rise - left) * 12 / k.rise];
      if (this.e.y <= this.e.floorY && (left <= k.down + k.rise || this.g.frame - this.e.fallAt >= k.fall)) {
        return ['down', this.age * 12 / k.down % 12];
      }
      if (state === 'slam') return ['slam', Math.min(11, 8 + this.age)];
      return ['fall', Math.min(11, this.g.frame - (this.e.fallAt ?? this.start))];
    } else if (this.e.flash > this.g.frame && state === 'idle') state = 'hurt';
    const attack = k.attacks[state];
    if (attack) {
      if (this.age < attack.tell) return [state, this.age * 5 / (attack.tell - 1)];
      const elapsed = this.age - attack.tell;
      return [state, elapsed < 3 ? 6 + elapsed / 2 :
        Math.min(11, 8 + (elapsed - 3) * 4 / (attack.opening - 3))];
    }
    if (state === 'walk') return [state, (this.wall ? this.g.frame * k.speed * DT : this.distance) * 12 / 98 % 12];
    if (state === 'idle' || state === 'reel') return [state, this.age / (state === 'idle' ? 5 : 2) % 12];
    const age = state === 'stumble' ? k.stumble + this.g.frame - this.stumbleUntil : this.age;
    return [state, Math.min(11, age * 12 / (k[state] ?? 30))];
  }
}

const skeletonArt = {images: new Map()};
async function loadSkeletonWarrior() {
  const root = 'assets/skeleton-warrior/';
  return skeletonArt.ready ??= (async () => {
    const response = await fetch(root + 'manifest.json');
    if (!response.ok) throw Error('Missing Skeleton Warrior manifest');
    const m = await response.json();
    for (const [name, move] of Object.entries(m.moves)) {
      const files = [[name, move.file]];
      if (move.fx) files.push([move.fx, move.fx]);
      for (const file of move.cracks ?? []) files.push([file, file]);
      await Promise.all(files.map(async ([key, file]) => {
        const img = new Image();
        img.src = root + file;
        await img.decode();
        skeletonArt.images.set(key, img);
      }));
    }
    skeletonArt.manifest = m;
  })().catch(error => { skeletonArt.ready = null; throw error; });
}

function paintSkeletonWarrior(c, warrior, offset, emergence = null) {
  const {e, g} = warrior, f = g.frame, m = skeletonArt.manifest;
  if (!m || !warrior.visible) return;
  const [name, time] = emergence ?? warrior.pose(), d = m.moves[name], [w, h] = d.cell ?? m.cell;
  const x = e.x - offset, y = FLOOR - e.y, scale = SKELETON_WARRIOR.height / m.idleHeight;
  c.save();
  if (warrior.flank) {
    c.globalAlpha *= .83;
    c.translate(0,-12);
  }
  c.translate(x + (f - warrior.stormAt < 14 ? (f % 2 ? 3 : -3) : 0), y);
  const facing = name === 'turn' && time >= 6 ? -e.face : e.face;
  c.scale(scale * facing, scale);
  if (f >= warrior.fadeAt) c.globalAlpha *= 1 - (f - warrior.fadeAt) / SKELETON_WARRIOR.fade;
  const layers = [name];
  const life = warrior.life + (!emergence && name === 'reassemble' ? 1 : 0);
  if (d.cracks) layers.push(...d.cracks.slice(0, life - 1));
  if (warrior.glow && d.fx) layers.push(d.fx);
  const draw = i => {
    for (const key of layers) c.drawImage(skeletonArt.images.get(key), i % d.cols * w,
    Math.floor(i / d.cols) * h, w, h, -(d.centerX ?? m.centerX), -(d.baseline ?? m.baseline), w, h);
  };
  const i = Math.floor(time);
  draw(i);
  if (time - i > .75 && (d.loop || i < d.frames - 1)) {
    c.globalAlpha *= (time - i - .75) * 4;
    draw((i + 1) % d.frames);
  }
  c.restore();
  const age = f - warrior.earthAt;
  if (age < 20) {
    c.save();
    c.globalAlpha *= 1 - age / 20;
    for (let j = 0; j < 12; j++) {
      c.fillStyle = j % 2 ? '#ffc984' : '#a04d23';
      c.fillRect(x + Math.sin(j * 4) * (18 + age * 3), y - 90 - j * 3 + age * (age * .28 - j % 5), 4, 3);
    }
    c.restore();
  }
  if (f - warrior.resistAt < 26)
    text(c, 'RESIST', x, y - 190 - (f - warrior.resistAt), 18, '#ffe3a0', 'center', true);
}
