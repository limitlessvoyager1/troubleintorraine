const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),storage=new Map(),context={Math:Object.create(Math),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={Glade,W,heroGroundSlope,heroSlopeShift,REINA_SLOPE,REINA_STANDING_HEIGHT,reinaSlopePose,reinaStage1Frame,heroPlacement,art};',context);
const a=context.api;
function room(opt){const g=new a.Glade({...opt,ai:'idle',heroHP:false,trollHP:false});for(let i=0;i<3;i++)g.tick();return g;}
// Walk the level floor the way travel() does and stand Reina on it.
function stand(g,x){const p=g.p;p.x=x;p.y=600;p.vy=0;g.ruins.floor(g,p,p.y);p.y=p.floorY;return p;}
test('slope under Reina matches the ground she stands on, and leaves her position untouched',()=>{
 const g=room({start:'mines',minesArea:1}),p=stand(g,a.W+850),before={x:p.x,y:p.y,floorY:p.floorY,vy:p.vy};
 const s=a.heroGroundSlope(g);
 const h=x=>{stand(g,x);return g.p.floorY;};
 const truth=(h(a.W+880)-h(a.W+820))/60;stand(g,before.x);
 assert(Math.abs(s-truth)<.08,`measured ${s}, ground ${truth}`);assert(Math.abs(s)>.3,'Rootway root slope is steep');
 assert.deepEqual({x:p.x,y:p.y,floorY:p.floorY,vy:p.vy},before);
});
test('Frostspire rooms slope; flat rooms, ledge edges, jumps and rafts read as flat',()=>{
 let g=room({start:'frost',frostArea:7});stand(g,a.W+500);assert(Math.abs(a.heroGroundSlope(g))>.02);
 g.p.y+=40;assert.equal(a.heroGroundSlope(g),0,'airborne');
 g=room({start:'factory',factoryArea:0});stand(g,a.W+500);assert.equal(a.heroGroundSlope(g),0);
 g=room({start:'entry',gladeStart:'entry'});assert.equal(a.heroGroundSlope(g),0,'no level floor');
});
test('feet are moved onto the slope, the upper body is not',()=>{
 const s=.4,hip=a.REINA_STANDING_HEIGHT*a.REINA_SLOPE.hip;
 assert.equal(a.heroSlopeShift(s,20,0),-8,'uphill foot (ground higher) is raised');
 assert.equal(a.heroSlopeShift(s,-20,0),8,'downhill foot is lowered');
 assert.equal(Math.abs(a.heroSlopeShift(s,20,hip+5)),0,'torso, sword arm and head stay as drawn');
 assert.equal(a.heroSlopeShift(s,-30,60,true),12,'a body lying down follows the slope completely');
});
const forms=['normal','fire','ice','storm','magnetic','earth'],moves=['idle','walk','run'];
function installCels(form){
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina',form,'manifest.json')));
 a.art[form]={};
 for(const move of [...moves,...moves.flatMap(m=>[m+'-up',m+'-down'])]){
  const d=manifest.moves[move];
  for(let i=0;i<12;i++)a.art[form]['stage1_'+move+'_'+i]={image:{width:448,height:448},exact:true,scale:166/216,px:224,py:d.slopeAnchor??432,support:[[224,d.slopeAnchor??432]],slope:d.slope};
 }
 return manifest;
}
test('all six slope atlases exist, have twelve cels, and use the prescribed pivot and slope direction',()=>{
 for(const form of forms){
  const manifest=installCels(form);
  for(const move of moves)for(const dir of ['up','down']){
   const d=manifest.moves[move+'-'+dir];
   assert.equal(d.frames,12);assert.equal(d.cols,6);assert.equal(d.loop,true);
   assert.equal(d.slope,dir==='up'?20:-20);assert.equal(d.slopeAnchor,400);
   assert(fs.statSync(path.join(dist,'assets/reina',form,d.file)).size>1000);
  }
 }
});
test('every form selects uphill/downhill idle, walk and run at the same stride phase and aligns to the actual slope',()=>{
 for(const form of forms){
  installCels(form);
  const g=room({start:'mines',minesArea:1,gem:form,gemTime:'unlimited'}),p=stand(g,a.W+850);
  const slope=a.heroGroundSlope(g);assert(Math.abs(slope)>.3);
  for(const face of [-1,1]){
   p.face=face;const dir=slope*face>0?'up':'down';
   for(const motion of moves)for(const i of [0,3,6,11]){
    const result=a.reinaSlopePose(g,form,'stage1_'+motion+'_'+i);
    assert.equal(result.pose,'stage1_'+motion+'-'+dir+'_'+i,form);
    const drawn=a.art[form][result.pose].slope*Math.PI/180*face;
    assert(Math.abs(drawn-result.tilt-Math.atan(slope))<1e-9);
   }
  }
 }
});
test('flat, gentle, missing art, airborne and non-locomotion states keep their existing poses',()=>{
 installCels('normal');
 const g=room({start:'mines',minesArea:1}),p=stand(g,a.W+850),flat='stage1_walk_6';
 const originalFloor=g.ruins.floor;
 for(const slope of [0,Math.tan(7*Math.PI/180)]){
  g.ruins.floor=(_g,actor)=>{actor.floorY=20+(actor.x-(a.W+850))*slope;};p.y=p.floorY=20;
  assert.equal(a.reinaSlopePose(g,'normal',flat),null);
 }
 g.ruins.floor=originalFloor;stand(g,a.W+850);
 assert(a.reinaSlopePose(g,'normal',flat));
 p.y+=30;assert.equal(a.reinaSlopePose(g,'normal',flat),null);stand(g,a.W+850);
 p.move={id:'combo'};assert.equal(a.reinaSlopePose(g,'normal',flat),null);p.move=null;
 assert.equal(a.reinaSlopePose(g,'normal','stage23_jump_6'),null);
 g.input.guard=true;assert.equal(a.reinaSlopePose(g,'normal',flat),null);g.input.guard=false;
 delete a.art.normal[a.reinaSlopePose(g,'normal',flat).pose];assert.equal(a.reinaSlopePose(g,'normal',flat),null);
});
test('game slope placement anchors at ground and does not apply the leg shear again',()=>{
 installCels('normal');
 const g=room({start:'mines',minesArea:1}),p=stand(g,a.W+850);p.speed=0;p.move=null;
 const place=a.heroPlacement(g,0);
 assert.equal(place.slopeArt,true);assert.equal(place.placedY,place.y);
 assert.match(place.pose,/^stage1_idle-(?:up|down)_/);
 assert.match(html,/placement\.slopeArt\?draw\(target\):slopeWarp/);
 assert.match(html,/if\(reinaSlopeMove\(move\)\)asset\.slope=def\.slope/);
 assert.match(html,/!swordInHand&&!embeddedSword\)sprite\(c,sword/);
});
test('real Frostspire movement crosses the 8-degree boundary in both directions in every form',()=>{
 for(const form of forms){
  installCels(form);
  for(const face of [-1,1]){
   const g=room({start:'frost',frostArea:7,gem:form,gemTime:'unlimited'});
   const p=stand(g,a.W+(face>0?540:720));p.face=face;
   g.input.x=face;g.input.run=false;
   let flat=false,incline=false,last=null;
   for(let i=0;i<95;i++){
    g.tick();const place=a.heroPlacement(g,0);
    if(!/^stage1_walk/.test(place.pose))continue;
    flat||=!place.slopeArt;incline||=Boolean(place.slopeArt);
    const phase=Number(place.pose.split('_').at(-1));
    if(last!==null)assert((phase-last+12)%12<=2,'stride phase is continuous at terrain transitions');
    last=phase;
    if(flat&&incline)break;
   }
   assert(flat&&incline,form+' crosses slope threshold facing '+face);
  }
 }
});
