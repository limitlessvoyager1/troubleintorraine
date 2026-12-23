// Twinveil Hollow. All timers are simulation frames, all x coordinates here are world coordinates.
const CHROMASHADE=Object.freeze({
 hp:2550,crawl:3.1,climb:3,perch:480,gap:300,sight:500,rear:200,
 ripple:30,fade:20,ambush:360,panic:240,hide:1200,copyDelay:120,stored:1200,duration:720,
 disarm:180,immune:300,healDelay:1200,heals:3,copyScale:.8,ambushDamage:.22,
 // His head reaches about 160 px in front of his centre and his tail as far behind:
 // Reina stays outside that, and his whole body stays on screen.
 body:160,edge:135,heroEdge:60,escape:600,
 weak:{fire:'ice',ice:'fire',earth:'storm',storm:'earth'},
 moods:{
  normal:{pace:100,out:1,in:1,climb:.15,line:'I see you.',cue:'ruinsGrip'},
  happy:{pace:100,out:1,in:1,climb:.25,line:'My turn!',cue:'voltSpot'},
  sad:{pace:Infinity,out:0,in:1.5,climb:0,line:'Leave me alone…',cue:'ruinsBreath'},
  fearful:{pace:150,out:.6,in:.5,climb:.5,line:'Stay back!',cue:'ruinsClick'},
  angry:{pace:70,out:1.3,in:.75,climb:0,line:'Enough!',cue:'ruinsSlab'},
  psychotic:{pace:45,out:1.3,in:1,climb:.25,line:'Again! Again!',cue:'raijinStrike'}
 },
 attacks:{
  swipe:{name:'Claw Swipe',tell:20,damage:8,range:190,end:45},
  double:{name:'Double Swipe',tell:20,damage:8,range:190,end:54},
  lash:{name:'Tongue Lash',tell:24,damage:5,range:360,end:49},
  pounce:{name:'Drop Pounce',tell:28,damage:10,range:150,end:63},
  ambush:{name:'Ambush Strike',tell:12,damage:22,end:42}
 },
 copyable:['charge','slash','drop','flying','dragon','hyper','spin','power','finisher','unique'],
 items:{},
 poses:{
  normal:['kick','slash','jumpKick','thrust','uppercut','finisher','dive','volley'],
  fire:['volley','slash','slam','uppercut','burst','beam','wheel','volley'],
  ice:['thrust','slash','dive','charge','guard','beam','burst','volley'],
  storm:['tornado','kick','jumpKick','beam','summon','tornado','burst','volley'],
  earth:['spin','slam','kick','charge','quake','uppercut','dive','volley'],
  magnetic:['summon','slash','slam','pull','summon','boomerang','burst','volley']
 },
 // Bespoke moves which deliver their damage outside playerDefinition's contact windows.
 payload:{earth:[37.5,23.5,20,26,32,66,30,32],fire:[24,18,24,44,20,24,34,18],
 ice:[24,18,24,20,0,24,28,18],normal:[52,18,21,28,54,43,17,14],
 storm:[24,23,26,21,14,32,28,18],magnetic:[20,18,23,29,24,20,46,30]}
});
function chromaFinisher(m){
 return m?.id==='combo'&&(m.remote?.step??m.index??m.comboIndex)>=({normal:4,earth:4,fire:2,ice:3,storm:5,magnetic:2}[m.form]??4);
}
function chromaCopy(m){
 if(!m||m.fusion)return null;
 const C=CHROMASHADE,form=m.form??'normal',id=chromaFinisher(m)?'finisher':m.id;
 if(!C.copyable.includes(id)||!C.poses[form])return null;
 if(id==='unique')return m.spec??null;
 const def=m.def||playerDefinition(form,m.id),windows=def.windows||[],n=C.copyable.indexOf(id);
 const pose=id==='finisher'?'finisher':C.poses[form][n];
 const range=id==='power'||['beam','volley','summon','boomerang','tornado'].includes(pose)||isRemote(form,id);
 const damage=windows.reduce((v,w)=>v+(w.damage||0),0);
 let base=damage||C.payload[form][n];
 if(form==='fire'&&id==='charge')base=22+12*clamp(m.power??1,0,1);
 if(form==='fire'&&id==='dragon')base=21;
 if(id==='finisher'){
  base=form==='earth'?HANAFUBUKI[4].damage*1.8:form==='magnetic'?KUGUTSU.hits[2].damage:windows.at(-1)?.damage||18;
 }else if(id==='power'){
  base=({earth:32,magnetic:MAG_LAUNCHER.boltDamage,ice:ICE_ARROWS.power.damage*2,storm:STORM_ARROWS.power.damage*2})[form]??damage*2;
 }else if(form==='earth')base=C.payload[form][n];
 return {id,form,name:form==='normal'&&id==='hyper'?'Hyakka Ryōran':def.name||id,pose,damage:base,range:id==='power'?W:range?(def.shot||form==='magnetic'&&id==='finisher'?W:Math.max(440,windows[0]?.reach||0)):windows[0]?.reach||164,
  tell:Math.max(1,(id==='finisher'?windows.at(-1):windows[0])?.first??18),ranged:range};
}
function chromaSpawn(g,r){
 const e=Object.assign(freshActor(ruinsWorld(776),CHROMASHADE.hp,-1),{kind:'chromashade',boss:true,chromashade:true,floorY:0,meleeBody:86});
 r.chroma=new Chromashade(g,r,e);
 return e;
}
class Chromashade{
 constructor(g,r,e){
  this.g=g;this.r=r;this.e=e;let seed=g.options.chromashadeSeed;
  this.rng=seed?()=>((seed=seed*16807%2147483647)/2147483647):()=>Math.random();
  const f=g.frame;
  Object.assign(this,{state:'idle',since:f,mood:'normal',next:f+110,phase:1,
   moodAt:f+900+Math.floor(this.rng()*301),hideAt:f+1200,hideLock:0,visibleAt:0,
   copyAt:0,afterAmbush:0,healAt:0,heals:0,element:'',expires:0,flash:0,show:0,
   lastHit:-100,airAt:0,action:null,queue:[],fx:[],cool:0,slot:null,hidden:false,
   lastSeen:null,reveal:0,castAt:-1,turn:0,log:[],voices:[],burn:0});
  g.p.chromaHeal=n=>this.heal(n);
  if(typeof Image!=='undefined'){
   this.tongue=new Image();this.tongue.src='assets/chromashade/tongue.png';
  }
 }
 get f(){return this.g.frame}
 get stats(){return CHROMASHADE.moods[this.mood]}
 get free(){return !this.action&&this.e.hp>0}
 get spots(){return this.r.areaInfo.trees.flatMap(t=>[...t.hides,t.bush])}
 record(type,label){this.log.push([this.f,type,label]);if(this.log.length>100)this.log.shift()}
 start(state,duration,data={}){
  this.since=this.f;this.state=state;this.action={state,end:this.f+duration,duration,...data};
  this.record(state,data.name||'');
 }
 say(line,cue){
  this.line=line;this.show=this.f+96;this.g.sound?.(cue);
 }
 moodChange(name){
  const f=this.f;
  this.old=this.mood;this.mood=name;
  const short=['angry','psychotic'].includes(name);
  this.moodAt=f+(name==='sad'?240:short?600:900+Math.floor(this.rng()*301));
  if(name==='fearful')this.hideAt=Math.min(this.hideAt,f+600);
  if(name==='angry'||name==='sad'){this.hidden=false;this.queue=[];this.drop();}
  this.start('ripple',30);this.say(this.stats.line,this.stats.cue);this.record('mood',name);
  this.next=f+30;
  if(typeof window!=='undefined'&&window.speechSynthesis&&typeof SpeechSynthesisUtterance!=='undefined'&&this.g.options.sound!==false){
   const voice=new SpeechSynthesisUtterance(this.line);
   voice.pitch=({sad:.7,angry:.55,happy:1.4,fearful:1.7,psychotic:1.8})[name]||1;
   voice.rate=name==='psychotic'?1.4:name==='sad'?.75:1;voice.volume=.44;
   window.speechSynthesis.speak(voice);
  }
 }
 chooseMood(){
  if(this.mood==='sad')return this.rng()<.6?'happy':'fearful';
  if(['angry','psychotic'].includes(this.mood))return this.rng()<.5?'sad':'normal';
  const choices=Object.keys(CHROMASHADE.moods).filter(m=>m!==this.mood);
  if(this.e.hp<this.e.max/2)choices.push('psychotic');
  return choices[Math.floor(this.rng()*choices.length)];
 }
 sees(){
  const dx=this.g.p.x-this.e.x,d=Math.hypot(dx,this.g.p.y-this.e.y);
  return this.e.hp>0&&!this.hidden&&this.e.frozenUntil<=this.f&&!['hit','stun','down','rise','fall','ripple','fade','appear'].includes(this.state)
   &&d<=500&&(dx*this.e.face>=0||d<=200);
 }
 heal(n){
  if(!(n>0)||!this.sees()||this.heals>=3||this.f<this.healAt)return;
  this.heals++;this.healAt=this.f+1200;
  const e=this.e;e.hp=Math.min(e.max,e.hp+e.max*n/this.g.p.max);
  this.healGlow=this.f+54;this.say('Delicious!','voltSpot');if(this.free)this.start('lick',30);
 }
 copy(spec){
  if(!spec||this.element||this.slot||this.f<this.copyAt||!this.sees())return false;
  this.slot={...spec,at:this.f};this.say('Copied · '+spec.name,'ruinsGrip');this.record('copied',spec.name);return true;
 }
 watch(){
  const g=this.g,m=g.p.move,form=g.currentGem();
  if(m!==this.lastSeen||m?.remote?.step!==this.lastStep||m?.comboIndex!==this.lastCombo){
   this.lastSeen=m;this.lastStep=m?.remote?.step;this.lastCombo=m?.comboIndex;
   if(m&&this.copy(chromaCopy(m)))return;
  }
  const r=this.r,unique=r.hail?.cast?r.hail:r.call;
  if(unique&&unique!==this.lastUnique){
   this.lastUnique=unique;
   const hail=unique===r.hail;
   if(this.copy({id:'unique',form:hail?'ice':'storm',pose:hail?'burst':'summon',tell:hail?32:30,damage:hail?20:14,range:560,ranged:true,name:hail?'Hailfall':'Heaven’s Call'}))return;
  }
  if(form!=='normal'&&this.f>=this.formReady&&this.sees())this.copy({element:form,form,name:form+' form'});
  if(form!==this.seenForm){this.seenForm=form;this.formReady=this.f+32}
 }
 useSlot(){
  const q=this.slot;if(!q||this.element||this.f<this.afterAmbush||this.g.p.down>this.f||!this.g.p.hp)return false;
  const deadline=this.f-q.at>=CHROMASHADE.stored;
  if(q.element){
   if(!deadline&&this.g.currentGem()===CHROMASHADE.weak[q.form])return false;
   this.element=q.form;this.expires=this.f+CHROMASHADE.duration;this.start('burst',30);
   this.say(q.form.toUpperCase()+' · 12s','spiritCharge');this.record('form',q.form);return true;
  }
  const d=Math.abs(this.g.p.x-this.e.x);
  if(!deadline&&(d>q.range||this.rng()>(this.mood==='happy'?.9:.6)))return false;
  this.slot=null;this.copyAt=this.f+CHROMASHADE.copyDelay;this.attack('copy',q);return true;
 }
 hurt(raw,move,element,part,source){
  const e=this.e,g=this.g,f=this.f;
  if(e.hp<=0||raw<=0)return false;
  if(!this.hidden&&this.shield>f){this.shield=0;return true}
  if(element==='lightning'||element==='wind')element='storm';
  const affinity=this.element&&this.element===element?.5:element&&CHROMASHADE.weak[this.element]===element?1.25:1;
  const n=raw*this.stats.in*affinity*(element==='earth'&&!source?.earthMove?EARTH.damage:1);
  if(!g.options.trollHP)e.hp=Math.max(0,e.hp-n);
  g.fx('number',e.x,e.y+125,{amount:Math.round(n),which:e.kind,life:32});this.flash=f+5;
  if(!e.hp){this.element='';this.slot=null;this.hidden=false;this.queue=[];this.start('defeat',84);this.say('Enough…','ruinsSlab');return true}
  if(e.hp<e.max/2&&this.phase===1){this.phase=2;this.record('phase',2);this.say('II · Now keep up!','ruinsGrind')}
  if(element==='storm')this.reveal=f+120;
  if(this.hidden||this.state==='fade'){this.reappearAt=f;this.hidden=false;this.hideAt=f+this.hideInterval();this.stun(60);return true}
  if(this.mood==='sad'){this.moodChange(this.rng()<.6?'angry':'psychotic');return true}
  if(this.state==='ripple'||this.state==='down'||this.state==='fall'||this.state==='stun'||this.state==='rise')return true;
  const arrow=source?.charged||source?.id==='power'||/charged|power arrow|raishi|michibiki|ganshi/i.test(move);
  if(this.action?.id==='ambush'||this.mood==='angry'&&this.action?.attack)return true;
  if(arrow&&Math.abs((source?.y??e.y+92)-e.y-88)<53){this.stun(90);return true}
  if(this.mood!=='angry'&&(source?.kugutsuFinish||chromaFinisher(source?.id?source:g.p.move))){this.stun(90,true);return true}
  if(this.action?.attack&&f-this.since>=this.action.tell)return true;
  if(!this.action?.attack&&this.escape())return true;
  if(this.mood==='psychotic'&&this.action?.attack)this.stun(90);
  else if(e.y>0)this.stun(60,true);
  else if(f-this.lastHit>34||this.action?.attack){
   this.queue=[];this.start('hit',15);this.lastHit=f;this.next=Math.max(this.next,f+20);
  }
  return true;
 }
 // Solid bodies: Reina can't stand inside his head or body, and neither of them is
 // pushed off screen. Against a wall he gives way instead of her.
 separate(){
  const g=this.g,p=g.p,e=this.e,C=CHROMASHADE;
  p.x=clamp(p.x,ruinsWorld(C.heroEdge),ruinsWorld(W-C.heroEdge));
  if(this.hidden||e.y>0||p.y>40||e.hp<=0||p.move?.id==='dodge'||['pounce','ambush','ambushDown','leap','drop','fall','defeat','fade','climbUp','climbDown'].includes(this.state))return;
  const dx=p.x-e.x;if(Math.abs(dx)>=C.body)return;
  const dir=Math.sign(dx)||e.face;
  p.x=clamp(e.x+dir*C.body,ruinsWorld(C.heroEdge),ruinsWorld(W-C.heroEdge));
  const left=C.body-Math.abs(p.x-e.x);
  if(left>0)e.x=clamp(e.x-dir*left,ruinsWorld(C.edge),ruinsWorld(W-C.edge));
 }
 // Combo'd on the ground, a non-angry Chromashade may scramble up the nearer tree.
 escape(){
  const e=this.e,f=this.f;
  if(e.y>0||f<(this.escapeAt||0)||['angry','sad','psychotic'].includes(this.mood)||this.element==='earth')return false;
  this.recent=(this.recent||[]).filter(t=>f-t<90);this.recent.push(f);
  if(this.recent.length<3||this.rng()>=Math.min(1,this.stats.climb*2))return false;
  this.recent=[];this.escapeAt=f+CHROMASHADE.escape;this.action=null;
  const tree=this.r.areaInfo.trees[ruinsLocal(e.x)<560?0:1];this.route(tree.hides[1]);this.rustle=f+24;
  return true;
 }
 stun(frames,down=false){
  this.follow=false;this.queue=[];this.hidden=false;this.e.stagger=this.f+frames;
  if(this.e.y>0)this.start('fall',24,{y:this.e.y,knock:Math.max(60,frames)});
  else this.start(down?'down':'stun',frames);
  this.next=this.f+frames+10;
 }
 drop(){
  if(this.e.y>0)this.start('drop',20,{y:this.e.y});
 }
 hideInterval(){return this.mood==='fearful'?600:1200}
 vanish(){
  this.queue=[];this.start('fade',20);this.say('Find me…','ruinsBreath');
 }
 route(to){
  const x=ruinsLocal(this.e.x),y=this.e.y;
  const from=this.spots.find(p=>Math.abs(p.x-x)<1&&p.y===y);
  if(!from&&y>0){this.drop();return}
  this.queue=this.r.canopyPath(from||{x,y},to);
  this.goal=to;
 }
 travel(){
  const e=this.e,to=this.queue[0];if(!to)return;
  const dx=ruinsWorld(to.x)-e.x,dy=to.y-e.y;
  if(Math.abs(dx)>.01){
   this.state=e.y?'branch':'crawl';e.face=Math.sign(dx);
   e.x+=clamp(dx,-3.1,3.1);
  }else{
   this.state=dy>0?'climbUp':'climbDown';
   if(!e.y&&dy>0)this.airAt=this.f;
   e.y+=clamp(dy,-3,3);
  }
  if(Math.abs(ruinsWorld(to.x)-e.x)<.01&&Math.abs(e.y-to.y)<.01){
   this.queue.shift();this.rustle=this.f+24;
   if(!this.queue.length){this.state=e.y?'perch':'idle';this.next=this.f+12}
  }
 }
 hideStep(){
  const e=this.e,p=this.g.p,remaining=this.deadline-this.f;
  if(remaining<=0){
   if(p.down>this.f)return;
   this.hidden=false;this.queue=[];this.attack('ambush');return;
  }
  if(this.f%(remaining<=60?10:remaining<=120?18:50)===0)this.g.sound?.(remaining<=120?'ruinsGrind':'ruinsGrip');
  if(!this.queue.length&&this.f>=this.next){
   const options=this.spots.filter(t=>t!==this.goal).sort((a,b)=>Math.abs(a.x-ruinsLocal(p.x))-Math.abs(b.x-ruinsLocal(p.x)));
   this.route(options[Math.floor(this.rng()*Math.min(4,options.length))]);
  }
  this.travel();
 }
 attack(id,q){
  const p=this.g.p,e=this.e,dx=p.x-e.x;
  if(id!=='ambush'&&(p.down>this.f||p.hp<=0))return;
  if(id==='pounce'&&e.y<=p.y)return;
  if(id==='swipe'&&['angry','psychotic'].includes(this.mood))id='double';
  const m=q||CHROMASHADE.attacks[id],tell=m.tell;
  e.face=Math.sign(dx)||e.face;
  const pose=id==='copy'?q.pose:id==='ambush'&&e.y?'ambushDown':id;
  this.start(pose,m.end||tell+34,{...m,id,attack:true,tell,ox:e.x,oy:e.y,tx:p.x,ty:p.y+78,range:m.range*(id==='lash'&&this.element==='magnetic'?1.5:1),copy:q});
  this.say(m.name,id==='lash'?'ruinsBreath':'spiritCharge');
  if(id==='ambush'){
   this.hideLock=this.f+600;this.hideAt=this.f+this.hideInterval();this.afterAmbush=this.f+60;
  }
 }
 harm(n,forced=false){
  const g=this.g,p=g.p;
  if(!g.options.heroHP)p.hp=Math.max(0,p.hp-n);
  g.fx('number',p.x,p.y+164,{amount:Math.round(n),which:'hero',life:30});
  if(!p.hp)p.defeatAt=g.frame;
  if(forced){p.move=null;p.stagger=this.f+21;p.recoil=this.e.face*195}
 }
 strike(m){
  const g=this.g,e=this.e,p=g.p,f=this.f,dir=Math.sign(p.x-e.x)||e.face;
  if(m.id==='ambush'){this.harm(p.max*CHROMASHADE.ambushDamage,true);return}
  const amount=(m.copy?m.damage*CHROMASHADE.copyScale:p.max*m.damage*.01)*this.stats.out;
  if(m.copy&&!m.damage){this.shield=f+120;return}
  if(!p.hp||p.down>f||g.ruins.protected>f)return;
  const gap=Math.abs(p.x-e.x),dy=Math.abs(p.y-e.y);
  if(m.id==='lash'){
   if(Math.hypot(gap,dy)>m.range||Math.hypot(p.x-m.tx,p.y+78-m.ty)>86)return;
  }else if(m.id==='pounce'){if(gap>103||dy>125)return}
  else if(m.copy?.ranged){
   if(Math.abs(p.x-m.tx)>83||Math.abs(p.y+78-m.ty)>100||Math.hypot(gap,dy)>m.range+24)return;
  }else if(gap>m.range||dy>121||(p.x-e.x)*e.face< -24)return;
  const before=p.hp,wasParried=e.parriedUntil;
  g.applyDamage('hero',amount,68,dir,m.name,0,this.element||m.copy?.form||'normal',0,e);
  if(e.parriedUntil>f&&e.parriedUntil!==wasParried){this.stun(m.id==='lash'||m.id==='pounce'?60:40);return}
  if(p.guardState?.blockAt===f||(!g.options.heroHP&&p.hp>=before)||p.move?.id==='dodge')return;
  if(m.id==='lash'){
   this.pull={until:f+14,x:e.x+dir*CHROMASHADE.body};
   if(this.mood!=='fearful')this.follow=true;
  }
  const resisted=!!this.element&&!!ruinsElement[g.currentGem()]?.includes(this.element);
  if(m.id==='pounce'||this.element==='earth'&&!resisted&&['double','swipe'].includes(m.id)){p.down=f+62;p.downStart=f;p.downDir=dir;p.downLanded=false;p.move=null}
  // Half damage still lands on Reina in his element's form, but not that element's side effects.
  if(resisted)return;
  if(this.element==='fire'){if(!(this.burn>=f))this.burnTick=f+60;this.burn=f+180}
  if(this.element==='ice'){
   this.slow=f+90;
   if(['double','swipe'].includes(m.id)&&this.rng()<.2){p.stagger=f+45;this.freeze=f+45}
  }
  if(this.element==='storm'){
   this.shock=f+16;this.arcDir=dir;
   for(const target of g.visibleEnemies())if(target!==e&&Math.abs(target.x-p.x)<120)g.applyDamage(target,3,0,dir,'Arc',0,'storm');
  }
  if(this.element==='magnetic'){
   p.x=this.r.travel(g,p,p.x-dir*Math.min(60,gap));
   if(g.currentGem()!=='magnetic'&&!(this.immunity>f)&&this.rng()<.5){
    p.chromaDisarm=f+CHROMASHADE.disarm;this.immunity=p.chromaDisarm+CHROMASHADE.immune;g.comboLink=g.chargeGesture=null;p.move=null;lowerGuard(g,true);g.sound?.('guardJam');
   }
  }
 }
 runAttack(m,t){
  const e=this.e,p=this.g.p;
  if(m.id==='pounce'||m.id==='ambush'){
   const sneak=m.id==='ambush',u=clamp((t-(sneak?0:28))/(sneak?12:18),0,1);
   const tx=sneak?p.x-e.face*CHROMASHADE.body:m.tx;
   e.x=clamp(m.ox+(tx-m.ox)*u,ruinsWorld(CHROMASHADE.edge),ruinsWorld(W-CHROMASHADE.edge));
   e.y=m.oy*(1-u)+(sneak?p.y*u:0)+4*u*(1-u)*(sneak?105:44);
  }
  const hit=m.id==='pounce'?46:m.tell;
  if(t===hit||m.id==='double'&&t===hit+12)this.strike(m);
 }
 finish(m){
  const e=this.e,f=this.f;
  this.action=null;this.state=e.y?'perch':'idle';
  if(m.attack){
   this.next=f+this.stats.pace;
   if(m.id==='ambush'&&e.y>0)this.drop();
   if(m.id==='lash'&&this.follow){this.follow=false;this.next=f;if(e.y>0)this.drop();else this.attack('swipe')}
  }else if(m.state==='fade'){
   this.hidden=true;this.deadline=f+(this.mood==='psychotic'?240:360)-(e.hp<e.max/4?60:0);
   this.next=f;this.hideAt=f+this.hideInterval();
  }else if(m.state==='fall'){e.y=0;this.start('down',m.knock)}
  else if(m.state==='down')this.start('rise',24);
  else if(m.state==='ripple'){
   if(this.mood==='happy')this.start('taunt',27);
   else if(e.y>0&&['angry','sad'].includes(this.mood))this.drop();
  }
 }
 decide(){
  const e=this.e,g=this.g,p=g.p,f=this.f,dx=p.x-e.x,d=Math.abs(dx),fear=this.mood==='fearful';
  e.face=Math.sign(dx)||e.face;
  if(this.mood==='sad'){
   if(e.y>0){this.drop();return}
   this.state='sulk';const base=ruinsWorld(ruinsLocal(e.x)<560?266:854);e.x+=clamp(base-e.x,-1,1);return;
  }
  const ready=f>=this.next&&p.down<=f;
  if(ready&&(!e.y||f-this.airAt<480)&&this.useSlot())return;
  if(e.y){
   this.state='perch';
   if(f-this.airAt>=480){this.drop();return}
   if(!ready)return;
   if(e.y>p.y&&d<=150){this.attack('pounce');return}
   if(d>=120&&Math.hypot(dx,p.y-e.y)<=(this.element==='magnetic'?540:360)){this.attack('lash');return}
   const tree=this.r.areaInfo.trees.find(t=>t.hides.includes(this.goal));
   const b=tree?.branches.find(b=>b.top===e.y);
   if(b&&b.dir===tree.side&&dx*tree.side>0){
    const other=this.r.areaInfo.trees.find(t=>t!==tree),level=tree.branches.indexOf(b),target=other.branches[level];
    const edge=tree.side>0?b.right:b.left,landing=tree.side>0?target.left:target.right;
    if(Math.abs(landing-edge)<300){
     if(Math.abs(ruinsLocal(e.x)-edge)>4){this.state='branch';e.x+=tree.side*3;return}
     this.start('leap',36,{x:e.x,tx:ruinsWorld(landing),y:e.y,ty:target.top});this.goal=other.hides[level+1];return;
    }
   }
   this.drop();return;
  }
  if(ready&&f>=this.turn){
   this.turn=f+45;
   if(f>=Math.max(this.hideLock,this.hideAt)&&this.element!=='earth'&&this.mood!=='angry'&&this.rng()<(fear?.6:.3)){this.vanish();return}
   if(this.rng()<this.stats.climb){
    const tree=this.r.areaInfo.trees[ruinsLocal(e.x)<560?0:1];this.route(tree.hides[1+Math.floor(this.rng()*3)]);return;
   }
  }
  if(fear&&p.move&&d<185&&f>=(this.evadeAt||0)){
   this.evadeAt=f+120;
   this.start('leap',26,{x:e.x,tx:clamp(e.x-e.face*158,ruinsWorld(CHROMASHADE.edge),ruinsWorld(W-CHROMASHADE.edge)),y:0,ty:0});
   return;
  }
  if(ready&&d<=CHROMASHADE.attacks.swipe.range-5&&!fear){this.attack('swipe');return}
  if(ready&&Math.hypot(d,p.y)<=(this.element==='magnetic'?540:360)&&(!fear||d>260)){this.attack('lash');return}
  const move=fear?(d<300?-1:d>450?1:0):d>CHROMASHADE.body+10?1:0;
  this.state=move<0?'retreat':move?'crawl':'idle';
  e.x=clamp(e.x+move*e.face*(this.mood==='angry'?4.3:3.1),ruinsWorld(CHROMASHADE.edge),ruinsWorld(W-CHROMASHADE.edge));
 }
 tickOnce(){if(this.ticked!==this.f){this.ticked=this.f;this.tick()}}
 tick(){
  const g=this.g,p=g.p,e=this.e,f=this.f;
  if(e.hp<=0){
   if(this.state!=='defeat')this.start('defeat',84);
   if(this.state==='defeat'){e.y=Math.max(0,e.y-6);if(f-this.since>=84){this.r.done=true;this.r.cleared.add(this.r.area)}}
   return;
  }
  if(!p.hp||g.options.ai==='idle')return;
  if(this.e.y>0&&this.f-this.airAt>480&&!this.hidden&&!this.action&&this.queue.length){this.queue=[];this.drop()}
  if(this.element&&f>=this.expires){this.element='';this.slot=null;this.copyAt=f+120}
  if(this.pull&&f<=this.pull.until)p.x=this.r.travel(g,p,p.x+(this.pull.x-p.x)/(this.pull.until-f+1));
  if(this.burn>=f&&f>=this.burnTick){this.harm(p.max*.02);this.burnTick+=60}
  if(this.r.storm.flashAt===f)this.reveal=Math.max(this.reveal,f+30);
  this.watch();
  this.separate();
  if(e.frozenUntil>f)return;
  if(this.hidden&&this.mood==='psychotic'&&f>=this.moodAt){
   this.mood='normal';this.moodAt=f+900;this.record('mood','normal');
  }
  if(f>=this.moodAt&&['angry','psychotic'].includes(this.mood)&&this.action){
   this.mood=this.chooseMood();this.moodAt=f+(this.mood==='sad'?240:900);this.record('mood',this.mood);
  }
  if(f>=this.moodAt&&!this.hidden&&!this.action){
   this.queue=[];this.moodChange(this.chooseMood());return;
  }
  const m=this.action;
  if(m){
   const t=f-this.since,u=clamp(t/m.duration,0,1);
   if(m.attack)this.runAttack(m,t);
   if(m.state==='fall'||m.state==='drop')e.y=m.y*(1-u*u);
   if(m.state==='leap'){e.x=m.x+(m.tx-m.x)*u;e.y=m.y+(m.ty-m.y)*u+304*u*(1-u)}
   if(t>=m.duration&&this.action===m)this.finish(m);
   return;
  }
  if(this.hidden){this.hideStep();return}
  if(this.mood==='sad'){this.decide();return}
  if(this.queue.length){this.travel();return}
  this.decide();
 }
}

