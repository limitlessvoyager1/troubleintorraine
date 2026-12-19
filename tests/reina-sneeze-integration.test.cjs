const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
const fallbackCode=code.slice(code.indexOf('const REINA_SNEEZE_FALLBACK='),code.indexOf('function reinaStage1FallbackManifest'));
vm.runInNewContext(code.split('const $=q=>')[0]+'\n'+fallbackCode+'\nthis.api={Glade,art,heroPlacement,sneezeFrame,effectPoint,SNEEZE,FLOOR,W,REINA_SNEEZE_FALLBACK};',context);
const {Glade,art,heroPlacement,sneezeFrame,effectPoint,SNEEZE,FLOOR,W,REINA_SNEEZE_FALLBACK}=context.api;
for(const form of ['normal','fire','ice','storm','magnetic','earth']){
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json')));
 const move=manifest.moves.sneeze,scale=166/manifest.idleHeight;
 const atlas={stage23Moves:manifest.moves};
 for(let i=0;i<move.frames;i++){
  const key={image:{width:350,height:390},px:manifest.centerX-48,py:manifest.baseline-54,scale,exact:true,wristLauncher:true};
  key.support=[[key.px,key.py]];
  if(move.mouthReview[i])key.sneezeMouth=[move.mouthReview[i][0]-48,move.mouthReview[i][1]-54];
  atlas['sneeze'+i]=atlas['stage23_sneeze_'+i]=key;
 }
 atlas.idle={...atlas.sneeze0};
 art[form]=atlas;
 test(form+' sneeze manifest and offline fallback have matching timing, mouth anchor and native frames',()=>{
  assert.equal(move.frames,12);assert.deepEqual(move.tell,[0,6]);assert.deepEqual(move.active,[7,8]);assert.deepEqual(move.recover,[9,11]);
  assert.deepEqual(JSON.parse(JSON.stringify(REINA_SNEEZE_FALLBACK[form])),move);
  assert(fs.existsSync(path.join(dist,'assets/reina',form,move.file)));
  for(const i of [7,8])assert(move.mouthReview[i].every(v=>Number.isFinite(v)&&v>0&&v<448));
 });
 test(form+' drawn sneeze uses all twelve cels on both facings, grounded with correctly mirrored puff',()=>{
  for(const face of [-1,1]){
   const g=new Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle'});
   Object.assign(g.p,{x:W+500,y:0,floorY:0,face,vy:0,recoil:0});
   Object.assign(g.t,{x:g.p.x+face*390,y:0,floorY:0,vy:0,hp:500,max:500});
   g.d.hp=0;assert(g.applySneezing(1));assert.equal(g.p.sneeze.phase,'sneeze');
   const start=g.frame,poses=new Set(),duration=form==='earth'?SNEEZE.earthDuration:SNEEZE.duration;
   assert.equal(g.p.sneeze.until-start,duration);
   for(let age=0;age<duration;age++){
    assert.equal(g.frame-start,age);
    const placement=heroPlacement(g,0),pose=sneezeFrame(g,form);
    assert.equal(placement.pose,pose);assert.equal(placement.key.scale,scale);
    assert.equal(placement.mirror,face<0);assert.equal(placement.placedY,FLOOR);
    poses.add(pose);
    if(age===SNEEZE.tickle+SNEEZE.inhale){
     assert.equal(pose,'sneeze7');
     const [x,y]=effectPoint(placement,...placement.key.sneezeMouth);
     const puff=g.effects.find(f=>f.kind==='sneezePuff');
     assert(puff);assert.equal(puff.dir,face);assert.equal(puff.form,form);
     assert(Math.abs(puff.x-x)<.01);assert(Math.abs(puff.y-(FLOOR-y))<.01);
    }
    g.tick();
   }
   assert.equal(poses.size,12);assert.equal(g.p.sneeze,null);assert(g.p.sneezeImmuneUntil>g.frame);
  }
 });
}

test('Yellow Jacket pollen wall triggers the new Storm, Magnetic and Earth artwork without a development shortcut',()=>{
 for(const gem of ['storm','magnetic','earth']){
  const g=new Glade({start:'arena',practiceEnemy:'jacket',gem,gemTime:'unlimited',ai:'live'});
  g.p.x=1500;g.d.x=1720;g.d.y=92;
  for(const t of g.yellowJackets())t.jacket.decision=Infinity;
  g.jacketPlayAt=Infinity;
  assert(g.startYellowAttack(g.d,'wall'));
  for(let i=0;i<18;i++)g.tick();
  assert.equal(g.yellowPollen.length,1);
  g.p.x=g.yellowPollen[0].x;g.tick();
  assert.equal(g.p.sneeze.form,gem);assert.equal(heroPlacement(g,0).pose,'sneeze0');
  assert(!g.playerMove('combo'));
  const poses=new Set();
  while(g.p.sneeze?.phase==='sneeze'){
   poses.add(heroPlacement(g,0).pose);g.tick();
  }
  assert.equal(poses.size,12);assert.equal(g.p.sneeze,null);assert(g.p.sneezeImmuneUntil>g.frame);
 }
});
