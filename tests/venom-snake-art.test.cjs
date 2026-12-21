const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const dist=path.resolve(__dirname,'../dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const script=html.match(/<script src="(venom-snake[^"]*\.js)"/)[1];
const source=fs.readFileSync(path.join(dist,script),'utf8');
const manifest=require('../dist/assets/venom-snake/manifest.json');
const forms=['normal','fire','ice','storm','magnetic','earth'];
function make(extra={}){
 const ctx=vm.createContext({console,Image:class{},clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),...extra});
 vm.runInContext(source+'\nthis.art=venomArt;this.cfg=VENOM_SNAKE;this.snakeCelMetrics=(_,k)=>snakeCels[k];',ctx);
 return ctx;
}
const ctx=make();ctx.art.manifest=manifest;
const actor=()=>({x:500,y:0,hp:64,face:1,snake:{state:'upright',up:true,at:0}});
test('Venom Snake loads complete grids once and retains legacy poses on failure',async()=>{
 let fail=true,files=new Set();
 const r=make({console:{warn(){}},fetch:async()=>({ok:!fail,json:async()=>manifest}),loadImage:async file=>{
  files.add(file);const b=fs.readFileSync(path.join(dist,file));
  return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
 }});
 await r.loadVenomSnakeArt();assert.equal(r.art.images,undefined);
 fail=false;await Promise.all([r.loadVenomSnakeArt(),r.loadVenomSnakeArt()]);
 assert.equal(files.size,25);assert.equal(Object.keys(r.art.images).length,25);
 assert.ok(forms.every(f=>r.art.images['trip-'+f]));
 assert.match(html,/loadVenomSnakeArt\(\)/);
 assert.equal(r.paintVenomAtlas({}, {}, {snake:{variant:'spitter'}}),false);
});
test('All four strikes use all twelve cels, including difficulty changes and snap chains',()=>{
 for(const [id,tell,count] of [['ankle',18,1],['tail',14,1],['snap',10,1],['snap',10,2],['snap',10,3],...[26,30,36].map(t=>['venom',t,1])]){
  const e=actor();e.snake.attack={start:0,id,tell,count};
  const frames=Array.from({length:ctx.snakeAttackFrame(e,0).end},(_,f)=>ctx.venomDrawing(e,f).index);
  assert.deepEqual([...new Set(frames)],Array.from({length:12},(_,k)=>k));
  for(let j=0;j<count;j++)assert.equal(frames[tell+12*j],manifest.moves[id].hit);
  assert.equal(frames.at(-1),11);
 }
});
test('Tail Whip connects at rear coil spacing and at 96 px, misses at 97 and during recovery',()=>{
 for(const dir of [1,-1]){
  const e=actor();e.face=-dir;e.snake.attack={id:'tail',dir,start:0,tell:14,count:1};
  const gap=ctx.snakeBodyGap(e,e.x+dir*100);assert.equal(gap,95);
  for(const d of [gap,96,97]){
   const box=ctx.snakeHeroHurtbox({x:e.x+dir*d,y:0});
   assert.equal(ctx.snakeBoxesOverlap(ctx.snakeAttackBoxes({frame:14},e),box),d<=96);
  }
  for(const frame of [13,20])assert.equal(ctx.snakeAttackBoxes({frame},e),null);
 }
});
test('Only a successful current ankle trip replaces Reina, with her own form and matching attacker',()=>{
 const e=actor(),p={x:600,y:0,hp:100,down:112,fallAt:80,snakeTripAt:80};
 const g={frame:80,p,ruins:{snakes:[e]}};
 const r=make();r.art.images={};e.snake.tripAt=80;e.snake.attack={id:'ankle'};
 for(const form of forms){
  g.currentGem=()=>form;r.art.images['trip-'+form]={form};
  if(form==='earth'){assert.equal(r.venomPair(g),null);continue}
  const indices=new Set();
  for(let t=0;t<28;t++){g.frame=80+t;const pair=r.venomPair(g);indices.add(pair.index);assert.equal(pair.image.form,form)}
  assert.equal(indices.size,12);g.frame=108;assert.equal(r.venomPair(g),null);
 }
 g.currentGem=()=> 'normal';g.frame=91;e.snake.attack=null;assert.equal(r.venomPair(g),null);
});
test('Swim, hurt, freeze and collapse respect posture and state priority',()=>{
 const e=actor(),s=e.snake;s.up=false;
 assert.equal(ctx.venomDrawing(e,12,true).name,'swim');
 s.state='drop';assert.equal(ctx.venomDrawing(e,5).name,'hurt');
 s.freezeUntil=90;assert.equal(ctx.venomDrawing(e,6).name,'frozen-low');
 s.up=true;assert.equal(ctx.venomDrawing(e,7).name,'frozen');
 e.hp=0;s.defeatRaised=true;assert.equal(ctx.venomDrawing(e,20).name,'defeat');
});
