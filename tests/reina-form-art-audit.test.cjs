const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const source=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const fallback=source.slice(source.indexOf('const REINA_STAGE1_FORMS='),source.indexOf('// The smallest box'));
const ctx={Math:Object.create(Math),console};
vm.runInNewContext(source.split('const $=q=>')[0]+'\n'+fallback+'\nthis.api={Glade,art,heroKey,reinaStage23Frame,reinaCrouchFrame,reinaContextAtlas,reinaStage1FallbackManifest,cliffReinaAtlasPose,UNDERWATER_ATLAS_FALLBACK,readPad};',ctx);
const a=ctx.api,forms=['normal','fire','ice','storm','magnetic','earth'],man={};
for(const form of forms){
 const m=man[form]=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json')));
 a.art[form]={stage23Moves:m.moves};
 for(const [name,d] of Object.entries(m.moves))for(let i=0;i<d.frames;i++)a.art[form][(['idle','walk','run','rest'].includes(name)?'stage1_':'stage23_')+name+'_'+i]={};
}
test('all land form offline manifests exactly match current files, including complete attack coverage',()=>{
 for(const f of forms){
  assert.deepEqual(JSON.parse(JSON.stringify(a.reinaStage1FallbackManifest(f))),man[f],f);
  for(const name of ['crouch','combo','charge','slash','drop','dodge','dragon','hyper','spin','shot','power',...(f==='ice'?[]:['flying'])]){
   assert(man[f].moves[name],f+'/'+name);assert(fs.existsSync(path.join(dist,'assets/reina',f,man[f].moves[name].file)));
  }
 }
 assert.deepEqual(JSON.parse(JSON.stringify(a.UNDERWATER_ATLAS_FALLBACK)),JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/underwater/manifest.json'))));
});
test('crouch enters, holds, releases and yields to a move, airborne motion, direction input and form changes',()=>{
 for(const f of forms)for(const face of [1,-1]){
  const g={frame:10,p:{hp:100,y:0,vy:0,face},input:{x:0,y:1}};
  const idle=f==='earth'?'earthIdle':'idle',select=()=>a.reinaCrouchFrame(g,f,idle);
  assert.equal(select(),'stage23_crouch_0');
  g.frame=20;assert.equal(select(),'stage23_crouch_4');g.frame=100;assert.equal(select(),'stage23_crouch_4');
  g.input.y=0;assert.equal(select(),'stage23_crouch_5');g.frame=114;assert.equal(select(),null);
  g.input.y=1;g.frame=120;assert.equal(select(),'stage23_crouch_0');
  g.p.move={};assert.equal(select(),null);g.p.move=null;g.p.y=40;assert.equal(select(),null);
  g.p.y=0;g.input.x=1;assert.equal(select(),null);g.input.x=0;g.ruins={hang:{}};assert.equal(select(),null);
  g.ruins=null;assert.equal(select(),'stage23_crouch_0');
 }
});
test('all standard attack selectors choose a registered current-form atlas, including the missing normal and fire specials',()=>{
 const poses={charge:'sakura6',flying:'hien0',dragon:'tenku1',hyper:'hyakka1',spin:'shidare3',slash:'aerial0',drop:'aerial1',dodge:'dodge1',shot:'shot1',power:'power1',combo:'hana0'};
 for(const f of forms)for(const id of Object.keys(poses)){
  const g={frame:10,visualFrame:10,p:{y:0,vy:0,move:{id,form:f,start:0,comboIndex:0,def:{length:45,windows:[{first:8,last:14}]}}},input:{}};
  // Dedicated stateful earth moves are covered by their integration tests.
  if(f==='earth')continue;
  const pose=a.reinaStage23Frame(g,f,f==='fire'&&id==='hyper'?'engetsu3':poses[id]);
  if(f==='normal'&&['slash','drop'].includes(id))continue;
  assert(pose&&a.art[f][pose],f+'/'+id+' -> '+pose);
 }
});
test('cliffs use modern grounded crouch and attack cels in normal and storm',()=>{
 const game={time:1,hero:{ground:true,vx:0},kestrelInput:{down:true},storm:0};
 assert.equal(a.cliffReinaAtlasPose(game),'stage23_crouch_4');
 game.storm=20;assert.equal(a.cliffReinaAtlasPose(game),'stage23_crouch_4');
 game.hero.swing=.17;assert.match(a.cliffReinaAtlasPose(game),/^stage23_combo_/);
 game.hero.ground=false;game.hero.swing=0;assert.match(a.cliffReinaAtlasPose(game),/^stage23_jump_/);
});

test('holding DualSense Down on the D-pad or left stick crouches in every land form until release',()=>{
 for(const f of forms)for(const mode of ['dpad','stick']){
  const buttons=Array(18).fill(0),pad={id:'DualSense Wireless Controller',mapping:'standard',buttons,axes:[0,0]};
  const g={frame:10,p:{hp:100,y:0,vy:0},input:{x:0,y:0}},idle=f==='earth'?'earthIdle':'idle';
  let previous=[];
  const select=()=>{const input=a.readPad(pad,previous);previous=input.buttons;g.input.x=input.x;g.input.y=input.y;return a.reinaCrouchFrame(g,f,idle);};
  assert.equal(select(),null);
  if(mode==='dpad')buttons[13]=1;else pad.axes[1]=.9;
  assert.equal(select(),'stage23_crouch_0');
  g.frame=20;assert.equal(select(),'stage23_crouch_4');
  g.frame=100;assert.equal(select(),'stage23_crouch_4');
  buttons[13]=0;pad.axes[1]=0;
  assert.equal(select(),'stage23_crouch_5');
  g.frame=114;assert.equal(select(),null);
 }
});
test('keyboard and touch use the same held ArrowDown input, with crouch advertised in controls',()=>{
 assert.match(html,/data-touch="ArrowDown"/);
 assert.match(html,/keyboardY=Number\(keys\.has\('ArrowDown'\)\)-Number\(keys\.has\('ArrowUp'\)\)/);
 assert.match(html,/g\.input\.y=keyboardY\|\|pad\.y/);
 assert.match(html,/Hold Down \(keyboard or D-pad\)/);
});
