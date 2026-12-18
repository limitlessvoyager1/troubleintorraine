"""Generate turning and six-form cocoon/capture review art from the approved rig."""
from pathlib import Path
import sys
ROOT=Path(sys.argv[1]).resolve()
source=(ROOT/'tools/build-silk-weaver.py').read_text().split('moves={};cache={}')[0]
exec(compile(source,'build-silk-weaver.py','exec'))
man=json.loads((OUT/'manifest.json').read_text())
idle=man['idleHeight']
frames=[]
for i in range(12):
 fr=pose('walk',i);b=bbox(fr);fr=fr.crop(b)
 factor=.34+.66*abs(math.cos(math.pi*i/11))
 if i>=6:fr=fr.transpose(Image.Transpose.FLIP_LEFT_RIGHT);px=b[2]-CX
 else:px=CX-b[0]
 fr=fr.resize((round(fr.width*factor),fr.height),Image.Resampling.LANCZOS)
 c=Image.new('RGBA',(CW,CH));c.alpha_composite(fr,(round(CX-px*factor),B-fr.height));frames.append(c)
sheet(frames).save(OUT/'turn.png',compress_level=4)
man['moves']['turn']={'file':'turn.png','frames':12,'cols':6,'shifts':True,'motionCheck':True}
heroX=CX+200
def hero_frame(form, i, face, anchor, wrap, mode):
 folder=ROOT/'dist/assets/reina'/form;m=json.loads((folder/'manifest.json').read_text());w,h=m['cell'];scale=(166/118)*idle/m['idleHeight']
 posekey='stagger' if 'stagger' in m['moves'] else 'hurt-torso'
 q=m['moves'][posekey];src=Image.open(folder/q['file']).convert('RGBA');k=i%q['frames']
 fr=src.crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h))
 if face<0:fr=fr.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 b=bbox(fr);fr=fr.crop(b);px=(m['centerX'] if face>0 else w-m['centerX'])-b[0];py=m['baseline']-b[1]
 fr=fr.resize((round(fr.width*scale),round(fr.height*scale)),Image.Resampling.LANCZOS)
 c=Image.new('RGBA',(CW,CH));c.alpha_composite(fr,(round(anchor-px*scale),round(B-py*scale)))
 silk=Image.new('RGBA',c.size);d=ImageDraw.Draw(silk)
 for j in range(wrap):
  y=B-17-j*15;radius=23+int(21*math.sin(math.pi*(j+1)/15));phase=.7*i+j
  points=[(anchor+math.cos(t)*radius,y+math.sin(t)*8+4*math.sin(phase+t)) for t in [k*math.pi/12 for k in range(25)]]
  d.line(points,fill=(73,88,87,205),width=7);d.line(points,fill=(222,238,232,245),width=4)
  d.line([(anchor-radius,y),(anchor+radius,y-12)],fill=(242,246,236,205),width=3)
 if wrap>4:
  for side in (-1,1):
   d.line([(anchor+side*35,B-165),(anchor+side*48,B-90),(anchor+side*50,B-35),(anchor+side*65,B-1)],fill=(201,222,215,190),width=3)
 c.alpha_composite(silk);return ground(c)
for f in FORMS:
 caught=[];pair=[]
 for i in range(12):
  caught.append(hero_frame(f,i,1,CX,12-(i//3)*3,'caught'))
  c=hero_frame(f,i,-1,heroX,max(0,8-i),'pair')
  spider=pose('pair',i)
  # Body stays on its own anchor; front claw/fangs reach toward the wrapped victim.
  c.alpha_composite(spider);pair.append(ground(c))
 sheet(caught).save(OUT/f'web-caught-{f}.png',compress_level=4)
 sheet(pair).save(OUT/f'web-bite-{f}.png',compress_level=4)
 print(f,flush=True)
man['moves']['web-caught']={'file':'web-caught-{form}.png','frames':12,'cols':6,'shifts':True,'motionCheck':True}
man['moves']['web-bite']['reinaX']=heroX
(OUT/'manifest.json').write_text(json.dumps(man,indent=2)+'\n')
