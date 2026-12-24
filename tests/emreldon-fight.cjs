// Checkpoint 4, default gem duration and live AI. The driver only issues
// player inputs. Run with node tests/emreldon-fight.cjs [number of seeds].
const {math,Glade}=require('./stone-drake-fixture.cjs');

function pilot(g,d){
  const p=g.p,e=d.e;
  let next=0;
  return function input(){
    const gap=Math.abs(p.x-e.x),dir=Math.sign(e.x-p.x)||p.face;
    g.input.x=0;
    g.input.guard=g.input.run=false;
    if(!e.hp||!p.hp||g.hitstopFrames>0||d.paired||p.down>g.frame)return;
    if(!p.move&&(gap>149||dir!==p.face)){
      g.input.x=dir;
      g.input.run=gap>160;
    }
    // Roll past crossed wings when free. Rock Armor can break them.
    if(d.counterActive&&g.currentGem()!=='earth'&&e.face===-dir){
      if(!p.move&&gap<=178){
        g.input.x=dir;
        g.command('dodge');
      }
      return;
    }
    if(gap<=169&&dir===p.face&&g.frame>=next){
      g.command('attack');
      next=g.frame+10;
    }
  };
}

function fight(gem,seed){
  const random=math.random;
  try{
    math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const g=new Glade({start:'skyscale',skyscaleArea:3,gem,gemTime:'standard',arrivalGrace:true});
    const d=g.ruins.emreldon,input=pilot(g,d);
    let frames=0;
    // Count real 60 Hz advances, including hit stop, from spawn to lethal
    // contact. The subsequent kneel and leaf fade have a separate clock.
    while(frames<2400&&g.p.hp>0&&d.e.hp>0){
      input();
      g.advance();
      frames++;
    }
    const form=g.currentGem(),hp=g.p.hp;
    for(let i=0;i<120&&!d.done&&d.e.hp===0;i++)g.advance();
    return {seconds:frames/60,form,hp,won:d.done&&!g.ruins.activeFight&&hp>0};
  }finally{math.random=random}
}

function benchmark(gem,count){
  const runs=Array.from({length:count},(_,i)=>fight(gem,(91713+Math.imul(i,2654435761))>>>0));
  const times=runs.map(r=>r.seconds).sort((a,b)=>a-b);
  const median=(times[Math.floor(count/2)]+times[Math.floor((count-1)/2)])/2;
  return {gem,median,min:times[0],max:times.at(-1),wins:runs.filter(r=>r.won&&r.form===gem).length,count};
}

module.exports={pilot,benchmark};
if(require.main===module){
  const count=Number(process.argv[2]??48);
  if(!Number.isSafeInteger(count)||count<1)throw Error('Expected a positive seed count');
  console.table(['normal','earth'].map(gem=>benchmark(gem,count)));
}
