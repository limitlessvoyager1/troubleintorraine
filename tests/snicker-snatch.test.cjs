const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dist=path.resolve(__dirname,'../dist');
const code=fs.readFileSync(path.join(dist,'snicker-snatch.js'),'utf8');
const api=vm.runInNewContext(code+'\n({impReviewPose,impReel,impArt,drawImp})');
for(const id of ['snicker','snatch']){
 test(id+' sheets match the manifest and stay anchored in both directions',()=>{
  const dir=path.join(dist,'assets',id);
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  const images={};
  api.impArt[id]={manifest,images};
  for(const move of ['idle','hop','backflip','hurt','defeat']){
   const m=manifest.moves[move];
   assert.equal(m.frames,move==='hurt'?6:12);assert.equal(m.cols,6);
   const bytes=fs.readFileSync(path.join(dir,m.file));
   const [w,h]=manifest.cell;
   assert.equal(bytes.readUInt32BE(16),w*m.cols);
   assert.equal(bytes.readUInt32BE(20),h*m.frames/m.cols);
   images[move]=m.file;
   for(const face of [1,-1]){
    const indices=new Set();
    const c={save(){},restore(){},globalAlpha:1,translate(x,y){assert.equal(x,432);assert.equal(y,495)},
     scale(x,y){assert.equal(x,face*y)},drawImage(img,x,y,a,b,l,t){
      assert.equal(img,m.file);assert.equal(l,-manifest.centerX);assert.equal(t,-manifest.baseline);
      indices.add(y/h*m.cols+x/w);
     }};
    for(let i=0;i<=60;i++)api.drawImp(c,id,move,i/60,432,495,face);
    assert.equal(indices.size,m.frames);
   }
  }
 });
}
test('Rehearsal mirrors travel, returns from the flip and finishes in smoke',()=>{
 const n=api.impReel.reduce((n,s)=>n+s[1],0);
 for(let i=0;i<n;i++){
  const a=api.impReviewPose(i),b=api.impReviewPose(i+n);
  assert.equal(a.face,-b.face);assert.equal(a.dx,-b.dx);assert.equal(a.move,b.move);
 }
 assert.equal(api.impReviewPose(0).dx,api.impReviewPose(n-1).dx);
 assert.ok(api.impReviewPose(n-1).smoke>.9);
});

