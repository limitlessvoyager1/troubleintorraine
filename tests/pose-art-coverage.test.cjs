// Every reaction state an enemy can be put in must draw from a sheet that exists in its manifest.
//
// The sweep puts each enemy through the shared reaction states (hurt, stagger, knocked down
// early/mid/late, frozen, the end of a freeze, defeat) and asks its own drawing function which
// sheet it would show. It fails when the function names a sheet the manifest doesn't have.
// `expect` pins the sheet a state must use, so a state can't quietly fall back to another
// move's art again. `pending` lists the gaps that art-briefs/animation-coverage.md is still
// fixing: those states are skipped until the art lands, and the test fails once the sheet
// exists so the entry gets moved to `expect`.
//
// Adding an enemy: add a row here with its drawing function and the states it supports.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
vm.runInNewContext(script.split('const $=q=>')[0]+'\nthis.Glade=Glade;this.ev=s=>eval(s);',context);
const {Glade,ev}=context;

function movesOf(id){
  const dir=path.join(dist,'assets',id),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  if(m.format!=='material-variant-v1')return m.moves;
  const all={};
  for(const rel of Object.values(m.forms))Object.assign(all,JSON.parse(fs.readFileSync(path.join(dir,rel),'utf8')).moves);
  return all;
}
test('Skeleton Warrior hurt and defeat art has dedicated body and eye layers', () => {
  const moves = movesOf('skeleton-warrior');
  for (const key of ['hurt', 'crumble']) {
    assert.equal(moves[key].file, key + '.png');
    assert.equal(moves[key].fx, key + '-eyes.png');
    assert.ok(moves[key].frames >= 12);
  }
});

const sheetName=r=>typeof r==='string'?r:Array.isArray(r)?r[0]:r?.name??r?.key??r?.sheet;

// Shared reaction states, written with the field names the engine and most enemies use.
const STATES={
  base:()=>{},
  hurt:(e,f)=>{e.hurtAt=f-4;e.flash=f+4;},
  stagger:(e,f)=>{e.stagger=f+20;e.hurtAt=f-2;},
  'knockdown-early':(e,f)=>{e.down=f+80;e.fallAt=e.downStart=e.downAt=f-4;e.vy=-200;e.y=60;},
  'knockdown-mid':(e,f)=>{e.down=f+40;e.fallAt=e.downStart=e.downAt=f-40;e.y=0;e.vy=0;},
  'knockdown-end':(e,f)=>{e.down=f+4;e.fallAt=e.downStart=e.downAt=f-76;e.y=0;},
  frozen:(e,f)=>{e.frozenUntil=f+100;e.frozenAt=f-20;},
  thaw:(e,f)=>{e.frozenUntil=f+6;e.frozenAt=f-120;},
  'defeat-early':(e,f)=>{e.hp=0;e.defeatAt=e.deadAt=e.diedAt=f-3;},
  'defeat-late':(e,f)=>{e.hp=0;e.defeatAt=e.deadAt=e.diedAt=f-60;},
};

const glade=opts=>new Glade({start:'arena',ai:'idle',gem:'ice',gemTime:'unlimited',heroHP:false,...opts});
const practice=kind=>()=>{const g=glade({practiceEnemy:kind});return [g,g.d];};
const made=(fn,...args)=>()=>{const g=glade({});return [g,ev(fn)(g,...args)];};
const mine=(area,key)=>()=>{const g=glade({start:'mines',minesArea:area});return [g,g.ruins.mineEnemies.find(e=>e[key])];};
const frost=(area,key)=>()=>{const g=glade({start:'frost',frostArea:area});return [g,g.enemies().find(e=>e[key])];};

// The frost critters pick sheets only once their art is loaded; stand in a loaded image for every key.
const frostDraw=(g,e)=>{ev('art').frost=new Proxy({},{get:()=>({image:{}})});return ev('frostCritterArtFrame')(g,e);};

