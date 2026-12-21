'''Package a 4 by 3 AI-drawn paired source into the game's 6 by 2 atlas.
No poses are synthesized; connected components merely separate touching grid bounds.
Usage: pass six form=source.png arguments.'''
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label,find_objects,distance_transform_edt

FORMS=('normal','fire','ice','storm','magnetic','earth')
CELL=(600,420); BASE=396; CENTRE=170; SCALE=.86
OUT=Path(__file__).resolve().parents[1]/'dist/assets/mountain-ram'
OUT.mkdir(parents=True,exist_ok=True)
# Estimated hip centre measured in each source pose, relative to ram's left edge.
HIPS=[263,263,245,221,210,210,211,222,225,249,271,286]
def pack(form,path):
    im=Image.open(path).convert('RGBA'); W,H=im.size
    arr=np.asarray(im); alpha=arr[:,:,3]>32
    lab,n=label(alpha)
    # A few generated blade tips touch a neighboring silhouette. Split the
    # joined label at its narrowest vertical boundary before extracting cells.
    for k,b in enumerate(find_objects(lab),1):
        ys,xs=b
        if xs.stop-xs.start>W*.32:
            mid=round(((xs.start+xs.stop)/2)/(W/4))*round(W/4)
            counts=(lab[ys,:]==k).sum(0)
            cut=min(range(mid-16,mid+17),key=lambda u:(counts[u],abs(u-mid)))
            n+=1;right=lab[:,cut:];right[right==k]=n
    sizes=np.bincount(lab.ravel()); boxes=find_objects(lab)
    groups=[[] for _ in range(12)]
    for key,b in enumerate(boxes,1):
        if sizes[key]<20:continue
        ys,xs=b; x=(xs.start+xs.stop)/2; y=(ys.start+ys.stop)/2
        j=min(3,int(x/W*4))+4*min(2,int(y/H*3));groups[j].append(key)
    # A ram and Reina can cross the nominal cell boundary but are one isolated
    # silhouette. Assign entire connected components; preserve antialiased edges.
    dist,inds=distance_transform_edt(lab==0,return_indices=True)
    nearest=lab[inds[0],inds[1]]
    atlas=Image.new('RGBA',(6*CELL[0],2*CELL[1])); pivots=[]; grounds=[]
    for j,ids in enumerate(groups):
        assert ids,(form,j)
        mask=np.isin(nearest,ids)&(dist<=2)&(arr[:,:,3]>0)
        cell=arr.copy();cell[~mask]=0
        cel=Image.fromarray(cell)
        bounds=cel.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
        assert bounds,(form,j)
        x0,y0,x1,y1=bounds
        assert 220<=x1-x0<=450,(form,j,bounds)
        # Ram hooves lie in the left half of the pair. The ground anchor ignores
        # the blade tip when it extends below the hooves.
        hoof=np.where((cell[:,x0+12:x0+int((x1-x0)*.42),3]>32))[0].max()+1
        # Include fringe pixels from the cutout in the crop.
        actual=cel.getbbox();cel=cel.crop(actual)
        cel=cel.resize((round(cel.width*SCALE),round(cel.height*SCALE)),Image.Resampling.LANCZOS)
        check=cel.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
        px=CENTRE-round(108*SCALE)-check[0]
        py=BASE-check[3]
        atlas.alpha_composite(cel,(j%6*CELL[0]+px,j//6*CELL[1]+py))
        pivots.append(round(CENTRE+(HIPS[j]-108)*SCALE))
        grounds.append(round(py+(hoof-actual[1])*SCALE))
    atlas.save(OUT/f'pin-{form}.png',optimize=True)
    return pivots,grounds

if __name__=='__main__':
    inputs=dict(a.split('=',1) for a in sys.argv[1:])
    assert set(inputs)==set(FORMS), 'Supply all six forms'
    pivots={};grounds={}
    for form in FORMS:
        pivots[form],grounds[form]=pack(form,inputs[form])
    m={'creature':'mountain-ram','cell':CELL,'baseline':BASE,'centerX':CENTRE,'idleHeight':149,'motionCheck':True,
       'moves':{'pin':{'file':'pin-{form}.png','frames':12,'cols':6,'paired':True,'shifts':True,
                       'tell':[0,3],'active':[4,9],'recover':[10,11],'loop':[4,9],'reinaX':pivots['normal'][4],
                       'reinaXByForm':pivots,'ramFootYByForm':grounds}}}
    if (OUT/'manifest.json').exists():
        prior=json.loads((OUT/'manifest.json').read_text())
        m['moves']={**prior['moves'],**m['moves']}
    (OUT/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')
