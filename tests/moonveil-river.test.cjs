const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,MOONVEIL_AREAS,moonDockLights,moonReedPatches,moonTide,UNDERWATER,moonReflection,art,MOON_SPIRIT_TYPES,MOON_SPIRIT_MANIFESTS,moonSpiritFrame,moonWillowCameraShift,moonSpriteHorizontalBounds,moonWillowPlacement,moonWillowReleasePlacement,moonWillowCel,moonWillowReady,moonWillowAsset,moonSwingAdvance,moonSwingFrame,moonWillowMatte,moonWillows,moonHUDState,MOON_DIVE_AMBIENT_MASK,moonReedAge,moonReedCleared,moonFreezeFront,moonIceSteps,moonMetalSteps,moonMetalProgress,moonRaftDeck,MOON_REED_BURN,MOON_FREEZE_TICKS,MOON_METAL_RISE,moonSpaceSpirits,MOONVEIL_ART,reinaRestPose,moonBoardUpdate,spiritDamage,updateSpirit,enemyHeight,enemyRadius};',context);
const {Glade,MOONVEIL_AREAS,moonDockLights,moonReedPatches,moonTide,UNDERWATER}=context.api;
const make=(area,gem='normal',ai='live')=>new Glade({start:'moonveil',moonveilArea:area,gem,gemTime:'unlimited',ai,heroHP:true});
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick()};
const place=(g,x,y=g.ruins.ledgeTop(g.ruins.surfaceAt(g,x)||{top:g.ruins.floorHeight},x))=>{Object.assign(g.p,{x:1120+x,y,floorY:y,vy:0,recoil:0,speed:0});};
test('all thirteen checkpoints initialize with actual game state and tick safely',()=>{
 assert.equal(MOONVEIL_AREAS.length,13);
 for(let i=0;i<MOONVEIL_AREAS.length;i++){const g=make(i);assert(g.ruins.moonveil);assert.equal(g.ruins.area,i);tick(g,75);assert(Number.isFinite(g.p.x));assert(Number.isFinite(g.p.hp));}
});
test('lanterns extinguish in sequence as actual enemy spirits approach',()=>{
 const g=make(0);let r=g.ruins;assert.equal(r.off,0);place(g,480);tick(g,42);assert(r.off>0&&r.off<moonDockLights.length);assert(r.spirits.length>=1);
 tick(g,220);assert.equal(r.off,moonDockLights.length);assert(r.spirits[0].spirit);
});
test('reeds slow walking, fire burns patches, storm electrifies water and reveals enemies',()=>{
 const g=make(1,'fire');let r=g.ruins;place(g,390);assert(r.travel(g,g.p,g.p.x+10)-g.p.x<6);
 g.actionInput('unique',true);assert(r.burned.has(390));assert(r.travel(g,g.p,g.p.x+10)-g.p.x<6);tick(g,62);assert(r.travel(g,g.p,g.p.x+10)-g.p.x>7);
 g.activate('storm');g.actionInput('unique',true);assert(r.electrified>g.frame);tick(g,40);assert(r.spirits.length>0);
});
test('Mirror pools have physically solid reflection-only platforms and delayed surfacing',()=>{
 const g=make(2),r=g.ruins;assert(r.solids(g).some(s=>s.kind==='reflection'));place(g,475,6);tick(g,30);
 assert(r.pending.some(q=>q.seen!==null&&!q.fired));tick(g,65);assert(r.spirits.length>0);
});
test('willow grab swings and jump releases with actual player velocity',()=>{
 const g=make(3);place(g,360);g.input.y=-1;tick(g,1);assert(g.ruins.swing);g.input.x=1;tick(g,45);assert(g.p.x>1480);
 g.actionInput('jump',true);assert(!g.ruins.swing);assert(g.p.vy>0);
});
test('Ice opens new footholds; shrine tide exposes paths and forms raise physical platforms',()=>{
 const g=make(5,'ice'),r=g.ruins;const n=r.solids(g).length;g.actionInput('unique',true);assert(r.ice&&r.solids(g).length===n);tick(g,88);assert(r.solids(g).length===n+4);
 const h=make(6,'magnetic'),s=h.ruins;assert(moonTide(135)>40&&moonTide(405)<-40);
 tick(h,135);assert(!s.solids(h).some(q=>q.kind==='tide'));h.actionInput('unique',true);assert(!s.solids(h).some(q=>q.kind==='bell'));tick(h,60);assert(s.solids(h).some(q=>q.kind==='bell'));h.actionInput('unique',true);assert(!s.solids(h).some(q=>q.kind==='gate'));tick(h,60);assert(s.solids(h).some(q=>q.kind==='gate'));
 tick(h,40);h.activate('earth');h.actionInput('unique',true);assert(s.solids(h).some(q=>q.kind==='earth'));
});
test('actual dive blocks premature exit, uses the swim engine without predators, surfaces into raft',()=>{
 const g=make(7),p=g.underwaterTest;assert(p.isMoonveil&&p.wet);assert.equal(p.enemies.length,0);p.exit();assert(p.wet);
 g.input.x=1;tick(g,40);assert(p.x>120);g.input.x=0;p.x=1900;p.y=100;g.input.y=-1;tick(g,100);assert(!g.underwaterTest);assert.equal(g.ruins.area,8);
});
test('raft scrolls, hazards advance and the two timed courses flow into landing',()=>{
 const g=make(8,'normal','idle'),r=g.ruins;tick(g,70);assert(r.raft.travel>400);assert(r.raft.hazards.length);
 const hx=r.raft.hazards[0].x;tick(g,10);assert(r.raft.hazards[0].x<hx);
 tick(g,1060);assert.equal(g.ruins.area,9);tick(g,780);assert.equal(g.ruins.area,10);
});
test('all non-special exits connect in order and boss clearing is reserved',()=>{
 for(const i of [0,1,2,3,4,5,6,10,11]){
  const g=make(i,'normal','idle'),r=g.ruins;place(g,1065,i===5?212:i===11?195:r.floorHeight);tick(g,1);assert.equal(g.ruins.area,i+1,'exit '+i);
 }
 const g=make(12,'normal','idle');tick(g,1);assert(g.ruins.done);
});
test('all environment plates are shipped at native viewport resolution and checkpoint selector is wired',()=>{
 for(const a of MOONVEIL_AREAS){const f=path.join(dist,'assets/moonveil-river',a.id+'.webp');assert(fs.statSync(f).size>50000);assert.equal(fs.readFileSync(f, {encoding:null}).subarray(8,12).toString(),'WEBP');}
 assert(html.includes('moonveil-checkpoint')&&html.includes('moonveilArea')&&html.includes('moonveil-river.js'));
});
test('connected route is traversable with ordinary movement, jumps, form ability, swimming and raft timing',()=>{
 const g=make(0,'normal','idle');
 const seen=new Set([g.ruins.area]);let lastArea=g.ruins.area,frames=0;
 while(!g.ruins.done&&frames++<12000){
  const r=g.ruins,area=r.area,p=g.p,x=p.x-1120;
  if(area!==lastArea){lastArea=area;seen.add(area);g.input.y=0;}
  g.input.x=1;
  if(g.underwaterTest){
   const u=g.underwaterTest;
   g.input.y=u.x>1860?-1:0;
  }else if(r.raft){g.input.x=0;g.input.y=1;}
  else if(area===12){g.input.x=0;g.input.y=0;}
  else{
   g.input.y=0;
   if(area===6&&!r.earth){g.activate('earth');g.actionInput('unique',true);}
   if(area===5&&!r.ice){g.activate('ice');g.actionInput('unique',true);}
   if([2,5,6,11].includes(area)){
    const s=r.solids(g).filter(s=>x>=s.left-.5&&x<=s.right+.5&&Math.abs(s.top-p.y)<3).sort((a,b)=>b.top-a.top)[0];
    const next=r.solids(g).filter(q=>q.left>x&&q.top>p.y-60).sort((a,b)=>a.left-b.left)[0];
    if(s&&next&&((s.right-x<39&&next.left>=s.right-18)||(next.left-x<26&&next.top>p.y+11))){
     g.actionInput('jump',true);g.actionInput('jump',false);
    }
   }
  }
  g.tick();
 }
 assert.equal(g.ruins.area,12,'stuck at '+g.ruins.area+' x='+g.p.x+' y='+g.p.y+' frames='+frames);assert.equal(seen.size,13);
 assert(g.ruins.done);
});
test('ground calibration follows the foreground contour, including sloping banks and bridge steps',()=>{
 for(const i of [0,1,3,4,10,11,12]){
  const g=make(i,'normal','idle'),r=g.ruins;
  const s=r.surfaceAt(g,400);place(g,400,r.ledgeTop(s,400));
  g.input.x=1;
  for(let n=0;n<42;n++){
   g.tick();const x=g.p.x-1120,ground=r.surfaceAt(g,x);
   assert(ground);assert(Math.abs(g.p.y-r.ledgeTop(ground,x))<.8,'ground gap at '+i+' x='+x);
  }
 }
});
test('all six forms have distinct twelve-frame grab and swing sheets and per-frame grip anchors',()=>{
 for(const f of ['normal','fire','ice','storm','magnetic','earth']){
  const dir=path.join(dist,'assets/reina',f),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  for(const name of ['willow-grab','willow-swing']){
   const q=m.moves[name];assert(q);assert.equal(q.frames,12);assert.equal(q.grip.length,12);assert.equal(q.footY.length,12);assert(fs.statSync(path.join(dir,q.file)).size>100000);
   for(const [x,y] of q.grip)assert(x>4&&x<444&&y>4&&y<444);
  }
  for(const face of [-1,1]){
   const g=make(3,f,'idle');place(g,360-face*35);g.p.face=face;g.input.y=-1;tick(g,1);
   assert(g.ruins.swing);assert.equal(g.ruins.swing.face,face);
   g.input.y=0;g.input.x=face;tick(g,65);assert(g.ruins.swing);assert(g.p.y>g.p.floorY);
   const x=g.p.x;g.actionInput('jump',true);assert(!g.ruins.swing);assert(g.p.vy>0);tick(g,4);assert(g.p.x!==x);
  }
 }
});

