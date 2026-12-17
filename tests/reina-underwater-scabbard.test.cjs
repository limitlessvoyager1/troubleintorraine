const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/reina/underwater/manifest.json')));
test('left-hip equipment specification covers each unique underwater atlas drawing',()=>{
 assert.equal(manifest.scabbardDesign.attachment,'anatomical-left-far-hip');
 assert.equal(manifest.scabbardDesign.canonicalFacing,'right');
 assert.equal(manifest.scabbardDesign.mirrorAtRuntime,true);
 const rows=fs.readFileSync(path.join(root,'art-briefs/reina-underwater-scabbard-review.csv'),'utf8').trim().split(/\r?\n/).slice(1);
 const ids=new Set(rows.map(s=>s.split(',').slice(0,2).join(':')));
 assert.equal(rows.length,456);assert.equal(ids.size,456);
 const seen=new Set();for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.scabbardReview.hip,'left',name);assert.equal(m.scabbardReview.framesReviewed,m.frames,name);
  if(seen.has(m.file))continue;seen.add(m.file);for(let i=0;i<m.frames;i++)assert(ids.has(name+':'+i),name+' '+i);
 }assert.equal(seen.size,38);
});
test('draw and sheathe keep the original six drawings, centered pivot and synchronized transition effects',()=>{
 for(const name of ['draw','sheathe']){
  const m=manifest.moves[name];assert.equal(m.frames,6);assert.equal(m.swordState,'transition');
  assert.equal(m.cols,6);assert.equal(m.fx,name+'-fx.png');assert(m.short);
 }
 assert.deepEqual(manifest.cell,[448,448]);assert.equal(manifest.pivot,'center');
 assert.deepEqual(manifest.moves.idle.scabbardReview,manifest.moves.tread.scabbardReview);
});

test('underwater revision 6 declares one constant belt grip and thin film across the reviewed drawings',()=>{
 assert.deepEqual(manifest.scabbardDesign.hiltSize,[26,11]);
 assert.equal(manifest.scabbardDesign.hiltLocalAngleDeg,42);
 assert.deepEqual(manifest.scabbardDesign.airSkinGapPx,[4,6]);
 let count=0,attached=0; const seen=new Set();
 for(const [name,m] of Object.entries(manifest.moves)){
  if(seen.has(m.file))continue;seen.add(m.file);
  assert.equal(m.scabbardReview.frames.length,m.frames,name);
  m.scabbardReview.frames.forEach((r,i)=>{
   count++;assert.equal(r.frame,i,name);assert(r.cleanup);assert(r.occlusion);
   if(r.root){attached++;assert.deepEqual(r.size,[26,11],name);assert(r.root.every(v=>v>=0&&v<448));
    const relative=((r.angle-r.hipAxis+540)%360)-180;
    assert(Math.abs(relative-r.localAngle)<=5,`${name}: ${i}, belt angle ${relative}`);
    assert.equal(r.localAngle,name==='turn'&&i>=7?-42:42);
   }else assert.notEqual(m.swordState,'sheathed',`${name}: ${i}, missing attached grip record`);
  });
 }
 assert.equal(count,456);assert(attached>100);
});
