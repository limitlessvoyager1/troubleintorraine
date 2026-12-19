const {test}=require('node:test');
const assert=require('node:assert/strict');
const {LIONFISH,makeLionfish,updateLionfish,tickLionfishPoison}=require('../dist/lionfish.js');

function setup(x=390,y=300) {
 const e=makeLionfish(800,291), hits=[];
 const p={x,y,frame:0,zone:{x0:100,x1:2900},wet:true,g:{options:{}},
  updateWaterKnock:()=>false,takeHit:(_enemy,damage,options)=>{hits.push({damage,options});return true;}};
 function advance(n){
  for(let i=0;i<n;i++){p.frame++;tickLionfishPoison(p);updateLionfish(e,p,()=>0,()=>600);}
 }
 function force(attack){
  Object.assign(e,{state:attack,started:p.frame-LIONFISH[attack].tell,aim:{x:-1,y:0},didHit:false});
 }
 return {e,p,hits,advance,force};
}

test('Lionfish jet stops at one quarter screen, and can only hit once',()=>{
 const outside=setup(711-281);outside.force('jet');outside.advance(18);
 assert.equal(LIONFISH.jetRange,280);assert.deepEqual(outside.hits,[]);
 const inside=setup(711-250);inside.force('jet');inside.advance(18);
 assert.deepEqual(inside.hits.map(h=>h.damage),[15]);
});
test('Suction pulls Reina into poison spines and bite strikes near the jaw',()=>{
 const suction=setup(540);suction.force('suction');suction.advance(32);
 assert(suction.p.x>620&&suction.p.x<660);assert(suction.p.lionfishPoison);
 assert(suction.hits.some(h=>h.damage===10));
 const bite=setup(665);bite.force('bite');bite.advance(6);
 assert(bite.hits.some(h=>h.damage===23));
});
test('Suction stops Reina outside the body even when the pull starts inside the clearance',()=>{
 for(const face of [-1,1]){
  const {e,p,hits,advance,force}=setup(800+face*132,275);
  force('suction');
  Object.assign(e,{face,angle:-.38,aim:{x:face*Math.cos(.38),y:-Math.sin(.38)}});
  const x=e.x+face*6*Math.sin(e.angle),y=e.y-6*Math.cos(e.angle);
  for(let i=0;i<40;i++){
   advance(1);
   const dx=(p.x-x)*face,dy=p.y-y;
   const forward=dx*Math.cos(e.angle)+dy*Math.sin(e.angle);
   const vertical=dy*Math.cos(e.angle)-dx*Math.sin(e.angle);
   assert((forward/124)**2+(vertical/76)**2>1,'Reina entered the lionfish body');
  }
  assert(p.lionfishPoison);assert.equal(hits.filter(hit=>hit.damage===10).length,1);
  assert.equal(Math.sign(p.vx),face);
  assert.equal(e.suctionRepelled,true);
  p.x+=p.vx*3;
  const releasedX=p.x;
  advance(12);
  assert.equal(p.x,releasedX,'the same suction must not cancel the bounce');
 }
});
test('Spines sting during recovery, refresh poison and stop after defeat',()=>{
 const {e,p,hits,advance}=setup(750);
 e.state='hurt';e.stun=1000;advance(65);
 assert.deepEqual(hits.map(h=>h.damage),[10,10,3]);
 assert.deepEqual(hits[0].options,{unavoidable:true});
 assert.deepEqual(hits[2].options,{unavoidable:true,recoil:false});
 e.hp=0;advance(301);
 assert.equal(hits.filter(h=>h.damage===10).length,2);
 assert.equal(p.lionfishPoison,undefined);
});
const {lionfishMouth}=require('../dist/lionfish.js');
test('Mouth origin follows the painted head at upward and downward pitches in both facings',()=>{
 for(const face of [-1,1])for(const angle of [-.75,0,.75]){
  const e={x:800,y:320,angle,face};
  const origin=lionfishMouth(e);
  const x=e.x-face*(-89*Math.cos(angle)+13*Math.sin(angle));
  const y=e.y+89*Math.sin(angle)+13*Math.cos(angle);
  assert.deepEqual(origin,{x,y});
  assert.equal(Math.sign(origin.x-e.x),face);
  assert.equal(Math.sign(origin.y-e.y),Math.sign(angle||1));
 }
});

