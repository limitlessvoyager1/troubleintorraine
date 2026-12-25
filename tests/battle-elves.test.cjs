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

// Load combat primitives without registering either actor with a level.
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../dist', file), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0], read('bulwark-hippo.js'),
  fs.readFileSync(path.join(__dirname, 'fixtures/battle-elf-arena.js'), 'utf8'),
  '({battleElfTrial, Glade, BulwarkHippo, bulwarkPose, BULWARK_HIPPO, freshActor, bulwarkArt, paintBulwarkHippo, BattleElfWarrior, makeTerrorDactyl, terrorReaction, tickTerrorRider, MAGNETIC_DISARM_WINDUP, BATTLE_ELF_WARRIOR})');
const {battleElfTrial, Glade, BulwarkHippo, bulwarkPose, BULWARK_HIPPO: k, freshActor, bulwarkArt, paintBulwarkHippo, BattleElfWarrior, makeTerrorDactyl, terrorReaction, tickTerrorRider, MAGNETIC_DISARM_WINDUP: MAGNETIC_DISARM_WINDUP_FOR_TEST, BATTLE_ELF_WARRIOR: BATTLE_ELF_WARRIOR_FOR_TEST} = vm.runInNewContext(scripts.join('\n'));

function setup(dx, random = () => 0) {
  const g = new Glade(), p = g.p, events = [];
  g.frame = 100;
  Object.assign(p, {x: 1000 + dx, face: -Math.sign(dx), y: 0, floorY: 0});
  const h = new BulwarkHippo(g, 1000, {left: 0, right: 2200, random, onEvent: e => events.push(e)});
  function tick(n = 1, options) {
    while (n-- > 0) {
      g.frame++;
      g.physics(p, 0, 2200, g.jumpGravity());
      h.tick(options);
      const [pose, frame] = bulwarkPose(h);
      assert.ok(hippo.moves[pose] && Number.isFinite(frame), pose);
    }
  }
  return {g, p, h, tick, events};
}

for (const dir of [-1, 1]) {
  test('Charge locks its line, bypasses guard and throws 450 px, direction ' + dir, () => {
    const {g,p,h,tick} = setup(400 * dir);
    g.input.guard = true;
    tick(30);
    assert.equal(h.state, 'paw');
    assert.equal(h.e.x, 1000);
    tick();
    assert.equal(h.e.x, 1000 + dir * 8);
    tick(32);
    assert.equal(p.hp, 86);
    assert.ok(p.down > g.frame);
    tick(30);
    assert.equal(p.x, 1000 + dir * 850);
    assert.equal(p.y, 0);
  });

  test('A guarded buck pushes exactly 80 px without a launch, direction ' + dir, () => {
    const {g,p,h,tick} = setup(140 * dir);
    g.input.guard = true;
    tick(10);
    assert.equal(p.hp, 100);
    tick();
    assert.equal(p.hp, 95);
    assert.equal(p.vy, 0);
    tick(10);
    assert.equal(p.x, 1000 + 220 * dir);
    tick(24);
    assert.equal(h.state, 'recover');
    tick();
    assert.equal(h.state, 'rest');
    assert.equal(p.hp, 95);
  });

  test('Standing distance preserves sword reach on both sides ' + dir, () => {
    const {g,h,p} = setup(dir * k.body);
    p.x += 600;
    h.place(h.e.x + 600);
    p.move = {dir:-dir};
    assert.ok(h.e.meleeBody > 0);
    assert.ok(g.near(p,h.e,{reach:90,height:110}));
  });
}

test('Horn Buck launches 180 px and permits one descending Air Buck only', () => {
  const {h,p,g,tick} = setup(130);
  tick(11);
  assert.equal(p.hp, 90);
  let peak = 0;
  for (let i = 0; i < 50 && h.state === 'launched'; i++) {
    tick();
    peak = Math.max(peak, p.y);
    if (p.vy > 0) assert.equal(p.hp, 90);
  }
  assert.ok(Math.abs(peak - 180) < 1, String(peak));
  assert.equal(h.state, 'airBuck');
  assert.equal(p.hp, 82);
  assert.ok(p.down > g.frame);
  tick(39);
  assert.equal(h.state, 'airBuck');
  tick();
  assert.equal(h.state, 'rest');
  tick(38);
  assert.equal(p.hp, 82);
  assert.equal(h.state, 'rest');
});

