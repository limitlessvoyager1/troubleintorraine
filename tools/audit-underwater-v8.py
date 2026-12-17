#!/usr/bin/env python3
"""Verify the reviewed V8 atlas rasters have not changed since inspection."""
import csv, hashlib, json
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
p=root/'dist/assets/reina/underwater'
m=json.loads((p/'manifest.json').read_text())
rows={(r['sheet'],int(r['frame'])):r for r in csv.DictReader((root/'art-briefs/reina-underwater-v8-review.csv').open())}
assert len(rows)==456
w,h=m['cell'];seen=set();checked=0
for n,d in m['moves'].items():
    if d['file'] in seen: continue
    seen.add(d['file'])
    with Image.open(p/d['file']) as im:
        for i in range(d['frames']):
            x=i%d['cols']*w;y=i//d['cols']*h
            actual=hashlib.sha256(im.crop((x,y,x+w,y+h)).convert('RGBA').tobytes()).hexdigest()
            assert actual==rows[(n,i)]['pixelSHA256'], (n,i,'review raster mismatch')
            checked+=1
assert checked==456
print(f'PASS: {checked} V8 reviewed drawing hashes match the shipped atlases.')
