"""Articulated atlases from GT's approved Eliminator concept. Six-frame columns; 12 poses."""
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import math,json,sys,base64
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
src=Image.open(ROOT/'art-briefs/eliminator-approved.png').convert('RGBA').resize((580,678),Image.Resampling.LANCZOS)
CW,CH,CX,B=680,520,337,504
forms=['normal','fire','ice','storm','magnetic','earth']
moves='idle walk dash turn arrival draw slash-high slash-low slash-return thrust vent chest-open throw chest-close chest-hit charge wave overheat hurt pull scramble overload ice-legs guard-stagger kneel fizz grapple limp jet repair explode'.split()
# Isolate original detailed armor, pivot at the mechanical ball joints.
defs={
'body':([(321,83),(340,77),(335,42),(333,0),(421,0),(444,47),(430,83),(427,102),(465,105),(481,138),(477,180),(456,201),(444,231),(443,267),(450,300),(427,329),(393,343),(363,316),(336,295),(318,269),(323,228),(306,197),(303,157),(283,133),(299,105)],(390,294)),
'upperN':([(319,83),(351,113),(339,158),(294,188),(270,214),(240,199),(235,184),(254,163),(248,140),(262,110),(282,91)],(306,135)),
'lowerN':([(253,177),(273,187),(273,211),(251,239),(219,263),(210,293),(201,305),(183,317),(165,309),(159,294),(170,277),(177,245),(198,210),(231,188)],(255,195)),
'upperF':([(432,96),(467,100),(482,123),(481,164),(470,186),(478,224),(461,241),(439,232),(433,200),(433,174),(442,153)],(448,142)),
'lowerF':([(445,207),(468,206),(497,228),(529,262),(539,281),(551,298),(573,317),(577,337),(562,352),(541,349),(523,335),(512,310),(501,283),(472,258),(450,243)],(462,223)),
'thighN':([(352,246),(378,262),(386,285),(371,326),(343,370),(322,402),(308,437),(282,451),(253,436),(248,414),(264,383),(271,347),(274,319),(304,287),(326,265)],(352,274)),
'shinN':([(270,394),(301,402),(313,424),(299,457),(275,492),(252,528),(232,566),(216,595),(197,612),(167,598),(162,574),(180,540),(197,504),(208,470),(230,439),(249,418)],(278,423)),
'bootN':([(197,565),(218,573),(224,600),(214,622),(225,644),(224,668),(201,676),(174,674),(161,661),(165,628),(172,603),(168,588)],(195,585)),
'thighF':([(400,278),(435,279),(460,307),(475,339),(485,377),(498,416),(508,435),(482,459),(451,449),(438,421),(431,395),(407,368),(390,339),(383,316)],(425,304)),
'shinF':([(470,414),(497,410),(513,431),(513,469),(510,511),(509,544),(520,569),(506,592),(479,602),(459,585),(459,556),(444,510),(435,474),(440,444)],(474,435)),
'bootF':([(479,554),(507,552),(521,571),(538,595),(564,611),(574,628),(558,640),(486,635),(454,619),(455,595)],(485,579))
}
def segment(name,final=False):
 poly,p=defs[name];mask=Image.new('L',src.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
 r=src.copy();r.putalpha(Image.composite(src.getchannel('A'),Image.new('L',src.size),mask));box=r.getbbox();r=r.crop(box)
 if final:
  # Rewrite cobalt emissive plates to red, preserve steel reflections.
  px=r.load()
  for y in range(r.height):
   for x in range(r.width):
    a,b,c,d=px[x,y]
    if c>a*1.35 and c>b*1.08 and c>88:px[x,y]=(min(255,int(c*1.15)),int(b*.43),int(a*.45),d)
  r=ImageEnhance.Contrast(r).enhance(1.09)
 return r,(p[0]-box[0],p[1]-box[1])
def rotate(v,a):t=math.radians(a);return (v[0]*math.cos(t)-v[1]*math.sin(t),v[0]*math.sin(t)+v[1]*math.cos(t))
def add(p,v):return p[0]+v[0],p[1]+v[1]
def vec(a,b):return b[0]-a[0],b[1]-a[1]
def blade(c,start,angle,length,scale,final):
 end=add(start,rotate((length,0),angle));u=(math.cos(math.radians(angle)),math.sin(math.radians(angle)));n=(-u[1],u[0])
 glow=Image.new('RGBA',c.size);d=ImageDraw.Draw(glow)
 for w,co in [(17,(255,53,19,80)),(10,(255,70,20,135)),(5,(255,175,60,220))]:d.line([start,end],fill=co,width=max(1,round(w*scale)))
 c.alpha_composite(glow.filter(ImageFilter.GaussianBlur(4)))
 d=ImageDraw.Draw(c);q=lambda p,t:add(p,(n[0]*t,n[1]*t))
 d.polygon([q(start,5*scale),q(end,1.5*scale),add(end,(u[0]*9,u[1]*9)),q(end,-1.5*scale),q(start,-5*scale)],fill=(255,69,34,255))
 d.line([start,end],fill=(255,240,181,255),width=max(2,round(4*scale)))
def frame(parts,key,i,final):
 t=i/11;s=math.sin(t*math.pi);u=math.sin(i*math.tau/12);v=math.cos(i*math.tau/12)
 scale=.54 if not final else .60; xb=1.09 if final else 1
 hip=(CX,242 if not final else 236)
 body=0;an=-8+u*5;fn=8+v*5;ln=4+v*6;lf=-6+u*6;tn=3+u*4;tf=-2+v*4;sn=9+v*4;sf=-8+u*4;length=100;laser=1
 if key in ['walk','limp','dash','jet','arrival','turn']:
  tn=5*u;tf=-5*u;sn=3+9*max(0,-v);sf=-3-9*max(0,v);an=-18*u;fn=18*u;ln=16+8*v;lf=-14+9*u;body=0 if key=='walk' else -5 if key in ['limp','turn'] else -16
  if key=='turn':body=10*u;an+=25*t
  if key=='arrival':body=-20+20*t
  if key=='limp':body=20;laser=0
 if key in ['draw','slash-high','slash-low','slash-return','thrust','sweep','chop','roll','throw','chest-open','chest-close','chest-hit']:
  wind=math.sin(math.pi*min(1,t*1.5))
  if key=='draw':an=-45*t;ln=48*t;length=100*t
  if key=='slash-high':an=128+155*t;ln=12-9*s;body=3+14*s;fn=-62+46*t;lf=17*s
  if key=='slash-low':an=-15-130*t;ln=-5-12*s;body=8+10*s;tn-=15*s;tf-=12*s;fn=-24+60*t;lf=-16*s
  if key=='slash-return':an=-115+95*t;ln=-20+20*t;body=10+8*s;fn=-140+185*t;lf=-13*s
  if key=='thrust':an=-72-66*s;ln=-15-10*s;body=14*s;tn=-12*s;tf=-10*s;fn=-38-14*s;lf=-12*s
  if key=='sweep':an=-18-117*t;ln=-12-16*s;body=16*s;tn=-12*s;tf=-15*s
  if key=='chop':
   a=math.sin(math.pi*min(t/.67,1)/2);an=145+40*a if t<.67 else 185+115*(t-.67)/.33;ln=8*a;fn=-110*a if t<.67 else -110+145*(t-.67)/.33;lf=12*a;body=5+16*t
  if key=='roll':an=-105+150*t;ln=20*u;body=-22+15*t
  if key in ['throw','chest-open','chest-close','chest-hit']:
   fn=-20+80*s;lf=-65*s;an=-36*s;ln=25*s;body=10*s;laser=key=='throw'
 if key in ['charge','wave','overheat','vent','repair','guard-stagger','pull','hurt','scramble','overload','ice-legs','kneel','fizz','grapple','explode']:
  if key in ['charge','wave']:an=-25-38*s;ln=5+32*s;fn=30+45*s;lf=-18-30*s;body=-12*s;tn=15*s;tf=-15*s
  elif key in ['kneel','fizz','repair']:hip=(CX,265+6*s);tn=-92+6*u;sn=76+8*v;tf=12+5*v;sf=65+7*u;body=9+7*u;an=-37+13*u;ln=-5+12*v;fn=-25-8*u;lf=-12+10*v;laser=0
  elif key=='grapple':an=-100+20*u;ln=-35+18*v;fn=-35+10*u;tf=20*t;tn=-15*t;laser=0
  elif key in ['overheat','vent']:an=-18+12*u;fn=16+10*v;body=10*s;laser=0
  elif key=='pull':body=24*s;an=45*s;fn=-30*s;tn=22*s;tf=-16*s
  elif key=='ice-legs':an=-10+22*u;ln=20*v;fn=22*v;lf=17*u;tn=5;tf=-5;sn=1;sf=-1
  else:body=15*u;an=30*u;fn=-30*v;ln=23*v;lf=28*u;tn=12*u;tf=-12*u;laser=key not in ['explode','overload']
 c=Image.new('RGBA',(CW,CH))
 def world(p):return add(hip,rotate(((p[0]-390)*scale*xb,(p[1]-294)*scale),body))
 def paint(name,p,a):
  im,pivot=parts[name];sx=scale*xb;sy=scale
  # Map from output cell back into the original cutout using affine inverse.
  th=math.radians(a);co,si=math.cos(th),math.sin(th)
  A=co/sx;D=-si/sy;Bb=si/sx;E=co/sy
  corners=[add(p,rotate(((x-pivot[0])*sx,(y-pivot[1])*sy),a)) for x,y in [(0,0),(im.width,0),(0,im.height),(im.width,im.height)]]
  x0=max(0,math.floor(min(q[0] for q in corners))-3);y0=max(0,math.floor(min(q[1] for q in corners))-3)
  x1=min(CW,math.ceil(max(q[0] for q in corners))+3);y1=min(CH,math.ceil(max(q[1] for q in corners))+3)
  if x1<=x0 or y1<=y0:return
  rs=im.transform((x1-x0,y1-y0),Image.Transform.AFFINE,(A,Bb,pivot[0]-A*(p[0]-x0)-Bb*(p[1]-y0),D,E,pivot[1]-D*(p[0]-x0)-E*(p[1]-y0)),Image.Resampling.BICUBIC,fillcolor=(0,0,0,0))
  c.alpha_composite(rs,(x0,y0))
 def joint(p,dx,a):return add(p,rotate((dx[0]*scale*xb,dx[1]*scale),a))
 for side,ta,sa in [('F',tf,sf),('N',tn,sn)]:
  hp=world(defs['thigh'+side][1]);k=joint(hp,vec(defs['thigh'+side][1],defs['shin'+side][1]),body+ta)
  foot=joint(k,vec(defs['shin'+side][1],defs['boot'+side][1]),body+ta+sa)
  paint('thigh'+side,hp,body+ta);paint('shin'+side,k,body+ta+sa);paint('boot'+side,foot,0 if key not in ['jet','grapple'] else -15*u)
 def arm(side,upper,lower):
  p=world(defs['upper'+side][1]);el=joint(p,vec(defs['upper'+side][1],defs['lower'+side][1]),body+upper)
  handpoint=(183,299) if side=='N' else (552,322);hand=joint(el,vec(defs['lower'+side][1],handpoint),body+upper+lower)
  paint('upper'+side,p,body+upper);paint('lower'+side,el,body+upper+lower)
  if laser and (side=='N' or final):ang=(143 if side=='N' else 42)+body+upper+lower;blade(c,hand,ang,length*(1.12 if final else 1),scale,final)
 arm('F',fn,lf);paint('body',hip,body);arm('N',an,ln)
 # Open armored chest, glow through separation seam; distinct core tell.
 if key in ['chest-open','throw','chest-close','repair','charge','wave','chest-hit']:
  cx,cy=world((403,168));d=ImageDraw.Draw(c);ap=(.4+.6*s)* (12 if final else 10)
  d.ellipse((cx-ap*1.6,cy-ap*1.5,cx+ap*1.6,cy+ap*1.5),fill='#17222e',outline='#929da5',width=2)
  d.ellipse((cx-ap,cy-ap,cx+ap,cy+ap),fill='#e35239' if final else '#67d9ff',outline='#dff7ff',width=2)
  d.polygon([(cx-15-ap,cy-13),(cx-8-ap,cy-19),(cx-5-ap,cy+15),(cx-17-ap,cy+19)],fill='#58616b',outline='#b5bac2')
  d.polygon([(cx+15+ap,cy-13),(cx+8+ap,cy-19),(cx+5+ap,cy+15),(cx+17+ap,cy+19)],fill='#58616b',outline='#b5bac2')
 if key in ['ice-legs','overload','fizz','vent','overheat','explode','scramble']:
  d=ImageDraw.Draw(c)
  if key=='ice-legs':
   for j in range(8):
    x=CX-71+j*20;y=350+10*math.sin(j+i);d.polygon([(x-8,y+28),(x+18,y+28),(x+8,y-18),(x,y-8)],fill=(108,211,243,210),outline=(216,249,255,255))
  else:
   for j in range(9):
    x=CX+math.sin(j*8+i*1.3)*(45+5*s);y=100+j*17+10*u
    d.line([(x,y),(x+9,y-9),(x+4,y-15)],fill='#ffd889' if key not in ['vent','overheat'] else '#d3e2e980',width=2)
 # Register the ground from alpha, never shift the horizontal pivot.
 bnd=c.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
 if bnd:
  out=Image.new('RGBA',c.size);out.alpha_composite(c,(0,B-bnd[3]));c=out
 return c
reina={}
def hero(form,key,i):
 pose='knockdown' if key in ['sweep','chop'] else 'dodge'
 mpath=ROOT/'dist/assets/reina'/form/'manifest.json';m=json.loads(mpath.read_text());d=m['moves'].get(pose)
 if not d:
  mpath=ROOT/'dist/assets/reina/normal/manifest.json';m=json.loads(mpath.read_text());d=m['moves'][pose]
 k=(form,pose)
 if k not in reina:reina[k]=(Image.open(mpath.parent/d['file']).convert('RGBA'),m,d)
 im,m,d=reina[k];w,h=m['cell'];idx=i if key in ['sweep','roll'] else min(11,8+i//4);r=im.crop((idx%d['cols']*w,idx//d['cols']*h,(idx%d['cols']+1)*w,(idx//d['cols']+1)*h))
 # Existing Reina atlases have a 216 px body; scale to match actual 140px in game.
 return r,m
for final in [False,True]:
 v='final' if final else 'standard';directory=ROOT/'dist/assets/hunter-machine'/v;directory.mkdir(parents=True,exist_ok=True)
 parts={k:segment(k,final) for k in defs};data=json.loads((directory/'manifest.json').read_text())['moves'] if '--revise' in sys.argv or '--walk' in sys.argv else {};cached={}
 for key in moves+['sweep','chop','roll']:
  if '--walk' in sys.argv and key!='walk':continue
  if '--revise' in sys.argv and key not in ['idle','walk','slash-high','slash-low','slash-return','thrust','sweep','chop','roll','kneel','fizz','repair']:continue
  tiles=[frame(parts,key,i,final) for i in range(12)];cached[key]=tiles
  if key in ['sweep','chop','roll']:continue
  sheet=Image.new('RGBA',(CW*6,CH*2))
  for i,tile in enumerate(tiles):sheet.alpha_composite(tile,(i%6*CW,i//6*CH))
  sheet.resize((3060,780),Image.Resampling.LANCZOS).save(directory/(key+'.webp'),quality=80,method=3,exact=False)
  name=key+'.webp'
  if v=='standard' and key=='slash-low':
   raw=(directory/name).read_bytes();(directory/(name+'.b64')).write_text(base64.b64encode(raw).decode()+'\n');(directory/name).unlink();name+='.b64'
  data[key]={'file':name,'frames':12,'cols':6,'shifts':True}
 for key in ['sweep','chop','roll']:
  if '--walk' in sys.argv:continue
  for form in forms:
   name=key+'-'+form;sheet=Image.new('RGBA',(CW*6,CH*2))
   for i,t in enumerate(cached[key]):
    tile=t.copy();r,m=hero(form,key,i);r=r.transpose(Image.Transpose.FLIP_LEFT_RIGHT);hc=m['cell'][0]-m['centerX']
    # Pair baseline uses the existing form's original animation registration.
    tile.alpha_composite(r,(CX+132-hc+(i*4 if key=='roll' else 0),B-m['baseline']))
    sheet.alpha_composite(tile,(i%6*CW,i//6*CH))
   sheet.resize((3060,780),Image.Resampling.LANCZOS).save(directory/(name+'.webp'),quality=80,method=3,exact=False)
   data[key]={'file':key+'-{form}.webp','frames':12,'cols':6,'paired':True,'shifts':True}
 # Actual pose silhouettes vary from blade sweep; idle height is determined from torso scale, not changed per cel.
 manifest={'creature':'eliminator-'+v,'cell':[510,390],'baseline':378,'centerX':253,'motionCheck':True,'moves':data}
 (directory/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(v,len(data),'atlases',flush=True)
