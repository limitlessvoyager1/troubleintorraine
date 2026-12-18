#!/usr/bin/env python3
"""Articulate the approved Wingcutter concept and produce manifest-bound PNG animation/FX sheets."""
from PIL import Image,ImageDraw,ImageChops,ImageFilter
from pathlib import Path
import math,json,random,sys,runpy
hold_art=runpy.run_path(str(Path(__file__).with_name('build-altairis-holds.py')))
R=Path(__file__).resolve().parents[1];OUT=R/'dist/assets/altairis'
CW,CH,CX,B=672,480,336,466
N=12
MOVES=['hover','glide','turn','climb','land','beak-tell','beak-fire','beak-recover','tornado-fast','tornado-grab','slice-tell','slice','slice-turn','return','parried','crescent','grand-pose','maelstrom','crash','exhausted','gloat','rage','wounded','impossible','desperate','hurt','earth-down','magnetic-down','frozen','absorb','last-dive','struck','plunge']
def poly(im,pts):
 m=Image.new('L',im.size);ImageDraw.Draw(m).polygon([(round(x*im.width),round(y*im.height)) for x,y in pts],fill=255);return m
def layer(im,m):
 l=im.copy();l.putalpha(ImageChops.multiply(im.getchannel('A'),m));return l
im=Image.open(OUT/'concept.png').convert('RGBA');im=im.resize((570,round(im.height*570/im.width)),Image.Resampling.LANCZOS)
im.putalpha(im.getchannel('A').point(lambda a:0 if a<30 else a))
far=poly(im,[(0,0),(.45,0),(.44,.18),(.48,.30),(.46,.51),(.40,.63),(0,.75)])
near=poly(im,[(.72,0),(1,0),(1,.81),(.78,.68),(.70,.58),(.69,.45),(.73,.30)])
body=ImageChops.invert(ImageChops.lighter(far,near))
parts=[(layer(im,far),(.46,.38)),(layer(im,near),(.72,.42)),(layer(im,body),(.60,.54))]
tailmask=poly(im,[(.12,1),(.12,.77),(.29,.62),(.43,.58),(.51,.62),(.49,.83),(.48,1)])
tail=layer(im,ImageChops.multiply(body,tailmask));groundbody=layer(im,ImageChops.multiply(body,ImageChops.invert(tailmask)))
def put(dst,l,anchor,xy,angle=0,sx=1,sy=1):
 a=math.radians(angle);co,si=math.cos(a),math.sin(a);ax,ay=anchor[0]*l.width,anchor[1]*l.height
 aa,bb=co/sx,-si/sx;dd,ee=si/sy,co/sy
 dst.alpha_composite(l.transform(dst.size,Image.Transform.AFFINE,(aa,bb,ax-aa*xy[0]-bb*xy[1],dd,ee,ay-dd*xy[0]-ee*xy[1]),Image.Resampling.BICUBIC))
def pose(name,i):
 u=(i+.13)/12;w=math.sin(u*math.tau);v=math.cos(u*math.tau);f=18*w;n=-24*w;angle=6*w;fold=1
 if name in ['glide','slice','return','last-dive']:angle=-16+4*w;fold=.88;f=9*w;n=-12*w
 elif name in ['climb','grand-pose','absorb']:angle=14+6*w;f=32*w;n=-32*w
 elif name in ['turn','slice-turn']:angle=16*w;fold=.7+.28*abs(v)
 elif name in ['land','exhausted','gloat','earth-down','magnetic-down','parried','frozen','wounded']:f=38+8*w;n=-40-10*w;fold=.65;angle=3*w
 elif name in ['beak-tell','slice-tell','tornado-grab','tornado-fast']:f=8+34*u;n=-10-38*u;angle=11*u;fold=1-.12*u
 elif name in ['beak-fire','crescent','desperate','rage','maelstrom']:f=42*w;n=-44*w;angle=-9*v
 elif name in ['beak-recover','hurt','impossible']:f=-34+40*u;n=35-40*u;angle=12*w
 elif name in ['crash','struck','plunge']:angle=20+42*u;f=25*w;n=-28*w;fold=.7
 # Distinct keyed posing across attack/reaction variants.
 style=MOVES.index(name);angle+=(style%5-2)*1.8;f+=(style%7-3)*2.1;n-=(style%6-2)*1.7
 dest=Image.new('RGBA',(900,750));root=(450,375);aa=math.radians(angle)
 def joint(p):
  dx=(p[0]-.60)*im.width;dy=(p[1]-.54)*im.height
  return root[0]+math.cos(aa)*dx+math.sin(aa)*dy,root[1]-math.sin(aa)*dx+math.cos(aa)*dy
 for j,ang in [(0,f),(1,n)]:put(dest,*parts[j],joint(parts[j][1]),angle+ang,fold,1)
 if name in ['land','exhausted','gloat','earth-down','magnetic-down','parried','frozen']:
  put(dest,tail,(.49,.72),joint((.49,.72)),angle-55)
  put(dest,groundbody,parts[2][1],root,angle)
 else:put(dest,*parts[2],root,angle)
 box=dest.getbbox();art=dest.crop(box);out=Image.new('RGBA',(CW,CH))
 if art.width>CW-10 or art.height>B-5:raise ValueError((name,i,art.size))
 out.alpha_composite(art,(max(5,min(CW-art.width-5,box[0]-(450-CX))),B-art.height));return out
