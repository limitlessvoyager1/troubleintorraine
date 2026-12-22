// Morwen, the Grimoire Witch. World heights are measured upward from FLOOR.
'use strict';
const MORWEN=Object.freeze({
 hp:620,hover:70,bob:6,period:90,min:300,max:520,drift:1.6,bookW:60,bookH:70,
 phase2:.6,phase3:.15,stun:40,stunLock:240,breakLock:60,delay:50,
 // 6% of her health dealt during one grimoire spell breaks it; book damage counts double.
 spellBreak:.06,bookBreak:2,breakable:['beam','arcane','summon','bind','drain'],
 spells:Object.freeze({
  beam:{name:'Elemental Barrage',tell:36,cool:190,pose:'cast'},
  arcane:{name:'Arcane Barrage',tell:32,cool:215,pose:'cast'},
  summon:{name:'Spirit Summon',tell:60,cool:900,pose:'summon'},
  bind:{name:'Binding Curse',tell:48,cool:600,pose:'curse',unblockable:true},
  drain:{name:'Soul Siphon',tell:24,cool:720,pose:'siphon',unblockable:true},
  shift:{name:'Phantom Passage',tell:18,cool:300,pose:'out'},
  mist:{name:'Blinding Mist',tell:30,cool:840,pose:'mist'},
  chapter:{name:'Forbidden Chapter',tell:180,cool:Infinity,pose:'forbidden',unblockable:true}
 }),
 colors:{fire:'#ff792c',ice:'#91eaff',storm:'#fff498',earth:'#ffc16b',bind:'#6effb5',drain:'#86ffb0'},
 opposite:{ice:'fire',fire:'ice',storm:'earth',earth:'storm'},
 weights:{beam:35,arcane:30,bind:20,mist:15},
 combos:{bind:['drain',10],mist:['arcane',20],shift:['beam',12]},
 places:['square','tombs','willow','undercroft'],
 elements:['fire','ice','storm','earth'],
 beam:{aim:14,fast:8,active:10,gap:12,damage:.05,burn:.02,slow:120},
 orb:{turn:Math.PI/72,speed:3.2,interval:8,life:240,damage:.06,reflect:.04},
 bound:{follow:20,length:120,immune:30,damage:.03,struggle:6,earth:10},
 drain:{duration:180,interval:20,range:650,damage:.015,heal:.02,bleed:.03},
 shift:{hidden:40,fade:16,puff:30,high:110},mist:{length:260,angle:Math.PI/8,spray:40,cloud:120,blind:300,damage:.04},
 chapter:{damage:.35,crack:.08,exhaust:180,dodge:8,bonus:1.25}
});
for(const v of Object.values(MORWEN))if(typeof v==='object'){Object.values(v).forEach(o=>Object.freeze(o));Object.freeze(v);}
const morwenArt={};
async function loadMorwen(){
 const root='assets/morwen/';
 const m=location.protocol==='file:'?MORWEN_LOCAL:await fetch(root+'manifest.json').then(r=>r.json());
 morwenArt.manifest=m;
 await Promise.all(Object.entries({...m.moves,...m.projectiles}).map(async ([k,v])=>{morwenArt[k]=await loadImage(root+v.file)}));
}
function morwenGround(r,x){
 if(r.raft)return moonRaftDeck(r.raft,ruinsLocal(x));
 const s=r.stone.find(s=>s.left<=ruinsLocal(x)&&s.right>=ruinsLocal(x));
 return s?r.ledgeTop(s,ruinsLocal(x)):r.floorHeight;
}
function morwenPlace(g){
 const r=g.ruins,key=r.areaInfo.key||r.areaInfo.id;
 if(!MORWEN.places.includes(key)||g.underwaterTest||r.morwen)return;
 const x=r.raft?r.raft.x+191:790;
 const e=r.spawn(g,{type:'hollow',x,y:morwenGround(r,ruinsWorld(x))+70});
 // Morwen hovers over the deck instead of using the spirit boarding arc.
 if(r.raft){delete e.moonBoard;e.y=morwenGround(r,e.x)+MORWEN.hover;}
 e.hp=e.max=MORWEN.hp;e.spirit.spec={...e.spirit.spec,name:'Morwen',weak:['fire']};
 e.spirit.born=g.frame-SPIRIT.spawn;
 e.morwen={phase:1,ready:{},next:g.frame+44,history:[],hits:[],close:0,orbs:[],fx:[],allies:[],stun:0,lock:0,
  used:false,hidden:false,book:{},born:g.frame,turn:0,phaseAt:g.frame,key};
 r.morwen=e;morwenBook(e);return e;
}
function morwenBook(e){
 const w=e.morwen,a=w.move,high=a?.id==='chapter',closed=w.exhaust>0;
 w.book={x:e.x+(high?0:e.face*(w.stun>0?134:95)),y:e.y+(high?229:closed?49:75)};
}
function morwenPhase(e){
 const w=e.morwen,u=e.hp/e.max;
 w.phase=Math.max(w.phase,u<=MORWEN.phase3?3:u<=MORWEN.phase2?2:1);
 return w.phase;
}
function morwenCanDrain(g,e){
 const p=g.p,d=Math.abs(e.x-p.x);
 return !!g.ruins.bound||p.down>g.frame||(d>=250&&d<=600&&g.ruins.cover(g,e.x,e.y+85,p.x-e.x,p.y-e.y)==null);
}
function morwenChoose(g,e){
 const w=e.morwen,p=g.p,d=Math.abs(e.x-p.x),f=g.frame,late=w.phase>=2;
 const ok=k=>!(w.ready[k]>f)&&!(w.history.length>=2&&w.history.slice(-2).every(v=>v===k));
 if(w.phase===3&&!w.used)return 'chapter';
 if((w.hits.filter(t=>t>f-90).length>=3||w.close>=60)&&ok('shift'))return 'shift';
 if(w.combo){
  const k=w.combo;w.combo=null;
  if(ok(k)&&(k!=='drain'||morwenCanDrain(g,e)))return k;
 }
 if(g.ruins.bound||p.down>f){
  if(late&&ok('drain'))return 'drain';
  if(ok('arcane'))return 'arcane';
 }
 const summon=late&&ok('summon')&&w.allies.filter(z=>z.hp>0).length<2&&d>300;
 if(summon&&w.key==='tombs')return 'summon';
 if(late&&e.hp<e.max*.5&&ok('drain')&&morwenCanDrain(g,e)&&Math.random()<.4)return 'drain';
 if(summon)return 'summon';
 if(late&&Math.random()<.35){
  const keys=Object.keys(MORWEN.combos).filter(k=>ok(k)&&ok(MORWEN.combos[k][0])&&(k!=='mist'||d<260));
  if(keys.length){w.link=true;return keys[Math.floor(Math.random()*keys.length)];}
 }
 const options=Object.entries(MORWEN.weights).filter(([k])=>ok(k)&&(k!=='mist'||late));
 let roll=Math.random()*options.reduce((s,[,v])=>s+v,0);
 for(const [k,v] of options)if((roll-=v)<0)return k;
}
function morwenCast(g,e,id,element){
 const w=e.morwen,p=g.p,f=g.frame,c=MORWEN.spells[id],opp=MORWEN.opposite[g.currentGem()];
 const a=w.move={...c,id,start:f,x:p.x,dir:Math.sign(p.x-e.x)||1,combo:w.link&&MORWEN.combos[id],reflected:0,crack:0,broken:0};
 w.link=false;w.combo=null;w.history.push(id);w.history=w.history.slice(-3);
 w.ready[id]=f+Math.round(c.cool*(w.haste?.75:1));e.face=a.dir;
 if(id==='beam')a.element=element||(opp&&Math.random()<.5?opp:MORWEN.elements[Math.floor(Math.random()*4)]);
 if(id==='summon')a.x=clamp(p.x-a.dir*162,W+90,2*W-90);
 if(id==='shift'){
  w.hits=[];w.close=0;
  const to=p.x+a.dir*(360+Math.random()*120);
  a.high=!a.combo&&(to<W+70||to>2*W-70||Math.random()<.28);
  a.x=a.combo?(a.dir>0?2*W-82:W+82):a.high?clamp(p.x-a.dir*380,W+86,2*W-86):to;
 }
 if(id==='chapter'){w.used=true;g.sound?.('morwenCharge');}
 warnGuard(g,e,a);g.sound?.('spiritWhisper');return a;
}
function morwenEnd(g,e,delay=MORWEN.delay,success=false){
 const w=e.morwen,a=w.move;
 w.move=null;w.hidden=false;w.combo=null;
 if(success&&a?.combo){[w.combo,delay]=a.combo;}
 w.next=Math.max(g.frame+delay,w.truce||0);w.recover={pose:a?.pose,at:g.frame};
}
function morwenStagger(g,e){
 const w=e.morwen;
 if(w.move?.id==='chapter'||w.lock>g.frame)return false;
 morwenEnd(g,e);w.stun=g.frame+MORWEN.stun;w.lock=g.frame+MORWEN.stunLock;w.hits=[];
 w.orbs=w.orbs.filter(q=>q.back);return true;
}
// A broken spell always stops, even during the stagger lockout. Spheres, beams and chains already released stay.
function morwenBreak(g,e){
 const w=e.morwen;
 morwenEnd(g,e);w.stun=g.frame+MORWEN.stun;w.hits=[];w.snap=g.frame;
 morwenFx(g,w,w.book.x,w.book.y,'flash');g.sound?.('guardBreak');
}
function morwenFx(g,w,x,y,kind='pop'){w.fx.push({x,y,kind,at:g.frame});}
function morwenRelease(g){
 const r=g.ruins,w=r.morwen?.morwen;
 if(!r.bound)return;
 r.bound=null;r.chainFree=g.frame;r.immuneChain=g.frame+30;
 if(w){w.truce=g.frame+60;w.next=Math.max(w.next,w.truce);w.combo=null;morwenFx(g,w,g.p.x,g.p.y+80,'chains');}
 g.sound?.('guardBreak');
}
function morwenInput(g,k,down){
 const b=g.ruins?.bound;if(!b)return false;
 if(['attack','jump'].includes(k)){
  if(down&&!b.keys.has(k)){b.until-=g.currentGem()==='earth'?10:6;b.keys.add(k);}
  if(!down)b.keys.delete(k);
  if(b.until<=g.frame)morwenRelease(g);
 }
 return true;
}
function morwenBlindMiss(g,name,source){
 if(!(g.ruins?.blind>g.frame)||source?.grab||source?.fusion||/fusion|grab/i.test(name)||Math.random()>=.5)return false;
 g.fx('number',g.p.x,g.p.y+180,{label:'MISS',life:30,which:'immune'});g.ruins.missAt=g.frame;g.sound?.('morwenMiss');return true;
}
function morwenDefeat(g,e){
 const r=g.ruins,w=e.morwen;
 g.sound?.('spiritFade');w.dead=g.frame;w.orbs=[];w.move=w.cloud=null;w.pickup={x:e.x,y:morwenGround(r,e.x)+32};
 for(const z of w.allies){
  if(z.hp)morwenFx(g,w,z.x,z.y+75,'cloud');
  z.hp=0;z.spirit.death={at:g.frame,dropped:true};if(r.shadeHold?.e===z)shadeFree(g);
  if(r.possession?.e===z)r.possession=null;
 }
 r.spirits=r.spirits.filter(z=>!w.allies.includes(z));morwenRelease(g);r.blind=0;
}
function morwenHit(g,e,raw,name='',el='normal',source={},book=false){
 const w=e.morwen,f=g.frame,a=w.move,p=g.p;
 if(!e.hp||w.hidden)return false;
 const arrow=source?.shot||source?.style||source?.projectile||/arrow|shot|bolt/i.test(name);
 if(!book&&g.currentGem()==='magnetic'&&a&&Math.abs(p.x-w.book.x)<215&&Math.abs(p.y+115-w.book.y)<100)book=true;
 if(!book&&onFloor(p)&&e.y-morwenGround(g.ruins,e.x)>38&&!arrow&&g.currentGem()!=='magnetic'&&
    (p.move?.id==='combo'||/combo|slash/i.test(name)))return false;
 const amount=raw*(w.exhaust>f?1.25:1);
 if(!g.options.trollHP)e.hp=Math.max(0,e.hp-amount);
 w.hurt=f;w.hits=w.hits.filter(t=>t>f-120);w.hits.push(f);
 g.fx('number',book?w.book.x:e.x,e.y+190,{amount,life:30,which:'spirit'});
 if(!e.hp){morwenDefeat(g,e);return true;}
 morwenPhase(e);
 if(el==='ice')w.slow=f+120;
 if(a?.id==='chapter'){if(book){a.crack+=amount;morwenFx(g,w,w.book.x,w.book.y);g.sound?.('guardThud');}return true;}
 if(a&&MORWEN.breakable.includes(a.id)){
  a.broken+=amount*(book?MORWEN.bookBreak:1);
  if(a.broken>=e.max*MORWEN.spellBreak)morwenBreak(g,e);
  return true;
 }
 if(a)return true;
 if(/charged arrow/i.test(name)||source?.charged){
  if(w.arrowAt>=f-30){morwenStagger(g,e);w.arrowAt=-100;}else w.arrowAt=f;
 }
 if(source?.finisher||p.move?.part>=2||/finisher/i.test(name))morwenStagger(g,e);
 return true;
}
// Normal arrows can target the exposed eye, including the elevated book.
function morwenAim(g,x,y,dir,spread){
 const e=g.ruins?.morwen,w=e?.morwen,a=w?.move;
 if(!e?.hp||w.hidden||!a||g.frame-a.start>=a.tell||g.currentGem()!=='normal')return null;
 const dx=(w.book.x-x)*dir;
 if(dx<14||dx>640)return null;
 return {speed:940,vy:940*(w.book.y+spread-y)/dx,lowAim:null};
}
function morwenArrow(g,q){
 const e=g.ruins?.morwen,w=e?.morwen;
 if(!e?.hp||q.hostile||q.owner===e||q.style==='dwarfAxe')return false;
 const dx=(q.vx??q.dir*q.speed)*DT,dy=(q.vy||0)*DT;
 const hits=(o,x,y)=>segmentBoxEntry(q.x,q.y,dx||0,dy,o.x-x,o.x+x,o.y-y,o.y+y)!==null;
 const orb=w.orbs.find(o=>!o.dead&&!o.back&&hits(o,24,24));
 if(orb){orb.dead=true;morwenFx(g,w,orb.x,orb.y);q.life=0;return true;}
 if(!w.hidden&&hits(w.book,MORWEN.bookW/2,MORWEN.bookH/2)){
  if(!morwenBlindMiss(g,q.name||'',q))morwenHit(g,e,q.damage||8,q.name,q.form,q,true);
  q.life=0;return true;
 }
 return false;
}
function morwenDodge(g,n=25){return g.p.move?.id==='dodge'&&g.frame-g.p.move.start<n;}
function morwenDamage(g,e,share,source={},force=0){
 const p=g.p,a=e.morwen.move,amount=p.max*share,dir=Math.sign(p.x-e.x)||1;
 let outcome;
 if(!a?.unblockable){
  outcome=defendReina(g,amount,dir,a?.name||'Arcane Barrage',source);
  if(outcome==='parry')return outcome;
 }
 const n=amount*(outcome==='block'?.5:1);
 if(!g.options.heroHP)p.hp=Math.max(0,Math.round((p.hp-n)*1000)/1000);
 if(outcome!=='block')p.recoil=force*dir;
 g.fx('number',p.x,p.y+175,{amount:n,which:'hero',life:30});
 if(!p.hp)p.defeatAt=g.frame;
 return outcome||'hit';
}
function morwenOrbs(g,e){
 const w=e.morwen,p=g.p,S=MORWEN.orb;
 for(const q of w.orbs){
  if(q.dead)continue;
  const target=q.back?e:p,dx=target.x-q.x,dy=target.y+86-q.y,d=Math.hypot(dx,dy);
  const angle=Math.atan2(dy,dx),diff=angle-q.angle;
  if(q.back)q.angle=angle;
  else if(!q.missed)q.angle+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-S.turn,S.turn);
  q.x+=Math.cos(q.angle)*S.speed;q.y+=Math.sin(q.angle)*S.speed;
  if(d<47&&!q.back&&morwenDodge(g))q.missed=true;
  if(d<34&&!q.missed){
   if(q.back){
    if(!w.hidden){
     morwenHit(g,e,S.reflect*e.max,'Reflection','arcane',{projectile:true});
     if(++q.cast.reflected===2&&e.hp)morwenStagger(g,e);
    }
   }else if(morwenDamage(g,e,S.damage,q,77)==='parry'){q.back=true;q.life=S.life;continue;}
   q.dead=true;
  }
  if(--q.life<=0)q.dead=true;
  if(q.dead)morwenFx(g,w,q.x,q.y);
 }
 w.orbs=w.orbs.filter(q=>!q.dead);
}
function morwenBeams(g,e,a,t){
 const p=g.p,w=e.morwen,S=MORWEN.beam,form=g.currentGem();
 const aim=a.element==='storm'?S.fast:S.aim,cycle=aim+S.active+S.gap;
 const count=w.phase===1?3:5,index=Math.floor(t/cycle),part=t%cycle;
 if(index>=count){morwenEnd(g,e);return;}
 a.low=index%2===0;a.aim=part<aim;a.firing=part>=aim&&part<aim+S.active;
 a.y=morwenGround(g.ruins,p.x)+(a.low?18:100);
 if(part===aim)g.sound?.('morwenBolt');
 if(!a.firing||a.hit===index||(p.x-e.x)*a.dir<0||p.y>a.y+4||p.y+155<a.y||(!a.low&&morwenDodge(g)))return;
 a.hit=index;
 const mult=form===a.element?.5:MORWEN.opposite[form]===a.element?1.25:1;
 if(morwenDamage(g,e,S.damage*mult,{owner:e,projectile:true})!=='hit')return;
 if(a.element==='fire')w.burn={next:w.burn?.next??g.frame+60,left:3};
 if(a.element==='ice')g.ruins.witchIce=g.frame+S.slow;
 if(a.element==='earth'&&index===count-1){p.fallAt=g.frame;p.down=g.frame+50;p.vy=130;p.move=null;}
}
function morwenSummon(g,e,a){
 const w=e.morwen;
 w.allies=w.allies.filter(z=>z.hp);
 if(w.allies.length>=2)return;
 const shade=w.phase===3&&!w.shadeCalled;
 if(shade)w.shadeCalled=true;
 const type=shade?'hollow':MORWEN.opposite[g.currentGem()]||'hollow';
 const z=g.ruins.spawn(g,{type,shade,x:ruinsLocal(a.x),y:morwenGround(g.ruins,a.x)+45});
 z.summoner=e;w.allies.push(z);
}
function morwenSpell(g,e){
 const w=e.morwen,a=w.move,p=g.p,r=g.ruins,f=g.frame,age=f-a.start,t=age-a.tell,d=Math.abs(p.x-e.x);
 const S=MORWEN;
 if(a.id==='bind'&&age<S.bound.follow)a.x=p.x;
 if(a.id==='shift'){
  w.hidden=t>=0&&t<S.shift.hidden;
  if(t===S.shift.hidden-S.shift.puff)morwenFx(g,w,a.x,morwenGround(r,a.x)+100,'cloud');
  if(t===S.shift.hidden){e.x=a.x;e.y=morwenGround(r,e.x)+(a.high?110:70);e.face=Math.sign(p.x-e.x)||1;}
  if(t>=S.shift.hidden+S.shift.fade)morwenEnd(g,e,50,true);
  return;
 }
 if(t<0){
  if(a.id==='chapter'&&age%30===0)g.sound?.('spiritWhisper');
  return;
 }
 switch(a.id){
 case 'beam':morwenBeams(g,e,a,t);break;
 case 'arcane':{
  const n=w.phase===1?5:7;
  if(t%8===0&&t<n*8){
   const b=w.book,angle=Math.atan2(p.y+86-b.y,p.x-b.x)+(t/8-(n-1)/2)*.23;
   g.sound?.('morwenBolt');w.orbs.push({x:b.x,y:b.y,angle,life:S.orb.life,owner:e,projectile:true,witchOrb:true,cast:a});
  }
  if(t>=n*8&&!w.orbs.length)morwenEnd(g,e);
  break;
 }
 case 'summon':morwenSummon(g,e,a);morwenEnd(g,e);break;
 case 'bind':{
  const caught=Math.abs(a.x-p.x)<68&&onFloor(p)&&!morwenDodge(g)&&!(r.immuneChain>f);
  if(caught){
   morwenDamage(g,e,S.bound.damage);lowerGuard(g,true);p.move=p.leap=g.chargeGesture=g.comboLink=null;
   p.recoil=p.vy=p.speed=0;r.bound={x:p.x,y:p.y,start:f,until:f+S.bound.length,keys:new Set()};
  }
  morwenFx(g,w,a.x,morwenGround(r,a.x)+61,'chains');morwenEnd(g,e,50,caught);break;
 }
 case 'drain':{
  if(d>S.drain.range||morwenDodge(g)||p.hp<=1){morwenEnd(g,e,60);break;}
  if(t>0&&t%S.drain.interval===0){
   g.sound?.('spiritDrain');
   const n=Math.min(p.hp-1,p.max*S.drain.damage);
   if(!g.options.heroHP)p.hp=Math.max(1,p.hp-n);
   e.hp=Math.min(e.max,e.hp+e.max*(p.isBleeding?S.drain.bleed:S.drain.heal));
   morwenFx(g,w,p.x,p.y+88);
  }
  if(t>=S.drain.duration||p.hp<=1)morwenEnd(g,e,60);
  break;
 }
 case 'mist':{
  if(t>=S.mist.spray){
   if(!a.cleared)w.cloud={x:e.x+a.dir*138,y:morwenGround(r,e.x),until:f+S.mist.cloud,protected:a.block};
   morwenEnd(g,e,50,a.hit&&!a.block);break;
  }
  if(!a.hit&&!a.cleared&&!(a.pause>f)&&d<=260&&(p.x-e.x)*a.dir>0&&
     Math.abs(p.y+105-e.y-85)<56+d*Math.tan(S.mist.angle)&&!morwenDodge(g)){
   const hit=morwenDamage(g,e,S.mist.damage,{owner:e,projectile:true});
   if(hit==='parry'){a.pause=f+20;break;}
   a.hit=true;a.block=hit==='block';if(!a.block)r.blind=f+300;
  }
  break;
 }
 case 'chapter':{
  w.flash=f;w.weakened=a.crack>=e.max*S.chapter.crack;
  if(!morwenDodge(g,9))morwenDamage(g,e,S.chapter.damage*(w.weakened?.5:1)*(g.currentGem()==='earth'?.5:1),{},260);
  w.exhaust=f+180;w.haste=true;
  for(const k in w.ready)if(w.ready[k]>f)w.ready[k]=f+Math.ceil((w.ready[k]-f)*.75);
  morwenEnd(g,e,180);g.sound?.('guardBreak');break;
 }
 }
}
function morwenWind(g){
 const r=g.ruins,w=r.morwen?.morwen;
 r.blind=0;if(!w)return;
 w.cloud=null;if(w.move?.id==='mist')w.move.cleared=true;
}
function morwenTick(g){
 const r=g.ruins,f=g.frame,p=g.p;
 if(!r||g.underwaterTest||r.respawn||!p.hp)return;
 if(!r.morwen&&g.options.ai!=='idle'&&r.time>=(r.raft?135:48))morwenPlace(g);
 const e=r.morwen;if(!e)return;
 const w=e.morwen,d=Math.abs(p.x-e.x),dir=Math.sign(p.x-e.x)||1;
 w.fx=w.fx.filter(q=>f-q.at<30);
 if(!e.hp){
  if(w.pickup&&f-w.dead>60&&Math.abs(p.x-w.pickup.x)<54&&Math.abs(p.y-w.pickup.y)<100){
   healReina(p,p.max*.25);w.pickup=null;g.sound?.('ruinsGrip');
  }
  return;
 }
 if(r.bound){
  p.x=r.bound.x;p.y=r.bound.y;p.vy=p.speed=p.recoil=0;p.move=null;
  if(f>=r.bound.until)morwenRelease(g);
 }
 if(g.currentGem()==='storm'&&(g.vortex||p.move?.wind||['spin','power','hyper','dragon'].includes(p.move?.id)))morwenWind(g);
 if(w.burn&&f>=w.burn.next){
  if(!g.options.heroHP)p.hp=Math.max(0,p.hp-p.max*.02);
  w.burn.next+=60;if(!--w.burn.left)w.burn=null;
 }
 if(w.cloud){
  if(f>=w.cloud.until)w.cloud=null;
  else if(Math.abs(p.x-w.cloud.x)<121&&p.y-w.cloud.y<65){
   if(!w.cloud.protected&&!guarding(g))r.blind=f+300;
  }else w.cloud.protected=false;
 }
 if(w.stun<=f)w.stun=0;
 if(w.exhaust<=f)w.exhaust=0;
 morwenPhase(e);morwenOrbs(g,e);if(!e.hp)return;
 w.close=d<140?w.close+1:0;
 if(dir!==e.face){if(++w.turn>=8){e.face=dir;w.turn=0;}}else w.turn=0;
 const safe=!r.possession&&!r.swing&&!r.hang&&!r.shadeHold&&!r.respawn&&!p.spiritFall&&!p.transform&&!(p.down>f&&p.down-f<=REACTION_RECOVERY)&&!g.cutscene&&e.x>=W&&e.x<=2*W;
 if((g.options.ai!=='idle'||w.combo)&&!w.move&&f>=w.next&&!w.stun&&!w.exhaust&&safe){
  const id=morwenChoose(g,e);if(id)morwenCast(g,e,id);
 }
 const k=w.move?.id,ground=morwenGround(r,e.x),before=e.x;
 if(!k&&!w.stun&&!w.exhaust&&g.options.ai!=='idle'){
  e.x=clamp(e.x+dir*(d<300?-1:d>520?1:0)*(w.slow>f?.96:1.6),W+74,2*W-74);
 }
 w.drift=e.x!==before;
 const sink=w.stun||w.exhaust||k==='drain'||k==='summon';
 const target=ground+(sink?0:k==='chapter'?120:k==='shift'&&w.move.high&&f-w.move.start>=58?110:70+6*Math.sin(f*Math.PI/45));
 e.y+=clamp(target-e.y,-7,5);
 morwenBook(e);if(w.move)morwenSpell(g,e);
}

