// Inject only in tests after loading the game scripts. No level registration.
function earthTrial(form='normal',seed=7,delay=form==='storm'?26:37,options={}){
  const g=new Glade({start:'arena',factions:false,ai:'idle',gem:form});
  const p=g.p,events=[];
  g.gem={...g.gem,type:form,begun:0,limit:form==='normal'?0:1800};
  p.x=W+165;p.face=1;
  const golem=g.earthGolem=new EarthGolem(g,W+790,{
    random:()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),
    onEvent:(name,value)=>events.push([g.frame,name,value]),...options
  });
  let next=0;
  function step(){
    const f=g.frame,h=golem,dir=Math.sign(h.e.x-p.x)||p.face,d=Math.abs(h.dx);
    g.input.x=0;g.input.guard=false;g.input.run=false;
    if(p.hp&&h.e.hp&&!p.move&&p.down<=f&&p.stagger<=f&&p.y<=0){
      const remaining=h.state==='tell'?EARTH_GOLEM[h.attack].tell-h.age:Infinity;
      if(h.state==='run'&&d<=256||remaining<=9&&h.attack!=='crash'&&d<=305){
        g.input.x=dir;g.playerMove('dodge');
      }else if(h.state==='combo')g.input.guard=true;
      else if(d>165||p.face!==dir){g.input.x=dir;g.input.run=d>238}
      else if(f>=next&&g.playerMove('combo'))next=f+delay;
    }
    g.tick();
  }
  return {g,p,golem,events,step};
}
