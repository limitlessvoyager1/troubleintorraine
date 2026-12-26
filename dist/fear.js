// Fear belongs to the victim. Resistance tracks individual casters, even if
// another caster intervenes. A checkpoint forgets both the effect and history.
function inflictFear(g,source){
 const {p,frame:f}=g;
 if(!source||p.hp<=0||g.ruins?.protected>f)return false;
 const history=p.fearHistory??=new Map();
 for(const [enemy,last] of history)if(f-last.at>=20*HZ)history.delete(enemy);
 const count=(history.get(source)?.count??0)+1;
 history.set(source,{at:f,count});
 const duration=Math.max(1.5,5-count)*HZ;
 p.fear={source,count,start:f,until:f+duration,missed:p.fear?.missed??false,flinch:0};
 return true;
}
function clearFear(p){
 p.fear=null;
 p.fearHistory=null;
}
function tickFear(g){
 const {p,frame:f}=g;
 if(p.hp<=0||g.ruins?.respawn){clearFear(p);return;}
 if(p.fear&&f>=p.fear.until+24)p.fear=null;
 if(p.fearHistory){
  for(const [enemy,last] of p.fearHistory)if(f-last.at>=20*HZ)p.fearHistory.delete(enemy);
  if(!p.fearHistory.size)p.fearHistory=null;
 }
}
function fearMiss(g,cmd){
 const {p,frame:f}=g,s=p.fear;
 if(!s||f>=s.until||p.hp<=0||p.down>f||p.stagger>f)return false;
 // Keep evasive inputs reliable, including attacks outside the camera.
 if(cmd==='dodge'||cmd==='guard'||s.missed){s.missed=false;s.flinch=0;return false;}
 s.missed=Math.random()<.25;
 s.flinch=s.missed?Math.min(f+10,s.until):0;
 return s.missed;
}
function fearPose(g){
 const {p,frame:f}=g,s=p.fear;
 if(!s||p.hp<=0||!onFloor(p)||p.vy||p.move||p.leap||p.shield||p.transform||p.spiritFall||
    p.stagger>f||p.down>f||p.spiritFrozen>f||g.chargeGesture||g.manipulation||g.ruins?.possession||
    g.ruins?.hang||g.input.y>.5||Math.abs(p.speed)>1&&s.flinch<=f)return null;
 if(f<s.until)return 'stage23_fear_'+Math.floor((f-s.start)/3)%12;
 if(f<s.until+24)return 'stage23_snap-out_'+Math.floor((f-s.until)/2);
 return null;
}
function paintFear(c,g,offset){
 const {p,frame:f}=g;
 paintVenomTint(c,2,t=>paintHero(t,g,offset),'#9ce5ff');
 c.save();
 c.translate(p.x-offset,FLOOR-p.y);
 c.fillStyle='#cefbff';
 for(let i=0;i<9;i++){
  const t=((f+i*17)%54)/54,x=(i%2?1:-1)*(36+12*Math.sin(i+5*t)),y=-14-155*t;
  c.globalAlpha=Math.sin(Math.PI*t)*.84;
  c.fillRect(x-2,y,5,1);c.fillRect(x,y-3,1,7);
 }
 c.restore();
}
function paintFearHUD(c,g){
 const s=g.p.fear;
 if(!s||g.frame>=s.until)return;
 const left=(s.until-g.frame)/HZ;
 c.save();c.translate(32,176);
 round(c,0,0,124,29,7,'#071733ed');
 c.fillStyle='#b4edff';
 c.beginPath();c.arc(16,13,9,Math.PI,2*Math.PI);
 c.lineTo(25,24);c.lineTo(20,20);c.lineTo(16,24);c.lineTo(12,20);c.lineTo(7,24);c.fill();
 c.fillStyle='#112945';c.fillRect(12,10,3,6);c.fillRect(18,10,3,6);
 text(c,'FEAR   '+(Math.ceil(left*10)/10).toFixed(1)+'s',34,19,13,'#caf4ff','left',true);
 c.restore();
}
