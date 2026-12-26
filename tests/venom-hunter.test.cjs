const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={MINE_ART,hunterFrame,Glade,mineTop,hunterStart,VENOM_HUNTER,spiderPaired,enemyElementMultiplier,MINE_SECTIONS,reinaImpactFrame,knockdownMotion,hunterShadow};',context);
const {Glade,mineTop,hunterStart,VENOM_HUNTER,spiderPaired,enemyElementMultiplier,MINE_SECTIONS,reinaImpactFrame,knockdownMotion,hunterShadow}=context.api;
function make(gem='normal',ai='idle',isolate=true){const g=new Glade({start:'mines',minesArea:4,gem,gemTime:'unlimited',heroHP:false,ai});if(isolate)g.ruins.mineEnemies=g.ruins.mineEnemies.filter(e=>e.hunter);return g;}
function place(g,x,ex){const e=g.ruins.mineEnemies.find(e=>e.hunter),r=g.ruins;Object.assign(g.p,{x:1120+x,y:mineTop(r.areaInfo,x),floorY:mineTop(r.areaInfo,x),face:Math.sign(ex-x),speed:0,recoil:0});Object.assign(e,{x:1120+ex,y:mineTop(r.areaInfo,ex),floorY:mineTop(r.areaInfo,ex),face:Math.sign(x-ex)});e.mine.next=0;r.protected=-Infinity;return e;}
function tick(g,n){for(let i=0;i<n;i++)g.tick();}
function until(g,condition,max=300){for(let i=0;i<max;i++){if(condition())return true;g.tick();}return condition();}
test('Venom Hunter replaces both standalone spiders; Bone Pits and Silkfall keep regular encounters',()=>{const g=make('normal','live',false);assert.equal(g.ruins.mineEnemies.length,2);assert.equal(g.ruins.mineEnemies[0].kind,'venom-hunter');assert.equal(g.ruins.mineEnemies[1].kind,'hollow-scorpion');assert(g.looseObjects.some(o=>o.mineProp==='track'));const g2=new Glade({start:'mines',minesArea:3});assert.equal(g2.ruins.mineEnemies[0].kind,'venom-hunter');assert.equal(g2.ruins.mineEnemies[1].kind,'cave-spider');for(const a of MINE_SECTIONS)assert(a.enemies.every(x=>!['jumping-spider','wandering-spider'].includes(x[1])));assert(!fs.existsSync(path.join(dist,'jumping-spider.js')));assert(!fs.existsSync(path.join(dist,'wandering-spider.js')));});
test('both mine spider types take 50% more Ice and Fire damage and resist Earth',()=>{let kinds=new Set();for(let i=0;i<MINE_SECTIONS.length;i++){const g=new Glade({start:'mines',minesArea:i,ai:'idle',heroHP:false});for(const e of g.ruins.mineEnemies)if(e.kind.includes('spider')||e.kind==='venom-hunter'){kinds.add(e.kind);assert.equal(enemyElementMultiplier(e,'ice'),1.5,e.kind);assert.equal(enemyElementMultiplier(e,'fire'),1.5);assert.equal(enemyElementMultiplier(e,'earth'),.5,e.kind);}}
 assert.deepEqual([...kinds].sort(),['cave-spider','venom-hunter']);const g=make('ice'),e=place(g,380,660),hp=e.hp;assert(g.applyDamage(e,10,0,1,'Ice test',0,'ice'));assert.equal(hp-e.hp,15);});