const ROWS=[
  ...['snicker','snatch'].map((id,i)=>({
    id:'snicker-and-snatch',atlas:id,
    make:()=>{const g=glade({start:'enchanted-forest',forestArea:6,ai:'live'});return [g,g.ruins.imps.members[i]];},
    draw:(g,e)=>ev('impPose')(g,e),
    expect:{base:'idle',hurt:'hurt',stagger:'stunned','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen',thaw:'thaw','defeat-early':'defeat','defeat-late':'defeat'}
  })),
  {id:'skeleton-warrior',make:()=>{const g=glade({});return [g,new (ev('SkeletonWarrior'))(g,1500).e];},
    draw:(g,e)=>e.skeleton.pose(),expect:{hurt:'hurt','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise','defeat-early':'crumble','defeat-late':'crumble'}},
  {id:'troll',make:()=>{const g=glade({});return [g,g.t];},draw:(g,e)=>ev('trollAtlasDrawing')(g,e),
    expect:{hurt:'hurt','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen','defeat-late':'defeat'}},
  {id:'axe-dwarf',make:()=>{const g=glade({});return [g,g.d];},draw:(g,e)=>ev('axeDwarfAtlasDrawing')(g,e),
    expect:{hurt:'hurt','knockdown-end':'rise',frozen:'frozen',thaw:'thaw','defeat-late':'defeat'}},
  {id:'yellow-jacket',make:practice('jacket'),draw:(g,e)=>ev('yellowJacketDrawing')(e,g.frame),
    expect:{hurt:'hurt','knockdown-early':'fall','knockdown-end':'rise',frozen:'frozen',thaw:'thaw','defeat-late':'defeat'}},
  {id:'clockwork-heavy',make:practice('heavy'),draw:(g,e)=>ev('clockworkHeavyDrawing')(e,g.frame),
    expect:{hurt:'hurt',frozen:'frozen',thaw:'thaw','defeat-late':'shutdown'}},
  {id:'clockwork-guard',make:practice('machine'),draw:(g,e)=>ev('clockworkGuardDrawing')(e,g.frame),
    expect:{hurt:'hurt','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen','defeat-late':'defeat'}},
  {id:'glade-moth',make:practice('moth'),draw:(g,e)=>ev('gladeMothDrawing')(g,e),
    expect:{hurt:'hurt','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen'}},
  {id:'volt-beetle',make:practice('beetle'),draw:(g,e)=>ev('voltBeetleDrawing')(e,g.frame),
    expect:{stagger:'hurt',frozen:'frozen','defeat-late':'defeat'}},
  {id:'caldera-brute',make:practice('caldera'),draw:(g,e)=>ev('calderaDrawing')(g,e),
    expect:{hurt:'hurt',stagger:'stagger','knockdown-early':'knockdown','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen','defeat-late':'defeat'}},
  {id:'oreman',make:practice('oreman'),draw:(g,e)=>ev('oremanDrawing')(g,e),
    expect:{frozen:'frozen','defeat-late':'defeat'}},
  {id:'opti-eye',make:made('makeOptiEye',1700),draw:(g,e)=>ev('optiEyeDrawing')(g,e),
    expect:{hurt:'hurt',frozen:'frozen','defeat-late':'defeat'}},
  {id:'a-type-900',make:made('makeFactoryAssassin',1700),draw:(g,e)=>ev('assassinDrawing')(g,e),
    expect:{hurt:'hurt','knockdown-mid':'down',frozen:'frozen','defeat-late':'defeat'}},
  {id:'flame-bird',make:made('makeFlameBird',1700),draw:(g,e)=>ev('flameBirdDrawing')(g,e),
    expect:{stagger:'hurt','defeat-late':'defeat'}},
  {id:'venom-hunter',make:mine(4,'hunter'),draw:(g,e)=>ev('hunterFrame')(g,e),
    expect:{hurt:'hurt','defeat-late':'defeat',frozen:'frozen',thaw:'thaw','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise'}},
  {id:'cave-spider',make:mine(1,'weaver'),draw:(g,e)=>ev('weaverFrame')(g,e),
    expect:{frozen:'frozen',thaw:'thaw','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise'}},
  {id:'frost-wolverine',make:frost(1,'frostWolverine'),draw:frostDraw,
    expect:{thaw:'thaw',stagger:'stagger','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise',frozen:'frozen'}},
  {id:'terror-dactyl',make:()=>{
    const g=glade({start:'treetops',treetopsArea:2,factions:true}),e=g.ruins.terrorEnemies[0];
    e.floorY=0;return [g,e];
  },draw:(g,e)=>ev('terrorDrawing')(g,e),
    expect:{stagger:'flinch',frozen:'frozen',thaw:'thaw','knockdown-early':'airFall','knockdown-mid':'mountedDown','knockdown-end':'mountedDown','defeat-early':'fall'}},
  {id:'frost-bear',make:frost(3,'frostBear'),draw:frostDraw,
    expect:{stagger:'stagger','knockdown-early':'fall','knockdown-mid':'down','knockdown-end':'rise'}},
];

