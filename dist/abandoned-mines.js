/* Abandoned Mines — the connected 12-room route, using the existing
   Glade simulation, elemental attacks, collisions and UnderwaterPool. */
'use strict';
const MINE_SECTIONS=[
 {id:'entrance',name:'Mine Entrance',light:.18,profile:[[0,557],[170,554],[400,551],[650,520],[900,478],[1120,451]],lamps:[[648,217,1],[761,272,1],[914,296,0]],props:[['cart',795],['ore',470]],enemies:[[960,'hollow-scorpion']],hint:'Moonveil lies behind you · Fire R2 lights lanterns; Magnetic R2 drives carts.'},
 {id:'rootway',name:'Rootway',light:.23,profile:[[0,408],[300,447],[395,466],[565,508],[710,423],[850,365],[970,304],[1120,246]],gap:[395,565],lamps:[[938,184,1]],props:[['ore',242],['cart',710]],enemies:[[810,'cave-spider']],hint:'Jump the broken trestle · roots sway over the ravine.'},
 {id:'fungal',name:'The Fungal Warren',light:.27,profile:[[0,544],[230,537],[510,538],[770,440],[1120,400]],lamps:[[510,190,0],[890,230,0]],props:[['ore',350],['cart',760]],enemies:[[930,'cave-spider']],spores:[360,730],hint:'Spore clouds swell and disperse · Storm R2 clears them; Fire burns fungus.'},
 {id:'silkfall',name:'Silkfall Galleries',light:.38,profile:[[0,520],[250,508],[510,504],[820,511],[1120,492]],lamps:[[237,218,0],[915,190,0]],props:[['cart',658],['ore',350]],enemies:[[720,'venom-hunter'],[920,'cave-spider',1]],webs:[315,660,890],hint:'Sticky silk slows Reina · Fire R2 burns a passage; spiders descend from above.'},
 {id:'bone',name:'The Bone Pits',light:.35,profile:[[0,533],[200,530],[460,505],[700,460],[1120,429]],lamps:[[945,144,1],[311,226,0]],props:[['track',495],['ore',300],['cart',740]],enemies:[[745,'venom-hunter'],[1000,'hollow-scorpion']],hint:'Magnetic R2 tears loose damaged rail, ore or carts · Earth R2 shakes down rocks.'},
 {id:'cathedral',name:'The Silk Cathedral',light:.32,profile:[[0,519],[350,500],[690,502],[1120,506]],lamps:[[148,273,1],[976,259,1]],props:[['ore',280],['cart',195]],enemies:[[775,'silk-queen']],webs:[370,970],boss:true,hint:'Silk Queen · avoid the telegraphed lunge and silk volleys; defeat her to continue.'},
 {id:'aqueduct',name:'Aqueduct & Waterwheel Galleries',light:.23,profile:[[0,532],[270,526],[560,513],[850,509],[1120,493]],lamps:[[207,151,1],[767,182,1]],props:[['cart',395],['ore',680]],enemies:[[904,'hollow-scorpion']],water:[440,740],hint:'Watch the turning wheel and timed sluice spray · Ice R2 freezes the flow; Storm powers the motor.'},
 {id:'drowned',name:'The Drowned Shaft',light:.86,dive:true,profile:[[0,477],[1120,477]],lamps:[],props:[],enemies:[],hint:'Swim through the submerged workings · surface at the far opening.'},
 {id:'crystal',name:'Crystal Veins',light:.21,profile:[[0,430],[250,444],[470,447],[1120,322]],gap:[455,810],lamps:[[193,232,0],[925,134,0]],props:[['ore',320],['track',405],['ore',900]],enemies:[],crystals:[220,650,925],hint:'Jump the crystal ravine using the stepping ledges · Storm R2 resonates; Magnetic R2 moves ore.'},
 {id:'gas',name:'Gas-Pocket & Canary Galleries',light:.93,profile:[[0,525],[250,511],[620,508],[1120,501]],lamps:[[230,229,0],[786,183,0],[1004,208,0]],props:[['ore',420],['cart',780]],enemies:[[650,'hollow-scorpion'],[970,'cave-spider']],gas:[380,745],hint:'Nearly black · follow the lanterns and canary cages. Storm R2 disperses gas; fire can ignite pockets.'},
 {id:'vault',name:'The Alchemical Blasting Vault',light:.32,profile:[[0,576],[420,564],[800,566],[1120,551]],lamps:[[590,190,1],[287,200,0],[947,155,0]],props:[['cart',805],['ore',380]],enemies:[[902,'hollow-scorpion']],barrels:[530,690,925],hint:'Unstable alchemical barrels flash before detonating · Fire R2 ignites; Ice R2 stabilizes.'},
 {id:'deepest',name:'Deepest Reaches',light:.22,profile:[[0,469],[230,462],[540,463],[820,465],[1120,457]],lamps:[[236,260,1],[585,186,0],[940,214,1]],props:[['cart',760],['ore',430],['track',905]],enemies:[[660,'hollow-scorpion'],[969,'cave-spider']],final:true,hint:'Lost civilization · moving lift and ancient machinery. Clear the last guardians and reach the far arch.'}
].map((a,i)=>({...a,screen:i+1,stone:[],exit:0}));
const MINE_CREATURES={
 'cave-spider':{name:'Silk Weaver',hp:45,height:118,radius:79,speed:2.1,reach:94,damage:9,tell:24,active:12,recover:23},
 'silk-queen':{name:'Silk Queen',hp:265,height:164,radius:107,speed:1.2,reach:162,damage:19,tell:39,active:16,recover:48}
};
const MINE_ART=Object.fromEntries(MINE_SECTIONS.map(a=>[a.id,{src:'assets/abandoned-mines/'+a.id+'.webp'}]));
for(const id of Object.keys(MINE_CREATURES))for(const move of id==='cave-spider'?['idle','walk','hurt','defeat']:['idle','walk','attack','hurt','defeat'])MINE_ART[id+'-'+move]={src:'assets/'+id+'/'+move+'.png'};
MINE_ART['cart-prop']={src:'assets/abandoned-mines/cart-prop.webp'};
const MINE_MANIFESTS={};
async function loadMineManifests(){
 await Promise.all(Object.keys(MINE_CREATURES).map(async id=>{
  const idleHeight=id==='silk-queen'?124:121;
  const fallback=id==='cave-spider'?{cell:[680,432],baseline:408,centerX:282,idleHeight:201,moves:Object.fromEntries(['idle','walk','rush','web','wall','ambush','ceiling-ambush','claw-left','claw-right','bite','hurt','defeat','web-bite'].map(n=>[n,{frames:n==='hurt'?6:12,cols:6,tell:[0,4],active:[5,7],recover:[8,11],...(n==='web-bite'?{paired:true,reinaX:433}:{})}]))}:{cell:[384,270],baseline:248,centerX:192,idleHeight,moves:Object.fromEntries(['idle','walk','attack','hurt','defeat'].map(n=>[n,{frames:n==='hurt'?6:12,cols:6}]))};
  MINE_MANIFESTS[id]=typeof location!=='undefined'&&location.protocol==='file:'?fallback:await fetch('assets/'+id+'/manifest.json').then(r=>{if(!r.ok)throw Error('Missing mine atlas '+id);return r.json();});
 }));
}
const mineRand=n=>{const a=Math.sin(n*127.1+67.3)*43758.5453;return a-Math.floor(a);};
function mineTop(a,x){
 const p=a.profile;for(let i=1;i<p.length;i++)if(x<=p[i][0])return FLOOR-(p[i-1][1]+(p[i][1]-p[i-1][1])*clamp((x-p[i-1][0])/(p[i][0]-p[i-1][0]),0,1));
 return FLOOR-p.at(-1)[1];
}
function mineGround(a,l=0,r=W){return {...ruinsStone(l,r,mineTop(a,l),'mineGround',-340),profile:true};}
class MineRun extends RuinsRun{
 get mines(){return true;}
 get areas(){return MINE_SECTIONS;}
 enter(g,i,x=72){
  super.enter(g,i,x);const a=this.areaInfo;
  this.spirits=[];this.guardians=[];this.snakes=[];this.lanterns=[];this.mineEnemies=[];this.weaverShots=[];this.hollowShots=[];delete g.p.hollowPoison;this.weaverBarriers=[];this.webBreaks=[];delete g.p.mineWeb;delete g.p.webImmuneUntil;this.webDown=false;this.started=g.frame;this.time=0;this.wheelAngle=0;this.lastR2=-Infinity;this.cast=null;
  this.lights=a.lamps.map(([x,y,lit])=>({x,y,lit:Boolean(lit)}));this.webs=(a.webs??[]).map(x=>({x,burnAt:Infinity}));
  this.clouds=[...(a.spores??[]),...(a.gas??[])].map(x=>({x,clearUntil:0,blast:Infinity,last:-Infinity}));
  this.barrels=(a.barrels??[]).map(x=>({x,fuse:Infinity,spent:false,frozenUntil:0}));this.rocks=[];this.bursts=[];this.silk=[];this.iceUntil=0;this.powerUntil=0;this.crystalUntil=0;this.stompAt=-Infinity;this.earthRocks=0;this.events=[];
  this.stone=a.gap?[mineGround(a,0,a.gap[0]),mineGround(a,a.gap[1],W)]:[mineGround(a)];
  if(a.id==='rootway')this.stone.push(ruinsStone(435,505,-22,'mineStep',-77));
  if(a.id==='crystal')this.stone.push(ruinsStone(450,590,26,'mineStep',-46),ruinsStone(580,710,64,'mineStep',17),ruinsStone(700,835,103,'mineStep',40));
  if(a.final){this.lift={left:460,right:636,top:mineTop(a,548)+5,bottom:0,kind:'mineLift'};this.stone.push(this.lift);}
  for(const [kind,local] of a.props)g.looseObjects.push({kind:'metal',mineProp:kind,metal:true,x:ruinsWorld(local),y:mineTop(a,local),vx:0,vy:0,spin:0,angle:0});
  if(!this.cleared.has(i))for(const [local,id,drop] of a.enemies){if(id==='hollow-scorpion'){this.mineEnemies.push(makeHollowScorpion(g,this,local));continue;}if(id==='venom-hunter'){this.mineEnemies.push(makeVenomHunter(g,this,local));continue;}if(id==='cave-spider'){this.mineEnemies.push(makeSilkWeaver(g,this,local,drop));continue;}const cfg=MINE_CREATURES[id],y=mineTop(a,local),e={...freshActor(ruinsWorld(local),cfg.hp,-1),kind:id,mine:{id,cfg,drop:drop?0:1,ceiling:Boolean(drop),born:g.frame,next:g.frame+90,attack:null,travel:0},floorY:y,y:drop?y+250:y,elementRules:true,weaknesses:['ice'],resistances:[],metal:false};this.mineEnemies.push(e);}
  g.p.y=g.p.floorY=mineTop(a,x);this.entry=this.safe={x:g.p.x,y:g.p.y};this.protected=g.frame+36;g.p.transform=null;
  if(a.dive)g.underwaterTest=new MineDive(g,this);
 }
 solids(){return this.stone;}
 ledgeTop(s,x){return s.profile?mineTop(this.areaInfo,x):s.top;}
 surfaceAt(x,y=Infinity){return this.stone.filter(s=>x>=s.left-.01&&x<=s.right+.01&&this.ledgeTop(s,x)<=y+.6).sort((a,b)=>this.ledgeTop(b,x)-this.ledgeTop(a,x))[0];}
 floor(g,p){if(p!==g.p)return;const x=ruinsLocal(p.x),s=this.surfaceAt(x,p.y);p.floorY=s?this.ledgeTop(s,x):-340;}
 travel(g,p,next){
  if(p!==g.p)return next;
  if(p.mineWeb)return p.x;
  let x=ruinsLocal(p.x),delta=next-p.x;
  if(onFloor(p)){for(const w of this.webs.filter(w=>Math.abs(x-w.x)<75&&this.time-w.burnAt<45)){if(weaverImmune(g)){if(w.burnAt===Infinity){w.burnAt=this.time;w.breakForm=g.currentGem();silkFX(g,ruinsWorld(w.x),p.y+70,g.currentGem());}}else delta*=.49;}}
  if(this.areaInfo.water&&x>this.areaInfo.water[0]&&x<this.areaInfo.water[1]&&this.iceUntil<g.frame)delta*=.78;
  const to=clamp(p.x+delta,p.move?.id==='dodge'?W+60:W+36,p.move?.id==='dodge'?2*W-60:2*W-29),nx=ruinsLocal(to),s=this.surfaceAt(x,p.y);
  if(s?.profile&&onFloor(p)&&nx>=s.left&&nx<=s.right&&p.vy<=0){p.y=p.floorY=this.ledgeTop(s,nx);return to;}
  return this.move(g,p,to);
 }
 move(g,p,next){
  if(p!==g.p||this.hang||this.respawn)return p===g.p?p.x:next;
  // Floor contours are ledges with continuous walkable slopes. Only the
  // raised accent ledges have vertical solid sides.
  const x=ruinsLocal(p.x),nx=ruinsLocal(next),dir=Math.sign(nx-x);
  for(const s of this.stone.filter(s=>!s.profile&&s.kind!=='mineLift')){
   const edge=dir>0?s.left:s.right;if(dir&&(edge-x)*dir>=0&&(nx-edge)*dir>=0&&p.y<s.top-1&&p.y+45>s.bottom)return ruinsWorld(edge)-dir*.5;
  }
  return next;
 }
 notice(g,msg){this.flash={until:g.frame+145,text:msg,color:'#f2da98'};this.events.push({frame:g.frame,msg});g.log(msg);}
 action(g,k,pressed){
  if(k!=='unique'||!pressed)return false;
  const p=g.p,f=g.frame,form=g.currentGem(),x=ruinsLocal(p.x);
  if(this.respawn||p.hp<=0||p.stagger>f||p.down>f||p.move||this.cast||f-this.lastR2<40)return true;
  if(form==='normal')return false;
  if(form==='earth'&&!onFloor(p))return true;
  this.lastR2=f;this.cast={form,start:f,x,dir:p.face};
  if(form==='fire'){
   let n=0;for(const l of this.lights)if(!l.lit&&Math.abs(l.x-x)<420){l.lit=true;l.ignited=f;n++;}
   for(const w of this.webs)if(Math.abs(w.x-x)<290)w.burnAt=this.time;
   if(this.areaInfo.id==='fungal')for(const q of this.clouds)if(Math.abs(q.x-x)<275)q.clearUntil=f+480;
   if(this.areaInfo.id==='gas')for(const q of this.clouds)if(Math.abs(q.x-x)<230&&q.clearUntil<f){guardHazard(g,ruinsWorld(q.x),mineTop(this.areaInfo,q.x));q.blast=f+42;this.notice(g,'GAS IGNITED · GET CLEAR');}
   for(const q of this.barrels)if(Math.abs(q.x-x)<300&&q.frozenUntil<f&&!q.spent)q.fuse=Math.min(q.fuse,f+55);
   if(!this.flash||this.flash.until<f)this.notice(g,n?'FIRE · LANTERNS IGNITED':'FIRE · SILK AND HAZARDS IGNITED');
  }else if(form==='magnetic'){
   const props=g.looseObjects.filter(q=>q.mineProp&&!q.carry&&!q.manipulated&&!q.mineFlight&&Math.abs(q.x-p.x)<475).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
   const q=props[0];if(q){q.mineFlight={start:f,fromX:q.x,fromY:q.y,dir:p.face,hit:new Set(),kind:q.mineProp};this.cast.target=q;this.notice(g,'MAGNETIC · '+(q.mineProp==='track'?'DAMAGED RAIL HURLED':q.mineProp==='cart'?'MINE CART PROPELLED':'ORE HURLED'));}
   else this.notice(g,'NO LOOSE METAL IN RANGE');
  }else if(form==='earth'){
   this.stompAt=f;g.earthImpact={frame:g.visualFrame,strength:14};
   this.earthRocks+=5;const spread=[-185,-83,9,119,240];
   for(let j=0;j<spread.length;j++){let rx=clamp(x+spread[j],60,W-60);this.rocks.push({x:rx,at:f+35+j*6,land:f+67+j*6,hit:false,size:26+j%3*8});}
   this.notice(g,'EARTH · CAVE-IN WARNING — MOVE AWAY!');
  }else if(form==='storm'){
   for(const q of this.clouds)if(Math.abs(q.x-x)<450){q.clearUntil=f+360;q.blast=Infinity;}
   if(this.areaInfo.id==='aqueduct')this.powerUntil=f+480;
   if(this.areaInfo.id==='crystal'){this.crystalUntil=f+360;for(const e of this.mineEnemies)if(e.hp>0&&this.areaInfo.crystals.some(cx=>Math.abs(ruinsLocal(e.x)-cx)<160&&Math.abs(cx-x)<440))g.applyDamage(e,18,180,p.face,'Crystal resonance',0,'storm');}
   this.notice(g,this.areaInfo.id==='aqueduct'?'STORM · SLUICE MOTOR POWERED':this.areaInfo.id==='crystal'?'STORM · CRYSTAL RESONANCE':'STORM · AIR CLEARED');
  }else if(form==='ice'){
   this.iceUntil=f+420;for(const q of this.barrels)if(!q.spent&&Math.abs(q.x-x)<440){q.frozenUntil=f+420;q.fuse=Infinity;}
   this.notice(g,this.areaInfo.id==='vault'?'ICE · VOLATILE BARRELS STABILIZED':'ICE · WATER AND HAZARDS FROZEN');
  }
  g.sound?.(form==='earth'?'earthCrash':'ruinsGate');return true;
 }
 damageArea(g,x,width,damage,name,element='normal'){
  for(const e of this.mineEnemies)if(e.hp>0&&Math.abs(ruinsLocal(e.x)-x)<width&&Math.abs(e.y-mineTop(this.areaInfo,x))<140)g.applyDamage(e,damage,260,Math.sign(e.x-ruinsWorld(x))||1,name,0,element);
  if(Math.abs(ruinsLocal(g.p.x)-x)<width&&g.p.y-mineTop(this.areaInfo,x)<125)g.applyDamage('hero',damage,160,Math.sign(ruinsLocal(g.p.x)-x)||1,name,0,element,0,{unblockable:true});
 }
 tickProps(g){
  const f=g.frame,a=this.areaInfo;
  for(const q of g.looseObjects){
   if(!q.mineProp||q.carry||q.manipulated)continue;
   const m=q.mineFlight;
   if(m){
    const age=f-m.start;
    if(age<18){q.y=m.fromY+(m.kind==='cart'?5:55)*Math.sin(age/18*Math.PI/2);continue;}
    const old=q.x;const speed=m.kind==='cart'?10:m.kind==='track'?15:13;q.x=clamp(q.x+m.dir*speed,W+44,2*W-44);q.y=mineTop(a,ruinsLocal(q.x))+(m.kind==='cart'?0:Math.max(0,70-(age-18)*1.6));q.angle=m.kind==='cart'?0:Math.sin(age*.24)*.22;
    for(const e of this.mineEnemies)if(e.hp>0&&!m.hit.has(e)&&Math.abs(e.x-q.x)<enemyRadius(e)+40&&e.y<q.y+90){m.hit.add(e);g.applyDamage(e,m.kind==='cart'?34:m.kind==='track'?42:26,430,m.dir,'Magnetic mine '+m.kind,70,'magnetic',0,{hollowHitX:old,mineProp:true});g.fx('magImpact',e.x,e.y+45,{form:'magnetic',dir:m.dir,life:28});}
    if(age>82||q.x===old){q.mineFlight=null;q.angle=0;q.y=mineTop(a,ruinsLocal(q.x));}
   }else if(!q.vx&&!q.vy)q.y=mineTop(a,ruinsLocal(q.x));
  }
 }
 tickEnemies(g){
  const p=g.p,f=g.frame;
  for(const e of this.mineEnemies){
   if(e.hollow){hollowStep(g,this,e);continue;}
   if(e.hunter){hunterStep(g,this,e);continue;}
   if(e.weaver){weaverStep(g,this,e);continue;}
   const m=e.mine,cfg=m.cfg,dx=p.x-e.x,abs=Math.abs(dx),floor=mineTop(this.areaInfo,ruinsLocal(e.x));
   e.floorY=floor;
   if(e.hp<=0){m.attack=null;continue;}
   if(e.frozenUntil>f||e.magneticCarry||e.tornadoCarry||e.manipulated){continue;}
   if(m.ceiling&&m.drop<1){if(abs<270||m.drop>0){m.drop=Math.min(1,m.drop+.025);e.y=floor+250*(1-m.drop*m.drop);if(m.drop===1)m.next=f+28;}continue;}
   e.y=floor;
   if(e.down>f||e.stagger>f||e.reel>f){m.attack=null;e.x=clamp(e.x+e.recoil/60,W+50,2*W-50);e.recoil*=.82;continue;}
   if(g.options.ai==='idle'||this.protected>f)continue;
   if(m.attack){
    const q=m.attack,age=f-q.start;
    if(age===cfg.tell&&q.ranged){this.silk.push({x:e.x,y:e.y+cfg.height*.55,dir:q.dir,at:f,hit:false});}
    if(age>=cfg.tell&&age<cfg.tell+cfg.active&&!q.ranged){
     if(age===cfg.tell)e.x=clamp(e.x+q.dir*18,W+55,2*W-55);
     if(!q.hit&&Math.abs(e.x-p.x)<cfg.reach&&p.y<e.y+cfg.height*.84&&p.y+100>e.y){q.hit=true;g.applyDamage('hero',cfg.damage,215,q.dir,m.id==='silk-queen'?'Queen lunge':'Spider bite',0,'normal',0,e);}
    }
    if(age>=cfg.tell+cfg.active+cfg.recover){m.attack=null;m.next=f+35;}
    continue;
   }
   e.face=Math.sign(dx)||e.face;
   if(f>=m.next&&(abs<cfg.reach+22||m.id==='silk-queen'&&abs<430)){m.attack={start:f,dir:e.face,ranged:m.id==='silk-queen'&&abs>cfg.reach+22,hit:false};continue;}
   if(abs>cfg.reach*.73&&abs<630){const step=e.face*cfg.speed*(e.slow>f?.5:1);const nx=clamp(e.x+step,W+48,2*W-48);
    if(this.surfaceAt(ruinsLocal(nx))){e.x=nx;m.travel+=Math.abs(step);e.speed=step*60;}
   }
  }
  for(const q of this.silk){q.x+=q.dir*7;if(!q.hit&&Math.abs(q.x-p.x)<43&&q.y>p.y&&q.y<p.y+150){q.hit=true;if(weaverImmune(g)){silkFX(g,p.x,p.y+70,g.currentGem());this.notice(g,g.currentGem()==='fire'?'FIRE · SILK BURNED':'ICE · SILK SHATTERED');}else g.applyDamage('hero',10,130,q.dir,'Queen silk volley',0,'normal');}}
  this.silk=this.silk.filter(q=>!q.hit&&f-q.at<125&&q.x>W&&q.x<2*W);
 }
 tick(g,update){
  const p=g.p,f=g.frame,a=this.areaInfo;this.time=f-this.started;if(a.id==='aqueduct'&&this.iceUntil<f)this.wheelAngle+=this.powerUntil>f?.043:.014;
  if(this.respawn){this.recover(g);return;}if(!p.hp){this.respawn={start:f,kind:'defeat',death:true,to:this.entry};return;}
  if(this.cast&&f-this.cast.start>=32)this.cast=null;
  if(this.lift){const before=this.lift.top;this.lift.top=mineTop(a,548)+64+58*Math.sin(this.time*.022);if(ruinsLocal(p.x)>this.lift.left&&ruinsLocal(p.x)<this.lift.right&&onFloor(p)&&Math.abs(p.y-before)<2)p.y=p.floorY=this.lift.top;}
  const up=g.input.y<-.5,down=g.input.y>.5;
  if(p.mineWeb&&!spiderPaired(g)){if(up&&!this.up)g.activate('fire');else if(down&&!this.webDown)g.activate('ice');}
  else if(up&&!this.up&&!spiderPaired(g)&&onFloor(p)&&ruinsLocal(p.x)<175){const forms=['normal','fire','ice','storm','magnetic','earth'];g.activate(forms[(forms.indexOf(g.currentGem())+1)%forms.length]);this.notice(g,'POWER STONE · '+g.currentGem().toUpperCase());}this.up=up;this.webDown=down;silkTickRestraint(g,this);
  if(!this.climb(g))update();if(p.move?.id==='dodge'&&!this.hang)p.x=clamp(p.x,W+60,2*W-60);if(!this.hang)this.catchLedge(g);
  const x=ruinsLocal(p.x);if(p.y<-220){this.startFall(g,'pit');return;}
  if(onFloor(p)&&this.surfaceAt(x,p.y)?.kind==='mineGround')this.safe={x:p.x,y:p.y};
  this.tickProps(g);this.tickEnemies(g);silkTickProjectiles(g,this);silkTickRestraint(g,this);spiderTickPoison(g);hollowTickPoison(g);hollowTickShots(g,this);
  for(const q of this.clouds){
   if(f===q.blast){q.clearUntil=f+500;this.bursts.push({x:q.x,at:f,kind:'gas'});this.damageArea(g,q.x,125,18,'Gas flash','fire');}
   if(q.clearUntil<f&&q.blast>f&&Math.abs(x-q.x)<77&&p.y-mineTop(a,x)<85&&f-q.last>100&&f>this.protected&&Math.sin(this.time*.024+q.x)>.2){q.last=f;g.applyDamage('hero',4,0,1,'Irritant cloud',0,'normal',0,{unblockable:true});}
  }
  for(const q of this.rocks)if(f===q.at)guardHazard(g,ruinsWorld(q.x),mineTop(a,q.x)+180);
  for(const q of this.barrels)if(!q.spent&&q.fuse===f+55)guardHazard(g,ruinsWorld(q.x),mineTop(a,q.x));
  for(const q of this.barrels)if(!q.spent&&f>=q.fuse){q.spent=true;this.bursts.push({x:q.x,at:f,kind:'vault'});this.damageArea(g,q.x,105,24,'Alchemical detonation','fire');for(const other of this.barrels)if(!other.spent&&other.frozenUntil<f&&Math.abs(other.x-q.x)<205)other.fuse=Math.min(other.fuse,f+24);}
  for(const q of this.rocks)if(!q.hit&&f>=q.land){q.hit=true;this.bursts.push({x:q.x,at:f,kind:'rock'});this.damageArea(g,q.x,q.size+24,22,'Falling ceiling rock');}
  this.rocks=this.rocks.filter(q=>f-q.land<40);this.bursts=this.bursts.filter(q=>f-q.at<42);
  if(a.water&&this.iceUntil<f&&this.powerUntil<f&&this.time%180>125&&this.time%180<151&&x>520&&x<665&&onFloor(p)&&f%24===0)g.applyDamage('hero',5,105,1,'Sluice spray',0,'normal',0,{unblockable:true});
  const alive=this.mineEnemies.some(e=>e.hp>0);
  if(x>=1054&&!this.hang&&!spiderPaired(g)&&!p.mineWeb&&p.down<=f&&p.y>=mineTop(a,x)-32){
   if((a.boss||a.final)&&alive&&g.options.ai!=='idle'){if(!this.flash||this.flash.until<f)this.notice(g,'DEFEAT THE REMAINING GUARDIANS');}
   else if(a.final){if(!this.done){this.done=true;this.cleared.add(this.area);this.notice(g,'ABANDONED MINES CLEARED');}}
   else{this.cleared.add(this.area);this.enter(g,this.area+1);}
  }
 }
}
// The underwater shaft shares the actual swim controls and current U1–U11 art.
class MineDive extends MoonveilDive{
 constructor(g,owner){super(g,owner);this.isMoonveil=false;this.isMine=true;this.x=120;this.y=310;}
 onDefeat(){const g=this.g;g.p.hp=g.p.max;g.underwaterTest=null;this.owner.enter(g,7);}
 tick(){
  if(this.exitAt){this.frame++;if(this.frame-this.exitAt>=UNDERWATER.transitionFrames){const g=this.g;g.underwaterTest=null;this.owner.cleared.add(7);this.owner.enter(g,8);}return;}
  UnderwaterPool.prototype.tick.call(this);if(this.g.underwaterTest!==this)return;
  this.cameraX=clamp(this.x-460,0,MOON_DIVE_SPAN-W);if(this.x<MOON_DIVE_SPAN-225)this.y=Math.max(this.y,85);
 }
 paintLakeBackground(c){const im=art.mines?.drowned?.image,cam=this.cameraX;c.save();c.translate(-cam,0);
  if(im){if(!this.cavern){const plate=this.cavern=document.createElement('canvas');plate.width=MOON_DIVE_SPAN;plate.height=H;const pc=plate.getContext('2d');pc.drawImage(im,0,0,W,H);const next=document.createElement('canvas');next.width=W;next.height=H;const nc=next.getContext('2d');nc.translate(W,0);nc.scale(-1,1);nc.drawImage(im,0,0,W,H);nc.setTransform(1,0,0,1,0,0);nc.globalCompositeOperation='destination-in';const feather=nc.createLinearGradient(0,0,2*W-MOON_DIVE_SPAN,0);feather.addColorStop(0,'#fff0');feather.addColorStop(1,'#ffff');nc.fillStyle=feather;nc.fillRect(0,0,W,H);pc.drawImage(next,MOON_DIVE_SPAN-W,0);}c.drawImage(this.cavern,0,0);}
  for(let i=0;i<60;i++){let x=mineRand(i+79)*MOON_DIVE_SPAN,y=60+(mineRand(i+17)*520-this.frame*.6+52000)%520;ellipse(c,x,y,1+mineRand(i)*2,1.2,'#83bdc376');}
  c.restore();}
 paintLakeHUD(c){minePaintHUD(c,this.g,this);}
}
function mineGlow(c,x,y,r,color,alpha=.5){const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+color+','+alpha+')');gr.addColorStop(.35,'rgba('+color+','+alpha*.45+')');gr.addColorStop(1,'rgba('+color+',0)');c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r);}
function mineLantern(c,q,t){
 c.save();c.translate(q.x,q.y);c.rotate(Math.sin(t*.037+q.x)*.055);
 stroke(c,0,-45,0,-16,'#342b22',3);stroke(c,0,-45,0,-16,'#9b7954',.8);
 if(q.lit)mineGlow(c,0,9,84,'255,172,78',.35+.08*Math.sin(t*.22+q.x));
 const glass=c.createLinearGradient(-12,0,12,0);glass.addColorStop(0,q.lit?'#60320b':'#1c282b');glass.addColorStop(.48,q.lit?'#fff5b4':'#354044');glass.addColorStop(1,q.lit?'#bd6923':'#191b20');
 round(c,-13,-10,26,38,5,glass);round(c,-16,-15,32,8,2,'#674c31');round(c,-15,27,30,6,2,'#3b2b21');
 for(const v of [-10,-4,4,10])stroke(c,v,-7,v,27,'#392b22',1.8);
 if(q.lit){c.fillStyle='#fffbcc';c.beginPath();c.ellipse(Math.sin(t*.18)*2,12,3,7+Math.sin(t*.23)*2,0,0,7);c.fill();}
 c.restore();
}
function mineWeb(c,x,y,r,t,color='#bccbd17b'){
 c.save();c.translate(x,y);const sway=Math.sin(t*.023+x)*8;const spokes=9;
 for(let j=0;j<spokes;j++){const a=j*Math.PI*2/spokes;stroke(c,0,0,Math.cos(a)*r+sway,Math.sin(a)*r*.9,color,.9);}
 c.strokeStyle=color;c.lineWidth=.85;
 for(let ring=1;ring<=5;ring++){c.beginPath();for(let j=0;j<=spokes;j++){const a=j*Math.PI*2/spokes,rad=r*ring/5;const xx=Math.cos(a)*rad+sway*ring/5,yy=Math.sin(a)*rad*.9;if(!j)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.stroke();}
 c.restore();
}
function mineDrawStep(c,s,a){
 const y=FLOOR-s.top,wide=s.right-s.left;
 c.save();c.translate(s.left,y);
 const shade=c.createLinearGradient(0,0,0,45);shade.addColorStop(0,'#85765c');shade.addColorStop(.2,'#3f4040');shade.addColorStop(1,'#202b34cc');
 poly(c,[[0,0],[wide,0],[wide-3,15],[wide*.72,33],[wide*.44,26],[wide*.17,43],[0,20]],'#332e2c',1,shade);
 stroke(c,2,1,wide-2,1,'#bcac8e',2);
 for(let k=0;k<wide;k+=24){stroke(c,k,2,k+9,13,'#514c3c',2);stroke(c,k+6,3,k+8,15,'#272728',1.5);}
 c.restore();
}
function mineRail(c,a){
 // Rails follow the exact walkable bank contour and the gaps break the track.
 for(let x=0;x<W;x+=18){if(a.gap&&x>a.gap[0]-10&&x<a.gap[1])continue;const y=FLOOR-mineTop(a,x),ny=FLOOR-mineTop(a,x+18);
  if(x%36===0){stroke(c,x-4,y+2,x+18,y+13,'#46382b',6);stroke(c,x-4,y,x+18,y+11,'#84654a',1.5);}
  stroke(c,x,y+4,x+18,ny+4,'#28282d',4);stroke(c,x,y+3,x+18,ny+3,'#9d9685',1.2);
  stroke(c,x,y+13,x+18,ny+13,'#343036',4);stroke(c,x,y+12,x+18,ny+12,'#ba9b73',1.1);
 }
}
function minePaintProp(c,q,offset){
 const x=q.x-offset,y=FLOOR-q.y,kind=q.mineProp;
 c.save();c.translate(x,y);c.rotate(q.angle??0);
 if(q.mineFlight&&q.mineFlight.kind!=='cart')mineGlow(c,0,-17,60,'177,88,255',.53);
 if(kind==='cart'){
  ellipse(c,0,2,52,5,'#10151ad0');
  const cart=art.mines?.['cart-prop']?.image;
  if(cart){const width=116,height=width*cart.height/cart.width;c.drawImage(cart,-width/2,-height,width,height);
   if(q.mineFlight&&q.mineFlight.kind==='cart')for(const [wx,wy] of [[-1,-12],[38,-23]]){for(let j=0;j<4;j++){const a=j*Math.PI/2+q.x*.065;stroke(c,wx,wy,wx+6*Math.cos(a),wy+6*Math.sin(a),'#8f725b',1.2);}}
   c.restore();return;}

  for(const z of [-32,32]){
   ellipse(c,z,-9,12,12,'#282726');ellipse(c,z,-9,9,9,'#7e7565');ellipse(c,z,-9,6,6,'#3d3b39');
   for(let j=0;j<5;j++){const a=j*Math.PI*2/5+(q.mineFlight?(q.x*.075):0);stroke(c,z,-9,z+8*Math.cos(a),-9+8*Math.sin(a),'#a9997c',1.1);}
  }
  const gr=c.createLinearGradient(0,-59,0,-12);gr.addColorStop(0,'#9b6b46');gr.addColorStop(.35,'#594538');gr.addColorStop(1,'#2d2927');
  poly(c,[[-57,-57],[56,-57],[43,-17],[-43,-17]],'#211a18',2,gr);
  for(let j=0;j<5;j++){const lx=-43+j*20;stroke(c,lx,-55,lx*.83,-19,'#9c7150',2);stroke(c,lx+3,-54,lx*.83+3,-19,'#2b251e',1);}
  stroke(c,-58,-58,58,-58,'#b99b77',5);stroke(c,-43,-17,43,-17,'#938573',4);
  for(let j=0;j<7;j++){const lx=-48+j*16;poly(c,[[lx,-59],[lx+6,-69-(j%3)*5],[lx+15,-65],[lx+18,-58]],'#5a5660',1,j%2?'#806f62':'#6e6970');}
 }else if(kind==='track'){
  for(const dy of [-13,-3]){stroke(c,-61,dy-5,61,dy,'#261e20',7);stroke(c,-61,dy-5,61,dy,'#a8a2a3',2.2);}
  for(let j=-54;j<60;j+=22){stroke(c,j,-23,j+2,0,'#5d4031',8);stroke(c,j,-23,j+2,0,'#b08c64',1.2);}
 }else{
  if(art.kuroganeMetal){for(let j=0;j<3;j++){c.save();c.translate((j-1)*17,-15-j%2*4);c.rotate((j-1)*.25);paintKuroganeSprite(c,2+j,36);c.restore();}c.restore();return;}
  for(let j=0;j<4;j++){let v=j*13-23;poly(c,[[v-10,-9],[v-13,-20],[v-2,-30-j%2*4],[v+10,-23],[v+13,-8],[v,-3]],'#292525',1.6,j%2?'#7d7480':'#986f46');poly(c,[[v-11,-20],[v-2,-28],[v+7,-22],[v,-15]],'#ad9c84',1,'#c9ae8545');}
 }
 c.restore();
}
function minePaintEnemy(c,g,offset,e){
 if(e.hollow){paintHollowScorpion(c,g,offset,e);return;}
 if(e.hunter){paintVenomHunter(c,g,offset,e);return;}
 if(e.weaver){paintSilkWeaver(c,g,offset,e);return;}
 const m=e.mine,cfg=m.cfg,man=MINE_MANIFESTS[m.id];if(!man)return;
 const f=g.frame,age=m.attack?f-m.attack.start:0,q=m.attack;
 let move=e.hp<=0?'defeat':e.hurtAt>=f-18?'hurt':q?'attack':Math.abs(e.speed)>1?'walk':'idle';
 let i=move==='defeat'?clamp(Math.floor((f-(e.defeatAt??f))/4),0,11):move==='hurt'?clamp(Math.floor((f-e.hurtAt)/3),0,5):move==='walk'?Math.floor(m.travel/5)%12:move==='idle'?Math.floor((f-m.born)/6)%12:age<cfg.tell?Math.min(4,Math.floor(age/cfg.tell*5)):age<cfg.tell+cfg.active?5+Math.min(2,Math.floor((age-cfg.tell)/cfg.active*3)):8+Math.min(3,Math.floor((age-cfg.tell-cfg.active)/cfg.recover*4));
 const im=art.mines?.[m.id+'-'+move]?.image;if(!im)return;
 const x=e.x-offset,y=FLOOR-e.y,scale=cfg.height/man.idleHeight;
 if(m.ceiling&&m.drop<1)stroke(c,x,0,x,y-70,'#d7e3ed97',1.5);
 if(q&&age<cfg.tell){mineGlow(c,x,y-cfg.height*.45,cfg.radius*1.35,'255,101,47',.19+.23*age/cfg.tell);ellipse(c,x,FLOOR-e.floorY+2,cfg.reach*.8,4,'#ed984844');}
 if(e.hp>0)ellipse(c,x,FLOOR-e.floorY+2,cfg.radius,5,'#090a0bb5');
 c.save();c.translate(x,y);c.scale(e.face,1);if(e.flash>f)c.filter='brightness(1.45)';
 if(e.hp<=0)c.globalAlpha=clamp(1-(f-(e.defeatAt??f)-44)/35,0,1);
 const [w,h]=man.cell;
 c.drawImage(im,(i%6)*w,Math.floor(i/6)*h,w,h,-man.centerX*scale,-man.baseline*scale,w*scale,h*scale);c.restore();
 if(e.hp>0&&(m.id==='silk-queen'||e.hp<e.max)){round(c,x-cfg.radius*.7,y-cfg.height-16,cfg.radius*1.4,6,2,'#281b21');round(c,x-cfg.radius*.7,y-cfg.height-16,cfg.radius*1.4*e.hp/e.max,6,2,'#da9a75');}
}
function minePaintBackdrop(c,g){
 const r=g.ruins,a=r.areaInfo,t=g.visualFrame,im=art.mines?.[a.id]?.image;
 if(im)c.drawImage(im,0,0,W,H);else{c.fillStyle='#222526';c.fillRect(0,0,W,H);}
 // independent physical scenery layers; static art is distant architecture only.
 if(a.id==='entrance'){for(let i=0;i<36;i++){const y=395+mineRand(i)*130,x=50+(mineRand(i+92)*300+t*.37)%300;stroke(c,x,y,x+10+mineRand(i+5)*33,y,'#b3f2ff35',1);}
  for(let i=0;i<10;i++){let x=96+i*24,y=88+mineRand(i)*65;stroke(c,x,y,x+Math.sin(t*.018+i)*7,y+65,'#82c29575',1.5);}
 }
 if(a.id==='rootway'){for(let i=0;i<8;i++){const x=390+i*41,h=90+i%3*20;c.save();c.translate(x,30);c.rotate(Math.sin(t*.016+i)*.075);stroke(c,0,0,-7,h,'#71916768',3);for(let j=0;j<5;j++)ellipse(c,Math.sin(j)*7,18+j*13,5,2.4,'#9ac4686a');c.restore();}}
 if(a.id==='fungal'){for(const [x,y] of [[95,185],[306,138],[960,353],[820,241]])mineGlow(c,x,y,115,'27,219,179',.19+.07*Math.sin(t*.025+x));}
 for(const s of r.stone)if(s.kind==='mineStep'||s.kind==='mineLift')mineDrawStep(c,s,a);
 mineRail(c,a);
 if(a.id==='silkfall'||a.boss)for(const w of r.webs){
  const u=clamp((r.time-w.burnAt)/45,0,1);if(u>=1)continue;c.save();c.globalAlpha=1-u;mineWeb(c,w.x,280,112,t);c.restore();if(u>0)mineGlow(c,w.x,280+u*100,80,w.breakForm==='ice'?'138,230,255':'255,128,40',.5*(1-u));}
 for(const q of r.lights)mineLantern(c,q,t);
 if(a.id==='aqueduct'){
  // Overpaint the concept wheel with an independently rotating foreground wheel.
  const cx=601,cy=255,rad=147,angle=r.wheelAngle??0;
  c.save();c.translate(cx,cy);c.rotate(angle);
  for(let j=0;j<12;j++){const ang=j*Math.PI/6;stroke(c,0,0,Math.cos(ang)*rad,Math.sin(ang)*rad,'#272d29',15);stroke(c,0,0,Math.cos(ang)*rad,Math.sin(ang)*rad,'#9b8862',3);}
  c.strokeStyle='#3d3f32';c.lineWidth=19;c.beginPath();c.arc(0,0,rad,0,7);c.stroke();c.strokeStyle='#a2a082';c.lineWidth=3;c.stroke();ellipse(c,0,0,27,27,'#5b635b','#a9b29d',4);c.restore();
  for(let j=0;j<28;j++){const x=350+mineRand(j+51)*160,y=90+(mineRand(j)*420+(r.iceUntil>g.frame?0:t*4.4))%420;stroke(c,x,y,x-5,y+22,r.iceUntil>g.frame?'#d7fcffb8':'#b4eaf69a',2+mineRand(j+7)*2);}
  if(r.iceUntil>g.frame){mineGlow(c,420,310,175,'149,239,255',.36);for(let j=0;j<10;j++)stroke(c,352+j*14,75,325+j*16,500,'#c8f7ff6a',3);}
  if(r.time%180>125&&r.powerUntil<g.frame&&r.iceUntil<g.frame){for(let j=0;j<11;j++)stroke(c,540+j*11,450,525+j*13,320+Math.sin(t*.2+j)*40,'#b8e4f0a0',2);}
 }
 if(a.id==='crystal')for(const [j,x] of a.crystals.entries()){
  const y=FLOOR-mineTop(a,x)-45;mineGlow(c,x,y,98,'144,100,255',.24+.12*Math.sin(t*.03+j));
  if(r.crystalUntil>g.frame){for(let n=0;n<3;n++){const rad=23+((t*3+n*48)%155);c.strokeStyle='rgba(194,183,255,'+(1-rad/180)*.65+')';c.lineWidth=2;c.beginPath();c.ellipse(x,y,rad,rad*.66,0,0,7);c.stroke();}}
 }
 if(a.id==='gas'){for(const x of [846,934,1017]){c.save();c.translate(x,192);c.rotate(Math.sin(t*.026+x)*.06);stroke(c,0,-92,0,-25,'#83745d',2);round(c,-15,-24,30,48,13,'#35352b70');for(let j=-12;j<=12;j+=6)stroke(c,j,-17,j,22,'#ac9275',1);ellipse(c,Math.sin(t*.09)*6,6,5,2.5,'#d9b056');c.restore();}}
 for(const q of r.clouds){
  const clear=q.clearUntil>g.frame,u=clear?.08:.5+.25*Math.sin(t*.024+q.x),y=FLOOR-mineTop(a,q.x)-30;
  for(let j=0;j<18;j++){const x=q.x+(mineRand(j+q.x)*2-1)*105+Math.sin(t*.019+j)*18,yy=y-25+Math.cos(t*.013+j)*20;mineGlow(c,x,yy,34,a.id==='gas'?'126,155,62':'206,192,79',u*.23);}
  if(q.blast!==Infinity&&g.frame<q.blast)mineGlow(c,q.x,y,80,'255,125,17',.6);
 }
 for(const q of r.barrels)if(!q.spent){const y=FLOOR-mineTop(a,q.x);round(c,q.x-19,y-46,38,46,8,q.frozenUntil>g.frame?'#83cbd5':'#693c31');for(const off of [-40,-19,-4])stroke(c,q.x-20,y+off,q.x+20,y+off,'#aa8c68',4);if(q.fuse!==Infinity)mineGlow(c,q.x,y-29,55,'255,74,25',.5+.25*Math.sin(t*.6));}
 if(r.lift){const l=r.lift,y=FLOOR-l.top;for(const x of [l.left+5,l.right-5]){stroke(c,x,0,x,y,'#493f2d',4);for(let j=0;j<y;j+=13)ellipse(c,x,j,3,6,'#ba996e60');}}
 if(a.final)for(let i=0;i<17;i++){const x=124+i*54,y=178+mineRand(i+97)*110;mineGlow(c,x,y,19,'255,203,97',.35+.1*Math.sin(t*.07+i));}
 // Dust, falling droplets and suspended mineral/spore particles.
 for(let i=0;i<47;i++){const x=(mineRand(i+130)*W+t*(.16+mineRand(i)*.27))%W,y=(mineRand(i+294)*H+t*(a.id==='aqueduct'?1:.21))%H;
  ellipse(c,x,y,.6+mineRand(i)*1.3,1+mineRand(i+8)*.8,a.id==='fungal'?'#9cf4c478':a.id==='crystal'?'#c9c4ff7b':'#e0cba272');}
}
function minePaintFront(c,g){
 const r=g.ruins,a=r.areaInfo,t=g.visualFrame,p=g.p;
 for(const q of r.rocks){const start=q.at,age=g.frame-start;if(age<0){const y=FLOOR-mineTop(a,q.x);ellipse(c,q.x,y+3,q.size+28,7,'#c687446b');for(let j=0;j<6;j++)ellipse(c,q.x+(mineRand(j+q.x)-.5)*55,80+((t*2+j*13)%100),2,3,'#bba68f99');}else if(!q.hit){const y=65+(FLOOR-mineTop(a,q.x)-65)*clamp(age/(q.land-start),0,1)**2;c.save();c.translate(q.x,y);c.rotate(age*.045);poly(c,[[-q.size,-8],[-q.size*.5,-q.size*.65],[q.size*.38,-q.size*.5],[q.size,8],[q.size*.4,q.size*.55],[-q.size*.6,q.size*.45]],'#342b28',2,'#7c7568');stroke(c,-q.size*.5,-q.size*.6,q.size*.35,-q.size*.5,'#c7b9a2',2);c.restore();}}
 for(const b of r.bursts){const age=g.frame-b.at,y=FLOOR-mineTop(a,b.x),u=age/42;
  mineGlow(c,b.x,y-30,55+age*3,b.kind==='rock'?'198,171,134':'255,110,40',.7*(1-u));
  for(let j=0;j<20;j++){const dx=(mineRand(j+b.x)-.5)*age*5,dy=-age*(1+mineRand(j+98)*3)+age*age*.07;ellipse(c,b.x+dx,y+dy,2+mineRand(j)*5,2+mineRand(j)*3,b.kind==='rock'?'#ad9a81b8':'#ffd987ba');}
 }
 for(const q of r.silk){const x=q.x-W,y=FLOOR-q.y;for(let j=0;j<4;j++)stroke(c,x-j*q.dir*8,y+Math.sin(j)*7,x-j*q.dir*8-12,y+Math.cos(j)*9,'#eee4ffb9',2);}
 if(r.cast){const q=r.cast,x=ruinsLocal(p.x),y=FLOOR-p.y-100,age=g.frame-q.start,alpha=Math.sin(Math.PI*clamp((age+1)/32,0,1));
  if(q.form==='fire'){for(const l of r.lights.filter(l=>l.ignited===q.start)){stroke(c,x+25*q.dir,y,l.x,l.y+8,'#ffb34e88',4*alpha+1);mineGlow(c,l.x,l.y+8,55,'255,168,45',alpha*.7);}mineGlow(c,x+32*q.dir,y,83,'255,126,37',alpha*.64);}
  if(q.form==='magnetic'&&q.target){const tx=q.target.x-W,ty=FLOOR-q.target.y-32;for(let k=0;k<3;k++){c.strokeStyle='rgba(200,143,255,'+alpha*.55+')';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((tx+x)/2,ty-80+k*29,tx,ty);c.stroke();}mineGlow(c,tx,ty,64,'180,70,255',alpha*.6);}
  if(q.form==='earth'){const yy=FLOOR-p.y;ellipse(c,x,yy+1,19+age*6,7+age*.16,'#dcbf7b50','#efcf93ab',2);}
  if(q.form==='storm'||q.form==='ice'){const hue=q.form==='storm'?'139,238,156':'138,229,255';for(let j=0;j<5;j++){let radius=age*6+j*14;mineGlow(c,x+Math.cos(j*2.4+age*.2)*radius,y+Math.sin(j*2.4+age*.2)*radius*.35,36,hue,alpha*.26);}}
 }
 silkPaintWebs(c,g);hollowPaintFX(c,g);
 // The darkness affects Reina and enemies together. Dynamic light pools cut
 // holes in a composited mask; each lit lamp is a real simulation state.
 const mask=r.mask??=document.createElement('canvas');if(mask.width!==W){mask.width=W;mask.height=H;}
 const m=mask.getContext('2d');m.clearRect(0,0,W,H);
 m.fillStyle='rgba(3,6,14,'+a.light+')';m.fillRect(0,0,W,H);m.save();m.globalCompositeOperation='destination-out';
 function hole(x,y,size,strength){const g=m.createRadialGradient(x,y,8,x,y,size);g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(.35,'rgba(0,0,0,'+strength*.8+')');g.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=g;m.fillRect(x-size,y-size,size*2,size*2);}
 for(const q of r.lights)if(q.lit)hole(q.x,q.y+50,225+8*Math.sin(t*.15+q.x),.96);
 const form=g.currentGem(),heroX=ruinsLocal(p.x),heroY=FLOOR-p.y-70;
 if(a.light>.7)hole(heroX,heroY,105,.8);if(form!=='normal')hole(heroX,heroY,form==='fire'?185:125,.85);
 if(a.id==='fungal')for(const x of [86,345,870,1034])hole(x,250,155,.53);
 if(a.id==='crystal')for(const x of a.crystals)hole(x,315,200,.55);
 m.restore();c.drawImage(mask,0,0);
 if(a.light>.7)for(const e of r.mineEnemies)if(e.hp>0&&Math.abs(e.x-p.x)<350){const x=e.x-W,y=FLOOR-e.y-e.mine.cfg.height*.53;mineGlow(c,x,y,15,'255,165,65',.38);ellipse(c,x-3,y,2,1.8,'#eec78f');ellipse(c,x+4,y,2,1.8,'#eec78f');}
}
function minePaintHUD(c,g,dive=null){
 const r=g.ruins,a=r.areaInfo,p=g.p,form=g.currentGem();
 round(c,18,16,243,79,7,'#12171deb');text(c,'REINA',32,37,13,'#f3ead9','left',true);bar(c,32,49,212,p.hp/p.max,'#a7c7a0');bleedBarEdge(c,p,32,49,212);text(c,Math.ceil(p.hp)+' / '+p.max+' HP',32,76,12,'#e5e0d8');text(c,GEM[form].name??form,246,76,12,GEM[form].color,'right');
 round(c,688,16,414,67,7,'#13151ee8');text(c,'ABANDONED MINES · '+(r.area+1)+' / 12',895,37,12,'#adbac5','center',true);text(c,a.name,895,63,a.name.length>26?17:23,'#f3ebdc','center',true);
 if(p.mineWeb){round(c,300,17,346,45,7,'#25272ce8');text(c,'MASH ATTACK '+p.mineWeb.presses+' / '+WEAVER.escapePresses+' · ↑ FIRE / ↓ ICE',473,35,12,'#edf5e6','center',true);bar(c,318,43,310,clamp(p.mineWeb.presses/WEAVER.escapePresses,0,1),'#d7e3d8');}
 hollowPaintHUD(c,g);
 if(p.spiderVenomUntil>g.frame&&p.snakeVenom)text(c,'VENOM · '+Math.ceil((p.spiderVenomUntil-g.frame)/60)+'s',32,114,13,'#dca0f9','left',true);
 if(a.boss){const b=r.mineEnemies[0];round(c,300,17,346,45,7,'#281a30e8');text(c,'SILK QUEEN',473,35,12,'#efcae8','center',true);bar(c,318,43,310,b?b.hp/b.max:0,'#c470ae');}
 if(dive){round(c,832,91,270,43,6,'#12171deb');text(c,'DIVE PROGRESS',967,107,10,'#b7dbea','center',true);bar(c,850,117,235,clamp(dive.x/(MOON_DIVE_SPAN-100),0,1),'#82c2d7');}
 const hint=r.flash?.until>g.frame?r.flash.text:a.hint;round(c,70,579,980,35,7,'#12171deb');text(c,hint,W/2,601,14,'#efe5cf','center',true);
 if(!dive&&ruinsLocal(p.x)<175){round(c,18,104,235,29,5,'#12171de0');text(c,'↑  Cycle power stone',136,123,12,'#e1cf9e','center',true);}
 if(g.chargeGesture&&!g.metalLift)paintChargeMeter(c,g,g.chargeGesture);
}

// Mine feedback is painted after every world and HUD health bar.
function mineNumber(g,target,amount,which){
 const y=target.y+(which==='hero'?185:(target.mine?.cfg.height??135)+48);
 const near=g.effects.filter(q=>q.kind==='number'&&g.frame-q.start<19&&Math.abs(q.x-target.x)<95&&Math.abs(q.y-y)<100);
 const slot=near.length;g.fx('number',target.x,y,{amount,which,life:43,mineSlot:slot});
}
function mineDamageLabel(amount){return '−'+Math.round(amount);}
function mineDamagePoint(g,q,offset,slot=q.mineSlot??0){
 const age=clamp(effectAge(g,q)/q.life,0,1),x=clamp(q.x-offset+(slot%2?1:-1)*Math.ceil(slot/2)*22,30,W-30);
 return {x,y:clamp(FLOOR-q.y-24*age-slot*23,105,H-40),label:mineDamageLabel(q.amount)};
}
function minePaintDamageNumbers(c,g,offset){
 c.save();c.font='bold 23px sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#16141b';
 for(const q of g.effects){if(q.kind!=='number'||!(q.amount>0))continue;const p=mineDamagePoint(g,q,offset);c.globalAlpha=clamp(1-(effectAge(g,q)/q.life)**3,0,1);c.fillStyle=q.which==='hero'?'#ffdece':'#fff4bb';c.strokeText(p.label,p.x,p.y);c.fillText(p.label,p.x,p.y);}
 c.restore();
}
function mineStatusOutline(g){
 const p=g.p,f=g.frame,poison=p.hollowPoison,venom=p.snakeVenom,tick=f-(p.mineStatusTick?.at??-Infinity);
 const status=tick<6?p.mineStatusTick.kind:poison&&f%60<18?'poison':venom&&f%60<18?'venom':null;
 return status?{color:status==='poison'?'#8deb58':'#c783fc',blur:tick<6?13:7}:null;
}