const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const source=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const {Glade,IMP_PAIR:spec}=vm.runInNewContext(source.split('const $=q=>')[0]+'\n({Glade,IMP_PAIR})');
function fight(opts={}){
 const g=new Glade({start:'enchanted-forest',forestArea:3,ai:'live',gem:'normal',impPair:true,...opts});
 const pair=g.ruins.imps;
 if(pair)pair.random=()=>.2;
 return g;
}
function ticks(g,n){while(n--)g.tick();}
test('Encounter is opt-in and confined to the rehearsal room',()=>{
 assert.ok(!fight({impPair:false}).ruins.imps);
 const g=fight();assert.equal(g.enemies().length,2);
 g.ruins.enter(g,4);assert.ok(!g.ruins.imps);assert.ok(!g.enemies().some(e=>e.imp));
});
test('Both imps take a standing sword hit from either side, once per swing',()=>{
 for(const i of [0,1])for(const dir of [-1,1]){
  const g=fight(),q=g.ruins.imps,e=q.members[i];
  g.p.x=e.x-dir*(e.meleeBody+24);g.p.face=dir;
  g.playerMove('combo');ticks(g,14);
  assert.equal(q.hp,q.max-10);assert.equal(q.members[1-i].hp,q.hp);assert.ok(e.hurtAt>0);
 }
});
test('Normal deals full damage, five elements half, without stacking a second affinity',()=>{
 const g=fight(),q=g.ruins.imps;
 for(const [i,id] of ['normal','fire','ice','storm','magnetic','earth'].entries()){
  const e=q.members[i%2],before=q.hp;
  assert.ok(g.applyDamage(e,11,0,1,'strike',0,id));
  assert.equal(before-q.hp,i?5.5:11);assert.equal(e.resisted,i!==0);
 }
});
test('Safe on spawn, then only the nearer imp evades and observes the flip cooldown',()=>{
 const g=fight(),q=g.ruins.imps,[a,b]=q.members;g.p.x=a.x-105;
 ticks(g,40);assert.equal(a.action,'idle');assert.equal(b.action,'idle');
 ticks(g,41);assert.equal(a.action,'backflip');assert.equal(b.action,'idle');
 const x=a.x;ticks(g,32);assert.ok(a.x>x+180);
 g.p.x=a.x-96;ticks(g,8);assert.notEqual(a.action,'backflip');
});
test('Snatch signals for 20 frames, becomes untargetable, returns and waits six seconds',()=>{
 const g=fight(),q=g.ruins.imps,e=q.members[1];g.p.x=e.x-90;
 ticks(g,81);assert.equal(e.action,'smoke');const x=e.x;
 ticks(g,19);assert.ok(g.enemies().includes(e));
 ticks(g,1);assert.ok(!g.enemies().includes(e));assert.equal(g.applyDamage(e,20,0,1),false);
 ticks(g,7);assert.ok(g.enemies().includes(e));assert.ok(Math.abs(x-e.x)>135);
 assert.equal(e.smokeReady,81+spec.smokeDelay);
 g.p.x=e.x+94;q.decide();assert.notEqual(e.action,'smoke');
});
test('Ice and Storm each cancel smoke, expire, and allow another evasion',()=>{
 for(const element of ['ice','storm']){
  const g=fight(),q=g.ruins.imps,e=q.members[1];g.p.x=e.x-90;ticks(g,81);
  assert.equal(e.action,'smoke');const x=e.x;
  g.applyDamage(e,12,0,1,'hit',0,element);ticks(g,20);
  assert.ok(q.locked(e));assert.equal(e.x,x);assert.ok(!e.hidden);
  ticks(g,27);assert.ok(!q.locked(e));q.decide();assert.equal(e.action,'backflip');
 }
});
test('Defeat removes both targets even if one is in smoke, then a checkpoint reset restores both',()=>{
 const g=fight(),q=g.ruins.imps,[a,b]=q.members;g.p.x=b.x-90;ticks(g,101);
 assert.ok(b.hidden);g.applyDamage(a,999,0,1,'hit',0,'normal');
 assert.equal(g.enemies().length,0);assert.equal(b.hp,0);assert.ok(q.members.every(e=>e.action==='defeat'&&!e.hidden));
 ticks(g,60);assert.equal(g.enemies().length,0);
 g.p.hp=0;ticks(g,110);assert.equal(g.enemies().length,2);assert.equal(g.ruins.imps.hp,spec.hp);
});
test('All five elemental combo openers use the shared damage path',()=>{
 for(const [gem,expected] of Object.entries({fire:7,ice:6,storm:4,magnetic:5.5,earth:6.75})){
  const g=fight({gem}),q=g.ruins.imps,e=q.members[0];
  g.p.x=e.x-65;g.p.face=1;g.playerMove('combo');ticks(g,40);
  assert.equal(q.max-q.hp,expected,gem);assert.ok(e.resisted);
 }
});
test('With no retreat space Snicker flips clear of Reina at either wall',()=>{
 for(const side of [-1,1]){
  const g=fight(),q=g.ruins.imps,[a,b]=q.members;
  a.x=1120+560+side*460;b.x=1120+560;g.p.x=a.x-side*95;
  const start=g.p.x;ticks(g,81);assert.equal(a.action,'backflip');
  ticks(g,32);assert.ok((a.x-start)*side<-140);assert.equal(g.p.x,start);
 }
});