const CHROMA_TINT={normal:'#ffacc8',fire:'#ff8030',storm:'#a2ff65',ice:'#9aeaff',earth:'#e6ae63',magnetic:'#dd8cff'};
function chromaFrame(b){
 const m=b.action,n=ChromaArt.moves[b.state].frames,t=b.f-b.since;
 if(!m)return Math.floor((b.state==='idle'?b.f/6:b.f/4))%n;
 if(m.attack){
  const first=m.id==='double'||m.id==='ambush'?5:4;
  if(t<m.tell)return Math.min(first-1,Math.floor(t/m.tell*first));
  return Math.min(n-1,first+Math.floor((n-first)*(t-m.tell)/(m.duration-m.tell)));
 }
 return Math.min(n-1,Math.floor(t*n/m.duration));
}
// A small LRU avoids decoding all the 6-column PNGs on phones. Draw the same
// articulated layers as the atlas builder, at native display scale.
const chromaCache=new Map();
function chromaCell(id,i,mood,element){
 if(!ChromaArt.ready())return {canvas:document.createElement("canvas"),mouth:[0,0],tip:[0,0]};
 const key=[id,i,mood,element].join(':');
 if(!chromaCache.has(key)){
  const canvas=document.createElement('canvas');canvas.width=660;canvas.height=640;
  const ctx=canvas.getContext('2d');ctx.translate(330,420);ctx.scale(1.4,1.4);
  const points=ChromaArt.draw(ctx,id,i,mood,element);
  if(chromaCache.size>=64)chromaCache.delete(chromaCache.keys().next().value);
  chromaCache.set(key,{canvas,...points});
 }
 return chromaCache.get(key);
}
// Dynamic portrait details use the animated rig anchors in facing-right stage space.
function chromaMantle(c,b,tip,mouth,front){
 const el=b.element,f=b.f,[tx,ty]=tip,[mx,my]=mouth;
 if(!el)return;
 const backY=clamp(my-38,-113,-65),wave=Math.sin(f*.17);
 c.save();
 if(el==='fire'){
  const hot=FIRE_PALETTES.orange;
  if(!front){
   for(let j=0;j<18;j++){
    const a=j*Math.PI/9;
    firePlume(c,tx+39*Math.cos(a),ty+39*Math.sin(a),36,39+12*Math.sin(a*3+f*.22),f+j,.95,hot,a+1.1);
   }
   for(let j=0;j<13;j++)firePlume(c,-82+j*14,backY+22,46,64+18*Math.sin(j+f*.21),f+j*2,.98,hot,-.46);
   firePlume(c,mx-33,my-49,43,66,f,.98,hot,-.6);
  }else{
   for(let j=0;j<13;j++){
    const a=j*2.4,r=(f*1.7+j*13)%100;
    ellipse(c,110*Math.cos(a)-r*.31,-23-r,1.5,2.7,rgb('255,178,42',1-r/100));
   }
   for(const dx of [-84,58,124])firePlume(c,dx,-4,48,49+9*wave,f+dx+120,.84,hot,-.24);
   for(let j=0;j<6;j++)firePlume(c,-64+22*j,backY+25,26,38+12*Math.sin(j+f*.27),f+5*j,.83,hot,-.28);
  }
 }else if(el==='ice'){
  if(!front){
   for(let j=0;j<16;j++)drawIceShard(c,-98+j*12,backY+23,19,35+17*Math.sin(j*2)**2,-21);
   for(let j=0;j<17;j++){
    c.save();c.translate(tx,ty);c.rotate(j*6.283/17);drawIceShard(c,0,-35,13,16+9*Math.sin(j*5)**2,-6);c.restore();
   }
  }else{
   for(let j=0;j<5;j++)drawIceShard(c,-84+j*35,-22,12,24+j%3*5,-11);
   for(let j=0;j<4;j++)paintHyochuMist(c,-114+69*j,-13,71,27,(f*.014+j*.27)%1,.59);
   for(let j=0;j<20;j++)ellipse(c,Math.sin(j*36+f*.018)*164,-(f+j*47)%144,1.5,1.5,'#f1ffffce');
  }
 }else if(el==='earth'){
  if(!front){
   for(let i=0;i<6;i++)earthRock(c,-73+26*i,backY+8,53,43+11*Math.cos(i*2),i,-.5);
  }else{
   for(let i=0;i<4;i++)earthRock(c,-76+37*i,backY+24+6*Math.sin(i),44,31,i,.22);
   for(let i=0;i<6;i++){
    const a=i*.97+f*.009;earthRock(c,tx+39*Math.cos(a),ty+39*Math.sin(a),25,15,i,a+1.4);
   }
  }
 }else{
  const mag=el==='magnetic',color=mag?'#e07bff':'#bbff48';
  c.shadowColor=mag?'#c533ff':'#33ff67';c.shadowBlur=7;
  for(let j=0;j<4;j++){
   const a=f*.051+j*Math.PI/2;
   // Short arcs that hug his body, like the portrait's ribbons, not a wide oval halo.
   const rx=128-j*8,ry=34+j*3;
   c.save();c.translate(-8,-60);c.rotate(-.16+j*.07);
   c.beginPath();c.ellipse(0,0,rx,ry,0,a,a+1.05);
   c.strokeStyle=j%2?color:mag?'#faeaff':'#40ff94';c.lineWidth=front?1.2:2.2;c.globalAlpha=front?.5:.7;c.stroke();
   if(mag&&front){
    c.translate(rx*Math.cos(a+1.05),ry*Math.sin(a+1.05));c.rotate(a+2.6);
    poly(c,[[-20,0],[0,-6],[32,0],[0,6]],'#ecafff',1.5,'#49295e');
    poly(c,[[-20,0],[0,-6],[32,0]],'#fdf5ff',1,'#d9bdff');
   }
   c.restore();
  }
  if(front){
   for(let j=0;j<3;j++){
    const a=f*.09+j*2.1;
    paintAssassinArc(c,tx+39*Math.cos(a),ty+39*Math.sin(a),tx+47*Math.cos(a+1.2),ty+47*Math.sin(a+1.2),f+j,color,1.7);
   }
   paintAssassinArc(c,-76,backY+18,63,backY+17*wave,f,color,1.2);
  }
 }
 c.restore();
}
// Reuse the same cel selection, effect sources and projectile painters as Reina.
function chromaReinaFX(c,b,m,t,x,y,tx,ty){
 const {form,id}=m.copy,g=b.g,d=b.e.face,f=b.f,px=ruinsLocal(b.e.x),floor=FLOOR-b.e.y;
 const v=clamp(1+t/Math.max(5,Math.min(m.tell,17)),0,1),u=clamp(t/25,0,1);
 const bx=x+(tx-x)*v,by=y+(ty-y)*v,alpha=clamp((29-t)/12,0,1);
 const mood=ChromaArt.palettes[b.mood][0],col=CHROMA_TINT[form],key=id==='finisher'?'combo':id;
 const def=art[form]?.stage23Moves?.[key];
 if(t<0){
  templeGlow(c,x,y,12+22*v,'255,248,203',.55*v);
  c.strokeStyle=mood;c.lineWidth=3;c.beginPath();c.arc(x,y,23-10*v,0,6.283*v);c.stroke();
 }
 c.save();c.globalAlpha*=alpha;
 if(def?.fx){
  const first=id==='finisher'?def.frames-6:0,last=def.frames-1;
  const contact=Array.isArray(def.hit)?def.hit.at(-1):def.hit??(first+Math.floor((last-first)*.45));
  const index=Math.round(t<0?first+(contact-first)*(1+t/m.tell):contact+(last-contact)*u);
  const cel=art[form]['stage23_'+key+'_'+index];
  if(cel?.effectSource){
   c.save();c.translate(px+d*42,floor);c.scale(d*cel.scale,cel.scale);
   c.drawImage(cel.effectSource,-cel.px,-cel.py);c.restore();
  }
 }
 if(t< -17||t>=29){c.restore();return}
 const palette=FIRE_PALETTES.orange;
 if(id==='unique'){
  if(form==='ice')paintJungleHail(c,g,{at:f-t-31,x:tx,hits:t>=0?[{x:tx,y:ty,at:f-t}]:[]},b.e);
  else if(t>=-5&&t<14){
   paintAssassinArc(c,tx+32,-20,tx,ty,f,'#f8fff0',4);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,len=36+Math.max(0,t)*12;
    paintAssassinArc(c,tx,ty,tx+Math.cos(a)*len,ty+Math.sin(a)*len,f+i*5,'#f6fbc1',2.7);
   }
  }
 }else if(id==='power'){
  if(t<8)for(const delta of [-11,11]){
   const ax=bx+d*Math.max(0,t)*9,ay=by+delta;
   const shot={charged:true,dir:d,x:ax,y:FLOOR-ay,fromX:x,fromY:FLOOR-ay,style:'ganshi'};
   if(form==='earth')paintEarthProjectile(c,shot,0,f);
   else if(form==='storm')paintStormArrow(c,ax,ay,shot,f);
   else if(form==='fire')paintFlameFletch(c,ax,ay,shot,f,palette);
   else if(form==='ice')paintIceArrow(c,ax,ay,shot,f);
   else if(form==='magnetic'){c.save();c.translate(ax,ay);c.scale(d,1);paintIronBolt(c,true);c.restore()}
   else{stroke(c,ax-45*d,ay,ax,ay,'#ffc7e9',3);poly(c,[[ax+7*d,ay],[ax-9*d,ay-5],[ax-9*d,ay+5]],'#fff',1,col)}
  }
 }else if(form==='normal'){
  const a=Math.max(0,t+4);
  if(id==='dragon')paintTenkuSlash(c,px+42*d,{dir:d,path:tenkuBladePath()},a);
  else if(id==='spin')paintShidareCrescents(c,px,floor-89,d,a,alpha);
  else if(t>=-4){
   const hit={charge:3,slash:4,drop:1,flying:0,hyper:2,finisher:4}[id];
   for(let j=0;j<(id==='hyper'?4:1);j++){
    if(a<j*4)continue;
    paintHanafubuki(c,g,{start:f-a+j*4,life:25,x:px+9*d,y:id==='drop'? -46:0,dir:d,move:(hit+j)%5},0);
   }
   if(id==='finisher'&&t>=0)paintHanafubuki(c,g,{start:f-t,life:24,x:tx,y:0,dir:d,kind:'hanafubukiImpact'},0);
  }
 }else if(form==='fire'){
  if(id==='charge')paintHanabiBall(c,bx,by,20+9*u,f,palette,-d*1.57);
  else if(id==='hyper')paintFlameCrest(c,bx,by,{dir:d,index:4,height:79,life:Math.max(0,24-t),remaining:0,tilt:0},f,palette);
  else if(id==='dragon'){
   for(let j=0;j<9;j++)firePlume(c,tx+(j-4)*21,FLOOR,65,35+v*(86+32*Math.sin(j+f*.18)),f+j,.9,palette,-d*.18);
  }else if(id==='spin'){
   for(let j=0;j<14;j++){const a=f*.23+j*.449;firePlume(c,px+72*Math.cos(a),floor-84+72*Math.sin(a),41,78,f+j,.93,palette,a)}
  }else{
   const angle={slash:.7,drop:-.5,flying:-1.2,finisher:0}[id];
   c.save();c.translate(tx,ty);c.scale(d,1);c.rotate(angle);
   paintFireSweep(c,-38,0,{move:id==='drop'?'drop':'charge',dir:1,part:0,start:b.since},clamp((t+6)/32,0,1),palette);c.restore();
   if(id==='flying'&&t>=0)paintRunningFireball(c,tx+d*t*6,ty-t*2,{dir:d,life:40-t},f,palette);
  }
 }else if(form==='ice'){
  if(id==='hyper')paintIceBeam(c,x,y,bx,d,f);
  else if(id==='dragon'){if(v>.2&&!(b.shield>f))paintIceWallColumn(c,px+d*111,floor)}
  else if(id==='spin'){
   for(let j=-3;j<=3;j++)drawIceShard(c,bx+j*28,by+55*Math.sin(j*2),19,64,d*26);
  }else{
   const h={charge:88,slash:61,drop:137,flying:38,finisher:104}[id];
   for(let j=-3;j<=3;j++)drawIceShard(c,tx+j*19,FLOOR,24,(h-4*Math.abs(j))*v,d*(id==='charge'?63:12));
   paintHyochuMist(c,tx,ty+47,102,51,(f*.04)%1,.81);
  }
 }else if(form==='storm'){
  if(id==='hyper'||id==='charge'){
   c.save();c.translate(bx,FLOOR);const scale=id==='hyper'?.88:.56;c.scale(scale,scale);c.translate(-bx,-FLOOR);
   paintOtatsuFunnel(c,g,{x:bx,room:g.room,dir:d,fired:f-t-17},0);c.restore();
  }else if(id==='flying')paintRaikoBolt(c,bx,by,{x:bx,origin:x,dir:d},f);
  else{
   const high=id==='dragon'||id==='spin';
   TorraineElementalEffects.paintLightning(c,high?tx+44:x,high?0:y,bx,by,f,.97,3,true);
   if(id==='spin'||id==='finisher')for(let j=-1;j<=1;j++)paintAssassinArc(c,bx,by,bx+j*83,by+73,f+j,'#eeff97',2.6);
   if(!high)drawArrowWind(c,bx,by,d,f,144,.98,true);
  }
 }else if(form==='magnetic'){
  const a=f*.13;
  if(id==='hyper'||id==='finisher'||id==='slash'){
   const back=id==='hyper'?u:0,sx=bx+(x-bx)*back,sy=by-63*Math.sin(Math.PI*back);
   paintMagneticComboBlade(c,0,{x:sx,y:FLOOR-sy,angle:id==='hyper'?a*3:d*(t*.14+.3)});
   paintAssassinArc(c,x,y,sx,sy,f,'#da80ff',2);
  }else if(id==='flying'){
   for(let j=-1;j<=1;j++)paintAssassinArc(c,x,y+j*9,bx,by+j*29,f+j,'#f6b4ff',2.6);
  }else{
   const n=id==='dragon'?3:id==='drop'?5:id==='charge'?9:14;
   for(let j=0;j<n;j++){
    const z=a+j*6.283/n,r=id==='spin'?34+u*175:64;
    const X=bx+Math.cos(z)*r,Y=by+Math.sin(z)*r;
    templeGlow(c,X,Y,25,'201,75,255',.95);
    if(id==='dragon')ellipse(c,X,Y,11,11,'#fad9ff');
    else{c.save();c.translate(X,Y);c.rotate(z);paintKuroganeSprite(c,j%6,43);c.restore()}
   }
  }
 }else if(form==='earth'){
  const shape={charge:'spikes',slash:'fault',drop:'slab',flying:'wall',dragon:'pillar',hyper:'rubble',spin:'crater',finisher:'spikes'}[id];
  const h={pillar:212,wall:139,slab:82,spikes:103,fault:63,crater:64,rubble:43}[shape];
  earthRise(c,shape,tx,FLOOR,h>120?112:201,h,h*v,d,alpha);
  if(id==='spin'&&t<4)earthRock(c,tx,ty-245*(1-v),119,124,3,f*.08);
  if(t>=0){
   earthDust(c,tx,FLOOR-16,81+u*54,alpha*.89);
   for(let j=0;j<12;j++)earthRock(c,tx+(j-6)*24*u,FLOOR-9-Math.sin(u*Math.PI)*(45+j%5*26),17+j%3*8,22,j,f*.14+j);
  }
 }
 c.restore();
}
function chromaEffects(c,b,x,y){
 const m=b.action,f=b.f,p=b.g.p;
 if(!m?.attack)return;
 const age=f-b.since,t=age-m.tell,tx=ruinsLocal(m.tx),ty=FLOOR-m.ty;
 const tint=m.copy?CHROMA_TINT[m.copy.form]:ChromaArt.palettes[b.mood][0];
 c.save();c.lineCap='round';c.lineJoin='round';
 if(m.id==='lash'&&t<0){
  const puff=1+t/m.tell;
  ellipse(c,x-b.e.face*17,y+6,11+puff*8,7+puff*10,ChromaArt.palettes[b.mood][1]);
  templeGlow(c,x-b.e.face*16,y-11,6+5*puff,'255,247,130',.95);
 }
 if(m.id==='pounce')ellipse(c,tx,FLOOR,48+8*Math.sin(age*.6),9,'#e842486b');
 if(m.copy?.ranged||m.id==='lash'){
  if(t<0){
   c.strokeStyle=tint;c.lineWidth=2;c.beginPath();c.arc(tx,ty,12-t*.7,0,Math.PI*2);c.stroke();
   stroke(c,tx-6,ty,tx+6,ty,tint,1);stroke(c,tx,ty-6,tx,ty+6,tint,1);
  }
 }
 if(m.id==='lash'){
  if(t>=-6&&t<16){
   const length=clamp(1-(t<0?-t/6:t/16),0,1),endX=x+(tx-x)*length,endY=y+(ty-y)*length;
   if(b.tongue?.naturalWidth){
    c.translate(x,y);c.rotate(Math.atan2(endY-y,endX-x));
    const i=Math.floor((t+6)/2)%12;
    c.drawImage(b.tongue,i%6*256,Math.floor(i/6)*48,256,48,0,-17,Math.hypot(endY-y,endX-x),34);
   }else{stroke(c,x,y,endX,endY,'#631831',10);stroke(c,x,y,endX,endY,'#ff7392',6);ellipse(c,endX,endY,11,7,'#f3517c')}
  }
 }else if(m.copy){
  chromaReinaFX(c,b,m,t,x,y,tx,ty);
 }else if(t<0)templeGlow(c,x,y+18,24+8*Math.sin(f*.4),'255,225,122',.9);
 else if(t<11||((m.id==='double'||m.id==='ambush')&&t>=12&&t<23)){
  c.translate(x,y);c.scale(b.e.face,t>=12?-1:1);c.rotate((t%12)*.21-1);
  for(let j=0;j<3;j++){c.beginPath();c.arc(-38,0,58+j*11,-1.2,1.1);c.strokeStyle=j===1?'#fff7ca':tint;c.lineWidth=4;c.stroke()}
 }
 c.restore();
}
function paintChromashade(c,g,offset,e){
 const b=g.ruins.chroma;if(!b||g.ruins.done)return;
 const f=g.frame,x=e.x-offset,y=FLOOR-e.y,i=chromaFrame(b),id=b.state,t=f-b.since;
 const hidden=b.hidden,remaining=b.deadline-f;
 const revealAge=f-b.reappearAt;
 const {canvas,mouth,tip}=revealAge<12&&id==='stun'?chromaCell('appear',revealAge,b.mood,b.element):chromaCell(id,i,b.mood,b.element);
 c.save();c.translate(x,y);c.scale(e.face,1);
 if(!hidden&&e.y===0)ellipse(c,-6,0,117,11,'#07122666');
 if(hidden||b.rustle>f){
  for(let j=0;j<12;j++){
   const u=(f/30+j*.21)%1;
   const angle=f*.37+j*9;
   c.save();c.translate(Math.sin(j*6.9)*60+Math.sin(angle)*9,-67+u*81);c.rotate(angle);
   ellipse(c,0,0,5,2.3,id.startsWith('climb')?'#c49359':j%2?'#b7e74d':'#509b39');c.restore();
  }
  if(hidden&&remaining<=60){templeGlow(c,94,-88,21,'255,37,22',1);ellipse(c,94,-88,6,2,'#fff6bb')}
 }
 if(!hidden||b.reveal>f){
  c.save();
  if(hidden){c.globalAlpha=.47;c.shadowBlur=16;c.shadowColor='#ccfcff'}
  if(b.flash>f)c.filter='brightness(2.1)';

  if(id==='fade'||id==='appear'||revealAge<12&&id==='stun'){const progress=clamp(id==='stun'?revealAge/12:t/20,0,1);c.beginPath();c.rect(-207+(id==='fade'?progress:1-progress)*410,-320,430,421);c.clip()}
  const draw=img=>c.drawImage(img,-330/1.4,-420/1.4,660/1.4,640/1.4);
  chromaMantle(c,b,tip,mouth,false);
  draw(canvas);
  chromaMantle(c,b,tip,mouth,true);
  if(id==='defeat'){
   c.save();c.beginPath();c.rect(210-420*clamp(t/58,0,1),-390,425,500);c.clip();
   c.filter='grayscale(1)';draw(canvas);c.restore();
  }
  if(id==='ripple'){
   const u=t/30;c.save();c.beginPath();c.rect(-210,-250,420*(1-u),325);c.clip();draw(chromaCell(id,i,b.old,b.element).canvas);c.restore();
   templeGlow(c,177-u*354,-69,53,'247,238,185',.78);
  }
  if(b.slot&&!b.element){
   const [tx,ty]=tip,col=CHROMA_TINT[b.slot.form]||'#fff';
   c.save();c.shadowColor=col;c.shadowBlur=14;
   c.beginPath();
   for(let n=0;n<=72;n++){
    const a=n*.16+f*.045,r=14+n*.39;
    c.lineTo(tx+Math.cos(a)*r,ty+Math.sin(a)*r);
   }
   c.strokeStyle=col;c.lineWidth=3;c.stroke();
   ellipse(c,tx,ty,18,18,'#121327');c.lineWidth=3;c.strokeStyle=col;c.stroke();
   text(c,({power:'➶',hyper:'✦',charge:'»',dragon:'↑',drop:'↓',slash:'╱',spin:'⟳',flying:'➤',finisher:'★',unique:'ϟ'})[b.slot.id]||b.slot.name[0].toUpperCase(),tx,ty+5,18,col,'center',true);c.restore();
  }
  if(id==='stun'||id==='down')for(let j=0;j<3;j++){const v=j*2.09+f*.14;text(c,'✦',76+Math.sin(v)*32,-139+Math.cos(v)*6,21,'#ffe163','center',true)}
  if(b.healGlow>f)templeGlow(c,145-(f-b.healGlow+54)*5,-70,75,'97,255,99',.95);
  if(b.shield>f){
   templeGlow(c,103,-75,85,'115,235,255',.45);
   for(let j=-2;j<=2;j++)drawIceShard(c,112+j*7,-2,14,141-22*Math.abs(j),j*5,.83);
  }
  c.restore();
 }
 c.restore();
 if(!hidden)chromaEffects(c,b,x+e.face*mouth[0],y+mouth[1]);
}
function chromaHUD(c,g){
 const b=g.ruins.chroma,e=b.e,p=g.p,f=g.frame;
 if(g.ruins.done)return;
 const x=ruinsLocal(p.x),y=FLOOR-p.y;
 if(p.chromaDisarm>f){
  templeGlow(c,x-p.face*19,y-79,33,'212,89,255',.9);
  stroke(c,x-15*p.face,y-80,x-78*p.face,y-34,'#df82ff',4);
  for(let j=0;j<3;j++)paintAssassinArc(c,x-14*p.face,y-82+j*3,x-79*p.face,y-37+j*3,f+j,'#eba1ff',1.2);
  text(c,'⚔  Disarmed',200,542,13,'#df92ff','center',true);
 }
 if(b.shock>f)paintAssassinArc(c,x,y-74,x+b.arcDir*120,y-65,f,'#e8ff87',2.3);
 if(b.freeze>f)for(let j=-2;j<=2;j++)drawIceShard(c,x+j*12,y,24,102-Math.abs(j)*13,j*9,.78);
 if(b.freeze>f||b.burn>f||b.shock>f)templeGlow(c,x,y-71,83,b.burn>f?'255,78,13':'67,219,255',.68);
 const mood=b.mood[0].toUpperCase()+b.mood.slice(1),col=ChromaArt.palettes[b.mood][0];
 round(c,332,10,456,65,11,'#101121ed');
 text(c,'CHROMASHADE   '+(b.phase===1?'I':'II'),349,31,15,'#fff3c5','left',true);
 text(c,mood+(b.element?'  /  '+b.element.toUpperCase():''),769,31,14,col,'right',true);
 bar(c,350,39,420,e.hp/e.max,col);
 text(c,b.hidden?'Listen for leaves…':b.show>f?b.line:b.slot?'Mimic  ·  '+b.slot.name:Math.ceil(e.hp)+' / '+e.max,560,66,12,'#e7edf8','center',true);
}
