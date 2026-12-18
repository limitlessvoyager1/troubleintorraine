// The input driver presses real game controls and reads only public scene state.
// No teleportation, collision bypass, artificial victory or forcing state.
function click(g,k){g.actionInput(k,true);g.actionInput(k,false);}
function operateFirst(g,city,index,t,st){
 let x=city.x;g.input.x=1;g.input.y=0;g.input.run=false;g.input.guard=false;const once=(id,condition,fn)=>{if(condition&&!st[id]){st[id]=true;fn();}};
 if(t<18){g.input.x=0;return;}
 switch(index){
  case 0: if(city.airlockStart!==null&&!city.airlockDone)g.input.x=0;break;
  case 1: once('jump1',x>=258,()=>click(g,'jump'));once('jump2',x>=508,()=>click(g,'jump'));once('jump3',x>=765,()=>click(g,'jump'));break;
  case 2: {
   once('board',true,()=>click(g,'unique'));g.input.y=-1;g.input.x=1;
   if(city.craft){const c=city.craft;g.input.x=city.routeChoice?0:1;
    if(x>=500&&x<585&&!st.dock){st.dock=true;st.reboardAt=t+75;click(g,'unique');return;}
    once('hop',x>=560,()=>click(g,'jump'));once('strike1',x>=700,()=>click(g,'attack'));once('strike2',x>=780,()=>click(g,'attack'));
    if(x>820)g.input.y=0;
   }else if(st.reboardAt&&!st.reboarded&&!city.craftRecovery){g.input.x=g.input.y=0;if(t>=st.reboardAt){st.reboarded=true;click(g,'unique');}}else if(city.craftRecovery){g.input.x=1;g.input.y=0;}
   break;
  }
  case 3: if(city.kelpHeld){g.input.x=0;st.hold=(st.hold||0)+1;if(st.hold>=25&&st.hold%12===1)click(g,'attack');}else if(x>565&&x<600)once('jump',true,()=>click(g,'jump'));break;
  case 4: once('board',true,()=>click(g,'unique'));g.input.x=0;g.input.y=0;if(city.craft){once('gap',x>=285,()=>click(g,'jump'));if(x>690)g.input.y=-1;}else if(!city.craftRecovery)g.input.x=1;break;
  case 5: once('tablet',x>=480,()=>click(g,'unique'));if(city.wet&&x>710){g.input.y=-.9;if(x>=920&&city.wet)g.input.x=0;}break;
  case 6: once('drain',x>=175,()=>click(g,'unique'));if(x>210&&!st.wait){st.wait=city.frame+100;}if(st.wait&&city.frame<st.wait)g.input.x=0;once('refill',x>=740,()=>click(g,'unique'));if(city.wet&&x>860)g.input.y=-.85;break;
  case 7: g.input.y=x<420?-.28:x<720?.3:0;break;
  case 8: if(x>440&&x<940&&t%66===0)click(g,'attack');if(city.wet&&x>630&&x<780)g.input.y=.36;break;
  case 9: once('jump',x>=250,()=>click(g,'jump'));once('pool',x>=475,()=>click(g,'unique'));if(city.shorePool){g.input.x=1;g.input.y=x>=570?-1:0;}break;
  case 10: if(t<80)g.input.x=0;break;
  case 11: once('drain',x>=170,()=>click(g,'unique'));if(x>200&&!st.wait)st.wait=city.frame+100;if(st.wait&&city.frame<st.wait)g.input.x=0;once('fill',x>=750,()=>click(g,'unique'));if(city.wet&&x>890)g.input.y=-.7;break;
  case 12: once('mirror1',x>=205,()=>click(g,'unique'));once('mirror2',x>=560,()=>click(g,'unique'));if(st.mirror2&&t%120===0&&x<850)click(g,'attack');break;
  case 13: if(t<165)g.input.x=0;else once('jump',x>=265,()=>click(g,'jump'));break;
  case 14: if(x>420&&x<780&&t%75===0)click(g,'attack');g.input.y=x<450?.15:0;break;
 }
}

function operateSecond(g,city,t,st){
 const d=city.d,x=city.x;g.input.x=1;g.input.y=0;g.input.guard=false;g.input.run=false;
 const once=(key,condition,fn)=>{if(condition&&!st[key]){st[key]=true;fn();}};
 if(t<18){g.input.x=0;return;}
 if(d.mode==='sled'){
  if(!city.craft){if(!city.craftRecovery&&x<250)once('board',true,()=>click(g,'unique'));return;}
  const c=city.craft;g.input.x=c.targetLane>0?-1:0;g.input.y=0;
  for(const [hx,lane,type] of d.hazards??[]){
   if(hx<x-10)continue;
   if(type==='gate'){once('gate'+hx,hx-x<160,()=>click(g,'attack'));continue;}
   if(lane===c.targetLane&&hx-x<80&&hx-x>0){
    if(type==='bridge')g.input.guard=true;
    else if(c.z===0)click(g,'jump');
   }
  }
  return;
 }
 if(city.kelpHeld){g.input.x=0;if(t%9===0)click(g,'attack');return;}
 if(d.file==='shore'){
  if(city.shorePool){g.input.y=x>=city.poolX+70?-1:0;return;}
  once('pool',x>=city.poolX-65,()=>click(g,'unique'));
 }
 if(d.file==='archive')once('tablet',x>=(d.tablet??560)-90,()=>click(g,'unique'));
 if(d.valves){
  once('drain',x>=d.valves[0]-15,()=>click(g,'unique'));
  if(st.drain&&!st.wait)st.wait=t+90;
  if(st.wait&&t<st.wait){g.input.x=0;return;}
  once('fill',x>=d.valves[1]-65,()=>click(g,'unique'));
 }
 if(d.mirrors)for(let i=0;i<d.mirrors.length;i++)once('mirror'+i,x>=d.mirrors[i]-85,()=>click(g,'unique'));
 if(d.file==='pipeline')g.input.y=x<480?-.22:x<710?.24:-.11;
 if(d.file==='approach'&&x>350&&x<950&&t%60===0)click(g,'attack');
 if(d.file==='glasswalk'&&t<65){g.input.x=0;return;}
 if(d.file==='crown'&&t<120){g.input.x=0;return;}
 if(d.file==='trench'&&!city.collected){
  const [px,py]=city.pearl;g.input.y=city.y<py-12?.45:city.y>py+25?-.25:0;
  if(x>px-5)g.input.x=0;
  if(x>420&&x<850&&t%72===0)click(g,'attack');
  once('pearl',Math.hypot(x-px,city.y-py)<125,()=>click(g,'unique'));return;
 }
 if(!city.wet&&d.mode!=='mixed'&&d.platforms)for(const [l] of d.platforms)once('jump-'+l,x>=l-55,()=>click(g,'jump'));
}
function operate(g,city,index,t,st){if(city.part===1)operateSecond(g,city,t,st);else operateFirst(g,city,index,t,st);}
module.exports={operate,click};
