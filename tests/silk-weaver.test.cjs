const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={MINE_ART,Glade,mineTop,weaverStart,silkCapture,silkBreak,spiderPaired,WEAVER,enemyElementMultiplier,VENOM_HUNTER,weaverFrame};',context);
const {Glade,mineTop,weaverStart,silkCapture,silkBreak,spiderPaired,WEAVER,enemyElementMultiplier,VENOM_HUNTER,weaverFrame}=context.api;
function make(gem='normal',ai='idle',area=3){const g=new Glade({start:'mines',minesArea:area,gem,gemTime:'unlimited',heroHP:false,ai});g.ruins.mineEnemies=g.ruins.mineEnemies.filter(e=>e.weaver);return g;}
function place(g,x,ex,landed=true){const e=g.ruins.mineEnemies[0],r=g.ruins;Object.assign(g.p,{x:1120+x,y:mineTop(r.areaInfo,x),floorY:mineTop(r.areaInfo,x),face:Math.sign(ex-x),speed:0,recoil:0});Object.assign(e,{x:1120+ex,y:mineTop(r.areaInfo,ex),floorY:mineTop(r.areaInfo,ex),face:Math.sign(x-ex)});if(landed){e.weaver.perch=null;e.weaver.landed=true;}else{e.weaver.origin=e.x;e.y=e.floorY+(e.weaver.perch==='ceiling'?220:130);}e.mine.next=0;r.protected=-Infinity;return e;}
function tick(g,n){for(let i=0;i<n;i++)g.tick();}
function until(g,condition,max=300){for(let i=0;i<max;i++){if(condition())return true;g.tick();}return condition();}
test('Silk Weaver is its own nonvenomous enemy, weak to fire and ice',()=>{const g=make(),e=g.ruins.mineEnemies[0];assert.equal(e.kind,'cave-spider');for(const f of ['fire','ice'])assert.equal(enemyElementMultiplier(e,f),1.5);assert(!e.hunter);});
test('real web projectile hits grounded Reina, immobilizes and blocks combat without poison',()=>{const g=make(),e=place(g,370,700);assert(weaverStart(g,g.ruins,e,'web'));assert(until(g,()=>g.ruins.weaverShots.length>0));assert(!g.p.mineWeb);assert(until(g,()=>Boolean(g.p.mineWeb)));const x=g.p.x;g.input.x=1;g.actionInput('attack',true);g.actionInput('jump',true);tick(g,25);assert.equal(g.p.x,x);assert(!g.p.move);assert(!g.p.snakeVenom);});
test('live Weaver rushes toward trapped Reina and uses a paired non-venomous bite',()=>{const g=make('normal','live'),e=place(g,370,700);assert(weaverStart(g,g.ruins,e,'web'));assert(until(g,()=>Boolean(g.p.mineWeb)));assert(until(g,()=>e.weaver.events.some(v=>v.name==='rush trapped Reina')));assert(until(g,()=>Boolean(spiderPaired(g))));assert(e.weaver.events.some(v=>v.name==='webbed bite'));assert(!g.p.snakeVenom);assert(g.p.hp<100);assert(until(g,()=>!spiderPaired(g)));assert(!g.p.mineWeb);});
test('Fire and Ice prevent web capture, including actual projectile and barrier contact',()=>{for(const gem of ['fire','ice']){const g=make(gem),e=place(g,370,700);assert.equal(silkCapture(g,g.ruins,e),false);weaverStart(g,g.ruins,e,'web');tick(g,100);assert(!g.p.mineWeb);g.ruins.weaverBarriers.push({x:g.p.x,y:g.p.y,at:g.frame,until:g.frame+100,source:e});tick(g,2);assert(!g.p.mineWeb);assert.equal(g.ruins.weaverBarriers.length,0);assert(g.ruins.webBreaks.some(q=>q.kind===gem));}});
test('switching directly to Fire or Ice releases existing web and shows distinct break effect',()=>{for(const gem of ['fire','ice']){const g=make(),e=place(g,370,700);assert(silkCapture(g,g.ruins,e));g.activate(gem);assert(!g.p.mineWeb);assert.equal(g.currentGem(),gem);assert(g.ruins.webBreaks.some(q=>q.kind===gem));}});
test('captured Reina can switch through gameplay Up Fire or Down Ice from anywhere in mines',()=>{for(const gem of ['fire','ice']){const g=make(),e=place(g,370,700);assert(silkCapture(g,g.ruins,e));g.input.y=gem==='fire'?-1:1;tick(g,2);assert(!g.p.mineWeb);assert.equal(g.currentGem(),gem);}});
test('defensive web is planted between advancing Reina and Weaver, and physically stops/captures her',()=>{const g=make(),e=place(g,345,660);assert(weaverStart(g,g.ruins,e,'wall'));assert(until(g,()=>g.ruins.weaverBarriers.length>0));const b=g.ruins.weaverBarriers[0];assert(b.x>g.p.x&&b.x<e.x);g.input.x=1;assert(until(g,()=>Boolean(g.p.mineWeb)));assert(!g.p.snakeVenom);});
test('two opposite front-claw strikes independently use contact damage without venom',()=>{for(const id of ['claw-left','claw-right']){const g=make(),e=place(g,390,500);assert(weaverStart(g,g.ruins,e,id));tick(g,80);assert(g.p.hp<100);assert(e.weaver.events.some(v=>v.name==='hit '+id));assert(!g.p.snakeVenom);}});
test('ceiling and background ambushes telegraph, descend/jump and land on the actual field',()=>{for(const [area,kind] of [[3,'ceiling'],[2,'background']]){const g=make('normal','live',area),e=place(g,610,920,false);assert.equal(e.weaver.perch,kind);assert(until(g,()=>e.weaver.events.some(v=>v.name==='ambush '+kind),100));assert(e.y>e.floorY);assert(until(g,()=>e.weaver.landed,100));assert(!e.weaver.perch);assert(Math.abs(e.y-e.floorY)<1);}});
test('web escapes naturally after its duration; a dodging Reina avoids capture',()=>{let g=make(),e=place(g,370,700);assert(silkCapture(g,g.ruins,e));tick(g,WEAVER.webFrames+2);assert(!g.p.mineWeb);g=make();e=place(g,370,700);g.p.move={id:'dodge'};assert.equal(silkCapture(g,g.ruins,e),false);});
test('Fire and Ice also ignore sticky scenery silk and dissolve legacy mine silk projectiles',()=>{for(const gem of ['fire','ice']){const g=make(gem),e=place(g,315,700);g.ruins.travel(g,g.p,g.p.x+12);assert(g.ruins.webs[0].burnAt<Infinity);assert.equal(g.ruins.webs[0].breakForm,gem);const q=new Glade({start:'mines',minesArea:5,gem,gemTime:'unlimited',ai:'idle',heroHP:false});q.ruins.protected=-Infinity;q.ruins.silk.push({x:q.p.x-7,y:q.p.y+75,dir:1,at:q.frame,hit:false});tick(q,1);assert.equal(q.p.hp,100);assert.equal(q.ruins.silk.length,0);}});

