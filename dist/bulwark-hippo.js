// World coordinates, positive y up. One tick per 60 Hz combat frame.
// The encounter supplies its bounds, ground height and the rider's status.
const BULWARK_HIPPO = Object.freeze({
  hp: 210, body: 202, meleeBody: 156, scale: .8, walk: 1.6,
  decision: 20, rest: 12, turn: 6, grace: 30, far: 300,
  charge: { tell: 30, speed: 8, past: 250, damage: .14, fling: 450, skid: 50 },
  hornBuck: { tell: 10, reach: 218, damage: .10, push: 80, height: 180, opening: 35 },
  airBuck: { reach: 238, damage: .08, opening: 40 },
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
  // Resolve standing contact after movement. Dodges and airborne crossings
  // can pass through. At an arena wall the mount yields the remaining space.
  separateHero(left, right) {
    const p = this.g.p, body = BULWARK_HIPPO.body;
    if (!this.e.hp || this.state === 'charge' || p.move?.id === 'dodge' || this.height >= 90) return;
    const side = Math.sign(this.dx) || this.e.face;
    if (Math.abs(this.dx) >= body) return;
    p.x = Math.max(left, Math.min(right, this.e.x + side * body));
    if (Math.abs(this.dx) < body) this.place(p.x - side * body);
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
    // After two bucks, use a short run-up rather than retreating forever
    // when Reina follows us into a corner.
    const rush = this.last === 'hornBuck' && this.repeats >= 2;
    const near = !rush && d <= k.hornBuck.reach;
    const move = near ? 'hornBuck' : (rush || d >= k.far) && Math.abs(this.height) <= 12 ? 'charge' : null;
    if (move && !(move === this.last && this.repeats >= 2) && this.random() < (near ? .9 : .8)) {
      this.repeats = this.last === move ? this.repeats + 1 : 1;
      this.last = move;
      this.set(near ? 'hornBuck' : 'paw');
      if (!near) {
        this.target = this.g.p.x + this.e.face * k.charge.past;
        this.source = { owner: this.e, unblockable: true };
        if (typeof warnGuard === 'function') warnGuard(this.g, this.e, this.source);
      }
    } else {
      this.goal = near || rush ? k.far : k.body;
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
  attachRider(warrior = freshActor(this.e.x, BATTLE_ELF_WARRIOR.hp, this.e.face)) {
    this.rider = new BulwarkRider(this, warrior);
    return this.rider;
  }
  // The encounter identifies which hurtbox was struck during the climb.
  hurt(raw, element = 'normal', source = {}) {
    source ??= {};
    if (raw <= 0) return false;
    if (this.rider?.intercept(source)) return true;
    if (this.rider && source.target === this.rider.e) {
      if (!this.rider.vulnerable) return false;
      const e = this.rider.e;
      if (e.battleElf) return e.battleElf.hurt(raw, source.dir, source);
      e.hp = Math.max(0, e.hp - raw);
      e.hurtAt = this.g.frame;
      if (!e.hp) { this.e.hp = 0; this.set('fade'); }
      return true;
    }
    if (this.e.hp <= 0) return false;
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
      this.rider?.dismount();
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
    const alive = riderAlive && (!this.rider || this.rider.e.hp > 0);
    this.tickMount(alive, protectedUntil);
    if (alive) this.rider?.tick(protectedUntil);
  }
  tickMount(riderAlive, protectedUntil) {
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
    // Face the new side during the opening, without shortening vulnerability.
    if (['skid','recover','rest','airBuck'].includes(this.state) && this.forward < 0) {
      this.behindSince ??= frame;
      if (frame - this.behindSince >= k.turn) this.e.face *= -1;
    } else this.behindSince = null;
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

// Optional until a faction encounter supplies a warrior. The mount and rider
// advance on the same clock but do not borrow each other's action timers.
const BULWARK_RIDER = Object.freeze({
  block: 12, offBalance: 30, tell: 12, active: 3, recovery: 12,
  cooldown: 120, damage: .07, force: 350, reach: 216, minY: 110, maxY: 320,
  jump: 36, landing: 150, arc: 165, run: 5, climb: 40
});

class BulwarkRider {
  constructor(h, warrior) {
    this.h = h;
    this.e = warrior;
    this.nextSwipe = 0;
    this.sparkAt = -Infinity;
    this.set('mounted');
    this.seat();
  }
  get age() { return this.h.g.frame - this.start; }
  get seated() { return ['mounted', 'shieldBlock', 'antiAir', 'offBalance'].includes(this.state); }
  get vulnerable() { return ['foot', 'return', 'remount'].includes(this.state) && this.e.hp > 0; }
  set(state) {
    this.state = state;
    this.start = this.h.g.frame;
  }
  place(x, y, face) {
    const e = this.e;
    e.x = x;
    e.y = y;
    e.floorY = this.h.ground(x);
    e.face = face;
  }
  seat() {
    const { x, y, face } = this.h.e;
    this.place(x, y + 57 * BULWARK_HIPPO.scale, face);
  }
  // A projectile uses its impact height, not the shooter's height.
  intercept(source) {
    const h = this.h, g = h.g, p = g.p;
    const high = source.target === this.e || (source.target !== h.e && (source.projectile
      ? source.y - h.e.y >= BULWARK_RIDER.minY
      : source.aerial ?? (p.y > (p.floorY ?? 0) + 1)));
    if (!this.seated || !high || this.e.hp <= 0) return false;
    const front = source.projectile && source.dir ? source.dir === -h.e.face :
      ((source.x ?? p.x) - h.e.x) * h.e.face >= 0;
    if (front) {
      this.sparkAt = g.frame;
      h.onEvent('shieldSpark');
      if (this.state !== 'offBalance') this.set('shieldBlock');
    } else if (!source.projectile) {
      this.set('offBalance');
    } else return false;
    return true;
  }
  dismount() {
    if (!this.seated) return;
    const h = this.h, k = BULWARK_RIDER;
    this.sparkAt = -Infinity;
    this.fromX = h.e.x;
    this.fromY = this.e.y;
    let dir = Math.sign(h.dx) || h.e.face;
    const fits = x => x >= h.left && x <= h.right;
    if (!fits(this.fromX + dir * k.landing)) dir *= -1;
    this.toX = Math.min(h.right, Math.max(h.left, this.fromX + dir * k.landing));
    this.toY = h.ground(this.toX);
    this.set('dismount');
  }
  jump() {
    const k = BULWARK_RIDER, t = Math.min(1, this.age / k.jump);
    const x = this.fromX + (this.toX - this.fromX) * t;
    this.place(x, (1 - t) * this.fromY + t * this.toY + k.arc * 4 * t * (1 - t),
      Math.sign(this.h.g.p.x - x) || this.e.face);
    if (t === 1) {
      this.land();
      this.h.onEvent('landed');
    }
  }
  land() {
    const h = this.h, e = this.e;
    this.set('foot');
    e.landedAt = h.g.frame;
    new BattleElfWarrior(h.g, e, {
      random: h.random,
      move: dx => {
        const x = Math.max(h.left, Math.min(h.right, e.x + dx));
        this.place(x, h.ground(x), e.face);
      },
      onDefeat: () => { h.e.hp = 0; h.set('fade'); }
    });
  }
  returnToMount() {
    const h = this.h, e = this.e, k = BULWARK_RIDER;
    if (h.state !== 'standing') {
      // The mount can be knocked out again during the climb.
      this.place(e.x, h.ground(e.x), Math.sign(h.g.p.x - e.x) || e.face);
      this.land();
      return;
    }
    if (this.state === 'foot') {
      delete e.battleElf;
      this.set('return');
    }
    if (this.state === 'return') {
      const dx = h.e.x - e.x, dir = Math.sign(dx) || e.face;
      if (Math.abs(dx) > 60) {
        const x = e.x + dir * Math.min(k.run, Math.abs(dx) - 60);
        this.place(x, h.ground(x), dir);
        return;
      }
      this.fromX = e.x;
      this.fromY = e.y;
      this.set('remount');
    }
    const t = Math.min(1, this.age / k.climb), u = t * t * (3 - 2 * t);
    this.place(this.fromX + u * (h.e.x - this.fromX),
      this.fromY + u * (h.e.y + 57 * BULWARK_HIPPO.scale - this.fromY) + 25 * Math.sin(Math.PI * t),
      h.e.face);
    if (t === 1 && h.remount()) {
      this.set('mounted');
      this.seat();
      h.onEvent('remounted');
    }
  }
  tick(protectedUntil) {
    const h = this.h, g = h.g, p = g.p, k = BULWARK_RIDER;
    if (this.e.hp <= 0) return;
    if (!h.e.hp) this.dismount();
    if (this.state === 'dismount') return this.jump();
    if (!this.seated) {
      if (this.state !== 'foot' || h.state === 'standing') this.returnToMount();
      else this.e.battleElf.tick(protectedUntil);
      return;
    }
    this.seat();
    if (this.state === 'offBalance' || this.state === 'shieldBlock') {
      if (this.age < (this.state === 'offBalance' ? k.offBalance : k.block)) return;
      this.set('mounted');
    }
    if (protectedUntil > g.frame || p.hp <= 0 || (p.down > 0 && g.frame < p.down + BULWARK_HIPPO.grace)) {
      if (this.state === 'antiAir') this.set('mounted');
      return;
    }
    const inReach = Math.abs(h.dx) <= k.reach && h.height >= k.minY && h.height <= k.maxY;
    if (this.state === 'antiAir') {
      if (this.age >= k.tell && this.age < k.tell + k.active && inReach && !this.spent) {
        this.spent = true;
        g.applyDamage('hero', p.max * k.damage, k.force, Math.sign(h.dx) || h.e.face,
          'Anti-air Swipe', 0, 'normal', 0, this.e);
      }
      if (this.age >= k.tell + k.active + k.recovery) this.set('mounted');
    } else if (inReach && g.frame >= this.nextSwipe && p.y > (p.floorY ?? 0)) {
      this.spent = false;
      this.nextSwipe = g.frame + k.cooldown;
      this.set('antiAir');
    }
  }
  pose() {
    const k = BULWARK_RIDER, t = this.age;
    switch (this.state) {
      case 'shieldBlock': return ['shieldBlock', t * 12 / k.block];
      case 'offBalance': return ['offBalance', t * 12 / k.offBalance];
      case 'antiAir':
        return ['antiAir', t < k.tell ? t * 5 / k.tell : t < k.tell + k.active ?
          5 + (t - k.tell) : 8 + (t - k.tell - k.active) * 4 / k.recovery];
      case 'dismount': return ['dismount', 12 * t / k.jump];
      case 'remount': return ['remount', 12 * t / k.climb];
      case 'return': return ['walk', t / 2];
      case 'foot': return ['guard', t / 5];
      default: return null;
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
      await loadBattleElfWarrior();
      bulwarkArt.elf = battleElfArt.manifest;
      bulwarkArt.images.set("elf-walk", battleElfArt.images.get("walk"));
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

function drawBulwarkLayer(c, manifest, name, index, x, y, face) {
  const d = manifest.moves[name], [w, height] = d.cell ?? manifest.cell;
  const image = bulwarkArt.images.get(manifest === bulwarkArt.elf ? 'elf-' + name : name);
  const frame = Math.max(0, index);
  const i = d.loop ? Math.floor(frame) % d.frames : Math.min(d.frames - 1, Math.floor(frame));
  const blend = Math.max(0, (frame % 1 - .75) * 4);
  const scale = BULWARK_HIPPO.scale;
  c.save();
  c.translate(x, y);
  c.scale(scale * face, scale);
  const draw = j => c.drawImage(image, j % d.cols * w, Math.floor(j / d.cols) * height,
    w, height, -(d.centerX ?? manifest.centerX), -(d.baseline ?? manifest.baseline), w, height);
  draw(i);
  if (blend && (d.loop || i + 1 < d.frames)) {
    c.globalAlpha *= blend;
    draw((i + 1) % d.frames);
  }
  c.restore();
  return d.saddle?.[i];
}

function paintBulwarkHippo(c, h, offset = 0) {
  const m = bulwarkArt.manifest, r = h.rider;
  if (!m || h.done) return;
  const [name, index] = bulwarkPose(h), pose = r?.pose();
  const reaction = pose && r.seated && h.state !== 'fade';
  const x = h.e.x - offset, y = FLOOR - h.e.y, face = h.e.face, scale = BULWARK_HIPPO.scale;
  c.save();
  if (h.state === 'fade') c.globalAlpha *= 1 - h.age / BULWARK_HIPPO.fade;
  const saddle = drawBulwarkLayer(c, m, reaction ? name + 'Base' : name, index, x, y, face);
  if (reaction) {
    drawBulwarkLayer(c, m, ...pose, x + face * saddle[0] * scale, y + saddle[1] * scale, face);
  } else if (r?.e.battleElf) {
    paintBattleElfWarrior(c, r.e.battleElf, offset);
  } else if (pose && !r.seated) {
    const manifest = ['foot', 'return'].includes(r.state) ? bulwarkArt.elf : m;
    drawBulwarkLayer(c, manifest, ...pose, r.e.x - offset, FLOOR - r.e.y, r.e.face);
  }
  const age = h.g.frame - r?.sparkAt;
  if (r?.seated && age >= 0 && age < 10) {
    c.translate(x + face * 64, y - 164 + ((saddle?.[1] ?? -57) + 57) * scale);
    c.globalAlpha *= 1 - age / 10;
    c.strokeStyle = '#fff4a8';
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4, length = 13 + 2 * age + i % 2 * 8;
      c.moveTo(Math.cos(a) * age, Math.sin(a) * age);
      c.lineTo(Math.cos(a) * length, Math.sin(a) * length);
    }
    c.stroke();
  }
  c.restore();
}
