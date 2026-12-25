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

function mountedEncounter(ice){
 const read=file=>fs.readFileSync(require.resolve('../dist/'+file),'utf8'),html=read('index.html');
 const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
 scripts.push(html.split('<script>')[1].split('const $=q=>')[0]);
 const {Glade,startTerrorAction}=vm.runInNewContext(scripts.join('\n')+'\n;({Glade,startTerrorAction})');
 const g=new Glade({start:'treetops',treetopsArea:2,factions:true,gem:ice?'ice':'normal',gemTime:'unlimited',ai:'idle',heroHP:true});
 const r=g.ruins,e=r.terrorEnemies[0],y=r.ledgeTop(r.areaInfo.stone[0],220);
 Object.assign(g.p,{x:1340,y,floorY:y,face:1,transform:null,move:null});
 Object.assign(e,{x:1340+(ice?180:175),y:y+95,floorY:y,face:-1});
 e.terror.cycle=1;r.protected=-Infinity;
 return {g,e,startTerrorAction};
}

test('charged Ice thrust stops a mounted sweep, drops the ice and thaws over 18 ticks',()=>{
 const {g,e,startTerrorAction}=mountedEncounter(true);
 for(let i=0;i<90&&e.frozenUntil<=g.frame;i++){
  if(i===12)g.actionInput('attack',true);
  if(i===45)startTerrorAction(g,e,'sweep');
  if(i===58)g.actionInput('attack',false);
  g.advance();
 }
 const end=e.frozenUntil,height=e.y,seen={frozen:new Set(),thaw:new Set()};
 assert.equal(end-g.frame,135);
 assert.equal(e.hp,98);
 while(g.frame<end){
  const q=terrorDrawing(g,e);
  assert.equal(q.name,end-g.frame<=18?'thaw':'frozen');
  seen[q.name].add(q.i);
  assert.equal(e.terror.action,null);
  g.advance();
 }
 assert(e.y<height);
 assert.equal(terrorDrawing(g,e).name,'flight');
 assert.equal(g.ruins.terrorEnemies.length,1);
 assert.equal(e.hp,98);
 for(const frames of Object.values(seen))assert.equal(frames.size,12);
});

test('Ōka Geri plays the whole airborne fall, then keeps the rider seated until takeoff',()=>{
 const {g,e}=mountedEncounter(false);
 for(let i=0;i<70&&e.down<=g.frame;i++){
  if(i===14)g.command('jump');
  if(i===37)g.playerMove('drop');
  g.advance();
 }
 assert.equal(e.down-g.frame,49);
 const seen={airFall:new Set(),mountedDown:new Set()};
 let landing;
 while(e.down>g.frame){
  const q=terrorDrawing(g,e);
  if(e.y===e.floorY)landing??=g.frame;
  assert.equal(q.name,landing===undefined?'airFall':'mountedDown');
  seen[q.name].add(q.i);
  assert.equal(e.terror.action,null);
  g.advance();
 }
 assert.equal(g.frame-landing,21);
 assert.equal(g.ruins.terrorEnemies.length,1);
 assert.equal(e.hp,125);
 assert.equal(terrorDrawing(g,e).name,'flight');
 for(const frames of Object.values(seen))assert.equal(frames.size,12);
});

test('mounted ice and fall art mirrors at the flight pivot for both rider configurations',()=>{
 terrorAtlas.moves=manifest.moves;
 for(const face of [-1,1])for(const battleElf of [true,false]){
  const e=enemy(true);Object.assign(e,{face,y:80,stagger:60,down:99,fallAt:40});e.terror.battleElf=battleElf;
  for(const [until,name] of [[120,'frozen'],[54,'thaw'],[0,'airFall']]){
   e.frozenUntil=until;
   const g={frame:50},q=terrorDrawing(g,e);
   assert.equal(q.name,name);
   let scale,draw;
   paintTerror({save(){},restore(){},translate(){},scale(x){scale=x},drawImage(...args){draw=args}},g,0,e);
   assert.equal(scale,face);
   assert.equal(draw[6],-manifest.moves.flight.pivotY);
  }
  e.down=0;
  assert.equal(terrorDrawing({frame:50},e).name,'flinch');
 }
});
