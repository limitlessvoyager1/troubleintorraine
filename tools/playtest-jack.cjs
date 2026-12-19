// Repeatable input-driven Jack Taylor encounter. Run from any directory: node tools/playtest-jack.cjs 15.
// Pass --route to begin in Dispatch Hangar, traverse its wires and finish at Skyrail Landing.
// The policy reads simulated combat cues and issues normal game inputs; it never edits HP or actor positions.
const fs=require('fs'),path=require('path'),vm=require('vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),ctx={console,Math:Object.create(Math)};
const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
vm.createContext(ctx);vm.runInContext(code+'\nthis.api={Glade,JACK_TAYLOR,jackShieldUp,jackPose,jackDronePose,onFloor,ruinsWorld,ruinsLocal,JACK_MANIFESTS};',ctx);
const {Glade,JACK_TAYLOR:C,jackShieldUp,onFloor,ruinsLocal}=ctx.api;
for(const [key,folder] of [['jackTaylor','jack-taylor'],['jackDrone','jack-drone']])ctx.api.JACK_MANIFESTS[key]=JSON.parse(fs.readFileSync(path.join(dist,'assets',folder,'manifest.json')));
function seed(s){ctx.Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function playerPolicy(g,state){
 const p=g.p,e=g.d,s=e.jack,f=g.frame;
 const input=g.input;input.x=0;input.run=false;input.guard=false;input.y=0;input.jumpHeld=false;
 if(p.hp<=0||g.ruins.respawn)return;
 const tap=k=>{g.actionInput(k,true);g.actionInput(k,false);};
 const move=(dir,run=true)=>{input.x=dir;input.run=run;input.guard=false};
 const dx=e.x-p.x,dist=Math.abs(dx),dir=Math.sign(dx)||p.face;
 if(!e.hp)return;
 if(f<s.introUntil)return;
 const guard=g.extraGuards.filter(x=>x.hp>0).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 const threats=s.attacks.filter(m=>m.stage!=='recover');
 const physical=threats.find(m=>['rush','combo','counter'].includes(m.id));
 const laser=threats.find(m=>['lasers','overdrive'].includes(m.id));
 const flame=threats.find(m=>m.id==='flame');
 const trap=threats.find(m=>m.id==='taser');
 const heal=threats.find(m=>m.id==='heal');
 const missile=s.missiles.find(q=>!q.returned&&Math.hypot(q.x-p.x,q.y-p.y-80)<180);
 const busy=p.move||p.down>f||p.stagger>f;
 const safeDir=dir=>p.x+dir*190<1180||p.x+dir*190>2180?-dir:dir;
 const dodge=dir=>{move(dir,false);tap('dodge');if(p.move?.id==='dodge')state.dodges++;};
 const jump=dir=>{move(dir,true);tap('jump');state.jumps++;};
 input.guard=true;
 if(busy)return;
 if(missile){
  if(onFloor(p)){dodge(safeDir(-dir));return;}
  move(safeDir(-dir));return;
 }
 if(laser&&laser.stage==='active'&&Math.abs(p.x-laser.tx)<=95&&(f-laser.at)%78<51){
  move(safeDir(Math.sign(p.x-laser.tx)||-dir));return;
 }
 if(physical){
  const c=C.attacks[physical.id],age=f-physical.at;
  if(physical.id==='rush'&&dist<420){
   if(physical.stage==='tell'&&age>=c.tell-10&&onFloor(p)){dodge(dir);return;}
   if(physical.stage==='tell')return;
   if(onFloor(p)){dodge(safeDir(dir));return;}move(safeDir(-dir));return;
  }
  if(dist<200){if(physical.stage==='tell'&&age>=Math.max(0,c.tell-8)&&onFloor(p)){dodge(dir);return;}move(-dir);return;}
 }
 if(trap&&trap.stage==='active'&&p.x>trap.left-18&&p.x<trap.right+18&&
  (Math.abs((p.floorY??0)-trap.y)<25||Math.abs(p.y-trap.y)<24)){
  // Clear a real end of the strip, not a generic range around its centre.
  // An elevated trap does not threaten Reina walking underneath the dock.
  const exits=[trap.left-35,trap.right+35].filter(x=>x>=1170&&x<=2190);
  const target=exits.sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0]??trap.x;
  const away=Math.sign(target-p.x)||dir;
  if(onFloor(p))jump(away);else move(away);
  return;
 }
 if(flame){
  // Commit to clearing the actual projected flame, rather than reversing
  // into it whenever the generic retreat rule runs out of arena.
  const forward=flame.flameDir,origin=flame.flame?.x??flame.flameX+forward*40;
  const along=(p.x-origin)*forward;
  if(along>=-35&&along<=340){
   const edges=[origin-forward*45,origin+forward*345].filter(x=>x>=1170&&x<=2190);
   const target=edges.sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0]??origin-forward*45;
   const away=Math.sign(target-p.x)||-forward;
   if(onFloor(p)){
    if(flame.stage==='active'||C.attacks.flame.tell-(f-flame.at)<16){
     if(Math.abs(target-p.x)<=140||p.burning)dodge(away);else jump(away);return;
    }
    move(away);return;
   }
   move(away);return;
  }
 }
 if(p.burning&&onFloor(p)){dodge(safeDir(-dir));return;}
 const guardShot=g.projectiles.find(q=>q.hostile&&q.life>0&&!q.hit&&q.owner===guard&&
  ['clockworkSaw','clockworkLaser'].includes(q.style)&&(p.x-q.x)*q.dir>=-30&&Math.abs(p.x-q.x)<170&&q.y>=p.y-6&&q.y<=p.y+145);
 if(guardShot&&onFloor(p)){
  if(guardShot.style==='clockworkSaw')jump(-guardShot.dir);else dodge(-guardShot.dir);
  return;
 }
 if(guard){
  const gd=Math.sign(guard.x-p.x)||p.face,gap=Math.abs(guard.x-p.x);
  if(p.face!==gd){move(gd,false);return;}
  if(guard.move?.id==='punch'&&f-guard.move.start>12&&gap<160&&onFloor(p)){dodge(gd);return;}
  if(gap>120){
   if(gap>240&&f-(state.lastArrow??-100)>32&&onFloor(p)&&!threats.length){input.guard=false;tap('arrowTrigger');state.lastArrow=f;return;}
   if(guard.y>p.y+50&&gap<230&&onFloor(p)){jump(gd);return;}
   move(gd,true);return;
  }
  input.guard=false;tap('attack');state.lastTap=f;return;
 }
 let opening=s.attacks.some(m=>m.stage==='recover')||heal||s.overheatUntil>f||s.staggerUntil>f||(!jackShieldUp(g,e)&&e.y<=0&&s.phaseUntil<=f&&threats.length===0)||(p.x-e.x)*e.face<0;
 if(heal){
  if(dist>100){move(dir);return;}
  if(p.face!==dir){move(dir,false);return;}
  if(onFloor(p)){input.guard=false;tap('attack');state.lastTap=f;}return;
 }
 if(opening&&dist<145&&Math.abs(p.y-e.y)<75&&onFloor(p)){
  if(p.face!==dir){move(dir,false);return;}
  input.guard=false;tap('attack');state.lastTap=f;return;
 }
 if(opening&&dist>145&&dist<250&&Math.abs(p.y-e.y)<70&&onFloor(p)&&s.attacks.some(m=>m.stage==='recover'&&f-m.at<10)){
  move(dir);return;
 }
 const canShoot=(!jackShieldUp(g,e)||s.heat>0)&&!physical&&(!laser||laser.stage==='active'&&(f-laser.at)%78>52)&&(!flame||!threats.length)&&!threats.some(m=>m.id==='missiles');
 if(canShoot&&onFloor(p)&&dist<650&&dist>130&&f-(state.lastArrow??-100)>32){
  if(p.face!==dir){move(dir,false);return;}input.guard=false;tap('arrowTrigger');state.lastArrow=f;return;
 }
 if(e.y>=80&&dist<150&&onFloor(p)){jump(dir);return;}
 if(dist<260)move(safeDir(-dir));else if(dist>480)move(dir);
}
function routeInput(g){
 const p=g.p,x=ruinsLocal(p.x);
 g.input.x=1;g.input.run=true;g.input.guard=false;
 const jump=()=>{g.actionInput('jump',true);g.actionInput('jump',false);};
 if(!onFloor(p)||p.leap)return;
 if(g.ruins.area===9&&((x>=310&&x<340)||(x>=687&&x<720)))jump();
 if(g.ruins.area===15&&x>750&&x<850)jump();
}
function sim(s,report=false,route=false){
 seed(s);const g=new Glade({start:'factory',factoryArea:route?9:15,gem:'normal',gemTime:'normal',ai:'live',heroHP:false,trollHP:false}),state={dodges:0,jumps:0};
 if(route){
  for(let i=0;i<1200&&g.ruins.area===9;i++){routeInput(g);g.tick();}
  if(g.ruins.area!==15)return {seed:s,result:'route failed',area:g.ruins.area,reina:g.p.hp};
 }
 const entryFrame=g.frame,entryHP=g.p.hp;
 let phases=[],prevPhase=1,damage=0,prevHP=g.d.hp,events={},lastAttacks=new Set();
 for(let i=0;i<60*360;i++){
  const e=g.d;
  playerPolicy(g,state);g.tick();
  if(g.d!==e){if(report)console.log('changed actor/room',g.frame,g.ruins.area);break;}
  if(g.p.hp<=0){return {seed:s,result:'lost',seconds:g.frame/60,jack:e.hp,reina:g.p.hp,...state,events,phases};}
  if(e.hp<prevHP)damage+=prevHP-e.hp;prevHP=e.hp;
  if(e.jack.phase!==prevPhase){phases.push([g.frame/60,e.jack.phase,e.hp,g.p.hp]);prevPhase=e.jack.phase;}
  for(const a of e.jack.attacks)if(!lastAttacks.has(a)){events[a.id]=(events[a.id]??0)+1;lastAttacks.add(a);}
  if(report&&i%1800===0)console.log('at',g.frame/60,'Jack',e.hp,'Reina',g.p.hp,'gap',Math.round(Math.abs(g.p.x-e.x)),e.jack.phase,e.jack.attacks.map(a=>a.id+':'+a.stage));
  if(e.jack.escaped){
   const seconds=(g.frame-entryFrame)/60,jack=e.hp,reina=g.p.hp;
   if(route){
    for(let i=0;i<600&&g.ruins.area===15;i++){routeInput(g);g.tick();}
    return {seed:s,result:g.ruins.area===10?'won':'exit failed',seconds,jack,reina,entryHP,entrySeconds:entryFrame/60,exitArea:g.ruins.area,totalSeconds:g.frame/60,damage,...state,events,phases};
   }
   return {seed:s,result:'won',seconds,jack,reina,damage,...state,events,phases};
  }
 }
 return {seed:s,result:g.d.hp<=0?'escaped or exited':'timeout',seconds:g.frame/60,jack:g.d.hp,reina:g.p.hp,...state,events,phases};
}
if(require.main===module){
 const args=process.argv.slice(2),route=args.includes('--route');
 const seeds=args.filter(a=>a!=='--route').map(Number);
 for(const s of seeds.length?seeds:[route?23:15])console.log(JSON.stringify(sim(s,false,route)));
}
module.exports={playerPolicy,routeInput,seed,sim};
