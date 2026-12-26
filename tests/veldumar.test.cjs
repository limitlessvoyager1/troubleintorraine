const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade,MoonBeast})');
const {Glade,MoonBeast}=vm.runInNewContext(scripts.join('\n'),{Math:math});

function advance(g,frames){for(let i=0;i<frames;i++)g.tick();}
const river=(area=12)=>new Glade({start:'moonveil',moonveilArea:area,ai:'live',gem:'normal'});
test('Walking off the bridge starts the boss instead of the three-guardian trigger',()=>{
 const g=river(11);g.p.x=2190;g.p.y=250;g.tick();
 assert.equal(g.ruins.area,12);assert.equal(g.necroMotion.phase,1);
 assert.equal(g.ruins.pending.length,0);advance(g,100);
 assert.equal(g.skeletonWarriors.length,2);assert.equal(g.necroMotion.beasts.length,0);
 assert.ok(!g.ruins.done);
});
test('Phase entry grants a breather and summons the correct pair',()=>{
 const g=river(),n=g.necroMotion;
 assert.ok(!n.begin(g,'wave'));
 for(const [hp,phase,mode] of [[396,2,'wolves'],[198,3,'mixed']]){
  n.e.hp=hp;g.tick();assert.equal(n.phase,phase);assert.equal(n.state,'ascend');
  assert.ok(!n.targetable);advance(g,100);assert.equal(n.cast.id,'summon');
  assert.equal(n.cast.bodies.length,2);
  assert.equal(n.cast.bodies.filter(b=>b instanceof MoonBeast).length,mode==='wolves'?2:1);
  advance(g,n.cast.tell);
 }
});
test('Phase three shortens the beam tell and fires twice without speeding up a fusion',()=>{
 const g=river(),n=g.necroMotion;g.ruins.protected=0;n.phase=3;n.next=999;
 assert.ok(n.begin(g,'beams'));assert.equal(n.cast.tell,24);
 advance(g,23);assert.equal(g.p.hp,100);advance(g,1);assert.equal(g.p.hp,92);
 advance(g,30);assert.equal(g.p.hp,84);advance(g,52);
 assert.ok(n.summon(g,'mixed'));advance(g,32);
 for(const w of n.caster.minions)g.applyDamage(w.e,999,0,1,'strike',0,'storm');
 advance(g,32);assert.equal(n.cast.id,'fuse');assert.equal(n.cast.tell,120);
});
test('Checkpoint restores the top of the current phase, with a fresh enemy group',()=>{
 for(const [hp,phase,max] of [[510,1,600],[302,2,396],[92,3,198]]){
  const g=river();g.necroMotion.e.hp=hp;advance(g,phase===3?102:2);
  g.p.hp=0;advance(g,82);assert.equal(g.necroMotion.phase,phase);
  assert.equal(g.necroMotion.e.hp,max);assert.equal(g.p.hp,100);
 }
});
test('Victory waits for staff fracture and the fallen robe',()=>{
 const g=river(),n=g.necroMotion;advance(g,100);
 n.hurt(g,800,'normal');g.tick();
 assert.equal(n.state,'defeat');assert.ok(!g.enemies().length);
 advance(g,110);assert.ok(!g.ruins.done);
 advance(g,30);assert.ok(g.ruins.done&&g.ruins.cleared.has(12));
});
test('Wild patrols never reanimate or follow Reina across screens',()=>{
 const g=river(4);assert.equal(g.skeletonWarriors.length,1);assert.ok(!g.skeletonWarriors[0].caster);
 g.ruins.enter(g,10);assert.equal(g.skeletonWarriors.length,0);
 const w=g.wildDemons[0];assert.ok(g.enemies().includes(w.e));w.damage(999,'fire');assert.ok(!w.canRaise);
 g.ruins.enter(g,11);assert.equal(g.wildDemons.length,0);
 const h=new Glade({start:'enchanted-forest',forestArea:12,ai:'live'});
 assert.equal(h.ruins.areaInfo.key,'potion');assert.equal(h.wildDemons.length,1);assert.ok(!h.wildDemons[0].caster);
});

// Same control sequence as the review recording. No HP writes, warps or forced casts.
test('Normal Reina can clear all phases without a death or fall through the clearing',()=>{
 let seed=127;
 math.random=()=>(seed=seed*16807%2147483647)/2147483647;
 try{
 const g=new Glade({start:'moonveil',moonveilArea:12,gem:'normal',ai:'live'}),n=g.necroMotion,p=g.p;
 function key(k){g.actionInput(k,true);g.actionInput(k,false);}
 let phases=[1],ph=1;
 for(let i=0;i<15500&&p.hp>0&&!n.finished;i++){
  const a=n.cast,t=a?g.frame-n.start-a.tell:0,live=n.state==='cast';
  const dx=n.e.x-p.x,d=Math.abs(dx),side=Math.sign(dx);
  g.input.x=d>59?side:0;g.input.run=true;g.input.y=0;
  if(n.state==='ascend'||!n.e.hp){g.input.x=0;}
  else if(n.held){if(i%2===0)key('attack');}
  else if(!p.move&&n.beasts.some(b=>b.hp&&b.state==='neck'&&b.age>6&&Math.abs(b.x-p.x)<145))g.dispatchCommand('dodge');
  else if(live&&a.id==='beams'&&t>=-12&&t<(n.phase===3?32:2)){
   g.input.x=0;g.input.y=1;
  }else if(live&&a.id==='wave'&&t>=-4&&t<14&&!p.move)g.dispatchCommand('jump');
  else if(live&&a.id==='drain'&&t>=-2&&d>160&&!p.move)g.dispatchCommand('dodge');
  else if(p.move?.id==='combo'&&i%7===0)key('attack');
  else if(!p.move&&p.stagger<=i&&n.targetable){
   if(d<90&&p.face===side){
    g.input.x=0;g.input.run=false;
    key('attack');
   }else if(d<290&&p.face===side)g.dispatchCommand('attack');

  }
  g.tick();
  if(n.phase!==ph){ph=n.phase;phases.push(ph);}
  assert.ok(!g.ruins.respawn);
 }
 assert.deepEqual(phases,[1,2,3]);
 assert.ok(p.hp>0&&n.finished&&n.e.hp===0);
 g.tick();assert.ok(g.ruins.done);
 }finally{delete math.random;}
});

test('Court recovery is shared across summons and does not block Grave Beams',()=>{
 const g=river(),n=g.necroMotion;
 advance(g,100);g.ruins.protected=0;
 const [first,second]=g.skeletonWarriors;
 const hit=(owner,name='Strike')=>g.applyDamage('hero',8,0,1,name,0,'normal',0,{owner});
 hit(first.e);assert.equal(g.p.hp,98);
 hit(second.e);assert.equal(g.p.hp,98);
 assert.equal(n.recoveryUntil,g.frame+120);
 hit(n.e,'Grave Beams');assert.equal(g.p.hp,90);
 g.frame=n.recoveryUntil;
 hit(second.e);assert.equal(g.p.hp,88);
 const wild=river(4);wild.ruins.protected=0;
 wild.applyDamage('hero',8,0,1,'Strike',0,'normal',0,{owner:wild.skeletonWarriors[0].e});
 assert.equal(wild.p.hp,92);
});