test('live hunter rushes, raises front legs for intimidation, selects and hits a venom attack',()=>{const g=make('normal','live'),e=place(g,200,745);assert(until(g,()=>e.hunter.phase==='rush',80));assert(Math.abs(e.speed)>200);assert(until(g,()=>e.hunter.events.some(v=>v.name==='tell threat'),180));assert(until(g,()=>e.hunter.events.some(v=>v.name==='hit bite'||v.name==='hit ground bite'),360));assert(g.p.snakeVenom);});
test('unguarded bite leaves Reina upright and immobilized in pain, applies one 19 damage strike then venom, and releases',()=>{const g=make(),e=place(g,390,655);assert(hunterStart(g,g.ruins,e,'bite'));assert(until(g,()=>Boolean(spiderPaired(g))));const q=e.hunter.pair;assert(g.p.hp<=81);assert(g.p.snakeVenom);assert(g.p.down<=g.frame);assert(g.p.stagger>=q.start+48);assert.equal(g.p.hurtZone,'torso');g.actionInput('attack',true);g.actionInput('jump',true);assert(!g.p.move);tick(g,15);assert(g.p.stagger>g.frame);assert.equal(e.hunter.events.filter(v=>v.name==='hit bite').length,1);assert(until(g,()=>!spiderPaired(g)));assert(g.p.stagger>g.frame);tick(g,20);assert(g.p.stagger<=g.frame);assert(g.p.down<=g.frame);});
test('paired pain and contact direction mirror correctly',()=>{for(const flip of [false,true]){const g=make(),e=place(g,flip?680:390,flip?415:655);hunterStart(g,g.ruins,e,'bite');assert(until(g,()=>Boolean(spiderPaired(g))));assert.equal(e.hunter.pair.dir,flip?1:-1);assert.equal(g.p.face,flip?-1:1);assert(g.p.down<=g.frame);}});
test('guard blocks pain stun and venom; every form, Fire included, can be envenomed',()=>{let g=make(),e=place(g,390,655);g.input.guard=true;hunterStart(g,g.ruins,e,'bite');tick(g,100);assert(!g.p.snakeVenom);assert(!e.hunter.events.some(v=>v.name==='hit bite'));g=make('fire');e=place(g,390,655);hunterStart(g,g.ruins,e,'bite');assert(until(g,()=>Boolean(spiderPaired(g))));assert(g.p.snakeVenom);assert(g.p.stagger>g.frame);});
test('locked lunge misses if Reina moves out of range; sweep has contact-only damage',()=>{let g=make(),e=place(g,405,680);hunterStart(g,g.ruins,e,'bite');g.input.x=-1;tick(g,110);assert.equal(g.p.hp,100);assert(e.hunter.events.some(v=>v.name==='miss bite'));g=make();e=place(g,390,530);hunterStart(g,g.ruins,e,'sweep');tick(g,90);assert(g.p.hp<100);assert(e.hunter.events.some(v=>v.name==='hit sweep'));assert(!g.p.snakeVenom);});
test('freezing the attacking spider interrupts the bite and prevents venom; freeze also releases an existing pair',()=>{let g=make(),e=place(g,390,655);hunterStart(g,g.ruins,e,'bite');tick(g,12);e.frozenUntil=g.frame+100;tick(g,60);assert(!g.p.snakeVenom);assert.equal(g.p.hp,100);g=make();e=place(g,390,655);hunterStart(g,g.ruins,e,'bite');assert(until(g,()=>Boolean(spiderPaired(g))));e.frozenUntil=g.frame+100;tick(g,2);assert(!spiderPaired(g));assert(g.p.stagger>g.frame);});
test('venom never wears off and Fire can’t cleanse it; an antidote herb cures it',()=>{for(const fire of [false,true]){const g=make(),e=place(g,390,655);hunterStart(g,g.ruins,e,'bite');assert(until(g,()=>g.p.snakeVenom));assert(until(g,()=>!spiderPaired(g)));if(fire)g.activate('fire');tick(g,1200);assert(g.p.snakeVenom);const herb=g.ruins.antidotes[0];assert(herb);Object.assign(g.p,{x:herb.x,y:herb.y,floorY:herb.y});tick(g,2);assert(!g.p.snakeVenom);}});

test('leaping strike tackles first, then bites exactly once while Reina is supine and dismounts',()=>{const g=make(),e=place(g,390,720);assert(hunterStart(g,g.ruins,e,'leap'));tick(g,48);assert(e.y>e.floorY+40);assert(until(g,()=>Boolean(spiderPaired(g))));const q=e.hunter.pair,hp=g.p.hp;assert(q.mode==='leap');assert(!g.p.snakeVenom);assert(!g.p.downLanded);assert(until(g,()=>g.p.downLanded));assert(!g.p.snakeVenom);assert.equal(g.p.hp,hp);assert(until(g,()=>Boolean(g.p.snakeVenom)));assert(g.p.hp<hp);const hit=e.hunter.events.find(x=>x.name==='hit ground bite');assert(hit.supine);assert(hit.frame-q.start>=36);assert.equal(e.hunter.events.filter(x=>x.name==='hit ground bite').length,1);assert(until(g,()=>!spiderPaired(g)));assert(g.p.down>g.frame);tick(g,80);assert(g.p.down<=g.frame);});
test('leaping takedown can be dodged or interrupted before bite; pounce deals independent damage',()=>{let g=make(),e=place(g,390,720);hunterStart(g,g.ruins,e,'leap');tick(g,12);g.input.x=-1;tick(g,120);assert(!g.p.snakeVenom);assert.equal(g.p.hp,100);g=make();e=place(g,390,720);hunterStart(g,g.ruins,e,'leap');assert(until(g,()=>Boolean(spiderPaired(g))));e.frozenUntil=g.frame+120;tick(g,2);assert(!spiderPaired(g));assert(!g.p.snakeVenom);g=make();e=place(g,390,720);hunterStart(g,g.ruins,e,'pounce');tick(g,120);assert(g.p.hp<100);assert(e.hunter.events.some(x=>x.name==='hit pounce'));assert(!g.p.snakeVenom);});

