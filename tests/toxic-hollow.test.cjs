const {arena,ruinsWorld:X,marshPlayerRules,applyReinaStatus}=require('./frog-fixture.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
test('Hollow intro, wall, checkpoint, clean retry and calm revisit',()=>{
 const {g,r,b,p,e}=arena();
 assert.equal(r.area,7);assert.equal(r.areas[6].name,'Colossus Basin');assert.equal(g.enemies().length,1);
 assert.equal(b.hurt(500),false);g.command('attack');assert.equal(b.state,'idle');
 p.x=X(1100);g.tick();assert.ok(p.x<=X(1080));assert.ok(!r.done);
 b.puddle(X(70));b.phase=2;p.hp=0;
 for(let i=0;i<91;i++)g.tick();
 assert.equal(p.hp,p.max);assert.equal(r.frog.phase,1);assert.equal(r.puddles.length,0);
 assert.equal(r.frog.e.hp,2400);assert.equal(r.frog.age,360);assert.equal(p.x,X(72));
 for(let i=0;i<60;i++)g.tick();
 r.frog.hurt(2400);r.advance(g);assert.ok(!r.done);
 for(let i=0;i<144;i++)g.tick();
 assert.equal(r.frog.state,'clear');r.advance(g);assert.ok(r.done);
 r.enter(g,7);assert.equal(g.enemies().length,0);
 for(const i of [1,6]){r.enter(g,i);assert.equal(r.colossi.length,1);}
});
test('Banks, shallow edges, marsh, stones, air casts and ice coverage',()=>{
 const {b,p,g,r,e}=arena('ice');b.begin();
 for(const [x,y,speed] of [[359,0,1],[380,0,.75],[530,0,.55],[450,35,1],[515,13,1],[944,0,1]]){
  p.x=X(x);p.y=y;assert.equal(marshPlayerRules(g).speed,speed);
 }
 p.x=e.x=X(420);assert.equal(b.freeze(X(520)),false);
 p.y=120;assert.ok(b.freeze(X(420)));p.y=0;assert.equal(marshPlayerRules(g).speed,1);
 assert.equal(b.until.ice,180);assert.equal(r.frozenWater[0].right-r.frozenWater[0].left,260);
 b.freeze(X(590));b.freeze(X(800));assert.equal(r.frozenWater.length,2);assert.ok(!b.ice(X(400)));
 g.frame=480;assert.ok(!b.ice(X(600)));
});
test('Slide breaks a stone, leap sinks pads and nearby stones, riders sink after 90 ticks',()=>{
 const {b,p,r,g,e}=arena();b.begin();const [a,d,z,l]=r.platforms;
 e.x=X(450);b.smash(false);assert.ok(a.underwater&&!d.underwater);
 g.frame=599;b.terrain();assert.ok(a.underwater);g.frame++;b.terrain();assert.ok(!a.underwater);
 p.x=X(515);p.y=13;for(let i=0;i<90;i++){g.frame++;b.terrain();}
 assert.ok(l.underwater);g.frame+=120;b.terrain();assert.ok(!l.underwater);
 e.x=X(610);b.smash(true);assert.ok(!a.underwater&&d.underwater&&z.underwater&&l.underwater);
});
test('Puddles cap, drift, grounded damage and expiry, fire removal and renewing antidotes',()=>{
 const {g,r,b,p}=arena();b.begin();p.x=X(256);
 for(let i=0;i<7;i++)b.puddle(X(i?256:900));b.puddle(X(400));
 assert.equal(r.puddles.length,6);p.y=50;
 for(let i=0;i<30;i++){g.frame++;b.terrain();}
 assert.equal(p.hp,100);assert.equal(r.puddles[0].x,X(256));assert.ok(Math.abs(r.puddles.at(-1).x-X(409))<.01);
 p.y=0;for(let i=0;i<30;i++){g.frame++;b.terrain();}assert.equal(p.hp,98.5);
 g.projectiles=[{x:p.x,y:30,element:'fire'}];b.terrain();assert.equal(r.puddles.length,1);
 g.frame=360;b.terrain();assert.equal(r.puddles.length,0);
 applyReinaStatus(g,'poison','toxin');p.x=X(112);b.terrain();assert.ok(!p.poison);assert.equal(b.herbs[0].ready,3060);
});
