const {test}=require('node:test');const assert=require('node:assert/strict');
const {UNDERWATER:u,UnderwaterPool}=require('../dist/reina-underwater.js');
function pool(wet=true){const game={input:{x:0,y:0},p:{hp:100},gem:{begun:0,limit:1800,type:'fire'},options:{heroHP:false},reset(place){this.resetPlace=place}};const p=new UnderwaterPool(game);p.enemies=[];p.x=350;p.y=300;if(wet)p.enter();return p;}
const advance=(p,n)=>{for(let i=0;i<n;i++)p.tick();};
function awaitPose(p,name,phase,max=160){for(let i=0;i<max;i++){if(p.pose.name===name&&(phase===undefined||p.pose.phase===phase))return i;p.tick();}assert.fail('Never reached '+name+' '+(phase||'')+' from '+p.pose.name);}
function releasedStroke(p){p.action('jump',true);advance(p,2);p.action('jump',false);awaitPose(p,'stroke');assert.equal(p.pose.age,0);}
function releasedSurge(p){p.action('jump',true);advance(p,u.surgeCharge);p.action('jump',false);awaitPose(p,'surge','release');assert.equal(p.pose.age,0);}
test('deep water enters on head submersion; paused gem resumes at surface',()=>{let p=pool(false);p.y=100;advance(p,40);assert(p.wet);const begun=p.g.gem.begun;advance(p,20);assert.equal(p.g.gem.begun,begun+20);p.y=p.zone.surface+u.bodyHalf-1;p.g.input.y=-1;p.tick();assert(!p.wet);const b=p.g.gem.begun;advance(p,10);assert.equal(p.g.gem.begun,b);});
test('eight direction locomotion is normalized and coasts to stop',()=>{let p=pool();p.g.input={x:1,y:1};advance(p,20);assert(Math.abs(p.vx-p.vy)<.00001);assert(p.x>350&&p.y>300);p.g.input={x:0,y:0};advance(p,45);assert(Math.hypot(p.vx,p.vy)<.05);});
test('jump release strokes; hold then release surges and locks attacks',()=>{let p=pool();releasedStroke(p);assert.equal(p.stroke,u.strokeFrames-1);assert(p.vx>0);advance(p,u.strokeFrames);releasedSurge(p);assert.equal(p.glide,u.surgeGlide-1);assert(!p.begin('combo'));});
test('sword commitment locks dodge until recovery; dart and sway i-frames',()=>{let p=pool();p.begin('rising');assert(!p.begin('dart'));advance(p,u.drawFrames+24);assert(p.begin('dart'));assert(!p.invulnerable());advance(p,2);assert(p.invulnerable());advance(p,9);assert(!p.invulnerable());advance(p,3);assert(p.begin('sway'));advance(p,2);assert(p.invulnerable());advance(p,6);assert(!p.invulnerable());});
test('rising launch and water palm knockback have visible travel, not teleportation',()=>{let p=pool();const e={x:410,y:300,hp:100,stun:9999};p.enemies=[e];p.begin('rising');advance(p,u.drawFrames+u.moves.rising.windup+u.moves.rising.contactTick);assert.equal(e.hp,100);p.tick();assert.equal(e.hp,76);assert.equal(e.y,300);advance(p,u.risingLaunchFrames);assert(e.y<300);advance(p,48-u.moves.rising.windup-u.moves.rising.contactTick-1-u.risingLaunchFrames);e.x=p.x+50;e.y=p.y;e.stun=9999;const start=e.x;assert(p.begin('palm',24));advance(p,1);assert.equal(e.x,start);assert.equal(e.hp,67);advance(p,u.palmPushFrames);assert.equal(e.x,start+u.palmPush);});
test('aqua twister breaks cracked wall; spin pulls nearby enemy',()=>{let p=pool();p.x=500;p.y=p.wall.y;p.begin('twister');advance(p,u.drawFrames+u.moves.twister.windup+1);assert(!p.wall.broken);advance(p,u.moves.twister.launchTicks-1);assert(p.wall.broken);advance(p,u.moves.twister.active-u.moves.twister.launchTicks+u.moves.twister.recover);const e={x:p.x+100,y:p.y,hp:100,stun:9999};p.enemies=[e];assert(p.begin('spin'));advance(p,25);assert(e.x<p.x+100&&e.hp<100);});
test('arrows slow, limit range and power pierces one enemy',()=>{let p=pool();p.begin('shot');advance(p,7);assert.equal(p.shots.length,1);const vx=p.shots[0].vx;advance(p,5);assert(p.shots[0].vx<vx);advance(p,120);assert.equal(p.shots.length,0);p.begin('power',40);advance(p,1);assert.equal(p.shots[0].pierce,1);});
test('front and rear knockouts use correct poses and checkpoint reset',()=>{for(const [x,name] of [[400,'ko-back'],[300,'ko-front']]){const p=pool();p.g.p.hp=1;p.takeHit({x,y:300});assert.equal(p.ko.name,name);advance(p,u.koFade);assert.equal(p.g.resetPlace,'underwater');}});
test('combo queues a maximum of three slashes',()=>{let p=pool();p.begin('combo');for(let i=0;i<3;i++){p.action('attack',true);p.action('attack',false);}assert.equal(p.move.queued,2);advance(p,u.drawFrames+24);assert.equal(p.move.index,1);advance(p,24);assert.equal(p.move.index,2);advance(p,24);assert(!p.move);});
test('double forward tap opens Rising Current, a single forward input does not',()=>{let p=pool();p.g.input.x=1;p.tick();p.action('attack',true);p.action('attack',false);assert.equal(p.move.name,'combo');advance(p,u.drawFrames+24);p.g.input.x=0;p.tick();p.g.input.x=1;p.tick();p.g.input.x=0;p.tick();p.g.input.x=1;p.tick();p.action('attack',true);p.action('attack',false);assert.equal(p.move.name,'rising');});
test('game entry blocks gem activation underwater and keeps normal levels outside test mode',()=>{const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');assert.match(html,/activate\(type\)\{\s*if\(this\.underwaterTest\?\.wet\)return/);assert.match(html,/if\(place==='underwater'\)this\.underwaterTest=new UnderwaterPool/);assert.match(html,/if\(this\.underwaterTest\)\{this\.underwaterTest\.tick\(\);return;\}/);});

const fs=require('node:fs');
const path=require('node:path');
const {underwaterAtlasFrame,loadUnderwaterArt,paintUnderwater}=require('../dist/reina-underwater.js');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/assets/reina/underwater/manifest.json'),'utf8'));
function settledPool(){const p=pool();p.x=400;p.y=400;p.transition=null;p.g.underwaterTest=p;return p;}
const drawFrame=pose=>underwaterAtlasFrame(pose,manifest.moves[pose.name]);
test('stroke starts at the glide after the posture transition, visits all twelve drawings, then returns to swim',()=>{
 const p=settledPool();releasedStroke(p);const frames=[];
 for(let n=0;n<u.strokeFrames;n++){assert.equal(p.pose.name,'stroke');frames.push(drawFrame(p.pose));p.tick();}
 assert.deepEqual(frames,Array.from({length:12},(_,i)=>i));assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
});
test('surge charge plays all six gather drawings then breathes in the final coil, not a restart snap',()=>{
 const p=settledPool();p.frame=777;p.action('jump',true);awaitPose(p,'surge','charge');assert.equal(drawFrame(p.pose),0);
 const seen=[];for(let n=0;n<6*u.surgeChargeFrameTicks*2;n++){seen.push(drawFrame(p.pose));p.tick();}
 assert.deepEqual([...new Set(seen)],[0,1,2,3,4,5]);assert(seen.slice(18).every(f=>f===4||f===5));
 const start=p.holds.jump,charge=p.swimChargeStart;p.action('jump',true);assert.equal(p.holds.jump,start);assert.equal(p.swimChargeStart,charge);
});
test('surge release draws 6–7 exactly once, glide draws 8–11 in order, and preserves launch velocity and facing',()=>{
 const p=settledPool();p.g.input.x=-1;releasedSurge(p);
 assert(Math.abs(p.vx+u.surge*.98)<1e-9);assert.equal(p.face,-1);assert.equal(p.glide,u.surgeGlide-1);
 const release=[],glide=[];p.g.input.x=1;
 for(let n=0;n<u.surgeGlide;n++){
  assert.equal(p.pose.name,'surge');assert.equal(p.face,-1);
  (p.pose.phase==='release'?release:glide).push(drawFrame(p.pose));
  if(n<u.surgeGlide-1)assert.equal(p.begin('combo'),false);
  p.tick();
 }
 assert.equal(release.length,u.surgeRelease);assert.deepEqual(release,[6,6,6,7,7,7]);
 assert.equal(glide.length,u.surgeGlide-u.surgeRelease);assert.deepEqual([...new Set(glide)],[8,9,10,11]);
 assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
});
test('charge/stroke art cancels on successful attack, injury or surfacing without leaking to the next dive',()=>{
 let p=settledPool();p.action('jump',true);awaitPose(p,'surge','charge');assert(p.begin('combo'));assert.equal(p.pose.name,'draw');assert.equal(p.holds.jump,undefined);
 p=settledPool();releasedStroke(p);p.takeHit({x:500,y:400});assert.equal(p.stroke,0);assert.equal(p.strokeStart,null);assert.equal(p.pose.name,'hurt-sheathed');
 p=settledPool();releasedSurge(p);p.exit();assert.equal(p.glide,0);assert.equal(p.glideStart,null);p.enter();advance(p,u.transitionFrames);assert.notEqual(p.pose.name,'surge');
});
test('transition artwork plays every drawing once in order, including while dry on exit',()=>{
 const d={frames:12};
 for(const name of ['enter','exit']){
  const p=settledPool();if(name==='enter'){p.wet=false;p.enter();}else p.exit();
  assert.equal(p.wet,name==='enter');
  // The simulated transition clock has 24 ticks, two per drawing.
  const seen=[];for(let i=0;i<u.transitionFrames;i++){p.frame=p.transition.start+i;assert.equal(p.pose.name,name);seen.push(underwaterAtlasFrame(p.pose,d));}
  assert.deepEqual(seen,Array.from({length:24},(_,i)=>Math.floor(i/2)));
  p.frame=p.transition.start+u.transitionFrames;assert.notEqual(p.pose.name,name);
 }
});
test('real paintUnderwater selects the identical character/FX drawing across both sheet grids',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();
  const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  const p=settledPool();
  const capture=expected=>{
   draws.length=0;paintUnderwater(ctx,p.g,{});
   assert.equal(draws.length,2);
   for(const {args} of draws){const [x,y,w,h,dx,dy,dw,dh]=args;assert.equal(x/w+6*y/h,expected);assert.equal(dx,-dw/2);assert.equal(dy,-dh/2);}
   assert.equal(draws[0].args[2],448);
   assert.equal(draws[1].args[2],manifest.moves[p.pose.name].fxCell?.[0]||448);
  };
  releasedStroke(p);
  for(let i=0;i<12;i++){capture(i);p.tick();}
  p.action('jump',true);awaitPose(p,'surge','charge');capture(0);
  advance(p,u.surgeCharge);p.action('jump',false);awaitPose(p,'surge','release');
  for(let i=0;i<u.surgeGlide;i++){capture(drawFrame(p.pose));p.tick();}
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('first sword attack draws for six ticks, stays out for combo, and sheaths after 180 idle ticks',()=>{
 const p=settledPool();assert.equal(p.swordOut,false);
 p.action('attack',true);p.action('attack',false);
 const enemy={x:p.x+90,y:p.y,hp:60,stun:99999,phase:0};p.enemies=[enemy];
 for(let i=0;i<u.drawFrames;i++){p.tick();assert.equal(p.pose.name,'draw');assert.equal(p.pose.age,i);assert.equal(enemy.hp,60);assert(!p.begin('sway'));}
 assert(p.swordOut);advance(p,u.moves.combo.windup+u.moves.combo.active+u.moves.combo.recover);
 assert.equal(enemy.hp,52);assert(!p.move);p.enemies=[];p.tick();assert.equal(p.pose.name,'ready');
 advance(p,u.readyFrames-2);assert.equal(p.pose.name,'ready');p.tick();
 for(let i=0;i<u.sheatheFrames;i++){assert.equal(p.pose.name,'sheathe');assert.equal(p.pose.age,i);p.tick();}
 assert.equal(p.swordOut,false);assert.notEqual(p.pose.name,'ready');
});
test('each press queues at most one additional slash; all 36 drawings play in order and damage occurs only after draw',()=>{
 const p=settledPool(),d={frames:36};
 const e={x:p.x+90,y:p.y,hp:60,stun:99999,phase:0};p.enemies=[e];
 p.action('attack',true);p.action('attack',false);
 p.action('attack',true);p.action('attack',true);assert.equal(p.move.queued,1);p.action('attack',false);
 p.action('attack',true);p.action('attack',false);p.action('attack',true);p.action('attack',false);assert.equal(p.move.queued,2);
 const seen=[],damage=[];let previous=e.hp;
 for(let i=0;i<u.drawFrames+72;i++){p.tick();const q=p.pose;if(q.name==='combo'){const frame=underwaterAtlasFrame(q,d);seen.push(frame);if(e.hp<previous)damage.push({frame,hp:e.hp});}previous=e.hp;}
 assert.deepEqual([...new Set(seen)],Array.from({length:36},(_,i)=>i));assert.deepEqual(damage,[{frame:6,hp:52},{frame:18,hp:43},{frame:30,hp:33}]);
 assert(!p.move);assert(p.swordOut);p.tick();assert.equal(p.pose.name,'ready');
});
test('movement and strokes trigger sheathing, non-sword moves do not draw, and dodge uses current sword state',()=>{
 let p=settledPool();p.begin('palm',24);advance(p,24);assert(!p.swordOut);p.begin('shot');advance(p,19);assert(!p.swordOut);assert(p.begin('sway'));assert.equal(p.pose.name,'sway-sheathed');
 p=settledPool();p.begin('combo');advance(p,30);p.tick();assert(p.swordOut);p.begin('sway');assert.equal(p.pose.name,'sway');advance(p,10);p.g.input.x=1;p.tick();assert.equal(p.pose.name,'sheathe');assert(!p.swordOut);
 p=settledPool();p.begin('combo');advance(p,30);p.action('jump',true);advance(p,2);p.action('jump',false);assert.equal(p.pose.name,'sheathe');assert(!p.swordOut);awaitPose(p,'stroke');assert.equal(drawFrame(p.pose),0);
});
test('ready sword attacks omit redraw and hit interruption / exits cannot leak unfinished moves',()=>{
 let p=settledPool();p.begin('combo');advance(p,30);assert(p.begin('combo'));assert.equal(p.pose.name,'combo');assert.equal(p.move.age,0);p.takeHit({x:500,y:400});assert.equal(p.pose.name,'hurt');assert(p.swordOut);p.exit();p.enter();assert(!p.swordOut);
 p=settledPool();p.begin('combo');p.tick();p.takeHit({x:500,y:400});assert.equal(p.pose.name,'hurt-sheathed');assert(!p.move);assert(!p.swordOut);
});

test('U4 combo renderer uses matching character and effect indices across all 36 drawings',async()=>{
 const d=manifest.moves.combo;assert.ok(d,'U4 combo manifest entry is required');
 assert.equal(d.frames,36);assert.deepEqual(d.fxCell,[576,576]);
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();
  const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  const p=settledPool();p.begin('combo');for(let i=0;i<2;i++){p.action('attack',true);p.action('attack',false);}
  advance(p,u.drawFrames);
  const seen=[];
  for(let i=0;i<72;i++){
   p.tick();draws.length=0;paintUnderwater(ctx,p.g,{});
   assert.equal(draws.length,2);const [hero,fx]=draws;
   assert.match(hero.url,/combo\.png$/);assert.match(fx.url,/combo-fx\.png$/);
   const frame=({args:[x,y,w,h]})=>x/w+6*y/h;
   assert.equal(hero.args[2],448);assert.equal(fx.args[2],576);assert.equal(frame(hero),frame(fx));seen.push(frame(hero));
  }
  assert.deepEqual([...new Set(seen)],Array.from({length:36},(_,i)=>i));
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('Rising Current follows the double-forward input and phase-correct hit on drawing seven',()=>{
 const p=settledPool(),d={frames:12,tell:[0,5],active:[6,7],recover:[8,11]};
 p.g.input.x=1;p.tick();p.g.input.x=0;p.tick();p.g.input.x=1;p.tick();
 p.action('attack',true);p.action('attack',false);p.g.input.x=0;assert.equal(p.move.name,'rising');
 const e={x:p.x+92,y:p.y,hp:60,phase:20,stun:99999};p.enemies=[e];
 advance(p,u.drawFrames);const seen=[];let hit=null,prior=e.hp,x0=e.x,y0=e.y;
 for(let i=0;i<48;i++){p.tick();const q=p.pose;assert.equal(q.name,'rising');const f=underwaterAtlasFrame(q,d);seen.push(f);if(e.hp<prior){hit=f;assert.equal(e.phase,0);assert.equal(p.impactFrame,p.frame);}prior=e.hp;}
 assert.deepEqual([...new Set(seen)],Array.from({length:12},(_,i)=>i));assert.equal(hit,7);assert.equal(e.hp,36);assert.equal(e.y,y0-u.risingLaunch);assert.equal(e.x,x0);assert(p.swordOut);assert(!p.move);
});
test('Water Palm shows six charge drawings, holds gather indefinitely, flashes on release only and knocks back with bubbles',()=>{
 const p=settledPool(),d={frames:12,tell:[0,5],active:[6,7],recover:[8,11]};const e={x:p.x+70,y:p.y,hp:60,stun:99999,phase:0};p.enemies=[e];
 const x=e.x,seen=[];p.action('attack',true);
 for(let i=0;i<40;i++){p.tick();assert.equal(e.hp,60);assert(!p.swordOut);assert.equal(p.impactFrame,null);if(p.pose.name==='palm')seen.push(underwaterAtlasFrame(p.pose,d));}
 assert.deepEqual([...new Set(seen)],[0,1,2,3,4,5]);assert.equal(seen.at(-1),5);
 p.action('attack',false);assert.equal(p.move.name,'palm');const strike=[];
 for(let i=0;i<24;i++){p.tick();strike.push(underwaterAtlasFrame(p.pose,d));if(i===0){assert.equal(e.x,x);assert.equal(e.hp,51);assert.equal(p.impactFrame,p.frame);}if(i===2){assert(e.x>x&&e.x<x+u.palmPush);assert(p.fx.some(f=>f.type==='drag'));}}
 assert.deepEqual([...new Set(strike)],[6,7,8,9,10,11]);assert.equal(e.x,x+u.palmPush);assert(!p.swordOut);assert(!p.move);
});
test('Water Palm preserves the already-drawn sword; dodge cancels a charge without damage',()=>{
 let p=settledPool();p.begin('combo');advance(p,u.drawFrames+24);p.tick();assert(p.swordOut);
 p.action('attack',true);advance(p,35);assert.equal(p.pose.name,'palm-drawn');p.action('attack',false);advance(p,24);assert(p.swordOut);p.tick();assert.equal(p.pose.name,'ready');
 p=settledPool();const e={x:p.x+70,y:p.y,hp:60,phase:0,stun:99999};p.enemies=[e];
 p.action('attack',true);advance(p,24);p.action('dodge',true);p.action('attack',false);advance(p,20);assert.equal(e.hp,60);assert(!p.swordOut);
});
test('Water Palm knockback is mirrored and respects the cracked wall',()=>{
 for(const face of [-1,1]){
  const p=settledPool();p.x=face===1?770:720;p.y=p.wall.y;p.face=face;
  const x=p.x+face*75,e={x,y:p.y,hp:60,stun:99999,phase:0};p.enemies=[e];
  p.begin('palm',24);advance(p,1+u.palmPushFrames);assert.equal(e.hp,51);
  assert.equal(e.x,face===1?p.wall.x-25:x-u.palmPush);
 }
});

test('U5 renderer synchronizes tall rising and wide palm sheets in both sword states',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();
  const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  for(const name of ['rising','palm','palm-drawn']){
   const p=settledPool(),d=manifest.moves[name];assert.ok(d);
   const expectedFx=name==='rising'?[448,896]:[896,448];
   assert.deepEqual(d.fxCell,expectedFx);assert.equal(d.cols,name==='rising'?6:4);
   let seen=[];
   if(name==='rising'){p.begin('rising');advance(p,u.drawFrames);}
   else{if(name==='palm-drawn'){p.begin('combo');advance(p,u.drawFrames+24);p.tick();}p.action('attack',true);}
   function capture(){
    if(p.pose.name!==name)return;
    draws.length=0;paintUnderwater(ctx,p.g,{});
    assert.equal(draws.length,2);const [hero,fx]=draws;
    assert.equal(hero.url,'assets/reina/underwater/'+d.file);assert.equal(fx.url,'assets/reina/underwater/'+d.fx);
    const idx=({args:[x,y,w,h]})=>x/w+d.cols*y/h;
    assert.equal(hero.args[2],448);assert.deepEqual(fx.args.slice(2,4),expectedFx);
    assert.equal(idx(hero),idx(fx));seen.push(idx(hero));
   }
   if(name==='rising'){for(let i=0;i<48;i++){p.tick();capture();}}
   else{for(let i=0;i<36;i++){p.tick();capture();}p.action('attack',false);for(let i=0;i<24;i++){p.tick();capture();}}
   assert.deepEqual([...new Set(seen)],Array.from({length:12},(_,i)=>i));
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

const {ARROW_MUZZLE}=require('../dist/reina-underwater.js');
test('U6 tap launches one regular arrow on drawing 6 from measured wrist muzzle and recovers through all 12 drawings',()=>{
 for(const face of [1,-1]){
  const p=settledPool();p.face=face;p.x=face===1?380:800;
  p.action('shot',true);p.action('shot',false);assert.equal(p.move.name,'shot');
  const d=manifest.moves.shot,seen=[];
  assert.deepEqual(d.muzzle,ARROW_MUZZLE.shot);
  for(let i=0;i<19;i++){
   p.tick();const q=p.pose;assert.equal(q.name,'shot');const f=underwaterAtlasFrame(q,d);seen.push(f);
   if(i<6)assert.equal(p.shots.length,0);
   if(i===6){
    assert.equal(f,6);assert.equal(p.shots.length,1);const a=p.shots[0],scale=166/216;
    assert(Math.abs(a.x-(p.x+face*d.muzzle[0]*scale))<1e-7);
    assert(Math.abs(a.y-(p.y+d.muzzle[1]*scale))<1e-7);
    assert.equal(a.dist,0);assert.equal(a.power,false);
   }
  }
  assert.deepEqual([...new Set(seen)],Array.from({length:12},(_,i)=>i));
  assert.equal(p.swordOut,false);assert.equal(p.move,null);
 }
});
test('U6 explicit powered arrow charge loops drawings 3–5 after initial aim; release alone selects drawing 6',()=>{
 for(const drawn of [false,true]){
  const p=settledPool();if(drawn){p.begin('combo');advance(p,u.drawFrames+24);p.tick();}
  const name=drawn?'power-drawn':'power',d=manifest.moves[name],seen=[];
  p.action('power',true);const started=p.holds.power;
  for(let i=0;i<75;i++){
   p.tick();const q=p.pose;assert.equal(q.name,name);assert.equal(q.phase,'charge');
   const f=underwaterAtlasFrame(q,d);assert(f>=0&&f<=5);seen.push(f);
   assert.equal(p.shots.length,0);assert.equal(p.swordOut,drawn);
   if(i===30){p.action('power',true);assert.equal(p.holds.power,started);}
  }
  assert.deepEqual([...new Set(seen)],[0,1,2,3,4,5]);assert.deepEqual(seen.slice(6,18),[3,3,3,3,4,4,4,4,5,5,5,5]);
  p.action('power',false);assert.equal(p.move.name,'power');const release=[];
  for(let i=0;i<19;i++){
   p.tick();const q=p.pose;assert.equal(q.name,name);release.push(underwaterAtlasFrame(q,d));assert.equal(p.swordOut,drawn);
   if(i===0){assert.equal(p.shots.length,1);assert(p.shots[0].power);assert.equal(p.shots[0].pierce,1);}
  }
  assert.deepEqual([...new Set(release)],[6,7,8,9,10,11]);assert.equal(p.move,null);
 }
});
test('U6 shared keyboard/R1 shoot gesture aims during hold, charges at 40 ticks, and never restarts on duplicate press',()=>{
 for(const input of ['shot','arrowTrigger']){
  const p=settledPool();p.action(input,true);
  for(let i=0;i<6;i++){p.tick();assert.equal(p.pose.name,'shot');assert.equal(underwaterAtlasFrame(p.pose,manifest.moves.shot),i);}
  for(let i=6;i<52;i++){p.tick();assert.equal(p.pose.name,'power');assert(underwaterAtlasFrame(p.pose,manifest.moves.power)>=3);assert(underwaterAtlasFrame(p.pose,manifest.moves.power)<=5);assert.equal(p.shots.length,0);}
  p.action(input,false);p.tick();assert.equal(p.pose.name,'power');assert.equal(p.shots.length,1);assert(p.shots[0].power);
  const short=settledPool();short.action(input,true);advance(short,12);short.action(input,false);short.tick();
  assert.equal(short.pose.name,'shot');assert.equal(short.shots.length,1);assert(!short.shots[0].power);
 }
});
test('U6 charge is cancelled by dodge, hit, or surfacing and does not fire later on release',()=>{
 for(const cancel of ['dodge','hit','exit']){
  const p=settledPool();p.action('arrowTrigger',true);advance(p,42);
  if(cancel==='dodge')p.action('dodge',true);else if(cancel==='hit')p.takeHit({x:p.x+50,y:p.y});else{p.exit();p.enter();}
  p.action('arrowTrigger',false);advance(p,50);assert.equal(p.shots.length,0);assert(!p.arrowHold());
 }
});
test('U6 power arrow damages at most two enemies nearest-first, mirrors travel and emits hit burst per contact',()=>{
 for(const face of [1,-1]){
  const p=settledPool();p.face=face;p.x=face===1?350:830;
  const m=ARROW_MUZZLE.power,scale=166/216,mx=p.x+face*m[0]*scale,my=p.y+m[1]*scale;
  const [first,second,third]=[95,160,225].map(dx=>({x:mx+dx*face,y:my,hp:60,stun:99999,phase:0}));
  p.enemies=[third,second,first];p.begin('power',40);p.tick();let hits=[],effects=0,prior=[60,60,60];
  for(let i=0;i<60;i++){p.tick();[first,second,third].forEach((e,k)=>{if(e.hp<prior[k])hits.push(k);prior[k]=e.hp;});effects+=p.fx.filter(f=>f.type==='arrow-hit'&&f.t===1).length;}
  assert.deepEqual(hits,[0,1]);assert.deepEqual(prior,[41,41,60]);assert.equal(effects,2);assert.equal(p.shots.length,0);
 }
});
test('U6 regular arrow stops at the first hit, slows and respects both range and the cracked wall',()=>{
 const p=settledPool();p.x=300;const [mx,my]=ARROW_MUZZLE.shot.map(n=>n*166/216);
 const a={x:p.x+mx+100,y:p.y+my,hp:60,phase:0,stun:99999},b={x:p.x+mx+175,y:p.y+my,hp:60,phase:0,stun:99999};
 p.enemies=[b,a];p.begin('shot');advance(p,60);assert.equal(a.hp,52);assert.equal(b.hp,60);
 p.enemies=[];p.x=300;p.vx=p.vy=0;p.begin('shot');advance(p,7);const bullet=p.shots[0];const speed=bullet.vx;advance(p,5);assert(bullet.vx<speed);advance(p,100);assert.equal(bullet.dist,u.arrowRange);assert.equal(p.shots.length,0);
 p.x=p.wall.x-40;p.y=p.wall.y;p.vx=p.vy=0;p.face=1;const behind={x:p.wall.x+65,y:p.y+my,hp:60,phase:0,stun:99999};p.enemies=[behind];p.begin('power',40);p.tick();
 assert.equal(p.shots.length,0);assert.equal(behind.hp,60);assert(p.fx.some(f=>f.type==='arrow-hit'&&f.x===p.wall.x-15));
});
test('U6 all four character/FX pairs and independent projectile and impact sheets select matching atlas cells',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  for(const name of ['shot','power','shot-drawn','power-drawn']){
   const p=settledPool(),d=manifest.moves[name],powered=name.startsWith('power'),drawn=name.endsWith('-drawn');
   if(drawn){p.begin('combo');advance(p,u.drawFrames+24);p.tick();}
   const seen=[],flight=[],burst=[];
   assert.equal(d.frames,12);assert.deepEqual(d.muzzle,ARROW_MUZZLE[name]);
   function capture(){draws.length=0;paintUnderwater(ctx,p.g,{});
    if(p.pose.name===name){
     const [hero,fx]=draws;assert.equal(hero.url,'assets/reina/underwater/'+d.file);assert.equal(fx.url,'assets/reina/underwater/'+d.fx);
     const idx=({args:[x,y,w,h]})=>x/w+6*y/h;assert.deepEqual(hero.args.slice(2,4),[448,448]);assert.deepEqual(fx.args.slice(2,4),[448,448]);assert.equal(idx(hero),idx(fx));seen.push(idx(hero));
    }
    for(const draw of draws){
     const type=draw.url.split('/').at(-1).replace('.png','');if(!manifest.projectiles[type])continue;const pr=manifest.projectiles[type],index=draw.args[0]/pr.cell[0];assert.deepEqual(draw.args.slice(2,4),pr.cell);assert(index>=0&&index<6);
     if(type==='arrow-hit')burst.push(index);else flight.push(index);
    }
   }
   p.x=350;const [mx,my]=d.muzzle.map(n=>n*166/216);p.enemies=[{x:p.x+mx+240,y:p.y+my,hp:60,stun:99999,phase:0}];
   if(powered){p.action('power',true);for(let i=0;i<48;i++){p.tick();capture();}p.action('power',false);}else{p.action('shot',true);p.action('shot',false);}
   for(let i=0;i<60;i++){p.tick();capture();}
   assert.deepEqual([...new Set(seen)],Array.from({length:12},(_,i)=>i));
   assert.deepEqual([...new Set(flight)],[0,1,2,3,4,5]);assert.deepEqual([...new Set(burst)],[0,1,2,3,4,5]);
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

const {DART_SPEED,dartRotation}=require('../dist/reina-underwater.js');
test('U7 Dart locks all eight normalized directions through tuck, kick and brake',()=>{
 const distance=DART_SPEED.reduce((a,b)=>a+b,0);
 for(const [x,y] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
  const p=settledPool();p.x=550;p.y=400;const len=Math.hypot(x,y);p.g.input={x,y};p.action('dodge',true);
  assert.equal(p.move.name,'dart');assert.equal(p.move.dx,x/len);assert.equal(p.move.dy,y/len);
  const face=p.face,frames=[],positions=[];p.g.input={x:-x,y:-y};
  for(let tick=1;tick<=14;tick++){
   p.tick();const q=p.pose;assert.equal(q.name,'dart-sheathed');assert.equal(q.age,tick-1);assert.equal(p.face,face);
   assert.equal(p.invulnerable(),tick>=2&&tick<=10);
   assert(Math.abs(q.dx-x/len)<1e-8);assert(Math.abs(q.dy-y/len)<1e-8);
   if(tick>=3&&tick<=11)assert.equal(dartRotation(q),Math.atan2(y/len,Math.abs(x/len)));
   frames.push(underwaterAtlasFrame(q,{frames:12}));positions.push(Math.hypot(p.x-550,p.y-400));
  }
  assert.deepEqual([...new Set(frames)],Array.from({length:12},(_,i)=>i));
  assert(Math.abs(p.x-550-distance*x/len)<1e-8);assert(Math.abs(p.y-400-distance*y/len)<1e-8);
  assert(positions[1]<2);assert(positions[4]-positions[3]>10);assert(positions[13]-positions[12]<1);
  assert.equal(p.move,null);assert.equal(dartRotation(p.pose),0);assert(!p.swordOut);
 }
});
test('U7 Sway stays near the waist pivot even with input reversal and plays six drawings without wrap',()=>{
 for(const drawn of [false,true]){
  const p=settledPool();if(drawn){p.begin('combo');advance(p,u.drawFrames+24);p.tick();}
  p.vx=1.3;p.vy=-.7;p.g.input={x:0,y:0};const [x,y]=[p.x,p.y];p.action('dodge',true);
  const name=drawn?'sway':'sway-sheathed',frames=[];p.g.input={x:-1,y:1};
  for(let tick=1;tick<=10;tick++){
   p.tick();assert.equal(p.pose.name,name);assert.equal(p.swordOut,drawn);
   assert.equal(p.invulnerable(),tick>=2&&tick<=7);assert.equal(dartRotation(p.pose),0);
   frames.push(underwaterAtlasFrame(p.pose,{frames:6}));
  }
  assert.deepEqual(frames,[0,0,1,1,2,3,3,4,5,5]);
  assert(Math.hypot(p.x-x,p.y-y)<.4);assert.equal(p.face,1);assert.equal(p.move,null);
  p.g.input={x:0,y:0};p.action('attack',true);p.action('attack',false);assert.equal(p.move.name,'combo');assert.equal(p.move.age,drawn?0:-u.drawFrames);
 }
});
test('U7 actual enemy contact is avoided only on Dart 2–10 and Sway 2–7',()=>{
 for(const [name,frames,end] of [['dart',14,10],['sway',10,7]]){
  for(let tick=1;tick<=frames;tick++){
   const p=settledPool();p.g.input={x:name==='dart'?1:0,y:0};p.action('dodge',true);p.g.input.x=0;advance(p,tick-1);
   // Stage a real enemy's attack contact on this exact simulation tick.
   const e={x:p.x+42,y:p.y,hp:60,phase:25,stun:0};p.enemies=[e];p.tick();const protectedTick=tick>=2&&tick<=end;
   assert.equal(p.g.p.hp,protectedTick?100:88,name+' tick '+tick);assert.equal(p.fx.some(f=>f.type==='evade'),protectedTick);
   if(protectedTick)assert.equal(p.pose.name,name+'-sheathed');else assert.equal(p.move,null);
  }
 }
});
test('U7 dodge does not restart mid-move, preserves drawn sword and can counter after the last tick',()=>{
 const p=settledPool();p.begin('combo');advance(p,u.drawFrames+24);p.tick();assert(p.swordOut);
 p.g.input={x:-1,y:-1};p.action('dodge',true);p.tick();const m=p.move;p.g.input={x:1,y:0};p.action('dodge',false);p.action('dodge',true);
 assert.equal(p.move,m);assert.equal(p.move.age,1);assert(!p.begin('sway'));assert(!p.begin('combo'));
 advance(p,13);assert.equal(p.move,null);assert(p.swordOut);assert.equal(p.pose.name,'dart');
 p.g.input={x:0,y:0};p.action('attack',true);p.action('attack',false);assert.equal(p.move.age,0);
});
test('U7 Dart stops at both faces of a cracked wall, pool edges, floor and water surface',()=>{
 for(const [start,dir,target] of [[850,1,886],[965,-1,934],[270,-1,252],[1050,1,1080]]){
  const p=settledPool();p.x=start;p.y=400;p.g.input={x:dir,y:0};p.action('dodge',true);p.g.input.x=0;
  advance(p,14);assert.equal(p.x,target);assert(!p.wall.broken);assert(p.wet);
 }
 for(const [start,dir,target] of [[265,-1,244],[550,1,570]]){
  const p=settledPool();p.x=550;p.y=start;p.g.input={x:0,y:dir};p.action('dodge',true);p.g.input.y=0;
  advance(p,14);assert.equal(p.y,target);assert(p.wet);assert.equal(p.move,null);
 }
});
test('U7 renderer selects synchronized unique Dodge frames in both sword states and rotates the pair together',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const draws=[],rotations=[],scales=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args}),rotate:v=>rotations.push(v),scale:(x,y)=>scales.push([x,y])},{get:(o,k)=>o[k]||(()=>{})});
  for(const drawn of [false,true])for(const [x,y] of [[1,0],[-1,-1],[0,1],[0,0]]){
   const dart=!!(x||y),name=(dart?'dart':'sway')+(drawn?'':'-sheathed'),p=settledPool(),d=manifest.moves[name],seen=[];
   if(drawn){p.begin('combo');advance(p,u.drawFrames+24);p.tick();}
   p.x=550;p.y=400;p.g.input={x,y};p.action('dodge',true);p.action('dodge',false);p.g.input={x:0,y:0};
   for(let i=0;i<(dart?14:10);i++){
    p.tick();draws.length=rotations.length=scales.length=0;paintUnderwater(ctx,p.g,{});
    assert.equal(p.pose.name,name);assert.equal(draws.length,2);
    const [hero,fx]=draws,idx=({args:[x,y,w,h]})=>x/w+6*y/h;
    assert.equal(hero.url,'assets/reina/underwater/'+d.file);assert.equal(fx.url,'assets/reina/underwater/'+d.fx);
    assert.deepEqual(hero.args.slice(2,4),[448,448]);assert.deepEqual(fx.args.slice(2,4),dart?[640,448]:[448,448]);
    assert.equal(hero.args[4],-hero.args[6]/2);assert.equal(fx.args[4],-fx.args[6]/2);
    assert.equal(idx(hero),idx(fx));seen.push(idx(hero));
    const tilt=dartRotation(p.pose);assert.deepEqual(rotations,tilt?[tilt]:[]);assert(scales.some(s=>s[0]===p.face&&s[1]===1));
   }
   assert.deepEqual([...new Set(seen)],Array.from({length:dart?12:6},(_,i)=>i));
   if(!dart)assert.equal(d.short,true);
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('U8 spin plays draw, 24-tick windup, two 30-tick 16-drawing revolutions and 30-tick slowdown',()=>{
 const p=settledPool(),d=manifest.moves.spin,s=u.moves.spin;
 p.action('special',true);p.action('special',false);assert.equal(p.move.name,'spin');assert.equal(p.move.age,-u.drawFrames);assert.equal(p.energy,70);
 for(let i=0;i<u.drawFrames;i++){p.tick();assert.equal(p.pose.name,'draw');}
 assert(p.swordOut);const seen=[];
 for(let age=0;age<114;age++){
  p.tick();assert.equal(p.pose.name,'spin');assert.equal(p.pose.age,age);
  assert.equal(p.invulnerable(),false);seen.push(underwaterAtlasFrame(p.pose,d));
  if(age<s.windup+s.active-1){assert(!p.begin('sway'));assert(!p.begin('spin'));}
 }
 assert.equal(p.move,null);assert(p.swordOut);
 assert.deepEqual([...new Set(seen.slice(0,24))],[0,1,2,3,4,5,6,7]);
 assert.deepEqual([...new Set(seen.slice(24,54))],Array.from({length:16},(_,i)=>i+8));
 assert.deepEqual(seen.slice(24,54),seen.slice(54,84));
 assert.deepEqual([...new Set(seen.slice(84))],Array.from({length:12},(_,i)=>i+24));p.tick();assert.equal(p.pose.name,'ready');
});

test('U8 swirl draws enemies from all sides every tick, six real contact beats, final-hit impact and no slowdown damage',()=>{
 const p=settledPool();p.x=550;p.y=400;p.begin('combo');advance(p,u.drawFrames+24);p.tick();
 const s=u.moves.spin;
 const enemies=[[100,0],[-100,0],[0,-100],[0,100]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy,hp:60,phase:0,stun:99999}));
 const far={x:p.x+200,y:p.y,hp:60,phase:0,stun:99999};
 p.enemies=[...enemies,far];const start=enemies.map(e=>[e.x,e.y]);
 p.action('special',true);p.action('special',false);assert.equal(p.move.age,0);advance(p,s.windup);
 assert.deepEqual(enemies.map(e=>[e.x,e.y]),start);assert(enemies.every(e=>e.hp===60));
 const impacts=[];let lastHP=60;
 for(let i=0;i<s.active;i++){
  const old=enemies.map(e=>[e.x,e.y]);p.tick();
  for(let k=0;k<enemies.length;k++){const e=enemies[k];assert(Math.hypot(e.x-old[k][0],e.y-old[k][1])<14);assert(Math.hypot(e.x-p.x,e.y-p.y)<=100);}
  if(enemies[0].hp!==lastHP){impacts.push(i);lastHP=enemies[0].hp;}
  assert(enemies.every(e=>e.hp===lastHP));
  if(i===1){assert.notEqual(enemies[0].y,start[0][1]);assert(Math.hypot(enemies[0].x-p.x,enemies[0].y-p.y)<100);}
  if(i===50)assert.equal(p.impactFrame,p.frame);
  else assert.notEqual(p.impactFrame,p.frame);
 }
 assert.deepEqual(impacts,[0,10,20,30,40,50]);assert(enemies.every(e=>e.hp===18));assert.equal(far.hp,60);
 for(const e of enemies)e.stun=99999;
 const finalPositions=enemies.map(e=>[e.x,e.y]);
 advance(p,s.recover);assert.deepEqual(enemies.map(e=>[e.x,e.y]),finalPositions);assert(enemies.every(e=>e.hp===18));assert.equal(p.move,null);
});

test('U8 capture does not hit before blade contact, across cracked wall or outside reach',()=>{
 const p=settledPool();p.x=840;p.y=400;p.swordOut=true;
 const far={x:680,y:400,hp:60,stun:99999,phase:0};
 const outer={x:840,y:250,hp:60,stun:99999,phase:0};
 const wall={x:965,y:400,hp:60,stun:99999,phase:0};
 p.enemies=[far,outer,wall];p.begin('spin');advance(p,u.moves.spin.windup);p.tick();
 assert.deepEqual([far.hp,outer.hp,wall.hp],[60,60,60]);assert(Math.hypot(outer.x-p.x,outer.y-p.y)<150);assert.equal(wall.x,965);
 advance(p,10);assert.equal(outer.hp,53);assert.equal(far.hp,60);assert.equal(wall.hp,60);assert(!p.wall.broken);
});

test('U8 spin costs energy once, is interruptible by real enemy contact in windup/slowdown, and can dodge only after active phase',()=>{
 for(const age of [5,88]){
  const p=settledPool();p.swordOut=true;p.energy=50;p.action('special',true);assert.equal(p.energy,20);p.action('special',true);assert.equal(p.energy,20);advance(p,age);
  if(age===5)assert(!p.begin('sway'));const e={x:p.x+42,y:p.y,hp:60,phase:25,stun:0};p.enemies=[e];p.tick();
  assert.equal(p.g.p.hp,88);assert.equal(p.move,null);assert(!p.invulnerable());
 }
 const p=settledPool();p.swordOut=true;p.energy=29;assert(!p.begin('spin'));assert.equal(p.energy,29);
 p.energy=100;p.begin('spin');advance(p,u.moves.spin.windup+u.moves.spin.active);assert(p.begin('sway'));assert(p.swordOut);
});

test('U8 actual renderer selects matching 36 hero/whirlpool cells at page boundaries and across both loop passes',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  const p=settledPool(),d=manifest.moves.spin,seen=[];
  p.swordOut=true;p.begin('spin');
  for(let a=0;a<114;a++){
   p.tick();draws.length=0;paintUnderwater(ctx,p.g,{});assert.equal(draws.length,2);
   const [hero,fx]=draws,i=underwaterAtlasFrame(p.pose,d),page=d.fxPages[Math.floor(i/12)],local=i%12;
   assert.equal(hero.url,'assets/reina/underwater/spin.png');assert.equal(fx.url,'assets/reina/underwater/'+page.file);
   assert.deepEqual(hero.args.slice(0,4),[i%6*448,Math.floor(i/6)*448,448,448]);
   assert.deepEqual(fx.args.slice(0,4),[local%4*896,Math.floor(local/4)*896,896,896]);
   assert.equal(hero.args[4],-hero.args[6]/2);assert.equal(fx.args[4],-fx.args[6]/2);
   assert.equal(hero.args[5],-hero.args[7]/2);assert.equal(fx.args[5],-fx.args[7]/2);seen.push(i);
  }
  assert.deepEqual([...new Set(seen)],Array.from({length:36},(_,i)=>i));
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

const {twisterExtent}=require('../dist/reina-underwater.js');
test('U9 Twister forward special draws sword, spends 25 energy once, and plays 24 synchronized drawings over 80 ticks',()=>{
 const p=settledPool(),d=manifest.moves.twister,def=u.moves.twister;p.g.input.x=1;p.action('special',true);p.action('special',false);p.g.input.x=0;
 assert.equal(p.move.name,'twister');assert.equal(p.energy,75);assert.equal(p.move.age,-u.drawFrames);
 for(let n=0;n<u.drawFrames;n++){p.tick();assert.equal(p.pose.name,'draw');}
 assert(p.swordOut);const frames=[];
 for(let age=0;age<80;age++){p.tick();const q=p.pose;assert.equal(q.name,'twister');assert.equal(q.age,age);frames.push(underwaterAtlasFrame(q,d));assert(!p.invulnerable());if(age<57){assert(!p.begin('sway'));assert(!p.begin('twister'));}}
 assert.equal(p.move,null);assert(p.swordOut);p.tick();assert.equal(p.pose.name,'ready');
 assert.deepEqual([...new Set(frames.slice(0,18))],[0,1,2,3,4,5,6,7]);assert.deepEqual(frames.slice(18,26),[8,8,9,9,10,10,11,11]);
 assert.deepEqual([...new Set(frames.slice(26,58))],[12,13,14,15,16,17]);assert.deepEqual([...new Set(frames.slice(58))],[18,19,20,21,22,23]);
 const q=settledPool();q.energy=24;q.g.input.x=q.face;assert(!q.begin('twister'));assert.equal(q.energy,24);
 assert.deepEqual(Array.from({length:8},(_,n)=>twisterExtent(n)),[200,200,320,320,440,440,560,560]);assert.equal(twisterExtent(39),560);assert.equal(twisterExtent(40),0);
});

test('U9 growing lane captures in both facings, holds without teleporting, damages four times, releases on recovery',()=>{
 for(const face of [1,-1]){
  const p=settledPool();p.x=face===1?340:850;p.y=400;p.face=face;p.swordOut=true;p.wall.broken=true;const s=u.moves.twister,cy=p.y+s.centerY;
  const enemies=[110,290,450].map(dx=>({x:p.x+face*dx,y:cy,hp:60,phase:0,stun:0}));
  // Some test enemies are deliberately at the lane boundary; only aligned fish count.
  const outside={x:p.x+face*100,y:cy+90,hp:60,phase:0,stun:99999},behind={x:p.x-face*55,y:cy,hp:60,phase:0,stun:99999};
  const original=enemies.map(e=>[e.x,e.y]);p.enemies=[];p.g.input.x=face;p.action('special',true);p.action('special',false);p.g.input.x=0;advance(p,s.windup);
  p.enemies=[...enemies,outside,behind];let prior=60;const beats=[];
  for(let n=0;n<s.active;n++){
   // Keep uncaught fish stationary until the growing front makes contact.
   for(let k=0;k<enemies.length;k++)if((original[k][0]-p.x)*face>twisterExtent(n))enemies[k].stun=p.frame+2;
   p.tick();if(enemies[0].hp!==prior){beats.push(n);prior=enemies[0].hp;}
   for(let k=0;k<enemies.length;k++){const e=enemies[k];assert.deepEqual([e.x,e.y],original[k]);}
   assert.equal(outside.hp,60);assert.equal(behind.hp,60);
  }
  assert.deepEqual(beats,[7,17,27,37]);assert(enemies.every(e=>e.hp===32));assert(enemies.every(e=>e.stun<=p.frame+s.stun));
  advance(p,4);assert(enemies.some((e,k)=>e.x!==original[k][0]||e.y!==original[k][1]||e.phase>0));assert(enemies.every(e=>e.hp===32));
 }
});

test('U9 wall fractures at the growing leading edge exactly once, not during windup nor beyond reach',()=>{
 for(const [face,x] of [[1,480],[-1,800]]){
  const p=settledPool();p.x=x;p.y=400;p.face=face;p.swordOut=true;p.wall.x=x+face*420;p.wall.y=380;p.enemies=[];
  p.begin('twister');advance(p,u.moves.twister.windup);
  assert(!p.wall.broken);advance(p,4);assert(!p.wall.broken);p.tick();assert(p.wall.broken);
  assert.equal(p.fx.filter(f=>f.type==='wall-break').length,1);const f=p.fx.find(f=>f.type==='wall-break');assert.equal(f.x,p.wall.x);assert.equal(f.face,face);assert.equal(p.impactFrame,p.frame);
  advance(p,10);assert.equal(p.fx.filter(f=>f.type==='wall-break').length,1);
 }
 for(const [wallX,wallY] of [[1000,380],[190,380],[650,50]]){
  const p=settledPool();p.x=340;p.y=400;p.swordOut=true;p.wall={x:wallX,y:wallY,broken:false};p.enemies=[];p.begin('twister');advance(p,80);assert(!p.wall.broken);assert(!p.fx.some(f=>f.type==='wall-break'));
 }
});

test('U9 wall blocks capture before impact; break opens the real treasure route',()=>{
 const p=settledPool();p.x=550;p.y=380;p.swordOut=true;p.face=1;const behind={x:970,y:p.y+u.moves.twister.centerY,hp:60,phase:0,stun:99999};
 p.enemies=[behind];p.begin('twister');advance(p,u.moves.twister.windup+4);assert(!p.wall.broken);assert.equal(behind.hp,60);
 p.tick();assert(p.wall.broken);assert.equal(behind.hp,60);advance(p,3);assert.equal(behind.hp,53);advance(p,54);assert.equal(behind.hp,32);
 p.enemies=[];p.x=p.wall.x+40;p.y=p.wall.y;p.tick();assert(p.treasure);
});

test('U9 vulnerable windup and slowdown; recovery dodge releases lock; forward input is not Hurricane Spin',()=>{
 const p=settledPool();p.swordOut=true;p.g.input.x=p.face;p.action('special',true);p.g.input.x=0;assert.equal(p.move.name,'twister');advance(p,5);
 const e={x:p.x+42,y:p.y,hp:60,phase:25,stun:0};p.enemies=[e];p.tick();assert.equal(p.g.p.hp,88);assert.equal(p.move,null);
 const r=settledPool();r.swordOut=true;r.begin('twister');advance(r,58);assert(r.begin('sway'));
 const s=settledPool();s.swordOut=true;s.action('special',true);assert.equal(s.move.name,'spin');
});

test('U9 renderer uses independently anchored 896×448 effect cells matching all 24 hero drawings and mirrored face',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const draws=[],scales=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),scale:(...args)=>scales.push(args),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  for(const face of [1,-1]){
   const p=settledPool(),d=manifest.moves.twister,seen=[];p.face=face;p.swordOut=true;p.wall.broken=true;p.begin('twister');
   for(let age=0;age<80;age++){p.tick();draws.length=scales.length=0;paintUnderwater(ctx,p.g,{});const i=underwaterAtlasFrame(p.pose,d),[hero,fx]=draws;assert.equal(draws.length,2);assert.equal(hero.url,'assets/reina/underwater/twister.png');assert.equal(fx.url,'assets/reina/underwater/twister-fx.png');
    assert.deepEqual(hero.args.slice(0,4),[i%4*448,Math.floor(i/4)*448,448,448]);assert.deepEqual(fx.args.slice(0,4),[i%4*896,Math.floor(i/4)*448,896,448]);
    assert.equal(hero.args[4],-hero.args[6]/2);assert(Math.abs(fx.args[4]+120*166/216)<1e-8);assert.equal(fx.args[5],-fx.args[7]/2);assert(scales.some(s=>s[0]===face&&s[1]===1));seen.push(i);
   }
   assert.deepEqual([...new Set(seen)],Array.from({length:24},(_,i)=>i));
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('U10 nonlethal hit cancels attack and charge, locks inputs for six flinch and twelve knockback drawings, preserves sword',()=>{
 for(const drawn of [false,true]){
  const p=settledPool();p.swordOut=drawn;
  p.begin('spin');p.takeHit({x:p.x+60,y:p.y-20});
  assert.equal(p.g.p.hp,100-u.enemyDamage);assert(!p.move);
  assert.deepEqual(p.holds,{});assert.equal(p.swordOut,drawn);
  assert.equal(p.fx.at(-1).type,'player-hit');
  assert(p.fx.at(-1).x>p.x&&p.fx.at(-1).y<p.y);
  const x=p.x,y=p.y,seen=[];
  for(let i=0;i<u.hurtFrames+u.knockbackFrames;i++){
   const kind=i<u.hurtFrames?'hurt':'knockback',q=p.pose;
   assert.equal(q.name,kind+(drawn?'':'-sheathed'));
   assert.equal(q.age,i<u.hurtFrames?i:i-u.hurtFrames);
   seen.push(underwaterAtlasFrame(q,manifest.moves[kind]));
   assert(!p.begin('dart'));p.g.input={x:-1,y:-1};p.action('jump',true);p.action('attack',true);p.action('special',true);
   assert.deepEqual(p.holds,{});assert.equal(p.face,1);p.tick();
  }
  assert.deepEqual(seen,[0,1,2,3,4,5,0,1,2,3,4,5,6,7,8,9,10,11]);
  assert(p.x<x&&p.y>y);assert(p.begin('sway'));
 }
});
test('U10 front/back relative to facing selects matching twelve-drawing KO, drifts and resets exactly once at 90 ticks',()=>{
 for(const face of [-1,1])for(const side of [-1,1])for(const drawn of [false,true]){
  const p=settledPool();p.x=650;p.face=face;p.swordOut=drawn;p.g.p.hp=1;let resets=0;
  p.g.reset=place=>{assert.equal(place,'underwater');resets++;};
  const name=side===1?'ko-back':'ko-front',start=p.x;
  p.takeHit({x:p.x+side*face*60,y:p.y});assert.equal(p.g.p.hp,0);
  assert.equal(p.ko.name,name);const seen=[];
  for(let n=0;n<u.koFade;n++){
   assert.equal(p.pose.name,name+(drawn?'':'-sheathed'));assert.equal(p.pose.age,n);
   seen.push(underwaterAtlasFrame(p.pose,manifest.moves[name]));
   p.action('jump',true);assert(!p.begin('combo'));assert.equal(p.takeHit({x:p.x+30,y:p.y}),false);
   assert.equal(resets,0);assert.equal(p.face,face);assert.equal(p.swordOut,drawn);p.tick();
  }
  assert.deepEqual([...new Set(seen)],Array.from({length:12},(_,i)=>i));assert.equal(resets,1);
  assert.equal(Math.sign(p.x-start),-side*face);assert(Math.abs(p.vx)<.2);
  assert(!p.fx.some(f=>f.type==='player-hit'));advance(p,4);assert.equal(resets,1);
 }
});
test('U10 KO drift respects wall, boundaries, and no pickup while defeated',()=>{
 for(const [x,attacker,expected] of [[880,820,886],[940,1000,934],[260,320,252],[1075,1015,1080]]){
  const p=settledPool();p.x=x;p.y=p.wall.y;p.g.p.hp=1;p.takeHit({x:attacker,y:p.y});
  advance(p,89);assert.equal(p.x,expected);assert(!p.treasure);assert.equal(p.g.resetPlace,undefined);
 }
});
test('U10 invulnerability blocks reaction and surfacing clears stale flinch',()=>{
 let p=settledPool();p.begin('sway');advance(p,2);
 assert.equal(p.takeHit({x:p.x+35,y:p.y}),false);assert.equal(p.g.p.hp,100);assert.equal(p.hurtUntil,0);assert.equal(p.fx.at(-1).type,'evade');
 p=settledPool();p.takeHit({x:p.x+50,y:p.y});assert.equal(p.pose.name,'hurt-sheathed');p.exit();p.enter();assert.equal(p.hurtUntil,0);assert.equal(p.pose.name,'enter');
});
test('U10 renderer draws synchronized hero/FX cells over both KO orientations and never substitutes sword-out art while sheathed',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();
  const draws=[],scales=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args}),scale:(x,y)=>scales.push([x,y])},{get:(o,k)=>o[k]||(()=>{})});
  for(const kind of ['hurt','knockback','ko-back','ko-front'])for(const face of [-1,1]){
   const p=settledPool();p.swordOut=true;p.face=face;p.g.p.hp=kind.startsWith('ko-')?1:100;
   p.takeHit({x:p.x+face*(kind==='ko-front'?-50:50),y:p.y});
   if(kind==='knockback')advance(p,u.hurtFrames);
   const duration=kind==='hurt'?u.hurtFrames:kind==='knockback'?u.knockbackFrames:u.koFade;
   const seen=[];
   for(let n=0;n<duration;n++){
    draws.length=scales.length=0;paintUnderwater(ctx,p.g,{});
    assert.equal(draws.length,2);const d=manifest.moves[kind],i=underwaterAtlasFrame(p.pose,d);
    assert(draws[0].url.endsWith('/'+d.file));assert(draws[1].url.endsWith('/'+d.fx));
    for(const {args} of draws)assert.deepEqual(args.slice(0,4),[i%6*448,Math.floor(i/6)*448,448,448]);
    assert(scales.some(([x,y])=>x===face&&y===1));seen.push(i);p.tick();
   }
   assert.deepEqual([...new Set(seen)],Array.from({length:manifest.moves[kind].frames},(_,i)=>i));
  }
  for(const kind of ['hurt','knockback','ko-back','ko-front']){
   const p=settledPool();p.g.p.hp=kind.startsWith('ko-')?1:100;
   p.takeHit({x:p.x+(kind==='ko-front'?-50:50),y:p.y});
   if(kind==='knockback')advance(p,u.hurtFrames);
   draws.length=0;paintUnderwater(ctx,p.g,{});
   assert(draws.length>0);assert(!draws.some(d=>d.url.endsWith('/'+kind+'.png')));
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('U11 draw, dedicated ready loop, and timed sheathe use all drawings in entry-relative order',()=>{
 for(const face of [-1,1]){
  const p=settledPool();p.face=face;p.frame=137;p.g.input.x=0;assert(p.begin('combo'));
  const draws=[];
  for(let n=0;n<u.drawFrames;n++){p.tick();assert.equal(p.pose.name,'draw');draws.push(drawFrame(p.pose));}
  assert.deepEqual(draws,[0,1,2,3,4,5]);assert(p.swordOut);
  advance(p,24);const ready=[];
  for(let n=0;n<96;n++){p.tick();assert.equal(p.pose.name,'ready');ready.push(drawFrame(p.pose));}
  assert.deepEqual([...new Set(ready)],Array.from({length:12},(_,i)=>i));assert.equal(ready[0],0);assert.deepEqual(ready,Array.from({length:96},(_,i)=>Math.floor((i+1)/8)%12));
  advance(p,u.readyFrames-96-1);assert.equal(p.pose.name,'ready');p.tick();
  const sheath=[];for(let n=0;n<u.sheatheFrames;n++){assert.equal(p.pose.name,'sheathe');sheath.push(drawFrame(p.pose));p.tick();}
  assert.deepEqual(sheath,[0,1,2,3,4,5]);assert(!p.swordOut);assert.equal(p.pose.name,'tread');assert(p.begin('combo'));assert.equal(p.pose.name,'draw');
 }
});
test('U11 a hit or new action during sheathing retains the blade state shown in the transition',()=>{
 for(const age of [0,1,2,3,4,5]){
  const p=settledPool();p.swordOut=true;p.startSheathe();advance(p,age);const drawn=age<u.sheatheCommitFrame;
  assert.equal(p.pose.name,'sheathe');p.takeHit({x:p.x+50,y:p.y});
  assert.equal(p.swordOut,drawn);assert.equal(p.pose.name,drawn?'hurt':'hurt-sheathed');
  const q=settledPool();q.swordOut=true;q.startSheathe();advance(q,age);assert(q.begin('combo'));
  assert.equal(q.swordOut,drawn);assert.equal(q.pose.name,drawn?'combo':'draw');
  const r=settledPool();r.swordOut=true;r.startSheathe();advance(r,age);r.action('shot',true);
  assert.equal(r.swordOut,drawn);assert.equal(r.pose.name,drawn?'shot-drawn':'shot');
 }
});
test('U11 sheathed reactions play actual dedicated frames, mirror correctly and keep the sword stowed',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();
  const draws=[],scales=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args}),scale:(x,y)=>scales.push([x,y])},{get:(o,k)=>o[k]||(()=>{})});
  for(const face of [-1,1])for(const kind of ['hurt','knockback','ko-back','ko-front']){
   const p=settledPool();p.face=face;p.g.p.hp=kind.startsWith('ko-')?1:100;
   p.takeHit({x:p.x+face*(kind==='ko-front'?-50:50),y:p.y});
   if(kind==='knockback')advance(p,u.hurtFrames);
   const name=kind+'-sheathed',duration=kind==='hurt'?u.hurtFrames:kind==='knockback'?u.knockbackFrames:u.koFade,seen=[];
   for(let n=0;n<duration;n++){
    assert.equal(p.pose.name,name);assert(!p.swordOut);draws.length=scales.length=0;paintUnderwater(ctx,p.g,{});
    const d=manifest.moves[name],i=drawFrame(p.pose);assert.equal(draws.length,2);
    assert(draws[0].url.endsWith('/'+d.file));assert(draws[1].url.endsWith('/'+d.fx));
    for(const {args} of draws)assert.deepEqual(args.slice(0,4),[i%6*448,Math.floor(i/6)*448,448,448]);
    assert(scales.some(([x,y])=>x===face&&y===1));seen.push(i);p.tick();
   }
   assert.deepEqual([...new Set(seen)],Array.from({length:manifest.moves[name].frames},(_,i)=>i));
  }
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});
test('U11 actual renderer uses matching six draw, twelve ready, and six sheathe cells instead of placeholder poses',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});
 global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const draws=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(image,...args)=>draws.push({url:image.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  const p=settledPool(),seen={draw:[],ready:[],sheathe:[]};
  const capture=name=>{
   assert.equal(p.pose.name,name);draws.length=0;paintUnderwater(ctx,p.g,{});
   const d=manifest.moves[name],i=drawFrame(p.pose);assert.equal(draws.length,2);
   assert(draws[0].url.endsWith('/'+d.file));assert(draws[1].url.endsWith('/'+d.fx));
   for(const {args} of draws)assert.deepEqual(args.slice(0,4),[i%6*448,Math.floor(i/6)*448,448,448]);
   seen[name].push(i);
  };
  p.begin('combo');for(let n=0;n<u.drawFrames;n++){p.tick();capture('draw');}
  advance(p,24);for(let n=0;n<96;n++){p.tick();capture('ready');}
  p.g.input.x=-1;p.tick();for(let n=0;n<u.sheatheFrames;n++){capture('sheathe');p.tick();}
  assert.deepEqual(seen.draw,[0,1,2,3,4,5]);assert.deepEqual([...new Set(seen.ready)],Array.from({length:12},(_,i)=>i));assert.deepEqual(seen.sheathe,[0,1,2,3,4,5]);
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});
test('U11 cumulative underwater manifest covers all 11 groups and both weapons states',()=>{
 const expected={idle:12,swim:12,stroke:12,surge:12,enter:12,exit:12,combo:36,rising:12,palm:12,'palm-drawn':12,shot:12,'shot-drawn':12,power:12,'power-drawn':12,dart:12,'dart-sheathed':12,sway:6,'sway-sheathed':6,spin:36,twister:24,hurt:6,knockback:12,'ko-back':12,'ko-front':12,draw:6,sheathe:6,ready:12,'hurt-sheathed':6,'knockback-sheathed':12,'ko-back-sheathed':12,'ko-front-sheathed':12};
 const files=new Set();let count=0;
 for(const [name,frames] of Object.entries(expected)){
  const d=manifest.moves[name];assert(d,name);assert.equal(d.frames,frames,name);assert(d.fx||d.fxPages,name);assert(!files.has(d.file),name);files.add(d.file);count+=frames;
  if(name.endsWith('-sheathed'))assert.equal(d.swordState,'sheathed');
 }
 assert.equal(count,396);assert.equal(Object.values(manifest.projectiles).reduce((a,d)=>a+d.frames,0),18);
});

