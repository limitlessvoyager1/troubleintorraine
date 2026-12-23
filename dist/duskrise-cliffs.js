'use strict';
const CLIFF_WIDTH = 1120, CLIFF_HEIGHT = 630;
const cliffShelf = (left, right, y, kind = 'stone') => ({left, right, y, kind});
const CLIFF_ROOMS = [
  {name:'The Ascent', hint:'Climb to the high trail. Press Up or Jump to pull up from a ledge.',
    start:[130,1440], bottom:1440, ram:[292,1440],
    shelves:[cliffShelf(0,405,1440),cliffShelf(385,560,1310),cliffShelf(555,790,1170),cliffShelf(385,580,1030,'loose'),
      cliffShelf(180,380,890),cliffShelf(360,620,750),cliffShelf(600,760,600),cliffShelf(745,1120,455)],
    exit:[1040,455,1]},
  {name:'Windcut Traverse', hint:'Head left along the shelf. Jump the gap or take the lower route.',
    start:[1040,405], bottom:540, kestrel:[811,405],
    shelves:[cliffShelf(650,1120,405),cliffShelf(0,540,405),cliffShelf(480,702,520)],
    back:[1092,405,0,950,455], exit:[70,405,2]},
  {name:'Twilight Cavern', sheltered:true, hint:'Descend, cross the cavern, then climb toward the light. Watch for falling stone.',
    start:[65,390], bottom:590,
    shelves:[cliffShelf(0,200,390),cliffShelf(195,370,480),cliffShelf(350,650,570),
      cliffShelf(665,816,485,'loose'),cliffShelf(810,935,405),cliffShelf(925,1120,340)],
    back:[26,390,1,145,405], exit:[1055,340,3]},
  ...['Sunfall Ridge','Tempest Shelf','Skygate Road'].map((name,i)=>{
    const y=[474,471,468][i];
    return {name,art:'assets/ridge-'+i+'.webp',start:[155,y],bottom:y,
      hint:['Line up the rams. Each gust cuts through the entire herd.',
        'Watch the sky. Time your gusts to catch the diving kestrel.',
        'Cross the last causeway to reach Oreman.'][i],
      shelves:[cliffShelf(0,1120,y)],back:[22,y,2+i,970,[340,474,471][i]],exit:[1058,y,4+i],
      pack:[['ram',691],[i===1?'kestrel':i===2?'windcutter':'ram',831],[i===2?'kestrel':'ram',970]]};
  }),
  {name:'The Summit', hint:'Defeat Oreman. Dodge the falling rock and strike between attacks.',
    start:[105,404], bottom:404, oreman:[810,404], shelves:[cliffShelf(0,990,404)],
    back:[22,404,5,970,468]}
];
const cliffClamp = (value, lo, hi) => Math.min(hi,Math.max(lo,value));
const cliffMix = (a,b,t) => a + (b-a)*t;

