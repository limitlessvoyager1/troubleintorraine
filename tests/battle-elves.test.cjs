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
