// Crown Crossing Factions gameplay renderer, simulation at 60 Hz and capture at 30 fps.
// node --expose-gc tools/record-terror-dactyl.cjs ../Terror-Dactyl-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Terror-Dactyl-Review.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadTerrorArt,terrorAtlas,terrorDrawing,startTerrorAction,terrorFloor,moveRider,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','terror','treetops','normal']){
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
 await a.loadReinaStage1();context.fetch=read;await a.loadTerrorArt();assert(a.terrorAtlas.moves);

 const cv=createCanvas(1120,630),c=cv.getContext('2d'),output=createCanvas(960,540),o=output.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 const scenes=[
  ['airArrow',125,216,'Flight and mounted arrow'],['sweep',124,213,'Low wing sweep'],['dive',136,199,'Divebomb'],
  ['fall',138,144,'Hit, mount defeat and dismount'],['guard',84,100,'Approach and guard'],['slash',98,84,'Double slash'],
  ['rush',108,200,'Rushing slash'],['arrow',99,224,'Ground shot'],['airShot',114,211,'Jump shot'],
  ['bowStrike',83,95,'Disarmed  /  Bow strike'],['arrow',101,201,'Disarmed  /  Ground shot'],['airShot',109,204,'Disarmed  /  Jump shot'],
  ['down',145,132,'Knockdown, recovery and defeat']
 ];
 for(const [id,duration,gap,title] of scenes)for(const dir of [1,-1]){
  const g=new a.Glade({start:'treetops',treetopsArea:2,ai:'idle',factions:true,gem:'normal'});
  const r=g.ruins,p=g.p,[mount]=r.terrorEnemies;
  r.protected=0;
  const mounted=['airArrow','sweep','dive','fall'].includes(id);
  if(!mounted){
   g.applyDamage(mount,400,0,-dir,'Finisher',0,'normal',0);
   for(let i=0;i<93;i++)g.advance();
   r.terrorEnemies.shift();
  }
  const e=r.terrorEnemies[0],x=a.W+302-dir*gap/2;
  for(const [actor,at,face] of [[e,x,dir],[p,x+dir*gap,-dir]]){
   const floorY=a.terrorFloor(g,at);
   assert(Number.isFinite(floorY));
   Object.assign(actor,{x:at,face,y:floorY+(actor===e&&mounted?66:0),floorY,vy:0,recoil:0,down:0,stagger:0,hp:actor.max,move:null,transform:null});
  }
  if(title.startsWith('Disarmed'))e.hasAxe=false;
  const poses=new Set();
  for(let j=0;j<duration;j++){
   if(id==='fall'){
    if(j===14||j===41)g.applyDamage(e,j===14?9:400,80,-dir,'Sword',0,'normal',0);
   }else if(id==='down'){
    if(j===12||j===104)g.applyDamage(e,j===12?13:400,120,-dir,'Sword',j===12?215:0,'normal',0);
    if(j===12)e.down=g.frame+51;
   }else if(j===(id==='airArrow'?43:id==='guard'?28:17))a.startTerrorAction(g,e,id);
   if(id==='guard'&&j===45)g.applyDamage(e,3,60,-dir,'Sword',0,'normal',0);
   g.advance();
   if(id==='guard'&&j<22)a.moveRider(g,e,dir*92);
   for(const actor of r.terrorEnemies){
    const d=a.terrorDrawing(g,actor);poses.add(d.name);
    assert(d.i>=0&&d.i<a.terrorAtlas.moves[d.name].frames,d.name+'/'+d.i);
   }
   if(process.env.SAMPLE?j%15!==5:j%2)continue;
   a.paint(c,g);o.resetTransform();
   const w=mounted?824:752,h=w*9/16;
   o.drawImage(cv,0,0,w,h,0,0,960,540);
   o.fillStyle='#121e20';o.fillRect(0,0,960,45);o.fillStyle='#fbd59a';o.font='bold 18px sans-serif';
   o.fillText(mounted?'TERROR-DACTYL':'ELVEN WARRIOR',20,29);
   o.fillStyle='white';o.font='18px sans-serif';o.fillText(title,244,29);
   o.fillStyle='#addecf';o.font='15px sans-serif';o.fillText((dir>0?'Facing right':'Facing left')+'    /    1× speed',754,29);
   if(!ff.stdin.write(output.toBuffer('image/jpeg',93)))await once(ff.stdin,'drain');
   if(++frames%90===0)global.gc?.();
  }
  if(!['fall','guard','down'].includes(id))assert(p.hp<p.max,title);
  console.log(title,dir,[...poses],p.hp);
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
