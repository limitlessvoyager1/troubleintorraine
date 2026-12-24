const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hippo = require('../dist/assets/bulwark-hippo/manifest.json');
const warrior = require('../dist/assets/battle-elf-warrior/manifest.json');

test('Mounted and on-foot battle elves share a ground anchor', () => {
  assert.equal(hippo.baseline, warrior.baseline);
  assert.equal(hippo.centerX, warrior.centerX);
});

for (const [manifest, moves] of [
  [hippo, { idle: true, walk: true, knockedOut: true }],
  [warrior, { guard: true, walk: true, block: false }],
]) {
  test(manifest.creature + ' grounded sheets match the declared grids and loop modes', () => {
    for (const [name, loop] of Object.entries(moves)) {
      const move = manifest.moves[name];
      assert.ok(move && move.frames >= 12, name);
      assert.equal(move.cols, 6);
      assert.equal(move.loop, loop);
      const png = fs.readFileSync(path.join(__dirname, '../dist/assets', manifest.creature, move.file));
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png.readUInt32BE(16), manifest.cell[0] * move.cols);
      assert.equal(png.readUInt32BE(20), manifest.cell[1] * Math.ceil(move.frames / move.cols));
      assert.equal(png[25], 6, name + ' must use RGBA');
    }
  });
}

// Load combat primitives without registering either actor with a level.
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../dist', file), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0], read('bulwark-hippo.js'),
  '({Glade, BulwarkHippo, bulwarkPose, BULWARK_HIPPO})');
const {Glade, BulwarkHippo, bulwarkPose, BULWARK_HIPPO: k} = vm.runInNewContext(scripts.join('\n'));

function setup(dx, random = () => 0) {
  const g = new Glade(), p = g.p, events = [];
  g.frame = 100;
  Object.assign(p, {x: 1000 + dx, face: -Math.sign(dx), y: 0, floorY: 0});
  const h = new BulwarkHippo(g, 1000, {left: 0, right: 2200, random, onEvent: e => events.push(e)});
  function tick(n = 1, options) {
    while (n-- > 0) {
      g.frame++;
      g.physics(p, 0, 2200, g.jumpGravity());
      h.tick(options);
      const [pose, frame] = bulwarkPose(h);
      assert.ok(hippo.moves[pose] && Number.isFinite(frame), pose);
    }
  }
  return {g, p, h, tick, events};
}

for (const dir of [-1, 1]) {
  test('Charge locks its line, bypasses guard and throws 450 px, direction ' + dir, () => {
    const {g,p,h,tick} = setup(400 * dir);
    g.input.guard = true;
    tick(30);
    assert.equal(h.state, 'paw');
    assert.equal(h.e.x, 1000);
    tick();
    assert.equal(h.e.x, 1000 + dir * 8);
    tick(32);
    assert.equal(p.hp, 86);
    assert.ok(p.down > g.frame);
    tick(30);
    assert.equal(p.x, 1000 + dir * 850);
    assert.equal(p.y, 0);
  });

  test('A guarded buck pushes exactly 80 px without a launch, direction ' + dir, () => {
    const {g,p,h,tick} = setup(140 * dir);
    g.input.guard = true;
    tick(10);
    assert.equal(p.hp, 100);
    tick();
    assert.equal(p.hp, 95);
    assert.equal(p.vy, 0);
    tick(10);
    assert.equal(p.x, 1000 + 220 * dir);
    tick(24);
    assert.equal(h.state, 'recover');
    tick();
    assert.equal(h.state, 'rest');
    assert.equal(p.hp, 95);
  });

  test('Standing distance preserves sword reach on both sides ' + dir, () => {
    const {g,h,p} = setup(dir * k.body);
    p.x += 600;
    h.place(h.e.x + 600);
    p.move = {dir:-dir};
    assert.ok(h.e.meleeBody > 0);
    assert.ok(g.near(p,h.e,{reach:90,height:110}));
  });
}

