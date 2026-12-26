// Step 6 combat model. One tick per frame at 60 Hz. Coordinates in world pixels.
const PACK_MOVES = {
 slash: {tell:16, active:36, opening:45, hits:[0.08]},
 roll:  {tell:18, active:32, opening:40, hits:[0.07]},
 neck:  {tell:14, active:1, opening:50, hits:[.04,.03,.03,.03]},
 rush:  {tell:18, active:26, opening:45, hits:[.06,.06]},
 bite:  {tell:14, active:1, opening:35, hits:[.10]},
 maul:  {tell:28, active:30, opening:60, hits:[.06,.04,.04,.04,.04]},
 combo: {tell:16, active:25, opening:40, hits:[.05,.05,.05]},
 blast: {tell:26, active:1, opening:40, hits:[.09]}
};
const PACK_STATS = {
 'were-demon': [155,72,42], 'dread-werewolf':[465,116,80], 'bone-fiend':[620,110,76]
};
class Beast {
 constructor(kind,x,owner=null){
  this.kind=kind; this.owner=owner; this.x=x; this.y=0;
  [this.hp,this.body,this.meleeBody]=PACK_STATS[kind];
  this.max=this.hp; this.upright=kind!=='dread-werewolf';
  this.enter('idle'); this.face=1;
 }
 enter(state){this.state=state;this.age=0;}
 hurt(raw,element,frame){
  if(!this.hp || raw<=0)return;
  const weak=element==='fire'||(this.kind==='bone-fiend'&&
   ['storm','wind','lightning','earth'].includes(element));
  this.hp=Math.max(0,this.hp-raw*(weak?1.5:1));
  if(this.hp)return;
  this.y=0;
  if(this.kind==='were-demon'){
   this.enter(this.owner?.hp?'heap':'defeat');
   if(this.state==='heap')this.raiseAt=frame+900;
  }else{
   this.enter('dust');
   this.owner?.destroy(this);
  }
 }
 choose(p){
  const d=Math.abs(p.x-this.x);
  if(this.kind==='were-demon'){
   if(p.y>45||p.ledge)return 'roll';
   if(d<=110&&!p.guard)return 'neck';
   return d>350?'slash':'approach';
  }
  if(this.kind==='bone-fiend'){
   if(this.upright)return d<160?'combo':d>380?'blast':'switch';
   if(d<155&&!p.busy&&!p.landing&&this.move==='rush')return 'switch';
  }
  return d<=140?'bite':d<=380&&(p.recovery||p.landing||p.busy||p.wrongGuard)?'maul':'rush';
 }
 // world.hit returns true on contact. The host resolves invulnerability and guard.
 tick(world){
  const {p,left,right}=world;
  if(!this.hp)return;
  const d=Math.abs(p.x-this.x),dir=Math.sign(p.x-this.x)||this.face;
  const clamp=x=>Math.max(left,Math.min(right,x));
  const step=(x,y=0)=>{this.x=clamp(x);this.y=y;};
  if(this.state==='idle'){
   this.face=dir;
   let id=this.choose(p);
   if(!this.upright&&world.ambush&&world.attackers<2&&
      Math.min(this.x-left,right-this.x)<65&&d<=380){
    this.edge=this.x-left<right-this.x?left:right;
    this.face=this.edge===left?1:-1;
    this.x=this.edge-this.face*this.body;
    this.move=p.busy||p.landing?'maul':'rush';
    world.growl(this.edge);this.enter('hidden');return;
   }
   if(id==='approach'){step(this.x+dir*(d>110?4:-2));return;}
   if(id!=='switch'&&world.attackers>=2)return;
   this.origin=this.x;this.distance=Math.min(d,380);
   this.move=id;this.contacts=new Set();this.enter(id);return;
  }
  ++this.age;
  if(this.state==='hidden'){
   if(this.age>=24){
    this.x=this.origin=this.edge;this.distance=Math.min(380,Math.abs(p.x-this.edge));
    this.contacts=new Set();this.enter(this.move);
   }
   return;
  }
  if(this.state==='switch'){
   if(this.age===20){this.upright=!this.upright;this.enter('idle');}
   return;
  }
  const m=PACK_MOVES[this.move];
  const recover=()=>{this.y=0;this.enter('recover');};
  if(this.state==='recover'){
   if(this.kind==='were-demon'&&d<240)step(this.x-dir*2);
   if(this.age>=m.opening)this.enter('idle');
   return;
  }
  if(this.state==='hold'){
   this.escape+=world.mash||0;
   if(this.escape>=6||!p.hp){recover();return;}
   if(this.age%15===0){
    const i=this.age/15;
    world.hit(this,m.hits[i],{paired:true,unblockable:true});
    if(i===m.hits.length-1)recover();
   }
   return;
  }
  const t=this.age-m.tell;
  if(t<0)return;
  const u=(t+1)/m.active,id=this.move;
  if(id==='slash')step(this.origin+((this.face>0?right:left)-this.origin)*u);
  if(id==='roll')step(this.origin+this.face*300*u,210*4*u*(1-u));
  if(id==='rush')step(this.origin+this.face*400*u);
  if(id==='maul')step(this.origin+this.face*this.distance*u,175*4*u*(1-u));
  const dx=(p.x-this.x)*this.face;
  const hit=(i,range,behind=0,vertical=110)=>{
   if(this.contacts.has(i)||dx < -behind||dx>range||Math.abs(p.y-this.y)>vertical)return;
   this.contacts.add(i);
   const grab=id==='neck'||id==='maul';
   const landed=world.hit(this,m.hits[i],{unblockable:grab,grab,
    knockback:!grab&&(id!=='combo'||i===2)});
   if(grab&&landed){this.escape=0;this.enter('hold');}
  };
  switch(id){
   case 'slash':hit(0,90,32);break;
   case 'roll':hit(0,58,58,86);break;
   case 'neck':hit(0,110);break;
   case 'bite':hit(0,140);break;
   case 'maul':if(u===1)hit(0,85,85,60);break;
   case 'combo':if(t%12===0)hit(t/12,160);break;
   case 'rush':hit(t<13?0:1,150,90);break;
   case 'blast':world.bolt(this.x,110,12*this.face,.09);break;
  }
  if(u===1&&this.state!=='hold')recover();
 }
}

