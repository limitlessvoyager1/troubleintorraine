// Frames at 60 Hz. Positions and heights are in the game's floor-up coordinates.
const CALDERA_BRUTE={height:166,radius:76,hp:370,beamLength:790,poolLife:270,
 moves:{pools:{tell:41,active:25,recover:38,cooldown:210},beam:{tell:52,active:19,recover:46,cooldown:245},
  roll:{tell:29,active:230,recover:48,cooldown:340},bound:{tell:21,active:36,recover:24,cooldown:115},
  slap:{tell:35,active:9,recover:32,cooldown:95}}};
const CALDERA_ART=Object.fromEntries(['idle','coil','leap','roll','raise','slap'].map(pose=>[pose,{src:'assets/caldera-'+pose+'.webp'}]));

// Manifest-backed art, with the original six poses retained as a load fallback.
const CALDERA_ATLAS={ready:false,manifest:null,images:null};
let calderaAtlasLoad,calderaBlendCanvas;
function loadCalderaArt(){
 if(typeof Image==='undefined'||typeof fetch==='undefined')return Promise.resolve(CALDERA_ATLAS);
 if(calderaAtlasLoad)return calderaAtlasLoad;
 const base='assets/caldera-brute/';
 const load=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=()=>no(Error(file));img.src=base+file;});
 calderaAtlasLoad=(async()=>{try{
  const response=await fetch(base+'manifest.json');if(!response.ok)throw Error('manifest');
  const manifest=await response.json();
  const names=['idle','pools','beam','bound','roll','roll-spin','slap','hurt','stagger','frozen','thaw','knockdown','down','rise','defeat'];
  const images=await Promise.all(names.map(async k=>{
   const move=manifest.moves[k];if(!move)throw Error('missing '+k);
   const img=await load(move.file),[w,h]=move.cell??manifest.cell;
   if(img.width!==w*move.cols||img.height!==h*Math.ceil(move.frames/move.cols))throw Error('grid '+k);
   return [k,img];
  }));
  Object.assign(CALDERA_ATLAS,{ready:true,manifest,images:Object.fromEntries(images)});
 }catch(err){console.warn('Caldera Brute atlas unavailable; using legacy poses',err.message);calderaAtlasLoad=null;}
 return CALDERA_ATLAS;})();return calderaAtlasLoad;
}
const CALDERA_PHASES={pools:[[0,5],[6,17],[18,23]],beam:[[0,5],[6,11],[12,17]],
 bound:[[0,5],[6,17],[18,23]],roll:[[0,5],[6,17],[18,23]],slap:[[0,5],[6,11],[12,17]]};
