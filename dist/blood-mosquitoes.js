// Single flying combat target. Individual insects are procedural, never solid actors.
const BLOOD_MOSQUITO=Object.freeze({
 unblockable:true,grace:120,roll:60,chance:.03,guarantee:600,warning:90,cooldown:1200,
 scent:600,drop:20,walk:205/60,radius:60,height:96,torso:84,touch:68,aura:112,
 hp:30,hit:3,feed:20,damage:1,refresh:60,refreshChance:.25,iceSpeed:.5,iceTime:120,
 hitFlash:4,count:26,front:5,edge:18,approach:155,altitude:176,scatter:28,
 buzz:610,rise:320,vibrato:28,volume:.055,fade:.045
});
function mosquitoHabitat(g){
 const r=g.ruins;
 return !!(r?.marsh||r?.jungle)&&!r.areaInfo?.arena&&!r.areaInfo?.boss&&!g.bossRoom&&
  !r.mud&&!r.respawn&&!g.underwaterTest&&g.p.hp>0;
}
function scatterMosquitoes(g){
 const r=g.ruins,s=r.mosquitoes;
 if(!s)return;
 s.hp=0;r.mosquitoBurst={x:s.x,y:enemyCenter(s),at:g.frame};
 r.mosquitoes=null;g.mosquitoReady=g.frame+BLOOD_MOSQUITO.cooldown;
}
function hitMosquitoes(g,s,element,damage){
 const k=BLOOD_MOSQUITO;
 if(!s.hp||s!==g.ruins?.mosquitoes)return false;
 if(['fire','storm','wind','lightning'].includes(element)){scatterMosquitoes(g);return true;}
 if(!damage)return false;
 if(element==='ice')s.chilled=g.frame+k.iceTime;
 s.hp=Math.max(0,s.hp-k.hit);s.flash=g.frame+k.hitFlash;
 if(!s.hp)scatterMosquitoes(g);
 return true;
}
function spawnMosquitoes(g){
 const k=BLOOD_MOSQUITO,side=ruinsLocal(g.p.x)<W/2?1:-1;
 const x=ruinsWorld(side===1?W-k.edge:k.edge);
 g.ruins.mosquitoes={...freshActor(x,k.hp,-side),kind:'bloodMosquitoes',swarm:true,
  y:k.altitude,started:g.frame,side,feeding:false,contact:0,reached:false,chilled:0};
}
function tickBloodMosquitoes(g){
 const r=g.ruins,p=g.p,k=BLOOD_MOSQUITO,f=g.frame,b=p.marshBleed;
 if(!mosquitoHabitat(g)){
  if(r?.mosquitoes)scatterMosquitoes(g);
  return;
 }
 const age=f-(b?.since??f);
 if(b){
  // Keep only local scent samples, never a live pointer to Reina after a cure.
  if(!r.scentPath||r.scentPath.wound!==b)r.scentPath={wound:b,drops:[]};
  const path=r.scentPath;
  if(!path.drops.length||age%k.drop===0){
   path.drops.push({x:p.x,y:p.y+k.torso});
   if(path.drops.length>k.scent/k.drop)path.drops.shift();
  }
  path.until=Infinity;
  if(!r.mosquitoes&&f>=(g.mosquitoReady??0)&&
   (b.level==='heavy'||age>=k.guarantee||age>k.grace&&age%k.roll===0&&Math.random()<k.chance))
   spawnMosquitoes(g);
 }
 const s=r.mosquitoes,path=r.scentPath;
 if(path&&!b&&path.wound){path.until=(path.wound.ended??f)+k.scent;path.wound=null;}
 if(path&&f>=path.until)r.scentPath=null;
 if(!s)return;
 const lost=!b&&!s.reached;
 if(lost&&!r.scentPath){scatterMosquitoes(g);return;}
 const slow=f<s.chilled?k.iceSpeed:1;
 if(f-s.started<k.warning){
  s.x-=s.side*k.approach/k.warning*slow;
  return;
 }
 const target=lost?path.drops[0]:{x:p.x,y:p.y+k.torso};
 const dx=target.x-s.x,dy=target.y-enemyCenter(s),gap=Math.hypot(dx,dy);
 const aura=['fire','storm'].includes(g.currentGem());
 const speed=k.walk*slow;
 const travel=clamp(gap-(aura&&!lost?k.aura:0),-speed,speed);
 if(gap<.001)s.x+=s.side*travel;
 else{s.x+=dx/gap*travel;s.y+=dy/gap*travel;}
 if(lost&&gap<=speed&&path.drops.length>1)path.drops.shift();
 s.feeding=!lost&&!aura&&gap<=k.touch;
 if(!s.feeding){s.contact=0;return;}
 s.reached=true;s.contact++;
 if(s.contact%k.feed===0&&!g.options.heroHP)p.hp=Math.max(0,p.hp-k.damage);
 if(s.contact%k.refresh===0&&p.hp>0&&Math.random()<k.refreshChance)startReinaBleed(g,'Blood mosquitoes');
}
function paintBloodMosquitoes(c,g,offset){
 const r=g.ruins,s=r?.mosquitoes,k=BLOOD_MOSQUITO,f=g.frame,burst=r?.mosquitoBurst;
 if(!s&&(!burst||f-burst.at>=k.scatter))return;
 const fade=s?0:(f-burst.at)/k.scatter;
 const x=(s??burst).x-offset,y=FLOOR-(s?enemyCenter(s):burst.y);
 const warn=s?clamp((f-s.started)/k.warning,0,1):1;
 const radius=k.radius*(.58+.42*warn+fade*1.6);
 const tint=s?.feeding?'199,20,32':s?.chilled>f?'112,209,241':'15,10,22';
 c.save();c.translate(x,y);c.globalAlpha=(1-fade)*(.55+.45*warn);
 const haze=c.createRadialGradient(0,0,0,0,0,radius);
 haze.addColorStop(0,rgb(tint,.56));haze.addColorStop(1,rgb(tint,0));
 ellipse(c,0,0,radius,radius*.8,haze);
 const count=s?Math.ceil(k.count*s.hp/k.hp):k.count;
 for(let i=0;i<count;i++){
  const a=i*2.4+f*(.037+.004*(i%5)),d=radius*Math.sqrt((i*17%k.count+1)/k.count);
  const u=Math.cos(a)*d,v=Math.sin(a*1.3+i)*d*.72;
  const size=i<k.front?2.5:1.15,wing=1.8+1.3*Math.sin(f*2+i);
  if(i<k.front||(i+f)%3===0){
   for(const sign of [-1,1])ellipse(c,u+sign*size,v-size,size*.64,wing,'#ddf6efaa');
  }
  ellipse(c,u,v,size*1.35,size*.75,s?.flash>f?'#fff':s?.feeding?'#8d101e':'#120f19');
 }
 c.restore();
}
let mosquitoTone;
function updateMosquitoAudio(g,audio,bus,paused){
 const s=g.ruins?.mosquitoes,k=BLOOD_MOSQUITO,now=audio.currentTime;
 if(!s||paused){
  if(mosquitoTone){
   mosquitoTone.gain.gain.setTargetAtTime(0,now,k.fade);
   mosquitoTone.osc.stop(now+5*k.fade);mosquitoTone=null;
  }
  return;
 }
 if(!mosquitoTone){
  const osc=audio.createOscillator(),gain=audio.createGain();
  gain.gain.value=0;osc.type='triangle';osc.connect(gain);gain.connect(bus);osc.start();
  mosquitoTone={osc,gain};
 }
 const proximity=1-clamp(Math.hypot(s.x-g.p.x,enemyCenter(s)-g.p.y-k.torso)/W,0,1);
 const rise=clamp((g.frame-s.started)/k.warning,0,1);
 mosquitoTone.osc.frequency.setTargetAtTime(k.buzz+k.rise*rise+k.vibrato*Math.sin(g.frame*.3),now,k.fade);
 mosquitoTone.gain.gain.setTargetAtTime(k.volume*(.12+.88*proximity**2)*(.3+.7*rise),now,k.fade);
}
