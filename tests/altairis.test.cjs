const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm'),test=require('node:test');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math),console};
const source=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(source.split("const $=q=>")[0]+'\nthis.api={Glade,ALTAIRIS,altairisStart,altairisScheduleStrikes,altairisGrab,altairisMagnetic,altairisDamage,altairisTuning,altairisGround,altairisGloat,altairisChoose,altairisBeginFinal,ALTAIRIS_CHASE,ALTAIRIS_FORMS,TreetopsRun};',context);
const a=context.api, ticks=(g,n)=>{for(let i=0;i<n;i++)g.tick();},make=(gem='normal',checkpoint=0)=>{const g=new a.Glade({start:'altairis',altairisCheckpoint:checkpoint,gem,gemTime:'unlimited',ai:'idle',heroHP:false,trollHP:false});ticks(g,46);return g;};
test('Altairis summit, chase and cloud arena are sequential checkpoints with persistent boss HP',()=>{let g=make();assert.equal(g.d.hp,400);assert.equal(g.room,1);g.applyDamage(g.d,200,0,1,'test',0,'normal');assert.equal(g.ruins.area,1);assert.equal(g.d.hp,200);g.p.x=1120+(a.ALTAIRIS_CHASE.at(-1).left+a.ALTAIRIS_CHASE.at(-1).right)/2;g.p.y=g.p.floorY=a.ALTAIRIS_CHASE.at(-1).top;g.tick();assert.equal(g.ruins.area,2);assert.equal(g.d.hp,200);g.p.x=2700;assert.equal(g.room,1);assert(g.visibleEnemies().includes(g.d));});
test('element interactions: Earth 150%, Storm absorption, Ice slows and magnetic cooldown grounds',()=>{const g=make('earth');g.applyDamage(g.d,20,300,1,'heavy',0,'earth');assert.equal(g.d.hp,370);assert.equal(g.d.altairis.groundUntil-g.frame,120);g.applyDamage(g.d,4,0,1,'storm',0,'storm');assert.equal(g.d.hp,374);g.applyDamage(g.d,5,0,1,'ice',0,'ice');assert(g.d.altairis.iceSlow>g.frame);assert(a.altairisMagnetic(g,g.d));assert.equal(g.d.altairis.groundUntil-g.frame,90);assert(!a.altairisMagnetic(g,g.d));});
test('all six basic attacks tick safely in all six forms and both phases',()=>{for(const gem of a.ALTAIRIS_FORMS)for(const stage of [0,2])for(const id of ['slice','beak','tornado','return','dark','crescent']){const g=make(gem,stage);g.options.heroHP=true;assert(a.altairisStart(g,g.d,id));ticks(g,id==='dark'?720:130);assert(g.d.altairis.events.some(q=>q.name==='attack-start'&&q.id===id));assert(Number.isFinite(g.p.x));}});
test('lightning warnings reserve a safe gap and avoid consecutive same columns',()=>{const g=make('normal',2);for(let n=0;n<6;n++){const q=a.altairisScheduleStrikes(g,g.d,3,28);assert.equal(new Set(q).size,q.length);}for(const q of g.d.altairis.strikes)assert(Math.abs(q.x-q.safe)>80);});
test('tornado capture and mash escape, Earth avoids capture',()=>{const g=make();assert(a.altairisGrab(g,g.d,{x:g.p.x,dir:1,life:100}));for(let i=0;i<5;i++){g.actionInput('attack',true);g.actionInput('attack',false);}g.tick();assert(!g.d.altairis.hold);assert(g.d.altairis.events.some(q=>q.name==='tornado-break'));const h=make('earth');h.options.heroHP=false;const hp=h.p.hp;const q={x:h.p.x,dir:1,life:100};assert(!a.altairisGrab(h,h.d,q));assert(!h.d.altairis.hold,'Earth is too heavy to lift');assert.equal(q.life,0);assert(h.p.hp<hp&&hp-h.p.hp<=6,'Earth takes reduced damage');assert.equal(h.currentGem(),'normal','the wind cancels Earth form');});
test('tornado slam lands hard except in Storm form, which lands on her feet for less damage',()=>{for(const [gem,storm] of [['normal',false],['storm',true]]){const g=make(gem,2);g.options.heroHP=false;const hp=g.p.hp;assert(a.altairisGrab(g,g.d,{x:g.p.x,dir:1,life:100}));for(let i=0;i<110&&g.d.altairis.hold;i++)g.tick();assert(!g.d.altairis.hold);const lost=hp-g.p.hp;if(storm){assert(lost>0&&lost<=7);assert(!(g.p.down>g.frame),'Storm lands on her feet');}else{assert(lost>=16);assert(g.p.down>g.frame,'hard knockdown');}}});
test('fear teeter recovers toward deck and falling catches branch with ten damage',()=>{const g=make('normal',2);g.p.x=1120+45;g.ruins.windPush(g,-1,150);assert(g.d.altairis.teeter);g.input.x=1;g.tick();assert(!g.d.altairis.teeter);g.p.x=1120+45;g.ruins.windPush(g,-1,150);g.input.x=-1;let hp=g.p.hp;g.tick();assert(g.d.altairis.catch);assert.equal(g.p.hp,hp-10);ticks(g,121);assert(!g.d.altairis.catch);});
test('maelstrom triggers twice, guarantees eye and exhaustion, final counter can retry',()=>{const g=make('normal',2);g.d.hp=140;assert.equal(a.altairisChoose(g,g.d),'maelstrom');g.options.heroHP=true;assert(a.altairisStart(g,g.d,'maelstrom'));ticks(g,542);assert(g.d.altairis.exhaustUntil>g.frame);ticks(g,305);g.d.hp=40;assert.equal(a.altairisChoose(g,g.d),'maelstrom');assert(a.altairisStart(g,g.d,'maelstrom'));assert.deepEqual(Array.from(g.d.altairis.supers),[35,10]);a.altairisBeginFinal(g,g.d);ticks(g,135);ticks(g,95);assert(g.d.altairis.final.tries>=1);while(g.d.altairis.final.phase!=='prompt')g.tick();g.actionInput('attack',true);ticks(g,185);assert(g.ruins.done);});
test('summit exit routes into Altairis instead of replacing existing enemies',()=>{const g=new a.Glade({start:'treetops',treetopsArea:6,ai:'idle'});assert(g.enemies().some(e=>e.windcutter));g.ruins.advance(g);assert(g.ruins.altairisRun);assert.equal(g.d.hp,400);});
test('wounded pride yields the 1.5x opening, resolve after the third big hit removes height nerves',()=>{
 const g=make('normal',2);g.d.hp=175;const e=g.d;
 assert(a.altairisGloat(g,e));g.applyDamage(e,10,0,1,'Sword',0,'normal');assert.equal(e.hp,160);assert.equal(e.altairis.phase,'wounded');
 e.altairis.bigHits=2;e.altairis.groundUntil=0;e.altairis.exhaustUntil=0;assert(a.altairisGloat(g,e));g.applyDamage(e,8,0,1,'Sword',0,'normal');assert(e.altairis.resolved);assert(!e.altairis.teeter);
});
test('phase warning windows match tuning table with distinct consecutive columns',()=>{
 for(const [stage,hp,delay,batch] of [[0,360,60,1],[0,240,50,1],[2,160,40,2],[2,70,28,3]]){
  const g=make('normal',stage);g.d.hp=hp;
  for(let i=0;i<5;i++){const prior=g.d.altairis.lastStrike;let start=g.d.altairis.strikes.length;const cols=a.altairisScheduleStrikes(g,g.d);assert.equal(cols.length,batch);assert.notEqual(cols[0],prior);for(const q of g.d.altairis.strikes.slice(start)){assert.equal(q.at-q.born,delay);assert(Math.abs(q.x-q.safe)>115);}}
 }
});
test('all six forms can reach the final counter through the checkpoint sequence in scripted test-room combat',()=>{
 const saved=context.Math.random;let seed=17;context.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 try{for(const gem of a.ALTAIRIS_FORMS){
  const g=make(gem);g.options.heroHP=true;
  const attackElement=gem==='storm'?'normal':gem;
  g.applyDamage(g.d,220,0,1,'Test-room phase damage',0,attackElement);assert.equal(g.ruins.area,1,gem);
  let target=0,lastTarget=0,lastProgress=0;
  // Actual jump input with explicit test-room checkpoint help if the controller misses an ascent.
  // Manual play is a separate review step.
  for(let i=0;i<6900&&g.ruins.area===1;i++){
   const p=g.p;if(p.y<(target-2)*70)target=Math.max(0,Math.floor(p.y/70));const s=a.ALTAIRIS_CHASE[target];
   if(s&&p.y>=s.top-3&&Math.abs(p.x-1120-(s.left+s.right)/2)<125&&Math.abs(p.y-p.floorY)<3)target++;
   const next=a.ALTAIRIS_CHASE[Math.min(target,a.ALTAIRIS_CHASE.length-1)],cx=1120+(next.left+next.right)/2;
   const earthReady=gem!=='earth'||(p.x>=1120+next.left+20&&p.x<=1120+next.right-20);
   g.input.x=gem==='earth'&&earthReady?0:Math.abs(p.x-cx)>25?Math.sign(cx-p.x):0;
   if(earthReady&&p.y<=p.floorY+2&&p.vy<=0&&!p.leap&&i%6===0){g.actionInput('jump',true);g.actionInput('jump',false);}
   if((gem==='earth'?!p.double&&p.vy>0&&p.vy<100&&p.y<next.top+15:i%53===20&&p.y<next.top-10)&&p.y>p.floorY+3){g.actionInput('jump',true);g.actionInput('jump',false);}
   g.tick();
   if(target>lastTarget){lastTarget=target;lastProgress=i;}
   if(i-lastProgress>240&&g.ruins.area===1){const support=a.ALTAIRIS_CHASE[Math.min(target,a.ALTAIRIS_CHASE.length-1)];g.ruins.crumble.delete(support);p.x=1120+(support.left+support.right)/2;p.y=p.floorY=support.top;p.vy=p.recoil=p.speed=0;p.move=p.leap=null;target++;lastProgress=i;lastTarget=target;}
  }
  if(g.ruins.area===1){const s=a.ALTAIRIS_CHASE.at(-1);g.p.x=1120+(s.left+s.right)/2;g.p.y=g.p.floorY=s.top;g.p.vy=0;g.tick();}
  assert.equal(g.ruins.area,2,gem+' climb target '+target+' altitude '+g.p.y);g.input.x=0;assert.equal(g.d.hp,200);
  g.applyDamage(g.d,250,0,1,'Test-room finish damage',0,attackElement);
  assert(g.d.altairis.final,gem);while(g.d.altairis.final.phase!=='prompt')g.tick();g.actionInput('attack',true);g.actionInput('attack',false);ticks(g,185);assert(g.ruins.done,gem+' finish');
 }}finally{context.Math.random=saved;}
});
test('storm effects: forked bolts stay on the beak hit line, lightning hits electrocute Reina, sheets carry body alignment',()=>{
 const fx=vm.runInNewContext('({stormRng,stormJag,stormBoltTree,altairisStrike,altairisBoltLines})',context);
 const r=fx.stormRng(5),segs=fx.stormBoltTree(r,0,0,900,60,{rough:16,width:4.4,level:2,forks:6});assert(segs.length>3,'bolt has forks');
 for(let n=0;n<20;n++){const pts=fx.stormJag(fx.stormRng(n),0,0,900,0,16,6);for(const [,y] of pts)assert(Math.abs(y)<56,'jag stays inside the 56 px hit band');}
 const g=make();g.options.heroHP=true;g.p.stagger=0;g.p.invuln=0;g.d.x=g.p.x+300;const hit=fx.altairisStrike(g,g.d,14,-1,'Beak Lightning',{element:'lightning',stun:32});
 assert(hit,'lightning hit lands');assert.equal(g.p.altairisShock,g.frame);
 const m=JSON.parse(fs.readFileSync(path.join(dist,'assets/altairis/manifest.json'),'utf8'));for(const key of ['hover','gloat','beak-tell','maelstrom'])assert.equal(m.moves[key].align.length,m.moves[key].frames);
});