function calderaSpan(name,range,age,duration){
 const len=range[1]-range[0]+1,q=clamp(age*len/Math.max(1,duration),0,len-1);
 const i=Math.floor(q),index=range[0]+i;
 return {name,index,next:Math.min(range[1],index+1),mix:clamp((q-i-.65)/.35,0,1)};
}
function calderaLoop(name,position,n=12){
 const q=((position%n)+n)%n,i=Math.floor(q);
 return {name,index:i,next:(i+1)%n,mix:clamp((q-i-.65)/.35,0,1)};
}
function calderaDrawing(g,e){
 const s=e.caldera,m=s.move,f=g.frame;
 const seq=(name,age,duration,n=12)=>calderaSpan(name,[0,(CALDERA_ATLAS.manifest?.moves[name]?.frames??n)-1],age,duration);
 const phase=(name,k,age,duration)=>{
  const a=CALDERA_ATLAS.manifest?.moves[name],span=a?[a.tell,a.active,a.recover][k]:CALDERA_PHASES[name][k];
  return calderaSpan(name,span,age,duration);
 };
 if(!e.hp)return seq('defeat',f-(e.defeatAt??f),36);
 if(e.frozenUntil>f)return seq('frozen',f-(e.lastIceFreeze??f),24);
 if(e.down>f){
  const age=f-(e.fallAt??e.downStart??e.hurtAt??f),remaining=e.down-f;
  if(age<18)return seq('knockdown',age,18);
  if(remaining<=16)return seq('rise',16-remaining,16);
  return calderaLoop('down',(age-18)/5);
 }
 if(e.thawUntil>f)return seq('thaw',Math.max(0,12-(e.thawUntil-f)),12);
 if(e.stagger>f)return seq('stagger',f-(e.hurtAt??f),Math.max(12,e.stagger-(e.hurtAt??f)));
 if(m){
  const def=CALDERA_BRUTE.moves[m.id],age=f-m.at-def.tell,active=m.finished??def.active;
  if(age<0)return phase(m.id,0,age+def.tell,def.tell);
  if(age>=active)return phase(m.id,2,age-active,def.recover);
  if(m.id==='roll'){
   if(age<24)return phase(m.id,1,age,24);
   return calderaLoop('roll-spin',(m.distance*e.face)/75/(Math.PI*2)*12);
  }
  if(m.id==='pools'){
   // Match each four-cel recoil to the original glob launch at 0, 9, 18.
   const volley=Math.min(2,Math.floor(age/9)),span=CALDERA_ATLAS.manifest?.moves.pools.active??CALDERA_PHASES.pools[1];
   const first=span[0]+volley*4;
   return calderaSpan('pools',[first,first+3],age-volley*9,volley===2?7:9);
  }
  return phase(m.id,1,age,active);
 }
 if(f-(e.hurtAt??-Infinity)<12)return seq('hurt',f-e.hurtAt,12,6);
 return calderaLoop('idle',f/5);
}
function paintCalderaAtlas(c,g,e,x,y){
 if(!CALDERA_ATLAS.ready)return false;
 const a=CALDERA_ATLAS.manifest,d=calderaDrawing(g,e),v=a.moves[d.name],img=CALDERA_ATLAS.images[d.name];
 if(!v||!img)return false;
 const [w,h]=v.cell??a.cell,cx=v.centerX??a.centerX,base=v.baseline??a.baseline,sc=a.scale;
 const ball=d.name==='roll-spin'||d.name==='roll'&&d.index>=v.active[0]&&d.index<=v.active[1];
 ellipse(c,x,FLOOR-e.floorY+3,ball?62:116,10,'#20120e85');
 c.save();c.translate(x,y);c.scale(e.face,1);
 if(!e.hp)c.globalAlpha=clamp((45-(g.frame-(e.defeatAt??g.frame)))/9,0,1);
 if(e.flash>g.frame)c.filter='brightness(1.5)';
 if(e.frozenUntil>g.frame)c.filter='brightness(1.35) saturate(.62)';
 const draw=i=>c.drawImage(img,i%v.cols*w,Math.floor(i/v.cols)*h,w,h,-cx*sc,-base*sc,w*sc,h*sc);
 // Blend premultiplied cels in an isolated buffer. Compositing two partial
 // alphas directly on the scenery would make overlapping rock translucent.
 if(d.mix>0&&d.next!==d.index&&typeof document!=='undefined'){
  const buf=calderaBlendCanvas??=document.createElement('canvas');
  if(buf.width!==w)buf.width=w;if(buf.height!==h)buf.height=h;
  const b=buf.getContext('2d');b.clearRect(0,0,w,h);b.save();
  b.globalCompositeOperation='source-over';b.globalAlpha=1-d.mix;
  b.drawImage(img,d.index%v.cols*w,Math.floor(d.index/v.cols)*h,w,h,0,0,w,h);
  b.globalCompositeOperation='lighter';b.globalAlpha=d.mix;
  b.drawImage(img,d.next%v.cols*w,Math.floor(d.next/v.cols)*h,w,h,0,0,w,h);
  b.restore();c.drawImage(buf,-cx*sc,-base*sc,w*sc,h*sc);
 }else draw(d.mix>=.5?d.next:d.index);
 c.restore();return true;
}