function setupAttack(red=200,purple=-90){
 const g=fight(),q=g.ruins.imps,[a,b]=q.members,p=g.p;
 g.ruins.protected=0;p.x=1680;a.x=p.x+red;b.x=p.x+purple;
 q.random=()=>.45;q.decide=()=>{};
 return {g,q,a,b,p};
}
test('The alternating relay turns Reina on contact, stops at four, and guarding prevents the turn',()=>{
 const {g,q,a,b,p}=setupAttack(105,-105);
 p.face=-1;q.attack(b,'slap');ticks(g,11);assert.equal(p.hp,100);
 ticks(g,1);assert.equal(p.hp,98);assert.equal(p.face,1);assert.equal(a.action,'slap');
 ticks(g,12);assert.equal(p.face,-1);ticks(g,60);assert.equal(p.hp,92);
 assert.ok(q.backOff>g.frame);
 const v=setupAttack();v.p.face=-1;v.g.input.guard=true;ticks(v.g,20);v.q.attack(v.b,'slap');ticks(v.g,13);
 assert.equal(v.p.face,-1);assert.ok(v.p.hp>98);assert.equal(v.a.action,'idle');
});
test('Toe Stomp pins for 40 frames and a coordinated slide knocks Reina down',()=>{
 const {g,q,a,b,p}=setupAttack(244,-90);
 q.attack(b,'toe');ticks(g,9);assert.equal(p.hp,100);ticks(g,1);
 assert.equal(p.hp,98);assert.equal(q.pin.until,g.frame+40);assert.equal(a.action,'slide');
 const start=p.x;assert.equal(g.jump(),false);g.input.x=1;ticks(g,18);assert.equal(p.x,start);assert.equal(p.hp,98);
 ticks(g,12);assert.equal(p.hp,93);assert.ok(p.down>g.frame);assert.ok(!q.pin);
 const until=p.down+30;ticks(g,until-g.frame-1);
 assert.equal(q.attack(a,'shot'),false);ticks(g,1);assert.equal(q.attack(a,'shot'),true);
});
test('A solo pin expires, jumping beats a stomp and a slide, dodging beats a slap',()=>{
 const v=setupAttack(480);v.q.attack(v.b,'toe');ticks(v.g,49);assert.ok(v.q.pin);
 ticks(v.g,1);assert.equal(v.q.pin,null);
 for(const id of ['toe','slide','slap']){
  const {g,q,a,b,p}=setupAttack(220);
  q.attack(id==='slide'?a:b,id);
  if(id==='slap')g.playerMove('dodge');else g.jump()
  ticks(g,41);assert.equal(p.hp,100,id);assert.ok(!q.pin);
 }
});
test('Double Foot Stomp marks a fixed target for 40 frames and dazes on impact only',()=>{
 for(const leave of [true,false]){
  const {g,q,a,p}=setupAttack();
  q.attack(a,'drop');ticks(g,12);assert.ok(!g.enemies().includes(a));
  if(leave)g.input.x=-1;
  ticks(g,27);assert.equal(p.hp,100);ticks(g,1);
  assert.equal(p.hp,leave?100:93);
  if(!leave)assert.equal(p.stagger,g.frame+30);
  ticks(g,30);assert.equal(a.y,a.floorY);assert.equal(a.action,leave?'idle':'taunt');
 }
});
test('Magic Shot releases on frame 14, fizzes for 30 frames, and checks the 90px blast once',()=>{
 for(const dist of [89,91]){
  const {g,q,a,p}=setupAttack(300,-300);q.attack(a,'shot');ticks(g,13);
  assert.equal(q.bombs.length,0);ticks(g,1);const bomb=q.bombs[0];
  assert.equal(bomb.boom-bomb.land,30);ticks(g,26);assert.equal(bomb.height,12);
  p.x+=dist;ticks(g,29);assert.equal(p.hp,100);ticks(g,1);assert.equal(p.hp,dist<=90?95:100);
  ticks(g,17);assert.equal(q.bombs.length,0);assert.equal(p.hp,dist<=90?95:100);
 }
});
test('Frenzy releases 6–8 bombs and Snatch interferes during the volley',()=>{
 for(const [roll,count] of [[0,6],[.5,7],[.99,8]]){
  const {g,q,a,b,p}=setupAttack(310,-105);q.random=()=>roll;q.attack(a,'frenzy');
  let shots=0;const toss=q.toss.bind(q);q.toss=(...args)=>{shots++;toss(...args)};
  ticks(g,19);assert.equal(shots,0);ticks(g,1);assert.equal(shots,1);assert.equal(b.action,'toe');
  ticks(g,120);assert.equal(shots,count);assert.ok(p.hp<98);
 }
});
test('Spawn protection, interrupts, defeat and a fallen Reina cancel new attacks',()=>{
 const {g,q,a,p}=setupAttack();g.ruins.protected=10;assert.equal(q.attack(a,'drop'),false);
 ticks(g,10);q.attack(a,'shot');ticks(g,13);g.applyDamage(a,10,0,1,'sword',0,'normal');ticks(g,20);
 assert.equal(q.bombs.length,0);q.attack(a,'frenzy');ticks(g,21);assert.equal(q.bombs.length,1);
 p.down=g.frame+40;ticks(g,19);assert.equal(q.bombs.length,1);assert.equal(a.action,'idle');
 g.applyDamage(a,1000,0,1,'sword',0,'normal');assert.equal(q.bombs.length,0);
});
test('With an empty pouch the AI selects all six offensive attacks in 90 seconds',()=>{
 const g=fight({heroHP:true}),q=g.ruins.imps;g.ruins.pickups=[];let seed=1;q.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const seen={};const start=q.attack.bind(q);q.attack=(e,id,...rest)=>{const ok=start(e,id,...rest);if(ok)seen[id]=(seen[id]||0)+1;return ok};
 for(let j=0;j<5400;j++){
 g.input.x=Math.sign(1680+350*Math.sin(j/145)-g.p.x);
 g.tick();
 }
 assert.deepEqual(Object.keys(seen).sort(),['drop','frenzy','shot','slap','slide','toe'])
});
test('Committed bombs can detonate after interruption, but no further throws are released',()=>{
 const {g,q,a,p}=setupAttack(340,-370);q.attack(a,'frenzy');ticks(g,20);
 g.applyDamage(a,7,0,1,'Ice',0,'ice');ticks(g,56);
 assert.equal(p.hp,95);assert.equal(q.bombs.length,1);
});
test('Stomps are unblockable and melee parries interrupt the attacker',()=>{
 const {g,q,a,b,p}=setupAttack();p.face=-1;g.input.guard=true;ticks(g,20);
 q.attack(b,'toe');ticks(g,10);assert.equal(p.hp,98);assert.ok(q.pin);
 const v=setupAttack();v.p.face=-1;v.q.attack(v.b,'slap');ticks(v.g,8);v.g.input.guard=true;
 ticks(v.g,5);assert.equal(v.p.hp,100);assert.ok(v.b.parriedUntil>v.g.frame);assert.equal(v.a.action,'idle');
});
test('Attack sheets include all three phases at 12 frames for each eligible imp',()=>{
 for(const [id,keys] of Object.entries({snicker:['slap','slide','drop','shot','frenzy'],snatch:['slap','toe']})){
  const dir=path.join(dist,'assets',id);
  const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  for(const key of keys){
   const a=m.moves[key],image=fs.readFileSync(path.join(dir,a.file));
   assert.equal(a.frames,12);assert.equal(a.cols,6);
   assert.deepEqual([...a.tell,...a.active,...a.recover],[0,4,5,7,8,11]);
   assert.equal(image.readUInt32BE(16),6*m.cell[0]);assert.equal(image.readUInt32BE(20),2*m.cell[1]);
  }
 }
});