def store(path,frames,cell):
 w,h=cell;sheet=Image.new('RGBA',(w*6,h*math.ceil(len(frames)/6)))
 for i,cel in enumerate(frames):
  if cell==(192,192):
   a=cel.getchannel('A');d=ImageDraw.Draw(a);d.rectangle((0,0,w-1,4),fill=0);d.rectangle((0,h-5,w-1,h-1),fill=0);d.rectangle((0,0,4,h-1),fill=0);d.rectangle((w-5,0,w-1,h-1),fill=0);cel.putalpha(a)
  else:
   box=cel.getchannel('A').point(lambda a: 255 if a>32 else 0).getbbox()
   base=B if cell==(CW,CH) else 304
   if box:
    fixed=Image.new('RGBA',cell);fixed.alpha_composite(cel,(0,base-box[3]));cel=fixed
  sheet.alpha_composite(cel,((i%6)*w,(i//6)*h))
 sheet.quantize(colors=192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).convert('RGBA').save(path,optimize=True)
manifest={'creature':'altairis','displayName':'Altairis, the Tempest Emperor','concept':'concept.png','cell':[CW,CH],'centerX':CX,'baseline':B,'idleHeight':282,'drawScale':.82,'moves':{},'projectiles':{}}
for name in MOVES:
 store(OUT/(name+'.png'),[pose(name,i) for i in range(N)],(CW,CH))
 manifest['moves'][name]={'file':name+'.png','frames':N,'cols':6,'shifts':True,'motionCheck':True}
 print(name,flush=True)
if '--poses-only' in sys.argv:sys.exit(0)
def effect(name,i,size):
 w,h=size;im=Image.new('RGBA',size);d=ImageDraw.Draw(im);u=i/N;cx=w/2;cy=h/2
 def trail(points,color,width=2):d.line(points,fill=color,width=width,joint='curve')
 if 'tornado' in name or name=='maelstrom':
  for j in range(13):
   y=cy+(j-6)*h*.065;rad=w*(.12+.024*j);phase=u*math.tau+j*.7
   pts=[(cx+math.cos(a/30*math.tau+phase)*rad,y+math.sin(a/30*math.tau+phase)*h*.032) for a in range(31)]
   trail(pts,(118,185,235,60+j*10),5 if name!='tornado-fast' else 3);trail([(x,y-1) for x,y in pts],(215,241,255,190),1)
  if name!='tornado-fast':
   for j in range(12):
    x=8+(j*19+u*50)%(w-16);y=10+(j*11)%(h-20);d.polygon([(x,y),(x+8,y-3),(x+6,y+5)],fill=(109,100,77,185))
 elif name=='crescent':
  for j in range(7):
   rad=h*.40-j*2;ang=.12*math.sin(u*math.tau);pts=[(cx-rad*.43+math.cos(-1.3+2.6*a/36+ang)*rad,cy+math.sin(-1.3+2.6*a/36+ang)*rad) for a in range(37)]
   trail(pts,(185,238,255,220-j*20),3)
 elif name in ['bolt','strike','arcs','sparks']:
  for j in range(5):
   pts=[(cx+(math.sin(k*2.7+j+u*6))*w*.24,8+k*(h-16)/8) for k in range(9)]
   trail(pts,(65,126,255,160),5);trail(pts,(245,218,122,230),2)
 else:
  for j in range(6):
   y=cy+(j-2.5)*h*.09;pts=[(w*.08+a/20*w*.80,y+math.sin(a/20*math.pi+u*math.tau+j)*8) for a in range(21)]
   trail(pts,(151,216,255,90+j*20),2)
 return im
for name in ['bolt','warning','charge','strike','tornado-fast','tornado-grab','maelstrom','eye','crescent','arcs','wind','sparks','smoke']:
 cell=(192,192);file='fx-'+name+'.png';store(OUT/file,[effect(name,i,cell) for i in range(N)],cell);manifest['projectiles'][name]={'file':file,'frames':N,'cols':6,'cell':list(cell),'pivot':[96,96]}
forms=['normal','fire','ice','storm','magnetic','earth']
heightman={'creature':'altairis-heights','cell':[320,320],'centerX':160,'baseline':304,'idleHeight':216,'moves':{}}
def reina(form,move,i):
 folder=R/'dist/assets/reina'/form;m=json.loads((folder/'manifest.json').read_text());d=m['moves'].get(move,m['moves']['idle']);w,h=m['cell'];img=Image.open(folder/d['file']).convert('RGBA');k=i%d['frames'];x=k%d['cols']*w;y=k//d['cols']*h
 cel=img.crop((x,y,x+w,y+h));b=cel.getbbox();cel=cel.crop(b);scale=202/m['idleHeight'];return cel.resize((round(cel.width*scale),round(cel.height*scale)),Image.Resampling.LANCZOS)
def put_hero(dst,form,move,i,angle=0,x=None,b=None):
 cel=reina(form,move,i).rotate(angle,Image.Resampling.BICUBIC,expand=True);cel=cel.crop(cel.getbbox());x=dst.width//2 if x is None else x;b=dst.height-16 if b is None else b;dst.alpha_composite(cel,(int(x-cel.width/2),int(b-cel.height)))
for form in forms:
 for name in ['tornado-lift','tornado-spin','tornado-slam-side','tornado-slam-ground','tornado-break','finish']:
  if name!='finish':continue  # Body-only holds are generated below, not composited with FX.
  frames=[]
  for i in range(N):
   d=Image.new('RGBA',(CW,CH));u=i/11
   if name=='finish':
    bird=pose('struck',i);bird=bird.resize((int(CW*.82),int(CH*.82)),Image.Resampling.LANCZOS);d.alpha_composite(bird,(CW-bird.width-5,B-bird.height+12));put_hero(d,form,'combo',i,0,180,B)
   # measure common baseline with a one-pixel transparent-safe shift of artwork as needed
   box=d.getbbox();d2=Image.new('RGBA',(CW,CH));d2.alpha_composite(d.crop(box),(box[0],B-box[3]+box[1]));frames.append(d2)
  key=name+'-'+form;file=key+'.png';store(OUT/file,frames,(CW,CH));manifest['moves'][key]={'file':file,'frames':12,'cols':6,'paired':True,'shifts':True,'motionCheck':True,'reinaX':180 if name=='finish' else CX}
 for name in ['wobble','worry','teeter','branch-catch','resolve']:
  frames=[]
  for i in range(N):
   d=Image.new('RGBA',(320,320));angle=(math.sin(i*.55)*({'wobble':7,'worry':4,'teeter':18,'branch-catch':9,'resolve':3}[name]));put_hero(d,form,'idle' if name in ['wobble','worry','resolve'] else 'jump',i,angle,160,304);frames.append(d)
  key='height-'+name+'-'+form;file=key+'.png';store(OUT/file,frames,(320,320));heightman['moves'][key]={'file':file,'frames':12,'cols':6,'shifts':True,'motionCheck':True}
 print(form,flush=True)
for name in ['tornado-lift','tornado-spin','tornado-slam-side','tornado-slam-ground','tornado-break','finish']:
 if name=='finish':
  d=manifest['moves'].pop(name+'-normal')
  for form in forms[1:]:manifest['moves'].pop(name+'-'+form)
 else:d={'frames':12,'cols':6,'paired':True,'shifts':True,'motionCheck':True,'reinaX':CX}
 d['file']=name+'-{form}.png';manifest['moves'][name]=d
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
hold_art['run'](forms)
(OUT/'heights-manifest.json').write_text(json.dumps(heightman,indent=2)+'\n')
