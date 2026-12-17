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

test('revision 7 tracks every edited drawing and distinguishes localized repairs from outline cleanup',()=>{
 assert.equal(manifest.scabbardDesign.cleanupRevision,7);
 const rows=fs.readFileSync(path.join(root,'art-briefs/reina-underwater-cleanup-review.csv'),'utf8').trim().split(/\r?\n/).slice(1);
 const ids=new Set(rows.map(r=>r.split(',').slice(0,2).join(':')));
 assert.equal(ids.size,312); assert.equal(rows.length,312);
 let sheets=0,drawings=0,localized=0;
 for(const [name,m] of Object.entries(manifest.moves)){
  const review=m.cleanupReview;if(!review)continue;
  sheets++;drawings+=m.frames;localized+=review.localizedHipFrames.length;
  assert.equal(review.revision,7);assert.equal(review.frameCount,m.frames);assert.deepEqual(review.filmGapPx,[4,6]);
  for(let i=0;i<m.frames;i++)assert(ids.has(name+':'+i),name+' '+i);
  for(const i of review.localizedHipFrames)assert(rows.some(r=>r.startsWith(name+','+i+',localized')||r.startsWith(name+','+i+',"localized')),name+' '+i);
 }
 assert.equal(sheets,23);assert.equal(drawings,312);assert.equal(localized,121);
 assert.equal(manifest.moves['knockback-sheathed'].cleanupReview.detachedGripCorrectionFrame,3);
});

test('V8 equipment review accounts for each unique underwater drawing and both hands',()=>{
 assert.equal(manifest.scabbardDesign.equipmentRevision,8);
 const rows=fs.readFileSync(path.join(root,'art-briefs/reina-underwater-v8-review.csv'),'utf8').trim().split(/\r?\n/).slice(1);
 const ids=new Set(rows.map(r=>r.split(',').slice(0,2).join(':')));
 assert.equal(rows.length,456);assert.equal(ids.size,456);
 const seen=new Set();let total=0,changed=0,projected=0;
 for(const [n,d] of Object.entries(manifest.moves)){
  if(seen.has(d.file))continue;seen.add(d.file);
  const v=d.equipmentReviewV8;assert.equal(v.reviewedFrames,d.frames,n);
  assert.equal(v.canonicalRightSwordHand,'right');assert.equal(v.canonicalRightPalmHand,'left');
  assert.equal(new Set(v.editedFrames).size,v.editedFrames.length,n);
  for(let i=0;i<d.frames;i++)assert(ids.has(n+':'+i),n+' '+i);
  for(const i of v.editedFrames){assert(i>=0&&i<d.frames,n);assert(rows.some(r=>r.startsWith(n+','+i+',1,')),n+' '+i);}
  for(const p of v.gripProjection){assert(p.frame>=0&&p.frame<d.frames,n);assert(Number.isFinite(p.angleDeg));projected++;}
  total+=d.frames;changed+=v.editedFrames.length;
 }
 assert.equal(total,456);assert(changed>=260);assert(projected>=100);
 for(const name of ['swim','swim-up','swim-down','stroke','surge','bend-up','bend-down','turn','idle-to-swim','swim-to-idle','enter']){
  let d=manifest.moves[name];assert.equal(d.equipmentReviewV8.gripProjection.length,d.frames,name);
 }
 for(const name of ['swim','stroke','surge'])for(const p of manifest.moves[name].equipmentReviewV8.gripProjection)assert(Math.abs(p.angleDeg)<=22,name);
});