class DuskriseCliffs {
  constructor(makeEncounter=null,index=0) { this.storm=0;this.makeEncounter=makeEncounter;this.ramDefeated=false;this.kestrelDefeated=false;this.enter(index); }
  enter(index,x,y) {
    this.index=index;
    this.room=CLIFF_ROOMS[index];
    const [spawnX,spawnY]=this.room.start;
    this.hero={x:x??spawnX,y:y??spawnY,vx:0,vy:0,face:index===1?-1:1,hp:100,ground:null,jumps:0,guard:0,swing:0,dodge:0,hurt:0,ramDown:0,ramAge:0,ledge:null,climb:0};
    this.hero.ground=this.room.shelves.find(s=>s.y===this.hero.y&&this.hero.x>=s.left&&this.hero.x<=s.right)??null;
    if(typeof resetReinaGuard==='function'){
      resetReinaGuard(this.hero);
      this.defense={cliff:this,p:this.hero,input:{},frame:0,currentGem:()=>this.storm?'storm':'normal',sound:cue=>this.sound?.(cue)};
    }
    this.floorState=new Map();
    this.time=0;
    this.rock=null;
    this.rockDelay=0;
    this.cleared=false;this.steppeReady=false;
    this.camera=this.viewY();
    this.ram=!this.ramDefeated&&this.room.ram&&this.makeEncounter?this.makeEncounter(this):null;
    this.kestrel=!this.kestrelDefeated&&this.room.kestrel&&this.makeEncounter?this.makeEncounter(this,'kestrel'):null;
    this.oreman=this.room.oreman&&this.makeEncounter?this.makeEncounter(this,'oreman'):null;
    this.pack=this.makeEncounter?(this.room.pack??[]).map(([kind,x])=>this.makeEncounter(this,kind,[x,this.room.bottom])):[];
    this.gusts=[];this.cast=0;this.cool=0;
    this.boss=this.room.oreman&&!this.oreman?{x:810,hp:100,face:-1,phase:'approach',timer:0,flash:0}:null;
  }
  viewY() {
    return this.index===0?cliffClamp(this.hero.y-455,0,920):0;
  }
  loseHealth(amount,direction) {
    const p=this.hero;
    if(p.hurt||p.dodge)return;
    p.hp-=amount;
    p.hurt=.56;
    p.vx=direction*250;
    p.vy=-180;
    p.ground=null;
    p.ledge=null;
    p.climb=0;
    if(p.hp<=0)this.enter(this.index);
  }
  tick(dt,input) {
    const p=this.hero;
    const d=this.defense;
    if(d?.hitstopFrames>0){d.hitstopFrames--;return;}
    this.time+=dt;
    const birds=[this.kestrel,...this.pack].filter(v=>v?.actor.kestrel&&v.actor.hp>0);
    const hold=birds.find(v=>v.actor.kestrel.phase==='latched');
    if(d){
      d.frame++;d.input=input;d.latched=!!hold;tickReinaGuard(d);
      if(d.guardWarnings)d.guardWarnings=d.guardWarnings.filter(w=>d.frame-w.at<REINA_GUARD.warning);
      if(p.guardState.brokenUntil>d.frame)input={};
      else if(input.dodge&&guarding(d))lowerGuard(d,true);
      else if(guarding(d))input={...input,move:(input.move??0)*REINA_GUARD.walk,attack:false,jump:false,wind:false};
    }
    if(hold){
      const ai=hold.actor.kestrel.move;
      if(input.attack&&!p.kestrelAttackDown)kestrelPesterInput(hold.engine,'attack',true);
      if(input.jump&&!p.kestrelJumpDown)kestrelPesterInput(hold.engine,'jump',true);
      if(input.wind)kestrelPesterInput(hold.engine,'special',true);
      p.kestrelAttackDown=!!input.attack;p.kestrelJumpDown=!!input.jump;
      input={...input,attack:false,jump:false,wind:false,dodge:false,move:(input.move??0)*.27};
    }else{p.kestrelAttackDown=false;p.kestrelJumpDown=false;}
    this.kestrelInput=input;
    if(input.restart){this.ramDefeated=this.kestrelDefeated=false;this.enter(this.cleared?0:this.index);return;}
    if(this.cleared){
      // Finish the defeated Oreman’s visual collapse without resuming combat.
      if(this.oreman&&!this.oreman.actor.hp&&this.oreman.engine.frame-this.oreman.actor.defeatAt<44)this.oreman.tick();
      else if(!this.steppeReady){
        this.steppeReady=true;this.nextLevel='skyscale';
        this.onSummitClear?.();
      }
      return;
    }
    this.storm=Math.max(0,this.storm-dt);
    this.cool=Math.max(0,this.cool-dt);
    if(!this.room.sheltered&&input.up&&p.ground&&Math.abs(p.x-this.room.start[0])<55&&p.y===this.room.start[1])this.storm=30;
    if(p.hurt||!p.ground||!this.storm)this.cast=0;
    else if(input.wind&&!this.cool&&!this.room.sheltered&&!p.swing&&!p.dodge&&this.storm>1.5){
      this.cast=1;this.cool=3.5;
    }
    if(this.cast){
      input={};
      const age=this.cast++;
      if(age>=60&&(age-60)%9===0)this.gusts.push({x:p.x+p.face*42,y:p.y-60,dir:p.face,hits:new Set()});
      if(age>=93)this.cast=0;
    }
    for(const key of ['swing','dodge','hurt','guard','ramDown'])p[key]=Math.max(0,p[key]-dt);
    for(const [shelf,left] of this.floorState)this.floorState.set(shelf,left-dt);
    const active=shelf=>(this.floorState.get(shelf)??1)>0;
    if(p.ledge){
      const {shelf,edge,side}=p.ledge;
      if(!active(shelf)||(input.down&&!p.climb)){
        p.ledge=null;p.climb=0;p.vy=65;p.guard=.26;
      }else if(p.climb||input.up||input.jump){
        p.climb+=dt;
        const lift=cliffClamp(p.climb/.35,0,1);
        const settle=cliffClamp((p.climb-.25)/.23,0,1);
        p.x=edge+side*cliffMix(-15,28,settle);
        p.y=shelf.y+cliffMix(65,0,lift);
        if(p.climb>=.48){p.climb=0;p.ledge=null;p.ground=shelf;p.jumps=0;}
      }
    }else{
      if(p.ground&&!active(p.ground))p.ground=null;
      if(input.attack&&!p.swing&&!p.hurt&&!p.dodge){p.swing=.30;p.ramSwingHit=false;}
      if(input.dodge&&!p.dodge&&!p.hurt&&!p.swing){p.dodge=.36;p.guard=.38;}
      if(input.move&&!p.hurt&&!p.dodge)p.face=Math.sign(input.move);
      if(!p.hurt)p.vx=p.dodge?390*p.face:(input.move??0)*(p.swing?135:285);
      if(p.ramDown)p.vx*=p.ground&&p.ramDown<(RAM_DOWN.frames-RAM_DOWN.dragAfter)/60?RAM_DOWN.drag:.88;
      if(this.index===1&&!p.ground&&p.x>520&&p.x<700)p.vx+=45*Math.sin(this.time*2.5);
      if(input.jump&&(p.ground||p.jumps<2)&&!p.hurt){
        p.jumps=p.ground?1:Math.max(1,p.jumps)+1;
        p.ground=null;p.vy=p.jumps===2?-450:-550;
      }
      const oldX=p.x, oldY=p.y;
      p.x=cliffClamp(p.x+p.vx*dt,12,CLIFF_WIDTH-12);
      if(p.ground&&(p.x<p.ground.left||p.x>p.ground.right)){p.ground=null;p.jumps=1;}
      if(!p.ground){
        p.vy+=1280*(p.ramDown?RAM_DOWN.gravity:1)*dt;p.y+=p.vy*dt;
        if(p.vy>=0){
          const floor=this.room.shelves.filter(s=>active(s)&&p.x>=s.left&&p.x<=s.right&&oldY<=s.y&&p.y>=s.y).sort((a,b)=>a.y-b.y)[0];
          if(floor){p.y=floor.y;p.vy=0;p.ground=floor;p.jumps=0;}
        }
        if(!p.ground&&!p.guard&&!p.hurt&&input.move){
          const side=Math.sign(input.move);
          const shelf=this.room.shelves.find(s=>{
            const edge=side>0?s.left:s.right;
            return active(s)&&(edge-oldX)*side>=0&&Math.abs(edge-p.x)<23&&p.y-s.y>23&&p.y-s.y<87;
          });
          if(shelf){
            const edge=side>0?shelf.left:shelf.right;
            p.ledge={shelf,edge,side};p.x=edge-side*15;p.y=shelf.y+65;p.vx=p.vy=0;
          }
        }
      }
    }
    const shelf=p.ground??p.ledge?.shelf;
    if(shelf?.kind==='loose'&&!this.floorState.has(shelf))this.floorState.set(shelf,.8);
    for(const [loose,left] of this.floorState)if(left < -2.8 && shelf!==loose)this.floorState.delete(loose);
    if(p.y>this.room.bottom+240){this.enter(this.index);return;}
    if(this.index===2)this.tickRock(dt);
    if(this.boss)this.tickBoss(dt);
    if(this.hero!==p)return;
    p.ramAge++;
    for(const g of this.gusts){
      g.x+=g.dir*920*dt;
      for(const foe of [this.ram,this.kestrel,this.oreman,...this.pack]){
        if(!foe||g.hits.has(foe)||!foe.actor.hp||kestrelHidden(foe.actor))continue;
        const x=foe.actor.x-1120,y=foe.base-foe.actor.y;
        if(Math.abs(x-g.x)<46&&g.y>=y-164&&g.y<y+48){
          foe.hit(20,g.dir,true);g.hits.add(foe);
        }
      }
    }
    this.gusts=this.gusts.filter(g=>g.x>-100&&g.x<1220);
    for(const foe of this.pack){foe.tick();if(this.hero!==p)return;}
    this.ram?.tick();
    this.kestrel?.tick();
    this.oreman?.tick();
    if(this.oreman&&!this.oreman.actor.hp)this.cleared=true;
    if(this.hero!==p)return;
    this.camera=cliffMix(this.camera,this.viewY(),Math.min(1,dt*8));
    const portal=[this.room.exit,this.room.back].find(link=>link&&Math.abs(p.x-link[0])<44&&p.ground?.y===link[1]);
    if(portal&&(!this.boss||input.up)&&(!this.room.back||portal!==this.room.back||input.up)){
      this.enter(portal[2],portal[3],portal[4]);
    }
  }
  tickRock(dt) {
    const p=this.hero;
    this.rockDelay=Math.max(0,this.rockDelay-dt);
    if(!this.rock&&!this.rockDelay&&p.x>285&&p.x<670){
      if(this.defense)guardHazard(this.defense,p.x,FLOOR-55);
      this.rock={x:p.x,time:0};this.rockDelay=2.5;
    }
    if(!this.rock)return;
    const r=this.rock;
    r.time+=dt;
    const y=25+Math.max(0,r.time-.7)*790;
    if(r.time>.7&&Math.abs(r.x-p.x)<35&&Math.abs(y-(p.y-35))<42)this.loseHealth(22,p.x<r.x?-1:1);
    if(y>620)this.rock=null;
  }
  tickBoss(dt) {
    const b=this.boss,p=this.hero;
    b.timer-=dt;b.flash=Math.max(0,b.flash-dt);
    const distance=p.x-b.x;
    if(p.swing>.13&&p.swing<.23&&!b.flash&&Math.abs(distance)<120&&Math.abs(p.y-404)<100&&distance*p.face<0){
      b.hp=Math.max(0,b.hp-(b.phase==='recover'?17:9));b.flash=.24;
      if(!b.hp){this.cleared=true;return;}
    }
    if(b.phase==='approach'){
      b.face=Math.sign(distance)||b.face;
      if(Math.abs(distance)>120)b.x=cliffClamp(b.x+b.face*135*dt,72,920);
      else{b.phase='tell';b.timer=b.hp>45?.66:.47;}
    }else if(b.phase==='tell'&&b.timer<=0){
      b.phase='strike';b.timer=.17;
      if(Math.abs(distance)<170&&distance*b.face> -30&&Math.abs(p.y-404)<85)this.loseHealth(24,b.face);
    }else if(b.phase==='strike'&&b.timer<=0){b.phase='recover';b.timer=.76;}
    else if(b.phase==='recover'&&b.timer<=0)b.phase='approach';
  }
}
if(typeof module!=='undefined')module.exports={DuskriseCliffs,CLIFF_ROOMS};


