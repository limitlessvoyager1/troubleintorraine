// Sunny Glade: a phase-registered right-facing Volt Beetle atlas.
const VOLT_BEETLE_ATLAS={ready:false,manifest:null,images:null};
let voltBeetleLoading;
function loadVoltBeetleArt(){
 if(typeof Image==='undefined')return Promise.resolve(VOLT_BEETLE_ATLAS);
 if(voltBeetleLoading)return voltBeetleLoading;
 const base='assets/volt-beetle/';
 voltBeetleLoading=(async()=>{
  try{
   const res=await fetch(base+'manifest.json');if(!res.ok)throw Error('manifest');
   const manifest=await res.json(),pairs=await Promise.all(Object.entries(manifest.moves).map(([name,m])=>new Promise((ok,no)=>{const image=new Image();image.onload=()=>ok([name,image]);image.onerror=()=>no(Error(m.file));image.src=base+m.file;})));
   Object.assign(VOLT_BEETLE_ATLAS,{ready:true,manifest,images:Object.fromEntries(pairs)});
  }catch(err){console.warn('Volt Beetle atlas unavailable; using original poses',err.message);voltBeetleLoading=null;}
  return VOLT_BEETLE_ATLAS;
 })();
 return voltBeetleLoading;
}
function voltBeetleDrawing(t,f){
 const ai=t.beetle,c=VOLT_BEETLE,m=ai.move,age=f-(m?.start??f);
 const cel=(name,index)=>({name,index}),span=(age,duration,n=12)=>clamp(Math.floor(age*n/Math.max(1,duration)),0,n-1);
 if(t.hp<=0)return cel('defeat',span(f-(ai.death??t.defeatAt??f),24));
 if(t.frozenUntil>f)return cel('frozen',span(f-(t.lastIceFreeze??f),24));
 if(t.manipulated||t.magneticCarry||t.tatsumakiCarry||t.tornadoCarry)return cel('lift',Math.floor(f/3)%12);
 if(ai.flipUntil>f){
  const left=ai.flipUntil-f,elapsed=c.flipped-left;
  if(elapsed<12)return cel('flip',span(elapsed,12));
  if(left<=12)return cel('rise',span(12-left,12));
  return cel('flipped',Math.floor((elapsed-12)/3)%12);
 }
 if(ai.state==='hit'||t.stagger>f||t.reel>f&&!m)return cel('hurt',span(f-(t.hurtAt??f),12,6));
 if(m?.id==='land')return cel('land',span(age,c.flight.land));
 if(m?.id==='flight')return age<c.flight.tell?cel('flight',span(age,c.flight.tell,6)):cel('flight',6+Math.floor((age-c.flight.tell)*12/c.flight.travel)%12);
 if(m?.id==='stream'||m?.id==='airStream'){
  const air=m.id==='airStream',tell=air?c.flight.hover-c.flight.airShots*c.stream.interval:c.stream.tell,name=air?'air-stream':'stream';
  if(age<tell)return cel(name,span(age,tell,6));
  const n=Math.floor((age-tell)/c.stream.interval),beat=(age-tell)%c.stream.interval;
  return cel(name,6+(n%2)*6+span(beat,c.stream.interval,6));
 }
 if(m?.id==='lash'){
  const {tell,interval,recovery}=c.lash;
  if(age<tell)return cel('lash',span(age,tell,6));
  if(age<=tell+interval)return cel('lash',6+age-tell);
  return cel('lash',15+span(age-tell-interval-1,recovery-1,9));
 }
 if(ai.overheat>f)return cel('overheat',Math.floor(f/4)%12);
 if(Math.abs(t.speed)>5)return cel('walk',Math.floor(t.distance/2.25)%12);
 return cel('idle',Math.floor(f/5)%12);
}
function voltAtlasAnchors(t,f,x=0,y=0,draw=voltBeetleDrawing(t,f)){
 const a=VOLT_BEETLE_ATLAS.manifest;if(!a)return null;
 const point=([px,py])=>[x+(px-a.centerX)*a.scale*t.face,y+(py-a.baseline)*a.scale];
 const move=a.moves[draw.name];
 return {antennas:move.antennae[draw.index].map(({root,tip})=>({root:point(root),tip:point(tip)})),shell:point(move.shell[draw.index])};
}
function paintVoltBeetleAtlas(c,g,t,x,y,shadow){
 if(!VOLT_BEETLE_ATLAS.ready)return false;
 const f=g.frame,ai=t.beetle,move=ai.move,age=f-(move?.start??f),draw=voltBeetleDrawing(t,f),a=VOLT_BEETLE_ATLAS.manifest,m=a.moves[draw.name],im=VOLT_BEETLE_ATLAS.images[draw.name],sc=a.scale,[w,h]=a.cell;
 if(shadow)ellipse(c,x,FLOOR+5,Math.max(14,47-t.y*.15),4,'#202e235e');
 const frozen=draw.name==='frozen',dead=draw.name==='defeat',flipped=['flip','flipped','rise'].includes(draw.name),overheated=draw.name==='overheat';
 c.save();c.translate(x,y);if(t.otatsuTurn!=null)c.rotate(t.otatsuTurn);c.scale(t.face,1);
 if(frozen)c.filter='grayscale(.45) sepia(.35) hue-rotate(153deg) saturate(1.7) brightness(.91)';
 else if(t.flash>f)c.filter='brightness(1.52) saturate(1.10)';
 else c.filter='brightness(1.18) saturate(1.20) contrast(1.04)';
 c.drawImage(im,draw.index%m.cols*w,Math.floor(draw.index/m.cols)*h,w,h,-a.centerX*sc,-a.baseline*sc,w*sc,h*sc);c.restore();
 const {antennas,shell}=voltAtlasAnchors(t,f,x,y,draw);
 if(ai.brokenUntil>f&&!dead){const [sx,sy]=shell;poly(c,[[sx-5,sy-8],[sx+1,sy-3],[sx-3,sy+1],[sx+7,sy+6]],'#81e2eb',1.7);}
 const windup=voltAntennaWindup(t,f),charge=draw.name==='stream'||draw.name==='air-stream'?windup:0,lashing=draw.name==='lash';
 const last=ai.lastShot,flashAge=f-(last?.at??-Infinity),discharge=flashAge>=0&&flashAge<4?1-flashAge/4:0;
 if(!dead&&!frozen&&!flipped&&(charge||lashing||discharge)){
  let strike=0,idx=-1;
  if(lashing){
   for(let j=0;j<2;j++){
    const hit=VOLT_BEETLE.lash.tell+j*VOLT_BEETLE.lash.interval,dt=age-hit,s=dt>=0?clamp(1-dt/5,0,1):0;
    if(!s)continue;strike=Math.max(strike,s);idx=j;
    const before=voltAtlasAnchors(t,f,x,y,{name:'lash',index:j?13:5}).antennas[j].tip,tip=antennas[j].tip,start=[before[0]+(tip[0]-before[0])*(1-s),before[1]+(tip[1]-before[1])*(1-s)];
    for(const [width,color] of [[10,rgb('255,142,40',s*.35)],[5,rgb('255,197,58',s*.82)],[1.7,rgb('255,248,184',s)]]){
     c.beginPath();c.moveTo(...start);c.quadraticCurveTo((start[0]+tip[0])*.5+t.face*11,(start[1]+tip[1])*.5-8,...tip);c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
   }
  }
  paintVoltAntennaCharge(c,antennas,g.visualFrame,charge,lashing?windup:0,discharge?last.antenna:idx,Math.max(discharge,strike));
 }else if(overheated||dead&&f-(ai.death??f)<35){
  for(const {tip:[tx,ty]} of antennas)for(let j=0;j<3;j++){const u=(g.visualFrame*.10+j*.33)%1;ellipse(c,tx-t.face*u*8,ty-u*23,2+u*4,2+u*3,rgb('108,124,145',.26*(1-u)));}
 }
 if(frozen&&art.voltBeetle?.idle?.image){const original=art.voltBeetle.idle.image;paintIcePrison(c,t,x,y,f,{...art.voltBeetle.idle,scale:154/original.width,px:original.width*.57,py:original.height*.98},t.face>0);}
 if(!dead)paintElementHits(c,t,f,x,y,(dx,dy)=>[x+dx*.7,y+dy*.57],g.ragingFlames);
 if(ai.spotted!==undefined&&f-ai.spotted<20){const opacity=1-(f-ai.spotted)/20,cy=y-87;hyokaGlow(c,x,cy,12,opacity);poly(c,[[x,cy-7],[x+3,cy],[x,cy+6],[x-3,cy]],null,1,rgb('213,251,255',opacity));}
 return true;
}
