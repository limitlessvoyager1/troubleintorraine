// Frostspire and training arena gameplay renderer, simulation and capture at 60 Hz.
// node --expose-gc tools/record-mountain-ram.cjs ../Mountain-Ram-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Mountain-Ram-Review.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadMountainRamManifest,ramSolo,ramDrawing,ramPinCel,MOUNTAIN_RAM,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','mountainRam','frost','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='frost'&&/^\d+$/.test(k)&&k!=='6')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge|crouch)/i.test(k))continue;
   await load(group,k);
  }
 }
 for(const group of Object.values(a.art))for(const v of Object.values(group)){
  const im=v?.image;if(im&&!im.naturalWidth)Object.defineProperty(im,'naturalWidth',{value:im.width});
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-leg','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop','crouch'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadMountainRamManifest();assert(a.ramSolo.images);

 const cv=createCanvas(1120,630),c=cv.getContext('2d'),output=createCanvas(960,540),o=output.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 const names={trail:'Silverpine Woods',charge:'Charge and braking',stomp:'Stomp and shockwave',launcher:'Horn launcher',pin:'Pin and release',down:'Knockdown and recovery',hurt:'Hit reaction and defeat'};
 for(const [id,duration,gap] of [['trail',141,425],['charge',124,350],['stomp',123,148],['launcher',96,98],['pin',137,124],['down',110,175],['hurt',104,148]]){
  const trail=id==='trail';
  for(const dir of (trail?[-1]:[1,-1])){
   const g=new a.Glade({start:trail?'frost':'arena',frostArea:6,practiceEnemy:'mountainRam',gem:'normal',gemTime:'unlimited',ai:'idle'});
   for(let j=0;j<42;j++)g.advance();
   const t=g.d,p=g.p;assert(t.ram);
   for(const foe of g.enemies())if(foe!==t)foe.hp=0;
   if(trail)g.ruins.protected=0;
   const x=trail?t.x:a.W+560-dir*gap/2;
   Object.assign(t,{x,vy:0,recoil:0,face:dir,stagger:0,down:0});
   const y=trail?g.ruins.h(x+dir*gap-a.W):0;
   Object.assign(p,{x:x+dir*gap,face:-dir,y,floorY:y,vy:0,recoil:0,down:0,move:null,transform:null,stagger:0,hp:p.max});
   t.ram.ready=g.frame+(trail?84:17);
   if(id==='pin')t.ram.last='stomp';
   if(!['down','hurt'].includes(id))g.options.ai='live';
   const poses=new Set(),hold=new Set(),replay=[];let started=false;
   for(let j=0;j<duration;j++){
    if(id==='down'&&j===24)g.applyDamage(t,9,510,-dir,'Magnetic Burst',0,'magnetic');
    if(id==='hurt'&&(j===20||j===64))g.applyDamage(t,j===64?500:9,120,-dir,'Sword Combo',0,'normal');
    g.advance();
    if(t.ram.move)started=true;
    if(started&&!t.ram.move&&!p.ramPin)g.options.ai='idle';
    if(p.ramPin)hold.add(a.ramPinCel(g,p.ramPin));
    else poses.add(a.ramDrawing(t,g.frame).name);
    a.paint(c,g);o.resetTransform();
    const w=trail?1120:id==='charge'?872:736,h=w*9/16;
    o.drawImage(cv,(1120-w)/2,trail?0:Math.min(630-h,578-h),w,h,0,0,960,540);
    o.fillStyle='#231e1afa';o.fillRect(0,0,960,45);o.fillStyle='#ffce89';o.font='bold 18px sans-serif';o.fillText('MOUNTAIN RAM',20,29);
    o.fillStyle='white';o.font='18px sans-serif';o.fillText(names[id],213,29);
    o.fillStyle='#f5ddbf';o.font='15px sans-serif';o.fillText(trail?'FROSTSPIRE':(dir>0?'Facing right':'Facing left')+'    /    1× speed',747,29);
    if(!ff.stdin.write(output.toBuffer('image/jpeg',93)))await once(ff.stdin,'drain');
    if(++frames%90===0)global.gc?.();
    if(id==='stomp'&&dir===1&&j>=32&&j<83){
     o.fillStyle='#231e1a';o.fillRect(720,0,240,45);o.fillStyle='#ffce89';o.fillText('Replay    /    ¼ speed',752,29);
     replay.push(output.toBuffer('image/jpeg',93));
    }
   }
   for(const frame of replay)for(let k=0;k<4;k++){
    if(!ff.stdin.write(frame))await once(ff.stdin,'drain');
    frames++;
   }
   if(id==='pin')assert.equal(hold.size,12);
   if(id==='charge')assert(poses.has('brake'));
   if(id==='down')assert(poses.has('rise'));
   if(id==='hurt')assert(poses.has('defeat'));
   if(!['down','hurt'].includes(id))assert(p.hp<p.max,id);
   console.log(id,dir,[...poses],p.hp,t.hp,hold.size);
  }
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
