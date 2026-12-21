const test = require('node:test');
const assert = require('node:assert/strict');
const {MagnusSea, magnusCurrentAt, MAGNUS_GATES} = require('../dist/magnus-sea.js');
const {makeStingJelly} = require('../dist/abyssal-crown.js');

function swim(x, y) {
  const g = {options: {ai: 'live'}, gem: {}, p: {max: 100}, input: {x: 0, y: 0}};
  const sea = new MagnusSea(g);
  sea.enter();
  Object.assign(sea, {x, y, transition: null, patrols: []});
  sea.bloom.crowns = [];
  sea.bloom.jellies = [];
  sea.track(true);
  return sea;
}

function steer(sea, x, y, frames) {
  sea.g.input = {x, y};
  for (let i = 0; i < frames; i++) {
    const {cameraX, cameraY} = sea;
    sea.tick();
    assert.equal(sea.deck, null);
    assert.equal(sea.transition, null);
    assert.ok(Math.hypot(sea.cameraX - cameraX, sea.cameraY - cameraY) < 6,
      'normal swimming must not snap the camera at an area boundary');
  }
}

test('open water scrolls across horizontal and vertical boundaries in both directions', () => {
  const sea = swim(3200, 900);
  const x = sea.cameraX;
  assert.equal(sea.area.id, 'reef');
  steer(sea, 1, 0, 130);
  assert.equal(sea.area.id, 'kelp');
  assert.ok(sea.cameraX > x + 150);
  steer(sea, -1, 0, 200);
  assert.equal(sea.area.id, 'reef');
  assert.ok(sea.cameraX < x);

  const deep = swim(2550, 1160);
  const y = deep.cameraY;
  steer(deep, 0, 1, 130);
  assert.equal(deep.area.id, 'caves');
  assert.ok(deep.cameraY > y + 150);
  steer(deep, 0, -1, 200);
  assert.equal(deep.area.id, 'reef');
  assert.ok(deep.cameraY < y);
});

test('passing a hatch does not transition until interact is pressed, and closed doors stay shut', () => {
  const sea = swim(7700, 1240);
  steer(sea, 1, 0, 34);
  assert.equal(sea.nearby.name, 'Upper deck');
  sea.action('unique', true);
  assert.equal(sea.deck.id, 'upper');
  assert.equal(sea.cameraX, 0);
  sea.action('unique', false);
  assert.equal(sea.deck.id, 'upper');
  sea.action('unique', true);
  assert.equal(sea.deck, null);
  assert.deepEqual([sea.x, sea.y], [7770, 1240]);
  for (const [x, y] of [[3850, 1490], [2850, 2840]]) {
    const locked = swim(x, y);
    assert.ok(locked.nearby);
    locked.action('unique', true);
    assert.equal(locked.deck, null);
    assert.deepEqual([locked.x, locked.y], [x, y]);
  }
});

test('pulsing shafts run for 180 ticks then rest for 120, repeating exactly', () => {
  for (let f = 0; f < 600; f++) {
    assert.equal(magnusCurrentAt(4500, 2400, f).y, f % 300 < 180 ? -2.5 : 0, 'tick ' + f);
    assert.equal(magnusCurrentAt(1200, 650, f).x, 1.2);
  }
});

test('Reina and drifting jellies share the same horizontal and vertical water movement', () => {
  for (const [x, y, frame, dx, dy] of [
    [1200, 650, 200, 1.2, 0], [4500, 2400, 179, 0, -2.5],
    [4500, 2400, 180, 0, 0], [4500, 2400, 300, 0, -2.5]
  ]) {
    const sea = swim(x, y);
    sea.seal = true;
    sea.frame = frame - 1;
    const jelly = makeStingJelly(x + 65, y);
    jelly.phase = 0;
    sea.bloom.jellies.push(jelly);
    sea.tick();
    assert.equal(sea.x, x + dx);
    assert.equal(sea.y, y + dy);
    // The jelly's own slow pulsation is at most 0.16 px per frame.
    assert.ok(Math.hypot(jelly.x - (x + 65 + dx), jelly.y - (y + dy)) < .17);
  }
});

test('pressure seal gates descent independently of the lantern and light fades with depth', () => {
  assert.equal(MAGNUS_GATES, true);
  const sea = swim(5700, 2100);
  sea.lantern = true;
  steer(sea, 0, 1, 160);
  assert.equal(sea.area.id, 'city');
  assert.ok(sea.y < 2200);

  const unlit = swim(6200, 1700);
  unlit.tick();
  assert.ok(unlit.seal);
  assert.equal(unlit.lantern, false);
  const initialRadius = unlit.lightRadius;
  steer(unlit, 0, 1, 540);
  assert.equal(unlit.area.id, 'brine');
  assert.ok(unlit.lightRadius < initialRadius / 10);
  const darkRadius = unlit.lightRadius;
  unlit.lantern = true;
  assert.ok(unlit.lightRadius > 3 * darkRadius);
});

test('the lantern is in the cargo hold and the keel passage opens from inside', () => {
  const sea = swim(7520, 1200);
  sea.tick();
  assert.equal(sea.lantern, false);
  function use(x, y, destination) {
    Object.assign(sea, {x, y});
    sea.action('unique', true);
    sea.action('unique', false);
    assert.equal(sea.area.id, destination);
  }
  use(8080, 1390, 'cargo');
  Object.assign(sea, {x: 1440, y: 840});
  sea.tick();
  assert.ok(sea.lantern);
  assert.equal(sea.seal, false);
  use(245, 860, 'breach');
  use(1550, 845, 'caves');
  assert.ok(sea.opened.has('keel'));
  use(3850, 1490, 'breach');
  assert.ok(sea.lantern);
});

test('all six Magnus environment atlases have the dimensions used by the renderer',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(const name of ['sunlit','twilight','midnight','deep','decks','props']){
  const bytes=fs.readFileSync(path.join(__dirname,'../dist/assets/magnus-sea',name+'.png'));
  assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],name==='props'?[1536,1024]:[1672,941]);
  assert.equal(bytes.toString('ascii',bytes.length-8,bytes.length-4),'IEND');
 }
});
