// Deterministic QA player: native controls only; no actor/HP mutations
// beyond facing (same as normal stick movement) and selecting the player gem.
// During the opening, vary committed tactics to exercise adaptation, then
// fight to win. The reflection is exclusively controlled by MindDuel.ai().
module.exports=function reviewDriver(g){
 let old=-1,guardUntil=0,seen=null,seq=0,next=0,lastTick=-1,lastMode=-1;
 const d=g.mindDuel,forms=['normal','ice','fire','storm','magnetic','earth'];
 return function drive(){
  const b=d.boss,p=g.p,q=b.p,f=g.frame,dx=q.x-p.x,gap=Math.abs(dx),dir=Math.sign(dx)||p.face;
  if(lastTick===f&&old===d.phase)return;lastTick=f;
  g.input.x=g.input.y=0;g.input.run=g.input.guard=false;
  if(!d.live)return;
  const elapsed=d.age-78,mode=elapsed<960?0:elapsed<1920?1:elapsed<2880?2:elapsed<3780?3:4;
  if(mode!==lastMode){lastMode=mode;seq=0;next=f;seen=null;guardUntil=0;}
  if(d.phase!==old){old=d.phase;seen=null;guardUntil=0;}
  if(p.move){if(p.move.id==='combo'&&f%7===0)g.command('attack');return;}
  if(p.down>f||p.stagger>f||p.frozenUntil>f||p.hp<=0||p.transform)return;
  const form=mode===0?'normal':mode===1?'magnetic':mode===2?'ice':mode===3?'storm':forms[d.phase];
  if(g.currentGem()!==form&&p.y<=2&&p.vy<=0){d.chooseForm(form);return;}
  p.face=dir;
  if(q.move!==seen&&q.move&&gap<220&&q.move.dir===-dir){seen=q.move;guardUntil=f+(mode===0?50:19);}
  if(mode===0){
   // First study her with visible guarding, then counter or move away.
   if(gap<260&&f%145<106){g.input.guard=true;return;}
   if(gap>210){g.input.x=dir;return;}
   if(f>=next&&elapsed>350){g.playerMove('combo');next=f+130;}return;
  }
  if(mode===1){
   if(f<guardUntil&&gap<210){g.input.guard=true;return;}
   if(gap<190){g.input.x=-dir;g.input.run=gap<115;return;}
   if(f>=next){g.playerMove(seq++%3?'shot':'combo');next=f+64;}return;
  }
  if(mode===3){
   if(p.y>35){if(f>=next&&gap<240){g.playerMove(seq++%2?'slash':'spin');next=f+35;}g.input.x=dir;return;}
   if(f>=next&&gap<260){g.input.x=dir;g.jump();next=f+52;return;}
   if(gap>260){g.input.x=dir;g.input.run=true;}else g.input.guard=true;
   return;
  }
  if(f<guardUntil&&gap<255){g.input.guard=true;return;}
  if(p.y>4){g.input.x=dir;if(p.y>38&&gap<180)g.playerMove('slash');return;}
  if(gap>170){g.input.x=dir;g.input.run=gap>300;if(f>next&&gap>275&&q.move){g.playerMove('shot');next=f+35;}return;}
  if(f>=next){
   const pool=g.currentGem()==='magnetic'?['combo','hyper','shot']:mode===2?['combo','combo','flying']:['combo','combo','hyper','charge','dragon'];
   const id=pool[seq++%pool.length];if(id==='flying'){g.input.run=true;g.input.x=dir;}
   g.playerMove(id);next=f+(mode===2?45:16);
  }
 };
};
