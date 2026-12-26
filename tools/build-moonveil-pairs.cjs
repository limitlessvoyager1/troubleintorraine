// One contact cycle per 15 ticks. A single pivot keeps the grip fixed on a turn.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),out=path.join(dist,'assets/moonveil-pairs');
const draw=vm.runInNewContext(fs.readFileSync(path.join(dist,'moonveil-beasts.js'),'utf8')+'\ndrawMoonRig');
const m={cell:[432,320],centerX:216,baseline:252,frames:12,cols:4,ticks:15,moves:{}};
fs.mkdirSync(out,{recursive:true});
async function build(){
 for(const form of ['normal','fire','ice','storm','magnetic','earth']){
  for(const kind of ['were-demon','dread-werewolf','bone-fiend']){
   const neck=kind==='were-demon',attack=neck?'neck':'maul',pose=neck?'hurt-torso':'pinned';
   const source=await loadImage(path.join(dist,'assets/reina',form,pose+'.png'));
   const sheet=createCanvas(1728,960),ctx=sheet.getContext('2d');
   for(let i=0;i<12;i++){
    const cel=createCanvas(432,320),c=cel.getContext('2d'),a=i*Math.PI/6;
    const player=()=>{
     const k=neck?[1,1,2,2,3,3,2,2,1,1,0,1][i]:[5,6,7,8,8,9,8,7,6,5,4,4][i];
     c.save();c.translate(neck?297:267,252);
     c.rotate((neck?.055:.026)*Math.sin(a));c.scale((neck?-1:1)*.71,.71);
     c.drawImage(source,k%6*448,Math.floor(k/6)*448,448,448,-224,-432,448,448);c.restore();
    };
    if(neck)player();
    draw(c,216,252,1,kind,'hold',i*15/12,i,neck,attack,neck?null:player);
    ctx.drawImage(cel,i%4*432,Math.floor(i/4)*320);
   }
   const file=kind+'-'+form+'.webp';
   fs.writeFileSync(path.join(out,file),sheet.toBuffer('image/webp',95));
   m.moves[kind+'-'+form]={file,attack,form,kind,playerOffset:neck?81:51};
  }
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(m,null,2)+'\n');
}
build().catch(e=>{console.error(e);process.exitCode=1;});
