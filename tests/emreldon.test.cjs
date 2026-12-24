const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname,'../dist/assets/emreldon');
const art = require(path.join(dir,'manifest.json'));
const [width,height] = art.cell;
const {moves,baseline} = art;
const flight = Array.from({length:12},(_,i)=>i);

function checkPng(file,move) {
  const image = fs.readFileSync(path.join(dir,file));
  assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a',file);
  assert.equal(image[25],6,'Expected RGBA in '+file);
  const [cw,ch]=move.cell??art.cell;
  const w=cw*move.cols, h=ch*Math.ceil(move.frames/move.cols);
  assert.ok(Math.max(w,h)<=4096);
  assert.equal(image.readUInt32BE(16),w,file);
  assert.equal(image.readUInt32BE(20),h,file);
}

test('Emreldon movement and reactions use one right-facing grid and size',()=>{
  assert.equal(art.creature,'emreldon');
  assert.equal(art.facing,'right');
  assert.equal(art.centerX,width/2);
  assert.equal(art.drawHeight,166*1.5);
  assert.ok(Math.abs(art.idleHeight/art.drawHeight-1.3)<.02);
  assert.equal(art.motionCheck,true);
  const keys=['hoverForward','hoverBack','wingHop','hit','stagger','groundedHit','defeat'];
  assert.equal(new Set(keys.map(k=>moves[k].file)).size,keys.length);
  for(const key of keys){
    const move=moves[key];
    assert.equal(move.cols,6);
    assert.equal(move.frames,12);
    assert.equal(move.bounds.length,move.frames);
    assert.equal(move.centerX??art.centerX,art.centerX);
    assert.equal(move.baseline??baseline,baseline);
    assert.deepEqual(move.cell??art.cell,art.cell);
    assert.equal(move.loop,['hoverForward','hoverBack','stagger'].includes(key));
    checkPng(move.file,move);
    move.bounds.forEach(([l,t,r,b],i)=>{
      assert.ok(4<=l&&l<r&&r<=width-4&&4<=t&&t<b&&b<=height-4,key);
      if(move.airborne.includes(i))assert.ok(b<baseline-4,key);
      else assert.equal(b,baseline,key+' '+i);
    });
  }
});

test('Both hover directions keep the feet 20–40 game pixels above the floor',()=>{
  assert.notDeepEqual(moves.hoverForward.bounds,moves.hoverBack.bounds);
  for(const move of [moves.hoverForward,moves.hoverBack]){
    assert.deepEqual(move.airborne,flight);
    const heights=move.bounds.map(box=>(baseline-box[3])*art.drawHeight/art.idleHeight);
    assert.ok(Math.min(...heights)>=20&&Math.max(...heights)<=40);
    assert.ok(Math.max(...heights)-Math.min(...heights)>10);
    heights.forEach((h,i)=>assert.ok(Math.abs(h-heights[(i+1)%heights.length])<6));
  }
});

test('Wing Hop takes off once, clears the ground and lands on the original baseline',()=>{
  const lift=moves.wingHop.bounds.map(b=>baseline-b[3]);
  assert.deepEqual(moves.wingHop.airborne,flight.slice(2,10));
  const apex=lift.indexOf(Math.max(...lift));
  assert.ok(apex===5||apex===6);
  for(let i=2;i<=10;i++)assert.ok(i<=apex?lift[i]>lift[i-1]:lift[i]<lift[i-1]);
});

test('Air flinch, Earth grounding, planted stagger and kneeling defeat have distinct contact phases',()=>{
  assert.deepEqual(moves.hit.airborne,flight);
  assert.deepEqual(moves.groundedHit.airborne,[0,1,2]);
  assert.deepEqual(moves.stagger.airborne,[]);
  assert.deepEqual(moves.defeat.airborne,[]);
  assert.ok(moves.defeat.bounds.at(-1)[1]>moves.defeat.bounds[0][1]+80);
  assert.equal(moves.defeat.fx,'defeat-fx.png');
  checkPng(moves.defeat.fx,moves.defeat);
});

// Exercise the real Steppe room and Reina's normal input and damage paths.
const vm = require('node:vm');
const dist = path.resolve(dir,'../..');
const html = fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),
  match=>fs.readFileSync(path.join(dist,match[1]),'utf8'));
scripts.push(html.split('<script>')[1].split('const $=q=>')[0]);
const {math,Glade,ruinsWorld:X,EMRELDON:k,SKYSCALE_AREAS:areas,emreldonArt,paintEmreldon} =
  vm.runInNewContext(scripts.join('\n')+'\n({math:Math,Glade,ruinsWorld,EMRELDON,SKYSCALE_AREAS,emreldonArt,paintEmreldon})');

function room(index=3,gem='normal'){
  const g=new Glade({start:'skyscale',skyscaleArea:index,arrivalGrace:true,gem,gemTime:'unlimited'});
  const r=g.ruins;
  r.gustAt=Infinity;
  return {g,r,p:g.p,d:r.emreldon,e:r.emreldon?.e,tick(n=1){while(n-->0)g.tick();}};
}

