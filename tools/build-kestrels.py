#!/usr/bin/env python3
"""Build articulated game atlases from the two approved kestrel illustrations."""
from PIL import Image, ImageDraw, ImageChops, ImageOps
from pathlib import Path
import json, math, sys
R=Path(__file__).resolve().parents[1]
CW,CH,CX,B=420,360,210,342
FORMS=['normal','fire','ice','storm','magnetic','earth']
MOVES=['hover','perch','stare','cruise','turn','climb','wing-tell','wing-left','wing-right','wing-both','recover','exit','flyby','parry','dazed','glint','dive','stuck','hurt','burn','weighted','defeat']
def load(path): return Image.open(path).convert('RGBA')
def maskpoly(im,points):
    m=Image.new('L',im.size);ImageDraw.Draw(m).polygon([(int(x*im.width),int(y*im.height)) for x,y in points],fill=255)
    return m
def layer(im,m):
    l=im.copy();l.putalpha(ImageChops.multiply(im.getchannel('A'),m));return l
def rig(source):
    im=load(source);im=im.resize((264,round(im.height*264/im.width)),Image.Resampling.LANCZOS)
    im.putalpha(im.getchannel('A').point(lambda x:0 if x<22 else x))
    far=maskpoly(im,[(0,0),(.37,0),(.36,.26),(.30,.46),(.34,.55),(0,.91)])
    near=maskpoly(im,[(.45,0),(1,0),(1,1),(.72,.67),(.52,.55),(.45,.44),(.49,.29)])
    body=ImageChops.invert(ImageChops.lighter(far,near))
    # overlap at the shoulder roots hides cut seams during independent wing rotation.
    core=maskpoly(im,[(.235,.20),(.44,.07),(.58,.30),(.58,.63),(.76,.97),(.27,.99),(.20,.64),(.27,.51)])
    body=ImageChops.lighter(body,core)
    return im,[(layer(im,far),(.33,.31)),(layer(im,near),(.49,.32)),(layer(im,body),(.43,.47))]
def put(dst,im,anchor,xy,angle=0,sx=1,sy=1):
    # inverse affine, maps cell destination to the original source.
    ax,ay=anchor[0]*im.width,anchor[1]*im.height
    theta=math.radians(angle);co,si=math.cos(theta),math.sin(theta)
    a,b=co/sx,-si/sx;d,e=si/sy,co/sy
    dst.alpha_composite(im.transform(dst.size,Image.Transform.AFFINE,(a,b,ax-a*xy[0]-b*xy[1],d,e,ay-d*xy[0]-e*xy[1]),Image.Resampling.BICUBIC))
def pose(r,name,i,scale=1):
    im,parts=r;s=i/11;w=math.sin(s*math.tau);v=math.cos(s*math.tau)
    body=-5+6*w;f=20*w;n=-24*w;fold=1
    if name in ['perch','stare','weighted','stuck']: f=40+6*w;n=-47-8*w;fold=.66;body=4+3*w
    if name=='climb':body=24+14*s;f=36*w;n=-36*w
    if name=='wing-tell':f=8+50*s;n=-11-68*s;body=-12*s
    if name=='wing-left':f=62-113*s;n=-15-8*w;body=15*w
    if name=='wing-right':n=-65+125*s;f=12+8*w;body=-18*w
    if name=='wing-both':f=65-124*s;n=-65+124*s;body=16*w
    if name=='recover':f=-30+48*s;n=30-48*s;body=-13+13*s
    if name=='exit':body=18+13*s;f=50*w;n=-46*w
    if name=='flyby':body=-15+6*w;f=-8+15*w;n=10-17*w;fold=1.07
    if name=='dive':body=-38-14*s;f=35+19*w;n=-39-15*w;fold=.68
    if name=='glint':body=-26+5*w;f=17+15*w;n=-18-18*w;fold=.82
    if name in ['parry','dazed','defeat']:body=30+110*s if name!='dazed' else 30+13*w;f=36*w;n=-48*w;fold=.76
    if name=='hurt':body=12+25*w;f=30*w;n=-32*w
    if name=='burn':body=8+17*w;f=47*w;n=-54*w
    if name=='turn':body=14*w;fold=.55+.45*abs(v);f=30*w;n=-30*w
    if name.startswith('pester'):body=10*w;f=48*w;n=-48*w;fold=.8
    if name=='impact':body=-38+40*s;f=45-80*s;n=-45+80*s
    dst=Image.new('RGBA',(CW,CH)); root=(CX,CH/2)
    # Wing shoulder follows the torso lean; wings rotate at distinct anatomical pivots.
    a=math.radians(body)
    def joint(p):
        dx=(p[0]-.43)*im.width*scale;dy=(p[1]-.47)*im.height*scale
        return root[0]+math.cos(a)*dx+math.sin(a)*dy,root[1]-math.sin(a)*dx+math.cos(a)*dy
    put(dst,*parts[0],joint(parts[0][1]),body+f,scale*fold,scale)
    put(dst,*parts[1],joint(parts[1][1]),body+n,scale*fold,scale)
    put(dst,*parts[2],root,body,scale,scale)
    dst=ImageOps.mirror(dst)
    crop=dst.crop(dst.getbbox())
    return crop
