// Coordinates match the 1120 × 630 background plates. Collision uses floor-up heights.
const volcanoRock=(left,right,y,kind='bridge',depth=24)=>ruinsStone(left,right,477-y,kind,477-y-depth);
function volcanicRidge(...points){
 const [left,y]=points[0],[right]=points.at(-1);
 return {...volcanoRock(left,right,y,'ridge'),profile:points};
}
const lavaPool=(left,right,y)=>volcanoRock(left,right,y,'lava',0);
const VOLCANO_AREAS=[
 {name:'Ashfall Approach',hint:'Watch the Caldera Brute’s chest and dodge its return roll.',
  start:104,goal:[1043,417],brute:732,stoneDrake:[816,48,900],gems:[[150,'fire']],
  stone:[volcanicRidge([0,454],[900,454],[950,428],[1120,412])],
  jets:[[165,314,104,82,true],[573,347,173,0,true],[757,303,83,155,true]]},
 {name:'Molten Crossing',hint:'Leap the gaps. Cracked shelves crumble. Fire Form can walk the lava.',
  start:68,goal:[1060,305],gems:[[78,'fire'],[166,'ice']],
  stone:[volcanicRidge([0,315],[133,315]),volcanoRock(145,276,365),
   volcanoRock(300,421,381,'crumble'),volcanoRock(434,603,354),
   volcanoRock(651,748,368,'crumble'),volcanoRock(824,965,355),volcanoRock(965,1120,305)],
  pools:[lavaPool(133,965,444)],ice:[volcanoRock(603,657,443,'crust'),volcanoRock(759,819,443,'crust')],
  jets:[[279,444,123,107],[633,444,110,37],[786,444,145,173]]},
 {name:'Shatterfall Shaft',hint:'Climb the ledges. In Ice Form, use Unique at a frost seam to set a foothold.',
  start:71,goal:[1039,128],gems:[[83,'ice']],
  stone:[volcanoRock(0,211,455),volcanoRock(195,464,377),volcanoRock(458,708,302),
   volcanoRock(705,922,204),volcanoRock(899,1120,128)],
  pools:[lavaPool(204,1097,535)],ice:[volcanoRock(475,575,234,'crust')],
  jets:[[291,535,134,77],[816,535,185,167]],debris:[334,642,854]},
 {name:'Obsidian Hollow',hint:'Cross the lava pools. Ice footholds reach the alcove above the Fire Spirit.',
  start:70,goal:[1064,353],gems:[[90,'ice'],[170,'fire']],spirit:[676,276],
  stone:[volcanicRidge([0,342],[126,354],[327,354]),volcanoRock(499,810,350),
   volcanoRock(943,1120,353),volcanoRock(941,1082,164,'secret')],
  pools:[lavaPool(327,499,409),lavaPool(810,943,418)],
  ice:[volcanoRock(370,446,408,'crust'),volcanoRock(794,850,299,'crust'),
   volcanoRock(859,916,252,'crust'),volcanoRock(917,969,207,'crust')],
  jets:[[412,409,124,30],[872,418,132,127]],debris:[576,741]},
 {name:'Embervein Passage',hint:'Follow the glowing seams to the escape vent.',veins:true,
  start:64,goal:[1050,485],stoneDrake:[792,50,1060],gems:[[148,'ice'],[225,'storm']],stone:[volcanicRidge([0,485],[1120,485])],jets:[]},
 {name:'Escape Vent',plate:5,hint:'Climb toward daylight. Watch the falling rock and the Firebird overhead.',
  start:67,goal:[1070,109],bird:[360,324],gems:[[97,'ice']],
  stone:[volcanicRidge([0,459],[153,459],[246,423]),
   volcanoRock(246,437,376),volcanoRock(429,664,304),volcanoRock(659,856,216),
   volcanicRidge([840,213],[934,175],[973,141],[1062,111],[1120,103]),
   volcanoRock(185,481,540)],
  pools:[lavaPool(484,1012,556)],ice:[volcanoRock(502,575,556,'crust')],
  jets:[[551,556,185,18],[802,556,203,139]],debris:[303,530,721,955]}
].map((area,index)=>({...area,screen:index+1,exit:Infinity,pools:area.pools??[],ice:area.ice??[],debris:area.debris??[]}));

const VOLCANO_ART=Object.fromEntries(VOLCANO_AREAS.map((a,i)=>[i,{src:'assets/volcano-'+(a.veins?'veins':a.plate??(i+1))+'.webp'}]));
const VOLCANO_TELL=48,VOLCANO_BURST=32,VOLCANO_FROST=150,VOLCANO_CRUMBLE=39;

