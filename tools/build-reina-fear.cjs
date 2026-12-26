// Reuse the approved six outfits and their joint landmarks. The chill tint
// and glints are drawn in-game so attacks can retain the same effect.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {rig,layers,drawLand,sheet}=require('./build-reina-injury.cjs');
// Hip offset, knee tension, torso lean, head pitch and weapon-arm angle.
// Small irregular shivers followed by a full recoil and recovery to guard.
const poses={
 fear:[
  [-3,7,3,-6,10,9],[-5,9,5,-8,14,14],[-2,6,1,-4,8,6],
  [-4,8,4,-7,13,12],[-1,5,2,-3,7,5],[-3,8,5,-6,11,10],
  [-6,10,6,-9,15,16],[-4,7,3,-5,9,8],[-5,9,5,-8,13,13],
  [-2,6,2,-4,6,4],[0,4,1,-2,5,2],[-2,6,2,-4,8,7]
 ],
 'snap-out':[
  [-4,8,4,-7,12,11],[-5,11,6,-8,16,15],[-3,13,6,-3,14,9],
  [1,10,4,3,6,-3],[3,5,2,5,-8,-8],[1,2,1,1,-12,-4],
  [-2,0,-1,-4,6,6],[-1,2,0,-2,10,4],[2,4,2,3,-6,-5],
  [3,2,1,4,-4,-7],[2,1,0,2,-2,-4],[1,0,0,1,0,-1]
 ]
};
(async()=>{
 for(const [form,r] of Object.entries(rig)){
  const dir=path.resolve(__dirname,'../dist/assets/reina',form),file=path.join(dir,'manifest.json');
  const m=JSON.parse(fs.readFileSync(file)),base=createCanvas(448,448),rock=form==='earth';
  base.getContext('2d').drawImage(await loadImage(path.join(dir,rock?'stagger.png':'hurt-torso.png')),rock?-448:-896,0);
  const parts=layers(base,r,form);
  for(const [name,frames] of Object.entries(poses)){
   const bytes=sheet((c,i)=>{
    const [x,y,knee,lean,nod,arm]=frames[i],rad=Math.PI/180;
    drawLand(c,r,parts,i,false,form,{x,y,knee,lean:lean*rad,nod:nod*rad,arm:arm*rad});
   });
   fs.writeFileSync(path.join(dir,name+'.png'),bytes);
   m.moves[name]={file:name+'.png',frames:12,cols:6,loop:name==='fear',ticks:name==='fear'?3:2,motionCheck:true};
  }
  fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
