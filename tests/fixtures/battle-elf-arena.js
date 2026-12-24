// Test-only encounter. Evaluated after the game scripts. No level or spawn registration.
function battleElfTrial(seed=24, delay=27) {
  const g = new Glade({start:'arena',factions:false,gem:'normal',ai:'idle'});
  const p = g.p, events = [], hits = [];
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const h = new BulwarkHippo(g,W+806,{left:W+175,right:2*W-175,random,
    onEvent: name => events.push([g.frame,name])});
  const r = h.attachRider();
  p.x = W+185;
  p.face = 1;
  g.t.hp=g.d.hp=0;
  g.enemies = () => [h.e,r.e].filter(e=>e.hp>0&&(e===h.e||r.vulnerable));
  const apply = g.applyDamage.bind(g);
  g.applyDamage = function(target,damage,force,dir,name,launch,form,part,source) {
    const enemy = target===h.e || target===r.e;
    const actor = enemy ? target : p;
    const before = actor.hp;
    const ok = target===h.e ? h.hurt(damage,form,{dir,x:p.x,aerial:p.y>10,
      projectile:!!source?.style,y:source?.y}) :
      target===r.e && !r.e.battleElf ? h.hurt(damage,form,{target,dir}) :
      apply(...arguments);
    if(ok && before!==actor.hp) {
      const id=actor===p?'Reina':actor===h.e?'Hippo':'Warrior';
      hits.push([g.frame,id,name,before-actor.hp,actor.hp,Math.round(actor.x-W)]);
      if(enemy) {
        g.fx('dust',actor.x-dir*42,actor.y+64,{life:9,dir});
        actor.flash=g.frame+5;
      }
    }
    return ok;
  };
  let retreat=0, footAt=0, next=0, prev='', lastDodge=-200;
  function play() {
    const f=g.frame, rider=r.e.battleElf;
    const target=h.e.hp>0?h.e:r.e;
    const gap=target.x-p.x, d=Math.abs(gap), dir=Math.sign(gap)||p.face;
    g.input.x=0;g.input.run=false;g.input.guard=false;
    if(p.y>0||p.vy>0||!p.hp||p.down>f||p.stagger>f||r.e.hp<=0||r.state==='dismount'||p.move) return;
    if(rider && !footAt)footAt=f;
    if(!rider && h.e.hp>0 && !h.woke && h.e.hp<125 && !retreat)retreat=f+74;
    if(!rider && f<retreat && h.state!=='charge'){
      g.input.x=-dir;g.input.run=true;return;
    }
    if(h.state==='hornBuck'){g.input.guard=true;return;}
    if(h.state==='paw' && d<=310)return;
    if(h.state==='charge'&&d<290&&f-lastDodge>50){
      g.input.x=dir;g.playerMove('dodge');lastDodge=f;return;
    }
    if(rider && ['counter','swipe'].includes(rider.state)&&!rider.struck&&d<=200) {
      g.input.guard=true;return;
    }
    if (rider && !rider.exposed && d<=174 && p.face===dir) {
      if(rider.state==='bash' && rider.age>6){g.input.x=dir;g.playerMove('dodge');return;}
      if (f-lastDodge>200 && d<133 && rider.gap>0 && dir*(target.x-W-W/2)<330){g.input.x=dir;g.playerMove('dodge');lastDodge=f;return;}
      if(f-footAt>25 && rider.gap>0){g.playerMove('shot');return;}
    }
    if(d>(target===h.e?BULWARK_HIPPO.body+18:105)){
      g.input.x=dir;g.input.run=d>260;return;
    }
    if(p.face!==dir){g.input.x=dir;return;}
    if((rider?.exposed||f>=next) && g.playerMove('combo')) next=f+delay;
  }
  function step(){
    play();
    g.tick();
    h.tick();
    h.separateHero(W+30,2*W-30);
    p.x=Math.max(W+30,Math.min(2*W-30,p.x));
    const state=h.state+'/'+(r.e.battleElf?.state||r.state);
    if(state!==prev){events.push([g.frame,state]);prev=state;}
  }
  return {g,h,r,step,events,hits};
}
