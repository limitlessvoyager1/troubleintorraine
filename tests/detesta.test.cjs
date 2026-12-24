const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '../dist/assets/detesta');
const art = require(path.join(dir, 'manifest.json'));
const { moves, baseline, cell: [width, height] } = art;
const loops = ['idle', 'stalk', 'climb', 'ceiling', 'flail'];
const keys = [...loops, 'drop', 'hit', 'knockdown', 'defeat'];

test('Detesta movement, reactions and defeat share a right-facing RGBA grid', () => {
  assert.equal(art.creature, 'detesta');
  assert.equal(art.facing, 'right');
  assert.equal(art.centerX, width / 2);
  assert.equal(art.drawHeight, 2 * 166);
  assert.ok(Math.abs(art.idleHeight / art.drawHeight - 1.3) < .02);
  assert.equal(art.idleHeight, baseline - moves.idle.bounds[0][1]);
  assert.equal(new Set(keys.map(key => moves[key].file)).size, keys.length);
  for (const key of keys) {
    const m = moves[key];
    assert.ok(m.frames >= 12, key);
    assert.equal(m.loop, loops.includes(key), key);
    assert.equal(m.cols, 6);
    assert.deepEqual(m.cell ?? art.cell, art.cell);
    assert.equal(m.centerX ?? art.centerX, art.centerX);
    assert.equal(m.baseline ?? baseline, baseline);
    const header = fs.readFileSync(path.join(dir, m.file));
    assert.equal(header.toString('hex', 0, 8), '89504e470d0a1a0a', key);
    assert.equal(header[25], 6, key);
    const w = width * m.cols, h = height * Math.ceil(m.frames / m.cols);
    assert.ok(Math.max(w, h) <= 4096, key);
    assert.equal(header.readUInt32BE(16), w, key);
    assert.equal(header.readUInt32BE(20), h, key);
  }
});

test('Detesta stays on the contact line except while dropping or tumbling', () => {
  assert.equal(moves.climb.surface, 'wall');
  assert.equal(moves.ceiling.surface, 'ceiling');
  assert.equal(moves.flail.surface, 'back');
  for (const key of keys) {
    const m = moves[key];
    const air = key === 'drop' || key === 'knockdown';
    if (air) assert.ok(m.land > 1 && m.land < m.frames);
    const expected = air ? Array.from({ length: m.land - 1 }, (_, i) => i + 1) : [];
    assert.deepEqual(m.airborne ?? [], expected, key);
    assert.equal(m.bounds.length, m.frames, key);
    m.bounds.forEach(([l, t, r, b], i) => {
      assert.ok(l >= 4 && l < r && r <= width - 4 && t >= 4 && t < b && b <= height - 4, key);
      if (expected.includes(i)) assert.ok(b < baseline - 4, key);
      else assert.equal(b, baseline, key + ' frame ' + i);
    });
  }
});

test('Detesta buckles before collapse and finishes dissolving on the last drawing', () => {
  const { buckle, collapse, dissolve: [start, end], frames, bounds } = moves.defeat;
  assert.ok(0 < buckle && buckle < collapse && collapse < start && start < end);
  assert.equal(end, frames - 1);
  assert.ok(bounds[collapse][1] > bounds[buckle][1]);
  assert.ok(bounds[end][1] > bounds[collapse][1]);
});

