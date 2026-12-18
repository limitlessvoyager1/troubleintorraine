const canopyLedge=(left,right,top,trunk,style='branch')=>({
 ...ruinsStone(left,right,top,'branch',top-22),trunk,style
});

// Artwork contact points are measured on an 800 × 450 reference frame.
const canopyArtScale=1.4;
function paintedCanopy(base,landings){
 return {
  plateBase:base*canopyArtScale,
  stone:landings.map(([style,...points])=>{
   const profile=points.map(([x,y])=>[x*canopyArtScale,(base-y)*canopyArtScale]);
   const [left,top]=profile[0],[right]=profile.at(-1);
   return {...canopyLedge(left,right,top,null,style),profile};
  })
 };
}

const TREETOPS_AREAS=[
 {name:'Canopy Approach',kestrel:738,trunks:[31,1085],winds:[[0,1]],
  ...paintedCanopy(245,[
   ['bridge',[0,251],[52,244],[90,240],[168,239],[225,239],[273,242],[300,246],
    [370,249],[444,249],[509,246],[549,244],[570,239],[669,235],[708,233],
    [735,223],[770,215],[800,213]]
  ])
 },
 {name:'Trunk Ascent',trunks:[647],winds:[[0,150],[-1,175],[0,130],[-1,165]],
  ...paintedCanopy(325,[
   ['branch',[22,327],[52,324],[116,324],[162,323],[189,302],[206,295],[278,293],[324,290],[343,286]],
   ['deck',[248,217],[277,213],[353,214],[373,214]],
   ['deck',[329,253],[355,250],[470,250],[482,251]],
   ['branch',[479,219],[512,217],[567,215],[598,215],[616,212]],
   ['deck',[610,193],[644,191],[701,191],[739,187],[771,180],[800,162]]
  ])
 },
 {name:'Crown Crossing',trunks:[57,1063],winds:[[0,138],[1,165],[0,137],[1,180]],
  ...paintedCanopy(245,[
   ['branch',[29,245],[159,245],[180,249],[209,243],[244,245],[290,250],[327,246],[369,245]],
   ['branch',[426,241],[445,239],[480,235],[520,236],[558,232],[601,227],[634,220],[654,214]],
   ['deck',[649,205],[673,204],[759,204],[775,203]]
  ])
 },
 {name:'Sunspire Bough',plate:5,kestrel:895,trunks:[130,1047],winds:[[0,62],[1,175],[0,96],[-1,120]],
  ...paintedCanopy(317,[['branch',[0,317],[180,318],[390,316],[610,318],[800,317]]])
 },
 {name:'Orchid Falls',plate:6,trunks:[110,998],winds:[[0,98],[1,149],[0,136],[-1,106]],
  ...paintedCanopy(343,[['branch',[0,343],[240,343],[376,346]],['branch',[469,346],[630,343],[800,343]]])
 },
 {name:'Lantern Village',plate:7,kestrel:660,kestrelPair:915,trunks:[228,982],winds:[[0,77],[-1,165],[0,90],[1,138]],
  ...paintedCanopy(344,[['deck',[0,344],[800,344]]])
 },
 {name:'Windswept Summit',plate:4,kestrel:690,kestrelPair:1047,windcutter:915,trunks:[26,276,589,879,1102],winds:[[0,135],[-1,140],[0,130],[1,160],[0,126],[1,125],[0,130],[-1,155]],stone:[
  canopyLedge(0,155,0,26),canopyLedge(213,302,45,276),
  canopyLedge(272,419,102,276,'deck'),canopyLedge(477,622,150,589),
  canopyLedge(588,735,207,589,'deck'),canopyLedge(798,908,256,879),
  canopyLedge(876,974,306,879,'deck'),canopyLedge(1030,1120,355,1102)
 ]}
].map((area,index)=>({...area,screen:index+1,exit:Infinity}));

const TREETOPS_CROWN_KESTREL=760;

const TREETOPS_ART=Object.fromEntries([
 ...TREETOPS_AREAS.map((a,i)=>[i,'treetops-sky-'+(a.plate??i+1)]),
 ['trunk','treetops-trunk'],['branch','treetops-branch']
].map(([key,file])=>[key,{src:'assets/'+file+'.webp'}]));

