// Overgrown Ruins gameplay renderer, simulation and capture at 60 Hz.
// node --expose-gc tools/record-venom-snake.cjs ../Venom-Snake-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Venom-Snake-Review.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// C2PA PNG ancillary metadata may contain SVG icons. Strip only ancillary
// metadata in the recorder's in-memory decode, preserving the source pixels.
function decodedBytes(v){const b=fs.readFileSync(path.join(dist,v));if(b.subarray(1,4).toString()!=='PNG')return b;const chunks=[b.subarray(0,8)];for(let i=8;i+12<=b.length;){const n=b.readUInt32BE(i)+12,type=b.subarray(i+4,i+8).toString();if(type!=='caBX')chunks.push(b.subarray(i,i+n));i+=n;}return Buffer.concat(chunks);}
const context={Math:Object.create(Math),console,Path2D,location:{protocol:'http:',search:'?level=ruins-test'},URLSearchParams,
 window:{addEventListener:()=>{}},requestAnimationFrame:()=>{},document:{createElement:()=>createCanvas(1,1),querySelectorAll:()=>[]},Image:class extends Image{set src(v){super.src=v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):decodedBytes(v);}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
let seed=133;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const atlasCode=src.slice(src.indexOf('const imageCache=new Map();'),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadVenomSnakeArt,venomArt,makeVenomSnake,venomDrawing,venomPair,startSnakeAttack,snakeState,snakeTookHit,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','ruins','ruinsProps','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge|crouch)/i.test(k))continue;
   await load(group,k);
  }
 }
 for(const group of Object.values(a.art))for(const v of Object.values(group)){
  const im=v?.image;if(im&&!im.naturalWidth)Object.defineProperty(im,'naturalWidth',{value:im.width});
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','hurt-leg','knockdown','getup','combo','dodge','shot','slash','jump','drop','crouch'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadVenomSnakeArt();assert(a.venomArt.manifest);

 const cv=createCanvas(1120,630),c=cv.getContext('2d'),output=createCanvas(960,540),o=output.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 const names={intro:'Emergence, approach and rise',snap:'Snap Bite',venom:'Venom Bite',ankle:'Ankle Strike',tail:'Tail Whip',hurt:'Recoil and defeat',ice:'Freeze and shatter'};
 for(const [id,duration,gap] of [['intro',134,405],['snap',99,79],['venom',124,105],['ankle',111,101],['tail',96,96],['hurt',111,124],['ice',110,124]]){
  for(const dir of [1,-1]){
   const g=new a.Glade({start:'ruins-test',ruinsArea:0,ai:'idle',snakeDifficulty:'normal',gem:'normal',gemTime:'unlimited'});
   g.d.hp=0;g.extraMoths=[];g.ruins.spirits=[];g.ruins.guardians=[];
   const e=a.makeVenomSnake(g,a.W+560-dir*gap/2,0),s=e.snake,p=g.p;
   g.ruins.snakes=[e];g.ruins.protected=0;
   Object.assign(p,{x:e.x+dir*gap,face:-dir,y:0,floorY:0});
   const up=!['intro','ankle'].includes(id);
   Object.assign(s,{up,state:up?'upright':'approach',canAttack:0});e.face=id==='tail'?-dir:dir;
   if(id==='intro'){a.snakeState(g,e,'emerge');s.canAttack=10000;g.options.ai='live'}
   const poses=new Set(),pair=new Set(),replay=[];
   for(let j=0;j<duration;j++){
    if(id==='intro'&&j===20)s.decision=10000;
    if(id==='intro'&&j===79&&!s.up){g.options.ai='idle';e.face=dir;a.snakeState(g,e,'rear')}
    if(j===21&&['snap','ankle','tail','venom'].includes(id)){
     assert(a.startSnakeAttack(g,e,id),id);
     if(id==='snap')s.attack.count=dir>0?3:2;
    }
    if(id==='hurt'&&[23,70].includes(j)){e.hp=j===70?0:47;if(!e.hp)e.defeatAt=g.frame;a.snakeTookHit(g,e,-dir,'normal')}
    if(id==='ice'&&[21,76].includes(j)){if(j===21)s.coldHits=2;else{e.hp=0;e.defeatAt=g.frame}a.snakeTookHit(g,e,-dir,'ice')}
    g.tick();poses.add(a.venomDrawing(e,g.frame).name);
    const paired=a.venomPair(g);if(paired)pair.add(paired.index);
    a.paint(c,g);o.resetTransform();
    const wide=id==='intro';
    o.drawImage(cv,wide?0:246,wide?0:183,wide?1120:640,wide?630:360,0,0,960,540);
    o.fillStyle='#21192efc';o.fillRect(0,0,960,45);o.fillStyle='#e0bbff';o.font='bold 18px sans-serif';o.fillText('VENOM SNAKE',21,29);
    o.fillStyle='white';o.font='18px sans-serif';o.fillText(names[id],205,29);
    o.fillStyle='#d4ecce';o.font='15px sans-serif';o.fillText((dir>0?'Reina on right':'Reina on left')+'    /    1× speed',735,29);
    if(!ff.stdin.write(output.toBuffer('image/jpeg',93)))await once(ff.stdin,'drain');
    if(++frames%100===0)global.gc?.();
    if(id==='ankle'&&dir>0&&j>=23&&j<=76){
     o.fillStyle='#21192e';o.fillRect(730,0,230,45);o.fillStyle='#e0bbff';o.fillText('Replay    /    ¼ speed',762,29);
     replay.push(output.toBuffer('image/jpeg',93));
    }
   }
   for(const frame of replay)for(let k=0;k<4;k++){if(!ff.stdin.write(frame))await once(ff.stdin,'drain');frames++}
   if(['snap','venom','tail','ankle'].includes(id))assert(p.hp<100,id);
   if(id==='ankle')assert.equal(pair.size,12);
   if(id==='intro')assert(poses.has('rear'));
   console.log(id,dir,[...poses],p.hp,pair.size);
  }
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
