const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
vm.runInNewContext(code.split('const $=q=>')[0]+'\nthis.api={Glade,art,earthAttackCel,reinaStage23Frame,earthGuardFxCel,earthMuzzle,heroPlacement,effectPoint,EARTH,EARTH_COMBO,FLOOR,W};',context);
const {Glade,art,earthAttackCel,reinaStage23Frame,earthGuardFxCel,earthMuzzle,heroPlacement,effectPoint,EARTH,EARTH_COMBO,FLOOR,W}=context.api;
const manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/earth/manifest.json')));
const scale=166/manifest.idleHeight;
const atlas={stage23Moves:manifest.moves};
for(const [move,def] of Object.entries(manifest.moves)){
 for(let i=0;i<def.frames;i++){
  // Simulate the cropped atlas coordinates, not the old hard-coded wrist origin.
  const key={image:{width:350,height:390},px:manifest.centerX-48,py:manifest.baseline-54-(def.arc?.[i]??0),scale,exact:true,wristLauncher:true};
  key.support=[[key.px,key.py]];
  if(def.muzzleReview?.[i])key.rockMuzzle=[def.muzzleReview[i][0]-48,def.muzzleReview[i][1]-54];
  atlas[(move==='idle'?'stage1_':'stage23_')+move+'_'+i]=key;
 }
}
art.earth=atlas;art.earth.idle=atlas.stage1_idle_0;art.normal={idle:art.earth.idle};
function make(face=1,gap=170){
 const g=new Glade({gem:'earth',gemTime:'unlimited',start:'arena',ai:'idle'});
 Object.assign(g.p,{x:W+500,y:0,floorY:0,face,vy:0,recoil:0});
 Object.assign(g.t,{x:g.p.x+face*gap,y:0,floorY:0,vy:0,hp:500,max:500});
 g.d.hp=0;return g;
}
function start(g,id,{slide=false,height=0}={}){
 if(height){g.p.y=height;g.p.earthAirUsed=false;g.p.earthJumpDir=g.p.face;}
 if(slide||id==='flying'){g.input.x=g.p.face;g.input.run=id==='flying';}
 assert(g.startEarthMove(id),id);g.input.x=0;g.input.run=false;return g.p.move;
}
const cel=g=>Number(reinaStage23Frame(g,'earth','earthIdle')?.split('_').at(-1));
const age=(g,m)=>g.frame-m.start;
const ticks=(g,n)=>{for(let i=0;i<n;i++)g.tick();};
test('Earth charge cut, kick and final recovery use the actual effect ticks',()=>{
 for(const face of [-1,1]){
  const g=make(face,88),m=start(g,'charge');let first=false,kick=false;
  while(g.p.move){g.tick();if(!g.p.move)break;
   if(age(g,m)===9){assert.equal(cel(g),4);assert(g.effects.some(f=>f.kind==='earthRing'));first=true;}
   if(age(g,m)===22){assert.equal(cel(g),11);assert(g.effects.some(f=>f.kind==='earthKick'));kick=true;}
   if(age(g,m)===49)assert.equal(cel(g),0);
  }
  assert(first&&kick);
 }
});
test('all five Earth combo steps retain the six drawn cels and strike at contact window',()=>{
 for(let i=0;i<5;i++){
  const g=make(1,85);g.comboLink={form:'earth',index:i,until:g.frame+10};
  const m=start(g,'combo');ticks(g,EARTH_COMBO[i].start);
  assert.equal(cel(g),i*6+2);assert(m.seen.get('combo')?.size>0);
 }
});
test('aerial slash, drop and meteor land on their impact art at varying heights and recover completely',()=>{
 for(const face of [-1,1])for(const height of [38,135,205])for(const move of ['slash','drop','spin']){
  const g=make(face,600),m=start(g,move,{height});
  const impact={slash:7,drop:8,spin:8}[move];let seen=false,end=-1;
  for(let n=0;n<150&&g.p.move;n++){
   if(m.landed!==undefined){
    const c=cel(g);if(!seen){assert.equal(c,impact,move+' landing');seen=true;}
    assert(c>=impact);end=c;
   }
   g.tick();
  }
  assert(seen,move+' never landed');assert.equal(end,11,move+' last cel');
 }
});
test('rush contact, repeated thrusts, final recovery and whiff use their true phase',()=>{
 for(const face of [-1,1])for(const gap of [105,900]){
  const g=make(face,gap),m=start(g,'hyper');let confirm=false,recovery=false,end=-1;
  for(let n=0;n<200&&g.p.move;n++){
   if(m.confirm!==undefined&&g.frame===m.confirm){assert.equal(cel(g),5);confirm=true;}
   if(m.confirm!==undefined&&[5,15,25,35,45].includes(g.frame-m.confirm))assert.equal(cel(g),5);
   if(m.recover!==undefined){if(!recovery)assert.equal(cel(g),9);recovery=true;end=cel(g);}
   g.tick();
  }
  assert.equal(confirm,gap===105);assert(recovery);assert.equal(end,11);
 }
});
test('pillar raises, uppercuts and lands in sync with its collider, and flying strike preserves timing',()=>{
 for(const face of [-1,1]){
  const g=make(face,100),m=start(g,'dragon');ticks(g,6);assert.equal(cel(g),5);assert(m.pillar);assert(m.pillar.height>0);
  ticks(g,6);assert.equal(cel(g),6);assert.equal(m.pillar.height,m.pillar.max);
  while(m.landed===undefined&&g.p.move)g.tick();
  assert(m.landed!==undefined);assert.equal(cel(g),9);
  while(g.p.move&&g.frame<m.landed+13)g.tick();
  assert.equal(cel(g),11);
  const fly=make(face,200);start(fly,'flying');ticks(fly,16);assert.equal(cel(fly),7);
 }
});
test('launcher release art, stone origin, and recoil use the same rendered left wrist, mirrored',()=>{
 for(const face of [-1,1])for(const move of ['shot','power']){
  const g=make(face,550),m=start(g,move),release=move==='shot'?4:5;
  ticks(g,release);const place=heroPlacement(g,0);
  assert.equal(place.pose,'stage23_'+move+'_6');assert.equal(place.mirror,face<0);
  const [x,y]=earthMuzzle(g),[sx,sy]=effectPoint(place,...place.key.rockMuzzle);
  assert(Math.abs(x-sx)<.001);assert(Math.abs(y-(FLOOR-sy))<.001);
  const fx=g.effects.find(f=>f.kind==='earthMuzzle');assert(fx);assert(Math.abs(fx.x-x)<.001);assert(Math.abs(fx.y-y)<.001);
  assert((x-g.p.x)*face>20&&(x-g.p.x)*face<90);
  assert.equal(g.projectiles.filter(q=>q.tag==='earth').length,move==='power'?2:1);
  ticks(g,1);assert.equal(cel(g),7);
  while(g.p.move&&age(g,m)<m.def.length-1)g.tick();
  assert.equal(cel(g),11);
 }
});
test('held charged launcher loops without restarting the wind-up on release',()=>{
 const g=make();g.actionInput('power',true);
 const held=new Set();for(let i=0;i<EARTH.arrowCharge+5;i++){g.advance();held.add(reinaStage23Frame(g,'earth','earthLauncher'));}
 for(let i=3;i<=5;i++)assert(held.has('stage23_power_'+i));
 const ready=g.effects.find(f=>f.kind==='earthReady');assert(ready?.launcher);
 g.actionInput('power',false);assert.equal(g.p.move?.id,'power');assert.equal(cel(g),5);
 ticks(g,5);assert.equal(cel(g),6);
});
test('Ganpeki wall advances independently of hero overlay and follows the original protection window',()=>{
 for(const slide of [false,true]){
  const g=make(),m=start(g,'dodge',{slide});
  const end=slide?8:EARTH.skinEnd;
  assert.equal(earthGuardFxCel(m,m.start),0);
  assert(earthGuardFxCel(m,m.start+end-1)>=5);
  assert.equal(earthGuardFxCel(m,m.start+end),9);
  assert.equal(earthGuardFxCel(m,m.start+end+5),-1);
  assert.equal(g.earthPillars.length,0); // guard is not an extra physical barrier
  ticks(g,m.def.length-1);assert.equal(cel(g),11);
 }
 for(const move of ['dragon','dodge']){
  const def=manifest.moves[move];assert(!def.fx);assert(def.worldFx);assert(fs.existsSync(path.join(dist,'assets/reina/earth',def.worldFx.file)));
 }
});
test('Earth aerial translation is removed only for the airborne cels in the manifest',()=>{
 for(const name of ['slash','drop','spin']){
  const def=manifest.moves[name];assert.equal(def.arc.length,12);
  for(let i=0;i<12;i++)assert.equal(def.arc[i]>0,def.airborne.includes(i),name+' cel '+i);
 }
});
