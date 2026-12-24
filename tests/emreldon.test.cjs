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
  const w=width*move.cols, h=height*Math.ceil(move.frames/move.cols);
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
const {Glade,ruinsWorld:X,EMRELDON:k,SKYSCALE_AREAS:areas,emreldonArt,paintEmreldon} =
  vm.runInNewContext(scripts.join('\n')+'\n({Glade,ruinsWorld,EMRELDON,SKYSCALE_AREAS,emreldonArt,paintEmreldon})');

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

test('Hover alternates direction from 250 to 350 px, with a low wing beat and no damage',()=>{
  const {d,e,p,tick}=room();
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
    tick();assert.equal(d.state,'grounded');assert.equal(d.wingHop(),false);
    tick(129);assert.equal(e.y,e.floorY);assert.equal(d.hovering,false);
    tick();assert.equal(d.hovering,true);assert.ok(e.y>e.floorY);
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
  for(const m of Object.values(moves))for(const [x,,right] of m.bounds){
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
