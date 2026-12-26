const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Use the game entry point, including the shared bleed clock and input routing.
// Only the VM's random stream is controlled. Other test files keep native Math.
const dist = path.resolve(__dirname, '../dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(m => fs.readFileSync(path.join(dist, m[1]), 'utf8'));
scripts.push(html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0]);
const ctx = { Math: Object.create(Math), console };
const { Glade, startReinaBleed, stopReinaBleed } = vm.runInNewContext(
  scripts.join('\n') + '\n;({Glade,startReinaBleed,stopReinaBleed})', ctx);

function room(cityArea = 14, options = {}) {
  ctx.Math.random = () => .9;
  const g = new Glade({start:'aqualis', cityArea, ai:'normal', heroHP:false, ...options});
  const a = g.underwaterTest;
  // Keep the actual placed shark but isolate it from poison and other bites.
  a.enemies = a.enemies.filter(e => e === a.riptide);
  a.x = 560;
  a.y = 280;
  return {g, a, e:a.riptide};
}
function tick(g, n = 1) {
  for (let i = 0; i < n; i++) g.tick();
}
function until(g, done, limit) {
  for (let i = 0; i < limit && !done(); i++) g.tick();
  assert.ok(done(), 'condition not reached within ' + limit + ' ticks');
}
function press(g) {
  g.actionInput('attack', true);
  g.actionInput('attack', false);
}
const tells = {charge:36, ambush:60, deathbite:48};
function attack({a,e}, state, gap = 225) {
  // Last tick of anticipation. The next movement takes the jaws into contact.
  Object.assign(e, {state, started:a.frame - tells[state] + 1,
    face:-1, angle:0, x:a.x + gap, y:a.y - 15});
}
function caught(hp) {
  const r = room();
  r.g.p.hp = hp;
  attack(r, 'deathbite');
  tick(r.g);
  assert.equal(r.e.state, 'hold');
  return r;
}
function cure({g,a}) {
  const m = a.sharkMoss[0];
  a.x = m.x;
  a.y = m.y;
  a.vx = a.vy = 0;
  tick(g);
  assert.equal(g.p.isBleeding, false);
  assert.equal(m.ready - a.frame, 900);
}

test('Placed sharks inhabit both Trench screens and flooded city water, never the airlock', () => {
  for (const part of [0,1]) {
    for (const area of [14,11]) {
      const {g,a,e} = room(area, {cityPart:part, domeShattered:area===11});
      assert.ok(a.wet);
      assert.equal(e.hp, 260);
      tick(g, 3);
      assert.equal(a.enemies.filter(x => x.kind === 'riptideShark').length, 1);
      assert.ok(a.sharkMoss.length);
    }
  }
  const {g,a} = room(0, {domeShattered:true});
  startReinaBleed(g,'Bite');
  ctx.Math.random = () => 0;
  tick(g, 300);
  assert.ok(!a.riptide);
});

test('178 px is swimmable, a 177 px shelf blocks a charge and ends pursuit after 300 ticks', () => {
  const r = room(), {a,e,g} = r;
  a.groundAt = x => a.water + (x < 400 ? 177 : 178);
  a.x = 650;
  a.y = a.water + 90;
  attack(r,'charge');
  e.x = 404;
  e.y = a.y;
  tick(g);
  assert.equal(e.x,404);
  assert.equal(e.state,'turn');
  a.x = 399;
  tick(g);
  assert.equal(e.state,'shallow');
  for (let i=0; i<299; i++) {
    tick(g);
    assert.ok(a.depthAt(e.x)>=178);
    assert.equal(e.state,'shallow');
  }
  tick(g);
  assert.equal(e.state,'leave');
  until(g, () => !a.riptide, 115);
  assert.equal(g.p.hp,100);
});

