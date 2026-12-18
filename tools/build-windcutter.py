#!/usr/bin/env python3
"""Articulate the approved Wingcutter concept and produce manifest-bound PNG animation/FX sheets."""
from PIL import Image,ImageDraw,ImageChops,ImageFilter
from pathlib import Path
import math,json,random,sys
R=Path(__file__).resolve().parents[1];OUT=R/'dist/assets/windcutter'
CW,CH,CX,B=512,384,256,366
N=12
MOVES=['hover','cruise','backwards','turn','perch','blast-tell','blast-thrust','blast-recover','whirl-tell','whirl-release','crescent-tell-left','crescent-left','crescent-tell-right','crescent-right','slice-tell','slice-burst','slice-recover','land','pant','takeoff','crash','grounded','hop-slice','ground-takeoff','hurt','frozen','burned','defeat']
def poly(im,pts):
 m=Image.new('L',im.size);ImageDraw.Draw(m).polygon([(round(x*im.width),round(y*im.height)) for x,y in pts],fill=255);return m
def layer(im,m):
 l=im.copy();l.putalpha(ImageChops.multiply(im.getchannel('A'),m));return l
im=Image.open(OUT/'concept-wingcutter.png').convert('RGBA');im=im.resize((410,round(im.height*410/im.width)),Image.Resampling.LANCZOS)
im.putalpha(im.getchannel('A').point(lambda a:0 if a<30 else a))
far=poly(im,[(0,0),(.58,0),(.57,.40),(.53,.49),(.49,.57),(.43,.64),(0,.80)])
near=poly(im,[(.73,0),(1,0),(1,.72),(.60,.71),(.59,.62),(.65,.47),(.73,.39)])
body=ImageChops.invert(ImageChops.lighter(far,near))
body=ImageChops.lighter(body,poly(im,[(.46,.42),(.57,.36),(.55,.30),(.68,.30),(.72,.37),(.73,.46),(.66,.53),(.59,.66),(.60,.71),(.65,.89),(.56,.99),(.16,.99),(.42,.64)]))
parts=[(layer(im,far),(.55,.44)),(layer(im,near),(.65,.47)),(layer(im,body),(.58,.56))]
tailmask=poly(im,[(.11,1),(.11,.87),(.25,.73),(.42,.62),(.49,.60),(.52,.63),(.47,.72),(.43,.80),(.41,.90),(.40,1)])
tail=layer(im,ImageChops.multiply(body,tailmask));groundbody=layer(im,ImageChops.multiply(body,ImageChops.invert(tailmask)))
def put(dst,l,anchor,xy,angle=0,sx=1,sy=1):
 a=math.radians(angle);co,si=math.cos(a),math.sin(a);ax,ay=anchor[0]*l.width,anchor[1]*l.height
 aa,bb=co/sx,-si/sx;dd,ee=si/sy,co/sy
 dst.alpha_composite(l.transform(dst.size,Image.Transform.AFFINE,(aa,bb,ax-aa*xy[0]-bb*xy[1],dd,ee,ay-dd*xy[0]-ee*xy[1]),Image.Resampling.BICUBIC))
def pose(name,i):
 u=(i+.13)/12;w=math.sin(u*math.tau);v=math.cos(u*math.tau);f=18*w;n=-24*w;angle=6*w;fold=1
 if name=='cruise':angle=-8+3*w;f=15*w;n=-15*w
 if name=='backwards':angle=14+6*w;f=26*w;n=-26*w
 if name=='turn':angle=12*w;fold=.66+.32*abs(v)
 if name in ['perch','pant','grounded']:f=38+12*w;n=-40-12*w;fold=.62;angle=5*w
 if name=='blast-tell':f=8+45*u;n=-10-58*u;angle=11*u;fold=1-.12*u
 if name=='blast-thrust':f=48-93*u;n=-55+100*u;angle=-15*w
 if name=='blast-recover':f=-46+46*u;n=42-42*u;angle=-10+10*u
 if name=='whirl-tell':f=46*math.sin(4*math.pi*u);n=-48*math.sin(4*math.pi*u);angle=6*v
 if name=='whirl-release':f=35*w;n=-40*w;angle=-7*w
 if name=='crescent-tell-left':f=7+55*u;n=-12*w;angle=8*u
 if name=='crescent-left':f=60-118*u;n=-18*w;angle=-18*w
 if name=='crescent-tell-right':f=12*w;n=-6-57*u;angle=-8*u
 if name=='crescent-right':n=-65+125*u;f=18*w;angle=18*w
 if name=='slice-tell':fold=1-.37*u;angle=-22*u;f=16+26*u;n=-17-28*u
 if name=='slice-burst':fold=.88;angle=-23+3*w;f=14+8*w;n=-12-7*w
 if name=='slice-recover':angle=-20+30*u;f=50*w;n=-50*w
 if name=='land':fold=1-.36*u;angle=12*w;f=35*w;n=-38*w
 if name in ['takeoff','ground-takeoff']:fold=.64+.36*u;angle=20*w;f=60*w;n=-58*w
 if name=='crash':angle=20+42*u;f=46*w;n=-51*w;fold=.8
 if name=='hop-slice':angle=-17+12*w;f=27*w;n=-27*w;fold=.82
 if name=='hurt':angle=8+23*w;f=28*w;n=-28*w
 if name=='frozen':angle=2*w;f=17*w;n=-16*w;fold=.75
 if name=='burned':angle=11+14*w;f=48*w;n=-48*w
 if name=='defeat':angle=25+58*u;fold=.67;f=26*w;n=-35*w
 # Fixed body anchor; all articulation around shoulders at fixed anatomical scale.
 dest=Image.new('RGBA',(700,600));root=(350,300);aa=math.radians(angle)
 def joint(p):
  dx=(p[0]-.58)*im.width;dy=(p[1]-.56)*im.height
  return root[0]+math.cos(aa)*dx+math.sin(aa)*dy,root[1]-math.sin(aa)*dx+math.cos(aa)*dy
 for j,ang in [(0,f),(1,n)]:put(dest,*parts[j],joint(parts[j][1]),angle+ang,fold,1)
 if name in ['perch','pant','grounded','land','ground-takeoff','hop-slice']:
  put(dest,tail,(.49,.72),joint((.49,.72)),angle-55)
  put(dest,groundbody,parts[2][1],root,angle)
 else:put(dest,*parts[2],root,angle)
 box=dest.getbbox();art=dest.crop(box);out=Image.new('RGBA',(CW,CH))
 if art.width>CW-10 or art.height>B-5:raise ValueError((name,i,art.size))
 out.alpha_composite(art,(max(5,min(CW-art.width-5,box[0]-(350-CX))),B-art.height));return out
