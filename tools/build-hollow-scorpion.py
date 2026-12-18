"""Articulated atlases from the approved original Hollow Scorpion concept/rig."""
from PIL import Image,ImageDraw,ImageEnhance
from pathlib import Path
import math,json,sys
R=Path(sys.argv[1] if len(sys.argv)>1 else '.');O=R/'dist/assets/enemies/hollow-scorpion';O.mkdir(parents=True,exist_ok=True)
rig=Image.open(R/'art-briefs/hollow-scorpion-rig.png').convert('RGBA')
CW,CH,CX,B=680,520,225,502
def box(im):return im.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
def crop(rect):
 im=rig.crop(rect);return im.crop(box(im))
body=crop((35,0,1165,480));upper=crop((1170,0,1774,268));lower=crop((1170,268,1774,487));leg=crop((0,525,375,887));shin=crop((375,535,565,887));joint=crop((575,525,910,810));tail=crop((915,520,1430,835));tip=crop((1432,540,1774,887))
def put(c,im,x,y,w,h,ang=0,light=1):
 im=im.resize((max(1,round(w)),max(1,round(h))),Image.Resampling.LANCZOS)
 if light!=1:im=ImageEnhance.Brightness(im).enhance(light)
 if abs(ang)>.01:im=im.rotate(-ang,Image.Resampling.BICUBIC,expand=True)
 c.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
def seg(c,im,a,b,th,light=1):
 dx=b[0]-a[0];dy=b[1]-a[1];put(c,im,(a[0]+b[0])/2,(a[1]+b[1])/2,math.hypot(dx,dy)+7,th,math.degrees(math.atan2(dy,dx)),light)
def grounded(c):
 q=box(c);r=Image.new('RGBA',c.size);r.alpha_composite(c,(0,B-q[3]));return r
def pose(name,i,n=12):
 t=math.tau*i/n;u=i/(n-1);breath=2*math.sin(t);wind=hit=low=tilt=roll=extend=lift=0
 if name=='turn':tilt=7*math.sin(math.pi*u)
 if name in ('grab-warn','tail-warn','spit','shell-up'):wind=.15+.85*math.sin(math.pi*u/2)
 if name in ('lunge','counter','tail-strike'):hit=math.sin(math.pi*(.10+.84*u));extend=hit
 if name in ('grab-miss','hit-front','hit-back','dazed'):tilt=math.sin(t)*9;low=8+5*math.sin(t)
 if name=='tail-stuck':extend=1-.6*u;low=10
 if name=='dig':low=28*u;tilt=18*math.sin(t)
 if name=='surface':lift=math.sin(math.pi*u)*34;tilt=-22*math.sin(math.pi*u)
 if name=='flip':roll=180*u
 if name=='flipped':roll=180+5*math.sin(t)
 if name=='right-itself':roll=180*(1-u)
 if name=='defeat':low=23*u;roll=35*u
 if name.startswith('hold-'):hit=.7+.2*math.sin(t);wind=.1;lift=0
 if name=='hold-lift':hit=.25+.65*u
 if name=='hold-escape':hit=.8*(1-u);tilt=-15*math.sin(math.pi*u)
 if name=='hold-throw':hit=.9*(1-u);extend=math.sin(math.pi*u)
 if name=='hold-sting':extend=.6+.35*math.sin(math.pi*u)
 x=CX+hit*12;y=B-48+breath+low-lift
 c=Image.new('RGBA',(CW,CH))
 # Four far and four near walking limbs; staggered ripple keeps real feet moving.
 for near in (False,True):
  shade=1.11 if near else .71
  if near:
   put(c,body,x-5,y-7,199,87,tilt,1.08)
  for j in range(4):
   a=t+j*math.pi/2+(0 if near else math.pi);walk=math.sin(a)*16 if name=='walk' else 2*math.sin(a)
   hip=(x-52+j*33,y+4);knee=(x-76+j*47+walk*.45,y-12+(j%2)*6);foot=(x-94+j*65+walk,B-4-max(0,math.cos(a))*12*(name=='walk')-(0 if near else 8))
   if name=='defeat':knee=(knee[0],knee[1]+12*u)
   seg(c,leg,hip,knee,26,shade);seg(c,shin,knee,foot,21,shade)
  # Separate upper/lower jaw articulation on two front arms.
  arm=(x+64,y-5-(0 if near else 13));elbow=(x+96+hit*19,y-27-12*wind);cl=(x+132+hit*21,y-20-20*wind-(0 if near else 18))
  if name.startswith('hold-'):cl=(CX+117+6*math.sin(t),B-142-(0 if near else 17))
  if name=='shell-up':cl=(x+77,y-40);elbow=(x+83,y-23)
  seg(c,joint,arm,elbow,28,shade);seg(c,joint,elbow,cl,27,shade)
  jaw=9+wind*20-hit*7
  put(c,upper,cl[0]+14,cl[1]-jaw,76,42,-15-wind*17,shade)
  put(c,lower,cl[0]+14,cl[1]+jaw,76,40,12+wind*17,shade)
 # Tail rises from posterior in a curved, articulated chain.
 a=(x-81,y-10);tailbase=[(x-106,y-42),(x-99,y-77),(x-63,y-110),(x-21,y-123),(x+18,y-113),(x+44,y-88)]
 for j,(xx,yy) in enumerate(tailbase if name not in ('tail-strike','tail-stuck') else []):
  xx+=math.sin(t+j*.6)*4+extend*j*j*8
  yy-=wind*j*5;yy+=extend*j*8
  if name=='tail-stuck':yy+=j*9
  if name=='hold-sting':xx=x-100+j*42;yy=y-30-80*math.sin(j/6*math.pi)+extend*j*4
  b=(xx,yy);seg(c,joint,a,b,37-j*2.0,1.1);a=b
 ang=25+extend*24
 if name not in ('tail-strike','tail-stuck'):put(c,tip,a[0]+14,a[1]+13,56,45,ang,1.15)
 if name in ('tail-warn','spit','hold-sting'):
  d=ImageDraw.Draw(c);d.ellipse((a[0]+22,a[1]+19,a[0]+28+2*math.sin(t),a[1]+26),fill=(143,250,67,210))
 if roll:
  # rotate the full silhouette around its center, then anchor lowest point.
  q=c.crop(box(c));q=q.rotate(roll,Image.Resampling.BICUBIC,expand=True);c=Image.new('RGBA',(CW,CH));c.alpha_composite(q,(round(CX-q.width/2+30),B-q.height))
 if name=='turn':
  b=box(c);q=c.crop(b);q=q.resize((round(q.width*(.55+.45*abs(math.cos(math.pi*u)))),q.height),Image.Resampling.LANCZOS)
  if u>.5:q=q.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  c=Image.new('RGBA',(CW,CH));c.alpha_composite(q,(round(CX-q.width/2+30),B-q.height))
 return grounded(c)