function morwenDraw(c,key,i,x,y,width,height,flip=false){
 const m=morwenArt.manifest,img=morwenArt[key];if(!img)return;
 const def=m.moves[key]||m.projectiles[key], [cw,ch]=def.cell||m.cell;
 i=Math.max(0,Math.floor(i))%def.frames;
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.drawImage(img,i%def.cols*cw,Math.floor(i/def.cols)*ch,cw,ch,-width/2,-height/2,width,height);c.restore();
}
function morwenCel(g,e){
 const f=g.frame,w=e.morwen,a=w.move;
 if(!e.hp)return ['defeat',Math.min(13,(f-w.dead)/4)];
 if(w.stun)return ['stagger',(40-w.stun+f)*.3];
 if(w.exhaust)return ['exhausted',f/5];
 if(f-w.hurt<12&&!a)return ['hurt',f-w.hurt];
 if(!a){
  const b=w.recover,range=morwenArt.manifest?.moves[b?.pose]?.recover;
  if(range&&f-b.at<12)return [b.pose,range[0]+(f-b.at)/12*(range[1]-range[0]+1)];
  return [w.drift?'drift':'idle',f/7.5];
 }
 const age=f-a.start;
 if(a.id==='shift')return age<18?['out',age*12/18]:['in',(age-58)*12/16];
 if(a.id==='chapter')return ['forbidden',age/3];
 const def=morwenArt.manifest?.moves[a.pose],range=age<a.tell?def?.tell:def?.active;
 if(!range)return [a.pose,age/4];
 const t=age<a.tell?age/a.tell:((age-a.tell)%24)/24;
 return [a.pose,range[0]+(range[1]-range[0]+1)*t];
}
function paintMorwen(c,g,offset,e){
 const w=e.morwen,a=w.move,f=g.frame,t=f-(a?.start??f),u=f/3,x=e.x-offset,y=FLOOR-e.y;
 const b=w.book,bx=b.x-offset,by=FLOOR-b.y,ground=FLOOR-morwenGround(g.ruins,e.x);
 const draw=(key,X,Y,W,H,flip=false)=>morwenDraw(c,key,u,X,Y,W,H,flip);
 c.save();
 if(w.flame&&f-w.flame.at<20){
  const q=w.flame,dx=q.to-q.x,dy=q.y-q.h;
  c.save();c.translate(q.x-offset,FLOOR-q.y);c.rotate(Math.atan2(dy,dx));draw('beamFire',Math.hypot(dx,dy)/2,0,Math.hypot(dx,dy)*1.18,260);c.restore();
 }
 if(w.pickup&&f-w.dead>54){
  const xx=w.pickup.x-offset,yy=FLOOR-w.pickup.y+4*Math.sin(f*.08);
  moonGlow(c,xx,yy,43,'93,255,163',.86);c.fillStyle='#c2ffdf';c.fillRect(xx-4,yy-14,8,28);c.fillRect(xx-14,yy-4,28,8);
 }
 if(!w.hidden&&(e.hp||f-w.dead<56)){
  ellipse(c,x,ground,57,8,'#0a061890');
  if(w.phase>1||a?.id==='shift'||!e.hp)draw('cloud',x,y-18,232,118);
  const [key,index]=morwenCel(g,e),scale=REINA_STANDING_HEIGHT*1.1/244;
  morwenDraw(c,key,index,x,y-140*scale,360*scale,320*scale,e.face<0);
  const snapped=f-w.snap<24,closed=w.exhaust||!e.hp||snapped,chapter=a?.id==='chapter';
  const book=closed?'shut':chapter?a.crack>=e.max*.08?'cracked':'pages':a?'open':'float';
  const size=chapter?154:103;
  morwenDraw(c,book,closed?Math.min(11,snapped?(f-w.snap)/2:f-(w.dead??w.flash)):a?t/3:f/7,bx,by,size,size,e.face<0);
  if(a&&!closed&&MORWEN.breakable.includes(a.id)){
   // The ring fills as damage builds toward breaking the spell.
   const k=clamp(a.broken/(e.max*MORWEN.spellBreak),0,1),R=size*.62;
   c.save();c.lineCap='round';c.lineWidth=5;c.strokeStyle='#1a0b2ab0';
   c.beginPath();c.arc(bx,by,R,0,2*Math.PI);c.stroke();
   if(k>0){c.lineWidth=4;c.strokeStyle=k>.66?'#f3d8ff':'#b06cff';c.shadowColor='#c88bff';c.shadowBlur=10;
    c.beginPath();c.arc(bx,by,R,-Math.PI/2,-Math.PI/2+2*Math.PI*k);c.stroke();}
   c.restore();
  }
  if(snapped){
   c.save();c.globalCompositeOperation='lighter';const q=1-(f-w.snap)/24,l=c.createRadialGradient(bx,by,0,bx,by,90);
   l.addColorStop(0,`rgba(255,240,255,${q})`);l.addColorStop(.35,`rgba(186,106,255,${.8*q})`);l.addColorStop(1,'rgba(186,106,255,0)');
   c.fillStyle=l;c.fillRect(bx-90,by-90,180,180);c.restore();
  }
  if(a&&!closed){
   c.save();c.globalCompositeOperation='lighter';
   const color=MORWEN.colors[a.element||a.id]||'#ba6aff';
   const xx=bx+e.face*size*.15,yy=by+4;
   const l=c.createRadialGradient(xx,yy,0,xx,yy,34);
   l.addColorStop(0,'white');l.addColorStop(.2,color);l.addColorStop(1,color+'00');c.fillStyle=l;c.fillRect(xx-34,yy-34,68,68);
   c.restore();
  }
 }
 for(const q of w.orbs)draw(q.back?'flash':'orb',q.x-offset,FLOOR-q.y,50,50);
 for(const q of w.fx)draw(q.kind,q.x-offset,FLOOR-q.y,q.kind==='cloud'?178:112,116);
 if(w.cloud)draw('cloud',w.cloud.x-offset,FLOOR-w.cloud.y-35,340,131);
 if(a?.id==='beam'&&(a.aim||a.firing)){
  const el=a.element[0].toUpperCase()+a.element.slice(1),end=a.dir===1?W:0,Y=FLOOR-a.y;
  draw((a.aim?'aim':'beam')+el,(bx+end)/2,Y,Math.abs(end-bx)*1.18,a.firing?168:91);
  moonGlow(c,bx,Y,32,'224,188,255',.77);
  forestLine(c,[[bx,by],[bx,Y]],MORWEN.colors[a.element],a.firing?5:1);
 }
 if(a?.id==='bind'||a?.id==='summon')draw(a.id==='bind'?'sigil':'summonCircle',a.x-offset,FLOOR-morwenGround(g.ruins,a.x),204,60);
 if(a?.id==='drain'&&t>=a.tell){
  const dx=g.p.x-b.x,dy=b.y-g.p.y-86;
  c.save();c.translate(bx,by);c.rotate(Math.atan2(dy,dx));draw('tether',Math.hypot(dx,dy)/2,0,Math.hypot(dx,dy)*1.17,218);c.restore();
 }
 if(a?.id==='mist'&&t>=a.tell&&!a.cleared&&!(a.pause>f))draw('spray',x+a.dir*147,y-87,348,286,a.dir<0);
 if(a?.id==='chapter'){
  const size=96+2.35*t;
  draw('ring',x,y-78,size,size);
  for(let j=0;j<9;j++){
   const angle=f*.052+j*2*Math.PI/9;
   c.save();c.translate(x+Math.cos(angle)*size*.42,y-78+Math.sin(angle)*size*.36);c.rotate(angle);
   c.fillStyle='#f1dcf6';c.fillRect(-8,-12,16,24);c.fillStyle='#602672';
   for(let k=-8;k<9;k+=4)c.fillRect(-5,k,10,1);c.restore();
  }
 }
 if(f-w.flash<20){c.globalAlpha=.86*(1-(f-w.flash)/20);c.fillStyle='#eddbff';c.fillRect(0,0,W,H);draw('flash',x,y,935,830);}
 c.restore();
}
function morwenBoundPaint(c,g,offset){
 const r=g.ruins,p=g.p,f=g.frame,age=f-r.chainFree;
 if(!r.bound&&!(age<24))return false;
 const i=r.bound?Math.floor((f-r.bound.start)/4)%12:12+Math.floor(age/2);
 const asset=art[g.currentGem()]?.['stage23_bound_'+i];if(!asset)return false;
 sprite(c,asset,p.x-offset,FLOOR-p.y,p.face<0);
 if(r.bound)morwenDraw(c,'chains',f/3,p.x-offset,FLOOR-p.y-76,178,192);
 return true;
}
function morwenHUD(c,g){
 const r=g.ruins,e=r.morwen;if(!e)return;
 const w=e.morwen,f=g.frame;
 if(r.blind>f){
  const edge=c.createRadialGradient(560,315,163,560,315,570);edge.addColorStop(0,'#08051300');edge.addColorStop(1,'#08051359');
  c.fillStyle=edge;c.fillRect(0,0,W,H);
 }
 if(e.hp){
  round(c,358,12,404,72,8,'#130921e6');
  text(c,'MORWEN   ·   THE GRIMOIRE WITCH',560,32,15,'#f9ddff','center',true);
  bar(c,381,40,358,e.hp/e.max,'#d880ef');
  const a=w.move,desc=w.stun?'Staggered':w.exhaust?'Exhausted':a?.id==='chapter'&&a.crack>=e.max*.08?'Forbidden Chapter · Book cracked':a?.name??'Hover';
  text(c,'Phase '+w.phase+'   /   '+desc+(a?.element?' · '+a.element:''),560,70,14,'#ffeefa','center',true);
 }
 for(const [i,active] of [r.bound,r.blind>f].entries())if(active){
  const y=44+41*i;round(c,274,y-22,76,34,6,'#170722ed');
  c.save();c.translate(293,y-5);c.strokeStyle=i?'#d5a1ff':'#83ffd9';c.lineWidth=2;
  if(i){c.beginPath();c.ellipse(0,0,12,6,0,0,7);c.stroke();forestLine(c,[[-9,9],[9,-9]],'#d5a1ff',3);}
  else for(const s of [-1,1]){c.beginPath();c.ellipse(6*s,-4*s,7,4,-.7,.2,5.8);c.stroke();}
  c.restore();text(c,i?'Blind':'Bound',326,y,12,'white','center',true);
 }
 if(f-r.missAt<28)text(c,'MISS',g.p.x-W,FLOOR-g.p.y-190,19,'#bbb9c2','center',true);
 if(r.bound)text(c,'Tap attack or jump to break the chains',560,551,18,'#adffe4','center',true);
}
function morwenFlame(g){
 const e=g.ruins.morwen,p=g.p,w=e.morwen,f=g.frame;
 if(!e.hp||w.hidden||f<w.flameReady||Math.abs(e.x-p.x)>440||(e.x-p.x)*p.face<0||p.down>f||p.stagger>f)return false;
 w.flameReady=f+130;w.flame={x:p.x,y:p.y+90,to:e.x,h:e.y+85,at:f};
 g.sound?.('guardThud');
 if(!morwenBlindMiss(g,'Flame',{}))morwenHit(g,e,23,'Flame','fire',{projectile:true});
 return true;
}