test('One Emreldon per designated checkpoint, with all earlier enemy positions intact',()=>{
  assert.deepEqual(Array.from(areas.flatMap((a,i)=>a.spawns.filter(s=>s.active&&s.kind==='emreldon').map(()=>i))),[0,2,3,5]);
  for(const [index,xs] of [[0,[880]],[2,[729]],[3,[741]],[5,[252,605,858,745]]]){
    const {r,p,g,tick}=room(index);
    assert.deepEqual(Array.from(r.areaInfo.spawns.filter(m=>m.kind!=='emreldon'&&m.kind!=='drakeling'&&m.kind!=='fumarole-salamander'),m=>m.x),xs);
    const point=r.areaInfo.spawns.find(m=>m.kind==='emreldon');
    if(index===3){
      assert.ok(point.x<741);
      assert.equal(r.emreldon.e.floorY,94);
    }else{
      assert.equal(r.emreldon,null);
      p.x=X(point.x-390);p.y=p.floorY=r.ground(point.x-390);
      const seen=new Set();
      for(let i=0;i<400&&!r.emreldon;i++){
        for(const enemy of g.enemies()){seen.add(enemy.kind);enemy.hp=0;}
        tick();
      }
      assert.deepEqual([...seen],index===5?['steppe-runner','stone-drake']:index===2?['gilded-wyvern']:['steppe-runner']);
      assert.equal(r.emreldon.state,'arrive');
      assert.equal(r.emreldon.e.x,X(point.x));
      tick(k.arrival);
      assert.equal(r.emreldon.state,'hover');
    }
    const d=r.emreldon;
    assert.equal(g.enemies().length,1);
    assert.equal(g.enemies()[0],d.e);
    assert.ok(r.activeFight);
    d.hurt(10000,'normal');
    tick(59);assert.equal(d.done,false);assert.ok(r.activeFight);
    tick();assert.equal(g.enemies().length,0);assert.equal(r.activeFight,false);
    tick(15);assert.equal(r.emreldon,d);
    g.reset();assert.notEqual(g.ruins.emreldon,d);
  }
});

test('During spawn protection, hover alternates from 250 to 350 px without attacking',()=>{
  const {r,d,e,p,tick}=room();
  r.protected=211;
  const gaps=[],poses=new Set(),lifts=[];
  tick(30);
  for(let i=0;i<180;i++){
    const x=e.x;
    tick();
    assert.ok(Math.abs(e.x-x)<=205/60+1e-6);
    gaps.push(e.x-p.x);poses.add(d.pose()[0]);lifts.push(e.y-e.floorY);
  }
  assert.equal(Math.min(...gaps),250);
  assert.equal(Math.max(...gaps),350);
  assert.equal(Math.min(...lifts),20);
  assert.equal(Math.max(...lifts),40);
  assert.deepEqual([...poses].sort(),['hoverBack','hoverForward']);
  assert.equal(p.hp,p.max);
});

test('Standing sword attacks from both sides reach a hovering duelist in every form',()=>{
  for(const gem of ['normal','fire','ice','storm','magnetic','earth'])for(const side of [-1,1]){
    const {g,e,d,p,tick}=room(3,gem);
    p.x=X(550);p.face=side;e.x=p.x+side*60;e.face=-side;e.floorY=0;e.y=30;
    d.separate();
    assert.equal(Math.abs(e.x-p.x),148);
    assert.equal(e.meleeBody,50);
    g.command('attack');tick(38);
    assert.ok(e.hp<e.max,gem+' '+side);
    if(gem==='storm')assert.equal(e.max-e.hp,4);
    if(gem==='earth')assert.equal(e.max-e.hp,20.25);
  }
});

test('Storm resists once, Earth forces 50 frames of stagger and 180 frames on foot',()=>{
  for(const form of ['normal','fire','ice','magnetic','wind','lightning','storm','earth']){
    const {g,d,e,tick}=room();
    const storm=['storm','wind','lightning'].includes(form);
    tick(20);
    assert.ok(g.applyDamage(e,20,0,1,'Test',0,form));
    assert.equal(e.max-e.hp,storm?10:form==='earth'?30:20);
    assert.equal(d.resistUntil>g.frame,storm);
    if(form!=='earth'){
      assert.equal(d.pose()[0],'hit');tick(k.flinch);assert.equal(d.state,'hover');
      continue;
    }
    const x=e.x;
    assert.equal(d.pose()[0],'groundedHit');assert.equal(e.y,e.floorY);
    tick(20);assert.equal(d.pose()[0],'stagger');
    d.hurt(4,'earth');tick(29);assert.equal(d.state,'groundedHit');assert.equal(e.x,x);
    // After the stagger it fights on foot (it can attack) until it may hover again.
    tick();assert.equal(d.state,'hover');assert.ok(d.onFoot);assert.equal(d.wingHop(),false);
    assert.equal(d.lift(),0);
    d.next=Infinity;tick(129);assert.equal(e.y,e.floorY);assert.ok(d.onFoot);
    tick(12);assert.ok(!d.onFoot);assert.ok(e.y>e.floorY);
  }
});

test('Cornered Wing Hop clears Reina and lands 200 px beyond her in 40 frames, without damage',()=>{
  for(const side of [1,-1]){
    const {g,r,d,e,p,tick}=room();
    r.protected=0;
    p.x=X(side===1?400:720);e.x=p.x-side*260;e.y=30;e.floorY=0;
    d.next=g.frame+1;
    tick();assert.equal(d.state,'wingHop');
    const x=p.x;
    tick(20);assert.ok(e.y>p.y+166);assert.equal(d.pose()[0],'wingHop');
    tick(19);assert.equal(d.state,'wingHop');
    tick();assert.equal(d.state,'hover');
    assert.equal(e.x,x+side*200);assert.equal(e.face,-side);
    assert.equal(e.y,e.floorY);assert.equal(p.x,x);assert.equal(p.hp,p.max);
  }
});

test('Spawn protection suppresses hops and Reina gets 30 safe frames after rising',()=>{
  const {g,r,p,e,d,tick}=room();
  assert.ok(d.protected);assert.equal(d.wingHop(),false);
  r.protected=0;p.x=X(465);e.x=p.x+162;
  p.down=g.frame+60;tick(59);
  assert.equal(e.x-p.x,300);assert.equal(d.wingHop(),false);
  tick(30);assert.equal(d.backingOff,true);assert.equal(e.x-p.x,300);
  tick();assert.equal(d.backingOff,false);assert.equal(d.wingHop(),true);
});

