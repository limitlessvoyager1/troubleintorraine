const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const dist=path.resolve(__dirname,'../dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const moduleName=html.match(/<script src="(spirit-enemies[^"]*\.js)"/)[1];
const manifest=require('../dist/assets/fire-spirit/manifest.json');
const code=fs.readFileSync(path.join(dist,moduleName),'utf8');
function makeContext(extra={}){
 const ctx=vm.createContext({manifest,console,W:1120,clamp:(x,min,max)=>Math.max(min,Math.min(max,x)),...extra});
 vm.runInContext(code+'\nthis.atlas=fireSpiritAtlas;this.spec=SPIRIT_VARIANTS.fire;',ctx);
 return ctx;
}
const ctx=makeContext();
Object.assign(ctx.atlas,{manifest,images:{}});
const state={type:'fire',born:0,spec:ctx.spec};
const sample=(frame,extra)=>ctx.ruinsSpiritFrame({frame,ruins:{}},{...state,...extra});
test('Fire Spirit atlas is complete and isolated from Moonveil, Hollow and the other spirits',async()=>{
 const loaded=[],runtime=makeContext({
  Image:class{},fetch:async url=>{assert.equal(url,'assets/fire-spirit/manifest.json');return {ok:true,json:async()=>manifest}},
  loadImage:async url=>{
   loaded.push(url);
   const b=fs.readFileSync(path.join(dist,url));
   return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)}
  }
 });
 assert.equal(runtime.ruinsSpiritFrame({frame:31},state),null);
 await Promise.all([runtime.loadRuinsSpiritArt('fire'),runtime.loadRuinsSpiritArt('fire')]);
 assert.equal(loaded.length,10);
 assert.equal(new Set(loaded).size,10);
 assert.equal(runtime.ruinsSpiritFrame({frame:31,ruins:{moonveil:true}},state),null);
 for(const type of ['ice','earth','storm','hollow'])assert.equal(sample(41,{type}),null);
 assert.ok(runtime.ruinsSpiritFrame({frame:31},state).image);
 assert.match(html,/loadRuinsSpiritArt\('fire'\)/);
});
test('Fireball releases match single, double and triple volleys on every difficulty in both directions',()=>{
 for(const [tell,count] of [[23,1],[17,1],[17,2],[14,2],[14,3]])for(const dir of [-1,1]){
  const move={id:'lob',start:80,tell,count,dir,target:{x:500+dir*240,y:73}};
  const s={...state,move},e={x:500,face:dir,y:35,spirit:s};
  const g={p:{x:move.target.x,y:0},ruins:{shots:[],solids:()=>[]},fx:()=>{}};
  const indices=[];
  for(let i=0;i<tell+21*(count-1)+24;i++){
   g.frame=80+i;
   ctx.tickSpiritAction(g,e,move);
   const pose=ctx.ruinsSpiritFrame(g,s);
   indices.push(pose.i);
   assert.equal(g.ruins.shots.length,i<tell?0:Math.min(count,1+Math.floor((i-tell)/21)));
   if(i>=tell && (i-tell)%21===0 && i<tell+count*21){
    assert.ok(indices.at(-2)<pose.i);
    assert.equal(pose.i,manifest.moves.lob.hit);
    assert.equal(g.ruins.shots.at(-1).x,e.x+dir*24);
    assert.equal(g.ruins.shots.at(-1).y,e.y+84);
   }
  }
  assert.deepEqual([...new Set(indices)],Array.from({length:18},(_,i)=>i));
 }
});
test('Slap, Life Drain and Possession cover tell, active and recovery drawings',()=>{
 for(const [id,tell,dash,recovery] of [['slap',9,8,17],['drain',24,12,30],['possess',26,10,40]]){
  const move={id,start:50,tell};
  const seq=Array.from({length:tell+dash+recovery},(_,i)=>sample(50+i,{move}).i);
  assert.deepEqual([...new Set(seq)],Array.from({length:12},(_,i)=>i));
  assert.equal(seq[tell],5);assert.equal(seq[tell+dash],8)
 }
});
test('Form, idle, pursuit, fade, hurt and defeat use their own sheets and a common anchor',()=>{
 const move={id:'fade',start:100,arrive:158};
 for(const [time,extra,name,i] of [[0,{},'form',0],[29,{},'form',11],[60,{},'idle',0],[96,{gliding:true},'drift',8],[117,{move},'fade',11],[158,{move},'form',0],[177,{move},'form',11],[109,{hurtAt:100,stun:110},'hurt',7],[135,{move,death:{at:100}},'defeat',17]]){
  const frame=sample(time,extra);assert.equal(frame.name,name);assert.equal(frame.i,i);
  assert.equal(frame.baseline,manifest.baseline);assert.equal(frame.centerX,manifest.centerX);
 }
});
