"""Build spirit reaction and Reina balance atlases from existing game artwork."""
from pathlib import Path
import json, math
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, binary_dilation
root=Path(__file__).resolve().parents[1]
assets=root/'dist/assets'
def warp(im,move,i,n,species):
    a=np.array(im); h,w=a.shape[:2]
    yy,xx=np.mgrid[:h,:w].astype(float); u=(xx-w/2)/w; v=yy/h
    p=2*math.pi*i/n; q=i/(n-1); wave=math.sin(p)
    dx=dy=0
    if move=='attack':
        power=math.sin(math.pi*q)**1.3
        thrust=(-.48 if q<.34 else 1 if q<.75 else .38)*power
        dx=-thrust*23*(1-v)**.5
        dy=(math.sin(p)*12*(1-v)+7*power*np.sin(u*math.pi))
    elif move=='hurt':
        dx=15*math.sin(math.pi*q)*(1-v);dy=-6*math.sin(p)*np.sin(v*math.pi)
    elif move=='defeat':
        dx=17*q*(1-v);dy=q*(yy-h*.85)*.62
    coords=[yy+dy,xx+dx]
    result=np.stack([map_coordinates(a[:,:,j],coords,order=1,mode='constant',cval=0) for j in range(4)],axis=-1).astype('uint8')
    if move=='defeat':
        result[:,:,3]=(result[:,:,3].astype(float)*(1-.72*q)).astype('uint8')
    result[result[:,:,3]==0,:3]=0
    return Image.fromarray(result)
def clean_normal_matte(im):
    # Apply the same neutral fringe rule as the approved willow renderer.
    a=np.array(im);v=a.astype(float);lo=v[:,:,:3].min(2);hi=v[:,:,:3].max(2);chroma=hi-lo;alpha=v[:,:,3]
    def smooth(l,h,x):
        u=np.clip((x-l)/(h-l),0,1);return u*u*(3-2*u)
    matte=smooth(145,188,lo)*(1-smooth(20,42,chroma))*(1-smooth(245,250,alpha))
    yy,xx=np.mgrid[-2:3,-2:3]
    metal=binary_dilation((alpha>=250)&(lo>=145)&(chroma<31),structure=xx*xx+yy*yy<=5)
    matte[metal]*=.18
    a[:,:,3]=np.round(alpha*(1-matte)).astype('uint8');a[a[:,:,3]==0,:3]=0
    return Image.fromarray(a)
def sheet(path,move,n,cell,baseline,frames):
    atlas=Image.new('RGBA',(cell[0]*6,cell[1]*math.ceil(n/6)))
    for i,im in enumerate(frames):
        atlas.paste(im,((i%6)*cell[0],(i//6)*cell[1]))
    atlas.save(path/(move+'.png'),optimize=True)
    return dict(file=move+'.png',frames=n,cols=6,loop=move in ('idle','walk','raft-balance'),**({'short':True} if n==6 else {}))
def placed(im,cell,baseline):
    a=np.array(im); mask=a[:,:,3]>32
    ys,xs=np.where(mask)
    if len(xs):
        im=im.crop((max(0,xs.min()-2),max(0,ys.min()-2),min(im.width,xs.max()+3),min(im.height,ys.max()+3)))
        bot=int(ys.max()+1-max(0,ys.min()-2))
    else: bot=im.height
    out=Image.new('RGBA',cell);out.paste(im,((cell[0]-im.width)//2,baseline-bot));return out
# New spirit reactions use existing individually painted cels as the source art.
for name in ['fire','ice','storm','earth','hollow']:
    path=assets/('moonveil-'+name+'-spirit'); man=json.loads((path/'manifest.json').read_text());cell=tuple(man['cell']);base=man['baseline']
    idle=Image.open(path/'idle.png').convert('RGBA')
    for move,n in [('attack',12),('hurt',6),('defeat',12)]:
        frames=[]
        for i in range(n):
            k=(i*2 if n==6 else i)%12
            im=idle.crop((k%6*cell[0],k//6*cell[1],(k%6+1)*cell[0],(k//6+1)*cell[1]))
            frames.append(placed(warp(im,move,i,n,name),cell,base))
        man['moves'][move]=sheet(path,move,n,cell,base,frames)
    (path/'manifest.json').write_text(json.dumps(man,indent=2)+'\n')
    print(name+' spirit',flush=True)
# A continuous crouched balancing cycle, from Reina's current-form
# willow-reach drawings. Clear the previous shoulder-up reach phase;
# keep the sword, wrist launcher and hand placements from the approved art.
for name in ['normal','fire','ice','storm','magnetic','earth']:
    path=assets/'reina'/name;man=json.loads((path/'manifest.json').read_text());cell=tuple(man['cell']);base=man['baseline']
    source=Image.open(path/'willow-grab.png').convert('RGBA')
    walk=Image.open(path/'walk.png').convert('RGBA')
    frames=[]
    for i in range(12):
        # Reach-out cels, followed by braced stepping cels as the raft rocks.
        k=[2,3,2,1,0,1,2,3,2,1,0,1][i]
        im=source.crop((k%6*cell[0],k//6*cell[1],(k%6+1)*cell[0],(k//6+1)*cell[1]))
        a=np.array(im); h,w=a.shape[:2]; yy,xx=np.mgrid[:h,:w].astype(float);p=i*math.pi/6
        v=np.clip((yy-(base-105))/105,0,1)
        dx=5*math.sin(p)*v*(1-v)*4+2*math.cos(p)*(1-v)
        dy=-6*(1-v)*np.maximum(0,1-abs(yy-(base-160))/190)
        arr=np.stack([map_coordinates(a[:,:,j],[yy+dy,xx+dx],order=1,mode='constant',cval=0) for j in range(4)],axis=-1).astype('uint8')
        result=Image.fromarray(arr); ys,xs=np.where(arr[:,:,3]>32); shift=base-1-int(ys.max())
        out=Image.new('RGBA',cell);out.paste(result,(0,shift));frames.append(clean_normal_matte(out) if name=='normal' else out)
    man['moves']['raft-balance']=sheet(path,'raft-balance',12,cell,base,frames)
    (path/'manifest.json').write_text(json.dumps(man,indent=2)+'\n')
    print(name+' balance',flush=True)
