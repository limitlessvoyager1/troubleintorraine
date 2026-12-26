const REINA_BLEED=Object.freeze({
 unblockable:true,duration:480,interval:60,heavyInterval:30,rate:.01,floor:.10,exertion:2,healing:.5,
 low:.25,recovery:6,heartbeat:48,notice:2,drop:20,scent:600,mossRespawn:900,
 landMoves:['charge','power','dragon','hyper','spin','shieldBash'],
 waterMoves:['rising','palm','power','spin','twister'],
 immune:['fire','ice'],flash:6,smoke:24
});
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
function bleedNotice(p,range){return p?.isBleeding?range*REINA_BLEED.notice:range;}
function healReina(p,amount){
 if(amount>0&&p.poison)p.poison=null;
 const before=p.hp;
 p.hp=Math.min(p.max,Math.round((before+amount*(p.isBleeding?REINA_BLEED.healing:1))*100)/100);
 const restored=Math.round((p.hp-before)*100)/100;
 p.chromaHeal?.(restored);return restored;
}
function lightheaded(p){return p.isBleeding&&p.hp<p.max*REINA_BLEED.low;}
function bleedExertion(g){
 const a=g.underwaterTest,p=g.p;
 // Any attack Reina makes while bleeding doubles the loss (2% a tick).
 if(a?.wet)return Boolean(a.move?.name);
 return Boolean(p.move)&&!['dodge','dash','roll','guard'].includes(p.move.id);
}
// Coordinates belong to the current room or pool. Predators read samples without consuming them.
function tickBloodTrail(g){
 const a=g.underwaterTest,r=a??g.ruins??g,f=g.frame,p=g.p,b=p.marshBleed,k=REINA_BLEED;
 if(r.scentPath&&(r.scentPath.until<=f||r.scentPath.room!==(a?.area??r.area??g.room)))r.scentPath=null;
 if(!b)return;
 const path=r.scentPath??={room:a?.area??r.area??g.room,drops:[]};
 path.until=Infinity;
 if(path.next>f)return;
 path.next=f+k.drop;
 const water=!a&&r.marsh&&typeof marshActorSurface==='function'?marshActorSurface(g,p):null;
 path.drops.push({at:f,x:a?a.x:p.x,y:a?a.y:p.y,face:a?.face??p.face,channel:water?.pool.channel,
  bank:a&&!a.wet,surface:water?.y,heavy:b.level==='heavy'});
 if(path.drops.length>k.scent/k.drop)path.drops.shift();
}
function startReinaBleed(g,source,{rate=1}={}){
 const p=g.p,f=g.frame,b=p.marshBleed;
 if(!p.hp||(!g.underwaterTest?.wet&&REINA_BLEED.immune.includes(g.currentGem?.())))return false;
 if(b){
  if(rate>1)b.rate=Math.max(rate,b.rate??1);
  b.level='heavy';b.until=f+REINA_BLEED.duration;
  // Repeated hits must never postpone a pending tick.
  b.next=Math.min(b.next,f+REINA_BLEED.heavyInterval);
  return true;
 }
 p.marshBleed={since:f,level:'light',until:f+REINA_BLEED.duration,next:f+REINA_BLEED.interval};
 if(rate>1)p.marshBleed.rate=rate;
 p.isBleeding=true;
 if(g.input)g.input.run=false;
 g.log('Reina is bleeding');emitReinaBleed(g,REINA_BLEED_EVENTS.start,source);
 return true;
}
function stopReinaBleed(g,source){
 if(!g.p?.isBleeding)return false;
 const p=g.p;
 const b=p.marshBleed;
 if(g.underwaterTest?.wet&&(source==='ice'||source==='fire'))return false;
 if(source==='moss'&&b?.level==='heavy'){
  b.level='light';b.next=g.frame+REINA_BLEED.interval;
  p.bleedCure={at:g.frame,source};g.sound?.('snakeCure');
  g.log('Bleeding reduced to light');
  return true;
 }
 const room=g.underwaterTest??g.ruins??g;
 if(source==='checkpoint'||source==='defeat')room.scentPath=null;
 else if(room.scentPath)room.scentPath.until=g.frame+REINA_BLEED.scent;
 p.bleedRecoverUntil=0;
 if(b)b.ended=g.frame;
 p.marshBleed=null;p.isBleeding=false;
 if(source==='fire'){
  p.cauterizeBurst={at:g.frame,x:p.x+p.face*12,y:p.y+92};
  g.sound?.('snakeSizzle');g.log('Fire sealed the wound');
 }
 if(source==='ice'||source==='moss'){
  p.bleedCure={at:g.frame,source};
  g.sound?.('snakeCure');
  g.log(source==='ice'?'Ice sealed the wound':'Bandage moss stopped the bleeding');
 }
 emitReinaBleed(g,REINA_BLEED_EVENTS.end,source);
 return true;
}
function paintCauterize(c,g,offset){
 const burst=g.p.cauterizeBurst,k=REINA_BLEED;
 if(!burst)return;
 const age=g.frame-burst.at;
 if(age<0||age>=k.smoke)return;
 const x=burst.x-offset,y=FLOOR-burst.y,u=age/k.smoke;
 c.save();
 for(let i=0;i<6;i++){
  const dx=x+Math.sin(i*2.4+u*4)*(5+16*u),dy=y-u*(44+i*6),r=6+u*15;
  const haze=c.createRadialGradient(dx,dy,0,dx,dy,r);
  haze.addColorStop(0,rgb('241,233,216',.52*(1-u)));haze.addColorStop(1,'#756e6500');
  ellipse(c,dx,dy,r,r,haze);
 }
 if(age<k.flash){
  c.globalAlpha=1-age/k.flash;
  const glow=c.createRadialGradient(x,y,0,x,y,46);
  glow.addColorStop(0,'#fffdec');glow.addColorStop(.35,'#ffb144ed');glow.addColorStop(1,'#ff4f0000');
  ellipse(c,x,y,46,46,glow);
 }
 c.restore();
}
function tickReinaBleed(g){
 const p=g.p,r=g.ruins,b=p.marshBleed,f=g.frame,k=REINA_BLEED;
 tickBloodTrail(g);
 if(r?.mossTimers?.size){
  for(const [x,ready] of r.mossTimers)if(f>=ready){
   r.mossTimers.delete(x);r.bandageMoss.push(x);
  }
 }
 if(!b)return;
 if(p.hp<=0){stopReinaBleed(g,'defeat');return;}
 // A stored elemental form may resume as Reina leaves a swimming area.
 if(!g.underwaterTest?.wet&&REINA_BLEED.immune.includes(g.currentGem?.())){
  stopReinaBleed(g,g.currentGem());return;
 }
 if(f>=b.next&&b.next<=b.until){
  const floor=p.max*k.floor,loss=p.max*k.rate*(b.rate??1)*(bleedExertion(g)?k.exertion:1);
  if(!g.options.heroHP&&p.hp>floor&&!r?.pitProtected?.(f))p.hp=Math.max(floor,Math.round((p.hp-loss)*100)/100);
  b.next+=b.level==='heavy'?k.heavyInterval:k.interval;
 }
 if(f>=b.until){stopReinaBleed(g,'timer');return;}
 if(!g.underwaterTest&&r?.marsh&&r.bandageMoss){
  const i=r.bandageMoss.findIndex(x=>Math.abs(ruinsWorld(x)-p.x)<25&&p.y<22);
  if(i>=0){
   const [x]=r.bandageMoss.splice(i,1);
   (r.mossTimers??=new Map()).set(x,f+k.mossRespawn);
   stopReinaBleed(g,'moss');
  }
 }
 if(lightheaded(p)){
  if(f>=(b.beat??0)){g.sound?.('bleedHeartbeat');b.beat=f+k.heartbeat;}
 }else delete b.beat;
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
function paintBloodTrail(c,g,offset){
 const a=g.underwaterTest,path=(a??g.ruins??g).scentPath;
 if(!path||path.until<=g.frame)return;
 c.save();
 for(const d of path.drops){
  const fall=Math.min(1,(g.frame-d.at)/REINA_BLEED.drop);
  const floor=FLOOR-d.y;
  const y=d.bank?d.y-11+94*fall*fall:a?d.y+fall*23:floor-95+((d.surface??floor)-floor+95)*fall*fall;
  const size=d.heavy?3.4:2.4;
  c.globalAlpha=Math.min(1,(path.until-g.frame)/60)*(d.heavy?.88:.63);
  const x=d.x-offset+(d.face||1)*(a?1:5);
  ellipse(c,x,y,size,fall<1?size*1.55:size*.52,d.heavy?'#8d0c21':'#d62532');
  if(fall<1)ellipse(c,x-1,y-1,1,2,'#ff9790');
 }
 // A small fresh stain and a moving bead stay at the clutching hand.
 if(g.p.isBleeding){
  const p=g.p,heavy=p.marshBleed.level==='heavy',face=a?.face??p.face;
  const x=(a??p).x-offset+face*(a?1:4),y=a?a.y-(a.wet?4:11):FLOOR-p.y-94;
  const phase=((g.frame-p.marshBleed.since)%REINA_BLEED.drop)/REINA_BLEED.drop;
  c.globalAlpha=1;
  if(a?.wet?['tread','ready','idle'].includes(a.pose.name):
   !p.move&&p.stagger<=g.frame&&p.down<=g.frame&&onFloor(p)&&!guarding(g)){
   const r=heavy?6:4;
   ellipse(c,x,y,r,r*.82,heavy?'#700a1dde':'#ae1822bc');
   for(let i=0;i<(heavy?3:1);i++){
    const dx=x+face*(i-1)*3,dy=y+2+phase*(i===1?15:10);
    stroke(c,dx,y,dx+face,dy,heavy?'#b30d23':'#ec3138',2.4);
    ellipse(c,dx+face,dy,1.8,2.7,'#f43c42');
   }
  }
 }
 c.restore();
}
function paintReinaBleeding(c,g,offset){
 const p=g.p,x=p.x-offset,y=FLOOR-p.y,f=g.visualFrame,water=g.ruins?.marsh?marshActorSurface(g,p):null;
 if(p.isBleeding){
  if(water){
   const yr=water.y+2,r=17+(f%46)*.55;
   const color=c.createRadialGradient(x,yr,0,x,yr,r);
   color.addColorStop(0,'#a443401e');color.addColorStop(1,'#a4434000');
   ellipse(c,x,yr,r,3.5+Math.sin(f*.08)*1.4,color);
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
 const p=g.p,b=p.marshBleed;
 if(!b)return;
 const a=g.underwaterTest,r=g.ruins,heavy=b.level==='heavy';
 const x=p.snakeVenom&&!a?174:22,y=a?.isMagnus?119:a?(a.wet?108:149):r?.marsh?94:r?166:150;
 c.save();
 if(lightheaded(p)){
  const wave=(1+Math.cos(2*Math.PI*((b.beat??g.frame)-g.frame)/REINA_BLEED.heartbeat))/2;
  const shade=c.createRadialGradient(W/2,H/2,H*.32,W/2,H/2,W*.57);
  shade.addColorStop(0,'#12020b00');shade.addColorStop(1,rgb('18,2,11',.54+.35*wave));
  c.fillStyle=shade;c.fillRect(0,0,W,H);
 }
 round(c,x,y,143,27,6,heavy?'#501521f5':'#3b2423ef');
 for(let i=0;i<(heavy?2:1);i++){
  const dx=x+(heavy?12+i*13:19);
  c.beginPath();c.moveTo(dx,y+5);c.quadraticCurveTo(dx+11,y+21,dx,y+21);
  c.quadraticCurveTo(dx-11,y+21,dx,y+5);c.fillStyle=heavy?'#ff6065':'#f3a294';c.fill();
 }
 text(c,heavy?'HEAVY':'LIGHT',x+38,y+18,12,'#ffe3dc','left',true);
 text(c,(Math.ceil(Math.max(0,b.until-g.frame)*10/HZ)/10).toFixed(1)+' s',x+134,y+18,12,'#ffdfcf','right',true);
 c.restore();
}
function bleedBarEdge(c,p,x,y,w){
 if(p.marshBleed?.level!=='heavy')return;
 c.save();c.strokeStyle='#ff464e';c.lineWidth=2;c.strokeRect(x-2,y-2,w+4,11);c.restore();
}
if(typeof module!=='undefined')module.exports={REINA_BLEED,lightheaded,onReinaBleed,startReinaBleed,stopReinaBleed,tickReinaBleed};