const MOON_LABELS={slash:'Rushing Slash',roll:'Arc Roll',neck:'Neck Bite',bite:'Bite',maul:'Pounce and Maul',
 rush:'Rushing Claws',combo:'Claw Combo',blast:'Core Blast'};
class MoonBeast extends Beast {
 constructor(g,n,kind,x){
  super(kind,x,n?{get hp(){return n.e.hp;},destroy:b=>{
   if(n.spent.has(kind))return;
   n.spent.add(kind);n.e.hp=Math.max(0,n.e.hp-n.e.max*.2);
   if(!n.e.hp){n.caster.defeat();n.cast=null;}
  }}:null);
  this.g=g;this.n=n;this.caster=n?.caster;
  this.e={...freshActor(x,this.hp,1),kind,moonBeast:this,meleeBody:this.meleeBody,metalArmor:false};
  this.face=Math.sign(g.p.x-x)||1;this.fadeAt=Infinity;
  this.nextDecision=g.frame+32;this.born=g.frame;this.lastPress=-1;this.mash=0;
  this.flash=-Infinity;this.ambushAt=0;this.sync();
 }
 get visible(){return this.g.frame<this.fadeAt;}
 get canRaise(){return this.caster?.alive&&!this.hp&&this.raiseAt!=null;}
 get attacking(){return !!PACK_MOVES[this.state]||['hold','hidden'].includes(this.state);}
 set(state){this.enter(state);}
 sync(){Object.assign(this.e,{x:this.x,y:this.y,hp:this.hp,face:this.face});}
 press(kind){
  if(this.lastPress===this.g.frame||!['attack','jump','dodge','heavy','guard','block','shot'].includes(kind))return;
  this.lastPress=this.g.frame;this.mash++;
 }
 retire(){
  if(this.caster?.target===this)this.caster.target=null;
  this.raiseAt=null;this.enter('dust');this.fadeAt=this.g.frame+42;
 }
 revive(){
  this.caster.target=null;this.raiseAt=null;this.hp=this.max;this.y=0;
  this.x=this.e.x;this.enter('idle');this.nextDecision=this.g.frame+24;this.sync();
 }
 damage(raw,element,force,launch){
  if(!this.hp||this.state==='hidden'||raw<=0)return false;
  this.hurt(raw,element,this.g.frame);this.flash=this.g.frame;
  if(!this.hp){
   if(!this.canRaise)this.fadeAt=this.g.frame+42;
   this.mash=0;
  }else if(this.kind==='were-demon'&&this.state!=='hold'&&this.state!=='recover'){
   this.enter(element==='ice'?'frozen':force>=510||launch>95?'fall':'hurt');
   this.y=0;
  }
  this.sync();return true;
 }
 update(){
  const {g,n}=this,p=g.p,f=g.frame;
  this.x=this.e.x;
  if(n&&!n.e.hp&&this.hp){this.hp=0;this.retire();this.sync();}
  if(!this.hp){this.age++;return;}
  const stun={frozen:48,thaw:12,fall:16,down:25,rise:16,hurt:12};
  if(stun[this.state]){
   if(++this.age>=stun[this.state])this.enter(({fall:'down',down:'rise',rise:'idle',frozen:'thaw'})[this.state]||'idle');
   return;
  }
  const dx=p.x-this.x,sign=Math.sign(dx)||this.face;
  if(['recover','idle','switch'].includes(this.state)&&Math.abs(dx)<this.body&&p.y<120){
   const x=clamp(p.x-sign*this.body,W+35,2*W-35);
   this.x=x;p.x=x+sign*this.body;
  }
  const occupied=g.moonHold();
  if(this.state==='idle'&&(f<this.nextDecision||occupied||p.hp<=0||n?.caster.target)){
   if(n?.caster.target&&Math.abs(this.x-n.e.x)<185)this.x+=Math.sign(this.x-n.e.x||1)*3;
   this.sync();return;
  }
  const others=n?.beasts.filter(b=>b!==this&&b.hp&&b.attacking).length||0;
  const attackers=others+g.skeletonWarriors.filter(w=>w.e.hp&&SKELETON_WARRIOR.attacks[w.state]).length;
  const was=this.state;
  const lastX=this.x;
  const active=p.move&&p.move.id!=='dodge';
  const view={x:p.x,y:p.y,hp:p.hp,guard:g.input.guard,wrongGuard:g.input.guard&&p.face===sign,
   ledge:p.ledge,busy:!!active,landing:p.vy<0&&p.y<60,recovery:p.stagger>f};
  this.tick({p:view,left:W+44,right:2*W-44,attackers,mash:this.mash,
   ambush:f>=this.ambushAt,growl:()=>{g.sound?.('necroWail');this.ambushAt=f+300;},
   bolt:(x,y,v,rate)=>n.bolts.push({x,y,v,rate,owner:this}),
   hit:(b,rate,flags)=>{
    if((occupied&&occupied!==this)||(!flags.paired&&n?.safe(g)))return false;
    if(!flags.paired&&!n&&(p.down>0&&p.down+30>f||p.hp<=0))return false;
    if(!flags.paired&&g.earthBarrier(this.x,p.x,90))return false;
    const before=p.hp;
    g.applyDamage('hero',p.max*rate,flags.knockback?330:0,this.face,MOON_LABELS[this.move],0,'normal',0,
      {owner:this.e,...flags});
    return p.hp<before&&p.hp>0;
   }});
  this.mash=0;
  if(this.state==='hold'){
   p.move=null;p.vy=p.speed=0;p.y=p.floorY||0;p.face=-this.face;
   this.x=p.x-this.face*(this.move==='neck'?81:51);
   if(!p.hp)this.enter('recover');
  }
  this.running=this.state==='idle'&&Math.abs(this.x-lastX)>1;
  if(was==='hold'&&this.state!=='hold'){p.stagger=0;p.down=0;}
  if(was==='recover'&&this.state==='idle')this.nextDecision=f+8;
  this.sync();
 }
}
function tickMoonPack(n,g){
 n.beasts=n.beasts.filter(b=>b.visible);
 for(const w of n.beasts)w.update();
 n.bolts=n.bolts.filter(b=>{
  if(!b.owner.hp||!n.e.hp)return false;
  b.x+=b.v;
  if(g.earthBarrier(b.x-b.v,b.x,b.y))return false;
  if(Math.abs(g.p.x-b.x)<35&&Math.abs(g.p.y+78-b.y)<78){
   if(!n.held&&!n.safe(g))g.applyDamage('hero',g.p.max*b.rate,310,Math.sign(b.v),'Core Blast',0,'normal',0,{owner:b.owner.e});
   return false;
  }
  return b.x>W&&b.x<2*W;
 });
}