class VolcanoRun extends RuinsRun {
 get volcano(){return true;}
 get areas(){return VOLCANO_AREAS;}
 enter(g,index,entryX=this.areas[index].start){
  super.enter(g,index,entryX);
  // Start the bird atlas early in the Volcano route, not on every level.
  void loadFlameBirdArt();
  const area=this.areaInfo;
  const height=this.ledgeTop(area.stone[0],entryX);
  g.p.floorY=g.p.y=this.safe.y=this.entry.y=height;
  this.started=g.frame;this.gemUp=false;this.rockHit=-1;
  this.cooling=new Map();
  this.crumbling=new Map();
  this.ventHits=new Set();
  this.orbFound=false;
  this.possession=null;this.possessReady=0;
  this.shots=[];this.bolts=[];this.patches=[];this.energyOrbs=[];
  g.flameShots=[];g.flameBurnHitAt=-Infinity;
  this.drake=this.waitDrake=this.drakeAt=null;
  if(area.stoneDrake){
   if(area.brute)this.waitDrake=area.stoneDrake;
   else this.drake=new StoneDrake(g,this,...area.stoneDrake);
  }
  if(area.brute)g.d=makeCalderaBrute(g,ruinsWorld(area.brute),this.ledgeTop(area.stone[0],area.brute));
  if(area.spirit)this.spirits.push(makeSpirit(g,'fire',ruinsWorld(area.spirit[0]),FLOOR-area.spirit[1]));
  if(area.bird){
   const [x,y]=area.bird;
   g.d=makeFlameBird(g,ruinsWorld(x));g.d.y=FLOOR-y;
  }
 }
 ledgeTop(surface,x){
  const points=surface.profile;
  if(!points)return surface.top;
  const i=points.findIndex(([at])=>at>x);
  if(i===0)return FLOOR-points[0][1];
  if(i===-1)return FLOOR-points.at(-1)[1];
  const [[left,low],[right,high]]=points.slice(i-1,i+1);
  return FLOOR-(low+(high-low)*(x-left)/(right-left));
 }
 solids(g){
  return [
   ...this.areaInfo.stone.filter(s=>(this.crumbling.get(s)??Infinity)>g.frame&&
    (s.kind!=='secret'||this.cooling.has(this.areaInfo.ice.at(-1)))),
   ...this.cooling.keys(),
   ...(g.currentGem()==='fire'?this.areaInfo.pools:[])
  ];
 }
 move(g,a,next){
  if(this.hang||this.respawn)return a.x;
  const x=ruinsLocal(a.x),to=ruinsLocal(next);
  if(a.vy<=0&&onFloor(a)){
   const ridge=this.areaInfo.stone.find(s=>s.profile&&x>=s.left&&x<=s.right&&to>=s.left&&to<=s.right&&
    Math.abs(this.ledgeTop(s,x)-a.y)<1);
   if(ridge)a.y=a.floorY=this.ledgeTop(ridge,to);
  }
  return super.move(g,a,next);
 }
 floor(g,p){
  if(p!==g.p)return;
  const x=ruinsLocal(p.x);
  p.floorY=Math.max(-340,...this.solids(g).filter(s=>x>=s.left&&x<=s.right)
   .map(s=>this.ledgeTop(s,x)).filter(y=>y<=p.y+.6));
 }
 frostTarget(g){
  const x=ruinsLocal(g.p.x),p=g.p;
  return this.areaInfo.ice.filter(s=>!this.cooling.has(s)&&
   Math.abs((s.left+s.right)/2-x)<=138&&s.top-p.y<=133&&p.y-s.top<=97)
   .sort((a,b)=>Math.abs((a.left+a.right)/2-x)-Math.abs((b.left+b.right)/2-x))[0];
 }
 cool(g,s){
  if(!s||this.cooling.has(s)||!this.areaInfo.ice.includes(s)||g.currentGem()!=='ice')return false;
  this.cooling.set(s,g.frame);
  g.fx('dust',ruinsWorld((s.left+s.right)/2),s.top,{life:28});
  g.sound?.('hyochuCreak');
  this.flash={until:g.frame+62,text:'Lava cooling into stone'};
  return true;
 }
 iceAction(g){
  return !this.done&&!this.respawn&&!this.hang&&!g.p.move&&g.p.hp>0&&
   g.p.down<=g.frame&&g.p.stagger<=g.frame&&this.cool(g,this.frostTarget(g));
 }
 advance(g){
  if(this.waitDrake||this.drake&&!this.drake.done)return;
  this.cleared.add(this.area);
  g.sound?.('ruinsGate');
  if(this.area+1===this.areas.length){
   this.done=true;g.d.ruinsHidden=true;g.d.hp=0;g.flameShots=[];
   g.log('Escaped the volcano');return;
  }
  this.enter(g,this.area+1);
 }
 jetAge(g,offset,scenic=false){return (g.frame-this.started+offset)%(scenic?118:216);}
 hazards(g){
  const p=g.p,x=ruinsLocal(p.x);
  const m=p.move;
  if(m?.form==='ice'&&!m.volcanoFreeze&&(phase(m,g.frame).state==='Active'||m.landedAt===g.frame)){
   const s=this.frostTarget(g);
   if(s&&((s.left+s.right)/2-x)*(m.dir||p.face)>=-25)m.volcanoFreeze=this.cool(g,s);
  }
  if(this.hang&&this.hang.s.kind==='crumble'&&!this.solids(g).includes(this.hang.s))this.release(g);
  const ground=this.areaInfo.stone.find(s=>s.kind==='crumble'&&x>=s.left&&x<=s.right&&onFloor(p)&&p.y===s.top);
  if(ground&&!this.crumbling.has(ground)){
   this.crumbling.set(ground,g.frame+VOLCANO_CRUMBLE);
   g.sound?.('ruinsGrind');
  }
  for(const [s,at] of this.crumbling){
   if(g.frame>=at+235&&(x<s.left-24||x>s.right+24||p.y>=s.top))this.crumbling.delete(s);
  }
  for(const pool of this.areaInfo.pools){
   if(x>pool.left&&x<pool.right&&p.y<=pool.top&&g.currentGem()!=='fire'&&
    ![...this.cooling.keys()].some(s=>x>=s.left&&x<=s.right&&s.top>=pool.top&&p.y>=s.top-1)){
    this.startFall(g,'fire');
    return;
   }
  }
  for(const jet of this.areaInfo.jets){
   const [cx,y,height,offset,scenic]=jet,age=this.jetAge(g,offset),top=FLOOR-y;
   if(scenic)continue;
   if(age===0)guardHazard(g,ruinsWorld(cx),top);
   if(age<VOLCANO_TELL){this.ventHits.delete(jet);continue;}
   if(age>=VOLCANO_TELL+VOLCANO_BURST)continue;
   if(age===VOLCANO_TELL)g.sound?.('ruinsBreath');
   const rise=Math.min(1,(age-VOLCANO_TELL+1)/9);
   if(this.ventHits.has(jet)||Math.abs(x-cx)>24||p.y>top+height*rise||p.y+107<top||
    this.solids(g).some(s=>s.kind!=='lava'&&cx>=s.left&&cx<=s.right&&s.top>top+5&&p.y>=s.top-2))continue;
   this.ventHits.add(jet);
   g.applyDamage('hero',p.max*.16,420,Math.sign(x-cx)||1,'Lava burst',185,'fire',0,{unblockable:true,ruinsTrap:true});
  }
  const rock=this.rock(g);
  if(rock&&rock.age===0)guardHazard(g,ruinsWorld(rock.x),FLOOR-rock.end);
  if(rock&&rock.age===31)g.sound?.('ruinsGrind');
  if(rock&&rock.age>=36&&rock.y<=rock.end&&Math.abs(x-rock.x)<28&&
   rock.y>=FLOOR-p.y-116&&rock.y<=FLOOR-p.y+12&&this.rockHit!==rock.cycle){
   this.rockHit=rock.cycle;
   g.applyDamage('hero',p.max*.13,290,Math.sign(x-rock.x)||1,'Falling basalt',0,'normal',0,{unblockable:true,ruinsTrap:true});
  }
  if(!this.orbFound&&this.area===3&&x>989&&x<1070&&onFloor(p)&&Math.abs(p.y-(FLOOR-164))<2){
   this.orbFound=true;const healed=healReina(p,25);
   this.flash={until:g.frame+125,text:'Hidden alcove · Restored '+healed+' HP'};
   g.sound?.('ruinsGate');
  }
 }
 rock(g){
  const sites=this.areaInfo.debris;
  if(!sites.length)return null;
  const elapsed=g.frame-this.started+65,cycle=Math.floor(elapsed/135),age=elapsed%135;
  if(age>90)return null;
  const x=sites[cycle%sites.length],y=-20+Math.max(0,age-36)*15;
  const surface=this.solids(g).filter(s=>x>=s.left&&x<=s.right).sort((a,b)=>b.top-a.top)[0];
  return {x,y,age,cycle,end:surface?FLOOR-this.ledgeTop(surface,x)+9:595};
 }
 tick(g,update){
  if(this.drake?.pinned){this.drake.tick();return}
  if(this.done)return;
  const p=g.p,wasRecovering=Boolean(this.respawn);
  super.tick(g,update);
  if(this.respawn||wasRecovering||this.done)return;
  tickStoneDrake(g,this);
  const up=g.input.y<-.5,x=ruinsLocal(p.x);
  const stone=volcanoGemAt(g);
  if(up&&!this.gemUp&&stone&&onFloor(p)&&!p.move){
   g.activate(stone[1]);g.sound?.('ruinsGate');
  }
  this.gemUp=up;
  const [exitX,y]=this.areaInfo.goal;
  if(!this.waitDrake&&(!this.drake||this.drake.done)&&x>=exitX&&p.y>=FLOOR-y-8&&onFloor(p))this.advance(g);
 }
}

