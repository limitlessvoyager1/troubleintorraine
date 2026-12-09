const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const assetScripts=Array.from(html.matchAll(/<script src="(assets\/[^"]+)"><\/script>/g), match=>
 fs.readFileSync(path.join(__dirname,'../dist',match[1]),'utf8'));
const script=assetScripts.join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
const flameCanvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};
vm.runInNewContext(script.split("const $=q=>")[0]+
 '\nthis.gladeAPI={Glade,readPad,magneticSword,heroKey,heroPlacement,playerDefinition,paintElementHits,paintEnemy,paintIceShatter,formAura,art,ASSETS,FLOOR,iceRaySegment,effectPoint,magneticDisarmHand,trollKey,LAKE,lakeBeamSegment,lakeIceFront,canopyDisplacement,GLADE_SCENERY,ICE_WALL_BLOCKS,ICE_WALL_HEIGHT};',context);
const {Glade,readPad,magneticSword,heroKey,heroPlacement,playerDefinition,paintElementHits,paintEnemy,paintIceShatter,formAura,art,ASSETS,FLOOR,iceRaySegment,effectPoint,magneticDisarmHand,trollKey,LAKE,lakeBeamSegment,lakeIceFront,canopyDisplacement,GLADE_SCENERY,ICE_WALL_BLOCKS,ICE_WALL_HEIGHT}=context.gladeAPI;

