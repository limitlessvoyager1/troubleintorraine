"""Art-directed, joint-by-joint Hollow Scorpion animation from the approved rig.
The cels have independent eight-leg gait, two pincers, chest and articulated tail.
Paired cels use Reina's approved Stage 4 reaction and airborne drawings.
"""
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter,ImageChops
from pathlib import Path
import math,json,sys
R=Path(sys.argv[1] if len(sys.argv)>1 else '.');O=R/'dist/assets/enemies/hollow-scorpion';O.mkdir(parents=True,exist_ok=True)
rig=Image.open(R/'art-briefs/hollow-scorpion-rig.png').convert('RGBA')
CW,CH,CX,B=680,520,225,502
def box(im):return im.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
def crop(rect):
 im=rig.crop(rect);return im.crop(box(im))
body=crop((35,0,1165,480));upper=crop((1170,0,1774,268));lower=crop((1170,268,1774,487));leg=crop((0,525,375,887));shin=crop((375,535,565,887));joint=crop((575,525,910,810));tip=crop((1432,540,1774,887))
def put(c,im,x,y,w,h,ang=0,light=1):
 im=im.resize((max(1,round(w)),max(1,round(h))),Image.Resampling.LANCZOS)
 if light!=1:im=ImageEnhance.Brightness(im).enhance(light)
 if abs(ang)>.01:im=im.rotate(-ang,Image.Resampling.BICUBIC,expand=True)
 c.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
def seg(c,im,a,b,th,light=1):
 dx=b[0]-a[0];dy=b[1]-a[1];put(c,im,(a[0]+b[0])/2,(a[1]+b[1])/2,math.hypot(dx,dy)+7,th,math.degrees(math.atan2(dy,dx)),light)
def grounded(c):
 q=box(c);r=Image.new('RGBA',c.size);r.alpha_composite(c,(0,B-q[3]));return r
def amber(c):
 a=c.getchannel('A');shift=Image.new('L',a.size);shift.paste(a,(0,3));rim=ImageChops.subtract(a,shift).point(lambda v:round(v*.56));lit=Image.new('RGBA',c.size,(226,150,77,0));lit.putalpha(rim);c.alpha_composite(lit);return c
def curve(a,b,t):return a+(b-a)*t
def kf(vals,u):
 x=max(0,min(1,u))*(len(vals)-1);i=min(len(vals)-2,int(x));v=x-i;return curve(vals[i],vals[i+1],v*v*(3-2*v))
