const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
const {Glade,guarding,tickGuardTells,DuskriseCliffs,makeDuskriseRamEncounter,art,heroPlacement,magneticDisplayFlight,onReinaBleed,startReinaBleed}=vm.runInNewContext(scripts+'\n;({Glade,guarding,tickGuardTells,DuskriseCliffs,makeDuskriseRamEncounter,art,heroPlacement,magneticDisplayFlight,onReinaBleed,startReinaBleed})',{Math:Object.create(Math)});
function ticks(g,n){for(let i=0;i<n;i++)g.tick();}
function ready(n=9){
 const g=new Glade({start:'arena',gem:'normal',ai:'idle',heroHP:false,trollHP:false});
 g.p.face=1;g.input.guard=true;ticks(g,n);return g;
}
function hit(g,source=g.t,amount=14,dir=-1){
 return g.applyDamage('hero',amount,600,dir,'Slash',210,'normal',0,source);
}
test('guard halves frontal damage and push, prevents launch, and misses rear hits',()=>{
 const g=ready(),p=g.p,energy=p.guardEnergy,hp=p.hp;
 hit(g);assert.equal(hp-p.hp,7);assert.equal(p.guardEnergy,energy-21);
 assert.equal(p.recoil,-300);assert.equal(p.down,0);assert.equal(p.vy,0);
 hit(g,g.t,14,1);assert.equal(hp-p.hp,21);assert.equal(p.guardEnergy,energy-21);
});
test('holding, minimum hit cost, bleeding multiplier and delayed refill',()=>{
 const g=ready(60),p=g.p;assert.equal(p.guardEnergy,97);
 p.isBleeding=true;hit(g,g.t,2);assert.equal(p.guardEnergy,88);
 hit(g);assert.equal(p.guardEnergy,56.5);ticks(g,1);assert.equal(p.guardEnergy,56.425);
 g.input.guard=false;ticks(g,4);assert(guarding(g));g.tick();assert(!guarding(g));
 ticks(g,35);assert.equal(p.guardEnergy,56.425);g.tick();assert.equal(p.guardEnergy,56.925);
});
test('guard prevents attacks and jumps, dodge cancels immediately, air cannot guard',()=>{
 const g=ready();g.command('attack');g.command('jump');assert(!g.p.move);assert.equal(g.p.vy,0);
 g.command('dodge');assert.equal(g.p.move?.id,'dodge');assert(!guarding(g));
 const air=ready(0);air.p.y=80;air.tick();assert(!guarding(air));
});
test('break exposes Reina for 60 ticks including further hits and restarts at 40',()=>{
 const g=ready(),p=g.p,hp=p.hp;p.guardEnergy=21;hit(g,g.t,14);
 assert.equal(p.guardEnergy,0);assert.equal(hp-p.hp,14);assert.equal(p.guardState.brokenUntil,g.frame+60);
 g.command('attack');g.command('dodge');assert(!p.move);ticks(g,59);assert.equal(p.guardEnergy,0);
 g.tick();assert.equal(p.guardEnergy,40);
});
test('eighth tick parries, refunds the press and boosts just the first counter',()=>{
 for(const boss of [false,true]){
  const g=ready(0),p=g.p,e=g.t,hp=p.hp;p.guardEnergy=60;ticks(g,8);e.boss=boss;hit(g);
  assert.equal(p.hp,hp);assert.equal(p.guardEnergy,70);assert.equal(g.hitstopFrames,6);
  assert.equal(e.stagger,g.frame+(boss?25:45));const before=e.hp;
  for(const d of [15,25]){g.applyDamage(e,10,0,1,'Sword',0,'normal');assert.equal(before-e.hp,d);}
 }
});
test('missed parry locks new presses for twenty ticks but still blocks',()=>{
 const g=ready(),p=g.p,hp=p.hp;g.input.guard=false;ticks(g,18);g.input.guard=true;g.tick();
 hit(g);assert.equal(hp-p.hp,7);g.input.guard=false;g.tick();g.input.guard=true;g.tick();hit(g);assert.equal(hp-p.hp,7);
});
test('parried missile expires without staggering its owner',()=>{
 const g=ready(1),q={owner:g.t,projectile:true,life:30},hp=g.p.hp;hit(g,q);
 assert.equal(g.p.hp,hp);assert.equal(q.life,0);assert(!g.t.parriedUntil);
});
test('unblockable tells warn once and bypass both parry and meter',()=>{
 const g=ready(1);g.t.ram={move:{id:'pin'}};tickGuardTells(g);tickGuardTells(g);
 assert.equal(g.guardWarnings.length,1);assert(g.t.ram.move.unblockable);
 for(const source of [g.t,{unblockable:true},{ruinsTrap:true},{shadeDrain:true},{snakeGrip:true}]){
  const a=ready(1),hp=a.p.hp,energy=a.p.guardEnergy;hit(a,source);
  assert.equal(hp-a.p.hp,14);assert.equal(a.p.guardEnergy,energy);assert(!a.hitstopFrames);
 }
});
test('Aqualis swimming keeps the water dodge and disables guard',()=>{
 const g=new Glade({start:'aqualis',cityArea:14,ai:'idle'});g.input.guard=true;g.tick();
 assert(g.underwaterTest.wet);assert(!guarding(g));assert.equal(g.p.guardEnergy,100);
 g.actionInput('dodge',true);assert(g.underwaterTest.move);
});
test('Duskrise uses the same ground guard and damage rules on its separate controller',()=>{
 const game=new DuskriseCliffs(makeDuskriseRamEncounter),p=game.hero;
 for(let i=0;i<9;i++)game.tick(1/60,{guard:true,attack:true,jump:true});
 assert(!p.swing&&p.ground);const energy=p.guardEnergy;
 game.ram.engine.applyDamage('hero',14,120,-p.face,'Horn strike',170);
 assert.equal(p.hp,93);assert.equal(p.guardEnergy,energy-21);assert(p.ground);
});
test('the parry freezes six advances and an expired counter gives no bonus',()=>{
 const g=ready(1),f=g.frame,e=g.t,hp=e.hp;hit(g);
 for(let i=0;i<6;i++)g.advance();
 assert.equal(g.frame,f);g.advance();assert.equal(g.frame,f+1);
 ticks(g,44);g.applyDamage(e,10,0,1,'Sword',0,'normal');assert.equal(hp-e.hp,10);
});