function volcanoGemAt(g){
 const r=g.ruins,p=g.p,x=ruinsLocal(p.x);
 if(!onFloor(p))return null;
 return r.areaInfo.gems?.find(([at])=>{
  const surface=r.areaInfo.stone.find(s=>at>=s.left&&at<=s.right);
  return Math.abs(at-x)<34&&Math.abs(p.y-r.ledgeTop(surface,at))<13;
 });
}

// Crumbling shelves and frozen lava footholds use a basalt block cut from the
// Molten Crossing painting, so they match the stone around them.
let volcanoShelfLayer=null;
// Where a crumbling ledge sits on a slab that is also painted into the background,
// lava from just below is laid over the painted slab once the ledge has fallen.
// [ledge left, cover x, y, w, h, lava source y] in screen coordinates.
const VOLCANO_SLAB_COVER={1:[[300,288,358,150,50,410]]};
const volcanoCovers=new Map();
function paintSlabCover(c,area,left,plate){
 const entry=VOLCANO_SLAB_COVER[area]?.find(e=>e[0]===left);
 if(!entry||!plate?.naturalWidth)return;
 const [,x,y,w,h,src]=entry,k=area+':'+left;
 let cover=volcanoCovers.get(k);
 if(!cover){
  cover=document.createElement('canvas');cover.width=w;cover.height=h;const l=cover.getContext('2d');
  const sc=plate.naturalWidth/W;
  l.drawImage(plate,x*sc,src*sc,w*sc,h*sc,0,0,w,h);
  // feather every edge so the patch melts into the painted lava around it
  l.globalCompositeOperation='destination-in';
  const gx=l.createLinearGradient(0,0,w,0);gx.addColorStop(0,'rgba(0,0,0,0)');gx.addColorStop(.18,'#000');gx.addColorStop(.82,'#000');gx.addColorStop(1,'rgba(0,0,0,0)');
  l.fillStyle=gx;l.fillRect(0,0,w,h);
  const gy=l.createLinearGradient(0,0,0,h);gy.addColorStop(0,'rgba(0,0,0,0)');gy.addColorStop(.25,'#000');gy.addColorStop(.8,'#000');gy.addColorStop(1,'rgba(0,0,0,0)');
  l.fillStyle=gy;l.fillRect(0,0,w,h);
  volcanoCovers.set(k,cover);
 }
 c.drawImage(cover,x,y);
}
function paintVolcanoShelf(c,s,ice,crumbling,f){
 const x=s.left,y=FLOOR-s.top,w=s.right-x,img=art.volcanoBasalt?.shelf?.image;
 if(!img?.naturalWidth){
  c.fillStyle=ice?'#6a9fb4':'#32211e';c.fillRect(x,y-2,w,18);return;
 }
 const dw=w+12,dh=dw*img.height/img.width*(s.kind==='crumble'?.78:.6),dx=x-6,dy=y-dh*.13;
 c.save();
 if(crumbling)c.translate(Math.sin(f*1.9)*1.6,Math.sin(f*2.7)*.6);
 if(!ice&&!crumbling){c.drawImage(img,dx,dy,dw,dh);c.restore();return;}
 // tint a copy so the colour stays on the rock, not on the lava behind it
 const L=volcanoShelfLayer??=document.createElement('canvas');
 L.width=Math.ceil(dw);L.height=Math.ceil(dh);const l=L.getContext('2d');
 l.clearRect(0,0,L.width,L.height);l.drawImage(img,0,0,dw,dh);
 l.globalCompositeOperation='source-atop';
 if(ice){
  const fr=l.createLinearGradient(0,0,0,dh);fr.addColorStop(0,'rgba(200,245,255,.78)');fr.addColorStop(1,'rgba(70,140,175,.5)');
  l.fillStyle=fr;l.fillRect(0,0,dw,dh);
 }
 if(crumbling){
  l.globalCompositeOperation='source-atop';l.strokeStyle='#ffb35a';l.lineWidth=2;l.shadowColor='#ff6a1a';l.shadowBlur=6;
  l.lineWidth=1.4;
  for(let i=0;i<3;i++){let cx=dw*(.22+i*.28),cy=dh*.08;l.beginPath();l.moveTo(cx,cy);
   for(let k=1;k<=5;k++){cx+=(ruinsNumber(i,k)-.5)*dw*.12;cy+=dh*.16;l.lineTo(cx,cy);}
   l.stroke();}
 }
 l.globalCompositeOperation='source-over';l.shadowBlur=0;
 c.drawImage(L,dx,dy);
 c.restore();
}

