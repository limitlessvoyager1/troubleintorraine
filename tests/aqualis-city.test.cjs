const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const ctx={Math:Object.create(Math),console};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src.split("const $=q=>")[0]+'\nthis.api={Glade,AQUALIS_SECTIONS,AQUALIS_EXTENSIONS,UnderwaterPool};',ctx);const {Glade,AQUALIS_SECTIONS:CITY,AQUALIS_EXTENSIONS:EXT,UnderwaterPool}=ctx.api;
const room=(i,opts={})=>new Glade({start:'aqualis',cityArea:i,gem:'normal',gemTime:'unlimited',ai:'idle',heroHP:false,...opts});
const tick=(g,n)=>{for(let j=0;j<n;j++)g.tick();};
const until=(g,pred,n=1500)=>{for(let j=0;j<n&&!pred();j++)g.tick();assert(pred(),'movement did not reach expected state');};
const act=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
const go=(g,x,n=1200)=>{const a=g.underwaterTest;for(let j=0;j<n&&g.underwaterTest===a&&Math.abs(a.x-x)>7;j++){g.input.x=Math.sign(x-a.x);g.tick();}g.input.x=0;};
test('14 main checkpoints plus one optional trench, with independent art plates',()=>{
 assert.equal(CITY.length,15);assert.equal(CITY.filter(d=>d.optional).length,1);assert.equal(CITY[14].name,'Trench Below');
 for(let i=0;i<CITY.length;i++){assert(fs.statSync(path.join(dist,'assets/aqualis',CITY[i].file+'.webp')).size>10000);const g=room(i);assert(g.underwaterTest instanceof UnderwaterPool);assert.equal(g.underwaterTest.area,i);tick(g,3);}
 assert.match(html,/levelLink==='aqualis'/);assert.match(html,/city-checkpoint/);
});
test('Airlock drains automatically and returns from water form to actual land movement',()=>{
 const g=room(0,{gem:'fire'}),a=g.underwaterTest;assert(a.wet);g.input.x=1;tick(g,500);assert(a.airlockDone||a.area===1);if(a.area===0){assert(!a.wet);assert.equal(g.currentGem(),'fire');assert(g.p.x>500||a.part===1);}assert.equal(a.routeLog.some(e=>e.event.includes('draining')),true);
});
test('Market terrace uses real jump animation and resumes grounded travel',()=>{
 const g=room(1),a=g.underwaterTest;go(g,250);g.input.x=1;act(g,'jump');tick(g,25);assert(g.p.y>g.p.floorY+10);tick(g,60);assert(a.x>250);assert.equal(a.wet,false);
});
test('Coral sled boards, steers, boosts, hops, strikes rune; failures preserve HP and recover to craft',()=>{
 const g=room(2),a=g.underwaterTest;act(g,'unique');assert(a.craft);g.input.x=-1;g.input.y=-1;tick(g,30);assert(a.craft.targetLane===0&&a.craft.speed>4);act(g,'jump');tick(g,6);assert(a.craft.z>40);
 const hp=g.p.hp;a.fallFromSled('Test hazard');assert(a.wet&&!a.craft);assert(g.p.hp===hp-6&&g.p.hp>0);tick(g,101);assert(a.craft&&!a.wet);
 // Rune gate opens from the actual attack input in range.
 a.craft.x=a.x=835;act(g,'attack');assert(a.gateOpen);
});
test('Kelp pin releases after three attack inputs or Fire/Ice',()=>{
 let g=room(3),a=g.underwaterTest;g.input.x=1;for(let i=0;i<150&&!a.kelpHeld;i++)g.tick();assert(a.kelpHeld);g.input.x=0;for(let i=0;i<3;i++)act(g,'attack');assert(!a.kelpHeld);
 g=room(3);a=g.underwaterTest;g.input.x=1;for(let i=0;i<150&&!a.kelpHeld;i++)g.tick();assert(a.kelpHeld);g.activate('ice');tick(g,1);assert(!a.kelpHeld);
});
test('Archive tablet, valves and mirrors require player interaction and actually change state',()=>{
 let g=room(5),a=g.underwaterTest;go(g,560);act(g,'unique');assert(a.archiveRead&&a.solved);
 for(let i of [6,11]){g=room(i);a=g.underwaterTest;const level=a.water;go(g,180);act(g,'unique');tick(g,90);assert(a.water>level+70&&a.solved);act(g,'unique');tick(g,90);assert(a.water<460);}
 g=room(12,{gem:'storm'});a=g.underwaterTest;go(g,220);act(g,'unique');assert(a.mirrorSet[0]&&!a.solved);go(g,600);act(g,'unique');assert(a.solved);
});
test('Optional Trench branches from the shore and pearl returns to shore, not the main exit',()=>{
 const g=room(9),a=g.underwaterTest;go(g,700);act(g,'unique');assert.equal(a.area,14);assert(a.wet);assert.equal(a.part,0);assert.equal(a.pearl,null);g.input.x=1;until(g,()=>a.part===1);assert.equal(a.area,14);assert(!a.collected);g.input.x=0;g.input.y=1;tick(g,110);g.input.y=0;go(g,880);assert(a.collected||Math.abs(a.y-460)<95);if(!a.collected)act(g,'unique');assert(a.collected);g.input.x=1;until(g,()=>a.area===9);assert.equal(a.part,0);assert(a.branchReturn);assert(a.collected);
});
test('Pipeline and Cavern water use the real swim engine, Crown completes first visit without a boss',()=>{
 let g=room(7),a=g.underwaterTest;g.input.x=1;tick(g,60);assert(a.wet&&a.x>220);g=room(13);a=g.underwaterTest;g.input.x=1;until(g,()=>a.part===1);assert(!a.completed);until(g,()=>a.completed);assert.equal(a.area,13);assert.equal(a.part,1);
});
test('Mid-canal dock stops the sled and resumes from the same checkpoint',()=>{
 const g=room(2),a=g.underwaterTest;act(g,'unique');g.input.x=1;g.input.y=-1;
 for(let i=0;i<200&&a.x<500;i++)g.tick();
 assert(a.craft&&a.x>=465&&a.x<595);act(g,'unique');assert(!a.craft&&!a.wet&&a.x===530);g.input.x=g.input.y=0;tick(g,60);assert.equal(a.x,530);act(g,'unique');assert(a.craft&&a.craft.x===530);
});
test('Cavern Shore pool shortcut uses swimming and exits on the opposite bank',()=>{
 const g=room(9),a=g.underwaterTest;go(g,475);act(g,'unique');assert(a.wet&&a.shorePool);g.input.x=1;g.input.y=-1;for(let i=0;i<150&&a.shorePool;i++){if(a.x<570)g.input.y=0;else g.input.y=-1;g.tick();}assert(!a.shorePool&&!a.wet&&a.x>=600);
});