def pose(name,i,n=12,hero=None,body_only=False):
 t=math.tau*i/n;u=i/(n-1);breath=2.7*math.sin(t)
 reach=0;openjaw=8+4*math.sin(t);low=0;tilt=roll=lean=0;coil=0;flail=0;dig=0
 if name=='idle':coil=.3*math.sin(t);openjaw=8+6*math.sin(t+.3)
 if name=='walk':coil=.25*math.sin(t);lean=3*math.sin(t);tilt=3*math.sin(t)
 if name=='turn':lean=9*math.sin(math.pi*u);tilt=8*math.sin(t);flail=.4
 if name=='grab-warn':low=kf([0,5,20,28],u);openjaw=kf([8,17,36,45],u);lean=-14*u
 if name=='lunge':reach=kf([.0,.62,1,.78,.28],u);lean=16*reach;low=kf([28,12,-8,3,4],u);openjaw=kf([45,36,4,0,10],u);tilt=-13*reach
 if name=='counter':reach=kf([0,1,.8,0],u);openjaw=kf([5,40,4,8],u);low=-8*reach;lean=12*reach
 if name=='grab-miss':reach=kf([1,.5,-.05,0],u);openjaw=kf([2,26,12,8],u);low=8+16*math.sin(math.pi*u);tilt=18*math.sin(t)
 if name=='tail-warn':coil=kf([0,.30,.75,1],u);low=12*u;openjaw=8+12*u
 if name=='tail-strike':coil=kf([1,.25,-.9,-1,-.45,.0],u);reach=.12*math.sin(math.pi*u);low=7*math.sin(math.pi*u)
 if name=='tail-stuck':coil=kf([-1,-1,-.8,-.4,0],u);low=8
 if name=='spit':coil=kf([0,.8,1,.3,-.25,0],u);openjaw=8+12*math.sin(math.pi*u);low=5*math.sin(t)
 if name=='shell-up':low=kf([0,20,32,28,30,18],u);openjaw=3+3*math.sin(t)
 if name in ('hit-front','hit-back','dazed'):tilt=(12 if name=='hit-front' else -16)*math.sin(math.pi*u)+5*math.sin(t);low=8+8*math.sin(t);coil=.7*math.sin(t)
 if name=='dig':dig=kf([0,.12,.43,.70,.96],u);low=15*u;openjaw=20+17*math.sin(t*2);flail=1
 if name=='surface':dig=kf([.94,.62,.20,0,0],u);low=-22*math.sin(math.pi*u);openjaw=15+25*math.sin(math.pi*u);flail=.7
 if name=='flip':roll=180*u;flail=1
 if name=='flipped':roll=180+13*math.sin(t);flail=1
 if name=='right-itself':roll=180*(1-u)+14*math.sin(t);flail=1-u
 if name=='defeat':low=32*u;tilt=20*u;roll=32*u;flail=(1-u)*.6;openjaw=8+19*u
 if name.startswith('hold-'):low=2+5*math.sin(t);openjaw=5+3*math.sin(t);reach=.4
 if name=='hold-lift':reach=.60;openjaw=kf([32,19,7,5],u)
 if name=='hold-squeeze':openjaw=8+6*math.sin(t);low=7*math.sin(t);coil=.25*math.sin(t)
 if name=='hold-sting':coil=kf([0,.75,1,-.7,-.8,0],u);openjaw=4
 if name=='hold-throw':reach=kf([.4,.7,1,.3,0],u);openjaw=kf([5,8,42,18,8],u)
 if name=='hold-escape':reach=kf([.4,.1,-.4,-.2,0],u);openjaw=kf([5,12,39,20,8],u);tilt=-16*math.sin(math.pi*u)
 x=CX+lean;y=B-63+breath+low
 c=Image.new('RGBA',(CW,CH))
 # Rear set braces as the forward pair pulls. Individual hips/knees/contact tips move through a ripple.
 for near in (False,True):
  shade=1.28 if near else .87
  if near:
   put(c,body,x-7,y-7,222,95,tilt,1.30)
  for j in range(4):
   a=t+j*1.35+(0 if near else math.pi);amp=30 if name=='walk' else 3+14*abs(reach)+24*flail
   stride=math.sin(a)*amp;lift=max(0,math.cos(a))*(23 if name=='walk' else 9+30*flail+8*abs(reach))
   hip=(x-78+j*39,y+6+3*math.sin(a))
   knee=(x-121+j*59+stride*.6,y-19-19*max(0,math.cos(a))-16*flail)
   foot=(x-138+j*73+stride+reach*(18+j*8),B-4-lift-(0 if near else 8))
   if name=='idle' and j==0 and near:foot=(foot[0],B-4)
   if name in ('dig','surface'):foot=(foot[0]+18*math.sin(t*2+j),foot[1]-14*math.cos(t*2+j))
   seg(c,leg,hip,knee,28,shade);seg(c,shin,knee,foot,19,shade)
  # Two independently opening pincers. In a hold, near jaw surrounds Reina's waist.
  arm=(x+76,y-4-(0 if near else 14));elbow=(x+112+61*reach,y-38-11*math.sin(t));cl=(x+158+77*reach,y-12-8*math.sin(t)-(0 if near else 18))
  if name=='shell-up':cl=(x+82,y-41);elbow=(x+107,y-13)
  if hero:
   hx,hy=hero
   if name=='hold-throw':release=kf([0,0,.4,1,1],u)
   elif name=='hold-escape':release=kf([0,0,.2,.9,1],u)
   else:release=0
   goal=(hx-12,hy)
   cl=(curve(goal[0],x+158,release),curve(goal[1],y-12,release)-(0 if near else 18))
   elbow=(curve(x+111,cl[0],.46),curve(y-34,cl[1],.54)-12)
  seg(c,joint,arm,elbow,30,shade);seg(c,joint,elbow,cl,28,shade)
  if hero and near:
   # The two jaws bracket the torso; heroine is composited before near arm.
   pass
  jaw=openjaw+(0 if near else 3)
  put(c,upper,cl[0]+16,cl[1]-jaw,83,44,-18-jaw*.8,shade)
  put(c,lower,cl[0]+16,cl[1]+jaw,83,42,18+jaw*.8,shade)
 # Curved tail: each segment has its own moving endpoint.
 a=(x-96,y-10)
 if not body_only:
  points=[(-124,-42),(-119,-82),(-85,-117),(-40,-132),(10,-124),(53,-99)]
  if name=='tail-strike' or name=='tail-stuck':
   gate=abs(min(0,coil));points=[(-122,-43),(-112,-90),(-55,-125),(20+70*gate,-145),(82+125*gate,-130),(112+164*gate,-30-65*(1-gate))]
  for j,(xx,yy) in enumerate(points):
   xx+=math.sin(t+j*.7)*(8+j*2)+max(0,coil)*(-j*10)
   yy-=max(0,coil)*j*7;yy+=math.sin(t+j*.5)*(4+j*1.1)
   if name=='hold-sting' and hero:
    target=(hero[0]-2,hero[1]-12);w=(j+1)/6;gate=kf([0,.2,1,1,0],u);xx=curve(xx,target[0]-x,gate*w);yy=curve(yy,target[1]-y,gate*w)
   b=(x+xx,y+yy);seg(c,joint,a,b,38-j*2.7,1.28);a=b
  put(c,tip,a[0]+19,a[1]+12,60,44,30+20*math.sin(t),1.35)
  if name in ('tail-warn','spit','hold-sting'):
   d=ImageDraw.Draw(c);d.ellipse((a[0]+23,a[1]+17,a[0]+31,a[1]+25),fill=(156,250,57,235))
 if roll:
  # Legs keep flailing independently during both the roll and the upside-down loop.
  q=c.crop(box(c));q=q.rotate(roll,Image.Resampling.BICUBIC,expand=True);c=Image.new('RGBA',(CW,CH));c.alpha_composite(q,(round(CX-q.width/2+30),B-q.height))
 if name=='turn':
  b=box(c);q=c.crop(b);q=q.resize((round(q.width*(.57+.43*abs(math.cos(math.pi*u)))),q.height),Image.Resampling.LANCZOS)
  if u>.5:q=q.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  c=Image.new('RGBA',(CW,CH));c.alpha_composite(q,(round(CX-q.width/2+30),B-q.height))
 c=grounded(c) if not hero else c
 if dig:
  # Anchor the surviving tail silhouette to the floor line, crop the subterranean body.
  q=Image.new('RGBA',c.size);dy=round(dig*(B-box(c)[1]-12));q.alpha_composite(c,(0,dy));q.paste((0,0,0,0),(0,B,CW,CH));c=q
 return amber(c)
