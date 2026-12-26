// Shared status effects (dist/reina-status.js): poison, venom, bleeding and burning.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math)};
vm.runInNewContext(script.split('const $=q=>')[0]+'\nthis.api={Glade,REINA_STATUS,applyReinaStatus,tickReinaStatus,statusTier,cureSnakeVenom,reinaBurnPat,tickReinaBleed};',context);
const {Glade,REINA_STATUS:K,applyReinaStatus,tickReinaStatus,statusTier,cureSnakeVenom,reinaBurnPat,tickReinaBleed}=context.api;

const game=(gem='normal')=>{const g=new Glade({start:'arena',ai:'idle',gem,gemTime:'unlimited',heroHP:false});g.t.hp=g.t.max=1000;return g;};
const ticks=(g,n)=>{for(let i=0;i<n;i++){g.frame++;tickReinaStatus(g);}};
const hitTroll=g=>{const before=g.t.hp;g.applyDamage(g.t,20,0,1,'Probe',0,'normal');return before-g.t.hp;};

test('Poison: gradual drain, never stacks, halves Reina’s attacks and wears off',()=>{
  const g=game(),p=g.p,src={};
  const full=hitTroll(g);
  assert.ok(applyReinaStatus(g,'poison',src));
  const q=p.poison;
  assert.ok(applyReinaStatus(g,'poison',src));assert.equal(p.poison,q,'refreshes, no second copy');
  assert.equal(hitTroll(g),full/2);
  ticks(g,60);assert.equal(p.hp,p.max-1);
  ticks(g,K.poison.duration);assert.equal(p.poison,null);
  assert.equal(hitTroll(g),full);
});
test('Fire form burns poison off and can’t be poisoned; healing cures it',()=>{
  const g=game();applyReinaStatus(g,'poison','x');
  g.activate('fire');ticks(g,1);assert.equal(g.p.poison,null);
  assert.equal(applyReinaStatus(g,'poison','y'),false);
});
test('Venom: twice poison’s drain, halves attack and defence, never wears off, Fire doesn’t cure it',()=>{
  const g=game(),p=g.p;
  const full=hitTroll(g);
  assert.ok(applyReinaStatus(g,'venom','snake'));
  assert.equal(hitTroll(g),full/2);
  const before=p.hp;g.applyDamage('hero',5,0,-1,'Probe',0,'normal');assert.equal(before-p.hp,10);
  const hp=p.hp;ticks(g,60);assert.equal(hp-p.hp,2);
  g.activate('fire');ticks(g,3000);assert.ok(p.snakeVenom);assert.equal(p.hp,p.max*K.floor);
  assert.equal(cureSnakeVenom(g,'fire'),false);
  assert.ok(cureSnakeVenom(g,'herb'));assert.ok(!p.snakeVenom);
});
test('Once a status wears off, the same enemy can’t cause it again for 15 seconds; another enemy can',()=>{
  const g=game(),a={},b={};
  applyReinaStatus(g,'poison',a);ticks(g,K.poison.duration);
  assert.equal(applyReinaStatus(g,'poison',a),false);
  assert.ok(applyReinaStatus(g,'poison',b));g.p.poison=null;
  ticks(g,K.relock);assert.ok(applyReinaStatus(g,'poison',a));
});
test('Tiers: normal 10%, elite and mini-boss 35%, boss 50%',()=>{
  const g=game();
  assert.equal(statusTier(g,{}),'normal');
  for(const k of ['croc','earthGolem','oreman','golem','riptide','emreldon','snicker','snatch'])assert.equal(statusTier(g,{[k]:true}),'elite',k);
  for(const k of ['detesta','frog','altairis','jack','eliminator','chromashade'])assert.equal(statusTier(g,{[k]:true}),'boss',k);
  assert.equal(statusTier(g,{jacket:true}),'normal');
  assert.equal(statusTier(g,{owner:{croc:true}}),'elite','projectiles use their owner');
  assert.deepEqual({...K.chance},{normal:.10,elite:.35,boss:.50});
});
test('Cutting hits (slashes, bites, claws, stabs, thrusts) roll for bleeding at the attacker’s rate',()=>{
  for(const [name,cuts] of [['Claw Swipe',true],['Neck Bite',true],['Quick Stab',true],['Horn Thrust',true],['Long Stab',true],['Uppercut',false],['Tail Whack',false],['Body Slam',false]]){
    for(const [tier,src] of [['normal',{}],['elite',{croc:true}],['boss',{detesta:true}]]){
      for(const roll of [K.chance[tier]-.001,K.chance[tier]]){
        const g=game();g.statusRandom=()=>roll;
        g.applyDamage('hero',5,0,-1,name,0,'normal',0,src);
        assert.equal(!!g.p.isBleeding,cuts&&roll<K.chance[tier],`${name} ${tier} ${roll}`);
      }
    }
  }
});
test('Bleeding: Fire or Ice seals it, healing is halved, attacking doubles the loss',()=>{
  for(const form of ['fire','ice']){
    const g=game();applyReinaStatus(g,'bleed','x');assert.ok(g.p.isBleeding);
    g.activate(form);g.tick();assert.ok(!g.p.isBleeding,form);
  }
  for(const [move,loss] of [[null,1],[{id:'combo'},2]]){
    const g=game();applyReinaStatus(g,'bleed','x');
    const hp=g.p.hp;g.p.move=move;g.frame=g.p.marshBleed.next;tickReinaBleed(g);
    assert.equal(hp-g.p.hp,loss);
  }
});
test('Enemy fire hits can set Reina alight unless she’s in Fire or Ice form; burning makes her pat the flames, cancelling her move',()=>{
  const g=game();g.statusRandom=()=>0;
  g.applyDamage('hero',5,0,-1,'Fireball',0,'fire',0,{});
  assert.ok(g.p.burning);
  g.p.move={id:'combo'};assert.ok(reinaBurnPat(g));
  assert.equal(g.p.move,null);assert.ok(g.p.stagger>g.frame);assert.ok(g.p.burnPat);
  for(const form of ['fire','ice']){
    const f=game(form);f.statusRandom=()=>0;
    f.applyDamage('hero',5,0,-1,'Fireball',0,'fire',0,{});
    assert.ok(!f.p.burning,form);
  }
  const f=game('fire');f.p.move={id:'combo'};assert.equal(reinaBurnPat(f),false);
  const i=game();i.statusRandom=()=>0;i.applyDamage('hero',5,0,-1,'Fireball',0,'fire',0,{});i.activate('ice');i.tick();assert.ok(!i.p.burning,'switching to Ice puts the flames out');
});
test('Reina’s fire attacks can set enemies alight; burning ticks damage and can throw them off their move',()=>{
  const g=game('fire');g.statusRandom=()=>0;
  const e=g.t;g.applyDamage(e,20,0,1,'Fire slash',0,'fire');
  assert.ok(e.statusBurn);
  const hp=e.hp;for(let i=0;i<K.enemyBurn.interval;i++){g.frame++;tickReinaStatus(g);}
  assert.ok(e.hp<hp);assert.ok(e.stagger>g.frame);
});