function treetopsWind(area,elapsed){
 const cycle=area.winds.reduce((total,[,duration])=>total+duration,0);
 let age=Math.max(0,elapsed)%cycle;
 for(const [direction,duration] of area.winds){
  if(age<duration){
   const ease=direction?Math.min(1,age/22,(duration-age)/22):0;
   return {direction,strength:direction*ease};
  }
  age-=duration;
 }
}

function treetopsSupport(g,p){
 const x=ruinsLocal(p.x);
 return g.ruins.areaInfo.stone.find(s=>x>=s.left&&x<=s.right&&Math.abs(g.ruins.ledgeTop(s,x)-p.y)<1);
}

class TreetopsRun extends RuinsRun {
 get treetops(){return true;}
 get areas(){return TREETOPS_AREAS;}
 enter(g,index,entryX=72){
  super.enter(g,index,entryX);
  this.windStart=g.frame;
  this.leafDrift=0;
  this.wind=treetopsWind(this.areaInfo,0);
  this.cameraY=0;
  const surface=this.areaInfo.stone.find(s=>entryX>=s.left&&entryX<=s.right)??this.areaInfo.stone[0];
  const height=this.ledgeTop(surface,entryX);
  g.p.y=g.p.floorY=this.entry.y=this.safe.y=height;
  g.p.terrorHurt=null;
  const factions=g.options.factions!==false;
  // Crown Crossing gets a Treetops Kestrel while the Terror-dactyl waits in the Factions category.
  const kestrel=this.areaInfo.kestrel??(index===2&&!factions?TREETOPS_CROWN_KESTREL:undefined);
  if(kestrel!==undefined){
   g.d=makeTreetopsKestrel(g,ruinsWorld(kestrel));
   g.d.y+=this.kestrelPlatformFloor(g.d.x,g.d.y);
   if(this.areaInfo.kestrelPair!==undefined){const e=makeTreetopsKestrel(g,ruinsWorld(this.areaInfo.kestrelPair));e.y+=this.kestrelPlatformFloor(e.x,e.y);g.extraJackets.push(e);}
  }
  if(this.areaInfo.windcutter!==undefined){const e=makeWindcutter(g,ruinsWorld(this.areaInfo.windcutter));e.y+=this.kestrelPlatformFloor(e.x,e.y);g.extraJackets.push(e);}
  this.terrorEnemies=index===2&&factions?[makeTerrorDactyl(g,this)]:[];
 }
 ledgeTop(surface,x){
  const points=surface.profile;
  if(!points)return surface.top;
  const index=points.findIndex(([at])=>at>x);
  if(index<0)return points.at(-1)[1];
  if(index===0)return points[0][1];
  const [left,lo]=points[index-1],[right,hi]=points[index];
  return lo+(hi-lo)*(x-left)/(right-left);
 }
 kestrelPlatformFloor(worldX,y){
  const x=ruinsLocal(worldX);
  const surface=this.areaInfo.stone.find(s=>x>=s.left&&x<=s.right);
  return surface?this.ledgeTop(surface,x):y<0?-340:0;
 }
 move(g,a,next){
  if(a!==g.p)return next;
  if(this.hang||this.respawn)return a.x;
  if(this.areaInfo.plateBase!==undefined&&a.vy<=0&&onFloor(a)){
   const ground=treetopsSupport(g,a);
   const local=ruinsLocal(next);
   const reachable=this.areaInfo.stone
     .filter(s=>local>=s.left&&local<=s.right)
     .map(s=>this.ledgeTop(s,local))
     .filter(height=>ground&&Math.abs(height-a.y)<=8);
   if(reachable.length)a.y=a.floorY=Math.max(...reachable);
  }
  return next;
 }
 floor(g,a){
  if(this.areaInfo.plateBase===undefined){super.floor(g,a);return;}
  if(a!==g.p)return;
  const x=ruinsLocal(a.x);
  const heights=this.areaInfo.stone.filter(s=>x>=s.left&&x<=s.right)
    .map(s=>this.ledgeTop(s,x)).filter(height=>height<=a.y+.6);
  a.floorY=Math.max(-340,...heights);
 }
 advance(g){
  if(this.area===this.areas.length-1){
   this.done=true;this.cleared.add(this.area);g.log('Summit reached · Altairis awaits');g.sound?.('ruinsGate');g.options.start='altairis';g.ruins=new AltairisRun(g);return;
  }
  this.enter(g,this.area+1);
 }
 tick(g,update){
  const p=g.p;
  this.wind=treetopsWind(this.areaInfo,g.frame-this.windStart);
  this.leafDrift+=this.wind.strength;
  super.tick(g,()=>{
   const ground=treetopsSupport(g,p);
   const sheltered=ground?.style==='deck'||this.areaInfo.trunks.some(x=>Math.abs(ruinsLocal(p.x)-x)<29);
   const drift=ground?(sheltered?0:42):155;
   p.x=this.move(g,p,clamp(p.x+this.wind.strength*drift*DT,W+35,ARENA_END-29));
   update();
  });
  if(!this.respawn){
   for(const e of this.terrorEnemies){
    if(e.terror.mounted)tickTerrorMount(g,e);
    else tickTerrorRider(g,e);
   }
  }
  if(!this.respawn&&!this.done&&ruinsLocal(p.x)>=1063&&onFloor(p)&&
     treetopsSupport(g,p)===this.areaInfo.stone.at(-1)&&!this.terrorEnemies.some(e=>e.hp>0)){
   this.advance(g);
  }
  if(this.areaInfo.plateBase!==undefined)return;
  const height=this.areaInfo.stone.at(-1).top;
  this.cameraY+=(clamp(p.y-24,0,height+32)-this.cameraY)*.12;
 }
}