const moonPairs={},moonHolds={};
function paintMoonHold(c,b,x,y){
 const atlas=moonHolds[b.kind]?.[b.g.currentGem()];
 if(!atlas)return false;
 const frame=Math.floor((b.age%15)*12/15);
 c.save();c.translate(x,y);c.scale(b.face,1);
 c.drawImage(atlas,frame%4*432,Math.floor(frame/4)*320,432,320,-216,-252,432,320);
 c.restore();return true;
}
async function loadMoonPairs(){
 await Promise.all(['normal','fire','ice','storm','magnetic','earth'].map(async form=>{
  moonPairs[form]={};
  await Promise.all(['were-demon','dread-werewolf','bone-fiend'].map(async kind=>{
   const group=moonHolds[kind]??={};
   group[form]??=await loadImage('assets/moonveil-pairs/'+kind+'-'+form+'.webp');
  }));
 }));
}
function paintMoonPack(c,g,offset){
 const n=g.necroMotion;
 for(const b of n.beasts)if(b.visible&&b!==n.held)paintMoonBeast(c,b,offset);
 if(n.held)paintMoonBeast(c,n.held,offset);
 for(const b of n.bolts){
  c.save();c.translate(b.x-offset,FLOOR-b.y);c.scale(Math.sign(b.v),1);
  c.shadowBlur=22;c.shadowColor='#2cff9f';
  for(let i=6;i>=0;i--){
   c.fillStyle=i?'#20ff9677':'#d6ffd4';c.beginPath();c.arc(-10*i,Math.sin(g.frame*.3+i)*3,16-i*2,0,7);c.fill();
  }c.restore();
 }
}
function paintMoonBeast(c,b,offset,q=1){
 const {g,state,age,kind}=b,f=g.frame;
 if(state==='hidden'||!b.visible)return;
 const x=b.e.x-offset,y=FLOOR-b.y;
 let overlay;
 if(state==='hold'){
  if(paintMoonHold(c,b,x,y))return;
  const neck=b.move==='neck',form=g.currentGem(),pic=moonPairs[form]?.[neck?'hurt-torso':'pinned'];
  const i=neck?[1,2,3,2,1,2][Math.floor(age/2.5)%6]:4+Math.floor(age/2.5)%6;
  if(pic){
   overlay=()=>{
   c.save();c.translate(g.p.x-offset,FLOOR);c.scale((neck?-1:1)*b.face*.71,.71);
   c.drawImage(pic,i%6*448,Math.floor(i/6)*448,448,448,-224,-432,448,448);c.restore();};
   if(neck){overlay();overlay=null;}
  }
 }
 c.save();c.translate(x,FLOOR);c.scale(1,.13);
 c.fillStyle='#040b1c77';c.beginPath();c.arc(0,0,kind==='were-demon'?55:108,0,7);c.fill();c.restore();
 const raising=state==='reassemble';
 const move=q<1||raising?'form':state==='idle'&&b.running?'run':state;
 drawMoonRig(c,x,y,b.face,kind,move,raising?Math.min(11,age/7.5):q<1?q*12:age,f,b.upright,b.move,overlay);
}
function drawMoonRig(c,x,y,dir,kind,id,age,f,upright,move,overlay){
 const {sin,cos,PI}=Math,clamp01=v=>Math.min(1,Math.max(0,v));
 const wolf=kind==='dread-werewolf',fiend=kind==='bone-fiend',small=!wolf&&!fiend;
 const down=id==='heap'||id==='down',dust=id==='dust'||id==='defeat',freeze=id==='frozen'||id==='thaw';
 const a=PACK_MOVES[id],t=age-(a?.tell||0),wind=a?clamp01(age/a.tell):0;
 const running=id==='run'||(id==='slash'||id==='rush')&&t>=0;
 const jump=(id==='roll'||id==='maul')&&t>=0;
 const bite=id==='neck'||id==='bite',held=id==='hold',pin=held&&move==='maul';
 const phase=held?age*PI/7.5:running?f*PI/9:f*.074,breath=sin(phase);
 let stand=upright?1:0;
 if(id==='switch')stand+= (1-stand*2)*(.5-.5*cos(PI*age/20));
 const low=down?1:id==='fall'?clamp01(age/16):id==='rise'?1-clamp01(age/16):
  id==='form'?1-clamp01(age/12):dust?clamp01(age/28):0;
 const crouch=pin?.96:jump?0:running?.25:id==='recover'?.26*(1-clamp01(age/26)):a&&!bite&&id!=='blast'&&t<0?.57*wind:0;
 const scale=small?.88:wolf?1.22:1.12;
 c.save();c.translate(x,y);c.scale(dir*scale,scale);
 c.lineJoin='round';c.lineCap='round';
 function path(d,col,stroke='#0b0c18',width=1.6){
  c.beginPath();c.moveTo(d[0],d[1]);
  for(let i=2;i<d.length;i+=2)c.lineTo(d[i],d[i+1]);
  c.closePath();c.fillStyle=col;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
 }
 function oval(X,Y,w,h,col,edge=null){
  c.beginPath();c.ellipse(X,Y,w,h,0,0,7);c.fillStyle=col;c.fill();
  if(edge){c.lineWidth=1.6;c.strokeStyle=edge;c.stroke();}
 }
 function line(points,color,w){
  c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function light(X,Y,r){
  const gr=c.createRadialGradient(X,Y,0,X,Y,r);gr.addColorStop(0,'#ecffd7');gr.addColorStop(.23,'#46ff9e');gr.addColorStop(1,'#00ed6e00');
  oval(X,Y,r,r,gr);
 }
 if(dust||id==='form'){
  const q=dust?clamp01(age/42):1-clamp01(age/12);
  for(let j=0;j<46;j++){
   const u=(j*.372+f*.013)%1;
   oval(104*sin(j*33+u*2)*q,-u*177*q,1+j%3,1+j%3,j%3?'#8ea8a594':'#5affafcc');
  }
  c.globalAlpha*=1-q;
 }
 if(id==='roll'&&t>=0){c.translate(0,-64);c.rotate(t*PI/8);c.scale(.83,.78);c.translate(0,105);}
 if(low){c.scale(1+.19*low,1-.76*low);}
 if(freeze)c.filter='brightness(1.4) saturate(0.6)';
 const fur=fiend?'#292636':wolf?'#383745':'#494556',hi=fiend?'#726477':'#92889a',dark='#181724',bone='#ebd7b4';
 function tuft(X,Y,A,B,w,far=false,bony=false){
  const L=Math.hypot(A-X,B-Y);
  c.save();c.translate(X,Y);c.rotate(Math.atan2(B-Y,A-X));
  if(bony){
   path([-4,-w,5,-w*.83,L-6,-w*.36,L+3,-w*.64,L+6,0,L,w*.7,L-8,w*.38,4,w,-6,1],far?'#897563':bone);
   path([1,0,L-2,0,L-7,w*.32,3,w*.78],'#986d52',null);
   line([3,-w*.56,L-3,-w*.21],'#fff2d1',1.9);
   light(0,0,9);
  }else{
   const gr=c.createLinearGradient(0,-w,0,w);
   gr.addColorStop(0,far?fur:hi);gr.addColorStop(.36,far?dark:fur);gr.addColorStop(1,'#151423');
   path([-w*.5,0,0,-w*.9,L*.4,-w,L*.82,-w*.64,L+4,0,L*.84,w*.64,L*.49,w,L*.18,w*.85],gr);
   for(let j=0;j<5;j++){
    const k=j/5,h=(k*1.7-.87)*w,m=L*(.16+.13*(j%3));
    path([m,h,m+L*.28,h-w*.14,L+6+sin(j*9)*7,h+w*.31,m+L*.24,h+w*.27],j%2?dark:far?'#313140':fur,null);
    line([m,h,m+L*.25,h-w*.1],far?'#424051':hi,1);
   }
  }
  c.restore();
 }
 const step=running?Math.abs(breath)*9:breath*2;
 const hipX=-41+26*stand,hipY=-91-12*stand+32*crouch+step;
 const thrust=bite?wind*21:held?9*cos(phase):0;
 const chestX=40-32*stand+thrust+(running?15:0)-(id==='hurt'?sin(age*PI/12)*22:0);
 const chestY=hipY-21-38*stand+28*crouch+(pin?-16:0)+(held&&!pin?25:0);
 const hx=chestX+44-(pin?25:0)-13*stand+(held&&!pin?4:0),hy=chestY-13-15*stand+16*crouch+(pin?20:0)+(held?cos(phase)*9:0);
 // Fanned guard hairs form the outer edge of the tail.
 const tailY=hipY+18+breath*10;
 tuft(hipX,hipY,hipX-52,tailY,19);tuft(hipX-42,tailY,hipX-87,tailY-13+breath*13,20);
 path([hipX-62,tailY-12,hipX-110,tailY-33,hipX-93,tailY-4,hipX-102,tailY-8,hipX-78,tailY+16,hipX-39,tailY+8],fur);
 for(let j=0;j<16;j++){
  const k=j/16,X=hipX-44-k*42,Y=tailY+sin(j*9)*10-k*5;
  const tip=X-20-k*6,end=Y+4-17*k+5*breath;
  path([X+7,Y-7,tip,end,X-1,Y+6],j%3===0?dark:fur,null);
  line([X+3,Y-6,tip,end],j%2?'#80768b':'#564f66',.95);
 }
 function claws(X,Y,angle,far){
  c.save();c.translate(X,Y);c.rotate(angle);
  for(let j=0;j<4;j++){
   const a=j*5-8,h=3-Math.abs(j-1.5)*2;
   oval(a,h,5,6,fiend?bone:far?dark:fur,'#12101a');
   path([a-2,h+2,a+4,h+2,a+8,h+9,a+7,h+14,a+3,h+8],'#14121f','#090a14',1);
   line([a+4,h+4,a+6,h+9],'#928a98',.8);
  }c.restore();
 }
 for(let k=0;k<9;k++){const X=hipX-47-k*5,Y=tailY+8*sin(k*2)-4;path([X,Y-10,X-21,Y-21+k,X-10,Y+4,X+4,Y+11],k%2?fur:dark,null);line([X-17,Y-15+k,X,Y],hi,.8);}
 function leg(side){
  const p=phase+(side<0?PI:0),stride=running?sin(p)*45:side*21;
  const foot=hipX+stride+(jump?-40:0),up=running?Math.max(0,cos(p))*28:jump?39:0;
  const knee=hipX+22+stride*.65,ky=hipY+32-up*.4;
  tuft(hipX+side*7,hipY,knee,ky,21,side<0);
  tuft(knee,ky,foot-15,-29-up,11,side<0,fiend);
  tuft(foot-15,-29-up,foot,-11-up,8,side<0,fiend);
  claws(foot+5,-14-up,-.31,side<0);
 }
 function arm(side){
  const far=side<0,p=phase+(far?PI:0);
  let X=chestX+side*17+(running?-sin(p)*48:0),Y=-14-(running?Math.max(0,-cos(p))*33:0);
  if(stand){X+=stand*(20+side*12);Y-=stand*(63+breath*5);}
  if(jump){X=chestX+side*19+63;Y=chestY+27;}
  const swiping=id==='combo'||id==='slash'||id==='rush';
  const swing=swiping?clamp01((t+6-(far?12:0))/6):0;
  if(swiping){
   const u=t<0?swing:clamp01(1-Math.abs((t+(far?12:0)+6)%24-6)/10);
   X+=-wind*39+u*(stand?153:126);Y+=(chestY+45-Y)*u-24*wind;
   if(u>.53){
    for(let j=0;j<3;j++)line([X-64,Y-40+j*8,X-31,Y-11+j*8,X+13,Y+j*8],'#75ffbfaa',2.4);
   }
  }
  if(held){
   X=pin?58+side*35:79+side*7+3*cos(phase);
   Y=pin?-24-(far?0:18*(1-cos(phase))):-89+side*17+6*cos(phase);
  }
  const elbow=chestX-21+side*11+(X-chestX)*.55,ey=(chestY+Y)*.5+10;
  tuft(chestX+side*8,chestY,elbow,ey,19,far,fiend);
  tuft(elbow,ey,X,Y,14,far,fiend);
  if(!far)line([elbow,ey,(elbow+X)/2+3,(ey+Y)/2,(elbow+X)/2-1,(ey+Y)/2+3,X,Y],'#67eca4',1.25);
  claws(X,Y,Y<-35?-.99:-.3,far);
 }
 leg(-1);arm(-1);
 tuft(hipX,hipY,chestX,chestY,32);
 for(let j=0;j<8;j++){
  const u=j/8,X=hipX+(chestX-hipX)*u,Y=hipY+(chestY-hipY)*u-20;
  const D=sin(u*PI)*15+14;
  path([X-10*stand,Y+5,X-12-D*stand,Y-D,X-4*stand+7,Y+5],'#171621');
  line([X-10-D*stand,Y-D+3,X-4*stand+4,Y],'#626277',1.2);
 }
 oval(chestX,chestY,37,37,fur,'#151320');
 for(let j=0;j<18;j++){
  const k=j/18,X=chestX-17-54*k*(1-stand*.65),Y=chestY-24+k*(stand?44:18);
  path([X+12,Y+5,X-21,Y-18-sin(j*2)*6,X-12,Y-3,X-26,Y-9,X-4,Y+17],j%3?fur:dark,null);
  line([X-18,Y-15-sin(j*2)*6,X+4,Y+2],hi,1);
 }
 for(let j=0;j<8;j++){
  const X=chestX-22+j*7;
  path([X-14,chestY-22,X-24,chestY-32,X+3,chestY-26,X+9,chestY+7,X-7,chestY+39+7*cos(j),X-9,chestY+16],j%2?fur:dark,null);
  line([X-14,chestY-22,X-6,chestY-12,X-7,chestY+4],hi,1.2);
 }
 if(fiend){
  oval(chestX,chestY,28,34,'#14232a');
  for(let i=-2;i<=2;i++){
   const Y=chestY+i*11;
   for(const s of [-1,1]){
    const r=28-i*i*2;
    line([chestX-1,Y-4,chestX+s*r*.65,Y-8,chestX+s*r,Y,chestX+s*12,Y+8],'#775a48',7);
    line([chestX-1,Y-5,chestX+s*r*.65,Y-9,chestX+s*r,Y-1,chestX+s*12,Y+7],bone,4);
   }
  }
  light(chestX,chestY,23+(id==='blast'?wind*38:sin(f*.2)*3));
 }
 leg(1);
 if(overlay){
  c.restore();overlay();c.save();c.translate(x,y);c.scale(dir*scale,scale);c.lineJoin=c.lineCap='round';
 }
 c.save();c.translate(hx,hy);c.rotate((bite?-.29*wind:pin?.73:held?.36:0)+breath*.036);
 for(const s of [-1,1]){
  const X=s*9;
  path([X-10,-12,X-37,-40,X+6,-24],dark);
  path([X-9,-15,X-21,-33,X-27,-52,X-39,-64,X-22,-56,X-10,-40,X+6,-22],'#12121b');
  line([X-34,-60,X-22,-51,X-12,-30],'#737180',2);
  for(let j=0;j<4;j++)line([X-25+4*j,-50+6*j,X-16+4*j,-48+6*j],'#514d5b',1.2);
 }
 const jaw=3+(bite?17*wind:held?8-7*cos(phase):running?8:3+breath*2);
 path([-15,1,39,4,32,13+jaw,-4,20,-20,12],'#12131b');
 light(15,10,9+jaw*.43);
 path([-9,10,9,12+jaw,35,10+jaw,28,16+jaw,5,22+jaw,-18,14],fiend?bone:fur);
 for(let j=0;j<6;j++){
  const X=7+j*5;
  path([X,4,X+5,4,X+1,j===4?17:10],'#f9e6bd','#362a29',.7);
  path([X,13+jaw,X+4,13+jaw,X+2,8+jaw],'#f6dab0','#362a29',.7);
 }
 path([-29,-14,-9,-27,12,-23,23,-10,40,-5,38,5,9,5,-3,13,-21,19,-14,10,-40,18,-27,2,-45,-7,-21,-4],fiend?bone:fur);
 path([-26,-12,-8,-25,13,-20,21,-11,5,-16,-8,-15],fiend?'#fff2d6':hi,null);
 path([35,-7,44,-6,40,1,35,1],'#12141c');
 for(let k=0;k<6;k++)line([-19-k,-9+k*3,-34+k*1.7,-6+k*4],fiend?'#a58061':hi,1);
 path([-7,-14,15,-9,18,-4,1,-2],dark);
 light(9,-7,13);line([2,-10,15,-6],'#d5ff97',2.5);
 for(let j=0;j<7;j++)oval(3-j*5,-6+sin(j+f*.18)*3,2+j*.45,1+j*.32,'#45ff9f50');
 if(!small)for(let j=0;j<8;j++)oval(39+j*4,10+j+sin(j*.55+f*.19)*5,3+j*.6,3+j*.5,'#5affaa38');
 c.restore();arm(1);
 if(freeze){
  c.globalAlpha*=id==='frozen'?.72:.72*(1-age/12);
  for(let j=0;j<8;j++){const X=j*17-62;path([X,0,X-12,-68,X+6,-150+50*cos(j),X+13,-43,X+15,0],'#8bdcf6aa','#cdf8ff',1);}
 }
 c.restore();
}
