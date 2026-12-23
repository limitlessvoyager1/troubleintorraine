const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname,'../dist/assets/emreldon');
const art = require(path.join(dir,'manifest.json'));
const [width,height] = art.cell;
const {moves,baseline} = art;
const flight = Array.from({length:12},(_,i)=>i);

function checkPng(file,move) {
  const image = fs.readFileSync(path.join(dir,file));
  assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a',file);
  assert.equal(image[25],6,'Expected RGBA in '+file);
  const w=width*move.cols, h=height*Math.ceil(move.frames/move.cols);
  assert.ok(Math.max(w,h)<=4096);
  assert.equal(image.readUInt32BE(16),w,file);
  assert.equal(image.readUInt32BE(20),h,file);
}

test('Emreldon movement and reactions use one right-facing grid and size',()=>{
  assert.equal(art.creature,'emreldon');
  assert.equal(art.facing,'right');
  assert.equal(art.centerX,width/2);
  assert.equal(art.drawHeight,166*1.5);
  assert.ok(Math.abs(art.idleHeight/art.drawHeight-1.3)<.02);
  assert.equal(art.motionCheck,true);
  const keys=['hoverForward','hoverBack','wingHop','hit','stagger','groundedHit','defeat'];
  assert.equal(new Set(keys.map(k=>moves[k].file)).size,keys.length);
  for(const key of keys){
    const move=moves[key];
    assert.equal(move.cols,6);
    assert.equal(move.frames,12);
    assert.equal(move.bounds.length,move.frames);
    assert.equal(move.centerX??art.centerX,art.centerX);
    assert.equal(move.baseline??baseline,baseline);
    assert.deepEqual(move.cell??art.cell,art.cell);
    assert.equal(move.loop,['hoverForward','hoverBack','stagger'].includes(key));
    checkPng(move.file,move);
    move.bounds.forEach(([l,t,r,b],i)=>{
      assert.ok(4<=l&&l<r&&r<=width-4&&4<=t&&t<b&&b<=height-4,key);
      if(move.airborne.includes(i))assert.ok(b<baseline-4,key);
      else assert.equal(b,baseline,key+' '+i);
    });
  }
});

test('Both hover directions keep the feet 20–40 game pixels above the floor',()=>{
  assert.notDeepEqual(moves.hoverForward.bounds,moves.hoverBack.bounds);
  for(const move of [moves.hoverForward,moves.hoverBack]){
    assert.deepEqual(move.airborne,flight);
    const heights=move.bounds.map(box=>(baseline-box[3])*art.drawHeight/art.idleHeight);
    assert.ok(Math.min(...heights)>=20&&Math.max(...heights)<=40);
    assert.ok(Math.max(...heights)-Math.min(...heights)>10);
    heights.forEach((h,i)=>assert.ok(Math.abs(h-heights[(i+1)%heights.length])<6));
  }
});

test('Wing Hop takes off once, clears the ground and lands on the original baseline',()=>{
  const lift=moves.wingHop.bounds.map(b=>baseline-b[3]);
  assert.deepEqual(moves.wingHop.airborne,flight.slice(2,10));
  const apex=lift.indexOf(Math.max(...lift));
  assert.ok(apex===5||apex===6);
  for(let i=2;i<=10;i++)assert.ok(i<=apex?lift[i]>lift[i-1]:lift[i]<lift[i-1]);
});

test('Air flinch, Earth grounding, planted stagger and kneeling defeat have distinct contact phases',()=>{
  assert.deepEqual(moves.hit.airborne,flight);
  assert.deepEqual(moves.groundedHit.airborne,[0,1,2]);
  assert.deepEqual(moves.stagger.airborne,[]);
  assert.deepEqual(moves.defeat.airborne,[]);
  assert.ok(moves.defeat.bounds.at(-1)[1]>moves.defeat.bounds[0][1]+80);
  assert.equal(moves.defeat.fx,'defeat-fx.png');
  checkPng(moves.defeat.fx,moves.defeat);
});