test('redesigned Weaver has the Venom Hunter standing height and dedicated web wall and ambush sprites',()=>{
 assert.equal(WEAVER.height,VENOM_HUNTER.height);
 const g=make(),e=place(g,370,700);assert.equal(e.mine.cfg.height,118);
 const m=JSON.parse(fs.readFileSync(path.join(dist,'assets/cave-spider/manifest.json')));
 for(const name of ['idle','walk','rush','web','wall','ambush','ceiling-ambush','claw-left','claw-right','bite','defeat','web-bite']){
  assert.equal(m.moves[name].frames,12,name);
 }
 assert.equal(m.moves.hurt.frames,6);assert(m.moves['web-bite'].paired);
 assert(weaverStart(g,g.ruins,e,'wall'));assert.equal(weaverFrame(g,e).key,'wall');
 for(const [area,name] of [[2,'ambush'],[3,'ceiling-ambush']]){
  const g=make('normal','live',area),e=place(g,610,920,false);assert(until(g,()=>e.weaver.ambushAt!==undefined,100));
  assert.equal(weaverFrame(g,e).key,name);
 }
});
test('wrong-way Weaver must play twelve pivot drawings before beginning wind-up',()=>{const g=make(),e=place(g,390,500);e.face=1;assert(weaverStart(g,g.ruins,e,'claw-left'));assert.equal(e.mine.attack,null);const frames=new Set();for(let i=0;i<24;i++){frames.add(weaverFrame(g,e).i);g.tick();}assert.equal(frames.size,12);assert.equal(e.face,-1);assert.equal(e.mine.attack.id,'claw-left');assert.equal(e.mine.attack.dir,-1);});
test('web restraints require individual attack presses; each press progresses escape',()=>{const g=make(),e=place(g,370,700);assert(silkCapture(g,g.ruins,e));for(let i=0;i<WEAVER.escapePresses-1;i++){g.actionInput('attack',true);g.actionInput('attack',false);assert.equal(g.p.mineWeb.presses,i+1);}g.actionInput('attack',true);assert(!g.p.mineWeb);});
test('nonpaired grounded Weaver separates its body from Reina',()=>{const g=make(),e=place(g,510,500);tick(g,1);assert(Math.abs(g.p.x-e.x)>=WEAVER.spacing);});

