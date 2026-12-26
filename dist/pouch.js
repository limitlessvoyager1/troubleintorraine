'use strict';
const POUCH_ROWS=['redBerries','blueberries','serum','spareGem'];
const POUCH_NAMES=['Red Berries','Blueberries','Serum','Spare Gem'];
const POUCH_CAP=[3,3,2,1];
const POUCH_COLORS={ice:'#72ecff',fire:'#ff6846',storm:'#a5ff79',magnetic:'#d18aff',earth:'#f4ba5f'};
function newPouch(){
 return {items:{redBerries:0,blueberries:0,serum:0},spareGem:null};
}
function copyPouch(q){return {...q,items:{...q.items}};}
function putInPouch(q,id){
 const i=POUCH_ROWS.indexOf(id);
 if(i<0&&!Object.hasOwn(POUCH_COLORS,id)&&Object.hasOwn(q.items,id)&&Number.isSafeInteger(q.items[id])&&q.items[id]<(q.limits?.[id]??Number.MAX_SAFE_INTEGER)){q.items[id]++;return true;}
 if(i>=0&&i<3&&q.items[id]<POUCH_CAP[i]){q.items[id]++;return true;}
 if(Object.hasOwn(POUCH_COLORS,id)&&!q.spareGem){q.spareGem=id;return true;}
 return false;
}
function pouchNotice(g,text){g.itemNote={text,until:g.frame+85};}
function pouchBlocked(g){
 const p=g.p;
 return !p.hp||p.down>g.frame||p.stagger>g.frame||g.ruins?.respawn||optiAmnesiaLocked(g,'items');
}
function startPouchUse(g,i){
 const p=g.p,id=POUCH_ROWS[i],q=p.pouch;
 if(p.itemUse||pouchBlocked(g))return false;
 const item=i===3?q.spareGem:q.items[id]&&id;
 if(!item)return false;
 p.itemUse={item,at:g.frame,hp:p.hp,hurt:p.hurtAt};
 return true;
}
function refillPouchEnergy(g){
 const p=g.p,form=g.currentGem();
 if(form==='normal'){
  if(!(p.engetsuMeter<ENGETSU.capacity))return false;
  p.engetsuMeter=Math.min(ENGETSU.capacity,p.engetsuMeter+Math.ceil(ENGETSU.capacity/2));
  return true;
 }
 if(form==='storm'||form==='ice'){
  const key=form+'Energy',max=form==='storm'?100:USUGORI.capacity;
  if(!(p[key]<max))return false;
  p[key]=Math.min(max,p[key]+max/2);
 }else{
  const gem=g.gem;
  if(!Number.isFinite(gem.limit)||gem.begun>=g.frame)return false;
  gem.begun=Math.min(g.frame,gem.begun+gem.limit/2);
 }
 return true;
}
function finishPouchUse(g,id){
 const p=g.p,q=p.pouch;
 if(q.spareGem===id){
  const before=g.gem;
  g.activate(id);
  if(g.gem===before)return false;
  q.spareGem=null;
 }else{
  if(!q.items[id])return false;
  if(id==='redBerries'&&(p.hp>=p.max||!healReina(p,.3*p.max)))return false;
  if(id==='blueberries'&&!refillPouchEnergy(g))return false;
  if(id==='serum'&&!useReinaSerum(g))return false;
  q.items[id]--;
 }
 return true;
}
function tickPouch(g){
 const p=g.p,u=p.itemUse;
 if(!u)return;
 if(pouchBlocked(g)||p.hp<u.hp||p.hurtAt!==u.hurt){
  p.itemUse=null;pouchNotice(g,'Interrupted');return;
 }
 if(g.frame-u.at<20)return;
 p.itemUse=null;
 const name=POUCH_NAMES[POUCH_ROWS.indexOf(u.item)]??u.item+' gem';
 pouchNotice(g,finishPouchUse(g,u.item)?name+' used':'No effect · item kept');
}

