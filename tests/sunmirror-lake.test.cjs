const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),{SunmirrorDive,createWildlife,updateWildlife,createPlants,plantBend,wildlifeFrame,surfaceAt,floorAt,cameraFor,screenAt,SUNMIRROR_SPAN,SUNMIRROR_SPECIES}=require(path.join(dist,'sunmirror-lake.js'));
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,LAKE,SunmirrorDive,UnderwaterPool};',context);
const {Glade,LAKE}=context.api;
function tick(g,n){for(let i=0;i<n;i++)g.tick();}
function dive(g){g.input.y=1;g.actionInput('jump',true);g.actionInput('jump',false);return g.underwaterTest;}
test('natural shore input enters new lake without altering ice crossing or practice pool',()=>{
 const g=new Glade({start:'lake',ai:'idle',gem:'fire'});assert(!g.underwaterTest);const p=dive(g);
 assert(p.isSunmirror&&p.wet);assert.equal(p.enemies.length,0);
 g.input.y=0;const before=g.gem.begun;tick(g,60);assert.equal(g.gem.begun,before+60);
 const f=new Glade({start:'lake',ai:'idle'});f.lake.frozen=true;assert(!dive(f));
 const old=new Glade({start:'underwater',ai:'idle'});assert(!old.underwaterTest.isSunmirror);assert.equal(old.underwaterTest.enemies.length,3);
});
test('seamlessly traverses all three camera areas using existing stroke and surge',()=>{
 const g=new Glade({start:'lake',ai:'idle'}),p=dive(g);g.input.y=0;g.input.x=1;
 const scenes=new Set([p.scene]);for(let i=0;i<6;i++){
  g.actionInput('jump',true);tick(g,22);g.actionInput('jump',false);
  for(let j=0;j<150&&p.pose.phase!=='release';j++){tick(g,1);scenes.add(p.scene);}
  assert.equal(p.pose.name,'surge');assert.equal(p.pose.phase,'release');
  for(let j=0;j<45;j++){tick(g,1);scenes.add(p.scene);}
 }
 assert.deepEqual([...scenes],[0,1,2]);assert(p.x>SUNMIRROR_SPAN-270);assert.equal(p.cameraX,SUNMIRROR_SPAN-1120);
 assert(g.room===LAKE.room||g.room===3);assert(p.wet);
 g.input.x=0;g.input.y=-1;for(let i=0;i<300&&g.underwaterTest;i++)tick(g,1);
 assert.equal(g.underwaterTest,null);assert(g.lake.swum&&g.lake.crossed&&!g.lake.frozen);assert(g.p.x>LAKE.right);
});
test('surface only exits at the banks, supports returning from far shore and independent checkpoints',()=>{
 const g=new Glade({start:'lake-dive',lakeDiveArea:1,ai:'idle'}),p=g.underwaterTest;assert.equal(p.scene,1);
 g.input.y=-1;tick(g,200);assert(p.wet);assert(g.underwaterTest===p);
 const near=new Glade({start:'lake',ai:'idle'});dive(near);near.input.y=-1;tick(near,200);
 assert.equal(near.underwaterTest,null);assert.equal(near.p.x,LAKE.marker);assert(!near.lake.swum);
 const far=new Glade({start:'lake',ai:'idle'});far.p.x=LAKE.right+42;far.lake.swum=true;assert(dive(far).fromFar);
 for(let i=0;i<3;i++){const g=new Glade({start:'lake-dive',lakeDiveArea:i,ai:'idle'});assert.equal(g.underwaterTest.scene,i);}
});
test('independent wildlife movement and flight, fleeing, crawl floor contact and root anchors',()=>{
 const f=createWildlife(),initial=f.map(v=>[v.x,v.y,v.clock]);assert.equal(new Set(f.map(v=>v.kind)).size,9);assert(f.length>=75);
 const nearby=f.find(v=>v.kind==='perch'),hero={x:nearby.x,y:nearby.y,wet:true};updateWildlife(f,1,hero);assert(nearby.flee>0);
 for(let t=2;t<=180;t++)updateWildlife(f,t,hero);
 for(let i=0;i<f.length;i++){const a=f[i];assert.notEqual(a.clock,initial[i][2]);assert(Math.hypot(a.x-initial[i][0],a.y-initial[i][1])>0.01);
  if(SUNMIRROR_SPECIES[a.kind].depth==='crawl')assert.equal(a.y,floorAt(a.x));else if(a.kind==='dragonfly')assert(a.y<surfaceAt(a.x));else assert(a.y>surfaceAt(a.x));}
 for(const p of createPlants()){assert.equal(plantBend(p,0,0),0);assert.equal(plantBend(p,100,0),0);assert.notEqual(plantBend(p,0,1),plantBend(p,100,1));}
});
test('all 3 plates, 8 plant sprites and 9 twelve-drawing animal atlases ship',()=>{
 const a=path.join(dist,'assets'),m=JSON.parse(fs.readFileSync(path.join(a,'sunmirror-lake/manifest.json')));assert.equal(m.screens.length,3);assert.equal(m.plants.length,8);
 for(const f of [...m.screens,...m.plants])assert(fs.statSync(path.join(a,'sunmirror-lake',f.file)).size>1000);
 for(const name of Object.keys(SUNMIRROR_SPECIES)){
  const dir=path.join(a,'lake-'+name),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))),move=Object.values(m.moves)[0];assert.equal(move.frames,12);
  const buf=fs.readFileSync(path.join(dir,move.file));assert.equal(buf.readUInt32BE(16),6*m.cell[0]);assert.equal(buf.readUInt32BE(20),2*m.cell[1]);
  const f={kind:name,clock:0};const frames=new Set();for(let i=0;i<SUNMIRROR_SPECIES[name].cycle;i++){f.clock=i;frames.add(wildlifeFrame(f,move));}assert.equal(frames.size,12);
 }
});
