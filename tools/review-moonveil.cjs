/* Actual game paint and tick functions, native Canvas adapter, no alternate
 * renderer. Install @napi-rs/canvas to run. Optionally record frames at 30 fps. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist');
const out=path.resolve(process.argv[2]||'moonveil-review');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode+'\nthis.api={Glade,paint,ASSETS,art,MOONVEIL_AREAS,loadPiranhaArt,loadUnderwaterArt,loadReinaStage1,loadMoonSpiritManifests,UNDERWATER,moonWillowPlacement,heroPlacement,moonWillowCameraShift,moonSpriteHorizontalBounds};',context);
const a=context.api;
async function initArt(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['moonveil','background','normal','fire','ice','storm','magnetic','earth','spirit','gems','marshProps','troll','dwarf','stoneFX'];
 async function load(form,key){
  const defs=a.ASSETS[form],d=defs?.[key];if(!d)return;
  if(a.art[form][key])return a.art[form][key];
  if(d.alias){const v=await load(form,d.alias);return a.art[form][key]=v;}
  const img=new context.Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=d.src;});
  return a.art[form][key]={...d,image:img};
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
  else{const q=a.heroPlacement(g,1120);bounds=a.moonSpriteHorizontalBounds(q.key,q.x,q.mirror,q.tilt??0);}
  const margin=Math.min(bounds[0]+shift,1120-bounds[1]-shift);
  worstWillowMargin=Math.min(worstWillowMargin,margin);
  assert(margin>=79.99,'Willow camera margin '+margin+' at '+g.frame);
 }
 const take=(g,label,save=false)=>{if(group1)checkWillow(g);a.paint(ctx,g);if(save)fs.writeFileSync(path.join(out,label+'.jpg'),c.toBuffer('image/jpeg',94));if(record)fs.writeFileSync(path.join(out,'frames','frame-'+String(n++).padStart(5,'0')+'.jpg'),c.toBuffer('image/jpeg',87));};
 const tick=(g,steps,label)=>{for(let i=0;i<steps;i++){g.tick();if(record&&i%2===0)take(g,label);}};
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