test('Normal guard atlas runs startup, seamless hold, recoil and lowering in both directions',()=>{
 const moves=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/normal/manifest.json'))).moves;
 const atlas=art.normal={stage23Moves:moves};
 for(const name of ['block-start','block','block-hit','parry','guard-break']){
  const def=moves[name];
  assert.equal(def.frames,name.startsWith('block-')?6:12);
  for(let i=0;i<def.frames;i++)atlas['stage23_'+name+'_'+i]={};
 }
 for(const face of [-1,1]){
  const g=ready(0);g.p.face=face;
  function check(name,i){
   const place=heroPlacement(g,0);
   assert.equal(place.pose,'stage23_'+name+'_'+i);
   assert.equal(place.mirror,face<0);assert.equal(place.placedY,place.y);
  }
  for(let i=0;i<6;i++){g.tick();check('block-start',i);}
  for(let i=0;i<61;i++){g.tick();check('block',Math.floor(i/5)%12);}
  hit(g,g.t,10,-face);
  for(let i=0;i<12;i++){check('block-hit',Math.floor(i/2));g.tick();}
  g.input.guard=false;
  for(const i of [5,3,1,0]){g.tick();check('block-start',i);}
  g.tick();assert(!guarding(g));
 }
 const parry=ready(1);hit(parry);
 for(let i=0;i<24;i++){assert.equal(heroPlacement(parry,0).pose,'stage23_parry_'+Math.floor(i/2));parry.tick();}
 const broken=ready();broken.p.guardEnergy=6;broken.applyDamage('hero',5,50,-1,'Slash',0,'normal',0,broken.t);
 for(let i=0;i<60;i++){assert.equal(heroPlacement(broken,0).pose,'stage23_guard-break_'+Math.floor(i/5));broken.tick();}
});

for(const form of ['fire','ice','storm','magnetic','earth'])test(form+' uses its own defensive sheets and synchronized effects',()=>{
 const dir=path.join(dist,'assets/reina',form);
 const moves=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).moves;
 const atlas=art[form]={stage23Moves:moves};
 const names=['block-start','block','block-hit','parry','guard-break'];
 if(form==='fire')names.push('cauterize');
 for(const name of names){
  const def=moves[name];
  assert.equal(def.frames,name.startsWith('block-')?6:12);
  for(const file of [def.file,def.fx]){
   const png=fs.readFileSync(path.join(dir,file));
   assert.equal(png.readUInt32BE(16),448*6);assert.equal(png.readUInt32BE(20),448*def.frames/6);
  }
  for(let i=0;i<def.frames;i++)atlas['stage23_'+name+'_'+i]={};
 }
 const arena=()=>new Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle'});
 function check(g,key){
  const place=heroPlacement(g,0);
  assert.equal(place.form,form);assert.equal(place.pose,'stage23_'+key);
  assert.equal(place.key,atlas[place.pose]);assert.equal(place.mirror,g.p.face<0);
 }
 for(const dir of [1,-1]){
  const g=arena();g.p.face=dir;g.input.guard=true;g.tick();check(g,'block-start_0');
  ticks(g,9);check(g,'block_0');hit(g,g.t,10,-dir);check(g,'block-hit_0');
  ticks(g,12);g.p.guardEnergy=3;g.applyDamage('hero',5,50,-dir,'Slash',0,'normal',0,g.t);
  check(g,'guard-break_0');ticks(g,55);check(g,'guard-break_11');
  const a=arena();a.p.face=dir;a.input.guard=true;a.tick();hit(a,a.t,10,-dir);check(a,'parry_0');
  if(form!=='fire')continue;
  const c=arena();c.p.face=dir;c.input.y=1;startReinaBleed(c,'Bite');c.actionInput('special',true);
  for(let i=0;i<30;i++){check(c,'cauterize_'+Math.floor(i*12/30));c.tick();}
  assert(!c.p.cauterizePose);assert(!c.p.isBleeding);c.actionInput('special',false);
  ticks(c,120);startReinaBleed(c,'Bite');
  c.actionInput('special',true);assert(c.p.cauterizePose);ticks(c,5);c.actionInput('special',false);assert(!c.p.cauterizePose);
  c.actionInput('special',true);c.input.y=0;c.tick();assert(!c.p.cauterizePose);
  c.input.y=1;c.actionInput('special',true);hit(c,c.t,10,-dir);c.tick();assert(!c.p.cauterizePose);
 }
});

