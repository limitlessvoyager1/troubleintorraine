// Optional QA capture. Requires @napi-rs/canvas and ffmpeg; no game code is
// replaced. Usage: node tools/record-jack-route.cjs ../Jack-Taylor-Factory-Route.mp4 23
// Focused attack fixtures: append --effects for taser/laser, or --drone-qa
// for drone commands, --finale-qa for healing/escape, or --special-qa for EMP/wrist counter, or --missile-qa for missile return/interception.
const fs=require('fs'),path=require('path'),vm=require('vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {spawn}=require('child_process'),{once}=require('events');
const {playerPolicy,routeInput}=require('./playtest-jack.cjs');
async function record(){
 const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const code=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
 const ctx={console,Math:Object.create(Math),document:{createElement:()=>createCanvas(1,1)}};
 vm.createContext(ctx);
 vm.runInContext(code+'\nthis.api={Glade,paint,art,ASSETS,JACK_MANIFESTS,jackBegin,ruinsWorld};',ctx);
 const {Glade,paint,art,ASSETS,JACK_MANIFESTS,jackBegin,ruinsWorld}=ctx.api;
 for(const [key,folder] of [['jackTaylor','jack-taylor'],['jackDrone','jack-drone']])
  JACK_MANIFESTS[key]=JSON.parse(fs.readFileSync(path.join(dist,'assets',folder,'manifest.json')));
 for(const group of Object.keys(ASSETS))art[group]={};
 for(const group of ['jackTaylor','jackDrone','factory','background','normal','magnetic','clockwork',...(process.argv.includes('--special-qa')?['storm']:[])]){
  const defs=ASSETS[group],target=art[group];
  for(const [key,def] of Object.entries(defs)){
   if(def.alias||!def.src)continue;
   const f=def.src.replace(/^\.\//,'');
   const bytes=f.startsWith('data:')?Buffer.from(f.split(',')[1],'base64'):
    f.endsWith('.b64')?Buffer.from(fs.readFileSync(path.join(dist,f),'utf8').trim(),'base64'):fs.readFileSync(path.join(dist,f));
   target[key]={...def,image:await loadImage(bytes)};
  }
  for(const [key,def] of Object.entries(defs))if(def.alias)target[key]=target[def.alias];
 }
 const output=path.resolve(process.argv[2]??'Jack-Taylor-Factory-Route.mp4'),seed=Number(process.argv[3]??23);
 let rng=seed;
 const gameRandom=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 ctx.Math.random=gameRandom;
 const missileQA=process.argv.includes('--missile-qa'),droneQA=process.argv.includes('--drone-qa'),finaleQA=process.argv.includes('--finale-qa'),specialQA=process.argv.includes('--special-qa'),effects=process.argv.includes('--effects')||droneQA||finaleQA||specialQA||missileQA,fps=effects?60:20;
 let g=new Glade({start:'factory',factoryArea:effects?15:9,gem:'normal',gemTime:'normal',ai:'live',heroHP:false,trollHP:false});
 const state={dodges:0,jumps:0};
 const canvas=createCanvas(1120,630),c=canvas.getContext('2d');
 const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1120x630','-r',String(fps),'-i','pipe:0','-vf','scale=960:540','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit']});
 let frames=0,entryFrame=null,entryHP=null,defeatFrame=null,label='Factory route QA · scripted inputs · real speed';
 const render=async(i)=>{
  // Rendering particles may use randomness; keep it separate from the AI RNG.
  let visualSeed=(i+1)*731;
  ctx.Math.random=()=>{visualSeed=(Math.imul(visualSeed,1664525)+1013904223)>>>0;return visualSeed/4294967296;};
  paint(c,g);ctx.Math.random=gameRandom;
  c.save();c.font='bold 12px sans-serif';c.fillStyle='#141b22d9';c.fillRect(22,514,Math.max(290,c.measureText(label).width+28),25);c.fillStyle='#fff4e8';c.font='bold 12px sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(label,32,531);c.restore();
  if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');
  frames++;
 };
 try{
  if(effects){
   const cases=missileQA?[
    {name:'Missile return · Magnetic capture facing right',id:'missiles',gem:'magnetic',jack:735,face:-1,hero:290,y:0,catchMissiles:true,hp:100,jackHP:480,frames:230},
    {name:'Missile return · Magnetic capture facing left',id:'missiles',gem:'magnetic',jack:305,face:1,hero:745,y:0,catchMissiles:true,hp:100,jackHP:480,frames:230},
    {name:'Missile interception · Normal sword',id:'missiles',jack:735,face:-1,hero:290,y:0,cutMissiles:true,hp:100,frames:200},
    {name:'Missile impact · normal contact',id:'missiles',jack:305,face:1,hero:745,y:0,hp:80,frames:190}
   ]:specialQA?[
    {name:'EMP · Magnetic cancel on contact',id:'emp',gem:'magnetic',jack:450,face:1,hero:680,y:0,expected:'normal',hp:96,frames:180},
    {name:'EMP · Storm jump clears the wave',id:'emp',gem:'storm',jack:700,face:-1,hero:440,y:0,empJump:true,expected:'storm',hp:100,frames:180},
    {name:'EMP · outside the 400 px radius',id:'emp',gem:'magnetic',jack:410,face:1,hero:950,y:0,expected:'magnetic',hp:100,frames:150},
    {name:'EMP · raised dock pulse, lower floor safe',id:'emp',gem:'magnetic',jack:940,face:-1,hero:680,y:0,jackY:90,expected:'magnetic',hp:100,frames:180},
    {name:'Wrist counter · right-facing single shot',id:'counter',jack:440,face:1,hero:630,y:0,hp:92,frames:150},
    {name:'Wrist counter · left-facing single shot',id:'counter',jack:680,face:-1,hero:490,y:0,hp:92,frames:150},
    {name:'Wrist counter · evade by cartwheel',id:'counter',jack:660,face:-1,hero:540,y:0,roll:true,hp:100,frames:150}
   ]:finaleQA?[
    {name:'Healing ray · arrow fizzles, full heal',id:'heal',jack:720,face:-1,hero:270,y:0,arrow:true,frames:240},
    {name:'Healing ray · sword interrupts it',id:'heal',jack:660,face:-1,hero:555,y:0,interrupt:true,frames:190},
    {name:'Defeat and escape · right-facing',id:'defeat',jack:660,face:1,hero:550,y:0,frames:265},
    {name:'Defeat and escape · left-facing',id:'defeat',jack:500,face:-1,hero:610,y:0,frames:265},
    {name:'Dock escape · previously disabled drone',id:'defeat',jack:980,face:1,hero:900,y:90,jackY:90,down:true,frames:265}
   ]:droneQA?[
    {name:'Missiles · right-facing · two release beats',id:'missiles',jack:405,face:1,hero:805,y:0,frames:180},
    {name:'Missiles · left-facing · two release beats',id:'missiles',jack:720,face:-1,hero:320,y:0,frames:180},
    {name:'Lasers · countdown, volley, retraction',id:'lasers',jack:700,face:-1,hero:400,y:0,run:true,frames:210},
    {name:'Overdrive · three lock-ons, then drone down',id:'overdrive',jack:480,face:1,hero:800,y:0,frames:390},
    {name:'Flamethrower · nozzle opens, sweeps and retracts',id:'flame',jack:720,face:-1,hero:480,y:0,frames:240},
    {name:'Healing ray · weapon stays stowed on command',id:'heal',jack:720,face:-1,hero:270,y:0,frames:240}
   ]:[
    {name:'Ground taser · right-facing · damage after landing',id:'taser',jack:405,face:1,hero:660,y:0},
    {name:'Ground taser · left-facing · jump avoidance',id:'taser',jack:660,face:-1,hero:420,y:0,jump:true},
    {name:'Taser under dock · lower surface only',id:'taser',jack:660,face:1,hero:940,y:0},
    {name:'Taser on dock · prongs stay on platform',id:'taser',jack:660,face:1,hero:940,y:90},
    {name:'Laser barrage · fixed hit boundary / countdown',id:'lasers',jack:700,face:-1,hero:400,y:0,run:true}
   ];
   for(const scene of cases){
    g=new Glade({start:'factory',factoryArea:15,gem:scene.gem??'normal',gemTime:'unlimited',ai:'live',heroHP:false,trollHP:false});
    g.actionInput('attack',true);g.actionInput('attack',false);
    g.ruins.protected=0;
    const e=g.d;e.x=ruinsWorld(scene.jack);e.face=scene.face;e.jack.phase=scene.id==='overdrive'?3:2;e.jack.next=g.frame+100000;
    if(specialQA||missileQA)e.hp=500;
    if(scene.id==='overdrive')e.hp=250;
    if(scene.id==='heal')e.hp=400;
    if(scene.jackY)e.y=e.floorY=scene.jackY;
    Object.assign(g.p,{x:ruinsWorld(scene.hero),y:scene.y,floorY:scene.y,face:Math.sign(e.x-ruinsWorld(scene.hero)),vy:0,recoil:0,speed:0,transform:null,move:null});
    label='Focused game QA · '+scene.name;
    if(scene.down){
     const d=e.jack.drone;d.x=e.x-30;d.y=e.y+150;
     g.applyDamage(d,60,0,1,'Arrow',0,'normal',0,null);
     g.options.ai='idle';for(let j=0;j<36;j++)g.tick();g.options.ai='live';
    }
    const tap=key=>{g.actionInput(key,true);g.actionInput(key,false);};
    let m=null,catches=0,cuts=0,cutAt=-Infinity;
    if(scene.id==='defeat'){e.jack.phase=3;e.hp=1;tap('attack');}else m=jackBegin(g,e,scene.id);
    for(let i=0;i<(scene.frames??240);i++){
     if(scene.catchMissiles){
      const q=e.jack.missiles.find(q=>!q.returned&&Math.hypot(q.x-g.p.x,q.y-g.p.y-90)<280);
      if(q&&!e.jack.missiles.some(q=>q.capture)){tap('unique');if(q.returned)catches++;}
     }
     if(scene.cutMissiles&&!g.p.move&&i-cutAt>16){
      const q=e.jack.missiles.find(q=>!q.returned&&Math.hypot(q.x-g.p.x,q.y-g.p.y-80)<175);
      if(q){tap('attack');cutAt=i;}
     }
     if(scene.empJump&&m.stage==='tell'&&g.frame-m.at===25)tap('jump');
     if(scene.roll&&i===0){g.input.x=-scene.face;tap('dodge');}
     if(scene.roll&&i===30)g.input.x=0;
     if(scene.arrow&&m.stage==='active'&&g.frame-m.at===18)tap('arrowTrigger');
     if(scene.interrupt&&m.stage==='active'&&g.frame-m.at===35)tap('attack');
     if(scene.jump&&m.stage==='active'&&g.frame-m.at===4){g.input.x=-1;g.input.run=true;g.actionInput('jump',true);g.actionInput('jump',false);}
     if(scene.run&&m.stage==='active'&&g.frame-m.at===12){g.input.x=-1;g.input.run=true;}
     if((scene.jump||scene.run)&&i>150){g.input.x=0;g.input.run=false;}
     g.tick();
     if(scene.cutMissiles)cuts+=e.jack.effects.filter(q=>q.id==='missileBurst'&&q.color==='#fff0ad'&&q.at===g.frame).length;
     await render(frames);
    }
    console.log(scene.name,'Reina HP',g.p.hp,'Jack HP',e.hp,'Drone HP',e.jack.drone.hp,'escaped',e.jack.escaped);
    if(scene.id==='defeat'&&!e.jack.escaped)throw Error(scene.name+' did not finish');
    if(scene.interrupt&&e.hp>=670)throw Error('Healing interruption failed');
    if(scene.expected&&g.currentGem()!==scene.expected)throw Error(scene.name+' form mismatch: '+g.currentGem());
    if(scene.hp!==undefined&&g.p.hp!==scene.hp)throw Error(scene.name+' HP mismatch: '+g.p.hp);
    if(specialQA)console.log('Result',g.currentGem(),g.p.hp);
    if(scene.jackHP!==undefined&&e.hp!==scene.jackHP)throw Error(scene.name+' boss HP mismatch: '+e.hp);
    if(scene.catchMissiles&&catches!==2)throw Error(scene.name+' failed to return both missiles');
    if(scene.cutMissiles&&cuts!==2)throw Error(scene.name+' did not intercept both missiles with the sword');
    if(missileQA)console.log('Missiles caught:',catches,'cut:',cuts);
   }
   console.log(JSON.stringify({mode:missileQA?'missile-qa':specialQA?'special-qa':finaleQA?'finale-qa':droneQA?'drone-qa':'effects',frames,fps,seconds:frames/fps}));
  }else{
  for(let i=0;i<60*360;i++){
   if(g.ruins.area===9||g.d.jack?.escaped)routeInput(g);else if(g.ruins.area===15)playerPolicy(g,state);
   g.tick();
   if(g.ruins.area===15&&entryFrame===null){entryFrame=g.frame;entryHP=g.p.hp;console.log('Entered Yard',entryFrame/60,entryHP);}
   if(g.d.jack?.escaped&&defeatFrame===null){defeatFrame=g.frame;console.log('Boss cleared',(defeatFrame-entryFrame)/60,g.p.hp);}
   if(i%3===0)await render(i);
   if(i%1800===0)console.log('At',g.frame/60,'area',g.ruins.area,'Reina',g.p.hp,'Jack',g.d.jack?g.d.hp:'—');
   if(g.p.hp<=0||g.ruins.area===10)break;
  }
  for(let i=0;i<20;i++)await render(g.frame+i);
  console.log(JSON.stringify({seed,area:g.ruins.area,entryHP,reina:g.p.hp,fightSeconds:(defeatFrame-entryFrame)/60,totalSeconds:g.frame/60,frames}));
  }
 }finally{ff.stdin.end();const [exit]=await once(ff,'exit');if(exit)throw Error('ffmpeg '+exit);}
 if(!effects&&(g.ruins.area!==10||g.p.hp<=0))throw Error('Route did not clear');
 console.log('Recorded',output);
}
record().catch(e=>{console.error(e);process.exitCode=1;});