test('Group 1: willow camera keeps the full swing drawing in frame at both edges for every form and direction',()=>{
 const a=context.api;
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const g=make(3,form,'idle'),m=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json')));
  a.art[form]||={};
  for(const name of ['willow-grab','willow-swing'])for(let i=0;i<12;i++){
   const d=m.moves[name];a.art[form]['stage23_'+name+'_'+i]={image:{width:448,height:448},scale:166/216,px:224,py:432,footY:d.footY[i],grip:d.grip[i]};
  }
  for(const face of [-1,1])for(const branch of [a.moonWillows[0],a.moonWillows[2]])for(const angle of [-1.05,0,1.05]){
   g.ruins.swing={branch,angle,face,started:g.frame-24,fromX:branch.x,fromY:495};
   for(let i=0;i<12;i++){
    const q=a.moonWillowPlacement(g,g.ruins.swing),shift=a.moonWillowCameraShift(g),[l,r]=a.moonSpriteHorizontalBounds(q.asset,q.tip[0],q.mirror,q.tilt,...q.hand);
    assert(l+shift>=79.999&&r+shift<=1040.001,form+' '+face+' '+angle+' '+i+' '+(l+shift)+' '+(r+shift));
    g.frame+=3;
   }
  }
  delete a.art[form];
 }
 const g=make(3,'normal','idle');place(g,36);assert(a.moonWillowCameraShift(g)>0);
 place(g,1065);assert(a.moonWillowCameraShift(g)<0);
 assert.equal(a.moonWillowCameraShift(make(2)),0);
});
test('Group 1: shared HUD reports section 8/13 and the actual HP and special resource',()=>{
 const a=context.api,g=make(7),d=g.underwaterTest;
 d.energy=37;g.p.hp=g.p.max/2;
 const h=a.moonHUDState(g,d);
 assert.equal(h.section,8);assert.equal(h.total,13);assert.equal(h.form,'normal');assert.equal(h.hp,.5);assert.equal(h.special,.37);
 const land=make(1,'storm');land.p.stormEnergy=28;assert.equal(a.moonHUDState(land).special,.28);
 assert(a.MOON_DIVE_AMBIENT_MASK<.75&&a.MOON_DIVE_AMBIENT_MASK>.4);
 const m=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/underwater/manifest.json')));
 assert.equal(m.headHeightTarget,29);assert.equal(Object.getPrototypeOf(Object.getPrototypeOf(d)).constructor.name,'UnderwaterPool');
});
test('Group 1: five Moonveil-only spirit manifests provide twelve advancing frames at constant scale',()=>{
 const a=context.api,g=make(0),old=make(0);old.ruins=null;
 a.art.moonveil={};
 try{
  for(const type of a.MOON_SPIRIT_TYPES){
   const dir=path.join(dist,'assets','moonveil-'+type+'-spirit'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
   assert.equal(m.moves.idle.frames,12);assert.equal(m.moves.idle.cols,6);assert.equal(m.grounded,false);
   const file=fs.readFileSync(path.join(dir,m.moves.idle.file));
   assert.equal(file.readUInt32BE(16),m.cell[0]*6);assert.equal(file.readUInt32BE(20),m.cell[1]*2);
   a.MOON_SPIRIT_MANIFESTS[type]=m;a.art.moonveil['spiritIdle_'+type]={image:{width:m.cell[0]*6,height:m.cell[1]*2}};
   const spirit={type,born:0};const coords=new Set();
   for(let i=0;i<12;i++){g.visualFrame=i*5;const q=a.moonSpiritFrame(g,spirit);coords.add(q.sx+','+q.sy);assert.equal(q.scale,132/m.idleHeight);}
   g.visualFrame=60;assert.equal(a.moonSpiritFrame(g,spirit).sx,0);assert.equal(a.moonSpiritFrame(g,spirit).sy,0);assert.equal(coords.size,12);
   assert.equal(a.moonSpiritFrame(old,spirit),null);
  }
 } finally {delete a.art.moonveil;for(const type of a.MOON_SPIRIT_TYPES)delete a.MOON_SPIRIT_MANIFESTS[type];}
});

test('Group 2: ignition progresses only on locally affected patches and the cleared state is permanent',()=>{
 const a=context.api,g=make(1,'fire','idle'),r=g.ruins,q=moonReedPatches[1],far=moonReedPatches[3];
 place(g,q.x);g.actionInput('unique',true);assert.equal(a.moonReedAge(r,q),0);assert(!a.moonReedCleared(r,q));assert(!r.burned.has(far.x));
 tick(g,a.MOON_REED_BURN-1);assert(!a.moonReedCleared(r,q));assert(r.travel(g,g.p,g.p.x+10)-g.p.x<6);
 tick(g,1);assert(a.moonReedCleared(r,q));assert(r.flash.text.includes('PATH OPEN'));assert(r.travel(g,g.p,g.p.x+10)-g.p.x>7);
 tick(g,240);assert(a.moonReedCleared(r,q));assert(!a.moonReedCleared(r,far));
 place(g,far.x);g.actionInput('unique',true);tick(g,a.MOON_REED_BURN);assert(a.moonReedCleared(r,far));
});
test('Group 2: freezing front enables each physical step only after the ice reaches its surface',()=>{
 const a=context.api,g=make(5,'ice','idle'),r=g.ruins;g.actionInput('unique',true);
 assert.equal(a.moonFreezeFront(r),0);
 for(let i=0;i<a.MOON_FREEZE_TICKS;i++){
  tick(g,1);const front=a.moonFreezeFront(r);
  for(const q of a.moonIceSteps)assert.equal(r.solids(g).includes(q),front>=477-q.top+28);
 }
 assert.equal(a.moonFreezeFront(r),630);assert.equal(r.solids(g).filter(q=>q.kind==='ice').length,4);
 assert(r.flash.text.includes('FALLS FROZEN'));
});
test('Group 2: Magnetic lifts one bell at a time, and solid support appears only at the settled bronze crown above high tide',()=>{
 const a=context.api,g=make(6,'magnetic','idle'),r=g.ruins;
 tick(g,135);assert(r.tide>40);g.actionInput('unique',true);
 assert.equal(r.metal,1);assert.equal(a.moonMetalProgress(r,0),0);
 tick(g,30);assert(a.moonMetalProgress(r,0)>.4&&a.moonMetalProgress(r,0)<.6);assert(!r.solids(g).some(q=>q.kind==='bell'));
 tick(g,30);const bells=r.solids(g).filter(q=>q.kind==='bell');assert.equal(bells.length,1);assert(477-bells[0].top<460-52);
 const crown=bells[0],x=(crown.left+crown.right)/2;place(g,200,-16);
 g.actionInput('jump',true);g.actionInput('jump',false);
 for(let i=0;i<115;i++){const gap=x-(g.p.x-1120);g.input.x=Math.abs(gap)<9?0:Math.sign(gap)*Math.min(1,Math.abs(gap)/55+.25);if(i===20){g.actionInput('jump',true);g.actionInput('jump',false);}g.input.y=r.hang?-1:0;tick(g,1);}
 g.input.x=g.input.y=0;assert(Math.abs(g.p.y-crown.top)<.01);assert(g.p.x-1120>crown.left&&g.p.x-1120<crown.right);
 g.actionInput('unique',true);tick(g,60);assert.equal(r.solids(g).filter(q=>q.kind==='bell').length,1);assert(r.solids(g).some(q=>q.kind==='gate'));
 g.actionInput('unique',true);tick(g,60);assert.equal(r.solids(g).filter(q=>q.kind==='bell').length,2);
});
test('Group 2: both moving rafts keep Reina on the tilted deck, carry her with it, and preserve jump physics',()=>{
 const a=context.api;
 for(const area of [8,9]){
  const g=make(area,'normal','idle'),r=g.ruins,raft=r.raft,origin=g.p.x;
  let tilt=0,bob=0;g.input.x=.4;
  for(let i=0;i<48;i++){
   tick(g,1);tilt=Math.max(tilt,Math.abs(raft.angle));bob=Math.max(bob,Math.abs(raft.top-25));
   assert(Math.abs(g.p.y-a.moonRaftDeck(raft,g.p.x-1120))<.02,'deck contact '+area+' at '+i+' gap '+(g.p.y-a.moonRaftDeck(raft,g.p.x-1120)));
  }
  assert(g.p.x>origin&&tilt>.01&&bob>2);const x=g.p.x;g.input.x=0;
  g.actionInput('jump',true);g.actionInput('jump',false);tick(g,10);assert(g.p.y>a.moonRaftDeck(raft,g.p.x-1120)+20);
  tick(g,125);assert(Math.abs(g.p.y-a.moonRaftDeck(raft,g.p.x-1120))<.02,JSON.stringify({area,y:g.p.y,deck:a.moonRaftDeck(raft,g.p.x-1120),vy:g.p.vy,x:g.p.x,hazards:raft.hazards,stagger:g.p.stagger,frame:g.frame}));
  assert(raft.travel>0&&Math.abs(g.p.x-x)<160);
 }
});
test('Group 2: new game background variants are packaged with original native-sized WebP plates',()=>{
 for(const f of ['reeds-channel','falls-frozen','rapids-channel','undercroft-channel']){
  const b=fs.readFileSync(path.join(dist,'assets/moonveil-river',f+'.webp'));assert(b.length>50000);assert.equal(b.subarray(8,12).toString(),'WEBP');
 }
 const rock=fs.readFileSync(path.join(dist,'assets/moonveil-river/river-boulder.webp'));assert(rock.length>10000&&rock.subarray(8,12).toString()==='WEBP');
});


test('willow continuity: all six forms keep their current atlas from the exact held cel through release and landing, facing both ways',()=>{
 const a=context.api;
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const m=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json')));const row=a.art[form]={};
  for(const name of ['willow-grab','willow-swing'])for(let i=0;i<12;i++){
   const d=m.moves[name];row['stage23_'+name+'_'+i]={form,name,i,image:{width:448,height:448},scale:166/216,px:224,py:432,footY:d.footY[i],grip:d.grip[i]};
  }
  try {
   assert(a.moonWillowReady(form));
   for(const face of [-1,1]){
    const g=make(3,form,'idle'),r=g.ruins;place(g,360-face*34);g.p.face=face;g.input.y=-1;tick(g,1);g.input.y=0;g.input.x=face;
    const seen=new Set();
    for(let j=0;j<151;j++){
     if(j===75)g.input.x=-face;
     tick(g,1);const pose=a.moonWillowCel(g,r.swing);
     assert(pose.asset&&pose.asset.form===form&&pose.asset.scale===166/216);
     if(!pose.grab)seen.add(pose.i);
    }
    assert.equal(seen.size,12,'full swing loop');
    const before=a.moonWillowPlacement(g,r.swing);
    g.actionInput('jump',true);g.actionInput('jump',false);
    assert(!r.swing&&r.willowRelease&&g.p.vy>0);
    const release=a.moonWillowReleasePlacement(g);
    assert.equal(release.asset,before.asset,'release begins with the exact held drawing');
    assert.equal(release.mirror,before.mirror);assert.equal(release.tilt,before.tilt);
    assert(Math.abs(release.x-before.x)<.001&&Math.abs(release.y-before.y)<.001,'no position pop');
    const frames=new Set();
    for(let j=0;j<150&&r.willowRelease;j++){
     const q=a.moonWillowReleasePlacement(g);
     assert(q.asset&&q.asset.form===form&&q.asset.scale===166/216);
     assert(['willow-grab','willow-swing'].includes(q.name));
     if(q.name==='willow-grab')frames.add(q.i);
     const shift=a.moonWillowCameraShift(g),[l,h]=a.moonSpriteHorizontalBounds(q.asset,q.x,q.mirror,q.tilt,q.asset.px,q.asset.footY);
     assert(l+shift>=79.999&&h+shift<=1040.001);
     tick(g,1);
    }
    assert(!r.willowRelease&&Math.abs(g.p.y-g.p.floorY)<.01,'returns to ordinary locomotion on landing');
    assert(frames.size>=10,'reverse grab drawings advance across the flight');
   }
  }finally{delete a.art[form];}
 }
});
test('willow never substitutes a different form or a legacy pose on a missing atlas frame',()=>{
 const a=context.api,g=make(3,'normal','idle');const row=a.art.normal={idle:{legacy:true}},other=a.art.fire={};
 try{
  for(const name of ['willow-grab','willow-swing'])for(let i=0;i<12;i++){
   row['stage23_'+name+'_'+i]={form:'normal',name,i,px:224,py:432,footY:419,grip:[270,205],scale:166/216};
   other['stage23_'+name+'_'+i]={form:'fire',name,i};
  }
  const k='stage23_willow-swing_6',expected=row[k];delete row[k];assert(!a.moonWillowReady('normal'));
  const q=a.moonWillowAsset('normal','willow-swing',6);assert(q.asset.form==='normal'&&q.asset.name==='willow-swing'&&q.asset.i!==6);
  place(g,360);g.input.y=-1;tick(g,1);assert(!g.ruins.swing);assert(g.ruins.flash.text.includes('LOADING'));
  row[k]=expected;g.input.y=0;tick(g,1);g.input.y=-1;tick(g,1);assert(g.ruins.swing);
 }finally{delete a.art.normal;delete a.art.fire;}
});

