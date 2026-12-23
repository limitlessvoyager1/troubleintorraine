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

const vm = require('node:vm');
const dist = path.resolve(dir, '../..');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(match => fs.readFileSync(path.join(dist, match[1]), 'utf8'));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0]);
const {Glade, ruinsWorld:X, GILDED_WYVERN:k, wyvernArt, paintGildedWyvern} =
  vm.runInNewContext(scripts.join('\n') + '\n({Glade,ruinsWorld,GILDED_WYVERN,wyvernArt,paintGildedWyvern})');

function scene(index=1) {
  const g = new Glade({start:'skyscale', skyscaleArea:index, gem:'normal'});
  const r = g.ruins, w = r.wyvern;
  r.gustAt = Infinity;
  return {g, r, w, p:g.p, e:w?.e, tick(n=1) { while (n-- > 0) g.tick(); },
    hit(element='normal', damage=1) { return g.applyDamage(w.e, damage, 0, 1, 'Hit', 0, element); }};
}

test('The original four markers run as solo fights, including the handoff after the Stone Drake', () => {
  for (const [area, xs] of [[1,[390,850]], [2,[729]], [4,[1690]]]) {
    const {g,r,tick} = scene(area);
    assert.deepEqual(Array.from(r.areaInfo.spawns.filter(s => s.kind==='gilded-wyvern' && s.active), s => s.x), xs);
    if (area===4) {
      assert.equal(r.wyvern, null);
      const drake = r.drake;
      drake.hurt(10000, 'storm');
      tick(drake.duration-1);
      assert.equal(r.wyvern, null);
      assert.ok(r.activeFight);
      tick();
      assert.ok(drake.done);
    }
    for (const x of xs) {
      const w = r.wyvern;
      assert.equal(g.enemies().length, 1);
      assert.equal(g.enemies()[0], w.e);
      assert.ok(r.activeFight);
      w.hurt(10000, 'normal');
      assert.equal(w.pose()[0], 'defeat');
      tick(k.defeat-1);
      assert.equal(r.wyvern, w);
      assert.ok(r.activeFight);
      tick();
      assert.ok(w.done);
    }
    assert.equal(r.activeFight, false);
    assert.equal(g.enemies().length, 0);
    g.reset();
    assert.equal(g.enemies().length, 1);
    assert.equal(g.enemies()[0].kind, area===4?'stone-drake':'gilded-wyvern');
  }
});

test('Cruise follows terrain and flees a dash or directional jump, but holds low during recovery', () => {
  const {g,r,p,w,e,tick} = scene(2);
  r.protected=100;
  tick(70);
  assert.equal(w.state, 'cruise');
  assert.equal(w.altitude, 240);
  assert.equal(e.y+k.height/2, r.ground(e.x-X(0))+240);
  assert.ok(e.x-p.x>=250 && e.x-p.x<=450);
  const x=e.x;
  g.input.x=1; g.input.run=true; tick(4);
  assert.equal(e.x-x, 20);
  assert.ok(w.fleeing && w.altitude>240);
  g.input.run=false; g.command('jump'); tick(6);
  assert.ok(w.fleeing);
  const at=e.x;
  w.recover(40); tick(39);
  assert.equal(w.pose()[0], 'hoverTired');
  assert.equal(w.altitude, 150);
  assert.equal(e.x, at);
  tick();
  assert.equal(w.state, 'cruise');
});

test('A cornered wyvern banks across, stays on screen and settles beside Reina', () => {
  const {p,w,r,e,tick} = scene();
  r.camera=r.areaInfo.width-1120;
  p.x=X(1452); e.x=X(1477);
  tick();
  assert.equal(w.pose()[0], 'glideTurn');
  for (let i=0; i<130; i++) {
    tick();
    assert.ok(e.x>=r.scroll+k.edge && e.x<=r.scroll+1120-k.edge);
  }
  assert.ok(p.x-e.x>=250 && p.x-e.x<=450);
  assert.equal(e.face,1);
});