test('Every section has exactly two independent full-width screens with distinct backgrounds',()=>{
 const crypto=require('node:crypto'),hashes=new Set();assert.equal(CITY.length,15);assert.equal(EXT.length,15);
 for(let i=0;i<15;i++)for(let part=0;part<2;part++){
  const d=part?EXT[i]:CITY[i],file=path.join(dist,'assets/aqualis',(d.plate??d.file)+'.webp');
  const bytes=fs.readFileSync(file),sha=crypto.createHash('sha256').update(bytes).digest('hex');
  assert(bytes.length>10000);assert(!hashes.has(sha),'background repeated: '+d.file);hashes.add(sha);
  const g=room(i,{cityPart:part}),a=g.underwaterTest;assert.equal(a.area,i);assert.equal(a.part,part);assert.equal(a.d,d);assert.equal(a.x,115);
  assert(a.visitedScreens.has(i*2+part));tick(g,3);
 }
 assert.equal(hashes.size,30);assert.match(html,/args.get\('part'\)/);
});
test('Market traverses both screens at original travel speed before advancing; form and HP persist',()=>{
 const g=room(1,{gem:'ice'}),a=g.underwaterTest;g.p.hp=73;g.input.x=1;let first=0,second=0;
 while(a.part===0&&first<900){g.tick();first++;}
 assert.equal(a.area,1);assert.equal(a.part,1);assert(a.x<=130);assert.equal(g.p.hp,73);assert.equal(g.currentGem(),'ice');
 while(a.area===1&&second<900){g.tick();second++;}
 assert.equal(a.area,2);assert.equal(a.part,0);assert(first>180&&second>180);assert(Math.abs(first-second)<40);
});
test('New shell vault and audience chamber require their own puzzle, and death restores the same half',()=>{
 let g=room(5,{cityPart:1}),a=g.underwaterTest;assert(!a.solved);go(g,650);act(g,'unique');assert(a.solved&&a.archiveRead);a.onDefeat();assert.equal(a.area,5);assert.equal(a.part,1);assert(!a.solved);
 g=room(12,{cityPart:1,gem:'storm'});a=g.underwaterTest;go(g,200);act(g,'unique');assert(a.mirrorSet[0]&&!a.solved);go(g,640);act(g,'unique');assert(a.solved);
});
test('Second canal screen uses moved dock and distinct hazards, still boards and recovers',()=>{
 const g=room(2,{cityPart:1}),a=g.underwaterTest;assert.equal(a.d.dock,565);assert.notDeepEqual(a.d.hazards,CITY[2].hazards);act(g,'unique');g.input.x=-1;g.input.y=-1;
 until(g,()=>a.x>=535&&a.craft,500);act(g,'unique');assert(!a.craft);assert.equal(a.x,565);act(g,'unique');assert(a.craft);a.fallFromSled('Test second channel');tick(g,101);assert(a.craft);
});
test('Second airlock is dry, and the second shore pool is independent of the optional branch',()=>{
 let g=room(0,{cityPart:1,gem:'earth'}),a=g.underwaterTest;assert(!a.wet&&a.airlockDone);g.input.x=1;until(g,()=>a.area===1);assert.equal(g.currentGem(),'earth');
 g=room(9,{cityPart:1});a=g.underwaterTest;assert.equal(a.trenchMarker,null);go(g,610);act(g,'unique');assert(a.wet&&a.shorePool);g.input.x=1;until(g,()=>a.x>=700);g.input.y=-1;until(g,()=>!a.shorePool);assert(!a.wet&&a.x>=730);assert.equal(a.part,1);
});
test('Actual game inputs can traverse both halves of all fifteen sections, including both sled routes',()=>{
 const {operate}=require('../tools/aqualis-review-input.cjs');
 for(let i=0;i<15;i++){
  const g=room(i,{gem:i===12?'storm':'normal'}),a=g.underwaterTest;let st={},part=0,partStart=0,done=false;
  for(let t=0;t<2700;t++){
   if(a.part!==part){part=a.part;partStart=t;st={};}
   operate(g,a,i,t-partStart,st);g.tick();
   if(a.area!==i||i===13&&a.completed){done=true;break;}
  }
  assert(done,`section ${i+1}, screen ${a.part+1}, position ${Math.round(a.x)}: ${a.banner}`);
  assert(a.visitedScreens.has(i*2)&&a.visitedScreens.has(i*2+1));
 }
});

