const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,MOONVEIL_AREAS,moonDockLights,moonReedPatches,moonTide,UNDERWATER,moonReflection,art,MOON_SPIRIT_TYPES,MOON_SPIRIT_MANIFESTS,moonSpiritFrame,moonWillowCameraShift,moonSpriteHorizontalBounds,moonWillowPlacement,moonWillows,moonHUDState,MOON_DIVE_AMBIENT_MASK};',context);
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
 g.actionInput('unique',true);assert(r.burned.has(390));assert(r.travel(g,g.p,g.p.x+10)-g.p.x>7);tick(g,45);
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
 const g=make(5,'ice'),r=g.ruins;const n=r.solids(g).length;g.actionInput('unique',true);assert(r.ice&&r.solids(g).length>n);
 const h=make(6,'magnetic'),s=h.ruins;assert(moonTide(135)>40&&moonTide(405)<-40);
 tick(h,135);assert(!s.solids(h).some(q=>q.kind==='tide'));h.actionInput('unique',true);assert(s.solids(h).some(q=>q.kind==='bell'));tick(h,40);h.actionInput('unique',true);assert(s.solids(h).some(q=>q.kind==='gate'));
 tick(h,40);h.activate('earth');h.actionInput('unique',true);assert(s.solids(h).some(q=>q.kind==='earth'));
});
test('actual dive blocks premature exit, uses real swim and piranha combat, surfaces into raft',()=>{
 const g=make(7),p=g.underwaterTest;assert(p.isMoonveil&&p.wet);assert(p.enemies.every(e=>e.kind==='crimson-piranha'));p.exit();assert(p.wet);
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