test('a rejected air dodge cannot drop the release renderer back to the legacy sprite',()=>{
 const g=make(3,'normal','idle'),r=g.ruins;place(g,360);g.input.y=-1;tick(g,1);g.input.y=0;g.input.x=1;tick(g,55);
 g.actionInput('jump',true);g.actionInput('jump',false);assert(r.willowRelease);
 tick(g,8);g.actionInput('dodge',true);g.actionInput('dodge',false);tick(g,1);
 assert(!g.p.move&&r.willowRelease,'no new move was accepted; preserve current release');
});


test('willow naturally reverses at each apex without opposite input or forced release, all forms and facings',()=>{
 const a=context.api;
 for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const face of [-1,1])for(const input of [0,face]){
  const g=make(3,form,'idle'),r=g.ruins;
  place(g,670-face*34);g.p.face=face;g.input.y=-1;tick(g,1);g.input.y=0;g.input.x=input;
  tick(g,24);assert(r.swing);
  let last=r.swing.angle,dir=0,prevCel=a.moonWillowCel(g,r.swing).i,flat=0;
  const peaks=[],cels=new Set([prevCel]);
  for(let j=0;j<340;j++){
   tick(g,1);assert(r.swing&&!r.willowRelease,'never auto-releases');
   const q=r.swing,d=q.angle-last,newDir=Math.sign(d);
   assert(Math.abs(q.angle)<=1.050001,'bounded swing');
   assert(Math.abs(d)<.09,'no position jump');
   if(Math.abs(d)<1e-8)flat++;else flat=0;
   assert(flat<=1,'never waits at the apex');
   if(newDir&&dir&&newDir!==dir){
    peaks.push(last);assert(Math.abs(last)>.72,'a genuine high turning point');
    assert(Math.abs(d)<.015,'smooth reversal, not a bounce');
   }
   if(newDir)dir=newDir;last=q.angle;
   const cel=a.moonWillowCel(g,q).i;
   assert((cel-prevCel+12)%12<=1,'no skipped or rapidly alternating drawings');
   cels.add(cel);prevCel=cel;
  }
  assert(peaks.length>=7,form+' '+face+' '+input+' reversal count '+peaks.length);
  assert(peaks.every((p,i)=>!i||p*peaks[i-1]<0),'opposite peaks alternate');
  assert.equal(cels.size,12);
  // Releasing during the return uses the real (inward) angular momentum.
  const s=r.swing,v=s.velocity,angle=s.angle,pose=a.moonWillowPlacement(g,s);
  g.actionInput('jump',true);g.actionInput('jump',false);
  assert(!r.swing&&r.willowRelease);
  assert(Math.abs(g.p.recoil-Math.cos(angle)*v*420)<.001);
  assert.equal(a.moonWillowReleasePlacement(g).i,pose.i);
 }
});
test('even at the exact former mechanical limit, held outward input cannot pin the willow',()=>{
 const a=context.api;
 for(const side of [-1,1])for(const input of [0,side]){
  const s={angle:side*1.05,velocity:side*.075,poseTravel:0};
  for(let i=0;i<8;i++){
   const angle=s.angle;a.moonSwingAdvance(s,input);
   assert(side*(s.angle-angle)<0,'gravity takes the willow inward immediately');
   assert(side*s.velocity<0);
  }
  assert(s.poseTravel>.1);
 }
});
test('Normal willow matte discards pale translucent backdrop pixels but keeps opaque and colored art',()=>{
 const a=context.api,w=11,h=1,d=new Uint8ClampedArray(w*h*4);
 const values=[[219,205,202,232],[201,191,188,102],[210,170,150,255],[100,76,65,233],[227,222,220,255],[216,212,210,224],[0,0,0,0],[0,0,0,0],[120,85,180,130],[32,40,60,76],[201,188,187,180]];
 for(let i=0;i<w;i++)d.set(values[i],i*4);
 a.moonWillowMatte(d,w,h);
 assert(d[3]<15&&d[7]<10,'pale backdrop attenuated');
 assert.equal(d[11],255);assert.equal(d[15],233);assert.equal(d[19],255);
 assert(d[23]>=180,'silver edge next to its opaque core retained');
 assert.equal(d[35],130);assert.equal(d[39],76);
 assert(d[43]<20,'pale fringe attenuated');
});