function theft(id='redBerries',options={}){
 const g=fight(options),p=g.p,q=g.ruins.imps,[a,b]=q.members;
 g.ruins.pickups=[];g.ruins.protected=0;p.x=1680;a.x=p.x+155;b.x=p.x-170;
 if(id in p.pouch.items)p.pouch.items[id]=1;
 else if(id)p.pouch.spareGem=id;
 q.decide=()=>{};
 return {g,p,q,a,b,l:q.loot};
}
test('Stocked pouch AI selects a coordinated kick or a leap',()=>{
 for(const [roll,key] of [[.2,'kick'],[.5,'steal']]){
  const {g,q,a,b}=theft();delete q.decide;q.random=()=>roll;
  g.tick();assert.equal((key==='kick'?a:b).action,key);
  ticks(g,30);assert.equal(q.loot.held,'redBerries');
 }
});
test('60% spare gem preference and count-weighted ordinary loot, including future items',()=>{
 const {q,l,p}=theft('ice'),counts={};
 for(let i=0;i<100;i++){
  p.pouch.spareGem='ice';p.pouch.items={redBerries:3,serum:1,locket:1};
  const rolls=[(i+.5)/100,(i%5+.5)/5];q.random=()=>rolls.shift();
  assert.ok(l.steal());counts[l.held]=(counts[l.held]??0)+1;
  assert.equal(l.steal(),false);l.end();
 }
 assert.deepEqual(counts,{ice:60,redBerries:24,serum:8,locket:8});
});
test('Kick lands after 16 frames, dart requires contact, interrupt prevents the theft',()=>{
 for(const interrupt of [false,true]){
  const {p,g,a,b,q,l}=theft();
  q.attack(a,'kick');ticks(g,15);assert.equal(p.hp,100);
  if(interrupt)g.applyDamage(a,5,0,1,'sword',0,'normal');
  ticks(g,1);assert.equal(p.hp,interrupt?100:98);
  assert.equal(b.action,interrupt?'idle':'dart');ticks(g,10);
  assert.equal(l.held,interrupt?null:'redBerries');assert.equal(p.pouch.items.redBerries,interrupt?1:0);
 }
});
test('Leap ignores guard, checks contact on frame 24, misses a jump or dodge, and taunts on empty',()=>{
 for(const action of ['guard','dodge','jump','empty','out']){
  const {p,g,b,q,l}=theft(action==='empty'?null:'serum');
  if(action==='out')b.x-=230;
  p.face=-1;g.input.guard=action==='guard';q.attack(b,'steal');ticks(g,8);
  if(action==='jump')g.jump();
  if(action==='dodge')g.playerMove('dodge');
  ticks(g,15);assert.equal(l.held,null);ticks(g,1);
  assert.equal(p.hp,100);assert.equal(l.held,action==='guard'?'serum':null,action);
  if(action==='empty'){ticks(g,21);assert.equal(b.action,'taunt')}
 }
});
test('600 ticks per roll, equal thirds, renewed timer, flight and exact rest recovery',()=>{
 const {g,q,p,l}=theft('ice');q.random=()=>.8;
 l.steal();ticks(g,599);assert.equal(l.deadline,600);ticks(g,1);
 assert.equal(l.deadline,1200);assert.equal(l.held,'ice');q.random=()=>.15;p.x=1360;
 ticks(g,600);assert.equal(q.fled,true);assert.equal(p.pouch.spareGem,null);
 assert.equal(p.pouch.returnAtRest,'ice');assert.equal(g.enemies().length,0);
 p.x=1680;g.tick();assert.equal(p.pouch.spareGem,'ice');assert.ok(!p.pouch.returnAtRest);
 p.pouch.spareGem=null;ticks(g,5);assert.equal(p.pouch.spareGem,null);
});
test('Consume: berries heal 30%, blueberries accelerate for six seconds, Serum cleanses both',()=>{
 for(const id of ['redBerries','blueberries','serum']){
  const {g,q,l}=theft(id);q.hp=120;q.random=()=>.5;l.steal();
  ticks(g,599);assert.equal(q.hp,120);
  if(id==='serum')for(const e of q.members){e.frozenUntil=e.shock=e.stagger=800;e.statusBurn={until:840,next:810}}
  ticks(g,1);assert.equal(l.held,null);assert.ok(q.hp>0);
  if(id==='redBerries')assert.equal(q.hp,228);
  if(id==='blueberries'){assert.equal(q.interval,30);ticks(g,360);assert.equal(q.interval,40)}
  if(id==='serum')for(const e of q.members)assert.ok(!q.locked(e)&&!e.statusBurn);
  l.end();assert.equal(g.p.pouch.items[id],0);
 }
});
test('All five gems fire for six seconds, respecting matching form immunity',()=>{
 for(const id of ['ice','fire','storm','magnetic','earth'])for(const immune of [false,true]){
  const {g,q,p,l}=theft(id,{gem:immune?id:'normal',gemTime:'unlimited'});
  q.random=()=>.5;l.steal();g.frame=599;g.tick();
  assert.equal(l.power,id);ticks(g,26);assert.equal(l.shots[0].id,id);
  ticks(g,23);assert.equal(p.hp===100,immune,id);ticks(g,311);
  assert.equal(l.power,null);
 }
});
test('Taunt hits or heavy strikes dislodge loot; both sides can recover a bouncing item',()=>{
 for(const take of ['Reina','Snicker']){
  const {g,q,p,a,b,l}=theft();l.steal();
  if(take==='Reina')q.state(b,'taunt',40);
  else {g.applyDamage(b,2,0,1,'poke',0,'normal');assert.ok(l.held)}
  g.applyDamage(b,2,take==='Snicker'?500:0,1,'sword',0,'normal');
  assert.ok(l.drop);assert.equal(l.steal(),false);
  if(take==='Reina')p.x=l.drop.to;else {p.x+=320;a.x=l.drop.to}
  ticks(g,30);assert.ok(!l.drop);
  assert.equal(p.pouch.items.redBerries,take==='Reina'?1:0);
  assert.equal(l.held,take==='Snicker'?'redBerries':null);
 }
});
test('Magnetic unique input pulls a stolen gem; ordinary forms cannot',()=>{
 const {g,q,p,l}=theft('earth');l.steal();assert.equal(l.pull(),false);
 g.activate('magnetic');g.actionInput('unique',true);
 assert.equal(l.held,null);assert.equal(p.pouch.spareGem,'earth');assert.equal(l.pull(),false);
});
test('Defeat returns carried and loose items once, with full-slot overflow left on the floor',()=>{
 for(const mode of ['held','loose','full']){
  const {g,q,a,b,l,p}=theft('storm');l.steal();
  if(mode==='loose')l.knock(b,1);
  if(mode==='full')p.pouch.spareGem='earth';
  g.applyDamage(a,999,0,1,'strike',0,'normal');
  assert.equal(p.pouch.spareGem,mode==='full'?'earth':'storm');
  assert.equal(g.ruins.pickups.length,mode==='full'?1:0);assert.ok(!l.busy);
 }
});
test('Flight at the spring requires leaving and returning before restoration',()=>{
 const {g,q,l,p}=theft('storm');q.random=()=>.1;l.steal();ticks(g,630);
 assert.ok(q.fled);assert.equal(p.pouch.spareGem,null);assert.equal(p.pouch.returnAtRest,'storm');
 p.x=1360;g.tick();p.x=1680;g.tick();assert.equal(p.pouch.spareGem,'storm');
 assert.ok(!p.pouch.returnAtRest);
});
test('Checkpoint rewind restores exactly one gem whether held or lost in flight',()=>{
 for(const fled of [false,true]){
  const {g,q,l,p}=theft('earth');g.ruins.pouchSave.q.spareGem='earth';
  q.random=()=>.1;l.steal();ticks(g,fled?615:40);assert.equal(p.pouch.spareGem,null);
  p.hp=0;ticks(g,110);
  assert.equal(g.p.pouch.spareGem,'earth');assert.ok(!g.p.pouch.returnAtRest);
  assert.ok(!g.ruins.imps.loot.held);assert.ok(!g.ruins.imps.loot.drop);
 }
});
test('A future accessory in an existing inventory slot can be restored',()=>{
 const {p,l}=theft(null);p.pouch.items.charm=1;l.steal();
 assert.equal(p.pouch.items.charm,0);l.end();assert.equal(p.pouch.items.charm,1);
});
test('AI uses the 33% threshold, half chance and 12 second cooldown, charge can be interrupted',()=>{
 const {g,q,a,b}=setupAttack(380,195);delete q.decide;
 q.hp=119;assert.ok(!q.tryBall());q.hp=118;q.random=()=>.5;assert.ok(!q.tryBall());
 q.random=()=>.49;q.decide();assert.equal(a.action,'charge');assert.equal(b.action,'squeeze');
 assert.equal(q.ballReady,720);ticks(g,21);g.applyDamage(a,10,0,-1,'slash',0,'normal');
 assert.ok(!q.ball);assert.equal(b.action,'idle');ticks(g,15);assert.ok(!q.tryBall());
});
test('Imp Ball charges for 40 frames, hits for 15% and exposes a 40-frame taunt',()=>{
 const {g,q,p,b}=setupAttack(380,195);q.special('ball');ticks(g,39);
 assert.equal(q.ball.phase,'charge');ticks(g,1);assert.equal(q.ball.phase,'flight');
 ticks(g,15);assert.equal(p.hp,85);assert.equal(b.action,'taunt');ticks(g,39);
 assert.equal(b.action,'taunt');g.tick();assert.equal(b.action,'idle');
});
test('A real combo bats the ball back on both sides and Snatch stays dizzy for 60 frames',()=>{
 for(const side of [-1,1]){
  const {g,q,p,b}=setupAttack(380*side,195*side);p.face=side;q.hp=115;
  q.special('ball');ticks(g,45);g.playerMove('combo');ticks(g,20);
  assert.equal(q.hp,61);assert.equal(p.hp,100);assert.equal(b.action,'dizzy');
  assert.equal(b.dizzyUntil-b.since,60);ticks(g,b.dizzyUntil-g.frame-1);
  assert.equal(b.action,'dizzy');g.tick();assert.equal(b.action,'idle');
 }
});
test('The last eight frames allow a return, nine is too early',()=>{
 const {g,q,b,p}=setupAttack(380,195);q.special('ball');ticks(g,40);
 b.x=p.x+48+9*18;assert.equal(q.hit(b,10,'normal',1),false);
 g.tick();assert.equal(q.hit(b,10,'normal',1),true);assert.equal(q.ball.phase,'return');
});
test('Jumping the throw allows exactly three 5% ricochets then 40 frames dizzy',()=>{
 const {g,q,p,b}=setupAttack(380,195);q.special('ball');ticks(g,34);g.jump();
 const ball=q.ball;ticks(g,28);assert.equal(p.hp,100);
 ticks(g,200);assert.equal(ball.bounces,3);assert.equal(p.hp,85);
 assert.equal(b.action,'dizzy');assert.equal(b.dizzyUntil-b.since,40);
});
test('Snatch leaves a harmless target, attacks from behind, and the decoy pops to a real sword',()=>{
 const {g,q,b,p}=setupAttack(-380,82);p.face=1;p.pouch.items.serum=1;
 q.special('decoy');ticks(g,19);assert.ok(!q.decoy);g.tick();
 assert.ok(g.enemies().includes(q.decoy));assert.ok(b.hidden);
 g.playerMove('combo');ticks(g,12);assert.ok(!q.decoy);assert.ok(q.puff);
 assert.equal(q.hp,360);assert.equal(b.action,'steal');assert.ok(b.x<p.x);
 ticks(g,25);assert.equal(q.loot.held,'serum');
});
test('Fake gem explodes once and never fills the spare slot',()=>{
 const {g,q,p}=setupAttack(-350,265);q.special('fake');ticks(g,19);
 p.x=q.trap.x;ticks(g,20);assert.equal(p.hp,95);assert.ok(!q.trap);assert.equal(p.pouch.spareGem,null);
});
test('Playing dead can be punished, or leads to a solo kick even with a busy partner',()=>{
 for(const strike of [false,true]){
  const {g,q,a,p}=setupAttack(280,-400);q.special('dead');ticks(g,34);
  p.x=a.x-90;p.face=1;
  if(strike){g.applyDamage(a,10,0,1,'hit',0,'normal');assert.equal(q.yelp,g.frame);assert.equal(q.hp,350)}
  ticks(g,20);assert.equal(p.hp,strike?100:98);assert.ok(!q.loot.held);
 }
});
test('A free partner drags a frozen, shocked or downed imp to safety in either direction',()=>{
 for(const key of ['frozenUntil','shock','down'])for(const side of [-1,1]){
  const {g,q,a,b}=setupAttack(195*side,-230*side);
  const x=a.x;a[key]=45;assert.ok(q.help());ticks(g,23);
  assert.equal(b.action,'drag');assert.ok((a.x-x)*side>50);
  ticks(g,14);assert.ok(!q.rescue);assert.equal(a[key],45);
 }
});
test('Rescue at close range uses a slap, and a hit on the rescuer cancels the drag',()=>{
 const {g,q,a,b,p}=setupAttack(85,-290);a.frozenUntil=45;q.help();ticks(g,12);
 assert.ok(b.attack.rescue);ticks(g,13);assert.equal(p.hp,98);assert.ok(p.recoil<0);
 const v=setupAttack(210,-300);v.b.down=45;v.q.help();ticks(v.g,17);
 const x=v.b.x;v.q.hit(v.a,10,'normal',1);ticks(v.g,5);assert.ok(!v.q.rescue);assert.equal(v.b.x,x);
});
test('All trick sheets have twelve cells and reciprocal charge partners',()=>{
 for(const [id,keys] of Object.entries({snatch:['wave','fake','ball','squeeze','drag','dizzy','taunt'],snicker:['dead','charge','drag','taunt']})){
  const dir=path.join(dist,'assets',id),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  for(const key of keys){
   const a=m.moves[key],image=fs.readFileSync(path.join(dir,a.file));
   assert.equal(a.frames,12);assert.equal(image.readUInt32BE(16),m.cell[0]*6);
   assert.equal(image.readUInt32BE(20),m.cell[1]*2);
  }
  if(id==='snicker')assert.equal(m.moves.charge.partner,'snatch/squeeze');
  else assert.equal(m.moves.squeeze.partner,'snicker/charge');
 }
});
test('Checkpoint and knockdown grace prevent trick attacks, and death cancels an airborne ball',()=>{
 const {g,q,p,a,b}=setupAttack(380,195);g.ruins.protected=12;
 for(const id of ['ball','fake','dead','decoy'])assert.equal(q.special(id),false);
 ticks(g,12);p.down=22;ticks(g,39);assert.equal(q.special('ball'),false);
 g.tick();assert.ok(q.special('ball'));ticks(g,41);assert.equal(b.action,'ball');
 q.hit(a,500,'normal',1);assert.ok(!q.ball);ticks(g,80);assert.equal(p.hp,100);
});
test('AI can choose every trick and rescue, without manually commanding a special',()=>{
 for(const [roll,expected] of [[.04,'dead'],[.1,'fake'],[.17,'smoke']]){
  const {q,b,a}=setupAttack(470,-250);delete q.decide;
  const rolls=[.9,.9,roll];q.random=()=>rolls.shift()??.9;q.decide();
  assert.equal((expected==='dead'?a:b).action,expected);
 }
 const {q,a}=setupAttack(230,-190);delete q.decide;a.shock=24;q.decide();
 assert.equal(q.rescue.v,a);
});

