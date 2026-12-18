"""Generate individual articulated sprite cels from the original venom-hunter art kit."""
from PIL import Image, ImageEnhance
import math, json, sys, pathlib
ROOT=pathlib.Path(sys.argv[1]); SRC=pathlib.Path(sys.argv[2])
OUT=ROOT/'dist/assets/venom-hunter';OUT.mkdir(parents=True,exist_ok=True)
im=Image.open(SRC).convert('RGBA')
def part(rect):
    s=im.crop(rect)
    return s.crop(s.getchannel('A').point(lambda a:255 if a>28 else 0).getbbox())
abd=part((0,0,945,570));head=part((950,60,1752,530))
prox=part((0,590,665,875));dist=part((675,620,1300,875))
fang1=part((1300,550,1500,895));fang2=part((1540,550,1730,895))
CW,CH,CX,BASE=680,416,288,392
def composite(dst,src,xy,size,angle=0,brightness=1):
    w,h=map(lambda a:max(1,round(a)),size)
    s=src.resize((w,h),Image.Resampling.LANCZOS)
    if brightness!=1:s=ImageEnhance.Brightness(s).enhance(brightness)
    if angle:s=s.rotate(-angle,Image.Resampling.BICUBIC,expand=True)
    dst.alpha_composite(s,(round(xy[0]-s.width/2),round(xy[1]-s.height/2)))
def seg(dst,src,a,b,width,shade):
    dx,dy=b[0]-a[0],b[1]-a[1]
    composite(dst,src,((a[0]+b[0])/2,(a[1]+b[1])/2),(math.hypot(dx,dy)+12,width),math.degrees(math.atan2(dy,dx)),shade)
def box(c):return c.getchannel('A').point(lambda x:255 if x>32 else 0).getbbox()
def grounded(c):
    b=box(c);delta=BASE-b[3]
    if delta:
        a=Image.new('RGBA',c.size);a.alpha_composite(c,(0,delta));return a
    return c
