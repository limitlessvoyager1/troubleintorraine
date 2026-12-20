const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
const fallbackCode=code.slice(code.indexOf('const REINA_TRANSFORM_FALLBACK='),code.indexOf('function reinaStage1FallbackManifest'));
vm.runInNewContext(code.split('const $=q=>')[0]+'\n'+fallbackCode+'\nthis.api={Glade,art,heroPlacement,reinaTransformKey,reinaTransformGlow,REINA_TRANSFORM,REINA_TRANSFORM_FALLBACK,MAGNETIC_HOVER_CUTS,magneticSwordEmbedded,GEM,HZ,FLOOR,W};',context);
const {Glade,art,heroPlacement,reinaTransformKey,reinaTransformGlow,REINA_TRANSFORM,REINA_TRANSFORM_FALLBACK,MAGNETIC_HOVER_CUTS,magneticSwordEmbedded,GEM,HZ,FLOOR,W}=context.api;
const assets=path.join(dist,'assets/reina/magnetic'),manifest=JSON.parse(fs.readFileSync(path.join(assets,'manifest.json')));
const base={image:{width:350,height:390},px:manifest.centerX-48,py:manifest.baseline-54,scale:166/manifest.idleHeight,exact:true,wristLauncher:true};
base.support=[[base.px,base.py]];
art.normal={idle:base};art.fire={idle:base};art.magnetic={idle:base,stage23Moves:manifest.moves};
for(const kind of ['activate','revert'])for(let i=0;i<manifest.moves[kind].frames;i++)art.magnetic[kind+i]={...base,embeddedSword:!MAGNETIC_HOVER_CUTS[kind][i],magneticHover:Boolean(MAGNETIC_HOVER_CUTS[kind][i])};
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
  assert.equal(p.pose,expected);assert.equal(p.form,'magnetic');assert.equal(p.placedY,FLOOR);
  assert.equal(p.mirror,g.p.face<0);assert.equal(p.key.scale,base.scale);assert.equal(g.currentGem(),form);
  assert.equal(g.frame,start+i);poses.add(p.pose);g.tick();
 }
 assert.equal(poses.size,spec.frames);assert.equal(reinaTransformKey(g),null);
 assert.equal(heroPlacement(g,0).form,form);
}
test('Magnetic transformations have complete grounded atlases, identical local and HTTP manifest metadata and matching timing',()=>{
 for(const kind of ['activate','revert']){
  const def=manifest.moves[kind];assert.equal(def.frames,REINA_TRANSFORM[kind].frames);assert.deepEqual(def.airborne,[]);
  assert.deepEqual(JSON.parse(JSON.stringify(REINA_TRANSFORM_FALLBACK.magnetic[kind])),def);
  const buffer=fs.readFileSync(path.join(assets,def.file));
  assert.equal(buffer.readUInt32BE(16),448*6);assert.equal(buffer.readUInt32BE(20),448*def.frames/6);
 }
 assert.equal(reinaTransformGlow('activate0'),0);assert.equal(reinaTransformGlow('activate23'),1);
 assert.equal(reinaTransformGlow('revert0'),1);assert.equal(reinaTransformGlow('revert11'),0);
 assert.equal(reinaTransformGlow('idle'),1);
});
test('Normal to Magnetic uses all 24 cels and real 30-second expiration uses all 12 revert cels without resetting the gem',()=>{
 for(const face of [-1,1]){
  const g=make(face);g.activate('magnetic');assert.equal(g.gem.limit,30*HZ);assert.equal(g.gem.limit,GEM.magnetic.duration*HZ);
  sequence(g,'activate','magnetic');
  const origin=g.gem.begun;
  while(g.frame<origin+g.gem.limit-1)g.tick();
  assert.equal(g.currentGem(),'magnetic');assert.equal(reinaTransformKey(g),null);
  g.tick();assert.equal(g.currentGem(),'normal');assert.equal(g.p.transform.kind,'revert');
  sequence(g,'revert','normal');assert.equal(g.gem.type,'magnetic');assert.equal(g.gem.begun,origin);
  for(let i=0;i<50;i++)g.tick();assert.equal(g.p.transform,null);
  g.activate('magnetic');assert.equal(g.p.transform?.kind,'activate','expired gem may be reactivated');
 }
});
test('Attack and direction cancel visual transitions immediately without delaying effective form',()=>{
 const g=make();g.activate('magnetic');g.tick();assert.equal(reinaTransformKey(g),'activate0');
 g.actionInput('attack',true);g.actionInput('attack',false);assert.equal(g.p.transform,null);assert.equal(g.currentGem(),'magnetic');
 const h=make();h.activate('magnetic');sequence(h,'activate','magnetic');h.gem.begun=h.frame-h.gem.limit+1;h.tick();
 assert.equal(h.p.transform.kind,'revert');h.input.x=1;assert.equal(reinaTransformKey(h),null);assert.equal(h.currentGem(),'normal');
});
test('Expiration while moving or airborne never queues up a reversion after landing or gives invulnerability',()=>{
 for(const mode of ['moving','airborne','attack']){
  const g=make();g.activate('magnetic');sequence(g,'activate','magnetic');g.gem.begun=g.frame-g.gem.limit+1;
  if(mode==='moving')g.input.x=1;
  if(mode==='airborne'){g.p.y=80;g.p.vy=-60;}
  if(mode==='attack'){g.actionInput('attack',true);g.actionInput('attack',false);assert(g.p.move);}
  g.tick();assert.equal(g.currentGem(),'normal');assert.equal(g.p.transform,null);
  g.input.x=0;for(let i=0;i<100;i++)g.tick();assert.equal(g.p.transform,null);
 }
});
test('Switching between active elements stays instant; the manual return to Normal still plays Magnetic revert',()=>{
 const g=make();g.activate('fire');g.activate('magnetic');assert.equal(g.p.transform,null);
 g.activate('normal');assert.equal(g.p.transform.kind,'revert');assert.equal(g.p.transform.form,'magnetic');
 sequence(g,'revert','normal');
});

test('Magnetic transformations preserve gripped blades and render the shared long weapon for hovering cels',()=>{
 const g=make();g.activate('magnetic');
 for(const kind of ['activate','revert'])for(let i=0;i<manifest.moves[kind].frames;i++){
  const placement={key:art.magnetic[kind+i],pose:kind+i};const gripped=!MAGNETIC_HOVER_CUTS[kind][i];
  assert.equal(placement.key.embeddedSword,gripped);
  assert.equal(magneticSwordEmbedded(g,placement,{}),gripped);
  assert.equal(magneticSwordEmbedded({...g,kusabi:{},kugutsu:{}},placement,{hiki:true,denji:true,outbound:true}),gripped);
 }
 assert.equal(magneticSwordEmbedded(g,{key:{embeddedSword:true},pose:'stage1_idle_0'},{}),true);
 assert.equal(magneticSwordEmbedded(g,{key:{embeddedSword:true},pose:'stage1_idle_0'},{outbound:true}),false);
 assert.equal(magneticSwordEmbedded(g,{key:{},pose:'charge0'},{}),false);
});