function practice(gem,gap=116){
 const g=new Glade({gem,start:'arena',ai:'idle'});
 g.t.x=g.p.x+gap;
 g.d.hp=0;
 return g;
}
function hits(g){
 return g.timeline.filter(e=>e.who==='troll').slice().reverse();
}
function ticks(g,n){
 for(let i=0;i<n;i++)g.tick();
}
function tap(g,kind='attack'){
 g.actionInput(kind,true);g.actionInput(kind,false);
}
function seekComboHit(g,poses,forces){
 const m=g.p.move;
 const window=m.def.windows[0];
 ticks(g,window.first-(g.frame-m.start)-2);
 poses?.push(heroKey(g));
 ticks(g,2);
 poses?.push(heroKey(g));forces?.push(g.t.recoil*m.dir);
 ticks(g,m.def.length-window.first);
}
test('Regular and Ice combos require a tap for each distinct contact and pose',()=>{
 for(const [form,sequence] of [
  ['normal',['hana2','hana7','hana11','hana16','hana22']],
  ['ice',['hyoka1','hyoka13','hyoka6','hyoka9']]
 ]){
  for(const side of [-1,1]){
   const g=practice(form);g.p.x=1610;g.p.face=side;g.t.x=g.p.x+side*104;
   const frames=[],forces=[];
   for(const expected of sequence){
    tap(g);
    seekComboHit(g,frames,forces);
    assert.equal(frames.at(-1),expected);
   }
   assert.equal(hits(g).length,sequence.length);
   assert(forces.at(-1)>forces.at(-2)*3);
  }
 }
});
test('One Magnetic attack sends the sword to the closest enemy for three heavy slashes',()=>{
 const g=practice('magnetic',-280);g.p.face=1;g.d.hp=g.d.max;g.d.x=g.p.x+415;
 tap(g);
 assert.equal(g.p.face,-1);assert.equal(g.p.move.target,g.t);
 ticks(g,8);assert.equal(heroKey(g),'comboPoint');assert.equal(Boolean(magneticSword(g).outbound),false);
 ticks(g,6);assert.ok(magneticSword(g).outbound);assert.ok(magneticSword(g).x<g.p.x-56);
 ticks(g,20);assert.equal(hits(g).length,1);assert.equal(magneticSword(g).comboBlade,true);
 ticks(g,17);assert.equal(hits(g).length,2);assert.equal(magneticSword(g).comboBlade,true);
 ticks(g,25);assert.equal(hits(g).length,3);assert.equal(magneticSword(g).comboBlade,true);assert.ok(g.t.elements.magnetic.end>g.frame);
 assert.equal(hits(g).at(-1).knocked,true);
 assert.equal(g.timeline.some(h=>h.who==='dwarf'),false);
 ticks(g,34);assert.equal(Boolean(magneticSword(g).outbound),false);
 const interrupted=practice('magnetic',250);tap(interrupted);ticks(interrupted,30);
 interrupted.applyDamage('hero',6,100,-1,'Enemy hit');ticks(interrupted,90);
 assert.equal(hits(interrupted).length,1);assert.equal(Boolean(magneticSword(interrupted).outbound),false);
});
test('Holding Attack does not strike until release and arrow charging still takes one second',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);
  g.actionInput('attack',true,'controller');ticks(g,59);
  assert.equal(g.p.move,null,form);assert.equal(hits(g).length,0,form);
  assert.equal(g.visualFrame-g.chargeGesture.start,59,form);
  ticks(g,1);g.actionInput('attack',false,'controller');
  assert.equal(g.p.move.id,'charge',form);assert.equal(g.p.move.form,form);
  ticks(g,105);assert(hits(g).every(e=>e.move===g.lastMove.p.def.name||form==='fire'&&e.move==='Hanabi Fragment'),form);
  const tapOnly=practice(form);tap(tapOnly);ticks(tapOnly,100);
  assert.equal(hits(tapOnly).length,form==='magnetic'?3:1,form);
  const ranged=practice(form);ranged.actionInput('power',true);ticks(ranged,59);ranged.actionInput('power',false);
  assert.equal(ranged.p.move,null,form);
  ranged.actionInput('power',true);ticks(ranged,60);ranged.actionInput('power',false);
  assert.equal(ranged.p.move.id,'power',form);
 }
});
test('Storm alone can dodge in midair while all forms retain their ground dodge',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);assert(g.playerMove('dodge'),form);
  ticks(g,50);g.p.y=72;g.p.vy=160;
  const x=g.p.x;
  assert.equal(g.playerMove('dodge'),form==='storm',form);
  assert.equal(g.p.x,x,form);
  if(form==='storm'){
   ticks(g,10);assert.equal(g.p.x,x);ticks(g,4);assert.equal(g.p.x-x,177);
   ticks(g,9);assert.equal(g.p.x-x,177);
  }
 }
});
test('Every form animates while walking or running with a held charge',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  for(const kind of ['normal','fire','ice'].includes(form)?['power']:['attack','power']){
   const g=practice(form,650);g.input.x=1;g.actionInput(kind,true);
   const walk=new Set(),run=new Set();
   for(let i=0;i<60;i++){
    if(i===28)g.input.run=true;
    ticks(g,1);
    (i<28?walk:run).add(heroKey(g));
   }
   assert(walk.size>=3&&[...walk].every(pose=>pose.startsWith('walk')),form);
   assert(run.size>=3&&[...run].every(pose=>pose.startsWith('run')),form);
   g.actionInput(kind,false);
   assert.equal(g.p.move.id,kind==='attack'?'charge':'power');
  }
 }
});
test('Storm sword contacts show both elements and Chain Lightning electrocutes on impact',()=>{
 const combo=practice('storm',91);tap(combo);ticks(combo,combo.p.move.def.windows[0].first);
 assert(combo.t.elements.storm.wind);
 assert(combo.effects.some(f=>f.kind==='stormSweep'));
 for(const resisted of [false,true]){
  const g=practice('storm',235);
  if(resisted)g.t.resistances=['storm'];
  assert(g.playerMove('flying'));
  const cue=g.p.move.def.windows[0].first;
  ticks(g,cue);assert(g.p.move.thrownBlade);assert.equal(hits(g).length,0);
  ticks(g,14);assert.equal(hits(g).length,1);assert.equal(hits(g)[0].move,'Chain Lightning');
  assert.equal(g.t.shockUntil>g.frame,!resisted);
  if(!resisted)assert(!g.trollMove('swing'));
  ticks(g,100);assert.equal(hits(g).length,1);assert.equal(g.p.move,null);
 }
});
test('Storm sword combo uses five taps and keeps both elements on its finisher',()=>{
 const g=practice('storm',92);
 const poses=new Set();
 for(let i=0;i<5;i++){
  tap(g);
  const move=g.p.move;assert.equal(move.comboIndex,i);assert.equal(move.comboCount,5);
  ticks(g,move.def.windows[0].first);poses.add(heroKey(g));
  assert.equal(hits(g).length,i+1);assert(g.t.elements.storm.wind);
  ticks(g,move.def.length-move.def.windows[0].first);
 }
 assert.equal(poses.size,5);
});
test('A rapid five-tap Storm combo buffers each strike and connects at even intervals',()=>{
 const g=practice('storm',92);
 for(let i=0;i<5;i++){tap(g);ticks(g,3);}
 ticks(g,92);
 const contacts=hits(g);
 assert.equal(contacts.length,5);
 for(let i=1;i<5;i++)assert.equal(contacts[i].frame-contacts[i-1].frame,14);
});
test('Power Surge holds the sword up through the strike and tracks its seven-second buff',()=>{
 const g=practice('storm',300);assert(g.playerMove('dragon'));
 const start=g.p.move.def.windows[0].first;assert.equal(start,48);
 ticks(g,8);assert.equal(heroKey(g),'dragon0');
 ticks(g,1);assert.equal(heroKey(g),'dragon1');
 ticks(g,8);assert.equal(heroKey(g),'dragon1');
 ticks(g,1);assert.equal(heroKey(g),'dragon2');assert.equal(g.p.surge,0);
 ticks(g,29);assert.equal(heroKey(g),'dragon2');assert.equal(g.p.surge,0);
 ticks(g,1);assert.equal(g.p.surgeStarted,g.frame);assert.equal(g.p.surge-g.frame,420);
 assert(g.effects.some(f=>f.kind==='surgeStrike'&&f.move===g.p.move));
 ticks(g,11);assert.equal(heroKey(g),'dragon2');
 ticks(g,1);assert.equal(heroKey(g),'dragon3');assert(g.p.surge>g.frame);
});
test('Vortex Slash stays fixed for three seconds and ticks repeatedly',()=>{
 const g=practice('storm',106);assert(g.playerMove('charge'));
 ticks(g,g.p.move.def.windows[1].first);
 const v=g.vortex,x=v.x,count=hits(g).length;
 assert.equal(v.until-g.frame,180);
 ticks(g,179);assert.equal(g.vortex.x,x);assert(hits(g).length>=count+8);
 ticks(g,1);assert.equal(g.vortex,null);
 assert(g.effects.some(f=>f.kind==='gust'));
});
test('Tornado Strike spins without flattening and hurls a troll and a loose object',()=>{
 for(const dir of [-1,1]){
  const g=practice('storm');g.input.x=dir;g.p.face=dir;g.p.x=dir>0?1450:2070;
  g.t.x=g.p.x+dir*328;const prop={x:g.p.x+dir*200,y:0,kind:'stone'};g.looseObjects=[prop];
  const x=g.p.x;
  g.command('special');
  const move=g.p.move;assert.equal(move.def.windows[0].first,36);
  const frames=[];
  for(let i=0;i<36;i++){frames.push(heroKey(g));if(i<35)g.tick();}
  assert.deepEqual(frames.slice(0,12),frames.slice(12,24));
  assert.deepEqual(frames.slice(0,12),frames.slice(24,36));
  assert.equal(g.p.x,x);assert.equal(g.projectiles.length,0);
  ticks(g,1);
  const [funnel]=g.projectiles;assert.equal(g.projectiles.length,1);assert.equal(funnel.height,166*1.74);assert.equal(funnel.widthScale,1.20);
  ticks(g,35);
  assert(prop.carry===funnel&&prop.y>0&&g.t.y>50&&g.t.tornadoCarry===funnel);
  ticks(g,90);
  assert.equal(g.t.y,0);assert.equal(g.t.tornadoCarry,null);assert.equal(prop.carry,null);assert.equal(prop.y,0);
  assert.deepEqual(Array.from(hits(g),h=>h.damage),[20.9,35.2]);
  assert.equal(g.projectiles.length,0);
 }
 const clear=new Glade({gem:'storm',gemTime:'unlimited',ai:'idle'});
 clear.p.x=365;clear.input.x=1;clear.command('special');ticks(clear,36);
 const [funnel]=clear.projectiles;
 assert.equal(funnel.end-funnel.x,1120);
 ticks(clear,112);assert.equal(funnel.x,funnel.end);
});
test('A solid Ice Wall dissipates Tornado Strike before it can touch anything behind it',()=>{
 for(const dir of [-1,1]){
  const g=practice('storm');g.input.x=dir;g.p.face=dir;g.p.x=dir>0?1450:2070;
  g.wall={x:g.p.x+dir*210,until:300,hp:3,dir:0};g.t.x=g.p.x+dir*310;
  const rock={x:g.t.x+dir*30,y:0,kind:'stone'};g.looseObjects=[rock];
  g.command('special');ticks(g,65);
  assert.equal(g.projectiles.length,0);assert.equal(g.wall.hp,3);
  assert(g.effects.some(f=>f.kind==='tornadoDissipate'));
  assert.equal(rock.y,0);assert.equal(g.t.tornadoCarry,undefined);assert.equal(hits(g).length,0);
 }
});
test('Chain Lightning arcs once to the other enemy for half damage and shocks both',()=>{
 for(const primary of ['troll','dwarf']){
  const g=practice('storm',200);g.d.hp=g.d.max;
  g.t.x=g.p.x+(primary==='troll'?200:385);g.d.x=g.p.x+(primary==='dwarf'?200:385);
  assert(g.playerMove('flying'));ticks(g,30);
  const hits=g.timeline.filter(h=>h.move==='Chain Lightning'||h.move==='Chain Lightning Arc').reverse();
  assert.equal(hits.length,2);
  assert.equal(hits[0].who,primary);assert.notEqual(hits[1].who,primary);
  assert.equal(hits[1].damage,hits[0].damage/2);
  assert(g.d.shockUntil>g.frame&&g.t.shockUntil>g.frame);
  assert(g.effects.some(f=>f.kind==='stormChain'));
 }
 const far=practice('storm',185);far.d.hp=far.d.max;far.d.x=far.p.x+640;
 assert(far.playerMove('flying'));ticks(far,35);assert.equal(far.d.hp,far.d.max);
});
test('The dwarf throws and replaces his axe, hits three times in a combo, and tracks a leap before chopping',()=>{
 const make=gap=>{
  const g=practice('normal',400);g.t.hp=0;g.d.hp=g.d.max;g.d.x=g.p.x+gap;g.options.heroHP=true;
  return g;
 };
 const thrower=make(245);assert(thrower.dwarfMove('throw'));ticks(thrower,19);
 assert.equal(thrower.d.hasAxe,false);assert(thrower.projectiles.some(q=>q.style==='dwarfAxe'));
 ticks(thrower,47);assert.equal(thrower.d.hasAxe,true);assert(thrower.timeline.some(h=>h.move==='Axe Throw'&&h.who==='hero'));
 assert(thrower.dwarfMove('throw'));ticks(thrower,19);assert(thrower.projectiles.some(q=>q.style==='dwarfAxe'));
 const swords=make(70);assert(swords.dwarfMove('combo'));ticks(swords,66);
 assert.equal(swords.timeline.filter(h=>h.move==='Triple Axe Slash'&&h.who==='hero').length,3);
 const leaper=make(207);assert(leaper.dwarfMove('chop'));ticks(leaper,27);assert(leaper.d.y>=95);
 ticks(leaper,16);assert.equal(leaper.d.y,0);assert(leaper.timeline.some(h=>h.move==='Leaping Axe Chop'&&h.knocked));
});
test('Ice freezes for three simulation seconds, or applies the separate slow status',()=>{
 const g=practice('ice');const target=g.t;
 try{
  context.Math.random=()=>.01;
  assert(g.applyDamage('troll',12,80,1,'Power Ice Arrows',0,'ice'));
  assert.equal(target.frozenUntil-g.frame,180);
  const x=target.x,y=target.y;
  ticks(g,179);assert.equal(target.x,x);assert.equal(target.y,y);assert(!g.trollMove('swing'));
  ticks(g,1);assert(!g.trollMove('swing'));
  assert.equal(g.effects.filter(f=>f.kind==='iceShatter').length,1);
  assert.equal(trollKey(g),'stagger');
  ticks(g,7);assert.equal(trollKey(g),'idle');assert(!g.trollMove('swing'));
  ticks(g,5);assert(g.trollMove('swing'));
  assert.equal(g.effects.filter(f=>f.kind==='iceShatter').length,1);
  context.Math.random=()=>.42;
  assert(g.applyDamage('troll',7,60,1,'Freezing Ray',0,'ice'));
  assert.equal(target.frozenUntil,0);assert.equal(target.slow-g.frame,112);
  ticks(g,112);assert(target.slow<=g.frame);
  const resistant=practice('ice');resistant.t.resistances=['ice'];context.Math.random=()=>0;
  resistant.applyDamage('troll',12,80,1,'Power Ice Arrows',0,'ice');
  assert.equal(resistant.t.frozenUntil,0);assert.equal(resistant.t.slow,0);
 }finally{delete context.Math.random;}
});
test('A follow-up strike shatters the frozen shell once and gives the troll thaw recovery',()=>{
 const g=practice('ice'),source={};
 try{
  context.Math.random=()=>0;
  g.applyDamage('troll',7,0,1,'Freezing Ray',0,'ice',0,source);
  g.applyDamage('troll',7,0,1,'Freezing Ray',0,'ice',1,source);
  assert.equal(g.t.frozenUntil-g.frame,180);
  g.applyDamage('troll',12,0,1,'Power Ice Arrows',0,'ice',0,{});
  assert.equal(g.t.frozenUntil,0);
  assert.equal(g.t.thawUntil-g.frame,12);
  assert.equal(g.effects.filter(f=>f.kind==='iceShatter').length,1);
  assert(!g.trollMove('swing'));
  ticks(g,7);assert.equal(trollKey(g),'idle');
  ticks(g,12);assert(g.trollMove('swing'));
 }finally{delete context.Math.random;}
});
test('Freezing Ray starts exactly at the drawn sword tip on both sides and only hits ahead',()=>{
 const meta=ASSETS.ice.hyper2;
 art.ice={hyper2:{...meta,image:{width:318,height:280}}};
 for(const dir of [-1,1]){
  const g=practice('ice',250*dir);g.p.x=1650;g.p.face=dir;g.t.x=g.p.x+250*dir;
  g.playerMove('hyper');ticks(g,g.p.move.def.windows[0].first);
  const placement=heroPlacement(g,1120),ray=iceRaySegment(g,1120,placement);
  const [x,y]=effectPoint(placement,312,65);
  assert.equal(ray.x,x);assert.equal(ray.y,y);assert.equal(hits(g).length,1);
  assert(!placement.key.armAngle);
  assert.equal(g.p.x,1650);
  ticks(g,12);assert(!heroPlacement(g,1120).key.armAngle);
  assert.equal(ray.end,dir>0?1120:0);
 }
 const miss=practice('ice',-250);miss.playerMove('hyper');ticks(miss,55);
 assert.equal(hits(miss).length,0);
});
test('Freezing Ray raises the sword through separate positions before firing',()=>{
 const g=practice('ice',250);
 assert(g.playerMove('hyper'));
 const start=g.p.move.def.windows[0].first;
 assert(start>=23);
 assert.equal(heroKey(g),'hyper2');
 ticks(g,6);const low=heroPlacement(g,0);
 ticks(g,8);const raised=heroPlacement(g,0);
 assert(low.key.armAngle>raised.key.armAngle&&raised.key.armAngle>0);
 assert.equal(iceRaySegment(g,0,raised),null);
 ticks(g,start-14);
 assert.equal(heroPlacement(g,0).key.armAngle,undefined);
 assert.ok(iceRaySegment(g,0,heroPlacement(g,0)));
});
test('Freezing Ray plants Reina throughout the cast, even with movement and residual recoil',()=>{
 for(const dir of [-1,1]){
  const g=practice('ice',250*dir);g.p.x=1650;g.p.face=dir;g.t.x=1650+250*dir;
  g.p.recoil=180;g.input.x=dir;g.input.run=true;
  const x=g.p.x;
  assert(g.playerMove('hyper'));
  const length=g.p.move.def.length;
  for(let i=0;i<length;i++){
   g.tick();assert.equal(g.p.x,x);assert.equal(g.p.y,0);
  }
  assert.equal(g.p.recoil,0);
  g.tick();assert((g.p.x-x)*dir>0);
 }
});
function chargeHyochu(g,hold){
 g.actionInput('attack',true);ticks(g,hold);g.actionInput('attack',false);
 return g.p.move;
}
test('Hyōketsu Zuki uses 20F/45F charge thresholds, a planted hold, then a 16F lunge to one target',()=>{
 for(const [held,id] of [[19,'combo'],[20,'charge'],[44,'charge'],[45,'charge']]){
  const g=practice('ice',140);g.input.x=1;g.input.run=true;
  const x=g.p.x;
  g.actionInput('attack',true);for(let f=0;f<held;f++)g.advance();
  assert.equal(g.p.x,x);assert.equal(g.p.y,0);
  assert.equal(heroKey(g),'hyochu0');
  assert.equal(g.effects.some(f=>f.kind==='hyochuReady'),held===45);
  g.input.x=0;g.input.run=false;g.actionInput('attack',false);
  assert.equal(g.p.move.id,id);
  if(id==='combo')continue;
  const m=g.p.move;assert.equal(m.def.name,'Hyōketsu Zuki');assert.equal(m.full,held===45);
  ticks(g,15);assert.equal(hits(g).length,0);assert.equal(heroKey(g),'hyochu1');
  g.d.hp=g.d.max;g.d.x=g.t.x+24;
  ticks(g,1);assert.equal(heroKey(g),'hyochu2');assert.equal(hits(g).length,1);consumeHitstop(g,8);
  assert.equal(g.t.frozenUntil-g.frame,held===45?75:45);
  assert.equal(g.d.frozenUntil,0);assert.equal(g.d.hp,g.d.max);
  ticks(g,21);assert.equal(g.p.move,m);
  ticks(g,1);assert.equal(g.p.move,null);
 }
});
test('Hyōketsu Zuki durations scale by enemy tier, including heavy chill on a partial charge against bosses',()=>{
 for(const [tier,durations] of Object.entries({weak:[120,180],standard:[90,135],strong:[45,75],boss:[0,30]})){
  for(const [i,hold] of [20,45].entries()){
   const g=practice('ice',108);
   g.t.freezeTier=tier;
   chargeHyochu(g,hold);ticks(g,16);
   const duration=durations[i];
   assert.equal(g.t.frozenUntil,duration?g.frame+duration:0,tier);
   if(duration)consumeHitstop(g,8);
   else assert.equal(g.t.slow-g.frame,216);
  }
 }
});
test('Hyōketsu Zuki takes 26 recovery frames on a whiff and can be interrupted before contact',()=>{
 const g=practice('ice',430);
 const m=chargeHyochu(g,45);
 ticks(g,45);assert.equal(g.p.move,m);assert.equal(hits(g).length,0);
 ticks(g,1);assert.equal(g.p.move,null);
 for(const release of [false,true]){
  const g=practice('ice',110);
  g.actionInput('attack',true);ticks(g,38);
  if(release){g.actionInput('attack',false);ticks(g,13);}
  assert(g.applyDamage('hero',7,130,-1,'Enemy attack'));
  assert.equal(g.chargeGesture,null);assert.equal(g.p.move,null);
  assert(g.effects.some(f=>f.kind==='hyochuInterrupt'));
  ticks(g,50);assert.equal(hits(g).length,0);
 }
});
test('Hyōketsu Zuki shatters instead of refreezing a frozen target, and natural thaw shards deal no damage',()=>{
 const g=practice('ice',104),other=practice('ice',104);
 for(const entry of [g,other]){chargeHyochu(entry,45);ticks(entry,16);}
 const first=g.t.lastIceFreeze;
 assert.equal(g.t.frozenUntil-g.frame,75);
 ticks(g,22);chargeHyochu(g,20);ticks(g,16);
 assert.equal(g.t.frozenUntil,0);assert.equal(g.t.lastIceFreeze,first);
 assert.equal(hits(g).at(-1).damage,34.4);
 assert(g.effects.some(f=>f.kind==='iceShatter'&&f.dir===1));
 const damage=other.t.hp;
 other.d.hp=other.d.max;other.d.x=other.t.x+47;
 ticks(other,75);
 assert.equal(other.t.frozenUntil,0);assert.equal(other.t.hp,damage);
 assert.equal(other.d.hp,other.d.max);assert(other.effects.some(f=>f.kind==='iceShatter'&&f.dir===0));
 ticks(other,13);chargeHyochu(other,45);ticks(other,16);
 assert.equal(other.t.frozenUntil-other.frame,53);
});
test('Kasha holds 12 startup frames, tracks a target below, grinds four times, then blasts and rebounds',()=>{
 for(const dir of [-1,1]){
  const g=practice('fire');
  g.p.x=1610;g.p.y=150;g.t.x=1610+dir*164;g.d.x=g.t.x+dir*92;g.d.hp=g.d.max;
  g.input.x=dir;
  tap(g,'special');const m=g.p.move,k=m.kasha;
  assert.equal(k.aim,g.t);
  for(let i=0;i<11;i++){
   assert.equal(g.applyDamage('hero',10,520,-dir,'Test attack'),false);
   g.advance();assert.equal(g.p.y,150);assert.equal(g.p.x,1610);
  }
  g.advance();assert(g.p.y<150);assert((g.p.x-1610)*dir>0);
  while(k.contact===undefined&&g.frame<34)g.advance();
  assert.equal(k.target,g.t);assert.equal(hits(g)[0].move,'Kasha Grind');consumeHitstop(g,2);
  for(let i=1;i<4;i++){ticks(g,4);assert.equal(hits(g).length,i+1);consumeHitstop(g,2);}
  ticks(g,4);consumeHitstop(g,10);
  assert.equal(hits(g).at(-1).move,'Kasha Explosion');
  assert.equal(hits(g).at(-1).knocked,true);
  assert(g.t.fireBurn.until>g.frame);
  assert(g.t.vy>0);assert((g.t.recoil*dir)>0);
  assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Kasha Shockwave'&&!h.knocked));
  const launchX=g.p.x,launchY=g.p.y;
  ticks(g,7);assert(g.p.y>launchY);assert((g.p.x-launchX)*dir<0);
  ticks(g,18);assert.equal(g.p.y,0);
  const x=g.p.x;assert.equal(m.landedAt,g.frame);
  ticks(g,17);assert.equal(g.p.move,m);assert.equal(g.p.x,x);
  ticks(g,1);assert.equal(g.p.move,null);
 }
});
test('Kasha whiffs at 45 degrees without a target and holds 36F after the ground ring',()=>{
 const g=practice('fire',-310);g.p.y=120;
 assert(g.playerMove('spin'));
 const m=g.p.move;
 assert.equal(m.kasha.aim,null);
 ticks(g,12);const x=g.p.x,y=g.p.y;
 ticks(g,1);assert.ok(Math.abs((g.p.x-x)-(y-g.p.y))<1e-8);
 while(m.landedAt===undefined)ticks(g,1);
 assert.equal(g.p.y,0);assert.equal(hits(g).length,0);
 assert(g.effects.some(f=>f.kind==='kashaGround'));
 const landing=g.p.x;
 g.input.x=1;ticks(g,35);assert.equal(g.p.x,landing);assert.equal(g.p.move,m);
 ticks(g,1);assert.equal(g.p.move,null);
 const edge=practice('fire',143);edge.p.y=90;
 edge.playerMove('spin');ticks(edge,30);
 assert.equal(hits(edge).length,1);assert.equal(hits(edge)[0].move,'Kasha Ground Ring');
 assert.equal(hits(edge)[0].knocked,false);
});
test('Kasha can be interrupted after invulnerability, and Sōen recolors the blast and burn',()=>{
 const g=practice('fire',170);g.p.y=150;
 g.playerMove('spin');ticks(g,16);assert.equal(g.applyDamage('hero',4,80,-1,'Test attack'),true);
 assert.equal(g.p.move,null);
 const blue=practice('fire',170);blue.p.y=150;blue.p.infernal=450;blue.p.infernalNext=450;
 blue.playerMove('spin');ticks(blue,45);
 assert(blue.effects.some(f=>f.kind==='kashaBlast'&&f.blue));assert.equal(blue.t.fireBurn.blue,true);
});
test('An elemental hit causes a brief reaction, and resistance suppresses only the corresponding effect',()=>{
 for(const form of ['fire','ice','storm','magnetic','earth']){
  const g=practice(form);g.playerMove('combo');ticks(g,playerDefinition(form,'combo').windows[0].first);
  assert.ok(g.t.reel>g.frame,form);
  assert.ok(g.t.elements[form].end>g.frame,form);
  const old=g.t.hp;
  g.t.resistances=[form];g.t.elements={};g.applyDamage('troll',5,40,1,'test',0,form);
  assert.ok(g.t.hp<old,form);
  assert.equal(g.t.elements[form],undefined,form);
 }
 const g=practice('fire');
 g.playerMove('shot');ticks(g,12);g.activate('normal');ticks(g,14);
 assert.ok(g.t.elements.fire.end>g.frame);
 assert.equal(g.t.elements.normal,undefined);
});
test('Moved enemies retain their elemental effects and the effect stops drawing when expired',()=>{
 const coords=[];
 const c=new Proxy({},{
  get(_t,k){
   if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>({addColorStop(){}});
   if(k==='moveTo'||k==='translate')return (x,y)=>coords.push([x,y]);
   return ()=>{};
  }
 });
 context.document={createElement:()=>flameCanvas};
 for(const gem of ['fire','ice','storm','magnetic','earth']){
  const g=practice(gem);g.applyDamage('troll',5,50,1,'Tornado Strike',0,gem);
  const hit=g.t.elements[gem];
  for(const front of [true,false])formAura(c,g,200,400,gem,front);
  coords.length=0;paintElementHits(c,g.t,5,200,400);assert.ok(coords.length,gem);
  const first=coords[0][0];coords.length=0;paintElementHits(c,g.t,5,270,400);
  assert.ok(Math.abs(coords[0][0]-first-70)<.001,gem);
  coords.length=0;paintElementHits(c,g.t,hit.end,270,400);
  assert.equal(coords.length,0,gem);
 }
 delete context.document;
});
test('Every form keeps arrows at a fixed render height with the grounded silhouette touching the floor',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  art[form]={};
  for(const key of ['idle','shot0','shot1','shot2','shot3','power0','power1','power2','power3']){
   let meta=ASSETS[form][key];
   while(meta.alias)meta=ASSETS[form][meta.alias];
   const image={width:204,height:350};
   art[form][key]={...meta,image,support:[[75,320],[175,327]]};
  }
  const grounded=practice(form);
  const p=heroPlacement(grounded,0);
  const idleScale=166/p.key.image.height;
  assert.ok(Math.abs(p.key.scale-idleScale)<1e-10,form);
  assert.ok(Math.abs(p.placedY+(327-p.key.py)*p.key.scale-FLOOR)<.00001);
  const heights=new Set();
  for(const command of ['shot','power']){
   const g=practice(form);g.playerMove(command);
   const length=g.p.move.def.length;
   for(let i=0;i<length;i++){
    const pose=heroPlacement(g,0);heights.add(Math.round(pose.key.scale*pose.key.image.height));
    assert.ok(Math.abs(pose.placedY+(327-pose.key.py)*pose.key.scale-FLOOR)<.00001,form);
    g.tick();
   }
  }
  assert.deepEqual([...heights],[166],form);
 }
});
test('All Fire moves register their intended impacts in the live simulation',()=>{
 const scenes=[['combo',104,3],['hyper',246,1],['spin',136,4],['shot',230,1],['power',230,2]];
 for(const [move,gap,count] of scenes){
  const g=practice('fire',gap);
  if(move==='spin')g.p.y=125;
  assert.ok(g.playerMove(move));
  const counts=new Set();
  let slowed=false;
  for(let i=0;i<165;i++){
   if(move==='combo'&&(i===24||i===56))tap(g);
   g.advance();
   for(const hit of g.effects)if(hit.kind==='fireImpact'||hit.kind==='engetsuHit'||hit.kind==='kashaGrind'){
    counts.add(hit);
    assert.equal(hit.blue,false);
   }
   slowed ||= g.visualFrame-g.frame>0;
  }
  assert.ok(counts.size>=count,move+' impacts '+counts.size);
  assert.ok(slowed,move);
  assert.equal(g.effects.filter(f=>f.kind==='fireImpact'&&f.visualStart+f.life<=g.visualFrame).length,0);
 }
});
function consumeHitstop(g,frames){
 const at=g.frame;
 assert.equal(g.hitstopFrames,frames);
 for(let i=0;i<frames;i++){g.advance();assert.equal(g.frame,at);}
 assert.equal(g.hitstopFrames,0);
}
test('Karyū requires a run, hits three times close, and plants for uppercut and recovery',()=>{
 for(const dir of [-1,1]){
  const g=practice('fire');
  g.p.x=1650;g.t.x=1650+dir*110;
  assert.equal(g.playerMove('flying'),false);
  g.input.x=dir;
  assert.equal(g.playerMove('flying'),false);
  g.input.run=true;g.actionInput('attack',true,'controller');
  const move=g.p.move;assert.equal(move.def.name,'Karyū');
  assert.deepEqual(Array.from(move.def.windows,w=>w.first),[8,26,30]);assert.equal(move.def.length,56);
  g.actionInput('attack',false,'controller');
  ticks(g,7);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(hits(g)[0].move,'Karyū Drag');consumeHitstop(g,2);
  assert(g.effects.some(f=>f.kind==='karyuGround'&&f.expires===38));
  ticks(g,18);assert.equal(hits(g)[1].move,'Karyū Upswing');consumeHitstop(g,4);
  const x=g.p.x;
  ticks(g,4);
  const q=g.projectiles.find(f=>f.style==='karyuBall');
  assert.equal(q.speed,1350);assert.equal(q.dir,dir);assert.equal(q.remaining,1120*2/3);
  assert.equal(q.y,93);assert.equal(g.p.x,x);
  ticks(g,1);assert.equal(hits(g)[2].move,'Karyū Fireball');consumeHitstop(g,6);
  assert(g.t.recoil*dir>350&&g.t.fireBurn.until>g.frame);
  assert.equal(q.life,0);assert.equal(g.p.move,move);
  for(let i=0;i<25;i++){
   ticks(g,1);
   assert.notEqual(heroKey(g),'fireDash2');
  }
  assert.equal(g.p.x,x);assert.equal(g.p.move,null);
  assert.equal(hits(g).length,3);
 }
});
test('Karyū lifts the blade through successive curved poses and releases exactly from the tip',()=>{
 const keys=Array.from({length:11},(_,i)=>'karyu'+i);
 const loaded=['fireDash3',...keys];
 for(const pose of loaded)art.fire[pose]={...ASSETS.fire[pose],image:{width:420,height:540}};
 try{
  for(const dir of [-1,1]){
   const g=practice('fire',dir*570);g.p.x=1610;g.t.x=1610+dir*570;
   g.input.x=dir;g.input.run=true;tap(g);ticks(g,24);
   const tips=[];
   for(let i=0;i<keys.length;i++){
    const place=heroPlacement(g,0);
    assert.equal(place.pose,keys[i]);
    const tip=effectPoint(place,...place.key.sword.slice(2));
    tips.push(tip);
    const point=g.p.move.bladeTrail.samples.at(-1);
    assert.equal(point.x,tip[0]);assert.equal(point.y,tip[1]);
    if(i===6){
     const q=g.projectiles.find(f=>f.style==='karyuBall');
     assert.equal(q.x,tip[0]);assert.equal(q.y,FLOOR-tip[1]);
    }
    ticks(g,1);
   }
   assert(tips.every((tip,i)=>i===0||tip[1]<tips[i-1][1]));
   assert((tips[6][0]-tips[10][0])*dir>15);
  }
 }finally{
  for(const pose of loaded)delete art.fire[pose];
 }
});
test('Karyū fireball flies straight, stops at its first target, and fizzles after two thirds of a screen',()=>{
 const g=practice('fire');
 g.p.x=1330;g.t.x=1850;g.d.hp=g.d.max;g.d.x=1990;
 g.input.x=1;g.input.run=true;tap(g);
 ticks(g,30);const first=g.projectiles.find(q=>q.style==='karyuBall'),height=first.y;
 ticks(g,48);
 assert.equal(first.y,height);assert.equal(hits(g).length,1);assert.equal(hits(g)[0].move,'Karyū Fireball');
 assert(!g.timeline.some(e=>e.who==='dwarf'&&e.move==='Karyū Fireball'));
 const miss=practice('fire');miss.t.hp=0;miss.p.x=1250;miss.input.x=1;miss.input.run=true;tap(miss);
 miss.p.infernal=1000;miss.p.infernalNext=1000;
 ticks(miss,30);const q=miss.projectiles.find(e=>e.style==='karyuBall'),x=q.x,y=q.y;
 ticks(miss,34);assert.equal(q.y,y);assert(Math.abs(q.x-x-1120*2/3)<.001);
 assert(miss.effects.some(f=>f.kind==='karyuFizzle'&&f.blue));assert.equal(q.life,0);
});
test('Karyū ground fire burns a late entrant once and expires after 30 frames',()=>{
 const g=practice('fire',550);g.input.x=1;g.input.run=true;tap(g);ticks(g,25);
 const patch=g.effects.find(f=>f.kind==='karyuGround');
 g.t.x=patch.x;ticks(g,1);
 assert.equal(hits(g)[0].move,'Karyū Ground Fire');
 const next=g.t.fireBurn.next;
 ticks(g,5);assert.equal(hits(g).length,1);assert.equal(g.t.fireBurn.next,next);
 ticks(g,23);
 assert(g.effects.filter(f=>f.kind==='karyuGround').every(f=>f.expires<=g.frame));
});
test('Kagerō pivots on the first frame after the dash in both flame colors',()=>{
 for(const [dir,blue] of [[-1,true],[1,false]]){
  const g=practice('fire',dir*130);g.p.x=1610;g.t.x=1610+dir*130;
  if(dir>0){g.d.hp=g.d.max;g.d.x=g.p.x+55;}
  if(blue){g.p.infernal=1000;g.p.infernalNext=1000;}
  g.trollMove('swing');ticks(g,16);assert(g.playerMove('dodge'));
  const m=g.p.move,x=g.p.x;
  assert.equal(m.def.name,'Kagerō');assert.equal(m.def.windows[0].first,3);
  ticks(g,6);assert.equal(g.p.hp,g.p.max);assert.equal(m.counter.target,g.t);
  assert(!g.effects.some(f=>f.kind==='swing'));
  assert(g.effects.some(f=>f.kind==='kageroParry'));consumeHitstop(g,8);
  ticks(g,3);assert.equal(g.p.x,x);
  const hp=g.p.hp;
  g.applyDamage('hero',20,120,-dir,'Magic',0,'storm');
  assert.equal(g.p.hp,hp);
  ticks(g,3);assert((g.p.x-g.t.x)*dir>26);
  assert.equal(hits(g)[0].move,'Kagerō Slice');assert.equal(g.t.down,0);consumeHitstop(g,4);
  assert.equal(heroKey(g),'fireDash1');
  const landing=g.p.x;
  ticks(g,1);assert.equal(heroKey(g),'kagero1');assert.equal(g.p.face,dir);
  assert.equal(g.frame-m.counter.start,7);
  ticks(g,3);assert.equal(heroKey(g),'kagero2');assert.equal(g.p.face,dir);
  ticks(g,3);assert.equal(heroKey(g),'kagero0');
  assert.equal(g.p.face,Math.sign(g.t.x-g.p.x));assert.equal(g.p.x,landing);
  ticks(g,5);assert.equal(g.t.down,0);ticks(g,1);
  assert.equal(hits(g)[1].move,'Kagerō Ignition');assert(hits(g)[1].knocked);consumeHitstop(g,10);
  assert.equal(heroKey(g),'kagero0');
  assert(g.t.fireBurn.until>g.frame);assert.equal(g.t.fireBurn.blue,blue);
  assert(g.effects.some(f=>f.kind==='kageroIgnition'&&f.blue===blue));
  if(dir>0){
   assert(g.timeline.some(e=>e.who==='dwarf'&&e.move==='Kagerō Slice'));
   assert(!g.timeline.some(e=>e.who==='dwarf'&&e.move==='Kagerō Ignition'));
  }
  ticks(g,14);assert.equal(g.p.move,null);assert.equal(g.p.x,landing);
  assert.equal(g.p.face,Math.sign(g.t.x-g.p.x));
 }
});
test('Kagerō can whiff and is vulnerable outside its 12-frame physical parry window',()=>{
 for(const [age,element,source] of [[2,'normal','t'],[15,'normal','t'],[6,'fire','t'],[6,'normal','projectile']]){
  const g=practice('fire',110);g.playerMove('dodge');ticks(g,age);
  g.applyDamage('hero',12,100,-1,'Enemy attack',0,element,0,source==='t'?g.t:{style:'dwarfAxe'});
  assert.equal(g.p.hp,88);assert.equal(g.p.move,null);
 }
 const early=practice('fire',130);
 early.trollMove('swing');ticks(early,21);early.playerMove('dodge');ticks(early,1);
 assert(early.p.hp<early.p.max);
 assert(early.effects.some(f=>f.kind==='swing'));
 const g=practice('fire');
 g.playerMove('dodge');ticks(g,34);assert(g.p.move);ticks(g,1);assert.equal(g.p.move,null);
 assert(!g.effects.some(e=>e.kind==='kageroParry'));
 const last=practice('fire',110);
 last.playerMove('dodge');ticks(last,14);
 last.applyDamage('hero',12,100,-1,'Enemy attack',0,'normal',0,last.t);
 assert.equal(last.p.hp,last.p.max);assert.equal(last.hitstopFrames,8);
});
test('Fire jumps have six takeoff frames and preserve their original direction without attacking',()=>{
 for(const dir of [-1,0,1]){
  const g=practice('fire',550),x=g.p.x;
  g.input.x=dir;g.command('jump');ticks(g,5);
  assert.equal(g.p.y,0);
  assert.equal(heroKey(g),dir?'fireAir5':'fireAir2');
  g.input.x=-dir;
  ticks(g,1);assert(g.p.y>0);
  ticks(g,17);assert(Math.abs(g.p.y-126)<.001);
  ticks(g,18);
  assert.equal(g.p.y,0);
  assert.equal(g.p.move,null);
  assert.equal(g.p.leap,null);
  assert.equal(hits(g).length,0);
  assert(Math.abs(g.p.x-x-dir*258*36/60)<.01);
 }
});
test('Rakuen is a planted-axis axe kick, crumples standing enemies and slams airborne ones',()=>{
 for(const airborne of [false,true]){
  const g=practice('fire',82),x=g.p.x;
  g.command('jump');ticks(g,19);
  g.input.x=1;
  if(airborne){g.t.y=132;g.t.vy=160;}
  tap(g);
  const m=g.p.move,w=m.def.windows[0];
  assert.equal(m.def.name,'Rakuen');
  assert.equal(w.first,8);assert.equal(w.last,11);
  assert.equal(heroKey(g),'fireAir0');
  ticks(g,7);assert.equal(hits(g).length,0);assert(g.p.vy<-385);
  ticks(g,1);
  assert.equal(g.p.x,x);assert.equal(heroKey(g),'fireAir1');
  assert.equal(hits(g)[0]?.move,'Rakuen');
  assert.equal(g.hitstopFrames,6);
  assert(g.t.rakuenCrumple.end>g.frame&&g.t.fireBurn.until>g.frame);
  assert.equal(g.t.vy<-700,airborne);
  assert(g.effects.some(f=>f.kind==='fireHeel'));
  for(let n=0;n<6;n++){const frame=g.frame;g.advance();assert.equal(g.frame,frame);}
  while(m.landedAt===undefined){tap(g);g.advance();}
  assert.equal(m.landingRecovery,5);
  for(let n=0;n<5;n++){tap(g);g.advance();assert.equal(g.p.x,x);}
  assert.equal(g.p.move,null);
  assert.equal(hits(g).length,1);
 }
});
test('Hōō Zan uses one airborne wing slash and locks Reina in place for either landing recovery',()=>{
 for(const [dir,press,recovery] of [[1,15,5],[-1,20,5],[1,31,10]]){
  const g=practice('fire',dir*(press===31?178:193)),x=g.p.x;
  g.input.x=dir;g.command('jump');ticks(g,press);
  g.input.x=-dir;tap(g);
  const m=g.p.move,w=m.def.windows[0];
  assert.equal(m.def.name,'Hōō Zan');
  assert.equal(m.dir,dir);assert.equal(w.first,8);assert.equal(w.last,12);
  assert.equal(heroKey(g),'houou0');
  ticks(g,7);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(heroKey(g),'houou2');
  assert.equal(hits(g)[0]?.move,'Hōō Zan');assert.equal(hits(g)[0]?.knocked,false);
  assert.equal(g.hitstopFrames,5);assert(g.t.fireBurn.until>g.frame);
  assert(g.effects.some(f=>f.kind==='fireWing'));
  assert((g.p.x-x)*dir>75);
  while(m.landedAt===undefined){tap(g);g.advance();}
  assert.equal(m.landingRecovery,recovery);
  assert.equal(heroKey(g),'fireAir5');
  const landed=g.p.x;
  for(let n=0;n<recovery;n++){assert.equal(g.playerMove('combo'),false);g.advance();assert.equal(g.p.x,landed);}
  assert.equal(g.p.move,null);assert.equal(hits(g).length,1);
 }
});
test('Hōō Zan sweeps the sword overhead, down and back across Reina',()=>{
 const g=practice('fire',550);
 g.input.x=1;g.command('jump');ticks(g,15);tap(g);
 const quadrants=[];
 for(const advance of [0,4,4,3]){
  ticks(g,advance);
  const [guardX,guardY,tipX,tipY]=ASSETS.fire[heroKey(g)].sword;
  quadrants.push([Math.sign(tipX-guardX),Math.sign(tipY-guardY)]);
 }
 assert.deepEqual(quadrants,[[-1,1],[1,-1],[1,1],[-1,1]]);
 assert.equal(g.projectiles.length,0);
});
test('Both Fire aerials consistently ignore attack presses too late in the descent',()=>{
 for(const dir of [0,1]){
  const g=practice('fire',120);
  g.input.x=dir;g.command('jump');ticks(g,36);tap(g);
  assert.equal(g.p.move,null);
  ticks(g,12);assert.equal(hits(g).length,0);
 }
});
test('Enbu uses deliberate three-part timing, knockdown and exact hitstop',()=>{
 const g=practice('fire',102);
 const expected=[[9,4,14,4],[10,5,16,5],[18,5,30,12]];
 for(const [index,[first,active,recovery,stop]] of expected.entries()){
  tap(g);
  const move=g.p.move,w=move.def.windows[0],x=g.p.x;
  assert.equal(move.def.name,'Enbu');assert.equal(move.comboIndex,index);
  assert.deepEqual([w.first,w.last-w.first+1,move.def.length-w.last-1],[first,active,recovery]);
  ticks(g,first);
  assert.equal(hits(g).length,index+1);
  assert.equal(g.hitstopFrames,stop);
  assert.equal(hits(g).at(-1).knocked,index===2);
  assert.ok(!g.effects.some(f=>f.kind==='enbuGround')||index===2);
  if(index===1){
   assert.equal(g.t.vy,0);assert.ok(g.p.x-x>17);
   assert.ok(g.effects.some(f=>f.kind==='enbuCross'&&!f.reverse));
  }
  for(let i=0;i<stop;i++){const frozen=g.frame;g.advance();assert.equal(g.frame,frozen);}
  if(index===1){
   ticks(g,2);
   assert.ok(g.effects.some(f=>f.kind==='enbuCross'&&f.reverse));
   assert.equal(hits(g).length,2);
  }
  ticks(g,move.def.length-first-(index===1?2:0));
 }
 assert.equal(g.p.move,null);
 assert.ok(g.t.down>g.frame);
});
test('Enbu burns for two seconds, extends the burn on Gōka, and respects fire resistance',()=>{
 for(const resist of [false,true]){
  const g=practice('fire',95);
  if(resist)g.t.resistances=['fire'];
  tap(g);ticks(g,9);
  const hp=g.t.hp;
  assert.equal(Boolean(g.t.fireBurn),!resist);
  ticks(g,120);
  assert.ok(Math.abs(g.t.hp-hp+(resist?0:8))<.01);
 }
 const blue=practice('fire',102);
 blue.p.infernal=1000;blue.p.infernalNext=1000;
 for(let i=0;i<2;i++){tap(blue);ticks(blue,blue.p.move.def.length);}
 blue.d.hp=blue.d.max;blue.d.x=blue.p.x+213;
 tap(blue);ticks(blue,18);
 assert.ok(blue.effects.some(f=>f.kind==='enbuGround'&&f.blue));
 assert.equal(blue.t.fireBurn.until-blue.frame,180);
 assert.equal(blue.t.elements.fire.blue,true);
 ticks(blue,4);
 assert.equal(blue.timeline.filter(e=>e.who==='dwarf'&&e.move==='Enbu').length,1);
 assert.ok(blue.d.down>blue.frame&&blue.d.fireBurn.blue);
});
test('Confirmed Fire impact slows simulation briefly and manual stepping stays exact',()=>{
 const hit=practice('fire',145);hit.playerMove('shot');
 for(let i=0;i<80&&!hits(hit).length;i++)hit.advance();
 assert.ok(hit.visualFrame<hit.slowUntil);
 const frame=hit.frame;
 for(let i=0;i<10;i++)hit.advance();
 assert.ok(hit.frame-frame>=4&&hit.frame-frame<=7);
 hit.advance(true);assert.equal(hit.motionCarry,0);
 while(hit.visualFrame<=hit.slowUntil)hit.advance();
 const recovered=hit.frame;
 for(let i=0;i<10;i++)hit.advance();
 assert.equal(hit.frame-recovered,10);
 const miss=practice('fire',-450);miss.playerMove('hyper');
 for(let i=0;i<70;i++)miss.advance();
 assert.equal(miss.visualFrame,miss.frame);
 assert.equal(hits(miss).length,0);
});
test('Standard and raw DualSense inputs map to the advertised controls',()=>{
 const pad=(mapping,buttons,axes=[0,0])=>({id:'Sony DualSense 054c',mapping,axes,
  buttons:Array.from({length:18},(_,i)=>({pressed:buttons.includes(i)}))});
 const standard=readPad(pad('standard',[0,1,2,6,9,15]));
 const raw=readPad(pad('',[0,1,2,6,9,17]));
 for(const input of [standard,raw]){
  assert.deepEqual(Array.from(input.actions),['dodge','jump','attack']);
  assert.equal(input.x,1);assert.equal(input.guard,true);assert.equal(input.options,true);
  assert.equal(input.jumpHeld,true);
 }
 assert.equal(readPad(pad('standard',[2]),standard.buttons).actions.length,0);
 assert.equal(readPad(pad('',[],[-.55,0])).x,-1);
});

