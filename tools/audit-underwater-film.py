#!/usr/bin/env python3
"""Audit the revision-6 generated cyan film pixels, not baked highlights.
Requires Pillow, NumPy and SciPy. Report fully faded frames separately.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

p=Path(__file__).resolve().parents[1]/'dist/assets/reina/underwater'
m=json.loads((p/'manifest.json').read_text())
w,h=m['cell']; y,x=np.indices((h,w)); red=np.rint(151+18*np.sin(x*.041+y*.026)).astype(np.uint8)
seen=set(); checked=0; empty=[]; pixels=0; bad=[]
for name,d in m['moves'].items():
    if d['file'] in seen: continue
    seen.add(d['file'])
    with Image.open(p/d['file']) as atlas:
        for i in range(d['frames']):
            px=i%d['cols']*w; py=i//d['cols']*h
            a=np.asarray(atlas.crop((px,py,px+w,py+h)).convert('RGBA'))
            r,g,b,alpha=a.transpose(2,0,1)
            ring=(r==red)&(g==218)&(b==238)&(alpha>0)&(alpha<=63)
            n=int(ring.sum()); pixels+=n; checked+=1
            if not n: empty.append((name,i)); continue
            dt=distance_transform_edt(alpha<115)
            off=ring&((dt<4-1e-8)|(dt>6+1e-8))
            if off.any(): bad.append((name,i,int(off.sum())))
print(f'{checked} drawings; {pixels:,} identifiable generated film pixels; {len(empty)} with no film: {empty}')
if bad: raise SystemExit(f'FAIL: film outside 4-6 px band: {bad}')
assert checked==456 and pixels>0
print('PASS: identifiable film lies in the 4–6 pixel gap band. Baked body highlights are not evaluated.')