function paintTreetops(c,g){
 const r=g.ruins,a=r.areaInfo;
 const image=art.treetops?.[r.area]?.image;
 const sky=c.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,'#437acc');sky.addColorStop(1,'#cee6c6');
 c.fillStyle=sky;c.fillRect(0,0,W,H);
 if(a.plateBase!==undefined&&image){
  c.drawImage(image,0,0,W,H);
  canopyLight(c,g);
  c.translate(0,a.plateBase-FLOOR);
  return;
 }
 if(image)c.drawImage(image,0,-23+Math.min(24,r.cameraY*.064),W,H+24);
 canopyLight(c,g);
 c.translate(0,H*.77-FLOOR+r.cameraY);
 const trunk=art.treetops?.trunk?.image;
 for(const [i,x] of a.trunks.entries()){
  const width=x<40||x>1065?212:108+i%3*17;
  c.save();
  if(i%2){c.translate(x*2,0);c.scale(-1,1);}
  if(trunk)c.drawImage(trunk,x-width/2,-590-i%3*72,width,1700);
  else{
   c.fillStyle='#5d4632';c.fillRect(x-width*.30,-600,width*.60,1700);
  }
  c.restore();
 }
 for(const surface of a.stone)paintCanopyLedge(c,surface);
 for(const surface of a.stone){
  if(surface.style==='deck'||surface===a.stone.at(-1))paintCanopyPennant(c,g,surface);
 }
}

function paintCanopyLedge(c,s){
 const {left,right,style,trunk}=s,y=FLOOR-s.top,w=right-left;
 if(style==='branch'){
  const branch=art.treetops?.branch?.image;
  if(branch){
   c.save();
   if(trunk>(left+right)/2){c.translate(left+right,0);c.scale(-1,1);}
   c.drawImage(branch,left,y-7,w,Math.min(91,w*.45));c.restore();
  }else{
   c.fillStyle='#5d4632';c.fillRect(left,y,w,28);
   c.fillStyle='#789b39';c.fillRect(left,y,w,5);
  }
  return;
 }
 const brace=clamp(trunk,left+12,right-12);
 if(style==='bridge'){
  for(const x of [left+3,right-3])stroke(c,x,y+4,x,y-45,'#5d4229',9);
  c.strokeStyle='#9e794b';c.lineWidth=3;c.beginPath();
  c.moveTo(left,y-43);c.quadraticCurveTo((left+right)/2,y-28,right,y-43);c.stroke();
  for(let x=left+14;x<right;x+=24)stroke(c,x,y-38,x,y+2,'#ad8758',2);
 }else{
  for(const x of [left+7,right-7])stroke(c,x,y+9,brace,y+74,'#58402b',11);
  stroke(c,brace,y,brace,y+80,'#674c31',13);
 }
 for(let x=left;x<right;x+=20){
  const width=Math.min(18,right-x);
  c.fillStyle=x%3?'#927050':'#a98459';c.fillRect(x,y,width,12);
  stroke(c,x,y+1,x+width,y+1,'#d2b284',2);
  ellipse(c,x+4,y+7,1.3,1.3,'#4d483c');
 }
}

