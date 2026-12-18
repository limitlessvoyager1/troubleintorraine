#!/usr/bin/env python3
"""Build the body-only Altairis holds from Reina's approved character/reaction art.

Never composite FX here: the live storm renderer owns all tornado particles.
Each frame has the original 672x480 cell and 466 baseline. The spin uses a
body-centred pivot while the actor is in the air; the ending poses use the
same baseline as Reina's ground reactions.
"""
from functools import lru_cache
from pathlib import Path
import argparse
import json
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist/assets/altairis'
FORMS = ('normal', 'fire', 'ice', 'storm', 'magnetic', 'earth')
W,H,CX,BASE = 672,480,336,466
# Source move, drawing, angle (counter-clockwise). Different source drawings
# articulate the knees, arms, hair and sword instead of rotating one frozen pose.
POSES = {
 'tornado-lift': [
 ('stagger',0,-2),('stagger',1,-5),('hurt-leg',1,-8),
 ('hurt-leg',2,-9),('jump',1,-11),('jump',2,-13),
 ('willow-grab',3,-15),('willow-grab',4,-13),('willow-grab',5,-9),
 ('willow-grab',6,-6),('willow-grab',8,-3),('willow-grab',9,0)],
 'tornado-spin': [
 ('willow-grab',10,0),('jump',4,30),('jump',5,60),
 ('knockdown',2,90),('jump',6,120),('willow-grab',7,150),
 ('jump',7,180),('stagger',2,210),('jump',8,240),
 ('knockdown',1,270),('willow-grab',5,300),('willow-grab',8,330)],
 'tornado-slam-side': [
 ('willow-grab',8,-8),('knockdown',1,-16),('knockdown',2,-23),
 ('hurt-torso',0,-12),('hurt-torso',1,-7),('stagger',1,-4),
 ('hurt-leg',2,-5),('hurt-leg',3,-3),('knockdown',4,0),
 ('knockdown',5,0),('knockdown',8,0),('knockdown',10,0)],
 'tornado-slam-ground': [
 ('willow-grab',8,-8),('knockdown',1,-12),('knockdown',2,-8),
 ('knockdown',3,0),('knockdown',4,0),('knockdown',5,0),
 ('knockdown',6,0),('knockdown',7,0),('knockdown',8,0),
 ('knockdown',9,0),('knockdown',10,0),('knockdown',11,0)],
 'tornado-break': [
 ('willow-grab',8,-6),('jump',4,-4),('slash',2,-2),
 ('slash',3,0),('slash',4,0),('slash',5,0),
 ('slash',6,0),('slash',7,0),('slash',8,0),
 ('slash',9,0),('slash',10,0),('idle',0,0)]
}

@lru_cache(maxsize=None)
def source(form, move):
    folder=ROOT/'dist/assets/reina'/form
    m=json.loads((folder/'manifest.json').read_text())
    # Earth's existing combo is the canonical sword attack; it has no slash atlas.
    if move=='slash' and move not in m['moves']:
        move='combo'
    d=m['moves'][move]
    return Image.open(folder/d['file']).convert('RGBA'),m,d

def frame(form, move, i, angle):
    im,m,d=source(form,move)
    w,h=m['cell'];i%=d['frames']
    x=i%d['cols']*w;y=i//d['cols']*h
    cel=im.crop((x,y,x+w,y+h))
    cel=cel.crop(cel.getchannel('A').getbbox())
    s=202/m['idleHeight']
    cel=cel.resize((round(cel.width*s),round(cel.height*s)),Image.Resampling.LANCZOS)
    if angle:
        cel=cel.rotate(angle,Image.Resampling.BICUBIC,expand=True)
        cel=cel.crop(cel.getchannel('A').getbbox())
    # Keep art centred, with no imported background, tornado FX, or added aura.
    bbox=cel.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
    result=Image.new('RGBA',(W,H))
    result.alpha_composite(cel,(CX-cel.width//2,BASE-bbox[3]))
    # Resampling can leave a few nearly-transparent fringe pixels at a cell edge.
    # Preserve the checker-approved pose and ensure a fully transparent margin.
    a=result.getchannel('A');d=ImageDraw.Draw(a)
    d.rectangle((0,0,W-1,4),fill=0);d.rectangle((0,H-5,W-1,H-1),fill=0)
    d.rectangle((0,0,4,H-1),fill=0);d.rectangle((W-5,0,W-1,H-1),fill=0)
    result.putalpha(a)
    return result

def build(form, key):
    sheet=Image.new('RGBA',(W*6,H*2));bounds=[];align=[]
    for i,pose in enumerate(POSES[key]):
        f=frame(form,*pose)
        b=f.getchannel('A').getbbox()
        bounds.append(list(b))
        # During the tumble keep the body's visual centre fixed even when
        # horizontal; ease in/out at the upright ends of the loop.
        dy=round(101-(b[3]-b[1])/2) if key=='tornado-spin' else 0
        if key=='tornado-spin' and i in (0,11):dy=0
        align.append([0,dy])
        sheet.alpha_composite(f,(i%6*W,i//6*H))
    return sheet,bounds,align

def run(forms):
    path=OUT/'manifest.json';manifest=json.loads(path.read_text())
    for form in forms:
        for key in POSES:
            sheet,bounds,align=build(form,key)
            sheet.save(OUT/f'{key}-{form}.png',optimize=True)
            d=manifest['moves'][key]
            d.setdefault('bodyBounds',{})[form]=bounds
            d.setdefault('alignByForm',{})[form]=align
        print(f'{form}: body-only sheets built',flush=True)
    path.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--form',choices=FORMS,action='append')
    args=parser.parse_args()
    run(args.form or FORMS)