// Room entry is the forest checkpoint. Snapshot before collecting this room's loot.
const FOREST_ITEMS={
 caps:[[390,'redBerries'],[540,'blueberries'],[695,'serum'],[850,'storm']],
 spore:[[410,'redBerries']],spring:[[480,'blueberries']],deer:[[560,'serum']],
 glass:[[331,'ice']],prism:[[671,'blueberries']],shore:[[245,'redBerries']],
 village:[[315,'redBerries'],[733,'earth']],potion:[[410,'serum']],
 square:[[375,'blueberries']],tombs:[[296,'redBerries'],[720,'fire']],
 crypt:[[441,'serum']],thorns:[[359,'fire']],canopy:[[450,'storm']],
 orrery:[[315,'magnetic']],faces:[[359,'redBerries']],cavern:[[520,'serum']]
};
function enterPouchRoom(g,r,key){
 const p=g.p;
 if(r.pouchSave?.key===key&&(r.respawn?.death||!p.hp))p.pouch=copyPouch(r.pouchSave.q);
 r.pouchSave={key,q:copyPouch(p.pouch)};
 p.itemUse=null;
 r.berrySources=[];
 r.pickups=(FOREST_ITEMS[key]??[]).map(([x,id])=>({x,id}));
}
function collectForestItems(g,r){
 const p=g.p;
 for(const source of r.berrySources){
  if(!source.dropped&&source.e.hp<=0){
   source.dropped=true;
   r.pickups.push({x:clamp(ruinsLocal(source.e.x),50,W-50),id:source.id,loose:true});
  }
 }
 for(const drop of r.pickups){
  if(drop.taken||Math.abs(ruinsLocal(p.x)-drop.x)>32||Math.abs(p.y-r.areaInfo.floor)>60)continue;
  if(putInPouch(p.pouch,drop.id)){
   drop.taken=true;
   pouchNotice(g,'+ '+(POUCH_NAMES[POUCH_ROWS.indexOf(drop.id)]??drop.id+' gem'));
   g.sound?.('ruinsGrip');
  }
 }
}
let pouchArt;
function paintPouchDrop(c,x,y,id,loose){
 const i=POUCH_ROWS.indexOf(id);
 c.save();c.translate(x,y);
 if(!loose&&i===2){
  c.fillStyle='#273852';c.fillRect(-19,13,38,18);
  c.fillStyle='#c69653';c.fillRect(-25,11,50,5);c.fillRect(-22,28,44,4);
 }else if(!loose&&i>=0&&i<2){
  for(let j=-3;j<=3;j++){
   c.fillStyle=j%2?'#24543b':'#468346';
   c.beginPath();c.ellipse(j*9,19+Math.abs(j)*2,9,17,j*.42,0,7);c.fill();
  }
 }
 c.shadowBlur=15;c.shadowColor=POUCH_COLORS[id]??'#ffd967';
 if(i>=0&&pouchArt?.naturalWidth){
  c.drawImage(pouchArt,324,182+i*167,167,151,-22,-20,44,40);
 }else{
  c.fillStyle=POUCH_COLORS[id]??['#ec365a','#629fff','#41f692'][i];
  c.beginPath();c.moveTo(0,-21);c.lineTo(15,-2);c.lineTo(0,20);c.lineTo(-15,-2);c.closePath();
  c.fill();c.strokeStyle='white';c.stroke();
  c.fillStyle='#ffffffaa';c.beginPath();c.moveTo(0,-17);c.lineTo(0,10);c.lineTo(-11,-2);c.fill();
 }
 c.restore();
}
function paintPouch(c,g,open,row){
 const p=g.p;
 c.save();
 if(open){
  c.scale(W/600,H/338);
  const artReady=pouchArt?.naturalWidth;
  if(artReady)c.drawImage(pouchArt,0,0,600,338);
  else {c.fillStyle='#091325';c.fillRect(0,0,600,338);}
  if(row!==0){
   c.fillStyle='#03132666';c.fillRect(90,62,420,61);
   c.strokeStyle='#132338';c.lineWidth=2;c.strokeRect(91,63,418,58);
  }
  for(let i=0;i<4;i++){
   const y=93+60*i;
   c.fillStyle='#06132a';c.fillRect(94,y-27,20,54);
   if(i===row){
    c.fillStyle='#14d8d332';c.fillRect(91,y-29,418,57);
    c.strokeStyle='#ffe189';c.lineWidth=1.5;c.strokeRect(91,y-29,418,57);
    c.fillStyle='#ffe189';c.beginPath();c.moveTo(100,y-7);c.lineTo(111,y);c.lineTo(100,y+7);c.fill();
   }
   c.font='bold 16px Georgia';c.textAlign='right';c.fillStyle='#ffe6a0';
   if(!artReady)c.fillText(POUCH_NAMES[i],310,y+5);
   const gem=p.pouch.spareGem;
   if(i===3&&gem)c.fillStyle=POUCH_COLORS[gem];
   c.fillText(i===3?(gem?.toUpperCase()??'Empty'):p.pouch.items[POUCH_ROWS[i]]+' / '+POUCH_CAP[i],495,i===3?y-5:y+5);
  }
  c.fillStyle='#061225ee';c.fillRect(78,318,444,20);
  c.textAlign='center';c.font='bold 12px Georgia';c.fillStyle='#fff1c6';
  c.fillText(optiAmnesiaLocked(g,'items')?'Amnesia · Items locked · I to close':'↑ ↓  Select     ·     Enter / tap to use     ·     I / Esc  Close',300,332);
 }else if(p.itemUse||g.itemNote?.until>g.frame){
  c.fillStyle='#06132aee';c.fillRect(W/2-135,H-85,270,37);
  c.fillStyle='#ffedb3';c.font='bold 20px Georgia';c.textAlign='center';
  c.fillText(p.itemUse?'Using item…':g.itemNote.text,W/2,H-60);
  if(p.itemUse)c.fillRect(W/2-135,H-49,270*(g.frame-p.itemUse.at)/20,3);
 }
 c.restore();
}
