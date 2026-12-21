const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const manifest=require('../dist/assets/terror-dactyl/manifest.json');
const code=fs.readFileSync(require.resolve('../dist/terror-dactyl.js'),'utf8');
const {terrorDrawing,paintTerror,TERROR_MOVES,terrorAtlas}=vm.runInNewContext(code+'\n;({terrorDrawing,paintTerror,TERROR_MOVES,terrorAtlas})',{art:{},FLOOR:477,paintElementHits(){}});
const enemy=(mounted,action=null)=>({terror:{mounted,action},y:0,floorY:0,hp:100,face:1,x:200});
test('All mounted and foot attacks stay within the sheet and show their contacts at the combat ticks',()=>{
 for(const [id,m] of Object.entries(TERROR_MOVES)){
  const e=enemy(['airArrow','sweep','dive'].includes(id),{id,at:0});
  const at=frame=>terrorDrawing({frame},e);
  for(let f=0;f<m.tell+m.active+m.recovery;f++){
   const {name,i}=at(f),def=manifest.moves[name];
   assert(Number.isInteger(i)&&i>=0&&i<def.frames,id+' tick '+f);
  }
  if(id==='guard')continue;
  const contact=m.tell+(id==='rush'?11:0);
  assert.equal(at(contact).i,manifest.moves[at(contact).name].hit,id);
  if(id==='slash')assert.equal(at(m.tell+16).i,12);
  if(['airArrow','arrow','airShot'].includes(id))assert.equal(at(contact-1).i,at(contact).i-1);
 }
});
test('Dismount and reactions retain the disarmed state through recovery',()=>{
 const e=enemy(false);e.hasAxe=false;
 const a=e.terror,pose=()=>terrorDrawing({frame:50},e).name;
 a.spawnAt=40;a.arrival={};assert.equal(pose(),'dismountBare');
 a.arrival=null;a.landingAt=46;assert.equal(pose(),'riseBare');
 a.landingAt=10;assert.equal(pose(),'readyBare');
 for(const id of ['arrow','airShot','bowStrike']){a.action={id,at:30};assert.equal(pose(),id+'Bare');}
 a.action=null;a.hitAt=47;e.stagger=57;assert.equal(pose(),'hurtBare');
 e.down=90;e.y=35;assert.equal(pose(),'tumbleBare');
 e.y=0;assert.equal(pose(),'downBare');
});
test('Mount defeat separates fall from impact and stops at the last drawing',()=>{
 const e=enemy(true);e.hp=0;e.terror.breakAt=30;
 assert.equal(terrorDrawing({frame:32},e).name,'fall');
 Object.assign(e.terror,{grounded:true,landedAt:53});
 assert.equal(terrorDrawing({frame:53},e).i,0);
 assert.equal(terrorDrawing({frame:180},e).i,11);
});
test('Both facings mirror at the actor and keep the registered foot line',()=>{
 terrorAtlas.moves=manifest.moves;
 for(const face of [-1,1]){
  const e=enemy(false);e.face=face;
  let scale,draw;
  paintTerror({save(){},restore(){},translate(){},scale(x){scale=x},drawImage(...args){draw=args}},{frame:5},0,e);
  assert.equal(Math.sign(scale),face);
  assert.equal(draw[6],-manifest.moves.idle.baseline);
  assert.equal(draw[1],manifest.cell[0]);
 }
});
