const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
const html=read('index.html');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],
  fs.readFileSync(path.join(__dirname,'fixtures/earth-golem-arena.js'),'utf8'),
  '({Glade,EarthGolem,earthTrial,earthGolemPose,ryuhyoBoss,k:EARTH_GOLEM})');
const {Glade,EarthGolem,earthTrial,earthGolemPose,ryuhyoBoss,k}=vm.runInNewContext(scripts.join('\n'));
const manifest=JSON.parse(read('assets/earth-golem/manifest.json'));
function setup(dx=150,roll=0){
  const g=new Glade({start:'arena',factions:false,ai:'idle'}),p=g.p;
  g.frame=100;
  Object.assign(p,{x:1650+dx,face:-Math.sign(dx),floorY:0,y:0});
  const events=[];
  const h=g.earthGolem=new EarthGolem(g,1650,{random:()=>roll,onEvent:name=>events.push(name)});
  function tick(n=1){
    for(let i=0;i<n;i++){
      g.frame++;h.tick();
      const [name,t]=earthGolemPose(h);
      assert.ok(manifest.moves[name]&&Number.isFinite(t),h.state+' '+name);
    }
  }
  const hit=(form='normal',source={},dir=-h.e.face)=>g.applyDamage(h.e,20,850,dir,'Sword',230,form,0,source);
  return {h,p,g,tick,hit,events};
}

