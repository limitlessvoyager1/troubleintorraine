"""Build the redesigned Silk Weaver's frame atlases from the approved concept's articulated art kit.
Usage: python3 tools/build-silk-weaver.py <project-root> [rig-png]
All positions are in atlas pixels; stable joints, six walking legs and two curved claw legs.
"""
from PIL import Image, ImageDraw, ImageEnhance
from pathlib import Path
import math,json,sys

ROOT=Path(sys.argv[1]);SRC=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'art-briefs/silk-weaver-rig.png'
OUT=ROOT/'dist/assets/cave-spider';OUT.mkdir(parents=True,exist_ok=True)
rig=Image.open(SRC).convert('RGBA')
def bbox(im):return im.getchannel('A').point(lambda x:255 if x>32 else 0).getbbox()
def part(rect):
 im=rig.crop(rect);return im.crop(bbox(im))
abd=part((0,0,1090,575));head=part((1120,0,1760,575))
thigh=part((0,585,393,887));shin=part((395,585,895,887))
claw=part((895,585,1330,887));joint=part((1340,585,1510,887))
CW,CH,CX,B=680,432,282,408
FORMS=('normal','fire','ice','storm','magnetic','earth')
# Near and far limbs are subtly differentiated by light, not by color.
def shade(im,light):
 if light==1:return im
 return ImageEnhance.Brightness(im).enhance(light)
def composite(c,src,xy,size,angle=0,light=1):
 w,h=(max(1,round(z)) for z in size)
 im=shade(src.resize((w,h),Image.Resampling.LANCZOS),light)
 if abs(angle)>.01:im=im.rotate(-angle,Image.Resampling.BICUBIC,expand=True)
 c.alpha_composite(im,(round(xy[0]-im.width/2),round(xy[1]-im.height/2)))
def segment(c,texture,a,b,thickness,light):
 dx,dy=b[0]-a[0],b[1]-a[1]
 composite(c,texture,((a[0]+b[0])/2,(a[1]+b[1])/2),(math.hypot(dx,dy)+9,thickness),math.degrees(math.atan2(dy,dx)),light)
def hooked(c,a,b,light):
 # Use the real curved claw's joint and tip, not a straight stretched substitute.
 # A rigid similarity transform maps the source joint and tip to the pose's two endpoints.
 ax,ay=35,43;bx,by=398,251
 vx,vy=bx-ax,by-ay;dx,dy=b[0]-a[0],b[1]-a[1]
 d=vx*vx+vy*vy;u=(dx*vx+dy*vy)/d;v=(dy*vx-dx*vy)/d
 tx=a[0]-u*ax+v*ay;ty=a[1]-v*ax-u*ay
 inv=1/(u*u+v*v)
 layer=shade(claw,light).transform((CW,CH),Image.Transform.AFFINE,(u*inv,v*inv,(-u*tx-v*ty)*inv,-v*inv,u*inv,(v*tx-u*ty)*inv),Image.Resampling.BICUBIC)
 c.alpha_composite(layer)
def ground(c):
 b=bbox(c);assert b
 delta=B-b[3]
 if delta:
  q=Image.new('RGBA',c.size);q.alpha_composite(c,(0,delta));return q
 return c

