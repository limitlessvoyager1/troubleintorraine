const test=require('node:test'),assert=require('node:assert/strict');
const {Glade,STONE_DRAKE:k,ruinsWorld:X}=require('./stone-drake-fixture.cjs');
function scene(form='normal',start='skyscale',i=4){
 const g=new Glade({start,skyscaleArea:i,volcanoArea:i,gem:form,gemTime:'unlimited'});
 const r=g.ruins,d=r.drake,p=g.p,e=d?.e;
 r.gustAt=Infinity;
 return {g,r,d,p,e,tick(n){while(n-->0)g.tick()}};
}
test('Four solid runs with at least 700 px. Existing enemies finish before the drake arrives',()=>{
 for(const [level,i] of [['skyscale',4],['skyscale',5],['volcano',0],['volcano',4]]){
  const {g,r,tick}=scene('normal',level,i);
  if(r.waitDrake){assert.ok(!r.drake);for(const e of g.enemies())e.hp=0;tick(155)}
  const d=r.drake;assert.ok(d);assert.ok(d.right-d.left>=700);assert.equal(d.height(d.left),d.height(d.right));
  assert.equal(g.enemies().length,1);assert.equal(g.enemies()[0],d.e);
 }
});
test('Damage counts before armour, plates crack and break separately, Storm bypasses and resistance stacks',()=>{
 for(const [form,n] of [['normal',.25],['ice',.25],['fire',.125],['earth',.125],['storm',1.5],['magnetic',.25]]){
  const {g,d,e}=scene(form);g.applyDamage(e,20,300,1,'Swing',0,form);
  assert.equal(e.max-e.hp,n*20);
  if(n===.125)assert.equal(d.events.at(-1).text,'RESIST');
 }
 const {d,e}=scene();
 for(const [index,dir] of [[0,1],[1,0],[2,-1]]){
  const source={x:e.x+e.face*dir*100};
  for(const amount of [30,60]){d.hurt(30,'normal',source);assert.equal(d.plates[index],amount)}
  const hp=e.hp;d.hurt(10,'normal',source);assert.equal(hp-e.hp,10);
 }
});
test('Reina remains outside the head and basic strikes connect in both directions',()=>{
 for(const dir of [-1,1]){
  const {g,d,p,e,tick}=scene();d.move(X(600));p.x=e.x-dir*130;p.face=dir;e.face=-dir;d.separate();
  assert.equal(d.distance,k.body);g.command('attack');tick(13);assert.ok(e.hp<e.max);
 }
});
function advance(d,n){while(n-->0){d.g.frame++;d.tick()}}
test('Uninterruptible moves, decision history and checkpoint truce',()=>{
 const {d,g,e,r,p}=scene();p.x=X(98);r.protected=80;advance(d,70);assert.equal(d.state,'walk');
 r.protected=0;
 for(const id of ['paw','rear','slash','lunge','slash','slash']){
  assert.ok(d.begin(id));const x=e.x;
  g.applyDamage(e,3,500,1,'Swing',0,'ice');assert.equal(d.state,id);assert.equal(e.x,x);assert.equal(e.stagger,0);
 }
 d.begin('slash');assert.notEqual(d.state,'slash');
});
test('Charge edge stun lasts 120 frames, clean overshoot skids, contact flings 260',()=>{
 for(const mode of ['wall','miss','hit']){
  const {d,g,e,p,r}=scene();r.protected=0;d.move(X(mode==='wall'?650:880));p.x=X(mode==='wall'?145:460);
  if(mode!=='hit')p.move={id:'dodge'};
  assert.ok(d.begin('paw'));advance(d,36);assert.equal(d.state,'gallop');
  if(mode==='hit'){
   for(let n=0;n<160&&!d.thrown;n++)advance(d,1);
   const from=d.thrown.x;advance(d,30);assert.equal(p.x,from-k.fling);assert.equal(p.hp,.86*p.max);continue;
  }
  for(let n=0;n<600&&d.state==='gallop';n++)advance(d,1);
  if(mode==='miss'){assert.equal(d.state,'skid');assert.ok(!d.open);continue}
  assert.equal(d.state,'crash');advance(d,119);assert.ok(d.open);advance(d,1);assert.ok(!d.open);
 }
});
test('Wave checks feet at passage, Earth resists and stays upright, fury echoes',()=>{
 for(const form of ['earth','normal','air']){
  const {d,p,e,r}=scene(form==='air'?'normal':form);r.protected=0;p.x=e.x-266;
  if(form==='air')p.y+=90;
  e.hp=e.max*.25;d.begin('rear');const hp=e.hp;d.hurt(8,'normal');assert.equal(hp-e.hp,8);
  advance(d,30);assert.equal(d.waves.length,2);advance(d,18);
  assert.equal(p.hp<p.max,form!=='air');assert.equal(p.down>d.f,form==='normal');
 }
});
test('Pin requires knockdown, time, proximity and locks until all four impacts, even if mortally struck',()=>{
 for(const lethal of [false,true]){
  const {d,g,e,r,p,tick}=scene();d.move(X(620));r.protected=0;p.x=d.x-k.tail-1;p.down=30;
  assert.ok(!d.tryTail());p.x++;p.down=19;assert.ok(!d.tryTail());p.down=20;assert.ok(d.tryTail());
  const hits=[];let hp=p.hp;
  for(let i=1;i<=128;i++){
   assert.equal(g.command('attack'),false);assert.equal(p.move,null);
   tick(1);if(p.hp<hp){hits.push(i);hp=p.hp}
   if(i===25&&lethal)d.hurt(9999,'storm');
  }
  assert.deepEqual(hits,[24,50,76,102]);assert.equal(p.hp,p.max*.76);
  assert.equal(d.pinned,false);assert.equal(d.tailAt,g.frame+600);assert.equal(d.safe,g.frame+90);assert.ok(!d.damage(.1));
 }
});
test('Ice Unique forms once, expires faster in the Volcano and rejects hazards and slopes',()=>{
 for(const level of ['volcano','skyscale']){
  const {d,g,r,p}=scene('ice',level);d.move(p.x+390);p.face=1;
  for(const kind of ['lava','water','mud','crumble']){
   const prev=r.solids;r.solids=()=>[{left:0,right:1120,kind}];assert.ok(!d.layIce());r.solids=prev;
  }
  const h=d.height;d.height=x=>p.y+(x-p.x)*.1;assert.ok(!d.layIce());d.height=h;
  assert.ok(g.actionInput('unique',true));assert.equal(d.sheet.until,level==='volcano'?240:360);
  assert.ok(!d.layIce());d.endIce('melt');assert.ok(!d.layIce());
 }
});
test('Walking and charging slip windows, recovery, and the learned counter',()=>{
 for(const fast of [false,true]){
  const {g,d,r,p,e}=scene('ice');r.protected=0;d.move(X(600));p.x=d.x-350;p.face=1;d.next=1000;
  if(fast)d.begin('paw');assert.ok(d.layIce());
  advance(d,fast?56:12);assert.equal(d.state,'slip');
  advance(d,20);assert.equal(d.state,'belly');assert.ok(d.open);
  const hp=e.hp;d.hurt(10,'ice');assert.equal(e.hp,hp-10);assert.equal(d.plates[0],0);
  advance(d,fast?180:150);assert.equal(d.state,'rise');assert.ok(d.open);
  advance(d,30);assert.ok(!d.open);advance(d,30);assert.equal(d.learned,g.frame);
  g.frame=480;d.set('walk',90);d.next=1000;p.x=d.x-340;assert.ok(d.layIce());advance(d,12);
  assert.equal(d.state,'rear');advance(d,55);assert.ok(!d.sheet);
 }
});
test('Storm combo counts meleeBody in both directions and never staggers the drake',()=>{
 for(const sign of [-1,1]){
  const {g,p,d,e,tick}=scene('storm');d.move(X(640));p.x=e.x+sign*k.body;p.face=-sign;e.face=sign;
  d.begin('rear');g.command('attack');tick(12);
  assert.ok(e.hp<e.max);assert.equal(e.stagger,0);assert.equal(d.state,'rear');
 }
});
test('Slash respects block and parry; an unguarded slash opens a wound 35% of the time (the drake is an elite)',()=>{
 for(const [mode,roll] of [['parry',0],['block',0],['hit',.349],['hit',.35]]){
  const {g,d,p,e}=scene();p.x=e.x-280;d.begin('lunge');g.statusRandom=()=>roll;
  g.input.guard=mode!=='hit';p.guardState.pressUntil=mode==='parry'?10:0;
  d.slash();assert.equal(p.hp,mode==='parry'?100:mode==='block'?95.5:91);
  assert.equal(!!p.marshBleed,mode==='hit'&&roll<.35);
 }
});

