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

function cathedral(gem = 'normal', combat = true) {
  const g = new Glade({start:'mines', minesArea:5, ai:'live', gem, gemTime:'unlimited'});
  const r = g.ruins, d = r.detesta, e = d.e, p = g.p;
  // Isolate traversal and status clocks from random attack selection.
  if (!combat) d.chooseAttack = () => null;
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
    const {g,d,e,p,tick,place,until}=cathedral('normal',false);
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
    const {g,d,e,p,tick,place,until}=cathedral('normal',false);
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
  const {g,r,d,e,tick,place,until}=cathedral('normal',false);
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
  const {d,e,p,place,until}=cathedral('normal',false);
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
  const room = cathedral(form,false);
  room.r.antidotes=[];   // keep knockback from carrying Reina onto an antidote herb
  room.tick(40);
  return room;
}

test('Queen’s Venom is the shared Venom: 1% every half second, never wears off, keeps 10% and respects unlimited HP', () => {
  for (const [max,hp,locked] of [[100,100,false],[240,240,false],[100,11,false],[100,7,false],[100,100,true]]) {
    const {g,d,p,tick}=statusRoom();
    g.options.heroHP=locked;p.max=max;p.hp=hp;
    assert.ok(d.applyVenom());
    for(let i=1;i<=10;i++){
      tick(30);
      const expected=locked?hp:Math.min(hp,Math.max(max*.1,hp-max*.01*i));
      assert.ok(Math.abs(p.hp-expected)<.0001,`${max} ${hp} tick ${i}: ${p.hp}`);
    }
    tick(1200);assert.ok(d.envenomed);
  }
});

test('Venom forces Normal form once, never stacks, and Reina can change form again (Fire doesn’t cure it)', () => {
  for(const form of ['normal','ice','fire','storm','magnetic','earth']){
    const {g,d,p,tick}=statusRoom(form);
    assert.equal(g.currentGem(),form);
    assert.ok(d.applyVenom());
    assert.equal(g.currentGem(),'normal');
    tick(29);assert.ok(d.applyVenom());tick(1);
    assert.equal(p.hp,p.max-1);
    g.activate('fire');assert.equal(g.currentGem(),'fire');
    tick(30);assert.ok(d.envenomed);assert.equal(p.hp,p.max-2);
  }
});