// Shuffle evenly spaced samples with a fixed seed. This checks the exact
// probability cutoffs without statistical tolerances or flaky random trials.
function rolls() {
  let seed = 0x5a17;
  const values = Array.from({length:60}, (_,i) => i/60);
  for (let i=values.length-1; i>0; i--) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    const j = seed % (i+1);
    [values[i],values[j]] = [values[j],values[i]];
  }
  return values;
}
for (const [id,damage] of [['charge',14],['ambush',28]]) {
  test(id + ' inflicts its base damage and bleeds on 35% of rolls (the shark is an elite)', () => {
    let count = 0;
    for (const roll of rolls()) {
      const r = room();
      attack(r,id);
      ctx.Math.random = () => roll;r.g.statusRandom = () => roll;
      tick(r.g);
      assert.equal(r.g.p.hp,100-damage);
      assert.equal(!!r.g.p.isBleeding,roll < .35);
      if (r.g.p.isBleeding) count++;
    }
    assert.equal(count,21);
  });
}

test('Ambush requires strictly less than half HP and respects the 720-tick cooldown', () => {
  for (const [hp,ready,expected] of [[260,0,'charge'],[130,0,'charge'],[129,2,'charge'],[129,1,'depart']]) {
    const {g,a,e} = room();
    Object.assign(e,{hp,next:1,ambushReady:ready});
    ctx.Math.random = () => 0;
    tick(g);
    assert.equal(e.state,expected);
    if (expected==='depart') assert.equal(e.ambushReady-a.frame,720);
  }
});

test('Each edge gives 60 ticks of warning before the lunge follows the advertised line', () => {
  for (const [side,dx,dy] of [[0,1,0],[1,-1,0],[2,0,1],[3,0,-1]]) {
    const {g,a,e} = room();
    e.hp = 129;
    e.next = 1;
    ctx.Math.random = () => 0;
    until(g, () => e.state==='lurk', 115);
    assert.ok(e.lurk>=240 && e.lurk<=480);
    ctx.Math.random = () => (side+.5)/4;
    tick(g,e.lurk);
    assert.equal(e.state,'ambush');
    assert.equal(e.edge.x, [0,1120,a.x,a.x][side]);
    assert.equal(e.edge.y, [a.y,a.y,a.zone.surface,a.zone.floor][side]);
    const {x,y} = e;
    tick(g,59);
    assert.deepEqual([e.x,e.y,g.p.hp],[x,y,100]);
    tick(g);
    assert.ok(Math.abs(e.x-x-13*dx)<1e-8 && Math.abs(e.y-y-13*dy)<1e-8);
    until(g, () => g.p.hp<100, 49);
    assert.equal(g.p.hp,72);
  }
});

test('Death bite is never first, consecutive, on cooldown or during another bite reaction', () => {
  for (const overrides of [{attacks:0},{last:'deathbite'},{deathReady:2},{hurt:true},{}]) {
    const {g,a,e} = room();
    Object.assign(e,{x:a.x+240,y:a.y,next:1,attacks:1,last:'charge'},overrides);
    if (overrides.hurt) a.hurtUntil=5;
    ctx.Math.random=()=>0;
    tick(g);
    assert.equal(e.state,Object.keys(overrides).length?'charge':'deathbite');
    if (e.state==='deathbite') assert.equal(e.deathReady-a.frame,1200);
  }
});

test('Death bite respects the HP-scaled deadline, carries Reina away, then restores the checkpoint', () => {
  for (const [hp,window] of [[100,90],[26,90],[25,90],[20,72],[10,36],[3,12],[1,12]]) {
    const {g,a,e} = caught(hp);
    assert.equal(e.window,window);
    for (let i=0;i<7;i++) press(g);
    tick(g,window-1);
    assert.equal(e.state,'hold');
    assert.equal(g.p.hp,hp);
    tick(g);
    assert.equal(e.state,'kill');
    assert.equal(g.p.hp,0);
    tick(g,69);
    assert.equal(e.state,'kill');
    assert.ok(!a.ko);
    tick(g);
    assert.ok(a.ko);
    until(g,()=>!a.ko,90);
    assert.equal(a.area,14);
    assert.equal(g.p.hp,g.p.max);
    assert.notEqual(a.riptide,e);
  }
});