test('Rib support follows the current solid ledges, even when a cracked rib falls away',()=>{
  const {g,r,p,d,e,tick}=room();
  p.x=X(168);p.y=p.floorY=94;e.x=X(320);
  tick();assert.equal(e.floorY,94);
  const rib=r.areaInfo.shelves[1];
  assert.equal(d.floor(X(420)),160);
  r.bones.set(rib,g.frame-45);
  assert.equal(d.floor(X(420)),0);
});

test('The tail and wing tips fit inside both edges of the moving camera',()=>{
  const {e,d,r,p,tick}=room();
  const scale=art.drawHeight/art.idleHeight;
  for(const m of Object.values(moves).filter(move=>!move.hero))for(const [x,,right] of m.bounds){
    assert.ok(Math.max(art.centerX-x,right-art.centerX)*scale<=k.margin);
  }
  for(const side of [-1,1]){
    p.x=X(800);p.face=side;
    e.x=p.x+side*900;
    tick();
    assert.ok(e.x>=r.scroll+k.margin&&e.x<=r.scroll+1120-k.margin);
    assert.equal(d.state,'hover');
  }
});

test('The renderer uses the original Step 1 cells, mirrors at one scale and pairs the defeat leaves',()=>{
  const {d,e,tick}=room();
  const calls=[],scales=[];
  const ctx=new Proxy({drawImage(...args){calls.push(args);},scale(...args){scales.push(args);}},
    {get:(o,k)=>o[k]??(()=>{})});
  emreldonArt.manifest=art;
  try{
    for(const move of Object.values(moves)){
      emreldonArt.images[move.file]=move.file;
      if(move.fx)emreldonArt.images[move.fx]=move.fx;
    }
    for(const side of [-1,1]){
      e.face=side;
      paintEmreldon(ctx,e,0);
      assert.deepEqual(scales.at(-1),[side*249/324,249/324]);
      assert.equal(calls.at(-1)[0],moves.hoverForward.file);
      assert.deepEqual(calls.at(-1).slice(3),[width,height,-art.centerX,-baseline,width,height]);
    }
    d.hurt(10000,'fire');tick(40);paintEmreldon(ctx,e,0);
    assert.equal(calls.at(-1)[0],moves.defeat.fx);
  }finally{delete emreldonArt.manifest;emreldonArt.images={};}
});

function duel(gap=160,side=1,gem='normal'){
  const a=room(3,gem),{p,e,r}=a;
  r.protected=0;
  p.x=X(side===1?650:470);p.y=p.floorY=0;p.face=-side;
  e.x=p.x-side*gap;e.face=side;e.y=30;e.floorY=0;
  return a;
}

test('Seven attack sheets preserve the original grid, poses, phase metadata and mirrored effects',()=>{
  const names=['wingLeft','wingRight','wingBoth','gather','dash','skid','clawRush'];
  for(const name of names){
    const m=moves[name];
    assert.equal(m.frames,12);assert.equal(m.cols,6);assert.equal(m.bounds.length,12);
    checkPng(m.file,m);
    if(['gather','dash','skid'].includes(name))checkPng(m.fx,m);
    if(name==='skid')assert.ok(m.bounds.every(b=>b[3]===baseline));
    else assert.deepEqual(m.airborne,flight);
  }
  assert.equal(moves.dash.loop,true);
  assert.deepEqual(moves.clawRush.hits,[3,8]);
  emreldonArt.manifest=art;
  try{
    const {d,tick}=duel();
    d.attack('wingCombo',3);
    for(const [name,n] of [['wingLeft',16],['wingRight',14],['wingBoth',20]]){
      tick(n);
      assert.deepEqual(Array.from(d.pose()),[name,moves[name].hit]);
    }
  }finally{delete emreldonArt.manifest;}
});

test('Wing Combo reads live contact at frames 16/30/44, 16/30 or 16/30/50 in both directions',()=>{
  for(const side of [1,-1])for(const [string,last] of [[1,44],[2,30],[3,50]]){
    const {p,d,tick}=duel(170,side),x=p.x,hits=[];
    assert.ok(d.attack('wingCombo',string));
    for(let i=1;i<=last+35;i++){
      const hp=p.hp;tick();
      if(p.hp!==hp)hits.push([i,hp-p.hp]);
    }
    const expected=[[16,6],[30,6]];
    if(string!==2)expected.push([last,10]);
    assert.deepEqual(hits,expected);
    assert.equal(p.x,x+(string===2?0:side*120));
    assert.equal(d.state,'wingCombo');
    tick();assert.equal(d.state,'hover');
  }
  const {p,d,tick}=duel();
  d.attack('wingCombo',1);
  const x=p.x;
  tick(15);p.x=x+11;tick();assert.equal(p.hp,100);
  p.x=x;tick(14);assert.equal(p.hp,94);
  p.x=x+15;tick(14);assert.equal(p.hp,94);
});

test('All three wing hits can be guarded and a parry at any contact ends the string for 30 frames',()=>{
  for(const timing of [0,16,30,44]){
    const {g,p,d,e,tick}=duel();
    d.attack('wingCombo',1);
    if(!timing){
      g.input.guard=true;tick(52);assert.equal(p.hp,89);
      assert.equal(p.x,X(710));assert.ok(p.guardEnergy<100);
      continue;
    }
    tick(timing-3);g.input.guard=true;tick(3);
    const hp=timing===16?100:timing===30?94:88;
    assert.equal(p.hp,hp);
    assert.equal(d.state,'punished');
    assert.equal(d.pose()[0],'stagger');
    assert.equal(e.parriedUntil,g.frame+30);
    assert.equal(p.guardState.counter.until,e.parriedUntil);
    tick(29);assert.equal(d.state,'punished');
    tick();assert.equal(d.state,'hover');assert.equal(p.hp,hp);
  }
});

