const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,CHROMASHADE,ChromaArt,chromaCopy,healReina,guarding,ruinsWorld};',context);
const {Glade,CHROMASHADE:C,ChromaArt:art,chromaCopy,healReina,guarding}=context.api;
function arena(){
 const g=new Glade({start:'jungle',jungleArea:13,gem:'normal',ai:'live',chromashadeSeed:3});
 const b=g.ruins.chroma,e=b.e,p=g.p;g.frame=300;p.x=e.x-95;g.ruins.protected=0;
 return {g,b,e,p};
}
function ruinsWorldFor(g,x){return context.api.ruinsWorld(x)}
function step(b,n){while(n-->0){b.g.frame++;b.tickOnce()}}
test('Twinveil • every copy has an animation and five element layers',()=>{
 const dir=path.join(dist,'assets/chromashade'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
 for(const form of Object.keys(C.poses))for(const id of C.copyable.slice(0,9)){
  const q=chromaCopy({form,id:id==='finisher'?'combo':id,comboIndex:10});
  assert.ok(q&&Number.isFinite(q.damage)&&m.moves[q.pose].frames>=12,form+' '+id);
 }
 for(const id of Object.keys(art.moves))for(const el of art.elements)assert.ok(fs.existsSync(path.join(dir,id+'-'+el+'.png')));
 for(const id of ['combo','shot','jump','dodge','normal'])assert.equal(chromaCopy({id,form:'ice',comboIndex:0}),null);
 assert.equal(chromaCopy({id:'power',form:'fire',fusion:true}),null);
});
test('Twinveil • mood modifiers stack with form resistances and weaknesses',()=>{
 for(const [mood,pace,out,inc] of [['normal',100,1,1],['sad',Infinity,0,1.5],['happy',100,1,1],['fearful',150,.6,.5],['angry',70,1.3,.75],['psychotic',45,1.3,1]]){
  for(const el of ['',...art.elements]){
   const {b,e}=arena();b.mood=mood;b.element=el;
   assert.equal(b.stats.pace,pace);assert.equal(b.stats.out,out);
   b.hurt(40,'Test',el||'normal',0,{earthMove:true});assert.equal(e.max-e.hp,40*inc*(el?.5:1));
   if(C.weak[el]){b.mood=mood;const hp=e.hp;b.hurt(40,'Test',C.weak[el],0,{earthMove:true});assert.equal(hp-e.hp,50*inc)}
  }
 }
});
test('Twinveil • sulking, rage and interrupted double swipe',()=>{
 for(const v of [.1,.9]){
  const {b,g}=arena();g.options.heroHP=true;b.rng=()=>v;b.moodChange('sad');step(b,240);assert.equal(b.mood,v<.6?'happy':'fearful');
  b.moodChange('sad');step(b,31);b.hurt(1,'Sword');assert.equal(b.mood,v<.6?'angry':'psychotic');
  step(b,31);b.attack('swipe');b.hurt(1,'Sword');assert.equal(b.state,v<.6?'double':'stun');
  if(v>.6)assert.equal(b.action.duration,90);
  step(b,569);assert.ok(!['angry','psychotic'].includes(b.mood));
 }
});
test('Twinveil • both trees, pounce, falling, knockdown and recovery',()=>{
 for(const i of [0,1]){
  const {g,b,e,p}=arena();b.route(g.ruins.areaInfo.trees[i].hides[1]);
  for(let n=0;n<400&&b.queue.length;n++)step(b,1);
  assert.ok(e.y>0);p.x=e.x-60;b.next=g.frame;p.down=g.frame+3;step(b,1);assert.equal(b.state,'perch');
  step(b,2);assert.equal(b.state,'pounce');b.hurt(1,'Sword');assert.equal(b.state,'fall');
  step(b,24);assert.equal(e.y,0);assert.equal(b.state,'down');step(b,60);assert.equal(b.state,'rise');
 }
});
test('Twinveil • ambush deadlines, hidden stagger and unavoidable damage',()=>{
 for(const mood of ['normal','psychotic']){
  const {b,p,g}=arena();b.mood=mood;b.vanish();step(b,20);assert.ok(b.hidden);
  assert.equal(b.deadline-g.frame,mood==='normal'?360:240);
  step(b,b.deadline-g.frame);assert.equal(b.action.id,'ambush');g.input.guard=true;step(b,12);
  assert.equal(p.hp,p.max*.78);assert.ok(!b.hidden);
 }
 const {b}=arena();b.vanish();step(b,20);b.hurt(1,'Storm','storm');assert.equal(b.state,'stun');assert.equal(b.action.duration,60);assert.ok(!b.hidden);
});
test('Twinveil • single copy, visibility, forced cast, 80% damage and 12 second expiry',()=>{
 const {g,b,p}=arena(),q=chromaCopy({id:'power',form:'normal'});
 for(const state of ['stun','down','ripple','fall','hit']){b.state=state;assert.equal(b.copy(q),false)}
 b.state='idle';b.hidden=true;assert.equal(b.copy(q),false);b.hidden=false;
 assert.ok(b.copy(q));assert.equal(b.copy(q),false);b.rng=()=>.99;assert.equal(b.useSlot(),false);
 g.frame+=1200;assert.ok(b.useSlot());let damage;g.applyDamage=(_,n)=>damage=n;b.strike(b.action);assert.equal(damage,q.damage*.8);
 b.slot={element:'ice',form:'ice',at:g.frame};assert.ok(b.useSlot());assert.equal(b.expires,g.frame+720);
 g.frame+=720;b.tick();assert.equal(b.element,'');assert.equal(b.slot,null);
});
test('Twinveil • magnetic drag, disarm, lockout and Magnetic cure',()=>{
 const {g,b,p}=arena();b.element='magnetic';b.rng=()=>.1;
 g.applyDamage=()=>p.hp--;b.attack('swipe');b.strike(b.action);assert.equal(p.chromaDisarm,g.frame+180);
 g.input.guard=true;assert.equal(guarding(g),false);assert.equal(g.playerMove('power'),false);
 assert.equal(b.immunity,g.frame+480);g.activate('magnetic');assert.ok(!p.chromaDisarm);g.frame+=500;
 b.strike(b.action);assert.ok(!p.chromaDisarm);
});
test('Twinveil • healing mimic uses effective healing and respects sight, cooldown and cap',()=>{
 const {g,b,e,p}=arena();p.hp=40;e.hp=100;b.hidden=true;healReina(p,5);assert.equal(e.hp,100);
 b.hidden=false;
 for(let i=0;i<4;i++){healReina(p,5);healReina(p,1);g.frame+=1200}
 assert.equal(e.hp,100+e.max*.15);assert.equal(b.heals,3);
});
test('Twinveil • phase two, victory gate and defeat animation',()=>{
 const {b,e,g}=arena();g.ruins.advance(g);assert.ok(!g.ruins.done);
 b.hurt(e.max*.6,'Test');assert.equal(b.phase,2);b.hurt(e.max,'Test');assert.equal(b.state,'defeat');
 step(b,84);assert.ok(g.ruins.done);
});
test('Twinveil • Earth combo index and Magnetic remote sword steps',()=>{
 const {g,b,p}=arena();g.activate('earth');g.comboLink={form:'earth',index:4,until:g.frame+20};
 assert.ok(g.playerMove('combo'));b.watch();assert.equal(b.slot.id,'finisher');
 b.slot=null;p.move=null;g.activate('magnetic');assert.ok(g.playerMove('combo'));
 b.watch();assert.equal(b.slot,null);p.move.remote.step=1;b.watch();assert.equal(b.slot,null);
 p.move.remote.step=2;b.watch();assert.equal(b.slot.id,'finisher');assert.equal(b.slot.damage,14.3);
});
test('Twinveil • portrait atlas, replacement sheets and draw anchors agree',()=>{
 const dir=path.join(dist,'assets/chromashade');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
 const atlas=fs.readFileSync(path.join(dir,manifest.atlas));
 assert.equal(atlas.toString('ascii',8,16),'WEBPVP8X');
 assert.equal(atlas.readUIntLE(24,3)+1,1600);
 assert.equal(atlas.readUIntLE(27,3)+1,11*320);
 const rows=new Set();
 let layer=0;
 const c=new Proxy({}, {get:(_,prop)=>{
  if(prop==='drawImage')return (img,x,y,w,h,...dest)=>{
   assert.ok(x>=0&&x+w<=1600&&y>=layer&&y+h<=layer+320);
   assert.ok(dest.every(Number.isFinite));rows.add(y);
  };
  if(prop==='createRadialGradient')return ()=>({addColorStop(){}});
  return ()=>{};
 }});
 const stub=new vm.Script('this.Path2D=class{};');
 stub.runInNewContext(context);
 art.load({width:1600});
 for(const [id,m] of Object.entries(art.moves)){
  const sheet=fs.readFileSync(path.join(dir,m.file));
  assert.equal(sheet.readUInt32BE(16),manifest.cell[0]*6);
  assert.equal(sheet.readUInt32BE(20),manifest.cell[1]*Math.ceil(m.frames/6));
  assert.equal(manifest.moves[id].offsets.length,m.frames);
  for(const [index,name] of ['normal','happy','sad','fearful','angry','psychotic','fire','ice','storm','magnetic','earth'].entries()){
   layer=index*320;rows.clear();
   for(const i of [0,Math.floor(m.frames/2),m.frames-1]){
    const {tip,mouth}=art.draw(c,id,i,index<6?name:'normal',index>=6?name:'');
    assert.ok([...tip,...mouth].every(Number.isFinite));
   }
   assert.ok(rows.has(layer)&&rows.has(layer+30)&&rows.has(layer+4),id+' '+name);
  }
 }
});

test('Twinveil • both bushes are reachable apart from the trunks and six branch covers',()=>{
 const {b}=arena();
 assert.equal(new Set(b.spots.map(s=>[s.x,s.y].join())).size,10);
 for(const tree of b.r.areaInfo.trees){
  b.route(tree.bush);
  assert.equal(b.queue.at(-1),tree.bush);
  assert.ok(b.r.sheltered(tree.bush.x,0));
 }
});
test('Twinveil • a stored copy survives knockdown and waits until a melee swing can reach',()=>{
 const {b,e,p,g}=arena(),q=chromaCopy({form:'normal',id:'slash'});
 b.rng=()=>0;assert.ok(b.copy(q));
 p.x=e.x-q.range-2;assert.equal(b.useSlot(),false);
 p.down=g.frame+2;p.x=e.x-70;assert.equal(b.useSlot(),false);
 g.frame+=2;assert.ok(b.useSlot());assert.equal(b.action.copy.name,q.name);
});
test('Twinveil • charge strength, final hit warnings and both unique casts',()=>{
 for(const power of [0,.5,1])assert.equal(chromaCopy({form:'fire',id:'charge',power}).damage,22+12*power);
 const def={name:'Final hit',windows:[{damage:6,first:5},{damage:25,first:14}]};
 const q=chromaCopy({form:'normal',id:'combo',comboIndex:4,def});
 assert.equal(q.damage,25);assert.equal(q.tell,14);
 for(const [key,name] of [['hail','Hailfall'],['call','Heaven’s Call']]){
  const {b}=arena();b.r[key]={cast:true};b.watch();
  assert.equal(b.slot.name,name);assert.equal(b.slot.id,'unique');
 }
});
test('Twinveil • an active element locks the mimic slot, and freeze stops travel',()=>{
 const {b,p,g}=arena();
 b.element='ice';assert.equal(b.copy(chromaCopy({form:'normal',id:'power'})),false);
 b.freeze=g.frame+45;assert.equal(b.r.travel(g,p,p.x+12),p.x);
 g.frame+=45;b.slow=g.frame+45;
 assert.ok(Math.abs(b.r.travel(g,p,p.x+10)-p.x-6)<.01);
});
test('Twinveil • ground pounces and shielded hiding cannot bypass counterplay',()=>{
 const {b,g}=arena();b.attack('pounce');assert.equal(b.action,null);
 b.shield=g.frame+100;b.hidden=true;b.hurt(12,'Arrow','normal');
 assert.equal(b.hidden,false);assert.equal(b.state,'stun');
});
test('Twinveil • Reina can never stand inside his body, and neither is pushed off screen',()=>{
 const {g,b,e,p}=arena(),C=context.api.CHROMASHADE;
 for(const gap of [0,40,95,-60]){
  p.x=e.x+gap;p.y=0;p.move=null;b.state='idle';b.action=null;b.separate();
  assert.ok(Math.abs(p.x-e.x)>=C.body-.01,'gap '+gap);
 }
 // Cornered against the right edge, he gives way instead of pushing her out.
 e.x=ruinsWorldFor(g,1120-C.edge);p.x=e.x+30;b.separate();
 assert.ok(p.x<=ruinsWorldFor(g,1120-C.heroEdge)+.01);assert.ok(Math.abs(p.x-e.x)>=C.body-.01);
 p.x=ruinsWorldFor(g,1300);b.separate();assert.ok(p.x<=ruinsWorldFor(g,1120-C.heroEdge)+.01);
 // A dodge may pass through him.
 p.x=e.x+20;p.move={id:'dodge'};b.separate();assert.equal(p.x,e.x+20);
});
test('Twinveil • his approach stops outside her and Claw Swipe still reaches',()=>{
 const {g,b,e,p}=arena(),C=context.api.CHROMASHADE;
 assert.ok(C.attacks.swipe.range>C.body+10);
 p.x=e.x-400;b.next=g.frame+999;b.turn=g.frame+999;for(let n=0;n<200;n++){p.x=e.x-Math.max(C.body+2,Math.abs(p.x-e.x)-3);step(b,1)}
 assert.ok(Math.abs(p.x-e.x)>=C.body);
 b.next=g.frame;b.turn=g.frame+999;b.state='idle';b.action=null;p.x=e.x-(C.body+20);b.decide();assert.equal(b.state,'swipe');
});
test('Twinveil • a combo on the ground can send him scrambling up a tree, never while angry',()=>{
 const {g,b,e}=arena();b.rng=()=>0;b.mood='normal';
 for(let i=0;i<3;i++){g.frame+=10;b.action=null;b.state='idle';b.hurt(1,'Sword')}
 assert.ok(b.queue.length>0,'route up the tree');assert.ok(b.escapeAt>g.frame);
 const a=arena();a.b.mood='angry';a.b.rng=()=>0;
 for(let i=0;i<3;i++){a.g.frame+=10;a.b.action=null;a.b.state='idle';a.b.hurt(1,'Sword')}
 assert.equal(a.b.queue.length,0);
});
test('Reina\'s own element: half damage from an enemy in battle, none from the environment',()=>{
 const g=new Glade({start:'jungle',jungleArea:13,gem:'fire',ai:'live',chromashadeSeed:3});
 const b=g.ruins.chroma,p=g.p;g.frame=300;g.ruins.protected=0;p.hp=p.max=100;
 assert.ok(g.applyDamage('hero',10,0,1,'Fire Claw',0,'fire',0,b.e));assert.equal(p.hp,95);
 assert.equal(g.ruins.flash.text,'RESIST');
 g.frame+=60;p.stagger=0;p.hp=100;
 g.applyDamage('hero',10,0,1,'Flame jet',0,'fire',0,undefined);assert.equal(p.hp,100);
 assert.equal(g.ruins.flash.text,'IMMUNE');
 // Another element is unaffected.
 g.frame+=60;p.stagger=0;p.hp=100;g.applyDamage('hero',10,0,1,'Ice Claw',0,'ice',0,b.e);assert.equal(p.hp,90);
});
test('A copied element hitting a matching form does half damage but none of its side effects',()=>{
 const g=new Glade({start:'jungle',jungleArea:13,gem:'fire',ai:'live',chromashadeSeed:3});
 const b=g.ruins.chroma,e=b.e,p=g.p;g.frame=300;g.ruins.protected=0;p.hp=p.max=100;
 b.element='fire';b.expires=g.frame+600;p.x=e.x-(context.api.CHROMASHADE.body+10);p.y=0;e.face=-1;
 b.strike({id:'swipe',...context.api.CHROMASHADE.attacks.swipe,name:'Claw Swipe'});
 assert.equal(p.hp,96);assert.ok(!(b.burn>g.frame));
});