test('Actual standing cuts miss at cruise and jumping sword strikes connect from either side', () => {
  for (const dir of [-1,1]) {
    const {g,w,e,p,tick} = scene();
    p.x=X(dir===1?300:660); p.face=dir;
    e.x=p.x+dir*250; w.side=dir; e.face=-dir;
    g.command('attack'); tick(18);
    assert.equal(e.hp,e.max);
    assert.equal(w.altitude,240);
    g.command('jump'); tick(14);
    g.command('attack'); tick(7);
    assert.equal(e.max-e.hp,18);
    assert.equal(w.meter,12);
  }
});

test('The lurch is identical for ten frames at different loads, then drain starts after two seconds', () => {
  const {hit,w,tick} = scene();
  const reactions=[];
  for (const form of ['normal','ice','earth','fire']) {
    hit(form);
    const frames=[];
    for (let i=0;i<10;i++) {
      const [name,index]=w.pose();
      assert.equal(name,'hitLurch');
      frames.push(index);
      tick();
    }
    assert.equal(w.pose()[0],'fly');
    reactions.push(frames);
  }
  assert.ok(reactions.every(a => a.join()===reactions[0].join()));
  tick(110);
  assert.equal(w.meter,66);
  tick(60);
  assert.ok(Math.abs(w.meter-54)<1e-8);
  tick(280);
  assert.equal(w.meter,0);
});

test('Low recovery multiplies both hit amounts and the lurch leaves its clock running', () => {
  const {w,hit,tick}=scene();
  w.recover(50);
  hit('storm'); assert.equal(w.meter,18);
  tick(12); hit('earth'); assert.equal(w.meter,63);
  tick(37); assert.equal(w.state,'recover');
  tick(); assert.equal(w.state,'cruise');
});

test('Threshold, last-hit stun, rise and takeoff have exact durations with full damage throughout', () => {
  for (const [form,n,stun] of [['normal',9,150],['earth',4,180]]) {
    const {e,w,hit,tick}=scene();
    for(let i=1;i<n;i++) hit(form);
    assert.equal(w.state,'cruise');
    hit(form);
    assert.equal(w.meter,100);
    for (const [state,frames] of [['fall',k.fall],['stun',stun],['rise',40],['takeoff',30]]) {
      assert.equal(w.state,state);
      const hp=e.hp;
      tick(frames-1); hit('normal',7);
      assert.equal(e.hp,hp-7);
      assert.equal(w.state,state);
      assert.equal(w.meter,100);
      tick();
    }
    assert.equal(w.state,'cruise');
    assert.equal(w.meter,0);
    assert.equal(w.altitude,240);
  }
});

test('Ground spacing keeps the head clear while the basic sword reaches both sides through takeoff', () => {
  for (const dir of [-1,1]) {
    const {g,p,w,e,tick,hit}=scene();
    for (let i=0;i<9;i++) hit();
    e.x=X(570); p.x=e.x-dir*90; p.face=dir;
    tick(k.fall);
    assert.equal(Math.abs(e.x-p.x),k.body);
    assert.equal(e.meleeBody,k.meleeBody);
    for (const duration of [150,40,30]) {
      const hp=e.hp;
      g.command('attack'); tick(10);
      assert.ok(e.hp<hp,w.state);
      tick(duration-10);
    }
  }
});

test('The ground shadow follows the body, grows darker and wider as it drops, and never signals meter load', () => {
  const {e,w,r}=scene();
  wyvernArt.manifest=art;
  function draw() {
    const ops=[];
    const c={save(){},restore(){},beginPath(){},translate(){},scale(){},
      ellipse(...args){ops.push(args);},fill(){ops.push(this.fillStyle);},drawImage(...args){ops.push(args);}};
    paintGildedWyvern(c,e,r.scroll);
    return ops;
  }
  const high=draw();
  w.meter=99;
  assert.deepEqual(draw(),high);
  w.recover(30);
  const low=draw();
  assert.equal(low[0][0],e.x-r.scroll);
  assert.ok(low[0][2]>high[0][2]);
  const opacity=ops=>Number(ops[1].split(',').at(-1).slice(0,-1));
  assert.ok(opacity(low)>opacity(high));
});