function makeCalderaBrute(g,x,y){
 if(typeof Image!=='undefined')void loadCalderaArt();
 return {...freshActor(x,CALDERA_BRUTE.hp,-1),kind:'dwarf',floorY:y,y,elementRules:true,weaknesses:['ice'],resistances:['fire'],
  hasAxe:false,metalArmor:false,caldera:{ready:{},next:g.frame+65,pools:[],shots:[],distance:0}};
}

function calderaFloor(g,x,fallback){
 return g.ruins?.volcano?g.ruins.ledgeTop(g.ruins.areaInfo.stone[0],ruinsLocal(x)):fallback;
}
function calderaSelect(g,e){
 const gap=Math.abs(g.p.x-e.x),s=e.caldera;
 const priorities=gap<154?['slap','bound','roll','pools','beam']:
  gap<330?['bound','roll','pools','slap','beam']:
  heightAboveFloor(g.p)>65?['pools','beam','roll']:['beam','pools','roll'];
 const ready=priorities.filter(id=>g.frame>=(s.ready[id]??0));
 return ready.find(id=>id!==s.last)??ready[0];
}
function startCalderaMove(g,e,id){
 const s=e.caldera,def=CALDERA_BRUTE.moves[id];
 if(!def||s.move||!e.hp)return;
 let dir=Math.sign(g.p.x-e.x)||e.face;
 if(id==='roll'&&(e.x<W+130||e.x>ARENA_END-130))dir=e.x<W*1.5?1:-1;
 e.face=dir;
 s.move={id,unblockable:id==='bound'||id==='pools',dir,at:g.frame,aim:g.p.x,hits:new Set(),facing:dir,distance:0};
 s.last=id;s.ready[id]=g.frame+def.cooldown;
 g.sound?.(id==='slap'?'ruinsGrind':id==='beam'?'ruinsBreath':'statueRumble');
 return s.move;
}
function calderaHit(g,e,move,damage,dir,fire=false,launch=0){
 if(fire&&g.currentGem()==='fire')return false;
 return g.applyDamage('hero',damage,fire?190:430,dir,move,launch,fire?'fire':'normal',0,e);
}
function calderaContact(g,e,m,token,range,height,name,damage,launch=0){
 const p=g.p,dx=(p.x-e.x)*e.face;
 if(m.hits.has(token)||dx<-range*.53||dx>range||p.y>e.y+height||p.y+118<e.y)return;
 if(calderaHit(g,e,name,damage,e.face,false,launch))m.hits.add(token);
}
function calderaTravel(g,e,m,speed){
 const left=W+95,right=ARENA_END-95,from=e.x;
 const next=clamp(from+m.dir*speed/60,left,right);
 e.x=next;e.floorY=calderaFloor(g,next,e.floorY);m.distance+=next-from;
 return next===left||next===right;
}
function calderaNozzle(e,m){
 const side=m?.facing??e.face;
 return {x:e.x-side*8,y:e.y+63};
}
function calderaAimPool(g,e,m,i){
 const loc=calderaNozzle(e,m);
 const target=clamp(m.aim+(i-1)*90,W+55,ARENA_END-55);
 e.caldera.shots.push({x:loc.x,y:loc.y,target,top:calderaFloor(g,target,e.floorY),at:g.frame,duration:31+i*4});
 g.sound?.('ruinsFlame');
}
function calderaGlob(q,f){
 const u=clamp((f-q.at)/q.duration,0,1);
 return {x:q.x+(q.target-q.x)*u,y:q.y+(q.top-q.y)*u+115*Math.sin(u*Math.PI)};
}
function updateCalderaLava(g,e){
 const s=e.caldera,p=g.p,f=g.frame;
 s.shots=s.shots.filter(q=>{
  if(f-q.at<q.duration)return true;
  if(s.pools.length>=6)s.pools.shift();
  s.pools.push({x:q.target,y:q.top,at:f,hit:-Infinity});
  g.sound?.('ruinsFlame');return false;
 });
 s.pools=s.pools.filter(q=>f-q.at<CALDERA_BRUTE.poolLife);
 for(const q of s.pools){
  const surface=calderaFloor(g,p.x,q.y);
  if(f-q.hit<48||Math.abs(p.x-q.x)>49||p.y>surface+13||p.y<surface-12)continue;
  if(calderaHit(g,e,'Caldera Brute · Lava pool',5,Math.sign(p.x-q.x)||1,true))q.hit=f;
 }
}
function updateCalderaBrute(g,e){
 const s=e.caldera,f=g.frame,p=g.p;
 updateCalderaLava(g,e);
 if(!e.hp){s.move=null;return;}
 if(e.frozenUntil>f||e.down>f||e.stagger>f){
  s.move=null;s.next=f+31;e.y=e.floorY;return;
 }
 if(!s.move){
  e.face=Math.sign(p.x-e.x)||e.face;
  if(g.options.ai!=='idle'&&f>=s.next&&p.hp&&Math.abs(p.x-e.x)<660){
   const id=calderaSelect(g,e);
   if(id)startCalderaMove(g,e,id);
  }
  return;
 }
 const m=s.move,def=CALDERA_BRUTE.moves[m.id],age=f-m.at-def.tell;
 if(age<0)return;
 const active=m.finished??def.active;
 if(age>=active){
  e.y=e.floorY;
  if(age>=active+def.recover){s.move=null;s.next=f+16;}
  return;
 }
 switch(m.id){
 case 'pools':
  if(age%9===0&&age<27)calderaAimPool(g,e,m,age/9);
  break;
 case 'beam':{
  const from=calderaNozzle(e,m),reach=(p.x-from.x)*m.dir;
  if(!m.hits.has(0)&&reach>=0&&reach<CALDERA_BRUTE.beamLength&&p.y<from.y+15&&p.y+112>from.y-15&&
   calderaHit(g,e,'Caldera Brute · Lava beam',19,m.dir,true))m.hits.add(0);
  if(age===0)g.sound?.('ruinsFlame');
  break;
 }
 case 'bound':{
  calderaTravel(g,e,m,age<13?370:490);
  e.y=e.floorY+Math.sin(age/def.active*Math.PI)*54;
  calderaContact(g,e,m,0,136,65,'Caldera Brute · Arm bound',14,130);
  if(age===def.active-1)g.sound?.('statueStep');
  break;
 }
 case 'roll':{
  const airborne=age<24;
  const edge=calderaTravel(g,e,m,airborne?315:678);
  e.y=e.floorY+(airborne?Math.sin(age/24*Math.PI)*83:0);
  if(age===24){g.sound?.('statueFall');g.fx('dust',e.x,e.y,{life:28});}
  calderaContact(g,e,m,m.reversed?1:0,93,98,'Caldera Brute · Basalt roll',19,170);
  if(edge){
   if(m.reversed){m.finished=age+1;break;}
   m.reversed=true;m.dir*=-1;e.face=m.dir;
   g.sound?.('statueClang');g.fx('dust',e.x,e.floorY,{life:24});
  }
  break;
 }
 case 'slap':
  if(age===0){
   g.sound?.('statueFall');
   g.fx('dust',e.x+m.dir*89,e.floorY,{life:31,dir:m.dir});
  }
  calderaContact(g,e,m,0,159,81,'Caldera Brute · Two-handed slap',17,95);
  break;
 }
}

