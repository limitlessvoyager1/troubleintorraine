const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
const fallbackCode=code.slice(code.indexOf('const REINA_TRANSFORM_FALLBACK='),code.indexOf('function reinaStage1FallbackManifest'));
vm.runInNewContext(code.split('const $=q=>')[0]+'\n'+fallbackCode+'\nthis.api={Glade,art,heroPlacement,reinaTransformKey,reinaTransformGlow,REINA_TRANSFORM,REINA_TRANSFORM_FALLBACK,earthGemCrackAmount,GEM,HZ,FLOOR,W};',context);
const {Glade,art,heroPlacement,reinaTransformKey,reinaTransformGlow,REINA_TRANSFORM,REINA_TRANSFORM_FALLBACK,earthGemCrackAmount,GEM,HZ,FLOOR,W}=context.api;
const assets=path.join(dist,'assets/reina/earth'),manifest=JSON.parse(fs.readFileSync(path.join(assets,'manifest.json')));
const base={image:{width:350,height:390},px:manifest.centerX-48,py:manifest.baseline-54,scale:166/manifest.idleHeight,exact:true,wristLauncher:true};
base.support=[[base.px,base.py]];
art.normal={idle:base};art.fire={idle:base};art.earth={idle:base,stage23Moves:manifest.moves};
for(const kind of ['activate','revert'])for(let i=0;i<manifest.moves[kind].frames;i++)art.earth[kind+i]={...base};
function make(face=1){
 const g=new Glade({start:'arena',gem:'normal',gemTime:'standard',ai:'idle'});
 Object.assign(g.p,{x:W+500,y:0,floorY:0,face,vy:0,recoil:0});
 Object.assign(g.t,{x:g.p.x+face*390,y:0,floorY:0,vy:0,hp:500,max:500});
 g.d.hp=0;return g;
}
function sequence(g,kind,form){
 const spec=REINA_TRANSFORM[kind],start=g.frame,poses=new Set();
 assert.equal(g.p.transform?.kind,kind);
 for(let i=0;i<spec.frames*spec.hold;i++){
  const p=heroPlacement(g,0),expected=kind+Math.floor(i/spec.hold);
  assert.equal(p.pose,expected);assert.equal(p.form,'earth');assert.equal(p.placedY,FLOOR);
  assert.equal(p.mirror,g.p.face<0);assert.equal(p.key.scale,base.scale);assert.equal(g.currentGem(),form);
  assert.equal(g.frame,start+i);poses.add(p.pose);g.tick();
 }
 assert.equal(poses.size,spec.frames);assert.equal(reinaTransformKey(g),null);
 assert.equal(heroPlacement(g,0).form,form);
}
test('Earth transformations have complete grounded atlases, identical local and HTTP manifest metadata and matching timing',()=>{
 for(const kind of ['activate','revert']){
  const def=manifest.moves[kind];assert.equal(def.frames,REINA_TRANSFORM[kind].frames);assert.deepEqual(def.airborne,[]);
  assert.deepEqual(JSON.parse(JSON.stringify(REINA_TRANSFORM_FALLBACK.earth[kind])),def);
  const buffer=fs.readFileSync(path.join(assets,def.file));
  assert.equal(buffer.readUInt32BE(16),448*6);assert.equal(buffer.readUInt32BE(20),448*def.frames/6);
 }
 assert.equal(reinaTransformGlow('activate0'),0);assert.equal(reinaTransformGlow('activate23'),1);
 assert.equal(reinaTransformGlow('revert0'),1);assert.equal(reinaTransformGlow('revert11'),0);
 assert.equal(reinaTransformGlow('idle'),1);
});
test('Normal to Earth uses all 24 cels and real 15-second expiration uses all 12 revert cels without resetting the gem',()=>{
 for(const face of [-1,1]){
  const g=make(face);g.activate('earth');assert.equal(g.gem.limit,15*HZ);assert.equal(g.gem.limit,GEM.earth.duration*HZ);
  sequence(g,'activate','earth');
  const origin=g.gem.begun;
  while(g.frame<origin+g.gem.limit-1)g.tick();
  assert.equal(g.currentGem(),'earth');assert.equal(reinaTransformKey(g),null);
  g.tick();assert.equal(g.currentGem(),'normal');assert.equal(g.p.transform.kind,'revert');
  sequence(g,'revert','normal');assert.equal(g.gem.type,'earth');assert.equal(g.gem.begun,origin);
  for(let i=0;i<50;i++)g.tick();assert.equal(g.p.transform,null);
  g.activate('earth');assert.equal(g.p.transform?.kind,'activate','expired gem may be reactivated');
 }
});
test('Attack and direction cancel visual transitions immediately without delaying effective form',()=>{
 const g=make();g.activate('earth');g.tick();assert.equal(reinaTransformKey(g),'activate0');
 g.actionInput('attack',true);g.actionInput('attack',false);assert.equal(g.p.transform,null);assert.equal(g.currentGem(),'earth');
 const h=make();h.activate('earth');sequence(h,'activate','earth');h.gem.begun=h.frame-h.gem.limit+1;h.tick();
 assert.equal(h.p.transform.kind,'revert');h.input.x=1;assert.equal(reinaTransformKey(h),null);assert.equal(h.currentGem(),'normal');
});
test('Expiration while moving or airborne never queues up a reversion after landing or gives invulnerability',()=>{
 for(const mode of ['moving','airborne','attack']){
  const g=make();g.activate('earth');sequence(g,'activate','earth');g.gem.begun=g.frame-g.gem.limit+1;
  if(mode==='moving')g.input.x=1;
  if(mode==='airborne'){g.p.y=80;g.p.vy=-60;}
  if(mode==='attack'){g.actionInput('attack',true);g.actionInput('attack',false);assert(g.p.move);}
  g.tick();assert.equal(g.currentGem(),'normal');assert.equal(g.p.transform,null);
  g.input.x=0;for(let i=0;i<100;i++)g.tick();assert.equal(g.p.transform,null);
 }
});
test('Switching between active elements stays instant; the manual return to Normal still plays Earth revert',()=>{
 const g=make();g.activate('fire');g.activate('earth');assert.equal(g.p.transform,null);
 g.activate('normal');assert.equal(g.p.transform.kind,'revert');assert.equal(g.p.transform.form,'earth');
 sequence(g,'revert','normal');
});

test('Earth activation ground cracks grow and fade during the armor assembly, never at Normal endpoints or on ordinary combat poses',()=>{
 assert.equal(earthGemCrackAmount('activate0'),0);assert.equal(earthGemCrackAmount('activate4'),0);
 assert(earthGemCrackAmount('activate6')>0);assert.equal(earthGemCrackAmount('activate12'),1);
 assert(earthGemCrackAmount('activate17')>0&&earthGemCrackAmount('activate17')<1);
 assert.equal(earthGemCrackAmount('activate23'),0);assert.equal(earthGemCrackAmount('revert0'),0);
 assert.equal(earthGemCrackAmount('revert11'),0);assert.equal(earthGemCrackAmount('earthStomp'),0);
});