function morwenSound(cue,t){
 if(cue==='morwenCharge'){
  const a=2*Math.PI*(72*t+31*t*t);
  return (.08+.16*t/3)*Math.min(1,t*10,(3-t)*24)*(Math.sin(a)+.5*Math.sin(a*1.503));
 }
 const n=fireRandom(Math.floor(t*5500))*2-1;
 if(cue==='morwenMiss')return .22*n*Math.sin(Math.PI*t/.16);
 return Math.min(1,t*65)*(1-t/.32)**2*(.25*Math.sin(6.283*(418*t-510*t*t))+.14*n);
}
// Offline copy for file: previews.
const MORWEN_LOCAL={"creature":"morwen","cell":[360,320],"centerX":180,"baseline":300,"idleHeight":244,"moves":{"idle":{"file":"idle.png","frames":12,"cols":6,"loop":true},"drift":{"file":"drift.png","frames":12,"cols":6,"loop":true},"cast":{"file":"cast.png","frames":12,"cols":6,"loop":false,"tell":[0,4],"active":[5,8],"recover":[9,11],"hit":5},"curse":{"file":"curse.png","frames":12,"cols":6,"loop":false,"tell":[0,4],"active":[5,8],"recover":[9,11],"hit":5},"summon":{"file":"summon.png","frames":14,"cols":6,"loop":false,"tell":[0,4],"active":[5,8],"recover":[9,13],"hit":5},"siphon":{"file":"siphon.png","frames":12,"cols":6,"loop":true,"tell":[0,4],"active":[5,8],"recover":[9,11],"hit":5},"mist":{"file":"mist.png","frames":12,"cols":6,"loop":false,"tell":[0,4],"active":[5,8],"recover":[9,11],"hit":5},"out":{"file":"out.png","frames":12,"cols":6,"loop":false,"airborne":[0,1,2,3,4,5,6,7,8,9,10,11]},"in":{"file":"in.png","frames":12,"cols":6,"loop":false,"airborne":[0,1,2,3,4,5,6,7,8,9,10,11]},"forbidden":{"file":"forbidden.png","frames":16,"cols":6,"loop":true},"exhausted":{"file":"exhausted.png","frames":12,"cols":6,"loop":true},"hurt":{"file":"hurt.png","frames":12,"cols":6,"loop":false},"stagger":{"file":"stagger.png","frames":12,"cols":6,"loop":false},"defeat":{"file":"defeat.png","frames":14,"cols":6,"loop":false,"airborne":[0,1,2,3,4,5,6,7,8,9,10,11,12,13]}},"projectiles":{"float":{"file":"float.png","frames":12,"cols":6,"cell":[176,176],"pivot":[88,88]},"open":{"file":"open.png","frames":12,"cols":6,"cell":[176,176],"pivot":[88,88]},"pages":{"file":"pages.png","frames":16,"cols":6,"cell":[176,176],"pivot":[88,88]},"cracked":{"file":"cracked.png","frames":12,"cols":6,"cell":[176,176],"pivot":[88,88]},"shut":{"file":"shut.png","frames":12,"cols":6,"cell":[176,176],"pivot":[88,88]},"aimFire":{"file":"aimFire.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"aimIce":{"file":"aimIce.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"aimStorm":{"file":"aimStorm.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"aimEarth":{"file":"aimEarth.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"beamFire":{"file":"beamFire.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"beamIce":{"file":"beamIce.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"beamStorm":{"file":"beamStorm.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"beamEarth":{"file":"beamEarth.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"orb":{"file":"orb.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"pop":{"file":"pop.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"summonCircle":{"file":"summonCircle.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"sigil":{"file":"sigil.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"chains":{"file":"chains.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"tether":{"file":"tether.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"spray":{"file":"spray.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"cloud":{"file":"cloud.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"ring":{"file":"ring.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]},"flash":{"file":"flash.png","frames":12,"cols":6,"cell":[256,256],"pivot":[128,128]}}};
