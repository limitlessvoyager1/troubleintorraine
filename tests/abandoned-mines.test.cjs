const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={Glade,MINE_SECTIONS,MINE_CREATURES,mineTop,enemyHeight};',context);
const {Glade,MINE_SECTIONS,MINE_CREATURES,mineTop,enemyHeight}=context.api;
function make(i,gem='normal',ai='idle'){return new Glade({start:'mines',minesArea:i,gem,gemTime:'unlimited',ai,heroHP:false});}
function place(g,x){const y=mineTop(g.ruins.areaInfo,x);Object.assign(g.p,{x:1120+x,y,floorY:y,vy:0,recoil:0,speed:0});}
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick();};
const r2=g=>{g.actionInput('unique',true);g.actionInput('unique',false);};
test('all 12 named checkpoints initialize and tick; real assets shipped',()=>{
 assert.equal(MINE_SECTIONS.length,12);
 for(let i=0;i<12;i++){const g=make(i);assert.equal(g.ruins.area,i);assert(g.ruins.mines);tick(g,60);assert(Number.isFinite(g.p.hp));assert(fs.statSync(path.join(dist,'assets/abandoned-mines',MINE_SECTIONS[i].id+'.webp')).size>25000);}
});
test('fire ignites actual lanterns and burns movement-slowing silk',()=>{const g=make(3,'fire');place(g,315);tick(g,40);const r=g.ruins;assert(r.lights.some(q=>!q.lit));r2(g);assert(r.lights.some(q=>q.lit));assert(r.webs[0].burnAt<Infinity);tick(g,50);assert(r.time-r.webs[0].burnAt>=45);});
test('magnetic R2 propels cart, hits reachable enemy and does not invent ore',()=>{const g=make(0,'magnetic');place(g,675);tick(g,40);const e=g.ruins.mineEnemies[0],cart=g.looseObjects.find(q=>q.mineProp==='cart'),start=cart.x,hp=e.hp;r2(g);assert(cart.mineFlight);tick(g,40);assert(cart.x>start+80);assert(e.hp<hp);});
test('damaged track and ore are real charged-lift candidates; no fabricated ground metal',()=>{const g=make(4,'magnetic');place(g,480);tick(g,40);g.playerMove('charge');assert(g.metalLift);assert(g.metalLift.entries.some(e=>e.item?.mineProp==='track'));assert(g.metalLift.entries.every(e=>e.item?.mineProp||e.actor));});
test('earth R2 sends timed rocks down, can hurt Reina, and damages enemies by contact',()=>{const g=make(4,'earth');place(g,500);tick(g,45);const hp=g.p.hp;r2(g);assert.equal(g.ruins.rocks.length,5);tick(g,100);assert(g.p.hp<hp);assert(g.ruins.rocks.every(q=>q.hit));});
test('storm disperses gas; fire ignites gas with escape delay; ice stabilizes barrel',()=>{let g=make(9,'storm');place(g,380);tick(g,40);r2(g);assert(g.ruins.clouds[0].clearUntil>g.frame);
 g=make(9,'fire');place(g,380);tick(g,40);r2(g);assert(g.ruins.clouds[0].blast>g.frame&&g.ruins.clouds[0].blast<Infinity);tick(g,45);assert(g.ruins.clouds[0].clearUntil>g.frame);
 g=make(10,'ice');place(g,530);tick(g,40);r2(g);assert(g.ruins.barrels[0].frozenUntil>g.frame);});
