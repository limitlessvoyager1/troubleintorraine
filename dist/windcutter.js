/* Wingcutter: a readable ranged falcon, with wind charges and punish windows. */
const WINDCUTTER={hp:52,height:142,radius:66,scale:.78,rest:120,grounded:180,range:[350,500],cost:{blast:30,whirlwinds:25,crescent:20,slice:0},tell:{blast:20,whirlwinds:16,crescent:18,slice:14}};
const WINDCUTTER_POSES=['hover','cruise','backwards','turn','perch','blast-tell','blast-thrust','blast-recover','whirl-tell','whirl-release','crescent-tell-left','crescent-left','crescent-tell-right','crescent-right','slice-tell','slice-burst','slice-recover','land','pant','takeoff','crash','grounded','hop-slice','ground-takeoff','hurt','frozen','burned','defeat'];
const WINDCUTTER_FX=['blast','whirlwind','crescent','crescent-charged','split','frozen-shatter','wingtip','debris','ride'];
const WINDCUTTER_ART=Object.fromEntries([...WINDCUTTER_POSES,...WINDCUTTER_FX.map(v=>'fx-'+v)].map(key=>[key,{src:'assets/windcutter/'+key+'.png'}]));
let windcutterManifest=null;
async function loadWindcutterManifest(){try{const r=await fetch('assets/windcutter/manifest.json');if(!r.ok)throw Error(r.status);windcutterManifest=await r.json();}catch(e){console.warn('Wingcutter manifest',e);}}
const windcutterRoster=g=>g.enemies?.().filter(e=>e.windcutter&&e.hp>0)??[];
function makeWindcutter(g,x){
 return {...freshActor(x,WINDCUTTER.hp,-1),kind:'dwarf',y:104,hasAxe:false,elementRules:true,weaknesses:['earth'],resistances:['storm','wind','lightning'],
  windcutter:{wind:100,phase:'hover',at:g.frame,ready:g.frame+40,move:null,last:[],projectiles:[],effects:[],events:[],groundUntil:0,charge:false,lastOffense:-999}};
}
function windcutterEvent(g,t,name,detail={}){const ev=t.windcutter.events;ev.push({frame:g.frame,name,...detail});if(ev.length>180)ev.shift();}
const windcutterElementMultiplier=(t,e)=>e==='earth'?2:['storm','lightning','wind'].includes(e)?.5:1;
const windcutterGrounded=(g,t)=>t.windcutter.groundUntil>g.frame;
const windcutterFloor=(g,t)=>g.kestrelFloor?.(t.x,t.y)??g.ruins?.kestrelPlatformFloor?.(t.x,t.y)??0;
const windcutterAttack=a=>a?.move&&['blast','whirlwinds','crescent','slice'].includes(a.move.id);
function windcutterKestrelBlocked(g,t){
 return windcutterRoster(g).some(e=>e!==t&&(windcutterAttack(e.windcutter)||g.frame-e.windcutter.lastOffense<30||g.options.ai!=='idle'&&e.windcutter.ready<=g.frame-90&&e.windcutter.wind>=20&&!windcutterGrounded(g,e)&&e.windcutter.phase!=='rest'));
}
function windcutterBirdBusy(g,t){
 return (g.enemies?.()??[]).some(e=>e!==t&&e.hp>0&&e.kestrel&&(e.kestrel.move||g.frame-(e.kestrel.signatureEnd??-999)<30||g.frame-(e.kestrel.lastOffense??-999)<30));
}
function windcutterGapSafe(g,t){
 const p=g.p,dir=Math.sign(p.x-t.x)||t.face,local=p.x-W;
 const stones=g.windcutterSurfaces?.()??g.ruins?.areaInfo?.stone;
 if(!stones?.length)return dir>0?p.x<2*W-80:p.x>W+80;
 // A warning cannot push an unaware player off an adjacent exposed platform edge.
 // If she is looking toward the gap she can see the risk; the safety hold applies when she faces away.
 const top=(s,x)=>g.ruins?.ledgeTop?.(s,x)??s.top;
 const floors=stones.filter(s=>local>=s.left-1&&local<=s.right+1&&Math.abs(top(s,clamp(local,s.left,s.right))-p.y)<10);
 if(!floors.length||p.face===dir)return true;
 return floors.some(s=>{
  const edge=dir>0?s.right:s.left;
  if(Math.abs(edge-local)>80)return true;
  return stones.some(q=>q!==s&&(dir>0?q.left<=edge+12&&q.right>edge+12:q.right>=edge-12&&q.left<edge-12)&&Math.abs(top(q,clamp(edge,q.left,q.right))-top(s,edge))<15);
 });
}
function windcutterHeavy(raw,force,launch,element,move,source){
 if(element==='earth')return true;
 if(source?.charged===false||source?.powered===false)return force>=300||launch>=95;
 return !!(source?.charged||source?.powered||source?.earthKnock||source?.magJumpKnock||source?.kugutsuFinish||source?.jiraiKnock||source?.hanpatsuKnock||
 ['charge','power','dragon','launcher'].includes(source?.id)||force>=300||launch>=95||/charged|power slash|launcher|uppercut|powered/i.test(move??''));
}
function windcutterHurt(g,t,element,amount,raw,force,launch,move,source){
 if(!amount||!t.windcutter)return;const a=t.windcutter,f=g.frame;
 if(element==='lightning'||element==='storm'&&(source?.raiko||source?.raijin||source?.tenrai||source?.stormArrow&&source?.charged||source?.style==='stormArrow'&&source?.charged||source?.id==='charge')){a.charge=true;windcutterEvent(g,t,'charged');}
 if(windcutterHeavy(raw,force,launch,element,move,source)){
  a.groundUntil=f+WINDCUTTER.grounded;a.move=null;a.phase='crash';a.at=f;a.ready=f+36;a.lastOffense=f;t.vy=0;t.recoil=0;
  // Cancel the charging blast, not a projectile already legitimately launched.
  windcutterEvent(g,t,'grounded',{element,end:a.groundUntil});g.sound?.('earthChip');
 }else{
  a.hurtUntil=f+12;a.reaction=element==='ice'?'frozen':element==='fire'?'burned':'hurt';
  if(a.move&&a.phase==='tell'){a.move=null;a.phase='hover';a.ready=f+32;a.lastOffense=f;a.at=f;}
 }
}
function windcutterStart(g,t,id){
 const a=t.windcutter,p=g.p,f=g.frame,grounded=windcutterGrounded(g,t);
 if(!t.hp||a.move||a.phase==='rest'||a.phase==='crash'||a.phase==='takeoff')return null;
 if(grounded&&id!=='slice'||!grounded&&a.wind<20||a.wind<WINDCUTTER.cost[id]||windcutterBirdBusy(g,t)||id==='blast'&&!windcutterGapSafe(g,t))return null;
 const double=id==='crescent'&&a.wind>=100;const cost=WINDCUTTER.cost[id]+(double?20:0);
 const m=a.move={id,at:f,tell:WINDCUTTER.tell[id],dir:Math.sign(p.x-t.x)||t.face,grounded,double,shots:0,spent:false};
 a.wind=Math.max(0,a.wind-cost);a.phase='tell';a.at=f;a.lastOffense=f;t.face=m.dir;
 if(id==='slice'){m.targetY=grounded?windcutterFloor(g,t)+10:p.y+35;m.startX=t.x;m.distance=grounded?200:400;}
 windcutterEvent(g,t,'start',{id,wind:a.wind,grounded,double});g.sound?.('jacketWindup');return m;
}
function windcutterFinish(g,t,m){
 const a=t.windcutter;a.move=null;a.phase=windcutterGrounded(g,t)?'grounded':'hover';a.at=g.frame;a.ready=g.frame+30+Math.floor(Math.random()*21);a.lastOffense=g.frame;
 a.last.push(m.id);if(a.last.length>2)a.last.shift();windcutterEvent(g,t,'end',{id:m.id});
}
function windcutterPlan(g,t){
 const a=t.windcutter,p=g.p,dx=Math.abs(t.x-p.x),corner=(t.x<W+85&&p.x>t.x||t.x>2*W-85&&p.x<t.x);
 if(windcutterBirdBusy(g,t))return null;
 if(windcutterGrounded(g,t))return 'slice';
 if(a.wind<20)return 'rest';
 if((corner||dx>500||p.slow>g.frame||a.last.at(-1)==='blast'&&dx>430)&&a.last.at(-1)!=='slice')return 'slice';
 if(dx<350&&a.wind>=30&&windcutterGapSafe(g,t))return 'blast';
 const opts=[['crescent',3],['whirlwinds',2]].filter(([id])=>a.wind>=WINDCUTTER.cost[id]&&!(a.last.length===2&&a.last.every(x=>x===id)));
 if(a.last.at(-1)==='blast'&&opts.some(([id])=>id==='crescent'))return 'crescent';
 let r=Math.random()*opts.reduce((n,[,w])=>n+w,0);for(const [id,w] of opts)if((r-=w)<0)return id;
 return 'slice';
}
function windcutterRest(g,t){const a=t.windcutter;a.phase='rest';a.at=g.frame;a.restStart=a.wind;a.move=null;windcutterEvent(g,t,'rest',{wind:a.wind});}
function windcutterSpawn(g,t,m,id){
 const a=t.windcutter,p=g.p,dir=m.dir,x=t.x+dir*54,ground=windcutterFloor(g,p);
 const q={id,x,y:t.y+62,dir,life:150,age:0,owner:t,hit:0,next:0,seen:new Set()};
 if(id==='blast'){q.y=ground+60;q.life=112;q.vx=dir*12;q.vy=0;}
 if(id==='whirlwind'){q.y=ground+25;q.life=180;q.vx=dir*4.8;q.vy=0;}
 if(id==='crescent'){
  q.charged=a.charge;a.charge=false;q.life=150;q.damage=q.charged?18:12;q.radius=q.charged?70:35;
  const angle=Math.atan2(p.y+78-q.y,p.x-q.x);q.vx=Math.cos(angle)*8;q.vy=Math.sin(angle)*8;
 }
 a.projectiles.push(q);windcutterEvent(g,t,'projectile',{id,charged:!!q.charged});g.sound?.('ringoSwing');return q;
}
function windcutterStrike(g,t,damage,dir,name,force=0){
 if(!g.p.hp||g.p.down>g.frame)return false;const before=g.p.hp;
 const result=g.applyDamage('hero',damage,force,dir,name,0,'normal',0,t);
 return g.p.hp<before||result!==false&&g.options?.heroHP&&g.p.stagger>g.frame;
}
function windcutterMotion(g,t,dir,amount,kind){
 const p=g.p;p.windMotion={owner:t,dir,amount,kind,start:g.frame,end:g.frame+20,done:0};
 p.recoil=0;if(kind==='ride'){p.move=null;p.stagger=0;p.speed=0;}
 windcutterEvent(g,t,kind,{amount,dir});
}
function windcutterTickMotion(g){
 const p=g.p,m=p.windMotion;if(!m)return;
 if(g.frame>m.end||!p.hp){p.windMotion=null;return;}
 const u=clamp((g.frame-m.start)/20,0,1),delta=m.amount*(1-(1-u)**1.5)-m.done;
 m.done+=delta;p.x=clamp(p.x+delta*m.dir,W+35,2*W-35);p.recoil=0;
 if(m.kind==='ride'){p.stagger=0;p.move=null;}
 if(g.frame===m.end)p.windMotion=null;
}
function windcutterActiveSword(g){
 const p=g.p;if(g.windcutterSword?.())return true;
 if(!p.move||typeof phase!=='function')return false;
 return phase(p.move,g.frame).state==='Active'&&!p.move.def?.shot&&!['shot','dodge','guard','powerShot'].includes(p.move.id);
}
const windcutterDodgeAge=g=>g.windcutterDodgeAge?.()??(g.p.move?.id==='dodge'?g.frame-(g.p.move.start??g.frame):Infinity);
function windcutterFx(g,t,id,x,y,dir=1,life=24){t.windcutter.effects.push({id,x,y,dir,at:g.frame,life});}
function windcutterFreeze(g,t,q){
 if(q.id!=='crescent')return false;q.id='frozen';q.vx=0;q.vy=-4;q.life=55;windcutterEvent(g,t,'frozen-crescent');return true;
}
function windcutterSplit(g,t,q){
 windcutterFx(g,t,'split',q.x,q.y,q.dir);q.life=0;windcutterEvent(g,t,'split-crescent');return true;
}
function windcutterProjectile(g,q){
 if(q.life<=0||q.hostile||q.owner?.windcutter)return false;
 const powered=!!(q.charged||q.powered),arrow=typeof q.charged==='boolean'||/arrow|fletch|launcher/i.test(q.name??'')||['iceArrow','stormArrow','jishin','michibiki'].includes(q.style);
 const dx=q.dir*(q.speed??0)/60||((q.vx??0)/60),dy=(q.vy??0)/60;
 for(const t of windcutterRoster(g))for(const v of t.windcutter.projectiles){
  if(v.life<=0||v.id==='frozen'||v.id==='deflect'||v.id==='reflected')continue;
  const radius=v.id==='blast'?32:v.id==='whirlwind'?38:v.radius??42;
  if(segmentBoxEntry(q.x,q.y,dx||.001,dy,v.x-radius,v.x+radius,v.y-(v.id==='blast'?70:radius),v.y+(v.id==='blast'?70:radius))===null)continue;
  if(v.id==='crescent'&&q.form==='ice'){windcutterFreeze(g,t,v);if(!powered)q.life=0;return !powered;}
  if(v.id==='whirlwind'&&powered)continue;
  if(v.id!=='blast')continue;
  if(powered&&arrow)continue;
  if(q.form==='fire'||arrow){
   const reflected=q.form==='fire',spec={id:reflected?'reflected':'deflect',x:q.x,y:q.y,dir:v.dir,vx:v.dir*Math.max(10,Math.abs(dx)),vy:0,life:50,age:0,damage:q.damage??8,owner:t};
   t.windcutter.projectiles.push(spec);q.life=0;windcutterEvent(g,t,reflected?'reflected-fire':'deflected-arrow');return true;
  }
 }
 return false;
}
function windcutterDebris(g,t,q){
 if(q.age%8===0)windcutterFx(g,t,'debris',q.x,q.y-15,q.dir,18);
 for(const prop of g.looseObjects??[])if(!prop.manipulated&&Math.abs(prop.x-q.x)<55&&Math.abs((prop.y??0)-q.y)<95){
  prop.x=clamp(prop.x+q.dir*3,W+25,2*W-25);
 }
 for(const e of g.enemies?.()??[])if(e!==t&&e.hp>0&&!e.kestrel&&!e.windcutter&&e.max<=100&&Math.abs(e.x-q.x)<45&&Math.abs(e.y-q.y)<95)e.x=clamp(e.x+q.dir*3,W+35,2*W-35);
 for(const v of g.projectiles??[])if(v.hostile&&v.owner!==t&&Math.abs(v.x-q.x)<50&&Math.abs(v.y-q.y)<75){v.dir=q.dir;if(v.vx!==undefined)v.vx=Math.abs(v.vx)*q.dir;}
}
function windcutterTickProjectiles(g,t){
 const a=t.windcutter,p=g.p,f=g.frame,sword=windcutterActiveSword(g),ice=(g.currentGem?.()??g.kestrelForm)==='ice',dodge=windcutterDodgeAge(g);
 a.effects=a.effects.filter(e=>f-e.at<e.life);
 a.projectiles=a.projectiles.filter(q=>{
  if(q.life--<=0)return false;q.age++;const ox=q.x,oy=q.y;
  if(q.id==='crescent'){
   const ang=Math.atan2(q.vy,q.vx),want=Math.atan2(p.y+78-q.y,p.x-q.x),d=Math.atan2(Math.sin(want-ang),Math.cos(want-ang));
   const next=ang+clamp(d,-Math.PI/60,Math.PI/60);q.vx=Math.cos(next)*8;q.vy=Math.sin(next)*8;q.dir=Math.sign(q.vx)||q.dir;
  }
  if(q.id==='frozen'){q.vy-=.55;q.y+=q.vy;if(q.y<=windcutterFloor(g,{x:q.x,y:q.y})){windcutterFx(g,t,'frozen-shatter',q.x,q.y,1);return false;}return true;}
  q.x+=q.vx;q.y+=q.vy??0;
  if(q.id==='blast'||q.id==='whirlwind'){const floor=windcutterFloor(g,{x:q.x,y:q.y});q.y=floor+(q.id==='blast'?60:25+Math.sin(q.age*.13)*8);windcutterDebris(g,t,q);}
  if(q.x<W-140||q.x>2*W+140||q.y>720||q.y<-350)return false;
  if(q.id==='deflect')return true;
  if(g.earthBarrier?.(ox,q.x,q.y))return false;
  const r=q.id==='blast'?35:q.id==='whirlwind'?25:q.radius??24;
  const inSword=sword&&Math.abs(q.x-p.x)<=r+65&&Math.abs(q.y-(p.y+80))<r+68&&(q.x-p.x)*p.face>=-20;
  if(inSword&&q.id==='whirlwind'){windcutterFx(g,t,'split',q.x,q.y,q.dir);windcutterEvent(g,t,'cut-whirlwind');return false;}
  if(inSword&&q.id==='crescent'){if(ice){windcutterFreeze(g,t,q);return true;}if(Math.abs(q.x-p.x)<=r+65){windcutterSplit(g,t,q);return false;}}
  const hit=segmentBoxEntry(ox,oy,q.x-ox,q.y-oy,p.x-r-28,p.x+r+28,p.y-(q.id==='blast'?60:r),p.y+125+(q.id==='blast'?60:r))!==null;
  if(!hit)return true;
  if(q.id==='blast'&&!q.hit){
   q.hit=1;if(dodge>=0&&dodge<=6){windcutterMotion(g,t,p.face||-q.dir,250,'ride');windcutterFx(g,t,'ride',p.x,p.y+65,p.face||-q.dir,22);return true;}
   if(dodge<25)return true;
   if(windcutterStrike(g,t,8,q.dir,'Wingcutter · Wind Blast',0)){const amount=(g.cliffDefense?.p??p).guardState?.blockAt===g.frame?260*REINA_GUARD.push:p.y>(p.floorY??0)+8?325:260;windcutterMotion(g,t,q.dir,amount,'push');a.blastHit=f;}
   return true;
  }
  if(q.id==='whirlwind'){
   if(p.y+10>q.y+27||dodge<25||f<q.next)return true;
   q.next=f+14;q.hit++;windcutterStrike(g,t,2,q.dir,'Wingcutter · Whirlwind',45);p.slow=Math.max(p.slow??0,f+30);return q.hit<3;
  }
  if(q.id==='crescent'||q.id==='reflected'){
   if(dodge<25)return false;
   windcutterStrike(g,t,q.damage??12,q.dir,q.id==='reflected'?'Wingcutter · Reflected Fire':'Wingcutter · Tracking Crescent',90);return false;
  }
  return true;
 });
}
function windcutterTickMove(g,t,m){
 const a=t.windcutter,p=g.p,f=g.frame,age=f-m.at,active=age-m.tell;
 if(active<0){
  if(m.id==='blast'&&!windcutterGapSafe(g,t)){windcutterFinish(g,t,m);return;}
  if(m.id==='slice'){t.y+=clamp(m.targetY-t.y,-9,9);}
  if(m.id==='blast'&&Math.abs(t.x-p.x)<350)t.x=clamp(t.x-m.dir*4,W+70,2*W-70);
  return;
 }
 if(a.phase==='tell'){a.phase='active';a.at=f;windcutterEvent(g,t,'active',{id:m.id});}
 if(m.id==='blast'){
  if(!m.shots){windcutterSpawn(g,t,m,'blast');m.shots++;}
  if(active>=8)a.phase='recover';if(active>=28)windcutterFinish(g,t,m);
 }else if(m.id==='whirlwinds'){
  const count=m.count??=3+(Math.random()<.5?1:0);
  if(active%20===0&&m.shots<count){windcutterSpawn(g,t,m,'whirlwind');m.shots++;}
  if(m.shots===count&&active>=20*(count-1)+20)windcutterFinish(g,t,m);
 }else if(m.id==='crescent'){
  if(active===0||m.double&&active===24){windcutterSpawn(g,t,m,'crescent');m.shots++;}
  if(active>= (m.double?44:20))windcutterFinish(g,t,m);
 }else if(m.id==='slice'){
  const len=Math.ceil(m.distance/22);
  if(active<len){
   const old=t.x,step=Math.min(22,m.distance-active*22);t.x=clamp(t.x+m.dir*step,W+35,2*W-35);
   if(m.grounded)t.y=windcutterFloor(g,t)+Math.sin(active/len*Math.PI)*50;
   if(!m.spent&&segmentBoxEntry(old,t.y+52,t.x-old,.001,p.x-112,p.x+112,p.y+8,p.y+137)!==null){
    m.spent=true;
    if(windcutterDodgeAge(g)>=25&&windcutterStrike(g,t,10,m.dir,'Wingcutter · Wing Slice',180)){
     if(p.guardState?.blockAt===f)windcutterEvent(g,t,'guarded-slice');
     else{p.windSliceSpin=f+24;windcutterEvent(g,t,'slice-hit');}
    }
   }
  }else{
   a.phase='recover';if(!m.grounded)t.y+=Math.min(3,Math.max(0,p.y+138-t.y));else t.y+=clamp(windcutterFloor(g,t)-t.y,-6,6);
   if(active>=len+30)windcutterFinish(g,t,m);
  }
 }
}
function updateWindcutter(g,t){
 if(g.room!==1)return;const a=t.windcutter,p=g.p,f=g.frame;
 windcutterTickProjectiles(g,t);
 if(!t.hp){a.move=null;a.phase='defeat';t.vy=(t.vy??0)-.7;t.y=Math.max(windcutterFloor(g,t),t.y+t.vy);return;}
 if(a.phase==='rest'){
  const age=f-a.at;a.wind=clamp(a.restStart+(100-a.restStart)*age/WINDCUTTER.rest,0,100);
  t.y+=clamp(windcutterFloor(g,t)+15-t.y,-6,4);
  if(age>=120){a.wind=100;a.phase='hover';a.at=f;a.ready=f+24;}
  return;
 }
 if(f%6===0)a.wind=Math.min(100,a.wind+1);
 if(a.phase==='crash'){
  t.vy=(t.vy??0)-1.2;t.y=Math.max(windcutterFloor(g,t),t.y+t.vy);if(t.y<=windcutterFloor(g,t)+.01){a.phase='grounded';a.at=f;a.groundUntil=Math.max(a.groundUntil,f+WINDCUTTER.grounded);t.vy=0;}return;
 }
 if(a.groundUntil&&f>=a.groundUntil&&!a.move){a.groundUntil=0;a.phase='takeoff';a.at=f;a.ready=f+24;
  if(Math.abs(p.x-t.x)<120)windcutterMotion(g,t,Math.sign(p.x-t.x)||t.face,45,'takeoff-push');return;}
 if(a.phase==='takeoff'){t.y+=4;if(f-a.at>=24){a.phase='hover';a.at=f;}return;}
 if(a.move){windcutterTickMove(g,t,a.move);return;}
 if(!p.hp||g.options.ai==='idle')return;
 if(windcutterGrounded(g,t)){a.phase='grounded';t.y=windcutterFloor(g,t);if(f>=a.ready&&Math.abs(p.x-t.x)<250)windcutterStart(g,t,'slice');return;}
 if(a.wind<20){windcutterRest(g,t);return;}
 if(f>=a.ready){const id=windcutterPlan(g,t);if(id==='rest'){windcutterRest(g,t);return;}if(id&&windcutterStart(g,t,id))return;}
 const dx=t.x-p.x,side=Math.sign(dx)||-p.face,targetX=clamp(p.x+side*420,W+70,2*W-70);
 const y=Math.max(windcutterFloor(g,t)+60,p.y+90+Math.sin(f*.07)*22);
 a.phase=Math.abs(dx)<350?'backwards':'cruise';kestrelMoveToward(t,targetX,y,Math.abs(dx)<350?7:4);t.face=Math.sign(p.x-t.x)||t.face;
}
function windcutterDrawFx(c,id,f,x,y,dir=1,scale=1,opacity=1){
 const meta=windcutterManifest?.projectiles[id],img=art.windcutter?.['fx-'+id]?.image;if(!meta||!img)return false;
 const [w,h]=meta.cell,[px,py]=meta.pivot,cel=Math.floor(f)%meta.frames;
 c.save();c.translate(x,y);c.scale(dir*scale,scale);c.globalAlpha=opacity;c.drawImage(img,(cel%meta.cols)*w,Math.floor(cel/meta.cols)*h,w,h,-px,-py,w,h);c.restore();return true;
}
function paintWindcutter(c,g,t,offset,scale=1){
 const a=t.windcutter,f=g.frame,m=a.move,age=f-(a.at??0),x=t.x-offset,y=FLOOR-t.y,s=WINDCUTTER.scale*scale;
 for(const q of a.projectiles){
  const qx=q.x-offset,qy=FLOOR-q.y;
  if(q.id==='deflect'||q.id==='reflected'){stroke(c,qx-q.dir*25,qy,qx,qy,q.id==='reflected'?'#ff8b38':'#e0efe0',4);continue;}
  if(q.id==='frozen'){c.save();c.filter='hue-rotate(70deg) saturate(.8)';windcutterDrawFx(c,'crescent',q.age/2,qx,qy,q.dir,.72);c.restore();continue;}
  if(q.id==='blast'||q.id==='whirlwind'){
   const rx=q.id==='blast'?51:21,ry=q.id==='blast'?63:29;
   c.save();c.translate(qx,qy);c.scale(1,ry/rx);
   const grad=c.createRadialGradient(0,0,rx*.08,0,0,rx);
   grad.addColorStop(0,'rgba(124,255,177,.32)');grad.addColorStop(.58,'rgba(53,220,125,.18)');grad.addColorStop(1,'rgba(27,217,98,0)');
   c.fillStyle=grad;c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();c.restore();
  }
  windcutterDrawFx(c,q.id==='crescent'&&q.charged?'crescent-charged':q.id,q.age/2,qx,qy,q.dir,q.id==='blast'?.82:q.id==='whirlwind'?.42:.8,clamp(q.life/20,0,1));
 }
 for(const e of a.effects){const age=f-e.at;windcutterDrawFx(c,e.id,age/e.life*12,e.x-offset+e.dir*age*2,FLOOR-e.y,e.dir,e.id==='ride'?1:.7,1-age/e.life);}
 if(g.p.windMotion?.owner===t&&g.p.windMotion.kind==='ride')windcutterDrawFx(c,'ride',f/3,g.p.x-offset-g.p.windMotion.dir*60,FLOOR-g.p.y-70,g.p.windMotion.dir,1,.75);
 let pose=a.phase,cel=Math.floor(f/3)%12,duration=24;
 if(m){
  const ma=f-m.at,active=Math.max(0,ma-m.tell);duration=m.tell;
  if(m.id==='blast'){pose=ma<m.tell?'blast-tell':active<8?'blast-thrust':'blast-recover';cel=clamp(Math.floor((ma<m.tell?ma/m.tell:active<8?active/8:(active-8)/20)*12),0,11);}
  if(m.id==='whirlwinds'){pose=ma<m.tell?'whirl-tell':'whirl-release';cel=ma<m.tell?Math.floor(ma/m.tell*12):Math.floor(active/2)%12;}
  if(m.id==='crescent'){const right=m.double&&active>=6;pose=ma<m.tell?'crescent-tell-left':right?(active<24?'crescent-tell-right':'crescent-right'):'crescent-left';cel=Math.floor((ma<m.tell?ma/m.tell:right&&active<24?(active-6)/18:right?(active-24)/20:active/20)*12);}
  if(m.id==='slice'){pose=ma<m.tell?'slice-tell':a.phase==='recover'?'slice-recover':m.grounded?'hop-slice':'slice-burst';cel=Math.floor((ma<m.tell?ma/m.tell:a.phase==='recover'?(active-Math.ceil(m.distance/22))/30:active/Math.ceil(m.distance/22))*12);}
 }else if(a.phase==='rest'){pose=age<22?'land':age<112?'pant':'takeoff';cel=age<22?Math.floor(age/22*12):Math.floor(age/3)%12;}
 else if(a.phase==='takeoff'){pose='ground-takeoff';cel=Math.floor(age/24*12);}
 else if(a.phase==='crash'){cel=Math.floor(age/22*12);}
 else if(a.hurtUntil>f&&a.phase!=='grounded'){pose=a.reaction;cel=11-(a.hurtUntil-f);}
 if(!t.hp){pose='defeat';cel=Math.floor((f-(t.defeatAt??f))/4);if(f-(t.defeatAt??f)>70)return;}
 if(!WINDCUTTER_POSES.includes(pose))pose='hover';
 const image=art.windcutter?.[pose]?.image,meta=windcutterManifest,def=meta?.moves[pose],cw=meta?.cell[0]??512,ch=meta?.cell[1]??384,base=meta?.baseline??366,cx=meta?.centerX??256;
 if(!image)return;cel=clamp(cel,0,(def?.frames??12)-1);
 const glow=(a.wind/100)*(.4+(a.phase==='tell'?.6:0));
 c.save();c.translate(x,y);c.scale(t.face*s,s);if(!t.hp)c.globalAlpha=clamp(1-(f-(t.defeatAt??f))/70,0,1);if(t.flash>f&&f%3)c.filter='brightness(1.25)';
 c.drawImage(image,(cel%6)*cw,Math.floor(cel/6)*ch,cw,ch,-cx,-base,cw,ch);c.restore();
 if(glow>.02&&t.hp){const opacity=Math.min(1,glow);windcutterDrawFx(c,'wingtip',f/3,x-t.face*132*s,y-130*s,-t.face,.55*s,opacity);windcutterDrawFx(c,'wingtip',f/3,x+t.face*116*s,y-116*s,t.face,.55*s,opacity);}
}
