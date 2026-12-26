const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade,MoonBeast,drawMoonRig,paintMoonPack,moonPairs,paintBoneTitan,paintNecroMotion,paintNecroHealth,necroArt,skeletonArt,paintSkeletonWarrior})');
const {Glade,MoonBeast,drawMoonRig,paintMoonPack,moonPairs,paintBoneTitan,paintNecroMotion,paintNecroHealth,necroArt,skeletonArt,paintSkeletonWarrior}=vm.runInNewContext(scripts.join('\n'),{Math:math});
const combat=(gem='normal')=>new Glade({start:'arena',necroTest:true,necroCombat:true,ai:'idle',factions:false,gem});
function advance(g,frames){for(let i=0;i<frames;i++)g.tick();}
const D='were-demon',WOLF='dread-werewolf',FIEND='bone-fiend';
function scene(kind,dist,gem='normal'){
 const g=combat(gem),n=g.necroMotion;
 g.p.x=1680-dist/2;g.p.face=Math.sign(dist);
 const b=new MoonBeast(g,n,kind,g.p.x+dist);n.beasts.push(b);b.nextDecision=20;
 return {g,n,b};
}
for(const [kind,dist,id,dmg,ticks] of [
 [D,480,'slash',8,83],[D,180,'roll',7,77],[D,90,'neck',13,83],
 [WOLF,215,'rush',12,88],[WOLF,-130,'bite',10,66],[WOLF,310,'maul',22,142],
 [FIEND,-130,'combo',15,93],[FIEND,490,'blast',9,85],[FIEND,260,'rush',12,113],
 [FIEND,130,'bite',10,64],[FIEND,-305,'maul',22,146]
]){
 test(kind+' '+id+' through arena damage handler',()=>{
  const {g,b}=scene(kind,dist);
  if(kind===FIEND&&['bite','maul'].includes(id))b.upright=false;
  for(let f=0;f<ticks;f++){
   if(id==='roll'&&f===19){g.p.y=57;g.p.vy=645;}
   if(id==='maul'&&f===16){g.actionInput('attack',true);g.actionInput('attack',false);}
   g.tick();
  }
  assert.equal(b.move,id);assert.equal(g.p.hp,100-dmg);assert.equal(b.state,'recover');
 });
}
for(const k of [D,WOLF,FIEND]){
 test(k+' normal sword reach on both sides',()=>{
  for(const dir of [-1,1]){
   const {b,g}=scene(k,dir*110);
   g.p.x=b.e.x-dir*b.body;b.nextDecision=60;
   g.actionInput('attack',true);g.actionInput('attack',false);advance(g,18);
   assert.ok(b.hp<b.max);assert.ok(Math.abs(b.e.x-g.p.x)>=b.body);
  }
 });
}
function piles(mode){
 const g=combat(),n=g.necroMotion;
 assert.ok(n.summon(g,mode));advance(g,40);
 const pair=[...n.caster.minions];
 for(const w of pair)g.applyDamage(w.e,999,0,1,'strike',0,'storm');
 advance(g,900);assert.equal(n.cast.id,'fuse');return {g,n,pair};
}
for(const [mode,kind] of [['wolves',WOLF],['mixed',FIEND]]){
 test(kind+' consumes two bodies and charges the boss once',()=>{
  const {g,n,pair}=piles(mode);
  advance(g,119);assert.ok(!n.hasConstruct);
  advance(g,1);const b=n.beasts.find(a=>a.hp);assert.equal(b.kind,kind);
  assert.ok(pair.every(w=>!w.canRaise&&!w.visible));
  g.applyDamage(b.e,999,0,1,'attack',0,'fire');assert.equal(n.e.hp,480);
  assert.ok(n.spent.has(kind));assert.equal(b.damage(999,'fire'),false);
  advance(g,60);assert.ok(n.summon(g,mode));advance(g,40);
  for(const w of n.caster.minions)g.applyDamage(w.e,999,0,1,'hit',0,'storm');
  advance(g,900);assert.equal(n.cast.id,'raise');
 });
 test(kind+' disrupted fusion retires both minions',()=>{
  const {g,n,pair}=piles(mode);
  for(let j=0;j<3;j++)n.hurt(g,1,'normal',{});
  assert.equal(n.state,'reel');advance(g,60);
  assert.ok(pair.every(w=>!w.canRaise));assert.ok(!n.hasConstruct);
 });
}
test('Were-Demon can rise four times while wild enemy stays dead',()=>{
 const {g,n,b}=scene(D,330);n.caster.minions.add(b);
 for(let i=0;i<4;i++){
  b.damage(999,'fire');advance(g,899);assert.equal(b.hp,0);advance(g,91);assert.equal(b.hp,155);
 }
 const wild=new MoonBeast(g,null,D,1600);wild.damage(999,'fire');assert.ok(!wild.canRaise);
});
test('Six separate input presses break Neck Bite before repeated damage',()=>{
 const {g,n}=scene(D,90);advance(g,35);assert.ok(n.held);
 for(let i=0;i<6;i++){g.actionInput('attack',true);g.actionInput('attack',false);g.tick();}
 assert.ok(!n.held);assert.equal(g.p.hp,96);
});
test('Only two attackers and a single pin at a time',()=>{
 const {g,n}=scene(D,90);
 for(let x of [1350,1940])n.beasts.push(new MoonBeast(g,n,D,x));
 for(let i=0;i<220;i++){g.tick();assert.ok(n.beasts.filter(b=>b.attacking).length<=2);assert.ok(n.beasts.filter(b=>b.state==='hold').length<=1);}
});
test('All six forms have compatible reaction sheets and release cleanly',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  for(const pose of ['pinned','hurt-torso']){
   const data=fs.readFileSync(path.resolve(__dirname,'../dist/assets/reina/'+form+'/'+pose+'.png'));
   assert.equal(data.readUInt32BE(16),2688);assert.equal(data.readUInt32BE(20),pose==='pinned'?896:448);
  }
  const {g,n}=scene(D,90,form);advance(g,35);assert.ok(n.held,form);advance(g,55);assert.ok(!n.held,form);
 }
});
test('Elemental modifiers match the three enemy designs',()=>{
 for(const k of [D,WOLF,FIEND]){
  for(const e of ['fire','storm','earth','magnetic','ice']){
   const {g,b}=scene(k,150);
   g.applyDamage(b.e,10,0,1,'hit',0,e);
   assert.equal(b.max-b.hp,(e==='fire'||k===FIEND&&['earth','storm'].includes(e))?15:10);
  }
 }
});
test('Edge ambush gives warning before returning from the same side',()=>{
 for(const dir of [-1,1]){
  const {g,n,b}=scene(WOLF,320);b.e.x=dir===1?1199:2161;g.p.x=b.e.x+dir*320;
  let cues=0;g.sound=()=>cues++;advance(g,20);
  assert.equal(b.state,'hidden');assert.ok(cues);assert.ok(!g.enemies().includes(b.e));
  advance(g,24);assert.equal(b.state,'rush');assert.equal(b.face,dir);
 }
});
