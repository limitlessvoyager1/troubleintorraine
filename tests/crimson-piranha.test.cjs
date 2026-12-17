const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PIRANHA,makePiranha,beginPiranhaAttack,updatePiranha,piranhaDrawing,piranhaHit}=require('../dist/crimson-piranha');
const {SunmirrorDive,surfaceAt,floorAt}=require('../dist/sunmirror-lake');
function setup(distance,kind){
 const g={options:{ai:'live',heroHP:false},p:{hp:100},input:{x:0,y:0},log(){}};
 const p=new SunmirrorDive(g,{checkpoint:1});g.underwaterTest=p;p.transition=null;p.x=1530;p.y=310;p.vx=p.vy=0;
 const e=makePiranha(p.x+distance,p.y);p.enemies=[e];e.cooldown=0;
 if(kind)beginPiranhaAttack(e,p,kind);return {p,e,g};
}
function advance(p,e,n,callback){for(let i=0;i<n;i++){p.frame++;callback?.(i);updatePiranha(e,p,surfaceAt,floorAt,p.enemies);}}
test('both attacks have twelve independent frames and close at declared drawings',()=>{
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/crimson-piranha/manifest.json')));assert.equal(m.grounded,false);assert.equal(m.pivot,'center');
 for(const kind of ['snap','multi']){
  const {p,e}=setup(190,kind),d=PIRANHA[kind],seen=new Set();
  for(let age=0;age<d.windup+d.active+d.recover;age++)seen.add(piranhaDrawing(e,age).index);
  assert.equal(seen.size,12);
  const hits=d.close.map(a=>piranhaDrawing(e,d.windup+a).index);assert.deepEqual(hits,kind==='snap'?[7]:[3,5,7]);
 }
 for(const move of Object.values(m.moves)){assert.equal(move.frames,12);assert(fs.statSync(path.join(__dirname,'../dist/assets/crimson-piranha',move.file)).size>50000);}
});
test('snap charges fast and only its jaw closure deals damage',()=>{
 const {p,e,g}=setup(190,'snap');const t=PIRANHA.snap.windup+PIRANHA.snap.close[0];
 advance(p,e,t-1);assert.equal(g.p.hp,100);advance(p,e,1);assert.equal(g.p.hp,87);
 advance(p,e,25);assert.equal(g.p.hp,87);
});
test('three independent multi-bite strikes; no extra damage between closure frames',()=>{
 const {p,e,g}=setup(105,'multi');const hits=[];
 for(let t=1;t<72;t++){const before=g.p.hp;advance(p,e,1);if(g.p.hp!==before)hits.push([t,before-g.p.hp]);}
 assert.deepEqual(hits,[[18,5],[30,5],[42,5]]);
});
test('snap cannot home on a player dodging behind the fish',()=>{
 const {p,e,g}=setup(190,'snap');advance(p,e,17);const face=e.face;p.x=e.x+200;p.y=460;advance(p,e,25);assert.equal(e.face,face);assert.equal(g.p.hp,100);
});
test('real underwater dodge invulnerability prevents a bite and damage interrupts enemy windup',()=>{
 const {p,e,g}=setup(105,'multi');advance(p,e,17);p.move={name:'sway',age:3};assert(p.invulnerable());advance(p,e,1);assert.equal(g.p.hp,100);
 p.move=null;p.hit(e,9,'combo');assert.equal(e.state,'hurt');assert.equal(e.hp,27);advance(p,e,32);assert.equal(g.p.hp,100);
 p.hit(e,99,'combo');assert.equal(e.state,'defeat');advance(p,e,65);assert.equal(g.p.hp,100);assert.equal(piranhaDrawing(e,p.frame).index,11);
});
test('live lake spawns four piranhas and a lionfish beyond shallows; idle tour stays peaceful; nearby school staggers attacks',()=>{
 const g={options:{ai:'live'},p:{hp:100},input:{},log(){}};const p=new SunmirrorDive(g,{checkpoint:1});const school=p.enemies.filter(e=>e.kind==='crimson-piranha');assert.equal(school.length,4);assert(school.every(e=>e.x>1120&&e.hp===36));assert.equal(p.enemies.filter(e=>e.kind==='lionfish').length,1);assert.equal(p.wildlife.filter(f=>f.kind==='crimson-piranha').length,0);
 const idle=new SunmirrorDive({...g,options:{ai:'idle'}});assert.equal(idle.enemies.length,0);
 const s=setup(190);const second=makePiranha(s.p.x-125,s.p.y,1);second.cooldown=0;s.p.enemies.push(second);s.p.frame=1;s.p.updateEnemies();assert.equal(s.e.state,'snap');assert.equal(second.state,'swim');
});
test('Sunken Ruins gives the lionfish its own encounter even when the player backtracks',()=>{
 const g={options:{ai:'live',heroHP:true},p:{hp:100},input:{},log(){}};
 const p=new SunmirrorDive(g,{checkpoint:2});
 const school=p.enemies.filter(e=>e.kind==='crimson-piranha'),lion=p.enemies.find(e=>e.kind==='lionfish');
 const piranhaAttacking=e=>e.state==='snap'||e.state==='multi';
 p.wet=true;
 function simulate(x,y,frames){
  p.x=x;p.y=y;
  let lionAttacked=false,schoolAttacked=false;
  for(let i=0;i<frames;i++){
   p.frame++;p.updateEnemies();
   assert(school.every(e=>e.x<=1950));assert(lion.x>=2240);
   const schoolNow=school.some(piranhaAttacking),lionNow=['jet','suction','bite'].includes(lion.state);
   assert(!(schoolNow&&lionNow));
   lionAttacked||=lionNow;schoolAttacked||=schoolNow;
  }
  return {lionAttacked,schoolAttacked};
 }
 assert.deepEqual(simulate(1910,300,320),{lionAttacked:false,schoolAttacked:true});
 for(const e of school)e.state='snap';
 assert.deepEqual(simulate(2200,345,220),{lionAttacked:true,schoolAttacked:false});
 lion.state='suction';
 assert.deepEqual(simulate(2110,330,1),{lionAttacked:false,schoolAttacked:false});
 assert.deepEqual(simulate(1890,290,230),{lionAttacked:false,schoolAttacked:true});
});