const fs=require('node:fs'),path=require('node:path');
const {beginLionfishAttack,lionfishDrawing,lionfishHit}=require('../dist/lionfish.js');
const {SunmirrorDive,surfaceAt,floorAt}=require('../dist/sunmirror-lake.js');
const atlasDir=path.resolve(__dirname,'../dist/assets/lionfish');
const manifest=JSON.parse(fs.readFileSync(path.join(atlasDir,'manifest.json')));
test('Lionfish atlas has 76 registered drawings and every attack phase is played',()=>{
 assert.equal(manifest.grounded,false);assert.equal(manifest.pivot,'center');
 assert.equal(manifest.drawLength,384);assert.equal(manifest.motionCheck,true);
 assert.equal(Object.values(manifest.moves).reduce((sum,m)=>sum+m.frames,0),76);
 for(const [name,m] of Object.entries(manifest.moves)){
  const png=fs.readFileSync(path.join(atlasDir,m.file));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[m.cols*manifest.cell[0],Math.ceil(m.frames/m.cols)*manifest.cell[1]]);
  assert(m.frames>=12);
  if(!LIONFISH[name]?.tell)continue;
  const e=makeLionfish(800,291),p={x:600,y:304,frame:0};
  assert(beginLionfishAttack(e,p,name));
  const cfg=LIONFISH[name],seen=new Set();
  for(let t=0;t<cfg.tell+cfg.active+cfg.recovery;t++){
   const drawing=lionfishDrawing(e,t);assert.equal(drawing.name,name);seen.add(drawing.index);
   const range=t<cfg.tell?m.tell:t<cfg.tell+cfg.active?m.active:m.recover;
   assert(drawing.index>=range[0]&&drawing.index<=range[1]);
  }
  assert.equal(seen.size,m.frames,name);
  if(name==='suction')assert.equal(lionfishDrawing(e,cfg.tell+24).index,m.loopSection[0]);
  if(name==='bite')assert.equal(lionfishDrawing(e,cfg.tell+cfg.close).index,m.hit);
 }
});
test('Lionfish bite only strikes on the jaw-closing frame; a missed closure cannot hit late',()=>{
 for(const face of [-1,1]){
  const {e,p,hits,advance}=setup(800+face*145,304);
  assert(beginLionfishAttack(e,p,'bite'));
  e.nextContact=1000; // isolate bite from independent poison spines
  advance(LIONFISH.bite.tell+LIONFISH.bite.close-1);
  assert(!hits.some(h=>h.damage===23));
  const before=p.frame;
  advance(1);assert.equal(p.frame,before+1);assert.equal(lionfishDrawing(e,p.frame).index,7);
  assert.equal(hits.filter(h=>h.damage===23).length,1);
  advance(20);assert.equal(hits.filter(h=>h.damage===23).length,1);
  const miss=setup(800+face*145,304);beginLionfishAttack(miss.e,miss.p,'bite');miss.e.nextContact=1000;
  miss.advance(LIONFISH.bite.tell+LIONFISH.bite.close-1);
  const old=miss.p.x;miss.p.x=800-face*240;miss.advance(1);
  miss.p.x=old;miss.advance(10);
  assert(!miss.hits.some(h=>h.damage===23));assert(miss.e.biteSpent);
 }
});
test('Lionfish swim strokes advance in simulation, hurt is bounded and defeat completes belly-up',()=>{
 const {e,p,advance}=setup(270,304);p.wet=false;
 const seen=new Set();
 for(let i=0;i<120;i++){advance(1);seen.add(lionfishDrawing(e,p.frame).index);}
 assert.equal(seen.size,12);
 e.hp=80;e.stun=p.frame+50;lionfishHit(e,p.frame);
 const hurt=new Set();
 for(let i=0;i<30;i++){hurt.add(lionfishDrawing(e,p.frame).index);advance(1);}
 assert.equal(hurt.size,12);assert.equal(lionfishDrawing(e,p.frame).index,11);
 e.hp=0;lionfishHit(e,p.frame);
 const defeated=new Set();
 for(let i=0;i<70;i++){defeated.add(lionfishDrawing(e,p.frame).index);advance(1);}
 assert.equal(defeated.size,12);assert.equal(lionfishDrawing(e,p.frame).index,11);
});
test('Actual Sunmirror underwater dodge and damage interrupt the Lionfish attack without late bite',()=>{
 const g={options:{ai:'live',heroHP:false},input:{x:0,y:0},p:{hp:100},log(){}};
 const p=new SunmirrorDive(g,{checkpoint:2});g.underwaterTest=p;
 const e=p.enemies.find(e=>e.kind==='lionfish');p.enemies=[e];
 Object.assign(p,{x:e.x-145,y:e.y+13,transition:null,wet:true,vx:0,vy:0});
 e.nextContact=9999;assert(beginLionfishAttack(e,p,'bite'));
 const advance=()=>{p.frame++;updateLionfish(e,p,surfaceAt,floorAt);};
 while(p.frame<LIONFISH.bite.tell+LIONFISH.bite.close-1)advance();
 p.move={name:'sway',age:3};assert(p.invulnerable());advance();p.move=null;
 for(let i=0;i<10;i++)advance();
 assert.equal(g.p.hp,100,'evaded closure must not be retried');
 p.hit(e,10,'combo');assert.equal(e.state,'hurt');assert.equal(lionfishDrawing(e,p.frame).name,'hurt');
 p.hit(e,999,'combo');assert.equal(e.state,'defeat');
});
