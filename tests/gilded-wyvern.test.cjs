const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '../dist/assets/gilded-wyvern');
const art = require(path.join(dir, 'manifest.json'));
const [width, height] = art.cell;
const flight = ['fly', 'hitLurch', 'glideTurn', 'hoverTired'];

test('Gilded Wyvern flight shares one pivot, with a lurch and two seamless cycles', () => {
  assert.equal(art.facing, 'right');
  assert.deepEqual([art.centerX, art.centerY], [width / 2, height / 2]);
  for (const name of flight) {
    const move = art.moves[name];
    assert.deepEqual(move.pivot, [art.centerX, art.centerY], name);
    assert.deepEqual(move.airborne, Array.from({length: move.frames}, (_, i) => i), name);
    assert.equal(Boolean(move.loop), name === 'fly' || name === 'hoverTired', name);
  }
  assert.equal(art.moves.hitLurch.shifts, true);
});

test('Gilded Wyvern movement and defeat use complete six-column RGBA sheets at one scale', () => {
  for (const name of [...flight, 'land', 'takeoff', 'defeat']) {
    const move = art.moves[name];
    assert.ok(move.frames >= 12, name);
    assert.equal(move.cols, 6);
    assert.deepEqual(move.cell ?? art.cell, art.cell);
    assert.equal(move.centerX ?? art.centerX, art.centerX);
    const png = fs.readFileSync(path.join(dir, move.file));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', name);
    assert.equal(png.readUInt32BE(16), width * move.cols, name);
    assert.equal(png.readUInt32BE(20), height * Math.ceil(move.frames / move.cols), name);
    assert.equal(png[25], 6, name); // PNG colour type 6 is RGBA
    assert.equal(move.bounds.length, move.frames);
    for (const [left, top, right, bottom] of move.bounds) {
      assert.ok(4 <= left && left < right && right <= width - 4, name);
      assert.ok(4 <= top && top < bottom && bottom <= height - 4, name);
    }
  }
});

test('Gilded Wyvern feet plant on landing, leave on takeoff and settle on defeat', () => {
  for (const name of ['land', 'takeoff', 'defeat']) {
    const move = art.moves[name];
    const inAir = move.bounds.map(([, , , bottom]) => bottom < art.baseline);
    assert.equal(inAir[0], name !== 'takeoff');
    assert.equal(inAir.at(-1), name === 'takeoff');
    assert.equal(inAir.filter((air, i) => i && air !== inAir[i - 1]).length, 1, name);
    move.bounds.forEach(([, , , bottom], i) => {
      assert.ok(bottom <= art.baseline, name);
      assert.equal(move.airborne.includes(i), inAir[i], name);
    });
  }
  assert.deepEqual(art.moves.land.bounds.at(-1), art.moves.takeoff.bounds[0]);
});