function firePad(g,buttons,previous=[],axes=[0,0],mapping='standard'){
 const pad={id:'Sony DualSense 054c',mapping,axes,
  buttons:Array.from({length:18},(_,i)=>({pressed:buttons.includes(i)}))};
 const info=readPad(pad,previous);
 g.input.x=info.x;
 for(const id of info.actions)g.actionInput(id,true,'controller');
 if(info.uniqueDirection)g.cycleManipulation(info.uniqueDirection);
 for(const id of info.releases)g.actionInput(id,false,'controller');
 return info.buttons;
}
test('Triangle routes to the three Fire specials and Square charges Hanabi',()=>{
 for(const mapping of ['standard','']){
  const neutral=practice('fire',100);
  const held=firePad(neutral,[3],[],[0,0],mapping);assert.equal(neutral.p.move.def.name,'Sōen');
  assert.equal(neutral.chargeGesture,null);firePad(neutral,[],held,[0,0],mapping);
  ticks(neutral,neutral.p.move.def.windows[0].first);
  assert(neutral.ragingFlames);assert(neutral.effects.some(f=>f.kind==='soenBurst'&&f.blue));
  const forward=practice('fire',-270);
  firePad(forward,[3],[],[-.9,0],mapping);
  assert.equal(forward.p.move.def.name,'Engetsu');assert.equal(forward.p.move.dir,-1);
  const aerial=practice('fire',170);aerial.p.y=155;
  firePad(aerial,[3],[],[0,0],mapping);
  assert.equal(aerial.p.move.def.name,'Kasha');assert.equal(aerial.p.move.kasha.aim,aerial.t);
  const charge=practice('fire',110),square=mapping==='standard'?2:0;
  const attack=firePad(charge,[square],[],[0,0],mapping);
  ticks(charge,60);firePad(charge,[],attack,[0,0],mapping);
  assert.equal(charge.p.move.def.name,'Hanabi');
  ticks(charge,12);
  assert(charge.projectiles.some(q=>q.style==='hanabiBomb'));
 }
});
test('One Engetsu tap launches at 10F, recovers for 18F and travels exactly half a screen',()=>{
 const g=practice('fire',950);g.p.x=1200;g.t.hp=0;
 firePad(g,[3],[],[.9,0]);
 const m=g.p.move;assert.equal(g.p.engetsuMeter,4);
 ticks(g,9);assert.equal(g.projectiles.length,0);
 ticks(g,1);const [shot]=g.projectiles;assert.equal(shot.fired,10);
 assert.equal(shot.remaining,560);assert.equal(shot.index,0);
 ticks(g,17);assert.equal(g.p.move,m);
 ticks(g,1);assert.equal(g.p.move,null);
 ticks(g,7);assert.equal(g.projectiles.length,0);
 assert.equal(shot.x-shot.startX,560);
 assert.equal(g.effects.filter(f=>f.kind==='engetsuFizzle').length,1);
});
test('Engetsu links five separately tapped swings, each with a 14F follow-up startup',()=>{
 const g=practice('fire',500);
 g.input.x=1;tap(g,'special');
 const m=g.p.move;const shots=[],poses=[];
 ticks(g,10);
 for(let i=0;i<5;i++){
  const q=g.projectiles.find(q=>q.index===i);
  assert(q);shots.push(q);poses.push(heroKey(g));
  if(i===4)break;
  ticks(g,3);tap(g,'special');assert.equal(g.p.engetsuMeter,3-i);
  ticks(g,13);assert.equal(g.projectiles.some(q=>q.index===i+1),false);
  ticks(g,1);
 }
 assert.deepEqual(poses,['engetsu1','engetsu3','engetsu5','engetsu7','engetsu9']);
 assert.deepEqual(shots.map(q=>q.fired),[10,27,44,61,78]);
 assert(shots[4].height>shots[3].height&&shots[4].damage>shots[3].damage);
 assert(shots[1].tilt>0&&shots[4].tilt<0);
 tap(g,'special');ticks(g,19);assert.equal(g.p.move,m);
 ticks(g,1);assert.equal(g.p.move,null);assert.equal(g.p.engetsuMeter,0);
 tap(g,'special');assert.equal(g.p.move,null);
 g.input.x=0;ticks(g,90);assert.equal(g.p.engetsuMeter,1);
});
test('Engetsu drops the link on direction release, a late tap or empty meter',()=>{
 for(const why of ['released','late','empty']){
  const g=practice('fire',550);
  if(why==='empty')g.p.engetsuMeter=1;
  g.input.x=1;tap(g,'special');ticks(g,10);
  if(why==='released'){g.input.x=0;ticks(g,1);g.input.x=1;}
  if(why==='late')ticks(g,13);
  tap(g,'special');
  assert.equal(g.p.move.engetsu.index,0);
  ticks(g,20);assert.equal(g.p.move,null);
  assert.equal(g.projectiles.some(q=>q.index>0),false);
 }
});
test('An Engetsu crescent hits the first solid target, bypasses knocked down foes, and keeps Sōen color',()=>{
 for(const dir of [-1,1]){
  for(const wallFirst of [true,false]){
   const g=practice('fire');g.p.x=1660;
   g.wall={x:g.p.x+dir*(wallFirst?200:370),hp:3,until:300,dir:0};
   g.t.x=g.p.x+dir*(wallFirst?370:200);
   firePad(g,[3],[],[dir,0]);ticks(g,80);
   assert.equal(hits(g).length,wallFirst?0:1);
   assert.equal(g.wall.hp,wallFirst?2:3);
   assert.equal(g.projectiles.length,0);
  }
  const g=practice('fire');g.p.x=1660;g.t.x=1660+135*dir;g.t.down=90;
  g.d.hp=g.d.max;g.d.x=1660+285*dir;g.p.infernal=550;g.p.infernalNext=550;
  firePad(g,[3],[],[dir,0]);ticks(g,10);
  assert.equal(g.projectiles[0].blue,true);
  ticks(g,18);
  assert.equal(hits(g).length,0);
  assert.equal(g.timeline.filter(e=>e.who==='dwarf'&&e.move==='Engetsu').length,1);
  assert.equal(g.d.fireBurn.blue,true);
  assert.equal(g.effects.some(f=>f.kind==='engetsuHit'&&f.blue),true);
 }
});
test('Engetsu refreshes one burn timer and uses four hitstop frames or six for the finisher',()=>{
 const g=practice('fire',170),contacts=[];
 g.input.x=1;tap(g,'special');
 for(let i=0;i<180;i++){
  const s=g.p.move?.engetsu;
  if(s&&g.frame===s.release+2)tap(g,'special');
  const n=hits(g).length;
  g.advance();
  if(hits(g).length>n){
   contacts.push({stop:g.hitstopFrames,next:g.t.fireBurn.next,hit:g.frame,until:g.t.fireBurn.until});
   consumeHitstop(g,contacts.at(-1).stop);
  }
 }
 assert.deepEqual(contacts.map(h=>h.stop),[4,4,4,4,6]);
 assert.equal(contacts[0].next,contacts[1].next);
 assert(contacts.every(h=>h.until-h.hit===120));
 assert(g.t.down<=g.frame);
});
test('Sōen guards a 40-frame activation, clears nearby enemies at frame 16, and cannot stack',()=>{
 const g=practice('fire',95),hp=g.p.hp;
 g.p.x=1610;g.t.x=1705;g.d.hp=g.d.max;g.d.x=1490;
 g.command('special');const move=g.p.move,finish=move.def.length;
 assert.equal(move.def.name,'Sōen');assert.equal(finish,40);
 for(let i=0;i<finish;i++){
  assert.equal(g.applyDamage('hero',20,130,1,'test'),false);
  if(i===15)assert(!g.ragingFlames);
  if(i===16){
   assert(g.ragingFlames);
   assert.equal(hits(g)[0].move,'Sōen Shockwave');
   assert(hits(g)[0].knocked&&g.t.down>g.frame);
   assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Sōen Shockwave'&&h.knocked));
  }
  g.input.x=1;g.advance();
  assert.equal(g.p.x,1610);
 }
 assert.equal(g.p.hp,hp);assert.equal(g.p.move,null);
 assert.equal(g.p.infernal,616);assert.equal(g.playerMove('dragon'),false);
});
test('Sōen adds exactly 15%, pulses every 30 frames in reach, then warns, reverts, and cools down',()=>{
 const g=practice('fire',420),sounds=[];g.gem.limit=Infinity;
 g.sound=cue=>sounds.push({cue,frame:g.frame});
 const normal=practice('fire');
 normal.applyDamage('troll',100,0,1,'test',0,'fire');
 assert(g.playerMove('dragon'));ticks(g,40);
 g.applyDamage('troll',100,0,1,'test',0,'fire');
 assert.equal(hits(g)[0].damage,Math.round(hits(normal)[0].damage*115)/100);
 assert(g.t.fireBurn.blue);
 const until=g.p.infernal;
 const near=g.p.x+196;
 g.t.x=near;ticks(g,5);assert(!hits(g).some(h=>h.move==='Sōen Heat'));
 ticks(g,1);assert.equal(hits(g).find(h=>h.move==='Sōen Heat').frame,46);
 g.t.x=near;ticks(g,29);assert.equal(hits(g).filter(h=>h.move==='Sōen Heat').length,1);
 ticks(g,1);assert.equal(hits(g).filter(h=>h.move==='Sōen Heat').length,2);
 g.t.x=g.p.x+400;
 ticks(g,until-g.frame-120);
 assert(sounds.some(h=>h.cue==='soenWarning'&&h.frame===until-120));
 assert(g.ragingFlames);
 ticks(g,120);assert(!g.ragingFlames);assert.equal(g.p.soenRevert,until);
 assert(g.effects.some(f=>f.kind==='soenRevert'));assert(g.playerMove('shot'));
 assert.equal(g.playerMove('dragon'),false);
 ticks(g,1799);assert.equal(g.playerMove('dragon'),false);
 ticks(g,1);assert(g.playerMove('dragon'));
});
test('Sōen ends on leaving Fire and cooldown survives a form switch',()=>{
 const g=practice('fire',390);
 g.input.y=1;g.command('special');assert.equal(g.p.move,null);
 g.input.y=0;assert(g.playerMove('dragon'));ticks(g,50);
 assert(g.ragingFlames);g.activate('ice');assert(!g.ragingFlames);
 g.activate('fire');assert.equal(g.playerMove('dragon'),false);
 assert.equal(g.p.soenReady,1850);
});
test('A DualSense takes over from an idle controller and Options resumes a mouse-opened developer panel',()=>{
 const nodes=new Map();
 function element(selector){
  if(!nodes.has(selector))nodes.set(selector,{
   hidden:true,value:'t',textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},getContext(){},
   querySelectorAll:()=>[],replaceChildren(){},blur(){},focus(){},scrollIntoView(){},
  });
  return nodes.get(selector);
 }
 let pads=[];
 const browser={
  navigator:{getGamepads:()=>pads},
  document:{querySelector:element,querySelectorAll:()=>[],createElement:()=>({})},
  window:{addEventListener(){}},
 };
 vm.runInNewContext(script.split('loadSprites().then(')[0]+
  '\nthis.api={pads,togglePanel,isPaused,g,setPlayKey,keyboardRun};',browser);
 const make=(index,button)=>({index,connected:true,mapping:'standard',
  id:index===0?'Generic Controller':'Sony DualSense',
  buttons:Array.from({length:18},(_,i)=>({pressed:i===button})),axes:[0,0]});
 pads=[make(0),make(1)];
 browser.api.pads();
 browser.api.togglePanel(true);
 assert.equal(browser.api.isPaused(),true);
 pads=[make(0),make(1,9)];
 browser.api.pads();
 assert.equal(browser.api.isPaused(),false);
 assert.equal(element('#developer').hidden,true);
 assert.match(element('#pad-state').textContent,/DualSense connected/);
 pads=[make(0),make(1,2)];
 assert.deepEqual(Array.from(browser.api.pads().actions),['attack']);
 pads=[make(1)];assert.deepEqual(Array.from(browser.api.pads(10).releases),['attack']);
 const {pads:poll,setPlayKey,keyboardRun}=browser.api;
 setPlayKey('ArrowRight',true,50);
 setPlayKey('ArrowRight',true,80);
 assert.equal(keyboardRun.running,false);
 setPlayKey('ArrowRight',false,100);
 setPlayKey('ArrowRight',true,160);
 assert.equal(keyboardRun.running,true);
 setPlayKey('ArrowRight',false,210);
 assert.equal(keyboardRun.running,false);
 setPlayKey('KeyA',true,220);
 setPlayKey('KeyA',false,260);
 setPlayKey('KeyA',true,520);
 assert.equal(keyboardRun.running,false);
 setPlayKey('KeyD',true,530);
 setPlayKey('KeyA',false,540);
 assert.equal(keyboardRun.running,false);
 pads=[make(1,15)];assert.equal(poll(600).directionalRun,false);
 pads=[make(1)];assert.equal(poll(660).directionalRun,false);
 pads=[make(1,15)];assert.equal(poll(730).directionalRun,true);
 assert.equal(poll(1180).directionalRun,true);
 pads=[make(1)];assert.equal(poll(1200).directionalRun,false);
 const stick=x=>({...make(1),axes:[x,0]});
 pads=[stick(-.58)];assert.equal(poll(1300).directionalRun,false);
 pads=[stick(0)];poll(1340);
 pads=[stick(-.58)];assert.equal(poll(1450).directionalRun,true);
 browser.api.togglePanel(true);assert.equal(poll(1460).directionalRun,false);
});

