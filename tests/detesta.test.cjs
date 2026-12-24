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

// Apply the effects at contact, independently of later attack choreography.
function statusRoom(form) {
  const room = cathedral(form);
  room.tick(40);
  return room;
}

test('Queen’s Venom drains ten times at 60 Hz, respecting the floor and unlimited HP', () => {
  for (const [max,hp,locked] of [[100,100,false],[240,240,false],[100,11,false],[100,7,false],[100,100,true]]) {
    const {g,d,p,tick}=statusRoom();
    g.options.heroHP=locked;p.max=max;p.hp=hp;
    assert.ok(d.applyVenom());
    for(let i=1;i<=10;i++){
      const before=p.hp;
      tick(59);
      assert.equal(p.hp,before);
      assert.ok(d.envenomed);
      tick(1);
      const expected=locked?hp:Math.min(hp,Math.max(10,hp-max*.015*i));
      assert.ok(Math.abs(p.hp-expected)<.0001);
    }
    assert.ok(!d.envenomed);
    tick(60);assert.equal(p.hp,locked?hp:Math.min(hp,Math.max(10,hp-max*.15)));
  }
});

test('Venom refreshes one drain clock, cancels all forms and blocks direct and checkpoint activation', () => {
  for(const form of ['normal','ice','fire','storm','magnetic','earth']){
    const {g,d,p,tick}=statusRoom(form);
    assert.equal(g.currentGem(),form);
    assert.ok(d.applyVenom());
    assert.equal(g.currentGem(),'normal');
    tick(49);assert.ok(d.applyVenom());
    g.input.y=-1;tick(1);g.input.y=0;
    assert.equal(g.currentGem(),'normal');
    tick(10);assert.equal(p.hp,98.5);
    tick(588);
    assert.ok(d.envenomed);
    assert.equal(p.hp,85);
    for(const next of ['ice','fire','storm','magnetic','earth']){
      g.activate(next);
      assert.equal(g.currentGem(),'normal');
    }
    tick(1);assert.ok(!d.envenomed);
    g.activate('fire');assert.equal(g.currentGem(),'fire');
  }
});

test('Venom reduces travel and actual sword damage by 30% without changing enemy spacing',()=>{
  for(const poisoned of [false,true]){
    const {g,p,d,e,place,tick}=statusRoom();
    if(poisoned)d.applyVenom();
    const factor=poisoned?.7:1;
    for(const run of [false,true]){
      g.input.run=run;g.input.x=1;
      const x=p.x;
      tick(10);
      assert.ok(Math.abs(p.x-x-(run?352:205)*factor/6)<.001);
    }
    g.input.run=false;g.input.x=0;
    place(450);p.face=1;e.x=p.x+k.body;d.ground();
    g.command('attack');tick(36);
    assert.equal(e.max-e.hp,10*factor);
    assert.equal(e.meleeBody,k.meleeBody);
    assert.ok(e.x-p.x>=k.body-1);
    tick(600);const hp=e.hp;
    g.applyDamage(e,10,0,1,'sword');
    assert.equal(hp-e.hp,10);
  }
});

test('Wrapped interrupts attacks, locks movement and guard, and allows full damage for 120 frames',()=>{
  for(const form of ['normal','ice','earth','magnetic','storm']){
    const {g,d,e,p,tick}=statusRoom(form);
    g.command('attack');assert.ok(p.move);
    const x=p.x;
    g.input.guard=true;
    assert.ok(d.applyWrap());assert.equal(p.move,null);
    g.input.x=1;g.input.run=true;
    assert.equal(g.jump(),false);assert.equal(g.playerMove('combo'),false);
    tick(12);assert.equal(p.x,x);assert.equal(p.y,p.floorY);
    assert.ok(!p.guardState.active);
    assert.ok(g.applyDamage('hero',20,120,-1,'test',0,'normal',0,e));
    assert.equal(p.hp,80);
    tick(107);assert.ok(d.wrapped);assert.equal(x,p.x);assert.equal(e.hp,e.max);
    g.input.guard=false;g.input.x=0;tick(1);
    assert.ok(!d.wrapped);assert.ok(d.breakout);
    g.command('attack');assert.ok(p.move);
  }
});