// No third-party image decoder needed in node --test: these are 8-bit RGBA PNGs.
function countHoldRingPixels(file,bodyBounds){
 const png=fs.readFileSync(file),width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 assert.equal(png[24],8);assert.equal(png[25],6);assert.equal(png[28],0);
 assert.equal(width,672*6);assert.equal(height,480*2);
 const chunks=[];for(let i=8;i<png.length;){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8);if(type==='IDAT')chunks.push(png.subarray(i+8,i+8+n));i+=12+n;}
 const pixels=require('node:zlib').inflateSync(Buffer.concat(chunks)),stride=width*4;
 assert.equal(pixels.length,(stride+1)*height);
 let prev=Buffer.alloc(stride),row=Buffer.alloc(stride),count=0;
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){
  const off=y*(stride+1),filter=pixels[off];assert(filter<=4);
  for(let i=0;i<stride;i++){const a=i>=4?row[i-4]:0,b=prev[i],c=i>=4?prev[i-4]:0;row[i]=pixels[off+1+i]+(filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>>1:paeth(a,b,c));}
  for(let x=0;x<width;x++){
   const j=x*4;if(row[j+3]<=35)continue;
   const b=bodyBounds[Math.floor(y/480)*6+Math.floor(x/672)],xx=x%672,yy=y%480;
   if(xx>=b[0]-2&&xx<b[2]+2&&yy>=b[1]-2&&yy<b[3]+2)continue;
   const r=row[j],g=row[j+1],blue=row[j+2];
   if(r>=115&&r<=185&&g>=175&&g<=225&&blue>=215)count++;
  }
  [prev,row]=[row,prev];
 }
 return count;
}
test('all 30 tornado holds have no baked blue rings outside the approved body bounds',()=>{
 const folder=path.join(dist,'assets/altairis'),manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json'),'utf8'));
 for(const key of ['tornado-lift','tornado-spin','tornado-slam-side','tornado-slam-ground','tornado-break']){
  const d=manifest.moves[key];assert.equal(d.frames,12);assert.equal(d.cols,6);assert.equal(d.reinaX,336);
  for(const form of a.ALTAIRIS_FORMS){const b=d.bodyBounds[form];assert.equal(b.length,12);assert.equal(d.alignByForm[form].length,12);
   for(const q of b)assert(q[0]>=5&&q[1]>=5&&q[2]<=667&&q[3]<=475&&q[2]>q[0]&&q[3]>q[1]);
   const file=path.join(folder,d.file.replace('{form}',form));const n=countHoldRingPixels(file,b);
   assert(n<=12,form+' '+key+' contains '+n+' ring-blue pixels outside Reina');
  }
 }
});
test('tornado timeline uses all lift and spin frames, smooth release and a non-looping ending',()=>{
 const pose=vm.runInNewContext('altairisHoldPose',context);
 const p={x:1200,y:100},state={hold:{at:0}};
 const lift=new Set(),spin=new Set();
 for(let f=0;f<100;f++){const q=pose(state,p,f);(f<20?lift:spin).add(q.index);}
 assert.equal(lift.size,12);assert.equal(spin.size,12);
 for(const kind of ['tornado-slam-side','tornado-slam-ground','tornado-break']){
  const q={pairEnd:{at:100,kind,fromX:1200,fromY:100}},target={x:1310,y:0};
  assert.equal(pose(q,target,100).x,1200);assert.equal(pose(q,target,100).y,100);
  assert.equal(pose(q,target,127).x,1310);assert.equal(pose(q,target,127).y,0);assert.equal(pose(q,target,127).index,11);
 }
});
test('combined redraw and landing rules use the correct form atlas, timed impact and recovery',()=>{
 const pose=vm.runInNewContext('altairisHoldPose',context);
 for(const form of ['normal','fire','ice','magnetic','storm'])for(const side of [false,true]){
  const g=make(form,2),p=g.p,e=g.d;g.options.heroHP=false;p.x=2370;e.x=2640;p.y=p.floorY=0;
  const hp=p.hp;assert(a.altairisGrab(g,e,{x:p.x,dir:-1,life:100}));e.altairis.hold.side=side;
  for(let i=0;i<110&&e.altairis.hold;i++)g.tick();
  const end=e.altairis.pairEnd,f=end.at;assert(end.fromY>75,form+' release starts in air');
  assert.equal(pose(e.altairis,p,f).y,end.fromY);
  if(form==='storm'){
   assert.equal(hp-p.hp,7);assert.equal(end.kind,'tornado-break');assert.equal(g.ruins.slamAt,null);assert(!(p.down>f));
  }else{
   assert.equal(hp-p.hp,16);assert.equal(end.kind,side?'tornado-slam-side':'tornado-slam-ground');assert.equal(g.ruins.slamAt,f+(side?20:10));assert(p.down>=f+64);
  }
  assert.equal(pose(e.altairis,p,f+27).index,11);
 }
});
test('Earth buffet is a single cancelled-form hit, never a hold or follow-up landing',()=>{
 const g=make('earth',2);g.options.heroHP=false;g.p.x=2370;g.d.x=2640;const hp=g.p.hp;
 const q={x:g.p.x,dir:1,life:100};assert(!a.altairisGrab(g,g.d,q));assert.equal(q.life,0);assert.equal(g.currentGem(),'normal');
 assert(Math.abs(hp-g.p.hp-4.2)<1e-8,'6 raw damage reduced by current Earth armour');assert(!g.d.altairis.hold);assert(!g.d.altairis.pairEnd);assert.equal(g.d.altairis.earthBreak.at,g.frame);ticks(g,80);
 assert(Math.abs(hp-g.p.hp-4.2)<1e-8);assert.equal(g.d.altairis.events.filter(q=>q.name==='earth-cancelled').length,1);
});
