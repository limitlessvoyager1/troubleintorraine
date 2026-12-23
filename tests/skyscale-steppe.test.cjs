const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,SKYSCALE_AREAS,DuskriseCliffs,ruinsWorld,OTATSU,steppeSky,art};',context);
const {Glade,SKYSCALE_AREAS:areas,DuskriseCliffs,ruinsWorld:X,OTATSU}=context.api;
const step=(g,n)=>{for(let i=0;i<n;i++)g.tick()};
function room(index=0,gem='normal'){
 const g=new Glade({start:'skyscale',skyscaleArea:index,gem,gemTime:'unlimited'});
 return {g,r:g.ruins,p:g.p};
}
test('The Summit opens Skyscale and all seven checkpoints are selectable',()=>{
 const cliffs=new DuskriseCliffs(null,6);
 cliffs.cleared=true;cliffs.tick(1/60,{});assert.equal(cliffs.nextLevel,'skyscale');
 assert.deepEqual(Array.from(areas,a=>a.name),['Windswept Steppe','Cloudshadow Flats','Steaming Fields','Bone Hollow','Nesting Crags','Ashrise Ridge','The Roost']);
 for(let i=0;i<7;i++){
  const {g,r}=room(i);
  const expected=i===0||i===4?1:i===5?2:0;
  assert.equal(r.area,i);assert.equal(g.enemies().length,expected);
  assert.ok(r.areaInfo.spawns.every(v=>v.active===(v.kind==='steppe-runner'||v.kind==='stone-drake')));
  assert.equal(r.areaInfo.width,i===6?3584:i===4?2832:1792);
  assert.ok(fs.statSync(path.join(dist,'assets/skyscale/'+(i+1)+'.webp')).size>100000);
  Object.assign(g.eliminator,{unlocked:true,completed:1,due:0,respawnAt:-2000});
  step(g,60);assert.equal(g.enemies().length,expected);g.reset();assert.equal(g.ruins.area,i);
 }
});
test('After clearing each encounter, walk from the first sunset to the Volcano with ordinary movement and jumps',()=>{
 const {g,p}=room();const seen=new Set();
 for(let i=0;i<6500&&g.ruins.skyscale;i++){
  const r=g.ruins;seen.add(r.area);for(const e of g.enemies())e.hp=0;
  g.input.x=1;g.input.y=r.hang?-1:0;
  if(r.area===4&&p.y===p.floorY&&!p.leap){
   const dx=r.areaInfo.shelves.find(s=>s.kind==='pillar'&&s.left>p.x-1120)?.left-(p.x-1120);
   if(dx<39)g.command('jump');
  }
  g.tick();
 }
 assert.equal(seen.size,7);assert.ok(g.ruins.volcano);assert.equal(g.ruins.area,0);
});
test('Extended Roost has only a flat floor, three resettable outcrops and a tracking camera',()=>{
 const {g,r,p}=room(6);
 assert.equal(r.solids(g).length,1);assert.equal(r.solids(g)[0].right,3584);
 assert.equal(r.rocks.length,3);r.impact(g,470,30,'normal',50);assert.equal(r.rocks[0].broken,0);
 p.x=X(3300);step(g,125);assert.ok(r.camera>2350&&r.camera<=2464);
 r.activeFight=true;p.x=X(3560);g.tick();assert.equal(g.ruins,r);
 g.reset();assert.ok(g.ruins.rocks.every(q=>q.broken===null));
 assert.equal(g.ruins.area,6);assert.equal(g.ruins.camera,0);
});
test('Wind telegraph, speed, airborne drift, armor immunity and one Storm release per gust',()=>{
 const {g,r,p}=room(1,'storm');
 assert.equal(r.galeTurn(g),false);r.gustAt=g.frame;
 const x=p.x;r.gust(g);assert.equal(p.x-x,1.5);p.y=28;r.gust(g);assert.equal(p.x-x,3.75);
 p.y=0;p.face=-1;assert.ok(r.galeTurn(g));assert.equal(p.stormEnergy,100-OTATSU.cost);
 assert.equal(r.galeTurn(g),false);step(g,OTATSU.release);assert.equal(r.gale.dir,-1);
 step(g,35);assert.equal(r.gale,null);assert.equal(r.galeTurn(g),false);
 g.activate('earth');const hold=p.x;r.gust(g);assert.equal(p.x,hold);
 g.frame=r.gustAt+90;r.gust(g);assert.ok(r.gustAt-g.frame>=270&&r.gustAt-g.frame<=450);
});
test('Wind wall contacts each test target once and disperses fire and steam',()=>{
 const {g,r}=room();const rock={x:X(224),hp:100,max:100,y:0},fly={...rock,flyer:true,y:115};
 g.enemies=()=>[rock,fly];r.ignite(210,0);r.steam=[{x:223,clear:0}];
 r.gale={x:178,y:0,travel:0,dir:1,hit:new Set()};
 for(let i=0;i<34;i++)r.pushGale(g);
 assert.equal(rock.hp,88);assert.equal(rock.x,X(444));assert.equal(fly.hp,88);assert.equal(fly.groundedUntil,120);
 assert.equal(r.fire[0].state,'dry');assert.equal(r.steam[0].clear,240);
});
test('Grass spreads downwind, burns for 300 ticks, respects fire immunity and ice',()=>{
 const {g,r,p}=room();r.pack=null;p.x=X(210);p.y=p.floorY=r.ground(210);
 r.impact(g,210,46,'fire',8);step(g,30);assert.equal(p.hp,98);assert.equal(r.fire[1].state,'burning');
 g.activate('fire');step(g,30);assert.equal(p.hp,98);
 r.impact(g,250,45,'ice',10);assert.equal(r.fire[1].state,'dry');g.frame=300;r.burn(g);assert.equal(r.fire[0].state,'ash');
 r.ignite(210,301);assert.equal(r.fire[0].state,'ash');
});
test('Eruptions lift riders to the ledge, scald beside it and run on separate clocks',()=>{
 const {g,r,p}=room(2);p.x=X(431);p.y=p.floorY=r.ground(431);
 g.frame=r.jets[0].at+59;g.tick();assert.ok(p.vy>0);assert.equal(p.hp,100);
 assert.notEqual(r.jets[0].at,r.jets[1].at);step(g,50);assert.equal(p.y,186);
 const other=room(2);other.p.x=X(470);other.g.frame=other.r.jets[0].at+61;
 other.r.geysers(other.g);assert.equal(other.p.hp,94);assert.ok(other.p.recoil>0);
});
test('Mud slows walking and ice gives exactly 300 frames of solid footing',()=>{
 const {g,r,p}=room(2);p.x=X(247);p.y=p.floorY=-12;g.input.x=1;g.tick();
 assert.ok(Math.abs(p.speed-205*.55)<.001);r.impact(g,250,10,'ice',40);
 g.tick();assert.equal(p.speed,205);g.frame=300;assert.ok(!r.inMud(g));g.frame++;assert.ok(r.inMud(g));
});
test('Ribs crumble after 45 ticks and reappear on reentry',()=>{
 const {r,g,p}=room(3),rib=r.areaInfo.shelves[1];
 p.x=X(410);p.y=p.floorY=rib.top;r.interactions(g);step(g,44);assert.ok(r.solids(g).includes(rib));g.tick();assert.ok(!r.solids(g).includes(rib));
 r.enter(g,3);assert.ok(r.solids(g).includes(rib));
});
test('Egg rewards and break event stay enemy-free in every form',()=>{
 for(const form of ['normal','earth','fire','storm','magnetic','ice']){
  const {g,r,p}=room(4,form);r.drake=null;p.x=X(form==='magnetic'?1150:1272);p.y=p.floorY=form==='magnetic'?0:62;g.command('attack');step(g,45);
  assert.ok(r.eggs[0].broken!==null,form);assert.equal(r.events.length,1);assert.equal(g.enemies().length,0);
 }
});
test('Heat vents warn for 30 frames and flare for 40 with half damage in Fire form',()=>{
 for(const form of ['normal','fire']){
  const {r,g,p}=room(5,form);p.x=X(683);p.y=p.floorY=86;
  const offset=214-73;
  g.frame=offset+29;r.heat(g);assert.equal(p.hp,100);g.frame++;r.heat(g);assert.equal(p.hp,form==='fire'?96:92);
  p.hp=100;g.frame=offset+70;r.vents.clear();r.heat(g);assert.equal(p.hp,100);
 }
});
test('Seven distinct panoramas pan continuously with uniform scale at both ends and mid-route',()=>{
 const {art,steppeSky}=context.api,hashes=new Set();
 art.skyscale={};
 for(const [i,a] of areas.entries()){
  const bytes=fs.readFileSync(path.join(dist,'assets/skyscale/'+(i+1)+'.webp'));
  hashes.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
  const image={width:i===6?2508:1254,height:627};
  art.skyscale[i]={image};
  const {g,r}=room(i),end=a.width-1120;
  let previous=1;
  for(const camera of [0,end/2,end]){
   r.camera=camera;
   const draws=[],noop=()=>{};
   const c=new Proxy({drawImage:(im,...rect)=>draws.push(rect),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
   steppeSky(c,g);
   const [x,y,w,h]=draws[0];
   assert.ok(x<previous&&x<=0&&x+w>=1120&&y<=0);
   assert.equal(draws.filter(d=>d.length===4).length,1);
   assert.equal(w*image.height,h*image.width);
   for(const [,,sw,sh,,,dw,dh] of draws.slice(1))assert.ok(Math.abs(sw*dh-sh*dw)<1e-6);
   previous=x;
  }
 }
 assert.equal(hashes.size,7);
});
test('The far end of every extended area is accessible and resetting restores its entrance camera',()=>{
 for(const [i,a] of areas.entries()){
  const {g,r,p}=room(i);
  assert.equal(a.width,(i===6?2240:1120)*1.6+(i===4?1040:0));
  assert.equal(r.solids(g)[0].right,a.width);
  for(const e of g.enemies())e.hp=0;
  p.x=X(a.width-95);p.y=p.floorY=i===4?204:r.ground(a.width-95);
  r.gustAt=Infinity;for(let f=0;f<300;f++){for(const e of g.enemies())e.hp=0;g.tick()}assert.ok(Math.abs(r.camera-(a.width-1120))<1);
  assert.equal(g.enemies().length,0);assert.equal(g.ruins,r);
  g.reset();assert.equal(g.ruins.camera,0);assert.equal(g.ruins.area,i);
 }
});