test('Losing reach cancels the buck and its follow-up', () => {
  for (const before of [true,false]) {
    const {h,p,tick} = setup(130);
    tick(before ? 10 : 11);
    p.x = h.e.x + k.airBuck.reach + 1;
    tick(55);
    assert.equal(p.hp, before ? 100 : 90);
    assert.notEqual(h.state, 'airBuck');
  }
});

test('A missed charge ends 250 beyond the target or at the boundary, then skids and rests', () => {
  for (const edge of [1500,2200]) {
    const {h,p,tick} = setup(300);
    h.right = edge;
    tick();
    p.x = 700;
    tick(30 + Math.ceil((Math.min(edge,1550)-1000)/8) - 1);
    assert.equal(h.e.x, Math.min(edge,1550));
    assert.equal(h.state, 'skid');
    tick(7);
    assert.equal(h.e.face,-1);
    tick(42);
    assert.equal(h.state, 'skid');
    tick();
    assert.equal(h.state, 'rest');
    assert.equal(h.e.face, -1);
    tick(k.rest-1);
    assert.equal(h.state, 'rest');
    assert.equal(p.hp, 100);
  }
});

test('Checkpoint protection and get-up grace interrupt attack tells', () => {
  const {g,p,h,tick} = setup(130);
  tick(5);
  tick(8, {protectedUntil:g.frame+9});
  assert.equal(h.state, 'walk');
  p.down = g.frame + 45;
  tick(74);
  assert.equal(h.state, 'walk');
  assert.equal(p.hp, 100);
});

test('Decisions respect probabilities, 20-frame spacing and the two-repeat limit', () => {
  for (const [distance, chance, attack] of [[202,.9,'hornBuck'],[300,.8,'paw']]) {
    const {h,p,tick} = setup(distance, () => chance);
    tick(20);
    assert.equal(h.state,'walk');
    h.random = () => chance - .001;
    p.x = h.e.x + distance;
    tick();
    assert.equal(h.state,attack);
    h.random = () => 0;
    h.decide();
    assert.equal(h.state,attack);
    h.decide();
    assert.equal(h.state,attack==='hornBuck'?'paw':'walk');
  }
});

test('All elements deal normal damage and the hippo stays down at zero HP', () => {
  const {h,tick,events} = setup(400);
  for (const form of ['normal','fire','ice','storm','magnetic','earth']) {
    const hp = h.e.hp;
    h.hurt(10, form);
    assert.equal(h.e.hp, hp - 10);
  }
  h.hurt(h.e.hp);
  assert.equal(h.state, 'slump');
  tick(k.slump);
  assert.equal(h.state, 'down');
  tick(60*60);
  assert.equal(h.state, 'down');
  assert.equal(h.e.hp,0);
  assert.equal(h.e.x,1000);
  assert.deepEqual(events,['bellow','knockedOut']);
});

test('A defeated rider ends the knockout loop with a fade', () => {
  const {h,tick} = setup(300);
  h.hurt(h.e.hp);
  tick(1220);
  tick(31, {riderAlive:false});
  assert.ok(h.done);
  assert.equal(h.e.hp,0);
});

test('Charge cannot steer into a sidestep and never throws a dodging hero', () => {
  const {h,p,g,tick} = setup(300);
  tick(30);
  p.move = {id:'dodge', form:'normal', start:g.frame,def:{windows:[],duration:35}};
  tick(21);
  assert.equal(p.hp,100);
  assert.ok(!h.motion);
  p.x = 800;
  tick(50);
  assert.equal(h.e.x,1550);
  assert.equal(h.state,'skid');
  assert.equal(p.hp,100);
});

function mounted(dx = 200) {
  const s = setup(dx);
  const rider = s.h.attachRider(freshActor(s.h.e.x, 180, s.h.e.face));
  return {...s, rider};
}

