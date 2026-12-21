const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const ctx={Math:Object.create(Math)};
vm.runInNewContext(code.split('const $=q=>')[0]+'\nthis.api={Glade,art,W,ramPinCel,ramPinSafe,ramPinVisible,updateMountainRam,ramPinTick,MOUNTAIN_RAM,RAM_PIN_FORMS};',ctx);
const {Glade,art,W,ramPinCel,ramPinSafe,ramPinVisible,updateMountainRam,ramPinTick,MOUNTAIN_RAM,RAM_PIN_FORMS}=ctx.api;
art.mountainRam=Object.fromEntries(RAM_PIN_FORMS.map(f=>['pin-'+f,{image:{width:3600,height:840}}]));
function setup(form='normal',dir=1,guard=false){
 const g=new Glade({start:'arena',practiceEnemy:'mountainRam',gem:form,gemTime:'unlimited',ai:'live'});
 const t=g.d,p=g.p;
 g.t.hp=0;
 Object.assign(t,{x:W+480,y:0,floorY:0,vy:0,recoil:0,face:dir});
 Object.assign(p,{x:t.x+dir*115,y:0,floorY:0,vy:0,recoil:0,face:-dir,hp:p.max,down:0,stagger:0});
 t.ram.last='stomp';t.ram.ready=0;g.input.guard=guard;
 return g;
}
function begin(g){
 updateMountainRam(g,g.d);assert.equal(g.d.ram.move?.id,'pin');
 return g.d.ram.move;
}
function contact(g){const m=begin(g);g.frame=m.start+MOUNTAIN_RAM.pin.tell;for(let i=0;i<10&&!g.p.ramPin;i++){updateMountainRam(g,g.d);g.frame++;}return g.p.ramPin;}
test('pin has a tell, holds all six forms in both directions, animates all cels, and deals damage once',()=>{
 for(const form of RAM_PIN_FORMS)for(const dir of [-1,1]){
  const g=setup(form,dir);const t=g.d,p=g.p;const hp=p.hp;
  const q=contact(g);assert(q,form);assert.equal(q.owner,t);assert.equal(q.form,form);assert.equal(q.dir,dir);
  assert(ramPinVisible(g));assert(p.hp<hp);const after=p.hp;
  const seen=new Set();
  for(let i=0;i<100&&p.ramPin;i++){
   seen.add(ramPinCel(g,q));g.input.x=dir;g.updatePlayer();
   assert.equal(p.hp,after);
   g.frame++;
  }
  assert(!p.ramPin);assert(!t.ram.pin);assert.equal(seen.size,12);
  assert(t.ram.pinReady>g.frame);assert(p.down<=g.frame);
 }
});
test('pin captures a guarding Reina; cartwheel and stepping out of reach evade',()=>{
 for(const dir of [-1,1]){
  const g=setup('normal',dir,true);assert(contact(g));assert(g.d.ram.pin);assert.equal(g.p.guardEnergy,100);assert.equal(g.p.max-g.p.hp,12);
  const d=setup('normal',dir);const m=begin(d);
  d.frame=m.start+MOUNTAIN_RAM.pin.tell-1;assert(d.playerMove('dodge'));
  d.frame++;updateMountainRam(d,d.d);assert(!d.p.ramPin);
  const w=setup('normal',dir);const a=begin(w);w.p.x+=dir*280;w.frame=a.start+MOUNTAIN_RAM.pin.tell;
  for(let i=0;i<12;i++){updateMountainRam(w,w.d);w.frame++;}
  assert(!w.p.ramPin);assert.equal(w.p.hp,w.p.max);
 }
});
test('four distinct inputs escape early and captured Reina cannot walk or attack',()=>{
 const g=setup(),q=contact(g),p=g.p;
 for(let i=0;i<4;i++){g.actionInput('attack',true);g.actionInput('attack',false);g.frame+=4;g.updatePlayer();}
 assert.equal(q.taps,4);assert(q.releaseAt!==null);assert(!g.playerMove('combo'));
 g.frame=q.releaseAt+MOUNTAIN_RAM.pin.release;g.updatePlayer();assert(!p.ramPin);
});
test('dead, frozen, staggered or displaced ram releases Reina safely',()=>{
 for(const change of [t=>t.hp=0,(t,g)=>t.frozenUntil=g.frame+80,(t,g)=>t.stagger=g.frame+18,t=>t.x+=15]){
  const g=setup(),q=contact(g);assert(q);change(g.d,g);ramPinTick(g);
  assert(!g.p.ramPin);assert(!g.d.ram.pin);assert(g.p.down<=g.frame);
 }
});
test('pin cannot begin near edges, above ground, amid other holds or without the paired art',()=>{
 const g=setup();const [lo,hi]=g.clockworkBounds();
 g.d.x=hi-100;g.p.x=hi-5;assert(!ramPinSafe(g,g.d,1));updateMountainRam(g,g.d);assert.notEqual(g.d.ram.move?.id,'pin');
 const a=setup();a.p.y=60;updateMountainRam(a,a.d);assert.notEqual(a.d.ram.move?.id,'pin');
 const b=setup();b.p.ringoStuck={};updateMountainRam(b,b.d);assert.notEqual(b.d.ram.move?.id,'pin');
 const c=setup();const old=art.mountainRam['pin-normal'];delete art.mountainRam['pin-normal'];updateMountainRam(c,c.d);assert.notEqual(c.d.ram.move?.id,'pin');art.mountainRam['pin-normal']=old;
});
test('Earth uses existing damage reduction and no repeated or unrelated damage during a hold',()=>{
 const n=setup(),e=setup('earth');contact(n);contact(e);
 assert(e.p.ramPin&&n.p.ramPin);assert(e.p.max-e.p.hp<n.p.max-n.p.hp);
 const hp=n.p.hp;n.applyDamage('hero',10,150,1,'other',0,'normal',0,n.t);assert.equal(n.p.hp,hp);
});
test('Frostspire rams pin on a continuous moderate slope without flattening Reina into the snow',()=>{
 const g=new Glade({start:'frost',frostArea:6,gem:'normal',gemTime:'unlimited',ai:'live'});
 const t=g.d,p=g.p;
 assert(t.ram);for(const e of g.enemies())if(e!==t)e.hp=0;
 g.ruins.protected=0;t.ram.ready=0;t.ram.last='stomp';
 const x=t.x+115;
 Object.assign(p,{x,y:g.ruins.h(x-W),floorY:g.ruins.h(x-W),face:-1,vy:0,recoil:0,transform:null,stagger:0,down:0});
 assert(ramPinSafe(g,t,1));
 const q=contact(g);assert(q);
 for(let i=0;i<70&&p.ramPin;i++){g.frame++;g.updatePlayer();assert(Math.abs(p.y-g.ruins.h(p.x-W))<=.01);}
 assert(!p.ramPin);
});
test('all six paired atlases and offline pivots use the documented 12-cel layout',()=>{
 const m=JSON.parse(fs.readFileSync(path.join(dist,'assets/mountain-ram/manifest.json'))),pin=m.moves.pin;
 assert.equal(pin.frames,12);assert.equal(pin.cols,6);assert(pin.paired);
 for(const form of RAM_PIN_FORMS){
  const png=fs.readFileSync(path.join(dist,'assets/mountain-ram',pin.file.replace('{form}',form)));
  assert.equal(png.readUInt32BE(16),m.cell[0]*6);assert.equal(png.readUInt32BE(20),m.cell[1]*2);
  assert.equal(pin.reinaXByForm[form].length,12);assert.equal(pin.ramFootYByForm[form].length,12);
  assert.deepEqual(Array.from(vm.runInNewContext('ramPinPivots["'+form+'"]',ctx)),pin.reinaXByForm[form]);
  assert.deepEqual(Array.from(vm.runInNewContext('ramPinGrounds["'+form+'"]',ctx)),pin.ramFootYByForm[form]);
 }
});
test('Frostspire full simulation ticks capture and release on the real trail',()=>{
 const g=new Glade({start:'frost',frostArea:6,gem:'normal',gemTime:'unlimited',ai:'idle'});
 for(let i=0;i<40;i++)g.advance();
 const t=g.d,p=g.p;assert(t.ram);
 for(const e of g.enemies())if(e!==t)e.hp=0;
 g.ruins.protected=0;t.ram.ready=0;t.ram.last='stomp';g.options.ai='live';
 const x=t.x+116;
 Object.assign(p,{x,y:g.ruins.h(x-W),floorY:g.ruins.h(x-W),face:-1,vy:0,recoil:0,transform:null,stagger:0,down:0});
 let hold=null,released=false;
 for(let i=0;i<140;i++){
  g.advance();
  if(p.ramPin){hold=p.ramPin;assert(Math.abs(p.y-g.ruins.h(p.x-W))<.02);}
  if(hold&&!p.ramPin){released=true;break;}
 }
 assert(hold&&released);assert(p.hp<100);
});