function paintCanopyPennant(c,g,surface){
 const x=clamp(surface.trunk,surface.left+12,surface.right-12),y=FLOOR-surface.top;
 const wind=g.ruins.wind;
 const tip=x+wind.strength*(34+Math.sin(g.visualFrame*.24)*6);
 stroke(c,x,y+1,x,y-58,'#604a36',4);
 c.fillStyle=surface===g.ruins.areaInfo.stone.at(-1)?'#f0c977':'#c97651';
 c.beginPath();c.moveTo(x,y-57);c.lineTo(tip,y-52+22*(1-Math.abs(wind.strength)));
 c.lineTo(tip+8,y-43+14*(1-Math.abs(wind.strength)));c.lineTo(x,y-42);c.closePath();c.fill();
}

// Cumulative drift keeps motion continuous when the prevailing wind reverses.
let canopyClouds;
function canopyLight(c,g){
 const r=g.ruins,i=r.area,f=g.visualFrame,t=f/60;
 const amber=i===5,falls=i===4;
 canopyClouds??=[gladeCloud(42),gladeCloud(81),gladeCloud(173)];
 c.save();
 // Keep cloud banks in openings between trunks, behind the playable paths.
 const spans=[[244,906],[803,1020],[200,907],[285,883],[310,878],[456,976],[0,1120]];
 const [left,right]=spans[i];
 c.save();c.beginPath();c.rect(left,0,right-left,H);c.clip();
 for(let j=0;j<10;j++){
  const w=255+j%4*57;
  const x=((j*239+t*(15+j*2)+r.leafDrift*.38+1800)%1800+1800)%1800-450;
  const y=j<5?85+j*29:405+j*12;
  const fade=Math.max(0,Math.min(1,(x+w*.5-left)/140,(right-x-w*.5)/140));
  c.globalAlpha=fade*(falls?.24:amber?.28:.45);
  c.drawImage(canopyClouds[j%3],x,y,w,90+j%3*23);
 }
 c.restore();
 if(falls){
  templeFlow(c,[694,173,53,317],f,false);
  templeFlow(c,[684,318,58,413],f,false);
  for(let j=0;j<16;j++){
   const u=(t*.62+j*.226)%1;
   templeGlow(c,681+Math.sin(j*84)*(22+u*85),414-49*u,29+u*48,'200,251,255',.17*(1-u));
  }
 }
 if(i===3)for(const stream of [[774,233,14,324],[449,238,4,282],[418,299,6,336]])templeFlow(c,stream,f,false);
 if(amber)for(const [x,y] of [[79,269],[294,320],[373,241],[293,579],[852,569],[114,139],[230,322]]){
  templeGlow(c,x,y,69+9*Math.sin(t*4+x),'255,154,37',.45+.15*Math.sin(t*6+y));
  templeGlow(c,x,y,20,'255,233,127',.65+.19*Math.cos(t*8+x));
 }
 const origin=[310,337,730,884,819,825,858][i];
 const light=.66+.28*Math.sin(t*1.47+i)+.06*Math.sin(t*3.5);
 c.globalCompositeOperation='screen';
 for(let j=0;j<6;j++){
  const x=origin+j*37,dx=(i<2?1:-1)*(228+15*Math.sin(t*.75+j*.24));
  const tint=falls?'169,255,250':amber?'255,197,87':'255,244,166';
  const ray=c.createLinearGradient(x,0,x+dx,494);
  ray.addColorStop(0,rgb(tint,.24*light));ray.addColorStop(1,rgb(tint,0));
  c.fillStyle=ray;c.beginPath();c.moveTo(x,0);c.lineTo(x+7+j%3*4,0);
  c.lineTo(x+dx+42,494);c.lineTo(x+dx-8,494);c.fill();
 }
 c.restore();
}

