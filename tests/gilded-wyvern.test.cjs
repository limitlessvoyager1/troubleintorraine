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
const gameMath = Object.create(Math);
const {Glade, ruinsWorld:X, GILDED_WYVERN:k, wyvernArt, paintGildedWyvern} =
  vm.runInNewContext(scripts.join('\n') + '\n({Glade,ruinsWorld,GILDED_WYVERN,wyvernArt,paintGildedWyvern})', {Math:gameMath});

function scene(index=1,gem='normal') {
  const g = new Glade({start:'skyscale', skyscaleArea:index, gem});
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
  w.next=Infinity; // isolate the turn and cruising distance from attack decisions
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
  assert.equal(w.meter,48);
  tick(60);
  assert.ok(Math.abs(w.meter-36)<1e-8);
  tick(280);
  assert.equal(w.meter,0);
});

test('Low recovery multiplies both hit amounts and the lurch leaves its clock running', () => {
  const {w,hit,tick}=scene();
  w.recover(50);
  hit('storm'); assert.equal(w.meter,18);
  tick(12); hit('earth'); assert.equal(w.meter,36);
  tick(37); assert.equal(w.state,'recover');
  tick(); assert.equal(w.state,'cruise');
});

test('Threshold, last-hit stun, rise and takeoff have exact durations with full damage throughout', () => {
  // Earth counts like any other element: same hits to fall, same stun.
  for (const [form,n,stun] of [['normal',9,150],['earth',9,150]]) {
    const {e,w,hit,tick}=scene();
    e.face=1; // Reina is behind it, so the get-up leads directly to takeoff.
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
    e.x=X(570); p.x=e.x-dir*90; p.face=dir; e.face=dir;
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

function airScene(id,dir=-1) {
  const room=scene(), {w,p,e}=room;
  p.x=X(dir===-1?398:722); p.face=-dir;
  e.x=p.x-dir*350; e.face=dir; w.side=-dir; w.position();
  if (id) assert.ok(w.begin(id));
  return room;
}

test('Air attacks have full pivoted sheets, jaw anchors and independent RGBA effects', () => {
  for(const name of ['sweepCharge','sweepFire','clipFold','clipDive','clipClimb','orbCharge','orbFire']) {
    const move=art.moves[name];
    assert.deepEqual(move.pivot,[art.centerX,art.centerY]);
    assert.equal(move.airborne.length,12);
    assert.equal(move.bounds.length,12);
    if (/^(orb|sweep)/.test(name)) assert.equal(move.mouth.length,12);
  }
  for(const name of ['beamStart','beamLoop','beamEnd','sparks','scorch','orb','blast','target']) {
    const m=art.projectiles[name], png=fs.readFileSync(path.join(dir,m.file));
    assert.equal(m.frames,12);
    assert.equal(png.readUInt32BE(16),m.cell[0]*6);
    assert.equal(png.readUInt32BE(20),m.cell[1]*2);
    assert.equal(png[25],6);
  }
});

test('Sweep Beam crosses the screen in both directions and only the moving column can strike', () => {
  for (const dir of [1,-1]) {
    const {w,r,tick,p}=airScene('sweep',dir);
    tick(39); assert.equal(w.cast.impact,undefined);
    tick(); assert.equal(w.cast.impact.x,r.scroll+(dir===1?1120:0));
    assert.equal(p.hp,100); // passing through the shaft is safe
    const left=r.scroll;
    const contact=Math.ceil((Math.abs(w.cast.impact.x-p.x)-30)*69/1120);
    tick(contact-1); assert.equal(p.hp,100);
    tick(1); assert.equal(p.hp,88);
    assert.equal(Math.sign(p.recoil),-dir);
    tick(69-contact); assert.equal(w.cast.impact.x,left+(dir===1?0:1120));
    assert.equal(w.scorches.length,60);
    tick(); assert.equal(w.state,'recover');
    tick(59); assert.equal(w.scorches.length,0);
    assert.equal(p.hp,88);
  }
  for (const [dx,y,hit] of [[30,119,true],[31,119,false],[0,120,false]]) {
    const {p,w}=airScene('sweep');
    p.x=X(dx);p.y=y;
    w.sweep(0,k.attacks.sweep);
    assert.equal(p.hp,hit?88:100);
  }
});

test('A timed jump or dodge avoids the ground sparks, a cartwheel passes through Body Clip', () => {
  for (const [id,when,action] of [['sweep',44,'jump'],['sweep',55,'dodge'],['clip',26,'dodge']]) {
    const {g,p,tick}=airScene(id);
    tick(when);
    if(id==='clip')g.input.x=1;
    g.command(action);g.input.x=0;
    tick(70);
    assert.equal(p.hp,100,id+' '+action);
  }
});

test('Body Clip locks on release, leads with the shadow and knocks down only on contact', () => {
  const {p,e,w,tick}=airScene('clip');
  tick(23);
  p.x+=22;
  tick(); const aim=p.x;
  assert.equal(w.cast.target,aim);
  p.x=X(935);
  tick(8); assert.ok(w.cast.shadow<e.x);
  tick(13); assert.equal(e.x,aim);
  assert.equal(w.altitude,83);
  tick(15); assert.equal(p.hp,100);
  assert.ok(e.x<aim);
  assert.equal(w.pose()[0],'clipClimb');
  tick(39); assert.equal(w.altitude,150);
  const x=e.x;
  tick(); assert.ok(Math.abs(e.x-x)<=5);
  const other=airScene('clip');
  other.tick(55);
  assert.equal(other.p.hp,86);
  assert.ok(other.p.down>other.g.frame);
});

test('Orbs diverge, hold a shared release point, and explode there even after Reina leaves', () => {
  const {w,p,tick,g}=airScene('orbs');
  tick(29); assert.equal(w.orbs.length,0);
  p.x+=19; tick();
  assert.equal(w.orbs.length,2);
  const [left,right]=w.orbs,aim=p.x;
  assert.equal(left.target.x,aim);
  assert.equal(left.target,right.target);
  assert.equal(g.projectiles.length,0);
  p.x=X(865); tick(20);
  assert.ok(left.x<aim && right.x>aim);
  assert.equal(left.target.x,aim);
  tick(28); assert.equal(w.orbs.length,1);
  assert.equal(w.blasts[0].x,aim);
  tick(12); assert.equal(w.orbs.length,0);
  assert.equal(w.blasts.length,2);
  assert.equal(w.blasts[1].x,aim);
  assert.equal(p.hp,100);
});

test('Blast center spares a downed Reina, edges stagger for 20 frames and permit a second hit', () => {
  for (const gap of [0,80,81,160,161]) {
    const {w,g,p}=airScene('orbs');
    w.explode(p.x-gap,p.y);
    assert.equal(p.hp,gap>160?100:87);
    if(gap<=80) assert.ok(p.down>g.frame);
    else if(gap<=160) assert.equal(p.stagger-g.frame,20);
    w.explode(p.x-gap,p.y);
    assert.equal(p.hp,gap>160?100:gap<=80?87:74);
  }
  const {w,p,tick}=airScene('orbs');
  tick(90);
  assert.equal(w.orbs.length,0);
  assert.equal(p.hp,87);
});

test('All three casts survive a hit, recover low for the specified duration and reposition for 40 frames', () => {
  for (const [id,tell,active,recovery] of [['sweep',40,70,60],['clip',24,36,40],['orbs',30,24,50]]) {
    const {w,hit,tick,g}=airScene(id);
    tick(tell-3); hit();
    tick(5); assert.equal(w.pose()[0],'hitLurch');
    assert.equal(w.state,id);
    if(id==='sweep') assert.ok(w.cast.impact);
    if(id==='clip') assert.ok(w.cast.target);
    if(id==='orbs') assert.equal(w.orbs.length,2);
    tick(active-3); assert.equal(w.state,id);
    tick(); assert.equal(w.state,'recover');
    assert.equal(w.duration,recovery);
    assert.ok(w.altitude<=150);
    hit(); assert.equal(w.meter,30);
    tick(recovery-1); assert.equal(w.state,'recover');
    withRoll(.9,()=>tick()); // Take the climb branch if a hover slash is available.
    assert.equal(w.state,'cruise');
    assert.equal(w.next-g.frame,40);
    tick(39); assert.equal(w.state,'cruise');
  }
});

test('Automatic choices respect distance, clear ground, protection, fleeing, and the repeat limit', () => {
  try {
    for(const [rolls,want] of [[[.1],'sweep'],[[.8,.1],'orbs'],[[.7,.5],'clip'],[[.7,.9],'cruise']]) {
      const {w,tick}=airScene();
      gameMath.random=()=>rolls.shift()??.99;
      tick(49);assert.equal(w.state,'cruise');
      tick();assert.equal(w.state,want);
    }
    gameMath.random=()=>0;
    const {w,r,tick,g,p}=airScene();
    r.protected=120;
    tick(119);assert.equal(w.history.length,0);
    g.input.run=true;g.input.x=1;
    tick();assert.ok(w.fleeing);assert.equal(w.state,'cruise');
    g.input.run=false;g.input.x=0;
    p.x=X(232); // the boulder blocks a sweep
    tick();assert.equal(w.state,'orbs');
    tick(30);assert.equal(w.orbs.length,2);
    r.protected=g.frame+60;
    tick();assert.equal(w.state,'cruise');assert.equal(w.orbs.length,0);
    const other=airScene('sweep');
    other.tick(210);assert.equal(other.w.state,'sweep');
    other.tick(210);assert.notEqual(other.w.state,'sweep');
    assert.equal(other.w.history.length,2);
  } finally { delete gameMath.random; }
});

function withRoll(value,run) {
  gameMath.random=()=>value;
  try {return run();} finally {delete gameMath.random;}
}
function landed(id,dir=-1) {
  const room=airScene(undefined,dir),{w,e,p,tick}=room;
  assert.ok(w.land());
  withRoll(id==='groundBeam'?.8:.2,()=>tick(30));
  assert.equal(w.state,id);
  assert.equal(Math.abs(e.x-p.x),300);
  return room;
}

test('Ground and hovering attacks use distinct drawings, planted feet and tracked jaws',()=>{
  for(const name of ['groundPlant','groundRear','groundFire','groundRest','wingLeft','wingRight','wingFold',
                     'hoverWingLeft','hoverWingRight','hoverWingFold']) {
    const m=art.moves[name];
    assert.equal(m.frames,12);
    assert.equal(m.bounds.length,12);
    if(name.startsWith('hover')) {
      assert.deepEqual(m.pivot,[art.centerX,art.centerY]);
      assert.equal(m.airborne.length,12);
    } else {
      assert.deepEqual(m.airborne,[]);
      assert.ok(m.bounds.every(b=>b[3]===art.baseline),name);
    }
    if(name.startsWith('ground')) assert.equal(m.mouth.length,12);
  }
  for(const name of ['wingArc','smoke']) assert.equal(art.projectiles[name].frames,12);
});

test('Fourth open decision lands 300 px away, commits once, then respects the landing cooldown',()=>{
  const {g,w,tick,p,e}=airScene();
  withRoll(.95,()=>{
    tick(199); assert.equal(w.state,'cruise');
    tick(); assert.equal(w.state,'land');
    tick(29); assert.equal(w.pose()[0],'land');
    tick(); assert.equal(w.state,'groundBeam');
    assert.equal(e.x-p.x,300);
    const landing=g.frame;
    tick(36+40);assert.equal(w.state,'beamRest');
    tick(69);assert.equal(w.state,'beamRest');
    tick();assert.equal(w.state,'takeoff');
    tick(30);assert.equal(w.state,'cruise');
    assert.equal(w.history.length,1);
    w.next=Infinity;tick(landing+599-g.frame);
    assert.equal(w.land(),false);
    tick();assert.equal(w.land(),true);
  });
});

test('Post-knockdown choice uses facing and range, no third consecutive attack or attack during protection',()=>{
  for(const [gap,roll,expected] of [[-190,.8,'wingSlash'],[-220,.2,'takeoff'],[199,.9,'wingSlash'],
    [300,.49,'wingSlash'],[300,.5,'groundBeam'],[350,.2,'groundBeam'],[700,.2,'groundBeam'],[701,.2,'takeoff']]) {
    const {w,e,p,hit,tick}=scene();
    e.x=X(700);e.face=1;
    for(let i=0;i<9;i++) hit();
    tick(k.fall+150+39);
    assert.equal(w.state,'rise');
    p.x=e.x+gap;
    withRoll(roll,()=>tick());
    assert.equal(w.state,expected,'gap '+gap);
  }
  const {w,r,tick}=airScene();
  r.protected=60;assert.equal(w.land(),false);
  r.protected=0;w.history=['groundBeam','groundBeam'];
  assert.ok(w.land());
  withRoll(.8,()=>tick(30));
  assert.equal(w.state,'takeoff');
});

test('Ground Beam holds its direction and fires for 40 frames, from a 36-frame warning to a 70-frame opening',()=>{
  for(const dir of [-1,1]){
    const {w,p,tick,e,hit}=landed('groundBeam',dir);
    assert.equal(w.pose()[0],'groundPlant');
    tick(12);assert.equal(w.pose()[0],'groundRear');
    hit();tick(23);
    assert.equal(p.hp,100);
    tick();assert.equal(w.pose()[0],'groundFire');
    assert.equal(p.hp,84);assert.equal(Math.sign(p.recoil),dir);
    p.x=e.x-dir*300;hit();tick(39);
    assert.equal(e.face,dir);
    assert.equal(w.pose()[0],'groundFire');
    tick();assert.equal(w.pose()[0],'groundRest');assert.equal(w.duration,70);
    assert.equal(w.meter,0);
    assert.equal(p.hp,84);
    tick(70);assert.equal(w.state,'takeoff');
  }
});

test('Crouching and jumping fail against Ground Beam, a real dodge or getting behind it succeeds',()=>{
  for(const action of ['crouch','jump','dodge','behind']){
    const {w,g,p,e,tick}=landed('groundBeam');
    if(action==='crouch') g.input.y=1;
    if(action==='jump'){tick(16);g.command('jump');}
    if(action==='dodge'){tick(29);g.input.x=1;g.command('dodge');g.input.x=0;}
    if(action==='behind')p.x=e.x+300;
    tick(76-w.age);
    assert.equal(p.hp,['dodge','behind'].includes(action)?100:84,action);
    assert.equal(w.state,'beamRest');
    assert.equal(e.face,-1);
  }
});

test('Two distinct grounded wing strikes advance 60 px each, 20 frames apart, with 45 frames of recovery',()=>{
  for(const dir of [1,-1]){
    const {w,p,e,tick,hit}=landed('wingSlash',dir);
    const origin=e.x;
    tick(17);assert.equal(p.hp,100);
    tick();assert.equal(e.x-origin,60*dir);assert.equal(p.hp,91);
    assert.equal(w.pose()[0],'wingLeft');
    hit();tick(19);assert.equal(p.hp,91);
    tick();assert.equal(e.x-origin,120*dir);assert.equal(p.hp,82);
    assert.equal(w.pose()[0],'wingRight');
    assert.equal(Math.abs(e.x-p.x),254);
    assert.equal(e.meleeBody,144);
    tick(10);assert.equal(w.state,'wingRest');
    tick(44);assert.equal(w.pose()[0],'wingFold');
    tick();assert.equal(w.state,'takeoff');
    tick(30);assert.equal(w.state,'cruise');
  }
  const {p,e,tick}=landed('wingSlash');
  p.x=e.x-403;tick(48);assert.equal(p.hp,100);
});

test('Each wing independently accepts a block or parry and a first parry never cancels the second',()=>{
  for(const [first,second,hp] of [['guard','guard',91],['parry','none',91],['none','parry',91],
                                  ['parry','parry',100],['parry','guard',95.5]]){
    const {w,p,g,tick}=landed('wingSlash');
    for(let i=0;i<48;i++){
      const t=w.age;
      g.input.guard=(first==='guard'||first==='parry'&&t>=14)&&t<20||
        (second==='guard'&&t>=23||second==='parry'&&t>=34);
      tick();
    }
    assert.equal(p.hp,hp,first+'/'+second);
    assert.equal(w.state,'wingRest');
  }
});

test('Low-hover Double Wing Slash stays airborne in place and cannot chain into another slash',()=>{
  for(const [gap,roll,slash] of [[200,.49,true],[201,.1,false],[175,.5,false]]){
    const {w,e,p,tick,hit}=airScene();
    e.x=p.x+gap;const x=e.x;
    w.recover(40);
    withRoll(roll,()=>tick(40));
    if(!slash){assert.equal(w.state,'cruise');continue;}
    assert.equal(w.pose()[0],'hoverWingLeft');
    hit();assert.equal(w.meter,12);
    tick(18);assert.equal(e.x,x);assert.equal(p.hp,91);
    tick(20);assert.equal(e.x,x);assert.equal(p.hp,82);
    assert.equal(w.pose()[0],'hoverWingRight');
    tick(10);assert.equal(w.pose()[0],'hoverWingFold');
    hit();assert.equal(w.meter,30);
    tick(45);assert.equal(w.state,'cruise');
  }
});

test('The original grounded spacing and meleeBody allow sword contact during both ground recoveries',()=>{
  for(const id of ['groundBeam','wingSlash'])for(const dir of [-1,1]){
    const {g,w,p,e,tick}=landed(id,dir);
    tick(w.duration);
    assert.ok(['beamRest','wingRest'].includes(w.state));
    tick(2); // Allow Reina's 12-frame stagger from the second swipe to expire.
    p.x=e.x+dir*100;p.face=-dir;
    tick();assert.equal(Math.abs(e.x-p.x),254);
    assert.equal(e.meleeBody,144);
    g.command('attack');tick(12);assert.ok(e.hp<e.max);
  }
});

// The wyvern has no elemental strength or weakness.
test('No element amplifies damage or the flight meter, in flight or on the ground',()=>{
  for(const form of ['normal','fire','ice','storm','wind','lightning','magnetic','earth']){
    for(const air of [true,false]){
      const {hit,e,w}=air?scene():landed('groundBeam');
      hit(form,20);
      assert.equal(e.max-e.hp,20,form);
      assert.equal(w.meter,air?12:0,form);
    }
  }
});

test('Earth melee and charged projectiles count exactly like Normal form against the wyvern',()=>{
  for(const melee of [true,false]){
    const result={};
    for(const gem of ['normal','earth']){
      const {g,w,p,e,tick}=scene(1,gem);
      p.x=X(350); e.x=p.x+(melee?254:330); w.position();
      w.recover(60);
      if(melee)g.command('attack');
      else g.playerMove('power');
      tick(25);
      result[gem]={meter:w.meter,state:w.state};
    }
    // Melee: identical to Normal. Earth's two charged projectiles: 12 each, x1.5 in a recovery.
    assert.equal(result.earth.meter,melee?result.normal.meter:2*12*1.5);
    assert.notEqual(result.earth.state,'fall');
  }
});

function stormGust(dir=1){
  const room=scene(1,'storm'),{g,r,w,p,e}=room;
  p.x=X(dir===1?350:735); p.face=dir;
  e.x=p.x+dir*330; e.face=-dir; w.side=dir;
  w.next=Infinity; w.position();
  r.windDir=dir; r.gustAt=g.frame;
  g.actionInput('unique',true);
  assert.equal(p.stormEnergy,50);
  return room;
}

test('Storm R2 catches cruising feet from either side once without moving or grounding the Wyvern',()=>{
  for(const dir of [-1,1])for(const low of [false,true]){
    const {w,e,tick}=stormGust(dir),x=e.x;
    if(low)w.recover(60);
    for(let i=0;i<45&&e.hp===e.max;i++)tick();
    assert.equal(e.hp,e.max-.12*e.max);
    assert.equal(w.pose()[0],'hitLurch');
    tick(12);
    assert.equal(e.hp,e.max-.12*e.max);
    assert.equal(w.meter,low?60:40);
    assert.equal(w.state,low?'recover':'cruise');
    assert.equal(e.x,x);
  }
});

test('A high Wyvern clears the wind wall but can still descend into the same wave',()=>{
  const {g,r,w,e}=scene();
  w.altitude=268; w.position();
  r.gale={x:e.x-X(0)-16,y:e.floorY,dir:1,travel:0,hit:new Set()};
  r.pushGale(g);
  assert.equal(e.hp,e.max);
  w.altitude=240; w.position(); r.pushGale(g);
  assert.equal(w.meter,40);
  assert.equal(e.hp,e.max-.12*e.max);
});

test('Earth hits add the same 12 as other hits alongside a Gale Turn',()=>{
  for(const earthLast of [true,false]){
    const {w,hit,tick}=stormGust();
    if(!earthLast){hit('earth'); hit('earth');}
    tick(40);
    if(earthLast){hit('earth'); hit('earth');}
    assert.equal(w.meter,64);
    assert.equal(w.state,'cruise');
  }
});

// Cloudshadow Flats, first solo encounter. Use the same controls for both
// forms and let the ordinary AI, wind, hit stops and spawn protection run.
function fightWyvern(gem,seed) {
  // Hold the form for measurement so late Earth finishes never include Normal damage.
  const g=new Glade({start:'skyscale',skyscaleArea:1,gem,gemTime:'unlimited',arrivalGrace:true});
  const {p}=g,w=g.ruins.wyvern,e=w.e;
  let next=0,airCut=0;
  function control() {
    const dir=Math.sign(e.x-p.x)||p.face,gap=Math.abs(e.x-p.x);
    const {state,age}=w,ground=p.y<=p.floorY+.1&&p.vy===0;
    const opening=['stun','rise','wingRest','beamRest','takeoff','recover','hoverRest','fall','land'].includes(state);
    g.input.x=0; g.input.guard=false;
    if(g.hitstopFrames>0)return;
    if(ground&&!p.move&&(gap>252||p.face!==dir))g.input.x=dir;
    if(state==='wingSlash'){
      g.input.guard=age>=7&&age<43;
      return;
    }
    if(state==='groundBeam'&&age>=23&&age<76){
      if(!p.move&&age<34)g.command('dodge');
      return;
    }
    if(state==='clip'&&age>20&&age<54){
      if(ground&&!p.move&&age>=24)g.command('dodge');
      return;
    }
    if(!ground){
      if(airCut&&g.frame>=airCut){g.command('attack');airCut=0;}
      return;
    }
    if(p.move||p.face!==dir||g.frame<next)return;
    if(opening&&gap<=282){
      g.command('attack'); next=g.frame+8;
    }else if((state==='sweep'&&age>=30&&age<53)||(state==='cruise'&&gap<=254)){
      g.input.x=0; g.command('jump'); airCut=g.frame+14; next=g.frame+35;
    }else if((state==='orbs'&&age>=26)||(state==='sweep'&&age>72)||(opening&&gap>420)){
      g.command('shot'); next=g.frame+22;
    }
  }
  // Seed the game sandbox only. Count elapsed 60 Hz frames from the first
  // input to the killing blow, excluding the final fade and the next spawn.
  gameMath.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  try {
    for(let frame=1;frame<=60*40;frame++){
      control();
      g.advance();
      assert.ok(p.hp>0,'Reina fell during the timing run');
      if(!e.hp){
        assert.equal(g.currentGem(),gem);
        assert.equal(w.state,'defeat');
        return frame;
      }
    }
    assert.fail('Wyvern still alive after 40 seconds');
  } finally { delete gameMath.random; }
}

// Earth has no advantage against the wyvern, so both forms share one target.
for(const [gem,min,max] of [['normal',20,25],['earth',20,25]]){
  test(`Solo Wyvern median in ${gem} falls within ${min}–${max} seconds`,t=>{
    // A dive, a long-range cast and a voluntary landing give different openings.
    const times=Array.from({length:24},(_,i)=>fightWyvern(gem,1+i*7919)).sort((a,b)=>a-b);
    const mid=times.length/2;
    const median=(times[mid-1]+times[mid])/2/60;
    t.diagnostic(`${gem} median over ${times.length} fights = ${median.toFixed(2)} s`);
    assert.ok(median>=min&&median<=max,`${gem} median ${median} s`);
  });
}