function paintVolcanoJet(c,g,jet){
 const [x,y,height,offset,scenic]=jet,f=g.visualFrame;
 const age=g.ruins.jetAge(g,offset,scenic),air=age-VOLCANO_TELL;
 if(age>=VOLCANO_TELL+VOLCANO_BURST)return;
 c.save();
 c.globalCompositeOperation='screen';
 if(air<0){
  const u=age/VOLCANO_TELL,rx=14+u*18;
  const glow=c.createRadialGradient(x,y,1,x,y,rx);
  glow.addColorStop(0,'#ffb44de0');glow.addColorStop(1,'#ed421a00');
  ellipse(c,x,y,rx,rx*.65,glow);
  c.strokeStyle=scenic?'#ffb46575':'#ffd465d4';c.lineWidth=1.6;c.beginPath();
  c.ellipse(x,y,rx,rx*.29,0,0,Math.PI*2);c.stroke();
 }else{
  const lift=Math.min(1,(air+1)/9);
  const fall=Math.max(0,(air-20)/VOLCANO_BURST);
  const top=y-height*lift+height*fall*.42,bend=Math.sin(f*.17+x)*10;
  const jetShade=c.createLinearGradient(0,y,0,top-1);
  jetShade.addColorStop(0,'#ff9229');jetShade.addColorStop(.34,'#ffd77a');jetShade.addColorStop(1,'#ff5b1f10');
  for(const [width,alpha] of [[29,.25],[16,.66],[6,.91]]){
   c.globalAlpha=alpha*(1-fall)*(scenic?.82:1);c.lineCap='round';c.lineWidth=width;c.strokeStyle=jetShade;
   c.beginPath();c.moveTo(x-width*.2,y);c.bezierCurveTo(x+width*.5,y-height*.32*lift,x-width*.7,y-height*.7*lift,x+bend,top);c.stroke();
  }
  for(let i=0;i<29;i++){
   const u=(i*.151+air*.066)%1;
   const px=x+(ruinsNumber(i,x)-.5)*(19+u*106),py=y-u*(height+35)*lift+(u**4)*42;
   c.globalAlpha=(1-u)*(.6+fall);
   ellipse(c,px,py,1.6+i%3,2+i%4, i%4?'#ff882f':'#ffe79b');
  }
 }
 c.restore();
}

