const fs=require('fs'),path=require('path'),vm=require('vm'),{spawn}=require('child_process'),{once}=require('events'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
// Run with Node, @napi-rs/canvas and ffmpeg installed; arguments: output folder, optional form (fire, ice, storm, magnetic or earth).
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'fire-transform-review');
const form=process.argv[3]??'fire';assert(['fire','ice','storm','magnetic','earth'].includes(form));const label=form[0].toUpperCase()+form.slice(1),group=({fire:'7c',ice:'7d',storm:'7e',magnetic:'7f',earth:'7g'})[form];
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&checkpoint=1'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=71;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMineManifests,mineTop,heroPlacement,reinaTransformKey,reinaTransformGlow,REINA_TRANSFORM,W,FLOOR};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['mines','background','gems','stoneFX','troll','dwarf','spirit'])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 await load('normal','idle');await load(form,'idle');await load('magnetic','weapon');await a.loadMineManifests();
 const read=context.fetch;context.fetch=async src=>{
  const r=await read(src);if(!src.startsWith('assets/reina/'))return r;
  const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>['normal',form].some(f=>src.includes('/'+f+'/'))&&['idle','walk','activate','revert'].includes(k)));
  return{ok:true,json:async()=>m};
 };
 await a.loadReinaStage1();context.fetch=read;
 for(const kind of ['activate','revert'])for(let i=0;i<a.REINA_TRANSFORM[kind].frames;i++){
  const key=a.art[form][kind+i];assert(key);assert.equal(key,a.art[form]['stage23_'+kind+'_'+i]);if(form==='magnetic')assert.equal(key.embeddedSword,true);
 }
 const c=createCanvas(1120,630),ctx=c.getContext('2d'),target=out+'/../Reina-'+label+'-'+group+'-Transformation-Gameplay.mp4';
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target],{stdio:['pipe','ignore','pipe']});
 let fferr='';ff.stderr.on('data',d=>fferr+=d);ff.stdin.on('error',e=>console.error(e));const finished=once(ff,'close');let n=0;
 const results=[];
 async function draw(g,title,side,rate,stamp){
  const magneticTransform=form==='magnetic'&&Boolean(a.reinaTransformKey(g));
  if(magneticTransform){
   const drawImage=ctx.drawImage,fx=context.TorraineElementalEffects,paintSword=fx.paintMagneticSword;
   let extraWeapon=0,extraTether=0;
   ctx.drawImage=function(image,...args){if(image===a.art.magnetic.weapon.image)extraWeapon++;return drawImage.call(this,image,...args);};
   fx.paintMagneticSword=function(...args){extraTether++;return paintSword.apply(this,args);};
   try{a.paint(ctx,g);}finally{ctx.drawImage=drawImage;fx.paintMagneticSword=paintSword;}
   assert.equal(extraWeapon,0,'transform art cannot draw a separate runtime sword');assert.equal(extraTether,0,'transform art cannot draw a second sword tether');
  }else a.paint(ctx,g);
  ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#122031e8';ctx.fillRect(15,578,640,29);ctx.fillStyle='#f9ebce';ctx.fillText(title+' | '+side+' | '+rate,25,593);ctx.restore();
  const data=c.toBuffer('image/jpeg',90);if(stamp)fs.writeFileSync(path.join(out,stamp+'.jpg'),data);
  if(!ff.stdin.write(data))await once(ff.stdin,'drain');n++;
 }
 for(const face of [1,-1])for(const slow of [false,true]){
  const side=face===1?'RIGHT':'LEFT',rate=slow?'0.5× replay':'1× game speed';
  const g=new a.Glade({start:'arena',gem:'normal',gemTime:'standard',heroHP:false,trollHP:false,ai:'idle'});
  for(let j=0;j<35;j++)g.advance();
  Object.assign(g.p,{x:a.W+500,y:0,floorY:0,face,vy:0,recoil:0});
  Object.assign(g.t,{x:g.p.x+face*390,y:0,floorY:0,vy:0,recoil:0,speed:0,hp:500,max:500});
  g.d.hp=0;
  async function clip(title,ticks){for(let j=0;j<ticks;j++){if(slow||j%2===0)await draw(g,title,side,rate);g.advance();}}
  async function transform(kind,title){
   const poses=[],spec=a.REINA_TRANSFORM[kind],duration=spec.frames*spec.hold;
   const start=g.frame;assert.equal(g.p.transform?.kind,kind);
   for(let j=0;j<duration;j++){
    const place=a.heroPlacement(g,0),pose=kind+Math.floor(j/spec.hold);
    assert.equal(place.pose,pose);assert.equal(place.placedY,a.FLOOR);assert.equal(place.mirror,face<0);
    assert.equal(g.frame,start+j);if(poses.at(-1)!==pose)poses.push(pose);
    if(slow||j%2===0)await draw(g,title,side,rate,slow&&(kind==='activate'?j===30:j===12)?kind+'-'+side.toLowerCase():null);
    g.advance();
   }
   assert.equal(poses.length,spec.frames);assert.equal(a.reinaTransformKey(g),null);
   return poses;
  }
  await clip('Normal ready stance',22);
  g.activate(form);const origin=g.gem.begun,limit=g.gem.limit;assert.equal(limit,form==='earth'?900:1800);
  const activate=await transform('activate',label+' gem activation');
  await clip(label+' form active',30);
  // Step every simulation tick; omit the middle of the unchanged timer from the video.
  while(g.frame<origin+limit-42)g.advance();
  assert.equal(g.currentGem(),form);
  await clip('Time skip — final 0.7 seconds of '+(limit/60)+'-second gem',41);
  assert.equal(g.frame,origin+limit-1);
  g.advance();assert.equal(g.currentGem(),'normal');
  const revert=await transform('revert','Gem expires — return to Normal');
  await clip('Normal form restored',34);
  assert.equal(g.gem.begun,origin);assert.equal(g.gem.limit,limit);
  const result={face,slow,activate,revert,limit,expiredAt:origin+limit,recordingSkippedMiddleOfTimer:true};
  results.push(result);console.log(side,rate,activate.length,revert.length,'full timer simulated');
  fs.writeFileSync(path.join(out,'gameplay-review.json'),JSON.stringify(results,null,2));
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(fferr);console.log('VIDEO',target,'frames',n);
})().catch(e=>{console.error(e);process.exit(1)});
