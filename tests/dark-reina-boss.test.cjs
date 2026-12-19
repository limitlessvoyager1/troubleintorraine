const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
function create(){
 const context={Math:Object.create(Math)};let seed=9;
 context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 vm.runInNewContext(scripts+'\nthis.api={Glade,W,MIND_FORMS,MIND_THRESHOLDS,heroKey,enemyHeight,enemyRadius,mindPortraitPlacement,MIND_PORTRAIT_CELS};',context);
 const g=new context.api.Glade({start:'mind-duel',gemTime:'unlimited'});return {g,d:g.mindDuel,...context.api};
}
function ready(g){for(let i=0;i<80;i++)g.tick();}
test('Mind duel uses the real second Reina controller and no other enemies',()=>{
 const {g,d,Glade,W,enemyHeight,enemyRadius}=create(),b=d.boss;
 assert(b instanceof Glade);assert.notEqual(g.p,b.p);assert.equal(g.enemies()[0],b.p);assert.equal(b.enemies()[0],g.p);
 assert.equal(g.enemies().length,1);assert.equal(g.p.hp,300);assert.equal(b.p.hp,520);assert.equal(enemyHeight(b.p),166);assert.equal(enemyRadius(b.p),27);
 assert.equal(g.p.darkReina,false);assert.equal(b.p.darkReina,true);
 assert.equal(g.room,1);assert.equal(b.room,1);
 assert.equal(g.limitEncounterExit(g.p.x,30),W+45);assert.equal(b.limitEncounterExit(b.p.x,W*4),W*2-45);
 assert(!g.playerMove('combo'));assert(!g.applyDamage(b.p,90,0,1,'intro test'));assert.equal(b.p.hp,520);
 ready(g);assert(d.live);assert.equal(g.frame,b.frame);assert(d.events.some(e=>e.type==='ready'));
});
test('Damage routes only to the other controller; native guard, contact and dodge remain meaningful',()=>{
 const {g,d}=create(),b=d.boss;ready(g);
 g.p.x=1500;b.p.x=1900;g.p.face=1;b.p.face=-1;g.playerMove('combo');
 assert.equal(g.near(g.p,b.p,g.p.move.def.windows[0]),false,'no long-distance melee contact');
 g.p.move=null;b.p.move=null;
 b.input.guard=true;b.p.face=-1;assert(g.applyDamage(b.p,20,40,1,'guard test',0,'normal',0,{}));
 const blocked=520-b.p.hp;assert(blocked>0&&blocked<10);assert.equal(g.p.hp,300);
 b.input.guard=false;assert(g.applyDamage(b.p,20,40,1,'normal hit',0,'normal',1,{}));
 assert.equal(Math.round(520-b.p.hp-blocked),20);
 g.p.move=null;g.p.stagger=0;g.p.face=1;g.input.guard=true;
 assert(b.applyDamage(g.p,20,40,-1,'guard test',0,'normal',0,{}));
 assert(g.p.hp>295);assert(b.p.hp<520);
 g.input.guard=false;g.p.move=null;g.p.stagger=0;g.p.down=0;
 assert(g.playerMove('dodge'));const hp=g.p.hp;
 b.applyDamage(g.p,20,40,-1,'evaded',0,'normal',0,{});
 assert.equal(g.p.hp,hp,'native cartwheel evades the incoming hit');
});
test('Phase break clamps damage, resets lingering attacks, preserves a single pool, and restores resolve',()=>{
 const {g,d,MIND_THRESHOLDS}=create();ready(g);
 g.p.hp=100;g.projectiles.push({life:99,x:g.p.x,y:100,dir:1});d.boss.projectiles.push({life:99,x:d.boss.p.x,y:100,dir:-1});
 assert(g.applyDamage(d.boss.p,1000,0,1,'phase threshold',0,'normal',0,{}));
 assert.equal(d.boss.p.hp,MIND_THRESHOLDS[0]);
 // Clear synthetic projectiles before ticking: they stand in for active
 // native shots, whose complete structure is created by the real controller.
 g.projectiles.length=0;d.boss.projectiles.length=0;g.fx('dust',g.p.x,0,{life:200});
 g.tick();assert.equal(d.phase,1);assert.equal(d.state,'shift');assert.equal(g.p.hp,144);
 assert.equal(d.boss.p.hp,435);assert.equal(d.boss.currentGem(),'fire');
 assert.equal(g.projectiles.length,0);assert.equal(d.boss.projectiles.length,0);
 assert.equal(g.effects.filter(e=>e.kind==='dust').length,0);
 assert(!g.applyDamage(d.boss.p,100,0,1,'cannot hit during transformation'));
 assert.equal(g.mindDuel,d);assert.equal(g.enemies()[0],d.boss.p);
});
test('The complete six-phase encounter is winnable without setting HP or forcing boss attacks',()=>{
 const {g,d,MIND_FORMS,W}=create();const forms=['normal','ice','fire','storm','magnetic','earth'];
 let old=-1,guardUntil=0,seen=null,seq=0,next=0;const visited=new Set(),bossMoves=new Map();
 for(let i=0;i<9000;i++){
  const b=d.boss,p=g.p,q=b.p,f=g.frame,dx=q.x-p.x,dist=Math.abs(dx),dir=Math.sign(dx)||p.face;
  g.input.x=g.input.y=0;g.input.run=g.input.guard=false;
  if(d.live){
   if(d.phase!==old){old=d.phase;guardUntil=next=0;seen=null;seq=0;d.chooseForm(forms[d.phase]);visited.add(d.form);}
   if(b.p.move){if(!bossMoves.has(d.form))bossMoves.set(d.form,new Set());bossMoves.get(d.form).add(b.p.move.id);}
   if(p.move){if(p.move.id==='combo'&&f%7===0)g.command('attack');}
   else if(p.down<=f&&p.stagger<=f&&p.frozenUntil<=f&&p.hp>0){
    if(q.move!==seen&&q.move&&dist<220&&q.move.dir===-dir){seen=q.move;guardUntil=f+19;}
    if(f<guardUntil&&dist<255){g.input.guard=true;p.face=dir;}
    else if(dist>170){g.input.x=dir;g.input.run=dist>300;if(f>next&&dist>275&&q.move){g.playerMove('shot');next=f+35;}}
    else{p.face=dir;if(f>=next){const pool=g.currentGem()==='magnetic'?['combo','hyper','shot']:['combo','combo','hyper','charge','dragon'];g.playerMove(pool[seq++%pool.length]);next=f+16;}}
   }
  }
  g.tick();assert.equal(g.frame,b.frame);
  for(const actor of [p,q])assert(Number.isFinite(actor.x)&&actor.x>=W+45-1&&actor.x<=W*2-45+1);
  if(d.state==='won'||d.state==='lost')break;
 }
 assert.equal(d.state,'won');assert.equal(g.p.hp>0,true);assert.equal(d.boss.p.hp,0);assert.deepEqual([...visited],Array.from(MIND_FORMS));
 assert(bossMoves.size===6);assert(d.damageEvents.some(e=>e.from==='dark'));assert(d.damageEvents.some(e=>e.from==='reina'));
 const corruption=d.corruption;for(let i=0;i<120;i++)g.tick();assert(d.corruption<corruption);
 g.reset();assert.equal(g.mindDuel.phase,0);assert.equal(g.p.hp,300);assert.equal(g.mindDuel.boss.p.hp,520);
});
test('Resolve loss ends the duel, rejects further contact and reaches full corruption',()=>{
 const {g,d}=create();ready(g);g.options.heroHP=false;g.p.hp=1;
 d.boss.applyDamage(g.p,100,0,-1,'reflection hit',0,'normal',0,{});g.tick();
 assert.equal(d.state,'lost');assert(!g.playerMove('combo'));
 for(let i=0;i<250;i++)g.tick();assert.equal(d.corruption,100);
 g.reset('arena');assert.equal(g.mindDuel,null);assert.equal(g.mindOpponent,null);assert(!g.p.mindActor);
});
test('Developer selector and direct URL expose the fight separately from animation review',()=>{
 assert(html.includes('value="mind-duel"'));assert(html.includes("levelLink==='mind-duel'"));assert(html.includes('if(g.mindDuel)return paintMindDuel'));assert(html.includes("levelLink==='dark-reina'"));
});

