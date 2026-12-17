"""Onion skins for the two steps of each locomotion sheet. Run from repo root."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
forms='normal fire ice storm magnetic earth'.split()
page=Image.new('RGB',(1728,2230),'#101927')
draw=ImageDraw.Draw(page)
def label(x,y,msg,size,color='#e0eaf9'):
    draw.text((x,y),msg,font=ImageFont.truetype('DejaVuSans.ttf',size),fill=color)
label(30,20,'REINA    /    Two-step movement review',33)
label(30,72,'Pale silhouette shows the previous drawing.   Gold marks heel contact.   Blue marks the passing pose.',21,'#96c5d9')
for i in range(12):
    label(148+i*131,116,f'{i:02}',20,'#ffc26a' if i%6==0 else '#9bd8ff' if i%6==3 else '#dce6eb')
for j,form in enumerate(forms):
    for k,move in enumerate(['walk','run']):
        sheet=Image.open(Path('dist/assets/reina')/form/(move+'.png'))
        def cel(i):
            x=i%6*448+224;y=i//6*448+432
            return sheet.crop((x-111,y-252,x+111,y+6)).resize((130,151),Image.Resampling.LANCZOS)
        y=152+j*344+k*167
        if not k:label(10,y+43,form.title(),20)
        label(10,y+76,move.upper(),16,'#83cde3')
        for i in range(12):
            x=140+i*131;color='#f8bc66' if i%6==0 else '#85c6df' if i%6==3 else '#53677c'
            draw.rectangle((x,y,x+129,y+152),'#233345')
            draw.line((x,y+147,x+129,y+147),color,2)
            prior=cel((i-1)%12)
            page.paste('#b1d1ff',(x,y,x+130,y+151),prior.getchannel('A').point(lambda a:a*.3))
            a=cel(i);page.paste(a,(x,y),a)
page.save(sys.argv[1],quality=94)