test('A standing strike can interrupt either tell, including the final anticipation frame',()=>{
  for(const [name,tell] of [['wingCombo',16],['galeDash',14]]){
    for(const gem of ['normal','earth']){
      const {d,g,e,p,tick}=duel();
      d.attack(name,1);tick(tell-1);
      g.applyDamage(e,10,0,1,'Sword',0,gem);
      assert.equal(d.state,gem==='earth'?'groundedHit':'punished');
      assert.equal(d.pose()[0],gem==='earth'?'groundedHit':'stagger');
      tick(29);assert.equal(p.hp,100);
    }
    const {d,g,p,tick}=duel();
    d.attack(name,1);g.command('attack');tick(12);
    assert.equal(d.state,'punished');assert.equal(p.hp,p.max);
  }
});

test('Gale Dash travels 420 px over 28 ticks, pushes 80 and follows with two guardable swipes',()=>{
  for(const side of [-1,1])for(const block of [true,false]){
    const {p,g,d,e,tick}=duel(390,side);
    const x=e.x,start=p.x;
    g.input.guard=block;
    d.attack('galeDash');
    tick(13);assert.equal(e.x,x);assert.equal(d.pose()[0],'gather');
    tick();assert.equal(d.pose()[0],'dash');
    for(let i=1;i<=28;i++){
      tick();assert.equal(e.x,x+side*15*i);
    }
    assert.equal(p.x,start+side*(block?40:80));assert.equal(p.hp,block?96:92);
    assert.equal(d.state,'clawRush');
    for(let i=0;i<5;i++){
      const at=e.x;tick();assert.ok(Math.abs(e.x-at)<=30);
    }
    assert.equal(p.hp,block?93.5:87);
    tick(8);assert.equal(p.hp,block?91:82);
    tick(7);assert.equal(d.state,'hover');
  }
});

test('A cartwheel passes through Gale Dash, which skids for exactly 30 frames on a miss',()=>{
  const {g,d,p,tick}=duel(390);
  d.attack('galeDash');tick(23);
  g.input.x=-1;g.command('dodge');g.input.x=0;
  tick(19);
  assert.equal(d.state,'skid');assert.equal(d.pose()[0],'skid');
  assert.ok(p.x<d.e.x);assert.equal(p.hp,100);
  tick(29);assert.equal(d.state,'skid');
  tick();assert.equal(d.state,'hover');assert.equal(p.hp,100);
});

test('Claw Rush checks 160 px on arrival and checks reach again on each swipe',()=>{
  for(const [gap,hp,follow] of [[180,360,true],[179,360,false],[160,107,true]]){
    const {p,e,d,tick}=duel(gap);e.hp=hp;
    d.attack('galeDash');tick(42);
    assert.equal(p.hp,92);
    assert.equal(d.state==='clawRush',follow);
    if(!follow)continue;
    const x=p.x;
    p.x=x-45;tick(5);assert.equal(p.hp,92);
    p.x=x;tick(8);
    assert.equal(p.hp,gap===180?87:92);
  }
});

test('Low health forces a third wing strike. The AI respects wake-up, protection and the repeat limit',()=>{
  const {p,d,e,tick,r,g}=duel();
  e.hp=e.max*.29;
  r.protected=10;assert.equal(d.attack('galeDash'),false);
  r.protected=0;p.down=15;assert.equal(d.attack('wingCombo'),false);
  tick(44);assert.equal(d.attack('galeDash'),false);
  tick();assert.equal(g.frame,45);
  assert.ok(d.attack('wingCombo',2));assert.equal(d.contacts.length,3);
  tick(d.duration);
  assert.ok(d.attack('wingCombo',3));assert.equal(d.contacts.length,3);
  tick(d.duration);
  assert.equal(d.attack('wingCombo',1),false);
  assert.ok(d.attack('galeDash'));
});

test('Autonomous decisions step into wing range, dash at distance, and abandon the tell on knockdown',()=>{
  const random=math.random;
  try{
    const {p,e,d,tick,g}=duel(280);
    math.random=()=>.46;
    d.next=1;tick();
    assert.equal(d.state,'hover');assert.ok(d.closeUntil>g.frame);
    for(let i=0;i<40&&d.state==='hover';i++)tick();
    assert.equal(d.state,'wingCombo');assert.ok(p.x-e.x<=170);
    p.down=g.frame+45;
    tick();assert.equal(d.state,'hover');
    tick(73);assert.equal(p.hp,p.max);assert.equal(d.backingOff,true);
    const other=duel(390);
    math.random=()=>.09;other.d.next=1;other.tick();
    assert.equal(other.d.state,'galeDash');
    other.tick(42);assert.equal(other.d.state,'clawRush');
  }finally{math.random=random;}
});

function pressure(a,count=3){
  for(let n=0;n<count;n++)
    assert.ok(a.g.applyDamage(a.e,5,0,-a.e.face,'Blade',0,'normal'));
}

test('Counter art uses five distinct 12-drawing poses with the same pivot and a synchronized spark',()=>{
  const keys=['counterCross','counterHold','counterCatch','counterRiposte','counterDrop'];
  assert.equal(new Set(keys.map(key=>moves[key].file)).size,5);
  for(const key of keys){
    const m=moves[key];
    assert.equal(m.frames,12);assert.equal(m.cols,6);
    assert.equal(m.loop,key==='counterHold');
    assert.deepEqual(m.airborne,flight);
    assert.equal(m.bounds.length,12);
    checkPng(m.file,m);
  }
  checkPng(moves.counterCatch.fx,moves.counterCatch);
  assert.deepEqual(moves.counterRiposte.active,[5,7]);
  assert.equal(moves.counterRiposte.hit,6);
});

