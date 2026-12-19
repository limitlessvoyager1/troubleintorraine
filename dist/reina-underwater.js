/* Underwater test pool. All timing values use the game's 60 Hz simulation. */
(function(root){
'use strict';
const UNDERWATER=Object.freeze({walkSpeed:2.1,swimSpeed:2,accel:.18,drag:.91,swimCycleDistance:100,swimDrawings:12,swimMinHold:4,swimPostureFrames:12,swimStopSpeed:.30,swimAngleEase:.15,swimMaxTilt:60*Math.PI/180,swimResidualTilt:15*Math.PI/180,swimBendTicks:12,swimTurnTicks:24,swimTurnDrag:.78,swimBearingEnter:30*Math.PI/180,swimBearingExit:20*Math.PI/180,
 // Distance-weighted harmonic normalization keeps the average over a 100px loop at the configured cruise speed.
 swimPulse:[.83,.83,1.13,1.15,1.14,1.14,1.10,.83,.83,1.23,1.23,.83],stroke:7,strokeFrames:12,strokePullTick:3,strokeKickTick:9,strokeImpulse:[.20,.35,.45],surge:19.8,surgeCharge:20,surgeChargePreview:3,surgeChargeFrameTicks:3,surgeRelease:6,surgeGlide:40,transitionFrames:24,drawFrames:6,sheatheFrames:6,sheatheCommitFrame:4,readyFrames:180,idleFrameTicks:8,readyFrameTicks:8,bodyHalf:68,hurtFrames:6,knockbackFrames:12,hurtImpulseX:6,hurtImpulseY:2,koFade:90,koRollTicks:28,koDrift:.96,doubleTap:18,
 moves:{combo:{windup:8,active:5,recover:11,contactTick:2,damage:[8,9,10],reach:126,sword:true},rising:{windup:16,active:8,recover:24,contactTick:4,damage:24,reach:138,sword:true},palm:{windup:24,active:6,recover:18,contactTick:0,damage:9,reach:135},shot:{windup:6,active:1,recover:12,damage:8},power:{windup:40,active:1,recover:18,damage:19},dart:{windup:2,active:9,recover:3,iframes:[2,10]},sway:{windup:2,active:6,recover:2,iframes:[2,7]},spin:{windup:24,active:60,recover:30,damage:7,reach:158,contactReach:132,pull:.055,turn:.09,minRadius:52,hitEvery:10,loopTicks:30,stun:10,sword:true,cost:30},twister:{windup:18,active:40,recover:22,damage:7,reach:560,launchTicks:8,launchLengths:[200,320,440,560],centerY:-36,halfHeight:67,hitEvery:10,firstHit:7,stun:2,sword:true,cost:25}},arrowRange:280,arrowSpeed:13,powerArrowSpeed:15,arrowAim:6,arrowChargeFrameTicks:4,arrowHitFrames:12,arrowDrag:.975,arrowContactRadius:36,enemySpeed:2.5*2/1.26,enemyDamage:12,palmPush:370,palmPushFrames:18,palmPreview:4,risingLaunch:132,risingLaunchFrames:12,impactFrames:6,impactShake:4,stun:42});
const ARROW_MUZZLE=Object.freeze({"shot":[88.93,-46.4],"shot-drawn":[90.36,-45.79],"power":[86.36,-45.76],"power-drawn":[88.29,-50.27]});
const SHOOT_INPUTS=["shot","arrowTrigger","power"];
// Speeds in pixels per 60Hz tick: two anticipation ticks, nine fin-kick
// ticks, then three braking ticks. Direction is fixed at dodge input.
const DART_SPEED=Object.freeze([.6,1.2,12,12,11,10,9,8,7,6,4.8,3.2,1.8,.6]);
function twisterExtent(activeAge){
 const d=UNDERWATER.moves.twister;
 if(activeAge<0||activeAge>=d.active)return 0;
 return activeAge<d.launchTicks?d.launchLengths[Math.floor(activeAge/(d.launchTicks/d.launchLengths.length))]:d.reach;
}
const isDodge=name=>name==='dart'||name==='sway';
function dartRotation(pose){
 if(!/^dart(?:-sheathed)?$/.test(pose.name))return 0;
 const a=pose.age,blend=a<2?(a+1)/2:a<11?1:clamp((13-a)/2,0,1);
 return blend?Math.atan2(pose.dy||0,Math.abs(pose.dx??1))*blend:0;
}
const SPRITE_SCALE=166/216;
const SWIM_PULSE_NORMALIZATION=UNDERWATER.swimPulse.reduce((sum,v)=>sum+1/v,0)/UNDERWATER.swimDrawings;
const swimPulse=i=>UNDERWATER.swimPulse[i]*SWIM_PULSE_NORMALIZATION;
// Don't loop from fully coiled back to the initial streamlined pose.
// After all six tell drawings, the last two gently breathe until release.
function surgeChargeDrawing(age,first=0,last=5){
 const step=Math.floor(Math.max(0,age)/UNDERWATER.surgeChargeFrameTicks);
 return step<=last-first?first+step:last-((step-(last-first))%2);
}
const swimLoop=name=>['swim','swim-up','swim-down'].includes(name);
const swimBend=name=>name==='bend-up'||name==='bend-down';
const swimVisual=name=>swimLoop(name)||swimBend(name)||['turn','stroke','surge','idle-to-swim','swim-to-idle','enter'].includes(name);
const bearingName=b=>b<0?'swim-up':b>0?'swim-down':'swim';
const bendName=b=>b<0?'bend-up':'bend-down';
const bearingAngle=b=>b*Math.PI/4;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),norm=(x,y)=>{const d=Math.hypot(x,y);return d?[x/d,y/d]:[0,0];},total=m=>m.windup+m.active+m.recover;
class UnderwaterPool{
 constructor(game,zone={x0:232,x1:1100,surface:176,floor:608}){this.g=game;this.zone=zone;this.frame=0;this.x=130;this.y=zone.surface-78;this.vx=this.vy=0;this.face=1;this.wet=false;this.move=null;this.holds={};this.shots=[];this.fx=[];this.energy=100;this.wall={x:910,y:380,broken:false};this.treasure=false;this.enemies=[{x:575,y:330,hp:60,phase:0},{x:760,y:490,hp:45,phase:0},{x:830,y:270,hp:45,phase:0}];this.lastTap=-100;this.doubleUntil=-1;this.prevDir=0;this.ko=null;this.transition=null;this.stroke=0;this.glide=0;this.strokeStart=null;this.glideStart=null;this.swordOut=false;this.sheatheStart=null;this.readySince=null;this.moveRenderPose=null;this.attackDown=false;this.impactFrame=null;this.hurtUntil=0;this.swimFacing=1;this.swimAngle=0;this.resetSwimPosture();this.swimRequest=null;this.swimChargeStart=null;this.swimChargeReturn=null;this.strokeDir=null;}
 onDefeat(){this.g.reset('underwater');}
 direction(fallback=true){const v=norm(this.g.input.x||0,this.g.input.y||0);return v[0]||v[1]?v:fallback?[this.face,0]:v;}
 enter(){if(this.wet)return;this.wet=true;this.hurtUntil=0;this.swordOut=false;this.sheatheStart=null;this.readySince=null;this.moveRenderPose=null;this.attackDown=false;this.impactFrame=null;this.transition={name:'enter',start:this.frame};this.resetSwimPosture();this.swimFacing=this.face;this.swimAngle=0;this.g.p.move=null;this.g.chargeGesture=null;this.g.p.transform=null;this.fx.push({x:this.x,y:this.y,t:0,type:'splash'});}
 exit(){if(!this.wet)return;this.wet=false;this.hurtUntil=0;this.swordOut=false;this.sheatheStart=null;this.readySince=null;this.moveRenderPose=null;this.attackDown=false;this.impactFrame=null;this.transition={name:'exit',start:this.frame};this.move=null;this.holds={};this.shots=[];this.fx=this.fx.filter(f=>f.type!=='arrow-hit'&&f.type!=='evade');this.clearSwimAction();this.fx.push({x:this.x,y:this.y,t:0,type:'splash'});}
 startSheathe(start=this.frame){if(!this.swordOut)return;this.swordOut=false;this.sheatheStart=start;this.readySince=null;}
 // Swimming commits to sheathing immediately; when hit or another move
 // interrupts the visual transition, retain the blade state shown on screen.
 settleSwordTransition(){
  if(this.sheatheStart===null)return;
  const age=Math.max(0,this.frame-this.sheatheStart);
  if(age<UNDERWATER.sheatheCommitFrame)this.swordOut=true;
  this.sheatheStart=null;
 }
 palmChargeAge(){
  const u=UNDERWATER,w=u.moves.palm.windup;
  if(this.holds.charge!==undefined)return clamp(this.frame-this.holds.charge,0,w-1);
  if(this.holds.attack===undefined)return null;
  const elapsed=this.frame-this.holds.attack;if(elapsed<u.palmPreview)return null;
  // Preserve a short tap for sword input; distribute the six gather drawings
  // over the remaining charge clock and hold at the last, never the strike.
  return clamp(Math.floor((elapsed-u.palmPreview)*w/(w-u.palmPreview)),0,w-1);
 }
 arrowHold(){const kind=SHOOT_INPUTS.find(k=>this.holds[k]!==undefined);return kind?{kind,elapsed:this.frame-this.holds[kind]}:null;}
 arrowHoldPose(){const h=this.arrowHold();if(!h)return null;const age=Math.max(0,h.elapsed-1);return h.kind==="power"||age>=UNDERWATER.arrowAim?{name:"power",phase:"charge",age}:{name:"shot",age};}
 resetSwimPosture(){this.swimPosture='idle';this.swimPostureStart=this.frame;this.swimDrawing=0;this.swimTravel=0;this.swimHeldTicks=0;this.swimBearing=0;this.swimBend=null;this.swimTurn=null;this.swimFacing=this.face;this.swimAngle=0;}
 setSwimPosture(name,age=0){this.swimPosture=name;this.swimPostureStart=this.frame-age;if(name==='swim'){this.swimDrawing=0;this.swimTravel=0;this.swimHeldTicks=0;}else{this.swimBearing=0;this.swimBend=null;this.swimTurn=null;this.swimFacing=this.face;}}
 clearSwimAction(){this.stroke=0;this.glide=0;this.strokeStart=null;this.glideStart=null;this.swimRequest=null;this.swimChargeStart=null;this.swimChargeReturn=null;this.strokeDir=null;this.resetSwimPosture();}
 get swimTurning(){return this.swimPosture==='idle-to-swim'||this.swimPosture==='swim-to-idle';}
 get swimFree(){return this.wet&&!this.move&&!this.ko&&this.hurtUntil<=this.frame&&!this.swordOut&&!(this.sheatheStart!==null&&this.frame-this.sheatheStart<UNDERWATER.sheatheFrames)&&this.palmChargeAge()===null&&!this.arrowHold();}
 showSwimCharge(){return this.swimChargeStart!==null;}
 requestSwimMove(kind,dx,dy){
  // One buffered stroke/surge at a time. Its direction is captured at release.
  this.swimRequest={kind,dx,dy};
  if(kind==='stroke'&&this.swimChargeStart!==null){
   const d=surgeChargeDrawing(this.frame-this.swimChargeStart);
   this.swimChargeReturn={start:this.frame,drawing:d};
  }
 }
 launchSwimMove(){
  const u=UNDERWATER,r=this.swimRequest;if(!r)return;
  const {kind,dx,dy}=r;
  this.swimRequest=null;this.swimChargeStart=null;this.swimChargeReturn=null;
  this.setSwimPosture('swim');if(dx)this.face=Math.sign(dx);this.swimFacing=this.face;
  // Launch happens before physics in this tick, giving the atlas drawing zero.
  if(kind==='surge'){this.stroke=0;this.strokeStart=null;this.strokeDir=null;this.glide=u.surgeGlide;this.glideStart=this.frame-1;this.vx=dx*u.surge;this.vy=dy*u.surge;}
  else{this.stroke=u.strokeFrames;this.strokeStart=this.frame-1;this.strokeDir=[dx,dy];this.vx+=dx*u.stroke*u.strokeImpulse[0];this.vy+=dy*u.stroke*u.strokeImpulse[0];}
 }
 updateSwimPosture(dx,dy){
  const u=UNDERWATER,age=this.frame-this.swimPostureStart;
  if(this.transition?.name==='enter'){
   if(this.frame-this.transition.start<u.transitionFrames)return;
   this.transition=null;this.setSwimPosture('swim');
  }
  if(!this.swimFree){this.resetSwimPosture();return;}
  // Explicit postures never reset from an arbitrary point in the swim loop.
  const wants=!!(dx||dy||this.holds.jump!==undefined||this.swimRequest);
  if(this.swimPosture==='idle'&&wants)this.setSwimPosture('idle-to-swim');
  else if(this.swimPosture==='idle-to-swim'&&age>=u.swimPostureFrames)this.setSwimPosture('swim');
  else if(this.swimPosture==='swim-to-idle'){
   if(wants)this.setSwimPosture('idle-to-swim',Math.max(0,u.swimPostureFrames-1-age));
   else if(age>=u.swimPostureFrames)this.setSwimPosture('idle');
  }
  if(this.swimPosture!=='swim'||this.stroke||this.glide||this.swimBend||this.swimTurn)return;
  if(this.strokeStart!==null&&this.frame-this.strokeStart>u.strokeFrames){this.strokeStart=null;this.strokeDir=null;this.setSwimPosture('swim');}
  if(this.glideStart!==null&&this.frame-this.glideStart>u.surgeGlide){this.glideStart=null;this.setSwimPosture('swim');}
  if(this.swimDrawing!==0||this.swimBearing!==0||this.swimFacing!==this.face)return;
  if(this.swimChargeReturn){
   if(this.frame-this.swimChargeReturn.start>=(this.swimChargeReturn.drawing+1)*u.surgeChargeFrameTicks)this.launchSwimMove();
   return;
  }
  if(this.swimRequest?.kind==='stroke'){this.launchSwimMove();return;}
  const held=this.holds.jump!==undefined&&this.frame-this.holds.jump>=u.surgeChargePreview;
  if((held||this.swimRequest?.kind==='surge')&&this.swimChargeStart===null)this.swimChargeStart=this.frame;
  if(this.swimRequest?.kind==='surge'&&this.swimChargeStart!==null&&this.frame-this.swimChargeStart>=u.surgeCharge)this.launchSwimMove();
  else if(!wants&&!this.showSwimCharge()&&Math.hypot(this.vx,this.vy)<=u.swimStopSpeed)this.setSwimPosture('swim-to-idle');
 }
 stepSwimDrawing(distance,dx,dy){
  const u=UNDERWATER;
  if(!this.swimFree||this.swimPosture!=='swim'||this.stroke||this.glide||this.showSwimCharge()||this.transition||this.swimBend||this.swimTurn||this.swimPostureStart===this.frame)return;
  this.swimHeldTicks++;this.swimTravel+=distance;
  const pending=this.holds.jump!==undefined||this.swimRequest!==null;
  // Finish the current cycle to streamline before queued jump or stop, even
  // once motion itself has decayed. In regular locomotion only real distance
  // (post-clamp displacement) advances the drawings.
  const finish=this.swimDrawing!==0&&(pending||this.reversalRequested(dx)||this.swimTargetBearing(dx,dy)!==this.swimBearing||!dx&&!dy&&Math.hypot(this.vx,this.vy)<=u.swimStopSpeed);
  const step=u.swimCycleDistance/u.swimDrawings;
  if(this.swimHeldTicks>=u.swimMinHold&&(this.swimTravel>=step||finish)){
   this.swimDrawing=(this.swimDrawing+1)%u.swimDrawings;
   this.swimTravel=Math.min(step,Math.max(0,this.swimTravel-step));this.swimHeldTicks=0;
  }
 }
 reversalRequested(dx){return !!dx&&Math.sign(dx)!==this.swimFacing;}
 swimTargetBearing(dx,dy){
  if(this.reversalRequested(dx)||this.holds.jump!==undefined||this.swimRequest||!dx&&!dy)return 0;
  const angle=Math.atan2(dy,Math.abs(dx)),threshold=this.swimBearing===Math.sign(angle)?UNDERWATER.swimBearingExit:UNDERWATER.swimBearingEnter;
  return Math.abs(angle)>=threshold?Math.sign(angle):0;
 }
 updateSwimOrientation(dx,dy){
  const u=UNDERWATER;
  // The drawn direction supplies the large angular changes. Easing is used
  // only for the residual fifteen degrees around the chest.
  let x=dx,y=dy;if(this.glide||this.stroke){x=this.vx;y=this.vy;}
  const horizontal=this.swimPosture!=='idle'||this.stroke||this.glide||this.showSwimCharge();
  let target=horizontal&&(x||y)?clamp(Math.atan2(y,Math.abs(x)),-u.swimMaxTilt,u.swimMaxTilt):0;
  if(this.swimFree&&this.swimPosture==='swim'&&!this.stroke&&!this.glide&&!this.showSwimCharge()){
   if(this.swimTurn)target=0;
   else if(this.swimBend){const b=this.swimBend,p=clamp((this.frame-b.start)/u.swimBendTicks,0,1);target=bearingAngle(b.from+(b.to-b.from)*p);}
   else if(this.reversalRequested(dx)||this.swimTargetBearing(dx,dy)!==this.swimBearing)target=bearingAngle(this.swimBearing);
  }
  this.swimAngle+=(target-this.swimAngle)*u.swimAngleEase;
  if(!this.swimFree||this.swimPosture!=='swim'){this.swimFacing=this.face;return;}
  if(this.stroke||this.glide||this.showSwimCharge()||this.glideStart!==null||this.strokeStart!==null)return;
  if(this.swimTurn){
   if(this.frame-this.swimTurn.start>=u.swimTurnTicks){
    this.swimFacing=this.swimTurn.to;this.swimTurn=null;this.swimAngle=0;this.setSwimPosture('swim');
   }
   return;
  }
  if(this.swimBend){
   if(this.frame-this.swimBend.start>=u.swimBendTicks){
    this.swimBearing=this.swimBend.to;this.swimBend=null;this.swimAngle=bearingAngle(this.swimBearing);this.setSwimPosture('swim');
   }
   return;
  }
  if(this.swimDrawing!==0||this.swimPostureStart===this.frame)return;
  const bearing=this.swimTargetBearing(dx,dy);
  if(bearing!==this.swimBearing){
   // Up -> down goes through level, playing the existing bend backwards.
   const to=this.swimBearing?0:bearing,kind=this.swimBearing||to;
   this.swimBend={start:this.frame,from:this.swimBearing,to,kind};
   return;
  }
  if(this.reversalRequested(dx)){
   this.swimTurn={start:this.frame,from:this.swimFacing,to:Math.sign(dx),vx:this.vx,vy:this.vy};
  }
 }
 swimRenderTransform(pose){
  if(!swimVisual(pose.name))return {face:this.face,tilt:0,pivotX:0,pivotY:0};
  if(pose.name==='turn')return {face:pose.from,tilt:0,pivotX:0,pivotY:0};
  const face=this.swimFacing||this.face;
  const u=UNDERWATER;
  // Move around the chest, approximately 42 atlas pixels forward of the
  // waist. Keep the waist anchor used for physics and the atlas itself.
  const nominal=swimLoop(pose.name)?bearingAngle(pose.name==='swim-up'?-1:pose.name==='swim-down'?1:0):swimBend(pose.name)?bearingAngle(pose.name==='bend-up'?-1:1)*(pose.drawing/5):0;
  const posture=pose.name==='enter'||pose.name==='idle-to-swim'||pose.name==='swim-to-idle';
  // A physical bend already supplies the rotation, including its start/end
  // poses; don't add a conflicting pitch during the bend or posture art.
  const tilt=posture||swimBend(pose.name)?0:clamp(this.swimAngle-nominal,-u.swimResidualTilt,u.swimResidualTilt);
  const px=42*SPRITE_SCALE*Math.cos(nominal),py=(42*Math.sin(nominal)-9)*SPRITE_SCALE;
  return {face,tilt,pivotX:px,pivotY:py};
 }
 // Input is consumed before tick(). Age zero survives the first tick so no drawing is skipped.
 swimAge(start){return Math.max(0,this.frame-start-1);}
 invulnerable(){const m=this.move,d=m&&UNDERWATER.moves[m.name];return !!d?.iframes&&m.age>=d.iframes[0]&&m.age<=d.iframes[1];}
 begin(name,charged=0,index=0){const def=UNDERWATER.moves[name];if(!this.wet||this.ko||this.hurtUntil>this.frame||this.glide||!def)return false;if(this.move){const prev=UNDERWATER.moves[this.move.name];if(!prev||!isDodge(name)||isDodge(this.move.name)||prev.sword&&this.move.age<prev.windup+prev.active)return false;}
 if(def.cost&&this.energy<def.cost)return false;if(def.cost)this.energy-=def.cost;this.settleSwordTransition();this.clearSwimAction();this.transition=null;this.moveRenderPose=null;delete this.holds.jump;delete this.holds.attack;delete this.holds.charge;for(const k of SHOOT_INPUTS)delete this.holds[k];const [dx,dy]=this.direction();if(dx)this.face=Math.sign(dx);this.move={name,age:def.sword&&!this.swordOut?-UNDERWATER.drawFrames:Math.min(charged,def.windup),index,queued:0,dx,dy,hit:new Set()};if(name==='dart'){this.vx=this.vy=0;}else if(name==='sway'){this.vx*=.18;this.vy*=.18;}this.readySince=null;this.g.log?.('Underwater · '+name);return true;}
 action(kind,pressed){if(this.ko||this.hurtUntil>this.frame)return;const u=UNDERWATER;
 if(!this.wet){if(pressed&&kind==='jump'&&this.x>=this.zone.x0){if(this.g.input.y<0&&this.x<=this.zone.x0+80){this.x=this.zone.x0-25;this.y=this.zone.surface-78;this.vy=0;}else this.vy=5;}return;}
 if(kind==='jump'){
  if(pressed){
   if(this.g.input.y<0&&this.y<this.zone.surface+u.bodyHalf+25){this.y=this.zone.surface+u.bodyHalf-8;if(this.x<=this.zone.x0+80){this.x=this.zone.x0-25;this.y=this.zone.surface-78;}this.exit();return;}
   if(!this.move&&!this.glide&&!this.arrowHold()&&this.holds.jump===undefined&&!this.swimRequest){this.startSheathe(this.frame+1);this.holds.jump=this.frame;}
  }else if(this.holds.jump!==undefined){
   const t=this.frame-this.holds.jump;delete this.holds.jump;if(this.move)return;
   const [dx,dy]=this.direction();this.requestSwimMove(t>=u.surgeCharge?'surge':'stroke',dx,dy);
  }return;
 }
 if(kind==='attack'){if(pressed){if(this.attackDown)return;this.attackDown=true;if(this.move?.name==='combo'){this.move.queued=Math.min(2-this.move.index,this.move.queued+1);return;}if(this.move||this.glide||this.arrowHold())return;this.holds.attack=this.frame;}else {this.attackDown=false;if(this.holds.attack!==undefined){const t=this.frame-this.holds.attack;delete this.holds.attack;if(t>=u.moves.palm.windup)this.begin('palm',u.moves.palm.windup);else if(this.frame<=this.doubleUntil&&this.g.input.x===this.face)this.begin('rising');else this.begin('combo');}}return;}
 if(SHOOT_INPUTS.includes(kind)||kind==='charge'){
  if(pressed){
   if(!this.move&&!this.glide&&!this.arrowHold()&&this.holds.attack===undefined&&this.holds.charge===undefined&&this.holds.jump===undefined){this.settleSwordTransition();this.holds[kind]=this.frame;this.transition=null;this.clearSwimAction();}
  }else if(this.holds[kind]!==undefined){
   const t=this.frame-this.holds[kind];delete this.holds[kind];
   if(kind==='charge')this.begin('palm',Math.min(t,u.moves.palm.windup));
   else if(kind==='power'||t>=u.moves.power.windup)this.begin('power',Math.min(t,u.moves.power.windup));
   else this.begin('shot',Math.min(t,u.moves.shot.windup));
  }return;
 }
 if(!pressed)return;if(kind==='dodge'){const [dx,dy]=this.direction(false);if(this.begin(dx||dy?'dart':'sway'))this.holds={};}if(kind==='special')this.begin(this.g.input.x===this.face?'twister':'spin');}
 hit(e,damage,kind){
  const u=UNDERWATER;e.hp=Math.max(0,e.hp-damage);e.stun=kind==='twister'?Math.max(e.stun||0,this.frame+u.moves.twister.stun):this.frame+(kind==='spin'?u.moves.spin.stun:u.stun);e.phase=0;
  if(kind!=='arrow')this.fx.push({x:e.x,y:e.y,t:0,type:'hit'});
  if(kind==='palm'||kind==='rising'){
   let x=e.x,y=e.y,frames=u.risingLaunchFrames;
   if(kind==='palm'){
    frames=u.palmPushFrames;x=clamp(e.x+this.face*u.palmPush,this.zone.x0+20,this.zone.x1-20);
    // A wall that has not been broken stops a horizontal knockback.
    if(!this.wall.broken&&Math.abs(e.y-this.wall.y)<135){
     if(e.x<=this.wall.x&&x>this.wall.x-25)x=Math.max(e.x,this.wall.x-25);
     if(e.x>=this.wall.x&&x<this.wall.x+25)x=Math.min(e.x,this.wall.x+25);
    }
   }else y=Math.max(this.zone.surface+35,e.y-u.risingLaunch);
   e.waterKnock={x0:e.x,y0:e.y,x1:x,y1:y,start:this.frame,frames};this.impactFrame=this.frame;
  }
 }
 updateWaterKnock(e){
  const k=e.waterKnock;if(!k)return false;const age=this.frame-k.start,p=clamp(age/k.frames,0,1),ease=1-(1-p)*(1-p);
  const x=e.x,y=e.y;e.x=k.x0+(k.x1-k.x0)*ease;e.y=k.y0+(k.y1-k.y0)*ease;
  if(age>0&&age%2===0&&(Math.abs(e.x-x)+Math.abs(e.y-y)>.5))this.fx.push({x,y,t:0,type:'drag'});
  if(p>=1)delete e.waterKnock;return true;
 }
 takeHit(e,damage=UNDERWATER.enemyDamage,{unavoidable=false,recoil=true}={}){
  const u=UNDERWATER;if(!this.wet||this.ko||this.g.options.heroHP)return false;
  const [dx,dy]=norm(e.x-this.x,e.y-this.y);
  if(!unavoidable&&this.invulnerable()){
   this.fx.push({x:this.x+dx*34,y:this.y+dy*28,t:0,type:'evade',angle:Math.atan2(dy,dx)});return false;
  }
  // Local contact puff stays at the actual point struck; synchronized atlas
  // bubbles follow the recoiling body and the skin remains pose-specific.
  this.g.p.hp=Math.max(0,this.g.p.hp-damage);
  if(!recoil&&this.g.p.hp>0)return true;
  this.fx.push({x:this.x+dx*30,y:this.y+dy*24,t:0,type:'player-hit',angle:Math.atan2(dy,dx)});
  this.holds={};this.attackDown=false;this.move=null;this.moveRenderPose=null;
  this.settleSwordTransition();this.readySince=this.frame+u.hurtFrames+u.knockbackFrames;
  this.transition=null;this.clearSwimAction();
  this.vx=-Math.sign(dx)*u.hurtImpulseX;this.vy=-Math.sign(dy)*u.hurtImpulseY;
  this.hurtUntil=this.frame+u.hurtFrames+u.knockbackFrames;
  if(!this.g.p.hp)this.ko={name:(e.x-this.x)*this.face>=0?'ko-back':'ko-front',start:this.frame,reset:false};
  return true;
 }
 // The vortex applies continuous inward + tangential motion in the active
 // phase only. Damage is checked after the actual pull, every ten ticks;
 // it does not hit or stun across a solid wall or outside blade contact.
 spinBlocked(x,y,nx,ny){
  if(this.wall.broken||(x-this.wall.x)*(nx-this.wall.x)>0||x===nx)return false;
  const t=(this.wall.x-x)/(nx-x);return t>=0&&t<=1&&Math.abs(y+(ny-y)*t-this.wall.y)<=110;
 }
 updateSpin(n){
  const d=UNDERWATER.moves.spin,beat=n%d.hitEvery===0;
  let finalHit=false;
  for(const e of this.enemies){
   if(e.hp<=0)continue;
   const dx=e.x-this.x,dy=e.y-this.y,r=Math.hypot(dx,dy);
   if(r>d.reach||this.spinBlocked(this.x,this.y,e.x,e.y))continue;
   const nextR=r>d.minRadius?Math.max(d.minRadius,r*(1-d.pull)):r;
   const angle=Math.atan2(dy,dx)+d.turn*this.face;
   const nx=clamp(this.x+nextR*Math.cos(angle),this.zone.x0+40,this.zone.x1-20),ny=clamp(this.y+nextR*Math.sin(angle),this.zone.surface+35,this.zone.floor-25);
   if(!this.spinBlocked(e.x,e.y,nx,ny)&&!this.spinBlocked(this.x,this.y,nx,ny)){
    if(n%3===0&&Math.hypot(nx-e.x,ny-e.y)>.5)this.fx.push({x:e.x,y:e.y,t:0,type:'drag'});
    e.x=nx;e.y=ny;delete e.waterKnock;
   }
   // Captured enemies cannot finish an attack while caught inside the vortex.
   e.stun=Math.max(e.stun||0,this.frame+2);
   if(beat&&Math.hypot(e.x-this.x,e.y-this.y)<=d.contactReach){
    this.hit(e,d.damage,'spin');if(n===d.active-d.hitEvery)finalHit=true;
   }
  }
  if(finalHit)this.impactFrame=this.frame;
 }
 // Aqua Twister advances in discrete animation-matched distance bands.
 // The same line catches every target it touches, and releases them once
 // the active phase ends. A cracked wall shatters on actual leading-edge
 // contact, never during anticipation, beyond range, or behind Reina.
 updateTwister(n){
  const d=UNDERWATER.moves.twister,len=twisterExtent(n),cy=this.y+d.centerY,face=this.face;
  if(n===0)this.vx+=face*.9;
  const edge=this.wall.x-face*15,wallDx=(edge-this.x)*face;
  if(!this.wall.broken&&wallDx>=0&&wallDx<=len&&Math.abs(this.wall.y-cy)<=110+d.halfHeight){
   this.wall.broken=true;
   this.fx.push({x:this.wall.x,y:clamp(cy,this.wall.y-83,this.wall.y+83),wallY:this.wall.y,t:0,type:'wall-break',face});
   this.impactFrame=this.frame;
  }
  const beat=n>=d.firstHit&&(n-d.firstHit)%d.hitEvery===0;
  for(const e of this.enemies){
   if(e.hp<=0)continue;
   const dx=(e.x-this.x)*face;
   if(dx<0||dx>len||Math.abs(e.y-cy)>d.halfHeight)continue;
   if(this.spinBlocked(this.x,cy,e.x,e.y))continue;
   // Continuously suspend targets without snapping their positions to the
   // sword or moving them through each other; bubbles follow contact points.
   delete e.waterKnock;e.stun=Math.max(e.stun||0,this.frame+d.stun);e.phase=0;
   if(n%5===0)this.fx.push({x:e.x,y:e.y,t:0,type:'drag'});
   if(beat)this.hit(e,d.damage,'twister');
  }
 }
 updateMove(){const m=this.move;if(!m)return;const d=UNDERWATER.moves[m.name];if(m.age<0){this.moveRenderPose={name:"draw",age:m.age+UNDERWATER.drawFrames};m.age++;if(m.age>=-Math.floor(UNDERWATER.drawFrames/2))this.swordOut=true;return;}this.moveRenderPose={name:m.name,age:m.age,index:m.index,dx:m.dx,dy:m.dy};const active=m.age>=d.windup&&m.age<d.windup+d.active;if(active){const n=m.age-d.windup;
 if((m.name==='shot'||m.name==='power')&&!n){
  const name=m.name+(this.swordOut?'-drawn':''),[mx,my]=atlas[name]?.d?.muzzle||ARROW_MUZZLE[name],power=m.name==='power';
  let x=this.x+mx*SPRITE_SCALE*this.face;const y=this.y+my*SPRITE_SCALE;
  // If the muzzle extends across a nearby unbroken wall, stop the shot on
  // Reina's side instead of teleporting it through the obstacle.
  const edge=this.wall.x-this.face*15,blockedMuzzle=!this.wall.broken&&Math.abs(y-this.wall.y)<=110&&(edge-this.x)*this.face>=0&&(x-edge)*this.face>=0;
  if(blockedMuzzle)x=edge;
  this.shots.push({x,y,vx:(power?UNDERWATER.powerArrowSpeed:UNDERWATER.arrowSpeed)*this.face,dist:0,power,pierce:power?1:0,hit:new Set(),start:this.frame,blockedMuzzle});
  this.vx-=this.face*(power?.42:.20);
 }
 else if(m.name==='spin'){this.updateSpin(n);}
 else if(m.name==='twister'){this.updateTwister(n);}
 else if(['combo','rising','palm'].includes(m.name)&&n>=(d.contactTick||0)){
 for(const e of this.enemies){if(e.hp<=0||m.hit.has(e))continue;const dx=(e.x-this.x)*this.face,dy=e.y-this.y,dist=Math.hypot(dx,dy);if(dx<-12||dist>d.reach)continue;m.hit.add(e);this.hit(e,Array.isArray(d.damage)?d.damage[m.index]:d.damage,m.name);}if(m.name==='combo'&&m.index===2)this.vx+=this.face*.36;if(m.name==='rising')this.vx+=this.face*.12;}}
 if(d.sword&&m.age>=d.windup+d.active)this.vx-=this.face*.045;m.age++;if(m.age>=total(d)){this.move=null;if(this.swordOut)this.readySince=this.frame;if(m.name==='combo'&&m.queued&&m.index<2){const last=this.moveRenderPose;this.begin('combo',0,m.index+1);this.move.queued=m.queued-1;this.moveRenderPose=last;}}}
 updateEnemies(){const u=UNDERWATER;
 for(const e of this.enemies){if(e.hp<=0)continue;if(this.updateWaterKnock(e)||e.stun>this.frame)continue;const [ex,ey]=norm(this.x-e.x,this.y-e.y),distance=Math.hypot(this.x-e.x,this.y-e.y);if(e.phase>0){e.phase++;if(e.phase===26&&distance<95)this.takeHit(e);if(e.phase>52)e.phase=0;else if(e.phase>16&&e.phase<30){e.x+=ex*u.enemySpeed*2;e.y+=ey*u.enemySpeed*2;}else if(e.phase>=30){e.x-=ex*u.enemySpeed;e.y-=ey*u.enemySpeed;}}else if(distance<130)e.phase=1;else{e.x+=ex*u.enemySpeed*.66;e.y+=ey*u.enemySpeed*.66;}e.x=clamp(e.x,this.zone.x0+40,this.wall.broken?this.zone.x1-20:this.wall.x-25);e.y=clamp(e.y,this.zone.surface+35,this.zone.floor-25);}
 }
 tick(){const u=UNDERWATER;this.frame++;this.moveRenderPose=null;if(this.wet&&Number.isFinite(this.g.gem?.limit))this.g.gem.begun++;if(this.ko){
  // The defeat animation drifts with momentum but respects the pool and
  // cracked wall. Age bubbles during the fade rather than freezing them.
  const prevX=this.x,nextY=clamp(this.y+(this.vy*=u.koDrift),this.zone.surface+20,this.zone.floor-38);
  this.x=clamp(this.x+(this.vx*=u.koDrift),this.zone.x0+20,this.zone.x1-20);
  if(!this.wall.broken&&(Math.abs(this.y-this.wall.y)<120||Math.abs(nextY-this.wall.y)<120)){
   if(prevX<=this.wall.x&&this.x>this.wall.x-24){this.x=this.wall.x-24;this.vx=0;}
   else if(prevX>this.wall.x&&this.x<this.wall.x+24){this.x=this.wall.x+24;this.vx=0;}
  }
  this.y=nextY;this.g.p.x=this.x;this.g.p.y=0;
  this.fx=this.fx.filter(f=>++f.t<(f.type==='arrow-hit'?u.arrowHitFrames+1:f.type==='evade'?13:30));
  if(this.frame-this.ko.start>=u.koFade&&!this.ko.reset){this.ko.reset=true;this.onDefeat();}
  return;
 }
 const [dx,dy]=this.hurtUntil>this.frame?[0,0]:this.direction(false);if(dx&&dx!==this.prevDir){if(dx===this.face){if(this.frame-this.lastTap<=u.doubleTap)this.doubleUntil=this.frame+u.doubleTap;this.lastTap=this.frame;}this.prevDir=dx;}else if(!dx)this.prevDir=0;if(dx&&!this.move&&!this.glide&&!this.stroke)this.face=Math.sign(dx);
 if(!this.wet){this.x=clamp(this.x+dx*u.walkSpeed,64,this.zone.x1-35);if(this.x>=this.zone.x0){if(this.g.input.y<0){this.y=this.zone.surface+u.bodyHalf-8;this.vy=0;}else{this.vy+=.45;this.y+=this.vy;if(this.y-u.bodyHalf>=this.zone.surface)this.enter();}}else{this.y=this.zone.surface-78;this.vy=0;}}
 else{const charging=!this.move&&(this.palmChargeAge()!==null||this.arrowHold()!==null);if(charging){this.transition=null;this.clearSwimAction();}if(!this.move&&!charging&&this.swordOut&&!(this.hurtUntil>this.frame)){if(dx||dy||this.readySince!==null&&Object.keys(this.holds).length===0&&this.frame-this.readySince>=u.readyFrames)this.startSheathe();}const dodge=this.move&&isDodge(this.move.name);
 this.updateSwimPosture(dx,dy);this.updateSwimOrientation(dx,dy);
 if(this.stroke&&this.strokeDir){
  const age=this.swimAge(this.strokeStart),f=age===u.strokePullTick?u.strokeImpulse[1]:age===u.strokeKickTick?u.strokeImpulse[2]:0;
  if(f){this.vx+=this.strokeDir[0]*u.stroke*f;this.vy+=this.strokeDir[1]*u.stroke*f;}
 }
 const pulse=this.swimFree&&this.swimPosture==='swim'&&!this.stroke&&!this.glide&&!this.showSwimCharge()&&!this.transition&&!this.swimBend&&!this.swimTurn&&!this.reversalRequested(dx)?swimPulse(this.swimDrawing):1;
 if(this.glide){this.glide--;this.vx*=.98;this.vy*=.98;}
 else if(this.swimTurn){
  const turn=this.swimTurn,age=this.frame-turn.start,half=u.swimTurnTicks/2;
  if(age<half){const ease=Math.max(0,1-(age+1)/half);this.vx=turn.vx*ease;this.vy=turn.vy*ease;}
  else{const p=clamp((age-half+1)/half,0,1);this.vx=turn.to*u.swimSpeed*p;this.vy=0;}
 }
 else if(this.swimFree&&this.swimPosture==='swim'&&!this.stroke&&!this.showSwimCharge()&&this.reversalRequested(dx)){this.vx*=u.swimTurnDrag;this.vy*=u.swimTurnDrag;}
 else if(this.move?.name==='dart'){const speed=DART_SPEED[this.move.age]||0;this.vx=this.move.dx*speed;this.vy=this.move.dy*speed;}
 else if(this.move?.name==='sway'){this.vx*=.55;this.vy*=.55;}
 else if(this.move?.name==='spin'||this.move?.name==='twister'){this.vx*=.82;this.vy*=.82;}
 else{const slow=(this.move||charging)?.35:1;this.vx=this.vx*u.drag+dx*u.accel*slow;this.vy=this.vy*u.drag+dy*u.accel*slow;}
 const prevX=this.x,prevY=this.y,minY=dodge?this.zone.surface+u.bodyHalf:this.zone.surface-u.bodyHalf-4;
 const nextY=clamp(this.y+this.vy*pulse,minY,this.zone.floor-38);
 this.x=clamp(this.x+this.vx*pulse,this.zone.x0+20,this.zone.x1-20);
 if(!this.wall.broken&&(Math.abs(this.y-this.wall.y)<120||Math.abs(nextY-this.wall.y)<120)){
  if(prevX<=this.wall.x&&this.x>this.wall.x-24){this.x=this.wall.x-24;this.vx=0;}
  else if(prevX>this.wall.x&&this.x<this.wall.x+24){this.x=this.wall.x+24;this.vx=0;}
 }
 this.y=nextY;this.stepSwimDrawing(Math.hypot(this.x-prevX,this.y-prevY),dx,dy);
 if(!dodge&&this.y-u.bodyHalf<this.zone.surface&&dy<0){this.y=this.zone.surface+u.bodyHalf-8;this.exit();}
 this.updateMove();if(this.stroke)this.stroke--;this.energy=Math.min(100,this.energy+.055);
 this.updateEnemies();
 if(this.wall.broken&&this.x>this.wall.x+25&&Math.abs(this.y-this.wall.y)<95)this.treasure=true;}
 for(const q of this.shots)this.updateArrow(q);
 this.shots=this.shots.filter(q=>!q.dead&&q.dist<u.arrowRange&&Math.abs(q.vx)>1);this.fx=this.fx.filter(f=>++f.t<(f.type==='arrow-hit'?u.arrowHitFrames+1:f.type==='evade'?13:30));this.g.p.x=this.x;this.g.p.y=0;}
 updateArrow(q){
  const u=UNDERWATER,dir=Math.sign(q.vx),born=q.start===this.frame;
  const start=q.x,maxStep=born?0:Math.min(Math.abs(q.vx),u.arrowRange-q.dist),edge=dir>0?this.zone.x1:this.zone.x0;
  let travel=Math.min(maxStep,Math.max(0,(edge-start)*dir)),blocked=travel<maxStep||q.blockedMuzzle;
  if(!this.wall.broken&&Math.abs(q.y-this.wall.y)<=110){
   const stop=this.wall.x-dir*15,d=(stop-start)*dir;
   if(d>=0&&d<=travel||Math.abs(start-this.wall.x)<15){travel=Math.max(0,d);blocked=true;}
  }
  // Horizontal swept hit circles, sorted nearest-first, so a piercing shot may
  // never hit a farther enemy before one it crosses earlier in the same tick.
  const candidates=[];
  for(const e of this.enemies){
   if(e.hp<=0||q.hit.has(e))continue;
   const dy=Math.abs(e.y-q.y);if(dy>u.arrowContactRadius)continue;
   const half=Math.sqrt(u.arrowContactRadius**2-dy**2),along=(e.x-start)*dir;
   if(along+half<0)continue;
   const contact=Math.max(0,along-half);if(contact<=travel&&(!blocked||contact<travel))candidates.push({e,contact});
  }
  candidates.sort((a,b)=>a.contact-b.contact);
  for(const {e,contact} of candidates){
   q.hit.add(e);this.hit(e,q.power?u.moves.power.damage:u.moves.shot.damage,'arrow');
   const x=start+dir*contact;
   this.fx.push({x,y:q.y,t:0,type:'arrow-hit',power:q.power,face:dir});
   if(q.pierce--<=0){q.dead=true;travel=contact;break;}
  }
  q.x=start+dir*travel;q.dist+=travel;if(!born)q.vx*=u.arrowDrag;
  if(blocked&&!q.dead){q.dead=true;this.fx.push({x:q.x,y:q.y,t:0,type:'arrow-hit',power:q.power,face:dir});}
 }
 get pose(){const statePose=(name,age,index)=>({name:['palm','shot','power'].includes(name)&&this.swordOut?name+'-drawn':!this.swordOut&&['dart','sway','hurt','knockback','ko-back','ko-front'].includes(name)?name+'-sheathed':name,age,index});if(this.ko)return statePose(this.ko.name,this.frame-this.ko.start);if(this.transition&&this.frame-this.transition.start<UNDERWATER.transitionFrames)return {name:this.transition.name,age:this.frame-this.transition.start};if(this.moveRenderPose){const p=this.moveRenderPose;return {...statePose(p.name,p.age,p.index),dx:p.dx,dy:p.dy};}if(this.move){const m=this.move;return m.age<0?{name:'draw',age:m.age+UNDERWATER.drawFrames}:{...statePose(m.name,m.age,m.index),dx:m.dx,dy:m.dy};}if(this.hurtUntil>this.frame){const u=UNDERWATER,age=u.hurtFrames+u.knockbackFrames-(this.hurtUntil-this.frame);return statePose(age<u.hurtFrames?'hurt':'knockback',age<u.hurtFrames?age:age-u.hurtFrames);}const palmCharge=this.palmChargeAge();if(palmCharge!==null)return statePose('palm',palmCharge);const arrowPose=this.arrowHoldPose();if(arrowPose)return {...statePose(arrowPose.name,arrowPose.age),phase:arrowPose.phase};if(this.sheatheStart!==null&&this.frame-this.sheatheStart<UNDERWATER.sheatheFrames)return {name:'sheathe',age:Math.max(0,this.frame-this.sheatheStart)};if(this.glideStart!==null&&this.frame-this.glideStart<=UNDERWATER.surgeGlide){
 const age=this.swimAge(this.glideStart);
 return age<UNDERWATER.surgeRelease?{name:'surge',phase:'release',age}:{name:'surge',phase:'glide',age:age-UNDERWATER.surgeRelease};
 }
 if(this.swimChargeReturn){
 const r=this.swimChargeReturn;return {name:'surge',phase:'charge-return',age:this.frame-r.start,drawing:Math.max(0,r.drawing-Math.floor((this.frame-r.start)/UNDERWATER.surgeChargeFrameTicks))};
 }
 if(this.showSwimCharge())return {name:'surge',phase:'charge',age:this.frame-this.swimChargeStart};
 if(this.strokeStart!==null&&this.frame-this.strokeStart<=UNDERWATER.strokeFrames)return {name:'stroke',age:this.swimAge(this.strokeStart)};
 if(this.swordOut)return {name:'ready',age:this.readySince!==null?Math.max(0,this.frame-this.readySince):this.frame};
 if(this.swimTurning)return {name:this.swimPosture,age:this.frame-this.swimPostureStart};
 if(this.swimTurn)return {name:'turn',age:this.frame-this.swimTurn.start,from:this.swimTurn.from};
 if(this.swimBend){const b=this.swimBend,age=this.frame-b.start,i=Math.min(5,Math.floor(age/(UNDERWATER.swimBendTicks/6)));return {name:bendName(b.kind),age,drawing:b.to===0?5-i:i};}
 if(this.swimPosture==='swim')return {name:bearingName(this.swimBearing),age:this.frame-this.swimPostureStart,drawing:this.swimDrawing};
 return {name:'tread',age:this.frame-this.swimPostureStart};}
}
// Inclusive atlas ranges: discrete phases receive only the drawings assigned to them.
function frameInRange(range,age,duration){
 const [first,last]=range;
 return first+clamp(Math.floor(Math.max(0,age)*(last-first+1)/Math.max(1,duration)),0,last-first);
}
function underwaterAtlasFrame(pose,d){
 const u=UNDERWATER;
 if(swimLoop(pose.name)||swimBend(pose.name))return clamp(pose.drawing??0,0,d.frames-1);
 if(pose.name==='turn')return frameInRange([0,d.frames-1],pose.age,u.swimTurnTicks);
 if(pose.name==='idle-to-swim'||pose.name==='swim-to-idle')return frameInRange([0,d.frames-1],pose.age,u.swimPostureFrames);
 if(pose.name==='stroke')return frameInRange([0,d.frames-1],pose.age,u.strokeFrames);
 if(pose.name==='surge'){
  if(pose.phase==='charge-return')return clamp(pose.drawing,0,5);
  if(pose.phase==='charge'){const [first,last]=Array.isArray(d.loop)?d.loop:(d.tell||[0,5]);return surgeChargeDrawing(pose.age,first,last);}
  if(pose.phase==='release')return frameInRange(d.active||[6,7],pose.age,u.surgeRelease);
  return frameInRange(d.glide||d.recover||[8,11],pose.age,u.surgeGlide-u.surgeRelease);
 }
 if(pose.name==='enter'||pose.name==='exit')return frameInRange([0,d.frames-1],pose.age,u.transitionFrames);
 if(pose.name==='combo'){
  const move=u.moves.combo,offset=(pose.index||0)*12,age=pose.age;
  const range=(key,defaults)=>{const r=d.comboPhases?.[pose.index||0]?.[key];return r||defaults.map(i=>i+offset);};
  if(age<move.windup)return frameInRange(range('tell',[0,4]),age,move.windup);
  if(age<move.windup+move.active)return frameInRange(range('active',[5,7]),age-move.windup,move.active);
  return frameInRange(range('recover',[8,11]),age-move.windup-move.active,move.recover);
 }
 if(pose.name==='rising'||pose.name==='palm'||pose.name==='palm-drawn'){
  const move=u.moves[pose.name==='rising'?'rising':'palm'],age=pose.age;
  if(age<move.windup)return frameInRange(d.tell||[0,5],age,move.windup);
  if(age<move.windup+move.active)return frameInRange(d.active||[6,7],age-move.windup,move.active);
  return frameInRange(d.recover||[8,11],age-move.windup-move.active,move.recover);
 }
 if(/^(shot|power)(-drawn)?$/.test(pose.name)){
  const powered=pose.name.startsWith('power'),move=u.moves[powered?'power':'shot'],age=pose.age;
  if(powered&&age<u.arrowAim)return frameInRange(d.aim||[0,2],age,u.arrowAim);
  if(powered&&age<move.windup||powered&&pose.phase==='charge'){
   const [first,last]=Array.isArray(d.loop)?d.loop:[3,5];
   return first+Math.floor(Math.max(0,age-u.arrowAim)/u.arrowChargeFrameTicks)%(last-first+1);
  }
  if(age<move.windup)return frameInRange(d.tell||[0,5],age,move.windup);
  if(age<move.windup+move.active)return d.hit??6;
  return frameInRange(d.recover||[7,11],age-move.windup-move.active,move.recover);
 }
 if(/^(dart|sway)(-sheathed)?$/.test(pose.name)){
  const dart=pose.name.startsWith('dart'),move=u.moves[dart?'dart':'sway'],age=pose.age;
  if(age<move.windup)return frameInRange(d.tell||(dart?[0,1]:[0,0]),age,move.windup);
  if(age<move.windup+move.active)return frameInRange(d.active||(dart?[2,9]:[1,4]),age-move.windup,move.active);
  return frameInRange(d.recover||(dart?[10,11]:[5,5]),age-move.windup-move.active,move.recover);
 }
 if(pose.name==='twister'){
  const move=u.moves.twister,age=pose.age;
  if(age<move.windup)return frameInRange(d.tell||[0,7],age,move.windup);
  const activeAge=age-move.windup;
  if(activeAge<move.launchTicks)return frameInRange(d.launch||[8,11],activeAge,move.launchTicks);
  if(activeAge<move.active)return frameInRange(d.sustain||[12,17],activeAge-move.launchTicks,move.active-move.launchTicks);
  return frameInRange(d.recover||[18,23],activeAge-move.active,move.recover);
 }
 if(pose.name==='spin'){
  const move=u.moves.spin,age=pose.age;
  if(age<move.windup)return frameInRange(d.tell||[0,7],age,move.windup);
  if(age<move.windup+move.active)return frameInRange(Array.isArray(d.loop)?d.loop:(d.active||[8,23]),(age-move.windup)%move.loopTicks,move.loopTicks);
  return frameInRange(d.recover||[24,35],age-move.windup-move.active,move.recover);
 }
 if(/^hurt(?:-sheathed)?$/.test(pose.name))return frameInRange([0,d.frames-1],pose.age,u.hurtFrames);
 if(/^knockback(?:-sheathed)?$/.test(pose.name))return frameInRange([0,d.frames-1],pose.age,u.knockbackFrames);
 if(/^ko-(back|front)(?:-sheathed)?$/.test(pose.name)){
  const roll=d.roll||[0,5],drift=d.drift||[6,11];
  return pose.age<u.koRollTicks?frameInRange(roll,pose.age,u.koRollTicks):frameInRange(drift,pose.age-u.koRollTicks,u.koFade-u.koRollTicks);
 }
 if(['idle','tread','ready'].includes(pose.name))return Math.floor(Math.max(0,pose.age)/(d.frameTicks||(pose.name==='ready'?u.readyFrameTicks:u.idleFrameTicks)))%d.frames;
 if(pose.name==='draw'||pose.name==='sheathe')return frameInRange([0,d.frames-1],pose.age,pose.name==='draw'?u.drawFrames:u.sheatheFrames);
 const move=u.moves[pose.name.replace(/-sheathed$/,'')],local=move?Math.min(11,Math.floor(pose.age/total(move)*12)):Math.floor(pose.age/3);
 return (local+(pose.index||0)*12)%d.frames;
}
const atlas={};
async function loadUnderwaterArt(){try{const manifest=await fetch('assets/reina/underwater/manifest.json').then(r=>{if(!r.ok)throw Error('missing underwater atlas');return r.json();});const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src='assets/reina/underwater/'+src;});await Promise.all([...Object.entries(manifest.moves),...Object.entries(manifest.projectiles||{})].map(async ([name,d])=>{try{atlas[name]={d,cell:d.cell||manifest.cell,image:await load(d.file),fx:d.fx?await load(d.fx):null,fxPages:d.fxPages?await Promise.all(d.fxPages.map(async page=>({...page,image:await load(page.file)}))):null};}catch{}}));}catch{}}
function drawProjectile(c,name,x,y,face,age,scaleFactor=1,dark=false){
 const entry=atlas[name];if(!entry)return false;
 const {d,cell:[w,h],image}=entry,cols=d.cols||6,pivot=d.pivot||[w/2,h/2];
 const frame=Math.floor(age/(d.frameTicks||2)),i=d.loop?frame%d.frames:Math.min(d.frames-1,frame),scale=SPRITE_SCALE*scaleFactor;
 c.save();c.translate(x,y);c.scale(face,1);c.drawImage(dark&&typeof darkReinaImage==='function'?darkReinaImage(image,'underwater'):image,i%cols*w,Math.floor(i/cols)*h,w,h,-pivot[0]*scale,-pivot[1]*scale,w*scale,h*scale);c.restore();return true;
}
function paintUnderwater(c,g,art){const a=g.underwaterTest,z=a.zone,t=a.frame;const gradient=c.createLinearGradient(0,0,0,630);gradient.addColorStop(0,'#8bd7c8');gradient.addColorStop(.28,'#285f77');gradient.addColorStop(.3,'#136c89');gradient.addColorStop(1,'#052b49');c.fillStyle=gradient;c.fillRect(0,0,1120,630);const impactAge=t-(a.impactFrame??-999),impact=impactAge<UNDERWATER.impactFrames?1-impactAge/UNDERWATER.impactFrames:0;c.save();if(impact>0)c.translate(Math.cos(impactAge*2.8)*impact*UNDERWATER.impactShake,Math.sin(impactAge*2.8)*impact*UNDERWATER.impactShake*.65);if(a.paintLakeBackground){a.paintLakeBackground(c);c.translate(-a.cameraX,0);}else{c.fillStyle='#594d42';c.fillRect(0,z.surface, z.x0,z.floor-z.surface);c.fillStyle='#b48e66';c.fillRect(0,z.surface-9,z.x0,18);c.fillStyle='#314850';c.fillRect(z.x0,z.floor,z.x1-z.x0,630-z.floor);c.fillStyle='#9ee5f2';c.globalAlpha=.35;for(let i=0;i<18;i++){let x=z.x0+i*55;c.beginPath();c.moveTo(x,z.surface);c.lineTo(x+Math.sin(t/120+i)*150-20,z.floor);c.lineTo(x+50,z.floor);c.closePath();c.fill();}c.globalAlpha=1;c.strokeStyle='#b6f8ff';c.lineWidth=2;c.beginPath();for(let x=z.x0;x<=z.x1;x+=8)c.lineTo(x,z.surface+Math.sin(x*.027+t*.07)*3);c.stroke();
 // Test-pool cracked wall and treasure.
 if(!a.wall.broken){c.fillStyle='#536d73';c.fillRect(a.wall.x-15,a.wall.y-110,30,220);c.strokeStyle='#142d39';c.lineWidth=4;c.beginPath();c.moveTo(a.wall.x+12,a.wall.y-95);c.lineTo(a.wall.x-6,a.wall.y-38);c.lineTo(a.wall.x+10,a.wall.y+20);c.lineTo(a.wall.x-10,a.wall.y+85);c.stroke();}if(!a.treasure){c.fillStyle='#caaa5a';c.fillRect(a.wall.x+55,a.wall.y-18,38,26);c.fillStyle='#f9de8a';c.fillRect(a.wall.x+52,a.wall.y-21,44,8);}
 for(const e of a.enemies){if(e.hp<=0)continue;const dir=e.x>a.x?-1:1;c.save();c.translate(e.x,e.y);c.scale(dir,1);c.fillStyle=e.phase>7&&e.phase<26?'#f7b990':'#659caa';c.beginPath();c.ellipse(0,0,32,14,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(-26,0);c.lineTo(-45,Math.sin(t*.15)*8-15);c.lineTo(-45,Math.sin(t*.15)*8+15);c.closePath();c.fill();c.fillStyle='#f6e5cb';c.beginPath();c.arc(21,-3,3,0,Math.PI*2);c.fill();c.restore();c.fillStyle='#193e4d';c.fillRect(e.x-22,e.y-25,44,4);c.fillStyle='#efaa78';c.fillRect(e.x-22,e.y-25,44*e.hp/60,4);}}
 const pose=a.pose;let entry=atlas[pose.name],overrideFrame=null;const transitioning=['draw','sheathe'].includes(pose.name);if(!entry&&(pose.name==='ready'||transitioning)){const drawn=pose.name==='ready'||(pose.name==='draw'?pose.age>=3:pose.age<3);if(drawn&&atlas.combo){entry=atlas.combo;overrideFrame=pose.name==='draw'?0:atlas.combo.d.frames-1;}else if(atlas.idle){entry=atlas.idle;overrideFrame=Math.floor(t/UNDERWATER.idleFrameTicks)%entry.d.frames;}}let provisionalKO=0;
 if(!entry&&/^(hurt|knockback|ko-back|ko-front)-sheathed$/.test(pose.name)){
  const kind=pose.name.replace(/-sheathed$/,'');
  if(kind==='hurt'&&atlas['sway-sheathed']){entry=atlas['sway-sheathed'];overrideFrame=frameInRange([0,entry.d.frames-1],pose.age,UNDERWATER.hurtFrames);}
  else if(kind==='knockback'&&atlas['dart-sheathed']){entry=atlas['dart-sheathed'];overrideFrame=frameInRange([0,entry.d.frames-1],pose.age,UNDERWATER.knockbackFrames);}
  else if(atlas.tread){entry=atlas.tread;overrideFrame=Math.floor(pose.age/UNDERWATER.idleFrameTicks)%entry.d.frames;
   provisionalKO=(kind==='ko-back'?-Math.PI/2:Math.PI/2)*clamp(pose.age/UNDERWATER.koRollTicks,0,1);}
 }else if(!entry&&pose.name.endsWith('-sheathed'))entry=atlas[pose.name.replace(/-sheathed$/,'')];if(!entry&&pose.name.endsWith('-drawn'))entry=atlas[pose.name.replace(/-drawn$/,'')];c.save();const visual=a.swimRenderTransform(pose);c.translate(a.x,a.y);c.scale(visual.face,1);const dartTilt=dartRotation(pose),tilt=dartTilt||visual.tilt;if(tilt||provisionalKO){const cx=!dartTilt&&!provisionalKO?visual.pivotX:0,cy=!dartTilt&&!provisionalKO?visual.pivotY:0;if(cx||cy)c.translate(cx,cy);c.rotate(tilt||provisionalKO);if(cx||cy)c.translate(-cx,-cy);}
 if((a.wet||pose.name==='exit')&&entry){const {d,cell,image,fx,fxPages}=entry,i=overrideFrame??underwaterAtlasFrame(pose,d),cols=d.cols||6,scale=SPRITE_SCALE;const draw=(img,w,h,index=i,columns=cols,pivot=[w/2,h/2])=>c.drawImage(g.p.darkReina&&typeof darkReinaImage==='function'?darkReinaImage(img,'underwater'):img,index%columns*w,Math.floor(index/columns)*h,w,h,-pivot[0]*scale,-pivot[1]*scale,w*scale,h*scale);draw(image,...cell);if(overrideFrame===null||entry===atlas.idle){if(fx)draw(fx,...(d.fxCell||cell),i,cols,d.fxPivot);else if(fxPages){let local=i;for(const page of fxPages){if(local<page.frames){draw(page.image,...(d.fxCell||cell),local,page.cols,d.fxPivot);break;}local-=page.frames;}}}if(transitioning&&!atlas[pose.name]){const phase=1-Math.abs(pose.age-2.5)/3;c.strokeStyle='rgba(194,248,255,'+phase+')';c.lineWidth=2;c.beginPath();c.moveTo(-25,3);c.lineTo(14,-34);c.stroke();}}
 else {const fallback={combo:['hana0','hana1','hana2','hana3'],rising:['hien0','hien1','hien2'],palm:['sakura0','sakura1','sakura2'],shot:['shot0','shot1','shot2'],power:['power0','power1','power2'],dart:['dodge0','dodge1','dodge2'],sway:['dodge0','dodge1','dodge2'],spin:['tenku0','tenku1','tenku2'],twister:['shidare0','shidare1','shidare2'],hurt:['hurtTorso0','hurtTorso1','hurtTorso2'],knockback:['hurtTorso0','hurtTorso1','hurtTorso2']};const sequence=fallback[pose.name.replace(/-(sheathed|drawn)$/,'')],key=sequence?.[Math.min(sequence.length-1,Math.floor(pose.age/6))];const sprite=key&&a.wet&&art?.normal?.[key]||art?.[a.wet?'normal':g.currentGem()]?.idle||art?.normal?.idle;if(sprite?.image){const im=sprite.image,w=im.width||im.naturalWidth,h=im.height||im.naturalHeight,sc=166/h;c.save();if(a.wet){c.filter='hue-rotate(25deg) saturate(.8)';if(swimVisual(pose.name)&&pose.name!=='enter'){const t=pose.name==='idle-to-swim'?clamp(pose.age/UNDERWATER.swimPostureFrames,0,1):pose.name==='swim-to-idle'?1-clamp(pose.age/UNDERWATER.swimPostureFrames,0,1):1;c.rotate(Math.PI/2*t);}if(a.ko)c.rotate(a.ko.name==='ko-back'?-Math.PI/2:Math.PI/2);}c.drawImage(g.p.darkReina&&typeof darkReinaImage==='function'?darkReinaImage(im,'underwater'):im,-w*sc/2,-83,w*sc,166);c.restore();}if(a.wet){c.strokeStyle='#86f3ffbb';c.lineWidth=2;c.beginPath();c.ellipse(0,0,pose.name==='swim'?100:52,pose.name==='swim'?46:91,0,0,Math.PI*2);c.stroke();}}
 c.restore();const m=a.move;if(m&&m.age>=0&&!(['combo','rising','palm','spin','twister'].includes(m.name)&&(entry?.fx||entry?.fxPages)&&(pose.name===m.name||pose.name==='palm-drawn'))){const d=UNDERWATER.moves[m.name],active=m.age>=d.windup&&m.age<d.windup+d.active;c.save();c.translate(a.x,a.y);c.strokeStyle=active?'#aafaff':'#65d8e899';c.lineWidth=active?5:2;const p=clamp(m.age/d.windup,0,1);if(m.name==='spin'){for(let i=0;i<4;i++){c.beginPath();c.ellipse(0,0,(35+i*28)*p,(18+i*19)*p,t*.07+i,0,Math.PI*2);c.stroke();}}else if(m.name==='twister'&&active){const len=twisterExtent(Math.max(0,(pose.age||0)-d.windup));for(let x=32;x<=len;x+=41){c.beginPath();c.ellipse(a.face*x,d.centerY,12,30+10*Math.sin(x/41+t*.13),0,0,Math.PI*2);c.stroke();}}else if(m.name==='palm'){c.beginPath();c.arc(a.face*(active?80:38),0,active?60:12+15*p,0,Math.PI*2);c.stroke();}else if(d.sword){c.beginPath();c.ellipse(a.face*46,0,83,60,0,-1.7,-1.7+Math.PI*(active?1.7:p*.55));c.stroke();}c.restore();}
 for(const q of a.shots){
  const name=q.power?'arrow-power':'arrow',age=Math.max(0,t-q.start);
  if(!drawProjectile(c,name,q.x,q.y,Math.sign(q.vx),age,1,g.p.darkReina)){
   c.strokeStyle='#a6f5ff';c.lineWidth=2;c.beginPath();c.ellipse(q.x,q.y,q.power?22:14,6,0,0,Math.PI*2);c.stroke();c.fillStyle='#c4e7ed';c.fillRect(q.x-9,q.y-1,18,2);
  }
 }
 for(const f of a.fx){
  if(f.type==='arrow-hit'&&drawProjectile(c,'arrow-hit',f.x,f.y,f.face,Math.max(0,f.t-1),f.power?1.25:1,g.p.darkReina))continue;
  if(f.type==='wall-break'){
   // One fracture event at the actual wall, with rugged stone shards and
   // a rapidly expanding spray. Seeded by fragment index, not random per paint.
   const fade=Math.max(0,1-f.t/30),t=f.t;c.save();c.globalAlpha=fade;
   for(let k=0;k<19;k++){
    const v=(Math.sin(k*7.13)*.5+.5),dy=(k%7-3)*23,sz=4+v*9;
    const x=f.x+f.face*(v*8+t*(1.2+v*3.2)),y=f.wallY+dy+t*Math.sin(k*1.79)*1.6-t*.27;
    c.save();c.translate(x,y);c.rotate(k*.83+t*(k%2?-.075:.085));c.fillStyle=k%3===0?'#839b9e':'#4d6b70';
    c.beginPath();c.moveTo(-sz,-sz*.55);c.lineTo(sz*.42,-sz);c.lineTo(sz,sz*.24);c.lineTo(-sz*.18,sz*.82);c.closePath();c.fill();c.strokeStyle='#adcbd0';c.lineWidth=1;c.stroke();c.restore();
   }
   c.strokeStyle='#c2f9ff';c.lineWidth=1.5;
   for(let k=0;k<28;k++){const angle=k*2.39996,r=t*(1.3+(k%5)*.28)+6;c.beginPath();c.arc(f.x+Math.cos(angle)*r+f.face*t*.7,f.y+Math.sin(angle)*r-t*.8,1.5+k%4,0,Math.PI*2);c.stroke();}
   c.restore();continue;
  }
  if(f.type==='player-hit'){
   const opacity=Math.max(0,1-f.t/30);c.save();c.translate(f.x,f.y);c.rotate(f.angle||0);
   c.strokeStyle='rgba(201,250,255,'+opacity*.8+')';c.lineWidth=1.6;
   for(let i=0;i<12;i++){const ang=(i/11-.5)*Math.PI*1.2,r=8+f.t*(.7+(i%4)*.32);
    c.beginPath();c.arc(Math.cos(ang)*r,Math.sin(ang)*r-f.t*.6,1.5+i%4,0,Math.PI*2);c.stroke();}
   c.restore();continue;
  }
  if(f.type==='evade'){
   // Local crescent and bubbles where contact was avoided, not a generic
   // full-body aura. The dodge's own atlas FX still follow the moving body.
   const opacity=Math.max(0,1-f.t/13);c.save();c.translate(f.x,f.y);c.rotate(f.angle||0);
   c.strokeStyle='rgba(191,248,255,'+opacity*.75+')';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,12+f.t*1.3,24+f.t*.6,0,-1.1,1.1);c.stroke();
   for(let i=0;i<5;i++){const theta=-1.1+i*.55;c.beginPath();c.arc(Math.cos(theta)*(15+f.t*1.5),Math.sin(theta)*(24+f.t*.6)-f.t*.35,1.6+i%2,0,Math.PI*2);c.stroke();}c.restore();continue;
  }
  if(f.type==='drag'){c.strokeStyle='rgba(186,244,255,'+Math.max(0,.8-f.t/38)+')';c.lineWidth=1.5;for(let i=0;i<5;i++){c.beginPath();c.arc(f.x+(i-2)*7+Math.sin(f.t*.3+i)*4,f.y-f.t*.8+(i%2)*10,2+i%3,0,Math.PI*2);c.stroke();}continue;}c.strokeStyle='rgba(194,248,255,'+(1-f.t/30)+')';for(let i=0;i<8;i++){const theta=i*2.4;c.beginPath();c.arc(f.x+Math.cos(theta)*f.t*2,f.y+Math.sin(theta)*f.t*2-f.t,3+i%4,0,Math.PI*2);c.stroke();}}
 if(a.paintLakeForeground)a.paintLakeForeground(c);
 c.restore();if(impact>0){c.fillStyle='rgba(213,249,255,'+(impact*.13)+')';c.fillRect(0,0,1120,630);}if(a.paintLakeHUD)a.paintLakeHUD(c);else{c.fillStyle='#102b43dd';c.fillRect(16,12,390,82);c.fillStyle='#e2f8ff';c.font='bold 18px system-ui';c.fillText('Underwater combat test pool',28,34);c.font='14px system-ui';c.fillText('HP '+Math.ceil(g.p.hp)+'   Special '+Math.floor(a.energy)+'   '+(a.wet?'Gem paused':'Gem active'),28,55);c.fillText(a.treasure?'Treasure recovered!':'Dive, fight and break the cracked wall with Aqua Twister.',28,77);c.fillStyle='#d9faff';c.font='13px system-ui';c.fillText('Arrows/D-pad swim · Space/Circle stroke or surge · J combo/palm · X/Cross + direction dart; X/Cross alone sway · Q special · F/R1 tap or hold shoot',22,620);}if(a.ko){c.fillStyle='rgba(0,0,0,'+Math.pow(clamp((t-a.ko.start)/UNDERWATER.koFade,0,1),1.65)+')';c.fillRect(0,0,1120,630);}}
const api={UNDERWATER,ARROW_MUZZLE,DART_SPEED,dartRotation,twisterExtent,UnderwaterPool,loadUnderwaterArt,paintUnderwater,underwaterAtlasFrame};if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof globalThis==='undefined'?this:globalThis);