def store(path,frames,cell):
 w,h=cell;sheet=Image.new('RGBA',(w*6,h*math.ceil(len(frames)/6)))
 for i,cel in enumerate(frames):sheet.alpha_composite(cel,((i%6)*w,(i//6)*h))
 sheet.quantize(colors=256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).convert('RGBA').save(path,optimize=True)
manifest={'creature':'windcutter','displayName':'Wingcutter','concept':'concept-wingcutter.png','cell':[CW,CH],'centerX':CX,'baseline':B,'idleHeight':180,'drawScale':.78,'moves':{},'projectiles':{}}
ground_only='--ground-only' in sys.argv
for name in MOVES:
 if ground_only and name not in ['perch','pant','grounded','land','ground-takeoff','hop-slice']:continue
 store(OUT/(name+'.png'),[pose(name,i) for i in range(N)],(CW,CH));manifest['moves'][name]={'file':name+'.png','frames':N,'cols':6,'shifts':True,'motionCheck':True}
 print(name,flush=True)
if ground_only:sys.exit(0)
# Effects use separate atlas cels and transparent gradients; game controls their position and life.
FX={'blast':(160,180),'whirlwind':(120,140),'crescent':(144,144),'crescent-charged':(208,208),'split':(144,144),'frozen-shatter':(144,144),'wingtip':(160,100),'debris':(160,128),'ride':(200,100)}
def effect(name,i,size):
 w,h=size;im=Image.new('RGBA',size);d=ImageDraw.Draw(im);u=i/N;cx=w/2;cy=h/2
 def trail(points,color,width=2):d.line(points,fill=color,width=width,joint='curve')
 if name in ['blast','whirlwind']:
  for j in range(7):
   y=cy+(j-3)*h*.105;rad=(w*.35 if name=='blast' else w*(.14+.025*j));phase=u*math.tau+j*.7
   pts=[(cx+math.cos(a/25*math.tau+phase)*rad,y+math.sin(a/25*math.tau+phase)*h*.045) for a in range(26)]
   trail(pts,(62,214,129,100+j*17),3);trail([(x,y-1) for x,y in pts],(188,255,215,155),1)
 elif name.startswith('crescent') or name=='split':
  for j in range(9):
   radius=h*.40-j*2;alpha=220-j*17;ang=.18*math.sin(u*math.tau)
   parts=[(-1.28+ang,1.28+ang)] if name!='split' else [(-1.4+u*.4,-.17-u*.4),(.17+u*.4,1.4-u*.4)]
   for lo,hi in parts:
    pts=[(cx-radius*.48+math.cos(lo+(hi-lo)*a/36)*radius,cy+math.sin(lo+(hi-lo)*a/36)*radius) for a in range(37)]
    trail(pts,(164,255,190,alpha) if j==0 else (39,230,124,alpha),2)
  if name=='crescent-charged':
   for j in range(4):trail([(cx-18+j*10,12+j*4),(cx+18+j*7,cy-15),(cx+j*4,cy+10),(cx+25+j*5,h-13)],(255,235,117,185),2)
 elif name=='frozen-shatter':
  for j in range(12):
   a=j*2.39;r=(8+u*40)*(1+(j%3)*.1);x=cx+math.cos(a)*r;y=cy+math.sin(a)*r
   d.polygon([(x,y-5),(x+5,y+4),(x-3,y+3)],fill=(158,223,255,max(50,int(230*(1-u)))))
 else:
  for j in range(6):
   y=cy+(j-2.5)*h*.09;pts=[(w*.08+a/20*w*.80,y+math.sin(a/20*math.pi+u*math.tau+j)*8) for a in range(21)]
   trail(pts,(86,220,146,90+j*20),2)
  if name=='debris':
   for j in range(14):
    x=8+(j*19+u*50)%(w-16);y=10+(j*11)%(h-20);d.ellipse((x,y,x+4,y+2),fill=(156,154,82,180))
 return im
for name,cell in FX.items():
 file='fx-'+name+'.png';store(OUT/file,[effect(name,i,cell) for i in range(N)],cell);manifest['projectiles'][name]={'file':file,'frames':N,'cols':6,'cell':list(cell),'pivot':[cell[0]//2,cell[1]//2]}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
