const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade,inflictFear,fearPose,SkeletonWarrior})');
const {Glade,inflictFear,fearPose,SkeletonWarrior}=vm.runInNewContext(scripts.join('\n'),{Math:math});
const combat=(gem='normal')=>new Glade({start:'arena',necroTest:true,necroCombat:true,ai:'idle',factions:false,gem});
function advance(g,frames){for(let i=0;i<frames;i++)g.tick();}
function summoned(){
 const g=combat(),n=g.necroMotion;
 assert.ok(n.summon(g));
 advance(g,39);
 assert.equal(g.skeletonWarriors.length,0);
 advance(g,1);
 assert.equal(g.skeletonWarriors.length,2);
 return {g,n,w:g.skeletonWarriors[0]};
}
function defeatMinion(g,w){
 g.applyDamage(w.e,999,0,1,'strike',0,'storm');
 assert.equal(w.e.hp,0);
}
function pair(){
 const {g,n}=summoned(),bodies=g.skeletonWarriors.slice();
 for(const w of bodies)defeatMinion(g,w);
 advance(g,900);assert.equal(n.cast.id,'fuse');
 return {g,n,bodies};
}
function formed(){
 const {g,n,bodies}=pair();
 advance(g,119);assert.ok(!n.titan);
 advance(g,1);assert.equal(n.titan.e.hp,465);
 assert.ok(bodies.every(w=>!w.visible&&!w.canRaise));
 return {g,n,t:n.titan};
}
test('120-frame fusion, resistances, permanent loss and backlash',()=>{
 const {g,n,t}=formed();
 for(const [element,loss] of [['fire',5],['earth',15],['storm',15],['ice',10]]){
  const hp=t.e.hp;g.applyDamage(t.e,10,0,1,'strike',0,element);assert.equal(hp-t.e.hp,loss);
 }
 t.hurt(500,'normal');assert.equal(n.e.hp,480);assert.ok(n.titanSpent);
 assert.equal(t.hurt(500,'normal'),false);assert.equal(n.e.hp,480);
 advance(g,60);assert.ok(n.summon(g));advance(g,40);
 for(const w of g.skeletonWarriors)defeatMinion(g,w);
 advance(g,900);assert.equal(n.cast.id,'raise');
});
test('one heavy or three light hits retire both piles',()=>{
 for(const heavy of [true,false]){
  const {g,n,bodies}=pair();advance(g,54);
  for(let j=0;j<(heavy?1:3);j++)g.applyDamage(n.e,5,0,1,'strike',0,'normal',0,{heavy});
  assert.equal(n.state,'reel');assert.ok(bodies.every(w=>!w.canRaise));
  advance(g,60);assert.equal(n.state,'float');assert.ok(!n.titan);
 }
});
test('Reina lands a normal sword strike at legal standing distance from both sides',()=>{
 for(const dir of [-1,1]){
  const {g,t}=formed();t.e.x=1680;g.p.x=t.e.x-dir*t.e.body;g.p.face=dir;
  g.actionInput('attack',true);g.actionInput('attack',false);advance(g,20);
  assert.ok(t.e.hp<465);assert.ok(Math.abs(g.p.x-t.e.x)>=t.e.body);
 }
});
test('attack tells, four swipes, final knockback and recovery windows',()=>{
 for(const [id,tell,active,opening,dist] of [['fury',20,48,50,180],['stab',24,9,45,330],['throw',26,45,40,610]]){
  const {g,t,n}=formed(),hits=[];
  t.e.x=1950;t.e.face=-1;g.p.x=t.e.x-dist;n.random=()=>.9;
  g.applyDamage=(who,raw,force)=>hits.push([t.age,raw/g.p.max,force]);
  t.begin(id);if(id==='fury')t.hurt(1,'normal');
  advance(g,tell-1);assert.equal(hits.length+t.shots.length,0);
  advance(g,active+1);assert.equal(t.state,'recover');assert.equal(t.next-g.frame,opening);
  advance(g,opening-1);assert.equal(t.state,'recover');
  if(id==='fury')assert.deepEqual(hits,[[20,.04,0],[32,.04,0],[44,.04,0],[56,.04,420]]);
  if(id==='stab')assert.deepEqual(hits,[[24,.1,420]]);
  if(id==='throw')assert.deepEqual(hits.map(h=>h[1]),[.07,.07,.07]);
 }
});
test('unblocked attacks deal expected damage through the game damage handler',()=>{
 for(const [id,distance,total] of [['fury',180,16],['stab',315,10],['throw',630,21]]){
  const {g,t,n}=formed();n.random=()=>.8;
  t.e.x=1950;t.e.face=-1;g.p.x=t.e.x-distance;t.begin(id);
  const hp=g.p.hp;advance(g,115);assert.equal(hp-g.p.hp,total);
 }
});
test('backlash can defeat the caster and a defeated caster removes an active Titan',()=>{
 const a=formed();a.n.e.hp=100;a.t.hurt(999,'normal');
 assert.equal(a.n.e.hp,0);assert.equal(a.n.caster.alive,false);
 const b=formed();b.n.hurt(b.g,999,'normal');advance(b.g,1);
 assert.equal(b.t.e.hp,0);assert.equal(b.t.state,'dust');
});
