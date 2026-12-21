const REINA_BLEED=Object.freeze({duration:480,interval:60,rate:.01,floor:.10});
const REINA_BLEED_EVENTS=Object.freeze({start:'OnReinaBleedStart',end:'OnReinaBleedEnd'});
const COLOSSUS_BLEED_HITS=new Set(['Bite','Ambush Lunge','Maul Bite','Death Roll Escape']);

function onReinaBleed(g,type,listener){
 if(!Object.values(REINA_BLEED_EVENTS).includes(type))throw new RangeError('Unknown Reina bleed event');
 g.reinaBleedEvents??=new Map();
 const listeners=g.reinaBleedEvents.get(type)??new Set();
 g.reinaBleedEvents.set(type,listeners);listeners.add(listener);
 return ()=>listeners.delete(listener);
}
function emitReinaBleed(g,type,source){
 const detail={reina:g.p,isBleeding:g.p.isBleeding,frame:g.frame,source};
 for(const listener of g.reinaBleedEvents?.get(type)??[])listener(detail);
 if(typeof globalThis.dispatchEvent==='function'&&typeof CustomEvent==='function'){
  globalThis.dispatchEvent(new CustomEvent(type,{detail}));
 }
}
function startReinaBleed(g,source){
 const p=g.p,f=g.frame,b=p.marshBleed;
 if(!p.hp)return false;
 if(b){
  b.until=f+REINA_BLEED.duration;
  return true;
 }
 p.marshBleed={until:f+REINA_BLEED.duration,next:f+REINA_BLEED.interval};
 p.isBleeding=true;
 g.log('Reina is bleeding');emitReinaBleed(g,REINA_BLEED_EVENTS.start,source);
 return true;
}
function stopReinaBleed(g,source){
 if(!g.p?.isBleeding)return false;
 const p=g.p;
 p.marshBleed=null;p.isBleeding=false;
 if(source==='ice'||source==='moss'){
  p.bleedCure={at:g.frame,source};
  g.sound?.('snakeCure');
  g.log(source==='ice'?'Ice sealed the wound':'Bandage moss stopped the bleeding');
 }
 emitReinaBleed(g,REINA_BLEED_EVENTS.end,source);
 return true;
}
function tickReinaBleed(g){
 const p=g.p,r=g.ruins,b=p.marshBleed,f=g.frame;
 if(!b)return;
 if(p.hp<=0){stopReinaBleed(g,'defeat');return;}
 if(f>=b.next&&b.next<=b.until){
  const floor=p.max*REINA_BLEED.floor;
  if(!g.options.heroHP&&p.hp>floor)p.hp=Math.max(floor,Math.round((p.hp-p.max*REINA_BLEED.rate)*100)/100);
  b.next+=REINA_BLEED.interval;
 }
 if(f>=b.until){stopReinaBleed(g,'timer');return;}
 if(r?.marsh&&r.bandageMoss){
  const i=r.bandageMoss.findIndex(x=>Math.abs(ruinsWorld(x)-p.x)<25&&p.y<22);
  if(i>=0){r.bandageMoss.splice(i,1);stopReinaBleed(g,'moss');}
 }
}
class MosquitoSpawner {
 constructor(game,{spawnWhileReinaBleeding=true}={}){
  this.spawnWhileReinaBleeding=spawnWhileReinaBleeding;
  this.reinaIsBleeding=Boolean(game.p?.isBleeding);
  this.unsubscribers=[
   onReinaBleed(game,REINA_BLEED_EVENTS.start,()=>{this.reinaIsBleeding=true;}),
   onReinaBleed(game,REINA_BLEED_EVENTS.end,()=>{this.reinaIsBleeding=false;})
  ];
 }
 get active(){return this.spawnWhileReinaBleeding&&this.reinaIsBleeding;}
 dispose(){this.unsubscribers.forEach(unsubscribe=>unsubscribe());}
}
function paintMarshMoss(c,g){
 const f=g.visualFrame;
 for(const x of g.ruins.bandageMoss){
  const y=FLOOR-6;
  c.save();c.shadowColor='#c1ec9b';c.shadowBlur=5+2*Math.sin(f*.08);
  for(let i=0;i<11;i++){
   const dx=(i-5)*1.5,dy=ruinsNumber(i,x)*6;
   ellipse(c,x+dx,y-dy,2.8,1+dy*.4,['#94b863','#c1d68e','#718949'][i%3]);
  }
  c.restore();
  if(Math.abs(g.p.x-ruinsWorld(x))<80)text(c,'BANDAGE MOSS',x,y-17,10,'#d0e5a9','center',true);
 }
}
function paintReinaBleeding(c,g,offset){
 const p=g.p,x=p.x-offset,y=FLOOR-p.y,f=g.visualFrame,water=marshActorSurface(g,p);
 if(p.isBleeding){
  if(water){
   const yr=water.y+2,r=17+(f%46)*.55;
   const color=c.createRadialGradient(x,yr,0,x,yr,r);
   color.addColorStop(0,'#a443401e');color.addColorStop(1,'#a4434000');
   ellipse(c,x,yr,r,3.5+Math.sin(f*.08)*1.4,color);
  }
  for(let i=0;i<4;i++){
   const a=(f+i*12)%48,u=a/48,dy=y-90+u*u*98;
   if(water&&dy>water.y+3)continue;
   ellipse(c,x+(i-1.5)*6-u*p.face*9,dy,1.45,2.2,rgb('167,75,70',(1-u)*.71));
  }
 }
 const cure=p.bleedCure,age=g.frame-(cure?.at??-Infinity);
 if(age>=0&&age<24){
  const u=age/24;
  for(let i=0;i<10;i++){
   const dx=Math.sin(i*2.39)*(7+u*34),py=y-73-u*35+Math.cos(i*7)*10,r=2+u*5;
   const light=c.createRadialGradient(x+dx,py,0,x+dx,py,r*2.1);
   light.addColorStop(0,rgb(cure.source==='ice'?'237,252,255':'212,244,178',(1-u)*.8));
   light.addColorStop(1,'#e9faff00');
   ellipse(c,x+dx,py,r*2.1,r,light);
  }
 }
}
function paintReinaBleedHUD(c,g){
 if(!g.p.isBleeding)return;
 const x=g.p.snakeVenom?174:22;
 round(c,x,93,102,27,6,'#3b2423ef');
 c.beginPath();c.moveTo(x+15,100);c.quadraticCurveTo(x+27,115,x+15,114);c.quadraticCurveTo(x+4,115,x+15,100);
 c.fillStyle='#e28278';c.fill();
 text(c,'BLEED',x+30,111,12,'#f7c0b6','left',true);
}

if(typeof module!=='undefined')module.exports={onReinaBleed,startReinaBleed,stopReinaBleed,tickReinaBleed};
