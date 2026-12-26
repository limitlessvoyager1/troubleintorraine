const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,FOREST_ROOMS};',context);
const {Glade,FOREST_ROOMS:rooms}=context.api;
const make=(key,gem='normal',ai='live')=>new Glade({start:'enchanted-forest',forestArea:rooms.findIndex(r=>r.key===key),gem,gemTime:'unlimited',ai,heroHP:true});
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick()};
test('13 forest areas and all 36 starting points run live',()=>{
 assert.equal(new Set(rooms.map(r=>r.group)).size,13);
 assert.equal(rooms.length,36);
 for(const a of rooms){
  const g=make(a.key);tick(g,140);assert.equal(g.ruins.areaInfo.key,a.key);assert(Number.isFinite(g.p.y));assert(Number.isFinite(g.p.hp));
 }
});
const press=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false)};
const place=(g,x)=>Object.assign(g.p,{x:x+1120,y:g.ruins.floorHeight,floorY:g.ruins.floorHeight,vy:0});
test('blue cap launches, spring heals and ice grows a breakable foothold',()=>{
 const s=make('caps');s.input.x=1;tick(s,46);assert(s.p.y>55);
 const d=make('deer');d.options.heroHP=false;d.p.hp=40;place(d,540);tick(d,21);assert.equal(d.p.hp,43);
 const g=make('glass','ice');press(g,'unique');assert(g.ruins.grown);place(g,400);
 press(g,'attack');tick(g,10);assert(g.ruins.broken);
});
test('drowned village blocks early surfacing and leads behind the falls',()=>{
 const g=make('shore');place(g,465);g.input.y=1;tick(g,1);
 const d=g.underwaterTest;assert(d.wet);d.exit();assert.equal(g.underwaterTest,d);
 g.input.y=0;d.x=750;tick(g,10);assert(d.enemies[0].phase>0);
 d.x=1840;d.y=405;tick(g,1);assert.equal(g.underwaterTest,null);assert.equal(g.ruins.areaInfo.key,'tunnel');assert(g.p.x>1120);
});
test('Fire clears thorns, Magnetic aligns the passage and spectral stones cycle',()=>{
 const g=make('thorns','fire');press(g,'unique');assert(!g.ruins.thorns);
 const m=make('stars','magnetic');place(m,1060);tick(m,1);assert.equal(m.ruins.areaInfo.key,'stars');
 press(m,'unique');tick(m,1);assert.equal(m.ruins.areaInfo.key,'islands');
 const h=make('breach');tick(h,20);assert(h.ruins.surfaceAt(h,530));tick(h,218);assert(!h.ruins.surfaceAt(h,530));
});
test('inverted combat gates the exit and gravity must be restored',()=>{
 const g=make('ceiling'),r=g.ruins;tick(g,40);assert(r.inverted);place(g,1060);tick(g,1);
 assert.equal(r.areaInfo.key,'ceiling');r.spirits[0].hp=0;tick(g,1);assert.equal(r.areaInfo.key,'return');
 press(g,'unique');assert(!r.inverted);tick(g,60);place(g,1060);tick(g,1);assert.equal(r.areaInfo.key,'faces');
});
test('lift ambush, binding and release lead into the cavern',()=>{
 const g=make('lift');tick(g,68);assert(g.ruins.drop);assert(g.ruins.drop.y>200);
 const h=make('roots','normal','idle');tick(h,240);assert(h.ruins.locked);assert.equal(h.ruins.clock,214);
 press(h,'unique');tick(h,155);assert.equal(h.ruins.areaInfo.key,'cavern');
});
test('switching lane evades the rupture and boss death finishes the forest',()=>{
 const g=make('crown','normal','idle'),r=g.ruins;tick(g,95);assert(r.pulse);press(g,'unique');assert(r.inverted);
 tick(g,80);assert(!r.pulse);r.boss.hp=0;tick(g,1);assert(r.done);
});
test('lift and ceiling stay solid during grounded attacks',()=>{
 for(const key of ['lift','ceiling','crown']){
  const g=make(key);
  for(let i=0;i<310;i++){
   const target=g.ruins.spirits[0];g.input.x=target?Math.sign(target.x-g.p.x):0;
   if(i%16===0)press(g,'attack');
   g.tick();assert(g.p.y>=g.ruins.floorHeight);assert(!g.ruins.respawn);
  }
 }
});
test('continuous traversal with directional input, jumps, ledge climbs and powers reaches the boss',()=>{
 const g=make('caps','normal','idle'),r=g.ruins;
 let last=-1,age=0,jumps=0;
 for(let t=0;t<14000&&!r.boss;t++){
  const x=g.p.x-1120,k=r.areaInfo.key;
  if(last!==r.area){assert.equal(r.area,last+1);last=r.area;age=jumps=0;}
  age++;
  g.input.x=1;g.input.y=age<4&&r.areaInfo.gem?-1:0;
  if(r.hang){g.input.y=-1;jumps=1;}
  if((age===65&&r.areaInfo.gem)||(k==='return'&&age===64)||r.locked)press(g,'unique');
  if(['spring','stars','islands','high','breach'].includes(k)){
   if(x>289&&!jumps){if(k!=='spring')press(g,'jump');jumps++;}
   if(x>675&&jumps<2&&g.p.y===g.p.floorY){press(g,'jump');jumps++;}
  }
  if(x<142&&age>150)jumps=0;
  if(['glass','prism','shards','orrery'].includes(k)&&x>320&&age%60===0)press(g,'jump');
  g.tick();
 }
 assert.equal(r.areaInfo.key,'crown');assert.equal(r.cleared.size,35);
});

test('Forest patrols follow room floors, clear on exit and never have a caster',()=>{
 const g=make('village');
 const patrols={shards:1,village:3,library:2,tombs:1,crypt:3,briar:1};
 for(const [key,count] of Object.entries(patrols)){
  const previous=g.skeletonWarriors;
  g.ruins.enter(g,rooms.findIndex(a=>a.key===key));
  assert.equal(g.skeletonWarriors.length,count,key);
  for(const old of previous)assert.ok(!g.enemies().includes(old.e));
  for(const w of g.skeletonWarriors){
   assert.ok(g.enemies().includes(w.e));
   assert.equal(w.e.y,g.ruins.areaInfo.floor);
   assert.equal(w.caster,null);
   assert.equal(w.glow,false);
   if(key==='crypt'||key==='tombs')assert.equal(w.state,'down');
  }
  tick(g,44);
  for(const w of g.skeletonWarriors){
   assert.equal(w.e.down,0);
   assert.equal(w.history.length,0);
  }
 }
 g.ruins.enter(g,rooms.findIndex(a=>a.key==='deer'));
 assert.equal(g.skeletonWarriors.length,0);
 assert.equal(make('village','normal','idle').skeletonWarriors.length,0);
});

test('Village skeletons stay defeated and reset on checkpoint restart',()=>{
 const g=make('village');
 for(const w of g.skeletonWarriors)g.applyDamage(w.e,999,0,1,'strike',0,'storm');
 tick(g,1000);
 assert.ok(g.skeletonWarriors.every(w=>!w.visible&&!w.e.hp));
 assert.ok(!g.enemies().some(e=>e.skeleton));
 g.ruins.enter(g,g.ruins.area);
 assert.equal(g.skeletonWarriors.length,3);
 assert.ok(g.skeletonWarriors.every(w=>w.e.hp===w.e.max));
});