test('pain reaction remains a Stage 4 torso drawing throughout post-pair stun',()=>{const g=make(),e=place(g,390,655);assert(hunterStart(g,g.ruins,e,'bite'));assert(until(g,()=>Boolean(spiderPaired(g))));assert(until(g,()=>!spiderPaired(g)));while(g.p.hunterPainUntil>g.frame){assert.match(reinaImpactFrame(g,knockdownMotion(g.p,g.frame)),/^stage23_hurt-torso/);g.tick();}});
test('Ice slide stays sixty pixels inside the mine edge',()=>{const g=make('ice'),e=place(g,65,620);g.input.x=-1;g.actionInput('dodge',true);g.actionInput('dodge',false);for(let i=0;i<30;i++){g.tick();if(g.p.move?.id==='dodge')assert(g.p.x>=1180&&g.p.x<=2180);}});

test('Charged Ice thrust cycles frozen art then releases over 18 frames in the mines',()=>{
 const g=make('ice'),e=place(g,800,946);
 const {moves}=JSON.parse(fs.readFileSync(path.join(dist,'assets/venom-hunter/manifest.json'),'utf8'));
 const {MINE_ART,hunterFrame:pose}=context.api;
 g.actionInput('attack',true);
 for(let i=0;i<46;i++)g.advance();
 g.actionInput('attack',false);
 for(let i=0;i<16;i++)g.advance();
 const end=e.frozenUntil;
 assert.equal(end-g.frame,135);
 assert.equal(e.hp,122);
 const seen={frozen:new Set(),thaw:new Set()};
 for(let i=0;g.frame<end&&i<160;i++){
  const {key,dir,i:index}=pose(g,e);
  assert.equal(key,end-g.frame>18?'frozen':'thaw');
  assert.equal(dir,e.face);
  assert.equal(MINE_ART['venom-hunter-'+key].src,'assets/venom-hunter/'+moves[key].file);
  assert.equal(moves[key].frames,12);
  assert.equal(Boolean(moves[key].loop),key==='frozen');
  seen[key].add(index);
  g.advance();
 }
 for(const frames of Object.values(seen))assert.deepEqual([...frames],Array.from({length:12},(_,i)=>i));
 assert.equal(g.frame,end);
 assert.equal(e.hp,122);
 assert.equal(pose(g,e).key,'idle');
});
test('Ice takes priority over flinching in either direction and yields to defeat',()=>{
 const g=make('ice'),e=place(g,800,946);
 g.applyIceFreeze(e,90,{});
 e.hurtAt=g.frame;
 for(const face of [-1,1]){
  e.face=face;
  const q=context.api.hunterFrame(g,e);
  assert.equal(q.key,'frozen');
  assert.equal(q.dir,face);
 }
 e.hp=0;
 assert.equal(context.api.hunterFrame(g,e).key,'defeat');
});

test('Ōka Geri flips the spider, plays a grounded loop and rolls upright before control returns',()=>{
 const {MINE_ART,hunterFrame:pose}=context.api;
 const {moves}=JSON.parse(fs.readFileSync(path.join(dist,'assets/venom-hunter/manifest.json'),'utf8'));
 const g=make(),e=place(g,800,970),before=e.hp;
 e.mine.next=1e6;
 for(let i=0;i<60&&e.down<=g.frame;i++){
  if(i===14)g.command('jump');
  if(i===37)g.playerMove('drop');
  g.advance();
 }
 const start=g.frame,end=e.down,seen={fall:new Set(),down:new Set(),rise:new Set()};
 assert.equal(before-e.hp,21);
 assert.equal(end-start,49);
 while(g.frame<end){
  const q=pose(g,e),age=g.frame-start;
  assert.equal(q.key,age<12?'fall':end-g.frame<=12?'rise':'down');
  assert.equal(q.dir,e.face);
  assert.equal(MINE_ART['venom-hunter-'+q.key].src,'assets/venom-hunter/'+moves[q.key].file);
  assert(Number.isInteger(q.i)&&q.i>=0&&q.i<moves[q.key].frames);
  seen[q.key].add(q.i);
  assert.equal(e.mine.attack,null);
  g.advance();
 }
 for(const indices of Object.values(seen))assert.equal(indices.size,12);
 assert.equal(pose(g,e).key,'idle');
 assert.equal(e.hp,before-21);
});
test('Knockdown takes priority over hurt in both directions and yields to ice and defeat',()=>{
 const g=make(),e=place(g,800,970),pose=context.api.hunterFrame;
 for(const face of [-1,1]){
  Object.assign(e,{face,downStart:0,fallAt:0,down:49,hurtAt:0});
  for(const [frame,name] of [[0,'fall'],[12,'down'],[37,'rise']]){
   const q=pose({frame},e);
   assert.equal(q.dir,face);
   assert.equal(q.key,name);
  }
 }
 delete e.downStart;delete e.fallAt;
 assert(Number.isInteger(pose(g,e).i));
 e.frozenUntil=135;
 assert.equal(pose(g,e).key,'frozen');
 e.hp=0;
 assert.equal(pose(g,e).key,'defeat');
});
