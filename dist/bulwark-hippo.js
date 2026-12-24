// World coordinates, positive y up. One tick per 60 Hz combat frame.
// The encounter supplies its bounds, ground height and the rider's status.
const BULWARK_HIPPO = Object.freeze({
  hp: 320, body: 136, meleeBody: 90, scale: .8, walk: 1.6,
  decision: 45, rest: 30, grace: 30, far: 300,
  charge: { tell: 30, speed: 8, past: 250, damage: .14, fling: 450, skid: 50 },
  hornBuck: { tell: 10, reach: 140, damage: .10, push: 80, height: 180, opening: 35 },
  airBuck: { reach: 160, damage: .08, opening: 40 },
  slump: 24, sleep: 1200, stir: 60, rise: 30, fade: 30
});

class BulwarkHippo {
  constructor(g, x, { left, right, ground = () => 0, random = Math.random,
    onEvent = () => {}, hp = BULWARK_HIPPO.hp }) {
    this.g = g;
    this.left = left;
    this.right = right;
    this.ground = ground;
    this.random = random;
    this.onEvent = onEvent;
    this.e = { ...freshActor(x, hp, Math.sign(g.p.x - x) || 1),
      kind: 'bulwark-hippo', hippo: this, meleeBody: BULWARK_HIPPO.meleeBody };
    this.place(x);
    this.woke = false;
    this.last = null;
    this.repeats = 0;
    this.set('idle');
  }
  get age() { return this.g.frame - this.start; }
  get dx() { return this.g.p.x - this.e.x; }
  get forward() { return this.dx * this.e.face; }
  get height() { return this.g.p.y - this.e.y; }
  get done() { return this.state === 'fade' && this.age >= BULWARK_HIPPO.fade; }
  place(x) {
    this.e.x = Math.max(this.left, Math.min(this.right, x));
    this.e.floorY = this.e.y = this.ground(this.e.x);
  }
  set(state) {
    this.state = state;
    this.start = this.g.frame;
  }
  approach(distance) {
    const k = BULWARK_HIPPO;
    this.e.face = Math.sign(this.dx) || this.e.face;
    const delta = Math.abs(this.dx) - distance;
    this.place(this.e.x + this.e.face * Math.max(-k.walk, Math.min(k.walk, delta)));
  }
  decide() {
    const k = BULWARK_HIPPO, d = Math.abs(this.dx);
    this.e.face = Math.sign(this.dx) || this.e.face;
    const near = d <= k.hornBuck.reach;
    const move = near ? 'hornBuck' : d >= k.far && Math.abs(this.height) <= 12 ? 'charge' : null;
    if (move && !(move === this.last && this.repeats >= 2) && this.random() < (near ? .6 : .5)) {
      this.repeats = this.last === move ? this.repeats + 1 : 1;
      this.last = move;
      this.set(near ? 'hornBuck' : 'paw');
      if (!near) {
        this.target = this.g.p.x + this.e.face * k.charge.past;
        this.source = { owner: this.e, unblockable: true };
        if (typeof warnGuard === 'function') warnGuard(this.g, this.e, this.source);
      }
    } else {
      this.goal = near || (d < k.far && this.random() < .5) ? k.far : k.body;
      this.approach(this.goal);
      this.set('walk');
    }
  }
  // Only confirmed contacts may displace Reina. applyDamage also returns true
  // for some dodges, and the shared guard system already halves blocked hits.
  contact(name, rate, source, launch = 0) {
    const g = this.g, p = g.p;
    const landed = g.applyDamage('hero', p.max * rate, 0, this.e.face, name, launch, 'normal', 0, source);
    if (!landed) return 'miss';
    if (p.guardState?.blockAt === g.frame) return 'blocked';
    return p.hurtAt === g.frame ? 'hit' : 'miss';
  }
  knockDown() {
    const p = this.g.p;
    p.fallAt = this.g.frame;
    p.fallDir = this.e.face;
    p.down = this.g.frame + 49;
    p.move = p.leap = null;
    p.vy = p.recoil = 0;
  }
  displace(distance, frames, height) {
    this.motion = { at: this.g.frame, x: this.g.p.x, dx: this.e.face * distance, frames, height };
  }
  moveHero() {
    const m = this.motion, p = this.g.p;
    if (!m) return;
    const u = Math.min(1, (this.g.frame - m.at) / m.frames);
    p.x = Math.max(this.left, Math.min(this.right, m.x + u * m.dx));
    p.floorY = this.ground(p.x);
    p.y = p.floorY + 4 * m.height * u * (1 - u);
    p.vy = p.recoil = 0;
    if (u === 1) this.motion = null;
  }
  charge() {
    const k = BULWARK_HIPPO, c = k.charge, e = this.e;
    if (this.age % 4 === 0) this.g.fx("dust", e.x - e.face * 76, e.y, {life: 15, dir: -e.face});
    const remaining = Math.max(0, (this.target - e.x) * e.face);
    this.place(e.x + e.face * Math.min(c.speed, remaining));
    if (this.forward >= -c.speed && this.forward <= k.body && Math.abs(this.height) <= 110 &&
        this.contact('Charge', c.damage, this.source) === 'hit') {
      this.knockDown();
      this.displace(c.fling, 30, 120);
      this.set('rest');
    } else if (remaining <= c.speed || e.x === this.left || e.x === this.right) {
      this.set('skid');
    }
  }
  buck() {
    const k = BULWARK_HIPPO.hornBuck;
    const inReach = this.forward >= 0 && this.forward <= k.reach && Math.abs(this.height) <= 95;
    const result = inReach ? this.contact('Horn Buck', k.damage, this.e, Math.sqrt(2 * this.g.jumpGravity() * k.height)) : 'miss';
    if (result === 'blocked') this.displace(k.push, 10, 0);
    this.set(result === 'hit' && this.g.p.vy > 0 ? 'launched' : 'recover');
  }
  follow() {
    const p = this.g.p, air = BULWARK_HIPPO.airBuck;
    if (p.y <= (p.floorY ?? 0) || this.age > 60) return this.set('recover');
    if (p.vy >= 0 || this.height > 160 || this.forward < 0 || this.forward > air.reach) return;
    if (this.contact('Air Buck', air.damage, this.e) === 'hit') this.knockDown();
    this.set('airBuck');
  }
  // Rider code may remount only after the rise. The second knockout is permanent.
  remount() {
    if (this.state !== 'standing') return false;
    this.set('rest');
    return true;
  }
  hurt(raw) {
    if (this.e.hp <= 0 || raw <= 0) return false;
    this.e.hp = Math.max(0, this.e.hp - raw);
    this.e.hurtAt = this.g.frame;
    if (!this.e.hp) this.knockout();
    return true;
  }
  knockout() {
    const k = BULWARK_HIPPO;
    if (!['slump', 'down', 'stir', 'rise'].includes(this.state)) {
      this.sleepAt = this.g.frame;
      this.e.hp = this.e.recoil = this.e.vy = 0;
      this.set('slump');
      this.onEvent('bellow');
      this.onEvent('knockedOut');
    } else if (this.state === 'slump' && this.age >= k.slump) {
      this.set('down');
    } else if (this.state === 'down' && !this.woke && this.g.frame - this.sleepAt >= k.sleep) {
      this.set('stir');
      this.onEvent('snort');
    } else if (this.state === 'stir' && this.age >= k.stir) {
      this.set('rise');
    } else if (this.state === 'rise' && this.age >= k.rise) {
      this.woke = true;
      this.e.hp = this.e.max / 3;
      this.set('standing');
      this.onEvent('readyToMount');
    }
  }
  tick({ riderAlive = true, protectedUntil = this.g.ruins?.protected ?? 0 } = {}) {
    const k = BULWARK_HIPPO, { p, frame } = this.g;
    if (protectedUntil > frame) this.motion = null;
    this.moveHero();
    if (this.state === 'fade') return;
    if (!riderAlive) {
      this.e.hp = 0;
      return this.set('fade');
    }
    if (this.e.hp <= 0) return this.knockout();
    if (this.state === 'standing') return;
    if (protectedUntil > frame) {
      if (this.state !== 'walk') this.set('walk');
      this.goal = k.far;
      return this.approach(this.goal);
    }
    const safe = p.hp <= 0 || (p.down > 0 && frame < p.down + k.grace);
    if (safe && !['skid', 'airBuck', 'recover', 'rest'].includes(this.state)) {
      if (this.state !== 'walk') this.set('walk');
      this.goal = k.far;
      return this.approach(this.goal);
    }
    switch (this.state) {
      case 'idle': return this.decide();
      case 'walk':
        if (this.age >= k.decision) return this.decide();
        return this.approach(this.goal);
      case 'paw':
        if (this.age === 12 || this.age === 24) {
          this.onEvent('snort');
          this.g.fx('dust', this.e.x + this.e.face * 58, this.e.y, { life: 12 });
        }
        if (this.age < k.charge.tell) return;
        this.set('charge');
        return this.charge();
      case 'charge': return this.charge();
      case 'hornBuck': if (this.age >= k.hornBuck.tell) this.buck(); return;
      case 'launched': return this.follow();
      case 'skid':
        if (this.age >= k.charge.skid) {
          this.e.face = Math.sign(this.dx) || this.e.face;
          this.set('rest');
        }
        return;
      case 'recover': if (this.age >= k.hornBuck.opening) this.set('rest'); return;
      case 'airBuck': if (this.age >= k.airBuck.opening) this.set('rest'); return;
      case 'rest': if (this.age >= k.rest && !safe) this.decide(); return;
    }
  }
}

