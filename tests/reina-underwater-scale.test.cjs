const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const p=path.resolve(__dirname,'../dist/assets/reina/underwater'),manifest=JSON.parse(fs.readFileSync(path.join(p,'manifest.json')));
const {ARROW_MUZZLE}=require('../dist/reina-underwater.js');
test('all 456 unique underwater drawings have independent visual scale review records in tolerance',()=>{
 const seen=new Set();let frames=0;
 assert.deepEqual(manifest.cell,[448,448]);assert.equal(manifest.centerX,224);assert.equal(manifest.centerY,224);assert.equal(manifest.headHeightTarget,29);assert.deepEqual(manifest.headHeightTolerance,[27,31]);
 for(const m of Object.values(manifest.moves)){
  const r=m.headScaleReview;assert(r, m.file);
  assert.equal(r.estimatedBefore.length,m.frames);assert.equal(r.appliedScale.length,m.frames);
  assert.equal(r.target,29);
  for(let i=0;i<m.frames;i++){const h=r.estimatedBefore[i]*r.appliedScale[i];assert(h>=27&&h<=31,`${m.file} ${i}: reviewed height ${h}`);}
  if(!seen.has(m.file)){seen.add(m.file);frames+=m.frames;}
  const b=fs.readFileSync(path.join(p,m.file));assert.equal(b.readUInt32BE(16),m.cols*448);assert.equal(b.readUInt32BE(20),Math.ceil(m.frames/m.cols)*448);
 }
 assert.equal(seen.size,38);assert.equal(frames,456);
 assert.deepEqual(manifest.moves.idle.headScaleReview,manifest.moves.tread.headScaleReview);
});
test('scaled launcher offsets stay synchronized with the runtime fallbacks, projectiles keep their independent cells',()=>{
 for(const [name,muzzle] of Object.entries(ARROW_MUZZLE))assert.deepEqual(manifest.moves[name].muzzle,muzzle);
 assert.deepEqual(manifest.projectiles.arrow.cell,[192,96]);assert.deepEqual(manifest.projectiles['arrow-power'].cell,[192,96]);assert.deepEqual(manifest.projectiles['arrow-hit'].cell,[128,128]);
});
test('every normalized body still shares frame counts with its synchronized water effects',()=>{
 for(const m of Object.values(manifest.moves)){
  const [w,h]=m.fxCell||manifest.cell;
  if(m.fx){const b=fs.readFileSync(path.join(p,m.fx));assert.equal(b.readUInt32BE(16),w*m.cols);assert.equal(b.readUInt32BE(20),h*Math.ceil(m.frames/m.cols));}
  if(m.fxPages){assert.equal(m.fxPages.reduce((a,page)=>a+page.frames,0),m.frames);for(const page of m.fxPages){const b=fs.readFileSync(path.join(p,page.file));assert.equal(b.readUInt32BE(16),w*page.cols);assert.equal(b.readUInt32BE(20),h*Math.ceil(page.frames/page.cols));}}
 }
});
