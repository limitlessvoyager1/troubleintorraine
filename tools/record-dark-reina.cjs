// Review every current sprite through the in-game mind review renderer. This
// is intentionally an art/pose film, not an AI boss fight. Usage:
// node --expose-gc tools/record-dark-reina.cjs ../Dark-Reina-All-Animations.mp4
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),{once}=require('events');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'Dark-Reina-All-Animations.mp4');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const context={Math:Object.create(Math),console,document:{createElement:()=>createCanvas(1,1)},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8')),text:async()=>fs.readFileSync(path.join(dist,src),'utf8')})};
const paletteCode=src.slice(src.indexOf('function reinaLegacyPalette('),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\nconst REINA_STAGE1_FORMS=["normal","fire","ice","storm","magnetic","earth"];\n'+paletteCode+'\nthis.api={ASSETS,sprite,reinaSprite,legacySpriteAsset,darkReinaManifests,darkReinaCatalog,darkReinaReviewMove,paintDarkReinaMind,DARK_REINA_FORMS};',context);
const a=context.api;
const image=src=>loadImage(src.startsWith('data:')?Buffer.from(src.slice(src.indexOf(',')+1),'base64'):fs.readFileSync(path.join(dist,src)));
(async()=>{
 const manifests=await a.darkReinaManifests(),catalog=a.darkReinaCatalog(a.ASSETS,manifests);
 const highlights=process.argv.includes('--highlights'),fps=highlights?30:15;
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','ignore','pipe']});
 let error='';ff.stderr.on('data',v=>error+=v);ff.stdin.on('error',v=>console.error(v));const complete=once(ff,'close');
 let count=0;const review=[];
 for(const form of a.DARK_REINA_FORMS){
  const samples=form==='underwater'?['idle','swim','surge','combo','dart','twister','ko-back']:['idle','walk','run','combo','charge','slash','jump','dodge','knockdown','activate'];
  const entries=highlights?catalog[form].filter(e=>e.kind==='sheet'&&samples.includes(e.name)):catalog[form];
  for(const entry of entries){
   const data=await a.darkReinaReviewMove(form,entry,manifests[form],a.ASSETS,a.reinaSprite,a.legacySpriteAsset,image,createCanvas);
   assert.equal(data.count,entry.frames);
   const start=count;let n=0;
   for(let i=0;i<data.count;i++){
    const view=data.frames(i);
    assert(view.light.image.width>0&&view.dark.image.height>0);
    assert.equal(view.light.px,view.dark.px);assert.equal(view.light.py,view.dark.py);assert.equal(view.light.scale,view.dark.scale);
    a.paintDarkReinaMind(c,a.sprite,{...view,form,name:entry.name,kind:entry.kind,index:i,total:data.count,tick:count,mirror:form==='storm'||form==='earth'});
    if(form==='normal'&&entry.name==='idle'&&entry.kind==='sheet'&&i===0)fs.writeFileSync(out.replace(/\.mp4$/i,'-preview.jpg'),canvas.toBuffer('image/jpeg',94));
    const jpeg=canvas.toBuffer('image/jpeg',88),reps=highlights?2:data.count===1?4:1;
    for(let r=0;r<reps;r++){if(!ff.stdin.write(jpeg))await once(ff.stdin,'drain');count++;}
    n++;
   }
   review.push({form,kind:entry.kind,move:entry.name,cels:n,at:Number((start/fps).toFixed(2)),duration:Number(((count-start)/fps).toFixed(2))});
   if(review.length%20===0)global.gc?.();
  }
  console.log(form,entries.length,'entries reviewed',count,'video frames');
 }
 ff.stdin.end();const [status]=await complete;if(status)throw Error(error);
 fs.writeFileSync(out.replace(/\.mp4$/i,'-index.json'),JSON.stringify({fps,frames:count,review},null,2));
 console.log('Recorded',count,'frames',out);
})().catch(e=>{console.error(e);process.exit(1);});