def pose(move,i):
    n=6 if move=='hurt' else 12;u=i/(n-1);t=i/n*math.tau
    lean=drop=raise_front=sweep=fang=fall=tuck=0
    breathe=1.35*math.sin(2*t);angle=0
    if move=='threat':
        raise_front=[0,.18,.38,.63,.88,1,.95,.8,.58,.35,.15,0][i]
        lean=-13*raise_front;drop=-16*raise_front;fang=raise_front;angle=-18*raise_front
    elif move=='sweep':
        sweep=[0,.15,.4,.7,1,1,.75,.50,.24,.1,.03,0][i]
        lean=[0,-3,-5,-9,-12,12,25,18,8,2,0,0][i];drop=4*math.sin(math.pi*u)
    elif move=='bite':
        lean=[0,-5,-11,-17,-22,14,32,28,12,5,0,0][i]
        drop=[0,5,10,14,18,1,-7,-4,4,8,4,0][i]
        fang=[0,.1,.22,.5,.75,1,1,.85,.55,.3,.1,0][i];angle=[0,-2,-4,-7,-12,2,9,10,5,0,0,0][i]
    elif move in ('leap','pounce'):
        lean=[0,-5,-11,-17,-22,14,32,28,12,5,0,0][i]
        drop=[0,5,10,16,23,-7,-13,-5,11,8,3,0][i]
        tuck=[0,0,0,0,0,.7,1,.65,.1,0,0,0][i];fang=1 if move=='leap' and 5<=i<=7 else 0
    elif move=='tackle':
        lean=[28,27,25,23,21,19,17,15,12,10,9,8][i]
        drop=[-7,-3,2,7,12,17,21,24,27,29,30,31][i]
    elif move=='pin':
        lean=10+8*math.sin(math.pi*u);drop=32+9*math.sin(math.pi*u);fang=math.sin(math.pi*u);angle=25*fang
    elif move=='release':
        lean=[8,6,3,0,-4,-7,-9,-6,-3,0,0,0][i]
        drop=[31,26,20,13,6,-5,-10,-4,9,10,5,0][i];tuck=[0,0,0,0,.1,.4,.7,.5,.2,0,0,0][i]
    elif move=='pair':
        lean=[28,32,31,29,25,19,12,5,1,0,0,0][i]
        drop=[-7,-3,1,7,9,8,6,5,4,2,1,0][i];fang=[1,1,1,.85,.6,.35,.15,.07,0,0,0,0][i];angle=9*fang
    elif move=='hurt':lean=-18*math.sin(math.pi*u);drop=6*math.sin(math.pi*u)
    elif move=='defeat':fall=u;drop=62*math.sin(math.pi*u/2);angle=12*u;lean=-7*u
    c=Image.new('RGBA',(CW,CH))
    by=BASE-120+drop+breathe
    # Far set of legs, abdomen and head, then near legs; eight contact paths.
    for side in ('far','near'):
        near=(side=='near')
        if near:
            composite(c,abd,(CX-64+lean*.7,by-25),(194,121),-5-fall*12)
            composite(c,head,(CX+53+lean,by+2),(145,96),angle)
            composite(c,fang1,(CX+109+lean+4*fang,by+43+8*fang),(25,49),-12*fang+angle)
            composite(c,fang2,(CX+128+lean+5*fang,by+39+7*fang),(21,45),10*fang+angle)
        feet=[-189,-121,57,195] if near else [-163,-91,100,206]
        hips=[-40,-18,4,31]
        knees=[-122,-60,57,123] if near else [-112,-42,75,141]
        for j in range(4):
            hip=(CX+hips[j]+lean,by+(12 if near else -2))
            phase=t+math.pi*((j+(0 if near else 1))%2)
            step=lift=0
            if move in ('walk','rush'):
                stride=30 if move=='walk' else 42
                step=stride*math.cos(phase);lift=max(0,math.sin(phase))*(22 if move=='walk' else 34)
            elif move=='idle':step=1.5*math.sin(t+j)
            fx=CX+feet[j]+step+(lean*.20 if j>1 else -lean*.16)
            fy=BASE-9-lift-(0 if near else 11)
            kx=CX+knees[j]+lean*.6+step*.5
            ky=by-44+(j%2)*7-(0 if near else 8)
            if j>=2 and raise_front:
                fx+=raise_front*(25 if j==3 else 13);fy-=raise_front*(143 if j==3 else 95)
                ky-=raise_front*(36 if j==3 else 19)
            if j==3 and sweep:
                fx+=sweep*(13 if i<5 else 74)
                fy-=sweep*(116 if i<5 else 22);kx+=sweep*(4 if i<5 else 35);ky-=sweep*(32 if i<5 else 10)
            if tuck:
                fx=CX+(fx-CX)*(1-.32*tuck);fy-=tuck*(35+4*j);ky-=12*tuck
            if fall:
                fx=CX+(fx-CX)*(1-fall*.19);ky+=fall*15;fy=min(BASE-4,fy+8*fall)
            shade=1 if near else .65
            seg(c,prox,hip,(kx,ky),26 if near else 22,shade)
            seg(c,dist,(kx,ky),(fx,fy),19 if near else 16,shade)
    return grounded(c)
