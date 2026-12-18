"""Prepare the approved concept plates and render original articulated creature cels.
Input is the four approved 640x960-proportional boards (full-resolution originals accepted).
"""
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import math,random,json,sys
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'dist/assets'
boards=[Image.open(p).convert('RGB').resize((1024,1536)) for p in sys.argv[1:5]]
names=['entrance','rootway','fungal','silkfall','bone','cathedral','aqueduct','drowned','crystal','gas','vault','deepest']
# Crop coordinates in the artist board's 640x960 preview. Clone feathered
# texture from the same plate to remove concept-only player silhouettes, labels,
# and foreground enemies (all live actors and weapons are separate assets).
ranges=[(0,320),(320,640),(640,960),(0,320),(320,640),(640,960),(0,321),(321,640),(640,960),(0,294),(295,533),(535,960)]
# dst rect, texture-source rect; all coordinates relative to entire board
patches=[
 [((185,166,269,289),(91,164,175,287)),((494,171,605,252),(370,169,481,250)),((506,258,560,293),(567,258,621,293))],
 [((278,390,415,552),(205,369,270,531))],
 [((142,755,265,916),(396,750,519,911)),((431,650,543,735),(285,650,397,735))],
 [((157,145,265,258),(378,145,486,258)),((429,50,495,120),(496,35,562,105))],
 [((75,460,225,585),(226,468,376,593)),((230,345,511,482),(191,323,472,460)),((455,413,637,548),(273,444,455,579))],
 [((88,846,133,911),(365,846,410,911)),((287,646,350,706),(222,646,285,706))],
 [((137,183,312,273),(308,180,483,270)),((478,190,576,258),(386,192,484,260))],
 [((74,434,322,540),(84,355,332,461)),((240,470,410,529),(265,371,435,430))],
 [((45,749,131,864),(132,747,218,862))],
 [((104,163,281,246),(0,164,177,247))],
 [((181,364,303,512),(44,364,166,512)),((442,433,558,517),(318,433,434,517))],
 [((72,747,224,870),(290,747,442,870)),((442,794,550,858),(294,794,402,858))]
]
def feather_clone(im,rect,source):
 rect=tuple(round(n*1.6) for n in rect);source=tuple(round(n*1.6) for n in source)
 w,h=rect[2]-rect[0],rect[3]-rect[1]; tile=im.crop(source).resize((w,h),Image.Resampling.LANCZOS)
 mask=Image.new('L',(w,h)); d=ImageDraw.Draw(mask);d.rectangle((5,5,w-6,h-6),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(6))
 im.paste(tile,rect[:2],mask)
