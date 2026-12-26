const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);let seed=1;math.random=()=>(seed=seed*16807%2147483647)/2147483647;
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade})');
const {Glade}=vm.runInNewContext(scripts.join('\n'),{Math:math});
function trial(phase){
 const g=new Glade({start:'moonveil',moonveilArea:12,gem:'normal',ai:'live'}),p=g.p;
 if(phase>1){g.ruins.veldumarPhase=phase;g.ruins.enter(g,12);}
 const n=g.necroMotion;
 let seen=[],created=false;
 function key(k){g.actionInput(k,true);g.actionInput(k,false);}
 for(let i=0;i<5500&&p.hp>0&&!n.finished;i++){
  const a=n.cast,t=a?g.frame-n.start-a.tell:0,live=n.state==='cast';
  const targets=g.enemies().filter(e=>e!==n.e&&e.hp).sort((x,y)=>Math.abs(p.x-x.x)-Math.abs(p.x-y.x));
  const foe=targets.find(x=>x.boneTitan||x.moonBeast?.kind&&x.kind!=='were-demon');
  if(foe&&!created){created=foe;seen.push([i,foe.kind,p.hp]);}
  if(created&&!created.hp){seen.push([i,'fell',p.hp]);break;}
  const target=foe||targets[0];
  const dx=(target?.x??(n.e.x>1680?1300:2050))-p.x,d=Math.abs(dx),side=Math.sign(dx);
  g.input.x=d>58?side:0;g.input.run=true;g.input.y=0;
  if(n.held){if(i%2===0)key('attack');}
  else if(live&&a.id==='beams'&&t>=-12&&t<(n.phase===3?32:2)){g.input.x=0;g.input.y=1;}
  else if(live&&a.id==='wave'&&t>=-4&&t<14&&!p.move)g.dispatchCommand('jump');
  else if(live&&a.id==='drain'&&t>=-2&&!p.move)g.dispatchCommand('dodge');
  else if(p.move?.id==='combo'&&i%6===0)key('attack');
  else if(!p.move&&p.stagger<=i&&target&&p.face===side){
   if(d<148){
    g.input.x=0;g.input.run=false;
    g.dispatchCommand('special');
   }else if(d<280)g.dispatchCommand('attack');
  }
  g.tick();

  if(n.hasConstruct)assert.notEqual(n.cast?.id,'summon');
  if(n.phase!==phase)break;
 }
 return [g.frame,p.hp,n.e.hp,seen];
}
// Match the review's three independent phase starts. Only player input after setup.
for(const [phase,initial,kind] of [[1,25,'boneTitan'],[2,22,'dread-werewolf'],[3,16,'bone-fiend']]){
 test('Normal Reina can defeat '+kind+' in a live phase '+phase+' encounter',()=>{
  seed=initial;
  const [ticks,hp,boss,events]=trial(phase);
  assert.ok(hp>0&&ticks<5500);assert.equal(events[0][1],kind);
  assert.equal(events[1][1],'fell');assert.ok(boss<=[0,480,276,78][phase]);
 });
}
test('All six forms have a complete paired cycle with every grabbing beast',()=>{
 const root='assets/moonveil-pairs/',m=JSON.parse(read(root+'manifest.json'));
 for(const kind of ['were-demon','dread-werewolf','bone-fiend'])for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const d=m.moves[kind+'-'+form];assert.equal(d.attack,kind==='were-demon'?'neck':'maul');
  const data=fs.readFileSync(path.join(__dirname,'../dist',root,d.file));
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.readUIntLE(24,3)+1,m.cell[0]*m.cols);
  assert.equal(data.readUIntLE(27,3)+1,m.cell[1]*m.frames/m.cols);
 }
});
test('Veldumar has distinct hit, fusion and death animation sheets',()=>{
 const m=JSON.parse(read('assets/necromancer/manifest.json'));
 for(const key of ['hurt','fuse','defeat']){
  const d=m.moves[key];assert.equal(d.file,key+'.png');assert.equal(d.frames,12);
  const image=fs.readFileSync(path.join(__dirname,'../dist/assets/necromancer',d.file));
  assert.equal(image.readUInt32BE(16),2304);assert.equal(image.readUInt32BE(20),704);
 }
});
test('Construct and Were-Demon exports contain complete, grounded grids',()=>{
 for(const kind of ['were-demon','dread-werewolf','bone-fiend','bone-titan']){
  const root='assets/'+kind+'/',m=JSON.parse(read(root+'manifest.json'));
  for(const d of Object.values(m.moves)){
   const data=fs.readFileSync(path.join(__dirname,'../dist',root,d.file));
   assert.ok(d.frames>=12&&m.baseline<m.cell[1]);
   assert.equal(data.readUIntLE(24,3)+1,m.cell[0]*d.cols);
   assert.equal(data.readUIntLE(27,3)+1,m.cell[1]*Math.ceil(d.frames/d.cols));
  }
 }
});

