// Elemental affinities set on 23 December 2026 (see the enemy roster).
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,enemyElementMultiplier,earthAffinity,makeMarshPlant,MARSH_PLANTS,makeStatueGuardian,makeOptiEye,optiEyeIncoming,OPTI_ATTACKS,flameBirdElement,ELEMENT_RULES,MORWEN:typeof MORWEN==="undefined"?null:MORWEN};',context);
const A=context.api,m=A.enemyElementMultiplier;
const g=new A.Glade({});

test('Carnivorous and Poisonous Plants are weak to fire',()=>{
  for(const variety of Object.keys(A.MARSH_PLANTS)){
    const e=A.makeMarshPlant(g,variety,500);
    assert.equal(m(e,'fire'),1.5,variety);assert.equal(m(e,'ice'),1,variety);assert.equal(m(e,'earth'),1,variety);
  }
});

test('Statue Guardian is weak to storm and neutral to everything else',()=>{
  const e=A.makeStatueGuardian(g,500);
  for(const el of ['storm','wind','lightning'])assert.equal(m(e,el),1.5,el);
  for(const el of ['fire','ice','earth','magnetic'])assert.equal(m(e,el),1,el);
});

test('Opti-Eye is weak to magnetism only while its eye is open',()=>{
  const e=A.makeOptiEye(g,500),id=Object.keys(A.OPTI_ATTACKS).find(k=>!['shield','repair','sweep'].includes(k));
  e.optiEye.move={id,at:g.frame-6};
  const open=el=>A.optiEyeIncoming(g,e,el,0).factor;
  assert.equal(open('magnetic'),1.25*1.5);
  for(const el of ['storm','wind','lightning','fire','ice'])assert.equal(open(el),1.25,el);
  e.optiEye.move=null;
  assert.equal(A.optiEyeIncoming(g,e,'magnetic',0).factor,1);
});

test('Flame Bird absorbs fire and is still weak to ice',()=>{
  assert.equal(A.flameBirdElement('fire'),A.ELEMENT_RULES.absorb);
  assert.ok(A.flameBirdElement('ice')>1);
});

test('Axe Dwarf has no earth bonus from its armour; clockwork machines keep theirs',()=>{
  assert.equal(A.earthAffinity({kind:'dwarf',machine:false,metalArmor:true}),1);
  assert.equal(A.earthAffinity({kind:'dwarf',machine:true,metalArmor:true}),1.4);
});

test('The Troll and the Axe Dwarf take the same damage from every element as from Normal',()=>{
  for(const who of ['troll','dwarf']){
    const dmg=el=>{
      const h=new A.Glade({start:'arena',ai:'idle',gem:'normal'}),t=who==='troll'?h.t:h.d;
      t.hp=t.max=1000;h.applyDamage(t,10,0,1,'Probe',0,el);return 1000-t.hp;
    };
    const base=dmg('normal');
    for(const el of ['fire','ice','storm','magnetic'])assert.equal(dmg(el),base,who+' '+el);
  }
});