test('Eight distinct presses escape even on the last tick, always costing 10 HP, with a 35% bleed chance', () => {
  for (const roll of rolls()) {
    const {g,a,e} = caught(20);
    ctx.Math.random = () => roll;g.statusRandom = () => roll;
    for (let i=0;i<8;i++) g.actionInput('attack',true);
    assert.equal(e.presses,1);
    g.actionInput('attack',false);
    for (let i=0;i<6;i++) press(g);
    tick(g,71);
    assert.equal(e.state,'hold');
    press(g);
    assert.equal(e.state,'escape');
    assert.equal(g.p.hp,10);
    assert.equal(!!g.p.isBleeding, roll < .35);
    if (g.p.isBleeding) assert.ok(e.frenzy);
    assert.equal(e.stun-a.frame,40);
    tick(g,39);
    assert.equal(e.state,'stunned');
    tick(g);
    assert.equal(e.state,'circle');
  }
});

test('Mid-fight bleeding boosts speed by 35%, rounds damage up and shortens attack gaps', () => {
  for (const [id,normal,damage] of [['charge',9,18],['ambush',13,35],['deathbite',6,null]]) {
    const r = room(), {g,a,e} = r;
    attack(r,id,350);
    const start = e.x;
    tick(g);
    assert.equal(start-e.x,normal);
    startReinaBleed(g,'Bite');
    const x=e.x;
    tick(g);
    assert.ok(Math.abs(x-e.x-normal*1.35)<1e-8);
    if (damage) {
      until(g,()=>e.state==='recover',30);
      assert.equal(g.p.hp,100-damage);
      until(g,()=>e.state==='circle',95);
      assert.ok(e.next-a.frame>=50 && e.next-a.frame<=90);
    }
  }
});

test('Moss ends bleeding immediately but frenzy lasts 300 more ticks and renewed bleeding cancels calming', () => {
  for (const refresh of [false,true]) {
    const r=room(), {a,g,e}=r;
    startReinaBleed(g,'Bite');
    cure(r);
    e.next=Infinity;
    tick(g,299);
    assert.ok(e.frenzy);
    if (refresh) startReinaBleed(g,'Bite');
    tick(g);
    assert.equal(e.frenzy,refresh);
    assert.equal(a.sharkMoss[0].ready-a.frame,600);
  }
});

test('Frenzy absorbs interruptions but takes damage, and the front 50 px still stun for 160 ticks', () => {
  for (const id of Object.keys(tells)) for (const frenzy of [false,true]) {
    const r=room(), {g,a,e}=r;
    attack(r,id,155);
    e.y=a.y;
    if (frenzy) startReinaBleed(g,'Bite');
    a.strikeShark('palm',9,135,1);
    assert.equal(e.hp,251);
    assert.equal(e.state,frenzy?id:'hurt');
    attack(r,id,160);
    e.y=a.y;
    a.strikeShark('palm',9,135,1);
    assert.equal(e.state,'stunned');
    assert.equal(e.stun-a.frame,frenzy?160:120);
    a.strikeShark('palm',10,135,1);
    assert.equal(e.hp,227);
    tick(g,frenzy?159:119);
    assert.equal(e.state,'stunned');
    tick(g);
    assert.equal(e.state,'circle');
  }
});

// A bleed lasts 480 ticks. Refresh before expiry to exercise long hunts.
function sustain(g,n) {
  while(n>0) {
    startReinaBleed(g,'Bite');
    const chunk=Math.min(n,400);
    tick(g,chunk);
    n-=chunk;
  }
}
test('Blood scent rolls only after the safe interval and guarantees a single frenzied arrival by tick 720', () => {
  for (const [roll,when] of [[.019,240],[.02,720]]) {
    const {g,a}=room(8);
    ctx.Math.random=()=>roll;
    // Extend one light wound in isolation. A second bite guarantees immediate arrival.
    startReinaBleed(g,'Bite');
    g.p.marshBleed.until=when+120+1;
    tick(g,when-1);
    assert.ok(!a.riptide);
    tick(g);
    const e=a.riptide;
    assert.ok(e.drawn && e.frenzy);
    assert.equal(e.state,'warning');
    tick(g,119);
    assert.equal(e.state,'warning');
    tick(g);
    assert.equal(e.state,'circle');
    assert.deepEqual([...a.enemies],[e]);
  }
});

