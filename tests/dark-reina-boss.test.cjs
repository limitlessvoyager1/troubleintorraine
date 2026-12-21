const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
function create(){
 const context={Math:Object.create(Math)};let seed=9;
 context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 vm.runInNewContext(scripts+'\nthis.api={Glade,W,MIND_FORMS,MIND_THRESHOLDS,heroKey,enemyHeight,enemyRadius,mindPortraitPlacement,MIND_PORTRAIT_CELS,mindPortraitDamage,MIND_MOVES,MIND_STYLE_FORM,MIND_TIERS,mindTier,mindStyle,REGULAR_MOVES};',context);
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
 const blocked=520-b.p.hp;assert.equal(blocked,10);assert.equal(g.p.hp,300);
 b.input.guard=false;assert(g.applyDamage(b.p,20,40,1,'normal hit',0,'normal',1,{}));
 assert.equal(Math.round(520-b.p.hp-blocked),20);
 g.p.move=null;g.p.stagger=0;g.p.face=1;g.input.guard=true;
 assert(b.applyDamage(g.p,20,40,-1,'guard test',0,'normal',0,{}));
 assert.equal(g.p.hp,295.2);assert(b.p.hp<520);
 g.input.guard=false;g.p.move=null;g.p.stagger=0;g.p.down=0;
 assert(g.playerMove('dodge'));const hp=g.p.hp;
 b.applyDamage(g.p,20,40,-1,'evaded',0,'normal',0,{});
 assert.equal(g.p.hp,hp,'native cartwheel evades the incoming hit');
});
test('Resolve checkpoint clamps damage, keeps ongoing effects and forms, and restores resolve',()=>{
 const {g,d,MIND_THRESHOLDS}=create();ready(g);
 g.p.hp=100;g.projectiles.push({life:99,x:g.p.x,y:100,dir:1});d.boss.projectiles.push({life:99,x:d.boss.p.x,y:100,dir:-1});
 assert(g.applyDamage(d.boss.p,1000,0,1,'phase threshold',0,'normal',0,{}));
 assert.equal(d.boss.p.hp,MIND_THRESHOLDS[0]);
 // Clear synthetic projectiles before ticking: they stand in for active
 // native shots, whose complete structure is created by the real controller.
 g.projectiles.length=0;d.boss.projectiles.length=0;g.fx('dust',g.p.x,0,{life:200});
 g.tick();assert.equal(d.phase,1);assert.equal(d.state,'fight');assert.equal(g.p.hp,144);
 assert.equal(d.boss.p.hp,435);assert.equal(d.boss.currentGem(),'normal');
 assert.equal(g.projectiles.length,0);assert.equal(d.boss.projectiles.length,0);
 assert.equal(g.effects.filter(e=>e.kind==='dust').length,1);
 assert(g.applyDamage(d.boss.p,10,0,1,'checkpoint does not block hits'));
 assert.equal(g.mindDuel,d);assert.equal(g.enemies()[0],d.boss.p);
});
test('The complete six-phase encounter is winnable without setting HP or forcing boss attacks',()=>{
 const {g,d,MIND_FORMS,W}=create();const forms=['normal','ice','fire','storm','magnetic','earth'];
 let old=-1,guardUntil=0,seen=null,seq=0,next=0;const visited=new Set(),bossMoves=new Map();
 for(let i=0;i<9000;i++){
  const b=d.boss,p=g.p,q=b.p,f=g.frame,dx=q.x-p.x,dist=Math.abs(dx),dir=Math.sign(dx)||p.face;
  g.input.x=g.input.y=0;g.input.run=g.input.guard=false;
  if(d.live){
   if(d.phase!==old){old=d.phase;guardUntil=next=0;seen=null;seq=0;d.chooseForm(forms[d.phase]);}
   visited.add(d.form);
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
 assert.equal(d.state,'won');assert.equal(g.p.hp>0,true);assert.equal(d.boss.p.hp,0);assert.equal(d.phase,5);assert(visited.has('normal'));
 assert(bossMoves.size>=1);assert(d.damageEvents.some(e=>e.from==='dark'));assert(d.damageEvents.some(e=>e.from==='reina'));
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
test('Portrait damage is independent, cumulative, persistent through resolve healing, and resets on retry',()=>{
 const {g,d,mindPortraitDamage}=create();ready(g);const b=d.boss;
 const moods=(hero,dark)=>{assert.equal(d.portraits.hero,hero);assert.equal(d.portraits.dark,dark);};
 moods('composed','confident');d.corruption=90;d.refreshPortraits();moods('composed','confident');
 assert(g.applyDamage(b.p,75,0,1,'portrait',0,'normal',0,{}));
 d.refreshPortraits();moods('composed','defiant');assert.equal(mindPortraitDamage(d,-1),0);
 assert(b.applyDamage(g.p,125,0,-1,'portrait',0,'normal',0,{}));
 d.refreshPortraits();moods('determined','defiant');
 const wear=mindPortraitDamage(d,-1);g.p.hp=g.p.max;d.refreshPortraits();assert.equal(mindPortraitDamage(d,-1),wear);moods('determined','defiant');
 d.portraitDamage.dark=.80;d.refreshPortraits();moods('determined','faltering');
 d.finish('won');moods('reclaimed','subdued');
 d.finish('lost');moods('overwhelmed','dominant');
 g.reset();assert.equal(g.mindDuel.portraitDamage.hero,0);assert.equal(g.mindDuel.portraitDamage.dark,0);
});
test('All six forms have the entire native combat catalog and adaptive counters',()=>{
 const {d,MIND_MOVES,MIND_STYLE_FORM,MIND_TIERS,mindTier,mindStyle,REGULAR_MOVES}=create();
 for(const [form,table] of Object.entries(MIND_MOVES))for(const id of Object.keys(REGULAR_MOVES))assert(table[id]>0,form+':'+id);
 assert.equal(MIND_TIERS[0].cooldown,900);assert.equal(MIND_TIERS[3].cooldown,600);
 assert.deepEqual([520,360,190,70].map(hp=>mindTier(hp,520)),[0,1,2,3]);
 for(const [style,form] of Object.entries(MIND_STYLE_FORM)){
  assert.equal(mindStyle(style==='balanced'?{}:{[style]:8}),style);
  d.style=style;d.boss.activate(form==='normal'?'fire':'normal');
  // Most selections are the counter, but alternative choices are legal.
  const picks=Array.from({length:40},()=>d.selectForm());
  assert(picks.some(q=>q.form===form));assert(picks.some(q=>q.form!==form));
  assert(picks.every(q=>q.form!==d.form));
 }
 d.switchCount=2;d.hero.activate('earth');d.boss.activate('normal');
 assert.equal(d.selectForm().form,'earth');assert.equal(d.selectForm().reason,'Mirror rivalry');
});
test('Voluntary form switches wait for cooldown and a free actor, telegraph, and can be interrupted',()=>{
 const {g,d,MIND_TIERS}=create();ready(g);const b=d.boss;
 b.p.move=null;b.p.projectiles=[];b.p.down=b.p.stagger=0;b.p.y=b.p.vy=0;
 d.age=899;assert(!d.shift());d.age=900;
 b.p.move={id:'combo'};assert(!d.shift());b.p.move=null;
 d.style='ranged';assert(d.shift());assert.equal(d.pendingShift.stage,'tell');assert.equal(d.form,'normal');
 const next=d.pendingShift.form;d.age+=35;assert(d.shift());assert.equal(d.form,'normal');
 b.p.hp-=5;assert(d.shift());assert.equal(d.pendingShift,null);assert.equal(d.form,'normal');
 d.age+=180;assert(d.shift());const destination=d.pendingShift.form;d.age+=36;assert(d.shift());
 assert.equal(d.form,destination);assert.equal(d.switchCount,1);assert(d.events.some(e=>e.type==='form-switch'));
 assert(!d.shift());
});
test('Native charge starts with a hold, aerial plan uses the native jump, and visible style samples decay',()=>{
 const {g,d}=create();ready(g);const b=d.boss;
 b.p.x=g.p.x+150;b.p.move=null;b.p.down=b.p.stagger=0;b.p.y=b.p.vy=0;b.p.face=-1;
 assert(d.startAttack('charge',-1));assert(b.chargeGesture);assert.equal(b.p.move,null);
 const start=b.chargeGesture.start;b.visualFrame=start+63;d.ai();assert(b.chargeGesture);
 b.visualFrame=start+64;d.ai();assert.equal(b.p.move?.id,'charge');
 g.p.move=null;g.input.guard=true;g.p.down=g.p.stagger=0;
 d.age=Math.ceil(d.age/6)*6;for(let n=0;n<30;n++){d.age+=6;d.observe();}
 assert.equal(d.style,'defensive');g.input.guard=false;
 for(let n=0;n<600;n++){d.age+=6;d.observe();}
 assert.equal(d.style,'balanced');
});

test('Each form can start every native land attack using the boss input adapter',()=>{
 const {g,MIND_FORMS,REGULAR_MOVES}=create();
 for(const form of MIND_FORMS)for(const id of Object.keys(REGULAR_MOVES)){
  g.reset();ready(g);const d=g.mindDuel,b=d.boss,p=b.p; b.activate(form);
  p.move=null;p.down=p.stagger=0;p.transform=null;p.face=-1;p.x=g.p.x+120;
  if(['slash','drop','spin'].includes(id)){p.y=110;p.vy=-10;}
  const ok=d.startAttack(id,-1);
  assert(ok,form+':'+id+' failed to start');
  if(['charge','power'].includes(id)){
   assert.equal(b.chargeGesture.kind,id);
   // Release occurs through the real hold path (Kurogane auto-triggers
   // from the native simulation rather than the release command).
   if(form==='magnetic'&&id==='charge'){
    for(let i=0;i<65;i++)g.tick();
   }else{b.visualFrame=b.chargeGesture.start+64;d.ai();}
  }
  assert.equal(p.move?.id,id,form+':'+id+' native move');
 }
});

test('Ice shield bash and Magnetic orb throw remain available as native follow-ups',()=>{
 const {g}=create();ready(g);let d=g.mindDuel,b=d.boss;
 b.activate('ice');b.p.transform=null;b.p.move=null;
 assert(d.startAttack('dragon',-1));
 for(let i=0;i<80;i++){g.input.guard=true;g.tick();if(b.p.shield&&!b.p.move){b.releaseHyoheki('mind-ai');break;}}
 assert(b.p.shield);
 assert(d.startAttack('hyozan',-1));assert.equal(b.p.move.id,'shieldBash');
 g.reset();ready(g);d=g.mindDuel;b=d.boss;b.activate('magnetic');b.p.transform=null;b.p.move=null;
 assert(d.startAttack('dragon',-1));
 for(let i=0;i<100;i++){g.tick();if(b.p.orbs&&!b.p.move)break;}
 assert(b.p.orbs>0);
 assert(d.startAttack('jiraiThrow',-1));assert.equal(b.p.move.id,'jiraiThrow');
});

test('An uninterrupted scripted fight observes the player, adapts and finishes without forced boss attacks',()=>{
 const {g}=create(),d=g.mindDuel,drive=require('../tools/drive-dark-reina-review.cjs')(g);
 for(let i=0;i<12000&&!['won','lost'].includes(d.state);i++){drive();g.advance();}
 assert.equal(d.state,'won');assert(d.switchCount>=2);
 const switches=d.events.filter(e=>e.type==='form-switch');
 assert(switches.length>=2);assert(switches.some(e=>['rush','ranged','mobile','heavy','defensive','Mirror rivalry'].includes(e.reason)));
 for(let i=1;i<switches.length;i++)assert(switches[i].frame-switches[i-1].frame>=600);
 assert(d.damageEvents.some(e=>e.from==='dark'));assert(d.damageEvents.some(e=>e.from==='reina'));
 assert(d.portraitDamage.hero>0);assert(d.portraitDamage.dark>0.999999);
});