for i,name in enumerate(names):
 im=boards[i//3].copy();y0,y1=ranges[i]
 for dst,src in patches[i]:feather_clone(im,dst,src)
 # Remove title strip using the immediately adjacent roof, with no printed labels.
 titlew=[240,175,279,280,185,208,470,221,184,410,361,197][i]
 feather_clone(im,(3,y0+1,titlew,y0+25),(3,y0+28,titlew,y0+52))
 plate=im.crop((0,round(y0*1.6)+1,1024,round(y1*1.6)-1)).resize((1120,630),Image.Resampling.LANCZOS)
 if name=='drowned':
  # The swimming concept has a long blue hair silhouette: mask the whole
  # painted actor/beam region into the surrounding near-black water.
  cover=Image.new('RGB',plate.size,(3,10,15));mask=Image.new('L',plate.size);dd=ImageDraw.Draw(mask)
  dd.ellipse((-85,130,670,545),fill=255);dd.rectangle((0,0,500,75),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(34));plate.paste(cover,(0,0),mask)
 plate.save(base/'abandoned-mines'/f'{name}.webp',quality=92,method=4)
# Separate painted cart and damaged-track assets from the approved art.
# All of the moving foreground props are drawn by the game, not a baked pose.
def cut_prop(board,rect,points,name):
 x,y,w,h=rect
 im=boards[board].crop(tuple(round(v*1.6) for v in (x,y,x+w,y+h))).convert('RGBA')
 mask=Image.new('L',im.size);d=ImageDraw.Draw(mask);d.polygon([(round((px-x)*1.6),round((py-y)*1.6)) for px,py in points],fill=255)
 im.putalpha(mask);im.save(base/'abandoned-mines'/f'{name}.webp',quality=94)
cut_prop(0,(493,171,110,78),[(501,193),(510,185),(527,180),(536,174),(546,179),(557,175),(570,183),(584,185),(597,184),(597,203),(590,225),(589,235),(583,244),(566,246),(559,239),(538,241),(525,248),(513,245),(511,233),(501,231),(497,214)],'cart-prop')
if '--plates-only' in sys.argv: sys.exit(0)
# Creature drawings: segmented anatomically articulated legs/pincers, chitin
# shading and individual patterned carapace. Every frame is independently posed.
CELL=(384,270); CENTER=192; BASE=248; N=2
def sprite(kind,move,i):
 w,h=CELL; im=Image.new('RGBA',(w*N,h*N));d=ImageDraw.Draw(im)
 def pt(p):return tuple(round(v*N) for v in p)
 def ln(ps,width,fill): d.line([pt(p) for p in ps],fill=fill,width=max(1,round(width*N)),joint='curve')
 def el(x,y,rx,ry,col,edge=None,width=1):d.ellipse(tuple(round(z*N) for z in (x-rx,y-ry,x+rx,y+ry)),fill=col,outline=edge,width=round(width*N))
 def cap(x,y,rx,ry,basecol):
  el(x,y,rx,ry,tuple(max(0,c//3) for c in basecol)+(255,))
  for j in range(13,0,-1):
   a=j/13; shade=tuple(min(255,round(c*(1.22-.57*a))) for c in basecol);el(x-rx*.12*(1-a),y-ry*.25*(1-a),rx*a*.91,ry*a*.91,shade+(255,))
  # Chitin has dozens of small embossed facets and a directional rim.
  rng=random.Random(int(rx*193+ry*293+sum(basecol)*3))
  for j in range(int(rx*ry*.17)):
   a=rng.random()*math.tau;r=math.sqrt(rng.random())*.85
   px=x+math.cos(a)*rx*r;py=y+math.sin(a)*ry*r
   cc=tuple(max(0,min(255,c+rng.randrange(-25,38))) for c in basecol)
   el(px,py,rng.uniform(.45,1.3),rng.uniform(.35,.8),cc+(190,))
  el(x-rx*.28,y-ry*.34,rx*.23,ry*.09,tuple(min(255,c+33) for c in basecol)+(220,))
 def seg(p,q,wd,col):
  vx,vy=q[0]-p[0],q[1]-p[1];mag=math.hypot(vx,vy) or 1;nx,ny=-vy/mag,vx/mag
  shape=[(p[0]+nx*wd*.67,p[1]+ny*wd*.67),(p[0]-nx*wd*.67,p[1]-ny*wd*.67),(q[0]-nx*wd*.27,q[1]-ny*wd*.27),(q[0]+nx*wd*.27,q[1]+ny*wd*.27)]
  d.polygon([pt(v) for v in shape],fill=(21,18,22,255));ln([p,q],wd*.71,col+(255,))
  ln([(p[0]-nx*wd*.27,p[1]-ny*wd*.27),(q[0]-nx*wd*.16,q[1]-ny*wd*.16)],max(1,wd*.19),tuple(min(255,c+55) for c in col)+(255,))
  for j in range(1,5):
   u=j/5;xx=p[0]+vx*u;yy=p[1]+vy*u;ln([(xx-nx*wd*.24,yy-ny*wd*.24),(xx+nx*wd*.24,yy+ny*wd*.24)],.8,tuple(max(0,c-22) for c in col)+(255,))
  el(*p,wd*.45,wd*.45,tuple(max(0,c-20) for c in col)+(255,));el(*q,wd*.36,wd*.36,col+(255,))
 phase=i*math.tau/12
 sc=kind=='mine-scorpion'; boss=kind=='silk-queen'; fungal=kind=='spore-spider'
 col=(137,100,64) if sc else (82,57,99) if boss else (65,103,91) if fungal else (79,65,57)
 if move=='attack':act=math.sin(math.pi*i/11)**3;act*=1 if i>=4 else .55
 else:act=0
 die=move=='defeat';hurt=move=='hurt'; fall=(i/11) if die else 0
 x=192+(math.sin(phase)*2 if move=='walk' else 0)+(act*19 if move=='attack' else 0)
 y=BASE-(56 if sc else 72)+math.sin(phase)*1.8+(fall*12 if die else 0)+(math.sin(i*1.4)*4 if hurt else 0)
 # Legs alternate planted and raised. Ground contact is always shared.
 for side in (-1,1):
  for j in range(4):
   a=phase+j*math.pi+(.8 if side==-1 else 0)
   stride=math.sin(a)*13 if move=='walk' else math.sin(a)*2.5
   lift=max(0,math.cos(a))*14 if move=='walk' else 0
   if j==0 and side==1:lift=0
   hip=(x-25+j*15,y+side*7);knee=(x-95+j*55+stride,y-31-side*12+act*(9-j*3)+fall*45)
   foot=(x-107+j*67-stride+side*8,BASE-2-lift)
   if die:knee=(knee[0]*.85+x*.15,knee[1]+fall*14);foot=(x+(foot[0]-x)*(.9-.35*fall),BASE-2)
   cc=tuple(int(c*(.66 if side==-1 else .94)) for c in col)
   seg(hip,knee,8 if not sc else 6,cc);seg(knee,foot,5 if not sc else 4,cc)
   ln([foot,(foot[0]+5,foot[1])],3,(35,28,30,255))
 if sc:
  for j in range(7):
   p=(x-44-13*math.sin(j*.55)+j*2+act*j*10,y-j*13+fall*j*3)
   cap(*p,17-j*.9,13-j*.35,col)
  tip=(x-28+act*82,y-95+fall*20);seg((x-48+act*60,y-87+fall*20),tip,8,col);ln([tip,(tip[0]+15,tip[1]+10),(tip[0]+20,tip[1]+25)],6,(61,34,27,255))
  cap(x-24,y-6,43,23,col);cap(x+20,y+1,36,23,col)
  for side in (-1,1):
   p=(x+26,y+side*9);q=(x+61+act*21,y+side*19);end=(x+91+act*23,y+side*18)
   seg(p,q,12,col);seg(q,end,12,col);cap(*end,19,12,col)
   ln([end,(end[0]+22,end[1]-14-act*7),(end[0]+31,end[1]-4)],7,col+(255,))
   ln([end,(end[0]+21,end[1]+12+act*7),(end[0]+30,end[1]+3)],7,col+(255,))
 else:
  cap(x-20,y-12,44 if boss else 38,39 if boss else 33,col);cap(x+25,y+8,26,22,col)
  for k in range(14):
   a=k*2.39996;rad=(k%4+1)/4
   px=x-20+math.cos(a)*rad*27;py=y-12+math.sin(a)*rad*23
   if fungal:el(px,py,4+(k%3),3+(k%3),(141,228,178,255),(43,91,92,255))
   else:el(px,py,2.4,1.3,tuple(min(255,c+27) for c in col)+(255,))
  for side in (-1,1):
   seg((x+38,y+12+side*4),(x+50+act*15,y+side*14+17),5,col)
   ln([(x+50+act*15,y+side*14+17),(x+57+act*19,y+side*14+11)],4,(31,18,23,255))
 for j in range(4 if not sc else 2):
  ex=x+25+j%2*9;ey=y-4+j//2*7
  el(ex,ey,3.8,3.8,(26,12,24,255));el(ex,ey,2.5,2.5,(255,195,91,255) if sc else (244,133,227,255) if boss else (173,246,191,255));el(ex-1,ey-1,.8,.8,(255,249,230,255))
 if die:
  # fade only at runtime, all drawings retain contact
  pass
 return im.resize(CELL,Image.Resampling.LANCZOS)
for kind in ['mine-scorpion','cave-spider','spore-spider','silk-queen']:
 out=base/kind;out.mkdir(exist_ok=True);moves={}
 for move,n in [('idle',12),('walk',12),('attack',12),('hurt',6),('defeat',12)]:
  sheet=Image.new('RGBA',(CELL[0]*6,CELL[1]*math.ceil(n/6)));b=[]
  for i in range(n):
   fr=sprite(kind,move,i);sheet.paste(fr,((i%6)*CELL[0],i//6*CELL[1]));b.append(fr.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox())
  sheet.save(out/f'{move}.png',optimize=True)
  moves[move]={'file':move+'.png','frames':n,'cols':6}
  if move in ('idle','walk'):moves[move]['loop']=True
  if move=='attack':moves[move].update(tell=[0,4],active=[5,7],recover=[8,11],hit=6,shifts=True)
  if move=='hurt':moves[move]['short']=True
  if move=='idle':idle=round(sum(y2-y1 for x1,y1,x2,y2 in b)/n)
  print(kind,move, b[0])
 (out/'manifest.json').write_text(json.dumps({'creature':kind,'cell':list(CELL),'baseline':BASE,'centerX':CENTER,'idleHeight':idle,'moves':moves},indent=2))
