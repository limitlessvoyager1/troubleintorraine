// Duskrise mini-boss. Stomp targets are sampled without replacement per leap.
const OREMAN={height:199,radius:66,hp:295,stun:210,
 moves:{stomp:{tell:34,active:117,recover:35},bash:{tell:33,active:17,recover:32},
 ore:{tell:19,active:12,recover:26},ram:{tell:30,active:25,recover:30}}};
const OREMAN_ART=Object.fromEntries(['idle','hop','raise','bash','throw','kneel',...Array.from({length:8},(_,i)=>'walk'+i),'ore']
 .map(pose=>[pose,{src:'assets/oreman-'+pose+'.webp'}]));

function makeOreman(g,x){
 return {...freshActor(x,OREMAN.hp,-1),kind:'dwarf',hasAxe:false,elementRules:true,
  weaknesses:['storm','lightning','wind'],resistances:['earth','fire'],
  oreman:{next:g.frame+49,shots:[],debris:[],armorUntil:0,ore:true,distance:0}};
}
function oremanArmored(g,e){return e.oreman.armorUntil<=g.frame;}
function oremanBreakArmor(g,e){
 const s=e.oreman;
 s.armorUntil=g.frame+OREMAN.stun;s.move=null;s.next=s.armorUntil+20;
 e.recoil=e.vy=e.stagger=e.down=0;
 g.fx?.('dust',e.x,e.y,{life:32});
 g.sound?.('earthBreak');
}
function oremanHurt(g,e,raw,element,move,source){
 if(!e.oreman)return;
 if(raw>=12&&['storm','wind','lightning'].includes(element)&&
   (raw>=18||source?.raijin||source?.tenrai||source?.stormAir||source?.otatsu||/Raijin|Tenrai|Tatsumaki|Tornado|Ōtatsu/.test(move))){
  oremanBreakArmor(g,e);return;
 }
 if(!oremanArmored(g,e)){e.oreman.move=null;e.oreman.next=Math.max(e.oreman.next,g.frame+18);}
}
function oremanHit(g,e,damage,force,dir,move,launch=0){
 return g.applyDamage('hero',damage,force,dir,'Oreman · '+move,launch,'normal',0,e);
}
function startOremanMove(g,e,id){
 const m={id,at:g.frame,dir:Math.sign(g.p.x-e.x)||e.face,hit:false};
 e.face=m.dir;e.oreman.move=m;e.oreman.last=id;
 g.sound?.(id==='ore'?'statueClang':'ruinsGrind');
 return m;
}
function oremanBounds(g){
 return g.oremanBounds?.()??[W+63,ARENA_END-65];
}
function updateOremanHazards(g,e){
 const s=e.oreman,f=g.frame,p=g.p,[left,right]=oremanBounds(g);
 s.debris=s.debris.filter(q=>{
  const age=f-q.at,y=448-Math.max(0,age-29)*17;
  if(age>=29&&!q.hit&&Math.abs(q.x-p.x)<24&&y>p.y&&y<p.y+128){
   q.hit=oremanHit(g,e,11,190,Math.sign(p.x-q.x)||1,'Mad Stomp debris');
  }
  if(age===56)g.fx?.('dust',q.x,e.floorY,{life:21});
  return age<58;
 });
 s.shots=s.shots.filter(q=>{
  q.x+=q.dir*q.speed;q.left-=q.speed;
  if(!q.hit&&Math.abs(q.x-p.x)<(q.wave?34:19)&&p.y<q.y+(q.wave?58:15)&&p.y+119>q.y-10){
   q.hit=oremanHit(g,e,q.wave?15:11,q.wave?325:225,q.dir,q.wave?'Two-handed ground bash':'Ore throw');
  }
  return !q.hit&&q.left>0&&q.x>left-70&&q.x<right+70;
 });
}
function updateOreman(g,e){
 updateOremanHazards(g,e);
 if(!e.hp)return;
 const p=g.p,s=e.oreman,f=g.frame,[left,right]=oremanBounds(g);
 const armor=oremanArmored(g,e);
 if(armor){e.stagger=e.down=0;e.recoil=e.vy=0;}
 if(!armor||e.frozenUntil>f||e.manipulated)return;
 const m=s.move,dist=Math.abs(p.x-e.x);
 if(!m){
  e.face=Math.sign(p.x-e.x)||e.face;
  if(g.options.ai==='idle'||!p.hp)return;
  if(dist>455){
   const from=e.x;e.x=clamp(e.x+e.face*2.15,left,right);s.distance+=Math.abs(e.x-from);return;
  }
  if(f<s.next)return;
  const priorities=dist<140?['ram','bash','stomp']:dist<285?['bash','stomp','ram','ore']:['ore','stomp','bash'];
  startOremanMove(g,e,priorities.find(id=>id!==s.last&&(id!=='ore'||s.ore))??'stomp');return;
 }
 const def=OREMAN.moves[m.id],age=f-m.at-def.tell;
 if(age<0)return;
 if(age>=def.active){
  e.y=e.floorY;
  if(age>=def.active+def.recover){s.move=null;s.next=f+13;}
  return;
 }
 if(m.id==='stomp'){
  const beat=age%39;
  e.y=e.floorY+Math.sin(beat/38*Math.PI)*68;
  if(beat===36){
   g.fx?.('dust',e.x,e.floorY,{life:25});g.sound?.('earthCrash');g.earthShake?.(10);
   const stride=(right-left)/5,slots=[0,1,2,3,4];
   for(let i=0;i<3;i++){
    const slot=slots.splice(Math.floor(Math.random()*slots.length),1)[0];
    s.debris.push({x:left+slot*stride+stride*(.22+Math.random()*.56),at:f+i*6,hit:false});
   }
  }
 }else if(m.id==='bash'&&age===0){
  for(const dir of [-1,1])s.shots.push({x:e.x+dir*43,y:e.floorY+13,dir,wave:true,speed:12,left:355});
  g.fx?.('dust',e.x,e.floorY,{life:31});g.sound?.('earthCrash');g.earthShake?.(14);
 }else if(m.id==='ore'&&age===0){
  s.shots.push({x:e.x+m.dir*47,y:e.y+97,dir:m.dir,speed:19,left:470});
  g.sound?.('stoneToss');
 }else if(m.id==='ram'){
  e.x=clamp(e.x+m.dir*8.7,left,right);
  if(!m.hit&&(p.x-e.x)*m.dir>=-42&&dist<130&&p.y<e.y+129&&p.y+110>e.y)
   m.hit=oremanHit(g,e,18,535,m.dir,'Shoulder ram',155);
 }
}
function paintOremanOre(c,x,y,size,angle=0){
 const image=art.oreman?.ore?.image;if(!image)return;
 c.save();c.translate(x,y);c.rotate(angle);
 c.drawImage(image,-size*.5,-size*.43,size,size*.86);c.restore();
}
function paintOreman(c,g,offset,e,scale=1){
 const s=e.oreman,m=s.move,def=m&&OREMAN.moves[m.id],age=m?g.frame-m.at-def.tell:0;
 const pose=!oremanArmored(g,e)?'kneel':m?age>=def.active?'idle':
  m.id==='stomp'?(age>=0&&age%39<35?'hop':'bash'):
  m.id==='bash'?(age<0?'raise':'bash'):m.id==='ore'?'throw':age<0?'kneel':'bash':
  Math.abs(g.p.x-e.x)>455&&g.options.ai!=='idle'?'walk'+Math.floor(s.distance/12)%8:'idle';
 const x=e.x-offset,y=FLOOR-e.y,img=art.oreman?.[pose]?.image;
 if(img&&(e.hp||g.frame-(e.defeatAt??g.frame)<44)){
  ellipse(c,x,FLOOR-e.floorY+3,65*scale,9,'#1f172a85');
  c.save();c.translate(x,y);c.scale(e.face>0?-scale:scale,scale);
  const heights={kneel:142,bash:158,raise:235,hop:165};
  const h=heights[pose]??199,w=h*img.width/img.height;
  c.globalAlpha=e.hp?1:clamp(1-(g.frame-e.defeatAt)/44,0,1);
  if(e.flash>g.frame)c.filter=oremanArmored(g,e)?'brightness(1.66)':'brightness(1.25)';
  c.drawImage(img,-w*.52,-h,w,h);c.restore();
 }
 for(const q of s.shots){
  if(q.wave){
   for(let i=0;i<5;i++)paintOremanOre(c,q.x-offset-i*q.dir*14,FLOOR-q.y-6-i%3*8,54-i*5,q.dir*(i*.3+g.frame*.06));
  }else paintOremanOre(c,q.x-offset,FLOOR-q.y,39,g.frame*q.dir*.14);
 }
 for(const q of s.debris){
  const age=g.frame-q.at;if(age<0)continue;
  const x=q.x-offset,base=FLOOR-e.floorY;
  if(age<29){
   ellipse(c,x,base,24,5,'rgba(250,179,119,'+(.32+age*.015)+')');
   stroke(c,x,Math.max(0,base-415),x,base-5,'#f0ad6346',1.4);
  }else paintOremanOre(c,x,base-448+(age-29)*17,47,age*.17);
 }
}