test('The standalone playtest includes the maintained, layered elemental renderer',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/elemental-effects.js'),'utf8').trimEnd();
 assert.ok(html.includes('/* BEGIN TORRAINE ELEMENTAL EFFECTS */\n'+source+'\n/* END TORRAINE ELEMENTAL EFFECTS */'));
 assert.match(script,/formAura\(c,g,x,y,form,false,placement\);[\s\S]*?sprite\(c,key/);
 assert.match(script,/paintSpriteFinish\(c,placement,g\);[\s\S]*?formAura\(c,g,x,y,form,true,placement\)/);
 assert.match(script,/TorraineElementalEffects\.paintTornado/);
});
test('Aura layers move with Reina, remain finite on both facings, and render through whole effect cycles',()=>{
 const {paintAura,paintTornado}=require('../src/elemental-effects.js');
 const coordinates=[];
 const ctx=new Proxy({globalAlpha:1},{
  get(target,property){
   if(property==='createRadialGradient'||property==='createLinearGradient')
    return (...args)=>{assert.ok(args.every(Number.isFinite));return {addColorStop(t){assert.ok(t>=0&&t<=1);}};};
   if(property==='moveTo'||property==='translate')
    return (x,y)=>{assert.ok(Number.isFinite(x)&&Number.isFinite(y));coordinates.push([x,y]);};
   return target[property]??(()=>{});
  },
 });
 const state={x:400,y:475,frame:72,body:140,drift:6,face:1,blade:null};
 for(const form of ['fire','ice','storm','magnetic','earth']){
  for(const front of [false,true]){
   for(const face of [-1,1]){
    for(let frame=0;frame<112;frame+=7){
     ctx.globalAlpha=1;
     paintAura(ctx,{...state,form,front,face,frame});
    }
   }
   if(form==='earth'&&!front)continue;
   coordinates.length=0;ctx.globalAlpha=1;
   paintAura(ctx,{...state,form,front});
   const from=coordinates[0];
   coordinates.length=0;ctx.globalAlpha=1;
   paintAura(ctx,{...state,x:437,y:427,form,front});
   assert.ok(Math.abs(coordinates[0][0]-from[0]-37)<.00001,form);
   assert.ok(Math.abs(coordinates[0][1]-from[1]+48)<.00001,form);
  }
 }
 coordinates.length=0;ctx.globalAlpha=1;
 paintTornado(ctx,440,470,72,20);
 assert.ok(coordinates.length>20);
});