for(const row of ROWS){
  test(`${row.id}${row.atlas?" / "+row.atlas:""}: every reaction state draws from a sheet in its manifest`,()=>{
    const moves=movesOf(row.atlas??row.id);
    for(const [state,apply] of Object.entries(STATES)){
      const pending=row.pending?.[state];
      if(pending){
        assert.ok(!(pending in moves),`${row.id} now has "${pending}": move ${state} from pending to expect`);
        continue;
      }
      const [g,e]=row.make();g.frame=Math.max(g.frame,500);
      assert.ok(e,`${row.id} was not created`);
      apply(e,g.frame);
      const raw=row.draw(g,e),name=sheetName(raw?.cel??raw);
      if(name==null)continue;          // a few drawing functions return art handles, not names
      assert.ok(name in moves,`${row.id} ${state} asks for "${name}", which its manifest doesn't have`);
      if(row.expect?.[state])assert.equal(name,row.expect[state],`${row.id} ${state}`);
    }
  });
}

test('Both warrior equipment sets and all open Drake reactions have matching sheets',()=>{
  const elfMoves=movesOf('battle-elf-warrior'),drakeMoves=movesOf('stone-drake');
  const g=glade({start:'skyscale',skyscaleArea:4}),d=g.ruins.drake;
  for(const bare of [false,true]){
    const e=ev('freshActor')(1500,165,1),elf=new (ev('BattleElfWarrior'))(g,e);
    e.hasAxe=!bare;
    elf.set('knockdown');
    for(const [age,key] of [[0,'fall'],[12,'down'],[48,'rise']]){
      g.frame=elf.start+age;
      const name=elf.pose()[0];
      assert.equal(name,key+(bare?'Bare':''));
      assert.equal(elfMoves[name].frames,12);
    }
  }
  for(const [state,key] of [['rear','flinchLow'],['crash','flinchLow'],['stun','flinch'],['belly','flinchBelly'],['rise','flinchBelly']]){
    d.set(state,60);
    d.hurt(1,'normal');
    assert.equal(d.pose,key);
    assert.equal(drakeMoves[d.pose].frames,6);
  }
});

test('Skeleton Warrior revive and dust poses have dedicated sheets, with cracks aligned to each living pose',()=>{
  const moves=movesOf('skeleton-warrior');
  for(const name of ['pile','spread','reassemble','dust']){
    assert.equal(moves[name].file,name+'.png');
    assert.equal(moves[name].frames,12);
    assert.equal(moves[name].loop,['pile','spread'].includes(name));
    if(name!=='dust')assert.equal(moves[name].fx,name+'-wisps.png');
  }
  for(const [name,d] of Object.entries(moves)){
    if(['pile','spread','scatter','crumble','dust'].includes(name))continue;
    assert.equal(d.cracks.length,2,name);
    assert.notEqual(d.cracks[0],d.cracks[1]);
    for(const file of d.cracks){
      const png=fs.readFileSync(path.join(dist,'assets','skeleton-warrior',file));
      assert.equal(png[25],6,file);
      const [width,height]=d.cell??[320,288];
      assert.equal(png.readUInt32BE(16),width*d.cols,file);
      assert.equal(png.readUInt32BE(20),height*Math.ceil(d.frames/d.cols),file);
    }
  }
});

test('Veldumar movement and ritual poses have a complete image grid',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/necromancer/manifest.json')));
 for(const name of ['float','glide','evade','fade-in','fade-out','beams','wave','sneak','drain','summon','raise','reel']){
  const move=manifest.moves[name],png=fs.readFileSync(path.join(dist,'assets/necromancer',move.file));
  assert.equal(move.frames,12);
  assert.equal(png.readUInt32BE(16),6*manifest.cell[0]);
  assert.equal(png.readUInt32BE(20),2*manifest.cell[1]);
 }
});
test('Procedural Moonveil enemies draw both facings, collapse and formation',()=>{
 let strokes=0;
 const noop=()=>{},gradient={addColorStop:noop};
 const ctx=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,
  stroke:()=>strokes++,globalAlpha:1},{get:(o,k)=>o[k]??noop});
 const moon=ev('drawMoonRig'),titan=ev('drawTitanRig');
 for(const id of ['bone-titan','were-demon','dread-werewolf','bone-fiend']){
  for(const dir of [-1,1])for(const state of ['idle','hurt','dust','form']){
   const before=strokes;
   if(id==='bone-titan')titan(ctx,500,460,dir,25,state,5);
   else moon(ctx,500,460,dir,id,state,5,25,id!=='dread-werewolf',null);
   assert.ok(strokes>before,id+' '+state);
  }
 }
});