test('Only three landed hits within two seconds trigger the stance. The cooldown starts at entry',()=>{
  const a=duel(),{g,d,tick}=a;
  d.next=Infinity;
  pressure(a,2);tick(14);d.next=Infinity;tick(107);pressure(a,1);
  assert.equal(d.state,'hit');
  d.hurt(0,'normal');
  d.hurt(3,'storm',{galeTurn:true});
  pressure(a,1);assert.equal(d.state,'hit');
  pressure(a,1);assert.equal(d.state,'counterStance');
  const entry=g.frame;
  assert.equal(d.counterReady,entry+360);
  // Advance the wall clock without rolling attacks unrelated to this test.
  tick(120);tick(40);d.next=Infinity;tick(180);
  pressure(a,3);tick(19);
  assert.equal(g.frame,entry+359);assert.notEqual(d.state,'counterStance');
  tick();assert.equal(d.state,'counterStance');
  assert.equal(d.counterReady,entry+720);
});

test('The hold locks facing and position, then leaves 30 fully vulnerable ticks before Wing Hop',()=>{
  const a=duel(),{g,p,e,d,tick}=a;
  pressure(a);
  const x=e.x;
  assert.equal(d.pose()[0],'counterCross');
  tick(12);assert.equal(d.pose()[0],'counterHold');
  tick(77);assert.equal(e.x,x);assert.equal(e.face,1);assert.equal(d.counterActive,true);
  tick();assert.equal(d.pose()[0],'counterDrop');
  for(let i=0;i<30;i++){
    assert.equal(d.state,'counterDrop');
    if(i===0||i===29)assert.ok(g.applyDamage(e,7,0,-1,'Blade',0,'normal'));
    tick();
  }
  assert.equal(e.hp,e.max-29);assert.equal(p.hp,p.max);assert.equal(d.state,'wingHop');
});

test('A real four-press sword string triggers one catch and one unguardable 12% riposte',()=>{
  for(const side of [-1,1]){
    const {g,d,p,e,tick}=duel(154,side);
    const phases=new Set();
    for(let i=0;i<102;i++){
      if([0,21,42,63].includes(i))g.command('attack');
      if(d.state==='counterCatch')g.input.guard=true;
      tick();phases.add(d.pose()[0]);
      if(i===49)assert.equal(e.hp,e.max-34);
    }
    for(const phase of ['counterCross','counterHold','counterCatch','counterRiposte'])
      assert.ok(phases.has(phase),phase);
    assert.equal(e.hp,e.max-34);assert.equal(p.hp,88);
    assert.equal(d.state,'hover');assert.equal(p.guardState.counter??null,null);
  }
});

test('A parry window cannot guard the slash. The counter checks actual reach, direction and knockdown',()=>{
  for(const action of ['guard','behind','away','down']){
    const a=duel(),{g,p,d,e,tick}=a;pressure(a);tick(20);
    const hp=e.hp,x=p.x;
    assert.equal(g.applyDamage(e,30,0,-1,'Blade',0,'normal'),false);
    assert.equal(e.hp,hp);assert.equal(d.pose()[0],'counterCatch');
    tick(8);assert.equal(d.pose()[0],'counterRiposte');
    if(action==='behind')p.x=e.x-160;
    if(action==='away')p.x=e.x+220;
    if(action==='guard')g.input.guard=true;
    if(action==='down')p.down=g.frame+45;
    tick(6);
    if(action==='guard'){
      assert.equal(d.pose()[1],moves.counterRiposte.hit);
      assert.equal(p.hp,88);
      tick(8);assert.equal(p.x,x+120);
    }else assert.equal(p.hp,100);
  }
});

test('A rear strike bypasses the crossed wings and a real Earth blow breaks them for 60 frames',()=>{
  const rear=duel();pressure(rear);rear.tick(15);
  rear.p.x=rear.e.x-160;rear.tick();
  assert.equal(rear.e.face,1);
  assert.ok(rear.g.applyDamage(rear.e,10,0,1,'Blade',0,'normal'));
  assert.equal(rear.d.state,'hit');assert.equal(rear.e.hp,rear.e.max-25);
  for(const action of ['attack','shot']){
    const a=duel(action==='attack'?154:330,1,'earth'),{d,p,e,g,tick}=a;
    pressure(a);tick(15);const hp=e.hp;
    g.command(action);
    for(let i=0;i<40&&d.state==='counterStance';i++)tick();
    assert.equal(d.state,'groundedHit');
    assert.equal(hp-e.hp,1.5*(action==='attack'?13.5:6.5));
    const x=e.x;
    tick(59);assert.equal(d.state,'groundedHit');assert.equal(e.x,x);
    assert.equal(d.pose()[0],'stagger');
    tick();assert.equal(d.state,'hover');assert.ok(d.onFoot);assert.equal(e.y,e.floorY);
    assert.equal(p.hp,p.max);
  }
});

test('Real launcher shots bounce away from either wing without damage, status or a riposte',()=>{
  for(const gem of ['normal','fire','ice','storm','magnetic'])for(const side of [1,-1]){
    const a=duel(330,side,gem),{p,g,e,d,tick}=a;
    pressure(a);tick(17);
    const hp=e.hp;
    g.command('shot');
    let bounced=false;
    for(let i=0;i<61;i++){
      tick();
      const q=g.projectiles.find(q=>q.emreldonBounce);
      if(q){
        bounced=true;assert.equal(q.damage,0);
        assert.equal(q.dir,side);assert.ok(q.vx*side>0);
      }
      assert.equal(d.state,'counterStance');
    }
    assert.ok(bounced,gem+' '+side);
    assert.equal(g.projectiles.length,0);
    assert.equal(e.hp,hp);assert.equal(p.hp,p.max);
    assert.ok(!(e.frozenUntil>g.frame));assert.ok(!e.tenraiShock);
    assert.equal(d.recent.length,0);
  }
});

