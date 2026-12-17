const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {createCanvas,Image}=require('@napi-rs/canvas');
const output=path.resolve(process.argv[2]||'underwater-game-speed-review');fs.mkdirSync(output,{recursive:true});const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),manifest=JSON.parse(fs.readFileSync(path.join(dist,'assets/reina/underwater/manifest.json'),'utf8'));
const context={Math:Object.create(Math),console,document:{createElement(n){assert.equal(n,'canvas');return createCanvas(1,1);}},Image:class extends Image{set src(v){super.src=fs.readFileSync(path.join(dist,v));}},fetch:async src=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dist,src),'utf8'))})};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src.split("const $=q=>")[0]+'\nthis.api={Glade,paint,loadUnderwaterArt,loadSunmirrorArt,SUNMIRROR_ART,PIRANHA_ART,UNDERWATER,underwaterAtlasFrame};',context);
const api=context.api,u=api.UNDERWATER;
(async()=>{
 await Promise.all([api.loadUnderwaterArt(),api.loadSunmirrorArt()]);assert(api.SUNMIRROR_ART.ready&&api.PIRANHA_ART.ready);
 const cvs=[createCanvas(1120,630),createCanvas(1120,630)],out=createCanvas(1280,480),ctx=out.getContext('2d');
 const dir=path.join(output,'frames');fs.mkdirSync(dir,{recursive:true});let frame=0;const trace=[],coverage={};
 function setup(face,y=375){const g=new api.Glade({start:'lake-dive',lakeDiveArea:1,gem:'normal',ai:'live',heroHP:false}),p=g.underwaterTest;p.x=1580;p.y=y;p.vx=p.vy=0;p.face=face;p.swimFacing=face;p.transition=null;p.cameraX=p.x-560;p.enemies=[];p.wet=true;p.wall.broken=true;p.resetSwimPosture();return {g,p,face};}
 let states;function reset(y){states=[setup(1,y),setup(-1,y)];}
 function each(f){for(const s of states)f(s)}
 function capture(label){
  for(let j=0;j<2;j++){const s=states[j],p=s.p;api.paint(cvs[j].getContext('2d'),s.g);
   const center=p.x-p.cameraX, sx=Math.max(0,Math.min(1120-610,center-305)),sy=Math.max(0,Math.min(630-420,p.y-210));ctx.drawImage(cvs[j],sx,sy,610,420,640*j,40,640,440);
   const pose=p.pose,d=manifest.moves[pose.name];assert(d,pose.name);
   const i=api.underwaterAtlasFrame(pose,d),id=pose.name==='tread'?'idle':pose.name,key=s.face+':'+id;
   (coverage[key]??=new Set()).add(i);
   ctx.fillStyle='#102e3e';ctx.fillRect(j*640,0,640,40);ctx.font='bold 19px sans-serif';ctx.fillStyle='#e7fbff';ctx.fillText((s.face===1?'Right':'Left')+'  •  '+label+'  |  '+pose.name+' '+(i+1)+'/'+d.frames,j*640+10,25);
   trace.push({frame,side:s.face,label,pose:pose.name,age:pose.age,drawing:i,phase:pose.phase??null,swordOut:p.swordOut,face:p.face,projectiles:p.shots.length});
  }
  ctx.fillStyle='#e7fbff';ctx.fillRect(639,0,2,480);
  fs.writeFileSync(path.join(dir,'frame-'+String(frame++).padStart(5,'0')+'.jpg'),out.toBuffer('image/jpeg',86));
 }
 function ticks(n,label){for(let i=0;i<n;i++){each(({g})=>g.tick());capture(label)}}
 function advance(n){for(let i=0;i<n;i++)each(({g})=>g.tick())}
 function until(fn,label,max=180){for(let n=0;n<max;n++){if(states.every(fn))return;n===0&&console.log('wait',label);ticks(1,label);}throw Error('unreached '+label+' '+states.map(s=>JSON.stringify(s.p.pose)))}
 function input(x,y=0){each(s=>{s.g.input.x=x*s.face;s.g.input.y=y;})}
 reset();ticks(96,'Idle / tread');console.log('idle',frame);
 reset();input(1);ticks(91,'Breaststroke');input(0);ticks(95,'Stop / posture');console.log('swim',frame);
 reset(410);input(1,-1);ticks(105,'Upward bend / swim');input(1,0);ticks(85,'Reverse upward bend');console.log('up',frame);
 reset(300);input(1,1);ticks(105,'Downward bend / swim');input(1,0);ticks(85,'Reverse downward bend');console.log('down',frame);
 reset();input(1);ticks(76,'Swim approach');input(-1);ticks(100,'Physical reversal');console.log('turn',frame);
 reset();input(1);each(s=>s.p.action('jump',true));ticks(2,'Stroke input');each(s=>s.p.action('jump',false));until(s=>s.p.pose.name==='stroke','Stroke preparation');ticks(13,'Stroke');console.log('stroke',frame);
 reset();input(1);each(s=>s.p.action('jump',true));until(s=>s.p.pose.phase==='charge','Surge preparation');ticks(24,'Surge charge');each(s=>s.p.action('jump',false));until(s=>s.p.pose.phase==='release','Surge release');ticks(41,'Surge release / glide');console.log('surge',frame);
 reset(295);each(s=>{s.p.wet=false;s.p.enter()});capture('Dive entry');ticks(23,'Dive entry');console.log('entry',frame);
 reset(270);each(s=>{s.p.x=s.face===1?s.p.zone.x1-25:s.p.zone.x0+45;s.p.cameraX=Math.max(0,s.p.x-560);s.p.y=s.p.zone.surface+u.bodyHalf-8;s.p.exit();assert.equal(s.p.pose.name,'exit')});capture('Surface exit');ticks(23,'Surface exit');console.log('exit',frame);
 reset();each(s=>{assert(s.p.begin('combo'));s.p.action('attack',true);s.p.action('attack',false);s.p.action('attack',true);s.p.action('attack',false)});ticks(u.drawFrames+72,'Draw and three-hit combo');ticks(96,'Drawn ready');each(s=>s.p.startSheathe(s.p.frame+1));ticks(6,'Sheathe');console.log('combo',frame);
 for(const name of ['rising','palm','shot','power','dart','sway','spin','twister']){
  const variants=['palm','shot','power','dart','sway'].includes(name)?[false,true]:[true];
  for(const drawn of variants){reset();each(s=>{s.p.swordOut=drawn;s.p.readySince=s.p.frame; if(name==='dart'||name==='twister')s.g.input.x=s.face;assert(s.p.begin(name));s.g.input.x=0;});
   let def=u.moves[name];ticks(def.windup+def.active+def.recover,name+(drawn?' • sword out':' • sheathed'));
   if(name==='shot'||name==='power')ticks(24,'Arrow flight');console.log(name,drawn,frame);
  }
 }
 for(const drawn of [false,true]){
  reset();each(s=>{s.p.swordOut=drawn;assert(s.p.takeHit({x:s.p.x+s.face*65,y:s.p.y}));});capture('Hurt • '+(drawn?'drawn':'sheathed'));ticks(u.hurtFrames+u.knockbackFrames-1,'Hurt / knockback');console.log('hurt',drawn,frame);
  for(const front of [true,false]){reset();each(s=>{s.p.swordOut=drawn;s.g.p.hp=1;assert(s.p.takeHit({x:s.p.x+s.face*(front?-65:65),y:s.p.y}));});capture('Knockout '+(front?'front':'back'));ticks(u.koFade-1,'Knockout '+(front?'front':'back')+' • '+(drawn?'drawn':'sheathed'));console.log('KO',front,drawn,frame);}
 }
 const summary={};for(const [k,v] of Object.entries(coverage))summary[k]=[...v].sort((a,b)=>a-b);
 fs.writeFileSync(path.join(output,'playback-trace.json'),JSON.stringify({frames:frame,hz:60,coverage:summary,trace}));
 const missing=[];for(const [n,d] of Object.entries(manifest.moves))if(n!=='tread')for(const side of [1,-1]){const s=coverage[side+':'+n]||new Set();if(s.size!==d.frames)missing.push({side,name:n,expected:d.frames,seen:[...s]});}
 console.log('Coverage gaps',JSON.stringify(missing));console.log('PASS',frame,'60 Hz simulation frames / side',Object.keys(coverage).length,'sheet-directions');if(missing.length)process.exitCode=2;
})().catch(e=>{console.error(e);process.exit(1)});
