const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),{spawnSync}=require('child_process');
test('motion checker rejects shifted duplicates, accepts articulated silhouettes',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'motion-check-'));
 try{
 const py=`from PIL import Image,ImageDraw
from pathlib import Path
import json,sys
p=Path(sys.argv[1])
m={'cell':[80,80],'centerX':40,'baseline':70,'idleHeight':40,'motionCheck':True,'moves':{'walk':{'file':'walk.png','frames':12,'cols':6,'shifts':True}}}
(p/'manifest.json').write_text(json.dumps(m))
for varied in [False,True]:
 out=Image.new('RGBA',(480,160))
 for i in range(12):
  c=Image.new('RGBA',(80,80));d=ImageDraw.Draw(c);x=30+i%3
  d.rectangle((x,30,x+20,69),fill='white')
  d.rectangle((x-5-(i if varied else 0),30+(i*3 if varied else 10),x+1,36+(i*3 if varied else 10)),fill='white')
  out.alpha_composite(c,(i%6*80,i//6*80))
 out.save(p/('varied.png' if varied else 'walk.png'))
`;
 assert.equal(spawnSync('python3',['-c',py,dir]).status,0);
 const check=()=>spawnSync('python3',[path.resolve(__dirname,'../tools/check-sprite-sheet.py'),path.join(dir,'manifest.json')],{encoding:'utf8'});
 const fail=check();assert.notEqual(fail.status,0);assert.match(fail.stdout+fail.stderr,/distinct|duplicate|motion/i);
 fs.copyFileSync(path.join(dir,'varied.png'),path.join(dir,'walk.png'));const pass=check();assert.equal(pass.status,0,pass.stdout+pass.stderr);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
