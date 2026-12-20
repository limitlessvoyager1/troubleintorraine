const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const dist=path.resolve(__dirname,'../dist');
const manifest=require('../dist/assets/hollow-spirit/manifest.json');
const ctx=vm.createContext({MINE_ART:{},manifest});
for(const file of ['spirit-enemies-v2.js','hollow-scorpion.js'])vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx);
vm.runInContext('hollowAtlas.manifest=manifest;hollowAtlas.images={};',ctx);
const state={type:'hollow',born:0};
const sample=(frame,extra)=>ctx.hollowSpiritFrame({frame,ruins:{}},{...state,...extra});
test('Ruins Hollow Spirit coexists with Hollow Scorpion and leaves Moonveil and other elements alone',()=>{
 assert.equal(typeof ctx.hollowFrame,'function');
 assert.equal(sample(0).name,'form');assert.equal(sample(30).name,'idle');
 assert.equal(sample(91,{gliding:true}).name,'drift');
 assert.equal(ctx.hollowSpiritFrame({frame:60,ruins:{moonveil:true}},state),null);
 for(const type of ['earth','fire','ice','storm'])assert.equal(sample(60,{type}),null);
});
test('all attack drawings play in order with five Wisp Stream extensions exactly six ticks apart',()=>{
 for(const [id,tell,active,recovery] of [['lob',20,24,24],['slap',9,8,17],['possess',26,10,40],['drain',24,12,30]]){
  const move={id,start:80,tell,count:5},m=manifest.moves[id];
  const seq=Array.from({length:tell+active+recovery},(_,i)=>sample(80+i,{move,spec:{gap:6}}).i);
  assert.deepEqual([...new Set(seq)],Array.from({length:m.frames},(_,i)=>i));
  assert.equal(seq[tell-1],m.tell[1]);assert.equal(seq[tell],m.active[0]);
  if(id==='lob')assert.deepEqual([0,6,12,18,24].map(n=>seq[tell+n]),[5,7,9,11,13]);
  else assert.equal(seq[tell+active],m.recover[0]);
 }
});
test('fade, return, hurt and defeat select bounded frames with death taking precedence',()=>{
 const move={id:'fade',start:100,arrive:158};
 assert.equal(sample(117,{move}).i,11);assert.equal(sample(158,{move}).i,0);
 assert.equal(sample(177,{move}).i,11);
 assert.equal(sample(109,{hurtAt:100,stun:110}).i,7);
 assert.equal(sample(135,{move,death:{at:100}}).i,11);
 for(const m of Object.values(manifest.moves)){
  const b=fs.readFileSync(path.join(dist,'assets/hollow-spirit',m.file));
  assert.equal(b.readUInt32BE(16),manifest.cell[0]*m.cols);
  assert.equal(b.readUInt32BE(20),manifest.cell[1]*Math.ceil(m.frames/m.cols));
 }
});