for (const dir of [-1, 1]) {
  test('Mounted hit routing, direction ' + dir, () => {
    const {h, rider, p, events, tick} = mounted(dir * 200);
    h.hurt(10);
    h.hurt(10, 'normal', {projectile:true, y:45, dir:-dir});
    assert.equal(h.e.hp, k.hp - 20);
    h.hurt(10, 'fire', {projectile:true, y:165, dir:-dir});
    assert.equal(rider.state,'shieldBlock');
    assert.equal(events.at(-1),'shieldSpark');
    p.y = 130;
    h.hurt(40);
    assert.equal(events.filter(e => e === 'shieldSpark').length,2);
    p.x = h.e.x - 100 * dir;
    h.hurt(40);
    assert.equal(rider.state,'offBalance');
    assert.equal(h.e.hp,k.hp - 20);
    assert.equal(rider.e.hp,180);
    tick(29);
    assert.equal(rider.state,'offBalance');
    tick();
    assert.equal(rider.state,'mounted');
  });

  test('A high dismount lands 150 away facing Reina, direction ' + dir, () => {
    const {h,rider,p,tick} = mounted(400 * dir);
    h.hurt(k.hp);
    assert.equal(rider.state,'dismount');
    const target = {target:rider.e};
    tick(18);
    assert.ok(rider.e.y > 160);
    assert.equal(h.hurt(5,'normal',target),false);
    p.x = h.e.x - dir * 300;
    tick(17);
    assert.equal(rider.vulnerable,false);
    tick();
    assert.equal(rider.e.x,h.e.x + 150 * dir);
    assert.equal(rider.e.y,0);
    assert.equal(rider.e.face,-dir);
    assert.equal(rider.state,'foot');
    assert.ok(h.hurt(5,'ice',target));
    assert.equal(rider.e.hp,175);
  });
}

test('Swipe has 12 tell frames, one hit, knockback and a 120-frame interval independent of the mount', () => {
  const {h,rider,p,g} = mounted(100);
  p.y = 170;
  const step = () => { g.frame++; h.tick(); };
  step();
  assert.equal(h.state,'hornBuck');
  assert.equal(rider.state,'antiAir');
  const start = g.frame;
  while (g.frame < start + 11) step();
  assert.equal(p.hp,100);
  assert.equal(h.state,'recover');
  step();
  assert.equal(p.hp,93);
  assert.ok(p.recoil > 0);
  while (g.frame < start + 119) {
    p.x = h.e.x + 90;
    step();
  }
  assert.equal(p.hp,93);
  assert.equal(rider.state,'mounted');
  step();
  assert.equal(rider.state,'antiAir');
});

test('Swipe respects evasion, checkpoint protection, knockdown grace and rear interruption', () => {
  for (const reason of ['escape','protected','down','rear']) {
    const {h,rider,g,p} = mounted(110);
    p.y = 170;
    h.tick();
    assert.equal(rider.state,'antiAir');
    if (reason === 'escape') p.x += 300;
    if (reason === 'down') p.down = g.frame + 1;
    if (reason === 'rear') h.hurt(20,'normal',{aerial:true,x:h.e.x-20});
    for (let t=0;t<16;t++) {
      g.frame++;
      h.tick({protectedUntil:reason === 'protected' ? 999 : 0});
    }
    assert.equal(p.hp,100,reason);
  }
});

for (const dir of [-1,1]) {
  test('Warrior stays on foot past the old wake timer, direction '+dir, () => {
    const {h,rider,tick,events,p} = mounted(dir*400);
    h.hurt(k.hp);
    tick(36);
    const elf = rider.e.battleElf;
    assert.ok(elf instanceof BattleElfWarrior);
    // Start Reina far away and let the warrior pursue without taking damage.
    p.x = h.e.x + dir*900;
    for (let frame=36; frame<60*60; frame++) {
      tick();
      assert.equal(h.state,'down');
      assert.equal(h.e.hp,0);
      assert.equal(rider.state,'foot');
      assert.equal(rider.e.battleElf,elf);
    }
    assert.deepEqual(events,['bellow','knockedOut','landed']);
    assert.equal(h.hurt(10),false);
    assert.ok(h.hurt(rider.e.hp,'normal',{target:rider.e,dir:rider.e.face}));
    tick(k.fade);
    assert.ok(h.done && elf.done);
  });
}

test('Explicit hitboxes distinguish a low mount hit from a shot aimed at the shield', () => {
  const {h,rider,p} = mounted();
  p.y = 160;
  h.hurt(20,'ice',{target:h.e});
  h.hurt(20,'fire',{target:rider.e,projectile:true,dir:-1});
  assert.equal(h.e.hp,k.hp - 20);
  assert.equal(rider.state,'shieldBlock');
  assert.equal(rider.e.hp,180);
});

