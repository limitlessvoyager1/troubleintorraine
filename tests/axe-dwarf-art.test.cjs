const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const D=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(D,'index.html'),'utf8');
const src=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(D,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)},api=vm.runInNewContext(src.split('const $=q=>')[0]+'\n;({Glade,AXE_MOVES,axeDwarfAtlasDrawing,axeDwarfAtlasKey,loadAxeDwarfArt,AXE_DWARF_ATLAS})',context);
const {Glade,AXE_MOVES,axeDwarfAtlasDrawing:draw,axeDwarfAtlasKey,loadAxeDwarfArt,AXE_DWARF_ATLAS}=api;
const manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/axe-dwarf/manifest.json'),'utf8'));
function setup(dir=1){const g=new Glade({start:'arena',practiceEnemy:'dwarf',factions:true,ai:'idle'});g.t.hp=0;g.d.x=1700;g.p.x=g.d.x+dir*75;g.d.face=dir;return g;}
const key=(g)=>draw(g,g.d);
test('20 unique source sheets, 240 cels, fixed pivots and true 6-column grids',()=>{
 assert.equal(Object.keys(manifest.moves).length,20);assert.equal(new Set(Object.values(manifest.moves).map(m=>m.source)).size,20);
 assert.equal(Object.values(manifest.moves).reduce((n,m)=>n+m.frames,0),240);
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.frames,12,name); assert.equal(m.cols,6);assert.equal(m.bounds.length,12);
  const png=fs.readFileSync(path.join(D,'assets/axe-dwarf',m.file));
  assert.equal(png.readUInt32BE(16),manifest.cell[0]*6);assert.equal(png.readUInt32BE(20),manifest.cell[1]*2);
  assert(png[25]===6);for(const b of m.bounds)assert(Math.abs(b[3]-manifest.baseline)<=2);
 }
});
test('All attack cel selections follow real windows, independent of facing',()=>{
 for(const dir of [-1,1])for(const id of ['combo','chop','throw']){
  const g=setup(dir);assert(g.dwarfMove(id));const m=g.d.move,seen=new Set();
  for(let age=0;age<m.def.length;age++){
   g.frame=m.start+age;
   if(id==='throw'){g.d.hasAxe=age<=19||age>=48;g.d.reloadAt=m.start+47;}
   const d=key(g);assert(manifest.moves[d.name],d.name);assert(d.index>=0&&d.index<12);seen.add(d.name+':'+d.index);
   if(id==='combo')m.def.windows.forEach((w,i)=>{if(age===w.first)assert.equal(d.index,manifest.moves.combo.hits[i]);});
   if(id==='chop'&&age===42)assert.equal(d.index,manifest.moves.chop.hit);
   if(id==='throw'&&age>19&&age<32)assert(d.name==='throw'&&d.index>=5&&d.index<=8);
   if(id==='throw'&&age>=32&&age<48)assert(d.name==='retrieve'&&d.index<=10);
  }
  assert(seen.size>=12);
 }
});
test('Throw has exactly one real projectile and restores the axe at existing reload time',()=>{
 for(const dir of [-1,1]){
  const g=setup(dir);g.p.x=g.d.x+dir*230;assert(g.dwarfMove('throw'));const m=g.d.move;
  let fired=0,restored=false;
  for(let i=0;i<70;i++){g.tick();const age=g.frame-m.start;
   if(g.projectiles.some(q=>q.style==='dwarfAxe'&&q.fired===m.start+19))fired++;
   if(!g.d.hasAxe){assert(age>=19&&age<=48);assert(!['idle','walk','combo','chop'].includes(key(g).name));}
   if(age>=48&&g.d.hasAxe)restored=true;
  }
  assert(fired>0&&restored);
 }
});
test('Armed and disarmed states select physically matching idle, walking, fall, rise and defeat art',()=>{
 for(const armed of [false,true]){
  const g=setup(),d=g.d;d.hasAxe=armed;d.reloadAt=99999;
  assert.equal(key(g).name,armed?'idle':'unarmedIdle');d.speed=60;assert.equal(key(g).name,armed?'walk':'unarmedWalk');
  d.speed=0;d.downStart=d.fallAt=g.frame;d.down=g.frame+60;
  assert.equal(key(g).name,armed?'fall':'unarmedFall');d.y=20;assert.equal(key(g).name,armed?'air':'unarmedAir');
  d.y=0;g.frame=d.down-4;assert.equal(key(g).name,armed?'rise':'unarmedRise');
  d.hp=0;d.defeatAt=g.frame;assert.equal(key(g).name,armed?'defeat':'unarmedDefeat');g.frame+=40;assert.equal(key(g).index,11);
 }
});
test('Magnetic disarm resistance and retrieval never reveal a held axe after disarming',()=>{
 const g=setup(),d=g.d;d.manipulated=true;g.manipulation={candidate:{type:'heldAxe'},start:g.frame};
 assert.equal(key(g).name,'disarm');assert(key(g).index<7);
 d.manipulated=false;g.manipulation=null;d.hasAxe=false;d.reloadAt=g.frame+125;
 assert.equal(key(g).name,'disarm');assert(key(g).index>=7);
 g.frame=d.reloadAt-12;assert.equal(key(g).name,'retrieve');assert(key(g).index<=10);
});
test('No browser loader uses legacy fallback and new atlas excludes other faction actors',async()=>{
 assert.equal((await loadAxeDwarfArt()).ready,false);const g=setup();assert.equal(axeDwarfAtlasKey(g,g.d),null);
 AXE_DWARF_ATLAS.ready=true;for(const actor of [{kind:'troll'},{kind:'dwarf',machine:true},{kind:'dwarf',flightHeight:30},{kind:'ringo'}]){g.d=actor;assert.equal(axeDwarfAtlasKey(g,actor),null);}
 AXE_DWARF_ATLAS.ready=false;
 assert(html.includes("dwarf?axeDwarfAtlasKey(g,t)"));assert(html.includes("prefs.practiceEnemy==='dwarf'?[loadAxeDwarfArt()]:[]"));
});
