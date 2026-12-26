// Moonveil's ferryman of the dead. Draw each cel at the same floating pivot.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const root=path.join(__dirname,'../dist/assets/necromancer');
fs.mkdirSync(root,{recursive:true});
const m={creature:'necromancer',cell:[384,352],centerX:192,centerY:176,pivot:'center',grounded:false,idleHeight:278,motionCheck:true,moves:{}};
const {sin,cos,PI}=Math;
function draw(c,move,i){
 const t=i/12*2*PI,u=i/11,b=sin(t),h=cos(t);
 const cast=Math.sin(Math.min(1,i/9)*PI/2);
 const beam=move==='beams'?cast:0,wave=move==='wave'?cast:0;
 const drain=move==='drain'?cast:0,strike=move==='sneak'?cast:0;
 const bind=move==='fuse'?1:0,fall=move==='defeat'?Math.min(1,u*1.35):0;
 const raise=move==='raise'?1:bind*(.68+.32*h),summon=move==='summon'?sin(u*PI):0;
 const pain=move==='hurt'?sin(PI*Math.pow(1-u,3)):0;
 const reel=move==='reel'?sin(PI*Math.sqrt(u)):pain*.91+fall*.52;
 const mist=move==='fade-out'?u:move==='fade-in'?1-u:0;
 const flee=move==='evade'?sin(u*PI):0,wind=(move==='glide'?1:0)+flee*1.65;
 const ink='#160e13',rim='#c28955',gold='#e8b968';
 function grad(x,y,X,Y,...cols){
  const g=c.createLinearGradient(x,y,X,Y);cols.forEach((v,j)=>g.addColorStop(j/(cols.length-1),v));return g;
 }
 const cloth=(x,w)=>grad(x,0,x+w,0,'#26161b','#68402c','#341f1c','#160e12','#523021','#976142','#301b18');
 const brass=grad(0,-10,0,11,'#feeaa0','#80502c','#d0a25c','#452820');
 function p(d,fill,line=ink,width=1.4){
  const a=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(a)}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(a)}
 }
 function line(d,col,w=1){p(d,null,col,w)}
 function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill()}
 function glow(x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#bcffb4');g.addColorStop(.28,'#1cff8c99');g.addColorStop(1,'#00ff8300');dot(x,y,r,g)
 }
 c.lineJoin=c.lineCap='round';c.translate(192,176);
 if(bind){
  for(let j=0;j<2;j++){
   const X=(j?1:-1)*(96+22*h),Y=-42+32*sin(t+j*PI);
   glow(X,Y,35);
   for(let k=0;k<3;k++){
    c.strokeStyle=['#3cdb9280','#9bffca','#f4ffd9'][k];c.lineWidth=3-k;
    c.beginPath();c.ellipse(X,Y,20+k*4,9+k*3,t*2+j,0,PI*2);c.stroke();
   }
   for(let k=0;k<11;k++)dot(X+30*cos(k*2+t),Y+30*sin(k*2+t),1.5,'#99ffda');
  }
 }
 if(pain){
  c.translate(-14*pain,5*pain);
  for(let j=0;j<14;j++){
   const a=j*2.4+t*.1,r=29+85*u;
   line(`M${16+r*cos(a)} ${-40+r*sin(a)} l${pain*21*cos(a)} ${pain*21*sin(a)}`,'#ffcfa0',2);
  }
 }
 if(move==='defeat'){
  drawRemains(c,u,cloth,grad,p,line,dot);
  if(fall>=1)return;
  c.globalAlpha=1-fall*fall;
  c.translate(-12*fall,fall*71);c.rotate(-.22*fall);c.scale(1,1-.65*fall);
  c.filter='grayscale('+Math.min(1,u*3)+')';
 }
 c.rotate(-.23*reel+.08*summon+.1*strike-.06*wave+.025*b-.08*wind-.12*mist);
 const sweep=30*wind+11*sin(t-.8)+mist*36;
 const hem=133-13*wind-19*mist;
 // Trailing mantle, separate gores fanning out below the belt.
 p(`M-29 -81 Q-55 -47 -48 6 Q-50 84 ${-86-sweep} ${hem-9} Q-33 118 44 132 L32 -47Z`,cloth(-84,115));
 for(let j=0;j<10;j++){
  const v=j/10,x=-34+v*65,X=-78+v*133-sweep*(1-v*.64),y=hem+sin(t+v*7)*7+v*wind*9;
  const w=18+4*sin(t+j);
  p(`M${x} -34 Q${x-3} 73 ${X-8} ${y} q${w*.5} 5 ${w+3} 0 Q${x+11} 67 ${x+11} -41Z`,grad(x,8,X+w,96,'#1a1011','#4a281c','#321b18','#130e12'));
  line(`M${x+3} -15 Q${x+1} 67 ${X-5} ${y-2} q7 3 14 1`,j===6?rim:'#966044',j===6?2:1);
  line(`M${x+6} 2 Q${x+3} 82 ${X+1} ${y-6}`,'#09081099',3);
 }
 // Raised sleeve and articulated claw.
 c.save();c.translate(19,-77-9*beam+15*bind);c.rotate(-.13*bind*h-.82*raise+.65*summon+1.04*reel-.57*beam-.35*wave+.27*drain+.9*strike+.18+.13*b+.33*wind-.58*mist);
 const hand=83-32*raise-24*reel+7*h-13*flee;
 p(`M-9 0 Q32 8 ${hand-8} -17 Q75 71 30 ${153-28*wind+8*h} Q12 63 -16 42Z`,cloth(4,78));
 for(let j=0;j<5;j++)line(`M3 ${j*8} Q47 ${j*14+12} ${hand-10-j*4} -12`,'#a46f49',1.2);
 line(`M${hand-9} -16 Q75 71 30 ${150-28*wind+8*h}`,rim,2);
 c.translate(hand,-11);c.rotate(.13*h-.24*wind-.35*raise+.28*summon);
 p('M-10 -5 L13 -8 22 -4 21 2 10 4 -8 6Z',cloth(-8,27));
 for(let j=0;j<4;j++){
  const y=-6+j*3,l=36-j*2,a=y-4+j*3+5*sin(t+j*.6);
  line(`M14 ${y} L${l-5} ${a} l6 ${4+j} 4 1`,ink,4);
  line(`M14 ${y} L${l-5} ${a} l6 ${4+j} 4 1`,'#cca17d',2);
  dot(14,y,1.4,gold);
 }
 line('M10 1 Q17 10 23 11','#b68864',3);glow(29,11,12+4*b+mist*13);c.restore();
 // Fitted tunic, belt and phial.
 p('M-39 -85 L33 -85 26 -22 Q-7 -13 -34 -23Z',cloth(-37,70));
 for(let j=-3;j<=3;j++)line(`M${j*10} -79 L${j*7} -23`,'#af774a',.85);
 p('M-36 -32 Q-5 -24 29 -33 L30 -23 Q-3 -14 -37 -22Z','#291b19','#9c6638');
 p('M-4 -29 L10 -29 11 -18 -4 -18Z','#45281d',gold,1.8);
 c.save();c.translate(-21,-23);c.rotate(.18+.15*b+.32*wind);
 p('M-13 2 L10 2 12 29 Q0 36 -14 31Z',cloth(-13,25),rim);
 p('M-14 3 L10 3 9 13 -1 17 -14 12Z','#533424','#c18b52',1);dot(-1,13,2,gold);c.restore();
 line('M24 -25 L26 -7',gold,2);dot(26,-5,6,ink);dot(26,-5,4,'#267358');dot(25,-6,2,'#bbff99');
 // Shoulder shawl gathered at a clasp.
 p('M-22 -101 Q-41 -95 -54 -50 Q-13 -54 8 -68 Q32 -43 62 -80 L28 -94Z',cloth(-50,108));
 for(let j=0;j<4;j++){
  const y=-55-j*8;
  line(`M-48 ${y} Q-12 ${y-2} 9 -78 Q35 ${y+6} 55 -81`,'#140d12',4);
  line(`M-48 ${y-2} Q-12 ${y-4} 9 -80 Q35 ${y+4} 55 -83`,'#ae774e',1.2)
 }
 dot(9,-76,5,gold);dot(9,-76,3,'#362022');
 // Deep hood opening. No visible face behind the lights.
 c.save();c.translate(3,-79+3*b);c.rotate(.47*fall-.23*raise+.43*reel+.05*h+.21*flee-.15*mist);
 p('M-34 -7 Q-44 -18 -24 -49 Q-12 -76 10 -57 Q31 -39 33 -14 Q17 1 7 1Z',cloth(-33,62),'#110b10',2);
 p('M-18 -17 Q5 -53 31 -22 Q34 -8 9 -1 Q-8 -4 -18 -17Z','#040408','#915936',2);
 line('M-34 -13 Q-21 -44 -7 -55 Q7 -63 20 -41 M-31 -8 Q-10 -44 8 -44 Q22 -42 29 -30',rim,1.3);
 for(const x of [4,21]){glow(x,-16,11);line(`M${x-4} ${x===4?-18:-14} l7 ${x===4?4:-4}`,'#beffda',2.3)}
 c.restore();
 // Staff sleeve. Hand, haft, rings and jewel move together.
 c.save();c.translate(-36-9*raise+45*strike+34*drain,-69-16*raise+8*bind+24*reel+12*summon-19*wave-14*beam);c.rotate(.32*raise+.08*h+.18*flee-.17*mist);
 p(`M8 -6 Q-17 3 -31 ${-6+5*b} Q-36 33 ${-46-wind*12} ${118+9*b} Q-7 74 13 13Z`,cloth(-42,50));
 for(let j=0;j<4;j++)line(`M${-29+j*6} 0 Q${-32+j*8} 55 ${-42-wind*12} ${110-j*7+9*b}`,'#916044',1.1);
 if(move==="defeat"){c.restore();return;}
 c.translate(-28,-4+6*b);c.rotate(-.89*raise+.66*summon-.34*reel+1.41*drain+1.34*strike-.35*beam+.22*wave+.06*b-.15*wind+.21*mist);
 c.save();c.scale(1,1-.41*drain-.49*strike);
 p('M-3 -32 L3 -32 2 187 0 195 -3 185Z',grad(-3,0,3,0,'#291d1d','#b29462','#39241b'));
 c.restore();
 for(const y of [-27,-23,-19,12,16,176*(1-.41*drain-.49*strike)])p(`M-5 ${y}h10v3h-10Z`,gold);
 for(let j=0;j<4;j++)line(`M-6 ${j*4-6} q5 -4 13 0`,'#391e1c',5),line(`M-6 ${j*4-7} q5 -4 13 0`,'#bd9975',2.5);
 for(const [w,col] of [[7,ink],[5,'#936338'],[1.2,gold]]){
  c.beginPath();c.arc(0,-44,15,0,PI*2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 glow(0,-44,21+b*4+mist*10);
 p('M0 -55 L6 -44 0 -33 -6 -44Z','#069766','#aaffb8');p('M0 -54 L1 -43 -5 -44Z','#e2ffce',null);
 c.restore();
}
function drawRemains(c,u,cloth,grad,p,line,dot){
 const s=Math.min(1,Math.max(0,(u-.14)*1.42)),v=s*s*(3-2*s);
 c.save();
 // The staff pivots at the foot as the crystal breaks.
 c.translate(-56+174*v,126);c.rotate(-1.54*v);
 line('M0 0V-220','#160e13',9);line('M0 0V-220','#a17142',5);line('M-2 0V-220','#edd493',1);
 for(const y of [-215,-211,-203,-181,-178,-14])line('M-4 '+y+'h8','#eeb76a',3);
 for(const sign of [-1,1]){
  c.save();c.translate(sign*v*9,-228+v*4);c.rotate(sign*v*.68);
  c.beginPath();c.arc(0,0,14,sign>0?-PI/2:PI/2,sign>0?PI/2:PI*1.5);c.strokeStyle='#cd9550';c.lineWidth=4;c.stroke();
  c.scale(sign,1);p('M0 -12 L8 0 0 11 3 1Z',u<.22?'#44ffb8':'#455e66','#bdffe4');c.restore();
 }
 c.restore();
 c.save();c.globalAlpha=Math.min(1,s*2);
 for(let j=0;j<13;j++){
  const q=j/12,x=(q-.5)*(108+78*v),Y=125+6*sin(j*5),h=(1-s)*(90+58*sin(q*PI))+10+7*cos(j);
  p(`M${x-16} ${Y} Q${x+12} ${Y-h*.4} ${x*(.4+.32*v)-17} ${Y-h} Q${x+7} ${Y-h-8} ${x+18} ${Y} q-11 8 -34 0`,cloth(x-15,34),'#211117');
  line(`M${x-14} ${Y-1} Q${x+7} ${Y-h*.3} ${x*(.4+.32*v)-14} ${Y-h}`,'#b78551',1.4);
 }
 c.translate(-25,104-62*(1-v));c.rotate(-.46+.56*v);
 p('M-35 8 Q-28 -34 -1 -22 Q37 -15 40 9 Q9 24 -35 8',cloth(-40,80),'#271416',2);
 p('M-28 7 Q1 -13 30 7 Q15 18 -28 7','#0f0911','#a37750',2);
 dot(27,10,4,'#d6a458');c.restore();
 for(let k=0;k<32;k++){
  const a=(u*1.32-k%7*.05);
  if(a<=0||a>=1)continue;
  c.save();c.globalAlpha=1-a;dot(68*sin(k*8+a*1.6)+a*35,48-k%11*8-a*92,2+k%3,k%2?'#68edb3':'#f3ce79');c.restore();
 }
}
for(const move of ['float','glide','evade','fade-out','fade-in','beams','wave','drain','sneak','summon','raise','reel','hurt','fuse','defeat']){
 const out=createCanvas(2304,704),ctx=out.getContext('2d');
 for(let i=0;i<12;i++){
  const c=createCanvas(384,352),a=c.getContext('2d');
  draw(a,move,i);
  if(move.startsWith('fade')){
   const q=(move==='fade-in'?11-i:i)/12;
   a.globalCompositeOperation='destination-out';
   for(let x=0;x<384;x+=2){
    const y=352-q*360+q*40*sin(x*.07+i*.4)+q*15*cos(x*.23);
    a.fillRect(x,y,2,400);
   }
  }
  ctx.drawImage(c,i%6*384,Math.floor(i/6)*352);
 }
 fs.writeFileSync(path.join(root,move+'.png'),out.toBuffer('image/png'));
 m.moves[move]={file:move+'.png',frames:12,cols:6,loop:['float','glide','raise','fuse'].includes(move)};
}
fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(m,null,2)+'\n');
