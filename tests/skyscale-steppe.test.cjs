const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,SKYSCALE_AREAS,SKYSCALE_ROUTE,DuskriseCliffs,ruinsWorld,OTATSU,steppeSky,art};',context);
const {Glade,SKYSCALE_AREAS:areas,SKYSCALE_ROUTE:route,DuskriseCliffs,ruinsWorld:X,OTATSU}=context.api;
const step=(g,n)=>{for(let i=0;i<n;i++)g.tick()};
function room(index=0,gem='normal'){
 const g=new Glade({start:'skyscale',skyscaleArea:index,gem,gemTime:'unlimited'});
 return {g,r:g.ruins,p:g.p};
}
test('The Summit opens Skyscale and all fourteen checkpoints are selectable',()=>{
 const cliffs=new DuskriseCliffs(null,6);
 cliffs.cleared=true;cliffs.tick(1/60,{});assert.equal(cliffs.nextLevel,'skyscale');
 assert.deepEqual(Array.from(areas.slice(0,7),a=>a.name),['Windswept Steppe','Cloudshadow Flats','Steaming Fields','Bone Hollow','Nesting Crags','Ashrise Ridge','The Roost']);
 assert.deepEqual(Array.from(route,i=>areas[i].name),[
  'Windswept Steppe','Sunwind Terraces','Cloudshadow Flats','Saltglass Basin',
  'Steaming Fields','Starwell Pools','Bone Hollow','Echo Vault','Nesting Crags',
  'Cloudbreak Falls','Ashrise Ridge','Obsidian Needles','Ember Viaduct','The Roost'
 ]);
 assert.equal(areas.length,14);assert.equal(new Set(route).size,14);
 assert.equal(areas.reduce((total,a)=>total+a.width,0),30752);
 assert.equal(areas.reduce((total,a)=>total+a.width-71-55,0),2*(15376-7*(71+55)));
 for(let i=0;i<areas.length;i++){
  const {g,r}=room(i);
  const expected=[0,1,2,3,4].includes(i)?1:i===5?2:0;
  assert.equal(r.area,i);assert.equal(g.enemies().length,expected);
  assert.ok(r.areaInfo.spawns.every(v=>v.active===(v.kind==='steppe-runner'||v.kind==='stone-drake'||v.kind==='gilded-wyvern'||v.kind==='emreldon')));
  assert.equal(r.areaInfo.screen,route.indexOf(i)+1);
  assert.equal(r.areaInfo.width,[1792,1792,1792,1792,2832,1792,3584,2064,2176,2192,2048,2384,2320,2192][i]);
  assert.ok(fs.statSync(path.join(dist,'assets/skyscale/'+(i+1)+'.webp')).size>100000);
  Object.assign(g.eliminator,{unlocked:true,completed:1,due:0,respawnAt:-2000});
  step(g,60);assert.equal(g.enemies().length,expected);g.reset();assert.equal(g.ruins.area,i);
 }
});
function crossGaps(g,dir){
 const {ruins:r,p}=g,x=p.x-1120;
 g.input.x=dir;g.input.run=true;
 const gap=dir>0?r.areaInfo.gaps.find(([l])=>x<l):r.areaInfo.gaps.findLast(([,h])=>x>h);
 if(!gap)return;
 const distance=dir>0?gap[0]-x:x-gap[1];
 // At the Falls a strong tailwind carries Reina onto the upper mossy shelf.
 const takeoff=r.areaInfo.scene==='falls'&&dir>0&&p.y===145?143:32;
 if(!p.leap&&p.y===p.floorY&&distance<=takeoff)g.command('jump');
}
function crossStep(g,dir){
 crossGaps(g,dir);
 const p=g.p;
 if(p.leap?.launched&&!p.double&&g.frame-p.leap.takeoff===25){
  const x=p.x-1120;
  if(g.ruins.areaInfo.gaps.some(([l,h])=>h-l>110&&x>=l-130&&x<=h+130))g.command('jump');
 }
 g.tick();
}
test('After clearing each encounter, walk from the first sunset to the Volcano with ordinary movement and jumps',()=>{
 const {g,p}=room();const seen=new Set();
 for(let i=0;i<13500&&g.ruins.skyscale;i++){
  const r=g.ruins;seen.add(r.area);for(const e of g.enemies())e.hp=0;
  g.input.x=1;g.input.y=r.hang?-1:0;g.input.run=false;
  if(r.areaInfo.gaps.length){crossStep(g,1);assert.ok(!r.respawn,r.areaInfo.name);continue}
  if(r.area===4&&p.y===p.floorY&&!p.leap){
   const dx=r.areaInfo.shelves.find(s=>s.kind==='pillar'&&s.left>p.x-1120)?.left-(p.x-1120);
   if(dx<39)g.command('jump');
  }
  g.tick();
 }
 assert.deepEqual([...seen],Array.from(route));assert.ok(g.ruins.volcano);assert.equal(g.ruins.area,0);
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
 // Isolate the lift and landing from a random Body Clip during the jump.
 g.frame=r.jets[0].at+59;r.wyvern.next=g.frame+52;
 g.tick();assert.ok(p.vy>0);assert.equal(p.hp,100);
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
test('Fourteen distinct panoramas pan continuously with uniform scale at both ends and mid-route',()=>{
 const {art,steppeSky}=context.api,hashes=new Set();
 art.skyscale={};
 for(const [i,a] of areas.entries()){
  const bytes=fs.readFileSync(path.join(dist,'assets/skyscale/'+(i+1)+'.webp'));
  hashes.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
  assert.equal(bytes.toString('ascii',12,16),'VP8 ');
  const image={width:bytes.readUInt16LE(26)&16383,height:bytes.readUInt16LE(28)&16383};
  art.skyscale[i]={image};
  const {g,r}=room(i),end=a.width-1120;
  let previous=1;
  for(const camera of [0,end*.25,end/2,end*.75,end]){
   r.camera=camera;
   const draws=[],noop=()=>{};
   const c=new Proxy({drawImage:(im,...rect)=>draws.push(rect),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
   steppeSky(c,g);
   const [x,y,w,h]=draws[0];
   assert.ok(x<previous&&x<=0&&x+w>=1120&&y<=0);
   assert.equal(draws.filter(d=>d.length===4).length,1);
   assert.ok(Math.abs(w*image.height-h*image.width)<1e-6);
   if(a.scene)assert.ok(y+h>=630);
   for(const [,,sw,sh,,,dw,dh] of draws.slice(1))assert.ok(Math.abs(sw*dh-sh*dw)<1e-6);
   previous=x;
  }
 }
 assert.equal(hashes.size,14);
});
test('The far end of every extended area is accessible and resetting restores its entrance camera',()=>{
 for(const [i,a] of areas.entries()){
  const {g,r,p}=room(i);
  if(i<7)assert.equal(a.width,(i===6?2240:1120)*1.6+(i===4?1040:0));
  assert.equal(r.solids(g).filter(s=>s.kind==='plateau').at(-1).right,a.width);
  for(const e of g.enemies())e.hp=0;
  p.x=X(a.width-95);p.y=p.floorY=i===4?204:r.ground(a.width-95);
  // Allow the final Emreldon landing and fade after the Ashrise pack and Drake.
  r.gustAt=Infinity;for(let f=0;f<360;f++){for(const e of g.enemies())e.hp=0;g.tick()}assert.ok(Math.abs(r.camera-(a.width-1120))<1);
  assert.equal(g.enemies().length,0);assert.equal(g.ruins,r);
  g.reset();assert.equal(g.ruins.camera,0);assert.equal(g.ruins.area,i);
 }
});
test('Checkpoint links keep their old destinations and the menu follows walking order',()=>{
 const args=html.split("if(levelLink==='skyscale'){")[1].split('\n}')[0];
 for(const id of [...route,-1,14]){
  const prefs={};
  vm.runInNewContext(args,{location:{search:'?level=skyscale&checkpoint='+(id+1)},prefs,SKYSCALE_AREAS:areas,URLSearchParams});
  assert.equal(prefs.skyscaleArea,areas[id]?id:0);
 }
 const options=[],menu=html.slice(html.indexOf('if(skyscaleCheckpoint?.append)'),html.indexOf('if(volcanoCheckpoint?.append)'));
 vm.runInNewContext(menu,{skyscaleCheckpoint:{append:o=>options.push(o)},document:{createElement:()=>({})},SKYSCALE_AREAS:areas,SKYSCALE_ROUTE:route});
 assert.deepEqual(options.map(o=>+o.value),Array.from(route));
 assert.deepEqual(options.map(o=>o.textContent),Array.from(route,(id,i)=>(i+1)+' · '+areas[id].name));
});
test('Fractured basalt and viaduct ledges drop after 45 ticks and reset on reentry',()=>{
 for(const id of [10,13]){
  const {r,g,p}=room(id),ledge=r.areaInfo.shelves.find(s=>s.kind==='fragile');
  p.x=X((ledge.left+ledge.right)/2);p.y=p.floorY=ledge.top;
  r.interactions(g);step(g,44);assert.ok(r.solids(g).includes(ledge));
  g.tick();assert.ok(!r.solids(g).includes(ledge));step(g,60);assert.equal(p.y,0);
  r.enter(g,id);assert.ok(r.solids(g).includes(ledge));
 }
});
test('New upper paths have supported herbs and three independent Starwell lifts',()=>{
 for(let i=7;i<areas.length;i++){
  const {r,g}=room(i);
  assert.equal(g.enemies().length,0);
  assert.ok(r.pickups.length);
  for(const q of r.pickups)assert.ok(r.areaInfo.shelves.some(s=>s.top===q.y&&s.left<=q.x&&q.x<=s.right));
  for(const s of r.areaInfo.shelves)assert.ok(s.left>0&&s.right<r.areaInfo.width&&s.top>r.ground((s.left+s.right)/2));
 }
 for(let i=0;i<3;i++){
  const {g,r,p}=room(9),jet=r.jets[i];
  p.x=X(jet.x);r.gustAt=Infinity;g.frame=jet.at+59;
  step(g,51);assert.equal(p.y,r.areaInfo.shelves[i].top);assert.equal(p.hp,100);
 }
});
test('Only the four new chasm sections have floor gaps, all eight can be crossed in both directions',()=>{
 assert.deepEqual(Array.from(route).filter(i=>areas[i].gaps.length),[10,11,12,13]);
 const widths=new Set();
 for(const id of [10,11,12,13]){
  const a=areas[id];assert.equal(a.gaps.length,2);
  for(const [left,right] of a.gaps){
   widths.add(right-left);
   assert.ok(!a.stone.some(s=>s.kind==='plateau'&&s.right>left&&s.left<right));
   assert.ok(!a.vents?.some(x=>x>=left&&x<=right));
  }
  for(const dir of [1,-1]){
   const {g,r,p}=room(id);
   if(dir<0){p.x=X(a.width-90);p.face=-1}
   const finish=()=>dir>0?p.x>=X(a.width-75):p.x<=X(115);
   for(let f=0;f<650&&!finish();f++){
    crossStep(g,dir);assert.ok(!r.respawn,a.name+' '+dir);
   }
   assert.ok(finish(),a.name+' '+dir);
  }
 }
 assert.equal(widths.size,8);
});
function walkOff(id,index,dir=1,hp=73){
 const state=room(id),{r,g,p}=state;
 const [l,h]=r.areaInfo.gaps[index],start=dir===1?l-80:h+80;
 r.gustAt=Infinity;
 p.hp=hp;p.x=X(start);p.y=p.floorY=r.ground(start);g.input.x=dir;
 for(let i=0;i<120&&!r.respawn;i++)g.tick();
 assert.equal(r.respawn?.kind,'pit',r.areaInfo.name);
 g.input.x=0;
 return state;
}
function landAgain(g,r){
 for(let i=0;i<60&&r.respawn;i++)g.tick();
 assert.equal(r.respawn,null);assert.equal(g.p.y,g.p.floorY);
}
test('Falling left or right costs exactly 10% of max HP once and returns to the correct bank',()=>{
 for(const id of [10,11,12,13])for(const j of [0,1])for(const dir of [1,-1]){
  const {r,g,p}=walkOff(id,j,dir),[l,h]=r.areaInfo.gaps[j];
  assert.equal(p.hp,63,r.areaInfo.name);
  landAgain(g,r);
  assert.equal(p.hp,63);assert.equal(r.area,id);
  const x=p.x-1120;
  assert.equal(x,dir===1?l-64:h+64);
  assert.equal(p.y,r.ground(x));assert.ok(!r.gapAt(x));
  assert.equal(r.protected-g.frame,120);
 }
});
test('After a fall preserve the last permanent shelf and existing crumbled platforms',()=>{
 const {r,g,p}=room(10),s=r.areaInfo.shelves[3],weak=r.areaInfo.shelves[4];
 p.x=X(s.right-4);p.y=p.floorY=s.top;g.tick();
 p.x=X(1380);p.y=p.floorY=weak.top;
 step(g,48);assert.ok(!r.solids(g).includes(weak));
 for(let i=0;i<90&&!r.respawn;i++)g.tick();
 assert.equal(r.respawn?.kind,'pit');landAgain(g,r);
 assert.equal(p.x,X(s.right-64));assert.equal(p.y,s.top);assert.equal(p.hp,90);
 assert.ok(!r.solids(g).includes(weak));
});
test('Protection blocks hits, fire and heat for exactly 120 ticks starting on landing',()=>{
 const {r,g,p}=walkOff(13,0);landAgain(g,r);
 const start=g.frame;
 for(let i=0;i<120;i++){
  assert.equal(g.applyDamage(i%2?p:'hero',5,0,1,'hit',0,'normal'),false);
  r.damage(g,.02);assert.equal(p.hp,63);
  g.tick();
 }
 assert.equal(g.frame,start+120);assert.equal(r.protected,g.frame);
 const vent=r.areaInfo.vents[0];p.x=X(vent);r.started=g.frame-30;r.heat(g);
 assert.equal(p.hp,55);
});
test('A lethal pit fall follows the normal death checkpoint path',()=>{
 const {r,g,p}=walkOff(10,0,1,10);
 assert.equal(p.hp,0);assert.ok(r.respawn.death);landAgain(g,r);
 assert.equal(p.x,r.entry.x);assert.equal(p.hp,p.max);assert.equal(r.area,10);
});
test('A second fall inside the protection window returns Reina without stacking damage',()=>{
 const {g,r,p}=walkOff(10,0);
 landAgain(g,r);
 const end=r.pitShieldUntil;
 g.input.x=1;
 while(!r.respawn&&g.frame<end)g.tick();
 assert.ok(g.frame<end);assert.equal(r.respawn.kind,'pit');
 g.input.x=0;landAgain(g,r);assert.equal(p.hp,63);assert.equal(r.pitShieldUntil-g.frame,120);
});
test('Protection covers ongoing bleeding and active vents without permanently disabling them',()=>{
 const {g,r,p}=walkOff(13,0);
 landAgain(g,r);
 const vent=r.areaInfo.vents[0];p.x=X(vent);
 r.started=g.frame-30;
 p.marshBleed={next:g.frame+1,until:g.frame+240,level:'heavy'};
 g.tick();assert.equal(p.hp,63);assert.equal(r.vents.has('0/0/'+p.kind),false);
 step(g,118);assert.equal(p.hp,63);
 r.started=g.frame-29;g.tick();assert.equal(p.hp,55);
});
