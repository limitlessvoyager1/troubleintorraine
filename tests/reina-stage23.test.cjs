const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const start=html.indexOf('function reinaStage23Frame(');
const end=html.indexOf('// Stage 1 atlases:',start);
const art={};
const select=new Function('art','clamp','heightAboveFloor','onFloor','reinaAirAttack','REINA_JUMP','NADARE','KUGUTSU',
  html.slice(start,end)+';return reinaStage23Frame;')(
  art,
  (v,a,b)=>Math.max(a,Math.min(b,v)),p=>p.y-(p.floorY??0),p=>p.y<=(p.floorY??0),
  m=>m.form==='normal'&&['slash','drop'].includes(m.id),{height:126},{kipStart:8,kipEnd:24},
  {hits:[{start:6,active:3,recover:14},{start:8,active:3,recover:14},{start:10,active:4,recover:18}]});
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
 assert.match(html,/manifest\.baseline-box\.y-\(def\.arc\?\.\[i\]\?\?REINA_ATLAS_ARC\[move\]\?\.\[i\]\?\?0\)/);
 assert.match(html,/stage23_.*move/);
});
test('elemental attack sheets follow their active form and move timing',()=>{
 art.fire={stage23Moves:{dragon:{frames:12,tell:[0,3],active:[4,9],recover:[10,11]}}};
 const m={form:'fire',id:'dragon',start:0,def:{length:24,windows:[{first:8,last:12}]}};
 const g={frame:0,p:{move:m}};
 assert.equal(select(g,'fire','dragon0'),'stage23_dragon_0');
 g.frame=7;assert.equal(select(g,'fire','dragon0'),'stage23_dragon_3');
 g.frame=8;assert.equal(select(g,'fire','dragon1'),'stage23_dragon_4');
 g.frame=13;assert.equal(select(g,'fire','dragon3'),'stage23_dragon_10');
 assert.equal(select(g,'ice','dragon0'),null);
});
test('held elemental charges repeat their manifest loop frames',()=>{
 art.fire={stage23Moves:{charge:{frames:12,tell:[0,4],active:[5,7],recover:[8,11],loop:[2,4]}}};
 const m={form:'fire',id:'charge',start:0,def:{length:32,windows:[{first:20,last:22}]}};
 const g={frame:12,p:{move:m}};
 assert.equal(select(g,'fire','charge0'),'stage23_charge_3');
 g.frame=18;assert.equal(select(g,'fire','charge0'),'stage23_charge_2');
});
test('elemental combo sheets select the matching hit and its windup strike recovery frames',()=>{
 art.storm={stage23Moves:{combo:{frames:36}}};
 const m={form:'storm',id:'combo',comboIndex:4,start:0,def:{length:20,windows:[{first:8,last:10}]}};
 const g={frame:8,p:{move:m}};
 assert.equal(select(g,'storm','combo0'),'stage23_combo_26');
 g.frame=17;assert.equal(select(g,'storm','combo0'),'stage23_combo_29');
});
test('Magnetic combo art follows the levitating weapon sequence step',()=>{
 art.magnetic={stage23Moves:{combo:{frames:18}}};
 const m={form:'magnetic',id:'combo',start:0,def:{length:32,windows:[{first:8,last:12}]},
  remote:{step:2,since:10,phase:'strike'}};
 const g={frame:20,p:{move:m}};
 assert.equal(select(g,'magnetic','combo0'),'stage23_combo_14');
});
test('all Stage 5 and 6 attack sheets are wired for runtime loading',()=>{
 for(const [form,moves] of Object.entries({
  fire:['charge','flying','slash','drop','dodge','dragon','spin','shot','power'],
  ice:['charge','slash','drop','drop-kip','dodge','dragon','hyper','spin','shot','power'],
  storm:['combo','charge','flying','slash','drop','dodge','dragon','hyper','spin','shot','power'],
  magnetic:['combo','charge','flying','slash','drop','dodge','dragon','hyper','spin','shot','power']
 })){
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/reina',form,'manifest.json')));
  for(const move of moves){assert.ok(manifest.moves[move],`${form}/${move}`);}
 }
 assert.match(html,/art\[form\]\.stage23Moves=manifest\.moves/);
 assert.match(html,/stage23Moves\?\.\[moveName\]/);
});
test('Normal never restarts anticipation after launch or flashes old aerial art on landing',()=>{
 const loaded={normal:{stage23Moves:{jump:{frames:12}}}};
 const frame=new Function('art','clamp','heightAboveFloor','onFloor','REINA_JUMP',html.slice(start,end)+';return reinaStage23Frame;')(
  loaded,(v,a,b)=>Math.min(b,Math.max(a,v)),p=>p.y,p=>!p.y,{height:126});
 const g={frame:21,p:{leap:{form:'normal',launched:true},jumpStart:20,vy:40,y:10}};
 assert.equal(frame(g,'normal','aerial7'),'stage23_jump_3');
 Object.assign(g.p,{leap:null,normalLandAt:60,y:0,vy:0});
 g.frame=60;assert.equal(frame(g,'normal','aerial10'),'stage23_jump_10');
 g.frame=62;assert.equal(frame(g,'normal','aerial10'),'stage23_jump_11');
});
test('legacy palette is scoped to Reina and preserves alpha and effect assets',()=>{
 const code=html.slice(html.indexOf('function reinaLegacyPalette('),html.indexOf('async function loadSprite(form,key)'));
 const pixels=new Uint8ClampedArray([30,65,230,201,166,166,166,124,255,40,5,230]);
 const ctx={drawImage(){},getImageData(){return {data:pixels}},putImageData(){}};
 const filter=new Function('document','REINA_STAGE1_FORMS',code+';return reinaLegacyPalette;')({createElement:()=>({getContext:()=>ctx})},['normal']);
 const raw={width:3,height:1};
 assert.equal(filter('normal','bolt',raw),raw);assert.equal(filter('spirit','idle',raw),raw);
 filter('normal','charge0',raw);assert(pixels[2]<110);assert(pixels[4]<150);
 assert.equal(pixels[3],201);assert.equal(pixels[7],124);assert.equal(pixels[8],255);
});
