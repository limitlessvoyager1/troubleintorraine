const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const D=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(D,'index.html'),'utf8');
const src=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(D,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)},api=vm.runInNewContext(src.split('const $=q=>')[0]+'\n;({Glade,STATUE_GUARDIAN,STATUE_GUARDIAN_ATLAS,statueGuardianDrawing,statueGuardianGear,statueGuardianAtlasKey,loadStatueGuardianArt,awakeGuardian,startGuardianAttack,guardianShield})',context);
const {Glade,STATUE_GUARDIAN:C,STATUE_GUARDIAN_ATLAS,statueGuardianDrawing:draw,statueGuardianGear,statueGuardianAtlasKey,loadStatueGuardianArt,awakeGuardian,startGuardianAttack}=api;
const manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/statue-guardian/manifest.json'),'utf8'));STATUE_GUARDIAN_ATLAS.manifest=manifest;
function setup(dir=1,gap=110,difficulty='normal',cold=false){
 const g=new Glade({start:'ruins-test',guardianPractice:'single',ruinsArea:0,ai:'idle',guardianDifficulty:difficulty,gem:'normal',gemTime:'unlimited'}),e=g.ruins.guardians[0],s=e.guardian;
 e.face=dir;g.p.x=e.x+dir*gap;
 assert(awakeGuardian(g,e));for(let i=0;i<=C.awake;i++)g.tick();
 if(cold)s.chill=g.frame+500;
 return {g,e,s};
}
test('Sixteen original twelve-pose Guardian sheets have transparent registered grids and weapon landmarks',()=>{
 assert.equal(Object.keys(manifest.moves).length,16);
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.frames,12,name);assert.equal(m.cols,6);assert.equal(m.bounds.length,12);assert.equal(m.attachments.length,12);
  const b=fs.readFileSync(path.join(D,'assets/statue-guardian',m.file));assert.equal(b.readUInt32BE(16),manifest.cell[0]*6);assert.equal(b.readUInt32BE(20),manifest.cell[1]*2);assert.equal(b[25],6);
  for(const [i,[l,t,r,bt]] of m.bounds.entries()){
   assert(l>=4&&t>=4&&r<=manifest.cell[0]-4&&bt<=manifest.cell[1]-4);assert(Math.abs(bt-manifest.baseline)<=2);
   const a=m.attachments[i];for(const [x,y] of [a.grip,a.wrist])assert(x>=l-4&&x<=r+4&&y>=t-4&&y<=bt+4);
  }
 }
});
test('Each actual hit uses a different full slash stroke in Normal and Hard, including chilled timings',()=>{
 for(const dir of [-1,1])for(const diff of ['normal','hard'])for(const cold of [false,true]){
  const {g,e,s}=setup(dir,110,diff,cold);assert(startGuardianAttack(g,e,'slash'));
  const m=s.move,expected=['slash','slashDown','slashUp'],seen={};
  for(let f=m.start;f<m.end;f++){g.frame=f;const a=draw(g,e);(seen[a.name]??=new Set()).add(a.index);}
  for(const [i,w] of m.windows.entries()){g.frame=w.start;const a=draw(g,e);assert.equal(a.name,expected[i]);assert.equal(a.index,manifest.moves[a.name].hit);assert.equal(seen[a.name].size,12);}
  assert.equal(m.windows.length,diff==='hard'?3:2);
 }
});
test('Thrust, shield bash, ground bash and disarmed stomp map actual active window to the artwork',()=>{
 for(const dir of [-1,1])for(const id of ['thrust','shield','ground','stomp']){
  const {g,e,s}=setup(dir,id==='thrust'?260:110);if(id==='stomp')s.sword=false;
  assert(startGuardianAttack(g,e,id));const m=s.move,seen=new Set();
  for(let f=m.start;f<m.end;f++){g.frame=f;const a=draw(g,e);assert.equal(a.name,id);seen.add(a.index);}
  g.frame=m.windows[0].start;assert.equal(draw(g,e).index,manifest.moves[id].hit);assert.equal(seen.size,12,id);
 }
});
test('Equipment combination reflects real sword, shield, low-health and magnetic-disarm flags independently',()=>{
 const {g,e,s}=setup(),a=manifest.moves.idle.attachments[0],key={attachment:a,draw:{name:'idle',index:0},cx:manifest.centerX,baseline:manifest.baseline};
 const gear=()=>statueGuardianGear(g,e,key);
 assert(gear().shield&&gear().sword);s.shield=false;assert(!gear().shield&&gear().sword);s.sword=false;assert(!gear().shield&&!gear().sword);s.shield=true;assert(gear().shield&&!gear().sword);e.hp=e.max*.2;assert(!gear().shield);s.sword=true;assert(gear().sword);
});
test('Awakening, walk, turn, kneeling, rise, break, hurt, and collapse select independent poses',()=>{
 const {g,e,s}=setup(),f=g.frame;assert.equal(draw(g,e).name,'idle');
 s.state='dormant';assert.equal(draw(g,e).name,'awaken');assert.equal(draw(g,e).index,0);
 s.state='awakening';s.awakeStarted=f;g.frame=f+49;assert.equal(draw(g,e).index,11);
 g.frame=f;s.state='walk';assert.equal(draw(g,e).name,'walk');s.state='guard';
 s.turn={start:f,end:f+60,dir:-e.face};assert.equal(draw(g,e).name,'turn');s.turn=null;
 s.kneelStart=f;s.kneelEnd=f+150;assert.equal(draw(g,e).name,'kneel');g.frame=f+130;assert.equal(draw(g,e).name,'rise');g.frame=f;
 s.kneelEnd=0;s.breakStart=f;s.broken=f+90;assert.equal(draw(g,e).name,'break');s.broken=0;
 s.staggerStart=f;s.stagger=f+30;assert.equal(draw(g,e).name,'hurt');s.stagger=0;
 s.death=f;g.frame=f+59;assert.deepEqual([draw(g,e).name,draw(g,e).index],['defeat',11]);
});
test('Shared Ruins constructor and actual renderer load atlas, legacy fallback stays intact',async()=>{
 assert.equal((await loadStatueGuardianArt()).ready,false);
 const {g,e}=setup();assert.equal(statueGuardianAtlasKey(g,e),null);
 const s=fs.readFileSync(path.join(D,'statue-guardian.js'),'utf8');
 assert(s.includes('void loadStatueGuardianArt()'));assert(s.includes('if(atlas)paintStatueGuardianAtlasBody(c,g,e,atlas)'));assert(s.includes('else c.drawImage(img,-238,-GUARDIAN_SOLES[key])'));
});
