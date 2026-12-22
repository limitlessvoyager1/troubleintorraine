// Run from repository root with @napi-rs/canvas installed.
(async()=>{
const fs=require('fs'),{createCanvas,Path2D}=require('@napi-rs/canvas');
const art=Function('Path2D',fs.readFileSync('dist/chromashade-art.js','utf8')+';return ChromaArt;')(Path2D);
const out='dist/assets/chromashade/';
art.load(await require('@napi-rs/canvas').loadImage(out+'rig.webp'));
fs.mkdirSync(out,{recursive:true});
const w=606,h=540,baseline=506,scale=1.3;
const manifest={atlas:"rig.webp",creature:'chromashade',cell:[w,h],centerX:w/2,baseline,moves:art.moves,scale,expressions:Object.keys(art.palettes).slice(0,6),elements:art.elements};
const render=(id,n,layer='full',mood='normal',element='')=>{
 const cell=createCanvas(w,h),c=cell.getContext('2d');
 c.translate(w/2,['climbUp','climbDown'].includes(id)?405:baseline);c.scale(scale,scale);
 art.draw(c,id,n,mood,element,layer);return cell;
};
function save(im,name){fs.writeFileSync(out+name+'.png',im.toBuffer('image/png'))}
function sheet(id,layer='full',mood='normal',element=''){
 const m=art.moves[id],im=createCanvas(w*6,h*Math.ceil(m.frames/6)),c=im.getContext('2d');
 for(let i=0;i<m.frames;i++){
  const cell=render(id,i,layer,mood,element),x=i%6*w,y=Math.floor(i/6)*h;
  if(!m.offsets)m.offsets=[];
  if(layer==='full'){
   const data=cell.getContext('2d').getImageData(0,0,w,h).data;
   let pos=data.length-1;while(pos>0&&data[pos]<33)pos-=4;
   m.offsets[i]=baseline-Math.floor(pos/(4*w));
  }
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(cell,x,y+m.offsets[i]);c.restore();
 }
 return im;
}
const batch=process.env.BATCH;
if(!batch){
 const cp=require('child_process');
 for(let i=0;i<Object.keys(art.moves).length;i+=4){
  cp.execFileSync(process.execPath,[__filename,...process.argv.slice(2)],{env:{...process.env,BATCH:String(i)},stdio:'inherit'});
  Object.assign(manifest.moves,JSON.parse(fs.readFileSync(out+'batch.json')));
 }
 fs.unlinkSync(out+'batch.json');
}else{
 const group=Object.entries(art.moves).slice(+batch,+batch+4);
 for(const [id,m] of group){
 if(!m.loop&&!['hit','rise','fall','defeat','appear','fade','lick','taunt','ripple'].includes(id)){
  m.tell=[0,4];m.active=[5,m.frames-5];m.recover=[m.frames-4,m.frames-1];m.hit=6;
 }
 if(id==='swipe'){m.tell=[0,3];m.active=[4,6];m.recover=[7,11];m.hit=5;}
 save(sheet(id),id);
 if(process.argv.includes('--quick'))continue;
 if(fs.existsSync(out+id+'-mask.png')&&process.argv.includes('--resume'))continue;
 for(const el of art.elements)save(sheet(id,'overlay','normal',el),id+'-'+el);
 save(sheet(id,'tail'),id+'-tail');
 const mask=sheet(id,'body'),c=mask.getContext('2d'),pixels=c.getImageData(0,0,mask.width,mask.height),data=pixels.data;
 for(let j=0;j<data.length;j+=4){
  const r=data[j],g=data[j+1],b=data[j+2];
  data[j]=g>r&&g>60?255:0;data[j+1]=b>r&&g<60&&b>84?255:0;data[j+2]=0;
  if(!data[j]&&!data[j+1])data[j+3]=0;
 }
 c.putImageData(pixels,0,0);save(mask,id+'-mask');
}
fs.writeFileSync(out+'batch.json',JSON.stringify(Object.fromEntries(group)));
 process.exit(0);
}
for(const mood of manifest.expressions)save(sheet('idle','head',mood),'face-'+mood);
const tongue=createCanvas(256*6,96),pen=tongue.getContext('2d');
for(let i=0;i<12;i++){
 const x=i%6*256,y=Math.floor(i/6)*48+24;
 pen.beginPath();pen.moveTo(x+4,y);pen.bezierCurveTo(x+70,y+25*Math.sin(i*.6),x+135,y-21*Math.sin(i*.6),x+236,y);
 for(const [color,width] of [['#681531',11],['#fa5978',8],['#ffadc3',3]]){pen.strokeStyle=color;pen.lineWidth=width;pen.stroke()}
 pen.beginPath();pen.ellipse(x+236,y,14,8,0,0,Math.PI*2);pen.fillStyle='#f24e73';pen.fill();
}
save(tongue,'tongue');
fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,1)+'\n');
})();
