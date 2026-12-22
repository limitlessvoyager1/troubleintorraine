const {arena,ruinsWorld:X,poisonReina,tickFrogPoison,healReina}=require('./frog-fixture.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
test('Element damage, trapped choices, storm cooldown and change protection',()=>{
 const {g,b,e}=arena();b.begin();
 b.hurt(100,'earth');b.hurt(100,'ice');assert.equal(e.hp,2200);
 e.x=X(550);b.hurt(10,'storm');assert.equal(b.duration,30);b.start('idle');b.hurt(10,'storm');assert.equal(b.state,'idle');
 b.freeze(e.x);b.hurt(100,'earth');assert.equal(e.hp,2060);assert.equal(b.pick(),'lash');
 e.hp=600;b.tick();assert.equal(b.phase,1);e.hp--;b.tick();assert.equal(b.phase,2);assert.equal(b.hurt(100),false);
 g.frame=40;b.tick();b.hurt(10,'fire');assert.ok(!b.mist);g.frame+=600;assert.ok(b.mist);
 b.freeze(e.x);assert.equal(b.until.ice,g.frame+120);
 b.attack('slide');assert.equal(b.tell,14);b.attack('croak');assert.equal(b.tell,40);
});
test('Tongue tip reels, holds, mashing frees, failure chomps, guard parries',()=>{
 const {g,b,p}=arena();b.begin();b.strike('lash',true);g.frame+=20;b.tick();assert.equal(b.state,'held');
 assert.equal(b.duration,90);b.input('jump');assert.equal(b.duration,82);
 for(let i=0;i<11;i++)b.input('attack');assert.equal(b.state,'escape');
 b.start('held',90);g.frame+=90;b.tick();assert.equal(p.hp,90);assert.ok(p.down>g.frame);
 p.down=0;g.input.guard=true;p.guardState.cancelled=false;p.guardState.pressUntil=g.frame+7;
 b.strike('lash',true);assert.equal(b.duration,60);assert.equal(b.state,'stunned');
 p.guardState.pressUntil=g.frame+7;b.strike('spit');assert.equal(b.e.hp,2280);assert.equal(b.duration,20);
});
test('Crushing Leap catches airborne targets but a jump avoids the traveling wave',()=>{
 const {p,b,g,e}=arena();b.begin();p.y=126;b.attack('leap');g.frame=b.duration;b.tick();
 assert.equal(p.hp,82);assert.ok(p.vy<0);
 p.x=e.x+180;b.waves[1].hit=false;for(let i=0;i<26;i++)b.projectiles();assert.equal(p.hp,82);
});
test('Poison refreshes once, does six nonlethal ticks, and healing cures',()=>{
 const {g,p}=arena();poisonReina(g);poisonReina(g);
 for(let i=0;i<360;i++){g.frame++;tickFrogPoison(g);}
 assert.equal(p.hp,91);assert.ok(!p.frogPoison);
 p.hp=2;poisonReina(g);g.frame+=60;tickFrogPoison(g);assert.equal(p.hp,1);
 healReina(p,10);assert.ok(!p.frogPoison);
});
test('Croak drains a block, stun immunity and frantic mist',()=>{
 const {g,b,e,p}=arena();b.begin();e.x=p.x+130;b.phase=2;
 g.input.guard=true;b.strike('croak');assert.equal(p.guardEnergy,50);assert.ok(!b.locked());
 g.input.guard=false;b.strike('croak');assert.equal(b.until.stun,90);
 g.frame=91;b.stun(40);assert.ok(!b.locked());
 const hp=p.hp;for(let i=0;i<30;i++){g.frame++;b.terrain();}assert.ok(Math.abs(p.hp-hp+1.3)<.001);
});
test('Snack cooldown, three meals, and interception',()=>{
 const {b,g,e}=arena();b.begin();b.phase=2;e.hp=300;
 for(let i=0;i<3;i++){
  e.x=b.flies[0].x;b.history=['slide'];assert.equal(b.pick(),'snack');b.attack('snack');g.frame+=b.tell;b.tick();
  assert.equal(e.hp,372+72*i);assert.notEqual(b.pick(),'snack');g.frame+=900;
 }
 assert.notEqual(b.pick(),'snack');const n=b.flies.length;b.pop(b.flies[0]);assert.equal(b.flies.length,n-1);
});
test('Legs thaw even if ice overlaps, and a slide across ice skids into a wall',()=>{
 const {g,b,e,p}=arena();b.begin();e.x=X(555);p.x=X(158);
 b.freeze(e.x);g.frame=120;b.freeze(X(582));assert.equal(b.until.ice,180);
 g.frame=181;assert.ok(!b.trapped);
 b.r.frozenWater=[];e.x=X(320);p.x=X(1010);b.freeze(X(790));b.attack('slide');
 for(let i=0;i<90&&b.state==='slide';i++){g.frame++;b.tick();}
 assert.equal(b.state,'stunned');assert.equal(b.duration,60);
});
test('A frantic chain advances after fifteen frames, and three consecutive spits are disallowed',()=>{
 const {g,b}=arena();b.begin();b.phase=2;b.attack('spit');b.queue=['slide'];
 g.frame=b.tell;b.tick();assert.equal(b.state,'gap');
 g.frame+=15;b.tick();assert.equal(b.state,'slide');
 b.attack('spit');b.attack('spit');b.attack('spit');assert.notEqual(b.state,'spit');
});
