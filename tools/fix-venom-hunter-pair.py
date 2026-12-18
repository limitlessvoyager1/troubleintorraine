"""Recompose all six pinned pairs using separate contact layers and the approved articulated rig."""
from pathlib import Path
import sys
ROOT=Path(sys.argv[1]).resolve();sys.argv=[sys.argv[0],str(ROOT),str(ROOT/'art-briefs/venom-hunter-rig.png')]
exec(compile((ROOT/'tools/build-venom-hunter.py').read_text().split('moves={};cache={}')[0],'build-venom-hunter.py','exec'))
man=json.loads((OUT/'manifest.json').read_text());spec=man['moves']['leap-impact'];reinaX=spec['reinaX'];idle=man['idleHeight']
for form in ['normal','fire','ice','storm','magnetic','earth']:
 folder=ROOT/'dist/assets/reina'/form;m=json.loads((folder/'manifest.json').read_text());w,h=m['cell'];scale=(166/118)*idle/m['idleHeight']
 atlas=Image.open(OUT/f'leap-impact-{form}.png').convert('RGBA');frames=[]
 hasPinned='pinned' in m['moves'];pinned=Image.open(folder/m['moves']['pinned' if hasPinned else 'knockdown']['file']).convert('RGBA')
 for i in range(36):
  cell=atlas.crop((i%6*CW,i//6*CH,(i%6+1)*CW,(i//6+1)*CH))
  if 10<=i<=27:
   k=[3,0,1,2,3,4,5,6,7,8,7,4][(i-12)%12] if hasPinned else 8+(i%4);fr=pinned.crop((k%6*w,k//6*h,(k%6+1)*w,(k//6+1)*h)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   b=box(fr);fr=fr.crop(b);px=w-m['centerX']-b[0];py=m['baseline']-b[1]
   fr=fr.resize((round(fr.width*scale),round(fr.height*scale)),Image.Resampling.LANCZOS)
   c=Image.new('RGBA',(CW,CH));off=spec['spiderOffsets'][i];cx=CX+off-18;u=math.sin((i-10)*.28);bodyY=BASE-119+8*u
   # Far feet land behind the victim; near feet frame the body at its edges, rather than crossing the torso.
   for j,(kx,fx) in enumerate(zip([-122,-62,43,98],[-173,-120,25,155])):
    hip=(cx+[-39,-17,4,31][j],bodyY);kn=(cx+kx,bodyY-51+j*3);foot=(cx+fx,BASE-20)
    seg(c,prox,hip,kn,22,.64);seg(c,dist,kn,foot,16,.64)
   c.alpha_composite(fr,(round(reinaX-px*scale),round(BASE-py*scale)))
   composite(c,abd,(cx-55,bodyY-22),(181,111),-8)
   composite(c,head,(cx+66,bodyY+16),(125,83),18)
   # Fangs use shoulder contact, not a generic downward bite through the chest.
   shoulder=(reinaX-28,BASE-36)
   for f,delta in [(fang1,-8),(fang2,8)]:
    tip=(shoulder[0]+delta,shoulder[1]);joint=(cx+94+delta,bodyY+42)
    seg(c,f,joint,tip,20,1)
   for j,(kx,fx) in enumerate(zip([-130,-70,38,122],[-183,-137,-10,174])):
    hip=(cx+[-39,-17,4,31][j],bodyY+13);kn=(cx+kx,bodyY-34+j*4);foot=(cx+fx,BASE-5)
    seg(c,prox,hip,kn,26,1);seg(c,dist,kn,foot,19,1)
   cell=grounded(c)
  frames.append(cell)
 sheet(frames).save(OUT/f'leap-impact-{form}.png',compress_level=4);print(form,flush=True)
man['shadowCenterX']=CX-25
(OUT/'manifest.json').write_text(json.dumps(man,indent=2)+'\n')