def sheet(frames):
    a=Image.new('RGBA',(CW*6,CH*((len(frames)+5)//6)))
    for i,fr in enumerate(frames):a.alpha_composite(fr,((i%6)*CW,(i//6)*CH))
    return a
moves={};cache={}
for name in ['idle','walk','rush','threat','sweep','bite','leap','pounce','hurt','defeat','pair','tackle','pin','release']:
    n=6 if name=='hurt' else 12;frames=[pose(name,i) for i in range(n)];cache[name]=frames
    if name in ('pair','tackle','pin','release'):continue
    sheet(frames).save(OUT/(name+'.png'),compress_level=6)
    spec={'file':name+'.png','frames':n,'cols':6}
    if name in ('idle','walk','rush'):spec['loop']=True
    if name=='hurt':spec['short']=True
    if name in ('threat','sweep','bite','leap','pounce'):spec.update(tell=[0,4],active=[5,7],recover=[8,11],hit=6,shifts=True)
    moves[name]=spec
heights=[box(f)[3]-box(f)[1] for n in ('idle','walk') for f in cache[n]]
idle_height=round(sum(heights)/len(heights));print('idle height',idle_height, min(heights),max(heights),flush=True)
reinaX=478
# Pair maps six existing torso-hurt cels into a full, distinct spider strike and withdrawal.
offsets=[16,16,13,9,5,0,-5,-11,-18,-26,-34,-42,-48,-53,-57,-60,-62,-63]
hero_indices=[0,0,1,1,2,2,3,3,3,3,3,4,4,4,4,4,5,5]
for form in ['normal','fire','ice','storm','magnetic','earth']:
    folder=ROOT/'dist/assets/reina'/form;man=json.loads((folder/'manifest.json').read_text())
    w,h=man['cell'];s=(166/118)*idle_height/man['idleHeight']
    src=Image.open(folder/man['moves']['hurt-torso']['file']).convert('RGBA');frames=[]
    for i,k in enumerate(hero_indices):
        fr=src.crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        b=fr.getchannel('A').getbbox();fr=fr.crop(b);px=w-man['centerX']-b[0];py=man['baseline']-b[1]
        fr=fr.resize((round(fr.width*s),round(fr.height*s)),Image.Resampling.LANCZOS)
        cell=Image.new('RGBA',(CW,CH))
        # Minor independent torso recoil within the paired pose (feet stay anchored).
        cell.alpha_composite(fr,(round(reinaX-px*s),round(BASE-py*s)))
        spider=cache['pair'][min(11,round(i*11/17))]
        cell.alpha_composite(spider,(offsets[i],0))
        frames.append(grounded(cell))
    sheet(frames).save(OUT/f'bite-impact-{form}.png',compress_level=6)
    if form=='normal':
        diag=Image.new('RGB',(960,440),(64,67,71))
        for j,k in enumerate([0,2,5,7,10,13,16,17]):
            fr=frames[k].copy();fr.thumbnail((240,205));diag.paste(fr,(j%4*240,j//4*220),fr)
        diag.save(ROOT/'hunter-paired-review.jpg')
moves['bite-impact']={'file':'bite-impact-{form}.png','frames':18,'cols':6,'paired':True,'reinaX':reinaX,'shifts':True,'active':[0,5],'recover':[6,17],'hit':0,'spiderOffsets':offsets}
# The tackling pair preserves the hunter's new rig and the existing six-form Reina
# falls, grounded pain and recoveries. Pair offsets are authored in atlas pixels.
leap_offsets=[0,5,10,15,25,38,51,60,67,71,74,76]+[76]*12+[76,73,65,56,40,20,0,-19,-36,-49,-58,-61]
leap_lifts=[20,15,10,5,0,0,0,0,0,0,0,0]+[0]*12+[0,0,0,0,4,17,35,43,30,15,0,0]
hero_motion=[('knockdown',i) for i in range(12)]+[('pinned',i) for i in [3,0,1,2,3,4,5,6,7,8,7,4]]+[('pinned',i) for i in [4,7,3,4,5,7,8,7,4,3]]+[('knockdown',10),('knockdown',11)]
for form in ['normal','fire','ice','storm','magnetic','earth']:
    folder=ROOT/'dist/assets/reina'/form;man=json.loads((folder/'manifest.json').read_text())
    w,h=man['cell'];s=(166/118)*idle_height/man['idleHeight'];sheets={};frames=[]
    for i,(name,k) in enumerate(hero_motion):
        if name not in man['moves']:name='knockdown';k=[8,9,10,11][i%4]
        if name not in sheets:sheets[name]=Image.open(folder/man['moves'][name]['file']).convert('RGBA')
        fr=sheets[name].crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        b=fr.getchannel('A').getbbox();fr=fr.crop(b);px=w-man['centerX']-b[0];py=man['baseline']-b[1]
        fr=fr.resize((round(fr.width*s),round(fr.height*s)),Image.Resampling.LANCZOS)
        cell=Image.new('RGBA',(CW,CH));cell.alpha_composite(fr,(round(reinaX-px*s),round(BASE-py*s)))
        cell.alpha_composite(cache[['tackle','pin','release'][i//12]][i%12],(leap_offsets[i],-leap_lifts[i]))
        frames.append(grounded(cell))
    sheet(frames).save(OUT/f'leap-impact-{form}.png',compress_level=6)
moves['leap-impact']={'file':'leap-impact-{form}.png','frames':36,'cols':6,'paired':True,'reinaX':reinaX,'shifts':True,'tell':[0,11],'active':[12,23],'recover':[24,35],'hit':18,'spiderOffsets':leap_offsets,'spiderLifts':leap_lifts}
manifest={'creature':'venom-hunter','cell':[CW,CH],'baseline':BASE,'centerX':CX,'idleHeight':idle_height,'moves':moves}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
diag=Image.new('RGB',(960,440),(64,67,71))
for j,name in enumerate(('idle','walk','rush','threat','sweep','bite','hurt','defeat')):
    fr=cache[name][0 if name=='idle' else min(6,len(cache[name])-1)].copy();fr.thumbnail((240,205));diag.paste(fr,(j%4*240,j//4*220),fr)
diag.save(ROOT/'hunter-atlas-review.jpg')