// Cliff rooms use screen-down coordinates and their own hero controller.
// This adapter lets the shared cliff enemy AI run on the same shelves.
function makeDuskriseRamEncounter(game,kind='ram',spawn){
  const windcutter=kind==='windcutter',flying=kind==='kestrel'||windcutter,oreman=kind==='oreman';
  const [spawnX,base]=spawn??game.room[kind],hero=game.hero;
  const worldX=x=>W+x;
  const localY=y=>base-y;
  const ground=game.room.shelves.map(s=>({left:s.left,right:s.right,top:localY(s.y),shelf:s}));
  const effects=[];
  let hitAt=-Infinity;
  const engine={
    cliffDefense:game.defense,cliffBase:base,frame:0,room:1,p:{x:worldX(hero.x),y:localY(hero.y),max:100},input:{},options:{ai:'live'},
    ruins:{solids:()=>ground.filter(s=>(game.floorState.get(s.shelf)??1)>0),
      ledgeTop:s=>s.top},
    earthBarrier:()=>null,
    oremanBounds:()=>[W+80,W+910],
    // The bird can rise through the foreground outside either side of the combat lane.
    kestrelLowerEntry:p=>cliffClamp(p.x+(p.x<W*1.5?145:-145),W+60,2*W-60),
    kestrelFloor(x,y){
      const local=x-W;
      const floors=ground.filter(s=>local>=s.left&&local<=s.right&&s.top<=y+8);
      return Math.max(-170,...floors.map(s=>s.top));
    },
    travel(t,speed,low,high){t.speed=speed;t.x=cliffClamp(t.x+speed/60,low,high);},
    physics(t,low,high){t.x=cliffClamp(t.x+t.recoil/60,low,high);t.recoil*=.82;},
    fx(kind,x,y){if(kind==='dust')effects.push({x:x-W,y:base-y,at:this.frame});},
    applyDamage(who,amount,force,dir,move,launch){
      if(hero.dodge||hero.ledge||hero.ramDown||oreman&&hero.hurt)return false;
      const result=game.defense&&defendReina(game.defense,amount,dir,move,actor);
      if(result==='parry')return false;
      const blocked=result==='block';
      const knocked=!blocked&&(RAM_KNOCKDOWN_MOVES.has(move)||move==='Kestrel · Talon Dive');
      if(blocked){amount*=REINA_GUARD.damage;force*=REINA_GUARD.push;launch=0;hero.guardState.blockAt=this.frame;}
      hero.hp=Math.max(0,hero.hp-amount);
      hero.ramDown=knocked?RAM_DOWN.frames/60:0;
      hero.hurt=blocked?0:knocked?hero.ramDown:.49;
      hero.ramDir=dir;hero.ramAge=0;
      hero.vx=force*dir;
      if(!hero.ground||launch>0){
        hero.vy=knocked?RAM_DOWN.speed:-launch;
        hero.ground=null;
      }else if(knocked)this.fx('dust',this.p.x,this.p.y);
      hero.swing=0;
      this.last={who,damage:amount,knocked,move};
      if(!hero.hp)game.enter(game.index);
      return true;
    }
  };
  const actor=(oreman?makeOreman:windcutter?makeWindcutter:flying?makeKestrel:makeMountainRam)(engine,worldX(spawnX));
  if(oreman)actor.floorY=0;
  let damage=0;
  return {actor,engine,base,
    hit(amount,dir,wind=false){
      const counter=hero.guardState?.counter;
      if(counter?.target===actor&&counter.until>game.defense.frame){amount*=REINA_PARRY.boost;hero.guardState.counter=null;}
      if(oreman&&wind)oremanHurt(engine,actor,amount,"wind","Gale Slash");
      if(flying&&wind)amount*=.5;
      if(windcutter&&windcutterGrounded(engine,actor))amount*=1.5;
      damage=amount;
      actor.hp=Math.max(0,actor.hp-amount);
      if(windcutter)windcutterHurt(engine,actor,wind?'wind':'normal',amount,amount,0,0,'Cliff sword',null);
      else if(flying)kestrelHurt(engine,actor,wind?'wind':'normal',amount);
      actor.stagger=actor.flash=engine.frame+12;actor.recoil=dir*138;hitAt=engine.frame;
      if(!actor.hp){actor.defeatAt=engine.frame;if(!spawn)game[kind+'Defeated']=true;}
    },
    tick(){
      engine.frame++;
      engine.kestrelForm=game.storm?'storm':'normal';
      engine.input={x:game.kestrelInput?.move??0,guard:!!game.kestrelInput?.guard};
      engine.kestrels=[game.kestrel,...game.pack].map(v=>v?.actor).filter(v=>v?.kestrel&&v.hp>0);
      engine.enemies=()=>[game.kestrel,game.ram,game.oreman,...game.pack].map(v=>v?.actor).filter(v=>v&&v.hp>0);
      engine.kestrelParry=()=>hero.swing>.13&&hero.swing<.23;
      engine.windcutterSword=engine.kestrelParry;
      engine.windcutterDodgeAge=()=>hero.dodge?Math.max(0,Math.round((.36-hero.dodge)*60)):Infinity;
      engine.windcutterSurfaces=()=>ground.filter(s=>(game.floorState.get(s.shelf)??1)>0);
      Object.assign(engine.p,{x:worldX(hero.x),y:localY(hero.y),vy:-hero.vy,face:hero.face,speed:hero.vx,
        hp:hero.hp,down:hero.ramDown?Infinity:0,floorY:hero.ground?localY(hero.ground.y):-Infinity});
      const ahead=(actor.x-engine.p.x)*hero.face;
      if(actor.hp>0&&!kestrelHidden(actor)&&!hero.ramSwingHit&&hero.swing>.13&&hero.swing<.23&&
         ahead>=0&&ahead<(oreman?OREMAN:windcutter?WINDCUTTER:flying?KESTREL:MOUNTAIN_RAM).radius+65&&Math.abs(engine.p.y-actor.y)<85){
        hero.ramSwingHit=true;this.hit(18,hero.face);
      }
      if(actor.parriedUntil>engine.frame)return;
      if(oreman)updateOreman(engine,actor);else if(windcutter){
        updateWindcutter(engine,actor);
        if(engine.p.windMotion){windcutterTickMotion(engine);hero.x=engine.p.x-W;hero.vx=0;if(engine.p.windMotion?.kind==='ride'){hero.hurt=0;hero.swing=0;}}
      }else if(flying){
        updateKestrel(engine,actor);
        if(['latched','release'].includes(actor.kestrel.phase)){hero.x=engine.p.x-W;hero.swing=0;hero.hurt=0;}
      }else updateMountainRam(engine,actor);
      if(game.defense){const m=guardAttack(actor);if(m){m.unblockable=true;warnGuard(engine,actor,m);}}
      while(effects.length&&engine.frame-effects[0].at>=21)effects.shift();
    },
    paint(c){
      c.save();c.translate(0,base-FLOOR);
      if(oreman)paintOreman(c,engine,W,actor,.69);else if(windcutter)paintWindcutter(c,engine,actor,W,.68);else if(flying)paintKestrel(c,engine,actor,W,.68);else paintMountainRam(c,engine,actor,W,true);
      c.restore();
      for(const e of effects){
        const age=engine.frame-e.at,u=age/21;
        ellipse(c,e.x,e.y-3-u*9,9+u*20,3+u*6,'rgba(215,190,175,'+(.45*(1-u))+')');
      }
      if(engine.frame-hitAt<24)text(c,'−'+damage,actor.x-W,base-actor.y-112-(engine.frame-hitAt)*.6,15,'#fff4d2','center',true);
    }
  };
}

