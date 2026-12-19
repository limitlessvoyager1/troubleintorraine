/* In-game Dark Reina animation review; both figures use the game's sprite()
 * renderer and source registrations. This is an art review, not boss AI. */
(function(root){
'use strict';
const human=s=>s.replace(/[-_]/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,v=>v.toUpperCase());
const loadImage=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Cannot decode '+src.slice(0,120)));i.src=src;});
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
async function darkReinaManifests(){
 const registry=await fetch('assets/dark-reina/manifest.json').then(r=>{if(!r.ok)throw Error('Missing Dark Reina manifest');return r.json();});
 const all=await Promise.all(DARK_REINA_FORMS.map(async f=>{
  const r=await fetch('assets/dark-reina/'+registry.forms[f]);if(!r.ok)throw Error('Missing '+f+' animation manifest');return [f,await r.json()];
 }));return Object.fromEntries(all);
}
async function darkReinaReviewMove(form,entry,manifest,assets,fit,legacy,load=loadImage,makeCanvas=make){
 if(entry.kind==='legacy'){
  const loadKey=async key=>{
   const d=assets[form][key];if(d.alias)return loadKey(d.alias);
   let src=d.src;if(src.endsWith('.b64'))src='data:image/webp;base64,'+(await fetch(src).then(r=>r.text())).trim();
   const raw=await load(src),asset=legacy(form,key,d,raw);
   return Number.isFinite(d.scale)&&Number.isFinite(d.px)&&Number.isFinite(d.py)?fit(form,key,asset):{...asset,px:raw.width/2,py:raw.height,scale:166/raw.height,exact:true};
  };
  const originals=await Promise.all(entry.keys.map(loadKey)),dark=originals.map(a=>darkReinaAsset(a,form,makeCanvas));
  return {count:entry.frames,frames:i=>({light:originals[i],dark:dark[i]})};
 }
 const d=entry.def,folder='assets/reina/'+form+'/',body=await load(folder+d.file);
 const single=d.fx?await load(folder+d.fx):null,pages=d.fxPages?await Promise.all(d.fxPages.map(async p=>({...p,image:await load(folder+p.file)}))):null;
 const world=d.worldFx?await load(folder+d.worldFx.file):null;
 const [w,h]=d.cell||manifest.cell,cols=d.cols||6,floating=manifest.grounded===false||entry.kind==='projectile';
 const scale=entry.kind==='projectile'?(166/(manifest.idleHeight||216)):(form==='underwater'?166/216:166/(manifest.idleHeight||216));
 const pivot=entry.kind==='projectile'?d.pivot:[d.centerX??manifest.centerX??w/2,floating?h/2:(d.slopeAnchor??manifest.baseline)];
 const cut=(im,sw,sh,i,columns,p)=>{const canvas=makeCanvas(sw,sh);canvas.getContext('2d').drawImage(im,i%columns*sw,Math.floor(i/columns)*sh,sw,sh,0,0,sw,sh);return {image:canvas,px:p[0],py:p[1],scale,exact:true};};
 const cels=new Map();
 return {count:d.frames,frames(i){
  if(cels.has(i))return cels.get(i);
  const actor=cut(body,w,h,i,cols,[pivot[0],pivot[1]-(floating?0:d.arc?.[i]??0)]);
  // Slope and arc coordinates remain exactly as authored; effects keep their
  // own cell size and pivot instead of being resized into the body cell.
  const [fw,fh]=d.fxCell||[w,h],fp=d.fxPivot||[pivot[0],pivot[1]];
  let effect=single?cut(single,fw,fh,i,cols,fp):null;
  if(pages){let local=i;for(const page of pages){if(local<page.frames){effect=cut(page.image,fw,fh,local,page.cols,fp);break;}local-=page.frames;}}
  if(world){const meta=d.worldFx;effect=cut(world,w,h,Math.min(meta.frames-1,i),meta.cols||cols,pivot);}
  const result={light:actor,dark:darkReinaAsset(actor,form,makeCanvas),effect,darkEffect:effect&&darkReinaAsset(effect,form,makeCanvas),floating};
  cels.set(i,result);return result;
 }};
}
function paintDarkReinaMind(c,sprite,view){
 const W=1120,H=630,y=477,center=560,t=view.tick||0;
 c.clearRect(0,0,W,H);
 const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#09192f');bg.addColorStop(.48,'#121226');bg.addColorStop(1,'#301027');c.fillStyle=bg;c.fillRect(0,0,W,H);
 // A fractured reflection in the center of the mind rather than a copied
 // backdrop; two opposing halves and moving motes support the mirror theme.
 const light=c.createRadialGradient(center,260,0,center,260,380);light.addColorStop(0,'#8a40752e');light.addColorStop(1,'#100b1d00');c.fillStyle=light;c.fillRect(0,0,W,y);
 for(let i=0;i<38;i++){
  const x=(i*193.91+Math.sin(t*.013+i)*16)%W,yy=95+(i*89.7)%340;
  c.fillStyle=i%2?'#fb9fc576':'#9cddfb65';c.fillRect(x,yy,i%6===0?3:1,i%6===0?3:1);
 }
 c.save();c.translate(center,254);
 for(let ring=0;ring<3;ring++){c.strokeStyle=['#cb9bae77','#a178c344','#d9b3d92b'][ring];c.lineWidth=ring===0?2:1;c.beginPath();c.arc(0,0,108+ring*26,0,Math.PI*2);c.stroke();}
 c.save();c.beginPath();c.arc(0,0,104,0,Math.PI*2);c.clip();
 const glass=c.createLinearGradient(-104,0,104,0);glass.addColorStop(0,'#467d9f88');glass.addColorStop(.49,'#112939a0');glass.addColorStop(.51,'#4d173dbb');glass.addColorStop(1,'#d25a8b72');c.fillStyle=glass;c.fillRect(-105,-105,210,210);
 c.strokeStyle='#dca9d3b0';c.lineWidth=1;for(let k=0;k<9;k++){c.beginPath();c.moveTo(0,-105);c.lineTo(Math.cos(k*1.65)*104,Math.sin(k*1.65)*104);c.stroke();}c.restore();
 c.strokeStyle='#ffe0ea';c.lineWidth=2;c.beginPath();c.moveTo(0,-104);c.lineTo(-9,-62);c.lineTo(11,-25);c.lineTo(-7,10);c.lineTo(13,49);c.lineTo(-3,104);c.stroke();
 c.restore();
 const ground=c.createLinearGradient(0,y,0,H);ground.addColorStop(0,'#211c37');ground.addColorStop(1,'#080d1c');c.fillStyle=ground;c.fillRect(0,y,W,H-y);
 c.strokeStyle='#7d70a33d';c.lineWidth=1;for(let i=-10;i<=10;i++){c.beginPath();c.moveTo(center+i*58,y);c.lineTo(center+i*145,H);c.stroke();}
 for(const yy of [490,511,540,577,625]){c.beginPath();c.moveTo(0,yy);c.lineTo(W,yy);c.stroke();}
 c.strokeStyle='#c8a4b7';c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();
 c.font='bold 19px system-ui';c.textAlign='center';c.fillStyle='#edd2e7';c.fillText('INSIDE REINA’S MIND',center,37);
 c.font='14px system-ui';c.fillStyle='#ad9fbc';c.fillText('Animation review · '+DARK_REINA_FORM_NAMES[view.form],center,62);
 const coords=[{x:315,asset:view.light,fx:view.effect,flip:view.mirror,name:'REINA',color:'#8ee9f2'},{x:805,asset:view.dark,fx:view.darkEffect,flip:!view.mirror,name:'DARK REINA',color:'#ff7ab6'}];
 for(const o of coords){
  const yy=view.floating?350:y;
  c.textAlign='center';c.fillStyle=o.color;c.font='bold 17px system-ui';c.fillText(o.name,o.x,91);
  if(!view.floating){c.fillStyle='#00000055';c.beginPath();c.ellipse(o.x,y+1,44,6,0,0,Math.PI*2);c.fill();}
  const draw=(asset)=>{if(asset)sprite(c,asset,o.x,yy,o.flip);};
  // A source front-facing sprite faces right. Normal Reina faces right and
  // Dark Reina faces left by default.
  draw(o.asset);draw(o.fx);
 }
 c.fillStyle='#090b1bd9';c.fillRect(245,527,630,71);
 c.font='bold 19px system-ui';c.fillStyle='#f4dded';c.textAlign='center';c.fillText(human(view.name),center,551);
 c.font='14px system-ui';c.fillStyle='#b9aacb';c.fillText('Frame '+(view.index+1)+' / '+view.total+' · '+view.kind,center,577);
}
async function startDarkReinaReview({canvas,ctx,assets,sprite,reinaSprite,legacySpriteAsset}){
 const manifests=await darkReinaManifests(),catalog=darkReinaCatalog(assets,manifests);
 document.title='Dark Reina · Animation review';
 document.querySelector('h1').textContent='Inside Reina’s Mind';
 canvas.setAttribute('aria-label','Dark Reina and Reina animation comparison');
 const headerTools=document.querySelector('header .tools');if(headerTools)headerTools.hidden=true;
 document.querySelector('#loading').hidden=true;
 const panel=document.querySelector('#developer');if(panel)panel.hidden=true;
 const touch=document.querySelector('.touch');if(touch)touch.hidden=true;
 const form=document.createElement('select'),move=document.createElement('select'),play=document.createElement('button'),flip=document.createElement('button'),speed=document.createElement('select'),frame=document.createElement('input'),status=document.createElement('span'),back=document.createElement('a');
 const controls=document.createElement('div');controls.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 0;color:#ead9ef';
 const label=(name,widget)=>{const l=document.createElement('label');l.textContent=name+' ';l.append(widget);controls.append(l);};
 for(const f of DARK_REINA_FORMS)form.add(new Option(DARK_REINA_FORM_NAMES[f],f));
 for(const [name,v] of [['0.5×',.5],['1×',1],['2×',2]])speed.add(new Option(name,v));speed.value='1';
 play.textContent='Pause';flip.textContent='Reverse facing';frame.type='range';frame.min='0';frame.value='0';frame.setAttribute('aria-label','Frame');
 label('Form',form);label('Animation',move);label('Speed',speed);controls.append(play,flip,frame,status);back.href='?level=arena&darkReina=1';back.textContent='Play with Dark Reina appearance';controls.append(back);const fight=document.createElement('a');fight.href='?level=mind-duel';fight.textContent='Fight Dark Reina';controls.append(fight);
 canvas.parentElement.insertAdjacentElement('afterend',controls);
 const details=document.querySelector('details');if(details)details.hidden=true;
 let chosen=null,data=null,index=0,playing=true,mirror=false,last=0,carry=0,request=0;
 const list=()=>{move.replaceChildren();for(const e of catalog[form.value])move.add(new Option(human(e.name)+(e.kind==='legacy'?' (legacy)':''),e.id));};
 async function select(){const token=++request;chosen=catalog[form.value].find(e=>e.id===move.value);data=null;index=0;carry=0;status.textContent='Loading…';
  try{const loaded=await darkReinaReviewMove(form.value,chosen,manifests[form.value],assets,reinaSprite,legacySpriteAsset);if(token!==request)return;data=loaded;frame.max=String(data.count-1);frame.value='0';status.textContent=data.count+' frames';}
  catch(err){if(token===request)status.textContent=err.message;}
 }
 form.onchange=()=>{list();void select();};move.onchange=()=>void select();
 play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play';};
 flip.onclick=()=>{mirror=!mirror;};frame.oninput=()=>{index=Number(frame.value);playing=false;play.textContent='Play';};
 list();await select();
 function loop(now){if(data){if(playing){carry+=Math.min(100,now-last)*Number(speed.value);const step=chosen.def?.frameTicks?chosen.def.frameTicks*1000/60:chosen.kind==='legacy'?90:1000/15;while(carry>=step){carry-=step;index=(index+1)%data.count;}frame.value=String(index);}
   const v=data.frames(index);paintDarkReinaMind(ctx,sprite,{...v,form:form.value,name:chosen.name,kind:chosen.kind,index,total:data.count,tick:now/16,mirror});}
  last=now;requestAnimationFrame(loop);
 }requestAnimationFrame(loop);
}
const api={darkReinaManifests,darkReinaReviewMove,paintDarkReinaMind,startDarkReinaReview};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(typeof globalThis!=='undefined'?globalThis:this);
