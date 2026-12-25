const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist'),read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const html=read('index.html');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0]);
const {Glade,art,FROST_ART,frostCritterArtFrame:draw,tickFrostBear}=vm.runInNewContext(scripts.join('\n')+'\n;({Glade,art,FROST_ART,frostCritterArtFrame,tickFrostBear})');
art.frost=Object.fromEntries(Object.keys(FROST_ART).map(key=>[key,{image:{}}]));

function encounter(bear,gap){
 const g=new Glade({start:'frost',frostArea:bear?3:1,gem:'normal',heroHP:true,ai:'idle'});
 const e=g.enemies().find(t=>bear?t.frostBear:t.frostWolverine),ai=e.frostBear||e.frostWolverine;
 for(const [actor,x] of [[g.p,435],[e,435+gap]]){
  Object.assign(actor,{x:1120+x,y:g.ruins.h(x),floorY:g.ruins.h(x),face:actor===g.p?1:-1});
 }
 Object.assign(ai,{home:e.x,state:bear?'hostile':'stalk',move:null,ready:9999,circle:9999,burrowed:false,provokedUntil:9999});
 g.ruins.protected=-Infinity;
 return {g,e,ai};
}
for(const bear of [false,true]){
 const id=bear?'frost-bear':'frost-wolverine';
 test(id+' plays the complete fall, grounded loop and rise from Ōka Geri',()=>{
  const {g,e,ai}=encounter(bear,175),hp=e.hp;
  const seen={fall:new Set(),down:new Set(),rise:new Set()};
  for(let i=0;i<70&&e.down<=g.frame;i++){
   if(i===14)g.command('jump');
   if(i===(bear?37:40))g.playerMove('drop');
   g.advance();
  }
  const start=g.frame,end=e.down;
  assert.equal(end-start,49);
  assert.equal(hp-e.hp,21);
  ai.ready=0;
  while(g.frame<end){
   const q=draw(g,e);
   assert.equal(q.name,g.frame-start<12?'fall':end-g.frame<=12?'rise':'down');
   seen[q.name].add(q.frame);
   assert.equal(ai.move,null);
   assert.equal(e.down,end);
   g.advance();
  }
  assert.equal(draw(g,e).name,'idle');
  for(const set of Object.values(seen))assert.equal(set.size,12);
  assert.equal(g.earthImpact?.strength,bear?3:undefined);
  assert.equal(e.hp,hp-21);
 });
 test(id+' uses stagger for a sword hit and keeps the original damage',()=>{
  const {g,e}=encounter(bear,bear?145:108),hp=e.hp,frames=new Set();
  for(let i=0;i<40;i++){
   if(i===12)g.playerMove('combo');
   g.advance();
   const q=draw(g,e);
   if(q.name==='stagger')frames.add(q.frame);
  }
  assert.equal(hp-e.hp,10);
  assert.equal(frames.size,bear?6:12);
 });
}
test('Wolverine shakes off ice during the final 18 frames without changing its resistance',()=>{
 const {g,e}=encounter(false,142);
 assert(e.resistances.includes('ice'));
 g.applyIceFreeze(e,135,'test');
 const end=e.frozenUntil,frames={frozen:new Set(),thaw:new Set()};
 assert.equal(end-g.frame,135);
 while(g.frame<end){
  const q=draw(g,e);
  assert.equal(q.name,end-g.frame>18?'frozen':'thaw');
  frames[q.name].add(q.frame);
  g.advance();
 }
 assert.equal(draw(g,e).name,'idle');
 assert.equal(frames.frozen.size,12);
 assert.equal(frames.thaw.size,12);
});
test('Bear charge armor cancels knockdown and wall stun remains a separate pose',()=>{
 const {g,e,ai}=encounter(true,175);
 ai.move={id:'charge',dir:-1,start:g.frame,origin:e.x};ai.state='attack';
 e.down=g.frame+49;e.fallAt=g.frame;
 tickFrostBear(g,e);
 assert.equal(e.down,0);
 assert.equal(ai.move.id,'charge');
 ai.move=null;ai.stunUntil=g.frame+60;ai.stunAt=g.frame;
 assert.equal(draw(g,e).name,'stun');
});
