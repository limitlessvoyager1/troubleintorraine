/* Actual game paint and tick functions, native Canvas adapter, no alternate
 * renderer. Install @napi-rs/canvas to run. Optionally record frames at 30 fps. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist');
const out=path.resolve(process.argv[2]||'moonveil-review');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={shadeStart,legacySpriteAsset,Glade,paint,ASSETS,art,MOONVEIL_AREAS,loadPiranhaArt,loadUnderwaterArt,loadReinaStage1,loadMoonSpiritManifests,UNDERWATER,moonWillowPlacement,moonWillowReleasePlacement,moonWillowCel,heroPlacement,moonWillowCameraShift,moonSpriteHorizontalBounds,spiritDamage,moonSpiritFrame,startSpiritMove,SPIRIT};',context);
const a=context.api;
async function initArt(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['moonveil','background','normal','fire','ice','storm','magnetic','earth','spirit','gems','marshProps','troll','dwarf','stoneFX'];
 async function load(form,key){
  const defs=a.ASSETS[form],d=defs?.[key];if(!d)return;
  if(a.art[form][key])return a.art[form][key];
  if(d.alias){const v=await load(form,d.alias);return a.art[form][key]=v;}
  const img=new context.Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=d.src;});
  return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 // All form cels and the real environment assets are decoded before drawing.
 for(const form of groups)await Promise.all(Object.keys(a.ASSETS[form]??{}).map(k=>load(form,k)));
}
async function main(){
 await initArt();await Promise.all([a.loadPiranhaArt(),a.loadUnderwaterArt(),a.loadReinaStage1(),a.loadMoonSpiritManifests()]);
 for(const f of ['normal','fire','ice','storm','magnetic','earth'])assert(a.art[f].stage1_idle_0&&a.art[f]['stage23_willow-swing_11'],'newest atlas not loaded '+f);
 const c=createCanvas(1120,630),ctx=c.getContext('2d'),summary=[],record=process.argv.includes('--record'),group1=process.argv.includes('--group1');let n=0,worstWillowMargin=Infinity;
 function checkWillow(g){
  if(g.ruins?.areaInfo.id!=='willow')return;
  const shift=a.moonWillowCameraShift(g),s=g.ruins.swing;
  let bounds;
  if(s){const q=a.moonWillowPlacement(g,s);bounds=q.attached?a.moonSpriteHorizontalBounds(q.asset,q.tip[0],q.mirror,q.tilt,...q.hand):a.moonSpriteHorizontalBounds(q.asset,q.x,q.mirror,0);}
  else if(g.ruins.willowRelease){const q=a.moonWillowReleasePlacement(g);bounds=a.moonSpriteHorizontalBounds(q.asset,q.x,q.mirror,q.tilt,q.asset.px,q.asset.footY??q.asset.py);}
  else{const q=a.heroPlacement(g,1120);bounds=a.moonSpriteHorizontalBounds(q.key,q.x,q.mirror,q.tilt??0);}
  const margin=Math.min(bounds[0]+shift,1120-bounds[1]-shift);
  worstWillowMargin=Math.min(worstWillowMargin,margin);
  assert(margin>=79.99,'Willow camera margin '+margin+' at '+g.frame);
 }
 const take=(g,label,save=false)=>{if(group1)checkWillow(g);a.paint(ctx,g);if(save)fs.writeFileSync(path.join(out,label+'.jpg'),c.toBuffer('image/jpeg',94));if(record)fs.writeFileSync(path.join(out,'frames','frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',87));};
 const tick=(g,steps,label)=>{for(let i=0;i<steps;i++){g.tick();if(record&&i%2===0)take(g,label);}};
 if(process.argv.includes('--shade')){
  const play=(area,form,ai='idle')=>new a.Glade({start:'moonveil',moonveilArea:area,gem:form,gemTime:'unlimited',heroHP:false,ai});
  const duel=(id,d,frames,form='normal',escape=false)=>{
   const g=play(3,form),r=g.ruins,p=g.p;
   for(let i=0;i<50;i++)g.tick();
   const x=510-d/2,y=r.ledgeTop(r.surfaceAt(g,x),x);
   Object.assign(p,{x:1120+x,y,floorY:y,face:1});
   const e=r.spawn(g,{x:x+d,type:'hollow',shade:true});e.spirit.born=-100;e.hp=144;
   const label=id+'-'+form;
   for(let i=0;i<frames;i++){
    if(i===18)a.shadeStart(g,e,id,id==='claw'?3:1);
    if(i<18)e.shade.next=g.frame+3;
    if(escape&&i>=90&&i%4===0&&r.shadeHold){g.actionInput('attack',true);g.actionInput('attack',false);}
    if(id==='wave'&&i===122)g.input.x=1;
    if(id==='shift'&&i===96)g.actionInput('attack',true);
    if(id==='shift'&&i===99)g.actionInput('attack',false);
    g.tick();
    if(i%2===0)take(g,label+'-'+i,[10,44,56,82,110,132,198,226].includes(i));
   }
   summary.push({label,hp:p.hp,enemy:e.hp,history:e.shade.history});console.log(label,n,p.hp,e.hp);
  };
  duel('claw',88,126);duel('shot',390,134,'ice');duel('wave',314,202);duel('shift',260,148,'fire');
  duel('grab',100,260,'storm');
  for(const f of ['normal','fire','ice','magnetic','earth'])duel('grab',100,152,f,true);
  const g=play(9,'normal','live');
  for(let i=0;i<310;i++){if(i===44)g.command('jump');g.tick();if(i%2===0)take(g,'cave-'+i,i===148||i===244);}
  summary.push({label:'cave',attacks:g.ruins.spirits.find(e=>e.shade)?.shade.history,frames:n});
  fs.writeFileSync(path.join(out,'shade.json'),JSON.stringify(summary,null,2));return;
 }
 if(['--willow-fix','--willow-apex','--willow-pendulum'].some(flag=>process.argv.includes(flag))){
  // Live Glade tick/paint, current atlas, all forms and both facings.
  // Natural reversals first with held input, then with no input, followed
  // by jump/release and landing. No art mock-up.
  const report=[];
  for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const face of [1,-1]){
   const g=new a.Glade({start:'moonveil',moonveilArea:3,gem:form,gemTime:'unlimited',heroHP:true,ai:'idle'}),r=g.ruins,branchX=face===1?360:670,x=branchX-face*34,y=r.ledgeTop(r.surfaceAt(g,x),x),label=form+'-'+(face===1?'right':'left');
   Object.assign(g.p,{x:1120+x,y,floorY:y,face});for(let i=0;i<60;i++)g.tick();
   const snap=(suffix)=>{checkWillow(g);a.paint(ctx,g);fs.writeFileSync(path.join(out,label+'-'+suffix+'.jpg'),c.toBuffer('image/jpeg',94));};
   const step=(steps,observe)=>{for(let i=0;i<steps;i++){g.tick();observe?.(i);checkWillow(g);if(record&&i%2===0)take(g,label);}};
   step(12);snap('idle');
   g.input.y=-1;step(1);g.input.y=0;g.input.x=face;
   const heldFrames=new Set();
   const observe=()=>{const q=a.moonWillowCel(g,r.swing);assert(q.asset===a.art[form]['stage23_'+q.name+'_'+q.i]);if(!q.grab)heldFrames.add(q.i);};
   step(24,observe);
   let previous=r.swing.angle,dir=0,flat=0;const peaks=[];
   const track=(input)=>{observe();const d=r.swing.angle-previous,sign=Math.sign(d);
    assert(Math.abs(d)<.09);flat=Math.abs(d)<1e-8?flat+1:0;assert(flat<=1,'no pause');
    if(dir&&sign&&dir!==sign){assert(Math.abs(previous)>.72&&Math.abs(d)<.015);peaks.push({angle:previous,tick:g.frame,input});snap('peak-'+peaks.length);}
    if(sign)dir=sign;previous=r.swing.angle;
   };
   step(80,()=>track(face));
   const heldPeaks=peaks.length;assert(heldPeaks>=2,'returns even with same direction held');
   g.input.x=0;step(86,()=>track(0));
   assert(peaks.length-heldPeaks>=2,'returns again with no input');
   assert(peaks.every((p,i)=>!i||p.angle*peaks[i-1].angle<0));
   assert.equal(heldFrames.size,12);snap('held');
   const before=a.moonWillowPlacement(g,r.swing);
   g.actionInput('jump',true);g.actionInput('jump',false);
   const first=a.moonWillowReleasePlacement(g);assert(first.asset===before.asset&&first.mirror===before.mirror&&first.tilt===before.tilt);
   assert(Math.abs(first.x-before.x)<.01&&Math.abs(first.y-before.y)<.01);
   snap('release-zero');
   const seen=new Set();let elapsed=0;
   while(r.willowRelease&&elapsed++<130){
    g.tick();checkWillow(g);
    if(r.willowRelease){const q=a.moonWillowReleasePlacement(g);assert(q.asset===a.art[form]['stage23_'+q.name+'_'+q.i]);seen.add(q.name+':'+q.i);}
    if(elapsed===14)snap('airborne');
    if(record&&elapsed%2===1)take(g,label);
   }
   assert(!r.willowRelease&&Math.abs(g.p.y-g.p.floorY)<.01,'landed after release');g.input.x=0;step(12);snap('landed');
   report.push({form,face,heldFrames:heldFrames.size,heldInputReversals:heldPeaks,neutralInputReversals:peaks.length-heldPeaks,peaks,releaseFrames:seen.size,releaseTicks:elapsed,exactReleaseCel:true,landed:true});
   console.log('PASS',label,'held cels',heldFrames.size,'release ticks',elapsed,'release source',first.name,first.i);
  }
  fs.writeFileSync(path.join(out,'willow-pendulum-review.json'),JSON.stringify({report,worstWillowMargin,recordedFrames:n},null,2));
  console.log('PASS',report.length,'natural pendulum and current-atlas release clips;',n,'recorded frames; minimum camera margin',worstWillowMargin);return;
 }
 if(process.argv.includes('--jump-check')){
  for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const face of [1,-1]){
   const g=new a.Glade({start:'moonveil',moonveilArea:4,gem:form,gemTime:'unlimited',heroHP:true,ai:'idle'});
   const r=g.ruins,x=560,y=r.ledgeTop(r.surfaceAt(g,x),x);
   Object.assign(g.p,{x:1120+x,y,floorY:y,face});
   const label=form+(face===1?'-single':'-double'),seen=new Set();let spins=0;
   for(let i=0;i<114;i++){
    if(i===14||face===-1&&i===34)g.command('jump');
    g.tick();const q=a.heroPlacement(g,1120);seen.add(q.pose);
    if(q.tuck!==undefined){assert.equal(q.pose,'stage23_jump_6');spins++;}
    if(i%2===0)take(g,label+'-'+i,[8,24,42,48,60,90].includes(i));
   }
   summary.push({label,spins,poses:[...seen]});console.log(label,spins,[...seen].filter(k=>!/^stage(1_idle|23_jump)_/.test(k)));
  }
  fs.writeFileSync(path.join(out,'jumps.json'),JSON.stringify(summary,null,2));return;
 }
 if(process.argv.includes('--second-review')){
  const make=(area,gem='normal',ai='idle')=>new a.Glade({start:'moonveil',moonveilArea:area,gem,gemTime:'unlimited',heroHP:true,ai});
  const press=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
  const clip=(g,label,steps,control,still=12)=>{
   const poses=new Set(),start=n;
   for(let i=0;i<steps;i++){
    control?.(g,i);g.tick();
    if(i%2)continue;
    if(!g.underwaterTest)poses.add(a.heroPlacement(g,1120).pose);
    if(record||i===still)take(g,label,i===still);
   }
   const names=[...new Set([...poses].map(p=>p.replace(/_\d+$/,'')))];
   if(label.endsWith('-jump')||label==='mirror')assert(!names.includes('aerial10'),label);
   if(label.endsWith('-fall'))assert(names.includes('stage23_knockdown')&&names.includes('stage23_getup'),label);
   if(label.endsWith('-hit'))assert(names.some(name=>name.startsWith('stage23_hurt-')),label);
   if(label.includes('-raft-'))assert(names.includes('stage23_raft')&&!names.some(n=>n.startsWith('rest')),label);
   summary.push({label,start,end:n,names,poses:[...poses]});console.log(label,n,...names);return names;
  };
  const right=g=>g.input.x=1;
  clip(make(0,'normal','live'),'ferry',160,right,132);
  const pool=make(2);clip(pool,'mirror',144,(g,i)=>{if(i===24)press(g,'attack');if(i===70)press(g,'jump');g.input.x=i>=70&&i<135?1:0;},96);
  const forms=['normal','fire','ice','storm','magnetic','earth'];
  for(const f of forms){
   const g=make(4,f);
   clip(g,f+'-steps',142,(g,i)=>{g.input.x=i<60?1:i<78?-1:i<86?0:i<126?1:0;g.input.run=i>=86&&i<126;},44);
   press(g,'jump');clip(g,f+'-jump',76,null,28);
   press(g,'attack');clip(g,f+'-strike',60,null,8);
   const h=make(4,f);for(let i=0;i<58;i++){right(h);h.tick();}h.input.x=0;
   h.applyDamage('hero',12,115,-1,'Spirit strike',0,'normal');
   clip(h,f+'-hit',36,null,4);
   h.applyDamage('hero',18,f==='earth'?860:550,-1,'Spirit gust',170,'normal');
   clip(h,f+'-fall',68,null,28);
  }
  clip(make(7),'silent-depths',276,(g,i)=>{g.input.x=i<165||i>208?1:-1;g.input.y=i<84?.45:i>160?-.36:0;},146);
  for(const area of [8,9])for(const f of forms){
   const g=make(area,f);
   clip(g,f+'-raft-'+area,area===8&&f==='normal'?192:74,null,46);
  }
  clip(make(10),'dock',164,(g,i)=>g.input.x=i<48?0:1,26);
  clip(make(11),'bridge',210,right,142);
  clip(make(12,'storm','live'),'spirits',184,(g,i)=>{g.input.x=i<68?1:0;if([72,96,120].includes(i))press(g,'attack');},112);
  fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(summary,null,2));return;
 }
 if(process.argv.includes('--supplement')){
  const make=(area,gem)=>new a.Glade({start:'moonveil',moonveilArea:area,gem,gemTime:'unlimited',heroHP:true,ai:'idle'});
  // Exact main video raft retakes: 78 frames per checkpoint including endpoints.
  for(const [area,label] of [[8,'rapids'],[9,'undercroft']]){
   const g=make(area,'normal'),r=g.ruins,x=430,y=r.ledgeTop(r.surfaceAt(g,x),x);Object.assign(g.p,{x:1120+x,y,floorY:y});
   for(let i=0;i<12;i++)g.tick();take(g,label+'-before',true);g.options.ai='live';
   for(let i=0;i<151;i++){g.tick();if(i%2===0)take(g,label);}
   take(g,label+'-after',true);
  }
  assert.equal(n,156);
  const g=make(6,'magnetic');for(let i=0;i<60;i++)g.tick();g.actionInput('unique',true);g.actionInput('unique',false);
  for(let i=0;i<150;i++){g.tick();if(i%2===0)take(g,'shrine');}
  for(const form of ['normal','fire','ice','storm','magnetic','earth']){
   const g=make(8,form);for(let i=0;i<45;i++)g.tick();
   for(const face of [1,-1]){g.p.face=face;for(let i=0;i<45;i++){g.ruins.raft.hazards=[];g.tick();const q=a.heroPlacement(g,1120);assert(q.pose.startsWith('stage23_raft_'),'current form balance pose '+form+' '+q.pose);assert(Math.abs(q.key.scale-166/216)<.001);if(i%2===0)take(g,'raft-'+form);}}
   console.log('PASS balance',form);
  }
  console.log('PASS shrine and six form balance preview',n);return;
 }
 if(process.argv.includes('--remaining')){
  const make=(area,gem='normal',x=72,ai='idle')=>{const g=new a.Glade({start:'moonveil',moonveilArea:area,gem,gemTime:'unlimited',heroHP:true,ai}),r=g.ruins;const y=r.ledgeTop(r.surfaceAt(g,x),x);Object.assign(g.p,{x:1120+x,y,floorY:y});return g;};
  const snap=(g,label)=>{take(g,label,true);summary.push({label,area:g.ruins.area,frame:g.frame,x:g.p.x-1120,y:g.p.y,pose:a.heroPlacement(g,1120).pose});};
  const advance=(g,n,control,label)=>{for(let i=0;i<n;i++){control?.(g,i);g.tick();if(record&&i%2===0)take(g,label);}};
  const press=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
  // Placement and atmospheric review. Every clip runs the actual game clock.
  for(const [area,x,label] of [[0,190,'landing'],[2,300,'mirror'],[3,330,'willow'],[5,135,'falls'],[8,430,'rapids'],[9,430,'undercroft'],[11,500,'bridge'],[12,270,'arena']]){
   const g=make(area,area===5?'ice':'normal',x,area===12?'live':'idle');for(let n=0;n<12;n++)g.tick();snap(g,label+'-before');
   if(area===3){g.input.y=-1;g.tick();g.input.y=0;g.input.x=1;advance(g,110,null,label);g.input.x=0;press(g,'jump');advance(g,35,null,label);}
   else if(area===5){advance(g,54,null,label);press(g,'unique');advance(g,100,null,label);}
   else if(area===8||area===9){g.options.ai='live';advance(g,151,null,label);}
   else if(area===2){advance(g,65,null,label);press(g,'jump');advance(g,35,g=>{g.input.x=1;},label);g.input.x=0;advance(g,48,null,label);}
   else{advance(g,90,g=>{g.input.x=area===12?0:.55;},label);g.input.x=0;advance(g,24,null,label);}
   snap(g,label+'-after');console.log('recorded',label,n);
  }
  {
   const g=new a.Glade({start:'moonveil',moonveilArea:7,gem:'normal',heroHP:true,ai:'live'});
   g.input.x=1;advance(g,180,()=>assert.equal(g.underwaterTest.enemies.length,0),'depths');take(g,'depths',true);
  }
  for(const type of ['fire','ice','storm','earth','hollow']){
   const g=make(4,'storm',435);for(let i=0;i<70;i++)g.tick();const e=g.ruins.spawn(g,{x:590,type});g.options.ai='idle';
   advance(g,a.SPIRIT.spawn+1,null,type);const started=a.startSpiritMove(g,e,'lob');assert(started);advance(g,Math.max(1,e.spirit.move.tell-5),null,type);snap(g,'spirit-'+type+'-tell');advance(g,28,null,type);snap(g,'spirit-'+type+'-attack');
   g.applyDamage(e,8,20,1,'Review hit',0,'normal');advance(g,8,null,type);snap(g,'spirit-'+type+'-hurt');
   g.applyDamage(e,e.hp*3,0,1,'Review defeat',0,'normal');advance(g,36,null,type);snap(g,'spirit-'+type+'-defeat');
   console.log('recorded spirit',type,n);
  }
  fs.writeFileSync(path.join(out,'groups-3-5-review.json'),JSON.stringify({summary,frames:n},null,2));console.log('PASS groups 3-5 live game review',n);return;
 }
 if(process.argv.includes('--group2')){
  // Group 2 checkpoint tour: staged initial spawn, followed by the real
  // game inputs and engine clock. No state edits after each clip starts.
  const make=(area,gem,x)=>{const g=new a.Glade({start:'moonveil',moonveilArea:area,gem,gemTime:'unlimited',heroHP:true,ai:area>=8?'live':'idle'}),r=g.ruins;if(x!==undefined){const y=r.ledgeTop(r.surfaceAt(g,x),x);Object.assign(g.p,{x:1120+x,y,floorY:y});}return g;};
  const note=(g,label)=>{a.paint(ctx,g);fs.writeFileSync(path.join(out,label+'.jpg'),c.toBuffer('image/jpeg',94));summary.push({label,area:g.ruins.area,frame:g.frame,x:g.p.x-1120,y:g.p.y,form:g.currentGem(),hp:g.p.hp});};
  const press=(g,k)=>{g.actionInput(k,true);g.actionInput(k,false);};
  const advance=(g,steps,control,label)=>{for(let i=0;i<steps;i++){control?.(g,i);g.tick();if(record&&i%2===0)take(g,label);}};
  const toward=(g,x)=>{const gap=x-(g.p.x-1120);g.input.x=Math.abs(gap)<9?0:Math.sign(gap)*Math.min(1,Math.abs(gap)/55+.25);};
  if(!process.argv.includes('--rafts-only')){
  // Walk through each burn, with separate before, fire and smoke frames.
  {
   const g=make(1,'fire',115),r=g.ruins;tick(g,60,'reeds');note(g,'reeds-before');press(g,'unique');tick(g,27,'reeds');note(g,'reeds-ignition');
   advance(g,100,g=>toward(g,440),'reeds');note(g,'reeds-cleared-left');
   advance(g,65,g=>toward(g,650),'reeds');press(g,'unique');tick(g,28,'reeds');note(g,'reeds-ignition-right');
   advance(g,114,g=>toward(g,940),'reeds');g.input.x=0;press(g,'unique');tick(g,27,'reeds');note(g,'reeds-final-ignition');tick(g,75,'reeds');note(g,'reeds-cleared');assert(r.burned.size===4);
  }
  if(process.argv.includes('--reeds-only')){fs.writeFileSync(path.join(out,'group2-review.json'),JSON.stringify(summary,null,2));console.log('PASS reeds retake;',n,'recorded frames');return;}
  {
   const g=make(5,'ice',130),r=g.ruins;tick(g,60,'falls');note(g,'falls-before');press(g,'unique');tick(g,41,'falls');note(g,'falls-spread');
   tick(g,55,'falls');note(g,'falls-frozen');
   advance(g,240,(g)=>{
    const p=g.p,x=p.x-1120;g.input.x=x<890?1:0;
    const s=r.solids(g).filter(s=>x>=s.left-.5&&x<=s.right+.5&&Math.abs(s.top-p.y)<3).sort((a,b)=>b.top-a.top)[0];
    const next=r.solids(g).filter(q=>q.left>x&&q.top>p.y-60).sort((a,b)=>a.left-b.left)[0];
    if(s&&next&&((s.right-x<39&&next.left>=s.right-18)||(next.left-x<26&&next.top>p.y+11)))press(g,'jump');
   },'falls');note(g,'falls-climb');
  }
  {
   const g=make(6,'magnetic',200),r=g.ruins;tick(g,70,'shrine');note(g,'shrine-before');press(g,'unique');tick(g,30,'shrine');note(g,'shrine-rising');tick(g,36,'shrine');note(g,'shrine-settled');
   // Cross the single bell, using ordinary jump and directional input.
   const hop=(x,steps)=>{press(g,'jump');advance(g,steps,(g,i)=>{toward(g,x);if(i===20)press(g,'jump');g.input.y=r.hang?-1:0;},'shrine');g.input.x=g.input.y=0;};
   hop(355,115);note(g,'shrine-stand-on-bell');assert(Math.abs(g.p.y-144)<.01,'bell contact');
   press(g,'unique');tick(g,70,'shrine');note(g,'shrine-gate');
   hop(565,125);note(g,'shrine-on-gate');assert(Math.abs(g.p.y-137)<.01,'gate contact');
   press(g,'unique');tick(g,70,'shrine');note(g,'shrine-second-bell');
   advance(g,45,g=>toward(g,650),'shrine');g.input.x=0;hop(824,125);note(g,'shrine-second-bell-contact');assert(Math.abs(g.p.y-144)<.01,'second bell contact');
  }
  }
  for(const [area,label] of [[8,'rapids'],[9,'undercroft']]){
   const g=make(area,'normal'),r=g.ruins;tick(g,58,label);note(g,label+'-water');
   let last=null;
   advance(g,475,(g,i)=>{
    const q=r.raft.hazards.find(q=>!q.hit&&q.x>g.p.x-1120-90&&q.x<g.p.x-1120+245);
    if(q&&q!==last&&q.type==='rock'){press(g,'jump');last=q;}
    g.input.y=q?.type==='log'?1:0;
    if(i===54)note(g,label+'-hazard');
    if(i===240)note(g,label+'-mid');
    if(i===389)note(g,label+'-moving');
   },label);note(g,label+'-end');
  }
  fs.writeFileSync(path.join(out,'group2-review.json'),JSON.stringify(summary,null,2));
  console.log('PASS Group 2 real game checkpoint tour;',summary.length,'review stills;',n,'recorded frames');
  return;
 }
 for(let i=0;i<a.MOONVEIL_AREAS.length;i++){
  const m=a.MOONVEIL_AREAS[i],g=new a.Glade({start:'moonveil',moonveilArea:i,gem:m.gem||'normal',gemTime:'unlimited',heroHP:true,ai:'live'});
  // Staged checkpoint captures use real inputs for the short action, with
  // the spawn anchor chosen to demonstrate each area within a compact film.
  let r=g.ruins;
  if(i===7){const p=g.underwaterTest;p.x=590;p.y=342;p.cameraX=130;p.transition=null;g.input.x=1;}
  else if(i===8||i===9){g.input.x=.25;r.time=20;}
  else if(i===0){Object.assign(g.p,{x:1120+260,y:r.floorHeight,floorY:r.floorHeight});g.input.x=1;}
  else if(i===1){Object.assign(g.p,{x:1120+295,y:r.floorHeight,floorY:r.floorHeight});g.input.x=1;}
  else if(i===2){Object.assign(g.p,{x:1120+288,y:-6,floorY:-6});g.input.x=0;}
  else if(i===3){Object.assign(g.p,{x:1120+360,y:r.floorHeight,floorY:r.floorHeight});g.input.y=-1;}
  else if(i===5||i===6){Object.assign(g.p,{x:1120+135,y:r.floorHeight,floorY:r.floorHeight});}
  else if(i===11){Object.assign(g.p,{x:1120+400,y:195,floorY:195});g.input.x=.5;}
  else{Object.assign(g.p,{x:1120+245,y:r.floorHeight,floorY:r.floorHeight});g.input.x=.6;}
  if(!g.underwaterTest&&!r.raft&&!r.swing){const x=g.p.x-1120,solid=r.surfaceAt(g,x);if(solid)g.p.y=g.p.floorY=r.ledgeTop(solid,x);}
  tick(g,24,m.id);take(g,String(i+1).padStart(2,'0')+'-'+m.id+'-a',true);
  if([1,5,6].includes(i))g.actionInput('unique',true);
  if(i===3){g.input.y=0;g.input.x=1;}
  if(i===7){g.input.x=1;g.actionInput('jump',true);}
  if(i===8||i===9){g.input.x=0;}
  tick(g,62,m.id);
  if(i===7)g.actionInput('jump',false);
  if(i===3)g.actionInput('jump',true);
  take(g,String(i+1).padStart(2,'0')+'-'+m.id+'-b',true);
  tick(g,48,m.id);take(g,String(i+1).padStart(2,'0')+'-'+m.id+'-c',true);
  summary.push({area:m.id,frame:g.frame,heroHP:g.p.hp,worldX:g.p.x,scene:g.ruins.area,spirits:r.spirits.length,underwater:!!g.underwaterTest});console.log('Rendered',m.id,g.frame,'HP',g.p.hp);
 }
 const swingReview=[];
 for(const form of ['normal','fire','ice','storm','magnetic','earth'])for(const face of [1,-1]){
  const g=new a.Glade({start:'moonveil',moonveilArea:3,gem:form,gemTime:'unlimited',heroHP:true,ai:'idle'});
  const r=g.ruins,x=360-face*34,y=r.ledgeTop(r.surfaceAt(g,x),x);
  Object.assign(g.p,{x:1120+x,y,floorY:y,face});r.protected=0;
  const label=form+'-'+(face===1?'right':'left');
  g.input.y=-1;tick(g,1,label);g.input.y=0;
  tick(g,24,label);assert(r.swing);
  let q=a.moonWillowPlacement(g,r.swing);assert(q.asset?.grip&&q.attached);
  take(g,'willow-'+label+'-grip',true);
  g.input.x=face;tick(g,49,label);q=a.moonWillowPlacement(g,r.swing);assert(q.asset?.grip&&q.attached);
  take(g,'willow-'+label+'-swing',true);
  g.actionInput('jump',true);assert(!r.swing);tick(g,28,label);
  g.actionInput('jump',false);tick(g,28,label);
  take(g,'willow-'+label+'-release',true);
  swingReview.push({form,face,art:q.asset?'manifest atlas':'fallback',holdFrame:q.i,grip:q.hand,anchor:q.tip,release:true});
 }
 fs.writeFileSync(path.join(out,'swing-review.json'),JSON.stringify(swingReview,null,2));
 console.log('PASS',swingReview.length,'form/facing swing recordings');
 if(group1){
  // Additional actual game-engine recordings cover both directions of the
  // light, the right edge of Willow Bend, and all spirit variants on their
  // intended river sections. Initial positions are QA checkpoint staging.
  const g=new a.Glade({start:'moonveil',moonveilArea:7,gem:'normal',gemTime:'unlimited',heroHP:true,ai:'live'}),d=g.underwaterTest;
  d.x=1180;d.y=335;d.cameraX=720;d.transition=null;g.input.x=-1;
  tick(g,45,'depths-left');take(g,'depths-left',true);
  g.input.x=1;tick(g,75,'depths-right');take(g,'depths-right',true);
  for(const face of [1,-1]){
   const g=new a.Glade({start:'moonveil',moonveilArea:3,gem:'normal',gemTime:'unlimited',heroHP:true,ai:'idle'}),r=g.ruins,x=922-face*30,y=r.ledgeTop(r.surfaceAt(g,x),x);
   Object.assign(g.p,{x:1120+x,y,floorY:y,face});g.input.y=-1;tick(g,1,'willow-right-edge');
   g.input.y=0;g.input.x=face;tick(g,73,'willow-right-edge');assert(r.swing);take(g,'willow-edge-'+face,true);
   g.actionInput('jump',true);tick(g,24,'willow-right-edge');
  }
  for(const [type,area,x] of [['hollow',0,590],['fire',1,390],['ice',2,815],['storm',4,875],['earth',4,530],['hollow',12,570],['ice',12,760],['earth',12,955],['storm',11,760],['hollow',8,720],['ice',9,720]]){
   const g=new a.Glade({start:'moonveil',moonveilArea:area,gem:'normal',gemTime:'unlimited',heroHP:true,ai:'live'}),r=g.ruins;
   // Trigger the same area spawn method as an ambush or boarding event.
   r.pending=[];const heroX=Math.min(765,x-145),floor=r.surfaceAt(g,heroX);
   if(floor)Object.assign(g.p,{x:1120+heroX,y:r.ledgeTop(floor,heroX),floorY:r.ledgeTop(floor,heroX)});
   const e=r.spawn(g,{type,x});e.spirit.born=g.frame-30;
   tick(g,42,'spirit-'+type+'-'+area);take(g,'spirit-'+type+'-'+area,true);tick(g,30,'spirit-'+type+'-'+area);
  }
  fs.writeFileSync(path.join(out,'group1-review.json'),JSON.stringify({worstWillowMargin,sections:summary.map(q=>q.area),spiritVariants:['hollow','fire','ice','storm','earth'],diveDirections:['left','right']},null,2));console.log('PASS Willow camera minimum margin',worstWillowMargin);
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));
 console.log('PASS',summary.length,'actual gameplay screens;',n,'recorded frames');
}
main().catch(e=>{console.error(e);process.exit(1)});