test('Practice enemy selection updates the encounter and inspects dwarf frame data',()=>{
 const nodes=new Map();
 function element(selector){
  if(!nodes.has(selector))nodes.set(selector,{
   hidden:true,value:'t',textContent:'',disabled:false,handlers:{},dataset:{},
   addEventListener(event,callback){this.handlers[event]=callback;},
   getContext(){},replaceChildren(){},
  });
  return nodes.get(selector);
 }
 const setting=element('practice enemy');setting.dataset.setting='practiceEnemy';
 const axe=element('dwarf combo');axe.dataset.dwarf='combo';
 const club=element('troll swing');club.dataset.troll='swing';
 const developer=element('#developer');
 developer.querySelectorAll=selector=>({
  '[data-setting]':[setting],'[data-dwarf]':[axe],'[data-troll]':[club],
 })[selector]??[];
 const browser={
  document:{querySelector:element,querySelectorAll:()=>[],createElement:()=>({})},
  window:{addEventListener(){}},
 };
 vm.runInNewContext(script.split('loadSprites().then(')[0]+'\nthis.api={g,refresh};',browser);
 const {g,refresh}=browser.api,inspect=element('#inspect');
 assert.match(html,/<select id="inspect">[^<]*(?:<option[^>]*>[^<]*<\/option>)*<option value="d">Axe Dwarf<\/option>/);
 assert.equal(setting.value,'both');
 function select(value){setting.value=value;setting.handlers.change();}
 select('dwarf');
 assert.deepEqual(Array.from(g.enemies(),actor=>actor.kind),['dwarf']);
 assert.equal(g.t.hp,0);
 assert.equal(g.d.hp,g.d.max);
 assert.equal(club.disabled,true);
 assert.equal(axe.disabled,false);
 assert.equal(inspect.value,'d');
 axe.handlers.click();
 assert.equal(element('#move-name').textContent,'Triple Axe Slash');
 assert.equal(element('#frame-phase').textContent,'Startup');
 assert.equal(element('#frame-active').textContent.split(' / ').length,3);
 assert.equal(element('#frame-total').textContent,g.d.move.def.length);
 ticks(g,g.d.move.def.windows[0].first);
 refresh();
 assert.equal(element('#frame-phase').textContent,'Active');
 inspect.value='p';inspect.handlers.change();
 assert.equal(element('#move-name').textContent,'—');
 inspect.value='d';inspect.handlers.change();
 assert.equal(element('#move-name').textContent,'Triple Axe Slash');
 g.reset('arena');
 assert.deepEqual(Array.from(g.enemies(),actor=>actor.kind),['dwarf']);
 select('troll');
 assert.deepEqual(Array.from(g.enemies(),actor=>actor.kind),['troll']);
 assert.equal(g.d.hp,0);
 assert.equal(axe.disabled,true);
 assert.equal(inspect.value,'t');
 select('both');
 assert.deepEqual(Array.from(g.enemies(),actor=>actor.kind),['troll','dwarf']);
 assert.equal(club.disabled,false);
 assert.equal(axe.disabled,false);
});

test('Bolt Teleport follows all eight digital directions, including up from the ground',()=>{
 for(const y of [-1,0,1])for(const x of [-1,0,1]){
  if(!x&&!y)continue;
  const g=practice('storm',600),p=g.p;
  p.y=y===-1?0:200;
  const [startX,startY]=[p.x,p.y],length=Math.hypot(x,y);
  g.input.x=x;g.input.y=y;g.command('dodge');
  ticks(g,10);
  assert.equal(p.x,startX);assert.equal(p.y,startY);
  ticks(g,2);
  assert.ok(Math.abs((p.x-startX)-x*88.5/length)<1e-8);
  assert.ok(Math.abs((p.y-startY)+y*88.5/length)<1e-8);
  ticks(g,11);
  assert.ok(Math.abs((p.x-startX)-x*177/length)<1e-8);
  assert.ok(Math.abs((p.y-startY)+y*177/length)<1e-8);
  ticks(g,1);
  assert.ok(p.y<startY-y*177/length,'gravity resumes after rematerialization');
 }
});

test('Bolt Teleport accepts late aim and analog angles and obeys level bounds',()=>{
 const g=practice('storm',600),p=g.p;
 const analog=readPad({mapping:'standard',axes:[.24,-.89],buttons:[]});
 assert.deepEqual(Array.from(analog.aim),[.24,-.89]);
 const origin=p.x;
 g.command('dodge');ticks(g,6);g.input.teleportAim=analog.aim;ticks(g,8);
 assert.ok(Math.abs(p.x-origin-177*.24/Math.hypot(.24,.89))<1e-8);
 assert.ok(Math.abs(p.y-177*.89/Math.hypot(.24,.89))<1e-8);
 const down=practice('storm',600);down.p.y=35;down.input.y=1;
 down.command('dodge');ticks(down,23);assert.equal(down.p.y,0);
 const edge=practice('storm',600);edge.p.x=36;edge.p.y=290;edge.input.x=-1;edge.input.y=-1;
 edge.command('dodge');ticks(edge,23);assert.equal(edge.p.x,30);assert.equal(edge.p.y,FLOOR-166);
});

test('Aerial Lightning keeps its aim and stops at the ground surface',()=>{
 for(const [x,y] of [[0,1],[-1,1],[1,1],[0,-1],[1,0]]){
  const g=practice('storm',600);
  g.p.y=140;g.input.x=x;g.input.y=y;g.command('special');
  const cue=g.p.move.def.windows[0].first;
  ticks(g,cue);
  const bolt=g.effects.find(f=>f.kind==='stormBolt');
  assert.equal(bolt.clipToGround,true);
  const startY=FLOOR-bolt.y;
  const length=Math.hypot(x,y),dx=x/length,dy=y/length;
  const reach=dy>0?(FLOOR-startY)/dy:480;
  assert.ok(Math.abs(bolt.to-(bolt.x+dx*reach))<1e-8);
  assert.ok(Math.abs(bolt.toY-(dy>0?FLOOR:startY+dy*reach))<1e-8);
 }
});

test('Magnetic charge lifts armor and divides loose metal between onscreen targets',()=>{
 const g=practice('magnetic',240);g.options.trollHP=true;
 g.d.hp=g.d.max;g.d.x=g.p.x+420;g.d.metalArmor=true;
 g.looseObjects=Array.from({length:3},(_,i)=>({x:g.p.x+i*58,y:0,kind:'metal'}));
 assert(g.playerMove('charge'));ticks(g,36);
 assert.equal(g.metalLift.entries.length,4);assert(g.d.y>60&&g.d.magneticCarry);
 ticks(g,19);
 const thrown=g.projectiles.filter(q=>q.style==='magMetal');
 assert.equal(thrown.length,4);
 assert.equal(thrown.filter(q=>q.target===g.t).length,2);
 assert.equal(thrown.filter(q=>q.target===g.d).length,2);
 assert.equal(thrown.filter(q=>q.actor===g.d&&q.target===g.t).length,1);
 ticks(g,50);assert(!g.d.magneticCarry);
 assert(g.timeline.some(e=>e.who==='troll'&&e.move==='Magnetic Lift and Hurl'));
 const dry=practice('magnetic',180);assert(dry.playerMove('charge'));ticks(dry,11);
 assert.equal(dry.metalLift.entries.length,4);
 assert(dry.metalLift.entries.every(e=>e.item.kind==='metal'));
 dry.applyDamage('hero',7,80,-1,'Abort');ticks(dry,1);assert.equal(dry.metalLift,null);
});

test('Magnetic boomerang hits outbound and returning, and neutral special deploys and launches orbs',()=>{
 const g=practice('magnetic',227);g.options.trollHP=true;g.input.x=1;g.command('special');
 assert.equal(g.p.move.id,'hyper');
 const move=g.p.move;
 ticks(g,137);assert.equal(g.magneticBlade,null);assert(move.caughtAt>0);
 assert.equal(hits(g).filter(e=>e.move==='Magnetic Boomerang').length,2);
 ticks(g,15);g.input.x=0;g.command('special');ticks(g,46);assert.equal(g.p.orbs,3);
 g.actionInput('attack',true);assert.equal(g.p.orbs,0);
 assert.equal(g.projectiles.filter(q=>q.style==='magOrb'&&q.radius===14).length,3);
});

test('Magnetic shield blocks damage, staggers the attacker, then expires',()=>{
 const g=practice('magnetic',104);g.command('dodge');
 const health=g.p.hp;assert(g.trollMove('swing'));ticks(g,23);
 assert.equal(g.p.hp,health);assert(g.t.stagger>g.frame+20);assert.equal(g.t.move,null);
 ticks(g,8);g.applyDamage('hero',10,130,-1,'Late strike',0,'normal',0,g.t);
 assert.equal(g.p.hp,health-10);
});

test('Magnetic aerial wave boosts machine damage and sends robots after both sides',()=>{
 for(const allyNearest of [false,true]){
  const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',trollHP:true,heroHP:true});
  g.p.x=1450;g.p.y=80;g.d.x=allyNearest?1730:1530;g.t.x=allyNearest?1814:1940;
  const guardX=g.d.x,trollX=g.t.x;
  g.command('special');ticks(g,29);
  assert(g.p.y>=89);assert.equal(g.timeline.filter(h=>h.move==='Magnetic Shockwave').length,0);
  ticks(g,27);
  assert(g.d.berserk>g.frame);
  assert(g.d.x>guardX+24&&g.t.x>trollX+24);
  assert(g.d.waveRecoil>g.frame||g.t.waveRecoil>g.frame);
  const hits=g.timeline.filter(h=>h.move==='Magnetic Shockwave');
  assert.equal(hits.length,2);
  assert(hits.find(h=>h.who==='dwarf').damage>hits.find(h=>h.who==='troll').damage*1.6);
  ticks(g,94);
  assert(g.timeline.some(h=>h.who===(allyNearest?'troll':'hero')&&h.move==='Berserk Piston Strike'));
 }
});

test('Magnetic palm strike launches enemies and both magnetic arrows travel faster',()=>{
 const g=practice('magnetic',148);g.input.x=1;g.input.run=true;tap(g);
 assert.equal(g.p.move.id,'flying');ticks(g,18);
 assert(g.t.y>0&&g.t.down>g.frame);
 for(const id of ['shot','power']){
  const shot=practice('magnetic',310),normal=practice('normal',310);
  shot.playerMove(id);normal.playerMove(id);
  ticks(shot,shot.p.move.def.windows[0].first);ticks(normal,normal.p.move.def.windows[0].first);
  assert(shot.projectiles[0].speed>normal.projectiles[0].speed);
  assert(shot.projectiles[0].damage>normal.projectiles[0].damage);
 }
});

test('Orbiting Magnetic Orbs hit by contact, sometimes stun and launch only the surviving slots',()=>{
 for(const roll of [.1,.92]){
  const g=practice('magnetic',315);
  g.command('special');ticks(g,46);assert.equal(g.p.orbs,3);
  const x=g.orbPosition(0).x;
  g.t.x=x+(x>g.p.x?47:-47);
  context.Math.random=()=>roll;
  try{g.updateOrbitingOrbs();}finally{delete context.Math.random;}
  assert.equal(g.p.orbs,2);
  assert(!g.p.orbSlots.includes(0));
  assert.equal(g.t.stagger>g.frame,roll<.35);
  g.actionInput('attack',true);
  assert.equal(g.p.orbs,0);
  assert.equal(g.projectiles.filter(q=>q.style==='magOrb').length,2);
 }
});