test('Mental portraits are fixed source cels, independent of combat poses, facing, position, form, time and crack motion',()=>{
 const {g,d,mindPortraitPlacement,MIND_PORTRAIT_CELS}=create();
 const normal={};for(const [key] of Object.values(MIND_PORTRAIT_CELS))normal[key]={scale:166/216,image:{key}};
 const before=d.portraits;
 assert.equal(before.hero,'composed');assert.equal(before.dark,'confident');
 const left=mindPortraitPlacement(d,-1,normal),right=mindPortraitPlacement(d,1,normal);
 g.p.move={id:'combo',form:'ice'};g.p.x+=90;g.p.y=230;g.p.face=-1;
 d.boss.p.move={id:'dragon',form:'fire'};d.boss.p.x-=90;d.boss.p.y=130;d.boss.p.face=1;
 d.age=731;g.frame=400;d.boss.frame=400;d.corruption=9;
 d.refreshPortraits();
 assert.equal(d.portraits,before);
 assert.deepEqual(mindPortraitPlacement(d,-1,normal),left);
 assert.deepEqual(mindPortraitPlacement(d,1,normal),right);
 assert.equal(left.mirror,false);assert.equal(right.mirror,true);
 // All referenced stills are actual, registered cels in the normal atlas.
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/normal/manifest.json'),'utf8'));
 for(const [key] of Object.values(MIND_PORTRAIT_CELS)){
  const [,move,frame]=key.match(/^stage(?:1|23)_(.+)_(\d+)$/);
  assert(Number(frame)<manifest.moves[move].frames,key);
 }
});
test('Mental portrait states change independently, recover with hysteresis and settle at the outcome',()=>{
 const {g,d}=create();
 const moods=(hero,dark)=>{assert.equal(d.portraits.hero,hero);assert.equal(d.portraits.dark,dark);};
 d.boss.p.hp=460;d.refreshPortraits();moods('composed','defiant');
 d.corruption=17;d.refreshPortraits();moods('determined','defiant');
 d.corruption=12;d.refreshPortraits();moods('determined','defiant');
 d.corruption=46;d.refreshPortraits();moods('strained','defiant');
 d.corruption=41;d.refreshPortraits();moods('strained','defiant');
 d.corruption=36;d.refreshPortraits();moods('determined','defiant');
 g.p.hp=50;d.refreshPortraits();moods('overwhelmed','defiant');
 g.p.hp=300;d.corruption=5;d.phase=3;d.refreshPortraits();moods('determined','unsettled');
 d.phase=5;d.boss.p.hp=90;d.refreshPortraits();moods('determined','faltering');
 d.finish('won');moods('reclaimed','subdued');
 d.corruption=100;d.refreshPortraits();moods('reclaimed','subdued');
 d.finish('lost');moods('overwhelmed','dominant');
 g.reset();assert.equal(g.mindDuel.portraits.hero,'composed');assert.equal(g.mindDuel.portraits.dark,'confident');
});
