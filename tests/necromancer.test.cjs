const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade,inflictFear,fearPose,SkeletonWarrior})');
const {Glade,inflictFear,fearPose,SkeletonWarrior}=vm.runInNewContext(scripts.join('\n'),{Math:math});
const game=()=>new Glade({start:'arena',practiceEnemy:'both',ai:'idle',gem:'normal',factions:true});
test('Fear duration is per caster, floors at 90 ticks and resets after 20 seconds',()=>{
 const g=game(),a={},b={};
 for(const [enemy,duration] of [[a,240],[a,180],[b,240],[a,120],[a,90],[a,90]]){
  inflictFear(g,enemy);
  assert.equal(g.p.fear.until-g.frame,duration);
  assert.equal(g.p.fear.source,enemy);
  g.frame+=duration;
 }
 g.frame+=1110;
 inflictFear(g,a);
 assert.equal(g.p.fear.count,1);
});
test('Fear scales outgoing attacks only, including at the expiry boundary',()=>{
 const g=game(),hits=[];
 g.resolveHit=(target,n)=>hits.push(n);
 inflictFear(g,g.t);
 g.applyDamage(g.d,20);g.applyDamage('hero',20);
 g.applyDamage(g.d,20,0,1,'',0,'normal',0,{owner:g.t});
 g.frame=g.p.fear.until;g.applyDamage(g.d,20);
 assert.deepEqual(hits,[10,20,20,20]);
});
test('Fear rolls once per input and never swallows a dodge or consecutive commands',()=>{
 const g=game(),cmds=[];
 g.dispatchCommand=cmd=>cmds.push(cmd);
 inflictFear(g,g.t);
 math.random=()=>0;
 try{
  g.command('jump');g.command('jump');g.command('attack');g.command('dodge');g.command('dodge');
  assert.deepEqual(cmds,['jump','dodge','dodge']);
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.ok(!g.p.move&&!g.chargeGesture);
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.equal(g.p.move.id,'combo');
  assert.equal(g.p.fear.until,240);
 }finally{delete math.random;}
});
test('Fear plays twelve poses per animation then releases the stance',()=>{
 const g=game();
 inflictFear(g,g.t);
 for(let i=0;i<264;i++){
  assert.equal(fearPose(g),i<240?'stage23_fear_'+Math.floor(i/3)%12:'stage23_snap-out_'+Math.floor((i-240)/2));
  g.tick();
 }
 assert.equal(g.p.fear,null);
 for(const f of ['normal','ice','fire','earth','storm','magnetic']){
  const root='assets/reina/'+f+'/',m=JSON.parse(read(root+'manifest.json'));
  for(const key of ['fear','snap-out']){
   assert.equal(m.moves[key].frames,12);
   assert.ok(fs.existsSync(path.resolve(__dirname,'../dist',root+m.moves[key].file)));
  }
 }
});
test('Moonveil checkpoints clear Fear and resistance',()=>{
 const g=new Glade({start:'moonveil',moonveilArea:0,ai:'idle'});
 g.frame=100;
 inflictFear(g,g.t);
 assert.ok(g.p.fear);
 g.ruins.enter(g,1);
 assert.ok(!g.p.fear&&!g.p.fearHistory);
});
test('A missed attack interrupts walking briefly without resetting the timer or trapping Reina',()=>{
 const g=game();
 inflictFear(g,g.t);
 g.input.x=1;
 math.random=()=>.249;
 try{
  const x=g.p.x;
  g.actionInput('attack',true);
  g.actionInput('attack',false);
  for(let i=0;i<8;i++)g.tick();
  assert.equal(g.p.x,x);
  assert.match(fearPose(g),/^stage23_fear_/);
  for(let i=0;i<6;i++)g.tick();
  assert.ok(g.p.x>x);
  assert.equal(g.p.fear.until,240);
 }finally{delete math.random;}
});