test('R2 is the unique action on standard and raw DualSense, while R1 taps or charges arrows',()=>{
 for(const mapping of ['standard','']){
  const g=practice('magnetic',220);g.d.hp=g.d.max;g.d.x=g.p.x+138;
  const r2=firePad(g,[7],[],[0,0],mapping);
  assert.equal(g.manipulation.candidate.type,'heldAxe');
  assert.equal(g.chargeGesture,null);firePad(g,[],r2,[0,0],mapping);
  const anchor=g.manipulationPosition();
  ticks(g,15);
  assert.equal(g.d.hasAxe,true);assert.equal(g.disarmStruggling(),true);
  assert.equal(g.manipulationPosition().x,anchor.x);
  assert.equal(g.projectiles.some(q=>q.axe),false);
  ticks(g,1);assert.equal(g.disarmStruggling(),false);
  ticks(g,7);assert.notEqual(g.manipulationPosition().x,anchor.x);
  assert.equal(g.projectiles.some(q=>q.axe),false);
  ticks(g,5);
  assert.equal(g.d.hasAxe,false);
  assert.equal(g.manipulation,null);
  assert.equal(g.projectiles.find(q=>q.axe).speed,43);
  const normal=practice('normal',200);
  const unique=firePad(normal,[7],[],[0,0],mapping);firePad(normal,[],unique,[0,0],mapping);
  assert.equal(normal.p.move,null);
  const r1=firePad(normal,[5],[],[0,0],mapping);firePad(normal,[],r1,[0,0],mapping);
  assert.equal(normal.p.move.id,'shot');
  ticks(normal,40);
  const charge=firePad(normal,[5],[],[0,0],mapping);ticks(normal,60);firePad(normal,[],charge,[0,0],mapping);
  assert.equal(normal.p.move.id,'power');
 }
});

test('Magnetic Manipulation catches a flying axe and redirects it to its original owner',()=>{
 const g=practice('magnetic',550);g.d.hp=g.d.max;g.d.x=g.p.x+310;
 assert(g.dwarfMove('throw'));ticks(g,31);
 const original=g.projectiles.find(q=>q.style==='dwarfAxe');
 assert(original);
 g.actionInput('unique',true);assert.equal(g.manipulation.candidate.object,original);
 const x=original.x;ticks(g,22);assert.equal(original.x,x);
 g.actionInput('unique',false);ticks(g,1);
 assert(!g.projectiles.includes(original));
 assert.equal(g.projectiles.find(q=>q.axe).target,g.d);
 ticks(g,15);assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Magnetic Axe Return'));
 assert.equal(g.d.elements?.magnetic,undefined);
});

test('Holding unique action can select armor, hold it rigid and throw it, or draw and fire metal scrap',()=>{
 const g=practice('magnetic',440);g.d.hp=g.d.max;g.d.x=g.p.x+280;
 const metal={x:g.p.x+132,y:0,kind:'metal'};g.looseObjects=[metal];
 let held=firePad(g,[7]);assert.equal(g.manipulation.candidate.object,metal);
 held=firePad(g,[7,15],held);assert.equal(g.manipulation.candidate.type,'heldAxe');
 held=firePad(g,[7],held);held=firePad(g,[7,15],held);assert.equal(g.manipulation.candidate.type,'armor');
 ticks(g,18);
 assert(g.d.manipulated&&g.d.y>77&&g.d.move===null);
 firePad(g,[],held);ticks(g,1);assert(g.d.magneticCarry&&!g.d.manipulated);
 ticks(g,25);assert(!g.d.magneticCarry);assert(g.d.hasAxe);
 assert(g.timeline.some(h=>h.who==='troll'&&h.move==='Magnetic Armor Throw'));
 g.actionInput('unique',true);assert.equal(g.manipulation.candidate.object,metal);
 ticks(g,16);assert(g.manipulationPosition().x<metal.x);
 g.actionInput('unique',false);ticks(g,1);
 const scrap=g.projectiles.find(q=>q.name==='Magnetic Metal Shot');
 assert(scrap&&scrap.target===g.d);
 assert(!g.looseObjects.includes(metal));
});

test('Reprogramming freezes the guard during the hold and makes it attack enemies on release',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',heroHP:true,trollHP:true});
 g.p.x=1450;g.d.x=1534;g.t.x=1690;
 g.actionInput('unique',true);
 assert.equal(g.manipulation.candidate.type,'robot');
 ticks(g,48);assert(g.d.manipulated);assert.equal(g.d.x,1534);assert.equal(g.d.move,null);
 g.actionInput('unique',false);ticks(g,1);
 assert(g.d.reprogrammed>g.frame&&!g.d.manipulated);
 ticks(g,100);assert(g.timeline.some(h=>h.who==='troll'&&h.move==='Reprogrammed Piston Strike'));
 assert(!g.timeline.some(h=>h.who==='hero'));
 const held=practice('magnetic',410);held.d.hp=held.d.max;held.d.hasAxe=false;held.d.x=held.p.x+180;
 held.actionInput('unique',true);ticks(held,16);held.activate('storm');
 assert(!held.d.manipulated);assert.equal(held.d.y,0);assert.equal(held.manipulation,null);
});

test('Magnetic disarm tether and release follow the raised palm on both facings',()=>{
 const previous=art.magnetic;
 art.magnetic={};
 for(const [pose,width,height] of [['dragon1',182,318],['dodge2',267,300]]){
  art.magnetic[pose]={...ASSETS.magnetic[pose],image:{width,height}};
 }
 try{
  for(const face of [-1,1]){
   const g=practice('magnetic',400);g.p.x=1600;g.d.hp=g.d.max;g.d.x=g.p.x+face*185;g.d.face=-face;
   g.actionInput('unique',true);ticks(g,8);
   const [x,y]=magneticDisarmHand(g,1120),placement=heroPlacement(g,1120);
   assert.equal(placement.pose,'dragon1');
   const expected=effectPoint(placement,164,57);
   assert.equal(x,expected[0]);assert.equal(y,expected[1]);
   assert.equal(Math.sign(x-placement.x),face);
   g.actionInput('unique',false);ticks(g,20);
   const palm=g.effects.find(f=>f.kind==='magPalm');
   const release=heroPlacement(g,0),tip=effectPoint(release,246,65);
   assert.equal(release.pose,'dodge2');
   assert.equal(palm.x,tip[0]);assert.equal(FLOOR-palm.y,tip[1]);
  }
 }finally{art.magnetic=previous;}
});

test('Sunmirror Lake rejects jump routes until Ice form freezes the crossing at the marker',()=>{
 const g=new Glade({start:'lake',ai:'idle'});
 assert.equal(g.room,LAKE.room);
 g.p.x=LAKE.left-4;g.input.x=1;g.input.run=true;
 g.jump();ticks(g,20);g.jump();
 for(let i=0;i<100&&!g.lake.splash;i++)ticks(g,1);
 assert.equal(g.p.x,LAKE.marker);assert(g.lake.splash);assert(!g.lake.crossed);
 g.p.x=LAKE.stone;
 let buttons=firePad(g,[7]);firePad(g,[],buttons);
 assert.equal(g.currentGem(),'ice');assert.equal(g.p.move,null);
 g.p.x=LAKE.marker-40;buttons=firePad(g,[7]);firePad(g,[],buttons);
 assert.equal(g.p.move,null);
 g.p.x=LAKE.marker;buttons=firePad(g,[7]);firePad(g,[],buttons);
 assert.equal(g.p.move.id,'freezeLake');
 ticks(g,LAKE.aim);assert.equal(g.lake.progress,0);
 ticks(g,45);assert(g.lake.progress>.30&&g.lake.progress<.45);
 assert.equal(g.p.x,LAKE.marker);assert(!g.lake.frozen);
 ticks(g,LAKE.duration-LAKE.aim-45);
 assert.equal(g.lake.progress,1);assert(g.lake.frozen);
 g.activate('normal');g.input.x=1;g.input.run=false;ticks(g,290);
 assert(g.p.x>LAKE.right&&g.lake.crossed);assert.equal(g.p.y,0);
 g.reset('lake');assert(!g.lake.frozen&&!g.lake.crossed);
});

test('The lake stops Storm teleport before the far bank and holds the beam on the impact while the ice front spreads outward',()=>{
 const g=new Glade({start:'lake',gem:'storm',gemTime:'unlimited',ai:'idle'});
 g.p.x=LAKE.right-50;g.p.y=70;g.input.x=1;
 g.command('dodge');ticks(g,18);
 assert(g.p.x<LAKE.right&&!g.lake.crossed);
 const previous=art.ice;
 art.ice={hyper2:{...ASSETS.ice.hyper2,image:{width:318,height:265}}};
 try{
  g.reset('lake');g.activate('ice');g.p.x=LAKE.marker;g.actionInput('unique',true);ticks(g,LAKE.aim+27);
  const a=lakeBeamSegment(g,LAKE.room*1120,heroPlacement(g,LAKE.room*1120));
  assert.equal(a.endY,FLOOR);assert(a.x<a.endX&&a.y<a.endY);
  ticks(g,50);
  const b=lakeBeamSegment(g,LAKE.room*1120,heroPlacement(g,LAKE.room*1120));
  assert.equal(a.endX,LAKE.impact-LAKE.room*1120);
  assert.equal(b.endX,a.endX);assert.equal(b.endY,FLOOR);
  const first=lakeIceFront(.2),later=lakeIceFront(.65);
  assert(later[0][0]>first[0][0]);assert(later[30][1]>first[30][1]);
  assert(later[60][0]<first[60][0]);assert(later[90][1]<first[90][1]);
 }finally{art.ice=previous;}
});

test('Distant canopies sway independently while the forest floor and seams stay anchored',()=>{
 for(const scene of GLADE_SCENERY){
  const x=scene.canopy[0][0];
  assert.notEqual(canopyDisplacement(scene,x,40,0),canopyDisplacement(scene,x,40,1.3));
  const [center,,top,base]=scene.distant[0],sample=top+(base-top)*.34;
  assert.notEqual(canopyDisplacement(scene,center,sample,0),canopyDisplacement(scene,center,sample,1.3));
  for(const time of [0,1.3,5.2]){
   assert.equal(Math.abs(canopyDisplacement(scene,x,448,time)),0);
   assert.equal(Math.abs(canopyDisplacement(scene,0,40,time)),0);
  }
 }
});

test('The sixth Ice Wall block catches projectiles at its new height',()=>{
 assert.equal(ICE_WALL_BLOCKS,6);assert.equal(ICE_WALL_HEIGHT,168);
 assert.ok(ASSETS.ice.wallColumn.src.startsWith('data:image/webp;'));
 const g=practice('ice',450);
 assert(g.playerMove('dragon'));ticks(g,g.p.move.def.windows[0].first);
 assert.equal(g.wall.hp,3);
 const axe=y=>({x:g.wall.x-29,y,dir:1,speed:516,vy:0,style:'dwarfAxe',life:10});
 g.projectiles.push(axe(151));ticks(g,1);
 assert.equal(g.wall.hp,2);assert.equal(g.projectiles.length,0);
 g.projectiles.push(axe(ICE_WALL_HEIGHT+1));ticks(g,1);
 assert.equal(g.wall.hp,2);assert.equal(g.projectiles.length,1);
});

test('Idle, walk, and run use consistent scale and grounded contact across all forms',()=>{
 const forms=['normal','earth','ice','fire','storm','magnetic'];
 const old={...art};
 try{
  for(const form of forms){
   const frames=['idle','walk0','walk1','walk2','walk3','run0','run1','run2','run3'];
   art[form]={};
   for(const name of frames){
    let frame=ASSETS[form][name];
    while(frame.alias)frame=ASSETS[form][frame.alias];
    const maxY=Math.max(...frame.support.map(([,y])=>y));
    art[form][name]={...frame,image:{width:318,height:Math.round(maxY)+2}};
   }
   const g=practice(form),idle=heroPlacement(g,0);
   assert.ok(Math.abs(idle.key.scale*idle.key.image.height-166)<1e-9,form);
   for(const face of [-1,1])for(const speed of [165,290]){
    g.p.face=face;
    g.p.speed=speed;
    const heights=[];
    for(let i=0;i<4;i++){
     g.p.distance=i*(speed>250?33:27)+.5;
     const pose=heroPlacement(g,0);
     assert.equal(pose.pose,(speed>250?'run':'walk')+i);
     assert.equal(effectPoint(pose,0,Math.max(...pose.key.support.map(([,y])=>y)))[1],FLOOR);
     heights.push(pose.key.scale*pose.key.image.height);
    }
    assert.ok(Math.max(...heights)-Math.min(...heights)<1e-9,form);
    assert.ok(Math.abs(heights[0]-(speed>250?158:166))<1e-9,form);
   }
  }
 }finally{Object.assign(art,old);}
});

test('Earth flying kicks clear the ground and stay planted through recovery',()=>{
 const form='earth';
 for(const face of [-1,1]){
  const gap=228;
  const g=practice(form,gap);
  g.t.x=g.p.x+face*gap;
  g.p.face=face;
  g.input.x=face;
  g.input.run=true;
  const start=g.p.x;
  assert(g.playerMove('flying'));
  let apex=0;
  const poses=new Set();
  for(let i=0;i<60&&g.p.move.landedAt===undefined;i++){
   ticks(g,1);
   apex=Math.max(apex,g.p.y);
   poses.add(heroKey(g));
  }
  assert.ok(apex>41,form);
  assert.ok((g.p.x-start)*face>65);
  assert.equal(hits(g).length,1);
  assert.ok(poses.has('flying2')&&poses.has('flying3'));
  assert.equal(heroKey(g),'drop3');
  const touchdown=g.p.x;
  for(let i=0;i<15;i++){
   ticks(g,1);
   assert.equal(g.p.x,touchdown);
   assert.equal(g.p.y,0);
   assert.equal(g.p.speed,0);
  }
  assert.equal(g.p.move,null);
  ticks(g,1);
  assert.ok((g.p.x-touchdown)*face>0);
 }
});

test('Hanafubuki uses the specified frame windows, grounded cleave, and exact hitstop',()=>{
 const g=practice('normal',105);
 const sections=[[5,3,8,2],[5,3,8,2],[8,4,12,2],[10,6,10,4],[14,4,24,8]];
 for(const [index,[startup,active,recovery,stop]] of sections.entries()){
  tap(g);
  const m=g.p.move,w=m.def.windows[0];
  assert.equal(m.def.name,'Hanafubuki');
  assert.equal(m.comboIndex,index);
  assert.deepEqual([w.first,w.last-w.first+1,m.def.length-w.last-1],[startup,active,recovery]);
  ticks(g,startup);
  assert.equal(hits(g).length,index+1);
  assert.equal(g.hitstopFrames,stop);
  if(index===4){
   assert.equal(g.p.y,0);
   assert.ok(g.effects.some(f=>f.kind==='hanafubukiImpact'));
   assert.ok(g.hanafubukiImpact);
  }
  const impact=g.frame;
  for(let i=0;i<stop;i++){g.advance();assert.equal(g.frame,impact);}
  g.advance();assert.equal(g.frame,impact+1);
  ticks(g,m.def.length-startup-1);
 }
 assert.equal(g.p.move,null);
 assert.equal(heroKey(g),'idle');
 assert.equal(hits(g).length,5);
});

