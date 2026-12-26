const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split('const $=q=>')[0]+'\nthis.api={Glade,putInPouch,startPouchUse,tickPouch,USUGORI};',context);
const {Glade,putInPouch:add,startPouchUse:use,tickPouch,USUGORI}=context.api;
const make=(gem='normal')=>new Glade({start:'enchanted-forest',forestArea:0,ai:'idle',heroHP:false,gem,gemTime:'limited'});
function wait(g,n=20){while(n--){g.frame++;tickPouch(g);}}
test('Caps, one spare and overflow left in the forest',()=>{
 const g=make(),q=g.p.pouch;
 for(const [id,n] of [['redBerries',3],['blueberries',3],['serum',2],['ice',1]]){
  for(let i=0;i<n;i++)assert.ok(add(q,id));
  assert.equal(add(q,id),false);
 }
 assert.equal(add(q,'fire'),false);
 g.p.x=1120+390;g.tick();assert.ok(!g.ruins.pickups[0].taken);
 q.items.redBerries--;g.tick();assert.equal(q.items.redBerries,3);assert.ok(g.ruins.pickups[0].taken);
});
test('Checkpoint restores a copy, including the gem',()=>{
 const g=make(),r=g.ruins;
 add(g.p.pouch,'serum');add(g.p.pouch,'ice');r.enter(g,1);
 for(let i=0;i<2;i++){
  g.p.pouch.items.serum=0;g.p.pouch.spareGem=null;g.p.hp=0;
  for(let j=0;j<110;j++)g.tick();
  assert.equal(g.p.pouch.items.serum,1);assert.equal(g.p.pouch.spareGem,'ice');
 }
});
test('Health restores at frame 20, never earlier or twice',()=>{
 const g=make(),p=g.p;p.hp=50;add(p.pouch,'redBerries');assert.ok(use(g,0));
 for(let i=0;i<19;i++)g.tick();
 assert.equal(p.hp,50);g.tick();assert.equal(p.hp,80);assert.equal(p.pouch.items.redBerries,0);
 assert.equal(use(g,0),false);
});
test('Hit, Amnesia and no effect preserve the item',()=>{
 const g=make(),p=g.p;add(p.pouch,'redBerries');use(g,0);wait(g);assert.equal(p.pouch.items.redBerries,1);
 p.hp=50;use(g,0);wait(g,19);p.hurtAt=g.frame;wait(g);assert.equal(p.hp,50);
 use(g,0);p.optiAmnesia={lock:'items',until:g.frame+60};wait(g);
 assert.equal(use(g,0),false);assert.equal(p.pouch.items.redBerries,1);
});
test('Serum clears the five ailments in one use',()=>{
 const g=make(),p=g.p;
 Object.assign(p,{poison:{},snakeVenom:{},isBleeding:true,marshBleed:{},burning:{},fear:{}});
 add(p.pouch,'serum');use(g,2);wait(g);
 for(const id of ['poison','snakeVenom','marshBleed','isBleeding','burning','fear'])assert.ok(!p[id],id);
 assert.equal(p.pouch.items.serum,0);
});
test('Every spare activates a full timer and a prohibited switch preserves the spare',()=>{
 for(const id of ['ice','storm','magnetic','earth','fire']){
  const g=make(),p=g.p;add(p.pouch,id);p.eliminatorCancelled=30;
  use(g,3);wait(g);assert.equal(p.pouch.spareGem,id);
  use(g,3);wait(g);assert.equal(g.currentGem(),id);assert.equal(g.gem.begun,g.frame);
  assert.equal(p.pouch.spareGem,null);
 }
});
test('Blueberries restore half of the active resource and stay in the pouch in Normal',()=>{
 for(const id of ['ice','storm','magnetic','earth','fire','normal']){
  const g=make(id),p=g.p;add(p.pouch,'blueberries');p.stormEnergy=p.iceEnergy=0;
  g.frame=600;use(g,1);wait(g);
  if(id==='storm')assert.equal(p.stormEnergy,50);
  else if(id==='ice')assert.equal(p.iceEnergy,USUGORI.capacity/2);
  else if(id==='normal')assert.equal(p.pouch.items.blueberries,1);
  else assert.equal(g.gem.begun,Math.min(g.frame,g.gem.limit/2));
 }
});
test('Normal refills three whole Engetsu charges and leaves full meters alone',()=>{
 const g=make();g.p.engetsuMeter=0;add(g.p.pouch,'blueberries');use(g,1);wait(g);
 assert.equal(g.p.engetsuMeter,3);
});
test('A defeated forest enemy drops berries only once',()=>{
 const g=new Glade({start:'enchanted-forest',forestArea:12,ai:'live',gem:'normal'});
 const r=g.ruins,source=r.berrySources.find(s=>s.id==='redBerries');
 source.e.hp=0;g.tick();g.tick();
 assert.equal(r.pickups.filter(d=>d.loose).length,1);
});