function calderaPose(g,e){
 const m=e.caldera.move;
 if(!m)return 'idle';
 const def=CALDERA_BRUTE.moves[m.id],age=g.frame-m.at-def.tell;
 if(age>=(m.finished??def.active))return 'coil';
 if(m.id==='slap')return age<0?'raise':'slap';
 if(m.id==='bound')return age<0?'coil':age<13?'slap':'leap';
 if(m.id==='roll')return age<0?'coil':age<10?'leap':'roll';
 return age<0?'coil':'idle';
}
function paintCalderaBrute(c,g,offset,e){
 const s=e.caldera,m=s.move,f=g.frame,x=e.x-offset,y=FLOOR-e.y;
 const age=m?f-m.at-CALDERA_BRUTE.moves[m.id].tell:0;
 const nozzle=calderaNozzle(e,m),nx=nozzle.x-offset,ny=FLOOR-nozzle.y+(age<0?15:0);
 if((e.hp||f-(e.defeatAt??f)<45)&&!paintCalderaAtlas(c,g,e,x,y)){
  const pose=calderaPose(g,e),img=art.caldera?.[pose]?.image;
  if(img){
   const dimensions={idle:[285,166],coil:[285,154],leap:[325,137],roll:[156,152],raise:[235,212],slap:[334,157]};
   const [w,h]=dimensions[pose];
   ellipse(c,x,FLOOR-e.floorY+3,pose==='roll'?62:116,10,'#20120e85');
   c.save();c.translate(x,y);
   if(!e.hp){c.globalAlpha=clamp(1-(f-e.defeatAt)/45,0,1);c.scale(1,.75);}
   if(e.flash>f)c.filter='brightness(1.5)';
   if(e.frozenUntil>f)c.filter='brightness(1.35) saturate(.62)';
   if(pose==='roll'){c.translate(0,-h/2);c.rotate((m.distance??0)/75);c.drawImage(img,-w/2,-h/2,w,h);}
   else{c.scale(e.face>0?-1:1,1);c.drawImage(img,-w*.49,-h,w,h);}
   c.restore();
  }
 }
 for(const q of s.pools)paintCalderaPool(c,g,offset,q);
 for(const q of s.shots){
  const {x:px,y:py}=calderaGlob(q,f);
  ellipse(c,px-offset,FLOOR-py,23,20,'#ff853668');
  ellipse(c,px-offset,FLOOR-py,11,8,'#ff6428');
  ellipse(c,px-offset-2,FLOOR-py-2,6,4,'#ffe5a2');
 }
 if(!m||!['beam','pools'].includes(m.id))return;
 if(age<0){
  const pulse=(1+Math.sin(f*.43))*.5,scale=9+12*pulse;
  ellipse(c,nx,ny,scale,scale*.76,'#ff91267a');
  if(m.id==='beam'){
   c.save();c.setLineDash([9,10]);
   stroke(c,nx,ny,nx+m.dir*CALDERA_BRUTE.beamLength,ny,'#ffba647d',2);
   c.restore();
  }else{
   for(let i=-1;i<=1;i++){
    const target=clamp(m.aim+i*90,W+55,ARENA_END-55);
    ellipse(c,target-offset,FLOOR-calderaFloor(g,target,e.floorY)+2,36,5,'rgba(255,143,52,'+(.22+pulse*.22)+')');
   }
  }
 }else if(m.id==='beam'&&age<CALDERA_BRUTE.moves.beam.active){
  const tip=nx+m.dir*CALDERA_BRUTE.beamLength;
  c.save();c.globalCompositeOperation='screen';
  for(const [w,color] of [[46,'#ee471b40'],[27,'#ff6823af'],[13,'#ffa747'],[5,'#fff0ae']])
   stroke(c,nx,ny,tip,ny,color,w+Math.sin(f*1.4)*2);
  for(let i=0;i<18;i++){
   const drift=(i*47+age*13)%CALDERA_BRUTE.beamLength;
   ellipse(c,nx+drift*m.dir,ny+Math.sin(i*3+f*.25)*(6+i%4*5),2+i%3,1.2,'#ffb354');
  }
  c.restore();
 }
}
function paintCalderaPool(c,g,offset,q){
 const age=g.frame-q.at,x=q.x-offset,y=FLOOR-q.y;
 c.save();c.globalAlpha=clamp((CALDERA_BRUTE.poolLife-age)/42,0,1);
 ellipse(c,x,y+3,54,12,'#451e16');
 ellipse(c,x,y+2,49,8,'#d34919');
 ellipse(c,x,y+1,39+3*Math.sin(age*.21),5,'#ff9c32');
 for(let i=0;i<8;i++){
  const cycle=(age+i*9)%42,u=cycle/42;
  ellipse(c,x+(i-3.5)*11,y-u*28,1.3+i%2,2,'rgba(255,196,94,'+(1-u)+')');
 }
 c.restore();
}
