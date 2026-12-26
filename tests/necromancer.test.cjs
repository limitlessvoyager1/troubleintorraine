const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
const html=read('index.html'),math=Object.create(Math);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0],'({Glade,inflictFear,fearPose})');
const {Glade,inflictFear,fearPose}=vm.runInNewContext(scripts.join('\n'),{Math:math});
const game=()=>new Glade({start:'arena',practiceEnemy:'both',ai:'idle',gem:'normal',factions:true});
test('Fear duration is per caster, floors at 90 ticks and resets after 20 seconds',()=>{
 const g=game(),a={},b={};
 for(const [enemy,duration] of [[a,240],[a,180],[b,240],[a,120],[a,90],[a,90]]){
  inflictFear(g,enemy);
  assert.equal(g.p.fear.until-g.frame,duration);
  assert.equal(g.p.fear.source,enemy);
  g.frame+=duration;
 }
 g.frame+=1110;
 inflictFear(g,a);
 assert.equal(g.p.fear.count,1);
});
test('Fear scales outgoing attacks only, including at the expiry boundary',()=>{
 const g=game(),hits=[];
 g.resolveHit=(target,n)=>hits.push(n);
 inflictFear(g,g.t);
 g.applyDamage(g.d,20);g.applyDamage('hero',20);
 g.applyDamage(g.d,20,0,1,'',0,'normal',0,{owner:g.t});
 g.frame=g.p.fear.until;g.applyDamage(g.d,20);
 assert.deepEqual(hits,[10,20,20,20]);
});
test('Fear rolls once per input and never swallows a dodge or consecutive commands',()=>{
 const g=game(),cmds=[];
 g.dispatchCommand=cmd=>cmds.push(cmd);
 inflictFear(g,g.t);
 math.random=()=>0;
 try{
  g.command('jump');g.command('jump');g.command('attack');g.command('dodge');g.command('dodge');
  assert.deepEqual(cmds,['jump','dodge','dodge']);
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.ok(!g.p.move&&!g.chargeGesture);
  g.actionInput('attack',true);g.actionInput('attack',false);
  assert.equal(g.p.move.id,'combo');
  assert.equal(g.p.fear.until,240);
 }finally{delete math.random;}
});
test('Fear plays twelve poses per animation then releases the stance',()=>{
 const g=game();
 inflictFear(g,g.t);
 for(let i=0;i<264;i++){
  assert.equal(fearPose(g),i<240?'stage23_fear_'+Math.floor(i/3)%12:'stage23_snap-out_'+Math.floor((i-240)/2));
  g.tick();
 }
 assert.equal(g.p.fear,null);
 for(const f of ['normal','ice','fire','earth','storm','magnetic']){
  const root='assets/reina/'+f+'/',m=JSON.parse(read(root+'manifest.json'));
  for(const key of ['fear','snap-out']){
   assert.equal(m.moves[key].frames,12);
   assert.ok(fs.existsSync(path.resolve(__dirname,'../dist',root+m.moves[key].file)));
  }
 }
});
test('Moonveil checkpoints clear Fear and resistance',()=>{
 const g=new Glade({start:'moonveil',moonveilArea:0,ai:'idle'});
 g.frame=100;
 inflictFear(g,g.t);
 assert.ok(g.p.fear);
 g.ruins.enter(g,1);
 assert.ok(!g.p.fear&&!g.p.fearHistory);
});
test('A missed attack interrupts walking briefly without resetting the timer or trapping Reina',()=>{
 const g=game();
 inflictFear(g,g.t);
 g.input.x=1;
 math.random=()=>.249;
 try{
  const x=g.p.x;
  g.actionInput('attack',true);
  g.actionInput('attack',false);
  for(let i=0;i<8;i++)g.tick();
  assert.equal(g.p.x,x);
  assert.match(fearPose(g),/^stage23_fear_/);
  for(let i=0;i<6;i++)g.tick();
  assert.ok(g.p.x>x);
  assert.equal(g.p.fear.until,240);
 }finally{delete math.random;}
});
