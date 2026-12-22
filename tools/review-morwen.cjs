/* Actual game paint and tick functions, native Canvas adapter, no alternate
 * renderer. Install @napi-rs/canvas to run. Records at 20 fps. Use STILLS=1 for previews. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas'),dist=path.resolve(__dirname,'../dist');
const out=path.resolve(process.argv[2]||'morwen-review');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'frames'),{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):path.join(dist,v);}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split("const $=q=>")[0]+'\n'+atlasCode.replace('Object.entries(manifest.moves)',"Object.entries(manifest.moves).filter(([k])=>/^(idle|walk|run|jump|combo|hurt|stagger|knockdown|getup|slash|bound|power|shot|dodge|block|parry|raft)/.test(k))").replace("reinaAtlasEach(REINA_STAGE1_FORMS,", "reinaAtlasEach(['normal'],")+'\nthis.api={sakuraSoundSample,SAKURA_SOUNDS,morwenPlace,morwenCast,morwenHit,loadMorwen,loadForestArt,FOREST_ROOMS,shadeStart,legacySpriteAsset,Glade,paint,ASSETS,art,MOONVEIL_AREAS,loadPiranhaArt,loadUnderwaterArt,loadReinaStage1,loadMoonSpiritManifests,UNDERWATER,moonWillowPlacement,moonWillowReleasePlacement,moonWillowCel,heroPlacement,moonWillowCameraShift,moonSpriteHorizontalBounds,spiritDamage,moonSpiritFrame,startSpiritMove,SPIRIT};',context);
const a=context.api;
async function initArt(){
 for(const form of Object.keys(a.ASSETS))a.art[form]={};
 const groups=['background','moonveil','normal','spirit','gems','stoneFX'];
 async function load(form,key){
  const defs=a.ASSETS[form],d=defs?.[key];if(!d)return;
  if(a.art[form][key])return a.art[form][key];
  if(d.alias){const v=await load(form,d.alias);return a.art[form][key]=v;}
  const img=new context.Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=d.src;});
  return a.art[form][key]=a.legacySpriteAsset(form,key,d,img);
 }
 // Decode the Normal form and the environment assets needed by these shots.
 for(const form of groups)await Promise.all(Object.keys(a.ASSETS[form]??{}).map(k=>load(form,k)));
}
async function main(){
 await initArt();await Promise.all([a.loadReinaStage1(),a.loadMoonSpiritManifests(),a.loadMorwen(),a.loadForestArt()]);
 const cv=createCanvas(1120,630),ctx=cv.getContext('2d'),film=createCanvas(1120,730),c=film.getContext('2d');
 const {GlobalFonts}=require('@napi-rs/canvas');
 const font='/usr/share/fonts/truetype/artifacts/lato/Lato_700Bold.ttf';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'Caption');
 const shots=[
 ['square','live',280,485,1,'Morwen, the Grimoire Witch','Forsaken Witches’ Village    /    Live AI encounter'],
 ['square','beam',194,529,1,'Elemental Barrage   /   Fire','Low and high beams alternate. Fire keeps burning after a hit.','fire'],
 ['willow','beam',180,490,1,'Elemental Barrage   /   Ice','An unguarded ice beam slows movement for two seconds.','ice'],
 ['square','beam',176,456,1,'Elemental Barrage   /   Storm','A shorter aiming line gives Reina only eight frames of warning.','storm'],
 ['cavern','beam',264,421,2,'Elemental Barrage   /   Earth','Five beams in phase two. The final hit knocks Reina down.','earth'],
 ['willow','arcane',286,392,2,'Arcane Barrage','The orbs track Reina. A parry sends them back at Morwen.'],
 ['tombs','summon',189,469,2,'Spirit Summon','Whispering Graveyard    /    A Hollow Spirit answers the call.'],
 ['square','bind',267,331,2,'Binding Curse   /   Soul Siphon','Morwen chains Reina to the ground, then drains her health.'],
 ['tombs','bind',161,361,1,'Breaking the curse','Alternating attack and jump shortens the hold.'],
 ['square','mist',168,168,2,'Blinding Mist','The cloud lingers. While blinded, half of ordinary hits miss.'],
 ['cavern','shift',250,338,2,'Phantom Passage   /   Ambush','Mist marks her destination before the next barrage.','storm'],
 ['undercroft','summon',175,362,3,'Spirit Summon   /   Shade','Glowcap Undercroft    /    In her final phase, Morwen can summon one Shade.'],
 ['square','chapter',338,409,3,'Forbidden Chapter','An uninterrupted charge deals 35% damage and leaves Morwen exhausted.'],
 ['cavern','chapter',298,366,3,'Cracking the grimoire','Break the book’s charge to cut the damage in half.'],
 ['square','interrupt',167,268,1,'Interrupting a spell','A well-timed arrow strikes the eye and forces Morwen to the ground.'],
 ['tombs','mist',273,191,2,'Blind volley','After a successful spray, Morwen launches homing spheres.'],
 ['square','defeat',187,160,2,'Last escape','Morwen slips away in purple mist and leaves a health pickup.']
 ];
 let n=0,seed=977;context.Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 const notes={marks:[],events:[],sounds:[]};
 for(const [idx,[key,id,length,gap,phase,title,caption,element]] of shots.entries()){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(idx)))continue;
  const live=id==='live',forest=!['willow','undercroft'].includes(key);
  const g=new a.Glade({start:forest?'enchanted-forest':'moonveil',forestArea:a.FOREST_ROOMS.findIndex(o=>o.key===key),moonveilArea:key==='willow'?3:9,gem:'normal',ai:live?'live':'idle',heroHP:false});
  const r=g.ruins,p=g.p;
  g.sound=cue=>notes.sounds.push([n,cue]);
  for(let i=0;i<62;i++)g.tick();
  const e=r.morwen||a.morwenPlace(g),w=e.morwen;
  if(!live){
   const center=r.raft?r.raft.x:547;
   e.x=1120+center+gap/2;p.x=e.x-gap;
   p.floorY=p.y=r.ledgeTop(r.surfaceAt(g,p.x-1120),p.x-1120);
   w.phase=phase;w.next=Infinity;e.hp=phase===1?620:phase===2?266:88;
   if(id==='defeat'){e.hp=5;p.hp=62;}
  }
  const press=k=>{g.actionInput(k,true);g.actionInput(k,false)};
  notes.marks.push([n,title]);let prev='';
  for(let j=0;j<length;j++){
   if(id==='interrupt'&&j===30){a.morwenCast(g,e,'bind');g.command('shot');}
   if(j===30&&!live&&id!=='defeat'&&id!=='interrupt'){
    w.link=idx===7||idx===10||idx===15;a.morwenCast(g,e,id,element);
   }
   if(id==='defeat'){g.input.x=j>=94?1:0;if(j===28)g.command('shot');}
   if(idx===8&&r.bound&&j%3===0)press(j%2?'attack':'jump');
   if(id==='arcane'){
    const soon=w.orbs.some(q=>!q.back&&Math.hypot(q.x-p.x,q.y-p.y-86)<51);
    g.input.guard=soon;
   }
   if(idx===9&&j>90){if(j%24===0)g.command('shot');}
   if(idx===13&&[30,74,118,162].includes(j))g.command('power');
   if(live){g.input.x=j<80?1:0;if(j===125)press('jump');if(j===168)press('shot');}
   g.tick();
   const state=[w.move?.id,p.hp,e.hp,!!r.bound,r.blind>g.frame,w.hidden,w.move?.reflected,w.allies.length].join('/');
   if(state!==prev){notes.events.push([idx,n,j,state]);prev=state;}
   if(j%3!==0||process.env.STILLS&&j%30!==0)continue;
   a.paint(ctx,g);c.drawImage(cv,0,0);c.fillStyle='#110d20';c.fillRect(0,630,1120,100);
   c.fillStyle='#c495f8';c.fillRect(0,630,1120*(j+1)/length,3);
   const label=(s,x,y,size,col,align='left')=>{c.textAlign=align;c.fillStyle=col;c.font=size+'px Caption, sans-serif';c.fillText(s,x,y)};
   label(title,28,674,29,'#fff2ff');label(caption,28,708,19,'#e4d8fa');
   label('MORWEN   '+Math.round(e.hp)+' / '+e.max,1090,672,18,'#d19afa','right');
   label('REINA   '+Math.round(p.hp*10)/10+' / '+p.max,1090,704,18,'#8decce','right');
   const file=process.env.STILLS?idx+'-'+j:String(n).padStart(5,'0');
   fs.writeFileSync(path.join(out,'frames',file+'.jpg'),film.toBuffer('image/jpeg',94));n++;
  }
  notes.n=n;fs.writeFileSync(path.join(out,'notes.json'),JSON.stringify(notes));
  console.log(idx,key,id,n,p.hp,e.hp,w.history,r.areaInfo.key||r.areaInfo.id);
 }
 if(!process.env.STILLS){
  const sr=24000,pcm=new Float32Array(n*sr/20);
  for(const [start,cue] of notes.sounds){
   const from=start*sr/20;
   for(let i=0;i<sr*a.SAKURA_SOUNDS[cue]&&i+from<pcm.length;i++)pcm[i+from]+=a.sakuraSoundSample(cue,i/sr);
  }
  for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(pcm[i]*.77);
  fs.writeFileSync(path.join(out,'audio.f32'),Buffer.from(pcm.buffer));
  fs.writeFileSync(path.join(out,'chapters.txt'),';FFMETADATA1\n'+notes.marks.map(([start,title],i)=>'[CHAPTER]\nTIMEBASE=1/20\nSTART='+start+'\nEND='+(notes.marks[i+1]?.[0]??n)+'\ntitle='+title+'\n').join(''));
 }
}
main().catch(err=>{console.error(err);process.exitCode=1});