test('Arrival protection and knockdown take priority over three rapid contacts',()=>{
  for(const down of [true,false]){
    const a=duel(),{d,p,tick,r}=a;
    if(down)p.down=45;else r.protected=75;
    pressure(a);tick(74);
    assert.equal(d.counterReady,0);assert.equal(d.counterActive,false);
    tick();assert.equal(d.counterActive,true);
  }
});

test('Standing sword strikes in all five non-Earth forms are caught from either facing',()=>{
  for(const gem of ['normal','fire','ice','storm','magnetic'])for(const side of [1,-1]){
    const a=duel(154,side,gem),{p,g,e,d,tick}=a;
    pressure(a);tick(17);
    const hp=e.hp;
    g.command('attack');
    let catches=0,prior=d.state;
    for(let t=0;t<54;t++){
      tick();
      if(prior!==d.state&&d.state==='counterCatch')catches++;
      prior=d.state;
    }
    assert.equal(catches,1,gem+' '+side);
    assert.equal(p.hp,88);assert.equal(e.hp,hp);
  }
});

const liftForms=['normal','fire','ice','storm','magnetic'];
test('Shoulder Grab keeps all six pairs on the same scale and places the landing at 80 px',()=>{
  checkPng(moves.grabLunge.file,moves.grabLunge);
  assert.deepEqual(moves.grabLunge.tell,[0,4]);
  assert.deepEqual(moves.grabLunge.active,[5,8]);
  assert.deepEqual(moves.grabLunge.recover,[9,11]);
  const offset=x=>Math.round((x-art.centerX)*art.drawHeight/art.idleHeight);
  for(const m of [moves.grabHold,moves.grabRelease]){
    assert.equal(m.paired,true);
    assert.equal(m.frames,12);
    assert.equal(offset(m.reinaX),100);
    for(const gem of [...liftForms,'earth'])checkPng(m.file.replace('{form}',gem),m);
  }
  assert.equal(offset(moves.grabRelease.releaseX),80);
  assert.equal(moves.grabRelease.impact,k.grab.impact);
  assert.equal(moves.grabRelease.landing,k.grab.land);
});

test('Shoulder Grab telegraphs for 20 ticks and lunges 220 px in 16, even through an Earth hit',()=>{
  const {e,d,tick}=duel(350);
  const x=e.x;
  assert.ok(d.attack('shoulderGrab'));
  tick(10);d.hurt(5,'earth');tick(10);
  assert.equal(d.state,'shoulderGrab');
  assert.equal(e.x,x);
  tick(8);assert.equal(e.x,x+110);
  tick(8);assert.equal(e.x,x+220);
  assert.equal(d.state,'grabMiss');
  tick(12);assert.equal(d.state,'hover');
});

test('Two consecutive blocks at close range prompt an unblockable grab',()=>{
  const {p,d,g,tick}=duel();
  d.attack('wingCombo',2);
  g.input.guard=true;
  tick(66);
  assert.equal(d.guarded,2);
  assert.equal(p.hp,94);
  tick();assert.equal(d.state,'shoulderGrab');
  assert.equal(d.guarded,0);
  tick(25);assert.equal(d.state,'grabHold');
  tick(55);assert.equal(p.hp,78);
});

test('Jump and cartwheel both escape an active lunge from either side',()=>{
  for(const side of [-1,1])for(const move of ['jump','dodge']){
    const {p,d,g,tick}=duel(260,side);
    d.attack('shoulderGrab');
    tick(21);
    if(move==='dodge')g.input.x=-side;
    g.command(move);g.input.x=0;
    tick(15);assert.equal(d.state,'grabMiss');
    tick(12);assert.equal(d.state,'hover');
    assert.equal(p.hp,p.max);
  }
});

test('All liftable forms stay paired from both sides through the rise, one impact and a bounce',()=>{
  for(const gem of liftForms)for(const side of [-1,1]){
    const {p,e,d,g,tick}=duel(260,side,gem);
    const x=p.x;
    assert.ok(d.attack('shoulderGrab'));
    g.input.guard=true;
    tick(32);
    assert.equal(d.state,'grabHold');
    assert.equal(d.grip.form,gem);
    assert.equal((x-e.x)*side,100);
    g.input.guard=false;
    g.command('dodge');g.command('jump');g.activate('earth');
    tick(20);
    assert.equal(g.currentGem(),gem);
    assert.equal(p.x,x);assert.equal(p.y,130);assert.equal(e.y,130);
    tick(20);assert.equal(d.state,'grabRelease');
    assert.equal(p.y,260);assert.equal(e.y,260);
    assert.ok(d.liftCamera>0);
    tick(14);assert.equal(p.hp,100);
    tick();assert.equal(p.hp,84);assert.equal(p.y,0);assert.ok(p.down>g.frame);
    tick(6);assert.equal(p.y,38);
    tick(9);assert.equal(p.y,0);assert.equal(e.y,0);
    assert.equal((x-e.x)*side,80);
    tick(39);assert.equal(d.state,'grabRecovery');
    assert.equal((x-e.x)*side,80);assert.equal(p.hp,84);
    tick();assert.equal(d.state,'hover');
    assert.equal((x-e.x)*side,80);
    tick();assert.ok((x-e.x)*side<=84);
  }
});

