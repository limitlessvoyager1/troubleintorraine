const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math)},read=s=>fs.readFileSync(path.join(dist,s),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1])).join('\n')+
 '\n'+html.split('<script>')[1].split('const $=q=>')[0];
vm.runInNewContext(code+'\nthis.game=Glade;',context);
function spawn(i,ai='live'){
 return new context.game({start:'multromnus',multromnusArea:i,ai,heroHP:false}).underwaterTest;
}
function step(s,n){while(n-->0)s.g.advance();}
test('King Multromnus has seven wet checkpoints, all with enemies and avoidable acid',()=>{
 assert(html.includes('value="multromnus"')&&html.includes('id="multromnus-checkpoint"'));
 assert.equal(context.MULTROMNUS_ROOMS.length,7);
 for(let i=0;i<7;i++){
  const s=spawn(i);assert.equal(s.checkpoint,i);assert(s.wet&&s.locked);assert(s.room.acid.length);
  step(s,10);assert.equal(s.g.p.hp,100);assert.equal(s.face,i===6?-1:1);
  assert(fs.existsSync(path.join(dist,'assets/king-multromnus',s.room.id+'.webp')));
 }
 for(const [id,m]of Object.entries(JSON.parse(read('king-multromnus.js').match(/const offline=(.+);/)[1]))){
  assert.deepEqual(m,JSON.parse(read('assets/'+id+'/manifest.json')));
 }
});
test('acid burns once per interval and respects the actual elliptical boundary',()=>{
 const s=spawn(0,'idle'),[x,y,w,h]=s.room.acid[0];
 s.x=x+w*.9;s.y=y+h*.9;s.hazards();assert.equal(s.g.p.hp,100);
 s.x=x;s.y=y;s.hazards();assert.equal(s.g.p.hp,92);step(s,41);assert.equal(s.g.p.hp,92);
 step(s,1);assert.equal(s.g.p.hp,84);s.y=520;step(s,46);assert.equal(s.g.p.hp,84);
});
test('a predator locks the gate until defeated and the next room becomes the respawn point',()=>{
 const s=spawn(0);s.x=1810;s.y=s.room.exit;step(s,3);assert(!s.leaving);
 s.hit(s.enemies[0],40,'arrow');step(s,30);const next=s.g.underwaterTest;
 assert.equal(next.checkpoint,1);next.takeHit({x:0,y:0},120);step(next,97);
 assert.equal(s.g.underwaterTest.checkpoint,1);assert.equal(s.g.p.hp,100);
});
test('siphon lifts Reina, ink forces a dive, the shell divider supports both branches',()=>{
 const s=spawn(1,'idle');s.x=950;s.y=495;step(s,20);assert(s.y<470&&s.x>960);
 const ink=spawn(3,'idle');ink.x=921;ink.y=325;step(ink,1);assert(ink.y>=549);
 for(const y of [495,570]){const a=spawn(4,'idle');a.x=1135;a.y=y;step(a,1);assert(y<529?a.y<=401:a.y>=657);}
});
test('no phantom arm damage in the tell, at range, or twice during one strike',()=>{
 const s=spawn(0,'idle');s.frame=82;s.x=s.arm.x;s.y=467;s.hazards();assert.equal(s.g.p.hp,100);
 s.frame=130;s.x=300;s.hazards();assert.equal(s.g.p.hp,100);
 s.x=s.arm.x+s.arm.dx*.5;s.y=s.arm.y+s.arm.reach*.5;
 s.hazards();s.frame++;s.hazards();assert.equal(s.g.p.hp,88);
});
test('guarded heart ignores damage, an actual ranged hit counts and a destroyed heart starts the escape',()=>{
 const s=spawn(5);s.x=1150;s.y=445;const hp=s.core;
 s.harmCore(50);assert.equal(s.core,hp);s.hit(s.enemies[0],50,'arrow');
 s.strikeBloom('combo',10,120,-1,445,Infinity,new Set());assert.equal(s.core,hp);
 s.action('shot',true);s.action('shot',false);step(s,23);assert.equal(s.core,hp-8);
 s.harmCore(200);step(s,118);assert(s.g.underwaterTest.escape);
});
test('the collapse kills a stationary swimmer and restarts section seven',()=>{
 const s=spawn(6,'idle');step(s,920);assert.notEqual(s.g.underwaterTest,s);
 assert.equal(s.g.underwaterTest.checkpoint,6);assert(!s.g.underwaterTest.ending);
});
test('only reaching open water triggers the descent, then the replay input works',()=>{
 const s=spawn(6,'idle');s.x=156;s.y=534;s.g.input.x=-1;step(s,16);
 assert(s.ending&&!s.cleared);step(s,550);assert(s.cleared);s.action('jump',true);
 assert.equal(s.g.underwaterTest.checkpoint,0);
});
test('the ordinary Magnus Sea and pool keep their own controllers',()=>{
 for(const start of ['magnus','underwater']){
  const g=new context.game({start,ai:'idle'});assert(!g.underwaterTest.isMultromnus);
 }
});