test('Moonveil Group 3 bridge follows continuous painted deck instead of loose slabs',()=>{
 const g=make(11,'normal','idle'),r=g.ruins;
 assert.equal(r.solids(g).length,1);assert.equal(r.solids(g)[0].kind,'ground');
 const deck=x=>r.ledgeTop(r.solids(g)[0],x);
 assert(deck(250)>deck(75));assert(Math.abs(deck(550)-194)<8);
});
test('live Moonveil encounters only use spirits and the clearing waits for all three',()=>{
 for(let i=0;i<13;i++){
  const g=make(i),r=g.ruins;
  assert(r.pending.every(q=>!q.creature&&context.api.MOON_SPIRIT_TYPES.includes(q.type)));
  assert.equal(r.spawn(g,{x:575,type:'hollow',creature:'heron-king'}),null);
  if(i===7){tick(g,120);assert.equal(g.underwaterTest.enemies.length,0);}
  if(r.raft){tick(g,125);assert.equal(r.spirits.length,1);assert(!r.spirits[0].moonBoard);assert(r.spirits.every(e=>e.spirit&&!e.moonCreature));}
 }
 assert(!Object.keys(context.api.MOONVEIL_ART).some(k=>k.startsWith('creature_')));
 const g=make(12),r=g.ruins;tick(g,105);assert.equal(r.spirits.length,3);assert(!r.done);
 for(const e of r.spirits){assert(!r.done);assert(g.applyDamage(e,9999,0,1,'Test strike',0,'normal'));tick(g,1);}
 assert(r.done);
});
test('Moonveil spirit spacing respects both edges and immune text preserves the hint',()=>{
 const g=make(8,'storm','idle'),r=g.ruins;tick(g,50);
 const e=r.spawn(g,{x:930,type:'storm'});tick(g,45);
 for(const x of [r.raft.x-225,r.raft.x+225,r.raft.x]){
  g.p.x=1120+x;e.x=g.p.x;e.y=g.p.y;
  context.api.moonSpaceSpirits(g);assert(Math.abs(e.x-g.p.x)>=72);assert(Math.abs(e.x-1120-r.raft.x)<=235);
 }
 const old=r.flash;assert(r.immune(g,'lightning',e));assert.equal(r.flash,old);
 assert(g.effects.some(f=>f.label==='IMMUNE'&&f.x===e.x&&f.life===30));
});
test('Boarding follows a single playable arc and splashes at the moving raft deck',()=>{
 const g=make(8,'normal','idle'),r=g.ruins;tick(g,50);const e=r.spawn(g,{x:930,type:'hollow'});
 assert(e.moonBoard);const initial=e.x;tick(g,20);assert(e.x<initial&&e.y>40);
 assert(!g.visibleEnemies().includes(e));tick(g,24);
 assert(!e.moonBoard&&r.boardSplashes.length===1);assert(g.visibleEnemies().includes(e));
 assert(Math.abs(e.y-context.api.moonRaftDeck(r.raft,e.x-1120))<35);
});
test('Moonveil spirit damage shows a short gold number above the target',()=>{
 const g=make(4,'normal','idle'),r=g.ruins,e=r.spawn(g,{x:530,type:'hollow'});tick(g,80);
 assert(g.applyDamage(e,12,0,1,'Test strike',0,'normal'));assert(g.effects.some(f=>f.kind==='number'&&f.amount===12&&f.which==='spirit'&&f.life===30&&f.y>e.y+132));
});
test('all six forms keep their own raft artwork',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const dir=path.join(dist,'assets','reina',form),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  assert.equal(m.moves['raft'].frames,12);assert(fs.existsSync(path.join(dir,'raft.png')));
 }
});