def sheet(frames):
 out=Image.new('RGBA',(CW*6,CH*math.ceil(len(frames)/6)))
 for i,f in enumerate(frames):out.alpha_composite(f,(i%6*CW,i//6*CH))
 return out
names='idle walk turn dig surface grab-warn lunge grab-miss tail-warn tail-strike tail-stuck spit shell-up counter hit-front hit-back flip flipped right-itself dazed defeat'.split()
paired='hold-lift hold-squeeze hold-sting hold-throw hold-escape'.split()
moves={};cache={}
for name in names:
 n=6 if name.startswith('hit-') else 12;fr=[pose(name,i,n) for i in range(n)];cache[name]=fr
 sheet(fr).save(O/(name+'.png'),compress_level=3)
 spec={'file':name+'.png','frames':n,'cols':6}
 if name in ('turn','lunge','grab-miss','flip','right-itself','defeat','tail-strike','tail-stuck'):spec['shifts']=True
 if n==6:spec['short']=True
 if name in ('idle','walk','flipped','dazed','shell-up'):spec['loop']=True
 moves[name]=spec
# Tail animation is targeted at the real contact endpoint in the game. These are body-only cels
# under the live articulated tail; the full strike cels remain the nominal authored animation.
for name in ('tail-strike','tail-stuck'):
 key=name+'-body';sheet([pose(name,i,body_only=True) for i in range(12)]).save(O/(key+'.png'),compress_level=3)
 moves[key]={'file':key+'.png','frames':12,'cols':6,'shifts':True}
idle=round(sum(box(f)[3]-box(f)[1] for f in cache['idle'])/12)
print('idle height',idle,flush=True)
# Stage 4 cels selected for each specific action, not an idle body sliding behind the scorpion.
for form in ['normal','fire','ice','storm','magnetic','earth']:
 folder=R/'dist/assets/reina'/form;m=json.loads((folder/'manifest.json').read_text());w,h=m['cell'];scale=166/94*idle/m['idleHeight']
 srcs={}
 def cel(key,k):
  if key not in m['moves']:key='hurt-torso'
  spec=m['moves'][key]
  if key not in srcs:srcs[key]=Image.open(folder/spec['file']).convert('RGBA')
  k=min(spec['frames']-1,k);f=srcs[key].crop((k%spec['cols']*w,k//spec['cols']*h,(k%spec['cols']+1)*w,(k//spec['cols']+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT);b=box(f);return f.crop(b),b
 for name in paired:
  frames=[];positions=[]
  for i in range(12):
   u=i/11;t=math.tau*i/12
   if name=='hold-lift':key='stagger';k=[0,1,1,2,2,3,3,2,3,4,3,2][i];angle=curve(0,16,u);lift=curve(0,60,u)
   elif name=='hold-squeeze':key='stagger';k=[2,3,4,3,2,1,2,3,4,3,2,1][i];angle=17+10*math.sin(t);lift=60+5*math.sin(t)
   elif name=='hold-sting':key='hurt-torso';k=[2,2,1,0,0,1,2,3,3,2,2,2][i];angle=12+22*math.sin(math.pi*u);lift=60+7*math.sin(t)
   elif name=='hold-throw':key='knockdown';k=min(8,1+i//2);angle=-18*u;lift=curve(60,0,u)+32*math.sin(math.pi*u)
   else:key='getup' if i>6 else 'stagger';k=(i-7 if i>6 else min(4,i//2+1));angle=12*(1-u)-18*math.sin(math.pi*u);lift=60*(1-u)+15*math.sin(math.pi*u)
   f,b=cel(key,k);f=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.LANCZOS)
   # Keep the original clothes, hair and elemental variants; pivot through the waist.
   f=f.rotate(angle,Image.Resampling.BICUBIC,expand=True)
   hx=CX+176+(kf([0,0,40,112],u) if name=='hold-throw' else kf([0,0,25,84],u) if name=='hold-escape' else 4*math.sin(t))
   hx=min(CW-8-f.width/2,max(f.width/2+7,hx));top=max(6,round(B-f.height-lift));left=round(hx-f.width/2)
   # Waist is in the lower half of Stage-4 upright/leaning cels. Release cels stop tracking the claw.
   hy=min(B-56,top+f.height*(.56 if key!='knockdown' else .55));waistX=hx+f.width*.06
   c=Image.new('RGBA',(CW,CH));c.alpha_composite(f,(left,top))
   c.alpha_composite(pose(name,i,hero=(waistX,hy)))
   # Keep enemy feet on the SAME fixed baseline. Do not recenter on Reina's feet.
   c=grounded(c);frames.append(c);positions.append(round(hx))
  sheet(frames).save(O/f'{name}-{form}.png',compress_level=3)
  moves[name]={'file':name+'-{form}.png','frames':12,'cols':6,'paired':True,'shifts':True,'reinaX':CX+176}
  if name in ('hold-throw','hold-escape'):moves[name]['reinaReleaseX']=CX+(288 if name=='hold-throw' else 260)
 print('paired',form,flush=True)
joint.thumbnail((180,180));joint.save(O/'tail-joint.png')
tip.thumbnail((180,180));tip.save(O/'tail-tip.png')
# Synchronized sand, venom and sparks, kept off the character sprites.
for name in ('ridge','sand','venom','sparks'):
 frames=[]
 for i in range(12):
  c=Image.new('RGBA',(CW,CH));d=ImageDraw.Draw(c);t=math.tau*i/12
  for j in range(28):
   a=j*2.39+t;xx=CX+math.cos(a)*(30+5*j);yy=B-5-abs(math.sin(a))*(12+j*.7);col=(173,121,68,190) if name in ('ridge','sand') else (119,220,53,210) if name=='venom' else (255,207,95,220)
   r=2+(j%3);d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=col)
  frames.append(c)
 sheet(frames).save(O/(name+'.png'),compress_level=3)
for name,fx in [('dig','sand'),('surface','sand'),('tail-strike','venom'),('spit','venom')]:moves[name]['fx']=fx+'.png'
(O/'manifest.json').write_text(json.dumps({'creature':'hollow-scorpion','cell':[CW,CH],'baseline':B,'centerX':CX,'idleHeight':idle,'motionCheck':True,'moves':moves},indent=2)+'\n')