// Plate-space vents [x,y,scale,wind], currents [top y, horizontal drift],
// and bubbling basins [left,right,y,depth]. All effects use the simulation clock.
const MAGMA_RATE=.85;
const CALDERA_WEATHER=[
 {vents:[[268,121,.86,1],[578,334,.43,1],[163,312,.21,1]],current:[316,1],basins:[[45,576,345,43],[174,427,401,27]]},
 {vents:[[298,362,.33,-1],[885,365,.24,-1]],current:[372,-1],basins:[[170,903,440,72],[77,701,534,78]]},
 {vents:[[833,530,.68,-1],[270,204,.24,1]],current:[537,1],basins:[[347,1001,549,60]]},
 {vents:[[294,219,.73,1],[700,271,.34,-1]],current:[379,-1],basins:[[338,474,399,32],[821,928,409,26]]},
 {vents:[],current:[631,0],basins:[]},
 {vents:[[208,266,.94,1],[437,237,.29,1]],current:[463,-1],basins:[[549,877,480,39],[513,733,543,64]]}
];
let calderaCache;
function volcanicCanvas(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
}
// Periodic value noise. Only sampled during texture and flow-map construction.
function basaltNoise(x,y,n){
 const ix=Math.floor(x),iy=Math.floor(y),k=n-1;
 const v=(a,b)=>ruinsNumber(a&k,b&k);
 const u=x-ix,t=y-iy,s=u*u*(3-2*u),r=t*t*(3-2*t);
 return (v(ix,iy)*(1-s)+v(ix+1,iy)*s)*(1-r)+(v(ix,iy+1)*(1-s)+v(ix+1,iy+1)*s)*r;
}
function calderaTextures(){
 const noise=new Float32Array(256*256),clouds=[];
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let value=0;
  for(let n=8;n<=128;n*=2)value+=(basaltNoise(x*n/256,y*n/256,n)-.5)*Math.pow(8/n,.72);
  noise[y*256+x]=value;
 }
 for(let i=0;i<5;i++){
  const tile=volcanicCanvas(128,128),b=tile.getContext('2d'),d=b.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const j=4*(128*y+x),v=noise[((y+i*48)&255)*256+((x+i*79)&255)];
   const radius=Math.hypot(x-64,y-64)/61,light=clamp(.5+v*.78+(y-64)/150,0,1);
   d.data[j]=24+light*109;d.data[j+1]=19+light*72;d.data[j+2]=23+light*62;
   d.data[j+3]=255*clamp((1-radius+v*.47)*2.2,0,1)*clamp(.67+v*.8,0,1);
  }
  b.putImageData(d,0,0);clouds.push(tile);
 }
 return {noise,clouds};
}
let calderaMaterials;
function makeCalderaMap(plate,index){
 const canvas=volcanicCanvas(W,H),ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(plate,0,0,W,H);
 const frame=ctx.getImageData(0,0,W,H),src=frame.data.slice(),pixels=new Uint32Array(frame.data.buffer);
 const [line,dir]=CALDERA_WEATHER[index].current;
 const {noise}=calderaMaterials;
 const list=[],heat=new Uint8Array(W*H);
 // The mask protects ledge silhouettes. Ascending fountains and descending
 // falls have opposite velocities, and pools swirl along a warped stream axis.
 for(let x=3;x<W-3;x++){
  let hot=0;
  for(let y=H-1;y>=0;y--){
   const j=y*W+x,k=j*4,r=src[k],g=src[k+1],b=src[k+2];
   const mask=clamp(Math.min((r-169)/65,(r-b-88)/83,(g-25)/48),0,1);
   hot=Math.max(hot-.012,mask);
   if(hot>.08)heat[j]=hot*255;
   if(mask<.025)continue;
   if(VOLCANO_AREAS[index].veins){
    // Travel down and left along the slant of the glowing seams.
    const grain=noise[((y>>2)&255)*256+((x>>2)&255)];
    list.push(j,mask,(x+y)*.73+grain*14,(y-x)*.55+grain*17,.86);
    continue;
   }
   const pool=y>=line;
   const rise=!pool&&CALDERA_WEATHER[index].vents.some(([cx,cy,z])=>Math.abs(x-cx)<z*93&&y<cy);
   const curl=noise[((y>>1)&255)*256+((x>>1)&255)];
   const u=pool?y*2.4+curl*22:x*2.3+curl*12;
   const v=pool?dir*x*.78+curl*51:(rise?-1:1)*y*.89+curl*17;
   list.push(j,mask,u,v,pool?1:rise?3:2);
  }
 }
 return {index,canvas,ctx,frame,src,pixels,original:new Uint32Array(src.buffer),heat,flow:new Float32Array(list)};
}
function volcanicPulse(f){
 const age=(f+252)%324;
 return age<128?Math.sin(Math.PI*age/128)**2:0;
}
function paintMagma(c,plate,index,f){
 if(!plate?.naturalWidth||typeof document==='undefined')return;
 calderaMaterials??=calderaTextures();
 if(calderaCache?.index!==index){
  try{calderaCache=makeCalderaMap(plate,index);}
  catch{calderaCache={index,flat:true};} // file URLs may forbid pixel reads
 }
 const m=calderaCache;
 if(m.flat){c.drawImage(plate,0,0,W,H);return;}
 const {noise}=calderaMaterials,{frame,flow,src,pixels,original,heat}=m;
 const d=frame.data,pulse=volcanicPulse(f);
 // Rising hot air refracts the scenery behind the actors, never the HUD.
 for(let y=0;y<H;y++){
  const row=y*W,sway=1.7*Math.sin(y*.34+f*.19)+1.3*Math.sin(y*.12-f*.11);
  for(let j=row;j<row+W;j++)if(heat[j])pixels[j]=original[j+Math.round(sway*heat[j]/255)];
 }
 for(let i=0;i<flow.length;i+=5){
  const k=flow[i]*4,a=flow[i+1],u=flow[i+2],v=flow[i+3]-f*MAGMA_RATE*flow[i+4];
  const base=Math.floor(v),t=v-base,lane=u&255;
  const n=noise[(base&255)*256+lane]*(1-t)+noise[((base+1)&255)*256+lane]*t;
  const molten=clamp(.54+n*1.4+noise[((v*.6&255)<<8)+(u*1.6&255)]*.46+.13*pulse,0,1);
  const mix=a*.66;
  d[k]=src[k]*(1-mix)+mix*(72+Math.min(183,molten*510));
  d[k+1]=src[k+1]*(1-mix)+mix*(12+molten*212);
  d[k+2]=src[k+2]*(1-mix)+mix*(5+molten**3*103);
 }
 m.ctx.putImageData(frame,0,0);c.drawImage(m.canvas,0,0);
}
function ventGlow(c,x,y,r,h,intensity){
 c.save();c.translate(x,y);c.scale(r,h);
 const light=c.createRadialGradient(0,0,0,0,0,1);
 light.addColorStop(0,'#ff9535');light.addColorStop(.4,'#f44409');light.addColorStop(1,'#f0290000');
 c.globalAlpha=intensity;c.globalCompositeOperation='screen';c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
}
function paintVolcanicAir(c,index,f){
 const weather=CALDERA_WEATHER[index],pulse=volcanicPulse(f);
 if(!calderaMaterials)return;
 const {clouds}=calderaMaterials;
 c.save();
 // Far ash banks cross the open sky more slowly than the vent plumes.
 if(index===0||index===5){
  for(let j=0;j<14;j++){
   const x=(j*231+f*.41)%1590-235,y=25+Math.sin(j*17+f*.009)*34;
   c.globalAlpha=.36;
   c.drawImage(clouds[j%5],x-158,y-88,316,176);
  }
  c.globalAlpha=1;
 }
 for(const [x,y,z,wind] of weather.vents){
  // Older billows travel farther downwind. Roll each eddy independently.
  for(let j=39;j>=0;j--){
   const t=(f/252+j/40)%1,seed=ruinsNumber(j,index);
   const size=z*(38+193*t)*(1+seed*.63);
   const dx=z*((seed-.5)*(43+t*148)+wind*(t*t*273+16*Math.sin(f*.021+t*7)));
   const dy=z*(302*t+13*Math.sin(j+t*9)+10);
   c.save();c.translate(x+dx,y-dy);c.rotate((seed-.5)*3+t*(j%2?1:-1)*1.9);
   c.globalAlpha=Math.min(1,t*9)*(1-t)*.91;
   c.drawImage(clouds[j%5],-size/2,-size/2,size,size);c.restore();
  }
  ventGlow(c,x,y-34*z,z*(102+pulse*99),z*(117+pulse*112),.58+pulse*.38);
  // Ballistic ejecta, with a larger volley at the crest of the pressure cycle.
  for(let j=0;j<75;j++){
   const seed=ruinsNumber(j,x),life=52+seed*49,t=(f+j*31.7)%life/life;
   const power=volcanicPulse(f-t*life+324);
   const rise=z*(29+seed*76+163*power)*4*t*(1-t);
   const px=x+z*t*((ruinsNumber(j,27)-.5)*(190+power*181)+wind*47);
   const py=y-rise;
   c.globalAlpha=Math.min(1,(1-t)*5);
   const radius=(.45+seed*1.36)*z;
   stroke(c,px,py,px+(x-px)*.033,py+z*(1-2*t)*(7+power*9),'#ff681cb0',radius);
   ellipse(c,px,py,radius,radius*1.3,j%7?'#ffdf80':'#421812');
  }
  // Spinning basalt follows the eruption and falls behind the playfield.
  const rock=art.volcanoBasalt?.debris?.image;
  if(rock?.naturalWidth)for(let j=0;j<13;j++){
   const seed=ruinsNumber(j,68),t=((f+224-j*2)%324)/(80+seed*47);
   if(t<0||t>=1)continue;
   const size=z*(6+10*seed),px=x+z*t*(ruinsNumber(j,46)-.5)*358;
   const py=y-z*(94+seed*177)*4*t*(1-t);
   c.save();c.globalAlpha=1-t*t;c.translate(px,py);c.rotate(t*9+j);
   c.drawImage(rock,-size/2,-size/2,size,size);c.restore();
  }
  c.globalAlpha=1;
 }
 for(const [l,r,y,depth] of weather.basins){
  // Dark rafts separate into fragments as they drift across the hot current.
  for(let j=0;j<9;j++){
   const t=(f*MAGMA_RATE/263+j*.381)%1,px=l+(r-l)*(weather.current[1]>0?t:1-t);
   const py=y+depth*(.15+.68*ruinsNumber(j,52))+Math.sin(j+f*.055)*3;
   const size=(9+ruinsNumber(8,j)*23)*Math.sin(t*Math.PI);
   c.save();c.translate(px,py);c.scale(size,size*.29);c.rotate(t+j);
   for(let k=0;k<3;k++){
    c.save();c.rotate(k*2.094);c.translate(.12+t*t*.65,0);
    c.fillStyle='#491b14cf';c.beginPath();c.moveTo(0,0);c.lineTo(.5,-.66);c.lineTo(1,-.16);c.lineTo(.8,.55);c.lineTo(.44,.74);c.closePath();c.fill();c.restore();
   }
   c.restore();
  }
  for(let j=0;j<19;j++){
   const t=(f/(78+2*j)+j*.618)%1,x=l+ruinsNumber(j,l)*(r-l),py=y+depth*ruinsNumber(j,y);
   const size=3+ruinsNumber(j,18)*8;
   if(t<.6){
    const b=size*t;
    ellipse(c,x,py,b,b*.61,'#9a2406');ellipse(c,x,py-1,b*.85,b*.48,'#ff9418');
    ellipse(c,x-b*.27,py-b*.32,b*.36,b*.15,'#fff3a3');
   }else{
    const u=(t-.6)/.4;
    c.globalAlpha=1-u;
    for(let q=-2;q<=2;q++)ellipse(c,x+u*q*size,py-4*u*(1-u)*size*(2.4-Math.abs(q)*.54),1.6,2.6,'#ffdb65');
    c.beginPath();c.ellipse(x,py,size*(.7+u),size*.36,0,0,Math.PI*2);c.strokeStyle='#ffcd68';c.stroke();
    c.globalAlpha=1;
   }
  }
  ventGlow(c,(l+r)/2,y,(r-l)*.9,183,.15+pulse*.21+.06*Math.sin(f*.082));
 }
 c.restore();
}
function paintVolcano(c,g){
 const r=g.ruins,a=r.areaInfo,plate=art.volcano?.[r.area]?.image,f=g.visualFrame;
 c.fillStyle='#241511';c.fillRect(0,0,W,H);
 const headroom=r.area===5?42:r.area===2||r.area===3?24:0;
 c.translate(0,headroom);
 paintMagma(c,plate,r.area,f);
 paintVolcanicAir(c,r.area,f);
 for(const s of a.pools){
  const y=FLOOR-s.top;
  for(let i=0;i<20;i++){
   const x=s.left+ruinsNumber(i,s.left)*(s.right-s.left),phase=(f+i*13)%90/90;
   const size=3+7*phase;
   if(r.solids(g).some(rock=>rock.kind!=='lava'&&x>=rock.left&&x<=rock.right&&rock.top>=s.top-1))continue;
   c.globalAlpha=(1-phase)*.65;
   c.strokeStyle=i%3?'#ffb053':'#ffe5a3';c.lineWidth=1;c.beginPath();
   c.ellipse(x,y+ruinsNumber(i,4)*13,size,size*.36,0,0,Math.PI*2);c.stroke();
  }
  c.globalAlpha=1;
 }
 for(const s of a.stone){
  if(s.kind!=='crumble')continue;
  const active=r.crumbling.get(s)??Infinity;
  if(g.frame<active)paintVolcanoShelf(c,s,false,active!==Infinity,f);
  else paintSlabCover(c,r.area,s.left,plate);
  if(g.frame>=active&&g.frame-active<40){
   const age=g.frame-active;
   const img=art.volcanoBasalt?.shelf?.image,pieces=7;
   for(let i=0;i<pieces;i++){
    const u=i/pieces,px=s.left+u*(s.right-s.left)+Math.sin(i*12)*age*.5,py=FLOOR-s.top+age*age*.06+i%3*3;
    const size=(s.right-s.left)/pieces*1.25;
    c.save();c.globalAlpha=Math.max(0,1-age/40);c.translate(px+size/2,py);c.rotate((i%2?1:-1)*age*.05*(1+i%3));
    if(img?.naturalWidth)c.drawImage(img,u*img.width,0,img.width/pieces,img.height*.6,-size/2,-size*.3,size,size*.62);
    else{c.fillStyle='#4f3128';c.fillRect(-size/2,-size*.3,size,size*.5);}
    c.restore();
   }
  }
 }
 for(const s of a.ice){
  const at=r.cooling.get(s);
  if(at!==undefined){paintVolcanoShelf(c,s,g.frame-at<VOLCANO_FROST,false,f);continue;}
  const x=(s.left+s.right)/2,y=FLOOR-s.top;
  c.globalAlpha=.42+Math.sin(f*.09+x)*.18;
  ellipse(c,x,y+2,11,3,'#96d9e3');c.globalAlpha=1;
 }
 // scenic vents are now drawn by the living-lava eruptions; only real hazards use the tell-and-burst jet
 for(const jet of a.jets)if(!jet[4])paintVolcanoJet(c,g,jet);
 const rock=r.rock(g);
 if(rock){
  if(rock.age<36){
   const flare=.22+rock.age/80;
   ellipse(c,rock.x,10,24,9,rgb('255,150,71',flare));
   stroke(c,rock.x,17,rock.x,Math.min(rock.end,420),rgb('255,174,96',flare*.45),1.5);
  }else if(rock.y<=rock.end){
   c.save();c.translate(rock.x,rock.y);c.rotate(f*.07);
   if(art.volcanoBasalt?.debris?.image)c.drawImage(art.volcanoBasalt.debris.image,-24,-20,48,40);
   for(let i=0;i<7;i++)ellipse(c,Math.sin(i*13)*26,Math.cos(i*7)*32,1+i%3,1.6,'#ff954b99');
   c.restore();
  }
 }
 for(const [x,type] of a.gems??[]){
  const rock=a.stone.find(s=>x>=s.left&&x<=s.right);
  const y=FLOOR-r.ledgeTop(rock,x);
  ellipse(c,x,y-5,18,4,type==='fire'?'#ff941e90':'#a6eeff90');
  paintElementGem(c,type,x,y-25+Math.sin(f*.087+x)*3,32);
 }
 const [x,y]=a.goal;
 if(!r.done){
  c.strokeStyle='#fdd089ae';c.lineWidth=2;
  c.beginPath();c.moveTo(x-7,y-23);c.lineTo(x,y-16);c.lineTo(x+7,y-23);c.stroke();
 }
 paintSpiritFX(c,g,W,false);
}

