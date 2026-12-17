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
