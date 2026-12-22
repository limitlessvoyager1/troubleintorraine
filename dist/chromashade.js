// Twinveil Hollow. All timers are simulation frames, all x coordinates here are world coordinates.
const CHROMASHADE=Object.freeze({
 hp:2550,crawl:3.1,climb:3,perch:480,gap:300,sight:500,rear:200,
 ripple:30,fade:20,ambush:360,panic:240,hide:1200,copyDelay:120,stored:1200,duration:720,
 disarm:180,immune:300,healDelay:1200,heals:3,copyScale:.8,ambushDamage:.22,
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
  swipe:{name:'Claw Swipe',tell:20,damage:8,range:120,end:45},
  double:{name:'Double Swipe',tell:20,damage:8,range:120,end:54},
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
 if(id==='unique')return m.spec;
 const def=m.def||playerDefinition(form,m.id),windows=def.windows||[],n=C.copyable.indexOf(id);
 const pose=id==='finisher'?'finisher':C.poses[form][n];
 const range=['beam','volley','summon','boomerang','tornado'].includes(pose)||isRemote(form,id);
 const damage=windows.reduce((v,w)=>v+(w.damage||0),0);
 let base=damage||C.payload[form][n];
 if(id==='finisher'){
  base=form==='earth'?HANAFUBUKI[4].damage*1.8:form==='magnetic'?KUGUTSU.hits[2].damage:windows.at(-1)?.damage||18;
 }else if(id==='power'){
  base=({earth:32,magnetic:MAG_LAUNCHER.boltDamage,ice:ICE_ARROWS.power.damage*2,storm:STORM_ARROWS.power.damage*2})[form]??damage*2;
 }else if(form==='earth')base=C.payload[form][n];
 return {id,form,name:def.name||id,pose,damage:base,range:range?Math.max(440,windows[0]?.reach||0):windows[0]?.reach||164,
  tell:Math.max(5,windows[0]?.first||18),ranged:range};
}
function chromaSpawn(g,r){
 const e=Object.assign(freshActor(ruinsWorld(776),CHROMASHADE.hp,-1),{kind:'chromashade',boss:true,chromashade:true,floorY:0});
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
 get spots(){return this.r.areaInfo.trees.flatMap(t=>t.hides)}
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
  if(!spec||this.slot||this.f<this.copyAt||!this.sees())return false;
  this.slot={...spec,at:this.f};this.say('Copied · '+spec.name,'ruinsGrip');this.record('copied',spec.name);return true;
 }
 watch(){
  const g=this.g,m=g.p.move,form=g.currentGem();
  if(m!==this.lastSeen||m?.remote?.step!==this.lastStep){
   this.lastSeen=m;this.lastStep=m?.remote?.step;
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
  const q=this.slot;if(!q||this.element||this.f<this.afterAmbush)return false;
  const deadline=this.f-q.at>=1200;
  if(q.element){
   if(!deadline&&this.g.currentGem()===CHROMASHADE.weak[q.form])return false;
   this.element=q.form;this.expires=this.f+720;this.start('burst',30);
   this.say(q.form.toUpperCase()+' · 12s','spiritCharge');this.record('form',q.form);return true;
  }
  const d=Math.abs(this.g.p.x-this.e.x);
  if(!deadline&&(d>q.range+35||this.rng()>(this.mood==='happy'?.9:.6)))return false;
  this.slot=null;this.copyAt=this.f+120;this.attack('copy',q);return true;
 }
 hurt(raw,move,element,part,source){
  const e=this.e,g=this.g,f=this.f;
  if(e.hp<=0||raw<=0)return false;
  if(this.shield>f){this.shield=0;return true}
  if(element==='lightning'||element==='wind')element='storm';
  const affinity=this.element&&this.element===element?.5:CHROMASHADE.weak[this.element]===element?1.25:1;
  const n=raw*this.stats.in*affinity*(element==='earth'&&!source?.earthMove?EARTH.damage:1);
  if(!g.options.trollHP)e.hp=Math.max(0,e.hp-n);
  g.fx('number',e.x,e.y+125,{amount:Math.round(n),which:e.kind,life:32});this.flash=f+5;
  if(!e.hp){this.hidden=false;this.queue=[];this.start('defeat',84);this.say('Enough…','ruinsSlab');return true}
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
  if(this.mood==='psychotic'&&this.action?.attack)this.stun(90);
  else if(e.y>0)this.stun(60,true);
  else if(f-this.lastHit>34||this.action?.attack){
   this.queue=[];this.start('hit',15);this.lastHit=f;this.next=Math.max(this.next,f+20);
  }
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
  if(this.f%(remaining<120?18:50)===0)this.g.sound?.('ruinsGrip');
  if(!this.queue.length&&this.f>=this.next){
   const options=this.spots.filter(t=>t!==this.goal).sort((a,b)=>Math.abs(a.x-ruinsLocal(p.x))-Math.abs(b.x-ruinsLocal(p.x)));
   this.route(options[Math.floor(this.rng()*Math.min(4,options.length))]);
  }
  this.travel();
 }
 attack(id,q){
  const p=this.g.p,e=this.e,dx=p.x-e.x;
  if(id!=='ambush'&&(p.down>this.f||p.hp<=0))return;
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
  if(m.id==='ambush'){this.harm(p.max*.22,true);return}
  const amount=(m.copy?m.damage*.8:p.max*m.damage*.01)*this.stats.out;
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
   this.pull={until:f+14,x:e.x+dir*85};
   if(this.mood!=='fearful')this.follow=true;
  }
  if(m.id==='pounce'||this.element==='earth'&&['double','swipe'].includes(m.id)){p.down=f+62;p.downStart=f;p.downDir=dir;p.downLanded=false;p.move=null}
  if(this.element==='fire'){this.burn=f+180;this.burnTick=f+60}
  if(this.element==='ice'){
   this.slow=f+90;
   if(['double','swipe'].includes(m.id)&&this.rng()<.2){p.stagger=f+45;this.freeze=f+45}
  }
  if(this.element==='storm'){
   this.shock=f+16;
   for(const target of g.visibleEnemies())if(target!==e&&Math.abs(target.x-p.x)<120)g.applyDamage(target,3,0,dir,'Arc',0,'storm');
  }
  if(this.element==='magnetic'){
   p.x=this.r.travel(g,p,p.x-dir*Math.min(60,gap));
   if(g.currentGem()!=='magnetic'&&!(this.immunity>f)&&this.rng()<.5){
    p.chromaDisarm=f+180;this.immunity=f+480;g.comboLink=g.chargeGesture=null;p.move=null;lowerGuard(g,true);g.sound?.('guardJam');
   }
  }
 }
 runAttack(m,t){
  const e=this.e,p=this.g.p;
  if(m.id==='pounce'||m.id==='ambush'){
   const sneak=m.id==='ambush',u=clamp((t-(sneak?0:28))/(sneak?12:18),0,1);
   const tx=sneak?p.x-e.face*79:m.tx;
   e.x=clamp(m.ox+(tx-m.ox)*u,ruinsWorld(54),ruinsWorld(1066));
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
   this.state='sulk';const base=ruinsWorld(ruinsLocal(e.x)<560?266:854);e.x+=clamp(base-e.x,-1,1);return;
  }
  if(e.y&&f-this.airAt>=480){this.drop();return}
  const ready=f>=this.next&&p.down<=f;
  if(ready&&this.useSlot())return;
  if(e.y){
   this.state='perch';if(!ready)return;
   if(e.y>p.y&&d<=150){this.attack('pounce');return}
   if(Math.hypot(dx,p.y-e.y)<=360){this.attack('lash');return}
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
   this.start('leap',26,{x:e.x,tx:clamp(e.x-e.face*158,ruinsWorld(80),ruinsWorld(1040)),y:0,ty:0});
   return;
  }
  if(ready&&d<=120&&!fear){this.attack('swipe');return}
  if(ready&&Math.hypot(d,p.y)<=(this.element==='magnetic'?540:360)&&(!fear||d>260)){this.attack('lash');return}
  const move=fear?(d<300?-1:d>450?1:0):d>102?1:0;
  this.state=move<0?'retreat':move?'crawl':'idle';
  e.x=clamp(e.x+move*e.face*(this.mood==='angry'?4.3:3.1),ruinsWorld(88),ruinsWorld(1032));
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
  if(this.element==='ice'&&this.g.currentGem()==='ice')this.freeze=0;
  if(this.element&&f>=this.expires){this.element='';this.slot=null;this.copyAt=f+120}
  if(this.pull&&f<=this.pull.until)p.x=this.r.travel(g,p,p.x+(this.pull.x-p.x)/(this.pull.until-f+1));
  if(this.burn>=f&&f>=this.burnTick){this.harm(p.max*.02);this.burnTick+=60}
  if(this.r.storm.flashAt===f)this.reveal=Math.max(this.reveal,f+30);
  this.watch();
  if(e.frozenUntil>f)return;
  if(this.hidden&&this.mood==='psychotic'&&f>=this.moodAt){this.mood='normal';this.moodAt=f+900;this.record('mood','normal')}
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
function chromaEffects(c,b,x,y){
 const m=b.action,f=b.f,p=b.g.p;
 if(!m?.attack)return;
 const age=f-b.since,t=age-m.tell,tx=ruinsLocal(m.tx),ty=FLOOR-m.ty;
 const tint=m.copy?CHROMA_TINT[m.copy.form]:ChromaArt.palettes[b.mood][0];
 c.save();c.lineCap='round';c.lineJoin='round';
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
  const v=clamp((t+10)/10,0,1),u=clamp((t+5)/32,0,1),k=b.e.face;
  const bx=m.ranged?x+(tx-x)*v:x+38*k,by=m.ranged?y+(ty-y)*v:y;
  c.globalAlpha=Math.max(0,1-u*u);c.shadowColor=tint;c.shadowBlur=9;
  templeGlow(c,bx,by,32+36*v,tint==='normal'?'250,180,200':'191,200,255',.45);
  const pose=m.pose;
  if(m.copy.id==='unique'){
   for(let j=-2;j<=2;j++){
    const xx=tx+j*34;
    if(m.form==='ice'){
     const yy=ty+58-440*((1-v+j*.09+1)%1);
     poly(c,[[xx-7,yy-49],[xx,yy-65],[xx+10,yy-51],[xx,yy+6]],'#99e0ff',2,'white');
    }else if(t>=-5&&t<13){
     let ax=xx,ay=-2;
     for(let n=1;n<=13;n++){
      const dx=xx+Math.sin(n*13+age+j)*23,dy=(ty+58)*n/13;
      stroke(c,ax,ay,dx,dy,'#d7ff59',4);stroke(c,ax,ay,dx,dy,'white',1.7);ax=dx;ay=dy;
     }
    }
   }
  }else if(m.form==='fire'&&m.copy.id==='charge'){
   for(let j=10;j>=0;j--){
    const px=bx-j*k*6,py=by+Math.sin(age*.53+j)*6;
    ellipse(c,px,py,24-j*1.8,21-j*1.7,j>4?'#fd5323':'#ffae1c');
   }
   ellipse(c,bx,by,14,13,'#fffac0');
  }else if(pose==='boomerang'){
   const angle=age*.42;
   c.translate(bx+(x-bx)*u,by-54*Math.sin(u*Math.PI));c.rotate(angle);
   poly(c,[[-63,0],[-42,-7],[36,-6],[36,6],[-42,7]],'#e8ecff',2,tint);
   stroke(c,36,-17,36,17,'#ffcc65',5);stroke(c,37,0,61,0,'#e8abff',7);
  }else if(pose==='guard'){
   for(let j=-2;j<=2;j++){
    const px=x+44*k+j*11,h=(166-15*Math.abs(j))*v;
    poly(c,[[px-12,FLOOR],[px-10,FLOOR-h+24],[px,FLOOR-h],[px+9,FLOOR-h+27],[px+11,FLOOR]],'#4db5ef',1.5,'#dbffff');
   }
  }else if(pose==='volley'){
   const dir=Math.atan2(ty-y,tx-x);
   c.translate(bx,by);c.rotate(dir);
   for(const d of [-9,9]){
    stroke(c,-79,d,3,d,tint,4);poly(c,[[7,d],[-10,d-5],[-10,d+5]],'#fff',1,tint);
   }
  }else if(pose==='beam'||pose==='pull'){
   if(t>=-6)for(let i=-2;i<=2;i++)stroke(c,x,y+i*3,bx,by+i*5,i?tint:'white',3);
  }else if(pose==='tornado'){
   for(let i=0;i<16;i++){
    const size=9+i*3;
    c.beginPath();c.ellipse(bx+Math.sin(i*.4+age*.2)*10,by+69-i*10,size,9,-.12,age*.25+i,age*.25+i+5);
    c.strokeStyle=i%3?tint:'white';c.lineWidth=3;c.stroke();
   }
  }else if(['quake','slam','dive'].includes(pose)&&m.form==='earth'){
   for(let j=0;j<5;j++){const xx=bx+(j-2)*28,base=FLOOR-b.e.y;poly(c,[[xx-16,base],[xx-8,base-99*v],[xx+10,base-118*v],[xx+16,base]],'#553f31',3,'#ac7849')}
  }else if(['summon','burst','guard','boomerang'].includes(pose)){
   for(let j=0;j<9;j++){
    const a=j*6.283/9+age*.13,r=pose==='guard'?64:18+u*148;
    c.save();c.translate(bx+Math.cos(a)*r,by+Math.sin(a)*r);c.rotate(a);
    poly(c,[[-19,0],[0,-6],[26,0],[0,6]],'#fff',1,tint);c.restore();
   }
  }else{
   c.translate(bx,by);c.scale(k,1);c.rotate((v+u)*3.8-2.7);
   for(let j=0;j<3;j++){
    c.beginPath();c.arc(-39,0,69+9*j,-1.3,1.2);c.lineWidth=5;c.strokeStyle=j===1?'white':tint;c.stroke();
   }
  }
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
  if(hidden&&remaining<=60)templeGlow(c,94,-88,21,'255,37,22',1);
 }
 if(!hidden||b.reveal>f){
  c.save();
  if(hidden){c.globalAlpha=.47;c.shadowBlur=16;c.shadowColor='#ccfcff'}
  if(b.flash>f)c.filter='brightness(2.1)';

  if(id==='fade'||id==='appear'||revealAge<12&&id==='stun'){const progress=clamp(id==='stun'?revealAge/12:t/20,0,1);c.beginPath();c.rect(-207+(id==='fade'?progress:1-progress)*410,-320,430,421);c.clip()}
  const draw=img=>c.drawImage(img,-330/1.4,-420/1.4,660/1.4,640/1.4);
  draw(canvas);
  if(id==='defeat'){
   c.save();c.beginPath();c.rect(210-420*clamp(t/58,0,1),-390,425,500);c.clip();
   c.filter='grayscale(1)';draw(canvas);c.restore();
  }
  if(id==='ripple'){
   const u=t/30;c.save();c.beginPath();c.rect(-210,-250,420*(1-u),325);c.clip();draw(chromaCell(id,i,b.old,b.element).canvas);c.restore();
   templeGlow(c,177-u*354,-69,53,'247,238,185',.78);
  }
  if(b.slot){
   const [tx,ty]=tip,col=CHROMA_TINT[b.slot.form]||'#fff';
   c.save();c.shadowColor=col;c.shadowBlur=14;ellipse(c,tx,ty,18,18,'#121327');c.lineWidth=3;c.strokeStyle=col;c.stroke();
   text(c,({power:'➶',hyper:'✦',charge:'»',dragon:'↑',drop:'↓',slash:'╱',spin:'⟳'})[b.slot.id]||b.slot.name[0].toUpperCase(),tx,ty+5,18,col,'center',true);c.restore();
  }
  if(id==='stun'||id==='down')for(let j=0;j<3;j++){const v=j*2.09+f*.14;text(c,'✦',76+Math.sin(v)*32,-139+Math.cos(v)*6,21,'#ffe163','center',true)}
  if(b.healGlow>f)templeGlow(c,145-(f-b.healGlow+54)*5,-70,75,'97,255,99',.95);
  if(b.element||b.shield>f){
   const col=CHROMA_TINT[b.element]||'#c3faff';c.shadowColor=col;c.shadowBlur=10;
   for(let j=0;j<9;j++){
    const u=(j*.11+f*.019)%1,dx=j*36-149,dy=-60-88*u;
    if(b.element==='magnetic'){
     const a=j*.7+f*.035;c.save();c.translate(166*Math.cos(a),-75+75*Math.sin(a));c.rotate(a+1.5);
     poly(c,[[-17,0],[2,-6],[23,1],[2,4]],col,2,'#fdf6ff');c.restore();
    }else if(b.element==='storm'||b.shield>f){
     c.beginPath();c.ellipse(0,-74,164-j*7,67-j*3,-.15,u*6,u*6+2.4);c.lineWidth=2;c.strokeStyle=j%2?'#fff477':col;c.stroke();
    }else if(b.element!=='earth')ellipse(c,dx,dy,2,3,col);
   }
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
  text(c,'⚔  Disarmed',200,542,13,'#df92ff','center',true);
 }
 if(b.freeze>f||b.burn>f||b.shock>f)templeGlow(c,x,y-71,83,b.burn>f?'255,78,13':'67,219,255',.68);
 const mood=b.mood[0].toUpperCase()+b.mood.slice(1),col=ChromaArt.palettes[b.mood][0];
 round(c,332,10,456,65,11,'#101121ed');
 text(c,'CHROMASHADE   '+(b.phase===1?'I':'II'),349,31,15,'#fff3c5','left',true);
 text(c,mood+(b.element?'  /  '+b.element.toUpperCase():''),769,31,14,col,'right',true);
 bar(c,350,39,420,e.hp/e.max,col);
 text(c,b.hidden?'Listen for leaves…':b.show>f?b.line:b.slot?'Mimic  ·  '+b.slot.name:Math.ceil(e.hp)+' / '+e.max,560,66,12,'#e7edf8','center',true);
}
