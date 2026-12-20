// Render-only atlas. The original marsh plant simulation remains authoritative.
const CARNIVOROUS_PLANT_ART={manifest:null,ready:false,cels:new Map(),forms:new Set()};
const CARNIVOROUS_FORMS=['normal','fire','ice','storm','magnetic','earth'],carnivorousLoads=new Map();
let carnivorousLoad;
async function carnivorousSheet(name,form=''){
 const m=CARNIVOROUS_PLANT_ART.manifest,d=m.moves[name],file=d.file.replace('{form}',form);
 const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src='assets/carnivorous-plant/'+file;});
 const [w,h]=d.cell??m.cell;
 if(im.width!==w*d.cols||im.height!==h*Math.ceil(d.frames/d.cols))throw Error('grid '+file);
 const boxes=form?d.boxes[form]:d.boxes;
 if(boxes.length!==d.frames)throw Error('boxes '+file);
 const cels=boxes.map(([x,y,bw,bh],i)=>{
  if(x<0||y<0||bw<=0||bh<=0||x+bw>w||y+bh>h)throw Error('bounds '+file);
  const cv=document.createElement('canvas');cv.width=bw;cv.height=bh;
  cv.getContext('2d').drawImage(im,(i%d.cols)*w+x,Math.floor(i/d.cols)*h+y,bw,bh,0,0,bw,bh);
  return {image:cv,x,y};
 });
 CARNIVOROUS_PLANT_ART.cels.set(name+(form?'-'+form:''),cels);
}
function loadCarnivorousPairForm(form){
 const a=CARNIVOROUS_PLANT_ART;
 if(!a.manifest||!CARNIVOROUS_FORMS.includes(form)||typeof Image==='undefined'||typeof document==='undefined')return Promise.resolve(false);
 if(a.forms.has(form))return Promise.resolve(true);
 if(carnivorousLoads.has(form))return carnivorousLoads.get(form);
 const job=(async()=>{try{await carnivorousSheet('snare-reina',form);a.forms.add(form);return true;}
 catch(e){console.warn('Carnivorous Plant pair unavailable; using legacy hold',e.message);return false;}})();
 carnivorousLoads.set(form,job);return job;
}
function loadCarnivorousPlantArt(form='normal'){
 const a=CARNIVOROUS_PLANT_ART;
 if(typeof Image==='undefined'||typeof document==='undefined'||typeof fetch==='undefined')return Promise.resolve(a);
 if(carnivorousLoad)return carnivorousLoad;
 carnivorousLoad=(async()=>{try{
  const r=await fetch('assets/carnivorous-plant/manifest.json');if(!r.ok)throw Error('manifest');
  a.manifest=await r.json();
  for(const [k,v] of Object.entries(a.manifest.moves))if(!v.paired&&k!=='snare-reina')await carnivorousSheet(k);
  a.ready=true;await loadCarnivorousPairForm('normal');if(form!=='normal')await loadCarnivorousPairForm(form);
 }catch(e){console.warn('Carnivorous Plant atlas unavailable; using legacy art',e.message);a.ready=false;}
 return a;})();return carnivorousLoad;
}
const carnivorousSpan=(r,t,n)=>r[0]+clamp(Math.floor(t*(r[1]-r[0]+1)/Math.max(1,n)),0,r[1]-r[0]);
function carnivorousPlantDrawing(g,e){
 const q=e.plant,a=q.attack,f=g.frame,m=CARNIVOROUS_PLANT_ART.manifest?.moves;
 const cel=(name,index)=>({name,index}),seq=(name,t,d)=>cel(name,carnivorousSpan([0,11],t,d));
 if(!e.hp)return seq('defeat',f-e.defeatAt,42);
 if(q.hold)return seq('pull',f-q.hold.at,MARSH_PLANT_PULL);
 if(a){
  const move=MARSH_PLANT_MOVES[a.id],t=f-a.at-move.tell,def=m?.[a.id];
  const tell=def?.tell??[0,4],active=def?.active??(a.id==='swipe'?[5,16]:[5,7]),recover=def?.recover??(a.id==='swipe'?[17,20]:[8,11]);
  if(t<0)return cel(a.id,carnivorousSpan(tell,t+move.tell,move.tell));
  const duration=a.id==='swipe'?24+move.active:move.active;
  if(t>=duration)return cel(a.id,carnivorousSpan(recover,t-duration,move.recover));
  if(a.id==='swipe'){
   const pulse=Math.floor(t/12),age=t%12,lo=active[0]+pulse*4;
   // All five legal contact ticks have an extended vine; retreat only in
   // the seven-tick gaps. The final four cels remain extended for pulse 3.
   return cel(a.id,pulse===2?carnivorousSpan([lo,lo+3],age,move.active):age<move.active?
    carnivorousSpan([lo,lo+1],age,move.active):carnivorousSpan([lo+2,lo+3],age-move.active,12-move.active));
  }
  return cel(a.id,carnivorousSpan(active,t,move.active));
 }
 if(q.hurtAt!=null&&f-q.hurtAt<18&&(q.releasedAt==null||q.hurtAt>=q.releasedAt))return seq('hurt',f-q.hurtAt,18);
 if(q.releasedAt!=null&&f-q.releasedAt<MARSH_PLANT_MOVES.snare.recover)return seq('snare-release',f-q.releasedAt,MARSH_PLANT_MOVES.snare.recover);
 return cel('idle',Math.floor((f+Math.floor(e.x/40))/4)%12);
}
function carnivorousPlantPair(g){
 const h=g.ruins?.plantHold,a=CARNIVOROUS_PLANT_ART;
 if(!h||h.owner.plant.variety!=='carnivorous'||!h.owner.hp||!g.p.hp||!a.ready)return null;
 const form=g.currentGem();if(!a.forms.has(form)){void loadCarnivorousPairForm(form);return null;}
 const d=carnivorousPlantDrawing(g,h.owner),grip=a.manifest.moves['snare-pull'].grip[form][d.index];
 return {h,form,index:d.index,grip};
}
function drawCarnivorousCel(c,name,index,x,y,dir,form=''){
 const a=CARNIVOROUS_PLANT_ART,d=a.manifest?.moves[name],cel=a.cels.get(name+(form?'-'+form:''))?.[index];
 if(!a.ready||!d||!cel)return false;
 const m=a.manifest,s=m.scale,center=d.centerX??m.centerX,base=d.baseline??m.baseline;
 c.save();c.translate(x,y);c.scale(dir,1);
 c.drawImage(cel.image,(cel.x-center)*s,(cel.y-base)*s,cel.image.width*s,cel.image.height*s);c.restore();return true;
}
function paintCarnivorousPlantHeldHero(c,g,offset){
 const pair=carnivorousPlantPair(g);if(!pair)return false;
 const p=g.p,x=p.x-offset,y=FLOOR-p.y,d=pair.h.dir;
 if(pair.form==='magnetic'&&art.magnetic?.weapon?.image){
  const sword=magneticWeapon(),sx=x+d*86,sy=y-180,angle=Math.PI/2+d*.10;
  TorraineElementalEffects.paintMagneticSword(c,{x,y,body:166,frame:g.frame,attachment:(dx,dy)=>[x+d*dx,y+dy],hand:[x+d*8,y-94]},
   {x:sx,y:sy,angle,length:(sword.image.width-sword.px)*sword.scale});
  sprite(c,sword,sx,sy,false,angle);
 }
 return drawCarnivorousCel(c,'snare-reina',pair.index,x,y,d,pair.form);
}
function paintCarnivorousPlantAtlas(c,g,offset,e,x,y,down){
 const a=CARNIVOROUS_PLANT_ART,q=e.plant,h=q.hold;
 if(!a.ready){void loadCarnivorousPlantArt(g.currentGem());return false;}
 const form=g.currentGem();if(!a.forms.has(form))void loadCarnivorousPairForm(form);
 const d=carnivorousPlantDrawing(g,e);
 if(!a.cels.get(d.name)?.[d.index])return false;
 c.save();c.globalAlpha*=down<.72?1:clamp((1-down)/.28,0,1);
 if(g.frame<e.flash)c.filter='brightness(1.22)';
 ellipse(c,x,y+1,43,5,'#18241bc0');
 drawCarnivorousCel(c,d.name,d.index,x,y,e.face);
 const pair=h&&carnivorousPlantPair(g);
 if(pair){
  const p=g.p,heroY=FLOOR-p.y+(g.ruins.jungle?Math.min(115,(p.sinking?.depth??0)*.5):mireWadeOffset(g));
  for(let j=1;j>=0;j--){
   const [gx,gy]=pair.grip[j];
   paintPlantVine(c,x+e.face*7,y-30-j*15,p.x-offset+e.face*gx,heroY-gy,(g.frame-h.at)*.28,false,j);
  }
 }else if(h){
  const p=g.p;
  for(let j=0;j<2;j++)paintPlantVine(c,x,y-33-j*11,p.x-offset,y-p.y-44-j*17,g.visualFrame*.19,false,j);
 }
 c.restore();return true;
}
