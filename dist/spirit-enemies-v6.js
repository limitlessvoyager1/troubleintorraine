const SPIRIT_VARIANTS=Object.freeze({
 fire:{name:'Fire Spirit',color:'255,121,59',combos:3,speed:.7,fade:240,element:'fire',weak:['ice'],tell:17,attack:'Fireball',damage:.06,flight:29,gap:21,energy:true},
 ice:{name:'Ice Spirit',color:'156,221,255',combos:3,speed:.7,fade:240,element:'ice',weak:['fire'],tell:19,attack:'Ice Shard Fan',damage:.05,flight:47,gap:25},
 storm:{name:'Storm Spirit',color:'227,244,99',combos:2,speed:1.3,fade:180,element:'lightning',weak:['earth'],tell:18,attack:'Lightning Bolt',damage:.07,flight:4,gap:40,energy:true},
 earth:{name:'Earth Spirit',color:'216,164,92',combos:4,speed:.6,fade:360,element:'earth',weak:['storm','wind','lightning'],tell:28,attack:'Stone Throw',damage:.12,flight:52,gap:40},
 hollow:{name:'Hollow Spirit',color:'223,232,231',combos:3,speed:.7,fade:240,element:'normal',weak:[],tell:20,attack:'Wisp Stream',damage:.03,flight:84,gap:6}
});
const SPIRIT_DIFFICULTY=Object.freeze({
 easy:{idle:.35,volley:1,possess:.18,drain:.06,energy:.10,tell:6,fade:120},
 normal:{idle:.20,volley:2,possess:.25,drain:.08,energy:.15,tell:0,fade:0},
 hard:{idle:.10,volley:3,possess:.30,drain:.10,energy:.20,tell:-4,fade:-60}
});
const SPIRIT={
 height:132,radius:29,spawn:30,decision:30,possessRange:215,shown:30,possessTell:26,lunge:10,miss:40,
 possessTime:100,reject:20,stun:50,rejectStun:60,possessCD:360,shared:180,
 drainTell:24,dash:12,drainRecovery:30,drainCD:300,
 slap:{tell:9,dash:8,recovery:17,cooldown:110,range:178,damage:.07},
 fadeOut:18,hidden:[30,60],fadeIn:20,arrival:20,
 lobRecovery:24,lobCD:150,trapRadius:82,patch:60,patchTick:10,patchDamage:.02,
 chill:90,chillSpeed:.7,freeze:24,freezeWindow:240,burst:24,shock:30,weatherTick:60,rainDamage:.03,fireHeal:.02,
 hitstun:10,chase:205,cap:4,tokens:2
};
const SPIRIT_WEIGHTS={
 far:[55,0,10,15,20],medium:[30,0,35,20,15],close:[0,45,10,30,15],
 recovery:[0,70,10,0,20],combo:[0,0,0,80,20],low:[50,10,25,15,0],
 matching:[10,15,60,15,0],opposite:[40,10,20,30,0]
};
const SPIRIT_HIT_LIFE={fire:46,ice:45,storm:30,earth:36,hollow:30};
function spiritShotGlow(s,frame){
 const m=s.move;
 if(m?.id!=='lob')return 0;
 const elapsed=frame-m.start-m.tell;
 const volley=Math.max(0,Math.floor(elapsed/s.spec.gap)+1);
 if(volley>=m.count)return 0;
 const remaining=volley*s.spec.gap-elapsed;
 return remaining<=8?reactionEase((9-remaining)/8):0;
}
const spiritForm=s=>s.type==='storm'?'storm':s.type;
const spiritAbsorbs=(s,element)=>s.type!=='hollow'&&(element===s.spec.element||
 s.type==='storm'&&['storm','wind','lightning'].includes(element));
