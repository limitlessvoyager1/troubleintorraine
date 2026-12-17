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
 const outside=setup(717-281);outside.force('jet');outside.advance(18);
 assert.equal(LIONFISH.jetRange,280);assert.deepEqual(outside.hits,[]);
 const inside=setup(717-250);inside.force('jet');inside.advance(18);
 assert.deepEqual(inside.hits.map(h=>h.damage),[15]);
});
test('Suction pulls Reina into poison spines and bite strikes near the jaw',()=>{
 const suction=setup(540);suction.force('suction');suction.advance(32);
 assert(suction.p.x>680);assert(suction.p.lionfishPoison);
 assert(suction.hits.some(h=>h.damage===10));
 const bite=setup(665);bite.force('bite');bite.advance(6);
 assert(bite.hits.some(h=>h.damage===23));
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