test('video fixes: shallow water is waded on foot, deep water is swum, and floating never sinks through the floor',()=>{
 // The Archive's water (432) over its floor (548) is shallower than Reina is tall.
 let g=room(5),a=g.underwaterTest;go(g,640);tick(g,20);
 assert.equal(a.wet,false,'waded, not swum');assert.equal(FLOORY(g),548,'standing on the Archive floor');
 // The Undercity's flooded room is deep enough to swim.
 g=room(6);a=g.underwaterTest;go(g,300);tick(g,40);
 if(!a.wet){a.x=g.p.x=300;g.input.x=1;tick(g,60);g.input.x=0;}
 a.enterWater(800,a.groundAt(800)-60);tick(g,120);assert(a.wet,'188 px of water is deep enough to swim');
 assert(a.y<=a.groundAt(a.x)-86+1,'idle float keeps her feet above the floor');
 function FLOORY(g){return 477-g.p.y;}
});
test('video fixes: piranhas keep a body length apart',()=>{
 const g=room(8,{ai:'normal'}),a=g.underwaterTest;assert.equal(a.enemies.length,2);
 a.enemies[1].x=a.enemies[0].x+5;a.enemies[1].y=a.enemies[0].y;
 for(let i=0;i<40;i++)a.updateEnemies();
 const [p,q]=a.enemies;assert(Math.hypot(p.x-q.x,(p.y-q.y)*1.6)>60,'fish no longer stack');
});
