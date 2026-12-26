const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../dist',name),'utf8');
const html=read('index.html'),ctx={Math:Object.create(Math),console};
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0]);
const {Glade,startReinaBleed,stopReinaBleed,onReinaBleed,paintReinaBleedHUD,
 bleedBarEdge,healReina,makePiranha,updatePiranha,guarding,ruinsWorld,art,heroPlacement,paintGuardBar,paintBloodTrail}=
 vm.runInNewContext(scripts.join('\n')+'\n;({Glade,startReinaBleed,stopReinaBleed,onReinaBleed,paintReinaBleedHUD,bleedBarEdge,healReina,makePiranha,updatePiranha,guarding,ruinsWorld,art,heroPlacement,paintGuardBar,paintBloodTrail})',ctx);
function game(start='arena',opts={}){
 ctx.Math.random=()=>.95;
 const g=new Glade({start,ai:'idle',heroHP:false,...opts});
 if(g.underwaterTest){
  const a=g.underwaterTest;
  a.enemies=a.enemies.filter(e=>e===a.riptide);
  a.x=560;a.y=280;
 }
 return g;
}
function tick(g,n=1){while(n--)g.tick();}
function bleed(g,heavy=false){
 startReinaBleed(g,'Bite');
 if(heavy)startReinaBleed(g,'Ambush Lunge');
}
test('Full 480-frame wounds drain 8 or 16 times, including the expiry frame',()=>{
 for(const heavy of [false,true]){
  const g=game(),p=g.p,interval=heavy?30:60;
  p.hp=p.max=150;bleed(g,heavy);
  for(let f=1;f<=480;f++){
   g.tick();
   assert.equal(p.hp,150-1.5*Math.floor(f/interval));
   assert.equal(p.isBleeding,f<480);
  }
  tick(g,60);assert.equal(p.hp,heavy?126:138);
 }
});
test('Escalation shortens the clock, repeated hits refresh duration without postponing damage',()=>{
 const g=game(),p=g.p,events=[];
 for(const type of ['Start','End'])onReinaBleed(g,'OnReinaBleed'+type,e=>events.push([type,e.frame]));
 bleed(g);tick(g,8);bleed(g);
 const b=p.marshBleed;
 assert.equal(b.next,38);tick(g,29);bleed(g);
 assert.equal(b.until,517);assert.equal(b.next,38);
 g.tick();assert.equal(p.hp,99);assert.equal(b.next,68);
 stopReinaBleed(g,'moss');assert.equal(b.next,98);assert.equal(b.until,517);
 tick(g,59);assert.equal(p.hp,99);g.tick();assert.equal(p.hp,98);
 stopReinaBleed(g,'moss');assert.deepEqual(events,[['Start',0],['End',98]]);
});
test('Heavy drain respects the floor, never heals a lower HP value and honors HP lock',()=>{
 for(const [hp,locked,want] of [[10.2,false,10],[7,false,7],[84,true,84]]){
  const g=game('arena',{heroHP:locked});g.p.hp=hp;bleed(g,true);tick(g,61);
  assert.equal(g.p.hp,want);
 }
});
test('Run input falls back to walking, and any attack (combos too) doubles the drain',()=>{
 for(const [mode,cost] of [['idle',1],['walk',1],['run',1],['charge',2],['hyper',2],['combo',2]]){
  const g=game();bleed(g);tick(g,56);
  if(['walk','run'].includes(mode)){g.input.x=1;g.input.run=mode==='run';}
  else if(mode!=='idle')assert.ok(g.playerMove(mode),mode);
  tick(g,4);assert.equal(g.p.hp,100-cost,mode);
 }
 const g=game('aqualis',{cityArea:8});bleed(g,true);tick(g,25);
 g.actionInput('special',true);tick(g,5);assert.equal(g.p.hp,98);
});
test('A real Colossus tooth heals half until the last cure, with fractional healing and cap',()=>{
 const g=game('marsh',{marshArea:6}),p=g.p;
 p.hp=20;bleed(g,true);
 for(const expected of [35,50,80]){
  g.ruins.marshDrops.push({x:p.x});g.tick();assert.equal(p.hp,expected);
  stopReinaBleed(g,'moss');
 }
 bleed(g);assert.equal(healReina(p,3),1.5);assert.equal(p.hp,81.5);
 healReina(p,100);assert.equal(p.hp,100);
});
test('Land moss loses one level per pickup and each patch respawns on its own 900th frame',()=>{
 const g=game('marsh',{marshArea:6}),r=g.ruins,p=g.p;
 bleed(g,true);p.x=ruinsWorld(157);g.tick();
 assert.equal(p.marshBleed.level,'light');assert.deepEqual([...r.bandageMoss],[928]);
 g.tick();assert.ok(p.isBleeding);p.x=ruinsWorld(928);g.tick();assert.ok(!p.isBleeding);
 p.x=ruinsWorld(120);tick(g,897);assert.equal(r.bandageMoss.length,0);
 g.tick();assert.deepEqual([...r.bandageMoss],[157]);
 tick(g,2);assert.deepEqual([...r.bandageMoss],[157,928]);
});
test('Bite escalates an active wound, two real underwater pickups calm frenzy only after 300 frames',()=>{
 const g=game('aqualis',{cityArea:14,ai:'normal'}),a=g.underwaterTest,e=a.riptide;
 bleed(g);Object.assign(e,{state:'charge',started:a.frame-35,face:-1,angle:0,x:a.x+225,y:a.y-15});
 ctx.Math.random=()=>0;g.statusRandom=()=>0;g.tick();ctx.Math.random=()=>.95;delete g.statusRandom;
 assert.equal(g.p.marshBleed.level,'heavy');assert.ok(e.frenzy);
 g.activate('ice');assert.equal(g.p.marshBleed.level,'heavy');
 assert.equal(stopReinaBleed(g,'fire'),false);
 Object.assign(e,{state:'circle',next:Infinity});
 const m=a.sharkMoss[0];
 function collect(patch){Object.assign(a,{x:patch.x,y:patch.y,vx:0,vy:0});g.tick();assert.equal(patch.ready,a.frame+900);}
 collect(m);assert.equal(g.p.marshBleed.level,'light');assert.equal(e.calmAt,Infinity);
 g.tick();assert.ok(g.isBleeding);
 const second={x:m.x+100,y:m.y,ready:0};a.sharkMoss.push(second);collect(second);
 assert.ok(!g.isBleeding);assert.equal(e.calmAt,a.frame+300);
 tick(g,299);assert.ok(e.frenzy);g.tick();assert.ok(!e.frenzy);
});
test('Heavy scent bypasses the shark roll, preserves warning and respects boss exclusions',()=>{
 for(const bossRoom of [false,true]){
  const g=game('aqualis',{cityArea:8,ai:'normal'}),a=g.underwaterTest;
  g.bossRoom=bossRoom;bleed(g,true);g.tick();
  if(bossRoom){assert.ok(!a.riptide);continue;}
  const e=a.riptide;assert.ok(e.drawn&&e.frenzy);assert.equal(e.state,'warning');
  tick(g,119);assert.equal(e.state,'warning');g.tick();assert.equal(e.state,'circle');
  assert.equal(a.enemies.filter(x=>x===e).length,1);
 }
});
test('Trail records fixed locations every 20 frames and expires 600 frames after final cure on land and underwater',()=>{
 for(const start of ['arena','aqualis']){
  const g=game(start,{cityArea:8}),a=g.underwaterTest,room=a??g,actor=a??g.p;
  bleed(g);g.tick();const x=actor.x;actor.x+=80;tick(g,19);bleed(g);g.tick();
  const path=room.scentPath;
  assert.deepEqual(Array.from(path.drops,d=>[d.at,d.heavy]),[[1,false],[21,true]]);
  assert.equal(path.drops[0].x,x);assert.ok(path.drops[1].x>x);
  stopReinaBleed(g,'moss');assert.equal(path.until,Infinity);
  stopReinaBleed(g,'moss');actor.x+=40;tick(g,599);
  assert.equal(room.scentPath,path);assert.equal(path.drops.length,2);
  g.tick();assert.equal(room.scentPath,null);
 }
});
test('Bleeding doubles detection on land and in water without doubling attack reach',()=>{
 const g=game(),t={face:1,x:g.p.x-850,y:g.p.y};
 assert.ok(!g.beetleSight(t));bleed(g);assert.ok(g.beetleSight(t));
 stopReinaBleed(g,'ice');assert.ok(!g.beetleSight(t));
 const h=game('aqualis',{cityArea:8}),a=h.underwaterTest;
 function fish(){
  const e=makePiranha(a.x-420,a.y);e.face=-1;
  updatePiranha(e,a,()=>10,()=>600,[e]);assert.equal(e.state,'swim');return e;
 }
 const normal=fish();bleed(h,true);const alert=fish();
 assert.equal(alert.face,1);assert.ok(alert.x>normal.x);
});
test('Both levels cost 4.5 guard per second and 31.5 per 14-damage block, reverting after final cure',()=>{
 const g=game(),p=g.p;bleed(g,true);g.input.guard=true;p.face=1;
 for(const level of ['heavy','light','none']){
  p.guardEnergy=100;const hp=p.hp;
  tick(g,60);assert.ok(guarding(g));
  assert.equal(p.guardEnergy,level==='none'?97:95.5);
  assert.equal(hp-p.hp,level==='none'?0:level==='light'?1:2);
  const energy=p.guardEnergy,health=p.hp;
  g.applyDamage('hero',14,600,-1,'Slash',210,'normal',0,g.t);
  assert.equal(energy-p.guardEnergy,level==='none'?21:31.5);assert.equal(health-p.hp,7);
  stopReinaBleed(g,'moss');
 }
});
test('Lightheadedness below 25% adds six vulnerable recovery ticks and stops after the final cure',()=>{
 for(const hp of [24,25]){
  const g=game(),sounds=[];g.sound=s=>sounds.push(s);g.p.hp=hp;bleed(g);
  assert.ok(g.playerMove('dodge'));tick(g,30);
  assert.equal(sounds.includes('bleedHeartbeat'),hp<25);
  if(hp<25){
   tick(g,5);assert.ok(!g.playerMove('combo'));g.tick();
  }
  assert.ok(g.playerMove('combo'));
  const h=game('aqualis',{cityArea:8}),a=h.underwaterTest;
  h.p.hp=hp;bleed(h);h.actionInput('dodge',true);tick(h,10);
  assert.equal(!!a.move,hp<25);assert.ok(!a.invulnerable());
  if(hp<25){tick(h,5);assert.ok(a.move);h.tick();assert.ok(!a.move);}
 }
 const g=game();g.p.hp=18;bleed(g);g.playerMove('dodge');tick(g,30);
 stopReinaBleed(g,'moss');assert.ok(g.playerMove('combo'));
});
test('HUD draws one or two drops, countdown, heavy-only HP edge and low-health pulse',()=>{
 const g=game();bleed(g);
 function draw(){
  const labels=[];let drops=0,edges=0,pulse=0;
  const c={save(){},restore(){},beginPath(){},roundRect(){},fill(){},moveTo(){drops++;},
   quadraticCurveTo(){},strokeRect(){edges++;},fillText(label){labels.push(label);},
   createRadialGradient(){return {addColorStop(){}};},fillRect(){pulse++;}};
  paintReinaBleedHUD(c,g);bleedBarEdge(c,g.p,38,51,228);
  return [drops,edges,pulse,...labels];
 }
 assert.deepEqual(draw(),[1,0,0,'LIGHT','8.0 s']);bleed(g);g.p.hp=22;tick(g,30);
 assert.deepEqual(draw(),[2,1,1,'HEAVY','7.5 s']);
 stopReinaBleed(g,'moss');assert.deepEqual(draw(),[1,0,1,'LIGHT','7.5 s']);
 stopReinaBleed(g,'moss');assert.deepEqual(draw(),[0,0,0]);
});
test('Holding run cannot outrun a walk, even after one moss, and sprint returns when cured',()=>{
 for(const gem of ['normal','earth','storm','magnetic']){
  const make=()=>game('arena',{gem,gemTime:'unlimited'});
  const a=make(),b=make();
  bleed(a,true);
  for(const g of [a,b]){g.p.transform=null;g.input.x=1;}
  for(let i=0;i<25;i++){
   if(i===12)stopReinaBleed(a,'moss');
   a.input.run=true;tick(a);tick(b);
   assert.equal(a.input.run,false,gem);
   assert.equal(a.p.x,b.p.x,gem);assert.ok(a.p.speed>0);
  }
  stopReinaBleed(a,'moss');
  for(let i=0;i<10;i++){a.input.run=true;tick(a);tick(b);}
  assert.ok(a.p.x>b.p.x,gem);
 }
});
test('Injury sheets have 12 frames each, with mirrored idle and distance-driven walk on susceptible forms',()=>{
 for(const gem of ['normal','storm','magnetic','earth','ice','fire','underwater']){
  const water=gem==='underwater',base='assets/reina/'+gem+'/';
  const {moves}=JSON.parse(read(base+(water?'injury':'manifest')+'.json'));
  const atlas={stage23Moves:moves};
  for(const key of water?['injured-tread','injured-ready']:['injured-idle','injured-walk']){
   const m=moves[key],png=fs.readFileSync(path.resolve(__dirname,'../dist',base+m.file));
   assert.deepEqual([m.frames,m.loop,png.readUInt32BE(16),png.readUInt32BE(20)],[12,true,2688,896]);
   for(let i=0;i<12;i++)atlas['stage23_'+key+'_'+i]={};
  }
  if(water||['fire','ice'].includes(gem))continue;
  art[gem]=atlas;
  for(const dir of [-1,1]){
   const g=game('arena',{gem,gemTime:'unlimited'});g.p.transform=null;g.p.face=dir;
   bleed(g);tick(g);
   assert.match(heroPlacement(g,0).pose,/^stage23_injured-idle_/);
   g.input.x=dir;const frames=new Set();
   for(let i=0;i<24;i++){
    tick(g);const h=heroPlacement(g,0);
    assert.equal(h.mirror,dir<0);assert.match(h.pose,/^stage23_injured-walk_/);frames.add(h.pose);
   }
   assert.ok(frames.size>3,gem);
  }
 }
});
test('Aqualis health text stays inside its panel and the dry guard bar clears the wound indicator',()=>{
 const g=game('aqualis',{cityArea:13}),a=g.underwaterTest;
 assert.ok(!a.wet);bleed(g,true);
 const boxes=[],labels=[];
 const c={textAlign:'center',save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},fill(){},
  moveTo(){},quadraticCurveTo(){},roundRect(x,y,w,h){boxes.push({x,y,w,h});},
  fillText(s,x,y){labels.push([s,x,this.textAlign]);}};
 a.paintLakeHUD(c);
 assert.deepEqual(labels.find(([s])=>s.includes('100 HP')),['100 / 100 HP',27,'left']);
 paintGuardBar(c,g,39,123,262);paintReinaBleedHUD(c,g);
 const guard=boxes[0],badge=boxes.at(-1);assert.equal(badge.w,143);
 assert.ok(guard.y+guard.h<badge.y);
});
test('Dry Aqualis and Magnus platforms retain the last blood drop at foot level after curing',()=>{
 for(const start of ['aqualis','magnus']){
  const g=new Glade({start,cityArea:13,magnusArea:0,ai:'idle',heroHP:false}),a=g.underwaterTest;
  assert.ok(!a.wet);
  bleed(g);tick(g);
  const drop=a.scentPath.drops[0];
  assert.ok(drop.bank);stopReinaBleed(g,'moss');tick(g,20);
  const dots=[];
  paintBloodTrail({save(){},restore(){},beginPath(){},fill(){},ellipse(x,y){dots.push(y);}},g,0);
  assert.deepEqual(dots,[drop.y+83]);
 }
});
