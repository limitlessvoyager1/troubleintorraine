// Articulated stone plates traced in the approved concept's 1254px coordinates.
// All motion is authored around world-space hand, shoulder, hip and foot anchors.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../dist/assets/earth-golem');
fs.mkdirSync(dir,{recursive:true});
const W=680,H=690,X=316,B=675,S=1.08,pi=Math.PI,{sin,cos}=Math;
const manifest={creature:'earth-golem',cell:[W,H],baseline:B,centerX:X,idleHeight:417,moves:{}};
const mix=(a,b,t)=>a+(b-a)*t;
let ctx,source;
function piece(points,x,y){
 const p=points.split(' ').map(v=>v.split(',').map(Number));
 const left=Math.min(...p.map(a=>a[0])),top=Math.min(...p.map(a=>a[1]));
 const w=Math.max(...p.map(a=>a[0]))-left,h=Math.max(...p.map(a=>a[1]))-top;
 const canvas=createCanvas(w,h),c=canvas.getContext('2d');
 c.translate(-left,-top);c.beginPath();for(const a of p)c.lineTo(...a);
 c.closePath();c.clip();c.drawImage(source,0,0);c.strokeStyle='#271e2480';c.lineWidth=5;c.stroke();
 return (u,v,r=0,sx=1,sy=1)=>{
  ctx.save();ctx.translate(u,v);ctx.rotate(r);ctx.scale(.4*sx,.4*sy);
  ctx.drawImage(canvas,left-x,top-y);ctx.restore();
 };
}
function glow(x,y,r,alpha,color='#ffbc31'){
 ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}