const rehearsal=()=>new Glade({start:'arena',necroTest:true,ai:'live',factions:false,gem:'normal'});
test('Movement rehearsal stays outside the roster, campaign and standard practice',()=>{
 assert.equal(game().necroMotion,null);
 assert.equal(new Glade({start:'moonveil',necroTest:true,ai:'idle'}).necroMotion,null);
 const a=rehearsal();
 assert.equal(a.enemies().length,0);
 assert.equal(a.necroMotion.state,'float');
 const m=JSON.parse(read('assets/necromancer/manifest.json'));
 for(const key of ['float','glide','evade','fade-out','fade-in']){
  assert.equal(m.moves[key].frames,12);
  assert.ok(fs.existsSync(path.resolve(__dirname,'../dist/assets/necromancer',m.moves[key].file)));
 }
});
test('Pursuit triggers gliding, a high escape, then a telegraphed corner fade and return',()=>{
 const a=rehearsal(),n=a.necroMotion,changes=[];
 let prior='',peak=0;
 for(let i=0;i<460;i++){
  a.input.x=i<120?0:Math.sign(n.x+1120-a.p.x);
  a.tick();
  assert.ok(n.y>140&&n.x>=116&&n.x<=1004);
  if(n.state!==prior)changes.push({state:n.state,f:a.frame,x:n.x});
  prior=n.state;
  peak=Math.max(peak,n.y);
 }
 assert.ok(peak>225);
 assert.deepEqual(changes.map(c=>c.state),['float','glide','evade','float','gather','fade-out','hidden','fade-in','float']);
 const [warn,out,gone,back,end]=changes.slice(-5);
 assert.equal(out.f-warn.f,30);
 assert.equal(gone.f-out.f,24);
 assert.equal(back.f-gone.f,12);
 assert.equal(end.f-back.f,24);
 assert.ok(Math.abs(back.x-out.x)>600);
 assert.equal(n.fadeAt-warn.f,480);
 assert.equal(n.evadeAt-changes[2].f,120);
});
test('Both corners respect the eight second mist cooldown and two second escape cooldown',()=>{
 for(const side of [-1,1]){
  const a=rehearsal(),n=a.necroMotion;
  n.x=560+side*440;
  a.p.x=1120+n.x-side*140;
  n.fadeAt=500;n.evadeAt=4;
  for(let i=0;i<3;i++)a.tick();
  assert.equal(n.state,'float');
  a.tick();
  assert.equal(n.state,'evade');
  assert.equal(n.to,side===1?120:1000);
 }
});