# A pose channels a distinct anticipation, strike and return for each attack.
STRIKE=[0,.05,.18,.4,.8,1,.93,.74,.40,.18,.04,0]
WIND=[0,.25,.5,.78,1,.18,0,0,0,0,0,0]
def pose(move,i):
 n=6 if move=='hurt' else 12
 t=math.tau*i/n;u=i/(n-1);breath=1.4*math.sin(t);hit=wind=lean=drop=tilt=abdtilt=clawLift=tuck=collapse=0
 if move in ('claw-left','claw-right'):
  wind=WIND[i];hit=STRIKE[i];lean=-12*wind+16*hit;drop=7*wind-3*hit;tilt=-9*wind+7*hit
 elif move in ('web','wall'):
  wind=WIND[i];hit=STRIKE[i];lean=-10*wind+8*hit;drop=-4*wind+4*hit;abdtilt=-18*wind+10*hit;clawLift=hit*(1 if move=='web' else .7)
 elif move in ('bite','pair'):
  if move=='bite':wind=WIND[i];hit=STRIKE[i]
  else:hit=[1,.96,.8,.67,.51,.37,.26,.15,.08,.03,0,0][i]
  lean=-13*wind+24*hit;drop=9*wind-12*hit;tilt=-11*wind+17*hit;clawLift=.24*hit
 elif move in ('ambush','ceiling-ambush'):
  tuck=[0,.13,.36,.65,.93,1,.85,.55,.3,.1,.03,0][i];drop=15*tuck
  if move=='ceiling-ambush':clawLift=tuck;tilt=-12*tuck
  else:lean=13*tuck;tilt=13*tuck
 elif move=='hurt':
  hit=math.sin(math.pi*u);lean=-16*hit;drop=5*hit;tilt=-12*hit
 elif move=='defeat':
  collapse=u;drop=62*math.sin(math.pi*u/2);lean=-9*u;tilt=20*u;abdtilt=-12*u
 by=B-108+drop+breath
 c=Image.new('RGBA',(CW,CH))
 # Draw three far walking legs and far foreclaw, body, then near side.
 for side in ('far','near'):
  near=side=='near';light=1.13 if near else .81
  if near:
   composite(c,abd,(CX-65+lean*.65,by-33),(201,118),-6+abdtilt,1.10)
   composite(c,head,(CX+63+lean,by-4),(125,104),tilt,1.15)
  hips=[-60,-24,15,48]
  knees=[-139,-78,49,118] if near else [-116,-56,68,133]
  feet=[-193,-108,63,185] if near else [-166,-85,91,198]
  for j in range(4):
   # Front claw articulates independently; the other six legs support weight.
   hip=(CX+hips[j]+lean,by+(14 if near else -1))
   phase=t+math.pi*((j+(0 if near else 1))%2)
   step=lift=0
   if move in ('walk','rush'):
    step=(31 if move=='walk' else 47)*math.cos(phase)
    lift=max(0,math.sin(phase))*(20 if move=='walk' else 37)
   elif move=='idle':step=1.9*math.sin(t+j)
   kx=CX+knees[j]+lean*.55+step*.5
   ky=by-(42 if j<3 else (91 if near else 68))+(j%2)*7
   fx=CX+feet[j]+step+lean*.16
   fy=B-7-lift-(0 if near else 8)
   if j==3:
    fy=by-(12 if near else 22)+3*math.sin(phase)
    # Stroke sides are genuinely distinct; opposite claw braces.
    strike_side=(move=='claw-left' and not near) or (move=='claw-right' and near)
    if strike_side:
     kx+=-23*wind+35*hit;ky-=35*wind;fx+=-36*wind+34*hit;fy+=-76*wind+25*hit
    if move in ('web','wall'):
     kx-=18*wind;ky-=18*wind
     fx-=25*wind;fy-=30*wind
     fx+=25*hit;fy-= (34 if move=='web' else 4)*hit
    if clawLift:fy-=43*clawLift;ky-=18*clawLift
   if tuck:
    kx=CX+(kx-CX)*(1-.22*tuck);fx=CX+(fx-CX)*(1-.30*tuck);fy-=(34+8*j)*tuck;ky+=18*tuck
   if collapse:
    kx=CX+(kx-CX)*(1-.10*collapse);ky+=collapse*27;fx=CX+(fx-CX)*(1-.20*collapse)
    if j==3:fy=min(B-6,fy+30*collapse)
   segment(c,thigh,hip,(kx,ky),31 if near else 25,light)
   composite(c,joint,(kx,ky),(20,19),0,light)
   if j==3:hooked(c,(kx,ky),(fx,fy),light)
   else:segment(c,shin,(kx,ky),(fx,fy),23 if near else 19,light)
 # Terrain motion in-game supplies the actual leap elevation; grounded sheet offsets
 # remain fixed so landing has no unexpected camera/anchor displacement.
 return ground(c)