test('Horn Buck launches 180 px and permits one descending Air Buck only', () => {
  const {h,p,g,tick} = setup(130);
  tick(11);
  assert.equal(p.hp, 90);
  let peak = 0;
  for (let i = 0; i < 50 && h.state === 'launched'; i++) {
    tick();
    peak = Math.max(peak, p.y);
    if (p.vy > 0) assert.equal(p.hp, 90);
  }
  assert.ok(Math.abs(peak - 180) < 1, String(peak));
  assert.equal(h.state, 'airBuck');
  assert.equal(p.hp, 82);
  assert.ok(p.down > g.frame);
  tick(39);
  assert.equal(h.state, 'airBuck');
  tick();
  assert.equal(h.state, 'rest');
  tick(38);
  assert.equal(p.hp, 82);
  assert.equal(h.state, 'rest');
});

test('Losing reach cancels the buck and its follow-up', () => {
  for (const before of [true,false]) {
    const {h,p,tick} = setup(130);
    tick(before ? 10 : 11);
    p.x = 1161;
    tick(55);
    assert.equal(p.hp, before ? 100 : 90);
    assert.notEqual(h.state, 'airBuck');
  }
});

test('A missed charge ends 250 beyond the target or at the boundary, then skids and rests', () => {
  for (const edge of [1500,2200]) {
    const {h,p,tick} = setup(300);
    h.right = edge;
    tick();
    p.x = 700;
    tick(30 + Math.ceil((Math.min(edge,1550)-1000)/8) - 1);
    assert.equal(h.e.x, Math.min(edge,1550));
    assert.equal(h.state, 'skid');
    tick(49);
    assert.equal(h.state, 'skid');
    tick();
    assert.equal(h.state, 'rest');
    assert.equal(h.e.face, -1);
    tick(29);
    assert.equal(h.state, 'rest');
    assert.equal(p.hp, 100);
  }
});

test('Checkpoint protection and get-up grace interrupt attack tells', () => {
  const {g,p,h,tick} = setup(130);
  tick(5);
  tick(8, {protectedUntil:g.frame+9});
  assert.equal(h.state, 'walk');
  p.down = g.frame + 45;
  tick(74);
  assert.equal(h.state, 'walk');
  assert.equal(p.hp, 100);
});

test('Decisions respect probabilities, 45-frame spacing and the two-repeat limit', () => {
  for (const [distance, chance, attack] of [[130,.6,'hornBuck'],[300,.5,'paw']]) {
    const {h,p,tick} = setup(distance, () => chance);
    tick(45);
    assert.equal(h.state,'walk');
    h.random = () => chance - .001;
    p.x = h.e.x + distance;
    tick();
    assert.equal(h.state,attack);
    h.decide();
    assert.equal(h.state,attack);
    h.decide();
    assert.equal(h.state,'walk');
  }
});

test('All elements deal normal damage and knockout wakes once after 20 s plus warning and rise', () => {
  const {h,tick,events} = setup(400);
  for (const form of ['normal','fire','ice','storm','magnetic','earth']) {
    const hp = h.e.hp;
    h.hurt(10, form);
    assert.equal(h.e.hp, hp - 10);
  }
  h.hurt(h.e.hp);
  assert.equal(h.state, 'slump');
  tick(1199);
  assert.equal(h.state, 'down');
  tick();
  assert.equal(h.state, 'stir');
  tick(59);
  assert.equal(h.e.hp, 0);
  assert.equal(h.state, 'stir');
  tick(31);
  assert.equal(h.e.hp, h.e.max / 3);
  assert.equal(h.e.x, 1000);
  assert.deepEqual(events, ['bellow','knockedOut','snort','readyToMount']);
  assert.ok(h.remount());
  h.hurt(h.e.hp);
  tick(1400);
  assert.equal(h.state,'down');
  assert.equal(h.e.hp,0);
  assert.equal(h.remount(),false);
});

test('A defeated rider cancels the wake-up', () => {
  const {h,tick} = setup(300);
  h.hurt(h.e.hp);
  tick(1220);
  tick(31, {riderAlive:false});
  assert.ok(h.done);
  assert.equal(h.e.hp,0);
});

test('Charge cannot steer into a sidestep and never throws a dodging hero', () => {
  const {h,p,g,tick} = setup(300);
  tick(30);
  p.move = {id:'dodge', form:'normal', start:g.frame,def:{windows:[],duration:35}};
  tick(21);
  assert.equal(p.hp,100);
  assert.ok(!h.motion);
  p.x = 800;
  tick(50);
  assert.equal(h.e.x,1550);
  assert.equal(h.state,'skid');
  assert.equal(p.hp,100);
});
