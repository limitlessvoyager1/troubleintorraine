const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),storage=new Map(),context={Math:Object.create(Math),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(code.split("const $=q=>")[0]+'\nthis.api={Glade,W,heroGroundSlope,heroSlopeShift,REINA_SLOPE,REINA_STANDING_HEIGHT};',context);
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
