const test = require('node:test');
const assert = require('node:assert/strict');
const {MagnusSea} = require('../dist/magnus-sea.js');
const {makeRiptideShark} = require('../dist/riptide-shark.js');
const {
  makeAbyssalCrown, makeStingJelly, hitAbyssalCrown, startCrownAttack, lightningPath
} = require('../dist/abyssal-crown.js');

// One isolated encounter in a still patch of the bloom. Use the actual swim,
// damage, capture, input and encounter clocks without unrelated patrols.
function encounter(gap = 150, giant = false) {
  const g = {options: {ai: 'live'}, gem: {}, p: {max: 100}, input: {x: 0, y: 0}, log() {}};
  const sea = new MagnusSea(g);
  const crown = makeAbyssalCrown(2280, 2770, giant);
  sea.enter();
  Object.assign(sea, {x: crown.x + gap, y: crown.y, face: -1, transition: null,
    seal: true, lantern: true, patrols: []});
  sea.bloom.crowns = [crown];
  sea.bloom.jellies = [];
  sea.track(true);
  function tick(n = 1) {
    for (let i = 0; i < n; i++) sea.tick();
  }
  return {sea, crown, player: g.p, tick};
}

test('a sting costs 4 HP, flinches for 10 frames and protects against the whole swarm for 40', () => {
  const {sea, player, tick} = encounter(500);
  sea.bloom.jellies = [makeStingJelly(sea.x, sea.y)];
  tick();
  assert.equal(player.hp, 96);
  assert.equal(sea.hurtUntil - sea.frame, 10);
  const other = makeStingJelly(sea.x, sea.y);
  sea.bloom.jellies = [other];
  for (let age = 1; age <= 40; age++) {
    // Stay in contact even as the first sting pushes Reina away.
    other.x = sea.x;
    other.y = sea.y;
    tick();
    assert.equal(player.hp, age < 40 ? 96 : 92, 'sting age ' + age);
    if (age < 40) assert.equal(sea.hurtUntil > sea.frame, age < 10);
  }
});

test('a sword pops a 6 HP jelly, which returns off screen exactly 600 frames later', () => {
  const {sea, tick} = encounter(500);
  const jelly = makeStingJelly(sea.x - 85, sea.y);
  sea.bloom.jellies.push(jelly);
  assert.equal(jelly.hp, 6);
  assert.ok(!sea.enemies.includes(jelly));
  sea.action('attack', true);
  sea.action('attack', false);
  for (let i = 0; i < 30 && jelly.hp; i++) tick();
  assert.equal(jelly.hp, 0);
  tick(599);
  assert.equal(jelly.hp, 0);
  tick();
  assert.equal(jelly.hp, 6);
  assert.ok(jelly.x < sea.cameraX || jelly.x > sea.cameraX + 1120 ||
    jelly.y < sea.cameraY || jelly.y > sea.cameraY + 630);
});

test('disguise breaks at 250 px, with a full 40-frame reveal before combat', () => {
  const {sea, crown, tick} = encounter(251);
  tick(180);
  assert.equal(crown.state, 'drift');
  sea.x = crown.x + 250;
  sea.y = crown.y;
  tick();
  assert.equal(crown.state, 'reveal');
  tick(39);
  assert.equal(crown.state, 'reveal');
  assert.equal(crown.history.length, 0);
  tick();
  assert.equal(crown.state, 'pulse');
});

test('a distant hit breaks disguise and both HP thresholds require nearby living jellyfish', () => {
  for (const giant of [false, true]) {
    for (const cover of ['near', 'distant', 'popped', 'none']) {
      const {sea, crown, tick} = encounter(400, giant);
      const third = giant ? 200 : 60;
      const jelly = makeStingJelly(crown.x - (cover === 'distant' ? 500 : 90), crown.y);
      if (cover === 'popped') Object.assign(jelly, {hp: 0, returnAt: 600});
      if (cover !== 'none') sea.bloom.jellies.push(jelly);
      hitAbyssalCrown(crown, sea, 1);
      assert.equal(crown.state, 'reveal');
      tick(40);
      for (const remaining of [third * 2, third]) {
        hitAbyssalCrown(crown, sea, crown.hp - remaining - 1);
        assert.equal(crown.state, 'pulse');
        hitAbyssalCrown(crown, sea, 1);
        assert.equal(crown.hp, remaining);
        if (cover === 'near') {
          assert.equal(crown.state, 'hide');
          tick(40);
          assert.equal(crown.state, 'drift');
          hitAbyssalCrown(crown, sea, 1);
          tick(40);
        } else assert.equal(crown.state, 'pulse', cover);
      }
    }
  }
});