const combat=(gem='normal')=>new Glade({start:'arena',necroTest:true,necroCombat:true,ai:'idle',factions:false,gem});
function advance(g,frames){for(let i=0;i<frames;i++)g.tick();}
test('Grave Beams telegraph for 30 frames and clear a crouch, but low Wailing Wave applies Fear',()=>{
 for(const [move,crouch,loss] of [['beams',false,8],['beams',true,0],['wave',true,6]]){
  const g=combat(),n=g.necroMotion;
  g.input.y=Number(crouch);
  assert.ok(n.begin(g,move));
  advance(g,29);
  assert.equal(g.p.hp,100);
  advance(g,move==='wave'?80:14);
  assert.equal(g.p.hp,100-loss);
  assert.equal(!!g.p.fear,move==='wave');
  if(g.p.fear)assert.equal(g.p.fear.source,n.e);
 }
});
test('Jumping through the gap in the Wailing Wave avoids damage and Fear',()=>{
 const g=combat();
 g.necroMotion.begin(g,'wave');
 advance(g,45);g.command('jump');advance(g,76);
 assert.equal(g.p.hp,100);assert.ok(!g.p.fear);
});
test('Drain transfers only lost HP every ten frames, consumes form energy and stops at two seconds',()=>{
 const g=combat('fire'),n=g.necroMotion;
 n.e.hp=300;
 assert.ok(n.begin(g,'drain'));
 advance(g,23);assert.equal(g.p.hp,100);
 advance(g,1);assert.equal(g.p.hp,98);assert.equal(n.e.hp,302);
 advance(g,9);assert.equal(n.e.hp,302);
 advance(g,120);assert.equal(g.p.hp,76);assert.equal(n.e.hp,324);
 assert.equal(g.gem.begun,-360);
 assert.equal(n.state,'recover');
});
test('Dodge, solid cover, lost range or a hit breaks Life Drain immediately',()=>{
 for(const reason of ['dodge','cover','range','strike']){
  const g=combat(),n=g.necroMotion;
  n.begin(g,'drain');advance(g,26);
  if(reason==='dodge')g.command('dodge');
  if(reason==='cover')g.earthPillars.push({room:g.room,x:g.p.x+120,y:0,height:200,max:200,start:0,until:Infinity,seen:new WeakMap()});
  if(reason==='range')g.p.x-=50;
  if(reason==='strike')g.applyDamage(n.e,4,0,1,'strike',0,'normal');
  advance(g,1);
  assert.equal(n.state,'recover',reason);
  advance(g,28);assert.equal(g.p.hp,98,reason);
 }
});
test('Necromancer resists every element without metal or freeze and takes full physical damage',()=>{
 const g=combat(),n=g.necroMotion;
 for(const form of ['normal','ice','fire','earth','storm','magnetic']){
  const hp=n.e.hp;
  g.applyDamage(n.e,20,0,1,'attack',0,form);
  assert.equal(hp-n.e.hp,form==='normal'?20:10);
  assert.ok(!n.e.frozenUntil&&!n.e.metalArmor);
 }
});
test('Sneak requires an occupied Reina and a living ally and leaves a 50-frame low opening',()=>{
 const g=combat(),n=g.necroMotion;
 assert.ok(!n.begin(g,'sneak'));
 g.actionInput('attack',true);g.actionInput('attack',false);
 assert.ok(!n.begin(g,'sneak'));
 g.skeletonWarriors=[new SkeletonWarrior(g,g.p.x+106)];
 assert.ok(n.begin(g,'sneak'));
 advance(g,19);assert.equal(g.p.hp,100);
 advance(g,1);assert.equal(g.p.hp,93);assert.ok(n.e.x<g.p.x);
 advance(g,55);assert.equal(n.state,'recover');assert.ok(n.e.y<20);
 advance(g,1);assert.equal(n.state,'float');
});
test('Attack selection excludes downed Reina, wakeup grace, duplicate Fear and a third repeat',()=>{
 const g=combat(),n=g.necroMotion;
 g.p.down=12;advance(g,41);assert.ok(!n.begin(g,'beams'));
 advance(g,1);
 inflictFear(g,n.e);assert.ok(!n.begin(g,'wave'));
 n.history=['drain','drain'];assert.ok(!n.begin(g,'drain'));
 assert.ok(n.begin(g,'beams'));
});
test('A real Normal sword swing breaks a drain at standing distance from either side',()=>{
 for(const dir of [-1,1]){
  const g=combat(),n=g.necroMotion;
  g.p.x=n.e.x-dir*110;g.p.face=dir;
  assert.ok(n.begin(g,'drain'));
  advance(g,48);
  g.actionInput('attack',true);g.actionInput('attack',false);
  advance(g,24);
  assert.ok(n.e.hp<n.e.max);
  assert.equal(n.state,'recover');
  assert.equal(g.p.hp,94);
 }
});
test('The drain respects healing caps and never drains a pinned target',()=>{
 for(const [phase,cap] of [[1,450],[2,396],[3,198]]){
  const g=combat(),n=g.necroMotion;
  n.phase=phase;n.e.hp=cap-1;
  g.p.mineWeb={};
  assert.equal(n.begin(g,'drain'),false);
  g.p.mineWeb=null;
  assert.ok(n.begin(g,'drain'));
  advance(g,65);
  assert.equal(n.e.hp,cap);
 }
});
test('Only the combat rehearsal can opt into a sparring skeleton, without a caster',()=>{
 const g=new Glade({start:'arena',necroTest:true,necroCombat:true,necroAlly:true,factions:false,ai:'idle'});
 assert.equal(g.enemies().length,2);
 assert.equal(g.skeletonWarriors[0].caster,null);
 g.reset('entry');
 assert.ok(!g.necroMotion&&!g.skeletonWarriors.length);
});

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
test('Veldumar summons two in 40 ticks and reserves space for a returning warrior',()=>{
 const {g,n,w}=summoned();
 assert.ok(w.glow);
 assert.equal(n.summon(g),false);
 defeatMinion(g,w);
 assert.ok(n.summon(g));
 advance(g,40);
 assert.equal(g.skeletonWarriors.length,3);
 assert.equal(n.summon(g),false);
 advance(g,860);
 assert.equal(n.caster.target,w);
 assert.ok(g.skeletonWarriors.slice(1).every(s=>s.yielding&&!s.canCover));
 advance(g,90);
 assert.equal(g.skeletonWarriors.filter(s=>s.e.hp).length,3);
});
test('A 900-tick wait precedes each 90-tick raise, with two returns and permanent dust',()=>{
 const {g,n,w}=summoned();
 for(const hp of [124,93]){
  defeatMinion(g,w);advance(g,899);
  assert.equal(n.caster.target,null);
  advance(g,1);assert.equal(n.cast.id,'raise');
  advance(g,89);assert.equal(w.e.hp,0);
  advance(g,1);assert.equal(w.e.hp,hp);
 }
 defeatMinion(g,w);assert.equal(w.state,'dust');
 advance(g,1000);assert.ok(!n.caster.minions.has(w)&&!g.skeletonWarriors.includes(w));
});
test('A single heavy or third light hit breaks the raise and gives exactly 60 ticks of reel',()=>{
 for(const heavy of [false,true]){
  const {g,n,w}=summoned();
  defeatMinion(g,w);advance(g,924);
  const strike=()=>g.applyDamage(n.e,8,0,1,'strike',0,'normal',0,{heavy});
  if(!heavy){strike();strike();assert.equal(n.caster.target,w);}
  strike();
  assert.equal(n.state,'reel');assert.equal(w.raiseAt,null);
  advance(g,59);assert.equal(n.state,'reel');
  advance(g,1);assert.equal(n.state,'float');
  advance(g,1000);assert.equal(w.e.hp,0);
 }
});
test('Scattering the current target resets its wait, while caster defeat ends all raises',()=>{
 const {g,n,w}=summoned();
 defeatMinion(g,w);advance(g,930);
 assert.ok(w.scatter({heavy:true}));
 advance(g,899);assert.equal(n.caster.target,null);
 advance(g,1);assert.equal(n.caster.target,w);
 g.applyDamage(n.e,999,0,1,'strike',0,'normal');
 assert.equal(n.caster.alive,false);
 assert.equal(w.raiseAt,null);
 assert.equal(g.skeletonWarriors[1].glow,false);
});
test('The live controller leaves enough time for the raise even under pressure',()=>{
 const g=new Glade({start:'arena',necroTest:true,necroCombat:true,ai:'live',heroHP:true,factions:false});
 const n=g.necroMotion;
 n.random=()=>.4;
 advance(g,105);
 const w=g.skeletonWarriors[0];
 defeatMinion(g,w);
 advance(g,899);
 assert.equal(n.caster.target,null);
 g.p.x=n.e.x-92;
 advance(g,1);
 assert.equal(n.caster.target,w);
 advance(g,90);
 assert.equal(w.e.hp,124);
});
test('A three-hit Normal combo can reach Veldumar while the other skeleton gives way',()=>{
 const {g,n,w}=summoned();
 advance(g,65);defeatMinion(g,w);
 while(g.frame<1110){
  const f=g.frame;
  g.input.x=f>890&&f<1005&&n.e.x-g.p.x>86?1:0;
  if([1010,1020,1030].includes(f)){
   g.actionInput('attack',true);
   g.actionInput('attack',false);
  }
  g.tick();
  if(f===1050){
   assert.equal(n.state,'reel');
   assert.equal(n.caster.lightHits,3);
   assert.ok(Math.abs(g.skeletonWarriors[1].e.x-g.p.x)>120);
  }
 }
 assert.equal(w.raiseAt,null);
 assert.equal(n.state,'float');
});