def sheet(frames):
 out=Image.new('RGBA',(CW*6,CH*math.ceil(len(frames)/6)))
 for i,fr in enumerate(frames):out.alpha_composite(fr,((i%6)*CW,(i//6)*CH))
 return out
moves={};cache={}
for name in ('idle','walk','rush','web','wall','ambush','ceiling-ambush','claw-left','claw-right','bite','hurt','defeat','pair'):
 n=6 if name=='hurt' else 12;frames=[pose(name,i) for i in range(n)];cache[name]=frames
 if name=='pair':continue
 sheet(frames).save(OUT/(name+'.png'),compress_level=5)
 spec={'file':name+'.png','frames':n,'cols':6}
 if name in ('idle','walk','rush'):spec['loop']=True
 elif name=='hurt':spec['short']=True
 elif name!='defeat':spec.update(tell=[0,4],active=[5,7],recover=[8,11],hit=6,shifts=True)
 moves[name]=spec
heights=[bbox(f)[3]-bbox(f)[1] for n in ('idle','walk') for f in cache[n]]
idle=round(sum(heights)/len(heights));print('Weaver idle atlas height',idle,'range',min(heights),max(heights),flush=True)
reinaX=CX+151
indices=[0,0,1,1,2,2,3,3,4,4,5,5]
offsets=[0,-1,-3,-5,-7,-9,-12,-16,-18,-20,-21,-22]
for form in FORMS:
 folder=ROOT/'dist/assets/reina'/form;man=json.loads((folder/'manifest.json').read_text());w,h=man['cell'];scale=(166/118)*idle/man['idleHeight']
 src=Image.open(folder/man['moves']['hurt-torso']['file']).convert('RGBA');frames=[]
 for i,k in enumerate(indices):
  fr=src.crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  b=fr.getchannel('A').getbbox();fr=fr.crop(b);px=w-man['centerX']-b[0];py=man['baseline']-b[1]
  fr=fr.resize((round(fr.width*scale),round(fr.height*scale)),Image.Resampling.LANCZOS)
  cell=Image.new('RGBA',(CW,CH));cell.alpha_composite(fr,(round(reinaX-px*scale),round(B-py*scale)))
  # Wrap strands around the body; they progressively snap away during release.
  web=Image.new('RGBA',cell.size);d=ImageDraw.Draw(web)
  alpha=round(220*max(0,1-(i-3)/8)) if i>3 else 220
  for j in range(10):
   y=B-30-j*19;d.line([(reinaX-27,y-4),(reinaX+26,y+8),(reinaX+31,y-1)],fill=(222,235,230,alpha),width=3)
  cell.alpha_composite(web);cell.alpha_composite(cache['pair'][i],(offsets[i],0));frames.append(ground(cell))
 sheet(frames).save(OUT/f'web-bite-{form}.png',compress_level=5)
 if form=='normal':
  diag=Image.new('RGB',(1080,500),(65,69,75))
  for j,k in enumerate([0,1,3,5,7,9,10,11]):
   fr=frames[k].copy();fr.thumbnail((270,245));diag.paste(fr,(j%4*270,j//4*250),fr)
  diag.save(ROOT/'weaver-paired-review.jpg',quality=94)
moves['web-bite']={'file':'web-bite-{form}.png','frames':12,'cols':6,'paired':True,'reinaX':reinaX,'shifts':True,'active':[0,4],'recover':[5,11],'hit':0}
(OUT/'manifest.json').write_text(json.dumps({'creature':'cave-spider','cell':[CW,CH],'baseline':B,'centerX':CX,'idleHeight':idle,'moves':moves},indent=2)+'\n')
diag=Image.new('RGB',(1440,900),(65,69,75));d=ImageDraw.Draw(diag)
for j,name in enumerate(('idle','walk','rush','web','wall','ambush','ceiling-ambush','claw-left','claw-right','bite','hurt','defeat')):
 fr=cache[name][0 if name=='idle' else min(6,len(cache[name])-1)].copy();fr.thumbnail((360,275));x=j%4*360;y=j//4*300
 diag.paste(fr,(x,y),fr);d.text((x+15,y+276),name,fill='white')
diag.save(ROOT/'weaver-atlas-review.jpg',quality=94)
