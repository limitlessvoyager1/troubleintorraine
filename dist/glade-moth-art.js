// Glade Moth: render-only atlas. The AI owns every clock, hit, hazard and state.
const GLADE_MOTH_ATLAS={ready:false,manifest:null,images:null,cels:new Map()};
let gladeMothLoad;
const GLADE_MOTH_MOVES=['hover','approach','mist','slam','fade','hurt','stagger','frozen','thaw','fall','ground','down','rise','defeat','shock'];
function loadGladeMothArt(){
 if(typeof Image==='undefined'||typeof fetch==='undefined')return Promise.resolve(GLADE_MOTH_ATLAS);
 if(gladeMothLoad)return gladeMothLoad;
 const base='assets/glade-moth/';
 gladeMothLoad=(async()=>{try{
  const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
  const manifest=await r.json(),images=await Promise.all(GLADE_MOTH_MOVES.map(async name=>{
   const m=manifest.moves[name];if(!m)throw Error('missing '+name);
   const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(m.file));i.src=base+m.file;});
   const [w,h]=m.cell??manifest.cell;
   if(im.width!==w*m.cols||im.height!==h*Math.ceil(m.frames/m.cols))throw Error('grid '+name);
   return [name,im];
  }));
  Object.assign(GLADE_MOTH_ATLAS,{manifest,images:Object.fromEntries(images),ready:true});
 }catch(e){console.warn('Glade Moth atlas unavailable; using legacy poses',e.message);gladeMothLoad=null;}
 return GLADE_MOTH_ATLAS;})();return gladeMothLoad;
}
const mothArtClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function mothArtSpan(name,first,last,age,duration){
 return {name,index:first+mothArtClamp(Math.floor(age*(last-first+1)/Math.max(1,duration)),0,last-first)};
}
function gladeMothDrawing(g,t){
 const a=t.moth,m=a.move,f=g.frame,v=g.visualFrame??f;
 const seq=(name,age,dur,n=12)=>mothArtSpan(name,0,n-1,age,dur);
 const loop=(name,speed=1)=>({name,index:((Math.floor(v/speed)%12)+12)%12});
 const age=f-(m?.start??f),phase=(span,elapsed,dur)=>{
  const bounds=GLADE_MOTH_ATLAS.manifest?.moves[m.id]?.[span]??(m.id==='mist'?{tell:[0,7],active:[8,17],recover:[18,23]}:{tell:[0,7],active:[8,15],recover:[16,23]})[span];
  return mothArtSpan(m.id,...bounds,elapsed,dur);
 };
 if(t.hp<=0)return a.landedDeath===undefined?seq('fall',f-(t.defeatAt??a.death??f),18):seq('defeat',f-a.landedDeath,20);
 if(t.frozenUntil>f)return seq('frozen',f-(t.lastIceFreeze??f),20);
 const reaction=knockdownMotion(t,f);
 if(reaction){
  if(reaction.air)return seq('fall',reaction.age,22);
  if(reaction.rise>0)return seq('rise',reaction.rise*16,16);
  return loop('down',5);
 }
 const thaw=Math.max(t.thawUntil??0,t.iceThaw??0);
 if(thaw>f)return seq('thaw',Math.max(0,ICE_THAW_FRAMES-(thaw-f)),ICE_THAW_FRAMES);
 if(t.tenraiShock?.until>f&&!t.tenraiShock.resist||t.shockUntil>f)return loop('shock',1);
 if(t.stagger>f||a.phase==='hit'){
  const elapsed=f-(t.hurtAt??f);
  if(elapsed<12)return seq('hurt',elapsed,12,6);
  return seq('stagger',elapsed-12,Math.max(12,t.stagger-(t.hurtAt??f)-12));
 }
 if(m&&['mist','slam','fade'].includes(m.id)){
  const cfg=MOTH[m.id];
  if(m.id==='fade'){
   if(age<cfg.tell)return phase('tell',age,cfg.tell);
   if(age<cfg.tell+cfg.out)return phase('active',age-cfg.tell,cfg.out);
   // Hidden phase is never rendered; the fade-in starts at the relocation frame.
   return phase('recover',Math.max(0,age-cfg.tell-cfg.out-cfg.hidden),cfg.in);
  }
  if(age<cfg.tell)return phase('tell',age,cfg.tell);
  if(age<cfg.tell+cfg.active)return phase('active',age-cfg.tell,cfg.active);
  return phase('recover',age-cfg.tell-cfg.active,cfg.recovery+(m.id==='slam'&&!m.hit?cfg.miss:0));
 }
 if(f-(t.hurtAt??-Infinity)<12)return seq('hurt',f-t.hurtAt,12,6);
 if(heightAboveFloor(t)<13)return loop('ground',4);
 return loop(a.phase==='approach'?'approach':'hover',1);
}
// Tight cells are cached lazily, so existing ice-profile and skeleton renderers
// operate on the creature only and never see the unused atlas margins.
function gladeMothAtlasKey(g,t){
 const atlas=GLADE_MOTH_ATLAS;if(!atlas.ready||typeof document==='undefined')return null;
 const d=gladeMothDrawing(g,t),m=atlas.manifest.moves[d.name],id=d.name+':'+d.index;
 if(!m||!atlas.images[d.name])return null;
 if(atlas.cels.has(id))return atlas.cels.get(id);
 const [w,h]=m.cell??atlas.manifest.cell,cx=m.centerX??atlas.manifest.centerX,base=m.baseline??atlas.manifest.baseline;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(atlas.images[d.name],d.index%m.cols*w,Math.floor(d.index/m.cols)*h,w,h,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h).data;
 let l=w,r=-1,top=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>28){l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);b=Math.max(b,y);}
 if(r<l)return null;
 l=Math.max(0,l-2);r=Math.min(w-1,r+2);top=Math.max(0,top-2);b=Math.min(h-1,b+2);
 const im=document.createElement('canvas');im.width=r-l+1;im.height=b-top+1;
 im.getContext('2d').drawImage(cv,l,top,im.width,im.height,0,0,im.width,im.height);
 // Retain extremal silhouette points at each column for safe rotations.
 const support=[];for(let x=l;x<=r;x++){let first=-1,last=-1;for(let y=top;y<=b;y++)if(data[(y*w+x)*4+3]>28){if(first<0)first=y;last=y;}if(first>=0)support.push([x-l,first-top],[x-l,last-top]);}
 const key={image:im,px:cx-l,py:base-top,scale:atlas.manifest.scale,support,name:d.name,index:d.index};
 // Keep the existing electrified texture treatment; use a local articulated
 // skeleton calculated from the original moth joints when the shock cel plays.
 if(d.name==='shock'){
  const i=d.index,ph=i/12*Math.PI*2,wing=12+50*(.5+.5*Math.sin(i*2.3)),lean=8*Math.sin(i*2.3),leg=15*Math.cos(i*2.1);
  const rot=(x,y,px,py,z)=>{const a=z*Math.PI/180,dx=x-px,dy=y-py;return [px+dx*Math.cos(a)-dy*Math.sin(a),py+dx*Math.sin(a)+dy*Math.cos(a)];};
  const map=(p,pivot,angle=0)=>{let [x,y]=pivot?rot(...p,...pivot,angle):p;[x,y]=rot(x,y,196,490,lean);return [(cx-.43*(x-196)-l)/im.width,(base+.43*(y-490)-top)/im.height];};
  const body=p=>{const [x,y]=p,z=Math.max(0,(y-308)/180);return map([x+z*leg*Math.sin(x*.027),y+z*leg*.7*Math.cos(x*.033)]);};
  key.shockRig={axis:[[102,270],[181,298],[338,404]].map(body),
   wings:[[[187,237],[196,164],[255,45]].map(p=>map(p,[187,237],wing*.90+4*Math.sin(ph))),
    [[196,245],[285,152],[397,44]].map(p=>map(p,[196,245],wing)),
    [[204,253],[325,264],[426,251]].map(p=>map(p,[204,253],wing*.28-4*Math.cos(ph)))],
   legs:[[[131,310],[96,354],[119,402]],[[186,321],[166,373],[143,418]],[[246,350],[239,414],[233,452]]].map(line=>line.map(body))};
 }
 atlas.cels.set(id,key);return key;
}
