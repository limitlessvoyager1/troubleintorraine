const MARSH_PLATFORM_TUNING=Object.freeze({lilyStand:90,lilySink:30,lilyReset:180,lilyRise:26,idleBump:120,retryBump:210});
const marshPlatform=(kind,left,right,waterX,rise,base)=>({kind,left,right,waterX,rise,base});
const MARSH_PLATFORMS=[
 [marshPlatform('stump',259,305,282,50,20),marshPlatform('hummock',580,779,659,23,13)],
 [
  {...marshPlatform('boat',193,397,293,9,17),artWidth:296,artX:276},marshPlatform('bench',224,267,293,19,0),
  {...marshPlatform('log',525,875,700,34,27),artWidth:380}
 ],
 [331,531,742].map((x,i)=>({...marshPlatform('lily',x-63,x+63,x,8,10),artWidth:145,drift:19,phase:i*2,sprite:i===1?'lily-plain':'lily'})),
 [],
 [marshPlatform('stump',247,312,278,50,24),marshPlatform('hummock',528,676,602,18,14)],
 [338,560,780].map(x=>({...marshPlatform('log',x-92,x+92,x,22,24),artWidth:199,sinkAfter:52})),
 [
  {...marshPlatform('dock',174,297,213,88,25),artWidth:236,artX:288},
  {...marshPlatform('dock',329,405,213,88,25),concealed:true},
  {...marshPlatform('lily',434,570,500,7,9),artWidth:152},
  {...marshPlatform('lily',596,721,659,7,9),artWidth:143,sprite:'lily-plain'},
  {...marshPlatform('hummock',721,922,779,25,18),artWidth:222},marshPlatform('stump',850,901,853,103,23)
 ],
 [...[450,580,710].map(x=>marshPlatform("rune",x-40,x+40,x,22,22)),
  ...[515,645].map(x=>({...marshPlatform("lily",x-55,x+55,x,0,13),sinkAfter:90}))]
];
const MARSH_FLOATS=new Set(['boat','bench','log','lily']);
function makeMarshPlatforms(g,index,area){
 const runs=marshWaterRuns(area);
 return MARSH_PLATFORMS[index].map(p=>{
  const water=FLOOR-marshWaterline(g,p.waterX,runs.find(run=>p.waterX>=run[0].left-18&&p.waterX<=run.at(-1).right+18)??[]),top=water+p.rise;
  return {...p,water,top,current:top};
 });
}
const marshHardCover=kind=>['boat','bench','dock','hummock','root','stump'].includes(kind);
function marshPlatformSolid(platform){
 return !platform.underwater&&(!platform.releaseAt||platform.current>platform.top-15);
}
function marshPlatformSurfaces(r){
 return (r.platforms??[]).filter(marshPlatformSolid).map(p=>({...ruinsStone(p.left,p.right,p.current,p.kind,p.current-23),marshPlatform:p}));
}
function marshPlatformAt(g,actor){
 if(!g.ruins?.marsh)return null;
 const x=ruinsLocal(actor.x);
 return g.ruins.platforms.find(p=>marshPlatformSolid(p)&&x>=p.left-.5&&x<=p.right+.5&&
  Math.abs(actor.y-p.current)<2&&Math.abs(actor.vy??0)<1)??null;
}
function marshPlatformBelow(g,actor){return Boolean(marshPlatformAt(g,actor));}
function marshBiteBlocked(g,x,y,dx,dy){
 if(!g.ruins?.marsh)return false;
 const target=marshPlatformAt(g,g.p);
 if(target&&marshHardCover(target.kind)&&y-36<target.current)return true;
 return g.ruins.platforms.some(p=>marshHardCover(p.kind)&&segmentBoxEntry(x,y,dx,dy,
  ruinsWorld(p.left),ruinsWorld(p.right),p.current-23,p.current)!==null);
}
function tickMarshPlatforms(g){
 const r=g.ruins,p=g.p,f=g.frame,t=MARSH_PLATFORM_TUNING;
 const rider=marshPlatformAt(g,p);
 for(const platform of r.platforms){
  const previous=platform.current,on=rider===platform;
  if(on){
   if(platform.entered===undefined){platform.entered=f;platform.bob=f;}
   if(g.input.x)platform.idleSince=f;
   platform.idleSince??=f;
  }else{platform.entered=undefined;platform.idleSince=undefined;}
  if(platform.drift){
   const dx=platform.drift*Math.sin(f*.024+platform.phase)-(platform.shift??0);
   platform.shift=(platform.shift??0)+dx;
   platform.left+=dx;platform.right+=dx;platform.waterX+=dx;
   if(on)p.x+=dx;
  }
  const delay=platform.sinkAfter??(platform.kind==='lily'?t.lilyStand:Infinity);
  if(!platform.releaseAt&&on&&f-platform.entered>=delay)platform.releaseAt=f;
  const mobile=platform.kind==='log'||platform.kind==='lily';
  const nearby=mobile&&on&&f-platform.idleSince>=t.idleBump&&f>=(platform.bumpReady??0)&&
   r.colossi.find(e=>e.hp&&colossusHidden(e)&&e.x>=ruinsWorld(platform.left-42)&&e.x<=ruinsWorld(platform.right+42));
  if(nearby){
   if(platform.kind==='lily')platform.releaseAt=f;
   platform.bump=f;platform.bumpReady=f+t.retryBump;
   p.recoil=(p.x<nearby.x?-1:1)*338;
   p.vy=124;p.floorY=0;p.leap=null;
   marshFX(g,'splash',p.x,49,24);g.sound?.('marshThud');
  }
  if(platform.releaseAt){
   const age=f-platform.releaseAt;
   const below=age<t.lilySink?age/t.lilySink:age<t.lilySink+t.lilyReset?1:
    Math.max(0,1-(age-t.lilySink-t.lilyReset)/t.lilyRise);
   platform.current=platform.top-below*34;
   platform.underwater=below>=.44;
   if(age>=t.lilySink+t.lilyReset+t.lilyRise){platform.releaseAt=undefined;platform.underwater=false;}
  }else if(MARSH_FLOATS.has(platform.kind)){
   const phase=platform.waterX*.13+f*.073;
   const age=f-(platform.bob??-Infinity),settle=Math.sin(age<20?age*.39:0)*2*Math.max(0,1-age/20);
   platform.current=platform.top+Math.sin(phase)*(platform.kind==='log'?1.5:2)+settle;
  }else platform.current=platform.top;
  if(on&&marshPlatformSolid(platform)&&!nearby)p.floorY=p.y=platform.current;
  else if(on&&previous!==platform.current)p.floorY=0;
 }
}
function paintMarshPlatforms(c,g){
 const f=g.visualFrame;
 for(const p of g.ruins.platforms){
  if(p.kind==='bench'||p.concealed||p.underwater&&p.current<p.top-29)continue;
  const image=art.marshProps?.[p.sprite??p.kind]?.image;
  if(!image)continue;
  const x=p.artX??(p.left+p.right)/2,width=p.artWidth??p.right-p.left,y=FLOOR-p.current;
  const inWater=Boolean(marshWaterAt(g,ruinsWorld(p.waterX)));
  const waterline=inWater?marshWaterline(g,p.waterX):FLOOR;
  const shake=p.bump!==undefined?Math.sin((g.frame-p.bump)*1.6)*Math.max(0,1-(g.frame-p.bump)/21)*3:0;
  const fog=clamp(p.water/111,0,1),extra=p.kind==='log'?28:p.kind==='boat'?38:p.kind==='hummock'?42:p.kind==='lily'?23:p.kind==='stump'?4:0;
  const spriteY=y-extra,spriteHeight=p.rise+p.base+extra,left=x-width/2;
  c.save();c.translate(shake,0);
  if(inWater){
   c.save();c.beginPath();c.rect(left-8,waterline,width+16,27);c.clip();
   c.translate(0,waterline);c.scale(1,-.28);c.translate(0,-waterline);
   c.globalAlpha=.16-fog*.04;c.filter='blur(2px)';
   c.drawImage(image,left,spriteY,width,spriteHeight);c.restore();
   c.save();c.globalAlpha=.27;c.drawImage(image,left,spriteY,width,spriteHeight);c.restore();
   c.beginPath();c.rect(left-4,spriteY-4,width+8,Math.max(0,waterline-spriteY+5));c.clip();
  }
  c.globalAlpha=p.underwater?.28:1-fog*.13;
  if(fog>.22)c.filter='saturate('+(1-fog*.28)+') brightness('+(1+fog*.10)+')';
  c.drawImage(image,left,spriteY,width,spriteHeight);c.restore();
  if(!inWater)continue;
  const contact=c.createLinearGradient(x-width*.52,0,x+width*.52,0);
  contact.addColorStop(0,'#a4bca100');contact.addColorStop(.24,'#a4bca164');
  contact.addColorStop(.64,'#82978564');contact.addColorStop(1,'#a4bca100');
  ellipse(c,x+shake,waterline+3,width*.57,6,contact);
  stroke(c,x+shake-width*.44,waterline+1,x+shake+width*.45,waterline+1,contact,1.3);
  for(let i=0;i<2;i++){
   const u=(f+i*28+p.waterX)%56/56;
   c.beginPath();c.ellipse(x+shake,waterline+2,width*(.33+u*.20),1.6+u*5,0,0,Math.PI*2);
   c.strokeStyle=rgb('191,207,172',(1-u)*.27);c.lineWidth=1;c.stroke();
  }
 }
}
