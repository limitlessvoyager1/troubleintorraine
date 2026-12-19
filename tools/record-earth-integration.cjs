const fs=require('fs'),path=require('path'),vm=require('vm'),{spawn}=require('child_process'),{once}=require('events'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
// Run with Node, @napi-rs/canvas and ffmpeg installed; argument is the output folder.
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'earth-combat-integration-review');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&checkpoint=1'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=21;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMineManifests,mineTop,heroPlacement,earthMuzzle,effectPoint,earthGuardFxCel,EARTH,W,FLOOR};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
const names={combo:'Daichi Goken — five-hit combo',charge:'Iwa Tsumuji — spinning rock cuts and kick',slash:'Gankai Otoshi — downward cleave',drop:'Iwa Geri — diving kick',flying:'Ganpa Zan — running slash',dragon:'Sekichu Kiri — rising pillar',hyper:'Iwakudaki — charging thrusts',spin:'Inseki Otoshi — meteor dive',dodge:'Ganpeki — defensive stone wall',shot:'Tsubute — wrist stone shot',power:'Ganshi — charged wrist stones'};
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['mines','background','gems','stoneFX','troll','dwarf','spirit','earth'])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 await load('normal','idle');await load('magnetic','weapon');await a.loadMineManifests();a.art.kuroganeMetal=await img('assets/kurogane-metal.png');
 const read=context.fetch;context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/earth/')&&['idle','walk','run','hyper','spin','dodge','shot','power','combo','jump','charge','flying','slash','drop','dragon','hurt-torso','hurt-leg','stagger','knockdown','getup'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;
 assert.equal(a.art.earth.worldFx.dragon.length,12);assert.equal(a.art.earth.worldFx.dodge.length,12);
 const all=[],c=createCanvas(1120,630),ctx=c.getContext('2d'),target=out+'/../Reina-Earth-Combat-Integration.mp4';
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target],{stdio:['pipe','ignore','pipe']});
 let fferr='';ff.stderr.on('data',d=>fferr+=d);ff.stdin.on('error',e=>console.error(e));const finished=once(ff,'close');let n=0;
 async function draw(g,title,side,stamp,writeFrame=true){
  a.paint(ctx,g);
  ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#122031e8';ctx.fillRect(15,578,660,29);ctx.fillStyle='#f9ebce';ctx.fillText(title+' | '+side,25,593);ctx.restore();
  const data=c.toBuffer('image/jpeg',90);if(stamp)fs.writeFileSync(path.join(out,stamp+'.jpg'),data);
  if(writeFrame){if(!ff.stdin.write(data))await once(ff.stdin,'drain');n++;}
 }
 for(const move of Object.keys(names))for(const face of [1,-1]){
  const side=face===1?'RIGHT':'LEFT',title=names[move];
  const g=new a.Glade({start:'arena',gem:'earth',gemTime:'unlimited',heroHP:false,trollHP:false,ai:'idle'});
  // Deterministic encounter setup; the original update, hit checks, renderer and hitstop handle the moves.
  for(let i=0;i<35;i++)g.advance();
  const p=g.p;p.x=a.W+500;p.y=0;p.floorY=0;p.vy=0;p.face=face;p.recoil=0;
  let gap=({combo:90,charge:100,slash:80,drop:105,flying:250,dragon:100,hyper:155,spin:100,dodge:350,shot:250,power:250})[move];
  g.t.x=p.x+face*gap;g.t.y=g.t.floorY=0;g.t.vy=g.t.recoil=g.t.speed=0;g.t.hp=500;g.t.max=500;g.d.hp=0;
  if(move==='combo')gap=90;
  for(let j=0;j<12;j++){if(j%2===0)await draw(g,title,side);g.advance();}
  if(['slash','drop','spin'].includes(move)){
   // Enter the attack from a genuine Earth jump; a double jump gives the meteor a longer fall.
   g.actionInput('jump',true);g.actionInput('jump',false);
   for(let j=0;j<17;j++){if(j%2===0)await draw(g,title,side);g.advance();}
   assert(p.y>=8,'Earth jump did not lift Reina');
   if(move==='spin'&&p.y>8&&!p.double){g.actionInput('jump',true);g.actionInput('jump',false);for(let j=0;j<10;j++){if(j%2===0)await draw(g,title,side);g.advance();}}
   p.earthAirUsed=false;p.earthJumpDir=face;
  }
  if(move==='flying'||move==='dodge'&&face===1){g.input.x=face;g.input.run=move==='flying';}
  if(move==='power'){
   g.actionInput('power',true);
   for(let j=0;j<a.EARTH.arrowCharge+4;j++){if(j%2===0)await draw(g,title,side);g.advance();}
   g.actionInput('power',false);assert.equal(p.move?.id,'power');
  }else assert(g.startEarthMove(move),move+' '+p.y);
  g.input.x=0;g.input.run=false;
  if(move==='combo')for(let j=0;j<4;j++)g.command('attack');
  const records=[],start=g.frame;let prevPose='',confirmed=false,landed=false,rec=false,saved=false;
  for(let t=0;t<310&&p.move;t++){
   const m=p.move,age=g.frame-m.start,place=a.heroPlacement(g,0),cel=Number(place.pose.split('_').at(-1));
   if(place.pose!==prevPose){records.push({age,cel,step:m.index,phase:place.pose,y:Math.round(p.y),landed:m.landed!==undefined,confirmed:m.confirm!==undefined,rec:m.recover!==undefined});prevPose=place.pose;}
   if(m.id==='hyper'&&m.confirm===g.frame){assert.equal(cel,5);confirmed=true;}
   if(m.landed===g.frame){assert.equal(cel,{slash:7,drop:8,spin:8,dragon:9}[move]);landed=true;}
   if(m.recover===g.frame){assert.equal(cel,9);rec=true;}
   const release=(move==='shot'&&age===4)||(move==='power'&&age===5);
   if(release){
    assert.equal(cel,6);const [x,y]=a.earthMuzzle(g),f=g.effects.find(f=>f.kind==='earthMuzzle');
    assert(f);assert(Math.abs(f.x-x)<.01&&Math.abs(f.y-y)<.01);
   }
   const keyEvent=release||m.landed===g.frame||m.confirm===g.frame||move==='dodge'&&age===5||move==='dragon'&&age===12||move==='charge'&&age===22||move==='flying'&&age===16||move==='combo'&&age===8;
   if(t%2===0||keyEvent&&!saved){await draw(g,title,side,keyEvent&&!saved?move+'-'+side.toLowerCase()+'-event':null,t%2===0);if(keyEvent)saved=true;}
   g.advance();
  }
  assert(!p.move,move+' did not finish');
  for(let j=0;j<20;j++){if(j%2===0)await draw(g,title,side);g.advance();}
  const result={move,face,frames:g.frame-start,confirmed,landed,recovered:rec,hitCount:g.timeline.filter(h=>h.who==='troll').length,hp:g.t.hp,records};
  if(move==='combo')assert.equal(new Set(records.map(r=>r.step)).size,5);
  if(['slash','drop','spin','dragon'].includes(move))assert(landed,move);
  if(move==='hyper')assert(confirmed&&rec);
  all.push(result);console.log(JSON.stringify({...result,records:records.map(r=>r.age+':'+r.cel).join(' ')}));fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(all,null,2));
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(fferr);console.log('VIDEO',target,'frames',n);
})().catch(e=>{console.error(e);process.exit(1)});
