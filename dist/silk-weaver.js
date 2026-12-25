/* Silk Weaver — non-venomous ceiling/background ambusher and defensive web trapper. */
'use strict';
const WEAVER={name:'Silk Weaver',hp:70,height:118,radius:79,speed:2.4,rush:5.5,reach:112,webFrames:180,spacing:106,turnFrames:24,escapePresses:12,
 moves:{web:{tell:22,active:9,recover:26},wall:{tell:19,active:9,recover:28},'claw-left':{tell:17,active:10,recover:20,damage:8,reach:123},'claw-right':{tell:17,active:10,recover:20,damage:8,reach:123},bite:{tell:14,active:10,recover:26,damage:14,reach:116}}};
const WEAVER_FORMS=['normal','fire','ice','storm','magnetic','earth'],WEAVER_MOVES=['frozen','thaw','fall','down','rise','turn','rush','web','wall','ambush','ceiling-ambush','claw-left','claw-right','bite'];
Object.assign(MINE_ART,Object.fromEntries([...WEAVER_MOVES,...WEAVER_FORMS.flatMap(f=>['web-bite-'+f,'web-caught-'+f])].map(k=>['cave-spider-'+k,{src:'assets/cave-spider/'+k+'.png'}])));
function weaverImmune(g,form=g.currentGem()){return form==='fire'||form==='ice';}
function weaverNote(g,e,name,extra={}){const events=e.weaver.events;events.push({frame:g.frame,name,...extra});if(events.length>100)events.shift();g.log(name);}
function makeSilkWeaver(g,r,local,drop){
 const y=mineTop(r.areaInfo,local),perch=drop?'ceiling':'background';
 return {...freshActor(ruinsWorld(local),WEAVER.hp,-1),kind:'cave-spider',mine:{id:'cave-spider',cfg:WEAVER,born:g.frame,next:g.frame+40,attack:null,travel:0},
  weaver:{perch,perchAt:g.frame,origin:ruinsWorld(local),phase:'perched',ready:{},events:[],pair:null,claw:0,landed:false},floorY:y,y:y+(perch==='ceiling'?220:130),elementRules:true,weaknesses:['ice','fire'],resistances:['earth'],metal:false};
}
function silkFX(g,x,y,kind){const r=g.ruins;if(!r?.mines)return;(r.webBreaks??=[]).push({x,y,kind,at:g.frame});}
function silkBreak(g,kind='escape'){
 const p=g.p,q=p.mineWeb,r=g.ruins;if(!q)return false;
 delete p.mineWeb;p.webImmuneUntil=g.frame+38;p.recoil=p.vy=0;
 if(p.stagger<=g.frame+3)p.stagger=g.frame;
 silkFX(g,p.x,p.y+75,kind);
 if(r?.mines)r.notice(g,kind==='fire'?'FIRE · WEBS BURN AWAY':kind==='ice'?'ICE · WEBS FREEZE AND SHATTER':kind==='bite'?'THE SILK WEAVER BITES AND RELEASES':'REINA BREAKS FREE FROM THE SILK');
 g.log('Web released '+kind);return true;
}
function silkCapture(g,r,source){
 const p=g.p,f=g.frame;
 if(r.detesta?.paired||r.detesta?.wrapped||p.hp<=0||r.protected>f||p.mineWeb||p.webImmuneUntil>f||spiderPaired(g)||p.down>f||p.move?.id==='dodge'||p.move?.id==='evade')return false;
 if(weaverImmune(g)){silkFX(g,p.x,p.y+70,g.currentGem());r.notice(g,g.currentGem()==='fire'?'FIRE · WEB IMMUNITY':'ICE · WEB IMMUNITY');return false;}
 if(Math.abs(p.y-mineTop(r.areaInfo,ruinsLocal(p.x)))>25)return false;
 p.mineWeb={at:f,until:f+WEAVER.webFrames,x:p.x,source,presses:0};p.face=Math.sign(source?.x-p.x)||p.face;p.stagger=Math.max(p.stagger,f+2);p.recoil=p.vy=0;p.speed=0;p.move=null;g.chargeGesture=null;g.comboLink=null;
 r.notice(g,'WEBBED · MASH ATTACK / ↑ FIRE / ↓ ICE');
 g.log('Silk Weaver wrapped Reina');if(source?.weaver)weaverNote(g,source,'web caught Reina');return true;
}
function silkInput(g,kind,pressed){
 const q=g.p.mineWeb;if(!q)return false;
 if(kind==='attack'&&pressed){q.presses++;if(q.presses>=WEAVER.escapePresses)silkBreak(g,'escape');}
 return true;
}
function weaverSpace(g,r,e){
 const p=g.p,dx=p.x-e.x,dir=Math.sign(dx)||e.face,need=WEAVER.spacing;
 if(Math.abs(dx)>=need||Math.abs(p.y-e.floorY)>75)return;
 const nx=clamp(p.x-dir*need,W+55,2*W-55);
 if(r.surfaceAt(ruinsLocal(nx))){e.x=nx;e.y=e.floorY=mineTop(r.areaInfo,ruinsLocal(nx));}
 if(Math.abs(p.x-e.x)<need&&!p.mineWeb){p.x=clamp(e.x+dir*need,W+60,2*W-60);}
}
function weaverTurn(g,e,dir,pending=null){
 if(dir===e.face)return false;
 e.weaver.turn={at:g.frame,from:e.face,to:dir,pending};e.weaver.phase='turn';e.speed=0;weaverNote(g,e,'turn toward Reina');return true;
}
function silkTickRestraint(g,r){
 const p=g.p,f=g.frame,q=p.mineWeb;if(!q)return;
 if(weaverImmune(g)){silkBreak(g,g.currentGem());return;}
 if(f>=q.until||!p.hp){silkBreak(g,'escape');return;}
 p.x=q.x;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(q.x));p.recoil=p.vy=p.speed=0;p.move=null;p.stagger=Math.max(p.stagger,f+2);g.input.guard=false;
}
function silkSpawnShot(g,r,e,a,wall=false){
 const x=e.x+a.dir*72,y=e.y+70,tx=wall?clamp(e.x+a.dir*132,W+80,2*W-80):a.targetX,ty=wall?mineTop(r.areaInfo,ruinsLocal(tx))+50:a.targetY;
 const travel=Math.max(9,Math.ceil(Math.abs(tx-x)/12));
 r.weaverShots.push({x,y,tx,ty,fromX:x,fromY:y,source:e,at:g.frame,travel,wall});
 weaverNote(g,e,wall?'defensive web cast':'web projectile cast');
}
function silkTickProjectiles(g,r){
 const f=g.frame,p=g.p;
 for(const q of r.weaverShots){
  const u=clamp((f-q.at)/q.travel,0,1);q.x=q.fromX+(q.tx-q.fromX)*u;q.y=q.fromY+(q.ty-q.fromY)*u+Math.sin(Math.PI*u)*20;
  if(!q.wall&&Math.abs(q.x-p.x)<36&&q.y>=p.y&&q.y<=p.y+150){silkCapture(g,r,q.source);q.done=true;}
  if(u>=1){if(q.wall&&!q.done){r.weaverBarriers.push({x:q.tx,y:mineTop(r.areaInfo,ruinsLocal(q.tx)),at:f,until:f+180,source:q.source});weaverNote(g,q.source,'defensive web planted');}q.done=true;}
 }
 r.weaverShots=r.weaverShots.filter(q=>!q.done);
 for(const q of r.weaverBarriers){
  if(f>=q.until){q.done=true;continue;}
  if(Math.abs(p.x-q.x)<48&&p.y<q.y+120&&p.y+140>q.y){
   if(weaverImmune(g)){silkFX(g,q.x,q.y+70,g.currentGem());q.done=true;r.notice(g,g.currentGem()==='fire'?'FIRE · DEFENSIVE SILK BURNED':'ICE · DEFENSIVE SILK SHATTERED');}
   else if(silkCapture(g,r,q.source))q.done=true;
  }
 }
 r.weaverBarriers=r.weaverBarriers.filter(q=>!q.done);r.webBreaks=r.webBreaks.filter(q=>f-q.at<38);
}
function weaverStart(g,r,e,id){
 const p=g.p,f=g.frame,s=e.weaver,m=e.mine,d=WEAVER.moves[id];
 if(!d||m.attack||s.turn||s.pair||s.perch||e.hp<=0||f<m.next||e.stagger>f||e.frozenUntil>f||spiderPaired(g))return false;
 const dir=Math.sign(p.x-e.x)||e.face;if(weaverTurn(g,e,dir,id))return true;m.attack={id,dir,start:f,targetX:p.x,targetY:p.y+72,origin:e.x,hit:false,attempted:false};
 s.ready[id]=f+(id==='web'?145:id==='wall'?180:id==='bite'?80:54);s.phase='tell';weaverNote(g,e,'tell '+id);
 r.notice(g,id==='web'?'SILK WEAVER · WEB SHOT':id==='wall'?'SILK WEAVER · DEFENSIVE WEB':id==='bite'?'SILK WEAVER · RUSHING BITE':id==='claw-left'?'SILK WEAVER · LEFT CLAW':'SILK WEAVER · RIGHT CLAW');return true;
}
function weaverBite(g,r,e,a,d){
 const p=g.p,f=g.frame,dir=a.dir,gap=(p.x-e.x)*dir;
 if(a.attempted||!p.mineWeb||weaverImmune(g)||spiderPaired(g)||gap<WEAVER.spacing-6||gap>d.reach||Math.abs(p.y-e.floorY)>45)return false;
 a.attempted=true;const old=p.hurtAt;
 if(!g.applyDamage('hero',d.damage,120,dir,'Non-venomous Silk Weaver Bite',0,'normal',0,e)||p.hurtAt!==f||old===f)return false;
 a.hit=true;weaverNote(g,e,'webbed bite',{hp:p.hp,venom:false});silkBreak(g,'bite');
 if(p.hp<=0)return true;
 const man=MINE_MANIFESTS['cave-spider'],scale=WEAVER.height/(man?.idleHeight??201),gapArt=((man?.moves['web-bite']?.reinaX??482)-(man?.centerX??282))*scale;
 const anchor=clamp(p.x-dir*gapArt,W+55,2*W-55),px=clamp(anchor+dir*gapArt,W+36,2*W-29);
 e.weaver.pair={start:f,dir,form:g.currentGem(),anchor,reinaX:px,anchorY:mineTop(r.areaInfo,ruinsLocal(px))};e.mine.attack=null;e.x=anchor;e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));
 p.x=px;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(px));p.stagger=Math.max(p.stagger,f+30);p.recoil=p.vy=0;p.move=null;p.face=-dir;
 return true;
}
function weaverReleasePair(g,r,e,interrupted=false){
 const p=g.p,q=e.weaver.pair;if(!q)return;e.weaver.pair=null;e.mine.attack=null;e.mine.next=g.frame+30;e.weaver.phase='recover';
 p.x=q.reinaX;p.y=p.floorY=mineTop(r.areaInfo,ruinsLocal(p.x));p.recoil=p.vy=0;p.move=null;
 e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));weaverNote(g,e,interrupted?'bite interrupted':'web bite released');
}
function weaverStep(g,r,e){
 const p=g.p,f=g.frame,m=e.mine,s=e.weaver,dx=p.x-e.x,abs=Math.abs(dx);e.speed=0;
 if(s.pair){
  const q=s.pair,age=f-q.start;
  if(age>=24||!p.hp){weaverReleasePair(g,r,e);return;}
  if(e.hp<=0||e.frozenUntil>f||e.stagger>f||e.magneticCarry||e.tornadoCarry||e.manipulated){weaverReleasePair(g,r,e,true);return;}
  e.x=clamp(q.anchor,W+55,2*W-55);e.floorY=e.y=mineTop(r.areaInfo,ruinsLocal(e.x));p.x=q.reinaX;p.floorY=p.y=q.anchorY;p.recoil=p.vy=0;p.move=null;p.face=-q.dir;p.stagger=Math.max(p.stagger,q.start+30);return;
 }
 if(e.hp<=0){m.attack=null;s.perch=null;e.y=e.floorY;s.phase='defeat';return;}
 if(e.frozenUntil>f||e.magneticCarry||e.tornadoCarry||e.manipulated){m.attack=null;s.turn=null;s.phase='interrupted';return;}
 if(s.perch){
  if(g.options.ai==='idle'||r.protected>f||p.hp<=0)return;
  if(s.ambushAt===undefined&&abs<(s.perch==='ceiling'?330:440)){
   s.ambushAt=f;s.target=clamp(p.x-(Math.sign(dx)||e.face)*112,W+65,2*W-65);
   if(!r.surfaceAt(ruinsLocal(s.target)))s.target=e.x;
   e.face=Math.sign(dx)||e.face;weaverNote(g,e,'ambush '+s.perch);r.notice(g,s.perch==='ceiling'?'SILK WEAVER · CEILING AMBUSH':'SILK WEAVER · WEB AMBUSH');
  }
  if(s.ambushAt===undefined)return;const age=f-s.ambushAt;
  if(age<16){s.phase='ambush-tell';return;}
  const t=clamp((age-16)/32,0,1);s.depth=t;s.phase='ambush';
  if(s.perch==='background'){e.x=s.origin+(s.target-s.origin)*t;e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.y=e.floorY+130*(1-t)+90*4*t*(1-t);}
  else{e.x=s.origin+(s.target-s.origin)*t;e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.y=e.floorY+220*(1-t*t);}
  if(t===1){s.landed=true;s.perch=null;e.y=e.floorY;m.next=f+18;s.phase='recover';weaverNote(g,e,'ambush landed');
   if(Math.abs(p.x-e.x)<130&&Math.abs(p.y-e.y)<40)g.applyDamage('hero',7,180,e.face,'Silk Weaver landing strike',0,'normal',0,e);
  }
  return;
 }
 e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.y=e.floorY;weaverSpace(g,r,e);
 if(e.down>f||e.stagger>f||e.reel>f){m.attack=null;s.turn=null;e.x=clamp(e.x+e.recoil/60,W+64,2*W-64);e.y=e.floorY=mineTop(r.areaInfo,ruinsLocal(e.x));e.recoil*=.82;m.next=Math.max(m.next,f+12);s.phase='hurt';return;}
 if(s.turn){
  const q=s.turn;if(f-q.at<WEAVER.turnFrames)return;
  e.face=q.to;s.turn=null;const dir=Math.sign(p.x-e.x)||e.face;
  if(weaverTurn(g,e,dir,q.pending))return;
  if(q.pending)weaverStart(g,r,e,q.pending);return;
 }
 if(m.attack){
  const a=m.attack,d=WEAVER.moves[a.id],age=f-a.start;if(age<d.tell){const dir=Math.sign(p.x-e.x)||e.face;if(dir!==a.dir){m.attack=null;weaverTurn(g,e,dir,a.id);return;}s.phase='tell';return;}
  const strike=age-d.tell;
  if(strike<d.active){s.phase='active';
   if((a.id==='web'||a.id==='wall')&&strike===3)silkSpawnShot(g,r,e,a,a.id==='wall');
   else if(a.id==='bite'&&strike>=3&&strike<8)weaverBite(g,r,e,a,d);
   else if(a.id.startsWith('claw')&&!a.attempted&&strike>=3&&strike<8){
    const gap=(p.x-e.x)*a.dir;if(gap>=WEAVER.spacing-6&&gap<=d.reach&&p.y<e.y+80&&p.y+90>e.y){a.attempted=true;if(g.applyDamage('hero',d.damage,190,a.dir,a.id,0,'normal',0,e)){a.hit=true;weaverNote(g,e,'hit '+a.id);}}
   }return;
  }
  s.phase='recover';if(age>=d.tell+d.active+d.recover){m.attack=null;m.next=f+11;s.phase='idle';}return;
 }
 s.phase='idle';
 if(g.options.ai==='idle'||r.protected>f||p.hp<=0||spiderPaired(g))return;
 if(weaverTurn(g,e,Math.sign(p.x-e.x)||e.face))return;
 const ready=id=>f>=(s.ready[id]??0),bound=Boolean(p.mineWeb)&&!weaverImmune(g);
 if(f>=m.next){
  let move=null;
  if(bound&&abs>30&&abs<WEAVER.moves.bite.reach&&ready('bite'))move='bite';
  else if(!bound&&abs>=125&&abs<520&&ready('web')&&!weaverImmune(g)&&(!s.webFirst||abs>230)){move='web';s.webFirst=true;}
  else if(!bound&&abs>=115&&abs<250&&ready('wall')&&!weaverImmune(g)&&Math.sign(g.input.x)===-e.face)move='wall';
  else if(!bound&&abs>30&&abs<125){const id=s.claw++%2?'claw-right':'claw-left';if(ready(id))move=id;}
  else if(!bound&&abs>=150&&abs<510&&ready('web')&&!weaverImmune(g))move='web';
  if(move&&weaverStart(g,r,e,move))return;
 }
 if(abs>WEAVER.spacing&&abs<650){
  const speed=(bound?WEAVER.rush:WEAVER.speed)*(e.slow>f?.5:1),nx=clamp(e.x+e.face*Math.min(speed,abs-WEAVER.spacing),W+55,2*W-55);
  if(r.surfaceAt(ruinsLocal(nx))){e.x=nx;e.y=e.floorY=mineTop(r.areaInfo,ruinsLocal(nx));e.speed=e.face*speed*60;m.travel+=Math.abs(speed);s.phase=bound?'rush':'walk';if(bound&&!s.rushed){weaverNote(g,e,'rush trapped Reina');s.rushed=true;}}
 }if(!bound)s.rushed=false;
}
function weaverFrame(g,e){
 const m=e.mine,s=e.weaver,f=g.frame,a=m.attack;
 if(e.scatter!==undefined)return {key:'walk',i:Math.floor(m.travel/6)%12,dir:e.face};
 if(s.pair)return {key:'web-bite-'+s.pair.form,i:clamp(Math.floor((f-s.pair.start)/2),0,11),dir:s.pair.dir};
 if(e.hp<=0)return {key:'defeat',i:clamp(Math.floor((f-(e.defeatAt??f))/4),0,11),dir:e.face};
 if(e.frozenUntil>f)return mineFrozenFrame(e,f);
 if(e.down>f)return mineSpiderKnockdownFrame(e,f);
 if(s.perch)return {key:s.ambushAt===undefined?'idle':s.perch==='ceiling'?'ceiling-ambush':'ambush',i:s.ambushAt===undefined?Math.floor(f/7)%12:clamp(Math.floor((f-s.ambushAt)/4),0,11),dir:e.face};
 if(s.turn)return {key:'turn',i:clamp(Math.floor((f-s.turn.at)/2),0,11),dir:s.turn.from};
 if(e.hurtAt>=f-18&&!a)return {key:'hurt',i:clamp(Math.floor((f-e.hurtAt)/3),0,5),dir:e.face};
 if(a){const d=WEAVER.moves[a.id],age=f-a.start,key=a.id,spec=MINE_MANIFESTS['cave-spider']?.moves[key]??{tell:[0,4],active:[5,7],recover:[8,11]},range=age<d.tell?spec.tell:age<d.tell+d.active?spec.active:spec.recover,u=age<d.tell?age/d.tell:age<d.tell+d.active?(age-d.tell)/d.active:(age-d.tell-d.active)/d.recover;return {key,i:range[0]+Math.min(range[1]-range[0],Math.floor(clamp(u,0,.999)*(range[1]-range[0]+1))),dir:a.dir};}
 const key=Math.abs(e.speed)>1?s.phase==='rush'?'rush':'walk':'idle';return {key,i:key==='idle'?Math.floor((f-m.born)/6)%12:Math.floor(m.travel/5)%12,dir:e.face};
}
function paintSilkWeaver(c,g,offset,e){
 const man=MINE_MANIFESTS['cave-spider'];if(!man)return;
 const q=weaverFrame(g,e),s=e.weaver,pair=s.pair,im=art.mines?.['cave-spider-'+q.key]?.image;if(!im)return;
 const depth=s.perch==='background'?.72+.28*(s.depth??0):1,sc=WEAVER.height/man.idleHeight*depth,x=(pair?.anchor??e.x)-offset,y=FLOOR-(pair?.anchorY??e.y),[w,h]=man.cell;
 if(s.perch==='ceiling')stroke(c,x-18,0,x-18,y-WEAVER.height*.86,'#d7e3ed97',1.8);
 if(s.perch==='background')mineWeb(c,s.origin-offset,FLOOR-e.floorY-180,73,g.visualFrame);
 if(!s.perch&&e.hp>0)ellipse(c,e.x-offset,FLOOR-e.floorY+2,72,6,'#090a0bd0');
 if(e.mine.attack&&s.phase==='tell')mineGlow(c,x+e.face*37,y-40,49,'229,231,207',.18);
 c.save();c.translate(x,y);c.scale(q.dir,1);if(s.perch==='background')c.globalAlpha=.72+.28*(s.depth??0);if(e.frozenUntil<=g.frame&&e.flash>g.frame)c.filter='brightness(1.4)';
 if(e.scatter!==undefined)c.globalAlpha=clamp(1-(g.frame-e.scatter)/55,0,1);
 else if(e.hp<=0)c.globalAlpha=clamp(1-(g.frame-(e.defeatAt??g.frame)-44)/35,0,1);
 c.drawImage(im,(q.i%6)*w,Math.floor(q.i/6)*h,w,h,-man.centerX*sc,-man.baseline*sc,w*sc,h*sc);
 if(e.frozenUntil>g.frame&&e.flash>g.frame)paintMineIceCrack(c,man.idleHeight*sc);
 c.restore();
 if(e.hp>0&&e.hp<e.max&&!s.perch){round(c,e.x-offset-39,y-WEAVER.height-13,78,5,2,'#241f25');round(c,e.x-offset-39,y-WEAVER.height-13,78*e.hp/e.max,5,2,'#d5bb94');}
}
function silkPaintWebs(c,g){
 const r=g.ruins,p=g.p,f=g.frame;
 for(const q of r.weaverShots){const x=q.x-W,y=FLOOR-q.y;for(let j=0;j<7;j++){const a=j*Math.PI/3.5+f*.08;stroke(c,x,y,x+Math.cos(a)*12,y+Math.sin(a)*10,'#eef5efc9',1.8);}ellipse(c,x,y,6,5,'#e0e9dfc9');}
 for(const q of r.weaverBarriers){const x=q.x-W,y=FLOOR-q.y-65;mineWeb(c,x,y,58,g.visualFrame);stroke(c,x-41,y+66,x+42,y-52,'#eff6e7c9',2);}
 for(const q of r.webBreaks){const age=f-q.at,u=age/38,x=q.x-W,y=FLOOR-q.y,ice=q.kind==='ice',fire=q.kind==='fire';
  if(fire||ice)mineGlow(c,x,y,65+age,fire?'255,126,37':'117,222,255',.5*(1-u));
  for(let j=0;j<15;j++){const a=j*2.39,rad=12+age*(1.3+(j%4)*.3),xx=x+Math.cos(a)*rad,yy=y+Math.sin(a)*rad*.72;if(ice){stroke(c,xx,yy,xx+5,yy-7,'rgba(189,239,255,'+(1-u)+')',2);}else if(fire){ellipse(c,xx,yy,2.4,4,'rgba(255,154,54,'+(1-u)+')');}else stroke(c,xx,yy,xx+8,yy+3,'rgba(231,239,231,'+(1-u)+')',1.8);}
 }
}

function paintSilkCocoon(c,g,offset){
 const p=g.p,q=p.mineWeb,man=MINE_MANIFESTS['cave-spider'];if(!q||!man)return false;
 const im=art.mines?.['cave-spider-web-caught-'+g.currentGem()]?.image;if(!im)return false;
 const [w,h]=man.cell,sc=WEAVER.height/man.idleHeight,
 i=clamp(Math.floor(q.presses/3)*3+Math.floor((g.frame-q.at)/5)%3,0,11);
 c.save();c.translate(p.x-offset,FLOOR-p.y);c.scale(p.face,1);
 c.drawImage(im,(i%6)*w,Math.floor(i/6)*h,w,h,-man.centerX*sc,-man.baseline*sc,w*sc,h*sc);c.restore();
 return true;
}
