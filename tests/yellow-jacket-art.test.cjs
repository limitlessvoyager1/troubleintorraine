const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const D=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(D,'index.html'),'utf8');
const src=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(D,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)},api=vm.runInNewContext(src.split('const $=q=>')[0]+'\n;({Glade,YELLOW_JACKET,YELLOW_JACKET_ATLAS,yellowJacketDrawing,yellowJacketBodyY,loadYellowJacketArt})',context);
const {Glade,YELLOW_JACKET:C,YELLOW_JACKET_ATLAS,yellowJacketDrawing:draw,yellowJacketBodyY,loadYellowJacketArt}=api;
const manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/yellow-jacket/manifest.json'),'utf8'));
YELLOW_JACKET_ATLAS.manifest=manifest;
function setup(dir=1,gap=75){const g=new Glade({start:'arena',practiceEnemy:'jacket',ai:'live'});g.t.hp=0;g.d.x=1700;g.d.y=65;g.d.face=dir;g.p.x=1700+gap*dir;g.d.jacket.decision=1e6;return g;}
test('Yellow Jacket manifest contains 144 drawings, transparent centered grids, bounds and combat phase ranges',()=>{
 assert.equal(manifest.pivot,'center');assert.equal(manifest.grounded,false);
 assert.equal(Object.keys(manifest.moves).length,12);assert.equal(new Set(Object.values(manifest.moves).map(m=>m.source)).size,12);
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.frames,12,name);assert.equal(m.cols,6);assert.equal(m.bounds.length,12);
  const b=fs.readFileSync(path.join(D,'assets/yellow-jacket',m.file));
  assert.equal(b.readUInt32BE(16),manifest.cell[0]*6);assert.equal(b.readUInt32BE(20),manifest.cell[1]*2);assert.equal(b[25],6);
  for(const [l,t,r,bt] of m.bounds){assert(l>=4&&t>=4&&r<=manifest.cell[0]-4&&bt<=manifest.cell[1]-4);}
  if(m.tell){assert.equal(m.tell[1]+1,m.active[0]);assert.equal(m.active[1]+1,m.recover[0]);assert.equal(m.recover[1],11);}
 }
});
test('Strafe and five flurry contacts follow the unchanged combat windows in both directions',()=>{
 for(const dir of [-1,1]){
  for(const id of ['strafe','flurry']){
   const g=setup(dir,id==='strafe'?170:65);assert(g.startYellowAttack(g.d,id));const m=g.d.jacket.move,q=C[id],seen=new Set();
   const end=id==='strafe'?q.tell+q.active+q.recovery:q.tell+(q.count-1)*q.interval+q.recovery;
   for(let a=0;a<end;a++){g.frame=m.start+a;const d=draw(g.d,g.frame);assert.equal(d.name,id);seen.add(d.index);
    if(id==='flurry'&&a>=q.tell&&(a-q.tell)%q.interval===0&&(a-q.tell)/q.interval<q.count)assert.equal(d.index,manifest.moves.flurry.hits[(a-q.tell)/q.interval]);
    if(id==='strafe'&&a===q.tell)assert.equal(d.index,4);
   }
   assert(seen.size>=11);
  }
 }
});
test('Pollen artwork is synchronized to actual cloud emission and flight positioning',()=>{
 for(const dir of [-1,1])for(const id of ['drop','wall']){
  const g=setup(dir,130);assert(g.startYellowAttack(g.d,id));const m=g.d.jacket.move,q=C[id];
  if(id==='drop'){assert.equal(draw(g.d,g.frame).name,'evade');m.tellAt=g.frame+5;}
  const origin=id==='drop'?m.tellAt:m.start;
  assert.equal(draw(g.d,origin+q.tell-1).index,3);
  assert.equal(draw(g.d,origin+q.tell).index,manifest.moves[id].hit);
  assert.equal(draw(g.d,origin+q.tell+q.active-1).index,11);
 }
});
test('Freeze, flinch, aerial fall, grounded fall, rise, evade and defeat are distinct priority states',()=>{
 const g=setup(),t=g.d,f=g.frame;
 assert.equal(draw(t,f).name,'flight');t.jacket.dartUntil=f+20;assert.equal(draw(t,f).name,'evade');t.jacket.dartUntil=0;
 t.hurtAt=f;t.stagger=f+20;assert.equal(draw(t,f).name,'hurt');t.stagger=0;t.hurtAt=-Infinity;
 t.downStart=t.fallAt=f;t.down=f+50;t.y=60;assert.equal(draw(t,f).name,'fall');
 t.y=0;t.vy=0;assert(draw(t,f+18).index>=8);assert.equal(draw(t,f+43).name,'rise');
 t.frozenUntil=f+50;assert.equal(draw(t,f).name,'frozen');
 t.hp=0;t.defeatAt=f;assert.equal(draw(t,f+26).name,'defeat');assert.equal(draw(t,f+26).index,11);
});
test('Center pivot follows original altitude but never allows grounded body to sink through floor',()=>{
 const g=setup(),t=g.d,key={image:{height:320},py:200,scale:.44};
 t.y=120;assert.equal(yellowJacketBodyY(t,300,key),300);
 t.y=0;assert.equal(yellowJacketBodyY(t,420,key),420-120*.44);
 t.y=15;t.floorY=10;assert.equal(yellowJacketBodyY(t,415,key),420-120*.44);
});
test('Actual shared actor constructor and renderer wire all Yellow Jacket routes, with fallback if atlas cannot load',async()=>{
 assert.equal((await loadYellowJacketArt()).ready,false);
 assert(html.includes('if(paintYellowJacketAtlas(c,g,t,x,y))return;'));
 assert(html.includes("if(typeof Image!=='undefined')void loadYellowJacketArt();"));
 const jungle=fs.readFileSync(path.join(D,'stormwild-jungle.js'),'utf8');assert(jungle.includes('g.makeYellowJacket(world,g.extraJackets.length)'));
});

