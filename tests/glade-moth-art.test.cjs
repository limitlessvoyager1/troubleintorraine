const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const root=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(root,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
vm.runInNewContext(src.split('const $=q=>')[0]+'\nthis.api={Glade,MOTH,GLADE_MOTH_ATLAS,GLADE_MOTH_MOVES,gladeMothDrawing,gladeMothAtlasKey,loadGladeMothArt,knockdownMotion};',context);
const {Glade,MOTH,GLADE_MOTH_ATLAS,GLADE_MOTH_MOVES,gladeMothDrawing,gladeMothAtlasKey,loadGladeMothArt}=context.api;
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/glade-moth/manifest.json')));
GLADE_MOTH_ATLAS.manifest=manifest;
function fixture(side=1){
 const g=new Glade({start:'arena',practiceEnemy:'moth',ai:'live'}),e=g.d;
 g.p.x=1680;g.p.face=-side;e.x=g.p.x-side*140;e.face=side;e.moth.decision=Infinity;
 return {g,e};
}
test('Glade Moth atlas includes every state, valid dimensions, phase coverage and right-facing scale',()=>{
 assert.equal(manifest.creature,'glade-moth');assert.equal(manifest.motionCheck,true);
 assert.equal(manifest.scale,.31/.43);
 for(const name of GLADE_MOTH_MOVES){
  const m=manifest.moves[name],b=fs.readFileSync(path.join(root,'assets/glade-moth',m.file));
  assert.equal(b.readUInt32BE(16),manifest.cell[0]*m.cols);assert.equal(b.readUInt32BE(20),manifest.cell[1]*Math.ceil(m.frames/m.cols));
  assert.equal(m.cols,6);assert(m.frames>=(m.short?6:12));assert.equal(m.support.length,m.frames);
  if(m.tell){assert.equal(m.tell[0],0);assert.equal(m.active[0],m.tell[1]+1);assert.equal(m.hit,m.active[0]);assert.equal(m.recover[0],m.active[1]+1);assert.equal(m.recover[1],m.frames-1);}
 }
 assert.equal(gladeMothAtlasKey(...Object.values(fixture())),null);
});
test('Glade Moth mist and slam use all authored phase cels on both faces and unchanged AI clocks',()=>{
 for(const side of [-1,1])for(const id of ['mist','slam']){
  const {g,e}=fixture(side);assert(g.startMothMove(e,id));assert.equal(e.face,side);
  const m=manifest.moves[id],cfg=MOTH[id],seen=new Set();
  for(let i=0;i<cfg.tell+cfg.active+cfg.recovery;i++){
   const d=gladeMothDrawing(g,e);assert.equal(d.name,id);seen.add(d.index);
   const range=i<cfg.tell?m.tell:i<cfg.tell+cfg.active?m.active:m.recover;
   assert(d.index>=range[0]&&d.index<=range[1],id+' '+i);
   g.tick();
  }
  assert.equal(seen.size,m.frames);
  assert.equal(g.p.hp,id==='mist'?94:96);
 }
});
test('Glade Moth fade art respects hidden invulnerability and only reappears on relocation',()=>{
 for(const side of [-1,1]){
  const {g,e}=fixture(side);assert(g.startMothMove(e,'fade'));
  const m=manifest.moves.fade,cfg=MOTH.fade,seen=new Set();
  for(let i=0;i<cfg.tell+cfg.out+cfg.hidden+cfg.in;i++){
   const d=gladeMothDrawing(g,e);
   if(e.moth.phase!=='hidden'){assert.equal(d.name,'fade');seen.add(d.index);}
   else assert(!g.enemies().includes(e));
   g.tick();
  }
  assert.equal(seen.size,m.frames);assert.notEqual(e.moth.move?.id,'fade');
 }
});
test('Glade Moth reactions select hurt, stagger, freeze, thaw, fall, down, rise, defeat and shock',()=>{
 const {g,e}=fixture(); const pick=()=>gladeMothDrawing(g,e).name;
 assert.equal(pick(),'hover');e.moth.phase='approach';assert.equal(pick(),'approach');
 e.y=0;assert.equal(pick(),'ground');e.y=37;
 e.hurtAt=g.frame;e.stagger=g.frame+40;assert.equal(pick(),'hurt');g.frame+=13;assert.equal(pick(),'stagger');
 e.frozenUntil=g.frame+20;e.lastIceFreeze=g.frame;assert.equal(pick(),'frozen');
 e.frozenUntil=0;e.thawUntil=g.frame+12;assert.equal(pick(),'thaw');e.thawUntil=0;e.stagger=0;e.hurtAt=-100;
 e.shockUntil=g.frame+12;assert.equal(pick(),'shock');e.shockUntil=0;
 e.down=g.frame+80;e.downStart=g.frame;e.vy=10;assert.equal(pick(),'fall');
 e.y=0;e.vy=0;assert.equal(pick(),'down');g.frame=e.down-5;assert.equal(pick(),'rise');
 e.hp=0;e.y=30;assert.equal(pick(),'fall');e.y=0;e.moth.landedDeath=g.frame;assert.equal(pick(),'defeat');
});
test('Glade Moth missing browser API retains legacy art fallback without loading',async()=>{
 assert.equal((await loadGladeMothArt()).ready,false);
});