const bulwarkArt = { images: new Map() };
async function loadBulwarkHippo() {
  const root = 'assets/bulwark-hippo/';
  if (!bulwarkArt.ready) {
    bulwarkArt.ready = (async () => {
      const response = await fetch(root + 'manifest.json');
      if (!response.ok) throw new Error('Bulwark Hippo manifest unavailable');
      const manifest = await response.json();
      await Promise.all(Object.entries(manifest.moves).map(async ([name, move]) => {
        const image = new Image();
        image.src = root + move.file;
        await image.decode();
        bulwarkArt.images.set(name, image);
      }));
      bulwarkArt.manifest = manifest;
    })().catch(error => { bulwarkArt.ready = null; throw error; });
  }
  return bulwarkArt.ready;
}

function bulwarkPose(h) {
  const k = BULWARK_HIPPO, t = h.age, sinceHit = h.g.frame - h.e.hurtAt;
  if (sinceHit < 12 && ['idle', 'walk', 'rest'].includes(h.state)) return ['hit', sinceHit];
  switch (h.state) {
    case 'fade': return ['down', t / 5];
    case 'paw': return ['paw', 12 * t / k.charge.tell];
    case 'charge': return ['charge', t];
    case 'skid': return ['skid', 12 * t / k.charge.skid];
    case 'hornBuck': return ['hornBuck', 5 * t / k.hornBuck.tell];
    case 'launched':
      if (h.g.p.vy <= 0 && h.height > 160 && h.forward >= 0 && h.forward <= k.airBuck.reach)
        return ['airBuck', Math.min(4, (180 - h.height) / 4)];
      return ['hornBuck', Math.min(11, 6 + t / 3)];
    case 'recover': return ['hornBuck', Math.min(11, 6 + t / 3)];
    case 'airBuck': return ['airBuck', Math.min(11, 6 + t / 3)];
    case 'slump': case 'stir': case 'rise': return [h.state, 12 * t / k[h.state]];
    case 'down': case 'standing': return [h.state, t / 5];
    case 'walk': return ['walk', t / 4];
    default: return ['idle', t / 5];
  }
}

function paintBulwarkHippo(c, h, offset = 0) {
  const m = bulwarkArt.manifest;
  if (!m || h.done) return;
  const [name, index] = bulwarkPose(h), d = m.moves[name], [w, height] = m.cell;
  const frame = Math.max(0, index);
  const i = d.loop ? Math.floor(frame) % d.frames : Math.min(d.frames - 1, Math.floor(frame));
  const blend = Math.max(0, (frame % 1 - .75) * 4);
  const scale = BULWARK_HIPPO.scale;
  c.save();
  c.translate(h.e.x - offset, FLOOR - h.e.y);
  if (h.state === 'fade') c.globalAlpha *= 1 - h.age / BULWARK_HIPPO.fade;
  c.scale(scale * h.e.face, scale);
  const draw = j => c.drawImage(bulwarkArt.images.get(name), j % d.cols * w,
    Math.floor(j / d.cols) * height, w, height, -m.centerX, -m.baseline, w, height);
  draw(i);
  if (blend && (d.loop || i + 1 < d.frames)) {
    c.globalAlpha *= blend;
    draw((i + 1) % d.frames);
  }
  c.restore();
}