test('Charged Ice thrust cycles frozen art then releases over 18 frames in the mines',()=>{
 const g=make('ice'),e=place(g,490,636);
 const {moves}=JSON.parse(fs.readFileSync(path.join(dist,'assets/cave-spider/manifest.json'),'utf8'));
 const {MINE_ART,weaverFrame:pose}=context.api;
 g.actionInput('attack',true);
 for(let i=0;i<46;i++)g.advance();
 g.actionInput('attack',false);
 for(let i=0;i<16;i++)g.advance();
 const end=e.frozenUntil;
 assert.equal(end-g.frame,135);
 assert.equal(e.hp,22);
 const seen={frozen:new Set(),thaw:new Set()};
 for(let i=0;g.frame<end&&i<160;i++){
  const {key,dir,i:index}=pose(g,e);
  assert.equal(key,end-g.frame>18?'frozen':'thaw');
  assert.equal(dir,e.face);
  assert.equal(MINE_ART['cave-spider-'+key].src,'assets/cave-spider/'+moves[key].file);
  assert.equal(moves[key].frames,12);
  assert.equal(Boolean(moves[key].loop),key==='frozen');
  seen[key].add(index);
  g.advance();
 }
 for(const frames of Object.values(seen))assert.deepEqual([...frames],Array.from({length:12},(_,i)=>i));
 assert.equal(g.frame,end);
 assert.equal(e.hp,22);
 assert.equal(pose(g,e).key,'idle');
});
test('Ice takes priority over flinching in either direction and yields to defeat',()=>{
 const g=make('ice'),e=place(g,490,636);
 g.applyIceFreeze(e,90,{});
 e.hurtAt=g.frame;
 for(const face of [-1,1]){
  e.face=face;
  const q=context.api.weaverFrame(g,e);
  assert.equal(q.key,'frozen');
  assert.equal(q.dir,face);
 }
 e.hp=0;
 assert.equal(context.api.weaverFrame(g,e).key,'defeat');
});

test('Ōka Geri flips the spider, plays a grounded loop and rolls upright before control returns',()=>{
 const {MINE_ART,weaverFrame:pose}=context.api;
 const {moves}=JSON.parse(fs.readFileSync(path.join(dist,'assets/cave-spider/manifest.json'),'utf8'));
 const g=make(),e=place(g,490,660),before=e.hp;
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
  assert.equal(MINE_ART['cave-spider-'+q.key].src,'assets/cave-spider/'+moves[q.key].file);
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
 const g=make(),e=place(g,490,660),pose=context.api.weaverFrame;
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