test('Earth never leaves the ground and receives a 60-tick punish window after release',()=>{
  for(const side of [-1,1]){
    const {d,p,e,tick}=duel(260,side,'earth');
    d.attack('shoulderGrab');
    tick(32);
    for(let i=0;i<48;i++){
      assert.equal(d.state,i<30?'grabHold':'grabRelease');
      assert.equal(p.y,0);assert.equal(e.y,0);assert.equal(d.liftCamera,0);
      tick();
    }
    assert.equal(d.state,'punished');assert.equal(p.hp,p.max);
    const x=e.x;
    tick();assert.ok(Math.abs(x-e.x)<=4);
    tick(58);assert.equal(d.state,'punished');
    assert.equal(Math.abs(p.x-e.x),k.body);
    tick();assert.equal(d.state,'hover');
  }
});

test('A lethal hit already in flight cannot cut a captured throw short',()=>{
  const {p,d,tick}=duel(260);
  d.attack('shoulderGrab');tick(32);
  d.hurt(10000,'normal');
  assert.equal(d.state,'grabHold');
  tick(55);assert.equal(p.hp,84);
  tick(19);assert.equal(d.state,'defeat');
});

test('A gem expiring mid-grab keeps the captured pose until release',()=>{
  const {g,d,p,tick}=duel(260,1,'earth');
  g.gem.limit=40;
  d.attack('shoulderGrab');
  tick(45);
  assert.equal(g.currentGem(),'normal');
  assert.equal(d.grip.form,'earth');
  assert.equal(p.y,0);
  tick(35);
  assert.equal(d.state,'punished');
  assert.equal(p.hp,p.max);
});

test('Vortex has four 12-cel phases, synchronized wind and a grounded lean for every form',()=>{
  for(const key of ['vortexSpread','vortexPull','vortexBlast','vortexDrop']){
    const m=moves[key];
    assert.equal(m.frames,12);
    assert.deepEqual(m.airborne,flight);
    checkPng(m.file,m);
    if(key!=='vortexDrop')checkPng(m.fx,m);
    if(key==='vortexPull'||key==='vortexBlast'){
      assert.equal(m.loop,true);
      assert.deepEqual(m.fxPivot,[24,art.baseline]);
    }
  }
  const m=moves.windLean;
  assert.equal(m.frames,12);assert.equal(m.baseline,432);
  assert.equal(m.loop,true);
  for(const form of [...liftForms,'earth'])checkPng(m.file.replace('{form}',form),m);
});

test('Wind Vortex survives Earth hits and pulls for 60 ticks before a 40-tick opening',()=>{
  for(const side of [-1,1])for(const gem of ['earth','normal']){
    const {d,p,g,e,tick}=duel(380,side,gem);
    const x=p.x,rate=gem==='earth'?1.5:3;
    assert.ok(d.attack('windVortex','pull'));
    tick(23);assert.equal(p.x,x);assert.equal(d.pose()[0],'vortexSpread');
    d.hurt(4,'earth');assert.equal(e.hp,k.hp-6);
    for(let i=1;i<=60;i++){
      tick();
      assert.equal(d.pose()[0],'vortexPull');
      assert.equal(p.x,x-side*rate*i);
      assert.equal(d.pulledAt,g.frame);
      assert.equal(p.hp,p.max);
    }
    tick();assert.equal(d.state,'vortexDrop');
    tick(39);assert.equal(d.state,'vortexDrop');
    tick();assert.equal(d.state,'hover');
    assert.equal(d.next,g.frame+30);
  }
});

test('Blast hits once and pushes 300 px, halved by each of Earth and an active guard',()=>{
  for(const side of [-1,1])for(const gem of ['earth','normal'])for(const block of [true,false]){
    const {d,p,g,tick}=duel(160,side,gem);
    g.input.guard=block;
    const x=p.x;
    assert.ok(d.attack('windVortex','blast'));
    tick(23);assert.equal(p.hp,100);assert.equal(p.x,x);
    tick();assert.equal(d.state,'vortexBlast');
    assert.equal(p.hp,block?98:96);
    d.hurt(1,'earth');
    tick(60);
    assert.equal(d.state,'vortexDrop');
    assert.equal(p.hp,block?98:96);
    assert.equal(p.x,x+side*300*(block?.5:1)*(gem==='earth'?.5:1));
  }
});

test('The 500 px front boundary is inclusive. Passing behind, evasion and downed states prevent dragging',()=>{
  for(const gap of [500,501]){
    const {d,p,e,tick}=duel(gap,-1);
    p.x=X(250);e.x=p.x+gap;
    const x=p.x;
    d.attack('windVortex','pull');tick(24);
    assert.equal(p.x,x+(gap===500?3:0));
  }
  for(const escape of ['back','dodge','walk','down']){
    const {g,p,e,d,tick}=duel(320);
    d.attack('windVortex','pull');tick(28);
    if(escape==='back')p.x=e.x-180;
    if(escape==='down')p.down=g.frame+24;
    if(escape==='dodge'||escape==='walk')g.input.x=1;
    if(escape==='dodge')g.command('dodge');
    const x=p.x;tick(9);
    if(escape==='walk')assert.ok(p.x>x&&p.x-x<9);
    else if(escape==='dodge')assert.ok(p.x>x+20);
    else assert.equal(p.x,x);
    if(escape==='down')assert.equal(d.state,'hover');
  }
});

test('Pull hands off at 170 px and favors a grab against a blocking Reina',()=>{
  const random=math.random;
  try{
    math.random=()=>.8;
    for(const block of [false,true]){
      const {d,p,e,g,tick}=duel(230);
      g.input.guard=block;
      d.attack('windVortex','pull');tick(42);
      assert.equal(d.state,'vortexPull');
      tick();assert.equal(p.x-e.x,170);
      assert.equal(d.state,block?'shoulderGrab':'wingCombo');
    }
  }finally{math.random=random}
});

