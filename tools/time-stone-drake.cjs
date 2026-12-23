// 60 Hz real game ticks, including hit stop. Unlimited HP isolates damage output.
const {Glade,math}=require('../tests/stone-drake-fixture.cjs');
for(const gem of ['normal','storm']){
 const times=[];
 for(let seed=1;seed<=7;seed++){
  let state=seed;
  math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const g=new Glade({start:'skyscale',skyscaleArea:4,gem,gemTime:'unlimited',heroHP:true});
  const r=g.ruins,d=r.drake,p=g.p;r.gustAt=Infinity;

  let frame=0;
  for(;frame<3600&&d.e.hp;frame++){
   const dir=Math.sign(d.x-p.x);
   g.input.x=d.distance>264||p.face!==dir?dir:0;
   if(frame%8===0&&d.distance<310)g.command('attack');
   g.tick();
  }
  times.push(+(frame/60).toFixed(2));
 }
 console.log(gem,times,'median',times.sort((a,b)=>a-b)[3]);
}
