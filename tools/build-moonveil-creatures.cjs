// Offline sprite exports from the same articulated poses used in the live renderer.
// Continuous motion stays on the rig to preserve attack contact and foot timing.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const root=path.join(__dirname,'../dist');
const {drawMoonRig,drawTitanRig}=vm.runInNewContext(['moonveil-beasts','bone-titan']
 .map(n=>fs.readFileSync(path.join(root,n+'.js'),'utf8')).join('\n')+'\n({drawMoonRig,drawTitanRig})');
const quad={idle:85,run:18,rush:44,bite:15,maul:58,hurt:12,form:12,dust:42,recover:45};
const configs={
 'bone-titan':{idle:94,walk:64,fury:68,stab:33,throw:71,recover:45,hurt:12,form:12,dust:48},
 'were-demon':{idle:85,run:18,slash:52,roll:50,neck:15,hurt:12,fall:16,down:25,rise:16,frozen:48,thaw:12,defeat:42,heap:85,form:12,recover:45,dust:42},
 'dread-werewolf':quad,
 'bone-fiend':{...quad,standing:85,combo:41,blast:27,lower:20,stand:20}
};
async function main(){
 for(const [id,anim] of Object.entries(configs)){
  const dir=path.join(root,'assets',id);fs.mkdirSync(dir,{recursive:true});
  const titan=id==='bone-titan',w=titan?656:512,h=titan?624:448,cx=titan?245:256,y=h-(titan?148:118);
  const m={creature:id,cell:[w,h],centerX:cx,baseline:y,idleHeight:titan?333:id==='were-demon'?222:245,moves:{}};
  for(const [key,duration] of Object.entries(anim)){
   const loop=['idle','run','walk','standing','heap','down'].includes(key);
   const name=({lower:'switch',stand:'switch',standing:'idle'})[key]||key;
   const up=id==='were-demon'||id==='bone-fiend'&&['standing','combo','blast','lower','form'].includes(key);
   const frames=Math.max(12,Math.ceil(duration/16)*4);
   const sheet=createCanvas(4*w,h*Math.ceil(frames/4)),ctx=sheet.getContext('2d');
   const cel=createCanvas(w,h),c=cel.getContext('2d');
   for(let i=0;i<frames;i++){
    c.clearRect(0,0,w,h);
    const age=loop?i*duration/frames:i*(duration-1)/(frames-1);
    if(titan)drawTitanRig(c,cx,y,1,age,name,age);
    else drawMoonRig(c,cx,y,1,id,name,age,age,up,null);
    ctx.drawImage(cel,i%4*w,Math.floor(i/4)*h);
   }
   const file=key+'.webp';
   fs.writeFileSync(path.join(dir,file),await sheet.encode('webp',94));
   m.moves[key]={file,frames,cols:4,loop,duration};
  }
  if(!titan)m.pairedManifest='../moonveil-pairs/manifest.json';
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(m,null,2)+'\n');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