function segment(part,x,y,u,v,length,width=1){
 part((x+u)/2,(y+v)/2,Math.atan2(x-u,v-y),width,(Math.hypot(x-u,y-v)+43)/length);
}
async function build(){
 source=await loadImage(path.join(__dirname,'../art-briefs/earth-golem/concept.png'));
 const torso=piece('222,495 268,430 343,417 391,386 436,368 476,353 518,373 539,398 612,409 620,421 670,433 706,455 749,497 739,537 712,563 722,604 668,646 604,685 543,698 454,768 358,800 257,768 241,638',440,675);
 const face=piece('499,437 540,409 583,407 618,425 639,451 632,461 629,505 600,527 546,518 511,495 479,463',562,468);
 const shoulder=piece('87,595 103,539 152,478 147,395 166,383 191,387 197,438 222,422 221,342 249,333 278,345 285,297 319,286 347,297 348,370 375,343 394,350 399,407 450,442 487,483 527,523 497,563 421,583 378,558 311,590 282,582 232,600 132,631',293,533);
 const limb=piece('120,643 195,607 258,637 302,720 288,831 225,887 96,917 54,846 52,744 81,697',175,759);
 const thigh=piece('477,737 547,684 606,683 685,709 737,793 683,888 569,882 490,827',607,784);
 const boot=piece('565,909 618,824 693,780 774,836 788,924 812,964 867,1010 873,1038 838,1055 762,1069 691,1072 589,1053 549,1025',696,1072);
 const fist=piece('60,970 92,912 181,875 264,863 347,884 393,932 405,995 372,1078 302,1107 202,1100 170,1119 117,1106 80,1074',232,992);
 const hammer=piece('731,288 757,170 850,121 884,113 899,122 974,99 1043,73 1073,50 1096,55 1153,34 1170,39 1225,118 1206,269 1174,293 1109,306 1075,300 995,309 928,529 915,550 927,601 895,688 864,720 844,726 833,791 815,817 777,807 755,784 781,703 772,643 788,562 802,541 840,552 902,320 826,336 781,343',840,627);
 const rock=piece('511,740 545,687 609,683 666,699 694,759 633,804 563,845 492,810',594,759);
 function draw(id,i){
  const t=i/11,a=2*pi*i/12,l=sin(a),q=sin(t*pi),ease=t*t*(3-2*t);
  // hip dx/dy, torso pitch, hammer grip x/y and angle, free fist x/y
  const rest=[0,-166,0,148,-183,.03,-96,-55],up=[-20,-182,-.26,33,-278,-1.39,-110,-154],
    impact=[38,-137,.44,44,-100,1.25,4,-54],low=[-15,-155,-.24,-130,-120,-1.42,-44,-136],
    high=[20,-181,.08,133,-250,.23,-84,-107],guard=[0,-161,-.08,88,-173,-.4,-25,-159],
    lean=[20,-144,.32,112,-117,.64,-110,-77],prone=[0,-66,1.32,104,-81,1.53,27,-55],
    knee=[3,-119,.24,116,-136,2.12,-71,-54];
  let from=rest,to=rest,u=ease,bob=0,stride=0,step=0,turn=0,collapse=0,far=false;
  switch(id){
   case 'walk':case 'run':stride=id==='walk'?54:73;step=a;bob=-10*Math.abs(l);break;
   case 'turn':turn=q;break;
   case 'hit':case 'flinch':to=[-17,-157,-.21,126,-166,-.27,-126,-72];u=q*(id==='hit'?.42:1);break;
   case 'lift':to=up;break;
   case 'smash':from=up;to=impact;u=t*t;break;
   case 'stuck':from=impact;to=[24,-158,.23,44,-100,1.25,42,-104];u=q;break;
   case 'wrench':from=impact;break;
   case 'lower':to=low;break;
   case 'swing':from=low;to=high;break;
   case 'follow':from=high;break;
   case 'stamp':to=lean;step=2*a;stride=12;break;
   case 'jump':from=lean;to=[-14,-187,.42,85,-165,.34,-96,-155];break;
   case 'flop':from=[-14,-187,.42,85,-165,.34,-96,-155];to=prone;break;
   case 'prone':from=prone;to=[0,-74,1.29,104,-82,1.53,27,-55];u=q;break;
   case 'push':from=prone;break;
   case 'raise':to=guard;break;
   case 'jab':case 'second':case 'cross':
    from=guard;to=[27,-163,.22,43,-158,-.9,id==='cross'?162:137,id==='second'?-162:-132];
    u=t<.4?t/.4:(1-t)/.6;far=id==='second';break;
   case 'relax':from=guard;break;
   case 'defeat':to=knee;collapse=Math.max(0,(t-.54)/.46);u=Math.min(1,t*2);break;
  }
  let [x,y,r,hx,hy,angle,fx,fy]=from.map((v,j)=>mix(v,to[j],u));
  if(id==='idle'||id==='frozen'){bob=4*l;angle+=.045*l;fy+=3*l;hx+=3*cos(a)}
  if(id==='walk'||id==='run'||id==='stamp'){hx+=14*l;hy+=bob;angle+=.11*l;fx-=27*l;fy-=14*Math.abs(l)}
  if(id==='run'){x+=23;r+=.25}
  if(id==='turn'){hx-=196*turn;fx+=160*turn;angle-=.64*turn}
  if(id==='swing'){hx+=118*q;hy+=92*q;angle+=1.45*q}
  if(id==='smash'){hx+=70*q;hy-=24*q}
  if(id==='wrench'){hy-=54*q;hx+=38*q}
  if(id==='swing'||id==='smash')hy+=17*q;
  if(id==='stuck'){x+=3*sin(4*pi*t);r+=.08*sin(4*pi*t)}
  if(id==='defeat'){hy-=20*q;angle-=.32*q}
  y+=bob;const flat=Math.max(0,(r-.45)/.87);
  ctx.save();ctx.translate(X,B);ctx.scale(S,S);
  // The prone arm sinks into the ground on impact.
  if(flat>0||collapse>0){ctx.beginPath();ctx.rect(-400,-700,800,700);ctx.clip()}
  if(collapse){
    ctx.save();ctx.globalAlpha=1-collapse**2;ctx.scale(1+.07*collapse,1-.79*collapse);
  }
  function leg(side){
   const phase=step+(side<0?pi:0),z=Math.max(0,sin(phase)),footY=-(id==='stamp'?38:stride*.53)*z;
   const footX=side*(stride?34:68)+stride*cos(phase)-flat*114;
   const kx=footX*.78+25+35*z,ky=footY-85+flat*39;
   segment(thigh,x+side*47,y,kx,ky,71,1.19);boot(footX,footY,0,.95,1-flat*.34);
  }
  const sx=x+65*cos(r)+62*sin(r),sy=y-62*cos(r)+65*sin(r);
  const ax=x-60*cos(r)+53*sin(r),ay=y-53*cos(r)-60*sin(r);
  ctx.save();ctx.filter='brightness(66%)';leg(-1);ctx.restore();
  // Constrain the grip using the four extremes of the rotated iron head.
  for(const [dx,dy] of [[-110,-340],[-83,-462],[313,-594],[386,-510],[365,-356],[315,-333],[-86,182]]){
   const rx=.344*(dx*cos(angle)-dy*sin(angle)),ry=.344*(dy*cos(angle)+dx*sin(angle));
   hx=Math.max(-280-rx,Math.min(316-rx,hx));
   hy=Math.max(-466-ry,Math.min(hy,-2-ry));
  }
  const weapon=()=>{
    segment(limb,sx,sy,hx,hy,115,.82);
    hammer(hx,hy,angle,.86,.86);
  };
  if(hx<35||turn>.5)weapon();
  leg(1);
  rock(x,y+22,r,1.65,1.28);
  ctx.save();ctx.translate(x,y);ctx.rotate(r);
  torso(0,0);
  face(49-62*turn,-83+bob*.35,-.35*r);
  glow(42,-24,38,id==='defeat'?0:.37+.19*l);
  if(id==='defeat'){ctx.fillStyle='rgba(23,17,25,'+u*.93+')';ctx.beginPath();ctx.ellipse(43,-28,32,21,-.8,0,pi*2);ctx.fill()}
  ctx.restore();
  if(hx>=35&&turn<=.5)weapon();
  segment(limb,ax,ay,fx,fy,121,1.08);
  shoulder(ax,ay,r*.4,1,1);
  fist(fx,fy,far?-.75:fx>90?-1.25:-.15,.94,.94);
  if(collapse){
   ctx.restore();
   for(let j=0;j<25;j++){
    const u=Math.min(1,collapse*1.45-(j%5)*.08);
    if(u<=0)continue;
    const dx=(j%7-3)*42;
    const finalY=-27-(3-Math.abs(j%7-3))*17*(1-Math.floor(j/7)/3);
    ctx.save();ctx.globalAlpha=Math.min(1,u*4);
    rock(dx*(.47+u*.6)+9*sin(j),mix(-175+j*4,finalY,u*u),u*j,.45+.23*cos(j),.41);
    ctx.restore();
   }
  }
  if(id==='hit'||id==='flinch'||collapse){
   for(let j=0;j<12;j++){
    const d=collapse||t,z=(j%2?1:-1)*(43+j*11)*d;
    rock(x+z,-22-(1-d)*(140+j*9)-q*40,j+d*3,(collapse?.35:.085)*(1+j%3*.23),collapse?.36:.096);
   }
  }
  if(id==='frozen')glow(hx+40,hy-148,102,.68+.22*l,'#bc45ff');
  ctx.restore();
  return [hx,hy,angle,x+42*cos(r)+24*sin(r),y+42*sin(r)-24*cos(r)].map(v=>+v.toFixed(3));
 }
 for(const name of 'idle walk turn hit flinch lift smash stuck wrench lower swing follow stamp run jump flop prone push raise jab second cross relax frozen defeat'.split(' ')){

  const sheet=createCanvas(W*6,H*2),c=sheet.getContext('2d'),anchors=[];
  for(let i=0;i<12;i++){
   const tile=createCanvas(W,H);ctx=tile.getContext('2d');anchors.push(draw(name,i));
   c.drawImage(tile,i%6*W,Math.floor(i/6)*H);
  }
  const file=name+'.png';fs.writeFileSync(path.join(dir,file),await sheet.encode('png'));
  manifest.moves[name]={file,frames:12,cols:6,loop:['idle','walk','run','frozen'].includes(name),anchors,
   ...(['jump','flop'].includes(name)?{airborne:Array.from({length:12},(_,i)=>i)}:{})};
 }
 // Reuse the matching outfit and weapon drawings for every Reina form.
 for(const form of ['normal','storm','ice','magnetic','earth','fire']){
  const folder=path.join(dir,'../reina',form);
  for(const kind of ['flatten','dizzy']){
   const down=kind==='flatten',image=await loadImage(path.join(folder,down?'knockdown.png':'getup.png'));
   const file=kind+'-'+form+'.png',sheet=createCanvas(6*540,2*310),c=sheet.getContext('2d');
   for(let i=0;i<12;i++){
    const frame=down?Math.min(11,4+i):Math.floor(i/2),t=i/11;
    const sx=down?1+.17*sin(t*pi):1+.08*(1-t);
    const sy=down?.42+.44*(1-t)**4+.05*sin(4*pi*t):.47+.53*Math.min(1,t*2)+.09*sin(t*3*pi);
    const lift=down && i===2?(form==='earth'?6:13):down && i===3 && form!=='earth'?6:0;
    c.save();c.translate(270+i%6*540,Math.floor(i/6)*310+294+lift);
    c.save();c.transform(sx,0,down?0:.12*sin(t*pi*3),sy,0,0);
    c.drawImage(image,448*(frame%6),448*Math.floor(frame/6),448,448,-224,-432,448,448);c.restore();
    if(!down)for(let j=0;j<3;j++){
     const a=t*7+j*2*pi/3;c.save();c.translate(48*cos(a),-79-t*162+10*sin(a));c.rotate(a);
     c.fillStyle='#ffdb53';c.strokeStyle='#74371f';c.lineWidth=2;c.beginPath();
     for(let k=0;k<8;k++){const r=k%2?4:13;c.lineTo(r*cos(k*pi/4),r*sin(k*pi/4))}
     c.closePath();c.stroke();c.fill();c.restore();
    }
    c.restore();
   }
   fs.writeFileSync(path.join(dir,file),await sheet.encode('png'));
   manifest.moves[kind+'-'+form]={file,frames:12,cols:6,cell:[540,310],centerX:270,baseline:294,shifts:true};
  }
 }
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,1)+'\n');
}
build().catch(e=>{console.error(e);process.exitCode=1});