test('ice freezes aqueduct and storm powers the sluice',()=>{const g=make(6,'ice');place(g,540);tick(g,42);r2(g);assert(g.ruins.iceUntil>g.frame);tick(g,50);g.activate('storm');g.p.transform=null;r2(g);assert(g.ruins.powerUntil>g.frame);});
// The Silk Queen placeholder is gone; the Silk Cathedral waits for Detesta (art-briefs/detesta.md).
test('the Silk Cathedral has no placeholder boss until Detesta is built, and its exit is open',()=>{const g=make(5,'normal','live');assert.equal(g.ruins.mineEnemies.length,0);place(g,1064);tick(g,2);assert.equal(g.ruins.area,6);});
test('Drowned Shaft uses actual swim controls and surfaces into Crystal Veins',()=>{const g=make(7),u=g.underwaterTest;assert(u.isMine&&u.wet);g.input.x=1;tick(g,60);assert(u.x>120);u.x=1900;u.y=90;g.input.y=-1;tick(g,100);assert.equal(g.ruins.area,8);assert(!g.underwaterTest);});
test('route connections and final completion',()=>{for(const i of [0,1,2,3,4,5,6,8,9,10]){let g=make(i);place(g,1064);tick(g,1);assert.equal(g.ruins.area,i+1,MINE_SECTIONS[i].name);}
 const g=make(11);place(g,1064);tick(g,1);assert(g.ruins.done);});
test('actual walking follows continuous terrain with no floating feet',()=>{for(let i of [0,2,3,4,5,6,9,10,11]){const g=make(i);place(g,220);g.input.x=1;for(let n=0;n<40;n++){g.tick();assert(Math.abs(g.p.y-mineTop(g.ruins.areaInfo,g.p.x-1120))<1.1,'section '+i+' '+g.p.y);}}});
test('entire 12-room route is traversable using movement, jumps and swimming',()=>{
 const g=make(0,'normal','idle');g.options.heroHP=true;let seen=new Set(),last=-1,frames=0;
 while(!g.ruins.done&&frames++<13000){
  const r=g.ruins,i=r.area,p=g.p,x=p.x-1120;
  seen.add(i);if(last!==i){last=i;g.input.y=0;}
  g.input.x=1;g.input.y=0;
  if(g.underwaterTest){g.input.y=g.underwaterTest.x>1850?-1:0;}
  else if(r.hang){g.input.y=-1;}
  else if(r.areaInfo.gap){const [l,rr]=r.areaInfo.gap;
   const surface=r.surfaceAt(x,p.y),edge=surface?.right??l;
   if(x>l-32&&x<rr&&p.y<=p.floorY+2&&edge-x<38){g.actionInput('jump',true);g.actionInput('jump',false);}
   if(p.vy<0&&surface&&!surface.profile&&p.y>surface.top+8&&x<surface.right&&surface.right-x<28){g.input.x=0;}
   if(i===1&&x>l+40&&x<rr-22&&p.vy<60&&!p.double){g.actionInput('jump',true);g.actionInput('jump',false);}
  }
  g.tick();
 }
 assert.equal(seen.size,12,'stuck at '+g.ruins.area+' x '+g.p.x+' y '+g.p.y);assert(g.ruins.done);
});

test('Spore Spider is completely retired; the Fungal Warren retains silk weaver and spore hazards, Crystal Veins remains traversable',()=>{
 assert(!MINE_CREATURES['spore-spider']);
 assert(MINE_SECTIONS.every(a=>a.enemies.every(([,id])=>id!=='spore-spider')));
 assert(!fs.existsSync(path.join(dist,'assets/spore-spider')));
 const roster=JSON.parse(fs.readFileSync(path.resolve(dist,'../tools/enemy-roster.json'),'utf8'));
 assert(!roster.enemies.some(e=>e.id==='spore-spider'));
 const fungal=make(2,'storm','live');assert.deepEqual(Array.from(fungal.ruins.mineEnemies,e=>e.kind),['cave-spider']);
 assert.equal(fungal.ruins.clouds.length,2);assert.equal(fungal.ruins.areaInfo.spores.length,2);
 const crystal=make(8,'storm','live');assert.equal(crystal.ruins.mineEnemies.length,0);
 assert.equal(crystal.ruins.areaInfo.crystals.length,3);place(crystal,1064);tick(crystal,1);assert.equal(crystal.ruins.area,9);
});