const spiritUntouchable=(e,f)=>{
 const s=e.spirit,m=s?.move;
 return Boolean(e.morwen?.hidden||e.shade?.hidden||e.moonBoard||s&&(s.born+SPIRIT.spawn>f||s.inside||m?.id==='fade'&&f<m.end-6));
};
const spiritProfile=g=>SPIRIT_DIFFICULTY[g.options.spiritDifficulty]??SPIRIT_DIFFICULTY.normal;
const spiritBound=x=>clamp(x,W+45,ARENA_END-49);
const spiritGap=(g,e)=>Math.abs(e.x-g.p.x);
const spiritFeet=(g,x,y)=>{
 const local=x-W;
 return Math.max(-180,...(g.ruins?.solids(g)??[]).filter(s=>local>=s.left&&local<=s.right&&s.top<=y).map(s=>s.top));
};
function makeSpirit(g,type,x,y=93,lantern=null){
 if(!g.ruins?.moonveil&&ruinsSpiritAtlases[type])void loadRuinsSpiritArt(type);
 const spec=SPIRIT_VARIANTS[type];
 const max=spec.combos*HANAFUBUKI.reduce((sum,w)=>sum+w.damage,0);
 return {...freshActor(x,max,-1),kind:'spirit',flightHeight:SPIRIT.height,metalArmor:false,
  y,spirit:{type,spec,lantern,born:g.frame,decision:g.frame+SPIRIT.spawn+26,visible:g.frame+SPIRIT.spawn,
   ready:{},hits:[],state:'forming',first:true,nextWeather:g.frame+SPIRIT.weatherTick,home:y}};
}
function spiritEffect(g,kind,x,y,s,extras={}){
 g.fx('spirit-'+kind,x,y,{color:s?.spec.color??'222,235,236',life:28,...extras});
}
function spiritDamage(g,e,raw,force,dir,name,launch,element,source){
 if(e.morwen)return morwenHit(g,e,raw,name,element,source);
 if(e.moonBoard||e.shade?.hidden)return false;
 const s=e.spirit,f=g.frame;
 if(e.hp<=0)return false;
 const denji=source?.denji||/Denji Arashi/.test(name);
 if(denji&&s.move?.id==='fade'){s.move=null;s.visible=f;s.state='hurt';}
 if(spiritUntouchable(e,f))return false;
 if(source?.kurogane||/Kurogane Arashi/.test(name))element='normal';
 if((source?.earthKnock||source?.shockwave||/Quake|Ground Shockwave/.test(name))&&e.y-spiritFeet(g,e.x,e.y)>REINA_STANDING_HEIGHT)return false;
 const amount=Math.round(raw*(element==='normal'?.5:s.spec.weak.includes(element)?1.4:1)*100)/100;
 if(spiritAbsorbs(s,element)){
  const healed=Math.min(e.max-e.hp,amount);
  if(!g.options.trollHP)e.hp+=healed;
  s.absorb=f+12;spiritEffect(g,'absorb',e.x,e.y+85,s,{life:36});
  g.sound?.('spiritAbsorb');g.log(s.spec.name+' absorbed '+element,{who:'spirit',move:name,healed});return false;
 }
 if(g.ruins?.moonveil&&amount>0)g.fx('number',e.x,e.y+SPIRIT.height+20,{amount,which:'spirit',life:30});
 if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-amount)*100)/100);
 if(e.shade){if(g.ruins.shadeHold?.e===e)shadeFree(g);e.shade.move=null;e.shade.next=f+18;}
 if(e.hp<=0){
  s.death={at:f,ice:element==='ice'};s.move=null;
  spiritEffect(g,s.death.ice?'freezeDeath':'death',e.x,e.y+70,s,{life:s.death.ice?36:40});
  g.sound?.('spiritDeath');g.log(s.spec.name+' defeated',{who:'spirit',move:name,damage:amount});
  return true;
 }
 s.hurtAt=f;s.hits.push(f);s.hits=s.hits.filter(at=>f-at<=72);
 s.stun=Math.max(s.stun??0,f+SPIRIT.hitstun);
 s.move=null;s.state='hurt';s.push=clamp(force*.24,32,144)*dir;
 s.lift=Math.max(s.lift??0,Math.min(190,launch*.67));e.flash=f+8;
 e.down=0;e.reel=f+SPIRIT.hitstun;
 spiritEffect(g,'impact',e.x,e.y+72,s,{life:14});
 g.log(name+' · '+amount+' HP',{who:'spirit',move:name,damage:amount});
 return true;
}
function spiritTokens(g){
 return (g.ruins?.spirits??[]).reduce((sum,e)=>{
  const s=e.spirit,m=s.move?.id;
  return sum+(e.hp>0?(s.inside||m==='possess'?2:['drain','lob','slap'].includes(m)?1:0):0);
 },0);
}
function startSpiritMove(g,e,id,position='behind'){
 const s=e.spirit,p=g.p,f=g.frame,profile=spiritProfile(g),config=s.spec;
 if(!e.hp||!p.hp||s.move||s.inside||s.born+SPIRIT.spawn>f||s.stun>f||s.ready[id]>f||g.ruins.possession||g.ruins.respawn||g.ruins.protected>f)return false;
 if(s.first&&id!=='lob')return false;
 if(id==='possess'&&(spiritGap(g,e)>SPIRIT.possessRange||Math.abs(e.y-p.y)>155||f-s.visible<SPIRIT.shown||g.ruins.possessReady>f))return false;
 if(id==='slap'&&(spiritGap(g,e)>SPIRIT.slap.range||Math.abs(e.y-p.y)>105))return false;
 if(id==='fade'&&(s.last==='fade'||s.noFade>f||e.otatsuPull?.until>f||e.tatsumakiPulled?.until>f||e.tatsumakiCarry))return false;
 const cost=id==='fade'?0:id==='possess'?2:1,slots=g.guardCombatSlots();
 if(cost&&slots.active+cost>slots.limit)return false;
 const m=s.move={id,unblockable:id==='drain'||id==='possess',start:f,x:e.x,y:e.y,target:{x:p.x,y:p.y+70},hit:false,dir:Math.sign(p.x-e.x)||1};
 s.first=false;s.last=id;e.face=m.dir;
 if(id==='fade'){
  const vanish=SPIRIT.hidden[0]+Math.floor(Math.random()*(SPIRIT.hidden[1]-SPIRIT.hidden[0]+1));
  m.arrive=f+SPIRIT.fadeOut+vanish;m.end=m.arrive+SPIRIT.fadeIn;
  m.dest=position==='same'?e.x:position==='far'?spiritBound(p.x-m.dir*W*.55):spiritBound(p.x-p.face*140);
  m.toY=position==='same'?e.y:Math.max(p.y+40,48);
  s.ready.fade=f+Math.max(120,config.fade+profile.fade);
 }else if(id==='slap'){
  m.tell=SPIRIT.slap.tell;s.ready.slap=f+SPIRIT.slap.cooldown;
 }else{
  const rainBolt=s.type==='storm'&&id==='lob'&&s.rainCharge;
  m.tell=rainBolt?12:Math.max(id==='lob'?14:18,(id==='lob'?config.tell:id==='possess'?SPIRIT.possessTell:SPIRIT.drainTell)+profile.tell);
  if(rainBolt)s.rainCharge=false;
  if(id==='lob'){
   m.count=s.type==='fire'?(g.options.spiritDifficulty==='hard'?2+Number(Math.random()<.5):1+Number(profile.volley>1&&Math.random()<.5)):
    s.type==='storm'?1+Number(g.options.spiritDifficulty==='hard'):s.type==='hollow'?5:1;
   s.ready.lob=f+SPIRIT.lobCD-(s.type==='fire'?28:s.type==='ice'?16:0);
  }else if(id==='possess')s.ready.possess=f+SPIRIT.possessCD;
  else s.ready.drain=f+SPIRIT.drainCD;
 }
 g.sound?.('spirit'+({fade:'Fade',possess:'Possess',drain:'Drain',slap:'Charge',lob:'Charge'})[id]);
 return true;
}
function beginSpiritPossession(g,e){
 const s=e.spirit,p=g.p,f=g.frame,r=g.ruins;
 if(r.possession||r.possessReady>f||r.protected>f)return false;
 const rejected=s.type!=='hollow'&&g.currentGem()===spiritForm(s);
 r.release(g);r.possession={e,start:f,form:g.currentGem(),rejected,x:p.x,y:p.y,dir:Math.sign(e.x-p.x)||-e.face};
 s.inside=true;s.move=null;s.state=rejected?'rejected':'possessing';
 p.move=null;p.leap=null;p.speed=p.vy=p.recoil=0;
 g.chargeGesture=null;g.comboLink=null;g.cancelManipulation();g.releaseRingoSap();
 if(g.kugutsu)g.breakKugutsu();
 g.sound?.(rejected?'spiritRepel':'spiritEngulf');
 return true;
}
function tickSpiritPossession(g){
 const r=g.ruins,q=r.possession;
 if(!q)return false;
 const p=g.p,e=q.e,s=e.spirit,f=g.frame,age=f-q.start,ticks=q.rejected?SPIRIT.reject:SPIRIT.possessTime;
 p.x=q.x;p.speed=p.vy=p.recoil=0;
 const lift=q.rejected?0:42*reactionEase(clamp(age/14,0,1));
 p.y=q.y+lift;
 if(age<ticks)return true;
 r.possession=null;r.possessReady=f+SPIRIT.shared;
 s.inside=false;s.hurtAt=f;s.stun=f+(q.rejected?SPIRIT.rejectStun:SPIRIT.stun);s.state='hurt';s.visible=f;
 e.x=spiritBound(p.x+q.dir*(q.rejected?29:96));e.y=p.y+48;
 if(q.rejected){
  s.push=0;s.repel={from:e.x,to:spiritBound(p.x+q.dir*184),y:e.y,start:f};
  if(!g.options.trollHP)e.hp=Math.max(0,Math.round((e.hp-e.max*.10)*100)/100);
  if(!e.hp)s.death={at:f,ice:false};
 }else{
  if(!g.options.heroHP)p.hp=Math.max(0,Math.round((p.hp-p.max*spiritProfile(g).possess)*100)/100);
  p.spiritFall={start:f,form:q.form};
 }
 spiritEffect(g,q.rejected?'repel':'burst',p.x,p.y+74,s,{life:SPIRIT.burst,dir:q.dir,type:s.type});g.sound?.('spiritRepel');
 return true;
}
function launchSpiritProjectile(g,e,m,volley){
 const s=e.spirit,c=s.spec,p=g.p,r=g.ruins;
 const x=e.x+e.face*24,y=e.y+84,aim=m.target;
 if(s.type==='storm'){
  const d=Math.hypot(aim.x-x,aim.y-y)||1;
  r.bolts.push({e,x,y,vx:(aim.x-x)/d*W/4,vy:(aim.y-y)/d*W/4,life:4,trail:[],hit:false,dir:m.dir});
 }else if(s.type==='fire'||s.type==='earth'){
  if(volley) m.target={x:p.x,y:p.y+64};
  const to=m.target.x,ground=spiritFeet(g,to,m.target.y);
  const life=s.type==='earth'?clamp(Math.round(Math.abs(to-x)/9),36,c.flight):c.flight;
  r.shots.push({e,x,y,from:x,fromY:y,to,ground,age:0,life,arc:s.type==='fire'?83:52,dir:Math.sign(to-x)||m.dir});
 }else{
  const base=Math.atan2(aim.y-y,aim.x-x),fan=s.type==='ice'?[-.105,0,.105]:[0];
  for(const angle of fan){
    const speed=s.type==='ice'?15.5:7.8;
   r.shots.push({e,x,y,vx:Math.cos(base+angle)*speed,vy:Math.sin(base+angle)*speed,age:0,life:c.flight,dir:m.dir,cast:m,last:volley===4});
  }
 }
 g.sound?.('spiritShot');spiritEffect(g,'cast',x,y,s,{life:16});
}
function tickSpiritSlap(g,e,m,age){
 const s=e.spirit,p=g.p,f=g.frame,c=SPIRIT.slap,t=age-m.tell;
 if(t<0){s.state='slap tell';return;}
 if(t===0){
  const distance=clamp(Math.abs(p.x-m.x)-28,22,c.range-20);
  m.to=spiritBound(m.x+m.dir*distance);m.toY=p.y+13;g.sound?.('spiritRush');
 }
 if(t>=c.dash){
  s.state='slap recovery';
  if(t>=c.dash+c.recovery){s.move=null;s.decision=f+8;}
  return;
 }
 s.state='slap';
 const old=e.x+m.dir*25,oldY=e.y+68,u=(t+1)/c.dash;
 e.x=blendNumber(m.x,m.to,u);e.y=blendNumber(m.y,m.toY,u);
 const hand=e.x+m.dir*34,y=e.y+69,dx=hand-old,dy=y-oldY;
 if(t===2)spiritEffect(g,'slap',hand,y,s,{life:12,dir:m.dir});
 if(m.hit)return;
 const contact=p.move?.id==='dodge'?null:segmentBoxEntry(old,oldY,dx,dy,p.x-28,p.x+28,p.y+18,p.y+135);
 const cover=g.ruins.cover(g,old,oldY,dx,dy);
 if(cover!==null&&(contact===null||cover<=contact)){
  m.hit=true;m.to=e.x=old+dx*cover-m.dir*36;m.toY=e.y;
  spiritEffect(g,'impact',old+dx*cover,oldY+dy*cover,s,{life:12});return;
 }
 if(contact===null)return;
 m.hit=true;
 const name='Flying Slap',source={owner:e,projectileType:'physical'};
 if(isHanpatsu(p.move)&&hanpatsuActive(p.move,f)){g.blockHanpatsu(m.dir,name,'normal',source);s.stun=f+20;s.move=null;return;}
 if(g.applyDamage('hero',p.max*c.damage,140,m.dir,name,0,'normal',0,source)){
  p.ruinsFlinch={start:f,dir:m.dir,type:'slap'};
  spiritEffect(g,'impact',p.x,p.y+72,s,{life:12});
 }
}
function tickSpiritAction(g,e,m){

 const s=e.spirit,p=g.p,f=g.frame,a=f-m.start;
 if(m.id==='slap'){tickSpiritSlap(g,e,m,a);return;}
 if(m.id==='fade'){
  s.state=f<m.arrive?'fade out':'fade in';
  if(f===m.arrive-SPIRIT.arrival){
   spiritEffect(g,'arrival',m.dest,m.toY+53,s,{life:SPIRIT.arrival+SPIRIT.fadeIn});g.sound?.('spiritWhisper');
  }
  if(f>=m.arrive){e.x=m.dest;e.y=m.toY;}
  if(f>=m.end){s.move=null;s.visible=f-6;s.decision=f;s.afterFade=f+45;}
  return;
 }
 if(m.id==='lob'){
  const c=s.spec;
  s.state=a<m.tell?'wind-up':'ranged recovery';
  if((s.type==='storm'&&a<m.tell-5)||a===0)m.target={x:p.x,y:p.y+73};
  if(a>=m.tell&&(a-m.tell)%c.gap===0&&(a-m.tell)/c.gap<m.count)launchSpiritProjectile(g,e,m,(a-m.tell)/c.gap);
  if(a>=m.tell+(m.count-1)*c.gap+SPIRIT.lobRecovery)s.move=null;
  return;
 }
 if(a<m.tell){s.state=m.id==='possess'?'possession tell':'drain tell';return;}
 const length=m.id==='possess'?SPIRIT.lunge:SPIRIT.dash,t=a-m.tell;
 if(t===0){
  m.to=spiritBound(p.x+(m.id==='drain'?m.dir*REINA_STANDING_HEIGHT*.62:0));
  m.toY=p.y+(m.id==='possess'?12:0);g.sound?.('spiritRush');
 }
 if(t<length){
  s.state=m.id;
  const previous=e.x,u=(t+1)/length;
  e.x=blendNumber(m.x,m.to,u);e.y=blendNumber(m.y,m.toY,u);
  if(!m.hit&&Math.min(previous,e.x)<=p.x+50&&Math.max(previous,e.x)>=p.x-50&&
    e.y+108>p.y+20&&e.y+20<p.y+120){
   const hanpatsu=isHanpatsu(p.move)&&hanpatsuActive(p.move,f);
   const perfect=hanpatsu&&f-p.move.start<HANPATSU.startup+HANPATSU.perfect;
   if(m.id==='possess'){
    if(perfect){s.move=null;s.noFade=f+SPIRIT.miss;s.stun=f+SPIRIT.miss;s.push=-m.dir*190;
     spiritEffect(g,'break',e.x,e.y+83,s);g.sound?.('spiritRepel');return;}
    if(p.move?.id==='dodge'||p.down>f||p.hp<=0)return;
    m.hit=beginSpiritPossession(g,e);
   }else{
    m.hit=true;
    if(hanpatsu){g.blockHanpatsu(m.dir,'Life Drain','normal',e);s.move=null;s.stun=f+22;return;}
    if(p.move?.id==='dodge')return;
    const before=p.hp;
    g.applyDamage('hero',p.max*spiritProfile(g).drain,65,m.dir,'Life Drain',0,'normal',0,{owner:e,spiritDrain:true});
    if(p.hp<before||g.options.heroHP){
     e.hp=Math.min(e.max,e.hp+before-p.hp);const drained=spiritProfile(g).energy;
     if(Number.isFinite(g.gem.limit))g.gem.begun-=Math.round(g.gem.limit*drained);
     if(g.currentGem()==='storm')p.stormEnergy=Math.max(0,p.stormEnergy-100*drained);
     if(g.currentGem()==='ice')p.iceEnergy=Math.max(0,p.iceEnergy-USUGORI.capacity*drained);
     spiritEffect(g,'drain',p.x,p.y+80,s,{to:e.x,toY:e.y+80,life:34});
    }
   }
  }
  return;
 }
 s.state='recovery';
 const recovery=m.id==='possess'?SPIRIT.miss:SPIRIT.drainRecovery;
 if(t===length){s.noFade=f+recovery+24;s.decision=f+recovery;}
 if(t>=length+recovery)s.move=null;
}
function updateSpirit(g,e){
 if(e.morwen)return;
 if(e.moonBoard&&moonBoardUpdate(g,e))return;
 const s=e.spirit,p=g.p,f=g.frame;
 if(s.death){
  if(!s.dropped&&f>=s.death.at+(s.death.ice?36:40)){
   s.dropped=true;g.ruins.energyOrbs.push({x:e.x,y:spiritFeet(g,e.x,e.y)+35,value:s.death.ice?.21:.15});
  }
  return;
 }
 if(e.shade){shadeUpdate(g,e);return;}
 if(!e.hp||s.inside||s.born+SPIRIT.spawn>f)return;
 // These actors never use the grounded knockdown, grabbing or ledge routines.
 e.down=0;e.vy=e.recoil=0;
 const shaft=g.ruins.areaInfo.rain?.some(x=>Math.abs(x-(e.x-W))<50);
 const pit=g.ruins.areaInfo.fire;
 const flameJob=g.ruins.jobs.find(t=>t.kind==='flame'&&f>=t.start+t.delay&&f<t.start+t.delay+60
  &&e.x-W>t.from-128&&e.x-W<t.from&&Math.abs(e.y-t.y)<105);
 const inFire=Boolean(pit&&e.x-W>pit[0]&&e.x-W<pit[1]&&e.y-pit[2]<129||flameJob);
 if(s.type==='storm'&&shaft)s.rainCharge=true;
 if(f>=s.nextWeather){
  s.nextWeather=f+SPIRIT.weatherTick;
  if(s.type==='fire'&&shaft||s.type==='ice'&&inFire){
   if(!g.options.trollHP)e.hp=Math.max(0,e.hp-e.max*SPIRIT.rainDamage);
   spiritEffect(g,'steam',e.x,e.y+75,s);
   if(!e.hp){s.death={at:f,ice:false};g.sound?.('spiritDeath');return;}
  }else if(s.type==='fire'&&inFire)e.hp=Math.min(e.max,e.hp+e.max*SPIRIT.fireHeal);
 }
 if(s.repel){
  const u=clamp((f-s.repel.start)/14,0,1);
  e.x=blendNumber(s.repel.from,s.repel.to,1-(1-u)**3);e.y=s.repel.y+Math.sin(Math.PI*u)*31;
  if(u===1)s.repel=null;
 }
 if(s.push){e.x=spiritBound(e.x+s.push*DT);s.push*=.83;}
 if(s.lift){e.y+=s.lift*DT;s.lift*=.86;}
 if(s.stun>f||e.stagger>f||e.jiraiStun?.end>f||e.denjiHalt?.until>f){
  s.state='hurt';return;
 }
 if(ruinsSpiritAtlases[s.type])s.gliding=false;
 if(g.options.ai==='idle'&&!s.move||g.ruins.possession){s.state='drift';return;}
 if(s.move){tickSpiritAction(g,e,s.move);return;}
 const gap=spiritGap(g,e),sign=Math.sign(p.x-e.x)||1,form=g.currentGem();
 if(f>=s.decision){
  s.decision=f+SPIRIT.decision;
  if(Math.random()>=spiritProfile(g).idle){
   const combo=s.hits.filter(at=>f-at<=72).length>=3,close=gap<SPIRIT.possessRange;
   const injured=e.hp<e.max*.30,recovery=close&&phase(p.move,f).state==='Recovery';
   if(close&&!s.first&&Math.random()<(recovery?.64:.42)&&startSpiritMove(g,e,'slap'))return;
   const same=spiritAbsorbs(s,form),opposite=s.spec.weak.includes(form);
   const weights=SPIRIT_WEIGHTS[combo?'combo':recovery?'recovery':same?'matching':opposite?'opposite':
    injured?'low':close?'close':gap>W*.5?'far':'medium'];
   const ids=['lob','possess','drain','fade','drift'];
   let roll=Math.random()*100;
   for(const [i,id] of ids.entries()){
    if((roll-=weights[i])>=0)continue;
    if(id==='drift')break;
    const selected=s.first?'lob':s.afterFade>f&&gap<W*.48&&Math.random()<.42?'drain':id;
    if(startSpiritMove(g,e,selected,combo||close&&!opposite?'same':injured||opposite?'far':'behind'))return;
    break;
   }
  }
 }
 const home=clamp(p.y+45+Math.sin(f*.022+s.home)*70+Math.sin(f*.011+s.home)*67,-132,304);
 const keep=Math.abs(gap-(s.spec.weak.includes(form)?415:s.type==='earth'?258:324));
 const toward=s.type==='ice'&&inFire?-1:gap<215?-1:gap>328?1:0;
 const aimX=s.type==='fire'&&pit&&e.hp<e.max*.45&&form!=='ice'?W+(pit[0]+pit[1])/2:e.x+sign*toward*SPIRIT.chase*s.spec.speed;
 if(!(e.tatsumakiPulled?.until>f||e.otatsuPull?.until>f||e.tatsumakiCarry)){
  if(ruinsSpiritAtlases[s.type])s.gliding=!!toward;
  e.x=spiritBound(e.x+clamp(aimX-e.x,-SPIRIT.chase*s.spec.speed,SPIRIT.chase*s.spec.speed)*DT*(keep>35?1:.64));
  e.y=blendNumber(e.y,home,.035*s.spec.speed);
 }
 e.face=sign;s.state='drift';
}
function spiritPlayerHit(g,e,name,damage,dir,force=0,shot={}){
 const s=e.spirit,p=g.p,f=g.frame,c=s.spec;
 if(g.ruins.respawn||g.ruins.protected>f||g.ruins.possession||p.spiritFall||p.hp<=0)return false;
 const source={...shot,owner:e,projectileType:c.energy?'energy':'physical',spiritNoFlinch:s.type==='hollow'&&!shot.last};
 if(isHanpatsu(p.move)&&hanpatsuActive(p.move,f)&&g.blockHanpatsu(dir,name,c.element,source))return true;
 // Reina's own element now does half damage in battle; applyDamage handles that.
 const hp=p.hp,previous=p.stagger;
 const hit=g.applyDamage('hero',p.max*damage,force,dir,name,0,c.element,0,source);
 // A matching form takes the half damage, but not the element's residue, chill, freeze or shock.
 const resisted=s.type!=='hollow'&&typeof ruinsElement!=='undefined'&&!!g.currentGem&&!!ruinsElement[g.currentGem()]?.includes(c.element);
 if(hit&&!resisted&&(p.hp<hp||p.stagger>previous)){
  (p.spiritResidue??={})[s.type]={start:f,end:f+SPIRIT_HIT_LIFE[s.type],dir,color:s.spec.color};
  p.ruinsFlinch={start:f,dir,type:s.type};
  if(s.type==='ice'){
   if(p.spiritIceBuild>f&&(!shot.cast||p.spiritIceCast!==shot.cast)){
    g.ruins.release(g);g.chargeGesture=null;g.comboLink=null;
    p.spiritFrozen=f+SPIRIT.freeze;p.move=null;p.leap=null;p.speed=p.recoil=0;
    p.stagger=Math.max(p.stagger,p.spiritFrozen);
    spiritEffect(g,'freezeDeath',p.x,p.y+62,s,{life:SPIRIT.freeze});
    p.spiritIceBuild=0;
   }else if(!shot.cast||p.spiritIceCast!==shot.cast)p.spiritIceBuild=f+SPIRIT.freezeWindow;
   p.spiritIceCast=shot.cast;p.spiritChill=f+SPIRIT.chill;
  }
  if(s.type==='storm')p.stagger=Math.max(p.stagger,f+SPIRIT.shock);
  if(s.type==='hollow'&&!shot.last)p.stagger=previous;
 }
 return hit;
}
function spiritProjectileCounter(g,q){
 const type=q.e.spirit.type,p=g.p,f=g.frame;
 const beats=(form,strong)=>type==='hollow'||type==='fire'&&form==='ice'||type==='ice'&&form==='fire'||type==='earth'&&strong;
 const m=p.move,w=m?.def.windows?.find(w=>f-m.start>=w.first&&f-m.start<=w.last);
 if(w&&beats(m.form,w.force>=400||w.damage>=22)&&
    (q.x-p.x)*m.dir>=-17&&(q.x-p.x)*m.dir<=w.reach+16&&q.y>=p.y-7&&q.y<=p.y+w.height+18)return true;
 return g.projectiles.some(b=>!b.hostile&&b.life>0&&beats(b.form??b.element,(b.force??0)>=400||b.charged)&&
  Math.abs(q.x-b.x)<=22+(b.radius??0)&&Math.abs(q.y-b.y)<=21+(b.height??0));
}
function updateSpiritProjectiles(g){
 const r=g.ruins,p=g.p,f=g.frame;
 r.shots=r.shots.filter(q=>{
  const s=q.e.spirit,c=s.spec,old=q.x,oldY=q.y;
  q.prevX=old;q.prevY=oldY;
  if(spiritProjectileCounter(g,q)){
   spiritEffect(g,'steam',q.x,q.y,s);g.sound?.('spiritRepel');return false;
  }
  const shield=isHanpatsu(p.move)&&hanpatsuActive(p.move,f),reach=shield?64:24;
  if(s.type==='hollow'){
   const d=Math.hypot(p.x-q.x,p.y+64-q.y)||1;
   q.vx=blendNumber(q.vx,(p.x-q.x)/d*7.8,.019);
   q.vy=blendNumber(q.vy,(p.y+64-q.y)/d*7.8,.019);
   const wave=(Math.sin((q.age+1)*.31)-Math.sin(q.age*.31))*17;
   q.x+=q.vx-q.vy/7.8*wave;q.y+=q.vy+q.vx/7.8*wave;
  }else if(!q.arc){q.x+=q.vx;q.y+=q.vy;}
  if(q.arc){
   const u=clamp(++q.age/q.life,0,1);
   q.x=blendNumber(q.from,q.to,u);q.y=blendNumber(q.fromY,q.ground,u)+Math.sin(Math.PI*u)*q.arc;
   const contact=segmentBoxEntry(old,oldY,q.x-old,q.y-oldY,p.x-reach,p.x+reach,p.y+10,p.y+145);
   const cover=r.cover(g,old,oldY,q.x-old,q.y-oldY);
   if(contact!==null&&(cover===null||contact<cover)&&spiritPlayerHit(g,q.e,c.attack,c.damage,q.dir,s.type==='earth'?540:90,q))return false;
   if(cover!==null&&u<1){spiritEffect(g,s.type==='fire'?'blast':'rubble',q.x,q.y,s);return false;}
   if(u<1)return true;
   const fire=s.type==='fire';
   r.patches.push({e:q.e,x:q.x,y:q.ground,end:f+SPIRIT.patch,fire,next:f+SPIRIT.patchTick});
   spiritEffect(g,fire?'blast':'rubble',q.x,q.ground+12,s,{life:38});g.sound?.('spiritImpact');
   if(Math.abs(q.x-p.x)<SPIRIT.trapRadius&&Math.abs(p.y-q.ground)<81)
    spiritPlayerHit(g,q.e,c.attack,c.damage,q.dir,fire?95:540,q);
   return false;
  }
  const cover=s.type==='ice'?r.cover(g,old,oldY,q.x-old,q.y-oldY):null;
  const hit=segmentBoxEntry(old,oldY,q.x-old,q.y-oldY,p.x-reach,p.x+reach,p.y+10,p.y+141);
  if(hit!==null&&(cover===null||hit<cover)){spiritPlayerHit(g,q.e,c.attack,c.damage,q.dir,s.type==='hollow'&&!q.last?0:64,q);return false;}
  if(cover!==null){spiritEffect(g,'steam',q.x,q.y,s);return false;}
  return ++q.age<q.life&&q.x>W&&q.x<ARENA_END&&q.y> -210&&q.y<480;
 });
 r.bolts=r.bolts.filter(q=>{
  q.trail.push([q.x,q.y]);q.x+=q.vx;q.y+=q.vy;
  const [x,y]=q.trail.at(-1),charge=isHanpatsu(p.move)&&hanpatsuActive(p.move,f);
  const reach=charge?66:23;
  if(!q.hit&&q.life>0&&segmentBoxEntry(x,y,q.vx,q.vy,p.x-reach,p.x+reach,p.y+10,p.y+145)!==null){
   q.hit=true;spiritPlayerHit(g,q.e,q.e.spirit.spec.attack,q.e.spirit.spec.damage,q.dir,75,q);
   if(charge){q.x=p.x-q.dir*reach;q.y=p.y+73;q.vx=q.vy=0;}
  }
  return --q.life> -5;
 });
 r.patches=r.patches.filter(q=>{
  if(q.end<=f)return false;
  if(q.fire&&f>=q.next){
   q.next+=SPIRIT.patchTick;
   if(Math.abs(p.x-q.x)<55&&Math.abs(p.y-q.y)<29&&!r.possession&&!r.respawn&&r.protected<=f&&!g.options.heroHP)
    p.hp=Math.max(0,Math.round((p.hp-p.max*SPIRIT.patchDamage*(r.immune(g,'fire',undefined,true)?HERO_ELEMENT_RESIST:1))*100)/100);
  }
  return true;
 });
 r.energyOrbs=r.energyOrbs.filter(q=>{
  if(Math.abs(p.x-q.x)>39||Math.abs(p.y+47-q.y)>82)return true;
  if(Number.isFinite(g.gem.limit))g.gem.begun=Math.min(f,g.gem.begun+Math.round(g.gem.limit*q.value));
  p.iceEnergy=Math.min(USUGORI.capacity,p.iceEnergy+USUGORI.capacity*q.value);
  p.stormEnergy=Math.min(100,p.stormEnergy+100*q.value);
  g.sound?.('spiritAbsorb');return false;
 });
}
function spiritLantern(g,type,x,y,delay=0){
 return {type,x:W+x,y,at:g.frame+delay,spent:false,broken:false};
}
function tickSpiritLanterns(g){
 const r=g.ruins,p=g.p,f=g.frame,m=p.move;
 const window=m?.def.windows?.find(w=>f-m.start>=w.first&&f-m.start<=w.last);
 for(const l of r.lanterns){
  if(l.broken)continue;
  if(window&&(l.x-p.x)*m.dir>=-21&&(l.x-p.x)*m.dir<=window.reach+18&&Math.abs(p.y-l.y)<70){
   l.broken=true;spiritEffect(g,'rubble',l.x,l.y+23,null);g.sound?.('ruinsSlab');continue;
  }
  if(l.spent||f<l.at||g.options.ai==='idle'||g.ruins.possession||g.ruins.respawn)continue;
  const signed=l.x-p.x;
  if(signed<W/3||signed>W*.78)continue;
  if(r.spirits.filter(e=>e.hp>0).length>=SPIRIT.cap)continue;
  l.spent=true;
  const actor=makeSpirit(g,l.type,l.x,l.y+41,l);
  r.spirits.push(actor);
  spiritEffect(g,'arrival',actor.x,actor.y+55,actor.spirit,{life:SPIRIT.spawn});g.sound?.('spiritWhisper');
 }
}
function setupRuinsSpirits(g,r,index){
 r.spirits=[];r.shots=[];r.bolts=[];r.patches=[];r.lanterns=[];r.energyOrbs=[];
 r.possession=null;r.possessReady=0;
 const practice=r.test?g.options.spiritPractice:'';
 if(practice&&practice!=='story'){
  const types=practice==='mixed'?['fire','ice','storm','hollow']:[practice];
  for(const [i,type] of types.entries())if(SPIRIT_VARIANTS[type])r.spirits.push(makeSpirit(g,type,W+486+i*132,53+i%2*72));
  return;
 }
 // Story runs draw each elemental lantern's spirit at random; the hollow lantern stays hollow.
 const pick=type=>g.options.spiritMix==='random'&&type!=='hollow'?['fire','ice','storm','earth'][Math.floor(Math.random()*4)]:type;
 const lantern=(type,...rest)=>spiritLantern(g,pick(type),...rest);
 if(index===5)r.lanterns=[lantern('fire',817,0)];
 if(index===7)r.lanterns=[lantern('fire',631,-52),lantern('earth',813,-52,140)];
 if(index===9)r.lanterns=[lantern('ice',664,-138),lantern('storm',966,-137,180)];
 if(index===11)r.lanterns=[lantern('hollow',889,0,230)];
}
function spiritDifficultyText(g){
 const r=g.ruins;
 return r.spirits.filter(e=>e.hp>0).map(e=>{
  const s=e.spirit,fade=s.move?.id==='fade'?' · fade x '+Math.round(s.move.dest-W):'';
  const cd=Object.entries(s.ready).map(([k,v])=>k+' '+Math.max(0,Math.ceil((v-g.frame)/60))+'s').join(' / ');
  return s.spec.name+' · '+s.state+fade+(cd?' · '+cd:'');
 });
}
const hollowAtlas={},earthSpiritAtlas={},fireSpiritAtlas={},iceSpiritAtlas={},stormSpiritAtlas={};
const ruinsSpiritAtlases={hollow:hollowAtlas,earth:earthSpiritAtlas,fire:fireSpiritAtlas,ice:iceSpiritAtlas,storm:stormSpiritAtlas};
function loadHollowArt(){return loadRuinsSpiritArt('hollow');}
function loadRuinsSpiritArt(type){
 const atlas=ruinsSpiritAtlases[type];
 if(typeof Image==='undefined'||typeof fetch==='undefined')return;
 if(atlas.loading)return atlas.loading;
 const base='assets/'+type+'-spirit/';
 atlas.loading=(async()=>{
  const r=await fetch(base+'manifest.json');
  if(!r.ok)throw Error(type+' spirit manifest');
  const manifest=await r.json();
  const sheets=await Promise.all(Object.entries(manifest.moves).map(async ([name,m])=>{
   const image=await loadImage(base+m.file);
   if(image.width!==manifest.cell[0]*m.cols||image.height!==manifest.cell[1]*Math.ceil(m.frames/m.cols))throw Error(m.file);
   return [name,image];
  }));
  Object.assign(atlas,{manifest,images:Object.fromEntries(sheets)});
 })().catch(error=>{
  atlas.loading=null;
  console.warn('Using the static '+type+' spirit until the atlas is available',error);
 });
 return atlas.loading;
}
// A second bolt uses the original locked target. Start its draw after recovery.
function stormRedraw(s,m,age){
 if(s.type!=='storm'||m?.id!=='lob'||m.count<2)return -1;
 const u=age-m.tell;
 return u>=SPIRIT.lobRecovery&&u<s.spec.gap?u-SPIRIT.lobRecovery:-1;
}
function hollowDrawing(g,s){return ruinsSpiritDrawing(g,s,hollowAtlas);}
function ruinsSpiritDrawing(g,s,atlas=ruinsSpiritAtlases[s.type]){
 const f=g.frame,m=s.move,age=f-s.born,moves=atlas.manifest.moves;
 function span(name,time,duration,range=[0,moves[name].frames-1]){
  const [lo,hi]=range;
  const i=lo+Math.min(hi-lo,Math.floor(Math.max(0,time)*(hi-lo+1)/duration));
  return {name,i};
 }
 if(s.death)return span('defeat',f-s.death.at,36);
 if(age<SPIRIT.spawn)return span('form',age,SPIRIT.spawn);
 if(s.stun>f||s.state==='hurt'&&!m)return span('hurt',f-(s.hurtAt??s.stun-SPIRIT.hitstun),SPIRIT.hitstun);
 if(!m){
  const name=s.gliding?'drift':'idle',ticks=name==='idle'?5:3;
  return span(name,age%(moves[name].frames*ticks),moves[name].frames*ticks);
 }
 const t=f-m.start;
 if(m.id==='fade')return f<m.arrive?span('fade',t,SPIRIT.fadeOut):span('form',f-m.arrive,SPIRIT.fadeIn);
 const key=m.id,move=moves[key],u=t-m.tell;
 if(u<0)return span(key,t,m.tell,move.tell);
 if(key==='lob'){
  if(s.type==='storm'){
   const redraw=stormRedraw(s,m,t);
   if(redraw>=0)return span(key,redraw,s.spec.gap-SPIRIT.lobRecovery,move.tell);
   const elapsed=u%s.spec.gap;
   return elapsed<4?span(key,elapsed,4,move.active):span(key,elapsed-4,SPIRIT.lobRecovery-4,move.recover);
  }
  if(s.type==='earth'||s.type==='ice'){
   // One release for a rock or the entire three-shard fan.
   return u<8?span(key,u,8,move.active):span(key,u-8,SPIRIT.lobRecovery-8,move.recover);
  }
  if(s.type==='fire'){
   // Arm extension begins at each actual fireball birth. Rebuild the flame between shots.
   const gap=s.spec.gap,last=(m.count-1)*gap;
   const elapsed=u<last?u%gap:u-last;
   if(elapsed<7)return span(key,elapsed,7,move.active);
   if(u<last)return elapsed<14?span(key,elapsed-7,7,move.recover):span(key,elapsed-14,gap-14,move.tell);
   return span(key,elapsed-7,SPIRIT.lobRecovery-7,move.recover);
  }
  // Alternate recoil and extension for all five pulses, including the last release.
  const last=(m.count-1)*s.spec.gap;
  if(u<last+3)return {name:key,i:Math.min(move.active[1],move.active[0]+Math.floor(2*u/s.spec.gap))};
  return span(key,u-last-3,SPIRIT.lobRecovery-3,move.recover);
 }
 const [active,recovery]=key==='slap'?[SPIRIT.slap.dash,SPIRIT.slap.recovery]:
  key==='drain'?[SPIRIT.dash,SPIRIT.drainRecovery]:[SPIRIT.lunge,SPIRIT.miss];
 return u<active?span(key,u,active,move.active):span(key,u-active,recovery,move.recover);
}
function hollowSpiritFrame(g,s){
 return s.type==='hollow'?ruinsSpiritFrame(g,s):null;
}
function ruinsSpiritFrame(g,s){
 const atlas=ruinsSpiritAtlases[s.type];
 if(!atlas?.manifest||g.ruins?.moonveil)return null;
 const {cell:[cellW,cellH],centerX,baseline,idleHeight,moves}=atlas.manifest;
 const {name,i}=ruinsSpiritDrawing(g,s),{cols,loop,frames}=moves[name];
 const prev=i?i-1:loop?frames-1:0;
 return {name,i,image:atlas.images[name],cellW,cellH,centerX,baseline,scale:SPIRIT.height/idleHeight,
  sx:i%cols*cellW,sy:Math.floor(i/cols)*cellH,previousX:prev%cols*cellW,previousY:Math.floor(prev/cols)*cellH,
  mix:loop&&(g.frame-s.born)%(name==='idle'?5:3)===0?.18:0};
}
function paintSpirit(c,g,offset,e){
 if(e.morwen)return paintMorwen(c,g,offset,e);
 if(e.shade)return paintShade(c,g,offset,e);
 const s=e.spirit,m=s.move,f=g.frame,v=g.visualFrame,age=f-s.born;
 if(s.inside||age<0)return;
 const x=e.x-offset,y=FLOOR-e.y,bob=Math.sin(v*.105+e.x*.02)*4;
 const ruinsFrame=ruinsSpiritFrame(g,s);
 const spriteFrame=g.ruins?.moonveil?moonSpiritFrame(g,s):ruinsFrame;
 const image=spriteFrame?.image??art.spirit?.[s.type]?.image;
 if(!image)return;
 if(s.death&&f-s.death.at>=(spriteFrame?36:20))return;
 let opacity=clamp(age/SPIRIT.spawn,0,1)*(spriteFrame?1:e.hp/e.max<.25?.49:e.hp/e.max<.5?.71:.93);
 const moveAge=m?f-m.start:0;
 if(m?.id==='fade'){
  if(f<m.arrive&&moveAge>=SPIRIT.fadeOut)return;
  opacity*=f<m.arrive?1-moveAge/SPIRIT.fadeOut:clamp((f-m.arrive)/SPIRIT.fadeIn,0,1);
 }
 const telling=m&&m.tell>moveAge,forward=telling&&m.id==='possess'?8*Math.sin(moveAge/m.tell*Math.PI/2):0;
 const width=spriteFrame?spriteFrame.cellW*spriteFrame.scale:SPIRIT.height*image.width/image.height,charge=spiritShotGlow(s,f);
 c.save();c.translate(x+e.face*forward,y+bob);
 const glow=c.createRadialGradient(0,-82,2,0,-72,101);
 glow.addColorStop(0,rgb(s.spec.color,(.20+charge*.66)*opacity));
 glow.addColorStop(.52,rgb(s.spec.color,charge*.21));glow.addColorStop(1,rgb(s.spec.color,0));
 ellipse(c,0,-72,98,105,glow);
 c.scale(e.face,1);
 c.rotate(ruinsFrame?.image?Math.sin(v*.081+e.x)*.026:m?.id==='slap'?(telling?-.19:.31):telling&&m.id==='drain'?-.11:m?.id==='possess'&&!telling?.12:Math.sin(v*.081+e.x)*.026);
 c.globalAlpha=opacity;
 // On Frostspire's snow a pale ice spirit nearly vanishes, so it gets a dark outline there.
 const outline=g.ruins?.frost?'drop-shadow(0 0 3px rgba(6,20,52,.95)) drop-shadow(0 0 9px rgba(18,54,130,.85)) ':'';
 if(outline)c.filter=outline+'brightness(1.08)';
 if(s.death?.ice)c.filter=outline+'grayscale(.45) brightness(1.65) saturate(.5)';
 else if(s.absorb>f)c.filter=outline+'brightness(1.78)';
 else if(telling&&m.id==='drain')c.filter=outline+'grayscale(1) brightness(1.65)';
 else if(telling&&m.id==='possess')c.filter=outline+'brightness(1.58)';
 else if(charge)c.filter=outline+'brightness('+(1+charge*1.25)+') saturate('+(1+charge*.52)+')';
 else if(e.flash>f)c.filter=outline+'brightness(1.37)';
 const stretch=ruinsFrame?1+.013*Math.sin(v*.11):m?.id==='slap'?(telling?.88:moveAge<m.tell+SPIRIT.slap.dash?1.18:1):telling&&m.id==='possess'?1+moveAge/m.tell*.22:1;
 if(s.death&&!s.death.ice&&!spriteFrame){const u=1-(f-s.death.at)/24;c.scale(u,u);}
 if(charge){c.shadowColor=rgb(s.spec.color,charge);c.shadowBlur=8+charge*25;}
 // Frostspire: a deep-blue body pass behind the wispy art so the spirit reads against bright snow.
 if(g.ruins?.frost){const keep=[c.filter,c.globalAlpha,c.shadowBlur];c.filter='brightness(.2) saturate(2.2)';c.globalAlpha=Math.min(1,opacity*1.15);c.shadowBlur=0;
  for(const k of [1.06,1]){c.save();c.scale(k,k);if(spriteFrame){const {sx,sy,cellW,cellH,scale,baseline,centerX}=spriteFrame;c.drawImage(image,sx,sy,cellW,cellH,-centerX*scale*stretch,-baseline*scale,width*stretch,cellH*scale);}else c.drawImage(image,-width*.50*stretch,-SPIRIT.height,width*stretch,SPIRIT.height);c.restore();}
  [c.filter,c.globalAlpha,c.shadowBlur]=keep;}
 if(spriteFrame){
  const {sx,sy,previousX,previousY,mix,cellW,cellH,scale,baseline,centerX}=spriteFrame;
  const draw=(fx,fy)=>c.drawImage(image,fx,fy,cellW,cellH,-centerX*scale*stretch,-baseline*scale,width*stretch,cellH*scale);
  // One game tick of overlap softens the cel change without making
  // the fully spawned figure translucent again.
  if(mix){c.globalAlpha=opacity*mix;draw(previousX,previousY);c.globalAlpha=opacity*(1-mix*.5);}
  draw(sx,sy);
 }
 else c.drawImage(image,-width*.50*stretch,-SPIRIT.height,width*stretch,SPIRIT.height);
 c.restore();
 if(charge){
  const hx=x+e.face*24,hy=y-84;
  const core=c.createRadialGradient(hx,hy,0,hx,hy,10+charge*34);
  core.addColorStop(0,rgb('255,253,237',charge*.93));core.addColorStop(.28,rgb(s.spec.color,charge*.81));core.addColorStop(1,rgb(s.spec.color,0));
  ellipse(c,hx,hy,42,38,core);
 }
 if(!g.ruins?.moonveil&&!s.death&&(!m||m.id!=='fade')&&age>=SPIRIT.spawn&&age<SPIRIT.spawn+115){
  const visibility=clamp((SPIRIT.spawn+115-age)/24,0,1);
  text(c,s.spec.name,x,y-SPIRIT.height-12,11,rgb('243,235,216',visibility*.96),'center',true);
 }
 for(let i=0;i<11;i++){
  const u=(v+i*13)%57/57,drift=Math.sin(i*2.15+v*.11);
  ellipse(c,x+drift*(18+43*u)-e.face*u*27,y-49+u*31,1.1+i%3*.45,.8+i%2*.6,rgb(s.spec.color,opacity*(1-u)*.74));
 }
 const redraw=ruinsFrame?stormRedraw(s,m,moveAge):-1;
 if((telling&&m.id==='lob')||redraw>=0){
  const q=redraw>=0?redraw/(s.spec.gap-SPIRIT.lobRecovery):moveAge/m.tell;
  if(s.type==='storm'){
   const aim=m.target,targetX=aim.x-offset,targetY=FLOOR-aim.y;
   stroke(c,x+e.face*24,y-82,targetX,targetY,rgb('241,249,129',q>.66?.88:.41),q>.66?2:1);
   ellipse(c,targetX,targetY,6,6,rgb('244,255,177',q*.38));
  }else if(s.type==='ice'&&ruinsFrame){
   // Converge on the projectile origin, mirrored around the casting hand.
   for(const j of [-1,0,1]){
    c.save();c.translate(x+e.face*24,y-84+j*(17-12*q));c.scale(e.face*(.16+.32*q),.25+.38*q);
    paintSpiritIceShard(c,0,0,j*.105,v);c.restore();
   }
  }else{
   const hand=x+e.face*(25+q*18);
   for(let i=0;i<(s.type==='ice'?3:1);i++)ellipse(c,hand+i*7,y-81-i*9,3+q*7,3+q*6,rgb(s.spec.color,.45+q*.5));
  }
 }
}
function paintSpiritIceShard(c,x,y,angle,f){
 c.save();c.translate(x,y);c.rotate(angle);
 const shine=c.createLinearGradient(-24,-8,17,8);
 shine.addColorStop(0,'#448bad');shine.addColorStop(.51,'#afefff');shine.addColorStop(1,'#f1ffff');
 poly(c,[[-22,-4],[-14,-9],[0,-6],[22,0],[1,8],[-14,7],[-24,2]],'#d9faff',.9,shine);
 poly(c,[[-23,1],[-13,-5],[22,0],[-13,3],[-15,7]],null,0,'#438bbd9c');
 poly(c,[[-13,-5],[0,-6],[22,0],[-3,-1]],null,0,'#efffffcd');
 stroke(c,-21,1,16,0,'#defaff',1.25);
 for(let i=0;i<6;i++){
  const u=(f+i*8)%42/42,side=i%2?1:-1;
  stroke(c,-23-29*u,side*(3+u*9),-27-33*u,side*(3+u*10),rgb('152,232,255',(1-u)*.67),1.2);
 }
 c.restore();
}
function paintSpiritStone(c,x,y,angle,seed){
 c.save();c.translate(x,y);c.rotate(angle);
 const corners=Array.from({length:8},(_,i)=>{
  const theta=i*Math.PI/4,r=12+ruinsNumber(i,seed)*7;return [Math.cos(theta)*r,Math.sin(theta)*r*.77];
 });
 const stone=c.createLinearGradient(-12,-16,11,14);
 stone.addColorStop(0,'#b4a78b');stone.addColorStop(.40,'#85765c');stone.addColorStop(1,'#39362e');
 poly(c,corners,'#332c24',1.4,stone);
 poly(c,[corners[4],corners[5],corners[6],[-1,-3],[3,4],corners[3]],null,0,'#a69878');
 poly(c,[corners[7],corners[0],corners[1],[3,4],[-1,-3]],null,0,'#5e5341');
 for(let i=0;i<15;i++){
  const px=(ruinsNumber(i,seed+7)-.5)*22,py=(ruinsNumber(i+43,seed)-.5)*14;
  stroke(c,px,py,px+2+ruinsNumber(i,4)*2,py+1,rgb(i%2?'212,193,158':'42,36,29',.44),1.05);
 }
 poly(c,[corners[6],[-1,-3],[3,4],[-3,8]],'#2f2a22',.85);
 c.restore();
}
function paintHollowWisp(c,x,y,angle,age,f){
 c.save();c.translate(x,y);c.rotate(angle);
 const palette=['38,72,232','49,147,255','77,226,255','226,255,255'];
 const haze=c.createRadialGradient(0,0,0,0,0,29);
 haze.addColorStop(0,'#3bafff69');haze.addColorStop(.49,'#286fea2b');haze.addColorStop(1,'#2c53fe00');
 ellipse(c,0,0,35,27,haze);
 for(let i=0;i<5;i++){
  const wave=Math.sin(age*.31+i*.51),rise=(i-2)*4;
  const ink=c.createLinearGradient(4,0,-59,0);
  ink.addColorStop(0,rgb(palette[Math.min(3,i)],.82));
  ink.addColorStop(.37,rgb(palette[Math.min(2,i)],.58));ink.addColorStop(1,'#306aff00');
  c.beginPath();c.moveTo(6,0);c.bezierCurveTo(6,9+rise,-10,13+rise,-24,8+wave*11+rise);
  c.quadraticCurveTo(-40,-5+wave*16+rise,-56-i*2,-8+wave*14+rise);
  c.bezierCurveTo(-41,-15+wave*12+rise,-25,2+wave*8+rise,-10,-7+rise*.6);
  c.bezierCurveTo(-3,-8+rise*.5,12,-7+rise*.34,14,-14+rise*.4);
  c.quadraticCurveTo(16,-9+rise*.3,6,0);
  c.fillStyle=ink;c.fill();
 }
 for(let i=0;i<8;i++){
  const u=(f+i*7)%41/41;
  ellipse(c,-8-u*42,Math.sin(i*2.7+u*4)*(8+u*9),1.6-u,1.3-u,rgb(palette[2],.76*(1-u)));
 }
 c.restore();
}
function paintSpiritBurst(c,x,y,e,u,frame){
 const alpha=(1-u)**1.1,r=23+u*(e.kind==='spirit-repel'?173:148);
 if(e.kind==='spirit-repel'){
  const center=x+e.dir*(24+u*105),reach=15+u*46;
  const haze=c.createRadialGradient(center,y,0,center,y,reach*1.5);
  haze.addColorStop(0,rgb(e.color,.23*alpha));haze.addColorStop(1,rgb(e.color,0));
  ellipse(c,center,y,reach*1.5,reach,haze);
  c.save();c.translate(center,y);c.scale(e.dir,1);
  for(let i=0;i<2;i++){
   c.beginPath();c.ellipse(-i*13,0,reach*.52,reach+i*5,0,-1.34,1.34);
   c.strokeStyle=rgb(i?e.color:'255,249,223',alpha*(i?.46:.75));c.lineWidth=(i?5:2)*alpha+1;c.stroke();
  }
  c.restore();
  for(let i=0;i<13;i++){
   const k=ruinsNumber(i,e.start),dx=(38+k*114)*u+15,dy=(ruinsNumber(i,17)-.5)*(38+u*128);
   ellipse(c,x+e.dir*dx,y+dy,1.4+2*k,1.2,rgb(e.color,alpha*.82));
  }
  return;
 }
 const light=c.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,rgb(e.color,.54*alpha));light.addColorStop(.45,rgb(e.color,.19*alpha));light.addColorStop(1,rgb(e.color,0));
 ellipse(c,x,y,r,r*.75,light);
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r*.72;
  const xx=x+dx,yy=y+dy;
  if(e.type==='fire')firePlume(c,xx,yy,28,44,frame+i*9,alpha,FIRE_PALETTES.orange,angle+Math.PI/2);
  else if(e.type==='storm')TorraineElementalEffects.paintLightning(c,x+dx*.2,y+dy*.2,xx,yy,frame*6+i,alpha,1.8,true);
  else if(e.type==='ice'||e.type==='earth'){
   if(e.type==='ice')poly(c,[[xx-6,yy+4],[xx+dx*.13,yy+dy*.15],[xx+6,yy+2],[xx,yy-7]],rgb('213,251,255',alpha),1.2,rgb(e.color,alpha*.6));
   else ellipse(c,xx,yy,5+alpha*2,4,rgb(e.color,alpha));
  }else stroke(c,x+dx*.65,y+dy*.65,xx,yy,rgb('140,220,255',alpha),2.4);
 }
}
function paintSpiritFX(c,g,offset,front){
 const r=g.ruins;if(!r)return;
 const f=g.frame,v=g.visualFrame;
 if(!front){
  for(const l of r.lanterns){
   const x=l.x-offset,y=FLOOR-l.y;
   if(l.broken){ellipse(c,x,y,14,3,'#635a4c');continue;}
   poly(c,[[x-9,y],[x-8,y-28],[x-14,y-37],[x,y-49],[x+14,y-37],[x+8,y-28],[x+9,y]],'#786f5e',1.6,'#35413b');
   const color=SPIRIT_VARIANTS[l.type].color;
   ellipse(c,x,y-33,19,17,rgb(color,l.spent?.08:.18));
   ellipse(c,x,y-34,4,8,rgb(color,l.spent?.32:.93));
  }
  for(const orb of r.energyOrbs){
   const x=orb.x-offset,y=FLOOR-orb.y+Math.sin(v*.12)*5;
   ellipse(c,x,y,14,11,'#93e7cb46');ellipse(c,x,y,4.5,4.5,'#c6ffe7');
  }
  for(const q of r.patches){
   const x=q.x-offset,y=FLOOR-q.y;
   if(q.fire)for(let i=-2;i<=2;i++)paintRuinsFire(c,x+i*17,y,20+(i%2)*5,v+i*11,.66);
   else for(let i=-2;i<=2;i++)poly(c,[[x+i*13-6,y],[x+i*13,y-8-i*i],[x+i*13+7,y]],'#765f40',1,'#ac8a63');
  }
  return;
 }
 for(const q of r.shots){
  const type=q.e.spirit.type,x=q.x-offset,y=FLOOR-q.y,dx=q.x-(q.prevX??q.x-q.dir),dy=q.y-(q.prevY??q.y);
  const angle=Math.atan2(-dy,dx);
  if(type==='fire'){
   const palette=FIRE_PALETTES.orange;
   fireFlash(c,x,y,29,palette,.63);
   firePlume(c,x+Math.cos(angle)*14,y+Math.sin(angle)*14,37,69,v*2,.99,palette,angle-Math.PI/2,true);
   for(let i=0;i<12;i++){
    const u=(q.age*.113+i*.137)%1,spread=Math.sin(i*8.6+v*.47)*(4+u*12);
    const xx=x-Math.cos(angle)*u*55-Math.sin(angle)*spread,yy=y-Math.sin(angle)*u*55+Math.cos(angle)*spread;
    ellipse(c,xx,yy,1.1+1.6*(1-u),.8+(1-u),rgb(palette[2+i%2],(1-u)*.90));
   }
  }else if(type==='ice')paintSpiritIceShard(c,x,y,angle,v+q.age*3);
  else if(type==='earth')paintSpiritStone(c,x,y,angle+q.age*.115,q.from);
  else paintHollowWisp(c,x,y,angle,q.age,v);
 }
 for(const q of r.bolts){
  const points=[...q.trail,[q.x,q.y]].slice(-5);
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[xx,yy]=points[i];
   if(Math.hypot(xx-x,yy-y)<2)continue;
   TorraineElementalEffects.paintLightning(c,x-offset,FLOOR-y,xx-offset,FLOOR-yy,Math.floor(v/2)*15+i*29,clamp((q.life+5)/6,0,1)*(.51+i*.12),2.7,true);
  }
 }
 for(const e of g.effects){
  if(!e.kind.startsWith('spirit-'))continue;
  const age=f-e.start,u=clamp(age/e.life,0,1),x=e.x-offset,y=FLOOR-e.y;
  if(e.kind==='spirit-slap'){
   c.save();c.translate(x+e.dir*u*19,y);c.scale(e.dir,1);
   for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(-26,-25+i*11);c.quadraticCurveTo(25,-25+i*12,32,14+i*6);
    c.lineWidth=(i?7:2)*(1-u)+.5;c.strokeStyle=rgb(i?e.color:'252,240,217',(1-u)*(i?.37:.89));c.stroke();
   }
   c.restore();
  }else if(e.kind==='spirit-burst'||e.kind==='spirit-repel'){paintSpiritBurst(c,x,y,e,u,v);}
  else if(e.kind==='spirit-arrival'){
   ellipse(c,x,y+34,8+u*43,4+u*10,rgb(e.color,(1-u)*.38));
   for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2+age*.061;
    ellipse(c,x+Math.cos(a)*(10+26*u),y+25+Math.sin(a)*8-u*42,1.9,2.1,rgb(e.color,(1-u)*.88));
   }
  }else if(e.kind==='spirit-drain'){
   const dest=e.to-offset,dy=FLOOR-e.toY;
   for(let i=0;i<4;i++){
    const ux=Math.sin((v+i)*.3)*8;
    poly(c,[[x,y],[blendNumber(x,dest,.35),blendNumber(y,dy,.35)+ux],[blendNumber(x,dest,.73),blendNumber(y,dy,.73)-ux],[dest,dy]],rgb('225,242,242',(1-u)*.56),2);
   }
  }else{
   const color=e.kind==='spirit-freezeDeath'?'178,230,252':e.color;
   for(let i=0;i<16;i++){
    const angle=i*2.399,dx=Math.cos(angle)*u*(22+i*3),dy=Math.sin(angle)*u*44;
    ellipse(c,x+dx,y+dy,1.3+i%3*(1-u),1.1+i%2,rgb(color,(1-u)*.8));
   }
   if(e.kind==='spirit-absorb')text(c,'Absorbed',x,y-59-u*14,13,rgb(e.color,1-u),'center',true);
  }
 }
}
function paintSpiritHitResidue(c,g,offset){
 const p=g.p,f=g.frame,x=p.x-offset,y=FLOOR-p.y;
 for(const [type,hit] of Object.entries(p.spiritResidue??{})){
  if(hit.end<=f||type!=='hollow'&&ruinsElement[g.currentGem()]?.includes(SPIRIT_VARIANTS[type].element))continue;
  const age=f-hit.start,u=age/(hit.end-hit.start),a=1-u,t=g.visualFrame;
  if(type==='fire'){
   for(let i=0;i<3;i++){
    const cx=x+(i-1)*21,cy=y-21-i*32;
    firePlume(c,cx,cy,30,31+15*a,t+i*11,.72*a,FIRE_PALETTES.orange,(i-1)*.16);
   }
  }else if(type==='storm'){
   for(let i=0;i<3;i++){
    const beat=.64+.36*Math.sin(age*.9+i*3),dx=(i-1)*27;
    TorraineElementalEffects.paintLightning(c,x-dx,y-110+i*34,x+dx+13,y-83+i*32,Math.floor(t/2)*13+i,a*beat,1.3,true);
   }
  }else if(type==='hollow'){
   for(let i=0;i<3;i++){
    const theta=t*.19+i*2.1,dx=Math.sin(theta)*(18+20*u);
    stroke(c,x+dx-9,y-126-i*7,x+dx+6,y-134-i*7,rgb('153,213,255',a*.7),1.2);
   }
  }
  for(let i=0;i<9;i++){
   const k=ruinsNumber(i,hit.start),n=ruinsNumber(i,42);
   const px=x+(k-.5)*(39+u*83)+hit.dir*u*13,py=y-108+n*76+(type==='fire'?-53*u:68*u*u);
   if(type==='ice')poly(c,[[px-3,py],[px,py-5],[px+3,py],[px,py+4]],rgb('220,251,255',a),1,rgb('106,207,237',a*.64));
   else if(type==='earth')poly(c,[[px-4,py-2],[px-1,py-4],[px+4,py-1],[px+2,py+3]],rgb('62,48,35',a),1,rgb(i%2?'151,119,81':'187,154,111',a));
   else if(type==='fire')stroke(c,px,py,px-hit.dir*2,py+4,rgb('255,180,69',a*.83),1.3);
  }
 }
}
function paintSpiritPossession(c,g,offset,front){

 const q=g.ruins?.possession,p=g.p;
 if(front&&p.spiritFrozen>g.frame){
  const x=p.x-offset,y=FLOOR-p.y,fade=Math.min(1,(p.spiritFrozen-g.frame)/6);
  for(let i=0;i<8;i++){
   const side=i%2?1:-1,px=x+side*(17+(i%3)*6),py=y-7-i*12;
   poly(c,[[px-6,py+4],[px-8,py-5],[px+side*2,py-17],[px+9,py-6],[px+5,py+4]],rgb('196,245,255',fade*.88),1.25,rgb('95,191,238',fade*.42));
   stroke(c,px,py-13,px+2,py+2,rgb('231,253,255',fade*.88),1);
  }
 }
 if(!q)return;
 const s=q.e.spirit,age=g.frame-q.start,x=g.p.x-offset,y=FLOOR-g.p.y;
 const color=s.spec.color;
 if(q.rejected)return;
 if(s.type==='ice'){
  if(!front){poly(c,[[x-43,y],[x-51,y-127],[x-24,y-177],[x+37,y-167],[x+51,y-29],[x+39,y]],'#9ae6ff',2,'#62b6e752');}
  else{
   poly(c,[[x-44,y-9],[x-33,y-150],[x+29,y-162],[x+46,y-69],[x+38,y]],'#bff7ffad',2,'#bfeaff39');
   for(let i=0;i<Math.floor(age/19);i++)poly(c,[[x-34+i*9,y-149],[x-24+i*8,y-113],[x-35+i*12,y-95],[x-16+i*10,y-60]],'#defaffaa',1.25);
  }
 }else if(front){
  const pulse=.56+.25*Math.sin(age*.44);
  if(s.type==='fire')for(let i=-1;i<=1;i++)paintRuinsFire(c,x+i*23,y-13,143-Math.abs(i)*30,g.visualFrame+i*17,pulse);
  if(s.type==='storm')for(let i=0;i<6;i++)poly(c,[[x-36+i*11,y-138],[x+Math.sin(i+age)*35,y-109],[x-27+i*8,y-83],[x+28-i*11,y-36]],rgb(color,.72),2.2);
  if(s.type==='earth'){
   const h=Math.min(144,age*2.2);
   for(let i=0;i<h;i+=17)poly(c,[[x-24,y-i],[x-34,y-i-9],[x-19,y-i-20],[x+25,y-i-17],[x+33,y-i-4]],'#725338',1.6,'#aa8c64bc');
  }
  if(s.type==='hollow'){
   for(let i=0;i<4;i++)ellipse(c,x+Math.sin(age*.12+i)*13,y-72+i*7,47+i*9,74-i*8,rgb(color,.053*pulse));
  }
 }
}
