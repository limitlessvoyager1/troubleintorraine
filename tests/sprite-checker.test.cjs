const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
test('sprite checker handles independent six-drawing projectile cells and preserves grounded checks',()=>{
 const checker=path.resolve(__dirname,'../tools/check-sprite-sheet.py');
 execFileSync('python3',['-B','-c',String.raw`
import importlib.util, json, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
spec=importlib.util.spec_from_file_location('checker',sys.argv[1]); c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
with tempfile.TemporaryDirectory() as d:
 p=Path(d); manifest=p/'manifest.json'
 def sheet(file,w,h,rows,box):
  im=Image.new('RGBA',(6*w,rows*h));draw=ImageDraw.Draw(im)
  for i in range(rows*6):
   x,y=i%6*w,i//6*h; draw.rectangle((x+box[0],y+box[1],x+box[2],y+box[3]),fill='white')
  im.save(p/file)
 sheet('idle.png',72,72,2,(24,20,47,63))
 sheet('arrow.png',96,32,1,(8,8,80,23))
 m={'cell':[72,72],'baseline':64,'centerX':36,'idleHeight':44,'moves':{'idle':{'file':'idle.png','frames':12}},'projectiles':{'arrow':{'file':'arrow.png','cell':[96,32],'pivot':[80,16],'frames':6,'cols':6,'loop':True}}}
 def check(): manifest.write_text(json.dumps(m));return c.check(manifest)
 assert not check(),check()
 m['projectiles']['arrow']['pivot']=[100,16];assert any('pivot' in e for e in check())
 m['projectiles']['arrow']['pivot']=[80,16];m['projectiles']['arrow']['frames']=5;assert any('at least 6' in e for e in check())
 m['projectiles']['arrow']['frames']=6
 sheet('arrow.png',96,32,1,(0,8,80,23));assert any('touches the cell edge' in e for e in check())
 sheet('arrow.png',96,32,1,(8,8,80,23))
 sheet('idle.png',72,72,2,(24,12,47,52));assert any('baseline' in e for e in check())
 m['pivot']='center';assert not check(),check()
`,checker],{stdio:'pipe'});
});
test('sprite checker validates paged FX coverage, dimensions and edges independently of hero and land sheets',()=>{
 const checker=path.resolve(__dirname,'../tools/check-sprite-sheet.py');
 execFileSync('python3',['-B','-c',String.raw`
import importlib.util,json,sys,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('checker',sys.argv[1]);c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
with tempfile.TemporaryDirectory() as d:
 p=Path(d);m={'cell':[72,72],'pivot':'center','moves':{'spin':{'file':'spin.png','frames':12,'cols':6,'fxCell':[128,128],'fxPages':[{'file':'a.png','frames':6,'cols':3},{'file':'b.png','frames':6,'cols':3}]}}}
 def sheet(file,w,h,cols,rows,edge=False):
  im=Image.new('RGBA',(cols*w,rows*h));draw=ImageDraw.Draw(im)
  for i in range(cols*rows):
   x,y=i%cols*w,i//cols*h;draw.rectangle((x+(0 if edge else 12),y+12,x+w-12,y+h-12),fill='white')
  im.save(p/file)
 def check(): (p/'manifest.json').write_text(json.dumps(m));return c.check(p/'manifest.json')
 sheet('spin.png',72,72,6,2);sheet('a.png',128,128,3,2);sheet('b.png',128,128,3,2)
 assert not check(),check()
 move=m['moves']['spin'];move['fxPages'][1]['frames']=5
 assert any('cover 11' in e for e in check());move['fxPages'][1]['frames']=6
 move['fxPages'][1]['cols']=4;assert any('expected 512x256' in e for e in check());move['fxPages'][1]['cols']=3
 sheet('b.png',128,128,3,2,True);assert any('touches the cell edge' in e for e in check())
 sheet('b.png',128,128,3,2);move['fx']='a.png';assert any('either a single' in e for e in check());del move['fx']
 move['fxCell']=[1500,128];assert any('exceeds 4096px' in e for e in check());move['fxCell']=[128,128]
 (p/'b.png').unlink();assert any('is missing' in e for e in check())
`,checker],{stdio:'pipe'});
});
test('sprite checker accepts a forward-biased effect pivot and rejects off-texture anchors',()=>{
 const checker=path.resolve(__dirname,'../tools/check-sprite-sheet.py');
 execFileSync('python3',['-B','-c',String.raw`
import importlib.util,json,sys,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('checker',sys.argv[1]);c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
with tempfile.TemporaryDirectory() as d:
 p=Path(d);move={'file':'twister.png','fx':'fx.png','frames':12,'cols':4,'fxCell':[96,48],'fxPivot':[12,24]}
 m={'cell':[48,48],'pivot':'center','moves':{'twister':move}}
 def sheet(file,w,h):
  im=Image.new('RGBA',(4*w,3*h));draw=ImageDraw.Draw(im)
  for i in range(12):
   x,y=i%4*w,i//4*h;draw.rectangle((x+7,y+7,x+w-7,y+h-7),fill='white')
  im.save(p/file)
 sheet('twister.png',48,48);sheet('fx.png',96,48)
 def check(): (p/'manifest.json').write_text(json.dumps(m));return c.check(p/'manifest.json')
 assert not check(),check()
 for bad in [[-1,24],[96,24],[12,48],[1],None]:
  move['fxPivot']=bad;assert any('fxPivot' in e for e in check()),check()
`,checker],{stdio:'pipe'});
});
test('sprite checker accepts slope sheets whose lowest foot sits on the slope line, and rejects floating feet',()=>{
 const checker=path.resolve(__dirname,'../tools/check-sprite-sheet.py');
 execFileSync('python3',['-B','-c',String.raw`
import importlib.util,json,math,sys,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('checker',sys.argv[1]);c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
with tempfile.TemporaryDirectory() as d:
 p=Path(d);manifest=p/'manifest.json'
 def line(x,deg):return 150-math.tan(math.radians(deg))*(x-100)
 def sheet(file,deg,drop=0):
  im=Image.new('RGBA',(6*200,2*200));dr=ImageDraw.Draw(im)
  for i in range(12):
   ox,oy=i%6*200,i//6*200
   dr.rectangle((ox+88,oy+40,ox+112,oy+120),fill='white')
   for fx in (78,122):
    bottom=round(line(fx+4,deg))+drop
    dr.rectangle((ox+fx-4,oy+bottom-30,ox+fx+4,oy+bottom-1),fill='white')
  im.save(p/file)
 sheet('idle.png',0);sheet('walk-up.png',20);sheet('walk-down.png',-20)
 # Flat idle: feet on baseline 150.
 m={'cell':[200,200],'baseline':150,'centerX':100,'slopeAnchor':150,'moves':{'idle':{'file':'idle.png','frames':12,'loop':True},
  'walk-up':{'file':'walk-up.png','frames':12,'loop':True,'slope':20},'walk-down':{'file':'walk-down.png','frames':12,'loop':True,'slope':-20}}}
 def check():manifest.write_text(json.dumps(m));return c.check(manifest)
 assert not check(),check()
 sheet('walk-up.png',20,drop=10);errs=check();assert any('slope line' in e for e in errs),errs
 sheet('walk-up.png',0);errs=check();assert any('walk-up' in e and 'slope line' in e for e in errs),errs
`,checker],{stdio:'pipe'});
});
test('sprite checker validates paired overrides of cell, baseline and registration without weakening normal sheets',()=>{
 const checker=path.resolve(__dirname,'../tools/check-sprite-sheet.py');
 execFileSync('python3',['-B','-c',String.raw`
import importlib.util,json,sys,tempfile
from pathlib import Path
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('checker',sys.argv[1]);c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
with tempfile.TemporaryDirectory() as d:
 p=Path(d);manifest=p/'manifest.json'
 def sheet(name,w,h,baseline,center):
  im=Image.new('RGBA',(6*w,2*h));dr=ImageDraw.Draw(im)
  for i in range(12):
   x,y=i%6*w,i//6*h;dr.rectangle((x+center-12,y+baseline-40,x+center+12,y+baseline-1),fill='white')
  im.save(p/name)
 sheet('idle.png',72,72,64,36)
 for form in c.FORMS:sheet('maul-'+form+'.png',120,96,88,45)
 m={'cell':[72,72],'baseline':64,'centerX':36,'idleHeight':40,'moves':{
   'idle':{'file':'idle.png','frames':12},
   'maul':{'file':'maul-{form}.png','frames':12,'paired':True,'cell':[120,96],'baseline':88,'centerX':45}}}
 def check():manifest.write_text(json.dumps(m));return c.check(manifest)
 assert not check(),check()
 m['moves']['maul']['baseline']=64;assert any('baseline is 64' in x and 'maul' in x for x in check())
 m['moves']['maul']['baseline']=88;m['moves']['maul']['centerX']=120;assert any('inside the move cell' in x for x in check())
 m['moves']['maul']['centerX']=45
 sheet('idle.png',72,72,56,36);assert any('idle' in x and 'baseline' in x for x in check())
`,checker],{stdio:'pipe'});
});
