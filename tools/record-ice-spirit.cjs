// Frostspire and Overgrown Ruins gameplay renderer, simulation and capture at 60 Hz.
// node --expose-gc tools/record-ice-spirit.cjs ../Ice-Spirit-Review.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events'),{createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Ice-Spirit-Review.mp4');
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
vm.runInNewContext(src.split('const $=q=>')[0]+'\n'+atlasCode+'\nthis.api={legacySpriteAsset,Glade,paint,ASSETS,art,loadReinaStage1,loadRuinsSpiritArt,iceSpiritAtlas,ruinsSpiritDrawing,startSpiritMove,spiritDamage,W,FLOOR};',context);
const a=context.api;
async function image(src){const im=new context.Image();return await new Promise((ok,no)=>{im.onload=()=>ok(im);im.onerror=no;im.src=src;});}
async function load(group,key){const d=a.ASSETS[group]?.[key];if(!d||a.art[group][key])return a.art[group][key];if(d.alias)return a.art[group][key]=await load(group,d.alias);const im=await image(d.src.endsWith('.b64')?'data:image/webp;base64,'+fs.readFileSync(path.join(dist,d.src),'utf8').trim():d.src);return a.art[group][key]=a.legacySpriteAsset(group,key,d,im);}
(async()=>{
 for(const f of Object.keys(a.ASSETS))a.art[f]={};
 for(const group of ['background','gems','stoneFX','ruins','ruinsProps','frost','normal']){
  for(const k of Object.keys(a.ASSETS[group]??{})){
   if(group==='frost'&&/^\d+$/.test(k)&&k!=='7')continue;
   if(group==='normal'&&!/^(idle|walk|run|guard|hurt|stagger|knockdown|down|getup|fall|jump|dodge|weapon|hana|combo|ramSupine|knockAir|spin|charge|crouch)/i.test(k))continue;
   await load(group,k);
  }
 }
 for(const group of Object.values(a.art))for(const v of Object.values(group)){
  const im=v?.image;if(im&&!im.naturalWidth)Object.defineProperty(im,'naturalWidth',{value:im.width});
 }
 const read=context.fetch;
 context.fetch=async src=>{const r=await read(src);if(!src.startsWith('assets/reina/'))return r;const m=await r.json();m.moves=Object.fromEntries(Object.entries(m.moves).filter(([k])=>src.includes('/normal/')&&['idle','walk','run','hurt-torso','stagger','knockdown','getup','combo','dodge','shot','slash','jump','drop','crouch'].includes(k)));return{ok:true,json:async()=>m};};
 await a.loadReinaStage1();context.fetch=read;await a.loadRuinsSpiritArt('ice');assert(a.iceSpiritAtlas.manifest);

 const cv=createCanvas(1120,630),c=cv.getContext('2d'),output=createCanvas(960,540),o=output.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>err+=d);const closed=once(ff,'close');let frames=0;
 const names={frost:'Razorback Ridge',intro:'Emergence and pursuit',lob:'Ice Shard Fan',slap:'Flying Slap',drain:'Life Drain',possess:'Possession',fade:'Fade and return',hurt:'Hit reaction and defeat'};
 for(const [action,duration,distance] of [['frost',174,0],['intro',136,430],['lob',110,355],['slap',90,144],['drain',105,214],['possess',204,172],['fade',155,225],['hurt',116,151]]){
  const frost=action==='frost',wide=frost||action==='intro';
  for(const dir of (wide?[1]:[1,-1])){
   const g=new a.Glade({start:frost?'frost':'ruins-test',frostArea:7,ruinsArea:0,spiritDifficulty:action==='lob'?(dir<0?'hard':'easy'):'normal',ai:'idle',spiritPractice:'ice',gem:'normal',gemTime:'unlimited'});
   const e=g.ruins.spirits[0],s=e.spirit;
   if(!frost)Object.assign(e,{x:a.W+560-dir*distance/2,face:dir,y:35});
   if(!frost)Object.assign(g.p,{x:a.W+560+dir*distance/2,face:-dir});
   if(frost){g.options.ai='normal';assert(g.ruins.frost&&s.type==='ice')}
   else if(action==='intro'){s.decision=999;g.options.ai='normal'}
   else {s.born=-100;s.visible=-70;s.first=false}
   const seen=new Set();let peak=0,births=0;const shots=new Set();
   const repeat=action==='lob'&&dir<0;let froze=false;
   for(let j=0;j<(repeat?248:duration);j++){
    if((j===22&&!wide&&action!=='hurt')||(repeat&&j===162)){
     assert(a.startSpiritMove(g,e,action),action)
    }
    if(action==='hurt'&&[20,44,68].includes(j))a.spiritDamage(g,e,j===68?1000:14,42,-dir,'Sword',0,'normal',{});
    g.tick();if(g.p.spiritFrozen>g.frame)froze=true;for(const q of g.ruins.shots)if(!shots.has(q)){shots.add(q);births++}peak=Math.max(peak,g.ruins.shots.length);
    const pose=a.ruinsSpiritDrawing(g,s);seen.add(pose.name);
    a.paint(c,g);o.resetTransform();
    if(action==='lob')o.drawImage(cv,112,80,896,504,0,0,960,540);
    else o.drawImage(cv,wide?0:240,wide?0:185,wide?1120:640,wide?630:360,0,0,960,540);
    o.fillStyle='#0d2037f5';o.fillRect(0,0,960,45);o.fillStyle='#80eaff';o.font='bold 18px sans-serif';o.fillText('ICE SPIRIT',21,29);
    o.fillStyle='white';o.font='18px sans-serif';o.fillText(action==='lob'?(dir>0?'Ice Shard Fan   /   Easy':'Ice Shard Fan   /   Hard   /   Second cast freezes'):names[action],205,29);
    o.fillStyle='#c7e3e3';o.font='15px sans-serif';o.fillText(frost?'FROSTSPIRE':wide?'OVERGROWN RUINS':(dir>0?'Facing right':'Facing left')+'    /    1× speed',742,29);
    if(!ff.stdin.write(output.toBuffer('image/jpeg',93)))await once(ff.stdin,'drain');
    if(++frames%100===0)global.gc?.();
   }
   console.log(action,dir,[...seen],g.p.hp,peak,births);
   assert(seen.has(frost?'form':action==='intro'?'drift':action));
   if(action==='lob'){assert.equal(births,repeat?6:3);assert.equal(froze,repeat);assert(g.p.hp<100)}
   if(action==='possess')assert.equal(g.p.hp,75);
   if(action==='hurt')assert(seen.has('defeat'));
  }
 }
 ff.stdin.end();const [status]=await closed;if(status)throw Error(err);console.log('PASS',frames,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