test('Rider reaction layers use the correct saddle for every moving mount cell', () => {
  bulwarkArt.manifest = hippo;
  for (const [name,move] of Object.entries(hippo.moves)) bulwarkArt.images.set(name,move);
  const {h,rider,g} = mounted();
  const draws = [];
  const ctx = {save(){},restore(){},scale(){},translate(){},drawImage(move,x,y,w,height) {
    assert.ok(x/w + y/height * move.cols < move.frames);
    draws.push(move);
  }};
  for (const state of ['walk','paw','charge','skid','hornBuck','airBuck','rest']) {
    for (const reaction of ['offBalance','shieldBlock','antiAir']) {
      h.set(state);
      rider.set(reaction);
      draws.length = 0;
      paintBulwarkHippo(ctx,h);
      assert.equal(draws.length,2);
      assert.equal(draws[0].saddle.length,12);
      assert.equal(draws[1],hippo.moves[reaction]);
      g.frame++;
    }
  }
});

function onFoot(distance=90, roll=.99) {
  const g = new Glade(), e = freshActor(1500,180,1), p = g.p;
  Object.assign(p,{x:e.x+distance,y:0,floorY:0,face:-1});
  g.frame = 100;
  const elf = new BattleElfWarrior(g,e,{random:()=>roll});
  function advance(n=1, until=0) {
    for (let i=0;i<n;i++) {
      g.frame++;
      elf.tick(until);
      const [id,frame] = elf.pose();
      assert.ok(warrior.moves[id] && Number.isFinite(frame),id);
    }
  }
  const strike = (dir=-1,projectile=false,form='normal') =>
    g.applyDamage(e,12,0,dir,projectile?'Arrow':'Sword',0,form,0,{projectile});
  return {g,e,p,elf,advance,strike};
}

test('On foot, projectiles spark without counters and a blocked sword triggers a six-frame counter', () => {
  const {e,p,g,elf,advance,strike}=onFoot();
  strike(-1,true);
  assert.equal(e.hp,180);
  assert.equal(elf.state,'block');
  assert.equal(elf.sparkAt,g.frame);
  strike();
  assert.equal(elf.state,'counter');
  advance(5);
  assert.equal(p.hp,100);
  advance();
  assert.equal(p.hp,92);
  advance(10);
  assert.equal(p.hp,92);
});

test('A guarded counter opens the warrior to frontal damage for 30 frames', () => {
  const {g,elf,e,p,advance,strike}=onFoot();
  g.input.guard=true;
  strike();
  advance(6);
  assert.equal(p.hp,96);
  assert.ok(elf.exposed);
  advance(29);
  strike();
  assert.equal(e.hp,168);
  advance();
  assert.ok(!elf.exposed);
  strike(-1,true);
  assert.equal(e.hp,168);
});

test('Five recent blocks lower the shield for 60 frames, old blocks expire', () => {
  const {e,elf,advance,strike}=onFoot();
  for (let i=0;i<4;i++) strike(-1,true);
  advance(180);
  strike(-1,true);
  assert.equal(elf.blocks.length,1);
  for (let i=0;i<4;i++) { advance(30); strike(); }
  assert.equal(elf.state,'tired');
  assert.equal(e.hp,180);
  advance(59);
  strike();
  assert.equal(e.hp,168);
  assert.equal(elf.state,'tired');
  advance();
  strike();
  assert.equal(e.hp,168);
  assert.equal(elf.state,'counter');
});

test('Turning takes ten frames and rear damage is neutral in every form', () => {
  const {e,advance,strike,elf}=onFoot(-80);
  advance(10);
  assert.equal(elf.state,'turn');
  assert.equal(e.face,1);
  advance();
  assert.equal(e.face,-1);
  for(const form of ['normal','fire','ice','storm','earth','magnetic']) strike(-1,false,form);
  assert.equal(e.hp,108);
});

test('Sustained guard triggers a 14-frame bash and breaks an intact guard', () => {
  const {g,elf,p,advance}=onFoot(120);
  g.input.guard=true;
  advance(61);
  assert.equal(elf.state,'guard');
  advance();
  assert.equal(elf.state,'bash');
  advance(13);
  assert.equal(p.guardEnergy,100);
  advance();
  assert.equal(p.hp,94);
  assert.ok(p.guardState.brokenUntil > g.frame);
  assert.equal(p.guardEnergy,0);
});