test('Normal Reina clears three fusions in a single live Moonveil encounter',()=>{
 seed=93;
 const g=new Glade({start:'moonveil',moonveilArea:12,gem:'normal',ai:'live'}),n=g.necroMotion,p=g.p;
 let seen=[],created=false,phase=1,mode=0;
 function key(k){g.actionInput(k,true);g.actionInput(k,false);}
 for(let i=0;i<16500&&p.hp>0&&!n.finished;i++){
  if(g.ruins.respawn)throw Error("respawn");
  if(phase!==n.phase){phase=n.phase;seen.push([i,'phase'+phase,p.hp,n.e.hp]);created=false;}
  const a=n.cast,t=a?g.frame-n.start-a.tell:0,live=n.state==='cast';
  const targets=g.enemies().filter(e=>e!==n.e&&e.hp).sort((x,y)=>Math.abs(p.x-x.x)-Math.abs(p.x-y.x));
  const foe=targets.find(x=>x.boneTitan||x.moonBeast?.kind&&x.kind!=='were-demon');
  if(foe&&!created){created=foe;seen.push([i,foe.kind,p.hp]);}
  if(created&&created!=='done'&&!created.hp){
   seen.push([i,'fell',p.hp]);
   created='done';
  }
  if(created==='done'){
   const dx=n.e.x-p.x,d=Math.abs(dx),side=Math.sign(dx);
   g.input.x=d>59?side:0;g.input.run=true;g.input.y=0;
   if(n.state==='ascend'||!n.e.hp){g.input.x=0;}
   else if(n.held){if(i%2===0)key('attack');}
   else if(!p.move&&n.beasts.some(b=>b.hp&&b.state==='neck'&&b.age>6&&Math.abs(b.x-p.x)<145))g.dispatchCommand('dodge');
   else if(live&&a.id==='beams'&&t>=-12&&t<(n.phase===3?32:2)){
    g.input.x=0;g.input.y=1;
   }else if(live&&a.id==='wave'&&t>=-4&&t<14&&!p.move)g.dispatchCommand('jump');
   else if(live&&a.id==='drain'&&t>=-2&&d>160&&!p.move)g.dispatchCommand('dodge');
   else if(p.move?.id==='combo'&&i%7===0)key('attack');
   else if(!p.move&&p.stagger<=i&&n.targetable){
    if(d<90&&p.face===side){
     g.input.x=0;g.input.run=false;
     key('attack');
    }else if(d<290&&p.face===side)g.dispatchCommand('attack');

   }
  } else {
   const target=foe||targets[0];
   const dx=(target?.x??(n.e.x>1680?1300:2050))-p.x,d=Math.abs(dx),side=Math.sign(dx);
   g.input.x=d>58?side:0;g.input.run=true;g.input.y=0;
   if(n.state==='ascend'||!n.e.hp)g.input.x=0;
   else if(n.held){if(i%2===0)key('attack');}
   else if(live&&a.id==='beams'&&t>=-12&&t<(n.phase===3?32:2)){g.input.x=0;g.input.y=1;}
   else if(live&&a.id==='wave'&&t>=-4&&t<14&&!p.move)g.dispatchCommand('jump');
   else if(live&&a.id==='drain'&&t>=-2&&!p.move)g.dispatchCommand('dodge');
   else if(p.move?.id==='combo'&&i%6===0)key('attack');
   else if(!p.move&&p.stagger<=i&&target&&p.face===side){
    if(d<148){
     g.input.x=0;g.input.run=false;
     if(phase>1||mode++%2===0)g.dispatchCommand('special');else key('attack');
    }else if(d<280)g.dispatchCommand('attack');
   }
  }
  g.tick();
 }
 assert.deepEqual(seen.map(e=>e[1]),['boneTitan','fell','phase2','dread-werewolf','fell','phase3','bone-fiend','fell']);
 assert.ok(n.finished&&n.e.hp===0&&p.hp>0);
 assert.ok(g.frame>=180*60&&g.frame<=240*60);
 g.tick();assert.ok(g.ruins.done);
});
