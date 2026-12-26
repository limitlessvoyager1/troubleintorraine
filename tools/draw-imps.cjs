// Run from the repository root with @napi-rs/canvas installed.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('node:fs');
const {sin,cos,PI}=Math, ink='#20101f',gold='#ffc460',black='#181421';
let c,red,skin,shade,light,deep;
function group(x,y,r,fn,sx=1,sy=1){
 c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore();
}
function draw(p,f,s=ink,w=1.7){
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function path(d,...args){draw(new Path2D(d),...args)}
function oval(x,y,a,b,f,s=ink,w,r=0){
 const p=new Path2D();p.ellipse(x,y,a,b,r,0,2*PI);draw(p,f,s,w)
}
function stroke(d,s,w){path(d,null,s,w)}
function grad(x,y,r,a,b,d){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,a);g.addColorStop(.58,b);g.addColorStop(1,d);return g;
}
function flesh(x,y,r){return grad(x,y,r,light,skin,shade)}
function ring(x,y,r){oval(x,y,r,r*1.23,null,ink,3.5);oval(x,y,r,r*1.23,null,gold,1.5)}
function limb(x,y,X,Y,a,b){
 const h=Math.hypot(X-x,Y-y);
 group(x,y,Math.atan2(y-Y,x-X)+PI/2,()=>{
  path(`M${-a} 0 Q${-a*1.2} ${h*.44} ${-b} ${h} Q0 ${h+b*1.6} ${b} ${h} Q${a*1.35} ${h*.28} ${a} 0 Q0 ${-a*1.7} ${-a} 0`,flesh(a*.45,h*.34,h*.72));
  stroke(`M${a*.55} 0 Q${a} ${h*.26} ${b*.48} ${h*.65}`,light,1.6);
 });
}
function bell(x,y,r){
 group(x,y,0,()=>{
  ring(0,-9,2.4);
  path('M-8 5 Q-5 1 -6 -3 C-5 -11 6 -11 6 -2 Q6 2 9 5Z',grad(-3,-5,12,'#fffbc1',gold,'#99411b'));
  oval(0,5,9,2,ink,gold,1);oval(0,7,2,2,gold);oval(-2,-3,1,1,ink,null)
 },r,r)
}
function horn(){
 if(red){
  path('M-7 -15 C-22 -52 -64 -22 -75 -42 C-71 -18 -37 -41 -28 -8Z',grad(-28,-33,26,'#845354','#342331',black));
  for(let j=0;j<5;j++)stroke(`M${-14-5*j} ${-25-4*j+j*j*.55} q-10 1 -11 ${12-j*2}`,'#896254',1);
  stroke('M-19 -29 Q-27 -36 -46 -33','#ffe19c',1);
 }else{
  path('M-9 -15 C-18 -61 -68 -24 -39 -12 C-48 -28 -28 -33 -28 -7Z',grad(-26,-37,28,'#ab7050','#523434',black));
  for(let j=0;j<5;j++)stroke(`M${-15-j*6} ${-29-j*5+j*j*1.3} q-8 -1 -9 8`,'#251826',1.6);
  stroke('M-16 -30 Q-28 -41 -40 -31','#ffcfa7',1.2)
 }
}
function head(t,wince,fear,laugh){
 group(19,-4,.36,()=>horn(),-.76,.87);
 group(-19,2,.16*sin(t),()=>{
  path(red?'M1 -9 Q-13 -15 -46 -21 L-33 -12 L-34 -7 L-30 -9 Q-17 14 2 7Z':'M1 -11 Q-25 -9 -41 -23 Q-40 -10 -36 -6 L-32 -6 L-35 -3 Q-24 16 1 9Z',flesh(-20,-13,25));
  path('M-3 -4 Q-19 -10 -33 -14 Q-20 -5 -16 1 L-13 -2 Q-5 11 -3 -4',deep,null);
  ring(-19,4,3);if(red)ring(-28,-4,2.4);
 });
 path('M-23 -10 Q-13 -32 11 -23 Q27 -20 26 -1 Q31 6 23 12 Q17 24 10 25 Q-5 25 -19 9 Q-29 7 -23 -10',flesh(9,-5,32));
 horn();
 path('M-25 2 Q-33 -9 -25 -21 L-32 -21 Q-19 -33 -8 -27 Q-16 -39 -2 -42 Q-8 -36 2 -32 Q16 -43 24 -34 Q14 -37 12 -28 Q30 -32 32 -17 Q22 -24 14 -14 L10 -19 L5 -10 Q-6 -23 -16 -16 L-13 -10 L-22 -13Z',black);
 stroke('M-24 -21 Q-10 -30 2 -18 M0 -28 Q9 -37 17 -36 M13 -21 Q21 -28 27 -22','#625571',1.6);
 for(const j of [-1,1]){
  group(j<0?1:20,-3,j*(fear?.26:-.34),()=>{
   if(wince)stroke('M-7 -4 L5 0 L-7 3',ink,2.8);
   else{
    oval(0,0,8,fear?8:5.5,grad(1,-2,9,'#fffddb','#ffca29','#ef520e'));
    oval(fear?0:3,0,1.65,4,ink,null);oval(1,-2,1.3,1.3,'white',null);
   }
   stroke('M-9 -6 Q-6 -10 7 -7',black,3.3);
  },j<0?1:.75,1)
 }
 path(red?'M10 0 Q19 4 30 11 L17 9 L10 6':'M8 4 Q13 -1 19 5 L16 8 L8 7',flesh(15,4,9),ink,1.15);
 if(fear||wince){oval(9,15,6,fear?7:3,deep);oval(8,18,3,1.7,'#ee665d',null)}
 else group(3,10,-.03,()=>{
  path('M-16 -6 Q-3 3 17 0 Q2 22 -16 -6Z','#310d1a');
  path('M-13 -4 Q-1 3 16 1 L12 5 L11 2 L7 7 L6 3 L1 5 L-1 2 L-3 6 L-6 0 L-8 2Z','#fff4c9',ink,.65);
  path('M-2 7 Q2 4 7 7 Q3 10 -2 7','#fd7060',null);
 },1,laugh);
 stroke('M-17 3 Q-15 1 -11 3',deep,1.3)
}
function wing(t){
 group(-13,-5,.32*sin(t),()=>{
  path('M0 12 Q-28 -34 -48 -24 Q-43 -20 -52 -10 Q-66 9 -65 30 Q-52 9 -44 18 L-41 14 L-40 23 Q-29 6 -21 16 Q-18 5 0 12',grad(-37,-6,40,skin,deep,black));
  stroke('M-63 24 Q-57 -5 -46 -21 Q-36 -12 -41 19 M-46 -20 Q-24 -8 -21 14',ink,2.6);
  stroke('M-46 -24 Q-34 -27 -10 1',light,1.4)
 })
}
function hand(x,y,r,s){
 group(x,y,r,()=>{
  oval(0,0,7,7,skin);
  for(let j=0;j<3;j++)group(j*4-4,2,.42-j*.39+s*.18,()=>{
   path('M-2 0 Q-4 9 2 13 L1 7 Q5 2 2 -1',skin,ink,1.1);
   path('M-1 8 L2 14 L2 8',black,null)
  });
  limb(4,-2,10,4,3,1.6)
 })
}
function foot(x,y,r){
 group(x,y,r,()=>{
  path('M-6 -11 Q-13 -2 -7 -1 L20 -1 Q18 -9 7 -9 L5 -13',flesh(4,-11,14));
  for(let i=0;i<3;i++)group(5+5*i,-7-i%2,0,()=>{
   path('M-4 5 Q-4 -5 2 -2 L7 6 L1 5Z',skin,ink,1.1);
   path('M0 -2 Q5 -4 8 6 L3 5Z',black,ink,.8);
   stroke('M2 -1 L5 1','#ae95aa',1)
  })
 })
}
function frame(move,i,n){
 const t=2*PI*i/n,u=i/(n-1),hop=move==='hop',flip=move==='backflip',hurt=move==='hurt',lost=move==='defeat';
 if(move==='ball'){
  group(0,-55-(i===8?5:0),t,()=>{
   oval(0,0,53,53,flesh(-10,-15,69),gold,3);
   oval(0,0,49,49,null,deep,4);
   group(-4,-5,.2,()=>head(t,false,true,1),.84,.84);
   for(const d of [-1,1]){
    limb(d*35,6,d*16,30,12,9);hand(d*16,30,d*1.7,sin(t));
    oval(35*d,-15,5,9,'#ffdb92',deep,1);
   }
  });return;
 }
 if(move==='dead'){
  group(0,-43+[5,9,10,9,10,9,5,0,0,0,0,0][i],0,()=>{
   stroke('M-36 4 Q-122 12 -126 -22',ink,7);
   stroke('M-36 4 Q-122 12 -126 -22',skin,4);
   group(5,-5,-.6,()=>wing(t),.67,.63);
   oval(-9,0,41,19+sin(t),flesh(-9,-9,40));
   for(const d of [-1,1]){
    limb(-38,2,-75,d*10,11,6);foot(-75,d*10,-1.4);
   }
   group(48,-1,.65+.034*sin(t),()=>{
    head(t,true,false,1);
    path('M4 15 Q1 35 13 38 Q21 36 12 15Z','#ff7499',ink,1);
   },.82,.82);
   limb(14,5,-4,17,7,5);hand(-5,17,-1.6,cos(t));
  });return;
 }
 // Fold into a seated fall, brace with the arms, then push up to standing.
 const seated=move==='fall'?u:move==='down'?1:move==='rise'?1-u:0;
 const chill=move==='frozen'?.87+.07*sin(t*3):move==='thaw'?1-u:0;
 const stun=move==='stunned';
 const lift=flip?Math.sin(PI*Math.max(0,Math.min(1,(i-1)/9))):hop?(1-cos(t))/2:0;
 const slap=move==='slap',toe=move==='toe',slide=move==='slide',drop=move==='drop',bomb=move==='shot'||move==='frenzy';
 const wind=[0,.3,.66,.9,1,.45,.12,0,0,0,0,0][i],strike=[0,0,0,0,.06,.7,1,.94,.72,.45,.18,0][i];
 const theft=move==='steal'||move==='miss',dart=move==='dart',kick=move==='kick',carry=move==='carry',eat=move==='eat',taunt=move==='taunt';
 const reach=theft||dart?strike:0;
 const spring=theft?[0,0,0,0,6,34,52,45,24,8,0,0][i]:slap?[0,0,0,8,21,32,36,31,20,8,0,0][i]:0;
 const skid=slide?strike:0;
 const hit=stun?.56+.35*sin(t):chill?chill*.65:hurt?[0,.86,1,.63,.29,.05][i]:0, gulp=lost?Math.sin(u*PI):0;
 const rise=spring+lift*(flip?99:red?45:34);
 const height= -seated*(red?26:5)-(theft?wind*10:0)-skid*26-(slide||drop?wind*19:0)+(red?74:46)+2*sin(t)-hit*(red?11:4)-(red?13:6)*gulp-(flip&&(i===1||i===10)?(red?16:6):0);
 const tuck=flip?lift:0, lean= -.65*seated+.22*chill+(move==='drag'?-.48:move==='charge'?.38*u:move==='dizzy'?.42*sin(t):move==='fake'?.82*strike:0)+(kick?-.49*strike:0)+reach*(move==='miss'?.83:.39)+(taunt?.25*sin(t):0)-skid*1.07+(slide?.42:slap?-.45:0)*wind+(slap?.38:0)*strike+(red?.19:.08)+.046*sin(t)-(red?.56:.38)*hit-.22*gulp+.3*tuck;
 const spine=(red?46:31)-5*gulp;
 group(0,-height-rise,flip?-2*PI*(.5-.5*cos(PI*Math.min(1,Math.max(0,(i-1)/9)))):0,()=>{
  const tip=-90+17*sin(t+.6),ty=-19+17*cos(t)-gulp*30-20*skid;
  const d=`M-12 0 C-91 -30 -40 49 -90 22 Q-122 5 ${tip} ${ty}`;
  stroke(d,ink,8);stroke(d,skin,4.6);
  group(tip,ty,.5+sin(t)*.46,()=>path('M-3 5 L-11 8 L2 -19 L10 9 L3 6Z',flesh(0,-6,14)));
  for(const side of [1,-1]){
   const stride=hop||move==='drag'||move==='taunt'?sin(t)*side:0;
   const step=toe&&side===1;
   const boot=kick&&side===1?strike:0;
   const fx=seated*(side>0?67:76)+boot*78+(step?wind*9+strike*36:0)+(side===1?83:52)*skid+side*(red?23:39)-(drop?side*12*strike:0)+stride*18+10*tuck;
   const fy=height-boot*50-(kick&&side===1?wind*29:0)-(step?wind*36:0)-spring*(side===-1?.7:.12)-30*tuck-13*Math.max(0,stride)-lift*5;
   const knee=seated*26+boot*23+(step?24*strike:0)+skid*(side===1?32:14)+(red?25:18)+side*17-(drop?side*13*strike:0)+stride*22+14*tuck;
   const ky=height*.45-boot*29-(kick&&side===1?wind*17:0)-(step?wind*31:0)-skid*14-32*tuck-18*Math.max(0,stride)-gulp*4;
   limb(side*12,-3,knee,ky,red?11:16,red?8:12);
   limb(knee,ky,fx,fy-9,red?8:11,5);
   foot(fx,fy,lift*.52*side);
  }
  group(0,0,lean,()=>{
   const cycle=hop?sin(t):sin(t)*.14;
   function arm(side){
    const x=side*(red?11:22),y=-spine+5;
    const stretch=hit+gulp*.85+tuck*.45;
    const liftHand=side<0&&move==='idle';
    let ex=x+side*12+side*cycle*18-stretch*6,ey=y+(red?30:21)-stretch*25;
    let hx=liftHand?7:ex+13+cycle*side*16+stretch*side*17;
    let hy=liftHand?y-14+sin(t)*2:ey+8+cos(t)*6-stretch*26-17*cycle*side;
    if(seated||chill||stun){
     ex=x+side*22-11*seated;ey=Math.min(height-15,y+17+8*sin(t+side));
     hx=ex+side*12-16*seated+6*sin(t);
     hy=stun?y-14-14*cos(t+side):chill?y+14-chill*24+3*sin(t*3):Math.min(height-18,ey+seated*9);
     if(seated&&!red)hy-=(side<0?31:2)*seated;
    }else if(move==='charge'||move==='drag'||move==='squeeze'||move==='fake'||move==='wave'){
     const lift=move==='charge'?u*58:move==='squeeze'?30*u:move==='wave'?39+17*cos(t):move==='fake'?25*strike:0;
     ex=x+30;ey=y+17-lift*.5;
     hx=(move==='drag'?95:move==='wave'?46+15*sin(t):move==='squeeze'?side*33:60)+5*cos(t);
     hy=y+side*19+8-lift;
    }else if(theft||dart){
     ex=x+side*19+reach*40;ey=y+19-19*reach;
     hx=ex+14+26*reach;hy=ey+9-39*reach+wind*(sin(i*4)*8-15);
    }else if(taunt){
     ex=x+side*(32+6*sin(t));ey=y+9+8*sin(t);
     hx=ex+side*6;hy=ey-21-17*cos(t+side);
    }else if(carry||eat){
     if(side===1){
      ex=36;ey=y+22+4*cos(t);hx=53-(eat?strike*32:0);hy=y+3-9*sin(t)-(eat?strike*17:0);
     }else{
      ex=-34;ey=y+8+8*sin(t);hx=ex-13;hy=ey-9+15*cos(t);
     }
    }else if(kick){
     ex=x+side*22-18*strike;ey=y+22-13*wind;hx=ex+side*25*strike;hy=ey+10-28*strike;
    }else if(slap&&side===-1){
     ex=x-18*wind+43*strike;ey=y+23-29*wind-22*strike;
     hx=ex+17-23*wind+28*strike;hy=ey+11-57*wind-35*strike;
    }else if(bomb){
     const rub=move==='frenzy'?sin(i*3.5)*10:0;
     ex=x+side*18+34*strike;ey=y+25-wind*18;
     hx=15+side*9+strike*51;hy=y+33-wind*(move==='shot'?65:41)-strike*47+side*rub;
     if(side===-1&&i>=1&&i<=5){
      c.save();c.shadowBlur=10;c.shadowColor='#c06dff';
      oval(hx+5,hy-10,12,12,grad(hx,hy-14,16,'#fff7c6','#a656ef','#411959'),gold);
      stroke(`M${hx+6} ${hy-21}q-5 -12 6 -9`,gold,2);c.restore();
     }
    }else if(toe||slide||drop||slap){
     ex+=side*(wind*16+strike*19);ey-=wind*13+strike*19;
     hx=ex+side*(wind*12+strike*17);hy=ey+14-wind*35-strike*(drop?58:22);
    }
    limb(x,y,ex,ey,red?7:10,red?5:7);
    limb(ex,ey,hx,hy,red?6:8,4);
    hand(hx,hy,reach?-1.65*reach:carry||eat?-1.78:slap&&side===-1?-3*wind-1.4*strike:liftHand?2.85:-.6-stretch*1.4,cos(t))
   }
   group(5,-spine,.3,()=>wing(t+.7),-.67,.74);
   arm(1);
   group(0,-spine,seated*.45,()=>wing(t));
   const w=red?18:35;
   oval(0,-spine*.5,w,spine*.68+4,flesh(8,-spine*.53,w*1.4));
   group(0,0,0,()=>{
    path('M-17 -5 L-24 19 L-13 12 L-9 25 L0 17 L7 26 L10 15 L20 19 L15 -6Z','#644239');
    path('M-13 -6 L-8 17 L-2 12 L6 21 L12 -3Z','#94734c');
    path('M-18 -5 Q-24 -42 -11 -51 L4 -44 L-5 -27 L9 -30 L-12 0Z','#322633');
    path('M-11 -48 Q-19 -25 -11 -11 L-1 -31 L-5 -33 L1 -43Z','#58403a',gold,1);
    path('M11 -47 L19 -40 L18 -10 L13 -21Z',black);
    for(let i=0;i<4;i++)oval(-10,-16-5*i,1.1,1.1,gold,null);
    path('M-19 -10 Q0 -3 19 -10 L19 0 Q0 8 -19 0Z','#4a2a22');
    path('M-4 -7 L7 -7 L7 2 L-4 2Z','#432625',gold,1.6);
   },w/18,spine/45);
   group(-w+2,red?0:-5-7*seated,.2*sin(t)+.48*cycle,()=>{
    path('M-10 2 L-13 18 Q-7 28 4 21 L9 4Z','#804422');
    path('M-10 2 L8 3 L-2 12 L-11 7Z','#ae6934',ink,1);
    oval(-2,9,2,2,gold);
    if(red)path('M6 6 Q0 14 1 31 L6 24 L6 26 Q14 16 6 6','#e4be85',ink,1);
    else {ring(-8,18,4);stroke('M-8 22 L-6 30 L-2 29',gold,2.3);oval(10,17,5,7,'#72ced4',gold,1.5)}
   });
   bell(2+sin(t)*4,red?13:16,red?.7:1);
   group(4,-spine-(red?23:24)+sin(t)*1.4-5*hit,-lean+.10*sin(t)-hit*.43+gulp*.34,
     ()=>head(t,seated>.55||hit>.4||move==="dizzy",move==="squeeze"||lost&&i>=3,1+.36*sin(t*2)),red?.94:1.13,red?1:1.02);
   arm(-1);
  })
 })
}
for(const name of ['snicker','snatch']){
 red=name==='snicker';
 [skin,shade,light,deep]=red?['#e04832','#73162a','#ff9960','#602034']:['#9141ae','#421e59','#e590e7','#4e1e52'];
 const dir='dist/assets/'+name+'/';fs.mkdirSync(dir,{recursive:true});
 const m={creature:name,cell:[384,336],baseline:300,centerX:192,idleHeight:red?184:139,moves:{}};
 const attacks=red?['slap','slide','drop','shot','frenzy','kick']:['slap','toe','steal','dart','miss'];
 for(const move of ['idle','hop','backflip','hurt','defeat','stunned','frozen','thaw','fall','down','rise',...attacks,'taunt','eat','drag',...(red?['charge','dead']:['carry','squeeze','ball','wave','fake','dizzy'])]){
  const n=move==='hurt'?6:12, sheet=createCanvas(384*6,336*n/6);
  c=sheet.getContext('2d');c.lineCap=c.lineJoin='round';
  for(let i=0;i<n;i++)group(384*(i%6)+192,336*Math.floor(i/6)+300,0,()=>frame(move,i,n));
  const entry=m.moves[move]={file:move+'.png',frames:n,cols:6,loop:['idle','hop','carry','taunt','stunned','frozen','down','dead','drag','wave','ball','dizzy'].includes(move)};
  if(attacks.includes(move))Object.assign(entry,{tell:[0,4],active:[5,7],recover:[8,11],hit:6});
  if(move==='charge'||move==='squeeze')entry.partner=red?'snatch/squeeze':'snicker/charge';
  if(move==='kick'||move==='dart')entry.partner=move==='kick'?'snatch/dart':'snicker/kick';
  if(move==='steal'||move==='miss')entry.airborne=[4,5,6,7,8,9];
  if(move==='slap')entry.airborne=[3,4,5,6,7,8,9];
  if(n===6)entry.short=true;
  if(move==='hop')entry.airborne=[1,2,3,4,5,6,7,8,9,10,11];
  if(move==='backflip')entry.airborne=[2,3,4,5,6,7,8,9];
  fs.writeFileSync(dir+entry.file,sheet.toBuffer('image/png'))
 }
 fs.writeFileSync(dir+'manifest.json',JSON.stringify(m,null,2)+'\n');
}