test('Swipe reaches 200, misses at 201, and a missed bash or any swipe opens for 35 frames', () => {
  for (const [range,move,tell,hp] of [[200,'swipe',16,91],[201,'swipe',16,100],[100,'bash',14,100]]) {
    const {elf,p,advance}=onFoot(range,0);
    advance();
    assert.equal(elf.state,move);
    if(move==='bash')p.x+=60;
    advance(tell-1);
    assert.equal(p.hp,100);
    advance();
    assert.equal(p.hp,hp);
    advance(34);
    assert.ok(elf.exposed);
    advance();
    assert.ok(!elf.exposed);
  }
});

test('Normal choices use 36-frame intervals and cannot attack on consecutive decisions', () => {
  const {elf,advance}=onFoot(90,.29);
  advance();
  assert.equal(elf.state,'bash');
  advance(36);
  assert.equal(elf.state,'guard');
  advance(36);
  assert.equal(elf.state,'bash');
  for(const [x,r,state] of [[110,.3,'guard'],[180,.4,'walk'],[221,.01,'walk']]){
    const a=onFoot(x,r);
    a.advance();
    assert.equal(a.elf.state,state);
  }
});

test('Get-up grace and checkpoint protection cancel tells and suppress counter hits', () => {
  for(const checkpoint of [false,true]){
    const {elf,p,g,advance,strike}=onFoot(100,0);
    advance();
    if(!checkpoint)p.down=g.frame+1;
    const until=checkpoint?g.frame+31:0;
    advance(10,until);
    strike();
    assert.notEqual(elf.state,'counter');
    advance(20,until);
    assert.equal(p.hp,100);
  }
});

test('The hippo rider fights on foot and the two fade together on defeat', () => {
  const {h,tick,rider}=mounted(230);
  h.hurt(k.hp);
  tick(37);
  assert.ok(rider.e.battleElf instanceof BattleElfWarrior);
  assert.equal(rider.e.battleElf.state,'bash');
  h.hurt(500,'ice',{target:rider.e,dir:rider.e.face});
  assert.equal(rider.e.battleElf.state,'defeat');
  tick(30);
  assert.ok(h.done && rider.e.battleElf.done);
});

test('Only opted-in Terror-dactyls hand off to the shared warrior on landing', () => {
  for (const enabled of [false,true]) {
    const g=new Glade();
    const r=g.ruins={areaInfo:{stone:[{left:0,right:1120}]},ledgeTop:()=>0,terrorEnemies:[]};
    g.p.x=1500;
    g.p.floorY=0;
    const mount=makeTerrorDactyl(g,r,enabled?{battleElf:true}:undefined);
    mount.hp=0;
    terrorReaction(g,mount,1);
    const rider=r.terrorEnemies[0];
    assert.ok(!rider.battleElf);
    for(let i=0;i<100&&rider.terror.arrival;i++){g.frame++;tickTerrorRider(g,rider);}
    assert.ok(!rider.terror.arrival);
    assert.equal(rider.battleElf instanceof BattleElfWarrior,enabled);
    if(enabled){
      g.frame++;
      g.applyDamage(rider,10,0,-rider.face,'Sword',0,'normal');
      assert.equal(rider.battleElf.state,'counter');
      assert.equal(rider.hp,rider.max);
      assert.equal(rider.max,165);
    }
  }
});

test('Battle Elves are registered once as unplaced faction enemies with their own art', () => {
  const roster = require('../tools/enemy-roster.json');
  for (const id of ['battle-elf-warrior', 'bulwark-hippo']) {
    const entries = roster.enemies.filter(enemy => enemy.id === id);
    assert.equal(entries.length, 1, id);
    assert.ok(!roster.planned.some(enemy => enemy.id === id));
    const [entry] = entries;
    assert.equal(entry.faction, true);
    assert.equal(entry.factionName, 'Battle Elves');
    assert.equal(entry.placed, false);
    assert.equal(entry.code, 'dist/' + id + '.js');
    assert.equal(entry.brief, 'art-briefs/battle-elf-warrior.md');
    assert.equal(entry.manifest, 'dist/assets/' + id + '/manifest.json');
    for (const file of [entry.code, entry.brief, entry.manifest]) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
    }
  }
});