test('Venom halves Reina’s sword damage and doubles the damage she takes, without changing travel or spacing',()=>{
  for(const poisoned of [false,true]){
    const {g,p,d,e,place,tick}=statusRoom();
    if(poisoned)d.applyVenom();
    const factor=poisoned?.5:1;
    for(const run of [false,true]){
      g.input.run=run;g.input.x=1;
      const x=p.x;
      tick(10);
      assert.ok(Math.abs(p.x-x-(run?352:205)/6)<.001);
    }
    g.input.run=false;g.input.x=0;
    place(450);p.face=1;e.x=p.x+k.body;d.ground();
    g.command('attack');tick(36);
    assert.equal(e.max-e.hp,10*factor);
    assert.equal(e.meleeBody,k.meleeBody);
    assert.ok(e.x-p.x>=k.body-1);
    const hp=p.hp;g.applyDamage('hero',8,0,-1,'test',0,'normal',0,e);
    assert.equal(hp-p.hp,8/factor);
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

test('Corrosion refreshes eight seconds of increased direct damage but never multiplies the venom drain',()=>{
  const {g,d,e,p,tick}=statusRoom();
  const sounds=[];g.sound=cue=>sounds.push(cue);
  const hit=()=>g.applyDamage('hero',8,0,-1,'test',0,'normal',0,e);
  d.applyCorrosion();tick(60);
  assert.equal(p.hp,p.max);assert.ok(sounds.includes('detestaHiss'));
  hit();assert.equal(p.hp,p.max-10);
  tick(90);d.applyCorrosion();tick(479);
  assert.ok(d.corroded);
  const hp=p.hp;hit();assert.equal(hp-p.hp,10);
  tick(1);assert.ok(!d.corroded);hit();assert.equal(hp-p.hp,18);
  d.applyCorrosion();assert.ok(d.applyVenom(),'venom applies');const before=p.hp;tick(31);assert.equal(before-p.hp,1);
});

test('Checkpoint protection, dodging and a new encounter leave no stale effects, and venom lasts until an antidote herb',()=>{
  const {g,r,d,p,tick}=cathedral('ice');
  assert.equal(d.applyWrap(),false);assert.equal(d.applyVenom(),false);
  assert.equal(d.applyCorrosion(),false);
  tick(40);p.move={id:'dodge'};assert.equal(d.applyWrap(),false);p.move=null;
  d.applyVenom();d.applyWrap();d.applyCorrosion();
  r.enter(g,5);
  assert.notEqual(r.detesta,d);
  assert.ok(!r.detesta.wrapped&&!r.detesta.corroded);
  assert.ok(r.detesta.envenomed,'venom follows Reina until it is cured');
  g.activate('storm');assert.equal(g.currentGem(),'storm');
  assert.equal(r.antidotes.length,2);
  const herb=r.antidotes[0];p.x=herb.x;p.y=p.floorY=herb.y;tick(1);
  assert.ok(!r.detesta.envenomed);assert.equal(herb.ready,g.frame+900);
  const hp=p.hp;tick(80);assert.equal(p.hp,hp);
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

test('Venom reports its drain, never weakens an environmental prop, and follows Reina into the next room',()=>{
  const {g,d,p,e,r,tick}=statusRoom('fire');
  d.applyVenom();tick(30);
  const q=g.effects.find(f=>f.kind==='number'&&f.which==='hero');
  assert.equal(q.amount,1);
  const hp=e.hp;
  g.applyDamage(e,34,0,1,'cart',0,'magnetic',0,{mineProp:true});
  assert.equal(hp-e.hp,34);
  r.enter(g,6);
  assert.equal(r.detesta,null);
  g.activate('ice');assert.equal(g.currentGem(),'ice');
  const left=p.hp;tick(120);assert.equal(p.hp,left-4);
});

function fight(distance=275, dir=-1) {
  const room=cathedral('normal',true);
  const {r,d,p,e,place}=room;
  r.protected=0;
  e.x=ruinsWorld(dir===1?315:805);e.face=dir;d.ground();
  place(ruinsLocal(e.x)+dir*distance);p.face=-dir;
  d.nextDecision=Infinity;
  return room;
}

test('All ten attack sheets and three independent effects have twelve drawings',()=>{
  const names=['snap1','snap2','snap3','snap4','crouch','leap','dive','cross','web','acid'];
  for(const id of [...names,'silkBall','acidCone','acidPool']){
    const m=moves[id]??art.projectiles[id];
    const [w,h]=m.cell??art.cell;
    const png=fs.readFileSync(path.join(dir,m.file));
    assert.equal(m.frames,12);
    assert.equal(png.readUInt32BE(16),w*m.cols);
    assert.equal(png.readUInt32BE(20),h*2);
    assert.equal(png[25],6);
    if(m.bounds)for(const [x,y,r,b] of m.bounds){
      assert.ok(x>=4&&y>=4&&r<=w-4);
      if(['leap','dive'].includes(id))assert.ok(b<baseline);
      else assert.equal(b,baseline);
    }
  }
});

test('Pincers steps 30 pixels four times with 16 frames between contacts, even under attack',()=>{
  for(const dir of [-1,1]){
    const {g,p,d,e,tick}=fight(275,dir);
    const x=e.x;
    assert.ok(d.attack('pincers'));
    tick(17);assert.equal(p.hp,100);
    for(let i=0;i<4;i++){
      g.applyDamage(e,1,0,-dir,'Sword',0,'normal');
      assert.equal(d.pose()[0],'snap'+(i+1));
      tick(1);
      assert.equal((e.x-x)*dir,30*(i+1));
      assert.equal(p.hp,[95,90,85,78][i]);
      if(i<3)tick(15);
    }
    assert.ok(p.recoil*dir>0);
    assert.equal(d.state,'open');
    tick(39);assert.equal(d.state,'open');tick(1);
    assert.equal(d.state,'stalk');
    assert.equal(d.nextDecision,g.frame+30);
    assert.ok(d.distance>=k.body);
    assert.equal(e.meleeBody,182);
  }
});

test('A held guard halves three snaps then breaks on the fourth, from either side',()=>{
  for(const dir of [-1,1]){
    const {g,p,d,tick}=fight(275,dir);
    g.input.guard=true;d.attack('pincers');
    tick(50);
    assert.equal(p.hp,92.5);
    assert.ok(p.guardEnergy>0);
    tick(16);
    assert.equal(p.hp,85.5);
    assert.equal(p.guardEnergy,0);
    assert.ok(p.guardState.brokenUntil>g.frame);
  }
});

test('Leaping Slash locks on takeoff, caps floor range, lands once and gives 45 frames to counter',()=>{
  for(const distance of [410,600]){
    const {p,d,e,tick,place}=fight(distance);
    d.attack('slash');tick(23);assert.equal(d.pose()[0],'crouch');
    tick(1);assert.equal(d.action.mark,e.x-Math.min(distance,450));
    tick(23);assert.equal(d.pose()[0],'leap');assert.equal(p.hp,100);
    tick(1);assert.equal(d.pose()[0],'cross');
    assert.equal(p.hp,distance===410?88:100);
    assert.equal(e.y,e.floorY);
    place(170);tick(44);assert.equal(d.state,'open');tick(1);
    assert.equal(d.state,'stalk');
  }
  const {p,d,tick,place}=fight(400);
  d.attack('slash');tick(25);place(190);tick(23);assert.equal(p.hp,100);
});

test('Leaping Slash can be blocked or dodged at landing',()=>{
  for(const guard of [true,false]){
    const {g,p,d,tick}=fight(350);
    g.input.guard=guard;
    d.attack('slash');tick(41);
    if(!guard)g.command('dodge');
    tick(7);assert.equal(p.hp,guard?94:100);
  }
});

test('Silk flies at nine pixels per frame, beats guard without damage and starts a close follow-up',()=>{
  const {p,d,g,tick}=fight();
  g.input.guard=true;d.attack('web');
  tick(21);assert.ok(!d.ball);
  tick(1);
  const {x,y}=d.ball;tick(1);
  assert.ok(Math.abs(Math.hypot(d.ball.x-x,d.ball.y-y)-9)<.0001);
  for(let i=0;!d.wrapped&&i<30;i++)tick(1);
  assert.ok(d.wrapped);
  assert.equal(p.hp,100);
  assert.equal(d.wrap.until-g.frame,120);
  assert.equal(d.state,'pincers');
  tick(18);assert.equal(p.hp,95);
});

test('A dodged silk ball gives a 30 frame opening and never snares from behind',()=>{
  const {p,d,g,tick}=fight();
  d.attack('web');tick(27);
  g.command('dodge');tick(24);
  assert.equal(d.state,'open');
  assert.ok(!d.wrapped);tick(1);
  assert.equal(d.state,'stalk');
  tick(10);assert.equal(p.hp,100);
  assert.ok(!d.wrapped);
});

test('The wall and vault both support a locked dive or a downward silk shot followed by a drop',()=>{
  for(const id of ['slash','web'])for(const wall of [true,false]){
    const {p,d,e,tick,until}=fight(645);
    d.climbs=wall?1:0;
    d.side=1;d.set('approach');
    d.chooseAttack=above=>above?id:null;
    until('cling',100);tick(49);
    if(!wall)until('ceiling',30);
    until(id,52);
    assert.equal(d.action.above,true);
    if(id==='slash'){
      tick(24);assert.equal(d.action.mark,p.x);
      assert.equal(d.pose()[0],'dive');
      tick(24);assert.equal(p.hp,88);
    }else{
      tick(22);assert.ok(d.ball.vy<0&&d.ball.vx<0);
      assert.equal(d.state,'drop');
      tick(100);assert.ok(d.wrapped);
    }
    assert.equal(d.angle,0);assert.equal(e.y,e.floorY);
  }
});

test('Acid Spray ignores guard, hits once, pushes 260 px and corrodes for eight seconds',()=>{
  for(const dir of [-1,1]){
    const {g,p,d,tick}=fight(275,dir);
    g.input.guard=true;
    const x=p.x;
    d.attack('acid');tick(23);
    assert.ok(!d.corroded);tick(1);
    assert.equal(p.hp,92);
    assert.equal(d.acidUntil-g.frame,480);
    tick(13);
    assert.equal((p.x-x)*dir,260);
    assert.equal(p.hp,92);
    tick(38);assert.equal(d.state,'open');tick(1);
    assert.equal(d.state,'stalk');
  }
});

test('Acid misses outside its cone and through a dodge, leaving three one-percent puddle ticks',()=>{
  for(const dodge of [true,false]){
    const {g,p,d,e,tick,place}=fight(dodge?275:500);
    d.attack('acid');tick(19);
    if(dodge)g.command('dodge');
    tick(21);assert.equal(p.hp,100);assert.ok(!d.corroded);
    if(dodge)continue;
    const pool=d.pools[0];
    place(ruinsLocal(pool.x));
    d.nextDecision=Infinity;
    tick(43);assert.equal(p.hp,100);
    tick(1);assert.equal(p.hp,99);
    place(80);e.x=pool.x;d.ground();
    d.nextDecision=Infinity;tick(60);
    assert.equal(e.hp,e.max*.99);
    tick(60);assert.equal(e.hp,e.max*.98);
    assert.equal(d.pools.length,0);
  }
});

test('Combat decisions respect protection, the get-up buffer, phase changes and the repeat limit',()=>{
  const {g,r,p,d,e,tick}=fight();
  r.protected=20;d.nextDecision=0;
  tick(16);assert.equal(d.state,'stalk');
  p.down=30;tick(43);assert.equal(d.state,'stalk');
  assert.ok(!d.attack('web'));tick(1);
  d.nextDecision=g.frame;tick(1);
  assert.ok(['pincers','acid','grab','bite'].includes(d.state));
  g.applyDamage(e,1500,0,1,'Sword',0,'normal');
  assert.equal(d.phase,1);
  for(let i=0;i<200&&d.phase===1;i++)tick(1);
  assert.equal(d.state,'shriek');assert.equal(d.phase,2);
  d.previous=d.last='web';
  assert.equal(d.chooseAttack(true),'slash');
  assert.ok(!d.attack('web'));
});

test('Pausing the AI during a tell preserves each attack and its scheduled contact',()=>{
  for(const id of ['pincers','slash','web','acid']){
    const {g,d,tick}=fight();
    d.attack(id);tick(8);
    g.options.ai='idle';tick(90);
    assert.equal(d.age,8);
    assert.ok(moves[d.pose()[0]]);
    g.options.ai='live';tick(k[id].tell-8);
    if(id==='slash')assert.ok(Number.isFinite(d.action.mark));
    if(id==='web')assert.ok(d.ball);
    if(id==='acid')assert.ok(d.corroded);
    if(id==='pincers')assert.equal(g.p.hp,95);
  }
});

test('Rush and ankle lunge lead into four paired phases in each of the six outfits',()=>{
  for(const id of ['rush','lunge','pin','bite','lift','stab']){
    const m=moves[id];
    assert.equal(m.frames,12);
    assert.equal(m.cols,6);
    assert.equal(m.loop,false);
    if(['rush','lunge'].includes(id))continue;
    assert.ok(m.paired&&m.reinaX>art.centerX&&m.reinaX<width);
    for(const form of ['normal','fire','ice','storm','magnetic','earth']){
      const png=fs.readFileSync(path.join(dir,m.file.replace('{form}',form)));
      assert.equal(png[25],6);
      assert.equal(png.readUInt32BE(16),width*6);
      assert.equal(png.readUInt32BE(20),height*2);
    }
  }
  assert.equal(moves.bite.hit,k.bite.hit);
  assert.equal(moves.stab.hit,k.grab.hit);
});

test('Venom Rush has 20 tell frames, travels at most 360 px and respects guard and dodge',()=>{
  for(const dir of [-1,1]){
    const {d,e,tick,p}=fight(620,dir),x=e.x;
    d.attack('bite');tick(19);
    assert.equal(e.x,x);assert.equal(d.pose()[0],'rush');
    tick(18);assert.equal((e.x-x)*dir,360);
    assert.equal(d.state,'open');assert.equal(p.hp,100);
    for(const guard of [true,false]){
      const {g,p,d,tick}=fight(275,dir);
      g.input.guard=guard;d.attack('bite');tick(18);
      if(!guard)g.command('dodge');
      tick(20);
      assert.equal(p.hp,guard?96:100);
      assert.ok(!d.paired&&!d.envenomed);
      assert.equal(d.state,'open');
    }
  }
});

test('An unguarded rush knocks Reina down for a struggling pin, then bites once and releases on the ground',()=>{
  for(const dir of [-1,1]){
    const {g,p,d,tick,until,e}=fight(445,dir);
    d.attack('bite');until('pin',38);
    assert.equal(p.hp,92);assert.ok(p.down>g.frame);
    assert.equal(d.pose()[0],'pin');assert.ok(!d.envenomed);
    assert.equal(g.command('attack'),false);g.input.guard=true;
    tick(36);assert.equal(d.pose()[0],'bite');
    assert.ok(!p.move&&!p.guardState.active);
    tick(23);assert.equal(p.hp,92);
    tick(1);assert.equal(p.hp,74);assert.ok(d.envenomed);
    assert.ok(p.snakeVenom);
    tick(24);assert.equal(d.state,'open');assert.ok(!d.paired);
    assert.equal(p.y,p.floorY);
    assert.ok(Math.abs((p.x-e.x)*dir-(moves.bite.reinaX-art.centerX)*332/432)<.001);
    tick(49);assert.equal(d.state,'open');tick(1);
    assert.equal(d.state,'stalk');
    assert.ok(d.distance>=k.body);assert.equal(e.meleeBody,182);
  }
});

test('Grab and Stab ignores guard, suspends Reina by the ankles, and completes through hits and input',()=>{
  for(const dir of [-1,1]){
    const {g,p,d,tick,until,e}=fight(275,dir);
    g.input.guard=true;d.attack('grab');
    tick(25);assert.ok(!d.paired);assert.equal(p.hp,100);
    until('lift',10);assert.ok(d.paired);
    tick(44);assert.ok(p.y-p.floorY>85);
    g.applyDamage(e,130,0,-dir,'Returning projectile',0,'normal');
    g.input.x=dir;g.activate('ice');
    for(const action of ['jump','dodge','attack','power','shot'])g.command(action);
    assert.ok(!p.move&&!p.leap);assert.equal(g.currentGem(),'normal');
    tick(4);assert.equal(d.pose()[0],'stab');assert.equal(p.hp,100);
    tick(17);assert.ok(!d.envenomed);tick(1);
    assert.equal(p.hp,70);assert.ok(d.envenomed);
    g.input.x=0;tick(18);
    assert.equal(d.state,'open');assert.equal(p.y,p.floorY);
    assert.ok(Math.abs((p.x-e.x)*dir-(moves.stab.releaseX-art.centerX)*332/432)<.001);
    tick(59);assert.equal(d.state,'open');tick(1);
    assert.equal(d.state,'stalk');
    assert.ok(d.distance>=k.body);
  }
});

test('Ankle catches miss a dodge or a jump, and stay committed to the tell direction',()=>{
  for(const action of ['jump','dodge','cross']){
    const {d,tick,g,p,place}=fight();
    d.attack('grab');tick(21);
    if(action==='cross')place(970);
    else g.command(action);
    tick(21);
    assert.equal(d.state,'open',action);assert.equal(p.hp,100);
    assert.ok(!d.paired&&!d.envenomed);
  }
});

test('Both pairing sequences use the caught outfit until release and venom cancels all elemental forms',()=>{
  for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const id of ['bite','grab']){
    const {g,d,p,until,tick}=fight();
    g.activate(form);p.transform=null;
    assert.ok(d.attack(id));until(id==='bite'?'pin':'lift',40);
    assert.equal(d.grip.form,form);
    tick(k[id].hold+k[id].ticks*k[id].hit);
    assert.equal(g.currentGem(),'normal');
    assert.ok(d.envenomed);assert.equal(d.grip.form,form);
    until('open',25);assert.ok(!d.grip&&p.hp<100);
  }
});

test('Far silk contact leads straight into a bite, with an eight-second cooldown shared by both moves',()=>{
  const {g,d,p,tick,until}=fight(458);
  d.attack('web');until('bite',70);
  assert.ok(d.wrapped);const start=g.frame;
  until('pin',40);assert.equal(p.hp,92);assert.ok(!d.wrapped);
  until('open',85);assert.ok(d.envenomed);
  until('stalk',51);d.nextDecision=Infinity;d.nextClimb=Infinity;
  tick(start+479-g.frame);
  assert.ok(!d.attack('grab'));assert.ok(!d.attack('bite'));
  tick(1);assert.ok(d.attack('grab'));
});

test('A lethal returning hit cannot cancel an ankle capture, and defeat leaves no hold behind',()=>{
  const {g,d,p,e,tick,until}=fight();
  d.attack('grab');until('lift',36);
  g.applyDamage(e,e.max,0,1,'Returning shot',0,'normal');
  tick(66);assert.equal(p.hp,70);assert.ok(d.envenomed);
  tick(18);assert.equal(d.state,'defeat');assert.ok(!d.paired);
  assert.equal(p.y,p.floorY);
});

test('The wall margin holds on both sides without making a corner immune to either capture',()=>{
  for(const dir of [-1,1])for(const id of ['bite','grab']){
    const {d,e,p,place,until}=fight(275,dir);
    place(dir>0?W-29:36);
    e.x=p.x-dir*k.body;d.ground();
    d.attack(id);until(id==='bite'?'pin':'lift',40);
    assert.ok(ruinsLocal(e.x)>=k.margin&&ruinsLocal(e.x)<=W-k.margin);
    assert.equal(e.meleeBody,k.meleeBody);
    assert.ok(!d.attack('pincers'));
    until('open',85);
    assert.equal(p.hp,id==='bite'?74:70);
  }
});

function webRoom(){
  const room=fight();
  room.d.nextTrap=0;
  assert.ok(room.d.attack('trap'));
  return {...room,q:room.d.trap};
}

test('The four Web Trap poses, sacs and five strand effects each have a complete sheet',()=>{
  for(const key of ['weave','ascend','powerSlash','dazed','eggSac','strand-still',
      'strand-vibrating','strand-frozen','strand-burning','strand-shattering']){
    const m=moves[key]??art.projectiles[key], [w,h]=m.cell??art.cell;
    assert.equal(m.frames,12,key);
    const png=fs.readFileSync(path.join(dir,m.file));
    assert.equal(png[25],6,key);
    assert.equal(png.readUInt32BE(16),w*m.cols,key);
    assert.equal(png.readUInt32BE(20),h*Math.ceil(12/m.cols),key);
  }
});

test('Web Trap needs a 40 s cooldown, a grounded 20% roll, and an intervening move',()=>{
  const {d,g}=fight();
  assert.equal(d.nextTrap,g.frame+2400);
  assert.equal(d.attack('trap'),false);
  g.frame=d.nextTrap;
  const math=vm.runInNewContext('Math',context), random=math.random;
  try{
    math.random=()=>.1999;
    assert.equal(d.chooseAttack(),'trap');
    assert.notEqual(d.chooseAttack(true),'trap');
    math.random=()=>.2;
    assert.notEqual(d.chooseAttack(),'trap');
    d.last='trap';
    assert.equal(d.attack('trap'),false);
    d.last='slash';
    assert.ok(d.attack('trap'));
    assert.equal(d.nextTrap,g.frame+2400);
    assert.equal(d.attack('trap'),false);
  }finally{math.random=random;}
});

test('Every Web Trap layout spans the room and leaves a standing lane across the sloping floor',()=>{
  for(let i=0;i<48;i++){
    const {q,place}=webRoom();
    assert.ok(q.lines.length>=6&&q.lines.length<=8);
    for(const l of q.lines){
      assert.ok(l.dx&&l.dy);
      assert.ok(Math.abs(l.dx)===W||Math.max(l.y,l.y+l.dy)===FLOOR-105);
    }
    for(let x=36;x<=W-29;x++){
      place(x);q.contact();
      assert.ok(!q.touched,'blocked at '+x);
    }
  }
});

test('Detesta leaves through the ceiling, becomes untargetable and drops real mine enemies from separate sacs',()=>{
  const {g,r,d,e,q,tick}=webRoom();
  assert.equal(d.pose()[0],'weave');
  tick(60);assert.equal(d.pose()[0],'ascend');
  tick(48);assert.equal(q.stage,'wave');
  assert.ok(d.absent&&!g.enemies().includes(e));
  g.applyDamage(e,5000,0,1,'strike');
  assert.equal(e.hp,e.max);
  assert.equal(q.wave.length,1);
  assert.ok(q.wave[0].hatch);
  assert.ok([3,4].includes(q.remaining));
  g.command('shot');tick(30);
  assert.ok(!q.touched);
  assert.equal(new Set(q.wave.map(v=>v.hatch.slot)).size,q.count);
  tick(37);
  assert.equal(q.wave.length,q.count);
  assert.equal(q.wave.filter(v=>v.hollow).length,1);
  assert.equal(q.wave.filter(v=>v.weaver).length,q.count-1);
  assert.ok(q.wave.every(v=>!v.hatch&&r.mineEnemies.includes(v)&&g.enemies().includes(v)));
});

function pluck({q,p,place}){
  const l=q.lines.find(l=>Math.abs(l.dx)===W);
  p.y=l.y+(p.x-l.x)*l.dy/l.dx-80;
  q.contact();
  place(530);
}

test('Body contact twangs once, hits through guard or dodge exactly 40 ticks later, and keeps survivors',()=>{
  for(const defense of ['guard','dodge']){
    const room=webRoom(),{g,d,e,p,q,tick}=room,sounds=[];
    g.sound=cue=>sounds.push(cue);
    tick(108);pluck(room);
    assert.equal(q.stage,'signal');
    assert.equal(q.lines.filter(l=>l.mode==='vibrating').length,1);
    tick(31);
    if(defense==='guard')g.input.guard=true;
    else g.command('dodge');
    tick(8);
    if(defense==='dodge')assert.equal(p.move?.id,'dodge');
    assert.equal(p.hp,p.max);
    assert.equal(d.pose()[0],'powerSlash');
    tick(1);
    assert.equal(p.hp,p.max*.8);
    assert.equal(q.stage,'return');
    assert.equal(sounds.filter(v=>v==='detestaTwang').length,1);
    assert.equal(q.wave.length,q.count);
    tick(24);
    assert.equal(d.trap,null);
    assert.equal(d.state,'stalk');
    assert.ok(q.wave.every(v=>v.hp>0&&g.enemies().includes(v)));
    d.nextTrap=0;d.last='pincers';
    assert.equal(d.trapReady,false);
    g.applyDamage(e,9000,0,1,'strike');
    assert.equal(d.state,'defeat');
    assert.ok(q.wave.filter(v=>v.weaver).every(v=>v.scatter===g.frame&&!v.hp));
    assert.ok(q.wave.find(v=>v.hollow).hp>0);
  }
});

test('Clearing untouched gives 90 dazed frames and a legal standing sword hit on either side',()=>{
  for(const x of [420,700]){
    const {q,d,g,e,p,tick,place}=webRoom();
    tick(175);
    for(const v of q.wave)g.applyDamage(v,10000,0,1,'strike',0,'normal');
    place(x);tick(1);
    assert.equal(q.stage,'return');
    assert.ok(!q.touched);
    tick(24);
    assert.equal(q.stage,'dazed');
    assert.equal(q.lines.length,0);
    assert.equal(d.distance,275);
    assert.equal(e.meleeBody,182);
    p.face=Math.sign(e.x-p.x);
    assert.equal(p.face,x===420?1:-1);
    g.command('attack');tick(38);
    assert.ok(e.hp<e.max);
    tick(51);assert.equal(d.pose()[0],'dazed');
    tick(1);assert.equal(d.trap,null);
    assert.equal(d.state,'stalk');
  }
});

test('Frozen silk shatters silently, burning silk never signals, and paused clocks stay aligned',()=>{
  const room=webRoom(),{q,tick,g}=room;
  tick(108);
  const l=q.lines[2];
  for(const v of q.lines)q.change(v,v===l?'frozen':'burning');
  g.options.ai='idle';tick(55);
  assert.equal(q.age,0);assert.equal(q.wave.length,1);
  assert.equal(l.at,g.frame);
  g.options.ai='live';pluck(room);
  assert.equal(l.mode,'shattering');
  assert.ok(!q.touched);
  tick(10);assert.equal(q.wave.length,2);
  assert.equal(q.stage,'wave');
});

test('The first phase-two sweep catches all six outfits on either side and always finishes',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const dir of [-1,1]){
  const {g,d,e,p,place,tick,r}=cathedral(form);
  r.protected=0;e.hp=e.max*k.threshold-1;e.x=ruinsWorld(dir===1?315:805);d.ground();
  place(dir===1?610:510);
  tick(1);assert.equal(d.state,'shriek');
  tick(k.shriek+1);assert.equal(d.state,'execution');
  tick(63);assert.ok(!d.paired);
  tick(1);assert.equal(d.state,'cocoon');assert.equal(d.grip.form,form);
  assert.equal(g.command('attack'),false);
  tick(83);assert.equal(p.hp,100);
  for(let i=1;i<=8;i++){
   tick(i===1?1:18);assert.equal(p.hp,100-3*i);
  }
  tick(42);assert.equal(d.state,'pin');
  tick(60);assert.equal(p.hp,58);assert.ok(d.envenomed);
  assert.equal(g.currentGem(),'normal');
  tick(24);assert.ok(!d.paired);assert.equal(d.nextExecution-g.frame,1800);
 }
});

test('Three gaps, shifting middle, sixty winded frames and shrinking timers',()=>{
 const {d,g,tick,place}=fight();
 d.chooseAttack=()=>null;d.nextClimb=Infinity;
 let last;
 for(const [index,seconds] of [30,24,18,12,12].entries()){
  d.beginExecution();
  assert.notEqual(d.gaps[1][0],last);last=d.gaps[1][0];
  const [a,b]=d.gaps[index%3];place((a+b)/2);
  tick(64);assert.equal(d.state,'open');assert.equal(d.snares.length,4);
  assert.equal(d.nextExecution-g.frame,seconds*60);
  tick(59);assert.equal(d.state,'open');tick(1);assert.equal(d.state,'stalk');
  tick(359);assert.equal(d.snares.length,4,JSON.stringify([index,ruinsLocal(g.p.x),ruinsLocal(d.e.x),d.state,d.snares]));tick(1);assert.equal(d.snares.length,0);
 }
});
test('Missed floor webs wrap on later contact without a second execution',()=>{
 const {d,tick,place}=fight();place(100);d.beginExecution();tick(64);
 place(300);tick(1);assert.ok(d.wrapped);assert.ok(!d.paired);assert.equal(d.snares.length,3);
});
test('Lethal executions deliver the bite before defeat and release the pair',()=>{
 const {d,p,tick,place}=fight();place(310);p.hp=7;
 d.beginExecution();tick(64+252+59);assert.ok(d.paired&&p.hp>0);
 tick(1);assert.equal(p.hp,0);assert.ok(!d.paired);
});
test('A timed dodge clears the sweep but landing on silk still wraps Reina',()=>{
 const {d,g,tick,place}=fight();place(285);d.beginExecution();tick(59);
 g.command('dodge');tick(5);
 assert.equal(d.state,'open');assert.ok(!d.paired&&!d.wrapped);
 for(let i=0;i<50&&!d.wrapped;i++)tick(1);
 assert.ok(d.wrapped);
});

test('Idle freezes the sweep, the suspended pair and the strand expiry clock',()=>{
 for(const x of [108,293]){
  const {d,g,place,tick}=fight();place(x);d.beginExecution();tick(25);
  g.options.ai='idle';tick(100);assert.equal(d.age,25);
  g.options.ai='live';tick(39);tick(24);
  const remaining=d.snares[0]?.until-g.frame;
  g.options.ai='idle';tick(90);assert.equal(d.age,24);
  if(x===108)assert.equal(d.snares[0].until-g.frame,remaining);
  else assert.ok(d.paired);
 }
});
test('A lethal hit on the queen during suspension cannot cancel the bite',()=>{
 const {d,g,p,e,place,tick}=fight();place(301);d.beginExecution();tick(170);
 g.applyDamage(e,e.hp+100,0,1,'sword');
 assert.equal(e.hp,0);assert.equal(d.state,'cocoon');
 tick(230);assert.equal(d.state,'defeat');assert.ok(!d.paired);assert.equal(p.hp,58);
});
test('The new checkpoint starts without a grip, execution timer or missed silk',()=>{
 for(const x of [108,301]){
  const {d,g,place,tick}=fight();place(x);d.beginExecution();tick(90);
  g.ruins.enter(g,5);
  const fresh=g.ruins.detesta;
  assert.notEqual(fresh,d);assert.equal(fresh.executions,0);
  assert.equal(fresh.snares.length,0);assert.ok(!fresh.paired);
 }
});

test('Step 8: ice arrows knock Detesta off both walls and vault, with 90 punishable frames',()=>{
 for(const side of [-1,1])for(const target of ['cling','ceiling']){
  const {g,d,e,p,place,tick,until}=cathedral('ice',false);
  place(side===1?335:785);p.face=side;
  tick(40);d.side=side;e.x=ruinsWorld(side===1?W-k.margin:k.margin);d.ground();
  d.base=e.y;d.set('climb');until(target,130);
  g.command('shot');until('knockdown',50);
  assert.equal(d.pose()[0],'knockdown');
  tick(24);assert.equal(d.state,'flail');assert.equal(d.pose()[0],'flail');
  const hp=e.hp;g.applyDamage(e,10,0,side,'Ice',0,'ice');assert.equal(e.hp,hp-15);
  tick(89);assert.equal(d.state,'flail');tick(1);
  assert.equal(d.state,'stalk');assert.equal(e.y,e.floorY);assert.equal(d.angle,0);
 }
});

test('Step 8: damage multipliers and a wall shot with no ice do not trigger a false fall',()=>{
 for(const form of ['normal','ice','fire','storm','magnetic','earth']){
  const {g,d,e}=fight();
  d.set('cling');
  g.applyDamage(e,20,0,1,'Test',0,form,0,{earthMove:form==='earth'});
  assert.equal(e.max-e.hp,form==='ice'?30:form==='earth'?10:20,form);
  if(form==='earth')assert.ok(g.effects.some(q=>q.kind==='number'&&q.label==='RESIST  −10'));
  assert.equal(d.state,form==='ice'?'knockdown':'cling');
 }
});

test('Step 8: Ice R2 measures 300 px to the nearest point and shatters at five seconds',()=>{
 const {q,d,g,p,tick,place}=webRoom();
 place(500);g.activate('ice');p.transform=null;tick(108);
 q.lines=[300,301,-150].map(dx=>({mode:'still',x:p.x+dx,y:p.y-25,dx:0,dy:390}));
 g.actionInput('unique',true);
 assert.deepEqual(q.lines.map(l=>l.mode),['frozen','still','frozen']);
 const l=q.lines[0];g.frame+=299;q.contact();assert.equal(l.mode,'frozen');
 g.frame++;q.contact();assert.equal(l.mode,'shattering');assert.ok(!q.touched);
 assert.equal(d.trap,q);
});

test('Step 8: a real Fire combo burns touching silk and intercepts the web ball',()=>{
 for(const side of [-1,1]){
  const {q,d,g,p,place,tick}=webRoom();
  place(520);g.activate('fire');p.transform=null;p.face=side;tick(108);
  q.lines=[75,-200].map(dx=>({mode:'still',x:p.x+side*dx,y:p.y,dx:0,dy:260}));
  d.ball={x:p.x+side*90,y:p.y+70,vx:0,vy:0,at:g.frame};
  g.command('attack');tick(18);
  assert.equal(q.lines[0].mode,'burning');assert.equal(q.lines[1].mode,'still');
  assert.equal(d.ball,null);assert.ok(!q.touched&&!d.wrapped);
 }
});

test('Step 8: Fire clears residual webs, Ice makes them safe to break, ordinary shots pass live silk',()=>{
 for(const form of ['fire','ice']){
  const {g,p,d,place,tick}=fight();
  place(108);g.activate(form);p.transform=null;d.beginExecution();tick(64);
  d.silkBox('normal',W,W+300,p.y,p.y+120);assert.equal(d.snares.length,4);
  g.actionInput('unique',true);
  if(form==='fire')assert.equal(d.snares.length,2);
  else{
   assert.equal(d.snares.filter(s=>s.frozen!=null).length,2);
   place(220);tick(1);assert.equal(d.snares.length,3);assert.ok(!d.wrapped);
   d.silkBox('normal',W,W+45,0,100);assert.equal(d.snares.length,2);
  }
 }
});

test('Step 8: Fire and Ice double near and medium venom odds with a 60/40 split and shared lockout',()=>{
 const math=vm.runInNewContext('Math',context),original=math.random;
 try{
  for(const form of ['fire','ice','normal','earth','storm','magnetic'])for(const dist of [275,410]){
   const {g,d,p}=fight(dist);g.activate(form);p.transform=null;
   const biased=['fire','ice'].includes(form);
   const counts={bite:0,grab:0};
   for(let i=0;i<100;i++)for(let j=0;j<10;j++){
    let first=true;math.random=()=>{if(first){first=false;return (i+.5)/100;}return (j+.5)/10;};
    const id=d.chooseAttack();if(id in counts)counts[id]++;
   }
   const expected=(dist===275?400:250)*(biased?2:1);
   assert.equal(counts.bite+counts.grab,expected);
   if(biased)assert.equal(counts.bite,expected*.6);
   assert.ok(d.attack('bite'));g.frame+=479;
   assert.ok(!d.venomReady);assert.ok(!['bite','grab'].includes(d.chooseAttack()));
   g.frame++;assert.ok(d.venomReady);
  }
 }finally{math.random=original;}
});
test('Step 8: active sweep sectors respond to Fire and Ice, without opening an escape after capture',()=>{
 for(const form of ['fire','ice']){
  const {g,d,p,place,tick}=fight();place(285);g.activate(form);p.transform=null;
  d.beginExecution();tick(61);g.actionInput('unique',true);tick(3);
  assert.equal(d.state,'open');assert.ok(!d.paired);assert.ok(d.snares.length<4);
 }
 const {g,d,place,tick}=fight();place(285);d.beginExecution();tick(64);
 assert.ok(d.paired);g.actionInput('unique',true);assert.ok(!d.pulse);
});

test('Step 8: frozen balls stop and shatter on contact, projectiles, or expiry',()=>{
 for(const reason of ['touch','shot','expiry']){
  const {g,p,d,tick}=fight();g.activate('ice');p.transform=null;
  d.ball={x:p.x+125,y:p.y+86,vx:-9,vy:0,at:g.frame};
  g.actionInput('unique',true);
  const b=d.ball,initial=b.x;
  tick(12);assert.equal(b.x,initial);
  if(reason==='touch')p.x=b.x;
  if(reason==='shot')d.silkBox('normal',b.x-5,b.x+5,b.y-5,b.y+5);
  if(reason==='expiry'){g.frame=b.frozen+299;d.tickBall();assert.equal(d.ball,b);}
  tick(1);assert.equal(d.ball,null);assert.ok(!d.wrapped);
 }
});
test('Step 8: the queen’s physical strikes bypass elemental resistance without changing unrelated enemy damage',()=>{
 const {g,d,p,tick}=fight();g.activate('earth');p.transform=null;
 d.attack('pincers');tick(18);assert.equal(p.hp,95);
});
test('Step 8: a Fire projectile burns the crossed strand without consuming the projectile',()=>{
 const {q,d,g,p,tick}=webRoom();tick(108);
 q.lines=[{mode:'still',x:p.x+210,y:p.y,dx:0,dy:200}];
 const shot={form:'fire',x:p.x+180,y:p.y+95,speed:1200,dir:1,life:24};
 g.projectiles.push(shot);d.silkAttacks();
 assert.equal(q.lines[0].mode,'burning');assert.equal(shot.life,24);assert.ok(!q.touched);
});
test('Step 8: a low launcher on sloped ground aims up only at an attached queen ahead',()=>{
 for(const side of [-1,1]){
  const {g,d,e,p,tick,place}=cathedral('ice',false);
  tick(40);place(side===1?335:785);p.face=side;
  const x=p.x+side*53,y=p.y+115;
  assert.equal(d.arrowSlope(x,y,side),null);
  d.side=side;e.x=ruinsWorld(side===1?W-k.margin:k.margin);
  d.ground();d.base=e.y;d.set('climb');tick(40);
  assert.equal(d.arrowSlope(x,y,-side),null);
  const slope=d.arrowSlope(x,y,side);
  assert.ok(slope>0);
  const q={x,y,dir:side,fromX:x,fromY:y,queenSlope:slope,form:'ice',style:'iceArrow',
   speed:1050,damage:10,name:'Ice Arrow',hits:new Set(),life:60};
  while(q.life>0)g.updateIceArrow(q);
  assert.equal(d.state,'knockdown');assert.equal(e.hp,e.max-15);
 }
});

test('The tuned boss and hatchlings use encounter health without changing ordinary mine enemies',()=>{
 const {q,d,g,r,tick}=webRoom();
 assert.equal(d.e.hp,2000);assert.equal(d.e.max,2000);
 assert.equal(d.e.meleeBody,182);assert.equal(k.body,275);
 tick(k.trap.weave+k.trap.ascend+2*k.trap.interval);
 assert.equal(q.wave.length,3);
 for(const hatchling of q.wave){
  const expected=hatchling.hollow?40:15;
  assert.equal(hatchling.max,expected);assert.equal(hatchling.hp,expected);
 }
 const make=vm.runInNewContext('(g,r)=>[makeSilkWeaver(g,r,270),makeHollowScorpion(g,r,720)]',context);
 const [weaver,scorpion]=make(g,r);
 assert.equal(weaver.max,70);assert.equal(scorpion.max,285);
 assert.equal(scorpion.meleeBody,q.wave[2].meleeBody);
});

test('The Cathedral ice break and scorpion guard cues produce finite, audible buffers',()=>{
 const {durations,sample}=vm.runInNewContext('({durations:SAKURA_SOUNDS,sample:sakuraSoundSample})',context);
 for(const cue of ['iceCrack','earthGuard']){
  const n=Math.ceil(durations[cue]*44100);
  assert.ok(n>0&&n<44100);
  let peak=0;
  for(let i=0;i<n;i+=17)peak=Math.max(peak,Math.abs(sample(cue,i/44100)));
  assert.ok(Number.isFinite(peak)&&peak>.01);
 }
});