const forestAPI=vm.runInNewContext(source.split('const $=q=>')[0]+'\n({Glade,FOREST_ROOMS,statusChance,ruinsWorld})');
function forestFight(key,ai='live'){
 return new forestAPI.Glade({start:'enchanted-forest',forestArea:forestAPI.FOREST_ROOMS.findIndex(r=>r.key===key),gem:'normal',ai});
}
function clearPatrol(g){
 const r=g.ruins;
 g.p.x=forestAPI.ruinsWorld(548);ticks(g,133);
 for(const w of g.skeletonWarriors)g.applyDamage(w.e,999,0,1,'strike',0,'storm');
 for(const e of r.spirits)g.applyDamage(e,999,0,1,'strike',0,'storm');
}
test('One active roster entry, two elite bodies, projectile ownership and exact forest placement',()=>{
 const roster=JSON.parse(fs.readFileSync(path.join(dist,'../tools/enemy-roster.json')));
 const matches=e=>e.id==='snicker-and-snatch';
 assert.equal(roster.enemies.filter(matches).length,1);assert.ok(!roster.planned.some(matches));
 assert.ok(!roster.enemies.find(matches).faction);
 const places=[];
 for(const {key} of forestAPI.FOREST_ROOMS){
  const g=forestFight(key),r=g.ruins;
  if(!r.imps&&!r.impWaiting)continue;
  places.push(key);
  const idle=forestFight(key,'idle');assert.ok(!idle.ruins.imps&&!idle.ruins.impWaiting);
  if(r.impWaiting){
   assert.ok(g.skeletonWarriors.length);assert.ok(!r.imps);
   clearPatrol(g);ticks(g,44);assert.ok(!r.imps);ticks(g,3);
  }
  const q=r.imps;assert.ok(q,key);assert.equal(g.enemies().length,2,key);
  for(const e of q.members){
   assert.equal(e.y,r.areaInfo.floor);
   assert.equal(forestAPI.statusChance(g,e),.35);assert.equal(forestAPI.statusChance(g,{owner:e}),.35);
  }
  assert.ok(q.safe());ticks(g,35);assert.ok(q.members.every(e=>!e.attack));
 }
 assert.deepEqual(places,['prism','library','crypt','canopy']);
});
test('The exit waits through patrol, warning and shared fight, then allows forward travel',()=>{
 for(const key of ['prism','library','crypt','canopy']){
  const g=forestFight(key),r=g.ruins,start=r.area;
  if(r.impWaiting){
   r.resolveForestExit(g,1070,r.floorHeight);assert.equal(r.area,start);
   clearPatrol(g);ticks(g,10);r.resolveForestExit(g,1070,r.floorHeight);assert.equal(r.area,start);ticks(g,40);
  }
  const q=r.imps;assert.ok(q,key);g.p.x=forestAPI.ruinsWorld(1060);g.tick();assert.equal(r.area,start);
  g.applyDamage(q.members[1],999,0,1,'strike',0,'normal');g.input.x=1;ticks(g,4);
  assert.equal(r.area,start+1,key);assert.ok(!r.imps);assert.ok(!g.enemies().some(e=>e.imp));
 }
});
test('After flight the next rest light restores once or drops overflow, including on checkpoint replay',()=>{
 for(const full of [true,false]){
  const g=forestFight('prism'),r=g.ruins,q=r.imps;
  q.decide=()=>{};q.random=()=>.1;ticks(g,50);g.p.pouch.spareGem='earth';q.loot.steal();
  ticks(g,601);assert.ok(q.fled);assert.equal(g.p.pouch.returnAtRest,'earth');
  if(full)g.p.pouch.spareGem='ice';
  g.p.x=forestAPI.ruinsWorld(1065);ticks(g,4);
  for(let i=0;i<2;i++){
   assert.equal(r.areaInfo.key,'shards');assert.equal(g.p.pouch.spareGem,full?'ice':'earth');
   assert.ok(!g.p.pouch.returnAtRest);assert.equal(r.pickups.filter(d=>d.id==='earth').length,full?1:0);
   if(!i){g.p.hp=0;ticks(g,110)}
  }
 }
});
test('Forest combat loads both atlases without a rehearsal URL',()=>{
 assert.match(html,/if\(prefs.start==='enchanted-forest'\)await Promise.all\(\[loadForestArt\(\),loadImpArt\(\)/);
});
test('Delayed arrivals leave room on both sides and a death restores the original patrol',()=>{
 for(const x of [550,590]){
  const g=forestFight('library'),r=g.ruins;clearPatrol(g);g.p.x=forestAPI.ruinsWorld(x);
  ticks(g,48);assert.ok(r.imps);
  for(const e of r.imps.members){
   assert.ok(Math.abs(e.x-g.p.x)>=170);assert.equal(e[e.kind],true);
  }
  g.p.hp=0;ticks(g,110);
  assert.equal(r.areaInfo.key,'library');assert.ok(r.impWaiting);assert.ok(!r.imps);
  assert.equal(g.skeletonWarriors.filter(w=>w.e.hp>0).length,2);
 }
});