// This mode shares Reina's approved form atlas rather than the pre-redraw poses.
function cliffReinaAtlasPose(game){
 const p=game.hero,time=game.time;
 if(p.ramDown)return p.ground&&p.ramAge>=3?'stage23_knockdown_11':'stage23_knockdown_2';
 if(p.hurt)return 'stage23_stagger_'+Math.min(5,Math.max(0,Math.floor((.56-p.hurt)*12)));
 if(p.dodge)return 'stage23_dodge_'+Math.min(11,Math.max(0,Math.floor((1-p.dodge/.36)*12)));
 if(game.cast)return game.cast<60?'stage23_charge_'+Math.min(3,Math.floor(game.cast/15)):'stage23_combo_'+(2+Math.floor((game.cast-60)/3)%4);
 if(p.swing)return 'stage23_combo_'+Math.min(5,Math.max(0,Math.floor((1-p.swing/.34)*6)));
 if(!p.ground)return 'stage23_jump_'+(p.jumps===2?6:p.vy<0?4:8);
 if(Math.abs(p.vx)>5)return 'stage1_run_'+Math.floor(time*14)%12;
 if(game.kestrelInput?.down)return 'stage23_crouch_4';
 return 'stage1_idle_'+Math.floor(time*12)%12;
}
function startDuskrise(canvas,assets,renderSprite,index=0,{isPaused=()=>false,menuInput=()=>{},roomChanged=()=>{},sound,images}={}) {
  const game=new DuskriseCliffs(makeDuskriseRamEncounter,index), c=canvas.getContext('2d');
  game.sound=sound;
  game.onSummitClear=()=>{location.search='?level=skyscale&checkpoint=1';};
  const backgrounds=images??CLIFF_ROOMS.map((room,index)=>{
    const image=new Image();
    image.src=room.art??'duskrise-'+(room.oreman?4:index+1)+'.png';
    return image;
  });
  const keys=new Set(), pressed=new Set();
  const bindings=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','KeyE','KeyJ','KeyX','KeyC','KeyR']);
  function setKey(key,down){
    if(down){if(!keys.has(key))pressed.add(key);keys.add(key);}
    else keys.delete(key);
  }
  for(const [event,down] of [['keydown',true],['keyup',false]]){
    window.addEventListener(event,e=>{if(bindings.has(e.code)&&!isPaused()){e.preventDefault();e.stopImmediatePropagation();setKey(e.code,down);}},true);
  }
  window.addEventListener('blur',()=>{keys.clear();pressed.clear();});
  for(const button of document.querySelectorAll('[data-cliff-key]')){
    button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);setKey(button.dataset.cliffKey,true);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>setKey(button.dataset.cliffKey,false));
  }

  function shelfShape(s,image) {
    if((game.room.pack||game.room.oreman)&&image.naturalWidth)return;
    const width=s.right-s.left;
    const loose=s.kind==='loose';
    const depth=loose?48:Math.min(122,63+width*.18);
    const rooted=game.index===0&&s.y!==1440;
    const root=rooted?Math.min(1120,Math.max(770,s.right+85)):s.right;
    c.save();
    c.beginPath();
    c.moveTo(s.left,s.y);c.lineTo(s.right,s.y);
    c.lineTo(root,s.y+depth*.41);c.lineTo(root-12,s.y+depth*.91);
    c.lineTo(s.left+width*.57,s.y+depth);c.lineTo(s.left+width*.48,s.y+depth*.81);
    c.lineTo(s.left+width*.32,s.y+depth*.78);c.lineTo(s.left+width*.27,s.y+depth*.62);
    c.lineTo(s.left+13,s.y+depth*.51);c.lineTo(s.left+19,s.y+depth*.38);
    c.lineTo(s.left+4,s.y+depth*.25);c.closePath();c.clip();
    const rockWidth=root-s.left;
    c.fillStyle='#46364b';c.fillRect(s.left,s.y,rockWidth,depth);
    if(image.naturalWidth){
      for(let x=s.left;x<root;x+=88){
        const offset=(x*13+s.y*7)%100/100;
        const sx=image.naturalWidth*(.72+offset*.12);
        const sy=image.naturalHeight*(.52+offset*.19);
        c.drawImage(image,sx,sy,image.naturalWidth*.13,image.naturalHeight*.16,x,s.y,88,depth);
      }
    }
    const shade=c.createLinearGradient(0,s.y,0,s.y+depth);
    shade.addColorStop(0,'#c18b7456');shade.addColorStop(.38,'#20152312');shade.addColorStop(1,'#170d209d');
    c.fillStyle=shade;c.fillRect(s.left,s.y,rockWidth,depth);
    for(let i=0;i<width-20;i+=32){
      const stagger=Math.sin(i+s.left)*8;
      line([[s.left+i+8,s.y+4],[s.left+i+stagger,s.y+depth*.28],[s.left+i+5+stagger,s.y+depth*.76]],'#231a2c6b',1.5);
    }
    c.strokeStyle=s.kind==='loose'?'#ddb07c':'#cf9c87';c.lineWidth=3;
    c.beginPath();c.moveTo(s.left,s.y+1);
    for(let x=s.left+13;x<s.right;x+=13)c.lineTo(x,s.y+2+Math.sin(x*.07)*1.6);
    c.lineTo(s.right,s.y+1);c.stroke();
    c.restore();
  }

  function line(points,color,width){
    c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.moveTo(...points[0]);for(const point of points.slice(1))c.lineTo(...point);c.stroke();
  }

  function ledgePose(p) {
    const {edge,side,shelf}=p.ledge, t=cliffClamp(p.climb/.48,0,1);
    c.save();c.translate(edge,shelf.y);c.scale(side,1);
    const x=(p.x-edge)*side,y=p.y-shelf.y;
    const shoulder=[x-3,y-39], hip=[x-6,y-21];
    const head=[x-1,y-49];
    line([[head[0]-4,head[1]], [head[0]-15,head[1]+8], [head[0]-23,head[1]+15+Math.sin(game.time*7)*3]],'#272d75',12);
    line([hip,[x+5,y-12],[t>.40?13:x+8,t>.40?-3:y-4],[x+12,y-1]],'#a56e59',8);
    line([hip,[x-12,y-11],[x-5,y+1]],'#c9906d',8);
    line([[x-5,y+1],[x+1,y+1]],'#39282d',5);
    line([shoulder,hip,[x-12,y-8]],'#201c29',16);
    line([[x-10,y-28],[x+2,y-26]],'#e2bf9b',4);
    line([[x-6,y-22],[x-26,y-8]],'#513833',5);
    c.fillStyle='#d6a384';c.beginPath();c.ellipse(head[0],head[1],6,8,.15,0,Math.PI*2);c.fill();
    line([[head[0]-4,head[1]-5],[head[0]+3,head[1]-6]],'#333f99',7);
    const grip=t>.72?10:2;
    const elbow=[cliffMix(-12,12,t),cliffMix(10,-12,t)];
    line([[shoulder[0]+4,shoulder[1]-2],[elbow[0]+5,elbow[1]-3],[grip+7,-3]],'#9f6c58',5);
    line([shoulder,elbow,[grip,-2]],'#cd9678',6);
    line([elbow,[grip,-2]],'#51403d',4);
    line([[grip-2,-1],[grip+4,-1]],'#e3ac87',4);
    c.restore();
  }

  function marker(link,label) {
    if(!link)return;
    c.fillStyle='#f7d5a8';
    c.font='bold 14px system-ui';c.textAlign='center';
    c.fillText(label,link[0],link[1]-28);
    c.fillText('◆',link[0],link[1]-8);
  }

  function paint() {
    const room=game.room,p=game.hero,image=backgrounds[game.index];
    c.fillStyle='#272036';c.fillRect(0,0,CLIFF_WIDTH,CLIFF_HEIGHT);
    if(room.art&&image.naturalWidth)c.drawImage(image,0,0,1120,630);
    else if(image.naturalWidth){
      const scale=Math.max(CLIFF_WIDTH/image.width,CLIFF_HEIGHT/image.height);
      const w=image.width*scale,h=image.height*scale;
      c.drawImage(image,(CLIFF_WIDTH-w)/2,-(h-CLIFF_HEIGHT)*(game.index===0?game.camera/920:.5),w,h);
    }
    c.fillStyle=game.index===2?'#170c2942':'#24142b30';c.fillRect(0,0,1120,630);
    c.save();c.translate(0,-game.camera);
    cliffWeather(c,game);
    for(const shelf of room.shelves){
      const life=game.floorState.get(shelf);
      if(life!==undefined&&life<=0)continue;
      c.save();
      if(life!==undefined)c.translate(Math.sin(game.time*65)*1.7,0);
      shelfShape(shelf,image);c.restore();
    }
    marker(room.exit,['Traverse','Cavern','Ridge','Shelf','Road','Summit'][game.index]);
    if(room.back){
      const shown=[...room.back];shown[0]=cliffClamp(shown[0],58,1062);
      marker(shown,'↑ Back');
    }
    if(game.rock){
      const {x,time}=game.rock,y=25+Math.max(0,time-.7)*790;
      c.fillStyle=time<.7?'#ffba6360':'#676077';
      if(time<.7){c.fillRect(x-2,45,4,520);c.fillRect(x-25,564,50,6);}
      c.beginPath();c.moveTo(x-19,y-8);c.lineTo(x+10,y-11);c.lineTo(x+19,y+5);
      c.lineTo(x+7,y+18);c.lineTo(x-16,y+13);c.closePath();c.fill();
    }
    if(game.boss&&!game.cleared){
      const b=game.boss;
      const pose=b.phase==='strike'?'bash1':b.phase==='tell'?'bash0':'idle';
      const s=assets.troll?.[pose]??assets.troll?.idle;
      if(s){
        c.save();c.filter=b.phase==='tell'?'brightness(1.25) sepia(.7)':'brightness(.67) saturate(.5)';
        renderSprite(c,s,b.x,404,b.face>0,b.phase==='recover'?b.face*.12:0,b.flash>0);c.restore();
      }
      if(b.phase==='tell'){
        c.fillStyle='#fbaf6480';c.fillRect(b.face>0?b.x:b.x-170,400,170,4);
      }
    }
    if(!room.sheltered&&!game.storm)paintElementGem(c,'storm',room.start[0]+p.face*39,room.start[1]-50+4*Math.sin(game.time*4),30);
    for(const foe of game.pack)foe.paint(c);
    game.ram?.paint(c);
    game.kestrel?.paint(c);
    game.oreman?.paint(c);
    if(p.ledge){
      const form=game.storm?'storm':'normal',i=p.climb?Math.min(11,8+Math.floor(p.climb/.48*4)):7;
      const asset=assets[form]?.['stage23_willow-grab_'+i];
      if(asset?.grip){const {edge,side,shelf}=p.ledge,sc=.58;
       c.save();c.translate(edge-side*(asset.grip[0]-asset.px)*asset.scale*sc,shelf.y-(asset.grip[1]-asset.py)*asset.scale*sc);c.scale(sc,sc);
       renderSprite(c,asset,0,0,side<0);c.restore();
      }else ledgePose(p);
    }
    else if(![game.kestrel,...game.pack].some(v=>v?.actor.kestrel&&['latched','release','impact'].includes(v.actor.kestrel.phase))){
      const supine=p.ramDown&&p.ground&&p.ramAge>=3;
      const pose=supine?'ramSupine':p.ramDown?'knockAir':p.hurt?'stagger':p.dodge?'dodge1':p.swing?'combo'+(p.swing>.22?0:p.swing>.13?1:2):
        !p.ground?(p.jumps===2?'spin1':p.vy<0?'jump1':'jump3'):
        Math.abs(p.vx)>5?'run'+Math.floor(game.time*12)%4:'idle';
      const action=game.cast?(game.cast<60?'charge1':'combo'+[1,2,3,1][Math.floor((game.cast-60)/9)]):pose;
      const form=game.storm?'storm':'normal';
      const modern=game.defense&&!p.ramDown&&reinaGuardFrame(game.defense,form,assets[form])||cliffReinaAtlasPose(game);
      const sprite=assets[form]?.[modern]??assets[form]?.stage1_idle_0??(game.storm&&assets.storm?.[action]||assets.normal[pose])??assets.normal.idle;
      c.save();c.translate(p.x,p.y);c.scale(.58,.58);
      renderSprite(c,sprite,0,0,supine?p.ramDir>0:p.face<0,p.ramDown&&!supine?p.ramDir*.38:0);c.restore();
    }
    if(p.swing>.1&&p.swing<.24){
      c.strokeStyle='#ffcf9799';c.lineWidth=4;c.beginPath();
      c.ellipse(p.x+p.face*25,p.y-42,58,34,p.face*-.35,p.face>0?-1:2,p.face>0?1:4);c.stroke();
    }
    if(game.defense){
      paintGuardSignals(c,game.defense,0);
      if(guarding(game.defense)&&!reinaGuardFrame(game.defense,game.defense.currentGem(),assets[game.defense.currentGem()])){
        c.save();c.translate(p.x,p.y-49);c.scale(p.face,1);c.strokeStyle='#9ae8ff';c.lineWidth=4;
        c.beginPath();c.arc(0,0,56,-1.1,1.1);c.stroke();c.restore();
      }
    }
    drawGusts(c,game);
    c.restore();
    c.fillStyle='#141327db';c.fillRect(377,18,366,46);
    c.textAlign='center';c.fillStyle='#adffea';c.font='bold 16px system-ui';
    const status=room.sheltered?'Sheltered   ·   No wind in the cavern':!game.storm?'↑   Storm Stone at the trail entrance':
      'Storm  '+Math.ceil(game.storm)+'s    /    '+(game.cast?(game.cast<60?'Gathering wind':'Gale Slash'):game.cool?'Recharge  '+game.cool.toFixed(1)+'s':game.storm<=1.5?'Fading':'R2  /  E   Gale Slash');
    c.fillText(status,560,47);
    if(game.cast)c.fillRect(377,61,366*Math.min(1,game.cast/60),3);
    c.textAlign='left';c.fillStyle='#211829e8';c.fillRect(22,18,335,74);
    c.font='bold 20px system-ui';c.fillStyle='#ffdfbb';c.fillText(room.name,38,47);
    c.font='14px system-ui';c.fillStyle='#f5decf';c.fillText(game.cleared?'Summit cleared':('Duskrise Cliffs · '+(game.index+1)+' of '+CLIFF_ROOMS.length),38,69);
    c.fillStyle='#713f63';c.fillRect(38,77,170,5);c.fillStyle='#ebb084';c.fillRect(38,77,1.7*p.hp,5);
    if(game.defense)paintGuardBar(c,game.defense,38,108,170);
    if(game.boss&&!game.cleared){
      c.fillStyle='#211829e8';c.fillRect(800,18,296,60);
      c.font='bold 17px system-ui';c.fillStyle='#ffdfbb';c.fillText('Summit Guardian',816,44);
      c.fillStyle='#684253';c.fillRect(816,55,256,7);c.fillStyle='#e29367';c.fillRect(816,55,2.56*game.boss.hp,7);
    }
    const encounter=game.oreman??game.kestrel??game.ram??game.pack.find(v=>v.actor.windcutter&&v.actor.hp>0);
    if(encounter?.actor.hp>0){
      const {actor}=encounter;
      c.textAlign='left';c.fillStyle='#211829e8';c.fillRect(800,18,296,60);
      c.font='bold 17px system-ui';c.fillStyle='#ffdfbb';c.fillText(actor.oreman?'Oreman':actor.windcutter?'Wingcutter':actor.kestrel?'Duskrise Kestrel':'Mountain Ram',816,44);
      c.fillStyle='#684253';c.fillRect(816,55,256,7);c.fillStyle='#e29367';c.fillRect(816,55,256*actor.hp/actor.max,7);
    }
    c.fillStyle='#211829e8';c.fillRect(20,580,1080,36);c.fillStyle='#ffdfbb';c.textAlign='center';
    c.font='16px system-ui';c.fillText(game.cleared?'Summit cleared · Entering Skyscale Steppe':room.hint,560,603);
  }

  let last=null, accumulator=0, padButtons=[],menuButtons=[],lastRoom=game.index;
  function frame(time){
    accumulator+=last===null?0:Math.min(.08,(time-last)/1000);last=time;
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);}
    catch{ /* Some embedded playtests deny the Gamepad API. */ }
    const menu=readPad(pad,menuButtons);
    menuButtons=menu.buttons;
    menuButtons.x=menu.x;menuButtons.y=menu.y;
    const wasPaused=isPaused();
    menuInput(menu);
    if(wasPaused||isPaused()){
      keys.clear();pressed.clear();accumulator=0;
      padButtons=Array.from(pad?.buttons??[],button=>button.pressed);
    }
    const down=index=>Boolean(pad?.buttons[index]?.pressed);
    const tapped=index=>down(index)&&!padButtons[index];
    while(accumulator>=1/60){
      const stick=pad?.axes[0]??0;
      const move=(keys.has('ArrowRight')||keys.has('KeyD')||down(15)?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')||down(14)?1:0);
      game.tick(1/60,{
        move:move||(Math.abs(stick)>.27?stick:0),
        jump:pressed.has('Space')||tapped(1), up:keys.has('ArrowUp')||keys.has('KeyW')||down(12),
        down:keys.has('ArrowDown')||keys.has('KeyS')||menu.y>0, attack:pressed.has('KeyJ')||tapped(2),
        wind:pressed.has('KeyE')||tapped(7),dodge:pressed.has('KeyX')||tapped(0),guard:keys.has('KeyC')||down(4),restart:pressed.has('KeyR')
      });
      pressed.clear();padButtons=Array.from(pad?.buttons??[],button=>button.pressed);
      accumulator-=1/60;
    }
    if(game.index!==lastRoom){lastRoom=game.index;roomChanged();}
    paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  game.paint=paint;
  return game;
}