// Sunmirror Lake motion-quality revision: these use the real pool clocks,
// real post-clamp displacement, and the actual atlas frame selector.
function openSwim(){const p=settledPool();p.zone={x0:30,x1:20000,surface:10,floor:2000};p.wall.broken=true;p.x=500;p.y=600;p.vx=p.vy=0;return p;}
test('distance-driven swim loop advances twelve drawings in order over 100px and never holds fewer than four ticks',()=>{
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');const ticks=[],distance=[],speeds={};let last=drawFrame(p.pose),start=p.x,prevFrame=p.frame,cycles=[];
 for(let i=0;i<400;i++){
  const x=p.x,f=drawFrame(p.pose);p.tick();const now=drawFrame(p.pose);(speeds[f]??=[]).push(p.x-x);
  if(now!==last){assert.equal(now,(last+1)%12);ticks.push(p.frame-prevFrame);assert(p.frame-prevFrame>=u.swimMinHold);distance.push(p.x-x);prevFrame=p.frame;last=now;if(now===0){cycles.push(p.x-start);start=p.x;}}
 }
 assert(cycles.length>=4);assert(cycles.slice(1).every(d=>Math.abs(d-u.swimCycleDistance)<2.5),JSON.stringify(cycles));
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 assert(Math.abs(mean(Object.values(speeds).flat())-u.swimSpeed)<.1);
 assert(mean(speeds[4])>mean(speeds[0])*1.25);assert(mean(speeds[9])>mean(speeds[7])*1.3);
});
test('distance cap also holds at high velocity, while a clamped stationary swimmer cannot cycle by the clock',()=>{
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');p.setSwimPosture('swim');const seq=[];
 for(let i=0;i<24;i++){p.vx=8;p.tick();seq.push(drawFrame(p.pose));}
 const changes=seq.flatMap((v,i)=>i>0&&v!==seq[i-1]?[i]:[]);
 assert(changes.length>=3);for(let i=1;i<changes.length;i++)assert(changes[i]-changes[i-1]>=u.swimMinHold);
 const q=openSwim();q.g.input.x=1;awaitPose(q,'swim');q.x=q.zone.x1-20;q.setSwimPosture('swim');advance(q,120);assert.equal(drawFrame(q.pose),0);
});
test('motion starts with the six upright-to-level drawings; stopping completes the cycle then uses six reverse posture drawings',()=>{
 const p=openSwim();assert.equal(p.pose.name,'tread');p.g.input.x=1;const start=[];p.tick();
 while(p.pose.name==='idle-to-swim'){start.push(drawFrame(p.pose));p.tick();}
 assert.deepEqual(start,[0,0,1,1,2,2,3,3,4,4,5,5]);assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
 while(drawFrame(p.pose)!==4)p.tick();p.g.input.x=0;let last=drawFrame(p.pose),sawGlide=false,stop=[];
 for(let i=0;i<150;i++){p.tick();if(p.pose.name==='swim'){const f=drawFrame(p.pose);if(f!==last){assert.equal(f,(last+1)%12);last=f;if(!f)sawGlide=true;}}else if(p.pose.name==='swim-to-idle'){assert(sawGlide);stop.push(drawFrame(p.pose));}else if(p.pose.name==='tread')break;}
 assert.deepEqual(stop,[0,0,1,1,2,2,3,3,4,4,5,5]);assert.equal(p.pose.name,'tread');
});
test('articulated bend sheets play every drawing in order and reverse before changing bearing',()=>{
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');advance(p,10);
 function sequence(name,reverse=false){
  awaitPose(p,name);const frames=[];
  while(p.pose.name===name){frames.push(drawFrame(p.pose));const v=p.swimRenderTransform(p.pose);assert.equal(Math.abs(v.face),1);assert.equal(v.tilt,0);p.tick();}
  assert.deepEqual(frames,Array.from({length:u.swimBendTicks},(_,i)=>reverse?5-Math.floor(i/2):Math.floor(i/2)));
 }
 p.g.input={x:1,y:-1};sequence('bend-up');assert.equal(p.pose.name,'swim-up');assert.equal(drawFrame(p.pose),0);
 advance(p,50);assert(p.swimAngle<0);const vu=p.swimRenderTransform(p.pose);assert(Math.abs(vu.tilt)<=u.swimResidualTilt);assert(vu.pivotX>0&&vu.pivotY<0);
 p.g.input={x:1,y:1};sequence('bend-up',true);sequence('bend-down');assert.equal(p.pose.name,'swim-down');assert.equal(drawFrame(p.pose),0);
 advance(p,45);assert(p.swimAngle>0);const vd=p.swimRenderTransform(p.pose);assert(Math.abs(vd.tilt)<=u.swimResidualTilt);assert(vd.pivotX>0&&vd.pivotY>0);
 p.g.input={x:1,y:0};sequence('bend-down',true);assert.equal(p.pose.name,'swim');
});
test('twelve real turn drawings brake through zero, keep full-width art and return to streamline in either direction',()=>{
 for(const initial of [-1,1]){
  const p=openSwim();p.face=initial;p.swimFacing=initial;p.g.input={x:initial,y:0};awaitPose(p,'swim');advance(p,18);
  p.g.input.x=-initial;awaitPose(p,'turn');
  const frames=[],velocities=[];
  for(let i=0;i<u.swimTurnTicks;i++){
   assert.equal(p.pose.name,'turn');frames.push(drawFrame(p.pose));velocities.push(p.vx);
   const v=p.swimRenderTransform(p.pose);assert.equal(v.face,initial);assert.equal(v.tilt,0);p.tick();
  }
  assert.deepEqual(frames,Array.from({length:24},(_,i)=>Math.floor(i/2)));
  assert(velocities[0]*initial>=0);assert.equal(Math.abs(velocities[11]),0);assert(velocities[23]*initial<0);
  assert.equal(p.swimFacing,-initial);assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
  assert.equal(p.swimRenderTransform({name:'combo',age:0}).face,-initial);
 }
});
test('new cruise, stroke and hostile speed preserve enemy advantage and original surge',()=>{
 assert.equal(u.swimSpeed,2);assert.equal(u.stroke,7);assert.equal(u.surge,19.8);
 assert(Math.abs(u.accel/(1-u.drag)-u.swimSpeed)<1e-9);assert(Math.abs(u.enemySpeed/2.5-2/1.26)<1e-9);
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');advance(p,160);assert(Math.abs(p.vx-u.swimSpeed)<.001);
});
test('idle, tread and ready hold eight ticks per drawing, wrap at 96 ticks and share the sheathed idle atlas',()=>{
 for(const name of ['idle','tread','ready']){
  const frames=Array.from({length:192},(_,age)=>drawFrame({name,age}));
  assert.deepEqual(frames,Array.from({length:192},(_,i)=>Math.floor(i/8)%12));
  assert.equal(manifest.moves[name].frameTicks,8);
 }
 assert.equal(manifest.moves.tread.file,manifest.moves.idle.file);
 assert.equal(manifest.moves.tread.fx,manifest.moves.idle.fx);
});
test('directional manifests supply matching body and effect cells, 12 draws for cycles/turn and 6 for bends',()=>{
 for(const name of ['swim-up','swim-down','turn','bend-up','bend-down']){
  const d=manifest.moves[name];assert(d);assert.equal(d.frames,name.startsWith('bend')?6:12);assert.equal(d.cols,6);
  assert(d.fx);for(const f of [d.file,d.fx])assert(fs.statSync(path.join(__dirname,'../dist/assets/reina/underwater',f)).size>1000);
 }
});
test('a mid-pull tap buffers until streamline; a charged surge returns to swim zero without visual restart',()=>{
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');while(p.swimDrawing!==4)p.tick();
 p.action('jump',true);p.tick();p.action('jump',false);assert.equal(p.pose.name,'swim');assert.equal(p.swimRequest.kind,'stroke');
 const remaining=[];while(p.pose.name==='swim'){remaining.push(drawFrame(p.pose));p.tick();}
 assert(remaining.includes(11));assert(remaining.includes(0));assert.equal(p.pose.name,'stroke');assert.equal(drawFrame(p.pose),0);
 advance(p,u.strokeFrames);assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
 while(p.swimDrawing!==5)p.tick();p.action('jump',true);advance(p,u.surgeCharge);p.action('jump',false);
 const charge=[];awaitPose(p,'surge','charge');while(p.pose.phase==='charge'){charge.push(drawFrame(p.pose));p.tick();}
 assert.deepEqual([...new Set(charge)],[0,1,2,3,4,5]);
 assert.equal(p.pose.phase,'release');advance(p,u.surgeGlide);assert.equal(p.pose.name,'swim');assert.equal(drawFrame(p.pose),0);
});
test('no independent painter bob: idle and ready are animated only by the atlas, just like swim and combat',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const p=openSwim(),draws=[],translations=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),translate:(x,y)=>translations.push([x,y]),drawImage:(im,...args)=>draws.push({url:im.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  function snap(){translations.length=draws.length=0;paintUnderwater(ctx,p.g,{});const pose=p.pose,hero=translations.find(v=>Math.abs(v[0]-p.x)<1e-6);
   assert(hero);assert.equal(hero[1],p.y);
   if(manifest.moves[pose.name]){const [b,f]=draws;assert.equal(b.url,'assets/reina/underwater/'+manifest.moves[pose.name].file);assert.equal(f.url,'assets/reina/underwater/'+manifest.moves[pose.name].fx);
    const index=({args:[x,y,w,h]})=>x/w+6*y/h;assert.equal(index(b),index(f));}
  }
  advance(p,7);snap();p.g.input.x=1;p.tick();assert.equal(p.pose.name,'idle-to-swim');
  for(let i=0;i<u.swimPostureFrames;i++){snap();p.tick();}assert.equal(p.pose.name,'swim');snap();
  p.g.input.x=0;awaitPose(p,'swim-to-idle');for(let i=0;i<u.swimPostureFrames;i++){snap();p.tick();}
  assert.equal(p.pose.name,'tread');snap();p.begin('shot');advance(p,3);snap();
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('releasing a short partial surge unwinds its tell toward glide before launching stroke',()=>{
 const p=openSwim();p.g.input.x=1;awaitPose(p,'swim');p.action('jump',true);awaitPose(p,'surge','charge');advance(p,7);
 assert(p.frame-p.holds.jump<u.surgeCharge);const at=drawFrame(p.pose);
 p.action('jump',false);const back=[];while(p.pose.phase==='charge-return'){back.push(drawFrame(p.pose));p.tick();}
 assert.equal(back[0],at);assert.equal(back.at(-1),0);assert(back.every((v,i)=>i===0||v<=back[i-1]));assert.equal(p.pose.name,'stroke');assert.equal(drawFrame(p.pose),0);
});

test('actual painter selects directional body and FX together and rotates only residual pitch about the chest',async()=>{
 const savedFetch=global.fetch,savedImage=global.Image;
 global.fetch=async()=>({ok:true,json:async()=>manifest});global.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
 try{
  await loadUnderwaterArt();const p=openSwim(),draws=[],rotations=[],scales=[],translations=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),translate:(x,y)=>translations.push([x,y]),scale:(x,y)=>scales.push([x,y]),rotate:a=>rotations.push(a),drawImage:(im,...args)=>draws.push({url:im.url,args})},{get:(o,k)=>o[k]||(()=>{})});
  function snap(name){assert.equal(p.pose.name,name);draws.length=rotations.length=scales.length=translations.length=0;paintUnderwater(ctx,p.g,{});
   const d=manifest.moves[name],index=drawFrame(p.pose),v=p.swimRenderTransform(p.pose);
   assert.equal(draws.length,2);assert.equal(draws[0].url,'assets/reina/underwater/'+d.file);assert.equal(draws[1].url,'assets/reina/underwater/'+d.fx);
   for(const {args} of draws)assert.deepEqual(args.slice(0,4),[index%6*448,Math.floor(index/6)*448,448,448]);
   assert(scales.some(([x,y])=>Math.abs(x)===1&&y===1));assert(rotations.every(a=>Math.abs(a)<=u.swimResidualTilt+1e-9));
   if(v.tilt){assert(translations.some(([x,y])=>x===v.pivotX&&y===v.pivotY));assert(translations.some(([x,y])=>x===-v.pivotX&&y===-v.pivotY));}
  }
  p.g.input={x:1,y:-1};awaitPose(p,'bend-up');snap('bend-up');awaitPose(p,'swim-up');advance(p,45);snap('swim-up');
  p.g.input={x:0,y:1};awaitPose(p,'bend-down');snap('bend-down');awaitPose(p,'swim-down');advance(p,45);snap('swim-down');
  p.g.input={x:-1,y:0};awaitPose(p,'turn');for(let i=0;i<u.swimTurnTicks;i++){snap('turn');p.tick();}
  assert.equal(p.pose.name,'swim');
 }finally{global.fetch=savedFetch;global.Image=savedImage;}
});

test('residual pitch still eases by fifteen percent when staying within a drawn direction',()=>{
 const p=openSwim();p.g.input={x:1,y:0};awaitPose(p,'swim');advance(p,10);
 const old=p.swimAngle;p.g.input.y=.2;p.tick();
 const expected=old+(Math.atan2(.2,1)-old)*u.swimAngleEase;
 assert(Math.abs(p.swimAngle-expected)<1e-9);
 advance(p,50);assert.equal(p.pose.name,'swim');assert(Math.abs(p.swimRenderTransform(p.pose).tilt)<=u.swimResidualTilt);
});
test('hits, attacks and surfacing discard an unfinished directional pose',()=>{
 for(const kind of ['attack','hurt','exit']){
  const p=openSwim();p.g.input={x:1,y:0};awaitPose(p,'swim');advance(p,12);
  p.g.input.x=-1;awaitPose(p,'turn');advance(p,4);
  if(kind==='attack')assert(p.begin('combo'));
  else if(kind==='hurt')assert(p.takeHit({x:p.x+40,y:p.y}));
  else p.exit();
  assert.equal(p.swimTurn,null);assert.equal(p.swimBend,null);assert.notEqual(p.pose.name,'turn');
 }
});