test('Curing during the warning sends the shark away and blocks replacement for 1,800 ticks', () => {
  const r=room(8), {g,a}=r;
  ctx.Math.random=()=>0;
  sustain(g,240);
  const e=a.riptide;
  cure(r);
  assert.equal(e.state,'lost');
  until(g,()=>!a.riptide,900);
  assert.equal(e.attacks,0);
  assert.equal(a.enemies.length,0);
  sustain(g,1799);
  assert.ok(!a.riptide);
  tick(g);
  assert.ok(a.riptide?.drawn && a.riptide.frenzy);
  assert.notEqual(a.riptide,e);
});

test('Normal and frenzied attack gaps use both ends of their respective ranges', () => {
  for (const [frenzy,low,high] of [[false,90,150],[true,50,90]]) {
    for (const [roll,expected] of [[0,low],[.99999,high]]) {
      const r=room(), {g,a,e}=r;
      if (frenzy) startReinaBleed(g,'Bite');
      attack(r,'charge');
      tick(g);
      assert.equal(e.state,'recover');
      ctx.Math.random=()=>roll;
      until(g,()=>e.state==='circle',80);
      const start=a.frame;
      until(g,()=>e.state!=='circle',high);
      assert.equal(a.frame-start,expected);
    }
  }
});

test('Blood-drawn shark death starts the cooldown at zero HP, including the thrash and fade', () => {
  const {g,a}=room(8);
  ctx.Math.random=()=>0;
  sustain(g,240);
  tick(g,120);
  const e=a.riptide;
  assert.equal(e.state,'circle');
  a.hit(e,e.hp,'combo');
  assert.equal(e.state,'defeat');
  sustain(g,159);
  assert.equal(a.riptide,e);
  tick(g);
  assert.ok(!a.riptide);
  sustain(g,1800-160-1);
  assert.ok(!a.riptide);
  tick(g);
  assert.ok(a.riptide?.drawn);
  assert.equal(a.enemies.length,1);
});

test('Rapid eye strikes count independently without camera shake or restarting the paired swing',()=>{
 const {g,a,e}=caught(100);
 const anchor=[a.x,a.y],impact=a.impactFrame;
 for(let i=0;i<7;i++){
  press(g);
  assert.equal(e.presses,i+1);
  assert.equal(a.impactFrame,impact);
  const pose=ctx.sharkDrawing(e,a.frame);
  assert.equal(pose.name,'deathbite-hold');
  assert.equal(pose.index,3+i);
  tick(g,2);
  assert.deepEqual([a.x,a.y],anchor);
 }
 press(g);
 assert.equal(e.state,'escape');
});

test('Landed bites clear Reina in recovery and stay clear through the turn from all four directions',()=>{
 for(const [id,face,angle] of [['charge',1,0],['charge',-1,0],['ambush',1,0],['ambush',-1,0],
  ['ambush',1,Math.PI/2],['ambush',-1,-Math.PI/2]])for(const frenzy of [false,true]){
  const r=room(),{g,a,e}=r;
  attack(r,id);
  const ux=face*Math.cos(angle),uy=Math.sin(angle);
  Object.assign(e,{face,angle,x:a.x-ux*220,y:a.y-uy*220});
  if(frenzy)startReinaBleed(g,'Bite');
  tick(g);
  assert.equal(e.state,'recover');
  const hp=g.p.hp;
  for(let t=1;t<=e.recovery+40;t++){
   tick(g);
   const dx=e.face*Math.cos(e.angle),dy=Math.sin(e.angle);
   const along=Math.max(-210,Math.min(210,(a.x-e.x)*dx+(a.y-e.y)*dy));
   const clearance=Math.hypot(a.x-e.x-dx*along,a.y-e.y-dy*along);
   if(t>=10)assert.ok(clearance>=90,JSON.stringify({id,face,angle,t,clearance}));
  }
  assert.equal(e.state,'circle');
  assert.ok(hp-g.p.hp<=2);
 }
});
