const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dir,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const ctx={Math:Object.create(Math)};
const {Glade,shadeStart,shadeBlight,shadeChoose,shadeActive,shadeMeter,shadeGround,spiritUntouchable}=vm.runInNewContext(script.split('const $=q=>')[0]+';({Glade,shadeStart,shadeBlight,shadeChoose,shadeActive,shadeMeter,shadeGround,spiritUntouchable})',ctx);
function tick(g,n){while(n--)g.tick()}
function setup(d=100,gem='normal'){
 const g=new Glade({start:'moonveil',moonveilArea:3,gem,gemTime:'unlimited',heroHP:false,ai:'idle'}),r=g.ruins;
 tick(g,50);const x=345,y=r.ledgeTop(r.surfaceAt(g,x),x);
 Object.assign(g.p,{x:x+1120,y,floorY:y,face:1});
 const e=r.spawn(g,{type:'hollow',shade:true,x:x+d});e.spirit.born=-100;e.hp=120;
 return {g,e,p:g.p,r};
}
test('Shade appears naturally on Willow Bend and boards the cave raft',()=>{
 for(const area of [3,9]){
  const g=new Glade({start:'moonveil',moonveilArea:area,ai:'live',heroHP:true});
  if(area===3)g.input.x=1;tick(g,180);
  const e=g.ruins.spirits.find(e=>e.shade);assert(e);assert(e.shade.history.length);assert(!e.moonBoard);
 }
});
test('claws can chain three times and heal only on real unguarded contact',()=>{
 for(const [roll,count] of [[.29,3],[.31,1]]){
  const {g,e,p}=setup(84);ctx.Math.random=()=>roll;shadeStart(g,e,'claw');ctx.Math.random=Math.random;
  const hp=p.hp;tick(g,77);assert.equal(e.hp,120+4*count);assert.equal(p.hp,hp-12*count);
  if(count===3)assert(p.down>g.frame);
 }
 for(const guard of [true,false]){
  const {g,e,p}=setup();shadeStart(g,e,'claw',1);if(guard)g.input.guard=true;else p.x-=180;
  tick(g,30);assert.equal(e.hp,120);
 }
});
test('blight reduces all five stats, refreshing without stacking, then restores caps without undoing hits',()=>{
 const {g,e,p,r}=setup(320,'storm');const max=p.max;shadeStart(g,e,'wave');tick(g,78);
 assert(shadeActive(g));assert.equal(p.max,Math.floor(max*.75));assert.equal(p.stormEnergy,70);
 const x=p.x;assert.equal(r.travel(g,p,x+10),x+8);
 const hp=p.hp;g.applyDamage('hero',8,0,1,'test',0,'normal');assert.equal(p.hp,hp-10);
 g.applyDamage(e,40,0,1,'test',0,'normal');assert.equal(e.hp,90); // Normal form does full damage
 shadeBlight(g);assert.equal(p.max,Math.floor(max*.75));r.spirits=[];
 tick(g,719);assert(shadeActive(g));tick(g,1);assert.equal(p.max,max);assert.equal(p.hp,max-26);assert.equal(p.stormEnergy,100);
});
test('Soul Leech drains six pulses, ignores blocking and knocks down on release',()=>{
 const {g,e,p,r}=setup();g.input.guard=true;const hp=p.hp;shadeStart(g,e,'grab');tick(g,36);assert(r.shadeHold);
 tick(g,179);assert(!r.shadeHold);assert.equal(e.hp,144);assert.equal(p.hp,hp-30);assert(Math.abs(p.shadeEnergy-60)<.01);assert(p.down>g.frame);
});
test('leech can be dodged or escaped with eight distinct presses in every form',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const {g,e,r,p}=setup(100,form);shadeStart(g,e,'grab');tick(g,40);assert(r.shadeHold,form);
  for(let i=0;i<8;i++){g.actionInput('attack',true);g.actionInput('attack',false);}
  tick(g,13);assert(!r.shadeHold);assert(p.down<=g.frame);assert.equal(e.hp,120);
 }
 const {g,e,r}=setup();shadeStart(g,e,'grab');tick(g,26);g.command('jump');tick(g,20);assert(!r.shadeHold);
});
test('dark shot travels before hitting, shift is invulnerable only in shadow and reappears nearby',()=>{
 const {g,e,p}=setup(300);const hp=p.hp;shadeStart(g,e,'shot');tick(g,34);assert.equal(e.shade.clouds.length,1);assert.equal(p.hp,hp);
 tick(g,40);assert.equal(p.hp,hp-18);
 shadeStart(g,e,'shift');tick(g,23);assert(spiritUntouchable(e,g.frame));assert(!g.applyDamage(e,100,0,1,'test',0,'fire'));
 tick(g,25);assert(Math.abs(p.x-e.x)<=120);assert(g.applyDamage(e,10,0,1,'test',0,'fire'));assert.equal(e.hp,110); // no fire weakness
});
test('Shade AI punishes guard, uses distance and respects cooldowns',()=>{
 const {g,e}=setup();g.input.guard=true;assert.equal(shadeChoose(g,e,90),'grab');
 e.shade.ready.grab=999;assert.equal(shadeChoose(g,e,90),'claw');
 assert.equal(shadeChoose(g,e,320),'wave');e.shade.ready.wave=999;assert.equal(shadeChoose(g,e,320),'shot');
 assert.equal(shadeChoose(g,e,690),'shift');
});
test('full hold takes 40% of each form’s energy and a cartwheel avoids capture',()=>{
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  const {g,e,p}=setup(100,form),[key,max]=shadeMeter(form);
  p[key]=max;shadeStart(g,e,'grab');tick(g,215);
  assert(Math.abs(p[key]-max*.6)<.01,form+' '+p[key]+'/'+max);
 }
 const {g,e,r}=setup();shadeStart(g,e,'grab');tick(g,26);g.input.x=-1;g.command('dodge');tick(g,20);assert(!r.shadeHold);
});
