const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const D=path.join(__dirname,'../dist'),html=fs.readFileSync(path.join(D,'index.html'),'utf8');
const src=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>fs.readFileSync(path.join(D,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const {Glade,W,COURTYARD_ARCHER_ATLAS,courtyardArcherDrawing:draw,courtyardArcherAtlasFrame,loadCourtyardArcherArt}=vm.runInNewContext(src.split('const $=q=>')[0]+'\n;({Glade,W,COURTYARD_ARCHER_ATLAS,courtyardArcherDrawing,courtyardArcherAtlasFrame,loadCourtyardArcherArt})',{Math:Object.create(Math)});
const manifest=JSON.parse(fs.readFileSync(path.join(D,'assets/stone-archer/manifest.json'),'utf8'));COURTYARD_ARCHER_ATLAS.manifest=manifest;
function setup(index=0){
 const g=new Glade({start:'ruins-test',ruinsArea:11,ai:'idle',gem:'normal',gemTime:'unlimited'});g.ruins.enter(g,11);
 return {g,t:g.ruins.jobs[index]};
}
const place=(g,x,y=0)=>Object.assign(g.p,{x:W+x,y,floorY:y,vy:0,recoil:0});
test('Stone Archer: forty-eight distinct source cels, transparent sheets, soles and hand attachments registered',()=>{
 assert.deepEqual(Object.keys(manifest.moves),['idle','draw','volley','recover']);
 const sources=new Set();
 for(const [name,m] of Object.entries(manifest.moves)){
  assert.equal(m.frames,12);assert.equal(m.cols,6);assert.equal(m.bounds.length,12);assert.equal(m.attachments.length,12);
  const b=fs.readFileSync(path.join(D,'assets/stone-archer',m.file));assert.equal(b.readUInt32BE(16),manifest.cell[0]*6);assert.equal(b.readUInt32BE(20),manifest.cell[1]*2);assert.equal(b[25],6);
  assert.equal(new Set(m.sourceOrder).size,12);
  for(const [i,[l,t,r,bt]] of m.bounds.entries()){
   assert(l>=4&&t>=4&&r<=manifest.cell[0]-4&&bt<=manifest.cell[1]-4);assert(Math.abs(bt-manifest.baseline)<=2);
   const {grip,drawHand}=m.attachments[i];
   for(const [x,y] of [grip,drawHand])assert(x>=l-4&&x<=r+4&&y>=t-4&&y<=bt+4,name+' '+i);
   sources.add(m.source+':'+m.sourceOrder[i]);
  }
 }
 assert.equal(sources.size,48);
});
test('Both real pressure plates select every warning, volley and recovery cel and launch twice at the unchanged muzzle',()=>{
 for(const index of [0,1]){
  const {g,t}=setup(index);place(g,555);
  const idle=new Set();
  for(let i=0;i<96;i++){idle.add(draw(g,t).index);g.tick();}
  assert.equal(idle.size,12);assert.equal(t.start,-Infinity);
  place(g,t.x,35);g.p.vy=30;g.tick();assert.equal(t.start,-Infinity);
  place(g,t.x);g.tick();assert.equal(t.start,g.frame);assert.equal(t.delay,18);
  const seen={},births=[];
  for(let i=0;i<54;i++){
   const d=draw(g,t);(seen[d.name]??=new Set()).add(d.index);
   for(const a of g.ruins.arrows.filter(a=>a.born===g.frame&&a.trap===t)){
    births.push(a.born-t.start);assert.equal(a.x,t.from+t.dir*56);assert.equal(a.y,t.pedestal+62);assert.equal(a.speed,17);
    assert.equal(a.dir,t.dir);assert.equal(a.life,36);assert.equal(d.index,0);
    assert.equal(d.name,births.length===1?'volley':'recover');assert.equal(a.volley,t.hit);
   }
   g.tick();
  }
  assert.deepEqual(births,[18,32]);
  for(const name of ['draw','volley','recover'])assert.equal(seen[name].size,12,name);
  assert.equal(draw(g,t).name,'idle');assert.equal(g.p.hp,96);
  place(g,t.x);for(let i=0;i<90;i++)g.tick();assert.equal(g.p.hp,96);
 }
});
test('Holding Down dodges both directions; contact and cooldown rules are unchanged',()=>{
 for(const index of [0,1]){
  const {g,t}=setup(index);place(g,t.x);g.input.y=1;
  for(let i=0;i<80;i++)g.tick();
  assert(Number.isFinite(t.start));assert.equal(g.p.hp,100);assert.equal(g.p.ruinsFlinch,null);
 }
});
test('Missing atlas is a safe fallback and opening a ruins run preloads the new art',async()=>{
 assert.equal((await loadCourtyardArcherArt()).ready,false);const {g,t}=setup();assert.equal(courtyardArcherAtlasFrame(g,t),null);
 const code=fs.readFileSync(path.join(D,'overgrown-ruins.js'),'utf8');
 assert(code.includes('void loadCourtyardArcherArt()'));assert(code.includes('else if(image)'));assert(code.includes('c.drawImage(texture,COURTYARD_ARCHER.left'));
});