test('Stoneborne elite is unplaced, has a named bar and cannot replace the Ice Golem',()=>{
  const roster=require('../tools/enemy-roster.json').enemies;
  const rows=roster.filter(e=>e.id==='earth-golem');
  assert.equal(rows.length,1);
  assert.ok(rows[0].faction&&rows[0].elite&&!rows[0].placed);
  assert.equal(rows[0].factionName,'Stoneborne');
  assert.ok(roster.some(e=>e.id==='ice-golem'));
  assert.ok(!html.includes('new EarthGolem('));
  assert.equal(new Glade().earthGolem,undefined);
  assert.ok(Object.values(manifest.moves).every(d=>d.frames>=12));
});
test('Elements, feedback, flinch and stacked frontal weak spots',()=>{
  for(const [form,mult] of Object.entries({normal:1,storm:1.5,fire:.5,earth:.5,ice:1,magnetic:1})){
    const {h,hit,events}=setup();
    hit(form);assert.equal(h.e.hp,k.hp-20*mult);
    assert.equal(events.includes('RESIST'),mult<1);
    assert.equal(h.state,'walk');
  }
  const {h,hit,tick}=setup();
  hit('normal',{id:'charge'});assert.equal(h.state,'flinch');
  tick(13);assert.equal(h.state,'flinch');tick();assert.equal(h.state,'walk');
  h.begin('smash');hit('storm');hit('storm',{},1);
  assert.equal(h.e.hp,k.hp-20-45-30);
});
for(const dir of [1,-1]){
  test('Standing sword range and unguardable Smash flattening '+dir,()=>{
    const {h,p,g,tick}=setup(k.body*dir);
    p.move={dir:-dir};
    assert.ok(g.near(p,h.e,{reach:90,height:110}));
    p.move=null;g.input.guard=true;h.begin('smash');tick(29);assert.equal(p.hp,100);
    tick();assert.equal(p.hp,84);assert.ok(h.flat);
    assert.equal(g.playerMove('combo'),false);assert.equal(g.command('jump'),false);
    tick(59);assert.ok(h.flat);tick();assert.ok(!h.flat);
    tick(9);assert.equal(h.state,'recover');tick();assert.equal(h.state,'walk');
    tick(29);assert.equal(h.state,'walk');tick();assert.equal(h.state,'tell');
  });
  test('Crash run knocks down, follows only its own victim, then exposes the core '+dir,()=>{
    const {h,p,tick,hit}=setup(dir*430);
    h.begin('crash');tick(28);assert.equal(h.state,'run');
    tick(48);assert.equal(p.hp,94);assert.equal(h.state,'flight');
    tick(21);assert.equal(p.hp,94);tick();assert.equal(p.hp,72);assert.ok(h.flat);
    hit();assert.equal(h.e.hp,k.hp-20);tick(30);hit();assert.equal(h.e.hp,k.hp-50);
    tick(59);assert.equal(h.state,'recover');tick();assert.equal(h.state,'walk');
  });
}
test('A missed run locks the landing marker and only hits underneath it',()=>{
  for(const d of [0,143]){
    const {h,p,tick}=setup(500);p.y=190;
    h.begin('crash');tick(28+84);assert.equal(h.state,'flight');
    p.y=0;p.x=h.landing-d;tick(22);assert.equal(p.hp,d?100:78);
  }
});
test('Swing catches jumps, respects guard and misses after a dodge',()=>{
  for(const mode of ['air','guard','dodge','far']){
    const {h,p,g,tick}=setup(250);
    h.begin('swing');tick(25);
    if(mode==='air')p.y=250;
    if(mode==='guard')g.input.guard=true;
    if(mode==='dodge')p.move={id:'dodge',start:g.frame,form:'normal',def:{windows:[],duration:35}};
    if(mode==='far')p.x+=51;
    tick();assert.equal(p.hp,mode==='air'?88:mode==='guard'?94:100,mode);
    assert.equal(p.vy>0,mode==='air');
  }
});
test('Combo jabs are guardable and the final cross breaks guard',()=>{
  for(const guarded of [false,true]){
    const {h,p,g,tick}=setup();g.input.guard=guarded;h.begin('combo');
    tick(15);assert.equal(p.hp,100);
    tick();assert.equal(p.hp,guarded?97.5:95);
    tick(12);assert.equal(p.hp,guarded?95:90);
    tick(12);assert.equal(p.hp,guarded?85:80);
    if(guarded)assert.ok(p.guardState.brokenUntil>g.frame);
    else assert.ok(p.recoil>0);
  }
});
test('Every attack ignores heavy stagger, preserves duration and opens for the listed time',()=>{
  for(const id of ['combo','smash','swing','crash']){
    const {h,p,tick,hit}=setup(400);p.y=410;h.begin(id);
    tick(4);hit('normal',{heavy:true});
    assert.equal(h.state,'tell');assert.equal(h.age,4);
    assert.equal(h.e.x,1650);assert.equal(h.e.recoil,0);
    for(let i=0;i<180&&h.state!=='recover';i++)tick();
    assert.equal(h.state,'recover');hit('normal',{heavy:true});
    tick(k[id].recovery-1);assert.equal(h.state,'recover');tick();assert.equal(h.state,'walk');
    tick(29);assert.ok(['walk','turn'].includes(h.state));tick();assert.notEqual(h.state,'recover');
  }
});
test('Ice Unique slows the local clock and magnetism pauses a pending attack',()=>{
  const {h,g,p,tick,hit}=setup();
  g.gem={type:'ice',begun:0,limit:Infinity};
  h.begin('smash');assert.ok(g.actionInput('unique',true));tick(45);assert.equal(h.age,27);
  assert.equal(p.hp,100);tick(5);assert.equal(p.hp,84);tick(69);assert.ok(h.slowed);
  tick();assert.ok(!h.slowed);tick(239);assert.equal(h.iceUnique(),false);tick();assert.ok(h.iceUnique());
  const s=setup();s.h.begin('swing');s.tick(14);s.hit('magnetic');
  s.tick(44);assert.equal(s.h.age,14);assert.ok(s.h.frozen);s.tick(12);assert.equal(s.p.hp,88);
  s.tick(423);s.hit('magnetic');assert.ok(!s.h.frozen);s.tick();s.hit('magnetic');assert.ok(s.h.frozen);
});
test('Distance rolls, anti-air priority, allies, turn speed and attack repetition',()=>{
  for(const [dx,roll,result] of [[170,.49,'combo'],[170,.5,'smash'],[160,.8,null],
    [190,.44,'smash'],[300,.45,'swing'],[300,.8,null],[350,0,null],[351,.49,'crash'],[351,.5,null]]){
    assert.equal(setup(dx,roll).h.choose(),result);
  }
  const {h,p,tick}=setup(260,.99);p.y=120;assert.equal(h.choose(),'swing');
  p.y=0;p.move={};h.allies=()=>[{hp:1,x:p.x+40}];assert.equal(h.choose(),'swing');
  h.last='swing';h.repeat=2;assert.equal(h.begin('swing'),false);
  p.x=h.e.x-180;tick(30);assert.equal(h.e.face,1);tick();assert.equal(h.e.face,-1);
});
test('Smash shockwave only trips grounded targets below 30 percent',()=>{
  for(const [ratio,y,damage] of [[.3,0,0],[.29,0,4],[.29,35,0]]){
    const {h,p,tick}=setup(245);p.y=y;h.e.hp=h.e.max*ratio;
    h.begin('smash');tick(30);assert.equal(p.hp,100-damage);assert.ok(!p.down);
  }
});
test('Down, get-up grace and checkpoint protection suppress attacks',()=>{
  const {h,g,p,tick}=setup(500);p.down=g.frame+40;
  tick(69);assert.equal(h.state,'walk');tick();assert.equal(h.state,'tell');
  g.ruins={protected:g.frame+100};tick(99);assert.equal(h.state,'walk');assert.equal(p.hp,100);
  const s=setup();s.h.begin('smash');s.p.down=s.g.frame+60;s.tick(30);assert.equal(s.p.hp,100);
});
for(const [form,min,max] of [['normal',40,50],['storm',27,33]]){
  test('Scripted '+form+' solo fight in the test arena',()=>{
    const {g,p,golem:h,events,step}=earthTrial(form);
    while(h.e.hp&&p.hp&&g.frame<max*60)step();
    assert.ok(p.hp>0&&h.e.hp===0&&g.frame>=min*60,JSON.stringify([g.frame,p.hp,h.e.hp]));
    for(const attack of ["crash","combo","smash","swing"])assert.ok(events.some(e=>e[1]===attack),attack);
    assert.equal(events.filter(e=>e[1]==='defeat').length,1);
    for(let i=0;i<60;i++)step();
    assert.ok(h.done);
  });
}

test('Ordinary ice and vortex attacks cannot capture the armored golem',()=>{
  const {h,g,tick}=setup();
  h.begin('smash');
  assert.ok(ryuhyoBoss(h.e));
  assert.equal(g.applyIceFreeze(h.e,180,{}),false);
  tick(30);
  assert.equal(h.state,'recover');
});
