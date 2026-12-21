const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const moduleName=html.match(/<script src="(mountain-ram[^"]*\.js)"/)[1];
const code=fs.readFileSync(path.join(dist,moduleName),'utf8');
const manifest=require('../dist/assets/mountain-ram/manifest.json');
function context(extra={}){
 const ctx=vm.createContext({clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),...extra});
 vm.runInContext(code+'\nthis.solo=ramSolo;this.spec=MOUNTAIN_RAM;',ctx);
 return ctx;
}
const ctx=context();
const actor=()=>({ram:{},x:400,y:0,hp:92,floorY:0,face:1,stagger:0,reel:0,down:0});
const pose=(t,f)=>ctx.ramDrawing(t,f,manifest.moves);
test('Mountain Ram validates all solo grids separately from the six paired pins and recovers after load failure',async()=>{
 const seen=new Set();let bad=true;
 const rt=context({location:{protocol:'https:'},console:{warn(){}},fetch:async url=>{
  assert.equal(url,'assets/mountain-ram/manifest.json');return {ok:true,json:async()=>manifest}
 },loadImage:async url=>{
  seen.add(url);const buf=fs.readFileSync(path.join(dist,url));
  return {width:bad?1:buf.readUInt32BE(16),height:buf.readUInt32BE(20)}
 }});
 await rt.loadMountainRamManifest();assert.equal(rt.solo.images,undefined);
 bad=false;await rt.loadMountainRamManifest();
 assert.equal(seen.size,14);assert.equal(Object.keys(rt.solo.images).length,14);
 assert(!rt.solo.images.pin);assert.equal(manifest.moves.pin.paired,true);
});
test('Ram windup, contact and recovery traverse every solo attack drawing',()=>{
 for(const id of ['charge','stomp','launcher','pin']){
  const t=actor(),d=ctx.spec[id],name=id==='pin'?'approach':id;
  t.ram.move={id,start:50};
  const frames=Array.from({length:d.tell+(d.flight??d.active)+d.recover},(_,j)=>pose(t,50+j));
  assert(frames.every(p=>p.name===name));
  assert.deepEqual([...new Set(frames.map(p=>p.index))],Array.from({length:manifest.moves[name].frames},(_,i)=>i));
  const impact=d.tell+(d.flight??0);assert.equal(frames[impact].index,manifest.moves[name].hit);
  if(id==='stomp')assert(frames.slice(d.tell,impact).every(p=>manifest.moves.stomp.airborne.includes(p.index)));
 }
});
test('Contact or ledge stops the gallop immediately and lets the ram settle',()=>{
 const t=actor(),m=t.ram.move={id:'charge',start:0,blocked:true,brakeAt:29};
 assert.equal(pose(t,29).name,'brake');
 assert.equal(pose(t,29).index,0);assert.equal(pose(t,54).index,11);
 m.blocked=false;assert.equal(pose(t,29).name,'charge');
});
test('Walk follows distance, airborne reactions and knockdowns override idle, then recover',()=>{
 const t=actor();
 for(let i=0;i<12;i++){
  t.ram.walkAt=i;t.ram.distance=(i+.5)*188/36;
  assert.equal(pose(t,i).name,'walk');assert.equal(pose(t,i).index,i)
 }
 assert.equal(pose(t,13).name,'idle');
 t.stagger=40;t.ram.hitAt=14;
 assert.equal(pose(t,15).name,'hurt');assert.equal(pose(t,27).name,'stagger');
 t.fallAt=28;t.down=77;t.y=35;assert.equal(pose(t,28).name,'air');
 t.y=0;assert.equal(pose(t,31).name,'fall');assert.equal(pose(t,46).name,'down');
 assert.equal(pose(t,65).name,'rise');assert.equal(pose(t,77).name,'idle');
 t.hp=0;t.defeatAt=78;assert.equal(pose(t,115).index,17);
});
