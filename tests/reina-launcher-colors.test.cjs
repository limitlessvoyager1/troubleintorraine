const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const forms = ['normal', 'fire', 'ice', 'storm', 'magnetic', 'earth'];

test('the original wrist mechanism uses distinct form colors for fittings and bolts', () => {
  const start = html.indexOf('const WRIST_LAUNCHER_COLORS=');
  const end = html.indexOf('function paintHeroHandGear', start);
  assert.ok(start >= 0 && end > start);
  const colors = new Function(html.slice(start, end) + ';return WRIST_LAUNCHER_COLORS;')();
  for (const field of ['stockMid', 'bandMid', 'head', 'fletch']) {
    assert.equal(new Set(forms.map(form => colors[form][field])).size, forms.length, field);
    for (const form of forms) assert.match(colors[form][field], /^#[0-9a-f]{6}$/i);
  }
  assert.match(html, /colors\.fletch/);
  assert.match(html, /colors\.head/);
});

test('baked launchers are marked and are not painted twice in the game', () => {
  for (const form of forms) {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'dist/assets/reina', form, 'manifest.json')));
    assert.equal(manifest.wristLauncher, true, form);
  }
  assert.match(html, /arm&&!key\.wristLauncher&&key\.image/);
  assert.match(html, /wristLauncher:Boolean\(manifest\.wristLauncher\)/);
});