test('Ice status plays all frozen and thaw drawings without additional damage',()=>{
 for(const dir of [-1,1]){
  const g=setup(dir),t=g.d;
  g.frame=100;
  const [loop,release,idle]=['frozen','thaw','flight'];
  const hp=t.hp;
  g.applyIceFreeze(t,135,{});
  assert.equal(t.frozenUntil,100+135);
  const seen=new Map([[loop,new Set()],[release,new Set()]]);
  assert.equal(manifest.moves[loop].loop,true);
  assert.ok(!manifest.moves[release].loop);
  for(;g.frame<t.frozenUntil;g.frame++){
   t.flash=g.frame+2;
   const {name,index}=draw(t,g.frame);
   assert.equal(name,t.frozenUntil-g.frame<=18?release:loop);
   assert.ok(index>=0&&index<manifest.moves[name].frames);
   seen.get(name).add(index);
  }
  for(const indices of seen.values())assert.deepEqual([...indices],Array.from({length:12},(_,i)=>i));
  assert.equal(t.hp,hp);
  g.shatterIce(0,t);
  assert.equal(t.thawUntil,g.frame+12);
  assert.equal(draw(t,g.frame).name,idle);
 }
});

test('Fully charged Hyōketsu Zuki keeps the practice enemy’s damage and freeze length',()=>{
 const g=new Glade({start:'arena',practiceEnemy:'jacket',factions:true,gem:'ice',ai:'idle'});
 g.t.hp=0;
 Object.assign(g.p,{x:1550,face:1});
 Object.assign(g.d,{x:1696,face:-1,y:90,next:1e6});
 g.d.jacket.decision=1e6;
 g.actionInput('attack',true);
 for(let i=0;i<46;i++)g.advance();
 g.actionInput('attack',false);
 for(let i=0;i<16;i++)g.advance();
 assert.equal(g.d.frozenUntil-g.frame,135);
 assert.equal(g.d.hp,10.2);
 assert.equal(draw(g.d,g.frame).name,'frozen');
});
