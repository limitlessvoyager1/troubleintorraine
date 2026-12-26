const {arena,ruinsWorld:X,poisonReina,applyReinaStatus,tickReinaStatus,REINA_STATUS,healReina}=require('./frog-fixture.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
test('Element damage, trapped choices, storm cooldown and change protection',()=>{
 const {g,b,e}=arena();b.begin();
 // Earth is neutral against the frog; ice is its weakness.
 b.hurt(100,'earth');b.hurt(100,'ice');assert.equal(e.hp,2150);
 e.x=X(550);b.hurt(10,'storm');assert.equal(b.duration,30);b.start('idle');b.hurt(10,'storm');assert.equal(b.state,'idle');
 b.freeze(e.x);b.hurt(100,'earth');assert.equal(e.hp,2000);assert.equal(b.pick(),'lash');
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
test('Toxin hits poison 20% of the time; poison refreshes without stacking, ticks six times, keeps 10% and healing cures',()=>{
 const {g,p}=arena(),e={frog:true};
 g.statusRandom=()=>.25;assert.equal(poisonReina(g,e),false);assert.ok(!p.poison);
 g.statusRandom=()=>.19;assert.equal(poisonReina(g,e),true);assert.ok(p.poison);
 delete g.statusRandom;
 applyReinaStatus(g,'poison',e);
 for(let i=0;i<REINA_STATUS.poison.duration;i++){g.frame++;tickReinaStatus(g);}
 assert.equal(p.hp,p.max-6);assert.ok(!p.poison);
 p.hp=p.max*.105;g.frame+=REINA_STATUS.relock;applyReinaStatus(g,'poison',e);g.frame+=60;tickReinaStatus(g);assert.equal(p.hp,p.max*.10);
 healReina(p,10);assert.ok(!p.poison);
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
test('Storm hits on the frog in the water do 1.5 times damage, but only while Reina stands out of the water',()=>{
 const {g,b,e,p}=arena('storm');b.begin();
 e.x=X(580);p.x=X(150);p.y=0;b.hurt(100,'storm');assert.equal(e.hp,2250);assert.ok(b.until.shock>g.frame);
 e.x=X(950);b.hurt(100,'storm');assert.equal(e.hp,2150);
 const w=arena('storm');w.b.begin();w.e.x=X(620);w.p.x=X(560);w.p.y=0;
 w.b.hurt(100,'storm');assert.equal(w.e.hp,2300);assert.ok(!(w.b.until.shock>w.g.frame));
});
test('Ice traps the frog only if Reina freezes the water from solid ground',()=>{
 const a=arena('ice');a.b.begin();a.e.x=X(600);a.p.x=X(560);a.p.y=0;
 assert.equal(a.b.freeze(a.e.x),false);assert.ok(!a.b.trapped);
 const s=arena('ice');s.b.begin();s.e.x=X(600);s.p.x=X(150);s.p.y=0;
 assert.ok(s.b.freeze(s.e.x));assert.ok(s.b.trapped);
});
test('Fire burns away the frantic toxic cloud for 10 seconds, by a hit or a fire attack in the cloud',()=>{
 const {g,b,e}=arena('fire');b.begin();e.hp=500;b.tick();g.frame+=60;b.tick();assert.ok(b.mist);
 b.hurt(10,'fire');assert.ok(!b.mist);g.frame+=599;assert.ok(!b.mist);g.frame+=2;assert.ok(b.mist);
 g.projectiles.push({x:e.x+40,y:e.y+90,form:'fire',life:9});b.terrain();assert.ok(!b.mist);assert.equal(b.until.fire,g.frame+600);
});
test('The slide, tongue and grounding fixes are real art, not reused idle frames',()=>{
 const dir=require('node:path').resolve(__dirname,'../dist/assets/frantic-frog'),fs=require('node:fs'),crypto=require('node:crypto');
 const md5=n=>crypto.createHash('md5').update(fs.readFileSync(dir+'/'+n+'.png')).digest('hex');
 assert.notEqual(md5('slide'),md5('idle'));assert.notEqual(md5('drop'),md5('slide'));
 assert.notEqual(md5('airborne'),md5('hop'));assert.notEqual(md5('landing'),md5('hit'));assert.notEqual(md5('lash'),md5('spit'));
 const src=fs.readFileSync(require('node:path').resolve(__dirname,'../dist/toxic-hollow.js'),'utf8');
 assert.ok(src.includes('function frogTongue('));assert.ok(!src.includes("frogSheet('tongue')"));
});
