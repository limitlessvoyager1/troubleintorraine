// Assemble pose-compatible cels from the approved modern form atlases.
// No recoloring or scaling; all cels retain the approved 448px grid.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const dir=path.join(__dirname,'../dist/assets/reina');
const forms=['normal','fire','ice','storm','magnetic','earth'];
const crouch=['idle:0','jump:0','jump:1','jump:2','getup:3','jump:10','getup:4','jump:11','idle:1','idle:2','idle:3','idle:4'];
const specials={
 normal:{
  charge:['combo:1','combo:2','combo:3','combo:4','combo:8','combo:9','combo:10','combo:13','combo:14','combo:15','combo:17','idle:0'],
  flying:['jump:0','jump:1','jump:2','slash:2','slash:3','slash:4','slash:5','slash:6','slash:7','slash:8','slash:10','idle:0'],
  dragon:['jump:1','jump:2','combo:7','combo:8','combo:9','combo:10','combo:11','jump:6','jump:8','jump:10','jump:11','idle:0'],
  hyper:['combo:19','combo:20','combo:21','combo:22','combo:3','combo:9','combo:14','combo:15','jump:5','slash:5','slash:8','idle:0'],
  spin:['jump:0','jump:1','drop:4','drop:5','drop:6','dodge:4','dodge:5','dodge:6','drop:8','drop:9','drop:10','idle:0']
 },
 fire:{hyper:['combo:1','combo:2','combo:3','combo:4','combo:7','combo:8','combo:9','combo:10','combo:13','combo:14','combo:15','combo:17']}
};
const arc={jump:[0,0,0,30,65,95,110,100,70,32,0,0],slash:[0,20,55,85,95,85,60,30,0,0,0,0],drop:[0,20,55,85,95,80,55,30,0,0,0,0]};
(async()=>{for(const f of forms){
 const folder=path.join(dir,f),file=path.join(folder,'manifest.json'),m=JSON.parse(fs.readFileSync(file));
 const entries={crouch,...specials[f]},cache=new Map();
 for(const [name,sources] of Object.entries(entries)){
  const canvas=createCanvas(2688,896),ctx=canvas.getContext('2d');
  for(const [i,ref] of sources.entries()){
   const [n,k]=ref.split(':'),j=Number(k),d=m.moves[n];
   if(!cache.has(n))cache.set(n,await loadImage(path.join(folder,d.file)));
   const img=cache.get(n),cell=createCanvas(448,448),cc=cell.getContext('2d');
   cc.drawImage(img,j%d.cols*448,Math.floor(j/d.cols)*448,448,448,0,0,448,448);
   // Remove the drawn vertical trajectory: the live physics already supplies it.
   // For these derived cels, place the lowest visible pixel at the shared baseline.
   const pixels=cc.getImageData(0,0,448,448).data;let bottom=-1;
   for(let y=0;y<448;y++)for(let x=0;x<448;x++)if(pixels[(y*448+x)*4+3]>=8)bottom=Math.max(bottom,y);
   const shift=name==='crouch'?0:431-bottom;
   ctx.drawImage(cell,i%6*448,Math.floor(i/6)*448+shift);
  }
  fs.writeFileSync(path.join(folder,name+'.png'),canvas.toBuffer('image/png'));
  m.moves[name]={file:name+'.png',frames:12,cols:6,...(name==='crouch'?{tell:[0,3],active:[4,4],recover:[5,11],hold:4}:{tell:[0,2],active:[3,8],recover:[9,11]}),sourceCels:sources,shifts:true};
 }
 fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
}})().catch(e=>{console.error(e);process.exitCode=1});
