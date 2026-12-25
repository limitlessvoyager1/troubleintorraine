const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const D=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(D,'index.html'),'utf8');
const src=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(D,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)},api=vm.runInNewContext(src.split('const $=q=>')[0]+'\n;({Glade,CLOCKWORK_HEAVY,CLOCKWORK_HEAVY_ATLAS,clockworkHeavyDrawing,clockworkHeavyAtlasKey,loadClockworkHeavyArt})',context);
const {Glade,CLOCKWORK_HEAVY:C,CLOCKWORK_HEAVY_ATLAS,clockworkHeavyDrawing:draw,clockworkHeavyAtlasKey,loadClockworkHeavyArt}=api;
const manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/clockwork-heavy/manifest.json'),'utf8'));
CLOCKWORK_HEAVY_ATLAS.manifest=manifest;
function setup(dir=1,gap=90){const g=new Glade({start:'arena',practiceEnemy:'heavy',ai:'idle'});g.t.hp=0;g.d.x=gap>500?(dir===1?1350:1990):1700;g.d.face=dir;g.p.x=g.d.x+gap*dir;return g;}
test('Eleven 12-pose RGBA Heavy sheets use the same cell registration',()=>{
 assert.equal(Object.keys(manifest.moves).length,11);
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.frames,12,name);assert.equal(m.cols,6);assert.equal(m.bounds.length,12);
  const b=fs.readFileSync(path.join(D,'assets/clockwork-heavy',m.file));
  assert.equal(b.readUInt32BE(16),manifest.cell[0]*6);assert.equal(b.readUInt32BE(20),manifest.cell[1]*2);assert.equal(b[25],6);
  for(const [l,t,r,bt] of m.bounds){assert(l>=4&&t>=4&&r<=manifest.cell[0]-4&&bt<=manifest.cell[1]-4);assert(Math.abs(bt-manifest.baseline)<=2);}
 }
});
test('Both directions use unchanged Heavy missile and flurry contact ticks',()=>{
 for(const dir of [-1,1])for(const id of ['missiles','flurry']){
  const g=setup(dir,id==='missiles'?620:90),t=g.d;assert(g.startHeavyAttack(t,id));
  const m=t.guardAI.actions[0],q=C[id];
  m.def.windows.forEach((w,n)=>assert.equal(draw(t,m.start+w.first).index,manifest.moves[id].hits[n]));
  const seen=new Set();for(let i=0;i<m.def.length;i++)seen.add(draw(t,m.start+i).index);
  assert.equal(seen.size,12);
 }
});
test('Half-health pod sequence retains one actual shot',()=>{
 const g=setup(-1,620),t=g.d;t.hp=t.max/2;assert(g.startHeavyAttack(t,'missiles'));
 const m=t.guardAI.actions[0];assert.equal(m.def.windows.length,1);
 assert.notEqual(draw(t,m.start+C.missiles.tell+C.missiles.interval).index,6);
});
test('Hammer impact maps to the actual last active tick; both directions show all drawings',()=>{
 for(const dir of [-1,1]){
  const g=setup(dir),t=g.d;assert(g.startHeavyAttack(t,'hammer'));const m=t.guardAI.actions[0];
  assert.equal(draw(t,m.start+C.hammer.tell+C.hammer.active-1).index,5);
  assert.equal(new Set(Array.from({length:m.def.length},(_,i)=>draw(t,m.start+i).index)).size,12);
 }
});
test('Charge recovery phases respond to actual stop tick rather than nominal duration',()=>{
 for(const dir of [-1,1]){
  const g=setup(dir,220),t=g.d;assert(g.startHeavyAttack(t,'charge'));const m=t.guardAI.actions[0];
  assert.equal(draw(t,m.start+C.charge.tell).index,4);
  m.stopped=m.start+34;assert.equal(draw(t,m.stopped).index,8);
  assert.equal(draw(t,m.stopped+C.charge.stop+C.charge.recovery-1).index,11);
 }
});
test('Locomotion, hurt, stun, ice and death are distinct; super armor retains attack art',()=>{
 const g=setup(),t=g.d,f=g.frame;assert.equal(draw(t,f).name,'idle');
 t.speed=80;assert.equal(draw(t,f).name,'walk');t.speed=0;
 t.hurtAt=f;assert.equal(draw(t,f).name,'hurt');assert(g.startHeavyAttack(t,'flurry'));assert.equal(draw(t,f).name,'flurry');
 t.frozenUntil=f+20;assert.equal(draw(t,f).name,'frozen');t.frozenUntil=0;
 g.interruptClockwork(t);t.hurtAt=-Infinity;t.guardAI.stunUntil=f+30;assert.equal(draw(t,f).name,'stun');assert.equal(draw(t,f+29).index,11);
 t.hp=0;g.updateHeavyDeath(t);assert.equal(draw(t,f).name,'shutdown');assert.equal(draw(t,f+59).index,11);
});
test('Factory and Heavy practice share constructor loading and use legacy only while the atlas is unavailable',async()=>{
 assert.equal((await loadClockworkHeavyArt()).ready,false);
 assert.equal(clockworkHeavyAtlasKey(setup().d,0),null);
 assert(html.includes('heavy?loadClockworkHeavyArt():loadClockworkGuardArt()'));
 assert(html.includes('atlasKey??art.clockworkHeavy?.[heavySpritePose(t,g.frame)]'));
 assert(html.includes('mirrored=atlasKey?t.face<0:t.face>0'));
});

test('Ice status plays all frozen and thaw drawings without additional damage',()=>{
 for(const dir of [-1,1]){
  const g=setup(dir),t=g.d;
  g.frame=100;
  const [loop,release,idle]=['frozen','thaw','idle'];
  const hp=t.hp;
  g.applyIceFreeze(t,75,{});
  assert.equal(t.frozenUntil,100+38);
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
 const g=new Glade({start:'arena',practiceEnemy:'heavy',factions:true,gem:'ice',ai:'idle'});
 g.t.hp=0;
 Object.assign(g.p,{x:1550,face:1});
 Object.assign(g.d,{x:1696,face:-1,y:0,next:1e6});
 g.actionInput('attack',true);
 for(let i=0;i<46;i++)g.advance();
 g.actionInput('attack',false);
 for(let i=0;i<16;i++)g.advance();
 assert.equal(g.d.frozenUntil-g.frame,38);
 assert.equal(g.d.hp,572);
 assert.equal(draw(g.d,g.frame).name,'frozen');
});
