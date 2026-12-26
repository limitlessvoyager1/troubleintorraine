const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const html=read('index.html');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0]);
const ctx={Math:Object.create(Math),console};
const {Glade,startReinaBleed,stopReinaBleed,tickBloodMosquitoes,enemyCenter,paintBloodMosquitoes}=
 vm.runInNewContext(scripts.join('\n')+'\n;({Glade,startReinaBleed,stopReinaBleed,tickBloodMosquitoes,enemyCenter,paintBloodMosquitoes})',ctx);
function room(start='marsh',marshArea=0){
 ctx.Math.random=()=>.9;
 return new Glade({start,marshArea,jungleArea:0,ai:'live',heroHP:false});
}
function tick(g,n=1){while(n--)g.tick();}
function heavy(g){
 startReinaBleed(g,'Bite');startReinaBleed(g,'Bite');tick(g);
 return g.ruins?.mosquitoes;
}
function touch(g,s){
 s.started=g.frame-90;s.x=g.p.x;s.y+=g.p.y+84-enemyCenter(s);
}
test('Only Marsh and Jungle admit a swarm, excluding boss rooms and underwater',()=>{
 for(const start of ['marsh','jungle']){
  const g=room(start),before=g.enemies().length;
  const s=heavy(g);
  assert.ok(s);assert.equal(g.enemies().length,before+1);
  tick(g,89);assert.equal(g.ruins.mosquitoes,s);assert.equal(s.feeding,false);
  assert.equal(g.enemies().filter(e=>e.swarm).length,1);
  g.bossRoom=true;tick(g);assert.ok(!g.ruins.mosquitoes);
 }
 for(const g of [room('marsh',7),room('glade'),room('aqualis')])assert.ok(!heavy(g));
});
test('Light scent first rolls at 180, then every 60 frames, guaranteed at 600 if sustained',()=>{
 for(const [roll,when] of [[.029,180],[.03,600]]){
  const g=room();startReinaBleed(g,'Bite');
  // Keep a single light wound active beyond its normal eight seconds.
  g.p.marshBleed.until=700;
  const rolls=[];ctx.Math.random=()=>{rolls.push(g.frame);return roll;};
  for(g.frame=1;g.frame<when;g.frame++){
   tickBloodMosquitoes(g);assert.ok(!g.ruins.mosquitoes);
  }
  tickBloodMosquitoes(g);assert.ok(g.ruins.mosquitoes);
  assert.deepEqual(rolls,when===180?[180]:[180,240,300,360,420,480,540]);
 }
});
test('Early cure sends the swarm down the old trail for 600 ticks and starts a 1200-tick cooldown',()=>{
 const g=room(),s=heavy(g);
 tick(g,40);const x=g.p.x;stopReinaBleed(g,'moss');assert.equal(g.p.marshBleed.level,'light');
 stopReinaBleed(g,'moss');assert.ok(!g.p.isBleeding);g.p.x+=430;
 tick(g,599);assert.equal(g.ruins.mosquitoes,s);assert.ok(Math.abs(s.x-x)<2);assert.equal(s.feeding,false);
 tick(g);assert.ok(!g.ruins.mosquitoes);
 const end=g.frame+1200;
 startReinaBleed(g,'Bite');startReinaBleed(g,'Bite');
 g.frame=end-1;tickBloodMosquitoes(g);assert.ok(!g.ruins.mosquitoes);
 g.frame++;tickBloodMosquitoes(g);assert.ok(g.ruins.mosquitoes);
});
test('Contact drains exactly one HP per 20 ticks and rolls once per second (10%) to reopen a wound',()=>{
 for(const roll of [.099,.10]){
  const g=room(),s=heavy(g);
  touch(g,s);tick(g);stopReinaBleed(g,'moss');assert.equal(g.p.marshBleed.level,'light');
 stopReinaBleed(g,'moss');assert.ok(!g.p.isBleeding);
  const hp=g.p.hp;
  g.p.statusLocks={};g.statusRandom=()=>roll;   // skip the 15 s re-infliction lock left by the moss
  tick(g,18);assert.equal(g.p.hp,hp);
  tick(g);assert.equal(g.p.hp,hp-1);
  tick(g,40);assert.equal(g.p.hp,hp-3);
  assert.equal(g.p.isBleeding,roll<.10);
 }
});
test('Fire and Storm repel feeding and scatter immediately on attack contact',()=>{
 for(const form of ['fire','storm']){
  const g=room('jungle'),s=heavy(g);
  g.activate(form);touch(g,s);tick(g,25);
  assert.ok(!s.feeding);assert.ok(Math.hypot(s.x-g.p.x,enemyCenter(s)-g.p.y-84)>65);
  assert.ok(g.applyDamage(s,1,0,1,'Elemental strike',0,form));
  assert.ok(!g.enemies().includes(s));assert.equal(g.mosquitoReady,g.frame+1200);
 }
});
test('Ice halves pursuit speed, and a sword and arrow each remove three swarm HP',()=>{
 const g=room(),s=heavy(g);
 s.started=g.frame-90;s.y+=g.p.y+84-enemyCenter(s);
 const x=s.x;tick(g);const step=x-s.x;
 assert.ok(Math.abs(step-205/60)<.001);
 g.applyDamage(s,40,0,1,'Ice Slice',0,'ice');
 const next=s.x;tick(g);assert.ok(Math.abs(next-s.x-step/2)<.001);
 assert.equal(s.hp,27);
 s.x=g.p.x+85;
 g.projectiles.push({x:g.p.x,y:enemyCenter(s),dir:1,speed:3000,life:10,damage:15,force:0,form:'normal',name:'Arrow'});
 tick(g);assert.equal(s.hp,24);
 for(let i=0;i<8;i++)g.applyDamage(s,20,0,1,'Sword',0,i%2?'earth':'magnetic');
 assert.equal(s.hp,0);assert.ok(!g.ruins.mosquitoes);
});
test('A live sword swing damages one cloud once, with no feeding damage during the warning',()=>{
 const g=room(),s=heavy(g);
 s.x=g.p.x;s.y+=g.p.y+84-enemyCenter(s);
 tick(g,28);assert.equal(g.p.hp,100);
 tick(g);assert.equal(g.p.hp,99);assert.equal(s.contact,0); // heavy drain only
 touch(g,s);s.x+=72;
 assert.ok(g.playerMove('combo'));
 tick(g,26);assert.equal(s.hp,27);
 assert.equal(g.ruins.mosquitoes,s);
});
test('The procedural renderer changes from a dark warning to a red feeding cloud',()=>{
 const g=room(),s=heavy(g),colors=[];
 const c={save(){},restore(){},translate(){},beginPath(){},ellipse(){},fill(){},
  createRadialGradient(){return {addColorStop(i,color){if(!i)colors.push(color);}};}};
 paintBloodMosquitoes(c,g,1120);
 touch(g,s);tick(g);
 paintBloodMosquitoes(c,g,1120);
 assert.match(colors[0],/15,10,22/);assert.match(colors[1],/199,20,32/);
});
