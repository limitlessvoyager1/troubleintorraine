const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const start=html.indexOf('function reinaStage23Frame(');
const end=html.indexOf('// Stage 1 atlases:',start);
const select=new Function('clamp','heightAboveFloor','onFloor','reinaAirAttack','REINA_JUMP',
  html.slice(start,end)+';return reinaStage23Frame;')(
  (v,a,b)=>Math.max(a,Math.min(b,v)),p=>p.y-(p.floorY??0),p=>p.y<=(p.floorY??0),
  m=>m.form==='normal'&&['slash','drop'].includes(m.id),{height:126});
test('elemental jumps follow takeoff, ascent, descent and landing',()=>{
 const g={frame:10,p:{y:0,leap:{form:'fire',takeoff:10,launch:16}}};
 assert.equal(select(g,'fire','fireAir5'),'stage23_jump_0');
 g.p.leap=null;g.p.y=60;g.p.vy=20;
 assert.equal(select(g,'ice','jump0'),'stage23_jump_4');
 g.p.y=10;g.p.vy=-20;
 assert.equal(select(g,'earth','earthJump'),'stage23_jump_9');
 g.p.y=0;g.p.reinaJumpLandAt=9;
 assert.equal(select(g,'storm','idle'),'stage23_jump_10');
 assert.equal(select(g,'normal','idle'),null);
});
test('Normal attack frames follow combat windows and landing recovery',()=>{
 const m={form:'normal',id:'shot',start:10,def:{length:24,windows:[{first:8,last:9}]}};
 const g={frame:10,p:{move:m}};
 assert.equal(select(g,'normal','shot0'),'stage23_shot_0');
 g.frame=18;assert.equal(select(g,'normal','shot1'),'stage23_shot_6');
 g.frame=30;assert.equal(select(g,'normal','shot3'),'stage23_shot_10');
 m.id='drop';m.landedAt=28;m.landingRecovery=8;
 assert.equal(select(g,'normal','aerial10'),'stage23_drop_9');
 m.form='fire';assert.equal(select(g,'fire','jump0'),null);
});
test('all published stage two and three sheets are loaded and calibrated',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const dir=path.join(root,'dist/assets/reina',form);
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  for(const move of form==='normal'?['slash','drop','dodge','shot','power']:['jump']){
   const def=manifest.moves[move];
   assert.equal(def.frames,12);assert.ok(fs.existsSync(path.join(dir,def.file)));
  }
 }
 assert.match(html,/manifest\.baseline-box\.y-\(REINA_ATLAS_ARC\[move\]\?\.\[i\]\?\?0\)/);
 assert.match(html,/stage23_.*move/);
});