let ridgeClouds;
function cliffWeather(c,game){
  const t=game.time,f=Math.floor(t*60),i=game.index;
  c.save();c.translate(0,game.camera);
  if(game.room.sheltered){
    templeGlow(c,355,54,330,'255,190,130',.27+.1*Math.sin(t*1.7));
    for(let j=0;j<14;j++){
      const x=72+(j*211)%991,u=(t*.59+j*.42)%1;
      if(u<.8)stroke(c,x,430*u*u+133,x,430*u*u+141,'#bceaff90',1.4);
      else{
        c.strokeStyle=rgb('175,218,255',(.99-u)*2.6);
        c.beginPath();c.ellipse(x,413,(u-.8)*96,(u-.8)*18,0,0,7);c.stroke();
      }
    }
  }else{
    ridgeClouds??=[gladeCloud(18),gladeCloud(95)];
    for(let j=0;j<10;j++){
      const x=((t*(22+j*5)+j*273)%1650)-480;
      c.globalAlpha=j<6?.29:.19;
      c.drawImage(ridgeClouds[j%2],x,j<6?j*32-84:285+18*(j-6),480,122);
    }
    c.globalAlpha=1;
    if(i===4||i===6){
      c.save();c.translate(i===4?-330:-116,0);templeStorm(c,f,true);c.restore();
      c.fillStyle=rgb('183,196,255',templeFlash(f)*.27);c.fillRect(0,0,1120,630);
    }
    if(i===4)for(const flow of [[611,299,42,364],[561,371,43,431],[760,264,10,342],[412,329,9,378]])templeFlow(c,flow,f,false);
    if(i===3||i===5||i===6)templeGlow(c,[0,0,0,835,0,580,958][i],i===5?80:150,300,'255,175,76',.26+.12*Math.sin(t*1.9));
    if(game.room.pack)for(let j=0;j<132;j++){
      const x=(j*67)%204+(j%2?916:0),y=game.room.bottom-6;
      const h=(8+j%19*1.8)*Math.abs(x-560)/560;
      c.strokeStyle=j%3?'#f9b35eaa':'#693941ba';c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+7,y-h*.8,x+h*(.68+.37*Math.sin(4*t+x*.046)),y-h);c.stroke();
    }
    for(let j=0;j<24;j++){
      const x=(t*(208+7*j)+j*379)%1450-230,y=94+j*17+22*Math.sin(j+t*2);
      c.strokeStyle=rgb('255,238,219',.1+.09*Math.sin(j+t*4));c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+63,y-20,x+100,y+15,x+166,y-5);c.stroke();
    }
  }
  for(let j=0;j<74;j++){
    const speed=game.room.sheltered?8:112+6*(j%31);
    const x=(t*speed+j*137)%1170-25,y=(j*79)%543+20*Math.sin(t*2+j);
    c.fillStyle=j%2?'#ffd892af':'#fff1bcd9';c.beginPath();
    c.ellipse(x,y,game.room.sheltered?1.2:1+j%5,.9+.55*Math.sin(t*6+j),.6*Math.sin(j+t*4),0,7);c.fill();
  }
  c.restore();
}
function drawGusts(c,game){
  const p=game.hero,t=game.time;
  c.save();c.globalCompositeOperation='lighter';
  if(game.storm){
    c.save();c.translate(p.x,p.y);c.scale(p.face,1);
    const charge=game.cast&&game.cast<60?game.cast/60:0;
    templeGlow(c,0,-51,80,'31,217,147',.19);
    for(let j=0;j<5;j++){
      const u=(t*1.5+j/5)%1;
      c.strokeStyle=rgb('90,255,196',.55*Math.sin(u*Math.PI));c.lineWidth=1.65;
      c.beginPath();c.ellipse(0,-u*91,40+u*12,9,-.19,t*8+j,t*8+j+3.7);c.stroke();
    }
    if(charge){
      templeGlow(c,48,-89,104,'37,255,183',charge*.65);
      for(let j=0;j<23;j++){
        const a=j*2.4+t*7,u=(t*2+j/23)%1,r=(1-u)*142;
        c.strokeStyle=rgb(j%4?'98,255,205':'255,227,97',u);c.lineWidth=2;
        c.beginPath();c.moveTo(44+r*Math.cos(a),-86+r*Math.sin(a));
        c.quadraticCurveTo(44+r*Math.cos(a+.8),-86+r*Math.sin(a+.8),53,-90);c.stroke();
      }
      stroke(c,20,-70,69,-96,'#fff492',3);
    }
    c.restore();
  }
  for(const g of game.gusts){
    c.save();c.translate(g.x,g.y);c.scale(g.dir,1);
    templeGlow(c,0,0,90,'25,225,152',.47);
    for(let k=0;k<4;k++){
      c.fillStyle=rgb('94,255,211',k?.17:.95);c.beginPath();
      c.moveTo(-51,-83);c.quadraticCurveTo(73,0,-58,76);
      c.quadraticCurveTo(51-k*24,0,-51,-83);c.fill();c.translate(-10,0);
    }
    for(let j=0;j<13;j++){
      const u=(t*4+j*.13)%1,y=Math.sin(j*14)*56;
      stroke(c,-101*u,y,19-94*u,y+2,rgb('174,255,226',.66*(1-u)),1.7);
    }
    c.restore();
  }
  c.restore();
}
