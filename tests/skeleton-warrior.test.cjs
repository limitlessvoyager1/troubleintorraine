const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../dist/assets/skeleton-warrior');
const manifest = require(path.join(root, 'manifest.json'));

test('Skeleton Warrior guard and movement poses have aligned RGBA body and eye sheets', () => {
  const [width, height] = manifest.cell;
  for (const name of ['idle', 'walk', 'turn', 'block', 'hurt', 'crumble', 'stumble', 'buckle', 'reel']) {
    const move = manifest.moves[name];
    assert.ok(move.frames >= 12, name);
    assert.equal(move.cols, 6);
    assert.equal(move.loop, ['idle', 'walk', 'reel'].includes(name));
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

const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(root, '../..', file), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],
  '({Glade, SkeletonWarrior, SkeletonRaiseController, k:SKELETON_WARRIOR, enemyRadius, enemyHeight})');
const {Glade, SkeletonWarrior, SkeletonRaiseController, k, enemyRadius, enemyHeight} = vm.runInNewContext(scripts.join('\n'));

function setup(face = 1, roll = 0) {
  const g = new Glade({start:'arena', ai:'idle', factions:false});
  const events = [];
  g.frame = 100;
  g.p.x = 1660 + face * k.body;
  g.sound = cue => events.push(cue);
  const w = new SkeletonWarrior(g, 1660, {random:()=>roll, onEvent:name=>events.push(name)});
  g.skeletonWarriors = [w];
  const hit = (element = 'normal', dir = -face, raw = 10, source) =>
    g.applyDamage(w.e, raw, 0, dir, 'test', 0, element, 0, source);
  const advance = n => { for (let i=0; i<n; i++) { g.frame++; w.tick(); } };
  return {w, g, e:w.e, hit, advance, events};
}

test('Shield faces both directions, deflects the fourth hit and opens for exactly 60 ticks', () => {
  for (const face of [-1,1]) {
    const {g,w,e,events,hit,advance} = setup(face);
    assert.ok(g.enemies().includes(e));
    assert.equal(enemyRadius(e),k.meleeBody);
    assert.equal(enemyHeight(e),k.height);
    for (const delay of [0,40,40,39]) { advance(delay); assert.equal(hit(),false); }
    assert.equal(events.filter(x=>x==='statueClang').length,4);
    assert.equal(e.hp,k.hp);
    assert.equal(w.pose()[0],'buckle');
    advance(12);
    assert.equal(w.pose()[0],'reel');
    assert.equal(hit(),true);
    advance(47);
    assert.equal(hit(),true);
    advance(1);
    assert.equal(hit(),false);
    assert.equal(e.hp,k.hp-20);
    assert.equal(hit('normal',face),true);
    assert.equal(hit('physical',0,10,{x:e.x-face*90}),true);
  }
});

test('Old blocks expire individually, even during uninterrupted pressure', () => {
  const {w,hit,advance} = setup();
  for (let i=0;i<4;i++) { hit(); advance(40); }
  assert.equal(w.exposed,false);
  advance(80);
  assert.equal(w.blocks.length,0);
});

test('Elements pass the guard with one affinity adjustment and no rust buildup', () => {
  for (const [form,loss] of Object.entries({storm:15,wind:15,lightning:15,earth:15,fire:5,ice:10,magnetic:10})) {
    const {e,w,hit,events,g} = setup();
    assert.equal(hit(form),true);
    assert.equal(e.hp,k.hp-loss);
    assert.equal(events.includes('RESIST'), form==='fire');
    assert.equal(w.blocks.length,0);
    if (form==='storm') assert.equal(w.stormAt,g.frame);
    if (form==='earth') assert.equal(w.earthAt,g.frame);
  }
});

test('Shamble uses walking time only, stops at body distance and allows a 30-frame stumble punish', () => {
  for (const roll of [0,.99999]) {
    const {w,e,g,advance,hit} = setup(1,roll);
    advance(480);
    const count = roll ? 480 : 300;
    assert.equal(w.stepsLeft,count);
    g.p.x += 900;
    advance(40);
    assert.ok(Math.abs(e.x - 1660 - 205/3*40/60)<.001);
    advance(count-40);
    assert.equal(w.state,'walk');
    advance(1);
    assert.equal(w.pose()[0],'stumble');
    advance(29);
    assert.equal(hit(),true);
    advance(1);
    assert.equal(hit(),false);
    g.p.x = e.x + k.body + .1;
    advance(20);
    assert.equal(w.state,'idle');
    assert.equal(g.p.x - e.x,k.body);
  }
});

test('Game clock drives the 24-frame turn, hurt and final crumble', () => {
  const {g,e,w,hit} = setup();
  g.p.x = e.x - 110;
  g.tick();
  assert.equal(w.state,'turn');
  for(let i=0;i<23;i++) g.tick();
  assert.equal(e.face,1);
  g.tick();
  assert.equal(e.face,-1);
  hit('ice');
  assert.equal(w.pose()[0],'hurt');
  hit('fire',1,1000);
  assert.equal(w.pose()[0],'crumble');
  assert.equal(g.enemies().includes(e),false);
  assert.equal(hit('ice'),false);
});

test('Normal combo from either side hits the guard once per swing and wins in 12–15 seconds', () => {
  for (const face of [-1,1]) {
    const {g,e,events} = setup(face);
    g.p.face = -face;
    let frames = 0;
    while (e.hp && frames < 900) {
      if (!g.p.move) g.playerMove('combo');
      g.advance();
      frames++;
      if (frames === 14) assert.equal(events.filter(x=>x==='statueClang').length,1);
    }
    assert.equal(e.hp,0);
    assert.ok(frames >= 720 && frames <= 900, String(frames));
  }
});

const attacks = [
  ['stab',12,120,5,25], ['slash',18,150,7,35],
  ['lunge',20,240,7,45], ['shove',14,100,3,30]
];
function duel(gap, face = 1, roll = .1) {
  const trial = setup(face, roll);
  const {g,e} = trial;
  g.options.ai = 'live';
  Object.assign(g.p, {face:-face, x:e.x+face*gap, y:0, floorY:0, hp:100, max:100});
  return trial;
}

for (const [id,tell,reach,damage,opening] of attacks) {
  test(id + ' telegraphs, connects once at exact reach, then leaves an opening', () => {
    const move = manifest.moves[id];
    assert.deepEqual(move.tell,[0,4]);
    assert.deepEqual(move.active,[5,7]);
    assert.deepEqual(move.recover,[8,11]);
    assert.equal(move.frames,12);
    for (const face of [-1,1]) for (const extra of [0,1]) {
      const {w,g,e,hit,advance} = duel(reach+extra,face);
      const start = e.x;
      w.begin(id);
      advance(tell-1);
      assert.equal(g.p.hp,100);
      assert.equal(w.pose()[0],id);
      advance(1);
      assert.equal(w.pose()[1],move.hit);
      assert.equal(e.x,start+(id==='lunge'?120*face:0));
      assert.equal(g.p.hp,extra?100:100-damage);
      advance(opening-1);
      assert.equal(g.p.hp,extra?100:100-damage);
      assert.equal(w.pose()[1],11);
      assert.equal(hit(),true);
      advance(1);
      assert.equal(hit(),false);
    }
  });
}

test('Guard breaks only on shove, dodging avoids every attack and Slash reaches high', () => {
  for (const [id,tell] of attacks) {
    for (const defense of ['guard','dodge','jump']) {
      const {w,g,advance} = duel(90);
      w.begin(id);
      advance(tell-1);
      if (defense==='guard') g.input.guard=true;
      if (defense==='dodge') assert.ok(g.playerMove('dodge'));
      if (defense==='jump') g.p.y=145;
      advance(1);
      if (defense==='guard') {
        assert.equal(g.p.guardState.brokenUntil>g.frame,id==='shove');
        if(id!=='shove') assert.equal(g.p.guardState.blockAt,g.frame);
      } else assert.equal(g.p.hp,defense==='jump'&&id==='slash'?93:100);
    }
  }
});

test('Lunge stays on its committed side and respects body spacing', () => {
  const {w,g,e,advance}=duel(150);
  w.begin('lunge');
  advance(20);
  assert.equal(g.p.x-e.x,k.body);
  const other=duel(210);
  other.w.begin('lunge');
  other.advance(16);
  other.g.p.x=other.e.x-40;
  other.advance(4);
  assert.equal(other.g.p.hp,100);
  assert.equal(other.e.face,1);
});

test('Protected, downed and newly recovered players are safe, including during wind-up', () => {
  for(const protect of [g=>g.ruins={protected:g.frame+100},g=>g.p.down=g.frame+20,
    g=>g.p.down=g.frame-1]) {
    const {w,g,e,advance}=duel(120);
    w.begin('stab');
    advance(10);
    protect(g);
    const x=e.x;
    advance(10);
    assert.equal(g.p.hp,100);
    assert.equal(w.state,'walk');
    assert.ok(e.x>x);
  }
});

test('Solo choices respect distance, guard duration, decision gaps and repeated attacks', () => {
  for (const [gap,roll,expected] of [[110,.44,'stab'],[110,.45,'slash'],[110,.75,'idle'],
    [200,.34,'lunge'],[200,.35,'walk'],[261,0,'walk']]) {
    const {w,advance}=duel(gap,1,roll);
    advance(1);
    assert.equal(w.state,expected);
  }
  const {w,g,advance}=duel(90,1,.9);
  g.input.guard=true;
  advance(61);
  assert.equal(w.state,'idle');
  advance(20);
  assert.equal(w.state,'shove');
  const t=duel(90);
  t.advance(1);
  t.advance(12+25+30);
  assert.equal(t.w.state,'idle');
  t.advance(40);
  assert.equal(t.w.state,'stab');
  t.advance(12+25+30+40);
  assert.equal(t.w.state,'idle');
  assert.equal(t.w.history.length,2);
});

function magneticTrial(face = 1, floor = 0) {
  const trial = duel(95,face);
  const {g,w,e} = trial;
  Object.assign(g.gem,{type:'magnetic',begun:g.frame,limit:Infinity});
  w.ground = () => floor;
  e.floorY = e.y = floor;
  w.begin('stab');
  g.actionInput('unique',true);
  assert.equal(g.manipulation?.candidate.type,'armor');
  assert.ok(g.manipulation.candidate.object===e);
  assert.equal(w.pose()[0],'lift');
  return {...trial,ticks:n=>{for(let i=0;i<n;i++)g.tick();}};
}

test('Held Magnetic Manipulation flails, falls, hits once, then recovers from the actual floor',()=>{
  for(const face of [-1,1]){
    const {g,w,e,ticks}=magneticTrial(face,32);
    const x=e.x;
    ticks(24);
    assert.ok(g.manipulation.slam);
    ticks(18);
    assert.ok(e.y>=300);
    assert.equal(e.x,x);
    assert.equal(g.p.hp,g.p.max);
    ticks(4);
    for(let i=0;i<8;i++){
      assert.equal(w.pose()[0],'slam');
      assert.equal(w.pose()[1],i);
      assert.equal(e.hp,k.hp);
      ticks(1);
    }
    assert.equal(e.hp,k.hp*.75);
    assert.equal(e.y,32);
    assert.equal(e.manipulated,false);
    assert.equal(g.manipulation,null);
    assert.equal(w.pose()[1],8);
    assert.ok(g.effects.some(f=>f.kind==='magSlam'));
    ticks(k.impact);
    assert.equal(w.pose()[0],'down');
    ticks(k.down);
    assert.equal(w.pose()[0],'rise');
    ticks(k.rise);
    assert.equal(w.pose()[0],'idle');
    assert.equal(e.down,0);
    assert.equal(e.hp,k.hp*.75);
  }
});

test('Only a lethal Magnetic slam scatters bones, with no glow or further targeting',()=>{
  const {g,w,e,ticks}=magneticTrial();
  e.hp=e.max/4;
  ticks(54);
  assert.equal(e.hp,0);
  assert.equal(w.pose()[0],'scatter');
  assert.equal(manifest.moves.scatter.fx,undefined);
  assert.ok(!g.magneticCandidates().some(c=>c.object===e));
  const other=setup();
  other.hit('magnetic',1,500);
  assert.equal(other.w.pose()[0],'crumble');
});

test('Cancel restores the warrior and early release hurls it into a normal knockdown',()=>{
  const {g,e,w,ticks}=magneticTrial();
  const x=e.x;
  ticks(15);
  g.cancelManipulation();
  assert.equal(e.y,0);
  assert.equal(w.state,'idle');
  assert.equal(e.hp,k.hp);
  assert.equal(e.x,x);
  g.actionInput('unique',true);
  ticks(12);
  g.actionInput('unique',false);
  ticks(1);
  assert.ok(e.magneticCarry);
  assert.equal(w.pose()[0],'lift');
  for(let i=0;i<25&&e.magneticCarry;i++)ticks(1);
  assert.ok(!e.magneticCarry);
  assert.notEqual(e.x,x);
  assert.equal(e.y,e.floorY);
  assert.equal(w.pose()[0],'fall');
  assert.ok(e.hp<k.hp);
});

test('The shield stops physical knockdowns. Heavy, launcher and throw reactions recover on both sides',()=>{
  for(const face of [-1,1])for(const [source,force,launch] of [[{heavy:true},0,0],[{},0,480],[{thrown:true},0,0],[{},525,0],[{earthKnock:true},0,0]]){
    const {g,w,e,advance,hit}=setup(face);
    const strike=dir=>g.applyDamage(e,10,force,dir,'Strike',launch,'normal',0,source);
    assert.equal(strike(-face),false);
    assert.equal(e.down,0);
    assert.equal(strike(face),true);
    assert.equal(w.pose()[0],'fall');
    advance(6);
    if(launch)assert.ok(e.y>0);
    for(let i=0;i<60&&w.state==='fall';i++)advance(1);
    assert.equal(w.pose()[0],'down');
    assert.equal(e.y,e.floorY);
    assert.equal(hit(),true);
    assert.equal(w.pose()[0],'down');
    advance(k.down);
    assert.equal(w.pose()[0],'rise');
    advance(k.rise);
    assert.equal(e.down,0);
    assert.equal(hit(),false);
  }
});

test('All Step 4 sheets share the same anchor, with separate glow only while intact',()=>{
  for(const name of ['lift','slam','fall','down','rise','scatter']){
    const move=manifest.moves[name];
    assert.equal(move.frames,12);
    assert.equal(move.loop,['lift','down'].includes(name));
    assert.equal(move.centerX,move.cell[0]/2);
    assert.equal(move.baseline,325);
    assert.equal(move.airborne.length,name==='lift'?12:name==='slam'?8:0);
    if(name!=='scatter'){
      assert.equal(move.fx,name+'-eyes.png');
      assert.deepEqual(move.cell,move.fxCell);
    }
  }
});

test('Magnetic loss cancels the hold and a lethal hit in midair cannot trigger a second slam',()=>{
  for(const lethal of [false,true]){
    const {g,e,w,ticks,hit}=magneticTrial(1,25);
    ticks(29);
    if(lethal)hit('ice',1,999);
    else g.gem.type='normal';
    ticks(1);
    assert.equal(g.manipulation,null);
    assert.equal(e.y,25);
    assert.equal(e.manipulated,false);
    assert.equal(e.hp,lethal?0:k.hp);
    if(lethal)assert.equal(w.state,'crumble');
    ticks(30);
    assert.ok(!g.effects.some(f=>f.kind==='magSlam'));
  }
});

function raisingTrial(count=1){
  const g=new Glade({start:'arena',ai:'idle',factions:false});
  const boss=new SkeletonRaiseController(g);
  const group=Array.from({length:count},(_,i)=>new SkeletonWarrior(g,1660+200*i,{necromancer:boss}));
  g.skeletonWarriors=group;
  g.p.x=1550;
  g.p.face=1;
  function advance(n){for(let i=0;i<n;i++){g.frame++;for(const w of group)w.tick();}}
  const kill=(w=group[0],source=null)=>g.applyDamage(w.e,1000,0,1,'test',0,'magnetic',0,source);
  return {g,boss,group,w:group[0],advance,kill};
}

test('Controlled skeleton has three lives, exactly 900 waiting frames and a 90-frame cast',()=>{
  const {g,w,boss,advance,kill}=raisingTrial();
  const actor=w.e;
  for(const [i,hp] of [155,124,93].entries()){
    assert.equal(w.life,i+1);
    assert.equal(actor.hp,hp);
    assert.equal(actor.max,hp);
    assert.ok(w.glow && g.enemies().includes(actor));
    actor.frozenUntil=g.frame+2000;
    kill();
    assert.ok(!w.glow && !g.enemies().includes(actor));
    if(i===2)break;
    advance(30);
    assert.equal(w.pose()[0],'pile');
    assert.equal(w.glow,true);
    advance(869);
    assert.equal(boss.target,null);
    advance(1);
    assert.ok(boss.target===w);
    assert.equal(w.pose()[0],'reassemble');
    advance(89);
    assert.equal(actor.hp,0);
    assert.equal(Math.floor(w.pose()[1]),11);
    advance(1);
    assert.equal(w.state,'idle');
    assert.equal(actor.frozenUntil,0);
    assert.equal(boss.target,null);
  }
  assert.equal(w.pose()[0],'dust');
  advance(2000);
  assert.ok(!w.visible && !w.canRaise && !actor.hp);
});

test('Without the Moonveil caster the pile fades permanently and the sockets stay dark',()=>{
  const {w,hit,advance}=setup();
  assert.equal(w.glow,false);
  hit('fire',1,999);
  advance(30);
  assert.ok(w.visible && !w.glow);
  assert.equal(w.state,'pile');
  advance(2000);
  assert.ok(!w.visible && !w.e.hp);
});

test('One heavy or three light hits on the caster end only its current raise, with a 60-tick reel',()=>{
  for(const heavy of [false,true]){
    const {w,group,boss,advance,kill}=raisingTrial(2);
    kill();kill(group[1]);
    assert.equal(boss.hit(true),false);
    advance(901);
    assert.ok(boss.target===w);
    if(!heavy){
      assert.equal(boss.hit(),false);
      assert.equal(boss.hit(),false);
    }
    assert.equal(boss.hit(heavy),true);
    assert.ok(!w.canRaise && !w.glow);
    advance(59);
    assert.equal(boss.target,null);
    advance(1);
    assert.ok(boss.target===group[1]);
    advance(90);
    assert.equal(group[1].life,2);
    assert.equal(w.e.hp,0);
  }
});

test('Caster death collapses a mid-cast skeleton, cancels queued raises and darkens living eyes',()=>{
  const {group,boss,advance,kill}=raisingTrial(3);
  kill();kill(group[1]);advance(989);
  boss.defeat();
  assert.equal(group[0].state,'crumble');
  assert.equal(boss.target,null);
  assert.ok(group.every(w=>!w.glow && !w.canRaise));
  kill(group[2]);advance(1700);
  assert.ok(group.every(w=>!w.e.hp && !w.visible));
});

test('Reina’s charged strike scatters a pile once, without returning it to the enemy list',()=>{
  const {g,w,advance,kill}=raisingTrial();
  kill();advance(400);
  assert.ok(!g.enemies().includes(w.e));
  assert.equal(g.applyDamage(w.e,1,10,1,'light'),false);
  assert.equal(w.raiseAt,900);
  assert.ok(g.playerMove('charge',1));
  for(let i=0;i<30;i++)g.tick();
  assert.equal(w.state,'scatter');
  assert.equal(w.raiseAt,1306);
  advance(w.raiseAt-g.frame-1);
  assert.equal(w.state,'spread');
  advance(1);
  assert.equal(w.state,'reassemble');
  advance(90);
  assert.equal(w.life,2);
});

test('A lethal slam still revives, and striking its bones during the cast resets the wait',()=>{
  const {g,w,kill,boss,advance}=raisingTrial();
  kill(w,{magneticSlam:true});
  advance(30);
  assert.equal(w.state,'spread');
  advance(900);
  assert.equal(w.state,'reassemble');
  assert.equal(g.applyDamage(w.e,5,530,1,'heavy'),true);
  assert.equal(boss.target,null);
  advance(899);
  assert.equal(w.state,'spread');
  advance(91);
  assert.equal(w.e.hp,124);
});

function formation(offsets,{mixed=false,roll=.1,caster=false}={}){
  const g=new Glade({start:'arena',ai:'live',practiceEnemy:mixed?'guard':'both',factions:false});
  g.frame=100;
  g.p.x=1660;
  g.p.face=1;
  const necromancer=caster?new SkeletonRaiseController(g):null;
  const team=g.skeletonWarriors=offsets.map(dx=>new SkeletonWarrior(g,g.p.x+dx,{random:()=>roll,necromancer}));
  const tick=(n=1)=>{
    for(let i=0;i<n;i++){
      g.frame++;
      for(const w of team)w.tick();
      assert.ok(team.filter(w=>w.e.hp&&k.attacks[w.state]).length<=2);
    }
  };
  return {g,team,tick};
}

test('Two attack slots include wind-up and recovery, then pass to waiting warriors',()=>{
  const {team,tick}=formation([-90,90,180,-180]);
  tick();
  assert.deepEqual(team.map(w=>w.state),['stab','stab','walk','walk']);
  assert.equal(team[2].begin('lunge'),false);
  tick(36);
  assert.equal(team[3].begin('lunge'),false);
  tick(4);
  assert.ok(team.slice(2).every(w=>!w.history.length));
  team[0].knockdown();
  team[1].knockdown();
  for(const w of team.slice(2))w.nextDecision=0;
  tick();
  assert.equal(team[2].state,'lunge');
  assert.equal(team[3].state,'lunge');
  tick(20);
  for(const w of team.slice(2))assert.ok(w.gap>=k.body && w.gap<=k.attacks.lunge.reach);
});

test('Shield wall marches in step while a third warrior crosses, turns and flanks from either side',()=>{
  for(const side of [-1,1]){
    const {g,team:[a,b,c],tick}=formation([220,296,372].map(d=>side*d),{roll:.85});
    tick(45);
    assert.ok(a.wall===b && b.wall===a);
    assert.ok(Math.abs(a.e.speed-b.e.speed)<.001);
    assert.equal(a.pose()[1],b.pose()[1]);
    assert.ok(Math.abs(a.e.x-b.e.x)>=k.wallGap-.001);
    assert.equal(c.flank,-side);
    while(c.flank&&g.frame<700){
      assert.equal(c.canCover,false);
      assert.equal(c.history.length,0);
      tick();
    }
    assert.ok(g.frame<700);
    assert.equal(c.state,'turn');
    assert.ok((c.e.x-g.p.x)*side<=-k.body+.001);
    tick(k.turn);
    assert.equal(c.e.face,side);
    assert.equal(a.e.face,-side);
    assert.ok((c.e.x-g.p.x)*(a.e.x-g.p.x)<0);
  }
});

test('A shield intercepts a physical swing once, even on overload, from either direction',()=>{
  for(const side of [-1,1]){
    const {g,team:[w]}=formation([side*80],{mixed:true});
    const ally=g.d;
    ally.x=g.p.x+side*140;
    const hp=ally.hp;
    for(let i=0;i<4;i++){
      const swing={id:'combo',form:'normal',contacts:new Set()};
      for(const victim of i%2?[ally,w.e]:[w.e,ally])
        assert.equal(g.applyDamage(victim,10,0,side,'melee',0,'normal',0,swing),false);
      assert.equal(ally.hp,hp);
      assert.equal(w.e.hp,k.hp);
      assert.equal(w.blocks.length,(i+1)%4);
    }
    assert.equal(w.state,'buckle');
    assert.ok(g.applyDamage(ally,10,0,side,'melee',0,'normal'));
    assert.ok(ally.hp<hp);
  }
});

test('Cover respects direction, range, height, element and the blocker’s condition',()=>{
  for(const mode of ['behind','distance','height','element','down','lifted','dead','turn']){
    const {g,team:[w]}=formation([80],{mixed:true});
    const ally=g.d;
    ally.x=g.p.x+130;
    if(mode==='behind')w.e.face=1;
    if(mode==='distance')ally.x=w.e.x+k.cover+1;
    if(mode==='height')w.e.y=150;
    if(mode==='down')w.knockdown();
    if(mode==='lifted')w.e.manipulated=true;
    if(mode==='dead')w.e.hp=0;
    if(mode==='turn')w.set('turn');
    const before=ally.hp;
    g.applyDamage(ally,10,0,1,'strike',0,mode==='element'?'ice':'normal');
    assert.ok(ally.hp<before,mode);
    assert.equal(w.blocks.length,0);
  }
});

test('Mixed groups close behind shields and reserve stabs for an opening',()=>{
  for(const mode of ['stagger','pinned','broken','recovery']){
    const {g,team:[w],tick}=formation([145],{mixed:true});
    tick(81);
    assert.equal(w.history.length,0);
    assert.ok(w.gap<120 && w.canCover);
    if(mode==='stagger')g.p.stagger=g.frame+60;
    if(mode==='pinned')g.p.mineWeb={};
    if(mode==='broken')g.p.guardState.brokenUntil=g.frame+60;
    if(mode==='recovery')g.p.move={id:'combo',form:'normal',start:g.frame,def:{windows:[{first:3,last:9}]}};
    tick(40);
    assert.equal(w.state,'stab',mode);
  }
});

test('Reviving piles keep the group aggressive, but caster death and player protection override pressure',()=>{
  const {g,team:[a,b],tick}=formation([105,195],{roll:.9,caster:true});
  g.applyDamage(b.e,999,0,1,'defeat',0,'ice');
  tick();
  assert.equal(a.state,'stab');
  g.p.down=g.frame+15;
  tick();
  assert.equal(a.state,'idle');
  a.caster.defeat();
  tick(60);
  assert.equal(a.pressure,false);
  assert.equal(g.p.hp,g.p.max);
  assert.equal(a.history.length,1);
});

test('Checkpoint protection keeps the whole formation walking without attacking or crossing',()=>{
  const {g,team,tick}=formation([100,200,300]);
  g.ruins={protected:g.frame+90};
  tick(80);
  for(const w of team){
    assert.equal(w.history.length,0);
    assert.equal(w.flank,0);
    assert.ok(w.gap>=k.body);
  }
});

test('A full fight keeps two attack slots and reaches both sides from a crowded spawn',()=>{
  const {g,team}=formation([95,95,95]);
  g.options.heroHP=true;
  let seed=5333, peak=0, surrounded=0;
  for(const w of team)w.random=()=> (seed=seed*16807%2147483647)/2147483647;
  const sides=new Set();
  for(let i=0;i<1200;i++){
    g.tick();
    const acting=team.filter(w=>k.attacks[w.state]);
    peak=Math.max(peak,acting.length);
    if(team.some(w=>w.e.x<g.p.x)&&team.some(w=>w.e.x>g.p.x))surrounded++;
    for(const w of acting){
      const spec=k.attacks[w.state];
      if(w.age===spec.tell && w.gap>=0 && w.gap<=spec.reach)sides.add(w.e.face);
    }
  }
  assert.equal(peak,2);
  assert.equal(sides.size,2);
  assert.ok(surrounded>600);
});
