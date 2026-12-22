const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,FOREST_ROOMS,MORWEN,morwenPlace,morwenPhase,morwenChoose,morwenEnd,morwenCast,morwenHit,morwenBlindMiss,morwenSummon,morwenArrow,morwenWind,morwenOrbs,guardUnblockable};',context);
const {Glade,FOREST_ROOMS,MORWEN,morwenPlace,morwenPhase,morwenChoose,morwenEnd,morwenCast,morwenHit,morwenBlindMiss,morwenSummon,morwenArrow,morwenWind,morwenOrbs,guardUnblockable}=context.api;
function tick(g,n){while(n-->0)g.tick()}
function arena(form='normal',gap=360,key='square'){
 const g=new Glade({start:'enchanted-forest',forestArea:FOREST_ROOMS.findIndex(a=>a.key===key),gem:form,gemTime:'unlimited',ai:'idle'});
 tick(g,60);const e=morwenPlace(g),r=g.ruins,w=e.morwen,p=g.p;
 p.x=e.x-gap;p.face=1;w.next=Infinity;
 return {g,e,w,r,p};
}
test('one Morwen at each of four encounters, none in Arcane Caverns or underwater',()=>{
 const expected=['square','tombs','willow','undercroft'];
 const river={willow:3,bamboo:4,depths:7,undercroft:9};
 for(const k of [...expected,'cavern','crown','drowned','library','crypt','bamboo','depths']){
  const g=new Glade({start:k in river?'moonveil':'enchanted-forest',forestArea:FOREST_ROOMS.findIndex(a=>a.key===k),moonveilArea:river[k],gem:'normal',ai:'live',heroHP:true});
  tick(g,180);
  assert.equal(g.ruins.areaInfo.key||g.ruins.areaInfo.id,k);
  assert.equal(g.ruins.spirits.filter(e=>e.morwen).length,expected.includes(k)?1:0,k);
 }
});
test('defeating Morwen while injured gives half healing and leaves the wound active',()=>{
 const {g,e,w,p}=arena();
 morwenHit(g,e,999,'arrow');p.hp=50;p.x=e.x;tick(g,59);
 assert(context.startReinaBleed(g,'Bite'));tick(g,3);
 assert.equal(p.hp,62.5);assert.ok(p.isBleeding);assert.equal(w.pickup,null);
});
test('phase never regresses; only one Forbidden Chapter even after healing',()=>{
 const {g,e,w}=arena();e.hp=e.max*.6;assert.equal(morwenPhase(e),2);e.hp=e.max;assert.equal(morwenPhase(e),2);
 e.hp=e.max*.15;morwenPhase(e);assert.equal(morwenChoose(g,e),'chapter');morwenCast(g,e,'chapter');tick(g,181);
 e.hp=e.max;assert.equal(morwenPhase(e),3);assert.notEqual(morwenChoose(g,e),'chapter');assert(w.haste);
});
test('blast has a lethal threshold, cracked book, dodge window and vulnerability',()=>{
 for(const [hp,damage,dodge,left] of [[35,0,0,0],[17.5,50,0,0],[100,50,0,82.5],[100,0,8,100],[100,0,9,65]]){
  const {g,e,p,w}=arena();p.hp=hp;morwenCast(g,e,'chapter');if(damage)morwenHit(g,e,damage,'arrow','normal',{},true);
  tick(g,180-dodge);if(dodge)g.command('dodge');tick(g,dodge);assert.equal(p.hp,left);
  const prev=e.hp;morwenHit(g,e,8,'arrow');assert.equal(prev-e.hp,10);assert(w.exhaust);
 }
});
test('siphon healing, bleeding, 1 HP floor and interruptions',()=>{
 for(const bleeding of [true,false]){
  const {g,e,p}=arena();p.hp=2;p.isBleeding=bleeding;e.hp=200;morwenCast(g,e,'drain');tick(g,44);
  assert.equal(p.hp,1);assert.equal(e.hp,200+e.max*(bleeding?.03:.02));
 }
 for(const stop of ['distance','dodge','hit']){
  const {g,e,p,w}=arena();morwenCast(g,e,'drain');tick(g,30);
  if(stop==='distance')p.x=1170;else if(stop==='dodge')g.command('dodge');else morwenHit(g,e,e.max*.06,'arrow');
  tick(g,2);assert.equal(w.move,null);
 }
});
test('summon limits, counter elements, escape and health pickup',()=>{
 for(const [form,type] of Object.entries({...MORWEN.opposite,magnetic:'hollow',normal:'hollow'})){
  const {g,e,p,w,r}=arena(form);w.phase=2;
  for(let i=0;i<3;i++)morwenSummon(g,e,{x:1450});
  assert.equal(w.allies.length,2);assert.equal(w.allies[0].spirit.type,type);
  morwenHit(g,e,999,'arrow');assert(w.pickup);assert(!r.spirits.some(z=>z.summoner));p.hp=50;p.x=e.x;tick(g,62);assert.equal(p.hp,75);
 }
});
test('beam elements, matching resistance, opposed weakness and last earth knockdown',()=>{
 for(const [form,loss] of [['normal',5],['ice',2.5],['fire',6.25]]){
  const {g,e,p}=arena(form);for(let i=0;i<25;i++)assert(MORWEN.elements.includes(morwenCast(g,e,'beam').element));
  morwenCast(g,e,'beam','ice');tick(g,50);assert.equal(p.hp,100-loss);
 }
 const {g,e,p}=arena();morwenCast(g,e,'beam','earth');tick(g,122);assert(p.down>g.frame);
});
test('blind uses a seeded miss roll, exceptions, mist blocking and storm cure',()=>{
 const {g,r,p,e}=arena('normal',150);r.blind=g.frame+300;
 let seed=17,n=0;context.Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<1000;i++){if(morwenBlindMiss(g,'slash'))n++;assert(!morwenBlindMiss(g,'grab'));assert(!morwenBlindMiss(g,'fusion'))}
 assert(n>455&&n<545);morwenWind(g);assert.equal(r.blind,0);
 g.input.guard=true;morwenCast(g,e,'mist');tick(g,31);assert.equal(p.hp,98);assert.equal(r.blind,0);
});
test('binding locks inputs, shortens on struggle and grants 30 ticks of immunity',()=>{
 for(const [form,amount] of [['normal',6],['earth',10]]){
  const {g,e,p,r}=arena(form);morwenCast(g,e,'bind');tick(g,48);assert(r.bound);
  const x=p.x;g.input.x=1;g.actionInput('attack',true);g.actionInput('attack',false);assert(!p.move);
  tick(g,119-amount);assert.equal(p.x,x);assert(r.bound);tick(g,1);assert(!r.bound);assert.equal(r.immuneChain,g.frame+30);
 }
});
test('parry sends two orbs back and staggers her',()=>{
 const {g,e,w,p}=arena(),cast=morwenCast(g,e,'arcane');
 for(let i=0;i<2;i++){
  g.input.guard=true;p.guardState.pressUntil=g.frame+5;
  const q={x:p.x+10,y:p.y+86,angle:Math.PI,life:240,cast,witchOrb:true,projectile:true,owner:e};
  w.orbs.push(q);morwenOrbs(g,e);assert(q.back);
  q.x=e.x;q.y=e.y+86;morwenOrbs(g,e);
 }
 assert(Math.abs(e.hp-e.max*.92)<1e-6);assert(w.stun>g.frame);
});
test('an arrow into the eye counts double toward breaking the spell, but mist travel rejects damage',()=>{
 const {g,e,w}=arena();morwenCast(g,e,'bind');assert(morwenArrow(g,{...w.book,life:10,damage:6,dir:1,speed:900}));assert.equal(w.move?.id,'bind');assert.equal(w.move.broken,12);
 assert(morwenArrow(g,{...w.book,life:10,damage:13,dir:1,speed:900}));assert(!w.move);assert.equal(w.stun,g.frame+40);
 tick(g,41);morwenCast(g,e,'shift');tick(g,20);assert(!morwenHit(g,e,10,'arrow'));
 for(const key of ['bind','drain','chapter'])assert(guardUnblockable({},MORWEN.spells[key].name));
});
test('normal charged pairs can reach the actual book above the hat and halve the explosion',()=>{
 const {g,e,w,p}=arena('normal',366,'square');e.hp=88;morwenCast(g,e,'chapter');
 for(let i=0;i<180;i++){if(i%44===0&&i<176)g.command('power');g.tick();}
 assert.equal(e.hp,32);assert.equal(p.hp,82.5);assert(w.weakened);
});
test('graveyard summons before attempting to heal; close pressure triggers passage',()=>{
 const {g,e,w}=arena('normal',370,'tombs');e.hp=212;morwenPhase(e);assert.equal(morwenChoose(g,e),'summon');
 w.hits=[g.frame-85,g.frame-44,g.frame];assert.equal(morwenChoose(g,e),'shift');
 w.hits=[];w.close=60;assert.equal(morwenChoose(g,e),'shift');
});
test('bound combo follows a catch but fails against a sidestep',()=>{
 for(const avoid of [true,false]){
  const {g,e,w,p}=arena();w.phase=2;w.link=true;morwenCast(g,e,'bind');tick(g,24);
  if(avoid)p.x-=110;
  tick(g,34);assert.equal(w.move?.id,avoid?undefined:'drain');
 }
});
test('a hover rejects ground combos, channeling lets Reina hit and cancel a summon',()=>{
 const {g,e,w}=arena();assert(!morwenHit(g,e,15,'Combo'));morwenCast(g,e,'summon');tick(g,25);
 assert(morwenHit(g,e,15,'Combo'));assert.equal(w.move?.id,'summon');
 assert(morwenHit(g,e,e.max*.06-15,'Combo'));assert.equal(w.move,null);assert(!w.allies.length);
});
test('arrows can pop homing spheres',()=>{
 const {g,e,w}=arena();morwenCast(g,e,'arcane');tick(g,33);const o=w.orbs[0];
 assert(morwenArrow(g,{x:o.x,y:o.y,life:9,dir:1,speed:720}));tick(g,1);assert.equal(w.orbs.length,0);
});
test('6% of her health breaks a grimoire spell; the count restarts with each spell',()=>{
 const {g,e,w}=arena(),need=e.max*MORWEN.spellBreak;
 assert.equal(MORWEN.spellBreak,.06);assert.deepEqual([...MORWEN.breakable],['beam','arcane','summon','bind','drain']);
 for(const id of MORWEN.breakable){
  w.stun=0;morwenCast(g,e,id);morwenHit(g,e,need/2,'arrow');assert.equal(w.move?.id,id,id+' survives half');
  morwenHit(g,e,need/2,'arrow');assert.equal(w.move,null,id+' breaks');assert.equal(w.stun,g.frame+40);
  tick(g,41);
 }
 morwenCast(g,e,'bind');morwenHit(g,e,need*.9,'arrow');morwenEnd(g,e);
 morwenCast(g,e,'bind');morwenHit(g,e,need*.5,'arrow');assert.equal(w.move?.id,'bind');
});
test('the break ignores the stagger lockout and keeps spheres already released',()=>{
 const {g,e,w}=arena(),need=e.max*MORWEN.spellBreak;
 w.lock=g.frame+999;morwenCast(g,e,'arcane');tick(g,48);const n=w.orbs.length;assert(n>0);
 morwenHit(g,e,need,'arrow');assert.equal(w.move,null);assert(w.stun>g.frame);assert.equal(w.orbs.length,n);
});
test('Blinding Mist, Phantom Passage and Forbidden Chapter are never broken',()=>{
 for(const id of ['mist','shift','chapter']){
  const {g,e,w}=arena();morwenCast(g,e,id);
  if(id==='shift')morwenHit(g,e,e.max*.2,'arrow');else{morwenHit(g,e,e.max*.1,'arrow');morwenHit(g,e,e.max*.1,'arrow','normal',{},true);}
  assert.equal(w.move?.id,id,id);
 }
});
