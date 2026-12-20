// Constrictor animation only. Existing snake simulation controls every hit,
// hold, tick of squeeze damage, release and elemental reaction.
const CONSTRICTOR_ART={manifest:null,images:null,ready:false};
const CONSTRICTOR_FORMS=['normal','fire','ice','storm','magnetic','earth'];
const CONSTRICTOR_MOVES=['idle','slither','rear','drop','bite','slam','grab','hurt','hurt-low','frozen','frozen-low','thaw','defeat','defeat-low','wrap'];
let constrictorLoad;
function loadConstrictorArt(){
 if(typeof Image==='undefined'||typeof fetch==='undefined')return Promise.resolve(CONSTRICTOR_ART);
 if(constrictorLoad)return constrictorLoad;
 const base='assets/constrictor/';
 constrictorLoad=(async()=>{
  try{
   const r=await fetch(base+'manifest.json');if(!r.ok)throw Error('manifest');
   const m=await r.json();
   const image=async(k,v,file)=>{
    const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(file));i.src=base+file;});
    const [w,h]=v.cell??m.cell;
    if(im.width!==w*v.cols||im.height!==h*Math.ceil(v.frames/v.cols))throw Error('grid '+file);
    return [k,im];
   };
   const jobs=CONSTRICTOR_MOVES.flatMap(k=>{
    const v=m.moves[k];if(!v)throw Error('missing '+k);
    if(k==='wrap'){if(!v.paired||!Number.isFinite(v.reinaX))throw Error('paired pivot');return CONSTRICTOR_FORMS.map(form=>image(k+'-'+form,v,v.file.replace('{form}',form)));}
    return [image(k,v,v.file)];
   });
   Object.assign(CONSTRICTOR_ART,{manifest:m,images:Object.fromEntries(await Promise.all(jobs)),ready:true});
  }catch(err){console.warn('Constrictor atlas unavailable; using legacy poses',err.message);constrictorLoad=null;}
  return CONSTRICTOR_ART;
 })();return constrictorLoad;
}
const constrictorSpan=(r,age,duration)=>r[0]+Math.max(0,Math.min(r[1]-r[0],Math.floor(age*(r[1]-r[0]+1)/Math.max(1,duration))));
function constrictorDrawing(e,f){
 const s=e.snake,a=s.attack,age=Math.max(0,f-s.at),cel=(name,index)=>({name,index});
 const seq=(name,elapsed,duration,n=12)=>cel(name,constrictorSpan([0,n-1],elapsed,duration));
 if(!e.hp)return seq(s.defeatRaised?'defeat':'defeat-low',age,VENOM_SNAKE.death);
 if(s.freezeUntil>f)return seq(s.up?'frozen':'frozen-low',age,18);
 if(a){
  const cfg=SNAKE_VARIANTS.constrictor.moves[a.id],m=CONSTRICTOR_ART.manifest?.moves[a.id]??(a.id==='slam'?{tell:[0,9],active:[10,17],recover:[18,23]}:{tell:[0,7],active:[8,15],recover:[16,23]});
  const t=f-a.start-a.tell;
  return cel(a.id,t<0?constrictorSpan(m.tell,t+a.tell,a.tell):t<cfg.active?constrictorSpan(m.active,t,cfg.active):constrictorSpan(m.recover,t-cfg.active,cfg.recover));
 }
 if(s.state==='rear')return seq('rear',age,VENOM_SNAKE.rise);
 if(s.state==='drop'){
  // A raised snake drops when struck; its same simulation drop clock selects
  // the flinch/collapse rather than a voluntary uncoil.
  if(e.hurtAt>=s.at||e.stagger>s.at)return seq('hurt',age,VENOM_SNAKE.drop,6);
  return seq('drop',age,VENOM_SNAKE.drop);
 }
 if(s.state==='hurt')return seq(s.hurtRaised?'hurt':'hurt-low',age,VENOM_SNAKE.hurt,6);
 if(s.freezeUntil>0&&f>=s.freezeUntil&&f<s.freezeUntil+12&&!s.up)return seq('thaw',f-s.freezeUntil,12);
 if(s.up)return cel('idle',Math.floor(f/4)%12);
 return cel('slither',Math.floor((s.constrictorDistance??0)/10+f/8)%12);
}
function constrictorPairDrawing(g,h=g.ruins?.snakeHold){
 if(!h)return null;
 const f=g.frame,age=Math.max(0,f-h.at);
 // tickRuinsSnakes suspends the holding snake's attack clock processing.
 // The hold's own deadline (not the nominal attack duration) controls release.
 const end=h.until;
 // Damage and release clocks are read only. The animated pulse is timed to
 // the existing 32-frame squeeze interval, and loosens before natural release.
 const m=CONSTRICTOR_ART.manifest?.moves.wrap??{tell:[0,5],active:[6,17],recover:[18,23]};
 const index=age<6?constrictorSpan(m.tell,age,6):end-f<=6?constrictorSpan(m.recover,6-(end-f),6):constrictorSpan(m.active,age%32,32);
 return {name:'wrap',index,form:g.currentGem()};
}
function constrictorPairedReady(g,h=g.ruins?.snakeHold){
 return Boolean(h?.e?.snake?.variant==='constrictor'&&g.p.hp&&CONSTRICTOR_ART.ready&&CONSTRICTOR_ART.images['wrap-'+g.currentGem()]);
}
function drawConstrictorCel(c,d,x,y,face,paired=false){
 if(!CONSTRICTOR_ART.ready)return false;
 const m=CONSTRICTOR_ART.manifest,v=m.moves[d.name],im=CONSTRICTOR_ART.images[paired?'wrap-'+d.form:d.name];
 if(!im||!v)return false;
 const [w,h]=v.cell??m.cell,px=paired?v.reinaX:(v.centerX??m.centerX),py=v.baseline??m.baseline,scale=m.scale;
 c.save();c.translate(x,y);c.scale(face,1);
 c.drawImage(im,d.index%v.cols*w,Math.floor(d.index/v.cols)*h,w,h,-px*scale,-py*scale,w*scale,h*scale);
 c.restore();return true;
}
function paintConstrictorAtlas(c,e,f,x,y){
 if(e.snake.variant!=='constrictor')return false;
 const d=constrictorDrawing(e,f);
 return drawConstrictorCel(c,d,x,y,e.snake.attack?.dir??e.face);
}
function paintConstrictorPair(c,g,offset){
 if(!constrictorPairedReady(g))return false;
 const h=g.ruins.snakeHold;
 return drawConstrictorCel(c,constrictorPairDrawing(g,h),h.x-offset,FLOOR-h.y,h.e.snake.attack?.dir??h.e.face,true);
}