test('Scripted battle lasts 35–45 seconds from full health through both defeats', () => {
  const {g,h,r,step,events,hits} = battleElfTrial();
  assert.equal(g.p.hp,g.p.max);
  assert.equal(h.e.hp,210);
  assert.equal(r.e.hp,165);
  while (!h.done && g.p.hp > 0 && g.frame < 45*60) {
    step();
    if (h.e.hp && h.state !== 'charge' && g.p.move?.id !== 'dodge' && h.height < 90)
      assert.ok(Math.abs(h.dx) >= k.body - 1e-6, 'standing overlap on frame '+g.frame);
  }
  const attacks = events.filter(([,name]) => /^(paw|hornBuck)\/mounted$/.test(name));
  assert.ok(attacks.length >= 8, 'mounted attacks '+attacks.length);
  const at = name => events.find(event => event[1] === name)?.[0];
  const mounted = at('knockedOut')/60;
  const onFoot = (at('fade/defeat')-at('landed'))/60;
  assert.ok(mounted >= 18 && mounted <= 22, 'mounted seconds '+mounted);
  assert.ok(onFoot >= 15 && onFoot <= 25, 'on-foot seconds '+onFoot);
  assert.ok(h.done && g.frame >= 35*60 && g.frame <= 45*60);
  assert.ok(g.p.hp > 0 && h.e.hp === 0 && r.e.hp === 0);
  assert.ok(at('shieldSpark') < at('knockedOut'));
  assert.ok(at('down/tired') > at('landed'));
  for (const id of ['Hippo','Warrior','Reina']) {
    assert.ok(hits.some(hit => hit[1] === id), id);
  }
});

test('Repeated rear hits and shield fatigue cannot keep the elf facing away', () => {
  for (const tired of [false,true]) {
    const {elf,e,p,strike,advance}=onFoot(90);
    if(tired) for(let i=0;i<5;i++) strike(-1,true);
    p.x=e.x-90;
    strike(1);
    advance(6);
    strike(1);
    advance(5);
    assert.equal(e.face,-1);
    assert.equal(elf.exposed,tired);
    p.x=e.x+90;
    advance(11);
    assert.equal(e.face,1);
  }
});

for (const dir of [-1,1]) {
  test('Hippo leaves head clearance at a wall and stays in sword range '+dir, () => {
    const {h,p,g}=setup(dir*130);
    p.x+=600;
    h.place(h.e.x+600);
    h.set('skid');
    h.separateHero(1450,1750);
    assert.equal(h.dx,dir*202);
    p.move={dir:-dir};
    assert.ok(g.near(p,h.e,{reach:90,height:110}));
    p.move.id='dodge';
    p.x=h.e.x;
    h.separateHero(1450,1750);
    assert.equal(h.dx,0);
  });
}

// Magnetic disarm: Reina rips the sword away and fires it back.
function disarmSetup(distance=200, roll=.99) {
  const s = onFoot(distance, roll), {g,e} = s;
  g.enemies = () => [e].filter(x=>x.hp>0);
  g.looseObjects = [];
  g.gem.type = 'magnetic'; g.gem.begun = g.frame; g.gem.limit = 1e6;
  function step(n=1) {
    for (let i=0;i<n;i++) {
      g.frame++;
      g.updateManipulation();
      for (const q of g.projectiles) if (q.style==='magMetal' && q.life>0) g.updateThrownMetal(q);
      s.elf.tick(0);
      const [id,frame] = s.elf.pose();
      assert.ok(warrior.moves[id] && Number.isFinite(frame),id);
    }
  }
  return {...s, step};
}

test('Magnetism lists the on-foot warrior’s sword and holds it during the struggle', () => {
  const {g,e,elf,step} = disarmSetup();
  const c = g.magneticCandidates().find(c=>c.object===e);
  assert.equal(c?.type,'heldAxe');
  assert.equal(c.label,'Battle Elf’s sword');
  g.startManipulation('test');
  assert.equal(g.manipulation.candidate.object,e);
  step(5);
  assert.equal(elf.state,'tugged');
  assert.ok(elf.armed);
  assert.equal(elf.pose()[0],'hit');
});

