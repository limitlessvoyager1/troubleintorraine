const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist');
const dark=require('../dist/dark-reina.js');
const registry=JSON.parse(fs.readFileSync(path.join(dist,'assets/dark-reina/manifest.json'),'utf8'));
const manifests=Object.fromEntries(Object.entries(registry.forms).map(([f,file])=>[f,JSON.parse(fs.readFileSync(path.join(dist,'assets/dark-reina',file),'utf8'))]));
test('Dark Reina palette preserves exact alpha, transparent bytes, contrast and form distinctions',()=>{
 const original=new Uint8ClampedArray([22,48,110,0,225,172,144,255,30,38,64,255,50,200,240,137,255,138,14,255]);
 const colors=new Set();
 for(const form of dark.DARK_REINA_FORMS){
  const a=original.slice();dark.darkReinaPixels(a,form);
  assert.deepEqual([...a].filter((_,i)=>i%4===3),[0,255,255,137,255]);
  assert.deepEqual(a.slice(0,4),original.slice(0,4));
  assert.notDeepEqual(a,original);
  assert(a[4]>a[8]&&a[5]>a[9],'skin highlights stay distinct from dark armor');
  colors.add([...a.slice(12,19)].join(','));
 }
 assert.equal(colors.size,7);
});
test('Dark Reina asset conversion does not change source registration or alpha',()=>{
 const source={width:2,height:1,bytes:new Uint8ClampedArray([150,150,150,255,50,150,220,120])};
 const make=(width,height)=>{const surface={width,height};const ctx={drawImage(i){surface.bytes=i.bytes.slice();},getImageData(){return {data:surface.bytes.slice()};},putImageData(p){surface.bytes=p.data.slice();}};surface.getContext=()=>ctx;return surface;};
 const actor={image:source,effectSource:source,px:12,py:34,scale:.77,support:[[12,34]],grip:[2,3],exact:true};
 const a=dark.darkReinaAsset(actor,'fire',make);
 assert.equal(a.px,actor.px);assert.equal(a.py,actor.py);assert.equal(a.scale,actor.scale);assert.equal(a.support,actor.support);assert.equal(a.grip,actor.grip);
 assert.equal(a.image,a.effectSource);assert.equal(a.image, dark.darkReinaAsset(actor,'fire',make).image);
 assert.notEqual(a.image,source);assert.deepEqual([...source.bytes],[150,150,150,255,50,150,220,120]);assert.equal(a.image.bytes[7],120);
});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
const ctx={Math:Object.create(Math)};
vm.runInNewContext(scripts+'\nthis.api={Glade,ASSETS,heroKey};',ctx);
test('Dark Reina catalog covers every sheet, projectile and legacy sprite including aliases',()=>{
 const catalog=dark.darkReinaCatalog(ctx.api.ASSETS,manifests);
 let total=0,drawings=0,legacy=0,projectiles=0;
 for(const f of dark.DARK_REINA_FORMS){
  const entries=catalog[f],m=manifests[f],keys=Object.entries(ctx.api.ASSETS[f]||{}).filter(([,d])=>d.src||d.alias).map(([k])=>k).sort();
  assert.deepEqual(entries.filter(e=>e.kind==='sheet').map(e=>e.name),Object.keys(m.moves));
  assert.deepEqual(entries.filter(e=>e.kind==='projectile').map(e=>e.name),Object.keys(m.projectiles||{}));
  assert.deepEqual(entries.filter(e=>e.kind==='legacy').flatMap(e=>e.keys).sort(),keys);
  for(const e of entries){if(e.kind==='sheet'){total++;drawings+=e.frames;}else if(e.kind==='projectile')projectiles+=e.frames;else legacy+=e.frames;}
 }
 assert.equal(total,301);assert.equal(drawings,3678);assert.equal(projectiles,18);assert.equal(legacy,709);
});
test('Dark Reina flag persists through game reset and never changes movement or attack selection',()=>{
 const {Glade,heroKey}=ctx.api;
 for(const form of dark.DARK_REINA_FORMS.slice(0,6)){
  const a=new Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle'});
  const b=new Glade({start:'arena',gem:form,gemTime:'unlimited',ai:'idle',darkReina:true});
  assert.equal(a.p.darkReina,false);assert.equal(b.p.darkReina,true);
  for(const g of [a,b]){g.t.hp=0;g.d.hp=0;g.input.x=1;}
  for(let i=0;i<18;i++){a.tick();b.tick();assert.equal(a.p.x,b.p.x);assert.equal(heroKey(a),heroKey(b));}
  for(const g of [a,b]){g.input.x=0;g.actionInput('attack',true);g.actionInput('attack',false);}
  for(let i=0;i<30;i++){a.tick();b.tick();assert.equal(a.p.move?.id,b.p.move?.id);assert.equal(heroKey(a),heroKey(b));}
  b.reset('arena');assert(b.p.darkReina);
 }
});
