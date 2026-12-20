const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const source=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const fallback=source.slice(source.indexOf('const REINA_STAGE1_FORMS='),source.indexOf('// The smallest box'));
const context={Math:Object.create(Math)};
vm.runInNewContext(source.split('const $=q=>')[0]+'\n'+fallback+'\nthis.api={Glade,art,reinaStage23Frame,reinaStage1FallbackManifest,magneticAtlasBody,MAGNETIC_HOVER_CUTS,magneticSwordEmbedded};',context);
const a=context.api,defs={};
for(const f of ['ice','magnetic']){defs[f]=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',f,'manifest.json'))).moves;a.art[f]={stage23Moves:defs[f]};}
test('local/offline Ice and Magnetic combat manifests retain every sheet, frame range and FX',()=>{
 for(const f of ['ice','magnetic'])for(const k of ['combo','charge','flying','slash','drop','drop-kip','dodge','dragon','hyper','spin','shot','power'].filter(k=>defs[f][k]))
  assert.deepEqual(JSON.parse(JSON.stringify(a.reinaStage1FallbackManifest(f).moves[k])),defs[f][k],f+'/'+k);
});
test('every standard Magnetic movement and reaction cel has a short-blade removal; grip poses alone embed weapons',()=>{
 for(const move of ['idle','walk','run','idle-up','idle-down','walk-up','walk-down','run-up','run-down','jump','hurt-torso','hurt-leg','stagger','knockdown','getup','raft','willow-grab','willow-swing']){
  assert.equal(a.MAGNETIC_HOVER_CUTS[move].length,defs.magnetic[move].frames);assert(a.MAGNETIC_HOVER_CUTS[move].every(Boolean),move);
 }
 // Actual loader, rather than a fabricated embeddedSword flag.
 for(const move of ['activate','revert','rest'])for(let i=0;i<defs.magnetic[move].frames;i++){
  const asset={image:{width:448,height:448,getContext:()=>({clearRect(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})}};
  a.magneticAtlasBody(asset,{x:0,y:0},move,i);
  const gripped=move==='activate'?i<15:move==='revert'?i>=3:i>=16&&i<=18;
  assert.equal(Boolean(asset.embeddedSword),gripped,move+i);
  assert.equal(Boolean(asset.magneticHover),!gripped,move+i);
  assert.equal(a.magneticSwordEmbedded({}, {key:asset,pose:move+i}, {}),gripped);
 }
});
test('Magnetic blade field is local to the weapon and body-anchored duplicate slash FX are disabled',()=>{
 const code=html.slice(html.indexOf(' function paintMagneticSword('),html.indexOf(' function earth(c,s){'));
 assert.match(code,/c\.translate\(sx,sy\);c\.rotate\(angle\)/);
 assert.doesNotMatch(code,/state\.hand|attachment\(|magneticArc\(/);
 const hiki=html.slice(html.indexOf('function paintHikiyoseMotion('),html.indexOf('function paintHikiyoseEffects('));
 assert.doesNotMatch(hiki,/magneticRay\(|state\.hand/);
 assert.match(html,/\['rest','combo','flying','drop','hyper'\]\.includes\(move\)/);
 assert.match(html,/if\(!swordInHand&&!embeddedSword\)TorraineElementalEffects\.paintMagneticSword/);
});
test('Ice charges, shield poses and running palm/kick use modern art at native events',()=>{
 const p={y:0,floorY:0,speed:0},g={p,frame:20,visualFrame:20,chargeGesture:{form:'ice',kind:'attack',start:0}};
 assert.equal(a.reinaStage23Frame(g,'ice','hyochu0'),'stage23_charge_4');
 g.chargeGesture.kind='power';assert.match(a.reinaStage23Frame(g,'ice','power0'),/^stage23_power_[3-5]$/);
 g.chargeGesture=null;p.shield={held:true};assert.equal(a.reinaStage23Frame(g,'ice','hyoheki1'),'stage23_dragon_5');p.shield=null;
 p.move={id:'shieldBash',form:'ice',start:12,def:{windows:[{first:6,last:10}]}};
 assert.equal(a.reinaStage23Frame(g,'ice','hyoheki4'),'stage23_dragon_5');
 p.move={id:'flying',form:'ice',start:0,touchAt:20,target:{}};
 assert.equal(a.reinaStage23Frame(g,'ice','ryu2'),'stage23_dragon_4');
 p.move.kickedAt=30;g.frame=30;assert.equal(a.reinaStage23Frame(g,'ice','ryu5'),'stage23_dodge_9');
 g.frame=49;assert.equal(a.reinaStage23Frame(g,'ice','ryu8'),'stage23_dragon_11');
});
test('all Ice core attacks select contemporary cels through the native timeline',()=>{
 for(const id of ['combo','charge','flying','slash','drop','dodge','dragon','hyper','spin','shot','power']){
  const m={id,form:'ice',start:0,def:{length:32,windows:[{first:8,last:12}]}};
  for(let frame=0;frame<32;frame++){
   const key=a.reinaStage23Frame({frame,p:{move:m,y:0}},'ice','old');
   assert.match(key,/^stage(?:1|23)_/,id+' tick '+frame);
   const [,move,i]=/^stage(?:1|23)_(.+)_(\d+)$/.exec(key);
   assert(Number(i)<defs.ice[move].frames,key);
  }
 }
});