test('Each new button press removes six frames, repeat and release events remove none',()=>{
  const {g,d,tick,p}=statusRoom();
  assert.ok(d.applyWrap());
  const start=g.frame;
  g.actionInput('attack',true,'pad');
  g.actionInput('attack',true,'pad');
  g.actionInput('attack',false,'pad');
  assert.equal(d.wrap.until-start,114);
  g.actionInput('jump',true,'pad');g.actionInput('jump',false,'pad');
  g.actionInput('attack',true,'keyboard');g.actionInput('attack',false,'keyboard');
  assert.equal(d.wrap.until-start,102);
  g.input.guard=true;tick(4);assert.equal(d.wrap.until-start,96);
  g.input.guard=false;tick(91);assert.ok(d.wrapped);
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.ok(!d.wrapped);assert.equal(p.move,null);assert.ok(!g.chargeGesture);
  assert.equal(p.y,p.floorY);
});

test('Fire burns through in 30 frames, even when activated after capture, and Ice cannot instantly escape',()=>{
  for(const form of ['fire','ice']){
    const {g,d,tick}=statusRoom(form);
    assert.ok(d.applyWrap());
    if(form==='ice'){tick(40);assert.ok(d.wrapped);g.activate('fire');}
    tick(29);assert.ok(d.wrapped);
    tick(1);assert.ok(!d.wrapped);assert.ok(d.breakout.burned);
  }
});

test('Corrosion refreshes eight seconds of increased direct damage but never multiplies venom',()=>{
  const {g,d,e,p,tick}=statusRoom();
  const sounds=[];g.sound=cue=>sounds.push(cue);
  const hit=()=>g.applyDamage('hero',8,0,-1,'test',0,'normal',0,e);
  d.applyVenom();d.applyCorrosion();tick(60);
  assert.equal(p.hp,98.5);assert.ok(sounds.includes('detestaHiss'));
  hit();assert.equal(p.hp,88.5);
  tick(90);d.applyCorrosion();tick(479);
  assert.ok(d.corroded);
  const hp=p.hp;hit();assert.equal(hp-p.hp,10);
  tick(1);assert.ok(!d.corroded);hit();assert.equal(hp-p.hp,18);
});

test('Checkpoint protection, dodging, and starting a new encounter leave no stale effects',()=>{
  const {g,r,d,p,tick}=cathedral('ice');
  assert.equal(d.applyWrap(),false);assert.equal(d.applyVenom(),false);
  assert.equal(d.applyCorrosion(),false);
  tick(40);p.move={id:'dodge'};assert.equal(d.applyWrap(),false);p.move=null;
  d.applyVenom();d.applyWrap();d.applyCorrosion();
  r.enter(g,5);
  assert.notEqual(r.detesta,d);
  assert.ok(!r.detesta.wrapped&&!r.detesta.corroded&&!r.detesta.envenomed);
  g.activate('storm');assert.equal(g.currentGem(),'storm');
  tick(80);assert.equal(p.hp,p.max);
});

test('All six equipped forms have twelve struggling and twelve breaking-free drawings',()=>{
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
    const root=path.join(dist,'assets/reina',form);
    const sheet=require(path.join(root,'manifest.json')).moves.bound;
    assert.deepEqual(sheet.struggle,[0,11]);assert.deepEqual(sheet.release,[12,23]);
    assert.equal(sheet.frames,24);assert.ok(fs.statSync(path.join(root,sheet.file)).size>0);
  }
});

test('Corroded and Wrapped together prevent parry, keep the guard meter and permit lethal hits',()=>{
  const {g,d,p,e,tick}=statusRoom('earth');
  p.face=1;g.input.guard=true;tick(1);
  assert.ok(p.guardState.active);
  const energy=p.guardEnergy;
  assert.ok(d.applyWrap());assert.ok(d.applyCorrosion());
  assert.ok(g.applyDamage('hero',12,0,-1,'swipe',0,'normal',0,e));
  assert.equal(p.hp,p.max-15);
  assert.equal(p.guardEnergy,energy);
  d.applyVenom();
  p.hp=10;tick(60);assert.equal(p.hp,10);
  assert.ok(g.applyDamage('hero',10,0,-1,'swipe',0,'normal',0,e));
  assert.equal(p.hp,0);
  tick(1);assert.ok(!d.envenomed&&!d.wrapped&&!d.corroded);
});

test('Venom reports fractional drain, and never affects an environmental prop or the next room',()=>{
  const {g,d,p,e,r,tick}=statusRoom('fire');
  d.applyVenom();tick(60);
  const q=g.effects.find(f=>f.kind==='number'&&f.which==='hero');
  assert.equal(q.amount,1.5);
  assert.equal(q.label,'−1.5');
  const hp=e.hp;
  g.applyDamage(e,34,0,1,'cart',0,'magnetic',0,{mineProp:true});
  assert.equal(hp-e.hp,34);
  r.enter(g,6);
  assert.equal(r.detesta,null);
  g.activate('ice');assert.equal(g.currentGem(),'ice');
  const left=p.hp;tick(120);assert.equal(p.hp,left);
});