test('Magnetic guard spins the free sword about a fixed point in front on either facing',()=>{
 const {moves}=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/magnetic/manifest.json')));
 const atlas=art.magnetic={stage23Moves:moves},loop=moves.block;
 for(let i=0;i<loop.frames;i++)atlas['stage23_block_'+i]={};
 atlas.weapon={image:{width:512},px:68,scale:.2};
 for(const dir of [1,-1]){
  const g=new Glade({start:'arena',gem:'magnetic',gemTime:'unlimited',ai:'idle'});
  g.p.face=dir;g.input.guard=true;ticks(g,7);
  const blade=()=>magneticDisplayFlight(g,heroPlacement(g,0));
  const first=blade();
  ticks(g,loop.frames*loop.ticks/4);
  const quarter=blade();
  assert.ok(Math.abs(Math.sin(quarter.angle-first.angle)-dir)<1e-6);
  assert.ok((quarter.x-g.p.x)*dir>0);
  ticks(g,loop.frames*loop.ticks*3/4);
  const last=blade();
  for(const key of ['x','y','angle'])assert.ok(Math.abs(first[key]-last[key])<1e-6);
 }
});

function woundedFire(){
 const g=new Glade({start:'arena',gem:'fire',gemTime:'unlimited',ai:'idle',heroHP:false});
 g.input.y=1;startReinaBleed(g,'Bite');
 return g;
}
test('Fire cures on tick 30, spending 5% of max HP once and stopping further drain',()=>{
 const g=woundedFire(),p=g.p,ends=[],sounds=[];
 p.hp=70;g.sound=cue=>sounds.push(cue);
 onReinaBleed(g,'OnReinaBleedEnd',event=>ends.push(event.source));
 g.actionInput('special',true);ticks(g,29);
 assert.equal(p.hp,70);assert(p.isBleeding);assert.equal(ends.length,0);
 g.tick();
 assert.equal(p.hp,65);assert.equal(p.marshBleed,null);assert(!p.isBleeding);
 assert.equal(p.cauterizeBurst.at,g.frame);assert(sounds.includes('snakeSizzle'));
 ticks(g,150);assert.equal(p.hp,65);assert.deepEqual(ends,['fire']);
});
test('Heavy bleeding needs two Fire holds with a 120-tick cooldown and a single end event',()=>{
 const g=woundedFire(),p=g.p,ends=[],wound=p.marshBleed;
 onReinaBleed(g,'OnReinaBleedEnd',e=>ends.push(e.frame));
 startReinaBleed(g,'Bite');assert.equal(wound.level,'heavy');
 g.actionInput('special',true,'pad');ticks(g,30);g.actionInput('special',false,'pad');
 assert.equal(p.hp,95);assert.equal(p.marshBleed,wound);assert.equal(wound.level,'light');
 assert(p.isBleeding);assert.equal(ends.length,0);
 ticks(g,119);g.actionInput('special',true);assert(!p.cauterizePose);g.actionInput('special',false);
 g.tick();g.actionInput('special',true);assert(p.cauterizePose);
 ticks(g,29);const hp=p.hp;g.tick();
 assert.equal(p.hp,hp-5);assert.deepEqual(ends,[180]);assert(!p.isBleeding);
});
test('Releasing either input, taking a hit, or leaving Fire cancels without a cost or cooldown',()=>{
 for(const cancel of [g=>g.actionInput('special',false,'touch'),g=>g.input.y=0,g=>hit(g),g=>g.activate('normal')]){
  const g=woundedFire();
  g.actionInput('special',true,'touch');ticks(g,29);assert(g.p.cauterizePose);
  cancel(g);const hp=g.p.hp;g.tick();
  assert(!g.p.cauterizePose);assert(g.p.isBleeding);assert.equal(g.p.hp,hp);
  assert(!g.p.cauterizeReady);
 }
 const g=woundedFire();hit(g);g.actionInput('special',true);assert(!g.p.cauterizePose);
});
test('A club swing connecting on the final hold tick interrupts Fire before payment',()=>{
 const g=woundedFire();
 g.t.x=g.p.x+150;g.t.face=-1;
 g.actionInput('special',true);ticks(g,8);assert(g.trollMove('swing'));
 ticks(g,21);assert(g.p.cauterizePose);g.tick();
 assert.equal(g.p.hp,79);assert(g.p.isBleeding);assert(!g.p.cauterizeReady);
});
