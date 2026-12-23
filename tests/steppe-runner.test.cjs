const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,STEPPE_RUNNER,tickReinaBleed};',context);
const {Glade,STEPPE_RUNNER:k,tickReinaBleed}=context.api;
function scene(pair=false){
 context.Math.random=()=>.99;
 const g=new Glade({start:'skyscale',skyscaleArea:pair?5:0,gemTime:'unlimited'});
 const pack=g.ruins.pack,[r,b]=pack.members,p=g.p,e=r.e;
 p.x=1720;p.y=p.floorY=g.ruins.ground(600);r.move(p.x+108);e.face=-1;
 if(b){b.move(p.x-214);b.e.face=1;pack.lead=r}
 function advance(n){for(let i=0;i<n;i++){g.frame++;pack.tick()}}
 return {g,p,e,r,b,pack,advance};
}
test('Red-spiked Runner ships all 20 animations and six form pairs',()=>{
 const base=path.join(dist,'assets/steppe-runner'),a=JSON.parse(fs.readFileSync(path.join(base,'manifest.json')));
 assert.equal(Object.keys(a.moves).length,20);
 for(const [name,m] of Object.entries(a.moves)){
  assert.equal(m.frames,['call','defeat'].includes(name)?14:12);
  for(const form of m.paired?['normal','fire','storm','magnetic','ice','earth']:['normal'])
   assert.ok(fs.statSync(path.join(base,m.file.replace('{form}',form))).size>10000)
 }
 assert.ok(Object.isFrozen(k));
});
test('Ice slows for 90 frames and amplifies damage, Earth halves damage, sprinting arrows stumble',()=>{
 const {r,e,g,p,advance}=scene();r.move(p.x+550);advance(1);
 assert.equal(r.state,'sprint');assert.ok(Math.abs(p.x+550-e.x-352*1.3/60)<.001);
 g.applyDamage(e,10,0,1,'Fletch',0,'normal');assert.equal(r.state,'stumble');
 advance(11);assert.equal(r.state,'stumble');advance(1);assert.ok(r.free);
 g.applyDamage(e,10,0,1,'Slash',0,'ice');assert.equal(e.slow,g.frame+90);
 g.applyDamage(e,10,0,1,'Slash',0,'earth');assert.equal(e.max-e.hp,30);
 r.finish();const x=e.x;advance(1);assert.ok(Math.abs(x-e.x-k.sprint*.7/60)<.001);
});
test('Turn retaliation has eight frames of warning and a ninety frame lockout',()=>{
 const {r,p,e,advance}=scene();p.x=e.x+90;advance(1);
 assert.equal(e.face,1);assert.equal(r.state,'whip');assert.equal(r.warning,8);
 r.finish();p.x=e.x-90;advance(1);assert.equal(e.face,-1);assert.notEqual(r.state,'whip');
});
test('Recovery punish, charge interruption, and three-hit retreat',()=>{
 const {r,g,p,advance}=scene();
 p.move={id:'combo',start:-12,def:{windows:[{first:2,last:5}]},contacts:new Set()};
 advance(1);assert.equal(r.state,'bite');assert.equal(r.warning,10);
 r.finish();p.move=null;g.chargeGesture={kind:'power'};advance(1);assert.equal(r.state,'bite');
 advance(8);assert.equal(g.chargeGesture,null);
 r.finish();for(let j=0;j<3;j++)r.hurt(3,'Slash','normal');
 assert.equal(r.state,'hop');assert.equal(Math.abs(r.to-r.from),120);
});
// The second bite comes 16 frames after the first, after the 12-frame hit stagger, so it can be guarded.
test('Double Bite probability boundaries, sixteen-frame gap, block and parry',()=>{
 for(const [hit,roll,follow] of [[true,.699,true],[true,.7,false],[false,.399,true],[false,.4,false]]){
  const {r,g,p,advance}=scene();context.Math.random=()=>roll;
  r.attack('bite');if(!hit)p.x-=180;advance(14);assert.equal(r.state==='double',follow);
  if(hit&&follow){advance(15);assert.equal(p.hp,94);advance(1);assert.equal(p.hp,88)}
 }
 {
  const {r,g,p,advance}=scene();context.Math.random=()=>0;
  r.attack('bite');advance(14);assert.equal(p.hp,94);assert.equal(r.state,'double');
  advance(13);g.input.guard=true;advance(3);assert.equal(p.hp,91);
 }
 for(const parry of [true,false]){
  const {r,g,p,advance}=scene();g.input.guard=true;p.guardState.pressUntil=parry?20:0;
  r.attack('bite');advance(14);assert.equal(p.hp,parry?100:97);
  if(parry){assert.equal(r.state,'stagger');assert.equal(r.duration,40)}
 }
});
test('Leap commits on frame 18, a late dodge leaves a 45-frame skid',()=>{
 const {r,p,advance}=scene();r.move(p.x+275);r.attack('crouch');p.x+=30;advance(18);
 assert.equal(r.target,p.x);p.x-=130;advance(23);assert.equal(r.state,'skid');
 advance(44);assert.equal(r.state,'skid');advance(1);assert.ok(r.free);
});
test('Maul ignores guard and hits on landing and every 30 frames, bleeding ticks twice as hard and Fire cures it',()=>{
 for(const roll of [.749,.75]){
  const {pack,g,p,r,advance}=scene();g.input.guard=true;context.Math.random=()=>roll;
  r.attack('crouch');advance(41);assert.equal(pack.hold,r);assert.equal(p.hp,96);
  for(let n=1;n<=3;n++){advance(30);assert.equal(p.hp,96-n*4)}
  advance(10);assert.ok(!pack.hold);assert.equal(!!p.isBleeding,roll<.75);
  assert.equal(pack.safe,p.down+30);
  if(p.isBleeding){g.frame+=60;tickReinaBleed(g);assert.equal(p.hp,82);g.activate('fire');tickReinaBleed(g);assert.ok(!p.isBleeding)}
 }
});
test('Attack and Jump remove eight ticks each, early escapes bleed only after bites, then 20 ticks of stumble',()=>{
 for(const [age,roll,bleed] of [[0,0,false],[31,.399,true],[61,.4,false]]){
  const {g,p,r,pack,advance}=scene();context.Math.random=()=>roll;
  r.attack('crouch');advance(41+age);g.command('jump');g.command('attack');assert.equal(r.limit,84);
  while(r.state==='maul')g.command('jump');
  assert.equal(!!p.isBleeding,bleed);advance(12);assert.ok(!pack.hold);
  assert.equal(r.state,'stumble');assert.equal(r.duration,20);
 }
});
test('Tail sweep works behind, guarding avoids knockdown and jumping avoids the sweep',()=>{
 for(const mode of ['hit','guard','air']){
  const {p,g,e,r,advance}=scene();r.attack('whip');p.x=e.x+115;
  if(mode==='guard')g.input.guard=true;if(mode==='air')p.y+=110;
  advance(10);assert.equal(p.hp,mode==='hit'?93:mode==='guard'?96.5:100);
  assert.equal(p.down>g.frame,mode==='hit');
 }
});
test('Backup thresholds, cancellation, once-only limit and full-health entrance behind Reina',()=>{
 const {pack,r,g,p,advance}=scene();context.Math.random=()=>0;
 assert.ok(!pack.canCall(r));p.hp=25;
 for(const n of [.199,.2]){context.Math.random=()=>n;assert.equal(pack.canCall(r),n<.2)}
 r.e.hp=r.e.max*.25;
 for(const n of [.449,.45]){context.Math.random=()=>n;assert.equal(pack.canCall(r),n<.45)}
 r.attack('call');advance(49);assert.equal(pack.live.length,1);advance(1);assert.equal(pack.live.length,2);
 const b=pack.live[1];assert.ok(b.e.x<p.x&&b.e.hp===b.e.max);assert.ok(!pack.canCall(b));
 const other=scene();other.p.hp=24;other.r.attack('call');other.r.hurt(2,'slash','normal');
 assert.equal(other.r.state,'stagger');assert.equal(other.r.duration,30);assert.ok(!other.pack.canCall(other.r));
});
test('Pack alternates after 20 frames, spaces leaps, waits during knockdown, and hisses on loss',()=>{
 const {p,g,r,b,pack,advance}=scene(true);
 r.attack('bite');assert.equal(b.attack('whip'),false);advance(26);
 assert.equal(pack.turn,b);advance(19);assert.ok(!pack.owner);advance(1);assert.equal(pack.owner,b);
 b.finish();p.down=g.frame+70;advance(65);assert.ok(!pack.owner);
 p.down=0;r.attack('crouch');r.finish();advance(21);assert.ok(!b.attack('crouch'));
 b.finish();r.hurt(999,'hit','normal');assert.equal(b.state,'hiss');
});
test('A feint draws no damage, and the third consecutive bite is replaced with a sweep',()=>{
 const {p,r,advance}=scene();
 r.attack('feint');advance(12);assert.equal(p.hp,100);assert.ok(r.free);
 for(let i=0;i<2;i++){r.attack('bite');r.finish()}
 r.attack('bite');assert.equal(r.state,'whip');
});
test('Called runners cannot call even if the original dies, and a retry clears pack and hold state',()=>{
 const {g,r,pack}=scene();pack.summon(r);const other=pack.members[1];
 r.hurt(999,'hit','ice');other.e.hp=1;context.Math.random=()=>0;
 assert.equal(pack.canCall(other),false);g.reset();assert.equal(g.ruins.pack.live.length,1);assert.ok(!g.ruins.pack.hold);
});
test('The flanker crosses to the far side instead of chasing the lead, then waits its turn',()=>{
 const {pack,b,p,r,advance}=scene(true);
 b.move(p.x+245);pack.lead=r;r.attack('bite');advance(1);assert.ok(b.crossing);
 advance(34);assert.ok(b.e.x<p.x);assert.ok(b.dist>=140&&b.dist<=300);assert.equal(pack.owner,null);
});
// Repeatable normal-speed input traces, including hitstop. Use real attacks,
// movement, dodges and guard. Never manipulate HP or skip the recovery frames.
// The bot stands just outside the drake's body, holds guard through every tell and only
// swings when no drake is mid-tell, like a patient player.
for(const [area,seed,seconds] of [[0,2,[10,18]],[5,25,[32,42]]]){
 test('Normal-form timing and fair attack windows in '+(area?'Ashrise Ridge':'Windswept Steppe'),()=>{
  let z=seed;
  context.Math.random=()=>((z=Math.imul(1664525,z)+1013904223>>>0)/4294967296);
  const g=new Glade({start:'skyscale',skyscaleArea:area}),pack=g.ruins.pack,p=g.p;
  let ticks=0,lastLeap=-Infinity;
  for(;ticks<3600&&pack.live.length&&p.hp>0;ticks++){
   const r=pack.live.sort((a,b)=>a.dist-b.dist)[0],dir=Math.sign(r.e.x-p.x);
   g.input.x=r.dist>k.body+12||p.face!==dir?dir:0;g.input.run=false;
   if(pack.hold){
    if(ticks%2===0)g.command('attack');
   }else{
    if(pack.live.some(q=>!q.crossing&&q.state==='leap'&&q.age<6)&&!p.move)g.command('dodge');
    if(pack.live.some(q=>['bite','double','whip'].includes(q.state)&&q.age<q.warning)&&!p.move){
     g.input.guard=true;
    }else{
     g.input.guard=false;
     if(!pack.live.some(q=>['crouch','bite','double','whip'].includes(q.state))&&r.dist<k.body+30&&ticks%12===0)g.command('attack');
    }
   }
   g.tick();
   assert.ok(pack.live.filter(q=>['bite','double','whip','crouch','leap','maul'].includes(q.state)).length<=1);
   if(pack.leapAt!==lastLeap){assert.ok(pack.leapAt-lastLeap>=60);lastLeap=pack.leapAt}
  }
  assert.ok(p.hp>0);assert.equal(pack.live.length,0);
  assert.ok(ticks>=seconds[0]*60&&ticks<=seconds[1]*60,'elapsed seconds '+ticks/60);
 });
}
// Reina stays outside the drake's body, and her sword still reaches it from there.
test('Reina cannot stand inside the drake, and her basic attack reaches it from outside',()=>{
 const {r,g,p}=scene();
 g.ruins.pack.separate();assert.ok(Math.abs(p.x-r.e.x)>=k.body-1,'gap '+Math.abs(p.x-r.e.x));
 for(const gap of [k.body,k.body+30]){
  const {r,g,p}=scene();r.move(p.x+gap);r.e.face=-1;p.face=1;g.ruins.protected=0;g.frame=300;
  r.think=()=>{};const hp=r.e.hp;g.command('attack');for(let i=0;i<30;i++)g.tick();
  assert.ok(r.e.hp<hp,'no hit from '+gap);
 }
});
// A dodge near a free drake is answered by a tail whip that lands as the dodge ends.
// Dodging away out of range escapes it, and it never answers a dodge during its own attack.
test('Tail whip counters a dodge made while the drake is not attacking',()=>{
 const run=(dx,setup)=>{
  const {r,g,p}=scene();g.frame=400;g.ruins.protected=0;r.move(p.x+230);r.e.face=-1;r.last=-999;r.next=1e9;r.set('stalk',999);
  setup?.(r,g);const hp=p.hp;g.input.x=dx;p.face=dx<0?-1:1;g.command('dodge');assert.equal(p.move?.id,'dodge');
  const states=new Set();for(let i=0;i<70;i++){g.tick();states.add(r.state);if(i>2)g.input.x=0}
  return {states,dmg:hp-p.hp};
 };
 const toward=run(1);assert.ok(toward.states.has('whip'));assert.ok(toward.dmg>0);
 const away=run(-1);assert.ok(!away.states.has('whip'));assert.equal(away.dmg,0);
 const busy=run(1,r=>{r.attack('crouch')});assert.ok(!busy.states.has('whip'));
});
test('A drake met alone dashes back in to bite after a full combo; a placed pair does not',()=>{
 const {r,g,advance}=scene();r.hits=[g.frame,g.frame];r.hurt(5,'combo','normal');
 assert.equal(r.state,'hop');assert.ok(r.answer);
 const pair=scene(true);pair.r.hits=[pair.g.frame,pair.g.frame];pair.r.hurt(5,'combo','normal');
 assert.equal(pair.r.state,'hop');assert.ok(!pair.r.answer);
 for(let i=0;i<200&&r.answer;i++)advance(1);
 assert.ok(['bite','double'].includes(r.state)||r.history.at(-1)==='bite');
});
