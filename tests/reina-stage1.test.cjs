const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const forms = ['normal', 'fire', 'ice', 'storm', 'magnetic', 'earth'];

test('the game loads each approved Reina stage-one manifest and selects atlas frames', () => {
  assert.match(html, /async function loadReinaStage1\(\)/);
  assert.match(html, /await loadReinaStage1\(\);/);
  assert.match(html, /function reinaStage1Frame\(g,form,pose\)/);
  assert.match(html, /stage1_idle_/);
  assert.match(html, /drawLayer\(s\.source\?\?s\.image/);
  assert.match(html, /if\(s\.effectSource\)drawLayer/);
  for (const form of forms) {
    assert.ok(html.includes("'" + form + "'"), 'game code should include ' + form);
    const manifestPath = path.join(root, 'dist/assets/reina', form, 'manifest.json');
    assert.ok(fs.existsSync(manifestPath), form + ' manifest should exist');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const [move, frames] of [['idle', 12], ['walk', 12], ['run', 12], ['rest', 24]]) {
      const entry = manifest.moves[move];
      assert.equal(entry.frames, frames, form + ' ' + move + ' frame count');
      assert.ok(fs.existsSync(path.join(path.dirname(manifestPath), entry.file)), form + ' ' + move + ' atlas exists');
    }
  }
});

// Earth uses camelCase pose names while the other forms use lowercase names.
test('stage-one selector covers Earth locomotion and preserves attack poses', () => {
  const start = html.indexOf('function reinaStage1Frame(');
  const end = html.indexOf('function heroPlacement(', start);
  assert.ok(start >= 0 && end > start);
  const select = new Function('return (' + html.slice(start, end).trim() + ')')();
  const game = { p: { move: null, distance: 22, speed: 1, face: 1 }, visualFrame: 10 };
  assert.equal(select(game, 'earth', 'earthIdle'), 'stage1_idle_2');
  assert.equal(select(game, 'earth', 'earthWalk0'), 'stage1_walk_2');
  assert.equal(select(game, 'earth', 'earthRun2'), 'stage1_run_1');
  assert.equal(select(game, 'ice', 'walk0'), 'stage1_walk_2');
  assert.equal(select(game, 'earth', 'earthCut'), null);
  game.p.move = {};
  assert.equal(select(game, 'earth', 'earthWalk0'), null);
});
