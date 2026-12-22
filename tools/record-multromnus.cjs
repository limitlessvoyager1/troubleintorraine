// Real King Multromnus gameplay renderer, 60 Hz simulation / 30 fps recording.
// node --expose-gc tools/record-multromnus.cjs ../King-Multromnus.mp4
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{once}=require('node:events'),{createCanvas,Image}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),output=path.resolve(process.argv[2]||'King-Multromnus.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const context={Math:Object.create(Math),console,location:{protocol:'http:',search:'?level=multromnus&checkpoint=1'},URLSearchParams,
 document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=fs.readFileSync(path.join(dist,v));}},
 fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
let seed=19;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src.split("const $=q=>")[0]+'\nthis.api={Glade,paint,loadUnderwaterArt,loadMultromnusArt};',context);
const a=context.api;
// Closed-loop playthrough. Only use directional input and normal player actions.
function drive(g){
 const s=g.underwaterTest,f=s.frame,i=s.checkpoint;
 const tap=k=>{s.action(k,true);s.action(k,false);};
 const e=s.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
 const dx=e?e.x-s.x:0,dist=Math.abs(dx),forward=s.escape?-1:1;
 let x=forward,y=[550,Math.max(292,755-s.x*.29),566,662,s.x<790?510:348,438,537][i],button=null;
 if(e&&dist<520&&(!s.escape||s.x>1270)){
  const sign=Math.sign(dx)||1;
  y=e.y+30;
  if(i===3)y=Math.max(565,y);
  x=sign;
  if(dist<298){
   if(s.face===sign&&!s.move&&!s.glide){
    if(dist<120)button='attack';
    else if(Math.abs(y-s.y)<55&&s.energy>=25&&dist>202)button='special';
    else if(Math.abs(y-s.y)<30)button='shot';
   }
   if(dist<195&&dist>122)x=0;
   if(dist<118&&s.move?.name==='combo'&&f%12===0)button='attack';
  }
 }else if(s.exposed){
  if(s.x>930&&s.energy>=25&&!s.move)button='special';
  else if(s.x>1095&&!s.move)button='shot';
 }else if(f%82===39&&Math.abs(s.y-y)<70&&(!e||dist>580)&&s.x<1640)button='jump';
 if(s.escape&&s.x<1220){x=-1;y=538;if(f%46===0)button='jump';}
 if(button==='special')x=s.face;
 g.input.x=x;g.input.y=Math.abs(y-s.y)>14?Math.sign(y-s.y):0;
 if(button)tap(button);
}
async function run(){
 const dry=!!process.env.DRY,stills=!!process.env.STILLS;
 const g=new a.Glade({start:'multromnus',gem:'normal',ai:'live',heroHP:false,trollHP:false});
 const cv=createCanvas(1120,630),c=cv.getContext('2d');
 if(!dry)await Promise.all([a.loadUnderwaterArt(),a.loadMultromnusArt()]);
 let enc,closed;
 if(!dry&&!stills){
  enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit']});closed=once(enc,'close');
 }
 let last=-1,end=0,min=100,n=0;
 const events=[],cue=(name)=>events.push([n,name]);
 let hp=g.p.hp,lastMove,lastStroke;

 const seen=new Set();
 for(;n<12500;n++){
  let s=g.underwaterTest;min=Math.min(min,g.p.hp);
  if(s.checkpoint!==last){
   cue(s.room.name);console.log(n,s.room.name,Math.ceil(g.p.hp));seen.add(s.checkpoint);last=s.checkpoint;
  }
  if(hp>g.p.hp)cue('hurt');
  hp=g.p.hp;
  if(s.move!==lastMove&&s.move)cue(s.move.name);
  lastMove=s.move;
  if(s.strokeStart!==lastStroke&&s.strokeStart!==null)cue('stroke');
  lastStroke=s.strokeStart;
  if(s.enemies.some(e=>e.started===s.frame&&e.state==='defeat'))cue('defeat');
  if(s.burst===s.frame)cue(s.core?'heartHit':'break');
  if(s.ending===1)cue('descent');
  if(s.ko)throw Error('Reina knocked out at '+n);
  if(process.env.TRACE&&n%90===0)console.log(n,Math.round(s.x),Math.round(s.y),s.move?.name,s.core,Math.ceil(g.p.hp),...s.enemies.map(e=>[Math.round(e.x),Math.round(e.y),e.hp,e.state]));
  if(!dry&&n%2===0&&(!stills||n%180===36)){
   a.paint(c,g);
   const buf=cv.toBuffer('image/jpeg',94);
   if(stills)fs.writeFileSync(output+'/'+String(n).padStart(5,'0')+'.jpg',buf);
   else if(!enc.stdin.write(buf))await once(enc.stdin,'drain');
   if(n%120===0)global.gc?.();
  }
  if(s.cleared&&++end>=100)break;
  drive(g);g.advance();
 }
 if(process.env.EVENTS)fs.writeFileSync(process.env.EVENTS,JSON.stringify({n,events}));
 console.log('frames',n,'minimum HP',min);
 if(enc){enc.stdin.end();assert.equal((await closed)[0],0);}
 assert.equal(seen.size,7);assert(g.underwaterTest.cleared);
}
run().catch(err=>{console.error(err);process.exit(1);});