function paintTreetopsAir(c,g){
 const r=g.ruins,t=g.visualFrame/60,amber=r.area===5;
 c.save();
 // Short sprays of leaves flex independently of the collision surface.
 for(let j=0;j<14;j++){
  const x=j<7?j*39:W-(j-7)*37,y=-6;
  const len=32+27*Math.cos(j*63.21);
  const bend=9*Math.sin(t*2.4+j*.79)+19*r.wind.strength;
  if(r.area===6)break;
  c.strokeStyle=amber?'#80452b':'#355325';c.lineWidth=1.6;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y+len*.6,x+bend,y+len);c.stroke();
  for(let k=0;k<6;k++){
   const u=(k+1)/6,side=k%2?1:-1;
   c.save();c.translate(x+bend*u*u,y+len*u);c.rotate(side*.79-bend*.017);
   c.fillStyle=(amber?['#dc521c','#ff9924','#bb3623']:['#468025','#79ae24','#33602a'])[k%3];
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(11,7,1,21);c.quadraticCurveTo(-9,11,0,0);c.fill();
   stroke(c,0,2,1,16,'#ffe99788',.9);c.restore();
  }
 }
 for(let j=0;j<38;j++){
  const x=25+(j*139)%1060+15*Math.cos(j+t*1.1),y=112+(j*97)%413+11*Math.sin(t+j);
  const a=.5+.5*Math.sin(t*3+j);
  if(amber)templeGlow(c,x,y,12,'255,195,58',a*.63);
  ellipse(c,x,y,1.8,1.8,rgb('255,249,169',a));
 }
 c.restore();
 const wind=g.ruins.wind,f=g.visualFrame;
 for(let i=0;i<43;i++){
  const x=((i*171.83+f*.24+g.ruins.leafDrift*(2.1+i%3))%(W+60)+W+60)%(W+60)-30;
  const y=((i*83.53+f*(.28+i%4*.10))%(H+60))-24;
  const tilt=Math.sin(i*4+f*.072);
  c.save();c.translate(x+4*tilt,y);c.rotate(tilt+wind.direction*.57);
  ellipse(c,0,0,3+i%4,1.3,amber?'#ff8821da':'#bcdf76bc');c.restore();
 }
}

function paintTreetopsHUD(c,g){
 const r=g.ruins,p=g.p,wind=r.wind.direction;
 const windLabel=wind<0?'←  LEFTWARD WIND':wind>0?'RIGHTWARD WIND  →':'CALM';
 round(c,22,20,217,53,10,'#182e2aeb');
 text(c,'REINA  ·  '+Math.ceil(p.hp)+' / '+p.max+' HP',37,42,13,'#f5ead6','left',true);
 round(c,37,51,187,6,3,'#51695d');
 if(p.hp>0)round(c,37,51,187*p.hp/p.max,6,3,GEM[g.currentGem()].color);
 round(c,315,20,490,64,10,'#182e2aeb');
 text(c,'TREETOPS  /  '+(r.area+1)+' OF '+r.areas.length,W/2,43,13,'#e6d29e','center',true);
 text(c,r.done?'Treetops cleared':r.areaInfo.name,W/2,70,22,'#fff5e1','center',true);
 round(c,868,28,229,38,8,'#19302be8');
 text(c,windLabel,982,52,14,wind?'#f8d48a':'#d9edc9','center',true);
 const target=g.d.kestrel&&g.d.hp>0?g.d:g.extraJackets.find(enemy=>enemy.windcutter&&enemy.hp>0)??r.terrorEnemies.find(enemy=>enemy.hp>0);
 if(target){
  round(c,W/2-139,92,278,31,7,'#182e2ae8');
  text(c,target.windcutter?'Wingcutter':target.kestrel?kestrelName(target):target.kind,W/2,106,12,'#f5ead6','center',true);
  round(c,W/2-121,113,242,4,2,'#514640');
  round(c,W/2-121,113,242*target.hp/target.max,4,2,'#e8a67b');
 }
 if(r.respawn){
  c.fillStyle='#1936309e';c.fillRect(0,0,W,H);
  text(c,'Returning to solid ground',W/2,H*.48,23,'#f8efd9','center',true);
 }
}