test('Vortex decisions read vents, steam jets, burning grass and actual drops behind Reina',()=>{
  const random=math.random;
  try{
    math.random=()=>.3;
    for(const hazard of ['vent','jet','fire','pit','ledge','opposite','far','none']){
      const {d,r,p}=duel();
      const x=650;
      Object.defineProperty(r,'areaInfo',{value:{...r.areaInfo}});
      if(hazard==='vent')r.areaInfo.vents=[x+190];
      if(hazard==='jet')r.jets.push({x:x+205});
      if(hazard==='fire')r.fire.push({x:x+170,state:'burning'});
      if(hazard==='pit')r.areaInfo.gaps=[[x+130,x+220]];
      if(hazard==='ledge')p.floorY=p.y=160;
      if(hazard==='opposite')r.areaInfo.vents=[x-120];
      if(hazard==='far')r.areaInfo.vents=[x+301];
      const aim=!['opposite','far','none'].includes(hazard);
      assert.equal(d.hazardBehind(),aim,hazard);
      d.choose(160);
      assert.equal(d.state,aim?'vortexSpread':'wingCombo');
      if(aim)assert.equal(d.vortexMode,'blast');
    }
    const {d}=duel();
    math.random=()=>.65;d.choose(430);
    assert.equal(d.state,'vortexSpread');assert.equal(d.vortexMode,'pull');
  }finally{math.random=random}
});

test('Wind scales the actual hover stride in both directions and extends only a downwind dash',()=>{
  for(const wind of [-1,1]){
    for(const approaching of [false,true]){
      const {r,e,tick,d}=duel(approaching?360:210,1,'earth');
      d.next=Infinity;
      r.windDir=wind;r.gustAt=0;
      const x=e.x,dir=approaching?1:-1;
      tick();
      assert.ok(Math.abs(e.x-x-dir*205/60*(1+.3*dir*wind))<1e-6);
    }
    const {d,e,r,p,tick}=duel(351,1,'earth');
    r.windDir=wind;r.gustAt=0;
    p.x=X(600);e.x=X(249);
    d.attack('galeDash');tick(14);
    const x=e.x;
    assert.equal(d.dashTravel,wind===1?630:420);
    tick(14);
    assert.equal(e.x-x,d.dashTravel/2);
    tick(14);
    assert.equal(e.x,Math.min(d.right,x+d.dashTravel));
  }
});

test('Gale Turn redirects only this gust for Emreldon and never stacks its damage',()=>{
  const {d,e,r,g,tick}=duel(260,1,'storm');
  r.gustAt=0;r.windDir=1;d.next=Infinity;
  assert.equal(d.wind,1);
  assert.ok(r.galeTurn(g));
  for(let i=0;i<75&&d.wind===1;i++)tick();
  assert.equal(d.wind,-1);
  assert.equal(r.wind(g),1);
  tick(5);assert.ok(Math.abs(e.hp-e.max*.94)<1e-9);
  r.gustAt=g.frame+1;tick();assert.equal(d.wind,1);
});

test('A timed parry deflects the whole blast without ending the vortex early',()=>{
  const {g,p,d,tick}=duel();
  const x=p.x;
  d.attack('windVortex','blast');
  tick(20);g.input.guard=true;tick(4);
  assert.equal(d.state,'vortexBlast');assert.equal(d.brace,0);
  g.input.guard=false;tick(59);
  assert.equal(p.x,x);assert.equal(p.hp,p.max);
  tick();assert.equal(d.state,'vortexDrop');
});

test('Both vortex modes count as one attack for repeat limits and honor arrival protection',()=>{
  const {d,r,tick}=duel(370);
  r.protected=5;assert.equal(d.attack('windVortex','pull'),false);
  r.protected=0;
  assert.ok(d.attack('windVortex','pull'));tick(124);
  assert.ok(d.attack('windVortex','blast'));tick(124);
  assert.equal(d.attack('windVortex','pull'),false);
  assert.ok(d.attack('galeDash'));
});

test('Bone Hollow checkpoint to knockout meets both median fight-time targets at normal game speed',()=>{
  const {benchmark}=require('./emreldon-fight.cjs');
  for(const [form,min,max] of [['normal',18,22],['earth',12,14]]){
    const result=benchmark(form,8);
    assert.equal(result.wins,result.count);
    assert.ok(result.median>=min&&result.median<=max,JSON.stringify(result));
  }
});

// Every landed hit shows (flash and jolt); a flinch pushes it back and tilts it.
// Earth grounds it once; after the stagger it fights on foot instead of freezing,
// and it can't be pinned in hit stun forever.
test('Hits always show, earth grounding never freezes it, and flinch stun has a limit',()=>{
  {const {d,e,g,tick}=duel(160,1);d.next=Infinity;const x=e.x;
   assert.ok(d.hurt(10,'normal'));assert.equal(d.hitAt,g.frame);assert.equal(d.state,'hit');
   tick(k.recoil.frames);assert.ok(Math.abs(Math.abs(e.x-x)-k.recoil.distance)<1,'moved '+(e.x-x)+' state '+d.state);}
  {const {d,e,g,tick}=duel(160,1,'earth');d.next=Infinity;
   d.hurt(4,'earth');assert.equal(d.state,'groundedHit');tick(k.grounding);
   assert.equal(d.state,'hover');assert.ok(d.onFoot);
   d.hurt(4,'earth');assert.equal(d.state,'hit','a second earth hit while grounded only flinches');
   tick(k.flinch);d.next=0;tick(2);assert.notEqual(d.state,'grounded');}
  {const {d,e,g,tick}=duel(160,1);d.next=Infinity;d.counterReady=g.frame+1e6;
   for(let i=0;i<k.burst.flinches;i++){d.hurt(4,'normal');tick(10);}
   assert.ok(d.state.startsWith('vortex'),d.state);}
});
