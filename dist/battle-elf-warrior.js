// Shared ground controller. Mounts handle the dismount before handing off to this controller.
const BATTLE_ELF_WARRIOR = Object.freeze({
  hp: 165,
  decision: 36, turn: 10, fatigue: 60, window: 180, limit: 5, guardHold: 60,
  grace: 30, speed: 1.6, body: 62, near: 120, mid: 220, defeat: 30,
  counter: { name: 'Counter Slash', tell: 6, rate: .08, reach: 150, force: 220, opening: 30 },
  bash: { name: 'Shield Bash', tell: 14, rate: .06, reach: 120, force: 340, opening: 35 },
  swipe: { name: 'Sword Swipe', tell: 16, rate: .09, reach: 200, force: 260, opening: 35 }
});

class BattleElfWarrior {
  constructor(g, e, { random = Math.random, move, onDefeat } = {}) {
    this.g = g;
    this.e = e;
    this.random = random;
    this.move = move;
    this.onDefeat = onDefeat;
    this.blocks = [];
    this.sparkAt = -Infinity;
    this.next = g.frame;
    this.tiredUntil = this.openUntil = 0;
    this.lastAttack = false;
    this.set('guard');
    e.battleElf = this;
    e.weaknesses = [];
    e.resistances = [];
  }
  get age() { return this.g.frame - this.start; }
  get gap() { return (this.g.p.x - this.e.x) * this.e.face; }
  get done() { return this.state === 'defeat' && this.age >= BATTLE_ELF_WARRIOR.defeat; }
  get exposed() { return this.g.frame < Math.max(this.tiredUntil, this.openUntil); }
  set(state) { this.state = state; this.start = this.g.frame; }
  safe(until = this.g.ruins?.protected ?? 0) {
    const { p, frame } = this.g;
    return p.hp <= 0 || frame < until || (p.down > 0 && frame < p.down + BATTLE_ELF_WARRIOR.grace);
  }
  expire() {
    const k = BATTLE_ELF_WARRIOR;
    while (this.blocks.length && this.g.frame - this.blocks[0] >= k.window) this.blocks.shift();
  }
  begin(id) {
    this.set(id);
    this.lastAttack = true;
    this.struck = false;
    this.next = this.start + BATTLE_ELF_WARRIOR.decision;
    this.guardSince = null;
  }
  hurt(raw, dir, source, name = '') {
    const e = this.e, f = this.g.frame, k = BATTLE_ELF_WARRIOR;
    if (!e.hp || raw <= 0) return false;
    const projectile = guardProjectile(source, name);
    const front = dir ? dir === -e.face : ((source?.x ?? this.g.p.x) - e.x) * e.face >= 0;
    if (front && !this.exposed && e.landedAt !== f && !(e.parriedUntil > f)) {
      this.expire();
      this.blocks.push(f);
      this.sparkAt = f;
      if (this.blocks.length >= k.limit) {
        this.blocks.length = 0;
        this.tiredUntil = f + k.fatigue;
        this.set('tired');
      } else if (!projectile && !this.safe(this.protectedUntil)) {
        this.begin('counter');
      } else if (['guard','walk','hit'].includes(this.state)) {
        this.set('block');
      }
      return true;
    }
    e.hp = Math.max(0, e.hp - raw);
    e.hurtAt = f;
    if (!e.hp) {
      this.set('defeat');
      this.onDefeat?.();
    } else if (!this.exposed) {
      this.set('hit');
      this.next = Math.max(this.next, f + 12);
    }
    return true;
  }
  step(amount) {
    if (this.move) this.move(amount);
    else this.e.x += amount;
  }
  attack(spec) {
    const k = BATTLE_ELF_WARRIOR, g = this.g, e = this.e, p = g.p;
    const age = this.age - spec.tell;
    if (age < 0) return;
    if (!this.struck) {
      this.struck = true;
      const close = this.gap >= 0 && this.gap <= spec.reach && Math.abs(p.y - e.y) < 128;
      const source = { owner:e, breakGuard:this.state === 'bash' };
      const contact = close && g.applyDamage('hero', p.max * spec.rate, spec.force, e.face,
        spec.name, 0, 'normal', 0, source);
      const blocked = contact && p.guardState?.blockAt === g.frame;
      const hit = contact && (blocked || p.hurtAt === g.frame);
      const open = this.state === 'swipe' || (this.state === 'bash' && !hit) ||
        (this.state === 'counter' && blocked);
      this.recovery = open ? spec.opening : 12;
      if (open) this.openUntil = g.frame + spec.opening;
      this.next = Math.max(this.next, g.frame + this.recovery);
    }
    if (age >= this.recovery) this.set('guard');
  }
  tick(protectedUntil = this.g.ruins?.protected ?? 0) {
    const k = BATTLE_ELF_WARRIOR, f = this.g.frame, e = this.e;
    if (!e.hp) return;
    this.protectedUntil = protectedUntil;
    this.expire();
    const safe = this.safe(protectedUntil);
    const guardingClose = !safe && this.gap >= 0 && this.gap <= k.near &&
      Math.abs(this.g.p.y - e.y) < 128 && guarding(this.g);
    if (guardingClose) this.guardSince ??= f;
    else this.guardSince = null;
    if (this.state === 'tired' && !this.exposed) this.set('guard');
    // Track the crossing independently of hit stun and shield fatigue.
    // A committed swing keeps its original direction until contact.
    const windingUp = ['counter','swipe','bash'].includes(this.state) && !this.struck;
    if (this.gap < 0) {
      this.behindSince ??= f;
      if (!windingUp && f - this.behindSince >= k.turn) {
        e.face *= -1;
        this.behindSince = null;
        if (this.state === 'turn') this.set('guard');
      }
    } else {
      this.behindSince = null;
      if (this.state === 'turn') this.set('guard');
    }
    if (this.state === 'turn') return;
    if (['hit','block'].includes(this.state)) {
      if (this.age < 12) return;
      this.set('guard');
    }
    if (['counter','swipe','bash'].includes(this.state)) {
      if (!safe || this.struck) return this.attack(k[this.state]);
      this.set('guard');
    }
    if (this.exposed || e.parriedUntil > f) return;
    if (this.gap < 0) return this.set('turn');
    if (safe) {
      if (this.state !== 'walk') this.set('walk');
    } else if (guardingClose && f - this.guardSince > k.guardHold) {
      return this.begin('bash');
    } else if (f >= this.next) {
      this.next = f + k.decision;
      const close = this.gap <= k.near;
      if ((!this.lastAttack || guardingClose) && this.gap <= k.mid &&
          this.random() < (close ? .3 : .4)) return this.begin(close ? 'bash' : 'swipe');
      this.lastAttack = false;
      this.set(close ? 'guard' : 'walk');
    }
    if (this.state === 'walk') {
      if (this.gap > k.near) this.step(e.face * Math.min(k.speed, this.gap - k.near));
      else if (this.gap < k.body) this.step(-e.face * Math.min(k.speed, k.body - this.gap));
      else this.set('guard');
    }
  }
  pose() {
    const k = BATTLE_ELF_WARRIOR, t = this.age, id = this.state;
    if (['counter','bash','swipe'].includes(id)) {
      const a = t - k[id].tell;
      return [id, a < 0 ? 5*t/k[id].tell : a < 3 ? 5+a : 8+4*(a-3)/((this.recovery ?? 12)-3)];
    }
    if (id === 'walk' || id === 'guard') return [id,t/(id === 'walk' ? 4 : 5)];
    const duration = {turn:k.turn, defeat:22, tired:k.fatigue}[id] ?? 12;
    return [id,Math.min(11,t*12/duration)];
  }
}

