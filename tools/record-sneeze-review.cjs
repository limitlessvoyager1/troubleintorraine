const fs=require('fs'),path=require('path'),vm=require('vm'),{spawn}=require('child_process'),{once}=require('events'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
// Run with Node, @napi-rs/canvas and ffmpeg installed; argument is the output folder.
const group=process.argv[3]??'7a';assert(['7a','7b'].includes(group),'expected group 7a or 7b');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'sneeze-'+group+'-review');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=arena&checkpoint=1'},document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=71;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMineManifests,mineTop,heroPlacement,sneezeFrame,effectPoint,SNEEZE,W,FLOOR};',context);
const a=context.api;
async function img(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(f,k){const d=a.ASSETS[f]?.[k];if(!d||a.art[f][k])return a.art[f][k];if(d.alias)return a.art[f][k]=await load(f,d.alias);const im=await img(d.src.endsWith('.webp.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[f][k]=a.legacySpriteAsset(f,k,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['mines','background','gems','stoneFX','troll','dwarf','spirit','yellowJacket'])for(const k of Object.keys(a.ASSETS[group]??{}))await load(group,k);
 const forms=group==='7a'?['normal','fire','ice']:['storm','magnetic','earth'];
 await load('normal','idle');await load('magnetic','weapon');
 for(const form of forms)await load(form,'idle');
 await a.loadMineManifests();
 const read=context.fetch;context.fetch=async src=>{
  const r=await read(src);if(!src.startsWith('assets/reina/'))return r;
  const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>forms.some(f=>src.includes('/'+f+'/'))&&['idle','walk','sneeze'].includes(k)));
  return{ok:true,json:async()=>m};
 };
 await a.loadReinaStage1();context.fetch=read;
 for(const f of forms)for(let i=0;i<12;i++){
  assert(a.art[f]['sneeze'+i]);assert.equal(a.art[f]['sneeze'+i],a.art[f]['stage23_sneeze_'+i]);
  if(f==='magnetic')assert(!a.art[f]['sneeze'+i].embeddedSword);
 }
 const c=createCanvas(1120,630),ctx=c.getContext('2d'),target=out+'/../Reina-Sneeze-'+group+'-Gameplay.mp4';
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',target],{stdio:['pipe','ignore','pipe']});
 let fferr='';ff.stderr.on('data',d=>fferr+=d);ff.stdin.on('error',e=>console.error(e));const finished=once(ff,'close');let n=0;
 const results=[];
 async function draw(g,title,side,rate,stamp){
  a.paint(ctx,g);
  ctx.save();ctx.resetTransform();ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#122031e8';ctx.fillRect(15,578,540,29);ctx.fillStyle='#f9ebce';ctx.fillText(title+' | '+side+' | '+rate,25,593);ctx.restore();
  const data=c.toBuffer('image/jpeg',90);if(stamp)fs.writeFileSync(path.join(out,stamp+'.jpg'),data);
  if(!ff.stdin.write(data))await once(ff.stdin,'drain');n++;
 }
 for(const form of forms)for(const face of [1,-1])for(const slow of [false,true]){
  const side=face===1?'RIGHT':'LEFT',title=form[0].toUpperCase()+form.slice(1)+' — pollen sneeze',rate=slow?'0.5× replay':'1× game speed';
  const actualPollen=group==='7b';
  const g=new a.Glade({start:'arena',gem:form,gemTime:'unlimited',heroHP:false,trollHP:false,ai:actualPollen?'live':'idle',...(actualPollen?{practiceEnemy:'jacket'}:{})});
  if(actualPollen){for(const t of g.yellowJackets())t.jacket.decision=Infinity;g.jacketPlayAt=Infinity;}
  for(let j=0;j<35;j++)g.advance();
  Object.assign(g.p,{x:a.W+500,y:0,floorY:0,face,vy:0,recoil:0});
  Object.assign(g.t,{x:g.p.x+face*390,y:0,floorY:0,vy:0,recoil:0,speed:0,hp:500,max:500});
  if(actualPollen){
   g.t.hp=0;Object.assign(g.d,{x:g.p.x+face*275,y:92,face:-face,vy:0,recoil:0});
  }else g.d.hp=0;
  if(!actualPollen)for(let j=0;j<18;j++){if(slow||j%2===0)await draw(g,title,side,rate);g.advance();}
  if(actualPollen){
   assert(g.startYellowAttack(g.d,'wall'));
   for(let j=0;j<120&&!g.p.sneeze;j++){
    if(g.yellowPollen.length)g.input.x=face;
    if(slow||j%2===0)await draw(g,title,side,rate);g.advance();
   }
   g.input.x=0;
   g.d.jacket.decision=Infinity;
   assert(g.p.sneeze?.phase==='sneeze','Yellow Jacket did not apply sneeze');
  }else assert(g.applySneezing(1));
  const poses=[],start=g.frame,duration=g.p.sneeze.until-start;let puff=null;
  for(let j=0;j<duration;j++){
   const place=a.heroPlacement(g,0);
   assert.equal(place.pose,a.sneezeFrame(g,form));assert.equal(place.placedY,a.FLOOR);
   if(poses.at(-1)!==place.pose)poses.push(place.pose);
   if(j===a.SNEEZE.tickle+a.SNEEZE.inhale){
    const [x,y]=a.effectPoint(place,...place.key.sneezeMouth);
    const fx=g.effects.find(f=>f.kind==='sneezePuff');
    assert(fx);assert(Math.abs(fx.x-x)<.01&&Math.abs(fx.y-(a.FLOOR-y))<.01);
    puff=[fx.x,fx.y,fx.dir];
   }
   if(slow||j%2===0)await draw(g,title,side,rate,slow&&j===17?form+'-'+side.toLowerCase()+'-sneeze':null);
   g.advance();
  }
  assert.equal(poses.length,12);assert(!g.p.sneeze);assert(puff);
  for(let j=0;j<24;j++){if(slow||j%2===0)await draw(g,title,side,rate);g.advance();}
  results.push({form,face,slow,poses,puff,duration,actualPollen});console.log(form,side,rate,poses.length,'drawn frames',puff);
  fs.writeFileSync(path.join(out,'gameplay-review.json'),JSON.stringify(results,null,2));
 }
 ff.stdin.end();const [status]=await finished;if(status)throw Error(fferr);console.log('VIDEO',target,'frames',n);
})().catch(e=>{console.error(e);process.exit(1)});
