// Render-only Marsh Colossus atlas. Existing simulation owns damage,
// attack clocks, water depth, movement, escape window and hold location.
const COLOSSUS_ART={manifest:null,ready:false,cels:new Map(),forms:new Set()},colossusFormLoads=new Map();
const COLOSSUS_ART_FORMS=['normal','fire','ice','storm','magnetic','earth'];
let colossusArtLoad;
async function colossusSheet(name,form=''){
 const m=COLOSSUS_ART.manifest,v=m.moves[name],base='assets/marsh-colossus/';
 const file=v.file.replace('{form}',form),key=form?name+'-'+form:name;
 const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
 const [w,h]=v.cell??m.cell;
 if(im.width!==w*v.cols||im.height!==h*Math.ceil(v.frames/v.cols))throw Error('grid '+file);
 const boxes=form?v.boxes[form]:v.boxes;
 if(boxes.length!==v.frames)throw Error('boxes '+file);
 // Tight cels keep decoded memory below the full padded PNG sheets.
 const cels=boxes.map(([x,y,bw,bh],i)=>{
  if(x<0||y<0||bw<=0||bh<=0||x+bw>w||y+bh>h)throw Error('bounds '+file);
  const cv=document.createElement('canvas');cv.width=bw;cv.height=bh;
  cv.getContext('2d').drawImage(im,(i%v.cols)*w+x,Math.floor(i/v.cols)*h+y,bw,bh,0,0,bw,bh);
  return {image:cv,x,y};
 });
 COLOSSUS_ART.cels.set(key,cels);
}
function loadColossusPairForm(form){
 if(!COLOSSUS_ART.manifest||!COLOSSUS_ART_FORMS.includes(form)||typeof Image==='undefined'||typeof document==='undefined')return Promise.resolve(false);
 if(COLOSSUS_ART.forms.has(form))return Promise.resolve(true);
 if(colossusFormLoads.has(form))return colossusFormLoads.get(form);
 const job=(async()=>{try{
  for(const k of ['pin','pin-break','death-roll'])await colossusSheet(k,form);
  COLOSSUS_ART.forms.add(form);return true;
 }catch(err){console.warn('Colossus paired atlas unavailable; using the legacy hold',err.message);return false;}})();
 colossusFormLoads.set(form,job);return job;
}
function loadMarshColossusArt(form='normal'){
 if(typeof Image==='undefined'||typeof fetch==='undefined'||typeof document==='undefined')return Promise.resolve(COLOSSUS_ART);
 if(colossusArtLoad)return colossusArtLoad;
 colossusArtLoad=(async()=>{try{
  const r=await fetch('assets/marsh-colossus/manifest.json');if(!r.ok)throw Error('manifest');
  const m=await r.json();COLOSSUS_ART.manifest=m;
  // Decode sequentially; only normal and the current form block startup.
  for(const [k,v] of Object.entries(m.moves))if(!v.paired)await colossusSheet(k);
  COLOSSUS_ART.ready=true;await loadColossusPairForm('normal');
  if(form!=='normal')await loadColossusPairForm(form);
 }catch(err){console.warn('Colossus atlas unavailable; using legacy drawings',err.message);COLOSSUS_ART.ready=false;colossusArtLoad=null;}
 return COLOSSUS_ART;})();return colossusArtLoad;
}
const colossusArtSpan=(r,age,duration)=>r[0]+Math.max(0,Math.min(r[1]-r[0],Math.floor(age*(r[1]-r[0]+1)/Math.max(1,duration))));
function colossusArtDrawing(g,e){
 const q=e.croc,a=q.attack,f=g.frame,age=Math.max(0,f-q.at),m=COLOSSUS_ART.manifest?.moves;
 const drawing=(name,index)=>({name,index}),seq=(name,t,d,n=12)=>drawing(name,colossusArtSpan([0,n-1],t,d)),loop=(name,t,d)=>drawing(name,Math.floor(Math.max(0,t)/d)%12);
 if(!e.hp)return seq(marshWaterAt(g,e.x)?'sink':'defeat',age,60);
 if(q.freeze>f)return seq('frozen',age,18);
 if(a){
  const move=COLOSSUS.attacks[a.id],v=m?.[a.id]??(a.id==='maul'||a.id==='roll'?{tell:[0,9],active:[10,17],recover:[18,23]}:a.id==='charge'?{tell:[0,6],active:[7,17],recover:[18,23]}:{tell:[0,7],active:[8,15],recover:[16,23]});
  const t=f-a.at-a.tell,hard=a.id==='bite'&&colossusRules(g)===COLOSSUS.difficulty.hard;
  if(t<0)return drawing(a.id,colossusArtSpan(v.tell,t+a.tell,a.tell));
  if(hard&&t>=move.active&&t<16)return drawing(a.id,colossusArtSpan(v.tell,t-move.active,16-move.active));
  const beat=hard&&t>=16?t-16:t;
  return drawing(a.id,colossusArtSpan(v.active,beat,move.active));
 }
 if(q.state==='recover'&&q.artRecovery){const name=q.artRecovery,v=m?.[name]??{recover:[16,23]};return drawing(name,colossusArtSpan(v.recover,age,q.recovery??30));}
 if(q.state==='flipped')return age<12?seq('flip',age,12):loop('belly',age-12,3);
 if(q.artRise!==undefined&&f-q.artRise<12)return seq('rise',f-q.artRise,12);
 if(q.state==='rage')return seq('rage',age,40);
 if(q.state==='surface')return seq('surface',age,30);
 if(q.state==='retreat'&&q.diveAt!==undefined)return seq('dive',f-q.diveAt,24);
 if(q.freeze&&f-q.freeze>=0&&f-q.freeze<12)return seq('thaw',f-q.freeze,12);
 if(e.flash>f)return seq('hurt',8-(e.flash-f),8,6);
 if(['stalk','retreat'].includes(q.state)&&g.options.ai!=='idle')return loop('walk',(q.artDistance??0)/4,1);
 return loop('idle',g.visualFrame??f,4);
}
function colossusArtPair(g,e){
 const h=colossusPinned(g),f=g.frame,form=g.currentGem();
 if(h?.e===e&&g.p.hp>0)return {h,form,mode:h.mode};
 const b=e.croc.artBreak,p=g.p;
 if(b&&f-b.at>=0&&f-b.at<12&&p.hp&&p.down>f&&p.y<30&&Math.abs((p.x-e.x)*e.face-COLOSSUS_HOLD.chest)<31)return {h:b,form,mode:'break'};
 return null;
}
function colossusPairedArtReady(g,e){
 if(!COLOSSUS_ART.ready||!e)return false;
 const pair=colossusArtPair(g,e);
 if(!pair)return false;
 if(!COLOSSUS_ART.forms.has(pair.form)){void loadColossusPairForm(pair.form);return false;}
 return true;
}
function colossusBreakReady(g){
 if(!COLOSSUS_ART.ready||colossusPinned(g))return false;
 return (g.ruins?.colossi??[]).some(e=>colossusArtPair(g,e)?.mode==='break'&&colossusPairedArtReady(g,e));
}
function colossusPairDrawing(g,e){
 const p=colossusArtPair(g,e);if(!p)return null;
 const age=Math.max(0,g.frame-p.h.at),form=p.form;
 if(p.mode==='break')return {name:'pin-break',index:colossusArtSpan([0,11],age,12),form};
 if(p.mode==='pin'){
  // If the mash quota is met before the second bite, show the animated
  // struggle/loosening during the last twelve ticks while still immobilized.
  // A later mash can release immediately; never delay that input for art.
  if(p.h.presses>=20&&p.h.bites===1&&age>=28&&age<40)return {name:'pin-break',index:colossusArtSpan([0,11],age-28,12),form};
  const i=age<12?colossusArtSpan([0,5],age,12):age>=114?colossusArtSpan([18,23],age-114,6):colossusArtSpan([6,17],((age-10)%30+30)%30,30);
  return {name:'pin',index:i,form};
 }
 const duration=colossusRules(g).escape?90:65;
 const i=age<12?colossusArtSpan([0,5],age,12):age<=COLOSSUS_HOLD.rollAt?colossusArtSpan([6,11],age-12,COLOSSUS_HOLD.rollAt-11):age>=duration-6?colossusArtSpan([24,29],age-(duration-6),6):colossusArtSpan([12,23],(age-COLOSSUS_HOLD.rollAt-1)%18,18);
 return {name:'death-roll',index:i,form};
}
function paintColossusAtlas(c,g,e,paired=false){
 if(!COLOSSUS_ART.ready)return false;
 const d=paired?colossusPairDrawing(g,e):colossusArtDrawing(g,e);if(!d)return false;
 const m=COLOSSUS_ART.manifest,v=m.moves[d.name],key=d.form?d.name+'-'+d.form:d.name,cel=COLOSSUS_ART.cels.get(key)?.[d.index];
 if(!cel)return false;
 const px=v.centerX??m.centerX,py=v.baseline??m.baseline,s=m.scale;
 c.drawImage(cel.image,(cel.x-px)*s,(cel.y-py)*s,cel.image.width*s,cel.image.height*s);
 return true;
}