test('Reina starts on contact, turns in phase, then completes her step',()=>{
 const gait=vm.runInContext('reinaStage1Frame',context),g={p:{distance:477,face:1},frame:1,visualFrame:1};
 const pose=key=>gait(g,'normal',key);
 assert.equal(pose('walk0'),'stage1_walk_0');
 g.p.distance+=84*166/216*.53;g.frame+=4;g.p.face=-1;
 assert.equal(pose('walk1'),'stage1_walk_3');
 let seen=[];for(let i=0;i<9;i++){g.frame++;seen.push(pose('idle'));}
 assert(seen.includes('stage1_walk_6'));assert.match(seen.at(-1),/^stage1_idle/);
 assert.equal(pose('run0'),'stage1_run_0');
 g.frame+=4;g.p.distance+=120*166/216*.51;assert.equal(pose('run1'),'stage1_run_3');
});
test('All six forms supply calibrated first jumps, combos and standard hit reactions',()=>{
 const impact=vm.runInContext('reinaImpactFrame',context);
 for(const [form,hits] of Object.entries({normal:5,fire:3,ice:4,storm:6,magnetic:3,earth:5})){
  const dir=path.join(dist,'assets/reina',form),moves=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).moves;
  assert.equal(moves.combo.frames,hits*6);assert.equal(moves.walk.ankleSpan,84);assert.equal(moves.run.ankleSpan,120);
  for(const name of ['jump','combo','hurt-leg','hurt-torso','stagger','knockdown','getup','raft'])assert(fs.existsSync(path.join(dir,moves[name].file)));
  const g=make(4,form,'idle');tick(g,60);
  g.applyDamage('hero',12,115,-1,'Spirit strike',0,'normal');
  assert.match(impact(g,null),/^stage23_hurt-/);
  assert.equal(impact(g,{air:true,age:4}),'stage23_knockdown_1');
  g.p.down=g.frame+6;assert.equal(impact(g,{rise:.5}),'stage23_getup_6');
 }
});
test('Riverside holds the balance pose until Reina walks off the moored deck',()=>{
 const g=make(10,'normal','idle');assert(g.ruins.onDock(g.p));assert.equal(g.p.floorY,15);
 for(let i=0;i<250;i++){g.tick();assert.equal(context.api.reinaRestPose(g,'normal'),null);}
 place(g,625);assert(!g.ruins.onDock(g.p));
});

test('Every combo link selects its own six drawings with the strike inside the active window',()=>{
 const select=vm.runInContext('reinaStage23Frame',context),art=context.api.art;
 const earth=vm.runInContext('EARTH_COMBO',context),remote=vm.runInContext('KUGUTSU.hits',context);
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const saved=art[form];
  const moves=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json'))).moves;
  try{
   art[form]={stage23Moves:moves};
   for(let i=0;i<moves.combo.frames/6;i++){
    const first=form==='earth'?earth[i].start:form==='magnetic'?remote[i].start:7;
    const move={id:'combo',form,start:0,def:{windows:[{first,last:first+3}],length:first+15}};
    if(form==='earth'){move.index=i;move.def.windows=[];}
    else if(form==='magnetic')move.remote={step:i,since:0};
    else move.comboIndex=i;
    const key=frame=>select({p:{move},frame},form,'idle');
    assert.equal(key(0),'stage23_combo_'+i*6,form+' tell '+i);
    assert.equal(key(first),'stage23_combo_'+(i*6+2),form+' strike '+i);
    assert.equal(key(70),'stage23_combo_'+(i*6+5),form+' recovery '+i);
   }
  }finally{art[form]=saved;}
 }
});