def sheet(frames):
 out=Image.new('RGBA',(CW*6,CH*math.ceil(len(frames)/6)))
 for i,f in enumerate(frames):out.alpha_composite(f,(i%6*CW,i//6*CH))
 return out
joint.thumbnail((180,180));joint.save(O/'tail-joint.png')
tip.thumbnail((180,180));tip.save(O/'tail-tip.png')
if '--tail-only' in sys.argv:
 for name in ('tail-strike','tail-stuck'):sheet([pose(name,i) for i in range(12)]).save(O/(name+'.png'),compress_level=3)
 sys.exit(0)
names='idle walk turn dig surface grab-warn lunge grab-miss tail-warn tail-strike tail-stuck spit shell-up counter hit-front hit-back flip flipped right-itself dazed defeat'.split()
paired='hold-lift hold-squeeze hold-sting hold-throw hold-escape'.split()
moves={};cache={}
for name in names+paired:
 n=6 if name.startswith('hit-') else 12;fr=[pose(name,i,n) for i in range(n)];cache[name]=fr
 if name in paired:continue
 sheet(fr).save(O/(name+'.png'),compress_level=3)
 spec={'file':name+'.png','frames':n,'cols':6,'shifts':True}
 if n==6:spec['short']=True
 if name in ('idle','walk','flipped','dazed','shell-up'):spec['loop']=True
 moves[name]=spec
idle=round(sum(box(f)[3]-box(f)[1] for f in cache['idle'])/12)
print('idle height',idle,flush=True)
for form in ['normal','fire','ice','storm','magnetic','earth']:
 folder=R/'dist/assets/reina'/form;m=json.loads((folder/'manifest.json').read_text());w,h=m['cell'];scale=166/89*idle/m['idleHeight']
 src=Image.open(folder/m['moves']['hurt-torso']['file']).convert('RGBA')
 for name in paired:
  frames=[]
  for i in range(12):
   u=i/11;k=min(5,i//2);f=src.crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT);b=box(f);f=f.crop(b)
   f=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.LANCZOS)
   elevation=46
   if name=='hold-lift':elevation=46*u
   if name=='hold-squeeze':elevation+=3*math.sin(math.tau*u)
   if name=='hold-sting':elevation+=4*math.sin(math.tau*u)
   if name in ('hold-throw','hold-escape'):
    elevation=46*(1-u)+12*math.sin(math.pi*u);f=f.rotate(-45*u*(1 if name=='hold-throw' else -1),Image.Resampling.BICUBIC,expand=True)
   c=Image.new('RGBA',(CW,CH));hx=min(CW-8-f.width/2,CX+145+(u*70 if name in ('hold-throw','hold-escape') else 0))
   c.alpha_composite(f,(round(hx-f.width/2),max(6,round(B-f.height-elevation))))
   c.alpha_composite(cache[name][i]);frames.append(grounded(c))
  sheet(frames).save(O/f'{name}-{form}.png',compress_level=3)
  moves[name]={'file':name+'-{form}.png','frames':12,'cols':6,'paired':True,'shifts':True,'reinaX':CX+145}
 print('paired',form,flush=True)
# Effects are separate, synchronized atlases; animated sand and venom use matching phase.
for name in ('ridge','sand','venom','sparks'):
 frames=[]
 for i in range(12):
  c=Image.new('RGBA',(CW,CH));d=ImageDraw.Draw(c);t=math.tau*i/12
  for j in range(28):
   a=j*2.39+t;xx=CX+math.cos(a)*(30+5*j);yy=B-5-abs(math.sin(a))*(12+j*.7);col=(173,121,68,190) if name in ('ridge','sand') else (119,220,53,210) if name=='venom' else (255,207,95,220)
   r=2+(j%3);d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=col)
  frames.append(c)
 sheet(frames).save(O/(name+'.png'),compress_level=3)
# Matching fx sheets share the character cell and stable pivot.
for name,fx in [('dig','sand'),('surface','sand'),('tail-strike','venom'),('spit','venom'),('hit-front','sparks')]:
 if moves[name]['frames']==12:moves[name]['fx']=fx+'.png'
(O/'manifest.json').write_text(json.dumps({'creature':'hollow-scorpion','cell':[CW,CH],'baseline':B,'centerX':CX,'idleHeight':idle,'moves':moves},indent=2)+'\n')