function captured() {
  const room = encounter();
  const {sea, crown, tick} = room;
  startCrownAttack(crown, sea, 'grab');
  tick(39);
  assert.equal(crown.state, 'tell');
  tick(30);
  assert.equal(crown.state, 'active');
  assert.equal(sea.crownPair, null);
  tick();
  assert.equal(sea.crownPair, crown);
  return room;
}

test('a full hold deals five 8 HP shocks at 20-frame intervals, then releases and stuns', () => {
  const {sea, crown, tick, player} = captured();
  for (let i = 0; i < 5; i++) {
    tick(19);
    assert.equal(player.hp, 100 - 8 * i);
    tick();
    assert.equal(player.hp, 100 - 8 * (i + 1));
  }
  assert.equal(crown.state, 'recover');
  tick(30);
  assert.ok(!sea.crownPair);
  assert.equal(sea.hurtUntil - sea.frame, 45);
  tick(45);
  assert.equal(player.hp, 60);
  assert.equal(sea.hurtUntil, sea.frame);
});

test('each distinct attack cancels one pending shock and a sixth press cuts Reina free', () => {
  const {sea, crown, tick, player} = captured();
  function press() {
    sea.action('attack', true);
    sea.action('attack', true); // held input is not a second press
    sea.action('attack', false);
  }
  press();
  press();
  tick(40);
  assert.equal(player.hp, 100);
  tick(20);
  assert.equal(player.hp, 92);
  press();
  press();
  press();
  assert.equal(crown.state, 'hold');
  assert.equal(crown.presses, 5);
  press();
  assert.equal(crown.state, 'recover');
  tick(30);
  assert.ok(!sea.crownPair);
  assert.equal(player.hp, 92);
  assert.equal(sea.hurtUntil - sea.frame, 45);
});

test('chain lightning accepts four 160 px relays, but no fifth relay or overlong hop', () => {
  const e = makeAbyssalCrown(0, 0);
  const nodes = [160, 320, 480, 640, 800].map(x => makeStingJelly(x, 0));
  const target = {x: 800, y: 0};
  const relays = nodes.slice(0, 4);
  assert.deepEqual(lightningPath(e, target, relays), [e, ...relays, target]);
  assert.deepEqual(lightningPath(e, {x: 960, y: 0}, nodes), []);
  assert.deepEqual(lightningPath(e, {x: 801, y: 0}, relays), []);
  relays[1].hp = 0;
  assert.deepEqual(lightningPath(e, target, relays), []);
  assert.equal(lightningPath(e, {x: 200, y: 0}, []).length, 2);
  assert.deepEqual(lightningPath(e, {x: 201, y: 0}, []), []);
});

test('only an exposed core doubles damage, for 30 frames after recovery and 10 on a pulse', () => {
  const {crown, sea, tick} = encounter(400);
  startCrownAttack(crown, sea, 'lash');
  hitAbyssalCrown(crown, sea, 8, 'core');
  assert.equal(crown.hp, 172);
  tick(24 + 12 + 30);
  assert.equal(crown.exposed, 30);
  hitAbyssalCrown(crown, sea, 8, 'bell');
  assert.equal(crown.hp, 164);
  tick(29);
  hitAbyssalCrown(crown, sea, 8, 'core');
  assert.equal(crown.hp, 148);
  tick();
  hitAbyssalCrown(crown, sea, 8, 'core');
  assert.equal(crown.hp, 140);
  tick(30);
  assert.equal(crown.exposed, 10);
  tick(10);
  assert.equal(crown.exposed, 0);
});

test('three distinct hits cut an extended lash and it grows back on frame 900', () => {
  const {sea, crown, tick} = encounter(205);
  startCrownAttack(crown, sea, 'lash');
  const strike = (hit = new Set()) => sea.strikeBloom('combo', 8, 126, -1, sea.y, Infinity, hit);
  strike();
  assert.equal(crown.hp, 180, 'the retracted lash cannot be cut');
  tick(30);
  const swing = new Set();
  strike(swing);
  strike(swing);
  strike();
  assert.equal(crown.cuts.length, 0);
  strike();
  assert.equal(crown.cuts.length, 1);
  sea.x += 500;
  tick(899);
  assert.equal(crown.cuts.length, 1);
  tick();
  assert.equal(crown.cuts.length, 0);
});

test('a Riptide Shark touching the trailing tentacles loses 20 HP and is stunned for 90 frames', () => {
  const {sea, crown, tick} = encounter(450);
  const shark = sea.riptide = makeRiptideShark(crown.x, crown.y + 100);
  const hp = shark.hp;
  tick();
  assert.equal(shark.hp, hp - 20);
  assert.equal(shark.state, 'stunned');
  assert.equal(shark.stun - sea.frame, 90);
  tick(89);
  assert.equal(shark.hp, hp - 20);
  assert.equal(shark.state, 'stunned');
  shark.x += 500;
  tick();
  assert.equal(shark.state, 'circle');
});