def hero(form,name,i):
    p=R/'dist/assets/reina'/form
    m=json.loads((p/'manifest.json').read_text());mve=m['moves'][name];w,h=m['cell'];idx=i%mve['frames']
    im=load(p/mve['file']).crop((idx%6*w,idx//6*h,(idx%6+1)*w,(idx//6+1)*h))
    im=im.crop(im.getbbox());return im.resize((round(im.width*166/m['idleHeight']),round(im.height*166/m['idleHeight'])),Image.Resampling.LANCZOS)
def save_sheet(path,frames):
    im=Image.new('RGBA',(CW*6,CH*math.ceil(len(frames)/6)))
    for i,cel in enumerate(frames):im.alpha_composite(cel,((i%6)*CW,(i//6)*CH))
    # RGBA with palette-reduced color preserves translucency and helps transport.
    im=im.quantize(colors=256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).convert('RGBA')
    im.save(path,optimize=True)
def generate(variant,source):
    out=R/'dist/assets'/f'{variant}-kestrel';out.mkdir(parents=True,exist_ok=True)
    r=rig(source); manifest={'creature':variant+'-kestrel','cell':[CW,CH],'baseline':B,'centerX':CX,'idleHeight':146,'approvedDesign':Path(source).name,'moves':{}}
    def sheet(name,form=None,segments=None):
        names=segments or [name];frames=[]
        for phase in names:
            for i in range(12):
                bird=pose(r,phase,i);cel=Image.new('RGBA',(CW,CH))
                if form:
                    hn='knockdown' if phase=='impact' else 'stagger' if phase=='pester-release' else 'hurt-torso'
                    h=hero(form,hn,i if phase=='impact' else i//2)
                    cel.alpha_composite(h,(CX-h.width//2,B-h.height))
                    if phase=='impact':
                        hx=CX+round(13*math.sin(i/11*math.pi));hy=max(8,B-h.height-bird.height+45)
                    else:
                        hx=CX+round(22*math.sin(i/11*math.pi))+(25 if phase=='pester-flip' else 0)
                        hy=B-h.height-bird.height+22
                        if phase=='pester-release':hy-=round(32*i/11)
                    cel.alpha_composite(bird,(hx-bird.width//2,max(5,hy)))
                else:cel.alpha_composite(bird,(CX-bird.width//2,B-bird.height))
                frames.append(cel)
        save_sheet(out/(name+(f'-{form}' if form else '')+'.png'),frames)
    for name in MOVES:
        sheet(name);manifest['moves'][name]={'file':name+'.png','frames':12,'cols':6,'shifts':True,'motionCheck':True}
    phases=['pester-latch','pester-rake','pester-flip','pester-release']
    for form in FORMS:
        sheet('pester',form,phases)
        if variant=='duskrise':sheet('impact',form)
    manifest['moves']['pester']={'file':'pester-{form}.png','frames':48,'cols':6,'paired':True,'reinaX':CX,'shifts':True,'segments':{n:[i*12,i*12+11] for i,n in enumerate(phases)}}
    if variant=='duskrise':manifest['moves']['impact']={'file':'impact-{form}.png','frames':12,'cols':6,'paired':True,'reinaX':CX,'shifts':True}
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(variant,'done',flush=True)
if __name__=='__main__':
    generate('treetops',sys.argv[1]);generate('duskrise',sys.argv[2])