test('No charge across pits or lava, rock collision and shortened fury tell',()=>{
 const {d,r,e,p}=scene();d.move(X(720));p.x=X(170);
 r.pits=[{left:280,right:310}];assert.ok(!d.begin('paw'));r.pits=[];
 e.hp=e.max*.29;r.rocks=[{x:470,broken:null}];assert.ok(d.begin('paw'));
 advance(d,24);assert.equal(d.state,'gallop');advance(d,1);assert.equal(d.state,'crash');
});
test('A real cartwheel through the nose clears the back without a late Charge hit',()=>{
 const {g,r,d,e,p,tick}=scene('normal','volcano');r.protected=0;
 d.move(X(562));e.face=1;p.face=-1;p.x=d.x+395;d.next=Infinity;
 d.begin('paw');
 for(let i=0;i<180&&d.distance>281;i++)tick(1);
 g.input.x=-1;g.command('dodge');tick(31);g.input.x=0;
 assert.ok(p.x<e.x-k.body);assert.equal(p.hp,p.max);tick(40);
 assert.ok(d.open);assert.equal(p.hp,p.max);
});
// The charge runs like a truck: much faster than the walk, about 1.5 s for its full 700 px.
test('Charge speed is truck-like and the lunge is only tried when it can reach',()=>{
 assert.ok(k.chargeSpeed>=8*k.walk&&k.range/k.chargeSpeed<=1.6);
 const {d,p,r}=scene();r.protected=0;d.move(X(900));d.e.face=-1;d.next=0;
 // Beyond 420 px on its own level it charges instead, so Reina stands on a rise for the far case.
 for(const [gap,lunge,y] of [[400,true,0],[k.slash+k.lunge,true,40],[k.slash+k.lunge+1,false,40]]){
  p.x=d.x-gap;p.y=d.e.y+y;let tried=false;
  for(let i=0;i<40&&!tried;i++){d.history=[];d.set('idle',60);d.next=0;d.decide();tried=d.state==='lunge'}
  assert.equal(tried,lunge,'gap '+gap);
 }
});
test('Front hits land on the shoulder, rear hits on the hip, hits over the back on the flank',()=>{
 for(const [local,id] of [[133,0],[-133,2],[60,1],[-60,1]]){
  const {d,e,r}=scene();r.protected=0;e.face=1;d.plates=[0,0,0];
  d.hurt(10,'normal',{x:e.x+local});assert.equal(d.plates.findIndex(v=>v>0),id,'local '+local);
 }
});
test('Tail Slam can follow a knockdown at standing distance',()=>{
 const {d,p,r}=scene();r.protected=0;d.move(X(620));d.e.face=-1;p.x=d.x-k.body;p.down=d.f+60;
 assert.ok(k.tail>k.body);assert.ok(d.tryTail());
});

test('Open hits animate all six drawings without changing the opening or damage',()=>{
 const moves=require('../dist/assets/stone-drake/manifest.json').moves;
 for(const [state,age,pose] of [['rear',0,'flinchLow'],['rear',15,'flinch'],['crash',1,'flinchLow'],['stun',35,'flinch'],['belly',50,'flinchBelly'],['rise',12,'flinchBelly']]){
  const {g,d,e}=scene();
  d.set(state,120);g.frame+=age;
  const end=d.start+d.duration;
  g.applyDamage(e,8,200,1);
  assert.equal(e.max-e.hp,8);
  assert.equal(moves[pose].short,true);
  for(let i=0;i<12;i++,g.frame++){
   assert.equal(d.pose,pose);
   assert.equal(d.drawing(moves[pose]),i>>1);
   assert.equal(d.start+d.duration,end);
  }
  assert.equal(d.pose,state);
 }
 const {g,d,e}=scene();
 d.set('rise',60);g.frame+=29;g.applyDamage(e,8,200,1);
 assert.equal(d.pose,'flinchLow');
 g.frame++;assert.equal(d.pose,'rise');
 g.applyDamage(e,8,200,1);assert.equal(d.pose,'rise');
});
