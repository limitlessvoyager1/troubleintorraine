const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const externalScripts=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), match =>
 fs.readFileSync(path.join(__dirname,'../dist',match[1]),'utf8'));
const script=externalScripts.join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
const flameCanvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};
vm.runInNewContext(script.split("const $=q=>")[0]+
 '\nthis.gladeAPI={tickFrostBear,bearMaulCel,frostBeastMove,sneezeFrame,REINA_TRANSFORM,SNEEZE,heroKey,REINA_REST,art,wolverineCel,beginFrostMove,frostCritterArtFrame,frostReinaInPairedSheet,FROST_ATLAS,frostCritterAtlasFrame,frostCritterPose,FROST_WOLVERINE,FROST_BEAR,ruinsLocal,flameBirdPlan,flameBirdReadReina,HERO_LAUNCHER_ARMS,Glade,readPad,magneticSword,heroKey,heroPlacement,spriteBottom,playerDefinition,paintElementHits,paintEnemy,paintIceShatter,formAura,art,ASSETS,FLOOR,iceRaySegment,effectPoint,magneticDisarmHand,trollKey,LAKE,lakeBeamSegment,lakeIceFront,canopyDisplacement,GLADE_SCENERY,ICE_WALL_BLOCKS,ICE_WALL_HEIGHT,TATSUMAKI,MAG_JUMP,kusabiGroundSpriteY,RUINS,RUINS_AREAS,ruinsWorld,paint,makeSpirit,startSpiritMove,beginSpiritPossession,spiritPlayerHit,updateSpiritProjectiles,spiritUntouchable,spiritShotGlow,SPIRIT,awakeGuardian,startGuardianAttack,STATUE_GUARDIAN,guardianPose,renderEnemyBehindHero,guardianLimitReina,guardianTravel,GUARDIAN_BODY};',context);
vm.runInContext('frostBearManifest='+fs.readFileSync(path.join(__dirname,'../dist/assets/frost-bear/manifest.json'),'utf8'),context);
const {Glade,readPad,magneticSword,heroKey,heroPlacement,spriteBottom,playerDefinition,paintElementHits,paintEnemy,paintIceShatter,formAura,art,ASSETS,FLOOR,iceRaySegment,effectPoint,magneticDisarmHand,trollKey,LAKE,lakeBeamSegment,lakeIceFront,canopyDisplacement,GLADE_SCENERY,ICE_WALL_BLOCKS,ICE_WALL_HEIGHT,TATSUMAKI,MAG_JUMP,kusabiGroundSpriteY}=context.gladeAPI;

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
function untilKugutsu(g,phase,step=0,age=0){
 for(let f=0;f<250;f++){
  const b=g.kugutsu?.remote;
  if(b?.phase===phase&&b.step===step&&g.frame-b.since>=age)return b;
  g.tick();
 }
 assert.fail('Kugutsu never entered '+phase+' '+step);
}
test('Kugutsu Sanren homes through a wall, uses both cancel windows and docks after three distinct hits',()=>{
 const g=practice('magnetic',-280);g.p.face=1;g.d.hp=g.d.max;g.d.x=g.p.x+415;
 g.wall={x:g.p.x-155,hp:3,until:300,dir:0};
 tap(g);assert.equal(g.p.face,-1);assert.equal(g.p.move.target,g.t);
 ticks(g,13);assert.equal(magneticSword(g).outbound,false);
 ticks(g,1);assert.equal(g.kugutsu.remote.phase,'flight');
 g.t.x-=25;
 untilKugutsu(g,'strike',0,6);assert.equal(hits(g)[0].move,'Tsuki');assert.equal(g.hitstopFrames,5);
 tap(g);assert.equal(g.kugutsu.remote.step,0);
 untilKugutsu(g,'strike',0,13);tap(g);assert.equal(g.kugutsu.remote.step,1);
 untilKugutsu(g,'strike',1,15);tap(g);assert.equal(g.kugutsu.remote.step,2);
 untilKugutsu(g,'strike',2,10);assert.equal(g.hitstopFrames,10);
 assert.deepEqual(Array.from(hits(g),h=>[h.move,h.damage,h.knocked]),[
  ['Tsuki',11,false],['Gyaku-giri',12.1,false],['Kabuto-wari',14.3,true]]);
 assert.equal(g.timeline.some(h=>h.who==='dwarf'),false);assert.equal(g.wall.hp,3);
 ticks(g,80);assert.equal(g.kugutsu,null);assert.equal(g.p.move,null);
 assert.equal(Boolean(magneticSword(g).outbound),false);
});
test('Kugutsu holds only the selected target, retargets a defeated enemy, and recalls if no follow-up is pressed',()=>{
 const g=practice('magnetic',200);g.d.hp=g.d.max;g.d.x=g.p.x+418;
 g.t.hp=11;tap(g);
 untilKugutsu(g,'strike',0,13);
 assert.equal(g.t.hp,0);assert.equal(g.d.hp,g.d.max);
 tap(g);assert.equal(g.p.move.target,g.d);assert.equal(g.kugutsu.remote.phase,'flight');
 untilKugutsu(g,'strike',1,8);
 assert.equal(g.timeline.find(h=>h.who==='dwarf').move,'Gyaku-giri');
 ticks(g,120);
 assert(!g.kugutsu);assert.equal(g.timeline.filter(h=>h.who==='dwarf').length,1);
 const empty=practice('magnetic',200);empty.t.hp=0;tap(empty);
 untilKugutsu(empty,'strike',0,6);
 assert.ok(magneticSword(empty).x-empty.p.x>200);
 ticks(empty,90);assert.equal(empty.kugutsu,null);assert.equal(hits(empty).length,0);
});
test('Kugutsu holds an aerial target in place and applies 50% machine weakness and a finisher shutdown',()=>{
 const flying=new Glade({gem:'magnetic',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne',trollHP:true});
 flying.t.hp=0;flying.d.x=flying.p.x+330;
 tap(flying);untilKugutsu(flying,'strike',0,6);
 const y=flying.d.y;assert.ok(y>65);
 untilKugutsu(flying,'strike',0,13);assert.equal(flying.d.y,y);
 tap(flying);untilKugutsu(flying,'strike',1,15);tap(flying);untilKugutsu(flying,'strike',2,10);
 ticks(flying,17);assert.equal(flying.d.y,0);assert.ok(flying.d.down>flying.frame);
 const g=new Glade({gem:'magnetic',start:'arena',gemTime:'unlimited',ai:'idle',practiceEnemy:'machine',trollHP:true});
 g.t.hp=0;g.d.x=g.p.x+335;tap(g);
 untilKugutsu(g,'strike',0,13);tap(g);untilKugutsu(g,'strike',1,15);tap(g);untilKugutsu(g,'strike',2,10);
 assert.equal(g.d.kugutsuShutdown-g.frame,30);
 assert.deepEqual(Array.from(g.timeline.filter(h=>h.who==='dwarf').reverse(),h=>h.damage),[16.5,18.15,21.45]);
});
test('Reina can only walk at half speed while the sword is out and must wait for an interrupted return',()=>{
 const g=practice('magnetic',495);tap(g);
 untilKugutsu(g,'flight');g.input.x=1;g.input.run=true;
 const x=g.p.x,y=g.p.y;ticks(g,6);assert.ok(Math.abs(g.p.x-x-8.2)<.00001);
 for(const cmd of ['dodge','jump','special','shot','unique'])g.actionInput(cmd,true);
 assert.equal(g.p.move.def.name,'Kugutsu Sanren');assert.equal(g.p.y,y);assert(!g.manipulation);
 const sword=magneticSword(g);
 g.applyDamage('hero',6,100,-1,'Enemy hit');
 assert.equal(g.p.move,null);assert.equal(g.kugutsu.remote.phase,'drift');assert.equal(magneticSword(g).linked,false);
 ticks(g,1);const drift=magneticSword(g);assert.ok(Math.abs(Math.hypot(sword.x-drift.x,sword.y-drift.y)-1120/48)<.000001);
 assert.equal(g.playerMove('shot'),false);
 ticks(g,80);assert(!g.kugutsu);assert.ok(g.playerMove('shot'));assert.equal(hits(g).length,0);
});
test('Holding Attack does not strike until release and form-specific arrow thresholds apply',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);
  g.actionInput('attack',true,'controller');ticks(g,59);
  assert.equal(g.p.move,null,form);assert.equal(hits(g).length,0,form);
  assert.equal(g.visualFrame-g.chargeGesture.start,59,form);
  ticks(g,1);g.actionInput('attack',false,'controller');
  assert.equal(g.p.move.id,'charge',form);assert.equal(g.p.move.form,form);
  ticks(g,105);assert(hits(g).every(e=>e.move===g.lastMove.p.def.name||form==='fire'&&e.move==='Hanabi Fragment'||form==='storm'&&e.move.startsWith('Tatsumaki')),form);
  const tapOnly=practice(form);tap(tapOnly);ticks(tapOnly,100);
  assert.equal(hits(tapOnly).length,1,form);
  const ranged=practice(form),charge=form==='ice'?30:form==='storm'?24:form==='magnetic'?36:form==='earth'?40:60;
  ranged.actionInput('power',true);ticks(ranged,charge-1);ranged.actionInput('power',false);
  assert.equal(ranged.p.move?.id,['ice','storm','magnetic','earth'].includes(form)?'shot':undefined,form);
  if(ranged.p.move)ticks(ranged,ranged.p.move.def.length);
  ranged.actionInput('power',true);ticks(ranged,charge);ranged.actionInput('power',false);
  assert.equal(ranged.p.move.id,'power',form);
 }
});
test('Storm alone can dodge in midair while all forms retain their ground dodge',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);assert(g.playerMove('dodge'),form);
  ticks(g,50);g.p.y=72;g.p.vy=160;if(form==='storm')g.p.x=1700;
  const x=g.p.x;
  assert.equal(g.playerMove('dodge'),form==='storm',form);
  assert.equal(g.p.x,x,form);
  if(form==='storm'){
   ticks(g,4);assert.equal(g.p.x,x);ticks(g,10);assert.ok(Math.abs(g.p.x-x+1120/3)<1e-8);
   ticks(g,3);assert.ok(Math.abs(g.p.x-x+1120/3)<1e-8);
  }
 }
});
test('Forms that can move during a held charge animate their walk and run',()=>{
 for(const form of ['normal','fire','magnetic','earth']){
  for(const kind of ['normal','fire'].includes(form)?['power']:form==='magnetic'?['attack']:['attack','power']){
   const g=practice(form,650);g.input.x=1;g.actionInput(kind,true);
   const walk=new Set(),run=new Set();
   for(let i=0;i<(form==='magnetic'?59:60);i++){
    if(i===28)g.input.run=true;
    ticks(g,1);
    (i<28?walk:run).add(heroKey(g));
   }
   assert(walk.size>=3&&[...walk].every(pose=>/^(earth)?walk/i.test(pose)),form);
   assert(run.size>=3&&[...run].every(pose=>/^(earth)?run/i.test(pose)),form);
   if(form==='magnetic')ticks(g,1);
   g.actionInput(kind,false);
   assert.equal(g.p.move.id,kind==='attack'?'charge':'power');
  }
 }
});
test('Storm launcher charges in 24 frames, turns in place, cancels and can only be used on the ground',()=>{
 for(const button of ['jump','dodge']){
  const g=practice('storm',600),p=g.p,x=p.x;
  g.actionInput('arrowTrigger',true,'controller');g.input.x=-1;g.input.run=true;
  ticks(g,24);assert.equal(p.face,-1);assert.equal(p.x,x);assert.equal(p.move,null);
  g.actionInput(button,true,'controller');
  assert.equal(p.move.def.name,'Denkō Sekka');assert.equal(g.chargeGesture,null);
  g.actionInput('arrowTrigger',false,'controller');assert(!g.projectiles.length);
 }
 const airborne=practice('storm');airborne.p.y=95;
 tap(airborne,'arrowTrigger');assert.equal(airborne.p.move,null);
 assert(!airborne.playerMove('shot'));assert(!airborne.playerMove('power'));
 const empty=practice('storm',500);empty.p.stormEnergy=2;
 empty.actionInput('arrowTrigger',true);ticks(empty,24);empty.actionInput('arrowTrigger',false);
 assert.equal(empty.p.move.def.name,'Kazaya');
 assert(empty.effects.some(f=>f.kind==='stormArrowFizzle'));
});
test('Kazaya fires on frame 4, hits only the first target, and leaves heavy attacks intact',()=>{
 const g=practice('storm',270);
 const d=g.d;d.hp=d.max;d.x=g.p.x+430;
 g.t.next=0;assert(g.trollMove('bash'));
 const active=g.t.move;
 tap(g,'arrowTrigger');const move=g.p.move;assert.equal(move.def.name,'Kazaya');
 assert.equal(move.def.length,13);
 ticks(g,3);assert.equal(g.projectiles.length,0);
 ticks(g,1);const [shot]=g.projectiles;assert.equal(shot.speed,4480);
 ticks(g,6);assert.equal(g.t.move,active);
 assert.equal(g.t.recoil,0);assert.equal(hits(g)[0].damage,5);
 assert.equal(d.hp,d.max);assert.equal(g.p.stormEnergy,100);
});
test('Raishi fires two piercing arrows, pays ten energy and awards hitstop once per enemy',()=>{
 const g=practice('storm',245);
 g.d.hp=g.d.max;g.d.x=g.p.x+342;g.options.trollHP=true;
 const x=g.p.x;
 let rolls=0;
 const old=context.Math.random;context.Math.random=()=>++rolls%2?1:0;
 try{
  g.actionInput('arrowTrigger',true);ticks(g,24);g.actionInput('arrowTrigger',false);
  assert.equal(g.p.move.def.name,'Raishi');assert.equal(g.p.move.def.length,18);
  g.d.y=52;
  ticks(g,3);assert.equal(g.p.stormEnergy,90);assert.equal(g.projectiles.length,2);
  ticks(g,7);assert.equal(g.p.x,x-112);
  assert.equal(rolls,4);
  for(const [which,enemy,lock] of [['troll',g.t,20],['dwarf',g.d,30]]){
   const log=g.timeline.filter(h=>h.who===which&&h.move==='Raishi');
   assert.equal(log.length,2);assert(log.every(h=>h.damage===10));
   assert.equal(enemy.tenraiShock.until-enemy.tenraiShock.at,lock);
  }
  assert.equal(g.hitstopFrames,12);
 }finally{context.Math.random=old;}
});
test('Raishi charging can be interrupted, full-charge flash is armored, and recoil stops at a ledge',()=>{
 const g=practice('storm',490);
 g.actionInput('arrowTrigger',true);ticks(g,20);
 g.applyDamage('hero',6,100,-1,'test');assert.equal(g.chargeGesture,null);assert.equal(g.p.stormEnergy,100);
 const armored=practice('storm',490),edge=armored.p.x-39;
 armored.options.ledges=[{x:edge,dir:-1,pit:true,depth:100}];
 armored.actionInput('arrowTrigger',true);ticks(armored,24);
 armored.applyDamage('hero',6,100,-1,'test');assert.ok(armored.chargeGesture);
 armored.actionInput('arrowTrigger',false);ticks(armored,3);
 armored.applyDamage('hero',6,100,-1,'test');assert.equal(armored.p.move?.def.name,'Raishi');
 ticks(armored,6);assert.equal(armored.p.x,edge+16);assert.equal(armored.p.y,0);
 armored.applyDamage('hero',6,100,-1,'test');assert.equal(armored.p.move,null);
});
test('Raishi drops airborne targets, gives lightning weakness a longer lock, and never shocks bosses',()=>{
 const old=context.Math.random;context.Math.random=()=>0;
 try{
  const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne',trollHP:true});
  g.t.x=g.p.x+220;g.t.boss=true;
  g.d.x=g.p.x+337;g.d.weaknesses=['lightning'];
  assert(g.playerMove('power'));ticks(g,11);
  assert(!g.t.tenraiShock);
  assert.ok(g.d.tenraiShock.drop);assert.equal(g.d.tenraiShock.until-g.d.tenraiShock.at,60);
  assert.equal(g.timeline.find(h=>h.who==='dwarf'&&h.move==='Raishi').damage,15);
  ticks(g,24);assert.equal(g.d.y,0);assert(g.d.down>g.frame);
 }finally{context.Math.random=old;}
});

test('Storm sword contacts retain both elements and Raikō Rensa throws on frame 15',()=>{
 const combo=practice('storm',91);tap(combo);ticks(combo,combo.p.move.def.windows[0].first);
 assert(combo.t.elements.storm.wind);
 assert(combo.effects.some(f=>f.kind==='shippuSwing'));
 for(const resisted of [false,true]){
  const g=practice('storm',315);
  if(resisted)g.t.resistances=['lightning'];
  assert(g.playerMove('flying'));
  const m=g.p.move;assert.equal(m.def.length,32);assert.equal(m.def.name,'Raikō Rensa');
  ticks(g,14);assert.equal(g.projectiles.length,0);
  ticks(g,1);const bolt=g.projectiles[0];assert.equal(bolt.style,'raikoBolt');
  assert.equal(hits(g).length,0);
  ticks(g,4);assert.equal(hits(g).length,1);assert.equal(hits(g)[0].move,'Raikō Rensa');
  assert.equal(hits(g)[0].damage,resisted?10.92:15.6);
  assert.equal(hits(g)[0].knocked,false);
  assert.equal(g.t.raikoShock?.until>g.frame,!resisted);
  ticks(g,100);assert.equal(hits(g).length,1);assert.equal(g.p.move,null);
 }
});
const stormFrames=[[4,2,8,3],[3,2,8,3],[4,2,9,4],[4,3,9,4],[4,2,10,5],[7,4,16,10]];
const stormNames=['Hayate','Kamaitachi','Inazuma','Senpū','Shiden','Ikazuchi'];

function stormChain(g,until=5){
 tap(g);
 for(let i=0;i<until;i++){
  const [startup,active]=stormFrames[i];
  ticks(g,startup+active+2);
  tap(g);
 }
}
test('Shippū Jinrai requires six individual taps and uses the specified frame data and hitstop',()=>{
 const g=practice('storm',92);
 tap(g);
 for(let i=0;i<6;i++){
  const [startup,active,recovery,stop]=stormFrames[i];
  const move=g.p.move;const w=move.def.windows[0];
  assert.equal(move.def.name,'Shippū Jinrai');
  assert.equal(move.comboCount,6);assert.equal(move.comboIndex,i);
  assert.deepEqual([w.first,w.last-w.first+1,move.def.length-w.last-1],[startup,active,recovery]);
  ticks(g,startup);
  assert.equal(g.hitstopFrames,stop);
  assert.equal(hits(g)[i].move,stormNames[i]);
  if(i<5){
   assert.ok(g.t.down<=g.frame);
   ticks(g,active+2);tap(g);
  }
 }
 assert.equal(hits(g).length,6);
 assert.ok(g.t.down>g.frame);
 assert.ok(g.effects.some(f=>f.kind==='stormBolt'&&f.clipToGround));
 ticks(g,27);assert.equal(g.p.y,0);assert.equal(g.p.move,null);
});
test('Shippū Jinrai ignores early or out-of-window taps, and ends where input stops',()=>{
 const g=practice('storm',92);tap(g);
 ticks(g,7);tap(g);
 assert.equal(g.p.move.comboIndex,0);
 ticks(g,7);assert.equal(g.p.move,null);assert.equal(hits(g).length,1);
 stormChain(g,2);
 assert.equal(g.p.move.comboIndex,2);
 ticks(g,17);assert.equal(g.p.move,null);
 assert.deepEqual(Array.from(hits(g),e=>e.move),['Hayate','Hayate','Kamaitachi','Inazuma']);
});
test('Kamaitachi extends beyond melee reach, and Senpū strikes on both sides',()=>{
 const crest=practice('storm',182);stormChain(crest,1);
 ticks(crest,3);assert.equal(crest.projectiles.filter(q=>q.style==='shippuCrest').length,2);
 ticks(crest,13);
 assert.deepEqual(Array.from(hits(crest),e=>e.move),['Kamaitachi']);
 const spin=practice('storm',94);
 spin.d.hp=spin.d.max;spin.d.x=spin.p.x-85;
 stormChain(spin,3);ticks(spin,4);
 assert.equal(spin.timeline.filter(h=>h.move==='Senpū').length,2);
});
test('Shippū Jinrai handles either weakness, both, and resistance independently per target',()=>{
 for(const [weaknesses,resistances,damage,extraStun] of [
  [[],[],8,0],[['wind'],[],11.2,0],[['lightning'],[],11.2,4],
  [['wind','lightning'],[],12.8,4],[['wind'],['lightning'],5.6,0]
 ]){
  const g=practice('storm',86);
  Object.assign(g.t,{weaknesses,resistances});
  tap(g);ticks(g,4);
  assert.equal(hits(g)[0].damage,damage);
  assert.equal(g.t.stagger-g.frame,14+extraStun);
  assert.equal(g.t.shockUntil>g.frame,extraStun>0);
  assert.equal(g.effects.filter(f=>f.kind==='shippuWeak').length,damage>8?1:0);
  ticks(g,4);tap(g);ticks(g,3);
  assert.equal(g.effects.filter(f=>f.kind==='shippuWeak').length,damage>8?1:0);
 }
});
function startRaijin(g){
 tap(g,'special');
 assert.equal(g.p.move?.def.name,'Raijin Kōrin');
}
test('Raijin Kōrin holds the sword through a 28-frame tell, spends energy at the strike, and pushes without knocking down',()=>{
 const g=practice('storm',92);startRaijin(g);
 assert.equal(g.p.move.def.length,40);
 ticks(g,8);assert.equal(heroKey(g),'dragon2');assert.equal(g.p.surge,0);
 ticks(g,19);assert.equal(heroKey(g),'dragon2');assert.equal(g.p.stormEnergy,100);
 ticks(g,1);assert.equal(g.p.surgeStarted,g.frame);assert.equal(g.p.surge-g.frame,600);
 assert.equal(g.p.stormEnergy,40);
 assert.ok(g.effects.some(f=>f.kind==='raijinStrike'&&f.move===g.p.move));
 assert.equal(hits(g)[0].knocked,false);assert.equal(hits(g)[0].damage,6.5);assert.ok(g.t.recoil>0);
 const hp=g.p.hp;g.applyDamage('hero',20,180,-1,'Strike',0,'normal');assert.equal(g.p.hp,hp);
 ticks(g,9);assert.equal(heroKey(g),'idle');ticks(g,3);assert.equal(g.p.move,null);
 assert.equal(g.playerMove('dragon'),false);
});
test('Raijin Kōrin is interruptible before the bolt and costs no energy on interruption',()=>{
 const g=practice('storm',90);startRaijin(g);ticks(g,27);
 g.applyDamage('hero',8,20,-1,'Tell interrupt',0,'normal');
 assert.equal(g.p.move,null);assert.equal(g.p.stormEnergy,100);assert.equal(g.p.surge,0);assert.equal(g.p.surgeReady,0);
 const noEnergy=practice('storm',130);noEnergy.p.stormEnergy=59;assert.equal(noEnergy.playerMove('dragon'),false);
 noEnergy.p.stormEnergy=100;noEnergy.p.y=80;assert.equal(noEnergy.playerMove('dragon'),false);
});
test('Raijin Kōrin heals 20% over ten seconds, lowers damage by 15%, caps HP and cools down for ten seconds',()=>{
 const g=practice('storm',600),p=g.p;p.hp=51;
 startRaijin(g);ticks(g,28);
 const start=p.surgeStarted;
 ticks(g,59);assert.equal(p.hp,51);ticks(g,1);assert.equal(p.hp,53);
 g.applyDamage('hero',6,27,-1,'Power-up damage probe',0,'normal');assert.ok(g.raijinActive);
 g.applyDamage('troll',10,0,1,'Power-up offense probe',0,'normal');
 assert.equal(hits(g).at(-1).damage,8.5);
 ticks(g,start+600-g.frame);
 assert.equal(p.hp,65);assert.ok(!g.raijinActive);
 assert.equal(p.surgeReady-g.frame,600);assert(!g.playerMove('dragon'));
 ticks(g,599);assert(!g.playerMove('dragon'));ticks(g,1);assert(g.playerMove('dragon'));
 const capped=practice('storm',600);capped.p.hp=99;startRaijin(capped);ticks(capped,98);assert.equal(capped.p.hp,100);
});
test('Raijin Kōrin boosts movement, Denkō Sekka range and Raikō Rensa sprints without changing attack timing',()=>{
 function scene(boosted){
  const g=practice('storm',600);g.p.x=1450;g.t.hp=0;g.p.hp=50;
  if(boosted){startRaijin(g);ticks(g,40);}
  return g;
 }
 for(const run of [false,true]){
  const dist=boosted=>{const g=scene(boosted),x=g.p.x;g.input.x=1;g.input.run=run;ticks(g,6);return g.p.x-x;};
  assert.ok(Math.abs(dist(true)-1.5*dist(false))<1e-8);
 }
 const jump=boosted=>{const g=scene(boosted),x=g.p.x;g.input.x=1;g.command('jump');ticks(g,20);return [g.p.x-x,g.p.y];};
 const normal=jump(false),boost=jump(true);
 assert.ok(Math.abs(boost[0]/normal[0]-1.5)<1e-8);assert.equal(boost[1],normal[1]);
 const dodge=boosted=>{const g=scene(boosted);g.p.x=1320;g.input.x=1;g.command('dodge');const t=g.p.move.teleport;ticks(g,14);return t.to-t.from;};
 assert.ok(Math.abs(dodge(true)/dodge(false)-1.5)<1e-8);
 const run=boosted=>{const g=scene(boosted),x=g.p.x;g.input.x=1;g.playerMove('flying');ticks(g,15);return [g.p.x-x,g.p.move.def.length,g.p.move.def.windows[0].first];};
 const a=run(false),b=run(true);assert.ok(Math.abs(b[0]/a[0]-1.5)<1e-8);assert.deepEqual(a.slice(1),b.slice(1));
});
test('Leaving Storm form or being knocked out ends Raijin Kōrin without bypassing cooldown',()=>{
 for(const exit of ['switch','knockout']){
  const g=practice('storm',600);startRaijin(g);ticks(g,82);
  if(exit==='switch'){g.activate('ice');g.activate('storm');}
  else{g.p.hp=0;ticks(g,1);}
  assert.equal(g.p.surge,0);assert.equal(g.p.stormEnergy,40);
  assert.equal(g.p.surgeReady-g.frame,600);
 }
});
function chargeTatsumaki(g,frames=36){
 g.actionInput('attack',true,'controller');ticks(g,frames);g.actionInput('attack',false,'controller');
}
test('Tatsumaki holds for 36 frames, has no armor, and releases Hayate on a tap',()=>{
 const g=practice('storm',200),x=g.p.x;
 g.input.x=1;
 chargeTatsumaki(g,35);
 assert.equal(g.p.x,x);assert.equal(g.p.move.id,'combo');
 assert.equal(g.p.move.comboIndex,0);
 const full=practice('storm');chargeTatsumaki(full);
 assert.equal(full.p.move.def.name,'Tatsumaki');assert.equal(full.p.move.def.length,31);
 assert.equal(full.p.iceEnergy,100);
 const cancel=practice('storm');cancel.actionInput('attack',true,'controller');ticks(cancel,20);
 cancel.actionInput('dodge',true,'controller');cancel.actionInput('attack',false,'controller');
 assert.equal(cancel.chargeGesture,null);assert.equal(cancel.p.move.id,'dodge');
 const interrupted=practice('storm');interrupted.actionInput('attack',true);ticks(interrupted,32);
 interrupted.applyDamage('hero',8,20,-1,'Light hit',0,'normal');interrupted.actionInput('attack',false);
 assert.equal(interrupted.p.move,null);assert.equal(interrupted.vortex,null);
 interrupted.p.y=72;assert.equal(interrupted.playerMove('charge'),false);
});
test('Tatsumaki spins on both sides, forms harmlessly, then hits six times before the burst',()=>{
 const g=practice('storm',95);
 g.d.hp=g.d.max;g.d.x=g.p.x-76;g.options.trollHP=true;
 chargeTatsumaki(g);ticks(g,4);
 assert.equal(g.timeline.filter(e=>e.move==='Tatsumaki Spin').length,0);
 assert.equal(g.vortex,null);
 ticks(g,1);
 assert.equal(g.timeline.filter(e=>e.move==='Tatsumaki Spin').length,2);
 ticks(g,10);assert.equal(g.vortex,null);
 ticks(g,1);const v=g.vortex,x=v.x;
 assert.equal(x,g.p.x+118);
 const prop={x:x+23,y:0,kind:'branch'};g.looseObjects=[prop];
 const hitsTaken=[];const damage=g.applyDamage.bind(g);
 g.applyDamage=(...args)=>{if((args[0]==='troll'||args[0]===g.t)&&args[4]==='Tatsumaki')hitsTaken.push(g.frame-v.start);return damage(...args);};
 ticks(g,6);assert.deepEqual(hitsTaken,[]);assert.equal(g.t.tatsumakiCarry,undefined);
 ticks(g,1);assert.deepEqual(hitsTaken,[7]);assert.equal(g.t.tatsumakiCarry,v);assert.equal(prop.carry,v);
 g.applyDamage('troll',6,900,1,'Attack',210,'normal');assert.equal(g.t.tatsumakiCarry,v);assert.equal(g.t.recoil,0);
 g.actionInput('attack',true);g.actionInput('attack',false);assert.equal(g.p.move.id,'combo');
 ticks(g,85);
 assert.equal(g.vortex.x,x);assert.deepEqual(hitsTaken,[7,22,37,52,67,82]);assert.equal(g.t.tatsumakiCarry,v);
 ticks(g,5);assert.equal(g.vortex,v);
 ticks(g,4);
 assert.ok(g.effects.some(f=>f.kind==='tatsuBurst'));assert.equal(g.hitstopFrames,8);
 assert.equal(g.t.tatsumakiCarry,null);assert.equal(prop.carry,null);assert.ok(prop.vx);
 assert.ok(g.t.down>g.frame);assert.ok(g.d.down>g.frame);
 ticks(g,4);assert.equal(g.vortex,null);
});
test('Tatsumaki releases existing cargo without a burst when replaced',()=>{
 const g=practice('storm',122);g.options.trollHP=true;
 chargeTatsumaki(g);ticks(g,TATSUMAKI.end);const old=g.vortex;
 assert.equal(g.t.tatsumakiCarry,old);
 chargeTatsumaki(g);ticks(g,TATSUMAKI.release-1);assert.equal(g.vortex,old);
 ticks(g,1);assert.notEqual(g.vortex,old);
 assert.equal(g.t.tatsumakiCarry,null);
 assert.ok(!g.effects.some(f=>f.kind==='tatsuBurst'));
});
test('Tatsumaki vacuum differs by weight, respects pits, and boosts wind-weak enemies',()=>{
 const sample=(weight,weak=false,ledge=false)=>{
  const g=practice('storm',305);g.options.trollHP=true;
  const e=g.t;e.slideWeight=weight;
  if(weight==='boss')e.boss=true;
  if(weak)e.weaknesses=['wind'];
  if(ledge)g.options.ledges=[{x:e.x-7,dir:-1,pit:true,depth:125}];
  const from=e.x;
  g.playerMove('charge');ticks(g,TATSUMAKI.release+TATSUMAKI.form+12);
  return [from-e.x,g,e];
 };
 const [light]=sample('light'),[medium]=sample('standard'),[heavy]=sample('heavy'),[boss]=sample('boss');
 assert.ok(light>medium&&medium>heavy&&heavy>0);assert.equal(boss,0);
 assert.equal(sample('heavy',true)[0],medium);
 assert.equal(sample('light',false,true)[0],5);
 const g=practice('storm',128),e=g.t;e.weaknesses=['wind','lightning'];
 g.playerMove('charge');ticks(g,TATSUMAKI.release+TATSUMAKI.form);assert.equal(hits(g)[0].damage,6.72);
 assert.ok(e.shockUntil>g.frame);
 ticks(g,94);assert.equal(hits(g).find(h=>h.move==='Tatsumaki Wind Burst').force,1035);
});
test('Tatsumaki can hold an aerial enemy and its burst can send a target into a pit',()=>{
 const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne'});
 g.t.hp=0;g.d.x=g.p.x+139;
 assert.ok(g.d.y>0);g.playerMove('charge');ticks(g,TATSUMAKI.release+TATSUMAKI.form);
 assert.equal(g.d.tatsumakiCarry,g.vortex);assert.ok(g.d.y>0);
 const pit=practice('storm',156),ledge=pit.p.x+174;
 pit.options.ledges=[{x:ledge,dir:1,pit:true,depth:100}];
 pit.playerMove('charge');ticks(pit,180);
 assert.equal(pit.t.hp,0);assert.ok(pit.t.x>ledge);
});
test('Ōtatsumaki releases at frame 15 in either facing and allows Reina to act at 40',()=>{
 for(const dir of [-1,1]){
  const g=practice('storm',450);
  g.t.hp=0;g.p.x=dir>0?1260:2090;g.input.x=dir;
  g.command('special');g.input.x=0;
  const move=g.p.move,origin=g.p.x;
  assert.equal(move.def.name,'Ōtatsumaki');assert.equal(move.def.length,40);
  ticks(g,14);assert.equal(g.projectiles.length,0);assert.equal(g.p.stormEnergy,100);
  ticks(g,1);const [q]=g.projectiles;
  assert.equal(q.height,472.5);assert.equal(g.p.stormEnergy,50);assert.equal(q.dir,dir);
  ticks(g,24);assert.equal(g.p.move,move);assert.equal(g.p.x,origin);
  ticks(g,1);assert.equal(g.p.move,null);
  assert.equal(g.playerMove('hyper'),false);assert.equal(g.playerMove('combo'),true);
  ticks(g,60);assert.ok(Math.abs((q.x-origin-dir*88)*dir-85*1120/150)<.001);
  ticks(g,140);assert.equal(g.projectiles.length,0);
 }
});
test('Ōtatsumaki has an interruptible wind-up, an invincible release, and requires 50 energy on the ground',()=>{
 const vulnerable=practice('storm',520);
 assert(vulnerable.playerMove('hyper'));ticks(vulnerable,3);
 assert(vulnerable.applyDamage('hero',15,120,-1,'test'));
 ticks(vulnerable,20);assert.equal(vulnerable.projectiles.length,0);assert.equal(vulnerable.p.stormEnergy,100);
 const g=practice('storm',500);
 g.p.stormEnergy=49;assert.equal(g.playerMove('hyper'),false);
 g.p.stormEnergy=50;g.p.y=89;assert.equal(g.playerMove('hyper'),false);
 g.p.y=0;assert(g.playerMove('hyper'));
 ticks(g,7);assert.equal(g.applyDamage('hero',15,120,-1,'test'),false);
 ticks(g,8);assert.equal(g.p.stormEnergy,1);
 ticks(g,5);assert(g.applyDamage('hero',15,120,-1,'test'));assert.equal(g.projectiles.length,1);
});
test('Ōtatsumaki tumbles ground and flying enemies and applies distinct slams',()=>{
 const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne',trollHP:true});
 g.p.x=1225;g.t.x=1480;g.d.x=1590;g.d.weaknesses=['wind','lightning'];
 const prop={x:1488,y:0,kind:'barrel'};g.looseObjects=[prop];
 assert(g.playerMove('hyper'));ticks(g,15);const [q]=g.projectiles;
 ticks(g,32);
 assert.equal(g.t.tornadoCarry,q);assert.equal(g.d.tornadoCarry,q);assert(prop.y>0);
 assert.equal(q.victims.get(g.t).hold,30);assert.equal(q.victims.get(g.d).hold,80);
 ticks(g,180);
 const attacks=g.timeline.filter(h=>h.move?.startsWith('Ōtatsumaki'));
 assert(attacks.some(h=>h.who==='troll'&&h.move.endsWith('Edge Slam')&&h.damage===15&&h.knocked));
 assert(attacks.some(h=>h.who==='dwarf'&&h.move.endsWith('Ground Slam')&&h.damage===48.75&&h.knocked));
 assert.equal(attacks.filter(h=>h.move.endsWith('Contact')&&h.who==='dwarf').length,1);
 assert.equal(g.looseObjects.length,0);assert.equal(g.d.tornadoCarry,null);assert(g.d.y>0);
});
test('A solid Ice Wall dissipates Ōtatsumaki and shields anything behind it',()=>{
 for(const dir of [-1,1]){
  const g=practice('storm');g.input.x=dir;g.p.face=dir;g.p.x=dir>0?1450:2070;
  g.wall={x:g.p.x+dir*210,until:300,hp:3,dir:0};g.t.x=g.p.x+dir*310;
  const rock={x:g.t.x+dir*30,y:0,kind:'stone'};g.looseObjects=[rock];
  g.command('special');ticks(g,44);
  assert.equal(g.projectiles.length,0);assert.equal(g.wall.hp,3);
  assert(g.effects.some(f=>f.kind==='otatsuExit'&&f.blocked));
  assert.equal(rock.y,0);assert.equal(g.t.tornadoCarry,undefined);assert.equal(hits(g).length,0);
 }
});
test('Bosses take repeat contact hits and flying props deal separate damage',()=>{
 const g=practice('storm',380);
 g.options.trollHP=true;g.t.boss=true;
 g.looseObjects=[{x:g.p.x+136,y:0,kind:'stone'}];
 assert(g.playerMove('hyper'));ticks(g,145);
 const log=hits(g);
 assert(log.filter(h=>h.move==='Ōtatsumaki Contact').length>=2);
 assert(log.some(h=>h.move==='Ōtatsumaki Debris'&&h.damage===10));
 assert(!g.t.tornadoCarry);assert(!log.some(h=>h.knocked));
});
test('Ōtatsumaki edge throws can go into a pit while ground slams stay on the platform',()=>{
 for(const ground of [false,true]){
  const g=practice('storm',200),q={room:1,dir:1,edge:2240};
  g.t.hp=g.t.max;g.t.x=2112;g.t.y=95;
  g.options.ledges=[{x:2140,dir:1,pit:true,depth:100}];
  g.throwOtatsuVictim(q,g.t,{weight:'heavy'},ground?'ground':'edge',q.edge);
  ticks(g,43);
  if(ground){assert(g.t.hp>0);assert(g.t.x<2140);}
  else{assert.equal(g.t.hp,0);assert(g.t.x>2140);}
 }
});
test('Raikō Rensa chains after four frames to the closest unhit enemy at half base damage',()=>{
 for(const primary of ['troll','dwarf']){
  const g=practice('storm',270);g.d.hp=g.d.max;
  g.t.x=g.p.x+(primary==='troll'?270:441);g.d.x=g.p.x+(primary==='dwarf'?270:441);
  assert(g.playerMove('flying'));ticks(g,28);
  const links=g.timeline.filter(h=>h.move==='Raikō Rensa'||h.move==='Raikō Rensa Arc').reverse();
  assert.equal(links.length,2);
  assert.equal(links[0].who,primary);assert.notEqual(links[1].who,primary);
  assert.equal(links[1].frame-links[0].frame,4);
  assert.equal(links[1].damage,links[0].damage/2);
  assert.ok(g.effects.some(f=>f.kind==='stormChain'));
 }
 const far=practice('storm',270);far.d.hp=far.d.max;far.d.x=far.p.x+655;
 assert(far.playerMove('flying'));ticks(far,35);assert.equal(far.d.hp,far.d.max);
});
test('Raikō Rensa locks running direction and a miss fades at half-screen without chaining',()=>{
 const g=practice('storm',600),p=g.p;
 g.t.hp=0;p.x=1290;g.input.x=1;g.input.run=true;
 g.actionInput('attack',true);assert.equal(p.move?.def.name,'Raikō Rensa');
 g.input.x=-1;g.actionInput('attack',false);ticks(g,15);
 assert.equal(p.face,1);assert.equal(g.projectiles[0].dir,1);
 const x=g.projectiles[0].origin;
 ticks(g,7);assert.ok(Math.abs(g.projectiles[0].x-(x+7*(1120/.25/60)))<1e-8);
 ticks(g,1);assert.equal(g.projectiles.length,0);assert.equal(g.raikoChains.length,0);
 assert.ok(g.effects.some(f=>f.kind==='raikoFade'&&f.x===x+560));
 ticks(g,8);assert.equal(p.move.def.name,'Raikō Rensa');
 ticks(g,1);assert.equal(p.move,null);
 p.y=38;assert.equal(g.playerMove('flying'),false);
});
test('Raikō Rensa cannot revisit targets, passes through bosses as chain links, and caps at four plus one weakness link',()=>{
 for(const mode of ['base','weak','resist']){
  const g=practice('storm',270),left=g.p.x;
  g.d.hp=g.d.max;g.d.x=left+425;
  const extra=Array.from({length:4},(_,i)=>({...g.d,x:left+565+i*99,y:i===0?36:0,tag:i}));
  g.enemies=()=>[g.t,g.d,...extra];
  g.t.boss=true;
  if(mode==='weak')g.d.weaknesses=['lightning','wind'];
  if(mode==='resist')g.d.resistances=['lightning'];
  g.playerMove('flying');ticks(g,38);
  const links=g.timeline.filter(h=>h.move?.startsWith('Raikō Rensa')).reverse();
  assert.equal(links.length,mode==='base'?4:mode==='weak'?5:2,mode);
  assert.equal(links[1].damage,mode==='base'?7.8:mode==='weak'?12.48:5.46,mode);
  assert.equal(g.t.stagger,0);
  assert.equal(extra[0].hp<extra[0].max,mode!=='resist');
  assert.equal(extra[2].hp<extra[2].max,mode==='weak');
  assert.equal(extra[3].hp,extra[3].max);
  for(let i=1;i<links.length;i++)assert.equal(links[i].frame-links[i-1].frame,4);
 }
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
  assert(g.applyDamage('troll',7,60,1,'Freezing Ray',0,'ice'));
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
  resistant.applyIceArrowStatus(resistant.t,{iceArrows:true},1);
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
test('Fubuki originates at the drawn blade tip and only hits ahead on both facings',()=>{
 const old=art.ice;art.ice={...old};
 for(let i=0;i<6;i++){
  const pose='fubuki'+i;
  art.ice[pose]={...ASSETS.ice[pose],image:{width:520,height:380}};
 }
 try{
  for(const dir of [-1,1]){
   const g=practice('ice',250*dir);g.p.x=1650;g.p.face=dir;g.t.x=1650+250*dir;
   g.playerMove('hyper');ticks(g,18);
   for(const time of [0,5]){
    ticks(g,time);
    const placement=heroPlacement(g,1120),ray=iceRaySegment(g,1120,placement);
    const [x,y]=effectPoint(placement,...placement.key.tip);
    assert.equal(ray.x,x);assert.equal(ray.y,y);assert.equal(hits(g).length,1);
    assert.equal(ray.end,dir>0?1120:0);
    const actual=iceRaySegment(g,1120);assert.equal(actual.x,ray.x);assert.equal(actual.y,ray.y);
   }
  }
  const miss=practice('ice',-250);miss.playerMove('hyper');ticks(miss,66);assert.equal(hits(miss).length,0);
 }finally{art.ice=old;}
});
test('Fubuki raises and lowers the sword through distinct poses',()=>{
 const g=practice('ice',250);
 assert(g.playerMove('hyper'));assert.equal(g.p.move.def.windows[0].first,18);
 assert.equal(heroKey(g),'fubuki0');ticks(g,5);assert.equal(heroKey(g),'fubuki1');
 ticks(g,5);assert.equal(heroKey(g),'fubuki2');assert.equal(iceRaySegment(g,0),null);
 ticks(g,8);assert.equal(heroKey(g),'fubuki3');assert(iceRaySegment(g,0));
 ticks(g,48);assert.equal(iceRaySegment(g,0),null);
 ticks(g,8);assert.equal(heroKey(g),'fubuki5');
});
test('Fubuki plants Reina throughout the cast, with input and residual recoil on both sides',()=>{
 for(const dir of [-1,1]){
  const g=practice('ice',250*dir);g.p.x=1650;g.p.face=dir;g.t.x=1650+250*dir;
  g.p.recoil=180;g.input.x=dir;
  const x=g.p.x;
  g.command('special');assert.equal(g.p.move.def.name,'Fubuki');assert.equal(g.p.iceEnergy,50);
  assert.equal(g.p.move.def.length,90);g.input.x=-dir;
  for(let i=0;i<90;i++){
   g.tick();assert.equal(g.p.x,x);assert.equal(g.p.y,0);assert.equal(g.p.face,dir);
  }
  assert.equal(g.p.recoil,0);
  assert.equal(g.p.move,null);g.tick();assert((g.p.x-x)*-dir>0);
 }
});
function chargeHyochu(g,hold){
 g.actionInput('attack',true);ticks(g,hold);g.actionInput('attack',false);
 return g.p.move;
}
test('Hyōketsu Zuki uses 20F/45F charge thresholds, a planted hold, then a 16F lunge to one target',()=>{
 for(const [held,id] of [[19,'combo'],[20,'charge'],[44,'charge'],[45,'charge']]){
  const g=practice('ice',140),x=g.p.x;
  g.actionInput('attack',true);g.input.x=1;g.input.run=true;
  for(let f=0;f<held;f++)g.advance();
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
 assert.equal(hits(g).at(-1).damage,32);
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
  const g=practice(form);g.playerMove('combo');
  if(form==='magnetic')untilKugutsu(g,'strike',0,6);else ticks(g,playerDefinition(form,'combo').windows[0].first);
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
  const parts=form==='earth'?['earthIdle','earthLauncher','earthRecoil']:['idle','shot0','shot1','shot2','shot3','power0','power1','power2','power3'];
  if(form==='magnetic')parts.push('michiBrace','michiRecoil','michiUp','michiDown');
  for(const key of parts){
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
    assert.ok(Math.abs(pose.placedY+spriteBottom(pose.key,pose.mirror,pose.tilt)-FLOOR)<.00001,form);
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
 const standard=readPad(pad('standard',[0,1,2,4,9,15]));
 const raw=readPad(pad('',[0,1,2,4,9,17]));
 assert.equal(readPad(pad('standard',[6])).guard,false);assert.deepEqual(Array.from(readPad(pad('standard',[4])).actions),[]);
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
 const source=fs.readFileSync(path.join(__dirname,'../src/elemental-effects.js'),'utf8').replace(/\r\n/g,'\n').trimEnd();
 assert.ok(html.replace(/\r\n/g,'\n').includes('/* BEGIN TORRAINE ELEMENTAL EFFECTS */\n'+source+'\n/* END TORRAINE ELEMENTAL EFFECTS */'));
 assert.match(script,/formAura\(c,g,x,y,form,false,placement\);[\s\S]*?sprite\(c,key/);
 assert.match(script,/paintSpriteFinish\(c,placement,g\);[\s\S]*?formAura\(c,g,x,y,form,true,placement\)/);
 assert.match(script,/paintOtatsuFunnel\(c,g,q,offset\)/);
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

test('Denkō Sekka travels a third screen across all eight directions and preserves facing',()=>{
 for(const y of [-1,0,1])for(const x of [-1,0,1]){
  if(!x&&!y)continue;
  const g=practice('storm',600),p=g.p;
  p.x=1680;p.y=y>0?300:y<0?15:185;p.face=-1;
  const [startX,startY]=[p.x,p.y],length=Math.hypot(x,y),range=1120/3;
  g.input.x=x;g.input.y=y;g.command('dodge');
  ticks(g,4);assert.equal(p.x,startX);assert.equal(p.y,startY);
  ticks(g,1);assert.notDeepEqual([p.x,p.y],[startX,startY]);
  ticks(g,9);
  const fraction=y<0?Math.min(1,(311-startY)*length/range):1;
  assert.ok(Math.abs(p.x-(startX+x*range/length*fraction))<1e-8);
  assert.ok(Math.abs(p.y-Math.max(0,startY-y*range/length*fraction))<1e-8);
  assert.equal(p.face,-1);
  assert.equal(p.move.def.name,'Denkō Sekka');
 }
});
test('Denkō Sekka buffers late aim, quantizes analogue input, and keeps safe ground destinations',()=>{
 const g=practice('storm',600),p=g.p;
 const analog=readPad({mapping:'standard',axes:[.24,-.89],buttons:[]});
 assert.deepEqual(Array.from(analog.aim),[.24,-.89]);
 const origin=p.x;
 g.command('dodge');ticks(g,3);g.input.teleportAim=analog.aim;ticks(g,11);
 assert.equal(p.x,origin);assert.equal(p.y,311);
 const edge=practice('storm',600);edge.p.x=1155;edge.p.y=70;edge.input.x=-1;edge.input.y=-1;
 edge.command('dodge');ticks(edge,14);
 assert.equal(edge.p.x,1150);assert.equal(edge.p.y,75);
 const wall=practice('storm',600);wall.wall={x:wall.p.x+100,until:500,dir:0};
 wall.input.x=1;wall.command('dodge');ticks(wall,14);
 assert.equal(wall.p.x,wall.wall.x-24);
 const floor=practice('storm',600);floor.input.x=1;floor.input.y=1;
 floor.command('dodge');ticks(floor,14);
 assert.equal(floor.p.y,0);assert.ok(floor.p.x-floor.p.move.teleport.from>370);
 for(const airborne of [false,true]){
  const pit=practice('storm',600),start=pit.p.x;pit.p.y=airborne?108:0;
  pit.options.ledges=[{x:start+100,end:start+410,dir:1,pit:true}];
  pit.input.x=1;pit.command('dodge');ticks(pit,14);
  assert.equal(pit.p.x,airborne?start+1120/3:start+97);
 }
});
test('Denkō Sekka has ten invincible frames, free movement at 18, attacks at 28, and dodge cooldown at 35',()=>{
 for(const age of [2,4,5,14,15,17,20]){
  const g=practice('storm',600),hp=g.p.hp;g.input.x=1;
  g.command('dodge');ticks(g,age);
  g.applyDamage('hero',8,0,-1,'Timing probe',0,'normal');
  assert.equal(g.p.hp,age>=5&&age<15?hp:hp-8);
 }
 const g=practice('storm',90),start=g.p.x;
 g.command('dodge');ticks(g,17);
 assert.equal(g.p.move.id,'dodge');const dest=g.p.x;
 g.input.x=1;ticks(g,1);assert.equal(g.p.move,null);assert.ok(g.p.x>dest);
 assert.ok(dest<start);
 const f=g.p.face;g.input.x=-1;
 tap(g);tap(g,'special');tap(g,'arrowTrigger');
 assert.equal(g.p.move,null);assert.equal(g.chargeGesture,null);assert.equal(g.p.face,f);
 ticks(g,9);tap(g);assert.equal(g.p.move,null);
 ticks(g,1);tap(g);assert.equal(g.p.move.id,'combo');
 const cooldown=practice('storm',90);
 cooldown.command('dodge');ticks(cooldown,34);assert(!cooldown.playerMove('dodge'));
 ticks(cooldown,1);assert(cooldown.playerMove('dodge'));
});
test('Denkō Sekka passes through axes without consuming them and permits one dodge per jump',()=>{
 const g=practice('storm',600);
 g.p.y=115;g.input.x=1;g.input.y=-1;
 g.command('dodge');ticks(g,5);
 const q={x:g.p.x+39,y:g.p.y+83,dir:1,speed:40,vy:0,damage:13,force:180,life:52,style:'dwarfAxe',name:'Axe Throw'};
 g.projectiles.push(q);g.input.x=0;g.input.y=0;ticks(g,2);
 assert.ok(g.projectiles.includes(q));assert.equal(g.p.hp,g.p.max);
 ticks(g,29);
 assert.ok(g.p.y>0);assert.ok(g.p.denkoAirUsed);
 assert.equal(g.playerMove('dodge'),false);
 assert.ok(g.p.vy<0);tap(g);assert.equal(g.p.move.def.name,'Raigeki');
});
test('Tenrai latches all eight directions and defaults down and turns toward backward casts during charge',()=>{
 for(const face of [-1,1])for(const [x,y] of [[0,0],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
  const g=practice('storm',600),p=g.p;
  p.y=140;p.vy=-170;p.face=face;g.input.x=x;g.input.y=y;g.command('special');
  const m=p.move;assert.equal(m.def.name,'Tenrai');assert.equal(p.face,face);
  g.input.x=-x;g.input.y=-y;
  const shotFacing=Math.sign(x)||face;
  ticks(g,2);assert.equal(p.face,face);
  ticks(g,1);assert.equal(p.face,shotFacing);
  ticks(g,4);assert.equal(p.y,140);assert.equal(p.stormEnergy,100);assert(!m.rays);
  ticks(g,1);const [main,...branches]=m.rays;
  const dx=x||y?x:0,dy=x||y?y:1;
  assert.equal(branches.length,4);
  assert.equal(Math.sign(main.x2-main.x),dx);
  assert.equal(Math.sign(main.y2-main.y),dy);
  for(const r of m.rays)assert.ok(r.y<=FLOOR&&r.y2<=FLOOR);
  assert.equal(main.ground,dy>0);
  assert.equal(p.stormEnergy,65);assert.equal(p.face,shotFacing);
  assert.equal(heroKey(g),'tenraiAim'+(main.y2<main.y?(x?7:6):main.y2>main.y?(x?1:2):0));
  ticks(g,9);assert.equal(p.move,m);ticks(g,1);
  assert.equal(Math.sign(p.vy),dx===0&&dy>0?1:-1);
  for(let i=0;i<80&&m.landedAt===undefined;i++)g.tick();
  assert.ok(m.landedAt);
  const xAtLanding=p.x;ticks(g,21);
  assert.equal(p.move,m);assert.equal(p.x,xAtLanding);assert.equal(p.y,0);
  ticks(g,1);assert.equal(p.move,null);
  g.jump();ticks(g,10);g.command('special');assert.equal(p.move.def.name,'Tenrai');
 }
});
test('Tenrai requires airborne Storm Energy, and Denkō Sekka settle and the once-per-jump latch block it',()=>{
 const g=practice('storm',600),p=g.p;
 assert.equal(g.playerMove('spin'),false);
 p.y=110;p.stormEnergy=34;assert.equal(g.playerMove('spin'),false);
 p.stormEnergy=100;p.denkoSettleUntil=10;assert.equal(g.playerMove('spin'),false);
 ticks(g,10);p.y=110;assert(g.playerMove('spin'));
 g.applyDamage('hero',6,10,-1,'test');assert.equal(p.move,null);assert.equal(p.stormEnergy,100);
 p.stagger=0;assert.equal(g.playerMove('spin'),false);
});
test('Tenrai pierces with one main and one branch hit per enemy and preserves the lock through follow-ups',()=>{
 const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'both',trollHP:true});
 g.p.x=1450;g.p.y=45;g.t.x=1690;g.d.x=1810;g.d.y=82;
 g.d.weaknesses=['lightning'];
 g.input.x=1;g.command('special');ticks(g,8);const m=g.p.move;
 assert.equal(g.hitstopFrames,3);assert.equal(g.t.tenraiShock.until-g.frame,20);
 assert.equal(g.d.tenraiShock.until-g.frame,60);
 assert(g.timeline.some(h=>h.who==='troll'&&h.move==='Tenrai · Main Bolt'));
 assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Tenrai · Main Bolt'));
 const until=g.t.tenraiShock.until;
 g.applyDamage('troll',5,60,1,'follow-up');
 ticks(g,9);assert.equal(g.t.tenraiShock.until,until);
 for(const kind of ['troll','dwarf']){
  const log=g.timeline.filter(h=>h.who===kind&&h.move?.startsWith('Tenrai'));
  assert.ok(log.length>=1&&log.length<=2);
 }
 assert.equal(m.contacts.size,2);
});
test('Tenrai drops a flyer and applies short or reduced reactions to bosses and resistant enemies',()=>{
 const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne',trollHP:true});
 g.p.x=g.d.x;g.p.y=154;g.d.y=95;g.t.x=g.d.x+500;
 assert(g.playerMove('spin'));ticks(g,8);assert.ok(g.d.tenraiShock.drop);
 ticks(g,19);assert.equal(g.d.y,0);assert(g.d.down>g.frame);
 ticks(g,130);assert(g.d.y>60);
 for(const boss of [false,true]){
  const other=practice('storm',259);other.p.y=44;other.input.x=1;
  other.t.boss=boss;other.t.resistances=['lightning'];
  assert(other.playerMove('spin'));ticks(other,8);
  assert.equal(other.t.tenraiShock.until-other.frame,boss?8:10);
  assert.equal(hits(other).find(h=>h.move==='Tenrai · Main Bolt').damage,10.5);
 }
});

function beginKurogane(g, source='keyboard'){
 g.actionInput('attack',true,source);
 ticks(g,60);
 assert.equal(g.p.move?.def.name,'Kurogane Arashi');
 return g.metalLift;
}
function kuroganeThrows(g){
 return g.projectiles.filter(q=>q.name==='Kurogane Arashi');
}
test('Kurogane releases to the first Kugutsu Sanren hit one frame before metal rises',()=>{
 const g=practice('magnetic',200);
 g.actionInput('attack',true);ticks(g,59);
 assert.equal(g.metalLift,null);
 g.actionInput('attack',false);
 assert.equal(g.p.move.def.name,'Kugutsu Sanren');
 ticks(g,100);
 assert.equal(hits(g).length,1);
 assert.equal(kuroganeThrows(g).length,0);
});
test('Kurogane commits on the first rising frame or during the lift and throws at the apex',()=>{
 for(const releaseDelay of [0,11,40]){
  const g=practice('magnetic',240),lift=beginKurogane(g,'controller');
  const first=lift.entries[0];
  assert.equal(lift.start,g.frame);
  assert(first.item.y>first.y);
  assert.equal(g.p.y,0);
  assert(!magneticSword(g).outbound);
  assert(!lift.released);
  g.actionInput('attack',false,'keyboard');
  assert(!lift.released);
  ticks(g,releaseDelay);
  assert.equal(kuroganeThrows(g).length,0);
  g.actionInput('attack',false,'controller');
  assert(lift.released);
  const untilThrow=Math.max(1,25-releaseDelay);
  ticks(g,untilThrow-1);
  assert.equal(kuroganeThrows(g).length,0);
  ticks(g,1);
  assert.equal(kuroganeThrows(g).length,6);
  assert.equal(g.p.y,0);
  assert(!magneticSword(g).outbound);
  assert(!g.kugutsu);
 }
});
test('Kurogane caps the lift at six and fills an undersupplied cast with distinct buried metal',()=>{
 const g=practice('magnetic',230);
 g.looseObjects=Array.from({length:8},(_,i)=>({x:g.p.x+i*58,y:0,kind:'metal'}));
 assert.equal(beginKurogane(g).entries.length,6);
 assert.equal(g.looseObjects.filter(item=>item.carry).length,6);
 assert.equal(g.metalLift.entries.filter(entry=>entry.buried).length,0);
 const dry=practice('magnetic',180);
 dry.looseObjects=[{kind:'crate',metal:true,x:dry.p.x+30,y:0},{kind:'metal',manipulated:true,x:dry.p.x+70,y:0}];
 const {entries}=beginKurogane(dry);
 assert.equal(entries.length,6);
 const buried=entries.filter(entry=>entry.buried);
 assert.equal(buried.length,5);
 assert.equal(new Set(buried.map(entry=>entry.x)).size,5);
 assert.equal(new Set(buried.map(entry=>entry.item.variant)).size,5);
 assert.equal(dry.effects.filter(effect=>effect.kind==='kuroganeSoil').length,5);
});
test('Kurogane divides six pieces evenly between onscreen targets and avoids a self-target',()=>{
 const g=practice('magnetic',240);
 g.options.trollHP=true;g.d.hp=g.d.max;g.d.x=g.p.x+420;g.d.machine=true;
 const lift=beginKurogane(g);
 assert.equal(lift.entries.length,6);
 assert(lift.entries.some(entry=>entry.actor===g.d));
 assert(g.d.magneticCarry);
 g.actionInput('attack',false);ticks(g,25);
 const thrown=kuroganeThrows(g);
 assert.equal(thrown.length,6);
 assert.equal(thrown.filter(q=>q.target===g.t).length,3);
 assert.equal(thrown.filter(q=>q.target===g.d).length,3);
 assert.equal(thrown.find(q=>q.actor===g.d).target,g.t);
 ticks(g,50);
 assert(!g.d.magneticCarry);
 assert(hits(g).some(event=>event.move==='Kurogane Arashi'));
});
test('Kurogane restores suspended actors and props when interrupted or when the gem expires',()=>{
 for(const reason of ['hit','expiry']){
  const g=practice('magnetic',200);
  g.d.hp=g.d.max;g.d.x=g.p.x+430;
  const item={kind:'barrel',metal:true,x:g.p.x+50,y:0};
  g.looseObjects=[item];
  const lift=beginKurogane(g);
  ticks(g,8);g.actionInput('attack',false);
  assert(lift.released&&g.d.magneticCarry&&item.carry&&item.y>0);
  if(reason==='hit')g.applyDamage('hero',7,80,-1,'Abort');
  else {g.gem.limit=g.frame-g.gem.begun+1;ticks(g,1);}
  assert.equal(g.metalLift,null);
  assert.equal(g.chargeGesture,null);
  assert.equal(g.p.move,null);
  assert.equal(g.d.magneticCarry,false);
  assert.equal(g.d.y,0);
  assert.equal(item.carry,null);
  assert.equal(item.y,0);
  ticks(g,60);
  assert.equal(g.looseObjects.length,1);
  assert.equal(kuroganeThrows(g).length,0);
 }
});
test('Kurogane completes a targetless throw and lands existing props with their identities intact',()=>{
 const g=practice('magnetic');
 g.t.hp=0;
 const axe={kind:'axe',metal:true,x:g.p.x+30,y:0};
 g.looseObjects=[axe];
 beginKurogane(g);g.actionInput('attack',false);ticks(g,25);
 assert.equal(kuroganeThrows(g).length,6);
 assert(kuroganeThrows(g).every(q=>!q.target));
 ticks(g,60);
 assert.equal(g.p.move,null);
 assert.equal(g.metalLift,null);
 assert.equal(kuroganeThrows(g).length,0);
 assert.equal(g.looseObjects.length,1);
 assert.equal(g.looseObjects[0].kind,'axe');
 assert.equal(g.looseObjects[0].y,0);
 assert(!magneticSword(g).outbound);
});

test('Magnetic boomerang hits outbound and returning, and Jirai launches one orb per Special',()=>{
 const g=practice('magnetic',227);g.options.trollHP=true;g.input.x=1;g.command('special');
 assert.equal(g.p.move.id,'hyper');
 const move=g.p.move;
 ticks(g,137);assert.equal(g.magneticBlade,null);assert(move.caughtAt>0);
 assert.equal(hits(g).filter(e=>e.move==='Magnetic Boomerang').length,2);
 ticks(g,15);g.input.x=0;g.command('special');ticks(g,30);assert.equal(g.p.orbs,3);
 g.command('special');ticks(g,3);assert.equal(g.p.orbs,3);
 ticks(g,1);assert.equal(g.p.orbs,2);
 assert.equal(g.projectiles.filter(q=>q.style==='jiraiBomb').length,1);
 g.command('special');ticks(g,6);assert.equal(g.p.orbs,2);
 g.command('special');ticks(g,4);assert.equal(g.p.orbs,1);
 assert.equal(g.projectiles.filter(q=>q.style==='jiraiBomb').length,2);
});

test('Magnetic Boomerang rips back at full range and immediately at a wall, in both directions',()=>{
 for(const dir of [-1,1])for(const withWall of [false,true]){
  const g=practice('magnetic',450);
  g.p.x=dir>0?1260:2090;g.t.x=g.p.x+dir*(withWall?470:390);
  g.options.trollHP=true;
  const wallX=g.p.x+dir*350;
  if(withWall)g.wall={x:wallX,hp:3,until:250,dir:0};
  g.input.x=dir;g.command('special');g.input.x=0;
  const move=g.p.move;
  for(let i=0;i<110&&move.ripAt===undefined;i++)ticks(g,1);
  const sword=g.magneticBlade;
  assert.equal(move.ripAt,g.frame);
  assert.equal(sword.returning,true);
  assert.equal(heroKey(g),'jiraiGather');
  const turnX=sword.x;
  assert(Math.abs(turnX-(withWall?wallX-dir*89:sword.end))<.001);
  assert.equal(g.effects.some(f=>f.kind==='boomerangWall'),withWall);
  ticks(g,1);assert((sword.x-turnX)*dir<0);
  assert(Math.abs(sword.x-turnX)>16.9);
  ticks(g,5);assert.equal(heroKey(g),'hyper2');
  ticks(g,77);
  assert(move.caughtAt>0);
  assert.equal(hits(g).filter(e=>e.move==='Magnetic Boomerang').length,withWall?0:2);
 }
});

test('Hanpatsu counters only during its active window and rewards a perfect guard',()=>{
 for(const [age,damage,knock] of [[5,18,true],[11,12,false]]){
  const g=practice('magnetic',104);g.gem.begun=-200;g.command('dodge');ticks(g,age);
  const health=g.p.hp,begin=g.gem.begun;
  g.applyDamage('hero',21,130,-1,'Club swing',0,'normal',0,g.t);
  assert.equal(g.p.hp,health);assert.equal(g.p.move?.hanpatsu.target,g.t);
  assert.equal(g.gem.begun-begin,age===5?90:0);
  ticks(g,9);assert.equal(hits(g).length,0);assert.equal(heroKey(g),'hanpatsuDraw');
  ticks(g,1);assert.equal(hits(g)[0].damage,damage);assert.equal(Boolean(hits(g)[0].knocked),knock);
  assert.equal(heroKey(g),'hanpatsuPalm');
  g.applyDamage('hero',10,130,-1,'Recovery strike',0,'normal',0,g.t);
  assert.equal(g.p.hp,health-10);
 }
 for(const age of [1,22]){
  const g=practice('magnetic');g.command('dodge');ticks(g,age);
  g.applyDamage('hero',12,130,-1,'Club swing',0,'normal',0,g.t);
  assert.equal(g.p.hp,88);
 }
});
test('Hanpatsu absorbs energy, dissolves physical projectiles, and lets grabs through',()=>{
 const g=practice('magnetic');g.gem.begun=-300;g.command('dodge');ticks(g,4);
 g.applyDamage('hero',10,90,-1,'Magic bolt',0,'energy',0,{projectileType:'energy'});
 assert.equal(g.gem.begun,-84);
 assert.equal(g.p.move.hanpatsu,undefined);
 ticks(g,6);g.applyDamage('hero',10,90,-1,'Axe',0,'normal',0,{projectileType:'physical'});
 assert.equal(g.gem.begun,-84);assert.equal(g.p.hp,100);
 g.applyDamage('hero',10,90,-1,'Energy beam',0,'energy',0,{projectileType:'energy'});
 assert.equal(g.gem.begun,g.frame);
 g.applyDamage('hero',10,90,-1,'Grab',0,'normal',0,g.t);assert.equal(g.p.hp,90);
 const repeat=practice('magnetic');repeat.command('dodge');ticks(repeat,36);
 assert(!repeat.playerMove('dodge'));ticks(repeat,6);assert(repeat.playerMove('dodge'));
});
test('Hanpatsu repels a second attacker without a second palm hit',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'both'});
 g.t.x=g.p.x+95;g.d.x=g.p.x+112;g.d.slideWeight='light';
 g.command('dodge');ticks(g,4);
 g.applyDamage('hero',12,145,-1,'Swing',0,'normal',0,g.t);
 g.applyDamage('hero',12,145,-1,'Axe slash',0,'normal',0,g.d);
 assert.equal(g.d.stagger-g.frame,30);
 ticks(g,24);assert.equal(g.timeline.filter(h=>h.move==='Hanpatsu').length,1);
 assert(g.d.down>g.frame);
});

test('Denji Arashi commits half the meter at its first pulse and locks out repeat, directional, and interrupted casts',()=>{
 const g=practice('magnetic',160);g.p.y=80;
 g.input.x=1;g.command('special');assert.equal(g.p.move,null);
 g.input.x=0;g.p.denjiDodgeUntil=1;g.command('special');assert.equal(g.p.move,null);
 ticks(g,1);g.command('special');assert.equal(g.p.move.def.name,'Denji Arashi');
 const move=g.p.move,start=g.frame,heldY=g.p.y;
 ticks(g,18);assert.equal(g.p.y,heldY);assert.equal(g.gem.begun,0);
 ticks(g,1);assert.equal(g.gem.begun,-900);assert.equal(g.hitstopFrames,4);
 assert.equal(g.applyDamage('hero',8,30,1,'Invincibility test'),false);
 ticks(g,24);assert.equal(g.frame-start,43);assert.equal(g.hitstopFrames,10);
 assert.equal(g.applyDamage('hero',8,30,1,'Invincibility test'),false);
 ticks(g,1);assert.equal(g.applyDamage('hero',8,30,1,'Release test'),true);
 ticks(g,15);g.command('special');assert.equal(g.p.move,null);assert(g.p.denjiUsed);
 assert.equal(move.landedAt,undefined);
 const interrupted=practice('magnetic',160);interrupted.p.y=90;
 interrupted.command('special');ticks(interrupted,18);
 interrupted.applyDamage('hero',8,30,1,'Startup test');ticks(interrupted,10);
 assert.equal(interrupted.gem.begun,0);assert.equal(interrupted.denjiWaves.length,0);
 assert.equal(interrupted.p.move,null);
 const swordBusy=practice('magnetic',160);swordBusy.p.y=90;swordBusy.magneticBlade={};
 swordBusy.command('special');assert.equal(swordBusy.p.move,null);
});

test('Denji Arashi expands in three ranges, cancels wind-up, and destroys enemy projectiles',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'both',trollHP:true});
 g.p.x=1360;g.p.y=90;g.d.x=1550;g.t.x=2175;
 g.dwarfMove('chop');
 g.projectiles.push({x:1530,y:110,life:100,style:'testShot',hostile:true,dir:1,speed:0,damage:12});
 g.command('special');ticks(g,29);
 assert.equal(g.d.move,null);assert(g.d.denjiHalt.until>g.frame);
 assert.equal(g.projectiles.length,0);assert(g.effects.some(f=>f.kind==='denjiShatter'));
 assert.equal(g.timeline.filter(h=>h.move==='Denji Arashi'&&h.who==='dwarf').length,1);
 assert.equal(g.timeline.filter(h=>h.move==='Denji Arashi'&&h.who==='troll').length,0);
 ticks(g,24);
 const damage=(who)=>Array.from(g.timeline.filter(h=>h.move==='Denji Arashi'&&h.who===who),h=>h.damage);
 assert.deepEqual(damage('dwarf'),[5,5,5]);assert.deepEqual(damage('troll'),[5]);
});

test('Denji Arashi applies machine damage and weight-based berserk rolls, and survivors attack the nearest actor',()=>{
 for(const [chance,light,berserk] of [[.49,false,true],[.50,false,false],[.49,true,true],[.50,true,false]]){
  context.Math.random=()=>chance;
  try{
   const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',trollHP:true,heroHP:true});
   g.p.x=1450;g.p.y=110;g.d.x=1700;g.t.x=1775;
   if(light)g.d.slideWeight='light';
   g.command('special');ticks(g,54);
   const contacts=g.timeline.filter(h=>h.move==='Denji Arashi'&&h.who==='dwarf');
   assert.equal(contacts.length,3);assert(contacts.every(h=>h.damage===37.5));
   assert.equal(Boolean(g.d.denjiBerserk),berserk);
   if(berserk){
    ticks(g,57);
    assert(g.timeline.some(h=>h.who==='troll'&&h.move==='Berserk Piston Strike'&&h.damage===13));
    g.applyDamage('dwarf',2,0,1,'Interrupt');assert(g.d.denjiBerserk);
    const until=g.d.denjiBerserk.until;ticks(g,until-g.frame);
    assert.equal(g.d.denjiBerserk,null);assert(g.effects.some(f=>f.kind==='denjiReboot'));
   }
  }finally{delete context.Math.random;}
 }
});

test('Denji Arashi halts robot bosses for 60 frames without turning them berserk',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',trollHP:true});
 g.p.y=90;g.d.x=g.p.x+200;g.d.boss=true;
 g.command('special');ticks(g,53);
 assert.equal(g.d.denjiBerserk,undefined);assert(g.d.denjiHalt.until-g.frame>=50);
 const move=g.p.move;
 for(let f=0;f<60&&move.landedAt===undefined;f++)ticks(g,1);
 assert(move.landedAt);ticks(g,19);assert.equal(g.p.move,move);ticks(g,1);
 assert.equal(g.p.move,null);
 g.command('jump');ticks(g,8);g.command('special');
 assert.equal(g.p.move,null,'insufficient energy for a second use with standard duration');
});

function startHikiyose(g,dir=1){
 g.input.x=dir;g.input.run=true;tap(g);
 g.input.x=0;g.input.run=false;
 const move=g.p.move;assert.equal(move?.def.name,'Hikiyose');return move;
}
function hikiyoseUntil(g,move,stage,limit=120){
 for(let f=0;f<limit&&move.stage!==stage;f++)ticks(g,1);
 assert.equal(move.stage,stage);
}

test('Hikiyose stabs the first enemy, holds standard targets and launches them with the magnetic flying knee',()=>{
 for(const variant of ['standard','heavy','machine','boss']){
  const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:variant==='machine'?'machine':'both',trollHP:true});
  g.p.x=1270;g.d.x=1640;g.t.x=1810;
  if(variant==='heavy'||variant==='boss')g.d.slideWeight='heavy';
  if(variant==='boss')g.d.boss=true;
  const move=startHikiyose(g);
  ticks(g,15);assert.equal(move.blade,undefined);
  ticks(g,1);assert.equal(move.stage,'flight');
  hikiyoseUntil(g,move,'lock');
  assert.equal(move.target,g.d);assert.equal(g.hitstopFrames,5);
  assert.equal(Boolean(g.d.hikiHeld),variant==='standard'||variant==='machine');
  const stabbedAt=g.d.x;
  hikiyoseUntil(g,move,'impact');
  assert.equal(g.hitstopFrames,10);assert.equal(g.d.hikiHeld,false);
  const hits=g.timeline.filter(h=>h.move.startsWith('Hikiyose'));
  assert(hits.every(h=>h.who==='dwarf'));
  assert.equal(hits[1].damage,variant==='machine'?9:6);
  assert.equal(hits[0].damage,variant==='machine'?21:14);
  assert.equal(hits[0].knocked,variant==='machine'||variant==='standard');
  if(variant==='boss')assert(move.rebound);
  assert(Math.abs(g.p.x-stabbedAt)<85);
  ticks(g,55);assert.equal(g.hikiyose,null);assert.equal(g.p.y,0);
 }
});

test('Hikiyose uses ground anchors, kicks away from a wall, and recalls above a pit without zipping',()=>{
 for(const mode of ['ground','wall','pit'])for(const dir of [-1,1]){
  const g=practice('magnetic',400);g.t.hp=0;g.p.x=dir>0?1250:2100;
  if(mode==='wall')g.wall={x:g.p.x+dir*350,until:250,dir:0,hp:3};
  if(mode==='pit')g.options.ledges=[{x:g.p.x+dir*590,end:g.p.x+dir*850,dir,pit:true}];
  const m=startHikiyose(g,dir);
  if(mode==='pit'){
   hikiyoseUntil(g,m,'drift');assert.equal(g.p.move,null);
   const from=g.p.x;ticks(g,45);
   assert.equal(g.p.x,from);assert.equal(g.hikiyose,null);continue;
  }
  hikiyoseUntil(g,m,'impact');
  assert.equal(m.anchor.kind,mode);assert.equal(Boolean(m.rebound),mode==='wall');
  const contact=g.p.x;ticks(g,55);
  assert.equal(g.hikiyose,null);assert.equal(g.p.y,0);
  assert(Math.abs(g.p.x-contact-(mode==='wall'?-dir*124:0))<.001);
 }
});

test('Hikiyose takes light damage through its zip while a heavy hit snaps the tether and locks sword moves',()=>{
 const g=practice('magnetic',495);g.options.trollHP=true;
 const m=startHikiyose(g);hikiyoseUntil(g,m,'pull');
 const hp=g.p.hp;g.input.x=-1;
 g.applyDamage('hero',7,130,-1,'Light hit');
 assert.equal(g.p.hp,hp-7);assert.equal(g.p.move,m);
 g.applyDamage('hero',16,465,-1,'Heavy hit');ticks(g,1);
 assert.equal(g.p.move,null);assert.equal(g.hikiyose?.stage,'drift');
 assert.equal(g.playerMove('combo'),false);
 ticks(g,55);assert.equal(g.hikiyose,null);
 assert(!hits(g).some(h=>h.move==='Hikiyose · Knee'));
 const interrupted=practice('magnetic',495);
 const windup=startHikiyose(interrupted);hikiyoseUntil(interrupted,windup,'lock');
 interrupted.applyDamage('hero',7,65,-1,'Interrupt');ticks(interrupted,1);
 assert.equal(interrupted.hikiyose?.stage,'drift');assert.equal(interrupted.p.move,null);
});

function launchMagneticShot(g,hold=0){
 g.actionInput('arrowTrigger',true,'controller');ticks(g,hold);
 g.actionInput('arrowTrigger',false,'controller');
 const move=g.p.move;
 assert(move);ticks(g,move.id==='power'?4:5);return {move,shot:g.projectiles.at(-1)};
}

test('Jishin fires below 36 frames, bends toward metal, and limits Reina to one needle',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',trollHP:true});
 g.p.x=1280;g.d.x=1850;g.t.x=2110;
 const {move,shot}=launchMagneticShot(g,35);
 assert.equal(move.def.name,'Jishin');assert.equal(g.gem.begun,0);
 assert.equal(shot.style,'jishin');assert.equal(shot.angle,0);
 ticks(g,12);assert(shot.angle<-.04&&shot.angle>=-Math.PI/12);
 assert.equal(g.playerMove('shot'),false);
 ticks(g,26);
 assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Jishin'&&h.damage===7.5));
 assert.equal(g.hitstopFrames,3);assert.equal(g.projectiles.length,0);
 const air=practice('magnetic');air.p.y=70;air.actionInput('arrowTrigger',true);
 assert.equal(air.chargeGesture,null);assert.equal(air.playerMove('power'),false);
});

test('Michibiki commits one bolt and a tenth of the meter, curves, coasts, and releases on dodge',()=>{
 const g=practice('magnetic',640);g.p.x=1330;g.t.x=2130;
 const from=g.p.x,{move,shot}=launchMagneticShot(g,36);
 assert.equal(move.def.name,'Michibiki');assert.equal(g.gem.begun,-180);
 assert.equal(g.projectiles.length,1);assert.equal(shot.control,move);assert.equal(shot.angle,0);
 g.input.y=-1;ticks(g,8);assert(Math.abs(shot.angle-Math.PI/15)<1e-8);
 assert(Math.abs(g.p.x-(from-1120/12))<1e-8);
 const heldX=g.p.x;g.input.x=1;g.input.y=0;ticks(g,4);
 assert.equal(g.p.x,heldX);assert(Math.abs(shot.angle-Math.PI/15)<1e-8);
 g.command('jump');assert.equal(g.p.vy,0);assert.equal(g.playerMove('combo'),false);
 g.actionInput('dodge',true);assert.equal(g.p.move?.def.name,'Hanpatsu');assert.equal(shot.control,null);
 g.input.y=1;ticks(g,1);assert(Math.abs(shot.angle-Math.PI/15)<1e-8);
 const low=practice('magnetic',600);low.gem.begun=-1690;
 const fallback=launchMagneticShot(low,36);
 assert.equal(fallback.move.def.name,'Jishin');assert.equal(low.gem.begun,-1690);
});

test('Michibiki steers over low solid cover and hits flying targets, while breakable objects stop the shot',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'airborne',trollHP:true});
 g.p.x=1300;g.d.x=1930;g.d.y=g.d.flightHeight=223;g.t.x=2120;
 const cover={kind:'crate',solid:true,height:161,x:1700,y:0};
 g.looseObjects.push(cover);
 const {move,shot}=launchMagneticShot(g,36);
 g.input.y=-1;ticks(g,10);g.input.y=0;ticks(g,22);
 assert.equal(shot.life,0);assert(g.looseObjects.includes(cover));
 assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Michibiki'&&h.damage===35&&h.knocked));
 assert(g.d.y<223);assert(g.d.vy<0);assert(move.releaseAt!==undefined);
 const breakable=practice('magnetic',700);breakable.p.x=1300;breakable.t.x=2100;
 const barrel={kind:'barrel',breakable:true,height:52,x:1700,y:0};breakable.looseObjects.push(barrel);
 const fired=launchMagneticShot(breakable,36);
 breakable.input.y=1;ticks(breakable,15);breakable.input.y=0;ticks(breakable,14);
 assert.equal(fired.shot.life,0);assert(!breakable.looseObjects.includes(barrel));assert.equal(hits(breakable).length,0);
});

test('Michibiki keeps its heading on hit, hits machines for 52.5, and leaves bosses standing',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine',trollHP:true});
 g.p.x=1300;g.d.x=1780;g.t.x=2100;
 const {shot}=launchMagneticShot(g,36);
 g.input.y=1;ticks(g,8);g.applyDamage('hero',8,135,-1,'Enemy tap');
 const aim=shot.angle;g.input.y=-1;ticks(g,17);
 assert.equal(shot.control,null);assert.equal(shot.angle,aim);
 assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Michibiki'&&h.damage===52.5&&h.knocked));
 const boss=practice('magnetic',470);boss.p.x=1300;boss.t.x=1810;boss.t.boss=true;
 launchMagneticShot(boss,36);ticks(boss,27);
 assert(hits(boss).some(h=>h.move==='Michibiki'&&h.damage===35&&!h.knocked&&h.force===0));
});

test('Jirai Sanrin commits energy on frame 22 and keeps orbs while Reina uses Attack',()=>{
 const g=practice('magnetic',400);g.command('special');ticks(g,21);
 assert.equal(g.p.orbs,0);assert.equal(g.gem.begun,0);
 ticks(g,1);assert.equal(g.p.orbs,3);assert.equal(g.gem.begun,-540);
 ticks(g,8);g.p.y=70;g.actionInput('attack',true);
 assert.equal(g.p.move?.def.name,'Kusabi Otoshi');assert.equal(g.p.orbs,3);
 const cancelled=practice('magnetic',400);cancelled.command('special');ticks(cancelled,21);
 cancelled.applyDamage('hero',7,100,-1,'Interrupt');ticks(cancelled,2);
 assert.equal(cancelled.p.orbs,0);assert.equal(cancelled.gem.begun,0);
});
test('Jirai replaces directional and airborne specials until the final bomb detonates',()=>{
 const g=practice('magnetic',465);g.command('special');ticks(g,30);
 assert.equal(g.playerMove('hyper'),false);assert.equal(g.playerMove('spin'),false);
 g.input.x=-1;g.actionInput('special',true,'keyboard');g.input.x=0;
 ticks(g,10);assert.equal(g.p.orbs,2);assert.equal(g.p.face,-1);
 g.p.y=80;g.input.y=-1;g.command('special');ticks(g,10);
 assert.equal(g.p.orbs,1);assert.equal(g.lastMove.p.id,'jiraiThrow');
 g.command('special');ticks(g,10);assert.equal(g.p.orbs,0);
 assert.equal(g.p.move,null);assert.equal(g.jiraiInPlay(),true);
 g.command('special');assert.equal(g.p.move,null);
 ticks(g,40);assert.equal(g.jiraiInPlay(),false);
 g.p.y=0;g.p.vy=0;g.input.y=0;g.input.x=1;g.command('special');
 assert.equal(g.p.move?.id,'hyper');
});
test('Jirai orbit contact spends just one orb and stuns according to enemy weight',()=>{
 for(const [role,damage,stun] of [['medium',8,90],['heavy',8,45],['boss',8,15],['robot',12,120]]){
  const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:role==='robot'?'machine':'both'});
  g.t.x=g.p.x+360;g.d.x=g.p.x+480;
  const target=['medium','robot'].includes(role)?g.d:g.t;
  if(role==='boss')target.boss=true;
  g.command('special');ticks(g,82);
  const x=g.orbPosition(0).x;
  target.x=x+25;
  g.updateOrbitingOrbs();
  assert.equal(g.p.orbs,2);assert.equal(g.timeline[0].damage,damage);
  assert.equal(target.jiraiStun.end-g.frame,stun);assert.equal(g.hitstopFrames,6);
  g.activate('storm');assert.equal(g.p.orbs,0);
 }
});
test('Jirai circles for ten seconds and projectiles do not consume its orbs',()=>{
 const g=practice('magnetic',450);g.command('special');ticks(g,22);
 const spawned=g.frame;assert.equal(g.p.jiraiUntil-spawned,600);
 g.applyDamage('hero',6,10,-1,'Thrown projectile',0,'normal',0,{style:'dwarfAxe'});
 assert.equal(g.p.orbs,3);
 ticks(g,599);assert.equal(g.p.orbs,3);
 ticks(g,1);assert.equal(g.p.orbs,0);assert.equal(g.effects.filter(f=>f.kind==='jiraiFade').length,3);
});
test('Jirai bombs can be lobbed in the air, pull before detonating, and never hurt Reina',()=>{
 const g=practice('magnetic',390);
 g.command('special');ticks(g,30);g.p.y=48;g.p.vy=30;
 g.command('special');ticks(g,4);assert.equal(g.p.orbs,2);assert.equal(g.projectiles[0]?.style,'jiraiBomb');
 for(let i=0;i<24&&!g.jiraiBlasts.length;i++)ticks(g,1);
 assert.equal(g.jiraiBlasts.length,1);const before=g.t.x,x=g.jiraiBlasts[0].x;
 assert.equal(hits(g).length,0);ticks(g,1);assert(Math.abs(g.t.x-x)<Math.abs(before-x));
 ticks(g,2);assert.equal(hits(g)[0].damage,15);assert.equal(g.hitstopFrames,8);assert.equal(g.p.hp,100);
});

test('Jirai detonation reaches beyond its old radius, launches standard enemies, and respects heavy and boss reactions',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'both'});
 const x=g.p.x+420;
 g.d.x=x-145;g.t.x=x+150;
 const detonate=()=>{
  const bomb={style:'jiraiBomb',room:g.room,dir:1,x,y:0,startX:x,startY:0,endX:x,
   floor:0,flight:20,fired:g.frame-20,life:1,trail:[]};
  g.updateJiraiBomb(bomb);
  assert.equal(g.jiraiBlasts.length,1);
  assert.equal(g.jiraiBlasts[0].effect.burstAt,undefined);
  ticks(g,3);
  assert.equal(g.jiraiImpact.frame,g.visualFrame);
 };
 detonate();
 const results=g.timeline.filter(h=>h.move==='Jirai Sanrin · Detonation');
 assert(results.some(h=>h.who==='dwarf'&&h.force>=700&&h.knocked));
 assert(results.some(h=>h.who==='troll'&&h.force>=230&&!h.knocked));
 assert(g.d.recoil<0&&g.d.vy>250&&g.t.recoil>0);
 const pastRadius=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'both'});
 pastRadius.d.x=x+220;pastRadius.t.x=x+150;pastRadius.t.boss=true;
 pastRadius.updateJiraiBomb({style:'jiraiBomb',room:pastRadius.room,dir:1,x,y:0,startX:x,startY:0,endX:x,
  floor:0,flight:20,fired:-20,life:1,trail:[]});
 ticks(pastRadius,3);
 const distantHits=pastRadius.timeline.filter(h=>h.move==='Jirai Sanrin · Detonation');
 assert.equal(distantHits.length,1);
 assert.equal(distantHits[0].who,'troll');assert.equal(distantHits[0].force,0);
 assert.equal(pastRadius.t.x,x+150);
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
 assert(scrap&&scrap.target===g.visibleEnemies().sort((a,b)=>Math.abs(a.x-g.p.x)-Math.abs(b.x-g.p.x))[0]);
 assert(!g.looseObjects.includes(metal));
});

test('A held R2 lifts a controlled Clockwork Guard, then slams it into the floor without a hurl',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine'});
 g.p.x=1450;g.d.x=1534;g.t.x=1690;
 const hp=g.d.hp;
 let held=firePad(g,[7]);assert.equal(g.manipulation.candidate.type,'robot');
 ticks(g,24);assert(g.manipulation.slam);
 ticks(g,18);assert(g.d.manipulated&&g.d.y>=200);
 assert.equal(g.d.hp,hp);
 const peak=g.d.y;
 ticks(g,8);assert(g.d.y<peak);
 ticks(g,4);
 assert.equal(g.d.y,0);
 assert(g.d.hp<hp&&g.d.down>g.frame&&!g.d.manipulated);
 assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Magnetic Ground Slam'&&h.knocked));
 assert(g.effects.some(f=>f.kind==='magSlam'));
 firePad(g,[],held);ticks(g,20);
 assert(!g.projectiles.some(q=>q.bodyHurl));
 assert.equal(g.timeline.filter(h=>h.move==='Magnetic Ground Slam').length,1);
});

test('Tapped R2 hurls the controlled machine away in either direction and damages each collision',()=>{
 for(const face of [-1,1]){
  const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'machine'});
  g.p.x=1680;g.d.x=1680+face*100;g.t.x=1680+face*235;
  const hp=g.d.hp,trollHealth=g.t.hp;
  const held=firePad(g,[7]);firePad(g,[],held);
  ticks(g,10);
  const missile=g.projectiles.find(q=>q.bodyHurl);
  assert(missile&&missile.dir===face&&g.d.magneticCarry);
  ticks(g,25);
  assert.equal(g.d.magneticCarry,false);
  assert(g.d.hp<hp&&g.t.hp<trollHealth);
  for(const who of ['troll','dwarf']){
   const impacts=g.timeline.filter(h=>h.move==='Magnetic Enemy Hurl'&&h.who===who&&h.knocked);
   assert.equal(impacts.length,1,who);
  }
  assert(!g.timeline.some(h=>h.move==='Magnetic Ground Slam'));
 }
});

test('Releasing at the slam threshold commits the slam, while changing form releases the enemy safely',()=>{
 const g=practice('magnetic',415);g.d.hp=g.d.max;g.d.hasAxe=false;g.d.x=g.p.x+180;
 g.actionInput('unique',true);ticks(g,24);g.actionInput('unique',false);ticks(g,32);
 assert(g.timeline.some(h=>h.move==='Magnetic Ground Slam'));
 const held=practice('magnetic',415);held.d.hp=held.d.max;held.d.hasAxe=false;held.d.x=held.p.x+180;
 held.actionInput('unique',true);ticks(held,32);assert(held.d.y>82);
 held.activate('storm');ticks(held,40);
 assert(!held.d.manipulated);assert.equal(held.d.y,0);assert.equal(held.manipulation,null);
 assert(!held.timeline.some(h=>h.move==='Magnetic Ground Slam'));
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

test('Individual foliage tips move gently while the forest floor and seams stay anchored',()=>{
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

test('A six-block ice obstacle catches projectiles at its full height',()=>{
 assert.equal(ICE_WALL_BLOCKS,6);assert.equal(ICE_WALL_HEIGHT,168);
 assert.ok(ASSETS.ice.wallColumn.src.startsWith('data:image/webp;'));
 const g=practice('ice',450);
 g.wall={x:g.p.x+105,hp:3,until:g.frame+300,dir:0};
 const axe=y=>({x:g.wall.x-29,y,dir:1,speed:516,vy:0,style:'dwarfAxe',life:10});
 g.projectiles.push(axe(151));ticks(g,1);
 assert.equal(g.wall.hp,2);assert.equal(g.projectiles.length,0);
 g.projectiles.push(axe(ICE_WALL_HEIGHT+1));ticks(g,1);
 assert.equal(g.wall.hp,2);assert.equal(g.projectiles.length,1);
});

test('Backing away plays the walk stride in reverse while forward walking and running stay forward',()=>{
 const g=practice('normal');
 const keys=(face,speed)=>[0,1,2,3].map(i=>{g.p.face=face;g.p.speed=speed;g.p.distance=i*27+.5;return heroKey(g);});
 assert.deepEqual(keys(1,165),['walk0','walk1','walk2','walk3']);
 assert.deepEqual(keys(1,-165),['walk3','walk2','walk1','walk0']);
 assert.deepEqual(keys(-1,-165),['walk0','walk1','walk2','walk3']);
 g.p.face=1;g.p.speed=-290;g.p.distance=.5;assert.equal(heroKey(g),'run0');
});

test('Every form carries the wrist launcher through its idle, walk and run poses',()=>{
 const arms=context.gladeAPI.HERO_LAUNCHER_ARMS;
 assert(arms,'launcher data is loaded');
 for(const form of ['normal','fire','ice','storm','magnetic'])
  for(const pose of ['walk0','walk1','walk2','walk3','run0','run1','run2','run3'])
   assert(arms[form][pose]?.length===4,form+' '+pose);
 for(const pose of ['earthIdle','earthWalk0','earthWalk1','earthWalk2','earthRun0','earthRun1','earthRun2'])assert(arms.earth[pose],pose);
 assert(arms.magnetic.idle&&arms.fire.idle);
 for(const form of ['normal','ice','storm'])assert(!arms[form].idle,form+' idle art already shows its launcher');
});

test('Idle, walk, and run use consistent scale and grounded contact across all forms',()=>{
 const forms=['normal','earth','ice','fire','storm','magnetic'];
 const old={...art};
 try{
  for(const form of forms){
   const frames=form==='earth'?['earthIdle','earthWalk0','earthWalk1','earthWalk2','earthRun0','earthRun1','earthRun2']:['idle','walk0','walk1','walk2','walk3','run0','run1','run2','run3'];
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
    for(let i=0;i<(form==='earth'?3:4);i++){
     g.p.distance=i*(form==='earth'?(speed>250?22:14):(speed>250?33:27))+.5;
     const pose=heroPlacement(g,0);
     const backing=form!=='earth'&&speed<=250&&face<0;
     assert.equal(pose.pose,(form==='earth'?(speed>250?'earthRun':'earthWalk'):(speed>250?'run':'walk'))+(backing?3-i:i));
     assert.ok(Math.abs(effectPoint(pose,0,Math.max(...pose.key.support.map(([,y])=>y)))[1]-FLOOR)<1e-8);
     heights.push(pose.key.scale*pose.key.image.height);
    }
    assert.ok(Math.max(...heights)-Math.min(...heights)<1e-9,form);
    assert.ok(Math.abs(heights[0]-(speed>250?158:166))<1e-9,form);
   }
  }
 }finally{Object.assign(art,old);}
});

test('Ganpa Zan stays grounded and stops before its recovery finishes',()=>{
 for(const face of [-1,1]){
  const g=practice('earth',315);
  g.p.x=1610;g.t.x=g.p.x+face*315;g.p.face=face;g.input.x=face;g.input.run=true;
  const start=g.p.x, poses=new Set();
  g.t.guard=true;
  assert(g.playerMove('flying'));
  const m=g.p.move;
  while(g.frame-m.start<27){
   ticks(g,1);poses.add(heroKey(g));assert.equal(g.p.y,0);
  }
  assert.ok((g.p.x-start)*face>=1120*.2);
  assert.ok(poses.has('earthDrag')&&poses.has('earthCut'));
  assert.ok(hits(g).some(hit=>hit.knocked&&hit.move==='Ganpa Zan'));
  assert.ok(g.timeline.some(hit=>hit.guardBreak));
  assert.equal(g.t.guard,false);
  const x=g.p.x;
  while(g.p.move){ticks(g,1);assert.equal(g.p.x,x);}
 }
});

test('Daichi Gōken requires five presses and uses the Earth finisher fissure',()=>{
 const g=practice('earth',106);
 for(const gap of [16,20,24,28,69]){tap(g);ticks(g,gap);}
 assert.equal(hits(g).length,5);
 assert.equal(hits(g).filter(hit=>hit.knocked).length,1);
 assert.ok(g.effects.some(f=>f.kind==='earthFissure'));
});

test('Ganpeki braces against strikes, while grabs interrupt and directional steps evade',()=>{
 const g=practice('earth',105),hp=g.p.hp;
 tap(g,'dodge');ticks(g,4);
 assert(g.applyDamage('hero',20,480,1,'Strike',142,'normal',0,g.t));
 assert.equal(g.p.hp,hp-2);
 assert.equal(g.p.recoil,0);assert.equal(g.p.move.def.name,'Ganpeki');
 assert(g.applyDamage('hero',20,480,1,'Grab',142,'normal',0,{grab:true}));
 assert.equal(g.p.hp,hp-16);assert.equal(g.p.move,null);
 const slide=practice('earth',620);slide.input.x=1;tap(slide,'dodge');
 const x=slide.p.x;ticks(slide,3);
 assert.equal(slide.applyDamage('hero',20,480,1,'Strike',142,'normal'),false);
 ticks(slide,13);assert.ok(Math.abs(slide.p.x-x-112)<1e-8);
 assert.equal(slide.playerMove('dodge'),false);
});

test('Ganshi chips guards, knocks down and refreshes a nonstacking defense debuff',()=>{
 const g=practice('earth',420),p=g.p;
 for(const pose of ['earthLauncher','earthRecoil']){
  const meta=ASSETS.earth[pose];
  art.earth[pose]={...meta,image:{width:330,height:meta.py+1}};
 }
 g.t.guard=true;
 g.actionInput('arrowTrigger',true);
 ticks(g,40);g.actionInput('arrowTrigger',false);ticks(g,26);
 assert.equal(g.lastMove.p.def.name,'Ganshi');
 assert.equal(hits(g).filter(h=>h.move==='Ganshi'&&h.knocked).length,2);
 assert.ok(g.t.earthDefenseUntil>g.frame);
 assert.equal(g.t.guard,false);
 const hp=g.t.hp;
 g.applyDamage('troll',10,0,p.face,'QA check',0,'normal');
 assert.equal(g.t.hp,hp-12);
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

function jumpApex(g){
 let peak=g.p.y;
 for(let f=0;f<110&&(g.p.vy>0||g.p.y>0);f++){
  ticks(g,1);peak=Math.max(peak,g.p.y);
  if(g.p.vy<=0)break;
 }
 return peak;
}

test('Storm hold raises the single-jump apex by 50 percent and still permits one double jump',()=>{
 const base=practice('storm',600),g=practice('storm',600);
 base.command('jump');
 g.input.jumpHeld=true;g.actionInput('jump',true,'keyboard');
 ticks(g,11);assert.equal(g.p.gust,false);
 ticks(g,1);assert.equal(g.p.gust,true);assert.equal(g.p.double,false);
 const first=g.effects.find(f=>f.kind==='stormGustBurst');assert(first&&first.y>0);
 const peak=jumpApex(g);
 assert(Math.abs(peak/jumpApex(base)-1.5)<.004);
 assert(Math.abs(peak-189)<.35);assert.equal(g.p.double,false);
 g.input.jumpHeld=false;g.actionInput('jump',false,'keyboard');assert.equal(g.p.double,false);
 g.input.jumpHeld=true;g.actionInput('jump',true,'keyboard');assert.equal(g.p.double,true);
 assert(jumpApex(g)>240);
 assert.equal(g.effects.filter(f=>f.kind==='stormGustBurst').length,0);
 const vy=g.p.vy;g.actionInput('jump',true,'keyboard');assert.equal(g.p.vy,vy);
});

test('A midair Storm tap double jumps while a fresh hold can trigger the gust on descent',()=>{
 const tapped=practice('storm',600);tapped.actionInput('jump',true,'controller');ticks(tapped,7);
 tapped.actionInput('jump',false,'controller');tapped.input.jumpHeld=true;tapped.actionInput('jump',true,'controller');
 ticks(tapped,3);assert.equal(tapped.p.double,false);
 tapped.input.jumpHeld=false;tapped.actionInput('jump',false,'controller');
 assert.equal(tapped.p.double,true);assert.equal(tapped.p.gust,false);
 const held=practice('storm',600);
 held.actionInput('jump',true,'controller');held.actionInput('jump',false,'controller');ticks(held,27);
 assert(held.p.y>0&&held.p.vy<0);
 const down=readPad({mapping:'standard',buttons:Array.from({length:18},(_,i)=>Number(i===1)),axes:[0,0]});
 assert(down.actions.includes('jump'));held.input.jumpHeld=down.jumpHeld;held.actionInput('jump',true,'controller');
 ticks(held,12);assert.equal(held.p.gust,true);assert.equal(held.p.double,false);
 const up=readPad({mapping:'standard',buttons:Array(18).fill(0),axes:[0,0]},down.buttons);
 assert(up.releases.includes('jump'));held.input.jumpHeld=up.jumpHeld;held.actionInput('jump',false,'controller');
 assert.equal(held.p.double,false);
});

test('A double jump gains height and uses the tucked spin in every form',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form,650);
  g.command('jump');ticks(g,20);
  assert(g.p.y>0,form);
  const oldPeak=Math.max(g.p.y+20,126*(form==='earth'?.60:1)*1.125);
  g.command('jump');assert(g.p.double);
  assert.equal(vm.runInNewContext('doubleJumpTuck',context)(g),true,form);
  const peak=jumpApex(g);
  assert(Math.abs(peak-oldPeak*1.24)<.36,form+' apex '+peak);
 }
});

test('The double-jump spin retains each form’s calibrated sprite proportions for every frame',()=>{
 const forms=['normal','fire','ice','storm','magnetic','earth'],saved={...art};
 const spriteAtScale=vm.runInNewContext('reinaSprite',context);
 try{
  for(const form of forms){
   art[form]={};
   for(const pose of ['jump1','jump2','earthJump','denjiCurl0']){
    let source=ASSETS[form][pose];
    if(!source)continue;
    while(source.alias)source=ASSETS[form][source.alias];
    art[form][pose]={...source,image:{width:240,height:300}};
   }
   for(const face of [-1,1]){
    const g=practice(form,650);
    g.input.x=face;g.command('jump');ticks(g,20);g.command('jump');
    g.p.face=face;
    for(let frame=0;frame<24;frame++){
     const placed=heroPlacement(g,0),asset=art[form][placed.pose];
     assert.notEqual(placed.tuck,undefined,form+' frame '+frame);
     const native=placed.pose==='earthJump'?asset.scale:spriteAtScale(form,placed.pose,asset).scale;
     assert.equal(placed.key.scale,native,form+' frame '+frame);
     assert.equal(placed.key.widthScale,asset.widthScale,form+' frame '+frame);
     assert.equal(placed.mirror,face<0);
     g.tick();
    }
   }
  }
 }finally{Object.assign(art,saved);}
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
 assert.equal(earth.p.move.def.name,'Iwakudaki');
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
    assert.equal(g.t.frozenUntil,0);assert.equal(hits(g).at(-1).damage,38);
    assert.equal(hits(g).at(-1).knocked,true);
    assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Hyōka Shards'&&h.damage===7&&!h.knocked));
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
  g.applyIceArrowStatus(g.t,{iceArrows:true},1);
  assert.equal(g.t.frozenUntil-g.frame,63);
  g.applyIceArrowStatus(g.d,{iceArrows:true},1);
  assert.equal(g.d.frozenUntil-g.frame,150);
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

test('Ice jumps use their launch direction and require a new attack press',()=>{
 for(const dir of [-1,0,1]){
  const g=practice('ice',550);
  g.input.x=dir;g.command('jump');ticks(g,20);
  assert.equal(g.p.move,null);assert(g.p.y>0);
  g.input.x=dir?-dir:1;g.actionInput('attack',true);
  const m=g.p.move;assert.equal(m.def.name,dir?'Nadare':'Shimobashira');
  if(dir)assert.equal(m.dir,dir);
  ticks(g,3);g.actionInput('attack',true);assert.equal(g.p.move,m);
  const empty=practice('ice',550);
  empty.input.x=dir;empty.command('jump');ticks(empty,105);
  assert.equal(empty.p.y,0);assert.equal(empty.p.move,null);assert.equal(hits(empty).length,0);
 }
});
test('Shimobashira drops vertically, strikes under the blade, and starts simultaneous 14F waves',()=>{
 const g=practice('ice',42),origin=g.p.x;
 g.command('jump');ticks(g,15);g.actionInput('attack',true);
 const stab=g.p.move;
 ticks(g,7);assert.equal(hits(g).length,0);
 const before=g.p.y;ticks(g,1);assert(before-g.p.y>14);assert.equal(g.p.x,origin);
 assert.equal(hits(g)[0].move,'Shimobashira');consumeHitstop(g,5);
 while(stab.landedAt===undefined)ticks(g,1);
 assert.equal(g.iceWaves.length,1);assert.equal(g.p.y,0);assert(g.t.hyokaChillUntil>g.frame);
 ticks(g,15);assert.equal(g.p.move,stab);assert.equal(hits(g).length,1);
 ticks(g,1);assert.equal(g.p.move,null);
 const waves=practice('ice',198);waves.p.x=1610;waves.t.x=1610+42+70;
 waves.d.hp=waves.d.max;waves.d.x=1610+42-57;
 waves.command('jump');ticks(waves,23);waves.command('attack');
 while(waves.p.move?.landedAt===undefined)ticks(waves,1);
 ticks(waves,20);
 assert.equal(waves.timeline.filter(h=>h.move==='Shimobashira Wave').length,2);
 assert(waves.iceWaves[0].hit.has(waves.t)&&waves.iceWaves[0].hit.has(waves.d));
 assert(waves.t.hyokaChillUntil>waves.frame&&waves.d.hyokaChillUntil>waves.frame);
 const outside=practice('ice',42+38+37);
 outside.command('jump');ticks(outside,23);outside.command('attack');
 while(outside.p.move?.landedAt===undefined)ticks(outside,1);
 ticks(outside,18);assert.equal(hits(outside).length,0);
 const airborne=practice('ice',530);airborne.command('jump');ticks(airborne,24);airborne.command('attack');
 while(airborne.p.move?.landedAt===undefined)ticks(airborne,1);
 airborne.t.x=airborne.p.x+42+48;airborne.t.y=115;airborne.t.vy=30;
 ticks(airborne,14);assert.equal(hits(airborne).length,0);
});
test('Nadare hits at 7F, carries its target 415 units, staggers a bystander and then knocks down',()=>{
 const g=practice('ice');g.p.x=1420;g.t.x=1650;g.d.hp=g.d.max;g.d.x=1920;
 g.input.x=1;g.command('jump');ticks(g,35);g.input.x=0;g.command('attack');
 ticks(g,6);assert.equal(hits(g).length,0);
 ticks(g,1);assert.equal(hits(g)[0].move,'Nadare');assert.equal(g.t.down,0);consumeHitstop(g,6);
 assert(g.t.nadareSlide);assert(g.t.hyokaChillUntil>g.frame);
 ticks(g,17);assert(g.t.x>1860);assert.equal(g.t.down,0);
 ticks(g,15);assert.equal(g.t.x,2065);assert(g.t.down>g.frame);assert.equal(g.t.nadareSlide,null);
 assert(g.d.reelDir>0&&g.d.stagger>g.frame);assert.equal(g.d.hp,g.d.max);
});
test('A missed Nadare back-lands, protects only its kip-up, and stands after 31F',()=>{
 for(const phase of ['none','back','kip','landing']){
  const g=practice('ice',570);g.p.x=1440;g.t.x=2140;
  g.input.x=1;g.command('jump');ticks(g,28);g.input.x=0;g.command('attack');
  const m=g.p.move;while(m.landedAt===undefined)ticks(g,1);
  assert.equal(heroKey(g),'nadare3');const x=g.p.x;
  if(phase==='back'){ticks(g,3);assert(g.applyDamage('hero',4,60,-1,'Counter'));assert.equal(g.p.move,null);continue;}
  if(phase==='kip'){ticks(g,20);assert.equal(heroKey(g),'nadareKip3');assert.equal(g.applyDamage('hero',4,60,-1,'Counter'),false);}
  if(phase==='landing'){ticks(g,24);assert(g.applyDamage('hero',4,60,-1,'Counter'));assert.equal(g.p.move,null);continue;}
  ticks(g,30-(g.frame-m.landedAt));assert.equal(g.p.move,m);assert.equal(g.p.x,x);
  ticks(g,1);assert.equal(g.p.move,null);assert.equal(g.p.y,0);assert.equal(hits(g).length,0);
 }
});

test('Nadare tucks, kicks into a hands-free arch, then lands in a squat on both facings',()=>{
 for(const dir of [-1,1]){
  const g=practice('ice',570);
  g.p.x=1610;g.t.x=2170;
  const old=art.ice;art.ice={...old};
  for(let n=0;n<6;n++){
   const pose='nadareKip'+n,meta=ASSETS.ice[pose];
   assert(meta,pose);
   art.ice[pose]={...meta,image:{width:420,height:340}};
  }
  try{
   g.input.x=dir;g.command('jump');ticks(g,28);g.input.x=0;g.command('attack');
   const m=g.p.move;while(m.landedAt===undefined)ticks(g,1);
   const x=g.p.x;
   for(const [age,index] of [[8,0],[10,1],[14,2],[18,3],[24,4],[28,5]]){
    ticks(g,age-(g.frame-m.landedAt));
    const {key,tilt,placedY,mirror,pose}=heroPlacement(g,0);
    const sin=Math.sin(tilt)*(mirror?-1:1);
    const lowest=Math.max(...key.support.map(([sx,sy])=>((sx-key.px)*sin+(sy-key.py)*Math.cos(tilt))*key.scale));
    assert.equal(pose,'nadareKip'+index);
    assert.equal(mirror,dir<0);
    assert.equal(g.p.x,x);
    const clearance=FLOOR-placedY-lowest;
    assert(index===3?clearance>20:Math.abs(clearance)<.001);
   }
   ticks(g,3);assert.equal(g.p.move,null);
  }finally{art.ice=old;}
 }
});

test('Usugōri taps two body lengths with a three-frame startup and eight-frame brake',()=>{
 for(const dir of [-1,1]){
  const g=practice('ice',530);g.p.x=1600;g.t.hp=0;g.input.x=dir;
  g.actionInput('dodge',true);g.actionInput('dodge',false);
  const m=g.p.move;assert.equal(m.def.name,'Usugōri');
  assert.equal(g.p.iceEnergy,92);
  ticks(g,2);assert.equal(g.p.x,1600);
  ticks(g,1);assert.notEqual(g.p.x,1600);
  ticks(g,18);assert.equal(m.brakeAt,21);
  assert.equal(g.p.face,1);
  ticks(g,7);assert.equal(g.p.move,m);
  const distance=332*(dir<0?.85:1);
  assert(Math.abs(Math.abs(g.p.x-1600)-distance)<.001);
  ticks(g,1);assert.equal(g.p.move,null);
  assert.equal(g.p.iceEnergy,92);
 }
});
test('Usugōri extends to six body lengths, requires held direction and dodge, and brakes on empty energy',()=>{
 for(const stop of ['button','direction','empty','cap']){
  const g=new Glade({gem:'ice',start:'entry',gemTime:'unlimited'});
  g.p.x=75;g.input.x=1;
  if(stop==='empty')g.p.iceEnergy=14;
  g.actionInput('dodge',true,'controller');const m=g.p.move;
  ticks(g,23);
  if(stop==='button')g.actionInput('dodge',false,'controller');
  if(stop==='direction')g.input.x=0;
  while(g.p.move&&g.frame<80)ticks(g,1);
  assert(!g.p.move,stop);
  const glide={button:21,direction:21,empty:21,cap:58}[stop];
  assert.equal(m.brakeAt,3+glide);
  assert(Math.abs(g.p.x-75-(glide+2)*16.6)<.001);
  assert.equal(g.p.iceEnergy,(stop==='empty'?14:100)-8-2*(glide-18));
 }
 const g=new Glade({gem:'ice',start:'entry'});
 g.input.x=1;g.p.iceEnergy=0;g.actionInput('dodge',true);
 ticks(g,29);assert(!g.p.move);assert(Math.abs(g.p.x-515)<.001);
});
test('Usugōri can be hit before or after 3–14F and blocks attack inputs all the way through braking',()=>{
 for(const age of [2,3,14,15,23]){
  const g=new Glade({gem:'ice',start:'entry'});
  g.input.x=1;g.command('dodge');ticks(g,age);
  const m=g.p.move,protectedFrame=age>=3&&age<=14;
  assert.equal(g.applyDamage('hero',10,40,-1,'Counter'),!protectedFrame,'frame '+age);
  assert.equal(g.p.hp,protectedFrame?100:90);
  assert.equal(g.p.move,protectedFrame?m:null);
 }
 const g=new Glade({gem:'ice',start:'entry'});
 g.input.x=1;g.command('dodge');const m=g.p.move;
 for(const age of [5,17,25]){
  ticks(g,age-g.frame);
  for(const key of ['attack','special','shot','power','arrowTrigger','unique','charge','jump']){
   g.actionInput(key,true);g.actionInput(key,false);
  }
  assert.equal(g.p.move,m);assert.equal(g.chargeGesture,null);assert.equal(g.p.y,0);
 }
});
test('Usugōri passes through enemies early, stops at a later blocker, and cannot skate across the unfrozen lake',()=>{
 const g=practice('ice',500);g.p.x=1300;g.t.x=1440;g.d.x=1645;g.d.hp=g.d.max;g.input.x=1;
 g.actionInput('dodge',true);ticks(g,14);assert(g.p.x>g.t.x);
 ticks(g,15);assert.equal(g.p.x,1599);assert(!g.p.move);
 const lake=new Glade({gem:'ice',start:'lake'});lake.input.x=1;lake.actionInput('dodge',true);
 const m=lake.p.move;ticks(lake,31);
 assert(lake.p.x<=LAKE.left);assert(m.blocked);assert(!lake.lake.frozen);
});
test('Usugōri sheets trip a grounded enemy once and melt sixty frames after the glide stops',()=>{
 const g=practice('ice',530);g.p.x=1540;g.t.x=1570;g.t.hp=0;g.input.x=-1;
 g.actionInput('dodge',true);g.actionInput('dodge',false);ticks(g,29);
 const [sheet]=g.usugoriSheets;assert(sheet&&sheet.lo<1250&&sheet.hi>1550);
 g.t.hp=g.t.max;g.input.x=0;g.options.ai='live';g.t.next=Infinity;
 ticks(g,12);assert(g.t.iceSlip);assert.equal(sheet.slipped.size,1);
 const x=g.t.x;ticks(g,6);assert(g.t.x<x-13);
 ticks(g,22);assert(!g.t.iceSlip);assert.equal(g.effects.filter(f=>f.kind==='usugoriTrip').length,0);
 ticks(g,sheet.last+59-g.frame);assert.equal(g.usugoriSheets.length,1);
 ticks(g,1);assert.equal(g.usugoriSheets.length,0);
});
test('Standard and raw DualSense release Cross as the dodge button and keep Circle as jump',()=>{
 for(const [mapping,cross,circle] of [['standard',0,1],['',1,2]]){
  const buttons=Array(18).fill(0);buttons[cross]=1;buttons[circle]=1;
  const pad={id:'DualSense Wireless Controller',buttons,mapping,axes:[1,0,0,0]};
  const down=readPad(pad);assert.deepEqual(Array.from(down.actions),['dodge','jump']);
  buttons[cross]=0;
  const up=readPad(pad,down.buttons);assert.deepEqual(Array.from(up.releases),['dodge']);assert(up.jumpHeld);
 }
});

function driftIce(options={}){
 const g=new Glade({gem:'ice',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'troll',...options});
 g.p.x=1168;g.t.x=1300;
 return g;
}
function startDriftIce(g){
 g.input.x=1;g.input.run=true;
 tap(g);
 g.input.x=0;g.input.run=false;
 const m=g.p.move;assert.equal(m.def.name,'Ryūhyō');return m;
}
test('Ryūhyō starts only from the run, touches at 8F, and kicks 10F later without damaging the block',()=>{
 const g=driftIce();assert.equal(g.playerMove('flying'),false);
 g.input.x=1;assert.equal(g.playerMove('flying'),false);
 const m=startDriftIce(g);ticks(g,7);assert.equal(g.t.frozenUntil,0);
 ticks(g,1);assert.equal(m.touchAt,8);assert.equal(g.t.frozenBy,m);
 assert.equal(hits(g)[0].damage,5);consumeHitstop(g,6);
 ticks(g,9);assert(!g.t.ryuSlide);
 ticks(g,1);assert.equal(m.kickedAt,18);assert(g.t.ryuSlide);consumeHitstop(g,4);
 assert.equal(hits(g).length,1);assert.equal(g.t.hp,415);
 for(const [age,pose] of [[0,'ryu5'],[3,'ryu9'],[7,'ryu10'],[11,'ryu6'],[14,'ryu11'],[18,'ryu8']]){
  ticks(g,age-(g.frame-m.kickedAt));assert.equal(heroKey(g),pose);
  assert(ASSETS.ice[pose],pose);
  assert.equal(g.t.hp,415);
 }
 ticks(g,3);assert.equal(g.p.move,m);ticks(g,1);assert(!g.p.move);
 const miss=driftIce();miss.t.x=2110;const whiff=startDriftIce(miss);
 ticks(miss,33);assert.equal(whiff.kickedAt,undefined);assert.equal(miss.p.move,whiff);
 ticks(miss,1);assert.equal(miss.p.move,null);
});
test('Ryūhyō takes an airborne target down as an intact frozen block, then it takes flight after thawing',()=>{
 const g=driftIce({practiceEnemy:'airborne'});g.t.hp=0;g.d.x=1330;
 const m=startDriftIce(g);ticks(g,8);assert(g.d.y>60&&g.d.frozenDrop);
 assert.equal(g.d.frozenBy,m);
 ticks(g,10);assert(g.d.y>0&&g.d.y<60);assert(!g.d.ryuSlide);
 while(!g.d.ryuSlide)ticks(g,1);
 assert.equal(g.d.y,0);assert(m.kickedAt-m.touchAt>10);
 const hp=g.d.hp;ticks(g,48);
 assert.equal(g.d.frozenUntil,g.frame+60);assert.equal(g.d.y,0);assert.equal(g.d.hp,hp);
 ticks(g,60);assert.equal(g.d.frozenUntil,0);assert(g.effects.some(f=>f.kind==='iceShatter'&&f.target===g.d));
 ticks(g,30);assert(g.d.y>60);
});
test('Ryūhyō launches light, standard and heavy targets ¾, ½ and ¼ screen, then waits one second to thaw',()=>{
 for(const [weight,range] of [['light',840],['standard',560],['heavy',280]]){
  const g=driftIce();g.t.slideWeight=weight;
  startDriftIce(g);ticks(g,66);
  assert(Math.abs(g.t.x-1300-range)<.001,weight);assert.equal(g.t.frozenUntil,126);
  ticks(g,59);assert(g.t.frozenUntil>g.frame);
  ticks(g,1);assert.equal(g.t.frozenUntil,0);
 }
});
test('Ryūhyō chills and pushes a boss on palm contact and breaks on a wall or follow-up hit',()=>{
 const boss=driftIce();boss.t.boss=true;
 const denied=startDriftIce(boss);ticks(boss,36);
 assert(boss.t.x>1300&&boss.t.slow>boss.frame);assert.equal(boss.t.frozenUntil,0);assert.equal(denied.kickedAt,undefined);
 const wall=driftIce();wall.wall={x:1480,dir:0,hp:3,until:500};
 startDriftIce(wall);while(wall.frame<66&&!(wall.frame>18&&!wall.t.ryuSlide))ticks(wall,1);
 assert.equal(wall.t.x,1422);assert.equal(wall.t.frozenUntil-wall.frame,16);
 ticks(wall,16);assert.equal(wall.t.frozenUntil,0);
 const hit=driftIce();
 startDriftIce(hit);ticks(hit,22);assert(hit.t.ryuSlide);
 hit.applyDamage('troll',2,45,1,'Follow-up',0,'ice');assert(!hit.t.ryuSlide&&!hit.t.frozenUntil);
});
test('Ryūhyō lower-land shatters scale with drop height, while a pit defeats its captive',()=>{
 const outcomes=[52,112,null].map(depth=>{
  const g=driftIce({ledges:[{x:1480,dir:1,depth}]});
  startDriftIce(g);ticks(g,90);
  assert.equal(g.t.frozenUntil,0);
  if(depth===null){assert.equal(g.t.hp,0);return Infinity;}
  assert.equal(g.t.y,-depth);assert(g.t.downStart!==undefined);assert(g.t.hp>0);
  return hits(g).find(h=>h.move==='Ryūhyō fall').damage;
 });
 assert(outcomes[0]<outcomes[1]&&outcomes[1]<outcomes[2]);
});

test('A Ryūhyō block carries weak targets and shatters after controlled pushes against stronger targets',()=>{
 const offsets={weak:undefined,standard:72,heavy:24,elite:24};
 for(const [tier,expected] of Object.entries(offsets)){
  const g=driftIce({practiceEnemy:'both'});
  g.t.slideWeight='standard';g.d.x=1510;
  if(tier==='weak')g.d.freezeTier='weak';
  if(tier==='heavy')g.d.slideWeight='heavy';
  if(tier==='elite')g.d.freezeTier='strong';
  startDriftIce(g);
  let impact,minimumSpacing=Infinity,shattered=false;
  for(let f=0;f<82;f++){
   ticks(g,1);
   if(!impact&&g.d.ryuPushedBy===g.t)impact=g.t.ryuSlide.carry;
   if(g.t.ryuSlide)minimumSpacing=Math.min(minimumSpacing,g.d.x-g.t.x);
   shattered||=g.effects.some(f=>f.kind==='iceShatter'&&f.target===g.t);
  }
  assert(minimumSpacing>=70,tier);
  assert.equal(impact,.78);
  const hits=g.timeline.filter(h=>h.move==='Ryūhyō collision');
  assert.equal(hits.length,1);assert.equal(hits[0].knocked,false);
  assert.equal(g.d.down,0);assert.equal(g.d.y,0);assert.equal(g.d.ryuPushedBy,null);
  assert.equal(g.d.hp,g.d.max-3);
  if(tier==='weak'){
   assert(g.d.x-1510>250);assert(g.t.frozenUntil>g.frame);
  }else{
   assert(Math.abs(g.d.x-1510-expected)<.001,tier);
   assert.equal(g.t.frozenUntil,0);assert(shattered);
  }
 }
});
test('A boss stops and shatters the block at contact, then resumes the same attack six frames later',()=>{
 const g=driftIce({practiceEnemy:'both'});
 g.t.slideWeight='standard';g.d.x=1510;g.d.freezeTier='boss';
 const playerMove=startDriftIce(g);ticks(g,20);
 assert(g.dwarfMove('throw'));
 const attack=g.d.move,start=attack.start;
 while(!g.d.ryuStallUntil&&g.frame<60)ticks(g,1);
 assert.equal(g.d.x,1510);assert.equal(g.d.move,attack);assert.equal(g.t.frozenUntil,0);
 assert(g.d.x-g.t.x>=70);assert(playerMove.kickedAt!==undefined);
 const heldAge=g.frame-attack.start,bossStop=g.d.ryuStallUntil;
 while(g.frame<bossStop-1){
  ticks(g,1);assert.equal(g.frame-attack.start,heldAge);
 }
 ticks(g,1);assert.equal(g.frame-attack.start,heldAge+1);assert.equal(attack.start,start+6);
 assert.equal(g.d.move,attack);assert.equal(g.d.x,1510);
});

test('Fubuki costs half a bar and delivers eight piercing pulses with one frame of hitstop',()=>{
 const g=practice('ice',220);g.d.hp=g.d.max;g.d.x=g.p.x+360;g.input.x=1;
 g.p.iceEnergy=49;g.command('special');assert.equal(g.p.move,null);assert.equal(g.p.iceEnergy,49);
 g.p.iceEnergy=50;g.command('special');const m=g.p.move;assert.equal(g.p.iceEnergy,0);
 const expected=[18,24,30,36,42,48,54,60];
 for(let f=1;f<=65;f++){
  g.advance();
  if(!expected.includes(f))continue;
  assert.equal(g.frame,f);
  assert.equal(g.hitstopFrames,1);
  assert.equal(m.contactsByEnemy.get(g.t),expected.indexOf(f)+1);
  assert.equal(m.contactsByEnemy.get(g.d),expected.indexOf(f)+1);
  g.advance();assert.equal(g.frame,f);
  assert.equal(g.hitstopFrames,0);
 }
 assert.equal(g.t.hp,g.t.max-24);assert.equal(g.d.hp,g.d.max-24);
 assert.equal(g.p.iceEnergy,0);assert(!m.resolved);
 ticks(g,1);assert(m.resolved);
 const safe=practice('ice');safe.input.x=1;safe.command('special');ticks(safe,8);
 assert(safe.applyDamage('hero',10,40,1,'Attack from behind'));
 assert.equal(safe.p.move,null);assert.equal(safe.p.iceEnergy,50);assert.equal(safe.p.hp,90);
});
test('Fubuki rolls only at beam end, with hit-count odds, half odds for heavy targets and boss slow',()=>{
 try{
  for(const [count,weight,roll,frozen] of [
   [1,'standard',0,0],[2,'light',0,0],[3,'standard',.24,120],[4,'light',.25,0],
   [5,'light',.54,180],[6,'standard',.55,0],[7,'standard',.84,120],[8,'standard',.85,0],
   [8,'heavy',.42,75],[8,'heavy',.425,0],[8,'boss',0,0]
  ]){
   const g=practice('ice',800);g.t.slideWeight=weight;
   if(weight==='boss')g.t.freezeTier='boss';
   let draws=0;context.Math.random=()=>{draws++;return roll;};
   g.playerMove('hyper');const m=g.p.move;m.contactsByEnemy.set(g.t,count);
   ticks(g,65);assert.equal(draws,0);assert.equal(g.t.frozenUntil,0);
   ticks(g,1);
   assert.equal(g.t.frozenUntil>0?g.t.frozenUntil-g.frame:0,frozen);
   assert.equal(g.t.deepIceSlowUntil>0?g.t.deepIceSlowUntil-g.frame:0,frozen?0:240);
   assert.equal(draws,weight==='boss'||count<=2?0:1);
  }
 }finally{delete context.Math.random;}
});
test('Fubuki remembers early exits and applies the four-second slowdown to movement and attack clocks',()=>{
 const g=practice('ice',260);g.t.slideWeight='standard';g.playerMove('hyper');
 const m=g.p.move;ticks(g,24);assert.equal(m.contactsByEnemy.get(g.t),2);
 g.t.x=g.p.x-200;ticks(g,42);assert.equal(m.contactsByEnemy.get(g.t),2);
 assert.equal(g.t.deepIceSlowUntil-g.frame,240);
 const base=g.t.x;g.options.ai='live';g.t.next=Infinity;
 ticks(g,20);assert(Math.abs(g.t.x-base-107*.60/3)<.001);
 g.t.x=g.p.x+460;assert(g.trollMove('swing'));
 const attack=g.t.move;ticks(g,25);assert.equal(g.frame-attack.start-(attack.chillHeld??0),15);
 g.options.ai='idle';ticks(g,195);assert.equal(g.t.deepIceSlowUntil,g.frame);
});
test('Fubuki drops a frozen flyer intact and a follow-up breaks the shell for bonus damage',()=>{
 const g=new Glade({gem:'ice',start:'arena',ai:'idle',practiceEnemy:'airborne'});
 g.t.hp=0;g.d.x=g.p.x+255;
 try{
  context.Math.random=()=>0;
  g.playerMove('hyper');const m=g.p.move;ticks(g,65);
  assert.equal(m.contactsByEnemy.get(g.d),8);assert(g.d.y>60);assert(!g.d.frozenUntil);
  ticks(g,1);assert.equal(g.d.frozenUntil-g.frame,180);assert(g.d.frozenDrop);
  ticks(g,25);assert.equal(g.d.y,0);assert(g.d.frozenUntil>g.frame);
  const health=g.d.hp;
  g.applyDamage('dwarf',5,0,1,'Follow-up',0,'ice');
  assert.equal(g.d.frozenUntil,0);assert.equal(Math.round((health-g.d.hp)*10),155);
  ticks(g,35);assert(g.d.y>60);
 }finally{delete context.Math.random;}
});

function summonHyoheki(g){
 tap(g,'special');const m=g.p.move;assert.equal(m.def.name,'Hyōheki');
 ticks(g,19);assert.equal(g.p.shield,null);
 ticks(g,1);assert.equal(g.p.move,null);return g.p.shield;
}
function raiseHyoheki(g,source='keyboard'){
 g.input.x=0;g.actionInput('special',true,source);
 ticks(g,4);
}
test('Hyōheki replaces the neutral wall and creates a 40%-max-HP shield after 20 frames',()=>{
 const g=practice('ice',350);g.p.max=125;g.p.hp=90;
 const s=summonHyoheki(g);
 assert.equal(g.wall,null);assert.equal(s.hp,50);assert.equal(s.max,50);
 assert.equal(s.until-g.frame,600);assert.equal(g.p.iceEnergy,70);
 assert.equal(g.p.hp,90);
 const weak=practice('ice');weak.p.iceEnergy=29;tap(weak,'special');assert(!weak.p.move);
 const interrupted=practice('ice');tap(interrupted,'special');ticks(interrupted,12);
 assert(interrupted.applyDamage('hero',5,0,-1,'Counter'));ticks(interrupted,20);
 assert.equal(interrupted.p.shield,null);assert.equal(interrupted.p.hp,95);
});
test('Hyōheki blocks front melee and projectiles, doubles fire damage, and lets rear hits and grabs through',()=>{
 const g=practice('ice',125);g.p.max=125;
 const s=summonHyoheki(g);
 raiseHyoheki(g);ticks(g,6);const energy=g.p.iceEnergy;
 assert(g.applyDamage('hero',10,100,-1,'Club swing',0,'normal',0,g.t));
 assert.equal(s.hp,40);
 const axe={x:g.p.x+32,y:77,dir:-1,speed:516,vy:0,style:'dwarfAxe',life:10,damage:7,force:110,name:'Axe Throw'};
 g.projectiles.push(axe);ticks(g,1);assert.equal(g.projectiles.length,0);assert.equal(s.hp,33);
 assert(g.applyDamage('hero',9,120,-1,'Fire bolt',0,'fire',0,{style:'projectile'}));
 assert.equal(s.hp,15);assert.equal(g.p.hp,100);assert.equal(g.p.iceEnergy,energy);
 assert(g.applyDamage('hero',5,0,-1,'Command grab',0,'normal',0,{grab:true}));
 assert.equal(s.hp,15);assert.equal(g.p.hp,95);
 const rear=practice('ice');const rearShield=summonHyoheki(rear);raiseHyoheki(rear);
 assert(rear.applyDamage('hero',8,20,1,'Rear strike'));
 assert.equal(rearShield.hp,40);assert.equal(rear.p.hp,92);
 const lowered=practice('ice');const loweredShield=summonHyoheki(lowered);raiseHyoheki(lowered);
 lowered.actionInput('special',false);
 assert(lowered.applyDamage('hero',6,20,-1,'Strike while lowering'));
 assert.equal(loweredShield.hp,40);assert.equal(lowered.p.hp,94);
});
test('Hyōheki perfect timing freezes attackers by weight and grants a follow-up shatter bonus',()=>{
 for(const [tier,expected] of [['standard',60],['heavy',36],['boss',0]]){
  const g=practice('ice',120);g.t.slideWeight=tier;g.t.boss=tier==='boss';
  const shield=summonHyoheki(g);raiseHyoheki(g);ticks(g,5);
  assert(g.applyDamage('hero',7,60,-1,'Melee',0,'normal',0,g.t));
  assert.equal(g.t.frozenUntil>0?g.t.frozenUntil-g.frame:0,expected);
  assert.equal(shield.hp,33);assert.equal(g.p.hp,100);
  if(expected){
   g.applyDamage('troll',5,0,1,'Follow-up',0,'ice');
   assert.equal(hits(g)[0].damage,13);
   assert.equal(g.t.frozenUntil,0);
  }
 }
 const g=practice('ice',125);summonHyoheki(g);raiseHyoheki(g);ticks(g,6);
 for(let i=0;i<3;i++){g.applyDamage('hero',2,0,-1,'Melee',0,'normal',0,g.t);if(i<2)ticks(g,14);}
 assert.equal(g.t.frozenUntil,0);assert.equal(g.t.deepIceSlowUntil-g.frame,180);
});
test('Hyōzan uses shield HP and replaces Fubuki while the shield is equipped',()=>{
 const g=practice('ice',102);g.p.max=125;const s=summonHyoheki(g);
 assert(!g.playerMove('hyper'));assert(!g.playerMove('spin'));assert(!g.playerMove('dodge'));
 g.input.x=1;g.input.run=true;
 const x=g.p.x;ticks(g,10);
 assert(Math.abs(g.p.x-x-164/6)<.001);g.t.x=g.p.x+92;
 tap(g,'special');assert.equal(g.p.move.def.name,'Hyōzan');
 assert.equal(g.p.move.def.length,28);assert.equal(g.p.move.def.windows[0].first,10);g.input.x=0;g.input.run=false;
 ticks(g,9);assert.equal(s.hp,50);
 ticks(g,1);assert.equal(s.hp,45);assert.equal(g.p.hp,100);assert.equal(g.p.iceEnergy,70);
 assert(hits(g).some(h=>h.move==='Hyōzan'&&h.force===460));
 ticks(g,18);assert.equal(g.p.move,null);
 tap(g);assert.equal(g.p.move.id,'combo');
});
test('Hyōheki shatters and staggers on break, crumbles quietly at ten seconds, and has separate cooldowns',()=>{
 const g=practice('ice',110);
 const s=summonHyoheki(g);raiseHyoheki(g);ticks(g,7);
 g.applyDamage('hero',30,170,-1,'Fire attack',0,'fire',0,{});
 assert.equal(s.hp,0);assert.equal(g.p.shield,null);assert.equal(g.p.hp,100);
 assert.equal(g.p.stagger-g.frame,30);assert.equal(g.p.shieldReadyAt-g.frame,900);
 assert(g.effects.some(f=>f.kind==='hyohekiShatter'));assert(hits(g).some(h=>h.move==='Hyōheki shatter'&&h.force===310));
 ticks(g,899);assert(!g.playerMove('dragon'));ticks(g,1);assert(g.playerMove('dragon'));
 const timed=new Glade({gem:'ice',gemTime:'unlimited',start:'arena',ai:'idle'});
 const full=summonHyoheki(timed);ticks(timed,599);
 assert.equal(full.hp,40);assert.equal(timed.p.shield,full);
 ticks(timed,1);assert.equal(timed.p.shield,null);assert.equal(timed.p.shieldReadyAt-timed.frame,600);
 assert(timed.effects.some(f=>f.kind==='hyohekiCrumble'));assert(!timed.effects.some(f=>f.kind==='hyohekiShatter'));
});
test('Shield jump is lower and a DualSense held special releases when Triangle rises even with guard held',()=>{
 const bare=practice('ice'),shielded=practice('ice');summonHyoheki(shielded);
 bare.command('jump');shielded.command('jump');
 assert(Math.abs(shielded.p.vy/bare.p.vy-Math.sqrt(.86))<.001);
 const buttons=Array(18).fill(0);buttons[3]=1;buttons[4]=1;
 const pad={id:'DualSense Wireless Controller',buttons,mapping:'standard',axes:[0,0]};
 let old=readPad(pad);assert.deepEqual(Array.from(old.actions),['special']);
 buttons[3]=0;old=readPad(pad,old.buttons);
 assert.deepEqual(Array.from(old.releases),['special']);assert(old.guard);
 buttons[4]=0;assert.deepEqual(Array.from(readPad(pad,old.buttons).releases),[]);
});

test('Icicle Burst faces front during its active windows and tracks spike hits per target',()=>{
 for(const side of [-1,1]){
  const g=new Glade({gem:'ice',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'both'});
  g.p.x=1650;g.p.face=side;g.t.x=1650+185*side;g.d.x=1650-90*side;
  g.looseObjects=[];
  g.command('jump');ticks(g,12);tap(g,'special');
  const move=g.p.move;
  assert.equal(move.def.name,'Icicle Burst');
  assert.notEqual(heroKey(g),'icicleBurst');
  ticks(g,move.def.windows[0].first);
  assert.equal(heroKey(g),'icicleBurst');
  assert.equal(g.projectiles.filter(q=>q.burst===move).length,12);
  ticks(g,move.def.windows.at(-1).last-move.def.windows[0].first+1);
  assert.notEqual(heroKey(g),'icicleBurst');
  ticks(g,30);
  assert.equal(move.spikeHits.get(g.t),2);
  assert.equal(move.spikeHits.get(g.d),2);
  assert.ok(g.t.deepIceSlowUntil>g.frame);
  assert.equal(g.t.frozenUntil,0);
  assert.equal(g.d.frozenBy,move);
  assert.ok(g.d.frozenUntil>g.frame);
 }
});

test('Icicle Burst uses the refreeze penalty and additional spikes do not shatter its own ice',()=>{
 const g=practice('ice',70);
 g.d.hp=0;g.looseObjects=[];
 g.command('jump');ticks(g,12);tap(g,'special');
 const move=g.p.move;
 ticks(g,move.def.windows[0].first);
 const spike=g.projectiles.find(q=>q.burst===move);
 g.t.lastIceFreeze=g.frame-60;
 g.icicleBurstContact(move,g.t,1);
 assert.equal(g.t.frozenUntil,0);
 assert.equal(g.t.slow,0);
 g.icicleBurstContact(move,g.t,1);
 assert.equal(g.t.frozenUntil-g.frame,126);
 g.applyDamage('troll',10,110,1,move.def.name,0,'ice',0,spike);
 assert.equal(g.t.frozenBy,move);
 g.applyDamage('troll',1,0,1,'Sword',0,'normal');
 assert.equal(g.t.frozenUntil,0);
 assert.ok(g.effects.some(f=>f.kind==='iceShatter'&&f.target===g.t));
});

test('Ice Arrows tap stops at the first target, is free, and applies no freeze or slow',()=>{
 const g=practice('ice',450);
 g.d.hp=g.d.max;g.d.x=g.p.x+180;
 let rolls=0;
 try{
  context.Math.random=()=>{rolls++;return 0;};
  tap(g,'arrowTrigger');
  ticks(g,30);
  assert.equal(g.p.iceEnergy,100);
  assert.equal(g.timeline.filter(e=>e.move==='Ice Arrows'&&e.who==='dwarf').length,1);
  assert.equal(g.t.hp,g.t.max);
  assert.equal(g.d.slow,0);assert.equal(g.d.frozenUntil,0);
  assert.equal(rolls,0);
 }finally{delete context.Math.random;}
});

test('Power Ice Arrows costs ten energy and two piercing bolts share one status roll per enemy',()=>{
 const g=practice('ice',515);
 g.d.hp=g.d.max;g.d.x=g.p.x+245;
 let rolls=0;
 try{
  context.Math.random=()=>{rolls++;return rolls===1?.05:.30;};
  g.actionInput('arrowTrigger',true,'controller');ticks(g,30);
  g.actionInput('arrowTrigger',false,'controller');ticks(g,4);
  assert.equal(g.p.iceEnergy,90);
  assert.equal(g.projectiles.length,2);
  assert.ok(g.projectiles.every(q=>q.charged));
  ticks(g,30);
  for(const [target,key] of [[g.t,'troll'],[g.d,'dwarf']]){
   const landed=g.timeline.filter(h=>h.move==='Power Ice Arrows'&&h.who===key);
   assert.equal(landed.length,2);
   assert.ok(landed.every(h=>h.damage===12));
  }
  assert.equal(rolls,2);
  assert.ok(g.d.frozenUntil>g.frame);
  assert.ok(g.t.deepIceSlowUntil>g.frame);
  assert.ok(!g.effects.some(f=>f.kind==='iceShatter'&&f.target===g.d));
  const shatter=g.applyDamage('dwarf',10,0,1,'Follow-up',0,'normal');
  assert(shatter);
  assert.equal(g.timeline[0].damage,15);
 }finally{delete context.Math.random;}
});

test('Power Ice Arrows rolls by weight, gives chilled enemies 10 extra percentage points and refreshes slow',()=>{
 const volley={iceArrows:true};
 const status=(weight,roll,chilled=false)=>{
  const g=practice('ice');const target=g.t;
  target.slideWeight=weight;
  if(weight==='boss')target.boss=true;
  if(chilled)g.applyDeepIceSlow(target,200);
  context.Math.random=()=>roll;
  g.applyIceArrowStatus(target,volley,1);
  return [target.frozenUntil>0,target.deepIceSlowUntil];
 };
 try{
  for(const [weight,threshold,slow] of [['light',.33,180],['standard',.25,180],['heavy',.18,150]]){
   assert.deepEqual(status(weight,threshold-.001),[true,0]);
   assert.deepEqual(status(weight,threshold+.001),[false,slow]);
   assert.deepEqual(status(weight,threshold+.09,true),[true,0]);
   assert.deepEqual(status(weight,threshold+.11,true),[false,200]);
   assert.deepEqual(status(weight,threshold+(1-threshold)*.321),[false,undefined]);
  }
  assert.deepEqual(status('boss',.31),[false,120]);
  assert.deepEqual(status('boss',.33),[false,undefined]);
  const g=practice('ice');context.Math.random=()=>.4;
  g.applyIceArrowStatus(g.t,volley,1);ticks(g,55);
  g.applyIceArrowStatus(g.t,volley,1);
  assert.equal(g.t.deepIceSlowUntil-g.frame,150);
 }finally{delete context.Math.random;}
});

test('Ice launcher charge is stationary, interruptible, and a light hit at release preserves firing',()=>{
 const g=practice('ice',600),x=g.p.x;
 g.actionInput('arrowTrigger',true);g.input.x=-1;ticks(g,14);
 assert.equal(g.p.face,-1);assert.equal(g.p.x,x);
 g.applyDamage('hero',8,28,-1,'Light hit',0,'normal');
 assert.equal(g.chargeGesture,null);g.actionInput('arrowTrigger',false);assert.equal(g.p.move,null);
 ticks(g,30);g.input.x=0;g.actionInput('arrowTrigger',true);ticks(g,30);g.actionInput('arrowTrigger',false);ticks(g,4);
 const move=g.p.move,hp=g.p.hp;
 g.applyDamage('hero',8,28,-1,'Light hit',0,'normal');
 assert.equal(g.p.move,move);assert.equal(g.p.hp,hp-8);assert.equal(g.p.recoil,0);
 g.applyDamage('hero',21,385,-1,'Heavy hit',0,'normal');assert.equal(g.p.move,null);
});

test('Recoil stops at a ledge or lake edge, and low energy falls back to one free shot',()=>{
 const g=practice('ice',600);g.options.ledges=[{dir:-1,x:g.p.x-22}];
 const edge=g.options.ledges[0].x;g.playerMove('power');ticks(g,16);
 assert.equal(g.p.x,edge+16);assert.equal(g.p.y,0);
 const lake=new Glade({gem:'ice',start:'lake',ai:'idle'});
 lake.p.x=2387-22;lake.p.face=-1;
 lake.playerMove('power');ticks(lake,16);
 assert.equal(lake.p.x,2224+147); // The near bank is 2387 and stops recoil sixteen units back.
 assert.equal(lake.lake.splash,null);
 const empty=practice('ice',600);empty.p.iceEnergy=9;empty.p.iceEnergyUsed=empty.frame;
 empty.actionInput('arrowTrigger',true);ticks(empty,30);empty.actionInput('arrowTrigger',false);
 assert.equal(empty.p.move.id,'shot');ticks(empty,7);
 assert.equal(empty.projectiles.length,1);assert.equal(empty.p.iceEnergy,9);
});

test('Power Ice Arrows kick at most 16 units and must recover before a new charge',()=>{
 const g=practice('ice',600),x=g.p.x;
 assert(g.playerMove('power'));const move=g.p.move;
 ticks(g,8);assert.equal(g.p.x,x-16);assert.equal(g.p.y,0);
 ticks(g,17);assert.equal(g.p.move,move);
 g.actionInput('arrowTrigger',true);assert.equal(g.chargeGesture,null);
 ticks(g,10);assert.equal(g.p.move,null);
 g.actionInput('arrowTrigger',true);assert.equal(g.chargeGesture?.kind,'arrowTrigger');
});

test('Electrocution follows the enemy’s active cel, mirror, airborne offset and knockdown rotation',()=>{
 const old={troll:art.troll,dwarf:art.dwarf},previous=context.document;
 const sources={};
 for(const [family,poses] of Object.entries({troll:['idle','belly','stagger'],dwarf:['idle','kusabiRecline']})){
  art[family]={};
  for(const [i,pose] of poses.entries()){
   const image={width:229+i*5,height:320+i*8,name:family+'/'+pose};
   art[family][pose]={image,px:104,py:303,scale:family==='troll'?.65:.365};
   sources[family+'/'+pose]=image;
  }
 }
 const clipOps=[],draws=[],ops=[];
 const offscreen=new Proxy({},{
  get(target,k){
   if(k==='drawImage')return image=>clipOps.push([target.globalCompositeOperation,image]);
   return target[k]??(()=>{});
  }
 });
 context.document={createElement:()=>({getContext:()=>offscreen})};
 const canvas=new Proxy({},{
  get(_,k){
   if(['translate','rotate','scale'].includes(k))return (...args)=>ops.push([k,...args]);
   if(k==='drawImage')return (image,...args)=>draws.push({image,args,ops:ops.splice(0)});
   return ()=>{};
  }
 });
 try{
  for(const [family,age,pose] of [['troll',2,'belly'],['troll',11,'stagger'],['dwarf',11,'kusabiRecline']]){
   const g=new Glade({gem:'storm',start:'arena',ai:'idle',practiceEnemy:'both'});
   const enemy=family==='troll'?g.t:g.d;
   Object.assign(enemy,{y:35,down:80,downDir:1,downStart:0,shockStart:age-1,shockUntil:80});
   g.frame=age;
   const source=sources[family+'/'+pose];
   for(const face of [-1,1]){
    enemy.face=face;
    paintEnemy(canvas,g,1120,enemy);
    const [body,bones]=draws.splice(0);
    assert.equal(body.image,source);
    assert.notEqual(bones.image,source);
    assert.deepEqual(bones.args,body.args);
    assert.deepEqual(bones.ops,body.ops);
    assert.ok(bones.ops.some(command=>command[0]==='rotate'&&command[1]>0));
    assert.deepEqual(bones.ops.find(command=>command[0]==='scale'),['scale',face===1?-1:1,1]);
    assert.ok(clipOps.some(([mode,image])=>mode==='destination-in'&&image===source));
   }
  }
 }finally{
  Object.assign(art,old);context.document=previous;
 }
});

function launchStormAttack(g,direction,age=24){
 g.input.x=direction;g.command('jump');ticks(g,age);
 g.input.x=0;tap(g);
 return g.p.move;
}
function landStormAttack(g){
 for(let f=0;g.p.move&&!g.p.move.landedAt&&f<90;f++)ticks(g,1);
 return g.p.move;
}
test('Raigeki locks a tracked dive once, leaves a ground target standing, and can link to Hayate',()=>{
 const g=practice('storm',104);
 const m=launchStormAttack(g,0);
 assert.equal(m.def.name,'Raigeki');
 assert.ok(m.angle>Math.PI/6&&m.angle<Math.PI/2);
 const angle=m.angle;
 g.input.x=-1;
 ticks(g,4);
 assert.equal(m.angle,angle);
 const landed=landStormAttack(g);
 assert.equal(landed.landingRecovery,10);
 assert.equal(hits(g)[0].move,'Raigeki');
 assert.equal(hits(g)[0].knocked,false);
 assert.equal(g.hitstopFrames,6);
 assert.ok(g.t.stagger>g.frame);
 ticks(g,10);
 g.input.x=0;tap(g);assert.equal(g.p.move.def.name,'Shippū Jinrai');
});
test('Storm aerial direction is set at launch and attacks cannot start in the last six frames',()=>{
 for(const side of [-1,1]){
  const g=practice('storm',500);
  g.input.x=side;g.command('jump');ticks(g,19);
  g.input.x=-side;tap(g);
  assert.equal(g.p.move.def.name,'Fūrai Renzan');assert.equal(g.p.move.dir,side);
 }
 const late=practice('storm',100);
 late.command('jump');
 ticks(late,42);
 assert.equal(late.p.move,null);
 assert.ok(late.p.y>0);
 while(late.p.y>0&&late.p.y>48)ticks(late,1);
 tap(late);
 assert.equal(late.p.move,null);
 assert.equal(late.chargeGesture,null);
 const noAttack=practice('storm',100);noAttack.command('jump');ticks(noAttack,58);
 assert.equal(noAttack.p.y,0);assert.equal(hits(noAttack).length,0);
});
test('Fūrai Renzan follows a single kick with a multi-target slash and skips knockdown on bosses',()=>{
 for(const boss of [false,true]){
  const g=practice('storm',202);
  g.t.boss=boss;g.d.hp=g.d.max;g.d.x=g.p.x+257;
  const m=launchStormAttack(g,1,25);
  assert.equal(m.def.name,'Fūrai Renzan');
  const landed=landStormAttack(g);
  assert.ok(m.kickAt!==undefined);assert.equal(m.slashAt-m.kickAt,5);
  assert.equal(landed.landingRecovery,16);
  assert.deepEqual(Array.from(hits(g),v=>[v.move,v.knocked]),[['Fūrai Renzan · Kick',false],['Fūrai Renzan · Slash',!boss]]);
  assert.ok(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Fūrai Renzan · Slash'&&h.knocked));
 }
});
test('Fūrai Renzan whiff still has a weaker slash and both misses have longer grounded recovery',()=>{
 const fury=practice('storm',213);
 const m=launchStormAttack(fury,1,22);
 fury.t.x=fury.p.x+385;
 for(let f=0;m.slashAt===undefined&&f<60;f++){
  if(fury.p.y<36&&f>9)fury.t.x=fury.p.x+153;
  ticks(fury,1);
 }
 const landed=landStormAttack(fury);
 assert.equal(m.kickAt,undefined);
 assert.ok(m.slashAt!==undefined);assert.equal(landed.landingRecovery,22);
 assert.equal(hits(fury)[0].damage,10.4);assert.ok(hits(fury)[0].knocked);
 const dive=practice('storm',570),raigeki=launchStormAttack(dive,0,20);
 assert.equal(raigeki.angle,Math.PI/3);
 assert.equal(landStormAttack(dive).landingRecovery,20);
 assert.equal(hits(dive).length,0);
});
test('Raigeki keeps airborne victims suspended through the stagger before they fall',()=>{
 const g=new Glade({gem:'storm',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'airborne'});
 g.t.hp=0;g.d.x=g.p.x+95;
 const m=launchStormAttack(g,0);
 landStormAttack(g);
 assert.ok(m.strikeAt!==undefined);
 const enemy=g.d,y=enemy.y;
 assert.ok(y>0);assert.ok(enemy.raidAirStall>g.frame);
 ticks(g,enemy.raidAirStall-g.frame-1);assert.equal(enemy.y,y);
 ticks(g,10);assert.ok(enemy.y<y);
});

test('The pinned Dwarf and Guard stay on their floor during the sword pull and recovery pivot',()=>{
 for(const family of ['dwarf','clockwork']){
  const key=ASSETS[family].kusabiGround;
  assert(key.support.length>=3);
  for(const floor of [FLOOR,FLOOR-38])for(const mirror of [false,true])for(const tilt of [-.42,0,.42]){
   const y=kusabiGroundSpriteY(floor,key,mirror,tilt);
   assert(Math.abs(y+spriteBottom(key,mirror,tilt)-floor)<.00001);
  }
 }
});
test('Kusabi plants Reina, stabs the kicked target mid-bounce, and recalls after the weight-based pin',()=>{
 for(const [role,pin,peak,kick,stab] of [['light',40,90,6,14],['medium',30,46,6,14],['heavy',15,0,6,14],['robot',40,46,9,21],['boss',0,0,6,14]]){
  const g=new Glade({gem:'magnetic',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:role==='robot'?'machine':'both',trollHP:true});
  const target=role==='heavy'||role==='boss'?g.t:g.d,other=target===g.t?g.d:g.t;
  target.x=g.p.x+30;other.x=g.p.x+100;
  if(role==='light')target.slideWeight='light';
  if(role==='boss')target.boss=true;
  g.jump();ticks(g,18);g.actionInput('attack',true,'keyboard');
  for(let i=0;i<18&&!g.kusabi;i++)ticks(g,1);
  assert.equal(g.kusabi?.target,target);assert.equal(g.kusabi.pin,pin);
  assert.equal(g.hitstopFrames,5);
  assert.equal(heroKey(g),'kusabiHeel');
  const spec=MAG_JUMP.stomp;
  ticks(g,spec.plant);assert.equal(g.p.y,0);assert.equal(g.p.vy,0);
  assert.equal(heroKey(g),'kusabiPlant');
  const plantedX=g.p.x;
  ticks(g,spec.command-spec.plant);
  const raisedSword=magneticSword(g);
  ticks(g,spec.plunge-1);
  const fallingSword=magneticSword(g);
  assert.equal(g.p.y,0);assert.equal(g.p.x,plantedX);
  assert.equal(raisedSword.x,fallingSword.x);assert(raisedSword.y>fallingSword.y);
  assert.equal(fallingSword.angle,Math.PI/2);
  ticks(g,1);assert.equal(g.hitstopFrames,10);
  assert(target.y>=peak);
  assert.equal(target.magJumpReaction?.type==='drive',pin>0);
  assert.equal(magneticSword(g).y,g.kusabi.strike.y);
  assert.deepEqual(Array.from(g.timeline.filter(hit=>hit.move==='Kusabi Otoshi').map(hit=>hit.damage)),[stab,kick]);
  assert(g.timeline.filter(hit=>hit.move==='Kusabi Otoshi').every(hit=>hit.who===g.enemyKey(target)));
  if(role==='robot')assert.equal(g.effects.filter(f=>f.kind==='kugutsuWeak').length,1);
  if(pin){
   ticks(g,spec.drive);assert.equal(target.y,0);assert.equal(target.magJumpReaction?.type,'pin');
   assert.equal(target.magJumpReaction.end-g.frame,pin);
   const implanted=magneticSword(g);
   ticks(g,pin-1);
   assert.equal(target.y,0);assert.equal(target.magJumpReaction?.type,'pin');
   assert.deepEqual(magneticSword(g),implanted);assert.equal(g.kusabi.recall,undefined);
   ticks(g,1);assert.equal(target.magJumpReaction,null);
   assert(g.kusabi.recall);assert.equal(target.magJumpRecover.start-g.frame,spec.pull);
   assert.deepEqual(magneticSword(g),implanted);
   ticks(g,spec.pull);
   const extracted=magneticSword(g);
   assert.equal(extracted.x,implanted.x);assert.equal(extracted.angle,Math.PI/2);
   assert(extracted.y>implanted.y);assert.equal(target.y,0);
   ticks(g,spec.recall-spec.pull);
  }else ticks(g,spec.recall);
  assert.equal(g.kusabi,null);
 }
});
test('Tettsui locks the forward jump direction and only damages a ground target',()=>{
 for(const [role,damage,knocked,flat] of [['medium',20,false,true],['heavy',20,true,false],['robot',30,false,true],['boss',20,false,false],['flying',0,false,false]]){
  const g=new Glade({gem:'magnetic',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:role==='robot'?'machine':role==='flying'?'moth':'both',trollHP:true});
  const e=role==='heavy'||role==='boss'?g.t:g.d,other=e===g.t?g.d:g.t;
  e.x=g.p.x+196;other.x=g.p.x+265;
  if(role==='boss')e.boss=true;
  g.input.x=1;g.jump();ticks(g,18);g.input.x=-1;g.actionInput('attack',true,'controller');
  assert.equal(g.p.move?.dir,1);ticks(g,17);
  const hits=g.timeline.filter(h=>h.move==='Tettsui');
  assert.equal(hits.length,damage?1:0);
  if(damage){
   assert.equal(hits[0].damage,damage);assert.equal(Boolean(hits[0].knocked),knocked);
   assert.equal(g.hitstopFrames,12);
   assert(other.recoil>0);
  }
  assert.equal(e.magJumpReaction?.type==='flat',flat);
  assert.equal(g.p.move.landingRecovery,damage?18:20);
 }
 const low=practice('magnetic');low.p.y=9;low.p.vy=-520;
 low.actionInput('attack',true,'keyboard');assert(!low.p.move);
});

function activeMoth(type='moth'){
 const g=new Glade({start:'arena',practiceEnemy:type,ai:'live'});
 g.p.x=1620;g.d.x=1760;g.p.face=1;
 for(const t of g.moths())t.moth.decision=Infinity;
 return g;
}
test('Normal Glade Moth applies 150% Wind and Ice, 50% Fire and normal damage from other elements',()=>{
 for(const [element,expected] of [['normal',10],['wind',15],['ice',15],['fire',5],['lightning',10],['earth',10],['magnetic',10]]){
  const g=activeMoth(),hp=g.d.hp;
  g.applyDamage(g.d,10,0,1,'Affinity check',0,element,0,{earthMove:element==='earth'});
  assert.equal(hp-g.d.hp,expected,element);
 }
 const g=activeMoth(),hp=g.d.hp;
 g.d.absorbs=['ice'];g.d.hp-=7;
 assert.equal(g.applyDamage(g.d,10,0,1,'Absorb check',0,'ice'),false);
 assert.equal(g.d.hp,hp);assert.equal(g.d.stagger,0);
});
test('Fade Step telegraphs, grants timed invulnerability, and cues the safe arrival',()=>{
 const g=activeMoth();
 assert(g.startMothMove(g.d,'fade'));ticks(g,23);
 assert.equal(g.d.moth.phase,'fadeOut');
 const early=activeMoth();
 assert(early.startMothMove(early.d,'fade'));ticks(early,23);
 assert(early.applyDamage(early.d,2,0,1,'Interrupt',0,'normal'));
 assert.equal(early.d.moth.move,null);
 ticks(g,1);assert.equal(g.d.moth.phase,'invisible');
 assert.equal(g.applyDamage(g.d,4,0,1,'Miss',0,'normal'),false);
 ticks(g,26);assert(g.effects.some(f=>f.kind==='mothArrival'));
 ticks(g,12);assert.equal(g.d.moth.phase,'fadeIn');assert(g.d.x<g.p.x);
 assert(g.applyDamage(g.d,2,0,1,'Arrival',0,'normal'));
});
test('Moth pack shares attack tokens and a teleport timer, and damage targets the selected moth',()=>{
 const g=activeMoth('mothGroup'),[a,b,c]=g.moths();b.x=1920;c.x=1350;
 assert(g.startMothMove(a,'mist'));assert(g.startMothMove(b,'slam'));
 assert.equal(g.startMothMove(c,'mist'),false);
 const health=a.hp;g.applyDamage(b,5,0,1,'Hit second',0,'normal');
 assert.equal(a.hp,health);assert.equal(b.hp,b.max-5);assert(!b.moth.move);
 assert(g.startMothMove(c,'fade'));
 assert.equal(g.startMothMove(b,'fade'),false);
});
test('Spore Mist telegraphs, chokes and shares one damage tick across overlapping clouds',()=>{
 const g=activeMoth();
 assert(g.startMothMove(g.d,'mist'));ticks(g,27);assert.equal(g.p.hp,100);
 ticks(g,1);assert.equal(g.p.hp,95);assert(g.p.chokedUntil>g.frame);
 g.mothClouds.push({...g.mothClouds[0]});
 ticks(g,30);assert.equal(g.p.hp,94);
 assert.equal(g.playerMove('charge'),false);
 g.p.x=1430;ticks(g,91);assert(g.p.chokedUntil<=g.frame);
});
test('Body Slam hits once and never knocks down, and a whiff leaves ten additional recovery frames',()=>{
 const g=activeMoth();g.d.x=g.p.x+215;
 assert(g.startMothMove(g.d,'slam'));ticks(g,21);assert.equal(g.p.hp,100);
 ticks(g,24);assert.equal(g.p.hp,96);assert.equal(g.p.down,0);
 const miss=activeMoth();miss.d.x=1870;
 assert(miss.startMothMove(miss.d,'slam'));miss.p.x=1370;ticks(miss,52);
 assert.equal(miss.p.hp,100);assert.equal(miss.d.moth.phase,'recovery');
 ticks(miss,10);assert.equal(miss.d.moth.move,null);
});

test('Sunny Glade story route adds a normal moth and keeps the original practice encounter selectable',()=>{
 const g=new Glade();
 assert.equal(g.room,0);
 assert.equal(g.extraMoths.length,1);
 const [moth]=g.extraMoths;
 g.p.x=1850;ticks(g,25);
 assert(g.visibleEnemies().includes(moth));
 assert(moth.x<2090);
 const hp=moth.hp;
 g.applyDamage(moth,10,0,1,'Trail affinity check',0,'ice');
 assert.equal(moth.hp,hp-15);
 assert.equal(g.d.hp,g.d.max);
 g.reset('arena');assert.equal(g.moths().length,0);
});

function clockworkFixture(gem='normal',practiceEnemy='guard'){
 const g=new Glade({gem,gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy});
 g.p.x=1450;g.d.x=1870;return g;
}
test('Normal Clockwork Guard has medium weight HP, canonical damage affinities and shorter ice and fire timers',()=>{
 const g=clockworkFixture();
 assert.equal(g.d.slideWeight,'standard');assert.equal(g.d.max,292);
 // Weak only to magnetism; resists every other element.
 for(const [element,expected] of [['normal',10],['magnetic',15],['lightning',5],['wind',5],['fire',5],['ice',5],['earth',5],['storm',5]]){
  const before=g.d.hp;
  g.applyDamage(g.d,10,0,1,'Guard affinity probe',0,element,0,{earthMove:element==='earth'});
  assert.equal(before-g.d.hp,expected,element);
 }
 g.applyIceFreeze(g.d,120,{});assert.equal(g.d.frozenUntil-g.frame,60);
 g.applyDeepIceSlow(g.d,120);assert.equal(g.d.deepIceSlowUntil-g.frame,60);
 g.refreshFireBurn(g.d,120,false);assert.equal(g.d.fireBurn.until-g.frame,60);
});
test('Clockwork Ground Saw has a genuine wind-up, can be jumped, and embeds in an ice wall',()=>{
 const g=clockworkFixture();assert(g.startClockworkAction(g.d,'saw'));
 ticks(g,19);assert.equal(g.projectiles.length,0);
 ticks(g,1);assert.equal(g.projectiles[0]?.name,'Ground Saw');
 ticks(g,18);assert.equal(g.p.hp,92);assert(g.p.down>g.frame);
 const jump=clockworkFixture();assert(jump.startClockworkAction(jump.d,'saw'));
 ticks(jump,20);jump.jump();ticks(jump,16);
 assert.equal(jump.p.hp,100);
 const wall=clockworkFixture();wall.wall={x:1700,y:0,hp:3,until:250,dir:0};
 assert(wall.startClockworkAction(wall.d,'saw'));
 ticks(wall,28);const saw=wall.projectiles.find(q=>q.style==='clockworkSaw');assert(saw?.embedded>wall.frame);
 ticks(wall,120);assert(!wall.projectiles.includes(saw));assert(wall.looseObjects.some(q=>q.metal));
});
test('Clockwork fires laser pulses ten frames apart, and Hanpatsu absorbs an energy bolt',()=>{
 const g=clockworkFixture();assert(g.startClockworkAction(g.d,'laser'));
 const shots=[];
 for(let n=0;n<36;n++){ticks(g,1);if(g.projectiles.some(q=>q.style==='clockworkLaser'&&q.fired===g.frame))shots.push(g.frame);}
 assert.deepEqual(shots,[12,22,32]);
 const high=clockworkFixture();assert(high.startClockworkAction(high.d,'laser',true));ticks(high,55);
 assert.equal(high.p.hp,100);
 const shield=clockworkFixture('magnetic');
 assert(shield.startClockworkAction(shield.d,'laser'));ticks(shield,15);
 assert(shield.playerMove('dodge'));ticks(shield,11);
 assert.equal(shield.p.hp,100);assert(shield.timeline.some(h=>JSON.stringify(h).includes('Hanpatsu absorbed Eye Laser')));
});
test('Clockwork punch is interruptible during the tell, armored while active, and pushes without knocking down',()=>{
 const g=clockworkFixture();g.p.x=g.d.x-90;
 assert(g.startClockworkAction(g.d,'punch'));ticks(g,23);
 assert.equal(g.p.hp,100);g.applyDamage(g.d,6,0,1,'Interrupt',0,'normal');
 ticks(g,10);assert.equal(g.p.hp,100);assert.equal(g.d.guardAI.actions.length,0);
 const punch=clockworkFixture();punch.p.x=punch.d.x-90;
 assert(punch.startClockworkAction(punch.d,'punch'));ticks(punch,24);
 assert.equal(punch.p.hp,93);assert.equal(punch.p.down,0);assert(punch.p.recoil< -900);
 punch.applyDamage(punch.d,6,510,1,'Active trade',0,'magnetic');
 assert.equal(punch.d.guardAI.actions[0].id,'punch');
});
test('Clockwork mix-ups play both telegraphs and enforce shared saw spacing and attack tokens',()=>{
 const g=clockworkFixture('normal','guardGroup'),[a,b,c]=g.guards();
 g.p.y=g.p.floorY=290;
 assert(g.startClockworkPattern(a,a.guardAI.config.mix.patterns[2]));
 assert(!g.startClockworkPattern(b,b.guardAI.config.mix.patterns[0]));
 assert(g.startClockworkAction(b,'saw'));assert(!g.startClockworkAction(c,'laser'));
 const shots=[];
 for(let n=0;n<64;n++){
  ticks(g,1);
  for(const q of g.projectiles.filter(q=>q.style==='clockworkSaw'&&q.fired===g.frame))shots.push([q.owner,g.frame]);
 }
 assert(shots.length>=2);assert(shots.every(([,at],i)=>i===0||at-shots[i-1][1]>=20));
 assert(g.guards().every(t=>g.projectiles.filter(q=>q.style==='clockworkSaw'&&q.owner===t).length<=2));
 const double=clockworkFixture();double.p.x=1190;double.p.y=double.p.floorY=290;
 assert(double.startClockworkPattern(double.d,double.d.guardAI.config.mix.patterns[2]));
 ticks(double,50);
 assert(double.projectiles.some(q=>q.style==='clockworkSaw'&&q.fired===50));
});
test('Magnetic Manipulation returns a Guard saw and can jam the built-in launcher',()=>{
 const g=clockworkFixture('magnetic');g.p.x=1480;
 assert(g.startClockworkAction(g.d,'saw'));ticks(g,28);
 const saw=g.projectiles.find(q=>q.style==='clockworkSaw');assert(saw);
 const hp=g.d.hp;g.actionInput('unique',true);assert.equal(g.manipulation.candidate.type,'clockSaw');
 g.actionInput('unique',false);ticks(g,30);
 assert.equal(hp-g.d.hp,33);assert(g.d.stagger>g.frame);
 const jam=clockworkFixture('magnetic');
 jam.actionInput('unique',true);assert.equal(jam.manipulation.candidate.type,'robot');
 jam.cycleManipulation(1);assert.equal(jam.manipulation.candidate.type,'clockLauncher');
 jam.actionInput('unique',false);ticks(jam,10);
 assert.equal(jam.d.guardAI.jammedUntil-jam.frame,360);
 assert.equal(jam.startClockworkAction(jam.d,'saw'),false);
 assert(jam.startClockworkAction(jam.d,'laser'));
});

test('Clockwork live AI closes long gaps, retreats at close range and can select an attack without scripting',()=>{
 const g=clockworkFixture();
 const old=context.Math.random;
 try{
  context.Math.random=()=>.31;
  g.options.ai='live';g.p.x=1170;g.d.x=2050;
  ticks(g,10);assert(g.d.x<2050);
  g.p.x=1910;g.d.x=2040;
  ticks(g,9);assert(g.d.x>2040);
  g.p.x=1640;g.d.x=2050;
  ticks(g,11);
  assert.equal(g.d.move?.def.name,'Eye Laser');
 }finally{
  if(old===undefined)delete context.Math.random;else context.Math.random=old;
 }
});

function heavyPractice(gem='normal',mode='heavy'){
 const g=new Glade({gem,gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:mode});
 g.p.x=1450;g.d.x=1810;return g;
}
test('Clockwork Heavy has twice the Guard health, stacked defense and super armor with no launch',()=>{
 const g=heavyPractice();
 assert.equal(g.d.max,584);assert.equal(g.d.slideWeight,'heavy');
 const base=g.d.hp;
 g.applyDamage(g.d,20,0,1,'Neutral',0,'normal');assert.equal(base-g.d.hp,15);
 const after=g.d.hp;
 g.applyDamage(g.d,20,0,1,'Magnetic',0,'magnetic');assert.equal(after-g.d.hp,22.5);
 const then=g.d.hp;
 g.applyDamage(g.d,20,0,1,'Lightning',0,'lightning');assert.equal(then-g.d.hp,7.5);
 assert(g.startHeavyAttack(g.d,'charge'));ticks(g,6);const attack=g.d.move;
 g.applyDamage(g.d,3,155,1,'Light hit',0,'normal');
 ticks(g,1);assert.equal(g.d.move,attack);assert.equal(g.d.recoil,0);
 g.applyDamage(g.d,12,550,1,'Heavy hit',230,'normal');
 assert.equal(g.d.move,null);assert(g.d.guardAI.stunUntil>g.frame);
 assert.equal(g.d.down,0);assert.equal(g.d.vy,0);
 g.applyIceFreeze(g.d,120,{});assert.equal(g.d.frozenUntil-g.frame,60);
 g.applyDeepIceSlow(g.d,120);assert.equal(g.d.deepIceSlowUntil-g.frame,60);
 g.startElectrocution(g.d,40,{lightning:false,resist:true},false,5);
 assert.equal(g.d.tenraiShock.until-g.frame,20);
});
test('Heavy missiles require long range, fire twelve frames apart, turn gradually and can be destroyed with a hit',()=>{
 const g=heavyPractice();
 assert.equal(g.startHeavyAttack(g.d,'missiles'),false);
 g.p.x=1190;
 assert(g.startHeavyAttack(g.d,'missiles'));ticks(g,29);assert.equal(g.projectiles.length,0);
 ticks(g,1);
 const first=g.projectiles[0];assert.equal(first.style,'clockworkMissile');
 const heading=first.angle;ticks(g,1);assert(Math.abs(first.angle-heading)<.026);
 ticks(g,11);assert.deepEqual(Array.from(g.projectiles,q=>q.fired),[30,42]);
 const hp=g.p.hp;
 g.projectiles.push({x:first.x,y:first.y,speed:30,dir:1,damage:5,life:5});
 g.interceptHeavyMissiles();
 assert.equal(first.life,0);assert.equal(g.p.hp,hp);
 assert(g.effects.some(f=>f.kind==='heavyMissilePop'));
});
test('Heavy charge locks its heading at launch, crashes into a boundary and respects group tokens',()=>{
 const g=heavyPractice();
 g.d.x=1430;g.p.x=1280;
 assert(g.startHeavyAttack(g.d,'charge'));
 ticks(g,26);assert.equal(g.d.move.dir,-1);
 g.p.x=1800;
 for(let f=0;f<26&&!g.d.guardAI.stunUntil;f++)ticks(g,1);
 assert.equal(g.d.guardAI.stunUntil-g.frame,60);
 assert.equal(g.d.move,null);assert.equal(g.p.hp,100);
 const pair=heavyPractice('normal','heavyPair');
 const [a,b]=pair.guards();
 assert(pair.startHeavyAttack(a,'charge'));
 assert.equal(pair.startHeavyAttack(b,'charge'),false);
 const mixed=heavyPractice('normal','heavyMixed');
 const [heavy,regular]=mixed.guards();
 assert(mixed.startHeavyAttack(heavy,'charge'));
 assert(mixed.startClockworkAction(regular,'laser'));
 assert.equal(mixed.guardCombatSlots().active,3);
});
test('Heavy flurry leaves a dodge gap and Hammer Bash adds thirty frames of knockdown',()=>{
 const flurry=heavyPractice();flurry.p.x=flurry.d.x-90;
 assert(flurry.startHeavyAttack(flurry.d,'flurry'));ticks(flurry,18);
 assert.equal(flurry.p.hp,97);assert.equal(flurry.p.stagger-flurry.frame,5);
 ticks(flurry,5);assert(flurry.playerMove('dodge'));
 ticks(flurry,5);assert.equal(flurry.p.hp,97);
 const bash=heavyPractice();bash.p.x=bash.d.x-95;
 assert(bash.startHeavyAttack(bash.d,'hammer'));ticks(bash,36);
 assert.equal(bash.p.hp,100);ticks(bash,1);
 assert.equal(bash.p.hp,82);assert.equal(bash.p.down-bash.frame,79);
 bash.interruptClockwork(bash.d);bash.d.guardAI.ready.hammer=0;
 assert.equal(bash.startHeavyAttack(bash.d,'hammer'),false);
 const stand=bash.p.down;ticks(bash,stand-bash.frame);
 bash.p.x=bash.d.x-80;assert.equal(bash.startHeavyAttack(bash.d,'hammer'),false);
 ticks(bash,40);bash.p.x=bash.d.x-80;assert(bash.startHeavyAttack(bash.d,'hammer'));
});
test('Heavy reads keep-away, can be jammed, and leaves two metal gauntlets on death',()=>{
 const g=heavyPractice();g.p.x=1220;g.options.ai='live';g.d.guardAI.score=4;g.d.guardAI.decision=0;
 ticks(g,1);assert.equal(g.d.move.id,'charge');assert.equal(g.d.guardAI.score,0);
 const jam=heavyPractice('magnetic');jam.p.x=1190;
 jam.actionInput('unique',true);assert.equal(jam.manipulation.candidate.type,'robot');
 jam.cycleManipulation(1);assert.equal(jam.manipulation.candidate.type,'clockLauncher');
 jam.actionInput('unique',false);ticks(jam,10);
 assert.equal(jam.d.guardAI.jammedUntil-jam.frame,480);assert.equal(jam.startHeavyAttack(jam.d,'missiles'),false);
 jam.d.hp=0;ticks(jam,61);assert.equal(jam.d.guardAI.state,'dead');
 assert.equal(jam.looseObjects.filter(q=>q.metal&&q.droppedBy===jam.d).length,2);
});

test('Magnetic R2 returns a Heavy missile and Hanpatsu dissolves one as a physical projectile',()=>{
 const g=heavyPractice('magnetic');g.p.x=1190;
 assert(g.startHeavyAttack(g.d,'missiles'));ticks(g,53);
 const hp=g.d.hp;
 g.actionInput('unique',true);assert.equal(g.manipulation?.candidate.object.style,'clockworkMissile');
 g.actionInput('unique',false);ticks(g,45);
 assert(g.timeline.some(h=>h.move==='Magnetic Missile Return'&&h.who==='dwarf'));
 assert(g.d.hp<hp);assert(!g.d.magneticCarry);
 const shield=heavyPractice('magnetic');shield.p.x=1190;
 assert(shield.startHeavyAttack(shield.d,'missiles'));ticks(shield,30);
 const missile=shield.projectiles[0];
 missile.x=shield.p.x+95;missile.y=80;missile.angle=Math.PI;missile.dir=-1;
 assert(shield.playerMove('dodge'));ticks(shield,7);
 assert.equal(shield.p.hp,100);
 assert(shield.timeline.some(h=>JSON.stringify(h).includes('Hanpatsu dissolved Homing Missiles')));
});

function voltPractice(options={}){
 const g=new Glade({start:'arena',practiceEnemy:'beetle',ai:'live',...options});
 g.p.x=1450;g.d.x=1850;g.d.face=-1;
 for(const e of g.beetles())e.beetle.decision=Infinity;
 return g;
}

test('Volt Beetle fires eight snapshots ten frames apart and overheats for 90 frames',()=>{
 const g=voltPractice();
 assert(g.beetleSight(g.d));
 g.d.face=1;assert(!g.beetleSight(g.d));g.d.face=-1;
 assert(g.startBeetleMove(g.d,'stream'));
 const shots=[];
 const fire=g.fireVoltBolt.bind(g);
 g.fireVoltBolt=(e,i)=>{fire(e,i);shots.push({...g.projectiles.at(-1),aimX:g.p.x,aimY:g.p.y+66});};
 ticks(g,19);assert.equal(shots.length,0);
 ticks(g,1);g.p.x-=80;ticks(g,80);
 assert.deepEqual(shots.map(q=>q.fired),[20,30,40,50,60,70,80,90]);
 for(const q of shots)assert(Math.abs(q.angle-Math.atan2(q.aimY-q.y,q.aimX-q.x))<.00001);
 assert.equal(g.d.beetle.overheat-g.frame,90);
 g.p.x=g.d.x-90;
 assert(!g.startBeetleMove(g.d,'lash'));
 assert(!g.startBeetleMove(g.d,'flight'));
});

test('Volt Beetle can be interrupted before its first shot or frozen mid-burst',()=>{
 const g=voltPractice();
 assert(g.startBeetleMove(g.d,'stream'));
 ticks(g,10);
 g.applyDamage(g.d,10,0,1,'Attack',0,'normal');
 assert.equal(g.d.beetle.state,'overheat');
 ticks(g,21);
 assert.equal(g.projectiles.length,0);
 const frozen=voltPractice();assert(frozen.startBeetleMove(frozen.d,'stream'));
 ticks(frozen,25);
 frozen.applyIceFreeze(frozen.d,40,{});
 assert.equal(frozen.d.frozenUntil-frozen.frame,60);
 assert.equal(frozen.d.beetle.move,null);
 assert.equal(frozen.d.beetle.state,'frozen');
 ticks(frozen,55);assert.equal(frozen.projectiles.length,0);
});

test('Volt Beetle armor stacks with elemental affinity, flip exposure and Earth guard break',()=>{
 const g=voltPractice({ai:'idle'});
 const e=g.d;
 const hit=(element,source={})=>{
  const before=e.hp;
  g.applyDamage(e,10,0,1,'Hit',0,element,0,source);
  return Math.round((before-e.hp)*100)/100;
 };
 assert.equal(hit('normal'),7);
 assert.equal(hit('ice'),9.8);
 ticks(g,49);
 assert.equal(hit('lightning'),3.5);
 assert.equal(hit('wind'),7);
 ticks(g,49);
 assert.equal(hit('earth',{earthMove:true,earthGuard:30}),7);
 assert.equal(e.beetle.brokenUntil-g.frame,180);
 assert.equal(hit('normal'),10);
 g.applyDamage(e,1,100,1,'Heavy finish',60,'normal',0,{earthKnock:true});
 assert.equal(e.beetle.flipUntil-g.frame,60);
 assert.equal(hit('normal'),15);
 g.startElectrocution(e,40,{lightning:true},false,0);
 assert.equal(e.tenraiShock,undefined);
 g.p.x=e.x-75;
 assert(!g.magneticCandidates().some(candidate=>candidate.object===e));
});

test('Volt Beetle flight exposes its shell and lands after an optional five-shot stream',()=>{
 const g=voltPractice(),e=g.d;
 g.p.x=1730;e.x=2040;
 assert(g.startBeetleMove(e,'flight'));
 const from=e.x;
 ticks(g,23);
 assert(e.y>0);
 const before=e.hp;g.applyDamage(e,10,0,1,'Attack',0,'normal');
 assert.equal(before-e.hp,10);
 ticks(g,51);
 assert(Math.abs(e.x-from)<=1120/3);
 assert.equal(e.beetle.move?.id,'airStream');
 const shots=[];
 const fire=g.fireVoltBolt.bind(g);
 g.fireVoltBolt=(owner,i)=>{shots.push(g.frame);fire(owner,i);};
 ticks(g,70);assert.equal(shots.length,5);
 ticks(g,12);assert.equal(e.y,0);assert.equal(e.beetle.state,'overheat');
});

test('Volt Beetle streams share slots and must start 30 frames apart',()=>{
 const g=voltPractice({practiceEnemy:'beetleGroup',ai:'idle'});
 const [first,second,third]=g.beetles();
 second.x=2060;third.x=1250;
 assert(g.startBeetleMove(first,'stream'));
 assert(!g.startBeetleMove(second,'stream'));
 ticks(g,30);
 assert(g.startBeetleMove(second,'stream'));
 assert(!g.startBeetleMove(third,'stream'));
 assert.equal(g.guardCombatSlots().active,2);
 const mixed=voltPractice({practiceEnemy:'beetleMixed'});
 assert(mixed.startBeetleMove(mixed.d,'stream'));
 assert.equal(mixed.guardCombatSlots().active,1);
});

test('Volt bolts deal two percent damage without stopping movement, or charge Hanpatsu',()=>{
 const g=voltPractice();
 g.p.x=g.d.x-140;
 g.fireVoltBolt(g.d,0);
 g.input.x=1;ticks(g,4);
 assert.equal(g.p.hp,98);
 assert.equal(g.p.stagger,0);
 assert(g.p.speed>0);
 const magnetic=voltPractice({gem:'magnetic'});
 magnetic.p.x=magnetic.d.x-140;
 magnetic.gem.begun=-300;
 magnetic.command('dodge');ticks(magnetic,5);
 magnetic.fireVoltBolt(magnetic.d,0);ticks(magnetic,4);
 assert.equal(magnetic.p.hp,100);
 assert(magnetic.gem.begun>-300);
 assert(magnetic.timeline.some(e=>/Hanpatsu absorbed Volt Stream/.test(e.text)));
});

test('Antenna Lash has an 18-frame windup, hits eight frames apart and cannot be spammed',()=>{
 const g=voltPractice();
 g.p.x=g.d.x-80;
 assert(g.startBeetleMove(g.d,'lash'));
 ticks(g,17);assert.equal(g.p.hp,100);
 assert.equal(g.d.beetle.state,'lashTell');
 ticks(g,1);assert.equal(g.p.hp,96);
 ticks(g,7);assert.equal(g.p.hp,96);
 ticks(g,1);assert.equal(g.p.hp,92);
 ticks(g,18);
 assert(!g.startBeetleMove(g.d,'lash'));
 assert.deepEqual(Array.from(g.timeline.filter(e=>e.move==='Antenna Lash').map(e=>e.frame)),[26,18]);
});

test('A blocked Volt Beetle uses flight and its bolts pass through other enemies',()=>{
 const g=voltPractice();
 const blocker=g.makeVoltBeetle(1650);
 g.extraBeetles.push(blocker);
 assert(g.beetleShotBlocked(g.d));
 g.updateVoltBeetle(g.d);assert.equal(g.d.beetle.move?.id,'flight');
 const hp=blocker.hp;
 g.d.face=-1;
 g.fireVoltBolt(g.d,0);
 const bolt=g.projectiles.at(-1);
 for(let i=0;i<16&&bolt.life;i++)g.updateVoltBolt(bolt);
 assert.equal(blocker.hp,hp);
 assert.equal(g.p.hp,98);
});

test('The Sunny Glade route spawns the Volt Beetle and reset clears its shots and energy drops',()=>{
 const g=new Glade({start:'entry'});
 assert.equal(g.beetles().length,1);
 const first=g.beetles()[0];
 g.p.x=1720;g.fireVoltBolt(first,0);
 g.looseObjects.push({kind:'voltEnergy',x:1800,y:0,until:300});
 g.spawnEnemies();
 assert.equal(g.beetles().length,1);
 assert.notEqual(g.beetles()[0],first);
 assert(g.projectiles.every(q=>q.style!=='voltBolt'));
 assert(g.looseObjects.every(item=>item.kind!=='voltEnergy'));
});

test('Sunny Glade stump catches yellow bolts and makes a beetle seek another angle',()=>{
 const g=voltPractice();
 g.p.x=1790;g.d.x=2070;
 assert(g.beetleShotBlocked(g.d));
 g.fireVoltBolt(g.d,0);
 const bolt=g.projectiles.at(-1);
 assert.equal(bolt.life,42);
 assert(Math.abs(Math.hypot(bolt.vx,bolt.vy)-1120/42)<1e-8);
 for(let i=0;i<20&&bolt.life;i++)g.updateVoltBolt(bolt);
 assert.equal(bolt.life,0);
 assert.equal(g.p.hp,100);
 assert(g.effects.some(f=>f.kind==='voltCoverSpark'));
 g.updateVoltBeetle(g.d);
 assert.equal(g.d.beetle.move?.id,'flight');
});

test('Reina can jump onto both Sunny Glade branches, stand, jump again and walk off',()=>{
 const g=voltPractice({ai:'idle'});
 const p=g.p;
 p.x=1430;
 g.jump();ticks(g,48);
 assert.equal(p.y,97);
 assert.equal(p.floorY,97);
 assert.equal(heroKey(g),'idle');
 g.input.x=1;g.jump();ticks(g,34);g.input.x=0;ticks(g,12);
 assert.equal(p.y,166);
 assert.equal(p.floorY,166);
 assert.equal(heroKey(g),'idle');
 g.command('attack');
 assert.equal(p.move?.id,'combo');
 assert.equal(p.y,166);
 ticks(g,30);
 g.input.x=1;ticks(g,70);
 assert.equal(p.y,0);
 assert.equal(p.floorY,0);
});

test('The branch catches descending feet and breaks the line of a bolt from below',()=>{
 const g=voltPractice({ai:'idle'});
 const p=g.p;
 p.x=1510;p.y=170;p.vy=-320;
 ticks(g,1);
 assert.equal(p.y,166);
 g.d.x=1780;g.d.face=-1;
 g.fireVoltBolt(g.d,0);
 const bolt=g.projectiles.at(-1);
 for(let i=0;i<20&&bolt.life;i++)g.updateVoltBolt(bolt);
 assert.equal(p.hp,100);
 assert(g.effects.some(f=>f.kind==='voltCoverSpark'));
});

test('Sustained pressure flips a Volt Beetle in four normal or two Ice hits',()=>{
 for(const [element,hits] of [['normal',4],['ice',2]]){
  const g=voltPractice({ai:'idle'});
  g.p.x=g.d.x-90;
  for(let i=1;i<=hits;i++){
   g.applyDamage(g.d,10,0,1,'Pressure check',0,element);
   assert.equal(g.d.beetle.flipUntil>g.frame,i===hits);
   if(i<hits)ticks(g,20);
  }
  assert.equal(g.d.beetle.flipUntil-g.frame,60);
  assert.equal(g.d.beetle.pressure,0);
  const hp=g.d.hp;
  g.applyDamage(g.d,10,0,1,'Exploit opening',0,'normal');
  assert.equal(Math.round((hp-g.d.hp)*100)/100,15);
 }
});

test('Volt Beetle pressure clears after a pause and close-range shell armor is weaker',()=>{
 const g=voltPractice({ai:'idle'}),e=g.d;
 const hit=()=>{
  const hp=e.hp;
  g.applyDamage(e,10,0,1,'Pressure check',0,'normal');
  return hp-e.hp;
 };
 assert.equal(hit(),7);
 g.p.x=e.x-95;
 assert.equal(hit(),8.5);
 ticks(g,49);
 hit();hit();
 assert.equal(e.beetle.pressure,2);
 assert(!e.beetle.flipUntil);
});

test('Volt Beetle prioritizes a ready Antenna Lash in close range',()=>{
 const g=voltPractice(),e=g.d;
 g.p.x=e.x-85;e.face=-1;
 e.beetle.decision=0;
 g.updateVoltBeetle(e);
 assert.equal(e.beetle.move?.id,'lash');
 assert.equal(e.beetle.state,'lashTell');
});

function jacketPractice(options={}){
 const g=new Glade({start:'arena',practiceEnemy:'jacket',ai:'live',...options});
 g.p.x=1500;g.d.x=1720;g.d.y=92;
 for(const t of g.yellowJackets())t.jacket.decision=Infinity;
 g.jacketPlayAt=Infinity;
 return g;
}

test('Yellow Jacket telegraphs Strafe Sting, locks a straight path and crosses Reina',()=>{
 const g=jacketPractice(),d=g.d;
 assert(g.startYellowAttack(d,'strafe'));
 ticks(g,15);assert.equal(d.jacket.state,'telegraph');assert.equal(g.p.hp,100);
 ticks(g,1);const aim=d.jacket.move.toX;
 ticks(g,6);g.p.x-=10;
 assert.equal(d.jacket.move.toX,aim);
 ticks(g,22);assert(d.x<g.p.x);
 assert.equal(g.p.hp,95);
});

test('Yellow Jacket Flurry lands five times and has enough gap for an evasive dodge',()=>{
 for(const escape of [false,true]){
  const g=jacketPractice(),d=g.d;
  d.x=g.p.x+87;
  assert(g.startYellowAttack(d,'flurry'));
  ticks(g,14);assert.equal(g.p.hp,98);
  if(escape){ticks(g,3);assert(g.playerMove('dodge'));}
  ticks(g,33);
  const hits=g.timeline.filter(e=>e.who==='hero'&&e.move==='Stinger Flurry');
  if(escape)assert(hits.length<5);
  else{
   assert.equal(hits.length,5);
   assert.equal(g.p.hp,90);
  }
 }
});

test('Pollen Drop locks its circle and applies three sneezes only when Reina stays inside',()=>{
 for(const evade of [false,true]){
  const g=jacketPractice(),d=g.d;
  assert(g.startYellowAttack(d,'drop'));
  for(let i=0;i<42&&d.jacket.move?.tellAt===undefined;i++)g.tick();
  assert.equal(d.jacket.move?.cloudX,g.p.x);
  if(evade){g.input.x=-1;g.input.run=true;}
  ticks(g,48);
  assert.equal(Boolean(g.p.sneeze),!evade);
  if(!evade)assert.equal(g.p.sneeze.left,2);
  assert.equal(g.p.hp,100);
 }
});

test('The Pollen Wall triggers once before immunity, and fire or wind can clear the cloud',()=>{
 const g=jacketPractice(),d=g.d;
 assert(g.startYellowAttack(d,'wall'));
 ticks(g,18);
 assert.equal(g.yellowPollen.length,1);
 g.p.x=g.yellowPollen[0].x;ticks(g,1);
 assert.equal(g.p.sneeze.left,0);
 ticks(g,30);assert.equal(g.p.sneeze,null);assert(g.p.sneezeImmuneUntil>g.frame);
 ticks(g,64);assert.equal(g.p.sneeze,null);
 g.scatterYellowPollen(g.p.x,40,100,'fire');assert.equal(g.yellowPollen.length,0);
 const wind=jacketPractice({gem:'storm'});
 assert(wind.startYellowAttack(wind.d,'wall'));ticks(wind,18);
 wind.vortex={x:wind.yellowPollen[0].x,room:wind.room,start:wind.frame};
 wind.updateYellowPollen();
 assert.equal(wind.yellowPollen.length,0);
});

test('Airborne pollen waits for landing, locks actions during the sneeze, and opens a dodge gap',()=>{
 const g=jacketPractice({ai:'idle'});
 g.p.y=50;g.p.vy=-250;
 assert(g.applySneezing(3));assert.equal(g.p.sneeze.phase,'pending');
 for(let i=0;i<30&&g.p.sneeze.phase==='pending';i++)g.tick();
 assert.equal(g.p.sneeze.phase,'sneeze');
 assert(!g.playerMove('combo'));assert(!g.playerMove('dodge'));
 ticks(g,30);assert.equal(g.p.sneeze.phase,'gap');
 assert(!g.playerMove('combo'));assert(g.playerMove('dodge'));
 ticks(g,20);assert.equal(g.p.sneeze.phase,'sneeze');
 assert.equal(g.p.sneeze.left,1);
});

test('All forms use 30-frame sneezes except Earth, and hits interrupt just the current sneeze',()=>{
 for(const gem of ['normal','fire','ice','storm','magnetic','earth']){
  const g=jacketPractice({gem,ai:'idle'});
  g.applySneezing(3);
  assert.equal(g.p.sneeze.form,gem);
  assert.equal(g.p.sneeze.until-g.frame,gem==='earth'?26:30);
  ticks(g,6);g.applyDamage('hero',4,0,1,'Hit',0,'normal');
  assert.equal(g.p.sneeze.phase,'gap');assert.equal(g.p.sneeze.left,2);
  ticks(g,20);
  assert.equal(g.p.sneeze.phase,'sneeze');assert.equal(g.p.sneeze.left,1);
  ticks(g,100);assert.equal(g.p.sneeze,null);assert(!g.applySneezing(1));
 }
});

test('Yellow Jacket swarm assigns roles, spaces strafes, and reassigns its fallen Duster',()=>{
 const g=jacketPractice({practiceEnemy:'jacketSix'}),swarm=g.yellowJackets();
 g.updateJacketSwarm();
 assert.equal(swarm.length,6);
 assert.equal(swarm.filter(e=>e.jacket.role==='duster').length,1);
 assert.equal(swarm.filter(e=>e.jacket.role==='blocker').length,1);
 const [first,second,third,fourth]=swarm;
 assert(g.startYellowAttack(first,'strafe'));
 assert(!g.startYellowAttack(second,'strafe'));
 assert(g.startYellowAttack(third,'drop'));
 assert(g.startYellowAttack(fourth,'wall'));
 assert.equal(g.guardCombatSlots().active,3);
 swarm.find(e=>e.jacket.role==='duster').hp=0;g.updateJacketSwarm();
 assert.equal(g.yellowJackets().filter(e=>e.jacket.role==='duster').length,1);
});

test('Ice takes a Yellow Jacket out of the air and swarm hits during sneezing cap at two',()=>{
 const g=jacketPractice(),d=g.d;
 const hp=d.hp;
 g.applyDamage(d,10,0,1,'Ice check',0,'ice');assert.equal(hp-d.hp,14);
 g.applyIceFreeze(d,100,{});
 ticks(g,35);assert.equal(d.y,0);assert(d.frozenUntil>g.frame);
 g.applySneezing(3);
 g.jacketHit(d,.02,-1,'Stinger Flurry',0);g.jacketHit(d,.02,-1,'Stinger Flurry',0);g.jacketHit(d,.02,-1,'Stinger Flurry',0);
 assert.equal(g.p.hp,96);assert.equal(g.p.sneeze.punishes,2);
});

test('Sneeze poses keep both feet and the cel placement fixed throughout recoil in either direction',()=>{
 const poses={normal:'hana0',fire:'soen1',ice:'fubuki0',storm:'charge3',magnetic:'hanpatsuCross',earth:'earthBrace'};
 const saved={...art};
 try{
  for(const [form,name] of Object.entries(poses)){
   const standing=form==='earth'?'earthIdle':'idle';
   art[form]={};
   for(const pose of [standing,name]){
    let frame=ASSETS[form][pose];
    while(frame.alias)frame=ASSETS[form][frame.alias];
    art[form][pose]={...frame,image:{width:310,height:337},support:[[110,333],[195,333]]};
   }
   for(const face of [-1,1]){
    const g=practice(form);g.p.face=face;
    assert(g.applySneezing(1));
    const planted=heroPlacement(g,0);
    for(let i=0;i<(form==='earth'?26:30);i++){
     g.frame=i;
     const pose=heroPlacement(g,0);
     assert.equal(pose.pose,name);
     assert.equal(pose.tilt,0);
     assert.equal(pose.x,planted.x);
     assert.equal(pose.placedY,planted.placedY);
     assert.equal(pose.key.scale,planted.key.scale);
     for(const [x,y] of pose.key.support)assert(Math.abs(effectPoint(pose,x,y)[1]-FLOOR)<1e-8);
    }
   }
  }
 }finally{Object.assign(art,saved);}
});

function ringoPractice(options={}){
 const g=new Glade({start:'arena',practiceEnemy:'ringo',ai:'live',...options});
 g.d.x=1900;g.d.face=-1;g.p.x=1600;g.d.tree.decision=Infinity;
 return g;
}

test('Ringo Oni keeps light-hit armor, stays grounded and is immune during its upright knockdown',()=>{
 const g=ringoPractice();
 const t=g.d,ai=t.tree,full=t.hp;
 assert(g.startRingoAttack(t,'fruit',{single:true}));
 assert(g.applyDamage(t,10,44,1,'Light sword contact',0,'fire'));
 assert.equal(t.hp,full-14);assert.equal(ai.move.id,'fruit');
 assert(g.applyDamage(t,10,420,1,'Heavy slash',0,'earth',0,{earthMove:true}));
 assert.equal(t.hp,full-21);assert.equal(ai.state,'stagger');
 assert(g.applyDamage(t,20,525,1,'Sweep',210,'normal',0,{earthKnock:true}));
 assert.equal(ai.state,'dazed');assert.equal(t.down-g.frame,64);
 assert.equal(t.y,0);assert.equal(t.vy,0);assert(!g.visibleEnemies().includes(t));
 g.refreshFireBurn(t,120,false);const down=t.hp;
 assert(!g.applyDamage(t,100,50,1,'Hit while down',0,'ice'));
 ticks(g,63);assert.equal(t.hp,down);assert.equal(t.y,0);
 ticks(g,1);assert(g.visibleEnemies().includes(t));
 const recovered=t.hp;
 assert(g.applyDamage(t,10,0,1,'Lightning on recovery',0,'lightning'));
 assert.equal(t.hp,recovered-14);
});

test('Ringo Oni Branch Thrash has a tell and lands from either side',()=>{
 for(const sign of [-1,1]){
  const g=ringoPractice();
  g.p.x=g.d.x+sign*71;
  assert(g.startRingoAttack(g.d,'thrash'));
  ticks(g,23);assert.equal(g.p.hp,100);
  ticks(g,49);assert.equal(g.p.hp,80);
  assert.equal(g.timeline.filter(e=>e.move==='Branch Thrash'&&e.who==='hero').length,5);
 }
});

test('Ringo Oni fruit has flight and fuse time with one fruit consumed',()=>{
 const g=ringoPractice();
 assert(g.startRingoAttack(g.d,'fruit',{single:true}));
 ticks(g,17);assert.equal(g.ringoSeeds.length,0);
 ticks(g,1);assert.equal(g.d.tree.fruit,7);assert.equal(g.ringoSeeds[0].kind,'fruit');
 g.options.ai='idle';
 ticks(g,39);assert.equal(g.ringoSeeds[0].landed,undefined);
 ticks(g,1);assert.equal(g.ringoSeeds[0].landed,g.frame);
 ticks(g,23);assert.equal(g.p.hp,100);
 ticks(g,1);assert.equal(g.p.hp,90);
 assert(g.p.down>g.frame);
});

test('Sap pins Reina for three full seconds, including through the follow-up bomb',()=>{
 const g=ringoPractice({heroHP:true});
 assert(g.startRingoAttack(g.d,'sap'));ticks(g,42);
 const {puddle,x}=g.p.ringoStuck;
 const expires=puddle.until;
 assert.equal(expires,g.frame+180);
 g.input.x=1;g.input.run=true;
 for(let i=0;i<60;i++){tap(g,'jump');tap(g,'dodge');ticks(g,1);}
 assert.equal(g.p.x,x);assert.equal(g.p.y,0);
 g.input.x=0;
 while(g.frame<expires-1)ticks(g,1);
 assert(g.p.ringoStuck);assert.equal(puddle.until,expires);
 assert(g.timeline.some(e=>e.move==='Fruit Bomb'&&e.who==='hero'));
 ticks(g,1);
 assert.equal(g.p.ringoStuck,null);assert.equal(g.ringoSap.length,0);
 assert.equal(g.timeline.filter(e=>e.text?.includes('Sap and Bomb')).length,1);
});

test('Sap only grips Reina on the ground, never on a branch above the puddle',()=>{
 const g=ringoPractice({ai:'idle'});
 const branch={left:g.p.x-60,right:g.p.x+60,top:97,bottom:81};
 g.playerCoverFloor=p=>p.x>=branch.left&&p.x<=branch.right&&p.y>=branch.top-1?branch:null;
 g.p.coverFloor=branch;g.p.floorY=97;g.p.y=97;g.p.vy=0;
 g.ringoSap.push({owner:g.d,x:g.p.x,start:g.frame,until:g.frame+360});
 ticks(g,30);assert(!g.p.ringoStuck);assert.equal(g.p.y,97);
 assert.equal(g.startRingoAttack(g.d,'sap'),false,'no sap spit at a perched Reina');
 g.playerCoverFloor=()=>null;g.p.coverFloor=null;g.p.floorY=0;g.p.y=0;ticks(g,1);
 assert(g.p.ringoStuck);assert.equal(g.p.y,0);
});

test('Stuck in sap plays a planted struggle instead of the idle stance',()=>{
 const g=ringoPractice({ai:'idle'});
 g.ringoSap.push({owner:g.d,x:g.p.x,start:g.frame,until:g.frame+360});
 ticks(g,1);assert(g.p.ringoStuck);
 for(const key of ['hien10','walk1','walk3'])art.normal[key]??=art.normal.idle;
 const poses=new Set();
 for(let i=0;i<60;i++){poses.add(heroKey(g));ticks(g,1);}
 assert(!poses.has('idle'));assert(poses.has('hien10'));assert(poses.size>=2);
});

test('Volt Beetles in the clearing give way to Ringo Oni, each other and Reina',()=>{
 const g=new Glade({start:'arena',practiceEnemy:'wild',ai:'idle'});
 const ringo=g.enemies().find(e=>e.tree),beetle=g.enemies().find(e=>e.beetle);
 assert(ringo&&beetle);
 beetle.x=ringo.x+5;beetle.y=0;g.separateGladeCrowd();
 assert(Math.abs(beetle.x-ringo.x)>=100);
 g.p.x=1500;g.p.y=0;beetle.x=1504;g.separateGladeCrowd();
 assert(Math.abs(beetle.x-g.p.x)>=63);
 beetle.y=120;beetle.x=1504;g.separateGladeCrowd();assert.equal(beetle.x,1504,'airborne beetles are left alone');
});

test('Ringo Oni stops beside a knocked-down Reina instead of standing on her',()=>{
 const g=ringoPractice({ai:'idle'});
 g.p.down=g.frame+120;g.p.y=0;const px=g.p.x;
 g.d.x=px+20;g.limitRingoBody(px);
 assert.equal(g.p.x,px,'Reina is not shoved while lying down');
 assert(Math.abs(g.d.x-px)>=90,'Ringo keeps a lying-body gap');
 g.p.down=0;g.p.hp=0;g.d.x=px-10;g.limitRingoBody(px);
 assert.equal(g.p.x,px);assert(g.d.x<px);
});

test('Enchō picks its attack from what Reina is doing and keeps changing its range',()=>{
 const make=()=>{const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'live'});g.p.x=1500;g.d.x=1830;g.d.flameBird.enteredAt=-999;return g;};
 const plan=g=>{context.gladeAPI.flameBirdReadReina(g,g.d);return context.gladeAPI.flameBirdPlan(g,g.d);};
 let g=make();g.p.y=80;g.p.vy=200;assert.equal(plan(g).attack,'haneya','airborne Reina gets feathers');
 g=make();g.d.x=g.p.x+40;assert.equal(plan(g).attack,'haneya','directly underneath gets feathers');
 g=make();g.input.guard=true;assert.equal(plan(g).attack,'hifuri','guarding gets the flyover');
 g=make();g.input.guard=true;g.d.flameBird.ready.hifuri=g.frame+999;assert.equal(plan(g).attack,'charged','guarding with Hifuri cooling gets the charged wing');
 g=make();g.d.flameBird.hurtAt=g.frame;const r=plan(g);assert.equal(r.id,'retreat');assert.equal(r.range,500);
 g=make();g.p.speed=300;g.d.x=g.p.x+250;assert.equal(plan(g).id,'kite');
 g=make();plan(g);g.frame+=120;g.d.flameBird.plan.until=g.frame;assert.equal(plan(g).attack,'hifuri','standing still too long gets flushed out');
 g=make();g.d.flameBird.ready.hifuri=1e9;const ranges=[];
 for(let i=0;i<3;i++){g.d.flameBird.plan=null;g.p.x+=200*(i%2?1:-1);ranges.push(plan(g).range);}
 assert.equal(new Set(ranges).size,3,'cycles through close, mid and far');
});

test('Empty sap lasts six seconds, and stepping in near expiry starts a fresh three-second lock',()=>{
 const open=()=>{
  const g=ringoPractice({ai:'idle'});
  g.ringoSap.push({owner:g.d,x:g.p.x+200,start:g.frame,until:g.frame+360});
  return g;
 };
 const g=open();ticks(g,359);assert.equal(g.ringoSap.length,1);
 ticks(g,1);assert.equal(g.ringoSap.length,0);
 const h=open();ticks(h,350);
 h.p.x=h.ringoSap[0].x;ticks(h,1);
 assert.equal(h.p.ringoStuck.puddle.until,h.frame+180);
});

test('Fire melts a grounded puddle, and only Sōen activation melts an occupied one early',()=>{
 const g=ringoPractice({ai:'idle'});
 const add=x=>g.ringoSap.push({owner:g.d,x,start:g.frame,until:g.frame+360});
 const sword={start:0,dir:1,form:'fire',def:{windows:[{first:0,last:3,reach:115,height:100,damage:10}]}};
 add(g.p.x+160);
 g.ringoSwordContact({...sword,form:'ice'});
 assert.equal(g.ringoSap.length,1);
 // A fire hit on the same location while the sap is still mid-flight can't melt it.
 const seed={kind:'sap',owner:g.d,start:0,x:g.p.x+160,y:80,from:g.p.x,fromY:110,to:g.p.x+160,dir:1};
 g.ringoSeeds.push(seed);
 g.ringoSwordContact(sword);
 assert.equal(g.ringoSeeds[0],seed);assert.equal(g.ringoSap.length,0);
 assert(g.effects.some(e=>e.kind==='ringoSapSteam'));
 add(g.p.x);ticks(g,1);
 g.ringoSwordContact(sword);assert(g.p.ringoStuck);
 g.activate('fire');
 assert(g.playerMove('dragon'));
 ticks(g,15);assert(g.p.ringoStuck);
 ticks(g,1);assert(g.ragingFlames);assert.equal(g.p.ringoStuck,null);assert.equal(g.ringoSap.length,0);
});

test('Branch Spear shows a 44-frame tell and commits to the raised branch side',()=>{
 const g=ringoPractice();g.p.x=1680;
 assert(g.startRingoAttack(g.d,'spear'));
 ticks(g,43);assert.equal(g.d.tree.state,'tell');assert.equal(g.p.hp,100);
 g.p.x=g.d.x+70;ticks(g,10);
 assert.equal(g.d.tree.move.dir,-1);assert.equal(g.d.face,-1);assert.equal(g.p.hp,100);
 assert(g.d.tree.move.tip<g.d.x);
});

test('A landed apple can be batted toward Ringo Oni and the held spear can be severed',()=>{
 const g=ringoPractice();
 g.p.x=1685;
 g.ringoSeeds.push({kind:'fruit',owner:g.d,start:-40,landed:0,x:1735,y:0,dir:-1});
 g.ringoSwordContact({start:0,dir:1,form:'normal',def:{windows:[{first:0,last:3,reach:100,height:120,damage:10}]}});
 assert(g.ringoSeeds[0].batted);assert.equal(g.ringoSeeds[0].dir,1);
 g.p.x=1330;ticks(g,24);
 assert(g.timeline.some(e=>e.move==='Returned Fruit Bomb'));
 const h=ringoPractice();h.p.x=1555;
 assert(h.startRingoAttack(h.d,'spear'));ticks(h,56);
 assert.equal(h.d.tree.state,'hold');
 const hp=h.d.hp;
 h.ringoSwordContact({start:h.frame,dir:1,form:'normal',def:{windows:[{first:0,last:3,reach:110,height:129,damage:10}]}});
 assert.equal(h.d.hp,hp-15);assert.equal(h.d.tree.state,'stagger');
 assert.equal(h.d.tree.staggerEnd-h.frame,40);
});

test('Reina finishes airborne defeat in all forms and lands on the active surface',()=>{
 for(const gem of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(gem);
  for(const launch of [0,290]){
   g.reset('arena');
   Object.assign(g.p,{hp:1,y:85,vy:-90});
   assert(g.applyDamage('hero',20,launch?650:90,-1,'Fatal hit',launch,'normal'));
   assert.equal(g.p.hp,0);
   const idleX=g.p.x;
   g.input.x=1;g.input.run=true;
   ticks(g,110);
   assert.equal(g.p.y,0,gem);
   assert.equal(g.p.vy,0,gem);
   assert.equal(g.p.move,null,gem);
   assert(g.p.x<=idleX,gem);
  }
 }
 const g=new Glade({gem:'normal',start:'arena',ai:'idle',practiceEnemy:'beetle'});
 const surface=g.playerCoverFloor({x:1510,y:300,vy:-90},0);
 assert(surface,'fixture needs an overhead branch');
 Object.assign(g.p,{x:1510,y:surface.top+60,vy:-120,hp:1});
 assert(g.applyDamage('hero',5,0,1,'Fatal hit'));
 ticks(g,90);
 assert.equal(g.p.y,surface.top);
 assert.equal(g.p.coverFloor,surface);
});
test('Airborne enemy defeats land, with one moth landing effect and one Guard wreck',()=>{
 for(const option of ['troll','dwarf','moth','guard','heavy','beetle','jacket','ringo']){
  const g=new Glade({start:'arena',practiceEnemy:option,ai:'idle'});
  const t=option==='troll'?g.t:g.d;
  Object.assign(t,{hp:1,y:80,vy:-90});
  assert(g.applyDamage(t,40,90,1,'Fatal contact',0,'normal'));
  ticks(g,22);
  if(option==='moth'){
   assert.equal(t.moth.state,'dead');
   assert(Number.isFinite(t.moth.landedDeath));
   assert.equal(g.effects.filter(f=>f.kind==='mothDeath').length,1);
  }
  if(option==='guard')assert.equal(g.looseObjects.filter(q=>q.droppedBy===t).length,1);
  ticks(g,110);
  assert.equal(t.y,t.floorY??0,option);
  assert.equal(t.vy,0,option);
  if(option==='guard')assert.equal(g.looseObjects.filter(q=>q.droppedBy===t).length,1);
 }
});
test('Hits play impact, clutch and recover cels, on the leg for low attacks and the torso otherwise',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);
  g.applyDamage('hero',2,300,-1,'Feather',0,'normal');
  const seen=[];while(g.p.stagger>g.frame){seen.push(heroKey(g));ticks(g,1);}
  assert.deepEqual([...new Set(seen)],['hurtTorso0','hurtTorso1','hurtTorso2'],form);
  ticks(g,30);g.applyDamage('hero',2,300,-1,'Hifuri Embers',0,'fire');
  assert.equal(heroKey(g),'hurtLeg0',form);
 }
});

test('Reactions use drawn hit, fall, lying and wake-up cels in every form, and land before waking',()=>{
 const expect={normal:['hurtTorso0','knockAir','knockGround','recover'],fire:['hurtTorso0','knockAir','knockGround','recover'],
  storm:['hurtTorso0','knockAir','knockGround','recover'],magnetic:['hurtTorso0','knockAir','knockGround','recover'],
  ice:['hurtTorso0','nadare0','nadareKip0','nadareKip4']};
 for(const [form,[hit,air,ground,rise]] of Object.entries(expect)){
  const g=practice(form);
  g.applyDamage('hero',2,300,-1,'Flinch',0,'normal');assert.equal(heroKey(g),hit,form+' hit');
  ticks(g,40);
  g.applyDamage('hero',2,565,-1,'Launch',147,'normal');
  assert.equal(heroKey(g),air,form+' launch starts airborne');
  let landed=null;
  for(let i=0;i<120&&g.p.down>g.frame;i++){ticks(g,1);if(landed===null&&g.p.y<=0)landed=g.frame;}
  assert(landed!==null,form);
  assert(g.p.down-landed>=16||g.frame-landed>=16,form+' lies down before waking');
 }
 const g=practice('normal');g.applyDamage('hero',2,300,-1,'Flinch',0,'normal');ticks(g,40);
 g.applyDamage('hero',2,565,-1,'Launch',147,'normal');
 const seen=new Set();while(g.p.down>g.frame){ticks(g,1);seen.add(heroKey(g));}
 for(const cel of ['knockAir','knockGround','recover'])assert(seen.has(cel),cel);
});

test('Every Reina form uses distinct airborne, grounded and recovery cels before the original unlock',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=practice(form);g.p.y=72;g.p.vy=-90;
  g.applyDamage('hero',4,900,-1,'Knockdown',0,'normal');
  const air=heroKey(g);
  assert(g.p.down>g.frame,form);
  ticks(g,20);const ground=heroKey(g),end=g.p.down;
  ticks(g,end-g.frame-6);const rise=heroKey(g);
  for(const cel of [air,ground,rise])assert(ASSETS[form][cel]||ASSETS.normal[cel],form+' '+cel);
  assert.equal(new Set([air,ground,rise]).size,3,form);
  assert.equal(g.p.down,end,form);
  assert.equal(g.playerMove('combo'),false,form);
  ticks(g,6);assert(g.playerMove('combo'),form);
 }
});

test('Kurogane lifts both Clockwork classes and balances six throws across three distinct enemies',()=>{
 const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:'heavyMixed',gemTime:'unlimited',trollHP:true});
 g.p.x=1450;g.d.x=1880;g.extraGuards[0].x=1540;
 g.extraGuards.push(g.makeClockworkGuard(1720));
 g.looseObjects=[];
 const lift=beginKurogane(g);
 assert(lift.entries.some(entry=>entry.actor===g.d));
 assert(lift.entries.some(entry=>entry.actor===g.extraGuards[0]));
 assert.equal(lift.entries.filter(entry=>entry.buried).length,3);
 g.actionInput('attack',false);ticks(g,25);
 const throws=kuroganeThrows(g);
 assert.equal(throws.length,6);
 for(const enemy of g.guards())assert.equal(throws.filter(q=>q.target===enemy).length,2);
 assert(throws.every(q=>q.target!==q.actor));
 ticks(g,65);
 assert(g.guards().every(actor=>!actor.magneticCarry));
 assert.equal(g.d.y,g.d.floorY??0);
});

test('An encounter stops enemy knockback at both exits without canceling the airborne fall',()=>{
 for(const side of [-1,1]){
  const g=practice('normal');
  const edge=side<0?1120:2240;
  g.p.x=edge-side*5;
  assert(g.applyDamage('hero',24,710,side,'Running Belly Buster',232,'normal',0,g.t));
  ticks(g,1);
  assert.equal(g.room,1);
  assert.equal(g.p.x,side<0?1120:2239);
  assert.equal(g.p.recoil,0);
  assert(g.p.y>0);
  assert(g.p.down>g.frame);
  ticks(g,65);
  assert.equal(g.room,1);
  assert.equal(g.p.y,0);
  assert.equal(g.p.down<=g.frame,true);
 }
});

test('Both encounter exits stay locked while a hidden moth survives and open after the last enemy falls',()=>{
 for(const side of [-1,1]){
  const g=new Glade({start:'arena',practiceEnemy:'mothGroup',ai:'idle'});
  const moth=g.extraMoths.at(-1),edge=side<0?1120:2240;
  for(const enemy of g.encounterEnemies())if(enemy!==moth)enemy.hp=0;
  moth.moth.phase='hidden';
  assert.equal(g.visibleEnemies().length,0);
  g.p.x=edge-side*4;g.input.x=side;g.input.run=true;
  ticks(g,12);
  assert.equal(g.room,1);
  moth.hp=0;
  ticks(g,2);
  assert.equal(g.room,side<0?0:2);
 }
});

test('A dazed Ringo Oni still locks the encounter exit, including movement that sets position directly',()=>{
 const g=new Glade({start:'arena',practiceEnemy:'ringo',ai:'idle'});
 const ringo=g.d;
 assert(g.applyDamage(ringo,20,525,1,'Sweep',210,'normal',0,{earthKnock:true}));
 assert(ringo.hp>0);
 assert(ringo.tree.dazeUntil>g.frame);
 assert.equal(g.visibleEnemies().length,0);
 g.updatePlayer=()=>{g.p.x=2265;};
 ticks(g,1);
 assert.equal(g.room,1);
 assert.equal(g.p.x,2239);
 ringo.hp=0;
 ticks(g,1);
 assert.equal(g.room,2);
});

const {RUINS,RUINS_AREAS,ruinsWorld}=context.gladeAPI;
function ruinsFixture(area,testMode=true,gem='normal'){
 const g=new Glade({start:testMode?'ruins-test':'ruins',ai:'idle',gem,gemTime:'unlimited'});
 g.ruins.enter(g,area);
 return g;
}
function ruinsPlace(g,x,y=0){
 Object.assign(g.p,{x:ruinsWorld(x),y,floorY:y,vy:0,recoil:0});
}
test('Story fire pits kill outside Fire Form, recover at the checkpoint, and grant 90 frames of protection',()=>{
 const g=ruinsFixture(7,false);
 const entry=g.ruins.entry.x;
 ruinsPlace(g,325,-146);ticks(g,1);
 assert.equal(g.p.hp,0);assert(g.ruins.respawn.death);
 ticks(g,32);assert.equal(g.p.x,entry);assert.equal(g.p.hp,g.p.max);
 assert.equal(g.ruins.protected-g.frame,90);
 assert(!g.applyDamage('hero',15,100,1,'Probe',0,'normal'));
});
test('Ruins playtest fire pit keeps HP and Fire Reina walks on the coals',()=>{
 const g=ruinsFixture(7);
 g.p.hp=63;ruinsPlace(g,330,-146);ticks(g,1);assert.equal(g.p.hp,63);
 assert.equal(g.ruins.respawn.kind,'fire');
 ticks(g,32);assert.equal(g.p.hp,63);
 const fire=ruinsFixture(7,false,'fire');
 ruinsPlace(fire,330,-146);fire.input.x=1;ticks(fire,15);
 assert.equal(fire.p.hp,100);assert(fire.p.x>ruinsWorld(330));assert.equal(fire.ruins.respawn,null);
 assert.equal(fire.ruins.flash.text,'IMMUNE');
});
test('Spear plate has 20 frames of warning and Earth takes 70% physical damage',()=>{
 const g=ruinsFixture(4,true,'earth');
 ruinsPlace(g,256);ticks(g,1);ticks(g,19);
 assert.equal(g.p.hp,100);
 ticks(g,1);assert.equal(g.p.hp,94.4);
 assert.equal(g.p.down,0);
});
test('Matching elements suppress damage and stagger only inside the Ruins',()=>{
 for(const [form,element] of [['fire','fire'],['ice','ice'],['storm','wind'],['storm','lightning'],['magnetic','magnetic'],['earth','earth']]){
  const g=ruinsFixture(5,true,form);
  assert(!g.applyDamage('hero',40,850,1,'Matched',120,element));
  assert.equal(g.p.hp,100);assert.equal(g.p.down,0);
  assert.equal(g.ruins.flash.text,'IMMUNE');
  assert(g.applyDamage('hero',10,0,1,'Physical',0,'normal'));
  assert.equal(g.p.hp,form==='earth'?93:90);
 }
});
test('The first floor collapse reaches the lower path without pit damage',()=>{
 const g=ruinsFixture(6);
 ruinsPlace(g,320);
 ticks(g,56);
 assert.equal(g.p.y,-113);assert.equal(g.p.hp,100);assert.equal(g.ruins.respawn,null);
});
test('Earth can jump, catch and mantle the required rubble ledge in the temple',()=>{
 const g=ruinsFixture(2,true,'earth');
 ruinsPlace(g,447,55);
 // A route check uses the same jump, travel and catch logic as the player.
 ruinsPlace(g,384,55);g.input.x=1;
 g.jump();g.input.y=-1;ticks(g,78);
 assert(g.p.y>=112,JSON.stringify({x:g.p.x,y:g.p.y,hang:g.ruins.hang}));
 assert.equal(RUINS.climb.earth.slice(0,3).reduce((a,b)=>a+b),44);
});
test('Both additional temple refuges have no traps and no active enemies',()=>{
 for(const name of ['Rainlit Cloister','Rootbound Refuge']){
  const index=RUINS_AREAS.findIndex(a=>a.name===name),g=ruinsFixture(index);
  assert.equal(g.ruins.jobs.length,0);assert(g.enemies().every(e=>e.hp===0));
  assert(g.ruins.areaInfo.rest);
 }
});
test('Courtyard spawns the Ringo Oni wave and the exit opens only when the fight is over',()=>{
 const g=ruinsFixture(11);
 ruinsPlace(g,1065);ticks(g,1);
 assert(!g.ruins.done);
 for(const enemy of g.enemies())enemy.hp=0;
 ticks(g,1);assert(g.d.tree);assert(!g.ruins.done);
 for(const enemy of g.enemies())enemy.hp=0;
 ticks(g,1);assert(g.ruins.done);
});

test('The chasm doorway leads through a one-time bonus and the buried passage into the Flooded Gallery',()=>{
 const g=ruinsFixture(7,true);
 ruinsPlace(g,1019);g.input.y=-1;ticks(g,1);
 assert.equal(g.ruins.areaInfo.name,'Hidden Reliquary');
 g.p.hp=40;g.input.y=0;ticks(g,1);
 ruinsPlace(g,572);g.input.y=-1;ticks(g,1);
 assert.equal(g.p.hp,75);
 g.input.y=0;ticks(g,1);g.input.y=-1;ticks(g,1);
 assert.equal(g.p.hp,75);
 g.input.y=0;ruinsPlace(g,1068);ticks(g,1);
 assert.equal(g.ruins.areaInfo.name,'Buried Aqueduct');
 ruinsPlace(g,1068,-76);ticks(g,1);
 assert.equal(g.ruins.areaInfo.name,'Flooded Gallery');
 assert.equal(g.ruins.areaInfo.puzzle,undefined);
 const direct=ruinsFixture(7,true);
 ruinsPlace(direct,1068);ticks(direct,1);
 assert.equal(direct.ruins.areaInfo.name,'Flooded Gallery');
});

test('Ruins pressure plates trigger spears, fire, a falling slab, and a real hole',()=>{
 for(const [area,kind] of [[5,'flame'],[9,'spear'],[9,'slab'],[9,'weak']]){
  const g=ruinsFixture(area,true),job=g.ruins.jobs.find(t=>t.kind===kind);
  ruinsPlace(g,job.x,job.y+24);g.p.vy=1;ticks(g,1);
  assert.equal(job.start,-Infinity);
  ruinsPlace(g,job.x,job.y);ticks(g,1);assert.equal(job.delay,job.warning);
  ticks(g,job.delay+12);
  if(kind==='weak'){
   assert(g.p.y<job.y);assert(!g.ruins.solids(g).some(s=>s.left===job.left));
   ticks(g,55);assert(g.p.hp<100);
  }else assert(g.p.hp<100,kind);
 }
});

test('Far shore opens the story-rules temple only when the player presses Up',()=>{
 const g=new Glade({start:'lake',ai:'idle'});
 g.lake.frozen=g.lake.crossed=true;
 g.p.x=3280;ticks(g,1);assert(!g.ruins);
 g.input.y=-1;ticks(g,1);
 assert.equal(g.ruins.areaInfo.name,'Entry Arch');assert.equal(g.ruins.test,false);
});

test('Developer Level selector switches areas and preserves the Glade start and Ruins rules',()=>{
 const nodes=new Map();
 function element(selector){
  if(!nodes.has(selector))nodes.set(selector,{
   hidden:true,value:'t',textContent:'',disabled:false,handlers:{},dataset:{},
   addEventListener(event,callback){this.handlers[event]=callback;},
   getContext(){},replaceChildren(){},
  });
  return nodes.get(selector);
 }
 const settings={'#developer-level':'level','#glade-start':'start','#ruins-mode':'ruinsMode','#ruins-checkpoint':'ruinsArea'};
 for(const [selector,setting] of Object.entries(settings))element(selector).dataset.setting=setting;
 element('#developer').querySelectorAll=selector=>selector==='[data-setting]'?Object.keys(settings).map(element):[];
 const browser={document:{querySelector:element,querySelectorAll:()=>[],createElement:()=>({})},window:{addEventListener(){}}};
 vm.runInNewContext(script.split('loadSprites().then(')[0]+'\nthis.api={g,refresh};',browser);
 const {g,refresh}=browser.api;
 refresh();
 function choose(selector,value){const control=element(selector);control.value=value;control.handlers.change();}
 assert.equal(element('#developer-level').value,'glade');
 choose('#glade-start','lake');
 choose('#developer-level','ruins');
 assert(g.ruins.test);
 assert.equal(element('#ruins-checkpoint').disabled,false);
 choose('#ruins-checkpoint','7');
 assert.equal(g.ruins.areaInfo.name,'Ember Chasm');
 choose('#ruins-mode','ruins');
 assert.equal(g.ruins.test,false);
 assert.equal(element('#ruins-checkpoint').disabled,true);
 choose('#developer-level','glade');
 assert.equal(g.ruins,null);
 assert.equal(g.startPlace,'lake');
 choose('#developer-level','ruins');
 assert.equal(g.ruins.test,false);
 choose('#developer-level','corrupted-glade');
 assert.equal(g.startPlace,'corrupted-glade');
 assert.equal(g.corruptedGlade,true);
 assert.equal(element('#developer-level').value,'corrupted-glade');
 assert.equal(element('#glade-start').disabled,true);
 // The Glade Troll is a Factions enemy now, so the page leaves it out; the rest are weakened.
 assert.equal(g.t.hp,0);
 const living=g.enemies().filter(actor=>actor.hp>0);
 assert.ok(living.length>0&&living.every(actor=>actor.corruptedGlade));
 choose('#developer-level','glade');
 assert.equal(g.corruptedGlade,false);
});

test('Corrupted Sunny Glade can be opened directly by its level link',()=>{
 assert.match(html,/<option value="corrupted-glade">Corrupted Sunny Glade<\/option>/);
 assert.match(html,/levelLink==='corrupted-glade'/);
 const normal=new Glade({start:'entry',ai:'idle'});
 const corrupted=new Glade({start:'corrupted-glade',ai:'idle'});
 assert.equal(corrupted.corruptedGlade,true);
 assert.equal(corrupted.ruins,null);
 assert.ok(corrupted.t.max<normal.t.max);
 assert.equal(corrupted.t.next,20);
 assert.equal(corrupted.extraMoths.length,1);
});

const {
 makeSpirit,startSpiritMove,beginSpiritPossession,spiritPlayerHit,updateSpiritProjectiles,spiritUntouchable,SPIRIT,
}=context.gladeAPI;
function spiritFixture(type,gem='normal'){
 const g=new Glade({start:'ruins-test',spiritPractice:type,spiritDifficulty:'normal',gem,gemTime:'unlimited',ai:'idle'});
 const spirit=g.ruins.spirits[0];
 spirit.spirit.first=false;
 ticks(g,SPIRIT.spawn+SPIRIT.shown);
 return {g,spirit};
}
test('Spirits use simple names, absorb their own element, take full Normal damage and 140% from their opposite',()=>{
 for(const [type,own,weak,name] of [
  ['fire','fire','ice','Fire Spirit'],['ice','ice','fire','Ice Spirit'],['storm','wind','earth','Storm Spirit'],
  ['earth','earth','storm','Earth Spirit'],['hollow',null,null,'Hollow Spirit']
 ]){
  const {g,spirit}=spiritFixture(type),full=spirit.hp;
  assert.equal(spirit.spirit.spec.name,name);
  assert(g.applyDamage(spirit,20,900,1,'Sword',190,'normal'));assert.equal(spirit.hp,full-20);assert.equal(spirit.down,0);
  assert(g.applyDamage(spirit,10,0,1,'Magnetic',0,'magnetic'));assert.equal(spirit.hp,full-30);
  assert(!g.magneticCandidates().some(c=>c.object===spirit));
  if(own){
   assert(!g.applyDamage(spirit,10,0,1,'Matching',0,own));assert.equal(spirit.hp,full-20);
   assert(g.applyDamage(spirit,10,0,1,'Opposite',0,weak));assert.equal(spirit.hp,full-34);
  }else{
   assert(g.applyDamage(spirit,10,0,1,'Fire',0,'fire'));assert.equal(spirit.hp,full-40);
  }
 }
});
test('Matching forms resist possession and eject spirits in the direction they came from',()=>{
 for(const [type,form] of [['fire','fire'],['ice','ice'],['storm','storm'],['earth','earth'],['hollow','fire']]){
  const {g,spirit}=spiritFixture(type,form),hp=spirit.hp;
  spirit.x=g.p.x+30;
  assert(beginSpiritPossession(g,spirit));
  assert.equal(beginSpiritPossession(g,spirit),false);
  const x=g.p.x;g.input.x=1;g.command('jump');
  assert.equal(g.applyDamage('hero',20,550,1,'Other enemy hit',0,'normal'),false);
  const end=type==='hollow'?100:20;
  ticks(g,end-1);assert.equal(g.p.x,x);assert(g.ruins.possession);
  assert.equal(g.p.hp,100);
  ticks(g,1);assert.equal(g.ruins.possession,null);
  assert.equal(g.ruins.possessReady-g.frame,180);
  assert.equal(g.p.hp,type==='hollow'?75:100);
  assert.equal(g.p.down,0);
  if(type!=='hollow'){
   assert.equal(g.p.down,0);assert(Math.abs(spirit.hp-hp*.9)<.02);
   assert.equal(spirit.spirit.stun-g.frame,60);
   const emerging=spirit.x;ticks(g,6);assert(spirit.x>emerging+100);
   ticks(g,8);assert(spirit.x>x+180);
  }
 }
});
test('Failed possession deals one burst and animates the fall without knockdown',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const {g,spirit}=spiritFixture('hollow',form),floor=g.p.y;
  assert(beginSpiritPossession(g,spirit));
  ticks(g,SPIRIT.possessTime-1);
  assert.equal(g.p.hp,100);
  ticks(g,1);
  assert.equal(g.p.hp,75);assert.equal(g.p.down,0);
  assert.equal(g.effects.filter(e=>e.kind==='spirit-burst').length,1);
  const poses=new Set(),heights=new Set();
  for(let i=0;i<60&&g.p.spiritFall;i++){
   poses.add(heroKey(g));heights.add(g.p.y);ticks(g,1);
  }
  assert(poses.size>=3);assert(heights.size>6);
  assert.equal(g.p.y,floor);assert.equal(g.p.spiritFall,null);assert.equal(g.p.down,0);
  assert.equal(g.p.hp,75);
 }
});
test('A distinct Ice Spirit volley freezes Reina briefly, and matching form takes half damage without freezing',()=>{
 const {g,spirit}=spiritFixture('ice'),first={cast:{}};
 assert(spiritPlayerHit(g,spirit,'Ice Shard Fan',.05,1,0,first));
 const landed=g.frame;assert.equal(g.p.spiritChill,landed+90);
 g.frame+=20;assert(spiritPlayerHit(g,spirit,'Ice Shard Fan',.05,1,0,first));
 assert(!g.p.spiritFrozen);
 g.frame+=140;assert(spiritPlayerHit(g,spirit,'Ice Shard Fan',.05,1,0,{cast:{}}));
 assert.equal(g.p.spiritFrozen-g.frame,SPIRIT.freeze);
 tap(g);g.command('jump');assert(!g.p.move&&!g.p.leap);
 g.frame=g.p.spiritFrozen;tap(g);assert(g.p.move);
 const ice=spiritFixture('ice','ice');
 spiritPlayerHit(ice.g,ice.spirit,'Ice Shard Fan',.05,1,0,first);
 assert.equal(ice.g.p.hp,97.5);assert.equal(ice.g.p.spiritChill,0);assert.equal(ice.g.p.spiritFrozen,0);
});
test('Ember Chasm has five varied, reachable stone landings between the two pit walls',()=>{
 const g=ruinsFixture(7,true),surfaces=g.ruins.solids(g);
 const landings=surfaces.filter(s=>['pitWall','bridge'].includes(s.kind));
 assert.equal(landings.filter(s=>s.kind==='bridge').length,5);
 assert.equal(landings.filter(s=>s.kind==='pitWall').length,2);
 assert.equal(g.ruins.lanterns[0].type,'fire');
 for(let i=1;i<landings.length;i++){
  const g=ruinsFixture(7,true),from=landings[i-1],to=landings[i];
  const rise=to.top-from.top;
  ruinsPlace(g,Math.max(from.left+5,to.left-(rise<0?129:rise>45?81:111)),from.top);
  g.input.x=1;g.command('jump');
  let landed=false;
  for(let n=0;n<52;n++){
   if(g.p.x>=ruinsWorld(to.left+8))g.input.x=0;
   ticks(g,1);
   if(g.p.x>=ruinsWorld(to.left)&&g.p.y===to.top&&g.p.floorY===to.top){landed=true;break;}
  }
  assert(landed,'Landing '+i+' from '+from.right+' to '+to.left+' ended at '+JSON.stringify([g.p.x-ruinsWorld(0),g.p.y,g.p.floorY]));
 }
});
test('Fade is invulnerable, draws an arrival cue 20 frames early, and Denji exposes it',()=>{
 const {g,spirit}=spiritFixture('fire');
 assert(startSpiritMove(g,spirit,'fade'));
 const move=spirit.spirit.move;
 assert(spiritUntouchable(spirit,g.frame));
 assert(!g.applyDamage(spirit,10,0,1,'Slash',0,'normal'));
 ticks(g,move.arrive-g.frame-20);
 assert(g.effects.some(f=>f.kind==='spirit-arrival'&&f.x===move.dest));
 assert(g.applyDamage(spirit,10,0,1,'Denji Arashi',0,'magnetic',0,{denji:true}));
 assert(!spiritUntouchable(spirit,g.frame));
});
test('Ice spirit fires three shards, Storm fires one locked bolt, and Hollow fires five wisps',()=>{
 for(const [type,projectiles] of [['fire',1],['ice',3],['storm',1],['earth',1],['hollow',5]]){
  const {g,spirit}=spiritFixture(type);
  if(type==='fire')g.options.spiritDifficulty='easy';
  assert(startSpiritMove(g,spirit,'lob'));
  const m=spirit.spirit.move;
  ticks(g,m.tell-1);assert.equal(g.ruins.shots.length+g.ruins.bolts.length,0);
  ticks(g,type==='hollow'?25:1);
  assert.equal(g.ruins.shots.length+g.ruins.bolts.length,projectiles,type);
 }
});
test('Fire Spirit projectiles do half damage to Fire Reina and shards chill for 90 frames',()=>{
 const fire=spiritFixture('fire','fire');
 assert(spiritPlayerHit(fire.g,fire.spirit,'Fireball',.06,1,80));
 assert.equal(fire.g.p.hp,97);
 const ice=spiritFixture('ice');
 assert(spiritPlayerHit(ice.g,ice.spirit,'Ice Shard Fan',.05,1,80));
 assert.equal(ice.g.p.hp,95);
 assert.equal(ice.g.p.spiritChill-ice.g.frame,90);
});
test('A Life Drain dash damages Fire Reina and restores the spirit by the amount stolen',()=>{
 const {g,spirit}=spiritFixture('fire','fire');
 spirit.x=g.p.x+177;spirit.y=40;spirit.hp-=25;
 const hp=spirit.hp;
 assert(startSpiritMove(g,spirit,'drain'));
 ticks(g,SPIRIT.drainTell+SPIRIT.dash);
 assert.equal(g.p.hp,92);
 assert.equal(spirit.hp-hp,8);
});

test('Hanpatsu absorbs spirit fire as energy and shatters ice shards without a refund',()=>{
 for(const type of ['fire','ice','storm','earth','hollow']){
  const {g,spirit}=spiritFixture(type,'magnetic');
  g.gem.limit=1800;g.gem.begun=-200;
  assert(g.playerMove('dodge'));
  ticks(g,8);
  const old=g.gem.begun;
  assert(spiritPlayerHit(g,spirit,spirit.spirit.spec.attack,.05,-1,65));
  assert.equal(g.p.hp,100);
  if(['fire','storm'].includes(type))assert(g.gem.begun>old);
  else assert.equal(g.gem.begun,old);
 }
});
test('Ruins lanterns spawn their spirit at a fair distance and broken lanterns remain spent',()=>{
 const g=new Glade({start:'ruins-test',spiritPractice:'story',ai:'live'});
 g.ruins.enter(g,5);
 assert.equal(g.ruins.lanterns.length,1);assert.equal(g.ruins.spirits.length,0);
 ruinsPlace(g,400);ticks(g,1);
 const [first]=g.ruins.spirits;
 assert.equal(first.spirit.spec.name,'Fire Spirit');
 assert(first.x-g.p.x>1120/3);
 assert(spiritUntouchable(first,g.frame));
 const h=new Glade({start:'ruins-test',spiritPractice:'story',ai:'live'});
 h.ruins.enter(h,5);
 h.ruins.lanterns[0].broken=true;
 ruinsPlace(h,400);ticks(h,35);
 assert.equal(h.ruins.spirits.length,0);
});

test('Only the last Hollow Spirit wisp interrupts an attack',()=>{
 const {g,spirit}=spiritFixture('hollow');
 assert(g.playerMove('combo'));
 const move=g.p.move;
 assert(spiritPlayerHit(g,spirit,'Wisp Stream',.03,-1,0,{last:false}));
 assert.equal(g.p.hp,97);assert.equal(g.p.move,move);assert.equal(g.p.stagger,0);
 assert(spiritPlayerHit(g,spirit,'Wisp Stream',.03,-1,64,{last:true}));
 assert.equal(g.p.hp,94);assert.equal(g.p.move,null);assert(g.p.stagger>g.frame);
});

test('Default ranged shots reach the grounded Axe Dwarf and Volt Beetle from both sides',()=>{
 for(const option of ['dwarf','beetle'])for(const side of [-1,1]){
  const forms=option==='dwarf'?['normal','fire','storm','magnetic','earth']:['normal','fire'];
  for(const form of forms)for(const id of ['shot','power']){
   const g=new Glade({gem:form,gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:option,trollHP:true});
   const e=g.d;
   g.p.x=side<0?1820:1650;g.p.face=side;
   e.x=g.p.x+side*155;e.face=-side;
   assert.equal(e.y,0);
   assert(g.playerMove(id));
   ticks(g,100);
   const name=g.lastMove.p.def.name;
   assert(g.timeline.some(h=>h.who==='dwarf'&&h.move===name),[option,form,id,side,name].join(' '));
  }
 }
});

test('Steering Michibiki upward still overrides the default path toward a short target',()=>{
 const g=new Glade({gem:'magnetic',gemTime:'unlimited',start:'arena',ai:'idle',practiceEnemy:'dwarf'});
 g.p.x=1480;g.d.x=1740;
 assert(g.playerMove('power'));
 ticks(g,4);
 const q=g.p.move.shot;assert(q.lowAim);
 g.input.y=-1;ticks(g,8);
 assert.equal(q.lowAim,null);
 assert(q.angle>0);
 assert(!g.timeline.some(h=>h.who==='dwarf'&&h.move==='Michibiki'));
});

test('Both Hyoketsu Zuki charge levels thrust into a grounded Volt Beetle',()=>{
 for(const hold of [24,55]){
  const g=new Glade({gem:'ice',start:'arena',ai:'idle',practiceEnemy:'beetle',trollHP:true});
  g.p.x=1680;g.d.x=1780;
  g.actionInput('attack',true);ticks(g,hold);g.actionInput('attack',false);
  ticks(g,20);
  assert.equal(g.d.y,0);
  assert(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Hyōketsu Zuki'));
  assert(g.d.frozenUntil>g.frame);
 }
});

test('Tettsui hits landed flyers and misses those still above the ground',()=>{
 for(const option of ['moth','jacket'])for(const height of [0,70]){
  const g=new Glade({gem:'magnetic',start:'arena',ai:'idle',practiceEnemy:option,trollHP:true});
  g.p.x=1480;g.d.x=g.p.x+196;g.d.y=height;
  if(!height)g.applyIceFreeze(g.d,180,{id:'power',form:'ice'});
  g.input.x=1;g.jump();ticks(g,18);
  g.actionInput('attack',true);ticks(g,38);
  assert.equal(g.timeline.some(h=>h.who==='dwarf'&&h.move==='Tettsui'),height===0,option);
 }
});

const {awakeGuardian,startGuardianAttack,STATUE_GUARDIAN}=context.gladeAPI;
function guardianFixture(gem='normal'){
 const g=new Glade({start:'ruins-test',guardianPractice:'single',ruinsArea:0,ai:'idle',gem,gemTime:'unlimited'});
 const e=g.ruins.guardians[0];g.p.x=e.x-125;
 assert(awakeGuardian(g,e));ticks(g,50);
 return {g,e,s:e.guardian};
}
test('Statue Guardian blocks frontal damage, opens from behind and ignores Earth attacks',()=>{
 const {g,e,s}=guardianFixture(),hp=e.hp;
 assert(!g.applyDamage(e,20,50,1,'Sword',0,'normal'));assert.equal(e.hp,hp);assert.equal(s.guard,92);
 assert(g.applyDamage(e,20,700,-1,'Sword',280,'normal'));assert.equal(e.hp,hp-20);assert.equal(e.down,0);assert.equal(e.recoil,0);
 assert(!g.applyDamage(e,80,900,1,'Earth hit',280,'earth'));assert.equal(s.guard,92);
});
test('Storm fills the kneel meter and Fire followed by Ice triggers thermal shock',()=>{
 const {g,e,s}=guardianFixture(),hp=e.hp;
 for(let i=0;i<4;i++)assert(g.applyDamage(e,20,0,1,'Storm combo',0,'storm'));
 assert.equal(e.hp,hp-20);assert.equal(s.kneelEnd-g.frame,150);
 assert(g.applyDamage(e,20,0,1,'Storm combo',0,'storm'));assert.equal(e.hp,hp-48);
 const ice=guardianFixture(),health=ice.e.hp;
 assert(!ice.g.applyDamage(ice.e,8,0,1,'Fire slash',0,'fire'));
 assert(ice.g.applyDamage(ice.e,8,0,1,'Ice slash',0,'ice'));
 assert(ice.e.hp<health-75);assert.equal(ice.s.chill-ice.g.frame,180);
 assert.equal(ice.s.thermalReady-ice.g.frame,480);
});
test('Shield guard breaks on four heavy hits and recovery gives a frontal opening',()=>{
 const {g,e,s}=guardianFixture();
 for(let i=0;i<4;i++)assert(!g.applyDamage(e,12,410,1,'Heavy slash',0,'normal'));
 assert.equal(s.broken-g.frame,90);
 assert(g.applyDamage(e,20,0,1,'Sword',0,'normal'));
 ticks(g,92);assert.equal(s.guard,100);
 g.p.x=e.x-68;assert(startGuardianAttack(g,e,'ground'));g.p.x=e.x+435;
 ticks(g,45);const hp=e.hp;
 assert(g.applyDamage(e,20,0,1,'Sword',0,'normal'));
 assert.equal(e.hp,hp-14);assert.equal(e.face,-1);
});
test('Magnetic focus must hold 45 frames to remove the shield, then R2 throws it',()=>{
 const {g,e,s}=guardianFixture('magnetic');
 g.actionInput('unique',true);assert.equal(g.manipulation.candidate.type,'guardianShield');
 ticks(g,34);g.actionInput('unique',false);ticks(g,1);assert(s.shield);assert(!g.manipulation);
 g.actionInput('unique',true);ticks(g,45);assert.equal(s.shield,false);assert.equal(g.ruins.guardianWeapon.kind,'shield');
 const hp=e.hp;g.actionInput('unique',false);g.actionInput('unique',true);ticks(g,20);
 assert(e.hp<hp-55);assert.equal(g.ruins.guardianWeapon,null);
});
test('A swordless Guardian uses Stomp until its sword returns and rubble remains as cover',()=>{
 const {g,e,s}=guardianFixture('magnetic');
 g.actionInput('unique',true);g.cycleManipulation(1);assert.equal(g.manipulation.candidate.type,'guardianSword');
 ticks(g,45);assert(!s.sword);assert.equal(s.swordReturn-g.frame,300);
 assert(!startGuardianAttack(g,e,'slash'));
 g.p.x=e.x-88;assert(startGuardianAttack(g,e,'stomp'));g.p.x=e.x-390;ticks(g,300);assert(s.sword);
 assert(g.applyDamage(e,1000,0,-1,'Sword',0,'normal'));ticks(g,60);assert(s.dropped);
 assert(g.ruins.cover(g,e.x-70,e.y+13,140,0)!==null);
});

test('A dormant guardian wakes through distinct poses and telegraphs an attack after stepping down',()=>{
 const g=new Glade({start:'ruins-test',guardianPractice:'single',ruinsArea:0,ai:'live'});
 const e=g.ruins.guardians[0],s=e.guardian,y=e.y;
 g.p.x=e.x-317;
 ticks(g,1);assert.equal(context.gladeAPI.guardianPose(g,e),'dormant');
 g.p.x=e.x-259;ticks(g,1);
 assert.equal(s.state,'awakening');
 ticks(g,20);assert.equal(context.gladeAPI.guardianPose(g,e),'awaken');
 ticks(g,17);assert.equal(context.gladeAPI.guardianPose(g,e),'step-down');
 ticks(g,13);assert.equal(s.move.id,'thrust');assert.equal(g.p.hp,100);
 assert.equal(e.y,y);
});
test('Shield bash selects load, strike and recovery frames, and a close guardian stays behind Reina',()=>{
 const {g,e}=guardianFixture();
 g.p.x=e.x-67;
 assert(startGuardianAttack(g,e,'shield'));
 assert.equal(context.gladeAPI.guardianPose(g,e),'bash-load');
 ticks(g,14);assert.equal(context.gladeAPI.guardianPose(g,e),'bash-hit');
 ticks(g,6);assert.equal(context.gladeAPI.guardianPose(g,e),'bash-recover');
 assert(context.gladeAPI.renderEnemyBehindHero(e,{x:e.x-70,y:e.y},false));
 assert(!context.gladeAPI.renderEnemyBehindHero(e,{x:e.x-240,y:e.y},false));
});

test('Guardian body contact stops Reina on the approach side without trapping her there',()=>{
 const {g,e}=guardianFixture(),{GUARDIAN_BODY}=context.gladeAPI;
 g.p.x=e.x-230;g.input.x=1;g.input.run=true;
 ticks(g,50);
 assert.equal(g.p.x,e.x-GUARDIAN_BODY.gap);
 g.input.x=-1;ticks(g,6);assert(g.p.x<e.x-GUARDIAN_BODY.gap);
 g.p.x=e.x+230;g.p.face=-1;
 ticks(g,50);assert.equal(g.p.x,e.x+GUARDIAN_BODY.gap);
});
test('Collision catches a direct combat lunge and permits aerial and bolt crossings',()=>{
 const {g,e}=guardianFixture(),{guardianLimitReina,GUARDIAN_BODY}=context.gladeAPI;
 const from=e.x-155,to=e.x+160;
 assert.equal(guardianLimitReina(g,from,to,e.y),e.x-GUARDIAN_BODY.gap);
 assert.equal(guardianLimitReina(g,from,to,e.y+GUARDIAN_BODY.top+4),to);
 assert.equal(guardianLimitReina(g,from,to,e.y,true),to);
 assert.equal(guardianLimitReina(g,from,e.x+20,e.y,true),e.x-GUARDIAN_BODY.gap);
});
test('The guardian thrust cannot pass into Reina, and its sword still connects at contact',()=>{
 const {g,e}=guardianFixture(),{GUARDIAN_BODY}=context.gladeAPI;
 g.p.x=e.x-237;
 assert(startGuardianAttack(g,e,'thrust'));
 ticks(g,38);
 assert(e.x-g.p.x>=GUARDIAN_BODY.gap);
 assert.equal(g.p.hp,86);
});

test('Fire Spirit lobs arrive quickly and Hollow wisps weave on both sides of their aim',()=>{
 const fire=spiritFixture('fire');
 fire.spirit.x=fire.g.p.x+360;fire.spirit.y=85;
 assert(startSpiritMove(fire.g,fire.spirit,'lob'));
 const {tell}=fire.spirit.spirit.move;
 assert(tell<22);ticks(fire.g,tell);
 assert.equal(fire.g.ruins.shots[0].life,29);
 const hollow=spiritFixture('hollow');
 const {g,spirit}=hollow;
 const q={e:spirit,x:g.p.x+400,y:g.p.y+64,vx:-7.8,vy:0,age:0,life:84,dir:-1};
 g.ruins.shots.push(q);
 const heights=[];
 for(let i=0;i<36;i++){updateSpiritProjectiles(g);heights.push(q.y-g.p.y-64);}
 assert(Math.min(...heights)<-8);assert(Math.max(...heights)>8);
 assert(g.ruins.shots.includes(q));assert(q.x<g.p.x+150);
});

test('Every spirit flashes in its own wind-up before each projectile and stops flashing on the release frame',()=>{
 const {spiritShotGlow}=context.gladeAPI;
 for(const type of ['fire','ice','storm','earth','hollow']){
  const {g,spirit}=spiritFixture(type);
  assert(startSpiritMove(g,spirit,'lob'));
  const s=spirit.spirit,m=s.move,fire=m.start+m.tell;
  assert.equal(spiritShotGlow(s,fire-9),0);
  assert(spiritShotGlow(s,fire-1)>spiritShotGlow(s,fire-7));
  // The wisps come every six frames, so the next tell overlaps the previous release.
  if(type!=='hollow')assert.equal(spiritShotGlow(s,fire),0);
  assert.equal(spiritShotGlow(s,fire+(m.count-1)*s.spec.gap),0);
 }
});
test('Spirit hits leave brief visible residue and matching forms prevent it',()=>{
 for(const [type,form] of [['fire','fire'],['ice','ice'],['storm','storm'],['earth','earth'],['hollow','normal']]){
  const {g,spirit}=spiritFixture(type,'magnetic');
  assert(spiritPlayerHit(g,spirit,'Projectile',.05,-1,65));
  const effect=g.p.spiritResidue[type];
  assert(effect.end-g.frame>=30);assert.equal(effect.dir,-1);
  assert.equal(heroKey(g),'walk0');
  const matching=spiritFixture(type,form);
  spiritPlayerHit(matching.g,matching.spirit,'Projectile',.05,1,65);
  assert.equal(Boolean(matching.g.p.spiritResidue),type==='hollow');
 }
});

test('Earth Spirit stones arrive sooner, with more damage than the other spirit projectiles',()=>{
 const {g,spirit}=spiritFixture('earth');
 spirit.x=g.p.x+265;spirit.y=40;
 assert(startSpiritMove(g,spirit,'lob'));ticks(g,spirit.spirit.move.tell);
 assert.equal(g.ruins.shots[0].life,36);
 assert.equal(spirit.spirit.spec.damage,.12);
 ticks(g,44);assert.equal(g.p.hp,88);
});
test('All five spirits can fly in and slap once; matching elements do not block the physical hit',()=>{
 for(const [type,form] of [['fire','fire'],['ice','ice'],['storm','storm'],['earth','earth'],['hollow','normal']]){
  const {g,spirit}=spiritFixture(type,form);
  spirit.spirit.first=false;spirit.x=g.p.x+140;spirit.y=33;
  assert(startSpiritMove(g,spirit,'slap'));
  assert.equal(g.guardCombatSlots().active,1);
  ticks(g,SPIRIT.slap.tell-1);assert.equal(g.p.hp,100);
  ticks(g,SPIRIT.slap.dash+1);assert(g.p.hp<100);
  assert.equal(g.p.down,0);assert.equal(g.p.spiritResidue,null);
  const hp=g.p.hp;ticks(g,SPIRIT.slap.recovery+2);assert.equal(g.p.hp,hp);
  assert.equal(spirit.spirit.move,null);assert(!startSpiritMove(g,spirit,'slap'));
 }
});

test('Courtyard archers wait for a grounded plate press and fire from the statue after the warning',()=>{
 for(const index of [0,1]){
  const g=ruinsFixture(11),trap=g.ruins.jobs[index];
  ruinsPlace(g,555);ticks(g,80);assert.equal(trap.start,-Infinity);assert.equal(g.p.hp,100);
  ruinsPlace(g,trap.x,35);g.p.vy=30;ticks(g,1);assert.equal(trap.start,-Infinity);
  ruinsPlace(g,trap.x);ticks(g,1);assert.equal(trap.start,g.frame);
  ticks(g,trap.delay-1);assert.equal(g.ruins.arrows.length,0);
  ticks(g,1);const [shot]=g.ruins.arrows;
  assert.equal(shot.x,trap.from+trap.dir*56);assert.equal(shot.y,trap.pedestal+62);assert.equal(shot.dir,trap.dir);
  for(let i=0;i<15&&g.p.hp===100;i++)ticks(g,1);
  assert.equal(g.p.hp,96);assert.equal(g.p.ruinsFlinch.type,'arrow');
  assert.equal(g.p.ruinsFlinch.dir,trap.dir);assert.equal(heroKey(g),'walk0');assert.equal(g.p.down,0);
  ruinsPlace(g,trap.x);ticks(g,90);assert.equal(g.p.hp,96);
  ruinsPlace(g,555);ticks(g,1);ruinsPlace(g,trap.x);ticks(g,34);assert.equal(g.p.hp,92);
 }
});
test('Reina can crouch under both arrows after pressing a Courtyard plate',()=>{
 const g=ruinsFixture(11),trap=g.ruins.jobs[0];
 ruinsPlace(g,trap.x);g.input.y=1;ticks(g,60);
 assert(Number.isFinite(trap.start));assert.equal(g.p.hp,100);assert.equal(g.p.ruinsFlinch,null);
});

vm.runInNewContext('this.snakeAPI={startSnakeAttack,makeVenomSnake,snakeHeight,tickSnakeVenom,applySnakeVenom,cureSnakeVenom,tickReinaStatus,REINA_STATUS};',context);
const {startSnakeAttack,makeVenomSnake,snakeHeight,tickSnakeVenom,applySnakeVenom,cureSnakeVenom,tickReinaStatus,REINA_STATUS}=context.snakeAPI;
function snakeEncounter(difficulty='normal'){
 const g=new Glade({start:'ruins-test',ruinsArea:1,ai:'idle',snakeDifficulty:difficulty});
 g.d.hp=0;g.extraMoths=[];g.ruins.spirits=[];g.ruins.guardians=[];
 const e=g.ruins.snakes[0];
 Object.assign(g.p,{x:1859,y:0,face:1});
 Object.assign(e,{x:1949,y:0,floorY:0,face:-1});
 e.snake.canAttack=0;
 return [g,e];
}
test('Venom Snake rears below Reina and normal sword attacks miss its low stance',()=>{
 const [g,e]=snakeEncounter();
 assert.ok(snakeHeight(e)<40);
 assert.equal(g.applyDamage(e,10,0,1,'Sword Combo',0,'normal'),false);
 assert.equal(g.applyDamage(e,10,0,1,'Downward Slash',0,'normal'),true);
 e.snake.up=true;
 assert.equal(snakeHeight(e),119);
 assert.equal(g.applyDamage(e,10,0,1,'Sword Combo',0,'normal'),true);
 assert.equal(e.hp,e.max-20);
});
test('Venom bite gives its full tell and envenoms Reina; Fire doesn’t cure venom, a herb does',()=>{
 for(const [difficulty,tell] of [['easy',36],['normal',30],['hard',26]]){
  const [g,e]=snakeEncounter(difficulty);e.snake.up=true;
  assert.ok(startSnakeAttack(g,e,'venom'));
  for(let i=0;i<tell-1;i++)g.tick();
  assert.equal(g.p.hp,100);
  g.tick();
  assert.equal(g.p.hp,93);
  assert.equal(g.p.snakeVenom.stacks,1);
  g.activate('fire');
  assert.ok(g.p.snakeVenom);
  assert.equal(cureSnakeVenom(g,'fire'),false);
  assert.ok(cureSnakeVenom(g,'herb'));
  assert.equal(g.p.snakeVenom,undefined);
  assert.equal(g.p.snakeCure.source,'herb');
 }
});

test('Every form can be envenomed: a bite still lands and envenoms Fire form',()=>{
 const [g,e]=snakeEncounter();e.snake.up=true;
 assert.ok(startSnakeAttack(g,e,'venom'));
 for(let i=0;i<20;i++)g.tick();
 g.activate('fire');
 for(let i=0;i<10;i++)g.tick();
 assert.equal(g.p.hp,93);
 assert.ok(g.p.snakeVenom);
});

test('Venom never stacks or slows travel, drains 1% every half second, and stops at the ten percent floor',()=>{
 const [g]=snakeEncounter();
 applySnakeVenom(g,-1);applySnakeVenom(g,-1);applySnakeVenom(g,-1);
 assert.equal(g.p.snakeVenom.stacks,1);
 g.input.x=1;g.tick();
 assert.equal(g.p.speed,205);
 g.input.x=0;g.p.hp=11.5;
 const v=g.p.snakeVenom;
 g.frame=v.next;tickReinaStatus(g);assert.equal(g.p.hp,10.5);
 g.frame=v.next;tickReinaStatus(g);assert.equal(g.p.hp,10);
 g.frame=v.next;tickReinaStatus(g);assert.equal(g.p.hp,10);
});

test('Ice hits against a low snake slow it and the third freezes it for ninety frames',()=>{
 const [g,e]=snakeEncounter();
 for(let i=0;i<3;i++)assert.equal(g.applyDamage(e,10,0,1,'Ice shockwave',0,'ice'),true);
 assert.equal(e.hp,e.max-45);
 assert.equal(e.snake.coldUntil,g.frame+120);
 assert.equal(e.snake.freezeUntil,g.frame+90);
 assert.equal(e.snake.state,'frozen');
});
test('Ankle strike can be jumped and low snakes never trigger plates',()=>{
 const [g,e]=snakeEncounter();e.x=1618;g.p.y=80;
 assert.ok(startSnakeAttack(g,e,'ankle'));
 for(let i=0;i<18;i++)g.tick();
 assert.equal(g.p.hp,100);
 g.ruins.enter(g,9);
 const snake=makeVenomSnake(g,1120+552,-140);
 g.ruins.snakes=[snake];g.p.x=1120+71;g.p.y=0;g.ruins.hazards(g);
 assert.equal(g.ruins.jobs.find(t=>t.x===552).start,-Infinity);
});
test('A second snake cannot start a venom lunge while the first has attack tokens',()=>{
 const [g,e]=snakeEncounter();
 const second=makeVenomSnake(g,1550,0);
 g.ruins.snakes.push(second);e.snake.up=second.snake.up=true;second.snake.canAttack=0;
 assert.ok(startSnakeAttack(g,e,'venom'));
 assert.equal(startSnakeAttack(g,second,'venom'),false);
 assert.equal(startSnakeAttack(g,second,'snap'),true);
});

vm.runInNewContext('Object.assign(this.snakeAPI,{snakeHurtbox,snakeCanAttackReina,knockdownMotion,SNAKE_BODY_GAP,snakeBodyGap});',context);
const {snakeHurtbox,snakeCanAttackReina,knockdownMotion,SNAKE_BODY_GAP,snakeBodyGap}=context.snakeAPI;
test('The snake has no hurtbox while hidden or emerging, and swings cannot hit behind Reina',()=>{
 const [g,e]=snakeEncounter();
 for(const state of ['hidden','emerge']){
  e.snake.state=state;
  assert.equal(snakeHurtbox(e,g),null);
  assert.equal(g.applyDamage(e,20,0,1,'Shockwave',0,'normal'),false);
 }
 e.snake.up=true;e.snake.state='upright';e.x=g.p.x-83;
 assert.ok(g.playerMove('combo'));
 for(let i=0;i<24;i++)g.tick();
 assert.equal(e.hp,e.max);
 assert.ok(!g.effects.some(event=>event.kind==='number'));
});
test('Standing combo misses a low snake and hits the same enemy when upright',()=>{
 for(const upright of [false,true]){
  const [g,e]=snakeEncounter();
  e.snake.up=upright;e.snake.state=upright?'upright':'approach';
  assert.ok(g.playerMove('combo'));
  for(let i=0;i<17;i++)g.tick();
  assert.equal(e.hp<e.max,upright);
  const number=g.effects.find(event=>event.kind==='number');
  assert.equal(number?.anchor,upright?e:undefined);
  if(number)assert.equal(number.vertical,136);
 }
});
test('Repeated snake damage numbers share a moving anchor and use separate slots',()=>{
 const [g,e]=snakeEncounter();
 for(let i=0;i<4;i++)assert.ok(g.applyDamage(e,3,14,1,'Shockwave',0,'normal'));
 const numbers=g.effects.filter(event=>event.kind==='number');
 assert.equal(numbers.length,4);
 assert.ok(numbers.every(event=>event.anchor===e));
 assert.equal(new Set(numbers.map(event=>event.slot)).size,4);
 assert.equal(new Set(numbers.map(event=>event.side+','+event.rise)).size,4);
});
test('The snake stops Reina at contact and recoils out of the ankle lunge',()=>{
 const [g,e]=snakeEncounter(),initial=e.x;
 e.x+=42;
 g.input.x=1;g.input.run=true;
 for(let i=0;i<40;i++)g.tick();
 assert.equal(e.x-g.p.x,snakeBodyGap(e,g.p.x));
 assert.ok(snakeBodyGap(e,g.p.x)>=SNAKE_BODY_GAP);
 g.input.x=0;g.p.x=initial-67;
 assert.ok(startSnakeAttack(g,e,'ankle'));
 const origin=e.x;
 let closest=origin;
 for(let i=0;i<42;i++){
  g.tick();closest=Math.min(closest,e.x);
  if(Math.abs(g.p.y-e.y)<25)assert.ok(Math.abs(g.p.x-e.x)>=snakeBodyGap(e,g.p.x));
 }
 assert.ok(closest<origin);
 assert.equal(e.x,origin);
});
test('A landed Ankle Strike has an airborne fall, grounded pause and recovery, then a thirty-frame grace period',()=>{
 const [g,e]=snakeEncounter();e.x+=29;
 assert.ok(startSnakeAttack(g,e,'ankle'));
 const observed=new Set();
 for(let i=0;i<90;i++){
  g.tick();
  const r=knockdownMotion(g.p,g.frame);
  if(r)observed.add(r.air?'fall':r.rise?'rise':'ground');
 }
 assert.deepEqual([...observed].sort(),['fall','ground','rise']);
 assert.equal(g.p.hp,96);
 assert.equal(snakeCanAttackReina(g.p,g.p.down+29),false);
 assert.equal(snakeCanAttackReina(g.p,g.p.down+30),true);
});

test('Sakura Tsumuji routes both hits to individual Ruins enemies and respects their defenses',()=>{
 const cast=g=>{
  const apply=g.applyDamage.bind(g),hits=new Map();
  g.applyDamage=(target,...args)=>{
   const hit=apply(target,...args);
   if(hit&&args[3]==='Sakura Tsumuji'){
    const list=hits.get(target)??[];list.push({part:args[6],raw:args[0]});hits.set(target,list);
   }
   return hit;
  };
  g.actionInput('attack',true);for(let i=0;i<60;i++)g.advance(true);
  g.actionInput('attack',false);for(let i=0;i<95;i++)g.advance(true);
  return hits;
 };
 const {g,spirit}=spiritFixture('fire');
 g.p.x=1510;
 const second=addSecondSpirit(g,spirit);
 const spiritHP=[spirit.hp,second.hp];
 const hits=cast(g);
 for(const [index,target] of [spirit,second].entries()){
  const landed=hits.get(target);assert.deepEqual(landed.map(hit=>hit.part),[0,1]);
  const expected=landed.reduce((sum,hit)=>sum+Math.round(hit.raw*100)/100,0);
  assert(Math.abs(spiritHP[index]-target.hp-expected)<.02);
 }
 assert.equal(spirit.sakuraFlight,undefined);
 for(const front of [true,false]){
  const {g,e}=guardianFixture(),hp=e.hp;
  e.face=front?-1:1;const landed=cast(g).get(e)??[];
  assert.deepEqual(landed.map(hit=>hit.part),front?[]:[0,1]);
  assert.equal(e.hp<hp,!front);assert.equal(e.down,0);assert.equal(e.sakuraFlight,undefined);
 }
 for(const up of [false,true]){
  const [g,e]=snakeEncounter(),hp=e.hp;e.snake.up=up;
  assert.deepEqual((cast(g).get(e)??[]).map(hit=>hit.part),up?[0,1]:[]);
  assert.equal(e.hp<hp,up);
 }
 function addSecondSpirit(g,first){
  first.x=g.p.x+95;first.y=20;
  const next=makeSpirit(g,g.ruins.spirits[0].spirit.type,g.p.x+99,20);
  next.spirit.born=g.frame-SPIRIT.spawn;g.ruins.spirits.push(next);return next;
 }
});

test('Kazaya, Raishi, Jishin, Michibiki and Tsubute aim down at reared Venom Snakes from either side',()=>{
 for(const [form,id] of [['storm','shot'],['storm','power'],['magnetic','shot'],['magnetic','power'],['earth','shot']]){
  for(const dir of [-1,1]){
   const [g,e]=snakeEncounter();g.activate(form);g.p.face=dir;e.face=-dir;
   e.x=g.p.x+dir*145;e.snake.up=true;
   const hp=e.hp;assert(g.playerMove(id,1));ticks(g,95);
   assert(e.hp<hp,form+' '+id+' facing '+dir);
  }
 }
});

test('Kusabi Otoshi and Tettsui reach an exposed Statue Guardian from its body boundary',()=>{
 const {GUARDIAN_BODY}=context.gladeAPI;
 for(const id of ['slash','drop'])for(const dir of [-1,1])for(const exposed of [false,true]){
  const {g,e}=guardianFixture('magnetic'),hp=e.hp;
  g.p.x=1650;g.p.y=150;g.p.face=dir;
  e.x=g.p.x+dir*GUARDIAN_BODY.gap;e.face=exposed?dir:-dir;
  assert(g.playerMove(id,1));
  ticks(g,100);
  assert.equal(hp-e.hp,!exposed?0:20);
  assert.equal(e.down,0);assert.equal(e.magJumpReaction,undefined);
 }
});

vm.runInNewContext('this.marshAPI={W,MARSH_AREAS,marshWaterAt,marshFrozen,freezeMarshWater,colossusHidden,startColossusAttack,canDeathRoll,colossusLimitReina};',context);
const {W:MARSH_W,MARSH_AREAS,marshWaterAt,marshFrozen,freezeMarshWater,colossusHidden,startColossusAttack,canDeathRoll,colossusLimitReina}=context.marshAPI;
function marshFight({area=6,face=-1,x=400,enemy=620,hidden=false,difficulty='normal'}={}){
 const g=new Glade({start:'marsh',marshArea:area,ai:'idle',marshDifficulty:difficulty});
 const e=g.ruins.colossi[0];
 if(e){e.x=MARSH_W+enemy;e.face=face;e.croc.state=hidden?'submerged':'stalk';}
 g.p.x=MARSH_W+x;
 return [g,e];
}
function marshTicks(g,frames){for(let i=0;i<frames;i++)g.tick();}
test('Mirkmire Marsh has eight playable screens with checkpoint progression and the Venom Snake',()=>{
 const [g]=marshFight({area:0,x:1060});
 assert.equal(MARSH_AREAS.length,8);
 assert.ok(g.ruins.snakes[0].snake);
 g.tick();assert.equal(g.ruins.area,1);assert.equal(g.ruins.snakes.length,2);
 for(let next=2;next<7;next++){g.p.x=MARSH_W+1060;g.tick();assert.equal(g.ruins.area,next);}
 g.p.x=MARSH_W+1060;g.tick();assert.equal(g.ruins.done,false);
 assert.equal(g.ruins.area,7);assert.equal(g.ruins.areaInfo.boss,'frantic-frog');
 assert.equal(g.ruins.colossi.length,0);assert.equal(g.ruins.frog.state,'intro');
});
test('Grounded walk speed drops with depth and jumps clear the water surface',()=>{
 const [g]=marshFight({area:1,x:111});
 g.ruins.snakes=[];
 g.input.x=1;
 for(const [x,y,ratio] of [[111,0,1],[260,0,.75],[405,0,.55],[465,0,.35],[555,0,.35],[555,164,1]]){
  for(let i=0;i<8;i++){Object.assign(g.p,{x:MARSH_W+x,y,vy:0});g.tick();}
  assert.ok(Math.abs(g.p.speed-205*ratio)<.01);
 }
});
test('Colossus is untargetable underwater and surfaces after six seconds away from the bank',()=>{
 const [g,e]=marshFight({x:42,hidden:true});
 assert.equal(g.visibleEnemies().includes(e),false);
 assert.equal(g.applyDamage(e,25,720,1,'Sword Sweep',220,'normal'),false);
 g.options.ai='live';marshTicks(g,360);
 assert.equal(e.croc.state,'surface');assert.equal(colossusHidden(e),false);
});
test('Ambush gives 30 frames of warning and takes 18 HP on contact',()=>{
 const [g,e]=marshFight({hidden:true});
 assert.ok(startColossusAttack(g,e,'ambush'));
 marshTicks(g,29);assert.equal(g.p.hp,100);assert.equal(colossusHidden(e),true);
 g.tick();assert.equal(colossusHidden(e),false);assert.equal(g.p.hp,82);
});
test('Wet elemental multipliers, armored back, head and frozen water interact correctly',()=>{
 const [g,e]=marshFight({x:400,enemy:620});
 for(const [type,loss] of [['normal',10],['fire',7],['ice',14],['storm',15],['earth',7]]){
  const hp=e.hp;assert.ok(g.applyDamage(e,10,0,1,'Head hit',0,type));assert.equal(hp-e.hp,loss);
 }
 assert.equal(e.croc.slow,g.frame+180);
 g.p.x=MARSH_W+900;
 const hp=e.hp;assert.ok(g.applyDamage(e,10,500,-1,'Back hit',240,'normal'));assert.equal(hp-e.hp,7);
 assert.equal(e.vy,0);assert.equal(e.down,0);
 const water=marshWaterAt(g,e.x);
 freezeMarshWater(g,water);assert.ok(marshFrozen(g,water));assert.equal(e.croc.state,'frozen');
 marshTicks(g,120);assert.equal(marshFrozen(g,water),false);
});
test('Maul exposes the belly, flips at threshold, and has a 50-frame whiff',()=>{
 const [g,e]=marshFight();
 assert.ok(startColossusAttack(g,e,'maul'));
 assert.ok(g.applyDamage(e,32,750,1,'Belly hit',100,'normal'));
 assert.equal(e.hp,e.max-48);assert.equal(e.croc.state,'flipped');
 marshTicks(g,89);assert.equal(e.croc.state,'flipped');g.tick();assert.equal(e.croc.state,'stalk');
 const [miss,target]=marshFight({x:110});
 assert.ok(startColossusAttack(miss,target,'maul'));
 marshTicks(miss,38);assert.equal(target.croc.state,'recover');assert.equal(target.croc.recovery,50);
});
test('Maul pin rejects other attackers and ends after two bites when Reina mashes',()=>{
 const [g,e]=marshFight();
 assert.ok(startColossusAttack(g,e,'maul'));marshTicks(g,28);
 assert.equal(g.ruins.crocHold.mode,'pin');
 assert.equal(g.applyDamage('hero',50,0,1,'Other enemy'),false);
 for(let n=0;n<20;n++)g.actionInput('attack',true);
 marshTicks(g,40);assert.equal(g.p.hp,84);assert.equal(g.ruins.crocHold,null);assert.ok(g.p.down>g.frame);
});
test('Death Roll requires low health and five seconds, with a 40-frame escape cue',()=>{
 const [g,e]=marshFight();
 g.p.hp=49;
 assert.equal(canDeathRoll(g,e),false);marshTicks(g,300);
 g.p.hp=50;assert.equal(canDeathRoll(g,e),false);g.p.hp=49;
 g.p.down=g.frame-1;assert.equal(startColossusAttack(g,e,'roll'),false);g.p.down=0;
 assert.ok(startColossusAttack(g,e,'roll'));marshTicks(g,35);assert.equal(g.ruins.crocHold,null);
 g.tick();assert.equal(g.ruins.crocHold.mode,'roll');
 marshTicks(g,28);g.actionInput('dodge',true);
 assert.equal(g.ruins.crocHold,null);assert.equal(g.p.hp,24);assert.ok(g.p.down>g.frame);
 assert.equal(e.croc.ready.roll,1500);
});
test('Death Roll can be jumped, interrupted at the head, or tanked in Earth Form',()=>{
 const [g,e]=marshFight();
 g.frame=300;g.p.hp=49;assert.ok(startColossusAttack(g,e,'roll'));
 assert.ok(g.applyDamage(e,22,150,1,'Special',0,'normal',{id:'hyper'}));
 assert.equal(e.croc.recovery,60);assert.equal(g.ruins.crocHold,null);
 const [earth,croc]=marshFight();earth.activate('earth');earth.frame=300;earth.p.hp=49;
 assert.ok(startColossusAttack(earth,croc,'roll'));marshTicks(earth,36);
 assert.equal(earth.ruins.crocHold,null);assert.ok(earth.p.hp<49&&earth.p.hp>0);
 const [jump,target]=marshFight();jump.frame=300;jump.p.hp=49;
 assert.ok(startColossusAttack(jump,target,'roll'));
 marshTicks(jump,27);jump.actionInput('jump',true);marshTicks(jump,17);
 assert.equal(jump.p.hp,49);assert.equal(target.croc.recovery,60);
});

vm.runInNewContext('Object.assign(this.marshAPI,{marshDepthZone,marshPlatformAt,marshPlayerRules,marshDamageNumber,onReinaBleed,startReinaBleed,MosquitoSpawner});',context);
const {marshDepthZone,marshPlatformAt,marshPlayerRules,marshDamageNumber,onReinaBleed,startReinaBleed,MosquitoSpawner}=context.marshAPI;
test('Marsh depth follows the feet only after four stable frames and movement eases over eight',()=>{
 const [g]=marshFight({area:1,x:110});g.ruins.snakes=[];
 const at=(x,n)=>{for(let i=0;i<n;i++){g.p.x=MARSH_W+x;g.tick();}};
 at(555,3);
 assert.equal(g.ruins.depthLabel.value,'dry');
 assert.ok(g.ruins.motion.speed<1&&g.ruins.motion.speed>.30);
 at(555,1);assert.equal(g.ruins.depthLabel.value,'waist');
 at(555,4);assert.equal(g.ruins.motion.speed,.35);
 at(980,4);assert.equal(g.ruins.depthLabel.value,'dry');
 at(980,4);assert.equal(g.ruins.motion.speed,1);
});
test('Former deep channels permit waist-level jumps and slow all forms',()=>{
 const [g]=marshFight({area:1,x:555});g.ruins.snakes=[];
 assert.equal(marshPlayerRules(g).jump,.6);
 for(const [form,speed] of [['storm',.675],['earth',.2975]]){
  g.activate(form);assert.ok(Math.abs(marshPlayerRules(g).speed-speed)<.00001);
 }
});
test('Knee-depth takeoff reaches the boat bench, which counts as dry',()=>{
 const [g]=marshFight({area:1,x:437});g.ruins.snakes=[];g.input.x=-1;
 assert.equal(marshPlayerRules(g).jump,.85);
 g.jump();
 let platform;
 for(let i=0;i<45&&!platform;i++){g.tick();platform=marshPlatformAt(g,g.p);}
 assert.ok(platform?.kind==='bench'||platform?.kind==='boat');
 assert.equal(marshDepthZone(g,g.p),'dry');
 assert.equal(marshPlayerRules(g).speed,1);
});
test('Marsh multi-hit numbers aggregate by actor and separate distinct bursts',()=>{
 const [g,e]=marshFight();
 marshDamageNumber(g,e,10,'marshColossus');marshTicks(g,8);
 marshDamageNumber(g,e,12,'marshColossus');
 const first=g.effects.find(f=>f.marshTarget===e);
 assert.equal(first.amount,22);assert.equal(first.hits,2);
 marshTicks(g,13);marshDamageNumber(g,e,9,'marshColossus');
 const last=g.effects.findLast(f=>f.marshTarget===e);
 assert.notEqual(first.side,last.side);assert.notEqual(first.lift,last.lift);
 marshTicks(g,45);assert.ok(!g.effects.some(f=>f.marshTarget===e));
});
test('A verified Bite that opens a wound (35% for the elite Colossus) applies eight Bleed ticks and fires both Reina status events',()=>{
 const [g,e]=marshFight({x:405,enemy:610});const observed=[];g.statusRandom=()=>0;
 g.mosquitoReady=Infinity; // Isolate the eight bleed ticks from random swarm damage in the former boss room.
 onReinaBleed(g,'OnReinaBleedStart',event=>observed.push(event.isBleeding));
 onReinaBleed(g,'OnReinaBleedEnd',event=>observed.push(event.isBleeding));
 const listener=new MosquitoSpawner(g,{spawnWhileReinaBleeding:true});
 assert.ok(startColossusAttack(g,e,'bite'));marshTicks(g,20);
 assert.equal(g.p.hp,86);assert.equal(listener.active,true);
 marshTicks(g,480);
 assert.equal(g.p.hp,78);assert.equal(g.isBleeding,false);assert.equal(listener.active,false);
 assert.deepEqual(observed,[true,false]);listener.dispose();
});
test('Bleed refresh keeps an imminent tick, floors at 10 HP and Ice seals both levels',()=>{
 const [g]=marshFight();
 startReinaBleed(g,'Bite');const next=g.p.marshBleed.next;marshTicks(g,31);
 startReinaBleed(g,'Maul Bite');
 assert.equal(g.p.marshBleed.next,next);assert.equal(g.p.marshBleed.until,g.frame+480);
 g.p.hp=10.4;marshTicks(g,29);assert.equal(g.p.hp,10);
 applySnakeVenom(g,1);g.activate('ice');
 assert.equal(g.isBleeding,false);assert.ok(g.p.snakeVenom);assert.equal(g.p.bleedCure.source,'ice');
});
test('A submerged Colossus closes toward Reina when it detects blood in the same channel',()=>{
 const [safe,normal]=marshFight({x:465,enemy:635,hidden:true});
 const [hurt,tracking]=marshFight({x:465,enemy:635,hidden:true});
 safe.options.ai=hurt.options.ai='live';
 startReinaBleed(hurt,'Bite');
 marshTicks(safe,9);marshTicks(hurt,9);
 assert.equal(normal.croc.state,'submerged');
 assert.equal(tracking.croc.state,'submerged');
 assert.ok(Math.abs(tracking.x-hurt.p.x)<Math.abs(normal.x-safe.p.x));
});

vm.runInNewContext('Object.assign(this.marshAPI,{marshIceFooting,tickMarshDepthLabel,paintMarshDamageNumber,marshActorSurface,marshWaterline});',context);
const {marshIceFooting,tickMarshDepthLabel,paintMarshDamageNumber,marshActorSurface,marshWaterline}=context.marshAPI;

test('Only dry, platform and frozen takeoff can freeze water; wet ice still chills the Colossus',()=>{
 for(const [x,allowed] of [[191,false],[256,false],[361,false],[550,false],[125,true]]){
  const [g,e]=marshFight({x,enemy:620});g.activate('ice');
  const water=marshWaterAt(g,e.x);
  assert.equal(marshIceFooting(g),allowed);
  assert(g.applyDamage(e,10,0,1,'Icicle',0,'ice'));
  assert.equal(e.croc.slow,g.frame+180);
  assert.equal(Boolean(marshFrozen(g,water)),allowed);
  assert.equal(g.ruins.marshFX.some(f=>f.kind==='iceMelt'),!allowed);
 }
 for(const kind of ['wet','dry','boat','frozen']){
  const [g]=marshFight({area:1,x:kind==='wet'?400:kind==='dry'?110:kind==='boat'?300:478});g.ruins.snakes=[];g.activate('ice');
  const water=marshWaterAt(g,MARSH_W+558);
  if(kind==='boat'){
   const p=g.ruins.platforms.find(p=>p.kind==='boat');g.p.floorY=g.p.y=p.current;
  }
  if(kind==='frozen')g.ruins.frozenWater.push({channel:water.channel,until:g.frame+120});
  assert.equal(marshIceFooting(g),kind!=='wet');
  g.jump();assert(g.p.vy>0);
  g.ruins.frozenWater=[];
  assert.equal(marshIceFooting(g),kind!=='wet');
  freezeMarshWater(g,water);assert.equal(Boolean(marshFrozen(g,water)),kind!=='wet');
 }
});

test('The depth label holds while airborne and changes once a sinking lily is submerged and water is reached',()=>{
 const [g]=marshFight({x:501});g.ruins.colossi=[];
 const lily=g.ruins.platforms.find(p=>p.kind==='lily');
 g.p.y=g.p.floorY=lily.current;marshTicks(g,4);assert.equal(g.ruins.depthLabel.value,'dry');
 g.p.y+=47;g.p.vy=30;for(let i=0;i<8;i++)tickMarshDepthLabel(g);
 assert.equal(g.ruins.depthLabel.value,'dry');
 g.p.y=g.p.floorY=lily.current;g.p.vy=0;
 for(let i=0;i<130&&!lily.underwater;i++){
  g.tick();assert.equal(g.ruins.depthLabel.value,'dry');
 }
 assert(lily.underwater);marshTicks(g,60);assert.equal(g.ruins.depthLabel.value,'waist');
});

test('Marsh damage captions round the accumulated amount without changing damage or the hit count',()=>{
 const [g,e]=marshFight(),lines=[];
 marshDamageNumber(g,e,38.5,'marshColossus');marshDamageNumber(g,e,5.75,'marshColossus');
 const effect=g.effects.find(f=>f.marshTarget===e);assert.equal(effect.amount,44.25);assert.equal(effect.hits,2);
 const c={save(){},restore(){},strokeText:value=>lines.push(value),fillText:value=>lines.push(value)};
 paintMarshDamageNumber(c,g,effect,MARSH_W);assert.deepEqual(lines,['−44','−44','×2']);
});

test('Waist-deep water uses one masking plane for every form and releases the mask on the boat',()=>{
 const [g]=marshFight({area:1,x:465});
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  g.activate(form);const water=marshActorSurface(g,g.p);
  assert.equal(water.depth,'waist');assert.equal(water.y,marshWaterline(g,465));
 }
 g.p.x=MARSH_W+300;g.p.y=g.p.floorY=g.ruins.platforms.find(p=>p.kind==='boat').current;
 assert.equal(marshActorSurface(g,g.p),null);
});

test('The same Ice charge freezes a channel from the rowboat or bank and hisses in waist-deep water',()=>{
 for(const [x,kind] of [[116,'bank'],[465,'water'],[300,'boat']]){
  const [g]=marshFight({area:1,x});g.ruins.snakes=[];g.activate('ice');
  const water=marshWaterAt(g,MARSH_W+558);
  if(kind==='boat'){g.p.y=g.p.floorY=g.ruins.platforms.find(p=>p.kind==='boat').current;}
  assert(g.playerMove('charge',1));marshTicks(g,85);
  assert.equal(Boolean(marshFrozen(g,water)),kind!=='water');
 }
});

test('A descent into waist-deep water changes the label and Ice footing at the surface before the bottom',()=>{
 const [g]=marshFight({area:1,x:560});
 g.p.floorY=0;g.p.y=119;g.p.vy=-70;g.ruins.iceTakeoff=true;
 for(let i=0;i<5;i++)tickMarshDepthLabel(g);
 assert.equal(g.ruins.depthLabel.value,'dry');assert.equal(marshIceFooting(g),true);
 g.p.y=63;
 for(let i=0;i<5;i++)tickMarshDepthLabel(g);
 assert.equal(g.ruins.depthLabel.value,'waist');assert.equal(marshIceFooting(g),false);
});

test('Colossus attack and pin poses share the same waterline as the shoreward jaw',()=>{
 const [g,e]=marshFight({x:400,enemy:500,hidden:true});
 const {colossusWaterline,beginColossusHold}=vm.runInNewContext('({colossusWaterline,beginColossusHold})',context);
 const center=marshWaterline(g,500);
 assert.equal(colossusWaterline(g,e,500),center);
 assert(startColossusAttack(g,e,'ambush'));e.croc.attack.emerged=true;
 assert.equal(colossusWaterline(g,e,500),center);
 beginColossusHold(g,e,'pin');e.x=MARSH_W+470;
 assert.equal(colossusWaterline(g,e,470),marshWaterline(g,470));
});

test('Venom Snake keeps the same width when Reina closes in',()=>{
 const [g,e]=snakeEncounter(),size=vm.runInNewContext('snakeHurtbox',context);
 for(const up of [false,true]){
  e.snake.up=up;g.p.x=e.x-325;const far=size(e,g);
  g.p.x=e.x-83;const near=size(e,g);
  assert.equal(near.right-near.left,far.right-far.left);
 }
});

vm.runInNewContext('this.plantTestAPI={W,startMarshPlantMove,marshPlantHitbox};',context);
const {W:PLANT_TEST_WIDTH,startMarshPlantMove,marshPlantHitbox}=context.plantTestAPI;
function plantTestGame(area,distance){
 const g=new Glade({start:'marsh',marshArea:area,ai:'idle'});
 const plant=g.ruins.plants[0];
 plant.x=PLANT_TEST_WIDTH+770;g.ruins.snakes=[];g.ruins.platforms=[];
 g.p.x=plant.x-distance;g.p.face=1;
 return [g,plant];
}
const plantTestTicks=(g,n)=>{for(let i=0;i<n;i++)g.tick();};
test('Sedgebank Approach and Drowned Cypress spawn different combat-ready rooted plants',()=>{
 const [green,c]=plantTestGame(0,75),[purple,p]=plantTestGame(1,75);
 assert.equal(c.plant.variety,'carnivorous');
 assert.equal(p.plant.variety,'poisonous');
 assert.ok(green.encounterEnemies().includes(c));
 assert.ok(purple.encounterEnemies().includes(p));
 assert.equal(startMarshPlantMove(green,c,'spew'),false);
});
test('Vine Swipes warn first and each of the three active swipes can land once',()=>{
 const [g,e]=plantTestGame(0,129);
 assert.ok(startMarshPlantMove(g,e,'swipe'));
 plantTestTicks(g,22);assert.equal(g.p.hp,100);assert.equal(marshPlantHitbox(g,e),null);
 g.tick();assert.equal(g.p.hp,97);
 plantTestTicks(g,12);assert.equal(g.p.hp,94);
 plantTestTicks(g,12);assert.equal(g.p.hp,91);assert.equal(e.x,PLANT_TEST_WIDTH+770);
 assert.ok(!g.p.snakeVenom);
});
test('Snare pulls Reina toward the plant, then bites and releases her',()=>{
 const [g,e]=plantTestGame(0,169);
 assert.ok(startMarshPlantMove(g,e,'snare'));
 plantTestTicks(g,32);assert.ok(g.ruins.plantHold);assert.equal(g.p.hp,100);
 plantTestTicks(g,12);assert.ok(g.p.x>e.x-169&&g.p.x<e.x-65);
 plantTestTicks(g,13);assert.equal(g.ruins.plantHold,null);assert.equal(g.p.hp,86);
});
test('Poison Spew grows forward and a hit poisons Reina; Fire burns the poison away',()=>{
 const [g,e]=plantTestGame(1,224);
 assert.ok(startMarshPlantMove(g,e,'spew'));
 plantTestTicks(g,42);assert.equal(g.p.hp,100);
 plantTestTicks(g,12);assert.equal(g.p.hp,92);assert.ok(g.p.poison);assert.ok(!g.p.snakeVenom);
 g.activate('fire');g.tick();assert.equal(g.p.poison,null);
});
test('Poisonous Swipes, Toxic Snap and Toxic Snare each poison Reina on contact',()=>{
 for(const [move,reach,frames,damage] of [['swipe',129,23,3],['snap',75,17,14],['snare',160,57,18]]){
  const [g,e]=plantTestGame(1,reach);
  assert.ok(startMarshPlantMove(g,e,move));
  plantTestTicks(g,frames);assert.equal(g.p.hp,100-damage,move);assert.ok(g.p.poison,move);assert.ok(!g.p.snakeVenom,move);
 }
});
test('Poisonous Plant atlas covers the full three-swipe attack, snap, spew and missed snare',()=>{
 const {poisonPlantDrawing,POISON_PLANT_ART,MARSH_PLANT_MOVES}=vm.runInNewContext('({poisonPlantDrawing,POISON_PLANT_ART,MARSH_PLANT_MOVES})',context);
 const dir=path.join(__dirname,'../dist/assets/poisonous-plant'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
 POISON_PLANT_ART.manifest=manifest;
 try{
  for(const [name,m] of Object.entries(manifest.moves)){
   const files=m.file.includes('{form}')?['normal','fire','ice','storm','magnetic','earth'].map(form=>m.file.replace('{form}',form)):[m.file];
   for(const file of files){const png=fs.readFileSync(path.join(dir,file));assert.equal(png.readUInt32BE(16),manifest.cell[0]*m.cols);assert.equal(png.readUInt32BE(20),manifest.cell[1]*Math.ceil(m.frames/m.cols));}
  }
  for(const id of ['swipe','snap','spew','snare']){
   const [g,e]=plantTestGame(1,160);assert(startMarshPlantMove(g,e,id));
   const m=MARSH_PLANT_MOVES[id],def=manifest.moves[id],total=m.tell+m.active+(id==='swipe'?24:0)+m.recover,start=g.frame,seen=new Set();
   for(let i=0;i<total;i++){g.frame=start+i;const d=poisonPlantDrawing(g,e);assert.equal(d.name,id);seen.add(d.index);}
   assert.equal(seen.size,def.frames,id);
   for(const n of id==='swipe'?[0,12,24]:[0]){g.frame=start+m.tell+n;assert.equal(poisonPlantDrawing(g,e).index,id==='swipe'?def.hits[n/12]:def.hit??def.launch);}
  }
 }finally{POISON_PLANT_ART.manifest=null;}
});
test('Poisonous Plant snare uses all paired pull cels and releases at the physical mouth in all six forms',()=>{
 const {poisonPlantDrawing,poisonPlantPair,POISON_PLANT_ART}=vm.runInNewContext('({poisonPlantDrawing,poisonPlantPair,POISON_PLANT_ART})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/poisonous-plant/manifest.json')));
 const old={...POISON_PLANT_ART};POISON_PLANT_ART.manifest=manifest;POISON_PLANT_ART.ready=true;
 POISON_PLANT_ART.images=Object.fromEntries(['normal','fire','ice','storm','magnetic','earth'].map(form=>['snare-reina-'+form,{}]));
 try{
  for(const [i,form] of ['normal','fire','ice','storm','magnetic','earth'].entries()){
   const [g,e]=plantTestGame(1,165),side=i%2?1:-1;g.p.x=e.x+side*165;g.p.face=-side;
   if(form!=='normal')g.activate(form);
   // Activate the requested form without a transformation animation affecting the fixture.
   g.p.transform=null;assert.equal(g.currentGem(),form);
   assert(startMarshPlantMove(g,e,'snare'));plantTestTicks(g,32);assert(g.ruins.plantHold);
   const seen=new Set();
   for(let j=0;j<25;j++){
    const pair=poisonPlantPair(g);assert(pair);assert.equal(pair.form,form);
    assert.equal(pair.h.dir,side);assert.equal(pair.grip.length,2);seen.add(pair.index);
    assert((g.p.x-e.x)*side>=71.9);g.tick();
   }
   assert.equal(seen.size,12);assert.equal(g.ruins.plantHold,null);assert.equal(poisonPlantPair(g),null);
   assert.equal(poisonPlantDrawing(g,e).name,'snare-release');assert(Math.abs(Math.abs(g.p.x-e.x)-72)<12);
  }
 }finally{Object.assign(POISON_PLANT_ART,old);}
});
test('Poisonous melee attack does not retry after a missed physical contact pose',()=>{
 for(const [id,gap,age] of [['snap',75,17],['snare',160,32]]){
  const [g,e]=plantTestGame(1,gap);assert(startMarshPlantMove(g,e,id));
  plantTestTicks(g,age-1);g.p.x=e.x-300;g.tick();g.p.x=e.x-gap;
  plantTestTicks(g,12);assert.equal(g.p.hp,100);assert.equal(g.ruins.plantHold,null);
 }
});
test('A plant releases its hold if struck during the pull and attacks miss above the vine height',()=>{
 const [g,e]=plantTestGame(0,164);
 assert.ok(startMarshPlantMove(g,e,'snare'));
 plantTestTicks(g,32);assert.ok(g.ruins.plantHold);
 assert.ok(g.applyDamage(e,12,900,1,'Sword',800,'normal'));
 assert.ok(!g.ruins.plantHold);assert.equal(e.vy,0);assert.equal(e.recoil,0);
 const [air,target]=plantTestGame(0,138);
 assert.ok(startMarshPlantMove(air,target,'snare'));
 plantTestTicks(air,31);air.p.y=155;air.p.vy=30;air.tick();
 assert.ok(!air.ruins.plantHold);assert.equal(air.p.hp,100);
});


test('Crown Crossing uses a mounted Terror-dactyl and one dismounted warrior when its mount is defeated',()=>{
 const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'});
 const [mount]=g.ruins.terrorEnemies;
 assert(g.enemies().includes(mount));assert(mount.terror.mounted);
 assert(g.applyDamage(mount,200,480,1,'Finisher',125,'normal',0));
 const [,rider]=g.ruins.terrorEnemies;
 assert.equal(mount.hp,0);assert(rider.terror.arrival);assert(!rider.terror.mounted);
 assert.equal(g.applyDamage(mount,200,0,1,'Late hit',0,'normal',0),false);
 assert.equal(g.ruins.terrorEnemies.length,2);
 ticks(g,95);
 assert(mount.terror.grounded);assert.equal(rider.terror.arrival,null);assert.equal(rider.y,rider.floorY);
 assert(g.applyDamage(rider,12,180,-1,'Sword strike',0,'normal',0));
 assert(rider.stagger>g.frame);assert.equal(rider.terror.action,null);assert(rider.recoil<0);
});

test('Terror-dactyl and the Elven Warrior pick each attack for a reason',()=>{
 const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'}),[mount]=g.ruins.terrorEnemies;
 const mountPlan=vm.runInNewContext('terrorMountPlan',context),riderPlan=vm.runInNewContext('terrorRiderPlan',context);
 mount.x=g.p.x+150;
 assert.equal(mountPlan(g,mount).id,'sweep');
 g.input.guard=true;assert.equal(mountPlan(g,mount).id,'dive');assert.match(mountPlan(g,mount).why,/guard/);g.input.guard=false;
 g.p.y+=90;assert.equal(mountPlan(g,mount).id,'airArrow');g.p.y-=90;
 mount.terror.ready={sweep:g.frame+99,dive:g.frame+99};assert.equal(mountPlan(g,mount).id,'airArrow');
 g.applyDamage(mount,250,400,1,'Finisher',120,'normal',0);ticks(g,100);
 const rider=g.ruins.terrorEnemies[1];
 rider.x=g.p.x+70;rider.y=g.p.y;assert.equal(riderPlan(g,rider).id,'slash');
 g.playerMove('combo');assert(g.p.move);
 assert.equal(riderPlan(g,rider).id,'guard');g.p.move=null;
 rider.hasAxe=false;assert.notEqual(riderPlan(g,rider).id,'slash');rider.hasAxe=true;
 rider.x=g.p.x+500;assert.equal(riderPlan(g,rider).id,'approach');
 for(const plan of [mountPlan(g,mount),riderPlan(g,rider)])assert(plan.why.length>10);
});

test('Only the Terror-dactyl is weak to ice and storm, and the warrior’s steel answers magnetism',()=>{
 const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'}),[mount]=g.ruins.terrorEnemies;
 const mult=vm.runInNewContext('terrorElementMultiplier',context),cands=vm.runInNewContext('terrorMagnetCandidates',context);
 assert.equal(mult(mount,'ice'),1.5);assert.equal(mult(mount,'storm'),1.5);assert.equal(mult(mount,'fire'),1);
 assert.equal(cands(g,0).filter(c=>c.type==='heldAxe').length,1);
 vm.runInNewContext('startTerrorAction',context)(g,mount,'airArrow');ticks(g,30);
 assert.equal(cands(g,0).filter(c=>c.type==='airAxe').length,1);
 g.applyDamage(mount,250,400,1,'Finisher',120,'normal',0);ticks(g,100);
 const rider=g.ruins.terrorEnemies[1];
 for(const element of ['ice','storm','fire','earth','magnetic'])assert.equal(mult(rider,element),1);
});

test('Magnetism steals the Elven Warrior’s sword for good; she clubs with the bow and her steel flies back at her',()=>{
 const g=new Glade({gem:'magnetic',start:'treetops',treetopsArea:2,ai:'idle'}),[mount]=g.ruins.terrorEnemies;
 g.applyDamage(mount,250,400,1,'Finisher',120,'normal',0);ticks(g,100);
 const rider=g.ruins.terrorEnemies[1],plan=vm.runInNewContext('terrorRiderPlan',context),cel=vm.runInNewContext('terrorCel',context);
 rider.x=g.p.x+150;rider.y=g.p.y;rider.terror.action=null;
 g.actionInput('unique',true);assert.equal(g.manipulation.candidate.type,'heldAxe');
 g.actionInput('unique',false);ticks(g,30);
 assert.equal(rider.hasAxe,false);
 const sword=g.projectiles.find(q=>q.steel==='sword');assert(sword);assert.equal(sword.target,rider);
 ticks(g,20);assert(g.timeline.some(h=>h.move==='Magnetic Sword Return'));
 ticks(g,400);assert.equal(rider.hasAxe,false);
 rider.x=g.p.x+70;rider.terror.action=null;rider.stagger=rider.down=0;
 assert.equal(plan(g,rider).id,'bowStrike');assert.match(plan(g,rider).why,/bow/);
 g.playerMove('combo');assert.notEqual(plan(g,rider).id,'guard');g.p.move=null;
 rider.x=g.p.x+300;assert.equal(plan(g,rider).id,'arrow');
 rider.terror.action=null;assert.equal(cel(g,rider),'riderRaiseBare');
 vm.runInNewContext('startTerrorAction',context)(g,rider,'arrow');ticks(g,33);
 const arrow=g.projectiles.find(q=>q.style==='terrorArrow');assert(arrow);
 assert(g.magneticCandidates().some(c=>c.object===arrow));
});

test('Terror-dactyl’s wing sweep knocks a grounded Reina down and passes under her jump',()=>{
 for(const jump of [false,true]){
  const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'});
  const [mount]=g.ruins.terrorEnemies,launch=vm.runInNewContext('startTerrorAction',context);
  mount.x=g.p.x+158;mount.y=g.p.y+75;launch(g,mount,'sweep');
  ticks(g,27);
  if(jump){g.p.y+=85;g.p.vy=110;}
  ticks(g,10);
  if(jump)assert.equal(g.p.hp,100);
  else{assert(g.p.hp<100);assert(g.p.down>g.frame);assert(g.p.hurtAt>0);}
 }
});

test('Terror-dactyl and the dismounted archer shoot only on release and airborne arrows point down',()=>{
 const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'}),[mount]=g.ruins.terrorEnemies;
 const launch=vm.runInNewContext('startTerrorAction',context),cel=vm.runInNewContext('terrorCel',context);
 mount.x=g.p.x+260;mount.y=g.p.y+98;launch(g,mount,'airArrow');
 ticks(g,28);assert.equal(cel(g,mount),'mountedAim');assert.equal(g.projectiles.length,0);
 ticks(g,1);assert.equal(cel(g,mount),'mountedRelease');assert.equal(g.projectiles.length,1);assert(g.projectiles[0].vy<0);
 g.applyDamage(mount,250,400,1,'Finisher',120,'fire',0);
 ticks(g,100);
 const rider=g.ruins.terrorEnemies[1];g.projectiles.length=0;
 launch(g,rider,'airShot');ticks(g,31);
 assert.equal(cel(g,rider),'riderAirDraw');assert.equal(g.projectiles.length,0);assert(rider.y>rider.floorY);
 ticks(g,1);
 assert.equal(cel(g,rider),'riderAirRelease');assert.equal(g.projectiles.length,1);assert(g.projectiles[0].vy<0);
});

test('Terror-dactyl torso hits use the three form-specific clutch cels, while blocked hits keep guard',()=>{
 const previous={...art};
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  art[form]={...art[form]};
  for(const zone of ['Torso','Leg'])for(const frame of [0,1,2]){
   const key='hurt'+zone+frame;
   art[form][key]={...ASSETS[form][key],image:{width:512,height:512}};
  }
 }
 const strike=vm.runInNewContext('terrorHeroDamage',context);
 try{
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
   const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle',gem:form});
   ticks(g,1);
   const source={style:'terrorArrow',projectileType:'physical'};
   assert(strike(g,8,180,-1,'Elven Arrow',0,source,'torso'));
   const first=heroPlacement(g,0);
   assert.equal(first.pose,'hurtTorso0');
   for(const [step,frame] of [[4,1],[5,2]]){
    ticks(g,step);
    const placement=heroPlacement(g,0);
    assert.equal(placement.pose,'hurtTorso'+frame);
    assert.equal(placement.key.scale,first.key.scale);
    assert.equal(placement.placedY,FLOOR-g.p.y);
   }
   const blocked=new Glade({start:'treetops',treetopsArea:2,ai:'idle',gem:form});
   ticks(blocked,1);
   blocked.input.guard=true;blocked.p.face=1;
   strike(blocked,8,180,-1,'Elven Arrow',0,source,'torso');
   assert.equal(blocked.p.terrorHurt,null);
  }
 }finally{Object.assign(art,previous);}
});

test('The wing sweep uses leg clutch frames around the existing fall and grounded recovery',()=>{
 const previous={...art};
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  art[form]={...art[form]};
  for(const zone of ['Torso','Leg'])for(const frame of [0,1,2]){
   const key='hurt'+zone+frame;
   art[form][key]={...ASSETS[form][key],image:{width:512,height:512}};
  }
 }
 try{
  const g=new Glade({start:'treetops',treetopsArea:2,ai:'idle'});
  const [mount]=g.ruins.terrorEnemies;
  g.p.x=1380;
  g.p.y=g.p.floorY=g.ruins.ledgeTop(g.ruins.areaInfo.stone[0],260);
  mount.x=g.p.x+158;mount.y=g.p.y+75;
  vm.runInNewContext('startTerrorAction',context)(g,mount,'sweep');
  for(let f=0;f<60&&!g.p.terrorHurt;f++)ticks(g,1);
  assert.equal(g.p.terrorHurt?.type,'leg');
  assert.equal(heroPlacement(g,0).pose,'hurtLeg0');
  ticks(g,4);
  assert.equal(heroPlacement(g,0).pose,'hurtLeg1');
  ticks(g,8);
  assert(g.p.down>g.frame);
  assert.equal(vm.runInNewContext('terrorHurtPose',context)(g,'normal',vm.runInNewContext('knockdownMotion',context)(g.p,g.frame)),null);
  while(g.frame<g.p.down-8)ticks(g,1);
  assert.equal(heroPlacement(g,0).pose,'hurtLeg2');
 }finally{Object.assign(art,previous);}
});

test('Mountain Ram telegraphs a charge, knocks Reina down and can send her off a ledge',()=>{
 const {makeMountainRam,ruinsWorld}=vm.runInNewContext('({makeMountainRam,ruinsWorld})',context);
 for(const cliff of [false,true]){
  const g=new Glade({start:cliff?'treetops':'arena',treetopsArea:6,practiceEnemy:'mountainRam',ai:'live'});
  if(cliff){
   g.ruins.terrorEnemies=[];
   const bank=g.ruins.areaInfo.stone[0],x=bank.right-45;
   g.d=makeMountainRam(g,ruinsWorld(x-72));g.p.x=ruinsWorld(x);
   g.d.ram.afterLauncher=true;
   g.p.y=g.p.floorY=g.ruins.ledgeTop(bank,x);
   g.d.y=g.d.floorY=g.ruins.ledgeTop(bank,x-72);
  }else g.p.x=g.d.x-235;
  g.d.ram.ready=0;
  ticks(g,2);
  assert.equal(g.d.ram.move?.id,'charge');
  ticks(g,17);assert.equal(g.p.hp,100);
  ticks(g,26);
  assert.equal(g.last?.move,'Ram charge');assert.equal(g.last.damage,14);assert(g.p.down>g.frame);
  if(cliff){
   for(let i=0;i<80&&!g.ruins.respawn;i++)g.tick();
   assert.equal(g.ruins.respawn?.kind,'pit');
  }
 }
});

test('Mountain Ram stomp releases two waves and distinguishes ground, air and evasive jumps',()=>{
 for(const variant of ['direct','air','jump','wave']){
  const g=new Glade({start:'arena',practiceEnemy:'mountainRam',ai:'live'});
  g.p.x=g.d.x-204;
  g.d.ram.last='charge';g.d.ram.ready=0;
  g.tick();assert.equal(g.d.ram.move?.id,'stomp');
  const m=g.d.ram.move;
  const {stomp}=vm.runInNewContext('MOUNTAIN_RAM',context);
  while(g.frame-m.start<stomp.tell+stomp.flight-1)g.tick();
  if(variant==='air'||variant==='jump'){g.p.y=variant==='air'?55:135;g.p.vy=0;}
  if(variant==='wave')g.p.x-=135;
  g.tick();
  assert.equal(g.frame-m.start,46);
  assert.deepEqual(Array.from(g.d.ram.waves,w=>w.dir),[-1,1]);
  if(variant==='air'){
   assert(g.p.vy<=-470);
   for(let i=0;i<7&&!g.p.ramFall.landed;i++)g.tick();
   assert(g.p.ramFall.landed);assert.equal(g.p.y,g.p.floorY??0);
  }
  if(variant==='wave')ticks(g,18);
  const expected={direct:['Stomp crush',18],air:['Stomp air clip',7],wave:['Stomp shockwave',7]}[variant];
  if(expected){
   assert.deepEqual([g.last?.move,g.last?.damage],expected);
   assert(g.last.knocked&&g.p.down>g.frame);
  }
  else assert.equal(g.p.hp,100);
 }
});

test('Mountain Ram launches Reina up and back, follows with a charge, and uses standard affinities',()=>{
 const g=new Glade({start:'arena',practiceEnemy:'mountainRam',ai:'live'});
 g.p.x=g.d.x-100;g.d.ram.ready=0;
 g.tick();assert.equal(g.d.ram.move?.id,'launcher');
 ticks(g,14);
 assert.equal(g.last?.move,'Horn launcher');assert(g.p.vy>0&&g.p.recoil<0);
 for(let i=0;i<48&&g.d.ram.move?.id!=='charge';i++)g.tick();
 assert.equal(g.d.ram.move?.id,'charge');
 const {enemyElementMultiplier}=vm.runInNewContext('({enemyElementMultiplier})',context);
 assert.equal(enemyElementMultiplier(g.d,'fire'),1.5);
 assert.equal(enemyElementMultiplier(g.d,'earth'),1);
 assert.equal(enemyElementMultiplier(g.d,'ice'),1);
});


test('Mountain Ram downed poses settle flat in both directions without launching a grounded Reina',()=>{
 const original={...art};
 try{
  const image={width:720,height:111};
  const pose=(form,key)=>({...ASSETS[form][key],image});
  Object.assign(art,{
   normal:{ramSupine:pose('normal','ramSupine'),knockAir:pose('normal','knockAir')},
   earth:{ramSupine:pose('earth','ramSupine'),earthJump:pose('earth','earthJump')},
   ice:{nadareKip0:pose('ice','nadareKip0'),nadare0:pose('ice','nadare0')}
  });
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
   for(const dir of [-1,1]){
    const g=new Glade({start:'arena',practiceEnemy:'mountainRam',ai:'idle',gem:form});
    assert(g.applyDamage('hero',7,215,dir,'Stomp shockwave',0,'normal',0,g.d));
    assert(g.p.vy<0&&g.p.down>g.frame);
    ticks(g,3);
    assert.equal(g.p.y,0);
    const placement=heroPlacement(g,0);
    assert.equal(placement.pose,form==='ice'?'nadareKip0':'ramSupine');
    assert.equal(placement.mirror,dir>0);
    assert.equal(placement.tilt,0);
    assert.equal(placement.compression,1);
   }
  }
  const guarded=new Glade({start:'arena',practiceEnemy:'mountainRam',ai:'idle'});
  guarded.input.guard=true;guarded.p.face=-1;
  guarded.applyDamage('hero',7,215,1,'Stomp shockwave',0,'normal',0,guarded.d);
  assert(guarded.p.down>guarded.frame);assert(guarded.p.ramFall);assert.equal(guarded.p.guardEnergy,100);
 }finally{
  for(const key of ['normal','earth','ice'])if(key in original)art[key]=original[key];else delete art[key];
 }
});

test('Duskrise uses the shared Mountain Ram AI and sends Reina into the real pit',()=>{
 const {DuskriseCliffs,makeDuskriseRamEncounter,W}=vm.runInNewContext('({DuskriseCliffs,makeDuskriseRamEncounter,W})',context);
 const cliffs=new DuskriseCliffs(makeDuskriseRamEncounter);
 assert(cliffs.ram?.actor.hp>0);
 const hero=cliffs.hero,encounter=cliffs.ram;
 hero.x=370;
 encounter.actor.x=W+160;
 encounter.actor.ram.ready=0;
 for(let i=0;i<100&&cliffs.hero===hero;i++)cliffs.tick(1/60,{});
 assert.equal(encounter.engine.last?.move,'Ram charge');
 assert(hero.ramDir===1&&hero.y>cliffs.room.bottom+240);
 assert.notEqual(cliffs.hero,hero);
});

test('Duskrise ram uses the quicker stomp and grounded supine reaction, and takes sword damage',()=>{
 const {DuskriseCliffs,makeDuskriseRamEncounter}=vm.runInNewContext('({DuskriseCliffs,makeDuskriseRamEncounter})',context);
 const cliffs=new DuskriseCliffs(makeDuskriseRamEncounter),p=cliffs.hero,ram=cliffs.ram;
 p.x=171;ram.actor.ram.ready=0;
 cliffs.tick(1/60,{});
 assert.equal(ram.actor.ram.move.id,'stomp');
 ticksCliff(cliffs,46);
 assert.equal(ram.engine.last?.move,'Stomp crush');
 assert(p.ramDown>0&&p.ground);
 ticksCliff(cliffs,3);
 assert(p.ramAge>=3&&p.ground);
 cliffs.enter(0);
 const target=cliffs.ram.actor;
 cliffs.hero.x=210;cliffs.hero.face=1;
 cliffs.tick(1/60,{attack:true});
 ticksCliff(cliffs,10);
 assert.equal(target.hp,target.max-18);
 function ticksCliff(game,frames){
  for(let i=0;i<frames;i++)game.tick(1/60,{});
 }
});

test('Kestrel wing strikes have a readable tell, distinct hits, and a recovery',()=>{
 const {kestrelStart}=vm.runInNewContext('({kestrelStart})',context);
 const g=new Glade({start:'arena',practiceEnemy:'kestrel',ai:'idle'}),bird=g.d;
 Object.assign(g.p,{x:bird.x-110,y:0,face:1});bird.y=20;bird.face=-1;
 kestrelStart(g,bird,'wings');ticks(g,55);
 const ev=bird.kestrel.events, tell=ev.find(e=>e.name==='wing-tell'),first=ev.find(e=>e.name==='wing-left');
 assert(first.frame-tell.frame>=14);
 assert(ev.some(e=>e.name==='recover'));assert(ev.some(e=>e.name==='hit'&&e.move==='Kestrel · Wing 1'));
});

test('Kestrel burns off Fire and Earth holds it in a hover; Storm deals half damage',()=>{
 const g=new Glade({start:'arena',practiceEnemy:'kestrel',ai:'idle'}),bird=g.d;
 g.applyDamage(bird,10,0,1,'Test Storm',0,'storm');
 assert.equal(bird.hp,bird.max-5);
 g.applyDamage(bird,10,0,1,'Test Fire',0,'fire');
 assert.equal(bird.hp,bird.max-20);
 const x=bird.x;
 ticks(g,20);assert.equal(bird.kestrel.phase,'burning');assert.notEqual(bird.x,x);
 g.applyDamage(bird,10,0,1,'Test Earth',0,'earth',0,{earthMove:true});
 assert.equal(bird.hp,bird.max-35);
 const weightedX=bird.x;
 ticks(g,70);assert.equal(bird.x,weightedX);assert.equal(bird.kestrel.phase,'weighted');assert(bird.y>=8&&bird.y<18);
 ticks(g,75);assert.equal(bird.kestrel.phase,'cruise');
});

test('Treetops flyby warns for at least 12 frames, remains hidden, and forbids consecutive signatures',()=>{
 const {kestrelStart,makeTreetopsKestrel}=vm.runInNewContext('({kestrelStart,makeTreetopsKestrel})',context);
 const g=new Glade({start:'arena',practiceEnemy:'kestrel',ai:'idle'}),bird=g.d=makeTreetopsKestrel(g,1800);
 g.p.x=1600;const m=kestrelStart(g,bird,'flyby');m.maxLoops=1;
 for(let i=0;i<200&&bird.kestrel.phase!=='warning';i++)g.tick();
 assert.equal(bird.kestrel.phase,'warning');assert(!g.visibleEnemies().includes(bird));
 assert.equal(g.applyDamage(bird,8,0,1,'Hidden',0,'fire'),false);
 const at=g.frame;while(bird.kestrel.phase==='warning'&&g.frame<at+30)g.tick();
 assert.equal(bird.kestrel.phase,'cross');assert(g.frame-at>=12);
 ticks(g,100);assert.equal(bird.kestrel.last,'flyby');assert.equal(kestrelStart(g,bird,'flyby'),null);
});
test('Pester has a six-second cooldown, mash release, and a hard 180-frame latch cap',()=>{
 const {kestrelStart}=vm.runInNewContext('({kestrelStart})',context);
 const make=()=>{const g=new Glade({start:'arena',practiceEnemy:'kestrel',ai:'idle'}),bird=g.d;g.p.x=1600;bird.x=1680;bird.y=100;kestrelStart(g,bird,'pester');for(let i=0;i<100&&bird.kestrel.phase!=='latched';i++)g.tick();assert.equal(bird.kestrel.phase,'latched');return{g,bird};};
 let {g,bird}=make();for(let i=0;i<7;i++){g.actionInput('attack',true);g.actionInput('attack',false);}
 assert.equal(bird.kestrel.phase,'release');ticks(g,60);assert.equal(kestrelStart(g,bird,'pester'),null);
 ({g,bird}=make());const start=g.frame;ticks(g,180);
 assert.equal(bird.kestrel.phase,'release');assert.equal(g.frame-start,180);
 assert(bird.kestrel.events.find(e=>e.name==='pester-release').held<=180);
});
test('Paired Treetops birds serialize flybys and observe the 30-frame handoff',()=>{
 const {kestrelStart,finishKestrel}=vm.runInNewContext('({kestrelStart,finishKestrel})',context);
 const g=new Glade({start:'treetops',treetopsArea:5,ai:'idle'}),[a,b]=g.enemies().filter(e=>e.kestrel);
 assert(a&&b&&a!==b);const m=kestrelStart(g,a,'flyby');assert(m);assert.equal(kestrelStart(g,b,'flyby'),null);
 finishKestrel(g,a,m);assert.equal(kestrelStart(g,b,'flyby'),null);g.frame+=30;assert(kestrelStart(g,b,'flyby'));
});

test('Windcut Traverse starts the shared Kestrel encounter',()=>{
 const {DuskriseCliffs,makeDuskriseRamEncounter}=vm.runInNewContext('({DuskriseCliffs,makeDuskriseRamEncounter})',context);
 const game=new DuskriseCliffs(makeDuskriseRamEncounter,1);
 assert.equal(game.room.name,'Windcut Traverse');
 assert(game.kestrel.actor.hp>0);
 for(let i=0;i<130;i++)game.tick(1/60,{});
 assert(game.kestrel.actor.kestrel.ready>=0);
});

test('Duskrise dive holds while Reina is down and uses a full overhead warning before diving',()=>{
 const {kestrelStart,updateKestrel}=vm.runInNewContext('({kestrelStart,updateKestrel})',context);
 const g=new Glade({start:'arena',practiceEnemy:'kestrel',ai:'idle'}),bird=g.d;
 const m=kestrelStart(g,bird,'plunge');m.phase=bird.kestrel.phase='circle';m.at=g.frame;m.choice='quick';m.wait=0;m.shadowX=g.p.x;
 g.p.down=g.frame+40;for(let i=0;i<30;i++){g.frame++;updateKestrel(g,bird);}
 assert.equal(bird.kestrel.phase,'circle');g.p.down=0;g.frame++;updateKestrel(g,bird);
 assert.equal(bird.kestrel.phase,'glint');const at=g.frame;
 for(let i=0;i<13;i++){g.frame++;updateKestrel(g,bird);}
 assert.equal(bird.kestrel.phase,'glint');g.frame++;updateKestrel(g,bird);
 assert.equal(bird.kestrel.phase,'dive');assert.equal(g.frame-at,14);
});
const {startCalderaMove,CALDERA_BRUTE,startOremanMove,oremanArmored,DuskriseCliffs:EnemyCliffs,
 makeDuskriseRamEncounter:makeCliffEnemy,W:STAGE_WIDTH}=vm.runInNewContext(
 '({startCalderaMove,CALDERA_BRUTE,startOremanMove,oremanArmored,DuskriseCliffs,makeDuskriseRamEncounter,W})',context);

function enemyPractice(enemy,gem='normal'){
 return new Glade({start:'arena',practiceEnemy:enemy,gem,gemTime:'unlimited',ai:'idle'});
}
test('Caldera Brute spawns on the volcano ridge and its lava is harmless in Fire Form',()=>{
 const volcano=new Glade({start:'volcano',volcanoArea:0,gem:'normal',ai:'idle'});
 assert(volcano.d.caldera);
 assert.equal(volcano.d.floorY,volcano.ruins.ledgeTop(volcano.ruins.areaInfo.stone[0],volcano.d.x-STAGE_WIDTH));
 const mock=(form,move)=>{
  const g=enemyPractice('caldera',form);
  g.p.x=g.d.x-405;
  startCalderaMove(g,g.d,move);
  ticks(g,move==='beam'?65:120);
  return g;
 };
 for(const move of ['pools','beam']){
  const normal=mock('normal',move),fire=mock('fire',move);
  assert(normal.p.hp<normal.p.max,move);
  assert.equal(fire.p.hp,fire.p.max,move);
  assert.equal(Boolean(fire.p.burning),false);
  if(move==='pools'){
   assert.equal(normal.d.caldera.pools.length,3);
   ticks(normal,CALDERA_BRUTE.poolLife);
   assert.equal(normal.d.caldera.pools.length,0);
  }
 }
 const high=enemyPractice('caldera');
 high.p.x=high.d.x-330;high.p.y=185;high.p.floorY=185;
 startCalderaMove(high,high.d,'beam');
 high.updatePlayer=()=>{};
 ticks(high,80);
 assert.equal(high.p.hp,high.p.max);
});

test('Caldera Brute leaps into a roll, reverses once, and uses physical arm attacks',()=>{
 const g=enemyPractice('caldera','fire');
 g.p.x=g.d.x-247;
 const m=startCalderaMove(g,g.d,'roll');
 ticks(g,39);assert(g.d.y>0);
 for(let i=0;i<240&&!m.reversed;i++)g.tick();
 assert(m.reversed);assert.equal(m.dir,1);
 for(let i=0;i<155&&g.d.caldera.move;i++)g.tick();
 assert(!g.d.caldera.move);
 for(const id of ['bound','slap']){
  const fight=enemyPractice('caldera','fire');
  fight.p.x=fight.d.x-105;
  startCalderaMove(fight,fight.d,id);
  ticks(fight,61);
  assert(fight.p.hp<fight.p.max,id);
 }
});

test('Oreman armor shrugs off knockback, Storm opens it, and Magnetic returns ore',()=>{
 const g=enemyPractice('oreman','magnetic'),e=g.d;
 g.p.x=e.x-255;
 const hp=e.hp;
 g.applyDamage(e,12,620,1,'Test sword',230,'normal');
 assert(e.hp<hp);assert.equal(e.recoil,0);assert.equal(e.vy,0);
 g.applyDamage(e,30,0,1,'Tenrai',0,'storm');
 assert(!oremanArmored(g,e));
 tap(g,'unique');assert.equal(g.manipulation?.candidate.type,'oremanOre');
 ticks(g,78);
 assert.equal(e.oreman.ore,false);
 assert(g.timeline.some(event=>event.move==='Oreman Ore Return'));
 assert(!g.magneticCandidates().some(c=>c.type==='oremanOre'));
});

test('Oreman is the Summit encounter and ground bash produces a wave in both directions',()=>{
 const game=new EnemyCliffs(makeCliffEnemy,6),encounter=game.oreman;
 assert(encounter?.actor.oreman);
 assert.equal(encounter.actor.floorY,0);
 startOremanMove(encounter.engine,encounter.actor,'bash');
 for(let i=0;i<35;i++)game.tick(1/60,{});
 assert.equal(encounter.actor.oreman.shots.length,2);
 assert.equal(encounter.actor.oreman.shots[0].dir,-1);
 assert.equal(encounter.actor.oreman.shots[1].dir,1);
});

test('Caldera Brute takes half damage from fire and 50 percent extra from ice',()=>{
 for(const [element,damage] of [['normal',10],['fire',5],['ice',15]]){
  const g=enemyPractice('caldera'),e=g.d;
  g.applyDamage(e,10,0,1,'Affinity check',0,element);
  assert.equal(e.max-e.hp,damage,element);
 }
});

const {
 ASSASSIN_DURATION,ASSASSIN_IDLE_DELAY,ASSASSIN_MOVES,ASSASSIN_COLOR,assassinMode,startAssassinAttack,updateFactoryAssassin
}=vm.runInNewContext('({ASSASSIN_DURATION,ASSASSIN_IDLE_DELAY,ASSASSIN_MOVES,ASSASSIN_COLOR,assassinMode,startAssassinAttack,updateFactoryAssassin})',context);

function factoryFixture(form='normal'){
 return new Glade({start:'factory',factoryArea:7,ai:'idle',gem:form,gemTime:'unlimited'});
}
test('Reactor Bay boss spawns on the deck with a valid shadow and jump origin',()=>{
 const g=factoryFixture();
 assert.equal(g.d.floorY,0);
 assert.equal(g.d.y,g.d.floorY);
 ticks(g,110);
 assert.equal(g.d.floorY,0);
});
test('A-Type-900 starts white and adapts to a hit for exactly 15 seconds without refreshing',()=>{
 for(const [attack,mode,opposite] of [['normal','physical','ice'],['ice','elemental','normal']]){
  const g=factoryFixture(),e=g.d,hit=(element)=>g.applyDamage(e,10,0,1,'Adaptation probe',0,element);
  assert.equal(assassinMode(g,e),'neutral');
  assert.equal(ASSASSIN_COLOR.neutral,'#f4fbff');
  assert.equal(hit(attack),true);
  assert.equal(e.max-e.hp,10);
  assert.equal(assassinMode(g,e),mode);
  const until=e.assassin.until;
  assert.equal(until-g.frame,ASSASSIN_DURATION);
  assert.equal(hit(attack),false);
  assert.equal(e.max-e.hp,10);
  assert.equal(hit(opposite),true);
  assert.equal(e.max-e.hp,25);
  assert.equal(e.assassin.until,until);
  g.frame=until-1;assert.equal(hit(attack),false);
  g.frame=until;updateFactoryAssassin(g,e);
  assert.equal(assassinMode(g,e),'neutral');
  assert.equal(e.assassin.idleAt,g.frame+ASSASSIN_IDLE_DELAY);
  assert.equal(hit(opposite),true);
  assert.notEqual(assassinMode(g,e),mode);
 }
});
test('A-Type-900 auto-selects an immunity after a white interval and red blocks freeze',()=>{
 const g=factoryFixture(),e=g.d;
 g.frame=ASSASSIN_IDLE_DELAY-1;updateFactoryAssassin(g,e);
 assert.equal(assassinMode(g,e),'neutral');
 g.frame++;updateFactoryAssassin(g,e);
 assert(['physical','elemental'].includes(assassinMode(g,e)));
 g.frame=e.assassin.until;updateFactoryAssassin(g,e);
 assert.equal(assassinMode(g,e),'neutral');
 g.applyDamage(e,12,0,1,'Ice test',0,'ice');
 g.applyIceFreeze(e,180,{});
 assert.equal(assassinMode(g,e),'elemental');
 assert(!(e.frozenUntil>g.frame));
 assert.equal(ASSASSIN_COLOR.elemental,'#ff342c');
 assert.equal(ASSASSIN_COLOR.physical,'#ffe042');
});

test('A-Type-900 yellow accelerates and strengthens the physical moves; red unlocks elemental moves',()=>{
 function swing(yellow){
  const g=factoryFixture(),e=g.d;
  g.p.x=e.x-98;
  if(yellow)g.applyDamage(e,1,0,1,'Physical test',0,'normal');
  const move=startAssassinAttack(g,e,'thrust');
  ticks(g,move.tell+5);
  assert(g.p.hp<g.p.max);
  return [move.tell,g.p.max-g.p.hp];
 }
 const neutral=swing(false),yellow=swing(true);
 assert(yellow[0]<neutral[0]);assert(yellow[1]>neutral[1]);
 const g=factoryFixture(),e=g.d;
 for(const id of ['fireball','icebeam','taser','magnet','punch'])assert.equal(startAssassinAttack(g,e,id),undefined);
 g.applyDamage(e,1,0,1,'Ice test',0,'ice');
 for(const id of ['fireball','icebeam','taser','magnet','punch']){
  assert(startAssassinAttack(g,e,id));e.assassin.move=null;
 }
});
test('Factory Assassin lands its gun, elemental attacks and tracking punch',()=>{
 for(const [id,gap] of Object.entries({dash:215,spin:100,spray:340,shotgun:156,fireball:285,icebeam:340,taser:280,magnet:320,punch:380})){
  const g=factoryFixture(),e=g.d;g.p.x=e.x-gap;
  if(ASSASSIN_MOVES[id].element)g.applyDamage(e,1,0,1,'Ice test',0,'ice');
  const m=startAssassinAttack(g,e,id);
  if(id==='punch'){
   ticks(g,m.tell+20);g.p.x+=120;
   ticks(g,28);
   assert(m.impact!==undefined);
   assert(Math.abs(e.x-g.p.x)<182,id);
  }else ticks(g,m.tell+95);
  assert(g.p.hp<g.p.max,id);
  if(id==='taser'||id==='spin'){
   assert(g.timeline.filter(event=>event.move?.includes(ASSASSIN_MOVES[id].label)).length>=2);
  }
  if(id==='magnet')assert(g.p.stagger>m.at+m.tell+45);
 }
});

test('Factory stations switch between physical and elemental attacks during the encounter',()=>{
 const g=factoryFixture(),e=g.d,W=1120;
 g.p.x=W+320;g.input.y=-1;g.tick();
 assert.equal(g.currentGem(),'ice');
 g.input.y=0;g.tick();
 g.p.x=W+190;g.input.y=-1;g.tick();
 assert.equal(g.currentGem(),'normal');
 assert.equal(g.d,e);
});

test('Factory Clockworks and Opti-eye hold the Sorting Bay entrance until all are defeated',()=>{
 const g=new Glade({start:'factory',ai:'idle'});
 const guard=g.d,[heavy]=g.extraGuards,[eye]=g.ruins.optiEyes;
 assert(guard.guardAI&&!guard.guardAI.heavy);
 assert(heavy.guardAI.heavy);
 assert.deepEqual(Array.from(g.encounterEnemies()),[guard,heavy,eye]);
 g.p.x=1120+1060;
 g.tick();
 assert.equal(g.ruins.area,0);
 guard.hp=0;g.tick();
 assert.equal(g.ruins.area,0);
 heavy.hp=0;g.tick();
 assert.equal(g.ruins.area,0);
 eye.hp=0;g.tick();
 assert.equal(g.ruins.area,1);
 assert.equal(g.ruins.areaInfo.name,'Sorting Bay');
 assert.equal(g.extraGuards.length,0);
});

test('Canopy Approach adds a Kestrel without replacing Crown Crossing, and Volcano spawns a Fire Spirit',()=>{
 const canopy=new Glade({start:'treetops',ai:'idle'});
 assert(canopy.encounterEnemies().some(e=>e.kestrel));
 const bird=canopy.d;
 assert(bird.y>canopy.ruins.kestrelPlatformFloor(bird.x,bird.y));
 canopy.ruins.enter(canopy,2);
 assert(!canopy.encounterEnemies().some(e=>e.kestrel));
 assert(canopy.ruins.terrorEnemies.some(e=>e.terror.mounted));
 const volcano=new Glade({start:'volcano',volcanoArea:3,ai:'idle'});
 assert.equal(volcano.ruins.areaInfo.name,'Obsidian Hollow');
 assert(volcano.encounterEnemies().some(e=>e.spirit?.type==='fire'));
});

const {
 OPTI_EYE,OPTI_ATTACKS,startOptiEyeMove,optiEyePose,optiEyePlan,applyOptiAmnesia,optiAmnesiaLocked
}=vm.runInNewContext('({OPTI_EYE,OPTI_ATTACKS,startOptiEyeMove,optiEyePose,optiEyePlan,applyOptiAmnesia,optiAmnesiaLocked})',context);

function optiFixture(){
 const g=new Glade({start:'factory',ai:'idle',gem:'normal'});
 g.d.hp=0;g.extraGuards[0].hp=0;
 const [e]=g.ruins.optiEyes;
 return {g,e};
}
test('Opti-eye telegraphs laser, accepts bonus damage only open, and hits after startup',()=>{
 const {g,e}=optiFixture();
 g.p.x=e.x-265;
 const strike=(element)=>g.applyDamage(e,8,0,1,'Damage check',0,element);
 assert.equal(optiEyePose(g,e),'idle');
 strike('storm');assert.equal(e.hp,e.max-8);
 startOptiEyeMove(g,e,'laser');
 ticks(g,OPTI_ATTACKS.laser.tell-1);
 assert.equal(optiEyePose(g,e),'open');
 assert.equal(g.p.hp,g.p.max);
 strike('normal');assert.equal(e.hp,e.max-18);
 strike('magnetic');assert.equal(e.hp,e.max-33);
 ticks(g,8);assert(g.p.hp<g.p.max);
});
test('Opti-eye blocks only from the front and requires enough rear damage to cancel repair',()=>{
 const {g,e}=optiFixture();
 g.p.x=e.x-340;e.hp=32;
 assert.equal(optiEyePlan(g,e),'repair');
 const m=startOptiEyeMove(g,e,'repair');
 const hit=(dir,amount)=>g.applyDamage(e,amount,0,dir,'Shield check',0,'normal');
 assert.equal(optiEyePose(g,e),'closed');
 ticks(g,20);assert(e.hp>32);
 assert.equal(hit(1,10),false);
 assert.equal(hit(-1,11),true);assert.equal(e.optiEye.move,m);
 assert.equal(hit(-1,9),true);assert.equal(e.optiEye.move,null);
});
test('Opti-eye amnesia connects, locks supported controls, and expires',()=>{
 const {g,e}=optiFixture();g.p.x=e.x-250;
 const move=startOptiEyeMove(g,e,'amnesia');
 ticks(g,move.at+OPTI_ATTACKS.amnesia.tell+8);
 const a=g.p.optiAmnesia;assert(a);assert(a.until-a.at===OPTI_EYE.amnesia);
 for(const [lock,command] of [['combo','attack'],['dodge','dodge'],['special','special']]){
  g.p.move=null;g.input.x=0;g.input.run=false;
  applyOptiAmnesia(g,lock);g.frame+=OPTI_EYE.flinch;
  g.command(command);assert.equal(g.p.move,null,lock);
 }
 applyOptiAmnesia(g,'dash');g.frame+=OPTI_EYE.flinch;
 g.input.run=true;g.updatePlayer();assert(!g.input.run);
 applyOptiAmnesia(g,'items');g.frame+=OPTI_EYE.flinch;
 g.p.x=1120+320;g.input.y=-1;g.tick();
 assert.equal(g.currentGem(),'normal');
 g.input.y=0;g.tick();
 g.frame=g.p.optiAmnesia.until;
 assert(!optiAmnesiaLocked(g,'items'));
 g.input.y=-1;g.tick();assert.equal(g.currentGem(),'ice');
});
test('Opti-eye sweeps through the player, then holds still with its rear exposed',()=>{
 const {g,e}=optiFixture();g.p.x=e.x-225;
 const m=startOptiEyeMove(g,e,'sweep');
 ticks(g,OPTI_ATTACKS.sweep.tell+OPTI_ATTACKS.sweep.active+14);
 assert(g.p.hp<g.p.max);
 assert.equal(optiEyePose(g,e),'closed');
 assert.equal(e.optiEye.move,m);
 assert.equal(e.y,116);
 const {x,y}=e;ticks(g,14);assert.deepEqual([e.x,e.y],[x,y]);
 assert.equal(g.applyDamage(e,6,0,e.face,'Rear check',0,'normal'),true);
});

test('Factory conveyors carry grounded Reina either way and release her in midair',()=>{
 const g=new Glade({start:'factory',factoryArea:1,ai:'idle'});
 const place=(x,y)=>Object.assign(g.p,{x:1120+x,y,floorY:y,vy:0,recoil:0});
 place(351,0);g.tick();assert(g.p.x>1471);
 place(550,200);g.tick();assert(g.p.x<1670);
 place(550,260);g.tick();assert.equal(g.p.x,1670);
});

test('Both Factory lifts accept Storm R2, carry Reina, and open the next checkpoint',()=>{
 for(const [area,terminal,board,top] of [[2,435,518,225],[6,670,744,163]]){
  const g=new Glade({start:'factory',factoryArea:area,ai:'idle',gemTime:'unlimited'});
  const place=(x,y)=>Object.assign(g.p,{x:1120+x,y,floorY:y,vy:0,recoil:0});
  place(1062,top);g.tick();assert.equal(g.ruins.area,area);
  place(terminal,0);tap(g,'unique');assert.equal(g.ruins.lift.powerAt,null);
  g.activate('storm');tap(g,'unique');assert.equal(g.ruins.lift.powerAt,g.frame);
  assert(g.ruins.chargingLift(g));ticks(g,54);assert(!g.ruins.chargingLift(g));
  place(board,0);ticks(g,190);
  assert.equal(g.ruins.lift.top,top);
  assert.equal(g.p.y,top);
  place(1062,top);g.tick();assert.equal(g.ruins.area,area+1);
  if(area===6)assert(g.d.assassin);
 }
});

test('Factory hazards hit on their active frames and live wiring spares Storm Form',()=>{
 const stage=(area,form='normal')=>new Glade({start:'factory',factoryArea:area,ai:'idle',gem:form,gemTime:'unlimited'});
 const sort=stage(1);ticks(sort,37);sort.p.x=1120+313;
 sort.tick();assert.equal(sort.p.hp,100);
 sort.tick();assert(sort.p.hp<100);
 for(const form of ['normal','storm']){
  const g=stage(3,form);g.p.x=1120+410;g.tick();
  assert.equal(g.p.hp,form==='storm'?100:92);
 }
 for(const [x,wait] of [[544,52],[900,198]]){
  const g=stage(3);g.p.x=1120+x;ticks(g,wait-1);
  assert.equal(g.p.hp,100);
  g.tick();assert(g.p.hp<100);
 }
 const g=stage(3);Object.assign(g.p,{x:1120+544,y:179,floorY:179});
 ticks(g,54);assert.equal(g.p.hp,100);
});

const variantAPI=vm.runInNewContext('({makeSnakeVariant,chooseSnakeVariantMove,snakeSpec,releaseSnakeHold,waterStormWeak})',context);
function variantEncounter(type,x=900,gap=95){
 const [g]=marshFight({area:1,x});
 g.options.ai='idle';
 g.ruins.plants=[];g.ruins.colossi=[];g.ruins.platforms=[];g.ruins.snakeDrops=[];
 const e=variantAPI.makeSnakeVariant(g,type,MARSH_W+x-gap);
 e.snake.up=true;e.snake.canAttack=0;e.snake.state='upright';
 g.ruins.snakes=[e];return [g,e];
}
test('Poison Spitter is larger than Venom Snake, coils before shooting, and can bite or whip',()=>{
 const [g,e]=variantEncounter('spitter',919,249);
 assert(variantAPI.snakeSpec(e).height>119);
 assert.equal(variantAPI.chooseSnakeVariantMove(g,e,249),'spit');
 assert(startSnakeAttack(g,e,'spit'));marshTicks(g,36);
 assert.equal(g.ruins.snakeShots.length,0);
 g.tick();assert.equal(g.ruins.snakeShots.length,1);
 marshTicks(g,30);assert.equal(g.p.hp,94);assert.equal(g.p.snakeVenom?.stacks,1);
 for(const [id,loss,gap] of [['bite',7,92],['whip',8,127]]){
  const [b,s]=variantEncounter('spitter',938,gap);
  assert(startSnakeAttack(b,s,id));marshTicks(b,variantAPI.snakeSpec(s).moves[id].tell+1);
  assert.equal(b.p.hp,100-loss);
 }
});
test('Spitter atlas registers 144 distinct drawings and exposes every attack phase',()=>{
 const {spitterDrawing,SPITTER_ART}=vm.runInNewContext('({spitterDrawing,SPITTER_ART})',context);
 const root=path.join(__dirname,'../dist/assets/spitter'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
 assert.equal(Object.values(manifest.moves).reduce((n,m)=>n+m.frames,0),144);
 for(const move of Object.values(manifest.moves)){
  const png=fs.readFileSync(path.join(root,move.file));assert.equal(png.readUInt32BE(16),manifest.cell[0]*6);assert.equal(png.readUInt32BE(20),manifest.cell[1]*2);
  assert.equal(move.mouth.length,12);
 }
 SPITTER_ART.manifest=manifest;
 try{
  for(const id of ['bite','whip','spit']){
   const [g,e]=variantEncounter('spitter',938,id==='spit'?245:92);
   const spec=variantAPI.snakeSpec(e).moves[id];assert(startSnakeAttack(g,e,id));
   const start=g.frame,seen=new Set();
   for(let time=0;time<spec.tell+spec.active+spec.recover;time++){
    const d=spitterDrawing(e,start+time),range=time<spec.tell?[0,4]:time<spec.tell+spec.active?[5,7]:[8,11];
    assert.equal(d.name,id);assert(d.index>=range[0]&&d.index<=range[1]);seen.add(d.index);
   }
   assert.equal(seen.size,12);assert.equal(spitterDrawing(e,start+spec.tell).index,manifest.moves[id].hit??manifest.moves[id].launch);
  }
 }finally{SPITTER_ART.manifest=null;}
});
test('Spitter bite and tail hit only on the full-extension drawing, not on a late approach',()=>{
 for(const [id,gap,damage] of [['bite',92,7],['whip',127,8]])for(const face of [-1,1]){
  const [g,e]=variantEncounter('spitter',850,gap);
  e.x=MARSH_W+650;g.p.x=e.x+face*gap;e.face=face;g.p.face=-face;
  const spec=variantAPI.snakeSpec(e).moves[id];
  assert(startSnakeAttack(g,e,id));marshTicks(g,spec.tell-1);
  assert.equal(g.p.hp,100);g.tick();assert.equal(g.p.hp,100-damage);
  const [m,s]=variantEncounter('spitter',850,gap);
  s.x=MARSH_W+650;m.p.x=s.x+face*gap;s.face=face;m.p.face=-face;
  assert(startSnakeAttack(m,s,id));marshTicks(m,spec.tell-1);
  m.p.x=s.x+face*220;m.tick();assert.equal(m.p.hp,100);
  m.p.x=s.x+face*gap;marshTicks(m,spec.active+2);assert.equal(m.p.hp,100);
 }
});
test('Spitter has dedicated rise, drop, hurt and defeat poses in both facings',()=>{
 const {spitterDrawing,snakeState,snakeTookHit}=vm.runInNewContext('({spitterDrawing,snakeState,snakeTookHit})',context);
 for(const face of [-1,1]){
  const [g,e]=variantEncounter('spitter',850,200);e.face=face;
  for(const state of ['rear','drop']){
   snakeState(g,e,state);const seq=Array.from({length:12},(_,i)=>spitterDrawing(e,g.frame+i));
   assert.equal(new Set(seq.map(d=>d.index)).size,12);assert(seq.every(d=>d.name===state));
  }
  e.snake.up=true;snakeTookHit(g,e,face,'normal');assert.equal(spitterDrawing(e,g.frame).name,'hurt');
  assert.equal(spitterDrawing(e,g.frame+11).index,11);
  e.snake.up=false;snakeTookHit(g,e,face,'normal');assert.equal(spitterDrawing(e,g.frame).name,'hurt-low');
  e.snake.up=true;e.hp=0;snakeTookHit(g,e,face,'normal');assert.equal(spitterDrawing(e,g.frame).name,'defeat');
  assert.equal(spitterDrawing(e,g.frame+29).index,11);
 }
});
test('Constrictor bites and slams, holds and squeezes, then releases immediately at the Ice Stone',()=>{
 for(const [id,loss,gap] of [['bite',11,119],['slam',17,180]]){
  const [b,s]=variantEncounter('constrictor',980,gap);
  assert(startSnakeAttack(b,s,id));marshTicks(b,variantAPI.snakeSpec(s).moves[id].tell+1);
  assert.equal(b.p.hp,100-loss);
 }
 const [g,e]=variantEncounter('constrictor',912,109);
 assert(startSnakeAttack(g,e,'grab'));marshTicks(g,27);
 assert.equal(g.ruins.snakeHold?.e,e);assert.equal(g.p.hp,96);
 g.input.x=1;const x=g.p.x;
 marshTicks(g,33);assert.equal(g.p.x,x);assert.equal(g.p.hp,87);
 const hp=e.hp;g.input.y=-1;g.tick();
 assert.equal(g.currentGem(),'ice');assert.equal(g.ruins.snakeHold,null);assert.equal(e.hp,hp-27);
 e.snake.attack=null;e.stagger=0;e.down=0;e.snake.canAttack=0;e.snake.ready={};e.snake.up=true;e.snake.state='upright';
 assert.equal(startSnakeAttack(g,e,'grab'),false);
 assert.notEqual(variantAPI.chooseSnakeVariantMove(g,e,110),'grab');
});
test('The snakes share +50% Ice weakness and Storm weakness applies only while touching water',()=>{
 const [g,e]=variantEncounter('spitter',930,100);
 for(const kind of ['spitter','constrictor']){
  const s=variantAPI.makeSnakeVariant(g,kind,MARSH_W+840);
  s.snake.up=true;g.ruins.snakes=[s];
  let hp=s.hp;
  assert(g.applyDamage(s,10,0,1,'Ice wave',0,'ice',0,{snakeLow:true}));
  assert.equal(hp-s.hp,15);
  s.snake.up=true;hp=s.hp;
  assert(g.applyDamage(s,10,0,1,'Storm test',0,'storm'));
  assert.equal(hp-s.hp,15);
  s.y=120;s.snake.up=true;hp=s.hp;
  assert(g.applyDamage(s,10,0,1,'Storm test',0,'storm'));
  assert.equal(hp-s.hp,10);
 }
 assert(variantAPI.waterStormWeak(g,e,'lightning'));
});

const {STORMWILD_AREAS,jungleLightAt}=vm.runInNewContext('({STORMWILD_AREAS,jungleLightAt})',context);
function jungleFixture(area=0,form='normal'){
 const g=new Glade({start:'jungle',jungleArea:area,gem:form,gemTime:'unlimited',ai:'idle'});
 const r=g.ruins;
 r.storm.nextStrike=Infinity;r.storm.nextFlash=Infinity;r.storm.gustAt=Infinity;
 return {g,r};
}
function junglePlace(g,x,y=0){
 Object.assign(g.p,{x:MARSH_W+x,y,floorY:y,vy:0,recoil:0,speed:0,move:null,stagger:0,down:0});
}
test('Stormwild loads all fourteen checkpoints and places the requested encounters',()=>{
 const kinds=new Set();
 for(let i=0;i<STORMWILD_AREAS.length;i++){
  const {g,r}=jungleFixture(i);
  assert.equal(r.area,i);assert(r.jungle);
  assert.equal(r.areaInfo.upper.length,i===13?6:[0,5].includes(i)?3:0);
  for(const e of g.encounterEnemies()){
   kinds.add(e.snake?.variant??(e.jacket?'jacket':e.croc?'croc':e.plant?.variety??e.kind));
  }
  g.tick();
 }
 for(const kind of ['spitter','constrictor','croc','jacket','carnivorous','poisonous'])assert(kinds.has(kind),kind);
});
test("Thunder Rapids has only rocks in the channel and ordinary exits need no platforms",()=>{
 const {g:river, r:trail}=jungleFixture(2,"ice");
 junglePlace(river,176);tap(river,"unique");
 assert.deepEqual(Array.from(trail.solids(river).filter(s=>s.kind!=="stone"),s=>s.kind),Array(5).fill("stepStone"));
 for(let index=0;index<11;index++){
  if(index===4)continue;
  const {g,r}=jungleFixture(index);
  junglePlace(g,1059);g.tick();
  assert.equal(r.area,index===10?13:index+1);assert(!r.done);
 }
});
test('Stormwild leaf mats give way after eight frames and the shallow pit costs 25 HP',()=>{
 const {g,r}=jungleFixture();junglePlace(g,338);
 g.tick();const at=r.pits[0].at;assert.equal(at,g.frame);
 assert(r.solids(g).includes(r.pits[0].mat));
 ticks(g,7);assert(r.solids(g).includes(r.pits[0].mat));
 g.tick();assert(!r.solids(g).includes(r.pits[0].mat));
 ticks(g,27);
 assert.equal(g.p.hp,75);assert(r.respawn?.to.x<MARSH_W+290);
});
test('Stormwild pressure plate gives a 30-frame tell before the 18 HP log hit',()=>{
 const {g,r}=jungleFixture(1);junglePlace(g,308);
 g.tick();assert.equal(r.logs[0].at-g.frame,30);
 junglePlace(g,365);ticks(g,29);assert.equal(g.p.hp,100);
 g.tick();assert.equal(g.p.hp,82);
});
test('Stormwild quicksand kills at full depth, and jumps or Earth R2 let Reina escape',()=>{
 const still=jungleFixture(3);
 junglePlace(still.g,341);ticks(still.g,239);
 assert.equal(still.g.p.hp,100);
 still.g.tick();assert(still.r.respawn?.death);
 const escape=jungleFixture(3);
 junglePlace(escape.g,341);ticks(escape.g,60);
 for(let i=0;i<4;i++){tap(escape.g,'jump');escape.g.tick();}
 assert(!escape.g.p.sinking&&escape.g.p.hp===100);
 const earth=jungleFixture(3,'earth');
 junglePlace(earth.g,341);ticks(earth.g,3);tap(earth.g,'unique');
 assert(earth.r.sands[0].stone>earth.g.frame);assert.equal(earth.g.p.sinking,null);
});
test('Dreamcap sleep gives a wake-up window that responds to repeated inputs',()=>{
 const {g,r}=jungleFixture(3);junglePlace(g,470);
 ticks(g,31);assert(g.p.asleep);
 const until=g.p.asleep.until;
 for(let i=0;i<10;i++)tap(g,'attack');
 assert(g.p.asleep.until<until);
 ticks(g,75);assert.equal(g.p.asleep,null);
});
test('Hailfall spends fifteen Ice energy outdoors and leaves energy untouched under cover',()=>{
 const {g,r}=jungleFixture(0,'ice');
 junglePlace(g,85);tap(g,'unique');assert.equal(g.p.iceEnergy,100);assert.equal(r.hail,null);
 junglePlace(g,580);g.p.face=1;const e=r.snakes[0];e.x=MARSH_W+742;e.snake.up=true;
 tap(g,'unique');assert.equal(g.p.iceEnergy,85);assert.equal(r.hailReady,360);
 ticks(g,31);assert.equal(r.hail.hits.length,0);ticks(g,29);assert(e.hp<e.max);assert(e.deepIceSlowUntil>g.frame);
 assert.deepEqual(Array.from(r.hail.hits,hit=>hit.at),[32,40,48,56]);
});
test('Heaven’s Call charges at frame forty, can be interrupted for free and refuels near a strike',()=>{
 const {g,r}=jungleFixture(10,'storm');junglePlace(g,429);
 g.actionInput('unique',true);ticks(g,39);
 assert.equal(g.p.stormEnergy,100);assert.equal(r.call.charged,false);
 g.tick();assert(g.p.stormEnergy<=81);assert.equal(r.call.charged,40);
 g.actionInput('unique',false);
 assert(!r.call);assert.equal(r.stormFx.at(-1).kind,'ring');
 assert.equal(r.callReady,g.frame+480);
 const cancel=jungleFixture(10,'storm');
 junglePlace(cancel.g,429);cancel.g.actionInput('unique',true);ticks(cancel.g,10);
 cancel.g.applyDamage('hero',4,0,-1,'Test hit',0,'normal');cancel.g.tick();
 assert.equal(cancel.r.call,null);assert.equal(cancel.g.p.stormEnergy,100);
 cancel.g.p.stormEnergy=51;
 cancel.r.storm.strike={x:429,y:0,at:cancel.g.frame+1};cancel.g.tick();
 assert.equal(cancel.g.p.hp,96);assert.equal(cancel.g.p.stormEnergy,66);
});
test('Snare Hollow’s low canopy hides enemies away from light and reveals them for six flash frames',()=>{
 const {g,r}=jungleFixture(1);
 assert(jungleLightAt(g,420,0)<.06);
 assert.equal(jungleLightAt(g,322,0),1);
 assert.equal(jungleLightAt(g,420,140),1);
 r.storm.flashAt=g.frame;ticks(g,5);assert.equal(jungleLightAt(g,420,0),1);
 g.tick();assert(jungleLightAt(g,420,0)<.06);
 g.activate('fire');junglePlace(g,385);assert.equal(jungleLightAt(g,420,0),1);
});
test('Ridge collapse locks movement, then the mud kills idle and walking players until a manual retry',()=>{
 for(const direction of [0,1]){
  const {g,r}=jungleFixture(4);
  g.input.x=direction;
  ticks(g,205);assert.equal(r.mud.phase,'ridge');assert.equal(r.mud.x,340);
  ticks(g,175);assert.equal(r.mud.phase,'over');assert.equal(g.p.hp,0);
  assert.match(r.mud.reason,/mudslide/);assert(!r.respawn);
  ticks(g,200);assert.equal(r.mud.phase,'over');
  tap(g,'jump');assert.equal(r.mud.phase,'ready');assert.equal(g.p.hp,100);
 }
});
test('Thirteen timed jumps escape both climbs, both drops and the ravine in every form',()=>{
 for(const form of ['normal','ice','storm','fire','earth','magnetic']){
  const {g,r}=jungleFixture(4,form),m=r.mud;
  g.input.x=1;g.input.run=true;
  const steps=[510,934,1330,1655,2570,3040,3500,3830,4760,5200,5660,6080,6550];
  const heights=new Set();
  for(let f=0;f<1350&&m.phase!=='spill';f++){
   if(m.grounded&&m.x>=steps[0]){heights.add(g.p.y);steps.shift();tap(g,'jump');}
   g.tick();
  }
  assert.equal(m.phase,'spill',form);assert.equal(steps.length,0);
  assert(heights.has(94)&&heights.has(98));assert.equal(g.p.hp,100);
  g.input.x=0;ticks(g,450);assert.equal(m.phase,'safe');assert(r.slideSafe);
  assert.equal(g.p.hp,100);assert.equal(r.area,4);
  g.input.x=1;ticks(g,90);assert.equal(r.area,5);assert.equal(r.mud,null);
 }
});
test('Chase hazards have independent collisions and quicksand can be jumped out of',()=>{
 for(const [x,y,reason] of [[1070,0,'ravine'],[3200,0,'spikes'],[635,0,'damage'],[2360,94,'damage'],[2710,0,'sand']]){
  const {g,r}=jungleFixture(4),m=r.mud;
  m.setPhase('run');m.x=x;g.p.y=y;g.p.vy=0;ticks(g,20);
  if(reason==='damage')assert.equal(g.p.hp,82);
  else if(reason==='sand'){assert(m.silt);tap(g,'jump');g.tick();assert(g.p.y>0&&!m.silt);}
  else assert(m.reason.includes(reason));
 }
});
test('Sinking Basin quicksand accepts Earth and both new forest rooms have clear visibility',()=>{
 for(const i of [5,6]){
  const {g,r}=jungleFixture(i,'earth');
  assert.equal(jungleLightAt(g,410,0),1);assert(r.areaInfo.deep);
  if(i===6){
   junglePlace(g,355);ticks(g,12);assert(g.p.sinking);
   tap(g,'unique');assert(r.sands[0].stone>g.frame);
  }
 }
});


test('Embervein Passage links Obsidian Hollow to Escape Vent with a flat walk',()=>{
 const g=new Glade({start:'volcano',volcanoArea:3,ai:'idle'});
 const r=g.ruins;
 r.advance(g);
 assert.equal(r.areaInfo.name,'Embervein Passage');
 // The flat traversal starts after clearing the new encounter.
 assert.ok(r.drake);r.drake.e.hp=0;
 const height=g.p.y;
 g.input.x=1;
 let frames=0;
 while(r.area===4&&frames<600){
  assert.equal(g.p.y,height);
  assert.equal(g.p.floorY,height);
  g.tick();frames++;
 }
 assert.equal(r.areaInfo.name,'Escape Vent');
 assert.equal(r.area,5);
 assert.equal(g.p.hp,g.p.max);
 assert.equal(r.done,false);
 r.advance(g);
 assert.equal(r.done,true);
});

test('A frozen lake leads to Sunveil Falls, back to the ice and onward through the arch',()=>{
 const g=new Glade({start:'lake',ai:'idle'});
 g.actionInput('unique',true);g.actionInput('unique',false);
 assert.equal(g.currentGem(),'ice');
 g.input.x=1;ticks(g,13);g.input.x=0;
 g.actionInput('unique',true);g.actionInput('unique',false);
 ticks(g,LAKE.duration+3);
 assert(g.lake.frozen);
 g.input.x=1;g.input.run=true;ticks(g,181);
 assert.equal(g.room,3);assert(g.lake.crossed);
 g.input.x=-1;ticks(g,23);
 assert.equal(g.room,2);assert(g.lake.frozen);
 g.input.x=1;ticks(g,217);assert.equal(g.room,3);assert(!g.ruins);
 g.input.y=-1;ticks(g,1);
 assert.equal(g.ruins.areaInfo.name,'Entry Arch');assert(!g.ruins.test);
});
test('Sunveil Falls requires crossing the lake outside the developer start',()=>{
 const g=new Glade({start:'lake',ai:'idle'});
 g.p.x=3*STAGE_WIDTH+30;g.updateLake();
 assert.equal(g.room,2);assert(!g.lake.crossed);
 g.reset('falls');assert.equal(g.room,3);
 assert(g.lake.frozen&&g.lake.crossed&&g.lake.progress===1);
});
test('Sunny Glade keeps the plate fixed and softens the light when a cloud covers the sun',()=>{
 const {gladeLight,paintGladeDay}=vm.runInNewContext(script.split("const $=q=>")[0]+';({gladeLight,paintGladeDay})',{Math});
 const draws=[],c={drawImage(...args){draws.push(args);}};
 const plate={height:630,width:2240};
 for(let room=0;room<4;room++){
  const sx=room===1?1120:0;
  for(const time of [0,3.31,10]){
   paintGladeDay(c,{room},plate,sx,1120,time);
   assert.deepEqual(draws.pop(),[plate,sx,0,1120,630,0,0,1120,630]);
  }
  assert(gladeLight(room,3.31)<gladeLight(room,0));
  assert(gladeLight(room,3.31)<gladeLight(room,9));
 }
});

test('Gale Slash charges outdoors in Storm and cuts through three rams once per wave',()=>{
 const game=new EnemyCliffs(makeCliffEnemy,3);
 const tick=(input={})=>game.tick(1/60,input);
 tick({wind:true});
 assert.equal(game.cast,0);
 tick({up:true});
 assert.equal(game.storm,30);
 tick({wind:true});
 for(let i=0;i<58;i++)tick();
 assert.equal(game.gusts.length,0);
 tick();
 assert.equal(game.gusts.length,1);
 for(let i=0;i<29;i++)tick();
 assert.equal(game.gusts.length,4);
 for(let i=0;i<65;i++)tick();
 for(const foe of game.pack)assert.equal(foe.actor.hp,12);
 tick({wind:true});
 assert.equal(game.cast,0);
 assert.ok(game.cool>0);
});
test('Wind cannot follow Reina indoors or charge inside Twilight Cavern',()=>{
 const game=new EnemyCliffs(makeCliffEnemy,4);
 game.storm=30;
 game.tick(1/60,{wind:true});
 for(let i=0;i<60;i++)game.tick(1/60,{});
 assert.ok(game.gusts.length);
 game.enter(2);
 assert.ok(game.storm>0);
 assert.equal(game.gusts.length,0);
 for(let i=0;i<100;i++)game.tick(1/60,{wind:true});
 assert.equal(game.cast+game.cool+game.gusts.length,0);
});
test('Oreman stays grounded and the wind volley breaks his armor',()=>{
 const game=new EnemyCliffs(makeCliffEnemy,6);
 game.tick(1/60,{up:true});
 game.tick(1/60,{wind:true});
 for(let i=0;i<120;i++)game.tick(1/60,{});
 const {actor,engine}=game.oreman;
 assert.ok(Number.isFinite(actor.y));
 assert.equal(oremanArmored(engine,actor),false);
});

test('Treetops links the new bough, waterfall gap and village to the final summit',()=>{
 const g=new Glade({start:'treetops',treetopsArea:3,ai:'idle'});
 assert.equal(g.ruins.areas.length,7);
 g.input.x=1;
 for(const i of [3,4,5]){
  let jumped=false;
  for(let frame=0;frame<480&&g.ruins.area===i;frame++){
   if(i===4&&!jumped&&g.p.x-1120>439){g.jump();jumped=true;}
   g.advance();
   assert.ok(!g.ruins.respawn);
  }
  if(i===4)assert.ok(jumped);
  assert.equal(g.ruins.area,i+1);
  assert.equal(g.ruins.done,false);
 }
 assert.equal(g.ruins.areaInfo.name,'Windswept Summit');
});
test('Orchid Falls has an open gap and Lantern Village shelters grounded players',()=>{
 const g=new Glade({start:'treetops',treetopsArea:4,ai:'idle'});
 g.p.x=1120+590;g.ruins.floor(g,g.p);
 assert.equal(g.p.floorY,-340);
 g.ruins.enter(g,5,560);
 const x=g.p.x;
 ticks(g,121);
 assert.equal(g.ruins.wind.strength,-1);
 assert.equal(g.p.x,x);
});
test('Stormwild sky channels advance independently from targeted strikes',()=>{
 assert.equal(STORMWILD_AREAS.length,14);
 for(let i of [0,1,2,3,5,6,7,8,9,10,11,12]){
  const g=new Glade({start:'jungle',jungleArea:i,ai:'idle'});
  const s=g.ruins.storm;
  ticks(g,s.nextFlash-g.frame);
  assert.equal(s.skyAt,g.frame);
  assert.equal(s.strike,null);
  assert.equal(s.flashAt,g.frame);
  assert.ok(s.nextFlash>g.frame+32);
 }
});
test('Lightning branches stay fixed between frames and terminate on the target',()=>{
 const channel=vm.runInNewContext('jungleChannel',context);
 const points=channel(195,-8,427,477,410,64);
 assert.deepEqual(points,channel(195,-8,427,477,410,64));
 assert.notDeepEqual(points,channel(195,-8,427,477,411,64));
 assert.equal(points.at(-1)[0],427);assert.equal(points.at(-1)[1],477);
});
test('The escape is 25 percent longer and the slide overtakes sprint speed halfway',()=>{
 const course=vm.runInNewContext('RIDGE',context);
 assert.equal(course.bank-course.start,1.25*(5550-340));
 const {g,r}=jungleFixture(4),m=r.mud;
 m.setPhase('run');m.x=(course.start+course.bank)/2-1;
 g.tick();assert(!m.surging);const slow=m.front-104;
 m.x++;const at=m.front;g.tick();assert(m.surging);
 assert(slow<course.run/60&&m.front-at>course.run/60);
});
test('A breaker lifts Reina off the second rock and the current carries her downstream',()=>{
 const {g,r}=jungleFixture(2);junglePlace(g,445,52);r.rapidRandom=()=>.2;
 ticks(g,78);assert(!r.riverRide);ticks(g,6);assert(r.riverRide);
 assert.equal(r.waveHit,0);assert(g.p.y<0);const x=g.p.x;
 ticks(g,14);assert(g.p.x>x+50);ticks(g,44);assert(r.respawn);
 assert.equal(r.respawn.to.x,MARSH_W+445);
});
test('Timed jumps land on all five stones and clear the breaker with the crocodile active',()=>{
 const g=new Glade({start:'jungle',jungleArea:2,ai:'live'}),r=g.ruins;
 const marks=[182,319,445,570,695,824],landed=new Set();
 const draws=[.35,.86,.25,.44,.8];r.rapidRandom=()=>draws.shift()??.5;
 for(let i=0;i<300;i++){
  const x=g.p.x-MARSH_W;
  g.input.x=x<1010?1:0;
  if(g.p.y===g.p.floorY&&!g.p.leap){
   for(const [cx,w,y] of r.areaInfo.river.stones)if(Math.abs(x-cx)<=w/2&&g.p.y===y)landed.add(cx);
   if(x>=marks[0]){tap(g,'jump');marks.shift();}
  }
  g.advance();assert(!r.riverRide&&!r.respawn);
 }
 assert.equal(landed.size,5);assert(g.p.x-MARSH_W>935);
});
test('Breakers are triggered on approach, warned for 42 ticks and grouped into one to three waves',()=>{
 const {rapidWaves}=vm.runInNewContext('({rapidWaves})',context);
 for(const [draw,count] of [[.05,1],[.48,2],[.98,3]]){
  const {g,r}=jungleFixture(2);
  r.rapidRandom=()=>draw;
  ticks(g,180);assert.equal(r.breakers.length,0);
  junglePlace(g,175);ticks(g,1+Math.floor(draw*46));
  assert.equal(r.breakers.length,count);assert.equal(r.breakers[0].at-g.frame,42);
  const queue=r.breakers;
  for(const [i,w] of queue.entries()){
   if(i)assert.ok(w.at-queue[i-1].at>=56&&w.at-queue[i-1].at<80);
   assert(!rapidWaves(r,w.at-1)[i].active);
   assert(rapidWaves(r,w.at)[i].active);
  }
  const next=r.nextSet;ticks(g,next-g.frame);assert.equal(r.breakers[0].id,count);
 }
});
test('The two forest forks reach distinct rooms and rejoin at the river and the pass',()=>{
 for(const [start,high,low,next] of [[0,11,1,2],[5,12,6,7]]){
  for(const upper of [true,false]){
   const {g,r}=jungleFixture(start);
   const y=upper?r.areaInfo.upper.at(-1).top:0;
   junglePlace(g,1060,y);g.tick();assert.equal(r.area,upper?high:low);
   assert(!r.done);
   junglePlace(g,1060);g.tick();assert.equal(r.area,next);assert(!r.done);
  }
 }
});
test('Stormwild bridge entrances are reachable with two jumps in every form',()=>{
 for(const jungleArea of [0,5])for(const gem of ['normal','fire','ice','storm','magnetic','earth']){
  for(const twice of [false,true]){
   const g=new Glade({start:'jungle',jungleArea,gem,ai:'idle',gemTime:'unlimited'});
   const a=g.ruins.areaInfo;
   assert.equal(a.vines.length,0);
   for(let f=0;f<98;f++){
    g.input.x=g.p.x-1120<285?1:0;
    if(f===8||(twice&&f===28)){
     g.actionInput('jump',true);g.actionInput('jump',false);
    }
    g.advance();
   }
   assert.equal(g.p.y,twice?a.upper[0].top:0,gem+' in '+a.name);
  }
 }
});

test('Lantern Reach moves the rider with the pad and releases the rider as it sinks',()=>{
 const [g]=marshFight({area:2}),pad=g.ruins.platforms[0];
 const x=pad.waterX;
 Object.assign(g.p,{x:MARSH_W+x,y:pad.current,floorY:pad.current,vy:0});
 marshTicks(g,32);
 assert.ok(pad.waterX>x+5);
 assert.ok(Math.abs(g.p.x-MARSH_W-pad.waterX)<.1);
 marshTicks(g,83);assert.ok(pad.underwater);assert.equal(g.p.floorY,0);
});
test('Driftwood logs sink under load and return to the crossing',()=>{
 const [g]=marshFight({area:5}),log=g.ruins.platforms[0];
 Object.assign(g.p,{x:MARSH_W+log.waterX,y:log.current,floorY:log.current,vy:0});
 marshTicks(g,75);assert.ok(log.underwater);
 marshTicks(g,225);assert.equal(log.underwater,false);assert.equal(log.releaseAt,undefined);
});
test('Sulfur Flats warns before a burst and poisons once per exposure cycle',()=>{
 const [g]=marshFight({area:3,x:302});
 marshTicks(g,9);assert.equal(g.p.hp,100);
 marshTicks(g,3);assert.ok(g.p.hp<100);assert.ok(g.p.poison);assert.ok(!g.p.snakeVenom);
 const q=g.p.poison;marshTicks(g,48);assert.equal(g.p.poison,q);
});
test('Recoil cannot lift a marsh snake onto the boat or a log',()=>{
 const [g]=marshFight({area:1,x:470});
 const {snakeTravel,snakeTookHit}=vm.runInNewContext('({snakeTravel,snakeTookHit})',context);
 for(const e of g.ruins.snakes){
  for(const x of [300,612]){
   Object.assign(e,{x:MARSH_W+x-15,floorY:0,y:0,vy:250});
   snakeTookHit(g,e,1,'normal');
   snakeTravel(g,e,15);
   assert.equal(e.floorY,0);assert.equal(e.y,0);assert.equal(e.vy,0);
  }
 }
});
test('A low lily does not let Reina walk through a surfaced Colossus',()=>{
 const [g,e]=marshFight({x:485,enemy:620});
 const pad=g.ruins.platforms.find(q=>q.kind==='lily');
 g.p.y=g.p.floorY=pad.current;
 assert.ok(marshPlatformAt(g,g.p));
 g.input.x=1;
 for(let i=0;i<70;i++){g.tick();assert.ok(e.x-g.p.x>=230-.001);}
});
test('Shared waterline and waist cap across the seven marsh rooms',()=>{
 const {mireWadeOffset,FLOOR}=vm.runInNewContext('({mireWadeOffset,FLOOR})',context);
 for(let area=0;area<7;area++){
  const [g]=marshFight({area});
  for(const pool of g.ruins.areaInfo.water){
   const x=(pool.left+pool.right)/2;g.p.x=MARSH_W+x;
   assert.equal(marshWaterline(g,x),FLOOR-13);
   assert.ok(mireWadeOffset(g)+13<=64);
   assert.ok(marshPlayerRules(g).speed<1);
  }
 }
});

test('Factory steam and presses follow their visible warning windows',()=>{
 for(const [factoryArea,x,first] of [[4,309,7],[5,366,15]]){
  const g=new Glade({start:'factory',factoryArea,ai:'idle'});
  g.p.x=1120+x;ticks(g,first-1);assert.equal(g.p.hp,100);
  g.tick();assert.ok(g.p.hp<100);
 }
});
test('The Factory evacuation starts after the boss, stays timed and clears only outside',()=>{
 const g=factoryFixture(),r=g.ruins;
 const exit=()=>{g.p.x=1120+1061;g.tick()};
 exit();assert.equal(r.area,7);
 g.p.x=1120+430;g.d.hp=0;g.tick();
 const deadline=r.deadline;assert.equal(deadline,g.frame+1080);
 // The evacuation timer ends at the outdoor yard; the boss must escape before Landing.
 for(const next of [8,9,15]){
  exit();assert.equal(r.area,next);assert.equal(r.done,false);
  assert.equal(r.deadline,next===15?null:deadline);
 }
 exit();assert.equal(r.area,15);assert.equal(r.done,false);
 assert.ok(g.d.jack);
 g.d.jack.introUntil=g.frame;g.p.x=g.d.x+80;
 g.applyDamage(g.d,900,0,-1,'Rear strike',0,'normal');
 exit();assert.equal(r.area,15);
 g.p.x=1120+600;ticks(g,211);assert.equal(r.area,15);assert.equal(g.encounterLocked(),false);
 exit();assert.equal(r.area,10);assert.equal(r.done,false);
 exit();assert.equal(r.done,true);
});
test('Reactor breach restores the escape checkpoint and gives a fresh countdown',()=>{
 const g=new Glade({start:'factory',factoryArea:8,ai:'idle'}),r=g.ruins;
 r.deadline=g.frame+1;g.tick();assert.equal(r.respawn.kind,'breach');
 ticks(g,150);assert.equal(r.area,8);assert.ok(r.deadline>g.frame);assert.equal(r.respawn,null);
});

test('Lower factory routes bypass the lifts and rejoin after distinct hazard rooms',()=>{
 for(const [area,lower,next] of [[2,11,4],[6,12,7]]){
  const g=new Glade({start:'factory',factoryArea:area,ai:'idle'});
  for(const expected of [lower,next]){
   Object.assign(g.p,{x:1120+1066,y:0,floorY:0,vy:0});
   g.tick();assert.equal(g.ruins.area,expected);
  }
 }
});

function magneticWorks(factoryArea=13,gem='magnetic'){
 return new Glade({start:'factory',factoryArea,gem,ai:'idle',gemTime:'unlimited'});
}
test('Sentinel moves while Reina stays exposed, punches guards and disconnects on damage',()=>{
 const g=magneticWorks(),r=g.ruins;
 g.p.x=1120+242;tap(g,'unique');assert(r.link);
 g.input.x=1;ticks(g,65);g.input.x=0;assert(r.bot.x>525);assert.equal(g.p.x,1362);
 tap(g,'attack');ticks(g,16);assert(g.d.hp<g.d.max);
 assert(g.applyDamage('hero',10,0,1,'test hit',0,'normal'));assert(!r.link);
 assert(r.coolUntil>g.frame);
});
test('Sentinel link expires at eight seconds and requires Magnetic Form',()=>{
 const g=magneticWorks(13,'normal');g.p.x=1362;
 tap(g,'unique');assert(!g.ruins.link);g.activate('magnetic');tap(g,'unique');
 ticks(g,479);assert(g.ruins.link);ticks(g,1);assert(!g.ruins.link);
});
test('All three repair parts lift and fly as the same object and damage a guard',()=>{
 const g=magneticWorks();
 for(const part of ['head','gear','fist']){
  const hp=g.d.hp;g.actionInput('unique',true);ticks(g,16);
  assert.equal(g.manipulation.candidate.object.part,part);
  g.actionInput('unique',false);ticks(g,1);
  assert(g.projectiles.some(q=>q.item?.part===part));ticks(g,42);assert(g.d.hp<hp);
 }
 assert.equal(g.looseObjects.length,0);
});
test('Shaft crossing follows the moving deck and opens the foundry only after docking',()=>{
 const g=magneticWorks(14),r=g.ruins;
 r.advance(g);assert.equal(r.area,14);
 tap(g,'unique');ticks(g,69);assert.equal(r.car.left,280);
 g.p.x=1500;tap(g,'unique');g.input.run=true;g.input.x=1;ticks(g,40);assert(Math.abs(g.p.x-1120-r.car.left-100)<1e-6);
 ticks(g,110);assert.equal(r.area,4);
});
test('Shaft has a lower route without magnetism and recovers a missed jump',()=>{
 const g=magneticWorks(14,'normal');tap(g,'unique');assert.equal(g.ruins.car.call,null);
 g.p.x=1120+500;ticks(g,80);assert(g.p.hp<100);assert(g.p.x<=1400);
 g.input.y=1;ticks(g,1);assert.equal(g.ruins.area,11);
});

test('Factory Kurogane surrounds Reina with incoming machinery without disturbing the floor',()=>{
 const g=magneticWorks(4),lift=beginKurogane(g);
 assert(lift.entries.every(e=>e.incoming&&e.item.part&&!e.buried&&e.y>0));
 assert.equal(lift.entries.filter(e=>e.x<1120).length,3);
 assert.equal(lift.entries.filter(e=>e.x>2240).length,3);
 assert(!g.effects.some(f=>f.kind==='kuroganeSoil'));
 ticks(g,26);
 assert(lift.entries.every(e=>e.item.x>1120&&e.item.x<2240&&e.item.y>100));
 g.actionInput('attack',false);ticks(g,1);
 assert.equal(kuroganeThrows(g).filter(q=>q.item.part).length,6);
 ticks(g,55);assert.equal(g.looseObjects.length,0);
});
test('Factory lift draws real parts inward and restores their positions on interruption',()=>{
 const g=magneticWorks(),origin=g.looseObjects.map(o=>o.x),lift=beginKurogane(g);
 assert(g.looseObjects.every(o=>lift.entries.some(e=>e.item===o)));
 assert(lift.entries.some(e=>e.actor));assert(!lift.entries.some(e=>e.buried));
 ticks(g,22);assert(g.looseObjects[2].x<origin[2]);
 g.cancelMetalLift();assert.deepEqual(g.looseObjects.map(o=>o.x),origin);
});

function frostGame(frostArea,gem='normal'){
 return new Glade({start:'frost',frostArea,gem,ai:'idle',gemTime:'unlimited'});
}
test('Frostspire continuous trails reach all fifteen rooms without a required gem',()=>{
 const g=frostGame(0);g.input.x=1;g.input.run=true;
 for(let i=0;i<14;i++){
  assert.equal(g.ruins.area,i);
  for(let f=0;f<250&&g.ruins.area===i;f++)g.tick();
 }
 assert.equal(g.ruins.area,14);assert(g.d.golem);
});
test('Both Fire caches melt and heal once, caves block the blizzard',()=>{
 for(const i of [2,8]){
  const g=frostGame(i,'ice'),r=g.ruins;
  tap(g,'unique');assert(!r.cast);g.activate('fire');
  g.p.x=1120+r.ice-180;g.p.floorY=g.p.y=r.h(r.ice-180);g.p.hp=40;
  tap(g,'unique');ticks(g,61);g.p.x=1120+r.ice;ticks(g,8);
  assert(r.collected);assert.equal(g.p.hp,75);
 }
});
test('Frostspire archways require melting before Up opens each shortcut',()=>{
 for(const [i,next] of [[4,7],[11,13]]){
  const g=frostGame(i,'fire'),r=g.ruins;g.p.x=1120+r.ice;g.p.y=g.p.floorY=r.h(r.ice);
  g.input.y=-1;g.tick();assert.equal(r.area,i);g.input.y=0;
  tap(g,'unique');ticks(g,65);g.input.y=-1;g.tick();assert(r.passage);
  ticks(g,40);assert.equal(r.area,i===4?15:16);assert(r.areaInfo.secret);
  g.input.y=0;g.input.x=1;g.input.run=true;ticks(g,175);assert.equal(r.area,next);
 }
});
test('Blizzard freezes mountain rams then slows for exactly 300 frames after thaw',()=>{
 for(const i of [6,10]){
  const g=frostGame(i,'ice');tap(g,'unique');ticks(g,16);
  const enemies=g.visibleEnemies();assert.equal(enemies.length,2);
  for(const e of enemies)assert(e.frozenUntil>g.frame);
  const e=enemies[0];if(i===6)g.shatterIce(1,e);else ticks(g,e.frozenUntil-g.frame);
  assert.equal(e.frostSlow,g.frame+300);ticks(g,300);assert.equal(e.frostSlow,g.frame);
 }
});
test('Ice Golem exposes its core during beam charge and defeat secures the temple',()=>{
 const g=frostGame(14,'fire');g.options.ai='live';ticks(g,65);
 assert.equal(g.d.golem.mode,'beam');assert(g.d.golem.open);
 g.applyDamage(g.d,999,0,1,'Fire',0,'fire');ticks(g,2);assert(g.ruins.done);
});

test('arriving in a new area gives Reina a short grace before anything can hurt her',()=>{
 const g=new Glade({start:'marsh',marshArea:0,ai:'idle',arrivalGrace:true}),r=g.ruins;
 const hp=g.p.hp;
 g.applyDamage('hero',10,200,1,'Test bite',0,'normal',0,{});
 assert.equal(g.p.hp,hp);
 for(let i=0;i<125;i++)g.tick();
 g.applyDamage('hero',10,200,1,'Test bite',0,'normal',0,{});
 assert(g.p.hp<hp);
 r.enter(g,1);const hp2=g.p.hp;
 g.applyDamage('hero',10,200,1,'Test bite',0,'normal',0,{});
 assert.equal(g.p.hp,hp2);
});

test('the mudslide forgives one trap hit but not two',()=>{
 const g=new Glade({start:'jungle'}),src=fs.readFileSync(path.join(__dirname,'../dist/stormwild-jungle.js'),'utf8');
 const [flow,surge,run]=['flow','surge','run'].map(k=>Number(src.match(new RegExp('\\b'+k+':(\\d+)'))[1]));
 const margin=hits=>{let x=340,front=104,sur=false,delay=0,low=Infinity;const at=[...hits];
  while(x<6852.5){if(!sur&&x>=(340+6852.5)/2)sur=true;front=Math.min(6652.5,front+(sur?surge:flow)/60);
   if(at.length&&x>=at[0]){at.shift();delay=24;}x+=(delay-->0?65:run)/60;low=Math.min(low,x-12-front);}
  return low;};
 assert(margin([])>150);
 for(const t of [590,2290,4510,4860,5765])assert(margin([t])>50,'one hit at '+t);
 for(const pair of [[590,2290],[4860,5765],[590,5765]])assert(margin(pair)<0,'two hits '+pair);
});

test('Ice Golem splash separates both actors and delays icicles until after recovery',()=>{
 const g=frostGame(14,'normal');g.options.ai='live';g.options.arrivalGrace=false;
 g.ruins.protected=0;g.p.x=g.d.x-250;
 const b=g.d.golem;Object.assign(b,{mode:'crash',target:g.p.x,age:0});
 ticks(g,81);assert.equal(b.impact,undefined);
 ticks(g,1);assert.equal(b.impact,g.frame);assert(b.hit);
 ticks(g,14);assert(Math.abs(g.p.x-g.d.x)>350);
 const x=g.p.x;ticks(g,65);assert.equal(g.p.x,x);
 ticks(g,30);assert(g.p.down<=g.frame);assert.equal(b.shots.length,11);
 assert(b.shots.every(q=>q.delay>=30));
});
test('Ice Golem absorbs Blizzard without freezing',()=>{
 const g=frostGame(14,'ice');g.d.hp=300;tap(g,'unique');ticks(g,16);
 assert.equal(g.d.hp,332);assert(!(g.d.frozenUntil>g.frame));
});

test('Snowpeak Shrine opens after the guardian and the Rebirth altar can be awakened',()=>{
 const g=frostGame(14,'normal'),r=g.ruins;g.p.x=1680;g.input.y=-1;ticks(g,2);
 assert.equal(r.area,14);
 g.d.hp=0;ticks(g,2);assert(r.sanctuary);assert.equal(r.area,17);
 g.input.y=0;g.input.run=true;g.input.x=1;
 ticks(g,371);assert(Math.abs(g.p.x-2240)<120);
 g.input.x=0;g.input.y=-1;ticks(g,2);assert(g.frame-r.ritual<2);
 g.input.y=0;g.input.x=1;ticks(g,420);
 assert.equal(g.p.x,4435);assert.equal(r.scroll,3360);
 g.input.x=-1;ticks(g,800);assert.equal(g.p.x,45);assert.equal(r.scroll,0);
});


const frostCritters=()=>{const api=context.gladeAPI;return api;};
function frostRoomWith(area,key){
 const g=new Glade({start:'frost',frostArea:area,gem:'normal',gemTime:'unlimited'});
 g.sound=()=>{};g.options.heroHP=true;
 const e=g.enemies().find(t=>t[key]);assert(e,'room has a '+key);return {g,e};
}
test('Frostspire wolverine and bear stay on the trail through their attacks',()=>{
 for(const [area,key] of [[1,'frostWolverine'],[3,'frostBear']]){
  const {g,e}=frostRoomWith(area,key);g.p.x=e.x-140;
  const seen=new Set();
  for(let i=0;i<900;i++){
   g.input.x=0;g.tick();const a=e[key];if(a.move)seen.add(a.move.id);
   if(!['rising','spring'].includes(a.move?.id))assert.equal(e.y,e.floorY,key+' off the trail at tick '+i+' during '+(a.move?.id??a.state));
  }
  assert(seen.size>=2,key+' used several moves: '+[...seen]);
 }
});
test('Frostspire critters are drawn at one fixed size, the wolverine well under Reina',()=>{
 const {FROST_WOLVERINE,FROST_BEAR}=frostCritters();
 assert(FROST_WOLVERINE.drawHeight<=80&&FROST_WOLVERINE.drawHeight*2<166);
 assert.equal(FROST_BEAR.drawHeight,150);
});
test('the polar bear keeps charging through a light hit but a poise break staggers it',()=>{
 const {FROST_BEAR}=frostCritters();
 const {g,e}=frostRoomWith(3,'frostBear');const b=e.frostBear;
 b.state='hostile';b.ready=0;g.p.x=e.x-420;
 let started=false;
 for(let i=0;i<120&&!started;i++){g.tick();started=b.move?.id==='charge'&&g.frame-b.move.start>=FROST_BEAR.charge.tell+2;}
 assert(started,'bear starts a charge');
 const x0=e.x;e.stagger=g.frame+10;g.tick();g.tick();
 assert.equal(b.move?.id,'charge');assert(Math.abs(e.x-x0)>15,'still moving');
 b.move=null;b.poise=0;
 g.applyDamage(e,FROST_BEAR.stagger.limit+1,100,1,'Test',0,'normal',0,g.p);
 assert(b.brokenUntil>g.frame);
});
test('poses follow the move phase instead of moving the body',()=>{
 const {frostCritterPose,FROST_BEAR}=frostCritters();
 const {g,e}=frostRoomWith(3,'frostBear');const b=e.frostBear;
 b.move={id:'slam',start:g.frame,dir:-1,hit:false,hits:0,origin:e.x,tell:FROST_BEAR.slam.tell};b.state='attack';
 const rest=frostCritterPose(g,{...e,frostBear:{...b,move:null,state:'hostile'}});
 g.frame+=FROST_BEAR.slam.tell-1;const reared=frostCritterPose(g,e);
 assert(reared.rot<-.3&&Math.abs(rest.rot)<.05,'rears up during the slam tell');
 const y=e.y;frostCritterPose(g,e);assert.equal(e.y,y);
});

test('critter sheets are cut per frame: nine wolverine rows, ten bear rows, one scale each',()=>{
 const {FROST_ATLAS,FROST_WOLVERINE,FROST_BEAR}=context.gladeAPI;
 assert.equal(FROST_ATLAS.wolverine.frames.length,9);assert.equal(FROST_ATLAS.bear.frames.length,10);
 for(const sheet of [FROST_ATLAS.wolverine,FROST_ATLAS.bear])for(const row of sheet.frames){assert.equal(row.length,6);for(const f of row)assert(f[2]>30&&f[3]>30);}
 assert(Math.abs(FROST_ATLAS.wolverine.frames[0][0][3]*FROST_ATLAS.wolverine.scale-FROST_WOLVERINE.drawHeight)<1);
 assert(Math.abs(FROST_ATLAS.bear.frames[0][0][3]*FROST_ATLAS.bear.scale-FROST_BEAR.drawHeight)<1);
});
test('a wolverine hit only lands once its claws reach Reina',()=>{
 const {FROST_WOLVERINE}=context.gladeAPI;
 const {g,e}=frostRoomWith(1,'frostWolverine');const a=e.frostWolverine,p=g.p;
 a.burrowed=false;a.state='stalk';p.x=e.x-210;let hitGap=null;const hp=p.hp;
 a.move={id:'lunge',start:g.frame,dir:-1,hit:false,hits:0,origin:e.x,tell:FROST_WOLVERINE.lunge.tell};a.state='attack';
 g.options.heroHP=false;
 for(let i=0;i<40&&hitGap===null;i++){g.tick();if(p.hp<hp)hitGap=Math.abs(p.x-e.x);}
 assert(hitGap!==null,'lunge connects after closing in');assert(hitGap<=FROST_WOLVERINE.reach.lunge+12,'hit from '+hitGap);
});
test('the polar bear holds Reina at its jaws until she mashes free',()=>{
 const {FROST_BEAR}=context.gladeAPI;
 for(const mash of [true,false]){
  const {g,e}=frostRoomWith(3,'frostBear');const b=e.frostBear,p=g.p;g.options.heroHP=false;
  b.state='hostile';p.x=e.x-130;e.face=-1;
  b.move={id:'grab',start:g.frame,dir:-1,hit:false,hits:0,origin:e.x,tell:FROST_BEAR.grab.tell};b.state='attack';
  for(let i=0;i<FROST_BEAR.grab.tell+3;i++)g.tick();
  assert(g.ruins.bearHold,'grabbed');
  g.input.x=1;g.tick();assert(Math.abs(p.x-(e.x+e.face*FROST_BEAR.hold.offset))<1,'held in front of the bear');
  if(mash){for(let i=0;i<FROST_BEAR.hold.presses;i++){g.actionInput('attack',true);g.actionInput('attack',false);}g.tick();
   assert.equal(g.ruins.bearHold.phase,'escape');for(let i=0;i<FROST_BEAR.hold.exit;i++)g.tick();
   assert.equal(g.ruins.bearHold,null);assert(!(p.down>g.frame+10),'she breaks free on her feet');}
  else{const hp=p.hp;for(let i=0;i<200&&g.ruins.bearHold;i++)g.tick();
   assert.equal(g.ruins.bearHold,null);assert(p.hp<hp,'gnawed');assert(p.down>g.frame,'thrown down');}
 }
});

test('critter frame tables match the sheet images they cut from',()=>{
 const {FROST_ATLAS}=context.gladeAPI;
 for(const [name,sheet] of Object.entries(FROST_ATLAS)){
  const png=fs.readFileSync(path.join(__dirname,'../dist/assets/frost-'+name+'-atlas.png'));
  const size=[png.readUInt32BE(16),png.readUInt32BE(20)];
  assert.equal(sheet.size.join('x'),size.join('x'),name+' sheet was replaced: re-measure its frame table');
  const right=Math.max(...sheet.frames.flat().map(f=>f[0]+f[2])),bottom=Math.max(...sheet.frames.flat().map(f=>f[1]+f[3]));
  assert(right<=size[0]&&bottom<=size[1]&&right>size[0]*.9&&bottom>size[1]*.9,name+' frames do not cover the sheet');
 }
});

test('the polar bear stays fully on screen and stops its charge once it hits',()=>{
 const {FROST_BEAR}=context.gladeAPI;
 const {g,e}=frostRoomWith(3,'frostBear');const b=e.frostBear,p=g.p;g.options.heroHP=true;
 b.state='hostile';p.x=e.x-300;e.face=-1;
 b.move={id:'charge',start:g.frame,dir:-1,hit:false,hits:0,origin:e.x,tell:FROST_BEAR.charge.tell};b.state='attack';
 let hitAt=null,x=null;
 for(let i=0;i<200;i++){g.tick();assert(e.x>=MARSH_W+100,'bear body left the screen at x '+(e.x-MARSH_W));
  if(b.move?.hit&&hitAt===null){hitAt=i;x=e.x;}}
 assert(hitAt!==null,'charge connects');
});

test('Reina plays her rest animation after 3 seconds still, and input cuts it off',()=>{
 const {heroKey,REINA_REST,art}=context.gladeAPI;
 const g=new Glade({start:'glade',gem:'normal',gemTime:'unlimited'});
 g.enemies=()=>[];g.input.x=0;
 const pose=()=>heroKey(g);
 // no rest art yet: she just idles
 for(let i=0;i<REINA_REST.delay+20;i++){g.frame++;assert.equal(pose(),'idle');}
 // with rest art: it starts after the delay and runs through every drawing
 const saved={};for(let i=0;i<REINA_REST.frames;i++){saved[i]=art.normal['rest'+i];art.normal['rest'+i]=art.normal.idle;}
 try{
  g.frame+=1000;pose();                 // a gap resets the clock
  const seen=[];
  for(let i=0;i<REINA_REST.delay+REINA_REST.frames*REINA_REST.hold+10;i++){g.frame++;seen.push(pose());}
  assert.equal(seen[REINA_REST.delay-2],'idle');
  assert.equal(seen[REINA_REST.delay],'rest0');
  assert(seen.includes('rest'+(REINA_REST.frames-1)));
  assert.equal(seen.at(-1),'idle');
  // pressing a direction (or a foe coming close) resets it
  g.frame++;g.input.x=1;pose();g.input.x=0;
  for(let i=0;i<REINA_REST.delay-1;i++){g.frame++;assert.equal(pose(),'idle');}
  g.enemies=()=>[{hp:10,x:g.p.x+100}];
  for(let i=0;i<REINA_REST.delay+40;i++){g.frame++;assert.equal(pose(),'idle');}
 }finally{for(let i=0;i<REINA_REST.frames;i++){if(saved[i]===undefined)delete art.normal['rest'+i];else art.normal['rest'+i]=saved[i];}}
});

function withFakeArt(form,keys,fn){
 const {art}=context.gladeAPI,saved={};
 for(const k of keys){saved[k]=art[form][k];art[form][k]=art[form].idle??art.normal.idle;}
 try{fn();}finally{for(const k of keys){if(saved[k]===undefined)delete art[form][k];else art[form][k]=saved[k];}}
}
test('activating a gem plays its transformation when the art exists; input cuts it off',()=>{
 const {heroKey,REINA_TRANSFORM}=context.gladeAPI;
 const g=new Glade({start:'glade',gem:'normal',gemTime:'unlimited'});g.enemies=()=>[];
 // no art yet: the switch is instant, exactly as before
 g.activate('fire');assert.equal(g.p.transform,null);
 g.activate('normal');
 const keys=[...Array(24)].map((_,i)=>'activate'+i);
 withFakeArt('fire',keys,()=>{
  g.activate('fire');assert.equal(g.p.transform?.kind,'activate');
  assert.equal(heroKey(g),'activate0');
  g.frame+=REINA_TRANSFORM.activate.hold*5;assert.equal(heroKey(g),'activate5');
  const hp=g.p.hp;g.applyDamage('hero',10,100,1,'Test',0,'normal',0,null);assert.equal(g.p.hp,hp,'no damage mid-transformation');
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.equal(g.p.transform,null,'any input cuts it off');
 });
});
test('the gem running out plays the old form\'s revert',()=>{
 const {heroKey}=context.gladeAPI;
 const g=new Glade({start:'glade',gem:'normal',gemTime:'unlimited'});g.enemies=()=>[];
 g.activate('ice');
 withFakeArt('ice',[...Array(12)].map((_,i)=>'revert'+i),()=>{
  g.activate('normal');
  assert.equal(g.p.transform?.kind,'revert');assert.equal(g.p.transform.form,'ice');
  assert.equal(heroKey(g),'revert0');
  g.input.x=1;assert.notEqual(heroKey(g),'revert0');assert.equal(g.p.transform,null);
 });
});
test('a drawn sneeze steps through tickle, inhale, sneeze and recovery',()=>{
 const {sneezeFrame,SNEEZE}=context.gladeAPI;
 const g=new Glade({start:'glade',gem:'normal',gemTime:'unlimited'});
 g.p.sneeze={phase:'sneeze',start:g.frame,until:g.frame+SNEEZE.duration};
 assert.equal(sneezeFrame(g,'normal'),null,'no sneeze art yet');
 withFakeArt('normal',[...Array(12)].map((_,i)=>'sneeze'+i),()=>{
  const at=a=>{g.frame=g.p.sneeze.start+a;return sneezeFrame(g,'normal');};
  assert.equal(at(0),'sneeze0');
  assert.equal(at(SNEEZE.tickle),'sneeze4');
  assert.equal(at(SNEEZE.tickle+SNEEZE.inhale),'sneeze7');
  assert.equal(at(SNEEZE.duration-1),'sneeze11');
 });
});

test('The current jump atlas stays selected during the double jump spin and descent in both directions',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const saved=art[form];
  try{
   art[form]={stage23Moves:{jump:{frames:12}}};
   for(let i=0;i<12;i++)art[form]['stage23_jump_'+i]={image:{width:226,height:339},px:104,py:280,exact:true,scale:.75,support:[[104,280]]};
   for(const face of [-1,1]){
    const g=practice(form,650);
    g.p.face=face;g.command('jump');ticks(g,20);g.command('jump');
    for(let i=0;i<24;i++){
     const q=heroPlacement(g,0);
     assert.equal(q.pose,'stage23_jump_6',form+' spin '+i);
     assert.equal(q.key.image,art[form].stage23_jump_6.image);
     assert.equal(q.key.px,104);assert.equal(q.mirror,face<0);
     assert(Math.abs((q.key.py-280)*q.key.scale+67)<1e-5);
     g.tick();
    }
    while(g.p.y>1&&g.frame<140){
     assert.match(heroPlacement(g,0).pose,/^stage23_jump_[3-9]$/,form+' descent');g.tick();
    }
   }
  }finally{art[form]=saved;}
 }
});

test('Factions enemies sit out the story levels, and Treetops and the Ruins get their new enemies',()=>{
 const glade=new Glade({start:'entry',ai:'idle',factions:false});
 assert(glade.factionsHeld());assert.equal(glade.t.hp,0);assert.equal(glade.d.hp,0);
 assert(!glade.enemies().some(actor=>actor===glade.t||actor===glade.d));
 assert(glade.enemies().some(actor=>actor.hp>0),'the glade keeps its insects');
 const practice=new Glade({start:'arena',ai:'idle'});
 assert(!practice.factionsHeld()&&practice.enemies().includes(practice.t)&&practice.enemies().includes(practice.d),'tests and ?factions=1 still get them');
 const crown=new Glade({start:'treetops',treetopsArea:2,ai:'idle',factions:false});
 assert.equal(crown.ruins.terrorEnemies.length,0);
 assert.equal(crown.d.kestrel.variant,'treetops');
 assert.equal(vm.runInNewContext('kestrelName',context)(crown.d),'Treetops Kestrel');
 for(const area of [0,3]){
  const treetops=new Glade({start:'treetops',treetopsArea:area,ai:'idle',factions:false});
  assert.equal(treetops.d.kestrel.variant,'treetops');
 }
 const seen=new Set();
 for(let i=0;i<40;i++){
  const ruins=new Glade({start:'ruins',ai:'idle',factions:false,spiritMix:'random'});
  ruins.ruins.enter(ruins,7);
  for(const lantern of ruins.ruins.lanterns)seen.add(lantern.type);
  ruins.ruins.enter(ruins,11);
  assert.equal(ruins.ruins.lanterns[0].type,'hollow');
 }
 assert(['fire','ice','storm','earth'].every(type=>seen.has(type)),'lanterns draw a mix of elements');
 const snakes=new Glade({start:'ruins',ai:'idle'});
 snakes.ruins.enter(snakes,1);
 assert(snakes.ruins.snakes.length>0,'venom snakes in the Overgrown Ruins');
});

test('Windcutter consumes wind and rests below twenty for 120 frames',()=>{
 const {updateWindcutter}=vm.runInNewContext('({updateWindcutter})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'live'}),e=g.d,a=e.windcutter;
 a.wind=10;updateWindcutter(g,e);assert.equal(a.phase,'rest');const at=a.at;
 g.frame=at+119;updateWindcutter(g,e);assert.equal(a.phase,'rest');assert(a.wind<100);
 g.frame=at+120;updateWindcutter(g,e);assert.equal(a.wind,100);assert.equal(a.phase,'hover');
});
test('Windcutter Earth damage is double, heavy hits ground it, grounded damage is 1.5x',()=>{
 const {windcutterGrounded}=vm.runInNewContext('({windcutterGrounded})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'}),e=g.d;
 g.applyDamage(e,5,0,1,'Earth test',0,'earth',0,{earthMove:true});assert.equal(e.hp,42);assert.equal(e.windcutter.phase,'crash');
 assert(windcutterGrounded(g,e));assert.equal(e.windcutter.groundUntil,g.frame+180);
 g.applyDamage(e,4,0,1,'Normal test',0,'normal');assert.equal(e.hp,36);
 const m=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'});m.applyDamage(m.d,5,0,1,'Powered arrow',0,'normal',0,{charged:true});assert(windcutterGrounded(m,m.d));
 const storm=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'});storm.applyDamage(storm.d,10,0,1,'Lightning',0,'lightning');assert.equal(storm.d.hp,47);assert.equal(storm.d.windcutter.charge,true);
});
test('Windcutter timed dodge rides a blast forward by 250 pixels without damage',()=>{
 const {windcutterTickProjectiles,windcutterTickMotion}=vm.runInNewContext('({windcutterTickProjectiles,windcutterTickMotion})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'}),e=g.d,p=g.p;Object.assign(p,{x:1600,y:0,face:1});
 e.windcutter.projectiles=[{id:'blast',x:p.x+40,y:60,dir:-1,vx:-12,vy:0,age:0,life:100,hit:0}];g.windcutterDodgeAge=()=>3;
 windcutterTickProjectiles(g,e);assert.equal(p.windMotion.kind,'ride');assert.equal(p.hp,100);
 for(let i=0;i<20;i++){g.frame++;windcutterTickMotion(g);}
 assert.equal(Math.round(p.x),1850);assert.equal(p.windMotion,null);
});
test('Windcutter sword contact cuts a crescent and Ice freezes a crescent',()=>{
 const {windcutterTickProjectiles}=vm.runInNewContext('({windcutterTickProjectiles})',context);
 for(const form of ['normal','ice']){
  const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle',gem:form}),e=g.d,p=g.p;Object.assign(p,{x:1600,y:0,face:1});
  e.windcutter.projectiles=[{id:'crescent',x:p.x+78,y:80,dir:-1,vx:-8,vy:0,age:0,life:100,radius:35,damage:12}];g.windcutterSword=()=>true;
  windcutterTickProjectiles(g,e);
  if(form==='ice')assert.equal(e.windcutter.projectiles[0].id,'frozen');
  else {assert.equal(e.windcutter.projectiles.length,0);assert(e.windcutter.events.some(v=>v.name==='split-crescent'));}
  assert.equal(p.hp,100);
 }
});
test('Windcutter refuses a blast by a gap or during a Kestrel warning',()=>{
 const {windcutterStart,windcutterGapSafe}=vm.runInNewContext('({windcutterStart,windcutterGapSafe})',context);
 const g=new Glade({start:'treetops',treetopsArea:6,ai:'idle'}),e=g.enemies().find(x=>x.windcutter),bird=g.d;
 g.p.x=1120+125;g.p.y=0;g.p.face=-1;e.x=1120+65;
 assert(!windcutterGapSafe(g,e));assert.equal(windcutterStart(g,e,'blast'),null);
 g.p.x=1120+40;e.x=1120+600;g.p.face=1;bird.kestrel.move={id:'flyby',phase:'warning'};bird.kestrel.phase='warning';
 assert.equal(windcutterStart(g,e,'crescent'),null);
 assert.equal(g.enemies().filter(x=>x.windcutter).length,1);
});
test('Windcutter blast reflects Fire and deflects regular arrows, but powered arrows pass',()=>{
 const {windcutterProjectile}=vm.runInNewContext('({windcutterProjectile})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'}),e=g.d;
 e.windcutter.projectiles=[{id:'blast',x:1600,y:65,dir:-1,vx:-12,age:1,life:100}];
 const regular={x:1565,y:65,dir:1,speed:720,form:'normal',name:'Arrow',charged:false,life:45};
 assert(windcutterProjectile(g,regular));assert.equal(regular.life,0);
 const powered={...regular,charged:true,life:45};assert.equal(windcutterProjectile(g,powered),false);assert.equal(powered.life,45);
 const fire={...regular,charged:false,form:'fire',damage:10,life:45};assert(windcutterProjectile(g,fire));
 assert(e.windcutter.projectiles.some(q=>q.id==='reflected'&&q.damage===10));
});
test('Windcutter charged crescent uses 1.5x damage and consumes its charge; double costs forty wind',()=>{
 const {windcutterStart,windcutterSpawn}=vm.runInNewContext('({windcutterStart,windcutterSpawn})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle'}),e=g.d,a=e.windcutter;a.charge=true;
 const m=windcutterStart(g,e,'crescent');assert(m.double);assert.equal(a.wind,60);
 const q=windcutterSpawn(g,e,m,'crescent');assert.equal(q.damage,18);assert.equal(q.radius,70);assert.equal(a.charge,false);
 const q2=windcutterSpawn(g,e,m,'crescent');assert.equal(q2.damage,12);
});
test('Duskrise Skygate Road spawns one Windcutter with the shared AI adapter',()=>{
 const {DuskriseCliffs,makeDuskriseRamEncounter}=vm.runInNewContext('({DuskriseCliffs,makeDuskriseRamEncounter})',context);
 const g=new DuskriseCliffs(makeDuskriseRamEncounter,5);const birds=g.pack.filter(e=>e.actor.windcutter);
 assert.equal(birds.length,1);for(let f=0;f<80;f++)g.tick(1/60,{});
 assert(birds[0].engine.frame>0);
});
test('Windcutter crescent counter works with an actual Normal combo press at game speed',()=>{
 const {windcutterSpawn}=vm.runInNewContext('({windcutterSpawn})',context);
 const g=new Glade({start:'arena',practiceEnemy:'windcutter',ai:'idle',gem:'normal'}),e=g.d;
 Object.assign(g.p,{x:1530,y:0,face:1});Object.assign(e,{x:1740,y:72,face:-1});windcutterSpawn(g,e,{dir:-1},'crescent');
 g.actionInput('attack',true);g.actionInput('attack',false);ticks(g,35);
 assert.equal(g.p.hp,100);assert(e.windcutter.events.some(v=>v.name==='split-crescent'));
});

test('Wingcutter combat atlas uses approved emerald concept with twelve drawings in every move',()=>{
 const dir=path.join(__dirname,'../dist/assets/windcutter');
 const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 assert.equal(m.displayName,'Wingcutter'); assert.equal(m.concept,'concept-wingcutter.png');
 assert(fs.existsSync(path.join(dir,m.concept))); assert.equal(Object.keys(m.moves).length,28);
 for(const move of Object.values(m.moves)){
  assert.equal(move.frames,12);assert.equal(move.cols,6);
  assert(fs.existsSync(path.join(dir,move.file)));
 }
 assert(m.projectiles.wingtip); assert(html.includes('>Wingcutter</option>'));
});

test('Frostspire high passes have ice spirits that act and can be fought',()=>{
 const g=new Glade({start:'frost',frostArea:7,ai:'live'});
 assert.equal(g.ruins.areaInfo.name,'Razorback Ridge');
 assert.equal(g.ruins.spirits.length,1);assert.equal(g.ruins.spirits[0].spirit.spec.name,'Ice Spirit');
 assert(g.enemies().includes(g.ruins.spirits[0]));
 const hp=g.ruins.spirits[0].hp;for(let i=0;i<240;i++)g.tick();
 assert(g.ruins.spirits[0].spirit.state,'the spirit AI runs in Frostspire');
 g.ruins.enter(g,12);assert.equal(g.ruins.areaInfo.name,'The Fallen Warden');assert.equal(g.ruins.spirits.length,2);
 g.ruins.enter(g,1);assert.equal(g.ruins.spirits.length,0);
});
vm.runInNewContext('Object.assign(this.marshAPI,{COLOSSUS_HOLD,colossusHoldBehind,colossusBiteCycle});',context);
test('Maul pin lands the jaws on her chest, bites with open-then-shut jaws, and releases her where she lies',()=>{
 const {COLOSSUS_HOLD,colossusHoldBehind,colossusBiteCycle}=context.marshAPI;
 const [g,e]=marshFight();
 assert.ok(startColossusAttack(g,e,'maul'));marshTicks(g,28);
 const hold=g.ruins.crocHold;assert.equal(hold.mode,'pin');
 marshTicks(g,COLOSSUS_HOLD.plunge);
 assert.equal(Math.round((g.p.x-e.x)*e.face),COLOSSUS_HOLD.chest,'her chest is inside the jaws');
 assert.ok(colossusHoldBehind(g),'drawn under the crocodile while pinned');
 assert.equal(colossusBiteCycle(5).open,true);assert.equal(colossusBiteCycle(34).open,true);
 assert.equal(colossusBiteCycle(40).open,false);assert.ok(colossusBiteCycle(41).shake>0);
 const x=g.p.x;marshTicks(g,130);
 assert.equal(g.ruins.crocHold,null);assert.ok(g.p.down>g.frame,'she gets up from the ground');
 assert.equal(g.p.vy,0,'no launch into the air');assert.ok(g.p.y<2);assert.ok(Math.abs(g.p.x-x)<40);
});
test('Death Roll: caught under the jaws, then turning in front of the crocodile; pinned damage numbers stay near her',()=>{
 const {COLOSSUS_HOLD,colossusHoldBehind}=context.marshAPI;
 const [g,e]=marshFight();g.p.hp=49;marshTicks(g,300);
 assert.ok(startColossusAttack(g,e,'roll'));marshTicks(g,36);
 assert.equal(g.ruins.crocHold.mode,'roll');assert.ok(colossusHoldBehind(g));
 marshTicks(g,COLOSSUS_HOLD.rollAt+2);assert.equal(colossusHoldBehind(g),false);
 const [h,f]=marshFight();assert.ok(startColossusAttack(h,f,'maul'));marshTicks(h,40);
 const n=h.effects.find(q=>q.kind==='number'&&q.which==='hero');
 assert.ok(n&&n.height<80,'number sits just above the pinned Reina');
});

function reviewWolverine(form='normal',dir=1,gap=65){
 const {g,e}=frostRoomWith(1,'frostWolverine'),p=g.p,a=e.frostWolverine;
 g.options.ai='idle';g.options.heroHP=false;g.ruins.protected=0;
 g.extraFrostWolverines=[];g.extraGuards=[];g.d=e;
 // Initialize each form through the real constructor instead of a sprite override.
 if(form!=='normal'){
  const other=new Glade({start:'frost',frostArea:1,gem:form,gemTime:'unlimited',ai:'idle',heroHP:false});
  other.sound=()=>{};other.ruins.protected=0;
  const wolf=other.enemies().find(t=>t.frostWolverine);
  other.extraFrostWolverines=[];other.extraGuards=[];other.d=wolf;
  return place(other,wolf);
 }
 return place(g,e);
 function place(g,e){
  const p=g.p,a=e.frostWolverine,x=510;
  Object.assign(e,{x:MARSH_W+x,y:g.ruins.h(x),floorY:g.ruins.h(x),face:dir,recoil:0,stagger:0,down:0});
  Object.assign(p,{x:e.x+dir*gap,y:g.ruins.h(x+dir*gap),floorY:g.ruins.h(x+dir*gap),face:-dir,recoil:0,vy:0,speed:0,down:0,stagger:0,move:null,transform:null});
  a.burrowed=false;a.state='stalk';a.ready=g.frame+10000;
  return {g,e,p,a};
 }
}
test('Wolverine attack phases select every intended impact drawing and keep the chosen facing',()=>{
 const {wolverineCel,beginFrostMove,FROST_WOLVERINE:c}=context.gladeAPI;
 for(const dir of [-1,1])for(const [name,delay,cel] of [['erupt',c.burrow.shake+4,6],['hamstring',c.hamstring.tell+2,6],['rising',c.rising.tell+2,6],['rake',c.rake.tell+2,5],['spring',c.spring.tell+4,6]]){
  const {g,e,a}=reviewWolverine('normal',dir,65);beginFrostMove(e,name,g.frame,dir);
  g.frame+=delay;assert.equal(wolverineCel(g,e).frame,cel,name);
  if(name==='rake'){g.frame+=7;assert.equal(wolverineCel(g,e).frame,7);g.frame+=7;assert.equal(wolverineCel(g,e).frame,9);}
 }
 for(const dir of [-1,1])for(const id of ['lunge','spring']){
  const {g,e,p}=reviewWolverine('normal',dir,id==='lunge'?200:165);beginFrostMove(e,id,g.frame,dir);
  let hit=false;
  for(let i=0;i<44;i++){g.tick();if(e.frostWolverine.move?.hitAt===g.frame){hit=true;assert.equal(wolverineCel(g,e).frame,6);assert.equal(e.face,dir);break;}}
  assert(hit,id+' hits during its active phase');
 }
});
test('Wolverine latch uses a real single-owner paired hold, all forms, both facings, and two release cels',()=>{
 const {wolverineCel,beginFrostMove,FROST_WOLVERINE:c}=context.gladeAPI;
 for(const [i,form] of ['normal','fire','ice','storm','magnetic','earth'].entries()){
  const dir=i%2?1:-1,{g,e,p}=reviewWolverine(form,dir);assert.equal(g.currentGem(),form);
  beginFrostMove(e,'latch',g.frame,dir);
  for(let t=0;t<22&&!g.ruins.wolverineHold;t++)g.tick();
  const h=g.ruins.wolverineHold;assert(h,form+' latch');assert.equal(h.e,e);
  const x=p.x,seen=new Set();g.input.x=dir;
  for(let t=0;t<100&&g.ruins.wolverineHold;t++){
   const cel=wolverineCel(g,e);assert(cel.paired);assert.equal(cel.name,'latch-'+form);seen.add(cel.frame);
   assert(Math.abs(p.x-e.x-dir*c.latch.offset)<.01);assert.equal(p.x,x);
   assert.equal(g.playerMove('combo'),false);
   if(i%2&&t===24)for(let q=0;q<h.need;q++){g.actionInput('attack',true);g.actionInput('attack',false);}
   g.tick();
  }
  assert.equal(g.ruins.wolverineHold,null);assert(seen.has(10)&&seen.has(11));assert.equal(h.bites,i%2?2:4);
  assert(!wolverineCel(g,e).paired);
 }
});
test('Wolverine latch misses and interrupted holds never hide or trap Reina',()=>{
 const {beginFrostMove,wolverineCel}=context.gladeAPI;
 for(const kind of ['far','guard','dodge','freeze','defeat']){
  const {g,e,p}=reviewWolverine('normal',1,kind==='far'?220:65);
  if(kind==='guard')g.input.guard=true;
  if(kind==='dodge')g.playerMove('dodge');
  beginFrostMove(e,'latch',g.frame,1);
  for(let t=0;t<16;t++)g.tick();
  if(kind==='guard'){assert(g.ruins.wolverineHold);assert(wolverineCel(g,e).paired);continue;}
  if(kind==='freeze'||kind==='defeat'){
   assert(g.ruins.wolverineHold,kind);if(kind==='freeze')e.frozenUntil=g.frame+30;else e.hp=0;g.tick();
  }
  assert.equal(g.ruins.wolverineHold,null,kind);assert(!wolverineCel(g,e).paired);
 }
});
test('Wolverine walk animation uses actual travelled distance and stops advancing when stationary',()=>{
 const {wolverineCel}=context.gladeAPI,{g,e,a}=reviewWolverine('normal',1,370);
 g.options.heroHP=true;g.options.ai='live';a.ready=0;
 const cels=new Set();
 for(let i=0;i<25;i++){g.tick();const pose=wolverineCel(g,e);if(pose.name==='walk')cels.add(pose.frame);}
 assert(cels.size>=5,'gait advances without rendering');
 g.options.ai='idle';a.move=null;g.tick();g.tick();assert.equal(wolverineCel(g,e).name,'idle');
});
test('Polar Bear maul draws each bite, and both exit paths before returning control in all six forms',()=>{
 const {FROST_BEAR:c,beginFrostMove,frostCritterArtFrame,frostReinaInPairedSheet}=context.gladeAPI;
 const previous=art.frost;art.frost={...previous};
 try{
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
   const key='bearMaul'+form[0].toUpperCase()+form.slice(1);art.frost[key]={image:{form}};
   for(const dir of [-1,1])for(const escape of [true,false]){
    const g=new Glade({start:'frost',frostArea:3,gem:form,gemTime:'unlimited',ai:'idle'});
    const e=g.enemies().find(t=>t.frostBear),p=g.p;g.options.heroHP=false;
    e.x=MARSH_W+560;p.x=e.x+dir*125;p.y=e.y;p.floorY=e.floorY;
    beginFrostMove(e,'grab',g.frame,dir);
    for(let i=0;i<c.grab.tell;i++)g.tick();
    const hold=g.ruins.bearHold;assert(hold,form);
    const cels=new Set(),bites=[];let prev=0;
    for(let i=0;i<210&&g.ruins.bearHold;i++){
     const selected=frostCritterArtFrame(g,e);assert.equal(selected.image.form,form);assert(frostReinaInPairedSheet(g));
     cels.add(selected.frame);
     if(hold.bites!==prev){prev=hold.bites;bites.push(selected.frame);}
     if(escape&&g.frame-hold.at===48){
      // Unique input also counts as a mash, rather than invoking a level power.
      for(let j=0;j<hold.need;j++){g.actionInput('unique',true);g.actionInput('unique',false);}
     }
     g.tick();
    }
    assert(!g.ruins.bearHold);assert(!frostReinaInPairedSheet(g));
    assert.equal(hold.need,form==='fire'?10:18);
    assert([0,1,2,3].every(n=>cels.has(n)));
    assert(escape?[16,17,18,19].every(n=>cels.has(n)):[20,21,22,23].every(n=>cels.has(n)));
    assert.deepEqual(bites,escape?[6]:[6,12,6,12]);
    assert.equal(p.face,-dir);assert.equal(p.down>g.frame,!escape);
   }
  }
 }finally{art.frost=previous;}
});

test('Polar Bear strikes and ground impact are drawn at the simulation hit events, with a locked facing',()=>{
 const {FROST_BEAR:c,beginFrostMove,frostCritterArtFrame,tickFrostBear}=context.gladeAPI;
 const previous=art.frost;art.frost={...previous};
 for(const k of ['Swipe','Double','Slam','SlamFx','ChargeStart','ChargeRun','ChargeStop','ChargeStopFx','GrabMiss','Stagger','Idle','Walk','Stun'])art.frost['bear'+k]={image:{k}};
 try{
  for(const [id,expected] of [['swipe',[6]],['double',[4,7]],['slam',[8,8]]]){
   const {g,e}=frostRoomWith(3,'frostBear');g.options.ai='idle';g.p.x=e.x+100;g.p.y=e.y;g.p.floorY=e.floorY;
   const hits=[];g.applyDamage=(which,raw,force,dir,move)=>{hits.push({dir,frame:frostCritterArtFrame(g,e).frame,move});return true;};
   beginFrostMove(e,id,g.frame,1);
   for(let i=0;i<110&&e.frostBear.move;i++){g.frame++;tickFrostBear(g,e);}
   assert.deepEqual(hits.map(h=>h.frame),expected,id);assert(hits.every(h=>h.dir===1));
  }
  // Direction remains locked after Reina crosses behind the bear.
  const {g,e}=frostRoomWith(3,'frostBear');g.p.x=e.x-145;g.p.y=e.y;g.p.floorY=e.floorY;
  let hits=0;g.applyDamage=()=>{hits++;return true;};beginFrostMove(e,'swipe',g.frame,1);
  for(let i=0;i<50;i++){g.frame++;tickFrostBear(g,e);}
  assert.equal(hits,0);assert.equal(e.face,1);
 }finally{art.frost=previous;}
});

test('Polar Bear walk and charge cels advance with real stride distance, then stop on impact',()=>{
 const {FROST_BEAR:c,beginFrostMove,frostBeastMove,frostCritterArtFrame,tickFrostBear}=context.gladeAPI;
 const previous=art.frost;art.frost={...previous};
 for(const k of ['Walk','Idle','ChargeStart','ChargeRun','ChargeStop','ChargeStopFx','Stun'])art.frost['bear'+k]={image:{k}};
 try{
  const {g,e}=frostRoomWith(3,'frostBear');g.options.ai='idle';e.x=MARSH_W+350;e.frostBear.state='hostile';
  const seen=new Set();
  for(let i=0;i<65;i++){g.frame++;frostBeastMove(g,e,120);const s=frostCritterArtFrame(g,e);assert.equal(s.name,'walk');seen.add(s.frame);}
  assert.equal(seen.size,12);g.frame++;assert.equal(frostCritterArtFrame(g,e).name,'idle');
  e.x=MARSH_W+350;g.p.x=e.x+250;g.p.y=e.y;g.p.floorY=e.floorY;
  beginFrostMove(e,'charge',g.frame,1);
  for(let i=0;i<80&&e.frostBear.move.stopAt===undefined;i++){g.frame++;tickFrostBear(g,e);}
  assert.equal(e.frostBear.move.stopAt,g.frame);const stop=frostCritterArtFrame(g,e);assert.equal(stop.name,'charge-stop');assert.equal(stop.frame,0);assert.equal(stop.overlay.frame,0);
  const x=e.x;g.frame++;tickFrostBear(g,e);assert.equal(e.x,x);
 }finally{art.frost=previous;}
});

test('Polar Bear wall collision plays its skid then stun, and a wall-side grab does not clip Reina',()=>{
 const {FROST_BEAR:c,beginFrostMove,frostCritterArtFrame,tickFrostBear}=context.gladeAPI;
 const previous=art.frost;art.frost={...previous};
 for(const k of ['ChargeStart','ChargeRun','ChargeStop','ChargeStopFx','Stun','GrabMiss'])art.frost['bear'+k]={image:{k}};
 try{
  for(const dir of [-1,1]){
   const {g,e}=frostRoomWith(3,'frostBear');g.options.ai='idle';
   e.x=dir===1?2*MARSH_W-104:MARSH_W+104;g.p.x=e.x-dir*250;g.p.y=e.y;
   beginFrostMove(e,'charge',g.frame,dir);
   for(let i=0;i<c.charge.tell;i++){g.frame++;tickFrostBear(g,e);}
   assert.equal(frostCritterArtFrame(g,e).name,'charge-stop');
   const x=e.x;for(let i=0;i<24;i++){g.frame++;tickFrostBear(g,e);}
   assert.equal(frostCritterArtFrame(g,e).name,'stun');assert.equal(e.x,x);
   e.frostBear.stunUntil=0;g.p.x=e.x+dir*60;g.p.y=e.y;g.p.down=0;
   beginFrostMove(e,'grab',g.frame,dir);
   for(let i=0;i<c.grab.tell+c.grab.active+1;i++){g.frame++;tickFrostBear(g,e);}
   assert(!g.ruins.bearHold);assert.equal(frostCritterArtFrame(g,e).name,'grab-miss');
  }
 }finally{art.frost=previous;}
});

test('Polar Bear claws cannot damage from the former extended legacy range',()=>{
 const {beginFrostMove,tickFrostBear}=context.gladeAPI;
 for(const id of ['swipe','double','slam']){
  const {g,e}=frostRoomWith(3,'frostBear');g.options.ai='idle';g.p.x=e.x+155;g.p.y=e.y;g.p.floorY=e.floorY;
  const hits=[];g.applyDamage=(who,raw,force,dir,move)=>{hits.push(move);return true;};
  beginFrostMove(e,id,g.frame,1);
  for(let i=0;i<90&&e.frostBear.move;i++){g.frame++;tickFrostBear(g,e);}
  // The slam's separate ground shockwave can travel farther than the paws.
  assert.deepEqual(hits,id==='slam'?['Slam shockwave']:[]);
 }
});

test('Opti-Eye atlas registers all phase cels without changing attack timing',()=>{
 const {optiEyeDrawing,OPTI_ATLAS}=vm.runInContext('({optiEyeDrawing,OPTI_ATLAS})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/opti-eye/manifest.json'),'utf8'));
 const old=OPTI_ATLAS.manifest;OPTI_ATLAS.manifest=manifest;
 try{
  assert.equal(manifest.pivot,'center');assert.equal(manifest.idleHeight*manifest.scale,68);
  for(const [id,def] of Object.entries(OPTI_ATTACKS)){
   const {g,e}=optiFixture(),spec=manifest.moves[id];const move=startOptiEyeMove(g,e,id),seen=new Set();
   for(let age=0;age<def.tell+def.active+def.recover;age++){
    g.frame=move.at+age;const d=optiEyeDrawing(g,e);
    assert.equal(d.name,id);seen.add(d.index);
    const range=age<def.tell?spec.tell:age<def.tell+def.active?spec.active:spec.recover;
    assert(d.index>=range[0]&&d.index<=range[1],id+' phase '+age);
    if(age===def.tell)assert.equal(d.index,spec.active[0]);
   }
   assert.equal(seen.size,spec.frames,id+' uses all drawings');
  }
 }finally{OPTI_ATLAS.manifest=old;}
});
test('Opti-Eye idle, flight, recoil, frozen lock, reopen and defeat have registered sequences',()=>{
 const {optiEyeDrawing}=vm.runInContext('({optiEyeDrawing})',context);
 const {g,e}=optiFixture(),a=e.optiEye;
 for(const [name,count,step,setup] of [
  ['idle',12,5,()=>{}],
  ['flight',12,3,f=>{a.flightAt=f;}],
  ['hurt',6,2,()=>{e.hurtAt=100;}],
  ['frozen',12,2,()=>{e.frozenUntil=145;a.freezeAt=100;}],
  ['reopen',12,1,()=>{a.reopenAt=100;}],
  ['defeat',12,4,()=>{e.hp=0;e.defeatAt=100;}]
 ]){
  const seen=new Set();Object.assign(e,{hp:e.max,flash:0,stagger:0,hurtAt:undefined,frozenUntil:0});Object.assign(a,{move:null,flightAt:undefined,reopenAt:undefined,freezeAt:undefined});
  // Frozen and defeat take 20 and 44 ticks, respectively; sample every tick.
  for(let age=0;age<(name==='frozen'?20:name==='defeat'?44:count*step);age++){
   g.frame=100+age;setup(g.frame);const d=optiEyeDrawing(g,e);assert.equal(d.name,name);seen.add(d.index);
  }
  assert.equal(seen.size,count,name);
 }
});
test('Opti-Eye renderer uses one centered scale and mirrors only the facing direction',()=>{
 const {OPTI_ATLAS,paintOptiEyeAtlas}=vm.runInContext('({OPTI_ATLAS,paintOptiEyeAtlas})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/opti-eye/manifest.json'),'utf8'));
 const old={...OPTI_ATLAS},im={};Object.assign(OPTI_ATLAS,{ready:true,manifest,images:{idle:im}});
 try{
  const {g,e}=optiFixture();g.frame=0;
  for(const face of [1,-1]){
   const calls=[],c={globalAlpha:1,save(){},restore(){},translate(...v){calls.push(['translate',...v])},scale(...v){calls.push(['scale',...v])},drawImage(...v){calls.push(['draw',...v])}};
   e.face=face;assert(paintOptiEyeAtlas(c,g,e,520,340,1));assert.deepEqual(calls[0],['translate',520,306]);assert.deepEqual(calls[1],['scale',face,1]);
   const draw=calls[2];assert.equal(draw[1],im);assert.equal(draw[6],-144*manifest.scale);assert.equal(draw[7],-144*manifest.scale);assert.equal(draw[8],288*manifest.scale);assert.equal(draw[9],288*manifest.scale);
  }
 }finally{Object.assign(OPTI_ATLAS,old);}
});

test('Flame Bird atlas uses each registered Hiyoku and Haneya phase, including all three volley releases',()=>{
 const {FLAME_BIRD,FLAME_BIRD_ATLAS,flameBirdDrawing,startFlameBirdAttack}=vm.runInContext('({FLAME_BIRD,FLAME_BIRD_ATLAS,flameBirdDrawing,startFlameBirdAttack})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/flame-bird/manifest.json'),'utf8')),old=FLAME_BIRD_ATLAS.manifest;
 FLAME_BIRD_ATLAS.manifest=manifest;
 try{
  for(const id of ['hiyoku','charged','haneya']){
   const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'live'}),e=g.d,a=e.flameBird,q=FLAME_BIRD[id],spec=manifest.moves[id];
   a.enteredAt=-999;g.p.x=1450;e.x=1750;
   assert(startFlameBirdAttack(g,e,id));const m=a.move,seen=new Set();
   const end=q.tell+(id==='haneya'?q.gap*(q.count-1):0)+q.recovery;
   for(let age=0;age<end;age++){
    g.frame=m.start+age;const d=flameBirdDrawing(g,e);assert.equal(d.name,id);seen.add(d.index);
    const active=id==='haneya'?q.gap*q.count:8;
    const range=age<q.tell?spec.tell:age<q.tell+active?spec.active:spec.recover;
    assert(d.index>=range[0]&&d.index<=range[1],id+' '+age);
    if(age===q.tell)assert.equal(d.index,spec.active[0]);
    if(id==='haneya'&&age>=q.tell&&age<q.tell+active&&(age-q.tell)%q.gap===0)
     assert.equal(d.index,spec.hits[(age-q.tell)/q.gap]);
   }
   assert.equal(seen.size,spec.frames,id);
  }
 }finally{FLAME_BIRD_ATLAS.manifest=old;}
});
test('Flame Bird flyover loops twelve passing drawings and finishes with recovery rather than resetting early',()=>{
 const {FLAME_BIRD,flameBirdDrawing}=vm.runInContext('({FLAME_BIRD,flameBirdDrawing})',context);
 const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'idle'}),e=g.d,a=e.flameBird,q=FLAME_BIRD.hifuri;
 const start=10,m=a.move={id:'hifuri',start,passAt:start+q.climb,endAt:start+q.climb+40};
 const seen=new Set();
 for(let i=0;i<q.climb;i++){g.frame=start+i;a.state='tell';const d=flameBirdDrawing(g,e);assert(d.index<6);seen.add(d.index);}
 assert.equal(seen.size,6);seen.clear();
 for(let i=0;i<36;i++){g.frame=m.passAt+i;a.state='pass';const d=flameBirdDrawing(g,e);assert(d.index>=6&&d.index<=17);seen.add(d.index);}
 assert.equal(seen.size,12);seen.clear();
 for(let i=1;i<=q.recovery;i++){g.frame=m.endAt+i;a.state='recover';const d=flameBirdDrawing(g,e);assert(d.index>=18&&d.index<=23);seen.add(d.index);}
 assert.equal(seen.size,6);
});
test('Flame Bird ice drop and defeat use the same simulation altitude and contact register, including high ledges',()=>{
 const {FLAME_BIRD_ATLAS,flameBirdAtlasFrame,flameBirdAnchorY,flameBirdGround,flameBirdSupport,updateFlameBird}=vm.runInContext('({FLAME_BIRD_ATLAS,flameBirdAtlasFrame,flameBirdAnchorY,flameBirdGround,flameBirdSupport,updateFlameBird})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/flame-bird/manifest.json'),'utf8')),old={...FLAME_BIRD_ATLAS};
 Object.assign(FLAME_BIRD_ATLAS,{ready:true,manifest,images:Object.fromEntries(Object.keys(manifest.moves).map(k=>[k,{}]))});
 try{
  const g=new Glade({start:'volcano',volcanoArea:5,ai:'idle'}),e=g.d;assert(e.flameBird);
  e.x=1120+330;e.y=205;e.vy=0;e.floorY=flameBirdSupport(g,e);assert(e.floorY>0&&e.floorY<e.y);
  flameBirdGround(g,e,150,true);const air=flameBirdAtlasFrame(g,e);
  assert.equal(air.name,'frozen');assert.equal(flameBirdAnchorY(e,air),477-e.y-45);
  for(let i=0;i<120;i++){g.frame++;updateFlameBird(g,e);}
  assert.equal(e.y,e.floorY);const ground=flameBirdAtlasFrame(g,e);
  assert.equal(ground.index,11);
  const bottom=flameBirdAnchorY(e,ground)+(ground.spec.groundY[ground.index]-manifest.baseline)*manifest.scale;
  assert(Math.abs(bottom-(477-e.floorY))<.001);
  e.hp=0;g.frame++;updateFlameBird(g,e);assert.equal(e.flameBird.landed,g.frame);
  assert.equal(flameBirdAtlasFrame(g,e).name,'defeat');
 }finally{Object.assign(FLAME_BIRD_ATLAS,old);}
});
test('Flame Bird post-strike swoop has separate dive, sustained glide and climb cels',()=>{
 const {FLAME_BIRD,flameBirdDrawing}=vm.runInContext('({FLAME_BIRD,flameBirdDrawing})',context);
 const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'idle'}),e=g.d,a=e.flameBird,q=FLAME_BIRD.swoop;
 a.move={id:'swoop',start:0};
 for(const [name,start,end] of [['dive',0,q.dive],['glide',q.dive,q.dive+q.hold],['climb',q.dive+q.hold,q.dive+q.hold+q.climb]]){
  const seen=new Set();for(let f=start;f<end;f++){g.frame=f;const d=flameBirdDrawing(g,e);assert.equal(d.name,name);seen.add(d.index);}
  assert.equal(seen.size,12);
 }
});
test('Flame Bird fire-wing effect uses an independent twelve-frame projectile registration',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/flame-bird/manifest.json'),'utf8')),wing=manifest.projectiles.wing;
 assert.equal(wing.frames,12);assert.equal(wing.cols,6);assert(wing.pivot.every((x,i)=>x>=0&&x<wing.cell[i]));
 assert(wing.referenceWidth>0&&wing.referenceWidth<wing.cell[0]);
 assert(fs.existsSync(path.join(__dirname,'../dist/assets/flame-bird',wing.file)));
});
test('Flame Bird charged-wing ground streak remains stationary and expires with finite draw coordinates',()=>{
 const {updateFlameShots}=vm.runInContext('({updateFlameShots})',context);
 const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'idle'}),e=g.d;
 g.p.x=1480;g.flameShots=[{kind:'wing',owner:e,x:1800,y:9,vx:60,vy:-120,charged:true,height:96,length:125,born:g.frame,damage:.13,force:560,hit:false}];
 updateFlameShots(g);
 const streak=g.flameShots.find(q=>q.kind==='streak');assert(streak);assert(Number.isFinite(streak.x));const x=streak.x;
 g.frame++;updateFlameShots(g);assert.equal(streak.x,x);assert(Number.isFinite(streak.x));
 g.frame=streak.until;updateFlameShots(g);assert(!g.flameShots.includes(streak));
});
test('Flame Bird ordinary non-staggering damage still selects the dedicated visual flinch',()=>{
 const {flameBirdHurt,flameBirdDrawing,FLAME_BIRD}=vm.runInContext('({flameBirdHurt,flameBirdDrawing,FLAME_BIRD})',context);
 const g=new Glade({start:'arena',practiceEnemy:'flameBird',ai:'idle'}),e=g.d;
 g.frame=20;flameBirdHurt(g,e,6,'normal');assert.equal(e.stagger,0);
 const seen=new Set();for(let f=20;f<20+FLAME_BIRD.flinch;f++){g.frame=f;const d=flameBirdDrawing(g,e);assert.equal(d.name,'hurt');seen.add(d.index);}
 assert.equal(seen.size,6);g.frame++;assert.notEqual(flameBirdDrawing(g,e).name,'hurt');
 flameBirdHurt(g,e,6,'fire');assert.notEqual(flameBirdDrawing(g,e).name,'hurt','resisted fire retains its existing no-flinch response');
});

test('A-Type-900 atlas covers every move phase at both neutral and adapted speeds',()=>{
 const {assassinDrawing,assassinSetMode}=vm.runInNewContext('({assassinDrawing,assassinSetMode})',context);
 const art=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/a-type-900/manifest.json'),'utf8'));
 for(const mode of ['neutral','physical','elemental']) for(const [id,base] of Object.entries(ASSASSIN_MOVES)){
  if(base.element&&mode!=='elemental')continue;
  const g=factoryFixture(),e=g.d;
  if(mode!=='neutral')assassinSetMode(g,e,mode);
  const m=startAssassinAttack(g,e,id),spec=art.moves[id];assert(m);
  const seen=new Set();
  for(let age=0;age<m.tell+m.active+m.recover;age++){
   g.frame=m.at+age;const d=assassinDrawing(g,e);assert.equal(d.name,id);seen.add(d.index);
   const range=age<m.tell?spec.tell:age<m.tell+m.active?spec.active:spec.recover;
   assert(d.index>=range[0]&&d.index<=range[1],id+' phase');
   if(id==='punch'&&age===m.tell+m.active-1)assert.equal(d.index,spec.hit);
  }
  assert.equal(seen.size,spec.frames,id+' '+mode);
  assert.equal(spec.reactor.length,spec.frames);
 }
});
test('A-Type-900 draw states follow actual travel, hit, knockdown, recovery, freeze and defeat',()=>{
 const {assassinDrawing,assassinSetMode}=vm.runInNewContext('({assassinDrawing,assassinSetMode})',context);
 const g=factoryFixture(),e=g.d,s=e.assassin;
 assert.equal(assassinDrawing(g,e).name,'idle');
 assassinSetMode(g,e,'physical');assert.equal(assassinDrawing(g,e).name,'adapt');g.frame+=31;
 g.p.x=e.x-600;g.options.ai='live';s.next=0;updateFactoryAssassin(g,e);
 assert.equal(assassinDrawing(g,e).name,'walk');
 g.options.ai='idle';g.frame+=10;e.hurtAt=g.frame;
 assert.equal(assassinDrawing(g,e).name,'hurt');
 g.frame+=15;e.stagger=g.frame+60;updateFactoryAssassin(g,e);
 assert.equal(assassinDrawing(g,e).name,'stagger');
 e.stagger=0;e.down=g.frame+40;updateFactoryAssassin(g,e);
 assert.equal(assassinDrawing(g,e).name,'down');
 g.frame+=40;updateFactoryAssassin(g,e);assert.equal(assassinDrawing(g,e).name,'getup');
 g.frame+=30;e.frozenUntil=g.frame+40;updateFactoryAssassin(g,e);
 assert.equal(assassinDrawing(g,e).name,'frozen');
 e.hp=0;e.defeatAt=g.frame;assert.equal(assassinDrawing(g,e).name,'defeat');
});

test('Ice Golem atlas registers every nominal tell, attack and recovery drawing',()=>{
 const {golemDrawing,stance}=vm.runInNewContext('({golemDrawing,stance})',context);
 const g=frostGame(14),e=g.d,b=e.golem;
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/ice-golem/manifest.json'),'utf8'));
 for(const [name,duration] of [['beam',95],['bomb',67],['knee',120],['roar',56]]){
  stance(b,name);const seen=new Set();
  for(let t=0;t<duration;t++){b.age=t;const d=golemDrawing(g,e);assert.equal(d.name,name);seen.add(d.index);}
  assert.equal(seen.size,manifest.moves[name].frames,name);
 }
 stance(b,'slide');const slide=new Set();for(let t=0;t<=94;t++){b.age=t;slide.add(golemDrawing(g,e).index);}
 stance(b,'recover');for(let t=0;t<17;t++){b.age=t;assert.equal(golemDrawing(g,e).name,'slide');slide.add(golemDrawing(g,e).index);}
 assert.equal(slide.size,18);
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.chest.length,m.frames,name);assert.equal(m.eyes.length,m.frames,name);
  for(const a of m.chest)assert(a.every((v,i)=>v>=0&&v<m.cell[i]),name);
  for(const pair of m.eyes)for(const a of pair)assert(a.every((v,i)=>v>=0&&v<m.cell[i]),name);
 }
});
test('Ice Golem atlas synchronizes the real splash impact and preserves the longer missed landing',()=>{
 const {golemDrawing,stance,SPLASH_IMPACT}=vm.runInNewContext('({golemDrawing,stance,SPLASH_IMPACT})',context);
 for(const hit of [true,false]){
  const g=frostGame(14),e=g.d,b=e.golem;
  g.options.arrivalGrace=false;g.ruins.protected=0;g.options.ai='live';
  g.p.x=e.x-250;stance(b,'crash');b.target=g.p.x;
  ticks(g,SPLASH_IMPACT-1);assert.equal(golemDrawing(g,e).name,'crash');assert.equal(golemDrawing(g,e).index,16);
  if(!hit){g.p.y=240;g.p.vy=0;}
  ticks(g,1);assert.equal(b.hit,hit);assert.equal(golemDrawing(g,e).index,17);assert.equal(b.impactX,b.bossX??e.x);
  ticks(g,1);assert.equal(golemDrawing(g,e).name,'impact');assert.equal(b.rise,SPLASH_IMPACT+(hit?42:117));
  ticks(g,20);assert.equal(golemDrawing(g,e).name,'prone');
  ticks(g,b.rise-b.age);assert.equal(golemDrawing(g,e).name,'crash');assert.equal(golemDrawing(g,e).index,18);
  ticks(g,32);assert.equal(golemDrawing(g,e).index,29);
 }
});
test('Ice Golem atlas displays an absorption reaction, closed-core flinch, and grounded defeat',()=>{
 const {golemDrawing,strikeConstruct}=vm.runInNewContext('({golemDrawing,strikeConstruct})',context);
 const g=frostGame(14),e=g.d;
 e.hp=300;strikeConstruct(g,e,10,'ice');assert.equal(e.hp,310);assert.equal(golemDrawing(g,e).name,'absorb');
 ticks(g,31);strikeConstruct(g,e,10,'normal');assert(e.hp<310);assert.equal(golemDrawing(g,e).name,'hurt');
 strikeConstruct(g,e,999,'fire');assert.equal(e.hp,0);assert.equal(golemDrawing(g,e).name,'defeat');ticks(g,48);assert.equal(golemDrawing(g,e).index,11);
});
test('Ice Golem floor FX never draw before contact and stay at the registered splash landing point',()=>{
 const {GOLEM_ATLAS,paintIceGolemImpactFX}=vm.runInNewContext('({GOLEM_ATLAS,paintIceGolemImpactFX})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/ice-golem/manifest.json'),'utf8')),old={...GOLEM_ATLAS};
 const g=frostGame(14),e=g.d,b=e.golem,draws=[],c={drawImage:(...v)=>draws.push(v)};
 Object.assign(GOLEM_ATLAS,{ready:true,manifest,images:{'impact-fx':{}}});
 try{
  paintIceGolemImpactFX(c,g,e);assert.equal(draws.length,0);
  b.impact=g.frame;b.impactX=e.x;paintIceGolemImpactFX(c,g,e);assert.equal(draws.length,1);
  const x=draws[0][5];e.x+=260;g.frame++;paintIceGolemImpactFX(c,g,e);assert.equal(draws[1][5],x);
  g.frame=b.impact+32;paintIceGolemImpactFX(c,g,e);assert.equal(draws.length,2);
 }finally{Object.assign(GOLEM_ATLAS,old);}
});

test('Oreman atlas registers all attack phases and exactly the three stomp impact draws',()=>{
 const {oremanDrawing,startOremanMove,OREMAN}=vm.runInNewContext('({oremanDrawing,startOremanMove,OREMAN})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/oreman/manifest.json'),'utf8'));
 for(const [id,def] of Object.entries(OREMAN.moves)){
  const g=enemyPractice('oreman'),e=g.d;
  assert.equal(oremanDrawing(g,e).name,'idle');
  const m=startOremanMove(g,e,id),seen=new Set();
  for(let i=0;i<def.tell+def.active+def.recover;i++){
   g.frame=m.at+i;const d=oremanDrawing(g,e);assert.equal(d.name,id);seen.add(d.index);
  }
  assert.equal(seen.size,manifest.moves[id].frames,id);
  if(id==='stomp'){
   for(let beat=0;beat<3;beat++){
    g.frame=m.at+def.tell+beat*39+35;assert.notEqual(oremanDrawing(g,e).index,manifest.moves.stomp.hit);
    g.frame++;assert.equal(oremanDrawing(g,e).index,manifest.moves.stomp.hit);
   }
  }else{g.frame=m.at+def.tell;assert.equal(oremanDrawing(g,e).index,manifest.moves[id].hit);}
 }
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.grip.length,m.frames,name);for(const point of m.grip)assert(point.every((v,i)=>v>=0&&v<m.cell[i]),name);
 }
});
test('Oreman uses distance-driven walking and all twelve drawings on the live Summit adapter',()=>{
 const {oremanDrawing,updateOreman}=vm.runInNewContext('({oremanDrawing,updateOreman})',context);
 const g=enemyPractice('oreman'),e=g.d,s=e.oreman;g.options.ai='live';e.x=1120+90;g.p.x=1120+995;
 const seen=new Set();for(let i=0;i<100;i++){g.frame++;updateOreman(g,e);const d=oremanDrawing(g,e);if(d.name==='walk')seen.add(d.index);}
 assert.equal(seen.size,12);assert(s.distance>140);
 const cliff=new EnemyCliffs(makeCliffEnemy,6);const c=cliff.oreman;
 cliff.hero.x=130;cliff.tick(1/60,{});assert.equal(oremanDrawing(c.engine,c.actor).name,'walk');
});
test('Oreman atlas preserves armor vulnerability and uses the matching collapse, kneel and rise phases',()=>{
 const {oremanDrawing,oremanBreakArmor,oremanArmored,oremanHurt,OREMAN}=vm.runInNewContext('({oremanDrawing,oremanBreakArmor,oremanArmored,oremanHurt,OREMAN})',context);
 const g=enemyPractice('oreman'),e=g.d;
 oremanHurt(g,e,5,'normal','Sword');assert.equal(oremanDrawing(g,e).name,'armor');
 g.frame+=20;oremanBreakArmor(g,e);const at=g.frame;
 assert.equal(oremanDrawing(g,e).name,'armor-break');assert.equal(oremanArmored(g,e),false);
 g.frame=at+40;assert.equal(oremanDrawing(g,e).name,'kneel');
 oremanHurt(g,e,5,'normal','Sword');assert.equal(oremanDrawing(g,e).name,'hurt');
 g.frame=at+OREMAN.stun-32;assert.equal(oremanDrawing(g,e).name,'rise');
 g.frame=at+OREMAN.stun-1;assert.equal(oremanDrawing(g,e).index,11);assert.equal(oremanArmored(g,e),false);
 g.frame++;assert.equal(oremanDrawing(g,e).name,'idle');assert(oremanArmored(g,e));
});
test('Oreman frozen and suspended poses are driven by actual actor states and defeat settles to ground',()=>{
 const {oremanDrawing,updateOreman}=vm.runInNewContext('({oremanDrawing,updateOreman})',context);
 const g=enemyPractice('oreman'),e=g.d;
 e.frozenUntil=g.frame+60;updateOreman(g,e);assert.equal(oremanDrawing(g,e).name,'frozen');
 g.frame+=61;e.manipulated=true;e.y=100;updateOreman(g,e);assert.equal(oremanDrawing(g,e).name,'lift');
 e.manipulated=false;e.hp=0;e.defeatAt=g.frame;
 for(let i=0;i<10;i++){g.frame++;updateOreman(g,e);assert.equal(oremanDrawing(g,e).name,'defeat');}
 assert.equal(e.y,e.floorY);
});
test('Summit clear permits Oreman’s full defeat animation without restarting combat',()=>{
 const {oremanDrawing}=vm.runInNewContext('({oremanDrawing})',context);
 const game=new EnemyCliffs(makeCliffEnemy,6),foe=game.oreman;
 foe.hit(foe.actor.hp,1);
 const seen=new Set();
 for(let i=0;i<60;i++){seen.add(oremanDrawing(foe.engine,foe.actor).index);game.tick(1/60,{});}
 assert(game.cleared);assert.equal(seen.size,12);assert.equal(foe.engine.frame-foe.actor.defeatAt,44);
});

test('Clockwork Guard atlas covers the actual attack phases and preserves the original hit ticks',()=>{
 const {clockworkGuardDrawing,CLOCKWORK_GUARD_ATLAS}=vm.runInNewContext('({clockworkGuardDrawing,CLOCKWORK_GUARD_ATLAS})',context);
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/clockwork-guard/manifest.json'),'utf8'));
 const old=CLOCKWORK_GUARD_ATLAS.manifest;CLOCKWORK_GUARD_ATLAS.manifest=manifest;
 try{
  for(const [id,high] of [['saw',false],['laser',false],['laser',true],['punch',false],['hop',false]]){
   const g=clockworkFixture(),e=g.d,def=e.guardAI.config[id];if(id==='punch')g.p.x=e.x-85;
   assert(g.startClockworkAction(e,id,high));const m=e.move,name=high?'laser-high':id,seen=new Set(),hits=[];
   for(let n=0;n<m.def.length;n++){
    const d=clockworkGuardDrawing(e,g.frame);assert.equal(d.name,name);seen.add(d.index);
    if(id==='saw'&&n===def.tell)assert.equal(d.index,manifest.moves[name].hit);
    if(id==='punch'&&n===def.tell)assert.equal(d.index,manifest.moves[name].hit);
    if(id==='laser'&&[12,22,32].includes(n))hits.push(d.index);
    g.tick();
   }
   assert.equal(seen.size,manifest.moves[name].frames,name);
   if(id==='laser')assert.deepEqual(hits,[5,9,13]);
  }
 }finally{CLOCKWORK_GUARD_ATLAS.manifest=old;}
});
test('Clockwork Guard atlas holds saw anticipation during spacing delay and releases exactly on the real shot',()=>{
 const {clockworkGuardDrawing}=vm.runInNewContext('({clockworkGuardDrawing})',context);
 const g=clockworkFixture(),e=g.d;assert(g.startClockworkAction(e,'saw'));g.guardSawAt=15;
 ticks(g,20);assert.equal(g.projectiles.length,0);assert.equal(clockworkGuardDrawing(e,g.frame).index,5);
 ticks(g,14);assert.equal(clockworkGuardDrawing(e,g.frame).index,5);assert.equal(g.projectiles.length,0);
 ticks(g,1);assert.equal(g.projectiles[0]?.fired,35);assert.equal(e.move.sawReleaseAt,35);assert.equal(clockworkGuardDrawing(e,g.frame).index,6);
});
test('Clockwork Guard atlas mirrors optical and launcher anchors and selects gait by traveled distance',()=>{
 const {clockworkGuardDrawing,clockworkGuardAtlasPoint,CLOCKWORK_GUARD_ATLAS}=vm.runInNewContext('({clockworkGuardDrawing,clockworkGuardAtlasPoint,CLOCKWORK_GUARD_ATLAS})',context);
 const old={...CLOCKWORK_GUARD_ATLAS};CLOCKWORK_GUARD_ATLAS.manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/clockwork-guard/manifest.json'),'utf8'));CLOCKWORK_GUARD_ATLAS.ready=true;
 try{
  const g=clockworkFixture(),e=g.d;
  e.face=1;e.y=0;const a=clockworkGuardAtlasPoint(e,g.frame,'eye'),l=clockworkGuardAtlasPoint(e,g.frame,'launcher');
  e.face=-1;const b=clockworkGuardAtlasPoint(e,g.frame,'eye'),r=clockworkGuardAtlasPoint(e,g.frame,'launcher');
  assert(Math.abs(a.x+b.x-2*e.x)<.001);assert.equal(a.y,b.y);assert(Math.abs(l.x+r.x-2*e.x)<.001);assert.equal(l.y,r.y);
  e.face=1;const frames=new Set();for(let i=0;i<60;i++){g.frame++;g.moveClockwork(e,112);frames.add(clockworkGuardDrawing(e,g.frame).index);}
  assert.equal(frames.size,12);e.speed=-112;e.distance=22.5;assert.equal(clockworkGuardDrawing(e,g.frame).index,9);
  g.frame+=3;assert.equal(clockworkGuardDrawing(e,g.frame).name,'idle');
 }finally{Object.assign(CLOCKWORK_GUARD_ATLAS,old);}
});
test('Clockwork Guard atlas has distinct freeze, suspension, fall, ground and all get-up and defeat drawings',()=>{
 const {clockworkGuardDrawing}=vm.runInNewContext('({clockworkGuardDrawing})',context),g=clockworkFixture(),e=g.d;
 g.applyIceFreeze(e,120,{});assert.equal(clockworkGuardDrawing(e,g.frame).name,'frozen');
 g.frame+=61;e.manipulated=true;assert.equal(clockworkGuardDrawing(e,g.frame).name,'lift');e.manipulated=false;
 e.down=g.frame+90;e.fallAt=g.frame;e.downStart=g.frame;e.y=50;assert.equal(clockworkGuardDrawing(e,g.frame).name,'fall');
 e.y=0;e.vy=0;g.frame+=25;assert.equal(clockworkGuardDrawing(e,g.frame).name,'down');
 const rise=new Set();for(let n=12;n>0;n--){g.frame=e.down-n;const d=clockworkGuardDrawing(e,g.frame);assert.equal(d.name,'rise');rise.add(d.index);}assert.equal(rise.size,12);
 e.hp=0;e.defeatAt=g.frame;const died=new Set();for(let n=0;n<44;n++){const d=clockworkGuardDrawing(e,e.defeatAt+n);assert.equal(d.name,'defeat');died.add(d.index);}assert.equal(died.size,12);
});

test('Volt Beetle atlas registers both lashes and every alternating shot to the existing hit windows',()=>{
 const drawing=vm.runInContext('voltBeetleDrawing',context),g=voltPractice(),e=g.d;
 g.p.x=1740;e.x=1830;e.face=-1;assert(g.startBeetleMove(e,'lash'));
 assert.equal(drawing(e,0).index,0);
 assert.equal(drawing(e,18).index,6);assert.equal(drawing(e,26).index,14);
 assert.equal(drawing(e,43).index,23);
 const s=voltPractice();assert(s.startBeetleMove(s.d,'stream'));
 for(let i=0;i<8;i++)assert.equal(drawing(s.d,20+i*10).index,6+i%2*6);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/volt-beetle/manifest.json')));
 for(const [key,move] of Object.entries(m.moves)){
  assert.equal(move.antennae.length,move.frames,key);assert.equal(move.shell.length,move.frames,key);
  for(const anchors of move.antennae)for(const {root,tip} of anchors)for(const [x,y] of [root,tip])assert(x>0&&x<m.cell[0]&&y>0&&y<m.cell[1],key);
 }
});
test('Volt Beetle atlas walks, opens wings, hovers, lands and uses all three flip phases',()=>{
 const draw=vm.runInContext('voltBeetleDrawing',context),g=voltPractice(),e=g.d;
 g.p.x=1730;e.x=2040;
 assert(g.startBeetleMove(e,'flight'));assert.equal(draw(e,0).name,'flight');
 assert.equal(new Set(Array.from({length:60},(_,i)=>draw(e,14+i).index)).size,12);
 ticks(g,74);assert.equal(e.beetle.move.id,'airStream');assert.equal(draw(e,g.frame).name,'air-stream');
 ticks(g,70);assert.equal(draw(e,g.frame).name,'land');ticks(g,12);assert.equal(draw(e,g.frame).name,'overheat');
 const f=g.frame;e.beetle.flipUntil=f+60;
 assert.equal(draw(e,f).name,'flip');assert.equal(draw(e,f+12).name,'flipped');assert.equal(draw(e,f+48).name,'rise');
 e.beetle.flipUntil=0;e.beetle.overheat=0;e.speed=102.5;e.distance=22;assert.equal(draw(e,f).name,'walk');
 e.frozenUntil=f+50;e.lastIceFreeze=f;assert.equal(draw(e,f+12).name,'frozen');
 e.frozenUntil=0;e.manipulated=true;assert.equal(draw(e,f).name,'lift');
 e.manipulated=false;e.hp=0;e.beetle.death=f;assert.equal(draw(e,f+24).name,'defeat');assert.equal(draw(e,f+24).index,11);
});
test('Volt Beetle muzzle offsets mirror with atlas registration without moving projectile collision origins',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/volt-beetle/manifest.json')));
 const atlas=vm.runInContext('VOLT_BEETLE_ATLAS',context);atlas.manifest=manifest;
 try{
  const anchors=vm.runInContext('voltAtlasAnchors',context);
  for(const face of [-1,1]){
   const g=voltPractice(),e=g.d;e.x=1730;g.p.x=e.x+face*180;e.face=face;
   assert(g.startBeetleMove(e,'stream'));
   g.frame=20;g.fireVoltBolt(e,0);const bolt=g.projectiles.at(-1),tip=anchors(e,20).antennas[0].tip;
   assert.equal(bolt.x,e.x+face*78);assert.equal(bolt.y,e.y+58);
   assert(Math.abs(bolt.x+bolt.drawDx-(e.x+tip[0]))<1e-8);
   assert(Math.abs(bolt.y+bolt.drawDy-(e.y-tip[1]))<1e-8);
  }
 }finally{atlas.manifest=null;}
});

test('Constrictor atlas covers every move phase and reaction with the original combat timing',()=>{
 const api=vm.runInNewContext('({constrictorDrawing,snakeState,snakeTookHit,CONSTRICTOR_ART})',context);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/constrictor/manifest.json'),'utf8'));
 api.CONSTRICTOR_ART.manifest=m;
 for(const face of [-1,1]){
  for(const [id,gap] of [['bite',119],['slam',180],['grab',109]]){
   const [g,e]=variantEncounter('constrictor',912,gap);e.x=MARSH_W+680;g.p.x=e.x+face*gap;e.face=face;
   assert(startSnakeAttack(g,e,id));const a=e.snake.attack,cfg=variantAPI.snakeSpec(e).moves[id];
   for(const [phase,start,duration] of [['tell',0,a.tell],['active',a.tell,cfg.active],['recover',a.tell+cfg.active,cfg.recover]]){
    const first=api.constrictorDrawing(e,a.start+start),last=api.constrictorDrawing(e,a.start+start+duration-1);
    assert.equal(first.name,id);assert.equal(first.index,m.moves[id][phase][0]);assert.equal(last.index,m.moves[id][phase][1]);
   }
   assert.equal(m.moves[id].hit,m.moves[id].active[0]);
  }
  const [g,e]=variantEncounter('constrictor',912,200);e.face=face;
  for(const state of ['rear','drop']){api.snakeState(g,e,state);assert.equal(api.constrictorDrawing(e,g.frame).name,state);}
  e.snake.up=true;api.snakeTookHit(g,e,face,'normal');e.hurtAt=g.frame;assert.equal(api.constrictorDrawing(e,g.frame).name,'hurt');
  e.snake.up=false;api.snakeTookHit(g,e,face,'normal');assert.equal(api.constrictorDrawing(e,g.frame).name,'hurt-low');
  e.snake.up=true;e.snake.freezeUntil=g.frame+90;assert.equal(api.constrictorDrawing(e,g.frame).name,'frozen');
  e.snake.up=false;assert.equal(api.constrictorDrawing(e,g.frame).name,'frozen-low');
  api.snakeState(g,e,'retreat');assert.equal(api.constrictorDrawing(e,g.frame+90).name,'thaw');
  e.snake.up=true;e.hp=0;api.snakeTookHit(g,e,face,'normal');assert.equal(api.constrictorDrawing(e,g.frame).name,'defeat');
  e.snake.up=false;api.snakeTookHit(g,e,face,'normal');assert.equal(api.constrictorDrawing(e,g.frame).name,'defeat-low');
 }
 api.CONSTRICTOR_ART.manifest=null;
});

test('Constrictor paired cels keep both directions anchored to Reina and fall back safely',()=>{
 const api=vm.runInNewContext('({constrictorPairDrawing,constrictorPairedReady,paintConstrictorPair,CONSTRICTOR_ART})',context);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/constrictor/manifest.json'),'utf8')),wrap=m.moves.wrap;
 assert.equal(wrap.paired,true);
 assert.equal(api.constrictorPairedReady({ruins:{},p:{hp:100}}),false);
 try{
  api.CONSTRICTOR_ART.manifest=m;api.CONSTRICTOR_ART.ready=true;
  const forms=['normal','fire','ice','storm','magnetic','earth'];
  api.CONSTRICTOR_ART.images=Object.fromEntries(forms.map(form=>['wrap-'+form,{name:form}]));
  for(const form of forms)for(const dir of [-1,1]){
   assert(fs.existsSync(path.join(__dirname,'../dist/assets/constrictor',wrap.file.replace('{form}',form))));
   const h={e:{face:dir,snake:{variant:'constrictor',attack:{dir,start:0,tell:26,id:'grab'}}},x:1500,y:13,at:26,until:162},g={ruins:{snakeHold:h},p:{hp:100,x:1500},currentGem:()=>form,frame:26};
   assert(api.constrictorPairedReady(g));assert.equal(api.constrictorPairDrawing(g).index,0);
   g.frame=50;assert.equal(api.constrictorPairDrawing(g).form,form);assert(api.constrictorPairDrawing(g).index>=6&&api.constrictorPairDrawing(g).index<=17);
   g.frame=91;assert(api.constrictorPairDrawing(g).index>=6&&api.constrictorPairDrawing(g).index<=17);
   g.frame=161;assert.equal(api.constrictorPairDrawing(g).index,23);
   const calls=[],c={save(){},restore(){},translate(...p){calls.push(p)},scale(...p){calls.push(p)},drawImage(...p){calls.push(p)}};
   assert(api.paintConstrictorPair(c,g,1120));assert.deepEqual(calls[0],[380,FLOOR-13]);assert.deepEqual(calls[1],[dir,1]);
   assert.equal(calls[2][5],-wrap.reinaX*m.scale);
   assert.equal(g.p.x,1500);
  }
  delete api.CONSTRICTOR_ART.images['wrap-ice'];
  assert.equal(api.constrictorPairedReady({ruins:{snakeHold:{e:{snake:{variant:'constrictor'}}}},p:{hp:100},currentGem:()=> 'ice'}),false);
 }finally{Object.assign(api.CONSTRICTOR_ART,{manifest:null,images:null,ready:false});}
});

test('Marsh Colossus selects all six attack phases, hard second bite and existing recovery clocks',()=>{
 const api=vm.runInNewContext('({COLOSSUS_ART,colossusArtDrawing,colossusState,COLOSSUS})',context);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/marsh-colossus/manifest.json'),'utf8'));api.COLOSSUS_ART.manifest=m;
 try{
  for(const face of [-1,1])for(const id of Object.keys(api.COLOSSUS.attacks)){
   const [g,e]=marshFight({face,hidden:id==='ambush',x:face===1?850:400,enemy:620});
   g.frame=300;g.p.hp=49;
   if(id==='tail')e.face=-face;
   if(id!=='tail')e.face=face;
   assert(startColossusAttack(g,e,id),id);
   const a=e.croc.attack,v=m.moves[id],cfg=api.COLOSSUS.attacks[id];
   assert.equal(api.colossusArtDrawing(g,e).index,v.tell[0]);
   g.frame=a.at+a.tell;assert.equal(api.colossusArtDrawing(g,e).index,v.active[0]);
   g.frame+=cfg.active-1;assert.equal(api.colossusArtDrawing(g,e).name,id);
   e.croc.attack=null;api.colossusState(g,e,'recover');e.croc.artRecovery=id;e.croc.recovery=cfg.recover;
   assert.equal(api.colossusArtDrawing(g,e).index,v.recover[0]);
   g.frame+=cfg.recover-1;assert.equal(api.colossusArtDrawing(g,e).index,v.recover[1]);
  }
  const [g,e]=marshFight({difficulty:'hard'});assert(startColossusAttack(g,e,'bite'));const a=e.croc.attack,v=m.moves.bite;
  g.frame=a.at+a.tell+6;assert.equal(api.colossusArtDrawing(g,e).index,v.tell[0]);
  g.frame=a.at+a.tell+16;assert.equal(api.colossusArtDrawing(g,e).index,v.active[0]);
  e.croc.attack=null;api.colossusState(g,e,'flipped');assert.equal(api.colossusArtDrawing(g,e).name,'flip');
  g.frame+=30;assert.equal(api.colossusArtDrawing(g,e).name,'belly');
  api.colossusState(g,e,'stalk');assert.equal(api.colossusArtDrawing(g,e).name,'rise');
 }finally{api.COLOSSUS_ART.manifest=null;}
});

test('Marsh Colossus paired atlas tracks pin bites, mash release and death roll in all six forms',()=>{
 const api=vm.runInNewContext('({COLOSSUS_ART,colossusPairDrawing,colossusPairedArtReady,colossusBreakReady,beginColossusHold,COLOSSUS_HOLD})',context);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/marsh-colossus/manifest.json'),'utf8'));
 try{
  api.COLOSSUS_ART.manifest=m;api.COLOSSUS_ART.ready=true;
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
   api.COLOSSUS_ART.forms.add(form);
   for(const name of ['pin','pin-break','death-roll']){
    const v=m.moves[name];assert(v.paired);assert(Math.abs((v.reinaX-m.centerX)*m.scale-165)<1);
    assert.equal(v.boxes[form].length,v.frames);assert(fs.existsSync(path.join(__dirname,'../dist/assets/marsh-colossus',v.file.replace('{form}',form))));
   }
   for(const face of [-1,1]){
    const [g,e]=marshFight({face});g.currentGem=()=>form;g.p.x=e.x+face*230;
    api.beginColossusHold(g,e,'pin');const h=g.ruins.crocHold;
    assert(api.colossusPairedArtReady(g,e));assert.equal(api.colossusPairDrawing(g,e).index,0);
    g.frame=h.at+40;assert.equal(api.colossusPairDrawing(g,e).index,6);
    h.presses=20;h.bites=1;g.frame=h.at+28;assert.equal(api.colossusPairDrawing(g,e).name,'pin-break');h.presses=0;h.bites=0;
    g.frame=h.at+119;assert.equal(api.colossusPairDrawing(g,e).index,23);
    g.ruins.crocHold=null;g.p.x=e.x+face*165;g.p.down=g.frame+40;e.croc.artBreak={at:g.frame};
    assert(api.colossusBreakReady(g));assert.equal(api.colossusPairDrawing(g,e).name,'pin-break');
    g.p.x+=face*40;assert(!api.colossusBreakReady(g));
    g.p.down=0;api.beginColossusHold(g,e,'roll');const at=g.frame;
    g.frame=at+28;assert(api.colossusPairDrawing(g,e).index>=6&&api.colossusPairDrawing(g,e).index<=11);
    g.frame=at+41;assert.equal(api.colossusPairDrawing(g,e).index,12);
    g.frame=at+89;assert.equal(api.colossusPairDrawing(g,e).index,29);
   }
  }
 }finally{api.COLOSSUS_ART.ready=false;api.COLOSSUS_ART.manifest=null;api.COLOSSUS_ART.forms.clear();}
});

test('Carnivorous Plant atlas registers all move cels, including the original three five-tick contact windows',()=>{
 const {carnivorousPlantDrawing,CARNIVOROUS_PLANT_ART,MARSH_PLANT_MOVES}=vm.runInNewContext('({carnivorousPlantDrawing,CARNIVOROUS_PLANT_ART,MARSH_PLANT_MOVES})',context);
 const dir=path.join(__dirname,'../dist/assets/carnivorous-plant'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
 const saved=CARNIVOROUS_PLANT_ART.manifest;CARNIVOROUS_PLANT_ART.manifest=m;
 try{
  for(const d of Object.values(m.moves)){
   const forms=d.file.includes('{form}')?['normal','fire','ice','storm','magnetic','earth']:[''];
   for(const form of forms){
    const png=fs.readFileSync(path.join(dir,d.file.replace('{form}',form)));
    assert.equal(png.readUInt32BE(16),m.cell[0]*d.cols);assert.equal(png.readUInt32BE(20),m.cell[1]*Math.ceil(d.frames/d.cols));
    const boxes=form?d.boxes[form]:d.boxes;assert.equal(boxes.length,d.frames);
    assert(boxes.every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0&&x+w<=m.cell[0]&&y+h<=m.cell[1]));
   }
  }
  for(const id of ['swipe','snap','snare']){
   const [g,e]=plantTestGame(0,160),def=m.moves[id],move=MARSH_PLANT_MOVES[id];
   assert(startMarshPlantMove(g,e,id));const start=g.frame,seen=new Set(),total=move.tell+move.active+(id==='swipe'?24:0)+move.recover;
   for(let i=0;i<total;i++){
    g.frame=start+i;const cel=carnivorousPlantDrawing(g,e);assert.equal(cel.name,id);seen.add(cel.index);
    const age=i-move.tell;
    if(id==='swipe'&&age>=0&&age<29){
     const pulse=Math.floor(age/12),u=age%12;
     if(u<5)assert(cel.index>=5+4*pulse&&cel.index<=5+4*pulse+(pulse===2?3:1));
     else assert(cel.index>=7+4*pulse&&cel.index<=8+4*pulse);
    }
   }
   assert.equal(seen.size,def.frames,id);
  }
 }finally{CARNIVOROUS_PLANT_ART.manifest=saved;}
});
test('Carnivorous Plant retains late active contact and non-toxic damage, unlike the poisonous variant',()=>{
 for(const [id,gap,tell,damage] of [['snap',75,17,10],['swipe',129,23,3],['snare',165,32,14]]){
  const [g,e]=plantTestGame(0,gap);assert(startMarshPlantMove(g,e,id));
  plantTestTicks(g,tell-1);g.p.x=e.x-300;g.tick();assert.equal(g.p.hp,100);
  g.p.x=e.x-gap;g.tick();
  if(id==='snare'){assert(g.ruins.plantHold);plantTestTicks(g,25);assert(!g.ruins.plantHold);}
  assert.equal(g.p.hp,100-damage,id);assert(!g.p.snakeVenom);
 }
});
test('Carnivorous Plant paired cels follow the real 25-tick pull in all six forms and both directions',()=>{
 const {carnivorousPlantDrawing,carnivorousPlantPair,CARNIVOROUS_PLANT_ART}=vm.runInNewContext('({carnivorousPlantDrawing,carnivorousPlantPair,CARNIVOROUS_PLANT_ART})',context);
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/carnivorous-plant/manifest.json')));
 const forms=['normal','fire','ice','storm','magnetic','earth'],old={...CARNIVOROUS_PLANT_ART};
 Object.assign(CARNIVOROUS_PLANT_ART,{manifest:m,ready:true,forms:new Set(forms)});
 try{
  for(const [i,form] of forms.entries())for(const dir of [1,-1]){
   const [g,e]=plantTestGame(0,165),gap=[165,125,220,160,190,102][i];g.p.x=e.x+dir*gap;g.p.face=-dir;
   if(form!=='normal')g.activate(form);g.p.transform=null;assert.equal(g.currentGem(),form);
   assert(startMarshPlantMove(g,e,'snare'));plantTestTicks(g,32);assert(g.ruins.plantHold);
   const seen=new Set();
   for(let j=0;j<25;j++){
    const pair=carnivorousPlantPair(g);assert(pair);assert.equal(pair.form,form);assert.equal(pair.h.dir,dir);assert.equal(pair.grip.length,2);
    seen.add(pair.index);assert((g.p.x-e.x)*dir>=71.9);g.tick();
   }
   assert.equal(seen.size,12);assert.equal(g.ruins.plantHold,null);assert.equal(carnivorousPlantPair(g),null);
   assert.equal(carnivorousPlantDrawing(g,e).name,'snare-release');assert(Math.abs(Math.abs(g.p.x-e.x)-72)<12);assert(!g.p.snakeVenom);
  }
 }finally{Object.assign(CARNIVOROUS_PLANT_ART,old);}
});
test('Carnivorous Plant flinch, defeat and interrupted vine snare restore independent hero rendering',()=>{
 const {carnivorousPlantDrawing,carnivorousPlantPair,CARNIVOROUS_PLANT_ART}=vm.runInNewContext('({carnivorousPlantDrawing,carnivorousPlantPair,CARNIVOROUS_PLANT_ART})',context);
 const [g,e]=plantTestGame(0,165);assert(startMarshPlantMove(g,e,'snare'));plantTestTicks(g,32);assert(g.ruins.plantHold);
 assert(g.applyDamage(e,12,0,1,'Sword',0,'normal'));assert(!g.ruins.plantHold);assert(!carnivorousPlantPair(g));
 assert.equal(carnivorousPlantDrawing(g,e).name,'hurt');
 const start=g.frame,seen=new Set();for(let i=0;i<18;i++){g.frame=start+i;seen.add(carnivorousPlantDrawing(g,e).index);}
 assert.equal(seen.size,12);g.frame=start+18;
 assert(g.applyDamage(e,1000,0,1,'Sword',0,'normal'));assert.equal(e.hp,0);
 const defeatAt=g.frame,defeat=new Set();for(let i=0;i<42;i++){g.frame=defeatAt+i;const d=carnivorousPlantDrawing(g,e);assert.equal(d.name,'defeat');defeat.add(d.index);}
 assert.equal(defeat.size,12);
});

test('Ringo Oni atlas registers the five Thrash contacts and both Fruit Bomb releases',()=>{
 const drawing=vm.runInContext('ringoOniDrawing',context),g=ringoPractice(),t=g.d;
 g.p.x=t.x-90;assert(g.startRingoAttack(t,'thrash'));
 assert.equal(drawing(t,23).index,5);
 for(let i=0;i<5;i++)assert.equal(drawing(t,24+12*i).index,6+6*(i%2));
 assert.equal(drawing(t,84).index,18);assert.equal(drawing(t,113).index,23);
 const fruit=ringoPractice(),e=fruit.d;assert(fruit.startRingoAttack(e,'fruit',{single:true}));e.tree.move.count=2;
 assert.equal(drawing(e,18).index,6);assert.equal(drawing(e,25).index,13);assert.equal(drawing(e,26).index,0);assert.equal(drawing(e,34).index,6);
});
test('Ringo Oni atlas covers real spear, daze, freeze, turn and defeat phases',()=>{
 const draw=vm.runInContext('ringoOniDrawing',context),g=ringoPractice(),t=g.d;
 assert(g.startRingoAttack(t,'spear'));assert.equal(draw(t,43).index,5);
 assert.equal(draw(t,44).index,6);assert.equal(draw(t,53).index,15);
 assert.equal(draw(t,54).index,16);assert.equal(draw(t,73).index,27);
 assert.equal(draw(t,74).index,28);assert.equal(draw(t,103).index,39);
 g.dazeRingo(t,1);assert.equal(draw(t,0).name,'daze');assert.equal(draw(t,12).name,'dazed');assert.equal(draw(t,52).name,'rise');
 t.down=t.tree.dazeUntil=0;t.frozenUntil=90;t.lastIceFreeze=0;assert.equal(draw(t,12).name,'frozen');
 t.frozenUntil=0;t.tree.turn={start:0,dir:1};assert.equal(draw(t,10).name,'turn');
 t.hp=0;t.tree.death=0;assert.equal(draw(t,34).index,11);
});
test('Ringo Oni art anchors stay inside each cell and preserve mirrored fruit and sap launch physics',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/ringo-oni/manifest.json'))),atlas=vm.runInContext('RINGO_ONI_ATLAS',context);
 for(const [key,m] of Object.entries(manifest.moves)){
  assert.equal(m.anchors.length,m.frames,key);
  for(const pts of m.anchors)for(const [x,y] of Object.values(pts)){const [w,h]=m.cell??manifest.cell;assert(x>0&&x<w&&y>0&&y<h,key);}
 }
 atlas.manifest=manifest;
 try{
  const anchor=vm.runInContext('ringoAtlasAnchor',context);
  for(const face of [-1,1])for(const id of ['fruit','sap']){
   const g=ringoPractice(),t=g.d;t.x=1730;t.face=face;g.p.x=t.x+face*245;
   assert(g.startRingoAttack(t,id,{single:true}));
   ticks(g,id==='fruit'?18:20);
   const q=g.ringoSeeds[0],pt=anchor(t,g.frame,id==='fruit'?'near':'mouth',face);
   assert.equal(q.from,t.x+face*(id==='fruit'?67:26));
   assert.equal(q.fromY,id==='fruit'?182:110);
   assert(Math.abs(q.from+q.drawDx-t.x-pt[0])<1e-8);
   assert(Math.abs(q.fromY+q.drawDy+(id==='fruit'?10:0)-(t.y-pt[1]))<1e-8);
  }
 }finally{atlas.manifest=null;}
});

vm.runInNewContext('this.trollAtlasAPI={trollAtlasDrawing,E}',context);
const trollArtManifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/troll/manifest.json'),'utf8'));
test('Troll atlas shows exact three legacy contact beats and preserves combat windows in both directions',()=>{
 const {trollAtlasDrawing:draw,E}=context.trollAtlasAPI;
 const windows={swing:[[22,26]],bash:[[24,28],[53,57],[81,86]],belly:[[21,32]]};
 for(const dir of [1,-1])for(const [id,beats] of Object.entries(windows)){
  const g=practice('normal');g.t.x=1680;g.p.x=g.t.x+dir*100;
  assert.equal(g.trollMove(id),true);
  assert.deepEqual(Array.from(E[id].windows,w=>[w.first,w.last]),beats);
  const seen=new Set();
  for(let age=0;age<E[id].length;age++){g.frame=g.t.move.start+age;const d=draw(g);assert(d.index>=0&&d.index<trollArtManifest.moves[d.name].frames);seen.add(d.name+':'+d.index);
   if(id==='bash'){const beat=beats.findIndex(([start,end])=>age>=start&&age<=end);if(beat>=0)assert.equal(d.index,3+beat*3);}
   if(id==='swing'&&age===22)assert.equal(d.index,6);
   if(id==='belly'&&age===21)assert.equal(d.index,8);
  }
  assert(seen.size>=12);
 }
});
test('Troll atlas has 168 cels with grounded registration and complete reaction coverage',()=>{
 const {trollAtlasDrawing:draw}=context.trollAtlasAPI,g=practice('normal'),t=g.t;
 assert.equal(Object.values(trollArtManifest.moves).reduce((n,m)=>n+m.frames,0),168);
 assert.equal(draw(g).name,'idle');
 t.speed=100;assert.equal(draw(g).name,'walk');t.speed=0;
 t.hurtAt=g.frame;assert.equal(draw(g).name,'hurt');t.hurtAt=-1000;
 t.stagger=g.frame+30;assert.equal(draw(g).name,'stagger');t.stagger=0;
 t.frozenUntil=g.frame+90;t.lastIceFreeze=g.frame;assert.equal(draw(g).name,'frozen');t.frozenUntil=0;
 t.thawUntil=g.frame+12;assert.equal(draw(g).name,'thaw');t.thawUntil=0;
 t.down=g.frame+70;t.downStart=g.frame;t.fallAt=g.frame;assert.equal(draw(g).name,'fall');
 g.frame+=24;assert.equal(draw(g).name,'down');
 g.frame=t.down-2;assert.equal(draw(g).name,'rise');
 t.hp=0;t.defeatAt=g.frame;assert.equal(draw(g).name,'defeat');
});

test('Colossus bites still do impact damage but cannot open a wound on Fire or Ice',()=>{
 for(const form of ['fire','ice']){
  const [g,e]=marshFight({x:405,enemy:610});
  g.activate(form);g.p.transform=null;
  assert.ok(startColossusAttack(g,e,'bite'));marshTicks(g,20);
  assert.equal(g.p.hp,86,form);assert.equal(g.p.isBleeding,false,form);
  marshTicks(g,60);assert.equal(g.p.hp,86,form);
 }
});
test('A submerged Colossus follows the last blood sample after a cure, then loses it at expiry',()=>{
 const [g,e]=marshFight({x:465,enemy:635,hidden:true});
 g.options.ai='live';
 startReinaBleed(g,'Bite');marshTicks(g,1);
 const trail=g.ruins.scentPath;
 assert.ok(trail.drops[0].channel!=null);
 g.activate('fire');assert.equal(g.p.isBleeding,false);
 g.p.x=MARSH_W+940;
 const x=e.x;marshTicks(g,2);assert.ok(e.x<x);
 trail.until=g.frame+1;const prev=e.x;marshTicks(g,3);
 assert.ok(!g.ruins.scentPath);assert.ok(e.x>prev);
});

test('Storm Crown leads into Twinveil Hollow with connected trunk and cover routes',()=>{
 const {g,r}=jungleFixture(10);
 junglePlace(g,1059);g.tick();
 assert.equal(r.area,13);assert(!r.done);
 const [west,east]=r.areaInfo.trees;
 assert.equal(r.areaInfo.name,'Twinveil Hollow');
 for(const tree of [west,east]){
  assert.equal(tree.hides.length,4);
  for(const spot of tree.hides)assert(r.sheltered(spot.x,spot.y));
  assert.equal(tree.branches[0].dir,-tree.branches[1].dir);
  assert.equal(tree.branches[2].dir,-tree.branches[1].dir);
 }
 for(const a of [west,east])for(const b of [west,east]){
  const from=a.hides[1],to=b.hides[3],path=r.canopyPath(from,to);
  assert.equal(path.at(-1),to);
  let prev=from;
  for(const p of path){
   if(p.y!==prev.y)assert(p.x===prev.x&&(p.x===west.x||p.x===east.x));
   if(Math.abs(p.x-prev.x)>120)assert.equal(p.y,0);
   prev=p;
  }
 }
 junglePlace(g,1059);g.tick();assert(!r.done);assert(r.chroma.e.hp>0);
});
test('Reina can ascend all six Twinveil branches in every form',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const side of [0,1]){
  const {g,r}=jungleFixture(13,form),tree=r.areaInfo.trees[side];
  junglePlace(g,tree.x+tree.side*24);
  for(const b of tree.branches){
   const target=tree.x+b.dir*24;
   for(let i=0;i<80;i++){
    g.input.x=Math.abs(g.p.x-MARSH_W-target)>3?Math.sign(target+MARSH_W-g.p.x):0;
    if(i===0||form==='earth'&&i===17){g.actionInput('jump',true);g.actionInput('jump',false);}
    g.advance();
   }
   assert.equal(g.p.y,b.top,form+' tree '+side+' x '+(g.p.x-MARSH_W)+' hang '+!!r.hang);
  }
 }
});
test('Twinveil flashes recur behind the ridge and water advances on the game clock',()=>{
 const {stormWindows,hollowWater}=vm.runInNewContext('({stormWindows,hollowWater})',context);
 const g=new Glade({start:'jungle',jungleArea:13,ai:'idle'});
 const r=g.ruins,s=r.storm;
 assert(stormWindows[r.area+1].length>=3);
 for(let n=0;n<3;n++){
  const next=s.nextFlash;
  assert(next-g.frame>=480&&next-g.frame<=720);
  ticks(g,next-g.frame);
  assert.equal(s.skyAt,next);assert.equal(s.flashAt,next);
  assert.equal(s.strike,null);
 }
 const sample=f=>{
  const strokes=[];
  const gradient={addColorStop(){}};
  const c=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
   lineTo(x,y){if(x>570&&x<664&&y>235)strokes.push([x,y]);}},
   {get:(obj,key)=>obj[key]??(()=>{})});
  hollowWater(c,f,0);
  return strokes;
 };
 const a=sample(90),b=sample(92);
 assert(a.length>70);
 assert.deepEqual(a,sample(90));
 assert.notDeepEqual(a,b);
});