function paintVolcanoHUD(c,g){
 const r=g.ruins,a=r.areaInfo,p=g.p,f=g.visualFrame;
 for(let i=0;i<58;i++){
  const x=(i*187.43+f*(.35+i%5*.22))%(W+48)-24;
  const y=H+18-(i*101.16+f*(.38+i%6*.26))%(H+40);
  const glow=i%4===1;
  ellipse(c,x,y,glow?1.5:2+i%4,glow?1.8:1.4,glow?'#ff9b4bb6':r.area===0?'#aea69e70':'#60565470');
 }
 const form=g.currentGem();
 round(c,22,18,238,59,9,'#241613ec');
 text(c,'REINA  ·  '+Math.ceil(p.hp)+' / '+p.max+' HP',36,39,13,'#f7e6d1','left',true);
 round(c,36,47,207,5,2,'#714738');
 if(p.hp>0)round(c,36,47,207*p.hp/p.max,5,2,GEM[form].color);
 text(c,GEM[form].name??form,36,68,12,GEM[form].color,'left',true);
 round(c,335,18,450,64,9,'#241613ec');
 text(c,'VOLCANO  /  '+a.screen+' OF '+r.areas.length,W/2,41,13,'#f7b476','center',true);
 text(c,r.done?'Escaped the volcano':a.name,W/2,68,23,'#fff2de','center',true);
 if(g.d.caldera&&g.d.hp>0){
  round(c,856,20,241,47,8,'#241613ec');
  text(c,'CALDERA BRUTE',872,40,13,'#ffe2c7','left',true);
  round(c,872,48,210,5,2,'#714738');
  round(c,872,48,210*g.d.hp/g.d.max,5,2,'#ff8b49');
 }
 const stone=volcanoGemAt(g);
 const frost=form==='ice'&&r.frostTarget(g);
 const msg=r.done?'Level complete':r.flash?.until>g.frame?r.flash.text:r.respawn?'Returning to the checkpoint':
   stone&&onFloor(p)?'Up / D-pad Up · Take '+stone[1]+' gem':
   frost?'Unique  ·  E / R2  ·  Cool the marked seam':a.hint;
 round(c,160,H-51,800,31,8,'#241613e8');
 text(c,msg,W/2,H-31,14,'#fff1dc','center',true);
}
