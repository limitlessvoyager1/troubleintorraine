const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../dist/assets/skeleton-warrior');
const manifest = require(path.join(root, 'manifest.json'));

test('Skeleton Warrior first six moves have aligned RGBA body and eye sheets', () => {
  const [width, height] = manifest.cell;
  for (const name of ['idle', 'walk', 'turn', 'block', 'hurt', 'crumble']) {
    const move = manifest.moves[name];
    assert.ok(move.frames >= 12, name);
    assert.equal(move.cols, 6);
    assert.equal(move.loop, ['idle', 'walk'].includes(name));
    assert.notEqual(move.file, move.fx);
    for (const file of [move.file, move.fx]) {
      const png = fs.readFileSync(path.join(root, file));
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png.readUInt32BE(16), width * move.cols, file);
      assert.equal(png.readUInt32BE(20), height * Math.ceil(move.frames / move.cols), file);
      assert.equal(png[25], 6, file);
    }
  }
});