const vm = require('node:vm');
const dist = path.resolve(__dirname, '../dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const source = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(m => fs.readFileSync(path.join(dist, m[1]), 'utf8')).join('\n')
  + '\n' + html.split('<script>')[1].split('</script>')[0];
const context = {};
vm.runInNewContext(source.split('const $=q=>')[0] +
  '\nthis.api={Glade,DETESTA,Detesta,mineTop,ruinsWorld,ruinsLocal,enemyRadius,enemyHeight,W,FLOOR};', context);
const {Glade, DETESTA: k, Detesta, mineTop, ruinsWorld, ruinsLocal, enemyRadius,
  enemyHeight, W, FLOOR} = context.api;

function cathedral(gem = 'normal') {
  const g = new Glade({start:'mines', minesArea:5, ai:'live', gem, gemTime:'unlimited'});
  const r = g.ruins, d = r.detesta, e = d.e, p = g.p;
  const tick = n => { for (let i=0; i<n; i++) g.tick(); };
  const place = x => {
    const y = mineTop(r.areaInfo,x);
    Object.assign(p,{x:ruinsWorld(x),y,floorY:y,speed:0,recoil:0,vy:0});
  };
  function until(state, limit) {
    for (let i=0; i<limit && d.state!==state; i++) g.tick();
    assert.equal(d.state, state, 'frame ' + g.frame + ' expected ' + state);
  }
  return {g,r,d,e,p,tick,place,until};
}

test('The Cathedral replaces its one boss in place and uses the real mine enemy list', () => {
  const {g,r,d,e,p,tick} = cathedral();
  assert.equal(r.areaInfo.id, 'cathedral');
  assert.ok(d instanceof Detesta);
  assert.equal(e.kind, 'detesta');
  assert.equal(ruinsLocal(e.x), 775);
  assert.equal(enemyRadius(e),107);
  assert.equal(enemyHeight(e),art.drawHeight);
  assert.equal(r.mineEnemies.length,1);
  assert.equal(g.visibleEnemies()[0],e);
  assert.equal(e.hp,k.hp);
  const x=e.x;
  d.nextClimb=0;
  d.nextDecision=0;
  tick(35);
  assert.equal(d.state,'stalk');
  assert.ok(e.x<x && e.x>p.x);
  assert.equal(p.hp,p.max);
  const roster = require('../tools/enemy-roster.json').enemies;
  assert.equal(roster.filter(v => v.id==='detesta').length,1);
  assert.ok(!roster.some(v => v.id==='silk-queen'));
});

test('All six standing attacks reach the legal body edge on either side of Detesta', () => {
  for (const form of ['normal','fire','ice','storm','magnetic','earth']) {
    for (const side of [-1,1]) {
      const {g,p,d,e,place,tick} = cathedral(form);
      place(555);p.face=side;e.face=-side;e.x=p.x+side*60;
      d.separate();
      assert.equal((e.x-p.x)*side,k.body);
      assert.equal(e.meleeBody,k.meleeBody);
      g.command('attack');tick(38);
      assert.ok(e.hp<e.max,form+' '+side);
      assert.ok(Math.abs(e.x-p.x)>=k.body-1);
      assert.equal(p.hp,p.max);
    }
  }
  const {g,e,tick} = cathedral();
  g.command('attack');tick(38);
  assert.equal(e.hp,e.max);
});

test('Both walls take 40 frames, with a stationary hold, vaulted crossing, warning and grounded return', () => {
  for(const side of [-1,1]){
    const {g,d,e,p,tick,place,until}=cathedral();
    if(side<0)place(1010);
    until('climb',1250);
    assert.ok(g.frame>=1200 && g.frame<=1242);
    assert.equal(d.side,side);
    const start=g.frame, base=e.y;
    tick(39);assert.equal(d.state,'climb');
    tick(1);assert.equal(d.state,'cling');
    assert.ok(e.y>base);
    assert.equal(d.angle,-side*Math.PI/2);
    const x=e.x,y=e.y;
    tick(49);assert.equal(e.x,x);assert.equal(e.y,y);
    until('ceiling',30);
    const entry=e.x;
    tick(5);
    assert.ok(Math.abs((entry-e.x)*side-5*k.speed)<.001);
    assert.equal(d.angle,-side*Math.PI);
    assert.equal(e.y,FLOOR-d.vault(e.x)-k.height);
    until('warning',230);
    assert.equal(e.x,p.x+side*k.body);
    assert.ok((entry-e.x)*side>W*.4);
    const landing=e.x;
    tick(k.warning-1);assert.equal(d.state,'warning');
    tick(1);assert.equal(d.state,'drop');
    until('stalk',k.drop);
    assert.equal(e.x,landing);
    assert.equal(d.angle,0);assert.equal(e.y,mineTop(g.ruins.areaInfo,ruinsLocal(e.x)));
    assert.ok(Math.abs(e.x-p.x)>=k.body-1);
    assert.equal(p.hp,p.max);
    until('climb',900);
    assert.ok(g.frame-start>=1200 && g.frame-start<=1242);
  }
});

test('The 40% transition pushes once for 200 px without damage and speeds up climbs', () => {
  for(const side of [-1,1]){
    const {g,d,e,p,tick,place,until}=cathedral();
    tick(40);place(550);e.x=p.x-side*k.body;d.ground();
    const x=p.x;
    g.applyDamage(e,10,0,side,'hit',0,'normal');
    assert.equal(d.pose()[0],'hit');
    g.applyDamage(e,e.hp-e.max*.4-1,0,side,'hit',0,'normal');
    assert.equal(d.phase,1);
    g.applyDamage(e,1,0,side,'hit',0,'normal');
    assert.equal(d.phase,2);assert.equal(d.state,'shriek');
    tick(k.shriek);
    assert.equal((p.x-x)*side,200);
    assert.equal(p.hp,p.max);
    assert.equal(d.state,'stalk');
    g.applyDamage(e,1,0,side,'hit',0,'normal');
    assert.equal(d.state,'stalk');
    until('climb',750);
    const start=g.frame;
    until('stalk',500);until('climb',750);
    assert.ok(g.frame-start>=720 && g.frame-start<=754);
  }
});

test('A lethal hit on the ceiling lands, dissolves once and releases the room', () => {
  const {g,r,d,e,tick,place,until}=cathedral();
  until('ceiling',1400);
  assert.ok(g.applyDamage(e,e.max,0,1,'hit',0,'normal'));
  assert.equal(e.hp,0);assert.equal(d.pose()[0],'defeat');
  assert.equal(g.visibleEnemies().length,0);
  assert.equal(g.applyDamage(e,10,0,1,'hit',0,'normal'),false);
  tick(k.defeat-1);assert.equal(d.done,false);assert.equal(e.y,e.floorY);
  tick(1);assert.equal(d.done,true);
  place(1065);tick(1);
  assert.equal(r.area,6);assert.equal(r.detesta,null);
});

test('A clear ceiling crossing goes wall to wall and a late dodge changes the landing side safely', () => {
  const {d,e,p,place,until}=cathedral();
  until('ceiling',1400);
  const start=e.x;
  place(700);
  until('warning',230);
  assert.equal(start-e.x,W-2*k.margin);
  place(ruinsLocal(e.x));
  until('stalk',70);
  assert.ok(Math.abs(p.x-e.x)>=k.body);
  assert.ok(Number.isFinite(e.y));
});
