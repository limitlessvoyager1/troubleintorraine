const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const forms = ['normal', 'fire', 'ice', 'storm', 'magnetic', 'earth'];

test('the game loads each approved Reina stage-one manifest and selects atlas frames', () => {
  assert.match(html, /async function loadReinaStage1\(\)/);
  assert.match(html, /void loadReinaStage1\(\);/);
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