const battleElfArt = {images:new Map()};
async function loadBattleElfWarrior() {
  if (typeof Image === 'undefined') return;
  const root = 'assets/battle-elf-warrior/';
  battleElfArt.ready ??= (async () => {
    const response = await fetch(root + 'manifest.json');
    if (!response.ok) throw new Error('Battle elf manifest unavailable');
    const m = await response.json();
    await Promise.all(Object.entries(m.moves).map(async ([name,move]) => {
      const im = new Image();
      im.src = root + move.file;
      await im.decode();
      battleElfArt.images.set(name, im);
    }));
    battleElfArt.manifest = m;
  })().catch(err => { battleElfArt.ready = null; throw err; });
  return battleElfArt.ready;
}

function paintBattleElfWarrior(c, elf, offset = 0) {
  const m = battleElfArt.manifest;
  if (!m || elf.done) return;
  const e = elf.e, [name,frame] = elf.pose(), d = m.moves[name], [w,h] = m.cell;
  const i = d.loop ? Math.floor(frame) % d.frames : Math.min(d.frames-1,Math.floor(frame));
  const draw = j => c.drawImage(battleElfArt.images.get(name), j%d.cols*w, Math.floor(j/d.cols)*h,
    w,h,-m.centerX,-m.baseline,w,h);
  c.save();
  c.translate(e.x-offset,FLOOR-e.y);
  c.scale(.8*e.face,.8);
  if (elf.state === 'defeat') c.globalAlpha *= Math.min(1,(BATTLE_ELF_WARRIOR.defeat-elf.age)/10);
  draw(i);
  if (frame%1 > .75 && (d.loop || i+1 < d.frames)) {
    c.globalAlpha *= (frame%1-.75)*4;
    draw((i+1)%d.frames);
  }
  c.restore();
  const age = elf.g.frame - elf.sparkAt;
  if (age >= 0 && age < 10) {
    c.save();
    c.translate(e.x-offset+e.face*62, FLOOR-e.y-117);
    c.globalAlpha *= 1-age/10;
    c.lineWidth = 3;
    c.strokeStyle = '#fff4a8';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = i*Math.PI/4, length = 12 + age*2 + (i%2)*7;
      c.moveTo(Math.cos(angle)*age, Math.sin(angle)*age);
      c.lineTo(Math.cos(angle)*length, Math.sin(angle)*length);
    }
    c.stroke();
    c.restore();
  }
}
