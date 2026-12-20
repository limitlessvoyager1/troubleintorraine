const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=path.join(__dirname,'../dist'),manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/caldera-brute/manifest.json'),'utf8'));
const code=fs.readFileSync(path.join(D,'caldera-brute.js'),'utf8');
const sandbox={clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),console};
const api=vm.runInNewContext(code+'\n;({CALDERA_ATLAS,CALDERA_BRUTE,calderaDrawing,paintCalderaAtlas,loadCalderaArt})',sandbox);
api.CALDERA_ATLAS.manifest=manifest;
const actor=(face=1)=>({hp:370,face,caldera:{},floorY:0,y:0,flash:0,down:0,stagger:0,frozenUntil:0});
const draw=(e,f)=>api.calderaDrawing({frame:f},e);
test('Caldera manifest lists every attack and all reactions with complete grids and independent frames',()=>{
 assert.equal(manifest.creature,'caldera-brute');assert(manifest.motionCheck);
 assert.equal(manifest.scale*manifest.idleHeight,166);
 for(const [key,m] of Object.entries(manifest.moves)){
  assert(m.frames>=(m.short?6:12));assert.equal(m.cols,6);
  const b=fs.readFileSync(path.join(D,'assets/caldera-brute',m.file));
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
  const [w,h]=m.cell??manifest.cell;
  assert.equal(b.readUInt32BE(16),w*6);assert.equal(b.readUInt32BE(20),h*Math.ceil(m.frames/6));
  assert(w*6<=4096&&h*Math.ceil(m.frames/6)<=4096);
  assert.equal(m.anchors.length,m.frames);
  if(api.CALDERA_BRUTE.moves[key]){
   assert.equal(m.tell[0],0);assert.equal(m.tell[1]+1,m.active[0]);assert.equal(m.active[1]+1,m.recover[0]);
   assert.equal(m.recover[1],m.frames-1);assert(m.hit>=m.active[0]&&m.hit<=m.active[1]);
  }
 }
});
test('Every original attack phase traverses its registered cels in both facings',()=>{
 for(const face of [-1,1])for(const [k,t] of Object.entries(api.CALDERA_BRUTE.moves)){
  const e=actor(face),m=e.caldera.move={id:k,at:100,dir:face,distance:0};
  const a=manifest.moves[k],seen=new Set(),spins=new Set();
  for(let i=0;i<t.tell+t.active+t.recover;i++){
   m.distance+=face*9;
   const d=draw(e,100+i);
   if(d.name==='roll-spin'){spins.add(d.index);continue;}
   assert.equal(d.name,k);seen.add(d.index);assert(d.index>=0&&d.index<a.frames);
   assert(d.next>=0&&d.next<a.frames&&d.mix>=0&&d.mix<=1);
  }
  assert.equal(seen.size,a.frames,k);if(k==='roll')assert(spins.size>=10);
 }
});
test('Pools release poses land on the three original glob spawn frames',()=>{
 const e=actor(),m=e.caldera.move={id:'pools',at:100,dir:1,distance:0};
 const tell=api.CALDERA_BRUTE.moves.pools.tell;
 for(const [j,age] of [0,9,18].entries())assert.equal(draw(e,m.at+tell+age).index,manifest.moves.pools.hits[j]);
});
test('Roll honors early termination and uses recovery, not a stuck loop',()=>{
 const e=actor(-1);e.caldera.move={id:'roll',at:100,dir:-1,distance:-500,finished:55,reversed:true};
 const f=100+api.CALDERA_BRUTE.moves.roll.tell;
 assert.equal(draw(e,f+54).name,'roll-spin');
 assert.equal(draw(e,f+55).index,manifest.moves.roll.recover[0]);
 assert.equal(draw(e,f+55+47).index,manifest.moves.roll.recover[1]);
});
test('Reaction priority uses actual combat timestamps and returns to idle',()=>{
 const e=actor();e.caldera.move={id:'beam',at:10,dir:1};
 e.lastIceFreeze=40;e.frozenUntil=100;assert.equal(draw(e,50).name,'frozen');
 e.frozenUntil=0;e.caldera.move=null;e.thawUntil=112;
 assert.equal(draw(e,100).name,'thaw');assert.equal(draw(e,111).index,11);
 e.fallAt=120;e.down=169;assert.equal(draw(e,120).name,'knockdown');assert.equal(draw(e,144).name,'down');assert.equal(draw(e,168).name,'rise');
 e.down=0;e.hurtAt=200;e.stagger=225;assert.equal(draw(e,210).name,'stagger');assert.equal(draw(e,226).name,'idle');
 e.hurtAt=230;e.stagger=0;assert.equal(draw(e,233).name,'hurt');assert.equal(draw(e,242).name,'idle');
 e.hp=0;e.defeatAt=250;e.frozenUntil=999;assert.equal(draw(e,250).name,'defeat');assert.equal(draw(e,290).index,11);
});
test('Missing browser image API leaves original art fallback enabled',async()=>{
 assert.equal((await api.loadCalderaArt()).ready,false);
});
test('Both spawn routes preload the new art and use the original draw fallback',()=>{
 const html=fs.readFileSync(path.join(D,'index.html'),'utf8');
 assert(html.includes("prefs.start==='volcano'||prefs.practiceEnemy==='caldera'?[loadCalderaArt()]:[]"));
 assert(code.includes('!paintCalderaAtlas(c,g,e,x,y)'));
 assert(code.includes('if(typeof Image!==\'undefined\')void loadCalderaArt()'));
});
test('Atlas renders mirrored at its baseline and blends in an isolated buffer',()=>{
 const a=api.CALDERA_ATLAS,im={};a.ready=true;a.images={idle:im};
 const calls=[],blends=[],buf={width:0,height:0,getContext:()=>bc};
 const bc={clearRect(){},save(){},restore(){},drawImage(...args){blends.push([this.globalCompositeOperation,this.globalAlpha,args]);}};
 sandbox.document={createElement:()=>buf};sandbox.ellipse=()=>{};sandbox.FLOOR=477;
 const c={save(){},restore(){},translate(...args){calls.push(['translate',...args]);},scale(...args){calls.push(['scale',...args]);},drawImage(...args){calls.push(['draw',...args]);},globalAlpha:1};
 for(const face of [-1,1]){
  calls.length=blends.length=0;const e=actor(face);
  assert.equal(api.paintCalderaAtlas(c,{frame:4},e,200,477),true);
  assert.deepEqual(calls[1],['scale',face,1]);assert.equal(calls[2][1],buf);
  assert.equal(calls[2][2],-manifest.centerX*manifest.scale);assert.equal(calls[2][3],-manifest.baseline*manifest.scale);
  assert.deepEqual(blends.map(b=>b[0]),['source-over','lighter']);
  assert(Math.abs(blends[0][1]+blends[1][1]-1)<1e-9);
 }
 a.ready=false;delete sandbox.document;
});