test('Hanafubuki buffers follow-up presses during the hop and never completes on one tap',()=>{
 const g=practice('normal',105);
 tap(g);ticks(g,43);
 assert.equal(hits(g).length,1);assert.equal(g.p.move,null);
 const chain=practice('normal',105);
 tap(chain);tap(chain);tap(chain);
 ticks(chain,41);assert.equal(chain.p.move.comboIndex,2);assert.ok(chain.p.y>0);
 tap(chain);
 ticks(chain,20);assert.equal(chain.p.move.comboIndex,3);
 tap(chain);ticks(chain,75);
 assert.equal(hits(chain).length,5);
});

test('Sakura Tsumuji supports tap, partial charge, the full cue and interruption',()=>{
 function held(frames){
  const g=practice('normal',105);
  const start=g.p.x,cues=[];g.sound=cue=>cues.push(cue);
  g.actionInput('attack',true);g.input.x=1;g.input.run=true;
  for(let i=0;i<frames;i++)g.advance();
  assert.equal(g.p.x,start);
  assert.equal(g.p.move,null);
  g.input.x=0;g.input.run=false;
  g.actionInput('attack',false);
  return [g,cues];
 }
 const [tap]=held(19);
 assert.equal(tap.p.move.def.name,'Hanafubuki');
 const [partial,partialCues]=held(20);
 assert.equal(partial.p.move.power,0);
 assert.deepEqual(partialCues,['sakuraRelease']);
 const [almost]=held(44);
 assert.ok(almost.p.move.power<1);
 for(const duration of [45,80]){
  const [full,cues]=held(duration);
  assert.equal(full.p.move.def.name,'Sakura Tsumuji');
  assert.equal(full.p.move.power,1);
  assert.deepEqual(cues,['sakuraReady','sakuraRelease']);
 }
 const interrupted=practice('normal');
 interrupted.actionInput('attack',true);ticks(interrupted,30);
 interrupted.applyDamage('hero',6,100,-1,'Enemy hit');
 interrupted.actionInput('attack',false);
 assert.equal(interrupted.p.move,null);
 assert.equal(interrupted.chargeGesture,null);
});
test('Sakura Tsumuji cuts both directions, links the forward kick, and launches at scaled distances',()=>{
 for(const frames of [20,45])for(const direction of [-1,1]){
  const g=practice('normal',92);g.p.x=1680;g.p.face=direction;g.t.x=1680+direction*103;
  g.d.hp=g.d.max;g.d.x=1680-direction*90;
  const origin=g.t.x;
  g.actionInput('attack',true);ticks(g,frames);g.actionInput('attack',false);
  const m=g.p.move;
  assert.equal(m.def.length,40);
  assert.deepEqual(Array.from(m.def.windows,w=>[w.first,w.last]),[[6,9],[16,19]]);
  ticks(g,6);assert.equal(g.hitstopFrames,4);
  assert.equal(g.t.face,direction);
  assert.equal(g.timeline.filter(e=>e.who==='dwarf').length,1);
  for(let i=0;i<4;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  ticks(g,10);assert.equal(g.hitstopFrames,10);
  assert.equal(hits(g).length,2);
  assert.equal(g.d.sakuraFlight,undefined);
  assert.ok(Math.abs(g.t.sakuraFlight.range-(frames===20?302.4:604.8))<1e-9);
  for(let i=0;i<10;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  ticks(g,60);assert.equal(g.t.y,0);
  const dx=(g.t.x-origin)*direction;
  if(frames===20)assert.ok(Math.abs(dx-302.4)<1);
  else assert.ok(dx>410&&dx<604.8);
  assert.equal(g.t.sakuraFlight,null);
 }
});
test('Sakura Tsumuji full launch damages a bystander once and wall-splats before the bounce',()=>{
 const g=practice('normal');g.p.x=1480;g.t.x=1608;g.d.hp=g.d.max;g.d.x=1920;
 g.actionInput('attack',true);ticks(g,45);g.actionInput('attack',false);
 ticks(g,40);
 assert.ok(g.timeline.some(e=>e.who==='dwarf'&&e.move==='Sakura Tsumuji body collision'));
 const events=g.timeline.filter(e=>e.who==='dwarf'&&e.move==='Sakura Tsumuji body collision');
 assert.equal(events.length,1);
 ticks(g,10);
 assert.ok(g.t.sakuraFlight.wall);
 ticks(g,19);
 assert.equal(g.t.sakuraFlight,null);
 assert.equal(g.t.y,0);
});

test('Normal jump has four takeoff frames and a 34-frame arc without auto-attacking',()=>{
 for(const dir of [-1,0,1]){
  const g=practice('normal',400),start=g.p.x;
  g.input.x=dir;g.command('jump');g.input.x=0;
  ticks(g,3);assert.equal(g.p.y,0);
  assert.equal(heroKey(g),dir?'aerial8':'aerial6');
  ticks(g,1);assert.ok(g.p.y>0);
  let air=1,peak=g.p.y;
  while(g.p.y>0&&air<60){ticks(g,1);air++;peak=Math.max(peak,g.p.y);}
  assert.equal(air,34);
  assert.ok(Math.abs(peak-126)<1);
  assert.equal(g.p.move,null);
  assert.equal(hits(g).length,0);
  if(dir)assert.ok((g.p.x-start)*dir>110);else assert.equal(g.p.x,start);
 }
});

test('Rakka strikes after five frames, hits a standing or airborne enemy and has one attack per jump',()=>{
 for(const y of [0,55]){
  const g=practice('normal',108);g.t.y=y;
  g.command('jump');ticks(g,14);
  if(y){g.t.y=55;g.t.vy=95;}
  g.actionInput('attack',true);g.actionInput('attack',false);
  const m=g.p.move,w=m.def.windows[0];
  assert.equal(m.def.name,'Rakka');assert.deepEqual([w.first,w.last],[5,8]);
  ticks(g,4);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(hits(g).length,1);assert.equal(g.hitstopFrames,3);
  assert.equal(heroKey(g),'aerial0');
  for(let i=0;i<3;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  tap(g);
  while(g.p.y>0)ticks(g,1);
  assert.equal(m.landingRecovery,3);
  assert.equal(hits(g).length,1);
 }
 const g=practice('normal',120);g.command('jump');ticks(g,30);tap(g);
 while(g.p.y>0)ticks(g,1);
 assert.equal(g.p.move.landingRecovery,6);
 const late=practice('normal',120);late.command('jump');ticks(late,35);tap(late);
 assert.equal(late.p.move,null);
});

test('Ōka Geri knocks down on heel contact and changes landing on a whiff',()=>{
 for(const hit of [true,false]){
  const g=practice('normal',hit?211:535);
  g.input.x=1;g.command('jump');g.input.x=0;
  ticks(g,22);tap(g);
  const m=g.p.move,w=m.def.windows[0];
  assert.equal(m.def.name,'Ōka Geri');assert.deepEqual([w.first,w.last],[6,11]);
  ticks(g,5);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(hits(g).length,hit?1:0);
  if(hit){
   assert.equal(g.hitstopFrames,4);assert.equal(hits(g)[0].knocked,true);
   assert.equal(g.t.down-g.frame,49);assert.equal(g.t.downDir,1);
   for(let i=0;i<4;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  }
  tap(g);
  while(g.p.y>0)ticks(g,1);
  assert.equal(m.landingRecovery,hit?4:10);
  assert.equal(heroKey(g),hit?'aerial10':'aerial11');
  const landed=g.p.x;g.input.x=1;
  ticks(g,m.landingRecovery);assert.equal(g.p.x,landed);
  assert.equal(g.p.move,null);
  assert.equal(hits(g).length,hit?1:0);
  if(hit){
   assert.ok(g.t.down>g.frame);assert.equal(g.trollMove('swing'),false);
   ticks(g,50);assert.equal(g.t.y,0);assert.ok(g.t.down<=g.frame);
  }else assert.equal(g.t.down,0);
 }
});

test('Normal double jump tucks and exceeds the single-jump apex while retaining the jump direction',()=>{
 const g=practice('normal',500),start=g.p.x;
 g.input.x=-1;g.command('jump');g.input.x=0; ticks(g,20);
 g.command('jump');assert.ok(g.p.double);assert.equal(heroKey(g),'jump1');
 let peak=g.p.y;
 for(let i=0;i<80&&g.p.y>0;i++){ticks(g,1);peak=Math.max(peak,g.p.y);}
 assert.ok(peak>132);assert.ok(g.p.x<start);assert.equal(g.p.y,0);
});

test('Hien Zan starts on a run press and cannot repeat until a fresh run',()=>{
 const g=practice('normal',580);
 assert.equal(g.playerMove('flying'),false);
 g.input.x=1;assert.equal(g.playerMove('flying'),false);
 g.input.run=true;ticks(g,3);assert.ok(g.p.speed>250);
 g.actionInput('attack',true,'controller');
 const move=g.p.move;
 assert.equal(move.def.name,'Hien Zan');
 assert.equal(move.start,g.frame);
 g.actionInput('attack',false,'controller');
 const start=g.p.x,w=move.def.windows[0];
 assert.deepEqual([w.first,w.last,move.def.length],[8,15,38]);
 ticks(g,8);assert.ok(g.p.y>20);
 ticks(g,7);assert.equal(g.p.y,0);
 const landing=g.p.x;
 assert.ok(landing-start>222&&landing-start<240);
 ticks(g,23);
 assert.equal(g.p.move,null);
 assert.ok(g.p.x-landing>154&&g.p.x-landing<177);
 tap(g);assert.equal(g.p.move,null);
 g.input.run=false;g.input.x=0;ticks(g,1);
 g.input.run=true;g.input.x=1;tap(g);
 assert.equal(g.p.move.def.name,'Hien Zan');
});
test('Hien Zan knocks down each enemy in the frontal sweep once and holds six impact frames',()=>{
 for(const face of [-1,1]){
  const g=practice('normal',203);
  g.p.x=1610;g.t.x=1610+face*201;g.d.x=1610+face*228;g.d.hp=g.d.max;
  g.input.x=face;g.input.run=true;tap(g);
  ticks(g,10);
  const hits=g.timeline.filter(h=>h.move==='Hien Zan');
  assert.equal(hits.length,2);
  assert.ok(hits.every(hit=>hit.knocked));
  assert.equal(g.t.downDir,face);assert.equal(g.d.downDir,face);
  assert.equal(g.hitstopFrames,6);
  for(let i=0;i<6;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  ticks(g,30);
  assert.equal(g.timeline.filter(h=>h.move==='Hien Zan').length,2);
  assert.ok(g.t.down>g.frame&&g.d.down>g.frame);
 }
 const g=practice('normal',302);
 g.t.x=g.p.x-75;g.input.x=1;g.input.run=true;tap(g);ticks(g,40);
 assert.equal(hits(g).length,0);
});

test('Tenkū Hanagiri rises vertically, links all three close hits, and leaves 30 recovery frames',()=>{
 for(const face of [-1,1]){
  const g=practice('normal',69),x=g.p.x;
  g.p.face=face;g.t.x=x+face*69;
  g.command('special');
  const move=g.p.move;
  assert.equal(move.def.name,'Tenkū Hanagiri');
  assert.deepEqual(Array.from(move.def.windows,w=>w.first),[5,9,14]);
  assert.equal(move.def.length,50);
  ticks(g,4);assert.equal(g.p.y,0);assert.equal(hits(g).length,0);
  for(const [index,[wait,stop]] of [[1,2],[4,3],[5,12]].entries()){
   ticks(g,wait);
   assert.equal(hits(g).length,index+1);
   assert.equal(hits(g).at(-1).knocked,index===2);
   assert.equal(g.hitstopFrames,stop);
   const frame=g.frame;
   for(let i=0;i<stop;i++){g.advance();assert.equal(g.frame,frame);}
  }
  assert.equal(g.p.y,145);assert.equal(g.p.x,x);
  assert.ok(g.t.vy>420);assert.ok(g.t.down>g.frame);
  ticks(g,5);assert.equal(g.p.y,145);
  ticks(g,1);assert.equal(g.frame-move.start,20);assert.equal(g.p.y,145);
  ticks(g,29);assert.equal(g.p.move,move);assert.equal(g.p.y,0);assert.equal(g.p.x,x);
  ticks(g,1);assert.equal(g.p.move,null);
  ticks(g,21);
  assert.equal(g.t.y,0);assert.equal(g.t.tenkuLaunch,null);
  assert.ok((g.t.x-(x+face*69))*face>110);
 }
});
test('Tenkū Hanagiri is invincible through hit two and only the finisher reaches a distant target',()=>{
 const g=practice('normal',149);
 g.command('special');
 assert.equal(g.applyDamage('hero',10,0,-1,'Enemy'),false);
 ticks(g,9);
 assert.equal(g.applyDamage('hero',10,0,-1,'Enemy'),false);
 assert.equal(hits(g).length,0);
 ticks(g,5);assert.equal(hits(g).length,1);assert.equal(hits(g)[0].knocked,true);
 const vulnerable=practice('normal',500);vulnerable.command('special');ticks(vulnerable,10);
 assert.equal(vulnerable.applyDamage('hero',10,0,-1,'Enemy'),true);
 assert.equal(vulnerable.p.move,null);
 const far=practice('normal',280);far.command('special');ticks(far,49);
 assert.equal(hits(far).length,0);assert.equal(far.hitstopFrames,0);assert.ok(far.p.move);
 ticks(far,1);assert.equal(far.p.move,null);
});
test('Tenkū Hanagiri knocks down a jumping enemy on the early hit and leaves aerial special intact',()=>{
 const g=practice('normal',72);g.command('special');ticks(g,4);
 g.t.y=77;g.t.vy=220;ticks(g,1);
 assert.equal(hits(g).length,1);assert.ok(hits(g)[0].knocked);
 assert.ok(g.t.down>g.frame);assert.ok(g.t.vy<0);
 const air=practice('normal',85);
 air.command('jump');ticks(air,12);air.command('special');
 assert.equal(air.p.move.id,'spin');
 const forward=practice('normal',85);
 forward.input.x=1;forward.command('special');assert.equal(forward.p.move.id,'hyper');
});

test('Shidare Zakura holds its air startup, confirms the kick, and lands with 16 frames of recovery',()=>{
 for(const dir of [-1,1]){
  const g=practice('normal',105);g.p.x=dir===1?1380:1980;g.p.face=dir;
  g.t.x=g.p.x+dir*115;const origin=g.t.x;
  g.d.x=origin+dir*329;g.d.hp=g.d.max;
  assert.equal(g.playerMove('spin'),false);
  g.command('jump');ticks(g,20);
  const x=g.p.x,y=g.p.y;g.command('special');
  const move=g.p.move;assert.equal(move.def.name,'Shidare Zakura');
  ticks(g,9);assert.equal(g.p.y,y);assert.equal(g.p.x,x);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(hits(g).length,1);assert.equal(g.hitstopFrames,6);
  assert.equal(move.kickTarget,g.t);
  for(let i=0;i<6;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  ticks(g,3);assert.equal(hits(g).length,1);
  ticks(g,1);assert.equal(hits(g).length,2);assert.equal(g.hitstopFrames,14);
  assert.equal(hits(g)[1].knocked,true);assert.ok(g.p.y>move.kickY);
  assert.equal(g.t.sakuraFlight.range,1120*2/3*.68);
  for(let i=0;i<14;i++){const f=g.frame;g.advance();assert.equal(g.frame,f);}
  ticks(g,21);
  assert.equal(g.p.y,0);assert.equal(move.recovery,16);
  const landingX=g.p.x;
  g.input.x=dir;ticks(g,16);assert.equal(g.p.move,null);assert.equal(g.p.x,landingX);
  ticks(g,12);assert.equal(g.t.y,0);assert.ok(Math.abs((g.t.x-origin)*dir-1120*2/3*.68)<1);
  assert.equal(g.timeline.filter(e=>e.who==='dwarf'&&e.move==='Shidare Zakura body collision').length,1);
 }
});
test('Shidare Zakura whiffs with ground shock and 28 frames of planted recovery',()=>{
 const g=practice('normal',420);
 g.command('jump');ticks(g,20);g.command('special');
 const m=g.p.move;ticks(g,10);
 assert.ok(g.p.y<130);
 while(m.landedAt===undefined)ticks(g,1);
 assert.equal(m.kickAt,undefined);assert.equal(m.recovery,28);
 assert.equal( g.p.y,0);assert.equal(g.hitstopFrames,0);
 assert.ok(g.effects.some(f=>f.kind==='shidareGround'));
 assert.ok(!g.effects.some(f=>f.kind==='shidareCrescents'));
 const touchdown=g.p.x;g.input.x=1;ticks(g,27);
 assert.equal(g.p.move,m);assert.equal(g.p.x,touchdown);
 ticks(g,1);assert.equal(g.p.move,null);assert.equal(g.p.x,touchdown);
 assert.equal(hits(g).length,0);
});

test('Shidare Zakura recovery matches Normal Reina’s standing scale',()=>{
 const frames=Array.from({length:12},(_,i)=>ASSETS.normal['shidare'+i]);
 const recover=frames[9];
 const standingHeight=recover.support[0][1]*recover.scale*1.10;
 assert.ok(Math.abs(standingHeight-166)<3);
 assert.ok(Math.max(...frames.map(f=>f.scale))-Math.min(...frames.map(f=>f.scale))<.03);
});
test('Hanabi has planted 20F/50F charge thresholds, a 12F throw, 24F recovery and hurt cancellation',()=>{
 for(const frames of [19,20,49,50]){
  const g=practice('fire',550),sounds=[];
  const x=g.p.x;
  g.sound=cue=>sounds.push(cue);g.input.x=1;
  g.actionInput('attack',true);g.input.run=true;
  for(let i=0;i<frames;i++)g.advance();
  assert.equal(g.p.x,x);assert.equal(g.p.move,null);
  assert.equal(sounds.filter(cue=>cue==='hanabiReady').length,frames===50?1:0);
  g.input.x=0;g.input.run=false;g.actionInput('attack',false);
  if(frames===19){assert.equal(g.p.move.def.name,'Enbu');continue;}
  assert.equal(g.p.move.def.name,'Hanabi');
  assert.equal(g.p.move.power,(frames-20)/30);
  ticks(g,11);assert.equal(g.projectiles.length,0);
  ticks(g,1);assert.equal(g.projectiles[0]?.style,'hanabiBomb');
  ticks(g,23);assert.equal(g.p.move?.id,'charge');
  ticks(g,1);assert.equal(g.p.move,null);
 }
 const interrupted=practice('fire',150);
 interrupted.actionInput('attack',true);ticks(interrupted,32);
 interrupted.applyDamage('hero',8,82,-1,'Enemy attack');
 interrupted.actionInput('attack',false);ticks(interrupted,50);
 assert.equal(interrupted.chargeGesture,null);
 assert(!interrupted.projectiles.some(q=>q.style==='hanabiBomb'));
});
test('Hanabi arcs to the ground over charge-scaled distances and scatters four or eight matching fragments',()=>{
 for(const [held,dir,count,blue] of [[20,1,4,false],[50,-1,8,true]]){
  const g=practice('fire');
  g.t.hp=0;g.p.x=dir===1?1380:1980;g.p.face=dir;
  if(blue){g.p.infernal=1000;g.p.infernalNext=1000;}
  g.actionInput('attack',true);ticks(g,held);g.actionInput('attack',false);ticks(g,12);
  const bomb=g.projectiles[0],x=bomb.x,y=bomb.y,launchFrame=g.frame;
  ticks(g,14);assert(bomb.y>y);assert((bomb.x-x)*dir>0);
  for(let i=0;i<80&&bomb.life>0;i++)g.advance();
  const blast=g.effects.find(f=>f.kind==='hanabiBlast');
  assert.equal(blast.y,0);
  assert.equal(blast.blue,blue);
  assert(Math.abs((blast.x-x)*dir-1120*(held===50?2:1)/3)<1);
  assert.equal(blast.start-launchFrame,held===50?55:40);
  assert.equal(blast.radius,held===50?106:57);
  assert.equal(g.projectiles.filter(q=>q.style==='hanabiFragment'&&q.blue===blue).length,count);
  assert.equal(g.hitstopFrames,8);
  const stopped=g.frame;
  for(let i=0;i<8;i++)g.advance();
  assert.equal(g.frame,stopped);assert.equal(g.hitstopFrames,0);
  g.advance();assert.equal(g.frame,stopped+1);
 }
});
test('Hanabi direct contact knocks down, burns, and limits fragment hits per enemy',()=>{
 const g=practice('fire',340);g.p.x=1500;g.t.x=1840;
 g.d.hp=g.d.max;g.d.x=1845;
 g.actionInput('attack',true);ticks(g,20);g.actionInput('attack',false);
 for(let i=0;i<100&&!hits(g).length;i++)g.advance();
 assert.equal(hits(g)[0]?.move,'Hanabi');
 assert.equal(hits(g)[0]?.knocked,true);
 assert(g.t.fireBurn.until>g.frame);
 let fragmentStop=false;
 for(let i=0;i<68;i++){
  const prior=g.timeline[0];g.advance();
  if(g.timeline[0]!==prior&&g.timeline[0]?.move==='Hanabi Fragment')fragmentStop ||= g.hitstopFrames===2;
 }
 assert(fragmentStop);
 for(const enemy of ['troll','dwarf'])
  assert(g.timeline.filter(e=>e.who===enemy&&e.move==='Hanabi Fragment').length<=2);
});

test('Hyakka Ryōran confirms one target, then applies nine thrusts, a finisher and a standing pushback',()=>{
 for(const dir of [-1,1]){
  const g=practice('normal');
  g.p.x=1610;g.t.x=1610+dir*245;g.d.x=g.t.x+dir*12;g.d.hp=g.d.max;
  g.input.x=dir;tap(g,'special');g.input.x=0;
  const m=g.p.move;
  assert.equal(m.def.name,'Hyakka Ryōran');
  ticks(g,7);assert.equal(g.p.x,1610);assert.equal(hits(g).length,0);
  ticks(g,1);assert.equal(g.p.x,1610+dir*16.325);
  while(m.confirmAt===undefined&&g.frame<24)g.advance();
  assert.equal(m.target,g.t);assert.equal(hits(g).length,1);consumeHitstop(g,4);
  const plant=g.p.x,target=g.t.x;
  const verifyTip=()=>{
   const spark=g.effects.find(f=>f.kind==='hyakkaTip'&&f.start===g.frame);
   assert.ok(spark);
   const asset=ASSETS.normal[heroKey(g)],scale=asset.scale*1.1;
   const tip=asset.sword.slice(2);
   assert.ok(Math.abs(spark.x-plant-dir*(tip[0]-asset.px)*scale)<1e-8);
   assert.ok(Math.abs(spark.y-(Math.max(...asset.support.map(([,y])=>y))-tip[1])*scale)<1e-8);
  };
  verifyTip();
  for(let i=0;i<9;i++){
   for(let f=0;f<4;f++)g.advance();
   assert.equal(hits(g).length,2+i);assert.equal(g.p.x,plant);assert.equal(g.t.x,target);
   verifyTip();consumeHitstop(g,1);
  }
  ticks(g,7);verifyTip();consumeHitstop(g,6);assert.equal(hits(g).at(-1).damage,22);
  ticks(g,9);consumeHitstop(g,4);
  assert.equal(hits(g).at(-1).knocked,false);assert.equal(g.t.down,0);assert.ok(g.p.y>0);
  ticks(g,11);const landed=g.p.x;assert.equal(g.p.y,0);
  ticks(g,13);assert.equal(g.p.x,landed);assert.equal(g.p.move,m);
  ticks(g,1);assert.equal(g.p.move,null);
  assert.ok((g.t.x-g.p.x)*dir>325);assert.equal(g.d.hp,g.d.max);
 }
});

test('A missed Hyakka Ryōran has 24 frames of recovery and an interrupted flurry cannot deal more hits',()=>{
 const g=practice('normal',410),x=g.p.x;
 g.input.x=1;tap(g,'special');g.input.x=0;
 const m=g.p.move;
 ticks(g,24);assert.ok(Math.abs(g.p.x-x+102-.8*(352+102))<1e-8);assert.equal(g.frame-m.landedAt,0);
 assert.equal(g.effects.filter(f=>f.kind==='hyakkaTip').length,1);
 ticks(g,23);assert.equal(g.p.move,m);assert.equal(m.target,undefined);assert.equal(hits(g).length,0);
 ticks(g,1);assert.equal(g.p.move,null);
 const interrupted=practice('normal',220);
 interrupted.input.x=1;tap(interrupted,'special');interrupted.input.x=0;
 ticks(interrupted,16);assert.ok(hits(interrupted).length>=1);
 const hp=interrupted.t.hp;
 interrupted.applyDamage('hero',9,120,-1,'Enemy attack');
 ticks(interrupted,100);assert.equal(interrupted.t.hp,hp);
 const earth=practice('earth');earth.input.x=1;tap(earth,'special');
 assert.equal(earth.p.move.def.name,'Hyper Slashes + Thrust');
});

test('Hyōka builds frost over four timed taps, breaks the freeze for bonus damage, and chills a bystander',()=>{
 for(const dir of [-1,1]){
  const g=practice('ice',120);g.p.x=1615;g.p.face=dir;g.t.x=1615+dir*122;
  g.d.hp=g.d.max;g.d.x=g.t.x+dir*94;
  const data=[[6,3,10,3],[7,4,12,4],[9,5,14,6],[12,4,24,14]];
  for(let i=0;i<4;i++){
   tap(g);const m=g.p.move,w=m.def.windows[0];
   assert.equal(m.def.name,'Hyōka');
   const [startup,active,recovery,stop]=data[i];
   assert.equal(w.first,startup);assert.equal(w.last-w.first+1,active);assert.equal(m.def.length-w.last-1,recovery);
   ticks(g,startup);
   assert.equal(hits(g).length,i+1);consumeHitstop(g,stop);
   assert(g.t.hyokaChillUntil>g.frame);
   assert.equal(g.t.hyokaFrost.stage,i===3?1:i+1);
   if(i===2){assert.equal(g.t.frozenUntil-g.frame,60);assert.equal(g.t.move,null);}
   if(i===3){
    assert.equal(g.t.frozenUntil,0);assert.equal(hits(g).at(-1).damage,41.8);
    assert.equal(hits(g).at(-1).knocked,true);
    assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Hyōka Shards'&&h.damage===7.7&&!h.knocked));
    assert(g.d.hyokaChillUntil>g.frame);
    assert(g.effects.some(f=>f.kind==='hyokaBreak'&&f.finisher));
   }
   ticks(g,m.def.length-startup);
  }
  assert(g.t.down>g.frame);assert.equal(g.p.y,0);
 }
});
test('Tōketsu expires after 60 frames with a small shatter; resistant enemies only take the weapon hits',()=>{
 for(const resistant of [false,true]){
  const g=practice('ice',112);
  if(resistant)g.t.resistances=['ice'];
  for(let i=0;i<2;i++){tap(g);ticks(g,g.p.move.def.length);}
  tap(g);ticks(g,9);
  const x=g.t.x,frame=g.frame;
  ticks(g,59);assert.equal(g.t.x,x);
  assert.equal(g.t.frozenUntil,resistant?0:frame+60);
  assert.equal(g.effects.some(f=>f.kind==='hyokaBreak'),false);
  ticks(g,1);assert.equal(g.t.frozenUntil,0);
  assert.equal(g.effects.some(f=>f.kind==='hyokaBreak'&&!f.finisher),!resistant);
  assert.equal(g.t.down,0);
 }
});
test('Hyōka chill slows an enemy attack clock without duplicating its throw',()=>{
 const g=practice('ice',109);
 g.d.hp=g.d.max;g.d.x=g.p.x+360;
 g.chillHyoka(g.d);
 assert(g.dwarfMove('throw'));const m=g.d.move;
 const release=m.def.windows[0].first;
 ticks(g,release);assert(m.chillHeld>0);assert.equal(g.projectiles.length,0);
 ticks(g,release);assert.equal(g.projectiles.filter(q=>q.style==='dwarfAxe').length,1);
});

test('Refreezing a target within ten seconds shortens each Ice freeze by 30% without compounding',()=>{
 const g=practice('ice',110);
 const applyTōketsu=()=>{
  for(let i=0;i<2;i++){tap(g);ticks(g,g.p.move.def.length);}
  tap(g);ticks(g,9);
  return g.t.frozenUntil-g.frame;
 };
 assert.equal(applyTōketsu(),60);
 ticks(g,76);
 assert.equal(applyTōketsu(),42);
 assert.equal(g.t.hyokaFrost.until,g.t.frozenUntil);
 ticks(g,60);
 assert.equal(applyTōketsu(),42);
 ticks(g,610);
 assert.equal(applyTōketsu(),60);
});
test('Refreeze history carries across Ice moves and is tracked separately for each enemy',()=>{
 const g=practice('ice',110),previous=context.Math.random;
 g.d.hp=g.d.max;g.d.x=g.p.x+360;
 context.Math.random=()=>0;
 try{
  g.applyDamage('troll',6,0,1,'Freezing Ray',0,'ice');
  assert.equal(g.t.frozenUntil-g.frame,180);
  ticks(g,192);
  for(let i=0;i<2;i++){tap(g);ticks(g,g.p.move.def.length);}
  tap(g);ticks(g,9);assert.equal(g.t.frozenUntil-g.frame,42);
  ticks(g,55);
  g.applyDamage('troll',6,0,1,'Power Ice Arrows',0,'ice');
  assert.equal(g.t.frozenUntil-g.frame,126);
  g.applyDamage('dwarf',6,0,1,'Power Ice Arrows',0,'ice');
  assert.equal(g.d.frozenUntil-g.frame,180);
  ticks(g,600);
  g.applyDamage('troll',6,0,1,'Freezing Ray',0,'ice');
  assert.equal(g.t.frozenUntil-g.frame,180);
 }finally{context.Math.random=previous;}
});

test('Full freeze and shatter render Ice Wall texture on trolls, dwarves, and Clockwork Guards',()=>{
 const old={ice:art.ice,troll:art.troll,dwarf:art.dwarf},previous=context.document;
 const wall={width:204,height:672},body={width:101,height:179},sprite={image:body,px:50,py:176,scale:1};
 const gradient={addColorStop(){}};
 let samples=0;
 const canvas=new Proxy({},{
  get(_,key){
   if(key==='drawImage')return image=>{if(image===wall)samples++;};
   if(key==='createRadialGradient'||key==='createLinearGradient')return ()=>gradient;
   return ()=>{};
  }
 });
 context.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})})})};
 art.ice={wallColumn:{image:wall}};art.troll={idle:sprite};art.dwarf={idle:sprite};
 try{
  for(const kind of ['troll','dwarf','machine']){
   for(const source of [{id:'charge',form:'ice'},{id:'hyper',form:'ice'},{id:'power',form:'ice'}]){
    const g=new Glade({gem:'ice',start:'arena',ai:'idle',practiceEnemy:kind});
    const enemy=kind==='troll'?g.t:g.d;
    g.applyIceFreeze(enemy,180,source);
    samples=0;paintEnemy(canvas,g,1120,enemy);assert(samples>=4,kind+' '+source.id);
    g.shatterIce(1,enemy);
    const shatter=g.effects.find(f=>f.kind==='iceShatter');
    samples=0;paintIceShatter(canvas,120,FLOOR,shatter,.23);assert(samples>=30);
   }
  }
 }finally{
  Object.assign(art,old);context.document=previous;
 }
});