test('Once the pull wins the sword is gone for good, and she fires it back point first at high speed', () => {
  const {g,e,elf,step} = disarmSetup();
  g.startManipulation('test');
  step(MAGNETIC_DISARM_WINDUP_FOR_TEST);
  assert.equal(elf.armed,false);
  assert.equal(elf.state,'hit');
  assert.ok(elf.exposed);
  assert.ok(elf.pose()[0].endsWith('Bare'));
  assert.equal(g.magneticCandidates().some(c=>c.object===e),false);
  g.manipulation.release = g.frame;
  step(12);
  const q = g.projectiles.find(q=>q.style==='magMetal');
  assert.ok(q,'sword fired');
  assert.equal(q.steel,'sword');
  assert.ok(q.pointFirst);
  assert.equal(q.speed,BATTLE_ELF_WARRIOR_FOR_TEST.disarm.returnSpeed);
  assert.equal(q.target,e);
  const before = e.hp;
  step(10);
  assert.equal(before-e.hp,BATTLE_ELF_WARRIOR_FOR_TEST.disarm.returnDamage);
  assert.equal(elf.armed,false);
});

test('The returned sword gets past the shield even from the front while guarding', () => {
  const {g,e,elf} = disarmSetup();
  assert.equal(elf.exposed,false);
  g.applyDamage(e,30,340,-1,'Magnetic Sword Return',115,'magnetic');
  assert.equal(e.hp,150);
  g.applyDamage(e,12,0,-1,'Sword',0,'normal');
  assert.equal(e.hp,150,'other frontal hits are still blocked');
});

test('Disarmed, the warrior never swipes, counters with the shield and bashes up close', () => {
  const {g,e,p,elf,step,strike} = disarmSetup(90,0);
  elf.disarmedAt = g.frame;
  step(80);
  assert.notEqual(elf.state,'swipe');
  // Still blocks from the front, then answers with a Shield Counter.
  elf.set('guard');elf.openUntil=elf.tiredUntil=0;
  strike();
  assert.equal(elf.state,'counter');
  assert.equal(elf.spec('counter').name,'Shield Counter');
  assert.equal(elf.pose()[0],'bashBare');
  const hp=p.hp;
  step(10);
  assert.ok(p.hp<hp,'Shield Counter lands');
  // Mid range: walks in rather than swiping.
  const mid = disarmSetup(200,0);
  mid.elf.disarmedAt = mid.g.frame;
  for (let i=0;i<120;i++){ mid.step(); assert.notEqual(mid.elf.state,'swipe'); }
});

test('Shield stops frontal launches. Rear, open and tired hits give 60 attack-free frames', () => {
  for (const face of [1,-1]) for (const bare of [false,true]) {
    const g = new Glade(), e = freshActor(1000,165,face);
    g.frame = 100;
    g.p.x = e.x + face * 110;
    const elf = new BattleElfWarrior(g,e);
    if (bare) { e.hasAxe = false; elf.disarmedAt = 1; }
    const hit = dir => g.applyDamage(e,10,180,dir,'Launcher',200);
    hit(-face);
    assert.equal(e.hp,165);
    assert.notEqual(elf.state,'knockdown');
    hit(face);
    assert.equal(e.hp,155);
    const hp = g.p.hp;
    for (let t=0;t<60;t++) {
      g.frame = 100+t;
      if (t===25) hit(-face);
      elf.tick();
      const [pose,i] = elf.pose();
      assert.equal(pose,(t<12?'fall':t<48?'down':'rise')+(bare?'Bare':''));
      assert.ok(i>=0 && i<12);
      assert.equal(g.p.hp,hp);
    }
    assert.equal(e.hp,145);
    g.frame++;
    elf.tick();
    assert.equal(elf.state,'guard');
    elf.tiredUntil = g.frame+30;
    g.applyDamage(e,10,530,-face,'Magnetic Ground Slam',0,'magnetic');
    assert.equal(elf.state,'knockdown');
    hit(-face);
    elf.hurt(200,face);
    assert.equal(elf.state,'defeat');
  }
});
test('Ordinary damage does not launch an elf during an opening, a drop does',()=>{
  const g=new Glade(),e=freshActor(1000,165,1),elf=new BattleElfWarrior(g,e);
  g.frame=40;elf.openUntil=55;
  g.applyDamage(e,10,150,-1);
  assert.notEqual(elf.state,'knockdown');
  g.applyDamage(e,10,150,-1,'Drop',0,'normal',0,{form:'normal',id:'drop'});
  assert.equal(elf.state,'knockdown');
});
