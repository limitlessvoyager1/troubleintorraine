const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const dist=path.resolve(__dirname,'../dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const moduleName=html.match(/<script src="(spirit-enemies[^"]*\.js)"/)[1];
const manifest=require('../dist/assets/storm-spirit/manifest.json');
const code=fs.readFileSync(path.join(dist,moduleName),'utf8');
function makeContext(extra={}){
 const ctx=vm.createContext({manifest,console,W:1120,clamp:(x,min,max)=>Math.max(min,Math.min(max,x)),...extra});
 vm.runInContext(code+'\nthis.atlas=stormSpiritAtlas;this.spec=SPIRIT_VARIANTS.storm;',ctx);
 return ctx;
}
const ctx=makeContext();
Object.assign(ctx.atlas,{manifest,images:{}});
const state={type:'storm',born:0,spec:ctx.spec};
const sample=(frame,extra)=>ctx.ruinsSpiritFrame({frame,ruins:{}},{...state,...extra});
test('Storm Spirit atlas is complete and isolated from Moonveil, Hollow and the other spirits',async()=>{
 const loaded=[],runtime=makeContext({
  Image:class{},fetch:async url=>{assert.equal(url,'assets/storm-spirit/manifest.json');return {ok:true,json:async()=>manifest}},
  loadImage:async url=>{
   loaded.push(url);
   const b=fs.readFileSync(path.join(dist,url));
   return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)}
  }
 });
 assert.equal(runtime.ruinsSpiritFrame({frame:31},state),null);
 await Promise.all([runtime.loadRuinsSpiritArt('storm'),runtime.loadRuinsSpiritArt('storm')]);
 assert.equal(loaded.length,10);
 assert.equal(new Set(loaded).size,10);
 assert.equal(runtime.ruinsSpiritFrame({frame:31,ruins:{moonveil:true}},state),null);
 for(const type of ['fire','earth','ice','hollow'])assert.equal(sample(41,{type}),null);
 assert.ok(runtime.ruinsSpiritFrame({frame:31,ruins:{}},state).image);
 assert.match(html,/loadRuinsSpiritArt\('storm'\)/);
});
test('Every bolt begins on the extension drawing, including the Hard follow-up after 40 ticks',()=>{
 for(const [difficulty,normalTell] of [['easy',24],['normal',18],['hard',14]])
 for(const rainCharge of [false,true])for(const dir of [-1,1]){
  const s={...state,ready:{},rainCharge},e={x:500,face:dir,y:35,spirit:s,hp:100};
  const g={frame:80,options:{spiritDifficulty:difficulty},p:{x:500+dir*240,y:0,hp:100},
   guardCombatSlots:()=>({active:0,limit:2}),ruins:{bolts:[]},fx:()=>{}};
  assert.ok(ctx.startSpiritMove(g,e,'lob'));
  const move=s.move,tell=rainCharge?12:normalTell,count=difficulty==='hard'?2:1;
  assert.equal(move.tell,tell);assert.equal(move.count,count);assert.equal(s.rainCharge,false);
  const indices=[];
  for(let i=0;i<tell+40*(count-1)+24;i++){
   g.frame=80+i;
   ctx.tickSpiritAction(g,e,move);
   const pose=ctx.ruinsSpiritFrame(g,s);
   indices.push(pose.i);
   assert.equal(g.ruins.bolts.length,i<tell?0:i<tell+40?1:count);
   if(i===tell||i===tell+40){
    assert.equal(indices.at(-2),6);
    assert.equal(pose.i,manifest.moves.lob.hit);
    const q=g.ruins.bolts.at(-1);
    assert.equal(q.x,e.x+dir*24);assert.equal(q.y,e.y+84);
    assert.equal(Math.sign(q.vx),dir);
    assert.equal(q.life,4);
   }
  }
  assert.deepEqual([...new Set(indices)],Array.from({length:18},(_,i)=>i));
  if(count===2)assert.deepEqual([...new Set(indices.slice(tell+24,tell+40))],[0,1,2,3,4,5,6]);
 }
});
test('Second aim cue uses the first target and ends on release',()=>{
 const s={...state,ready:{}},e={x:500,face:1,y:35,spirit:s,hp:100};
 const g={frame:80,options:{spiritDifficulty:'hard'},p:{x:740,y:0,hp:100},
  guardCombatSlots:()=>({active:0,limit:2}),ruins:{bolts:[]},fx:()=>{}};
 ctx.startSpiritMove(g,e,'lob');
 const m=s.move;
 for(let i=0;i<=54;i++){
  g.frame=80+i;g.p.x+=1;ctx.tickSpiritAction(g,e,m);
  assert.equal(ctx.stormRedraw(s,m,i),i>=38&&i<54?i-38:-1);
 }
 assert.equal(m.target.x,749);
 const [first,second]=g.ruins.bolts;
 assert.equal(first.vx,second.vx);assert.equal(first.vy,second.vy);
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
