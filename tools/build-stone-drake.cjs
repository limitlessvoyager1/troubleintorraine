// Rebuild in the checkout root with @napi-rs/canvas. Source landmarks in 836 x 436 space.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const root='dist/assets/stone-drake/',forms=['normal','fire','ice','storm','magnetic','earth'];
fs.mkdirSync(root,{recursive:true});
const {sin,cos,PI,max,min,abs,round}=Math,W=680,H=556,X=340,B=537,S=.765;
const paths={
 body:'M135 119L184 65L222 49L257 30L249 45L282 32L278 54Q323 18 354 16L339 52L352 45L352 61L404 48L389 84L416 78L408 96L436 103L442 96L437 110L478 88L467 110L515 99L503 118L529 118L533 131L570 149L563 196L532 230L451 225Q407 253 272 259Q211 260 166 200Z',
 neck:'M120 107L160 36L229 31L275 89L238 213L197 190L169 134Z',
 head:'M51 107Q46 86 67 64L66 73L86 56L92 50L92 57L108 45L128 28L123 40L147 26L146 33L160 27Q194 -3 216 0L191 23L220 12L238 2L288 0Q273 17 239 21L208 53L189 59L198 72L175 87L149 96L170 99L147 106L111 93L79 105L60 95Z',
 jaw:'M54 144L62 124L58 115L71 121L77 111L77 122L111 96L153 98L144 123L108 122L88 128L77 138L68 133Z',
 arm:'M250 155Q258 125 332 148L344 211L324 253L274 262L276 225Q245 214 250 155',
 wrist:'M277 231L348 222L342 261L350 270L314 318L305 341L249 332L254 312L248 313L257 275L252 278Z',
 claw:'M249 316L267 306L303 321L310 335Q328 342 320 364L314 357L300 359L290 368L285 360L253 368L249 360L219 364Q216 345 236 336L245 338Z',
 rear:'M469 161L541 150L554 185L566 221L580 241L555 277Q516 280 481 225Z',
 shin:'M540 256L582 236L608 277L604 286L616 314L602 333L561 323L564 311Z',
 paw:'M564 303L603 303L615 322Q630 322 630 344L618 339L601 345L580 339L563 342L551 343L559 321Z',
 tail:'M514 129L544 131L553 136L570 137L571 151L592 155L594 167L613 171L614 185L636 187L634 194L653 196L654 201L675 202L699 201L712 200Q744 198 766 166L781 190Q699 287 525 215Z',
 club:'M738 144L755 141L758 130L770 137L782 126L796 148L812 141L811 156L824 168L809 187L811 202L796 198L784 214L779 198L753 188L756 176L735 157L748 157Z',
 shoulder:'M244 167Q261 106 337 75Q370 84 391 166L374 156L373 182L331 212L305 191L286 185L283 166Z',
 flank:'M350 63L389 81L438 107L448 160L404 184L390 155L374 125Z',
 hip:'M470 163Q478 117 520 117L568 154L583 199L566 192L550 238L515 228L506 204L495 201L481 166Z'
};
const plates=['shoulder','flank','hip'],centres=[[318,145],[400,125],[525,178]];
const names='idle walk turn defeat paw gallop skid crash stun rear stomp slash lunge windup slip belly rise slam'.split(' ');
const manifest={creature:'stone-drake',cell:[W,H],baseline:B,centerX:X,idleHeight:282,moves:{},layers:[],motionCheck:true};
const save=(a,n)=>fs.writeFileSync(root+n+'.png',a.toBuffer('image/png'));
(async()=>{
 const src=await loadImage('art-briefs/stone-drake/concept.png'),parts={},heroes={};
 for(const [key,path] of Object.entries(paths)){
  const pic=parts[key]=createCanvas(836,436),p=pic.getContext('2d');
  p.clip(new Path2D(path));p.drawImage(src,0,0,836,436);
 }
 const scales=createCanvas(836,436),tile=scales.getContext('2d');
 for(let row=0;row<10;row++)for(let col=0;col<18;col++)
  tile.drawImage(src,596,413,51,49,209+col*22+(row%2)*11,42+row*19,25,23);
 const buf=createCanvas(1000,1050),c=buf.getContext('2d');
 function pivot(x,y,t,fn){c.save();c.translate(x,y);c.rotate(t);c.translate(-x,-y);fn();c.restore()}
 function draw(key,x=0,y=0,t=0){pivot(x,y,t,()=>c.drawImage(parts[key],0,0))}
 function plate(i,cracked){
  const key=plates[i], [x,y]=centres[i];
  draw(key);
  if(!cracked)return;
  c.save();c.clip(new Path2D(paths[key]));c.translate(x,y);
  const crack=new Path2D('M-31 -76 L-5 -24 L-16 -13 L4 7 L-10 20 L12 68 M4 7 L29 -8 L30 -26 L72 -55 M-10 20 L-50 28 L-59 44');
  c.lineWidth=6;c.strokeStyle='#1b1116';c.stroke(crack);c.translate(2,0);c.lineWidth=1.5;c.strokeStyle='#ffc471';c.stroke(crack);c.restore();
 }
 for(let i=0;i<3;i++){
  const a=createCanvas(200*6,200*2),p=a.getContext('2d'),[x,y]=centres[i];
  for(let j=0;j<12;j++){
   c.resetTransform();c.clearRect(0,0,1000,1050);
   pivot(x,y,j<2?0:(j-1)*.43,()=>plate(i,j>0));
   p.drawImage(buf,x-100,y-100,200,200,j%6*200,Math.floor(j/6)*200,200,200);
  }
  save(a,plates[i]);manifest.layers.push({file:plates[i]+'.png',frames:12,cols:6,cell:[200,200],anchor:[x,y]});
 }
 // Hand-placed joints and gait phases. Opposite diagonals plant half a stride apart.
 function frame(name,i,n,form,beat){
  const loop=['walk','idle','belly','stun','gallop'].includes(name),t=i/(loop?n:n-1),u=t*t*(3-2*t),a=t*2*PI,b=sin(t*PI),v=sin(a),hit=Math.exp(-((t-.55)**2)/.014);
  let yaw=1,roll=0,rear=0,down=4*v,neck=.038*sin(a+.5),jaw=.06*(1+v),tail=.09*v,club=.12*cos(a),stride=0,paw=0,swipe=0,bend=0,slip=0;
  switch(name){
   case 'walk':stride=36;down=6*cos(2*a);neck=.035*sin(2*a);break;
   case 'turn':yaw=cos(t*PI);stride=20;tail=.26*v;down=13*b;break;
   case 'defeat':roll=1.0*u;down=63*u;neck=-.43*u;tail=.2*v;jaw=.35*b;bend=u;break;
   case 'paw':paw=max(0,v)*.7;neck=-.16*b;tail=-.19*b;jaw=.38*b;down=26*b;break;
   case 'gallop':stride=63;neck=-.25+.08*v;down=21+18*cos(a*2);tail=.10*cos(a*2);jaw=.21;break;
   case 'skid':neck=.2*v;down=36*b;slip=.52*b;tail=-.32*b;break;
   case 'crash':rear=.53*u;neck=-.33*b;down=36*v;tail=.24*v;paw=b;jaw=.6*b;break;
   case 'stun':rear=.51+.04*v;neck=-.22+.12*sin(2*a);tail=.11*v;paw=.4+.11*cos(a);jaw=.32+.15*v;break;
   case 'rear':rear=.78*u;paw=.45*b;neck=.09*b;tail=-.15*b;jaw=.44*u;break;
   case 'stomp':rear=.78*(1-min(1,t*3));down=45*b;tail=-.39*b;neck=-.18*b;jaw=.45*(1-t);break;
   case 'slash':case 'lunge':swipe=hit;paw=1.15*sin(PI*min(1,t*1.5));down=(name==='lunge'?49:16)*b;neck=-.14*hit;tail=-.16*v;jaw=.47*b;break;
   case 'windup':yaw=cos(t*PI);tail=-.64*u;neck=-.15*v;stride=24;break;
   case 'slam':yaw=-1;tail=-.64+1.22*hit;club=.24*v;down=12*hit;neck=.14*v+.12*(beat-1);down+=beat*7;tail+=.057*beat*(1-hit);paw=.13*beat;jaw=.35*b+beat*.08;break;
   case 'slip':roll=PI*u;slip=b;neck=-.2*b;tail=.15*v;break;
   case 'belly':roll=PI+.05*v;stride=52;neck=.08*v;tail=.13*v;jaw=.39*b;break;
   case 'rise':roll=PI*(1-u);slip=.48*b;tail=.27*v;neck=.12*b;break;
  }
  c.resetTransform();c.clearRect(0,0,1000,1050);
  if(form){
   const id=[10,9,8,9,10,11,11,10,9,7,8,9][i%12];
   c.save();c.translate(731,801);c.rotate(.058*v+.028*(beat-1));c.drawImage(heroes[form],id%6*448,Math.floor(id/6)*448,448,448,-224,-432,448,448);c.restore();
  }
  c.save();c.translate(500,800);c.scale(-S,S);c.translate(-393,-370);
  // Roll around the longitudinal axis. A short vertical foreshortening exposes the belly.
  c.translate(393,180+down);c.scale(Math.sign(yaw)*max(.42,abs(yaw)),Math.sign(cos(roll))*max(.48,abs(cos(roll))));
  c.translate(-393,-180);
  let matrix;
  function leg(front,far){
   const phase=a+PI*(front!==far?1:0),dx=stride*sin(phase)+(front?-1:1)*slip*64;
   const lift=max(0,cos(phase))*stride*.65;
   const x=front?300:513,y=front?180:203;
   c.save();
   if(far){c.translate(front?-145:-140,front?-16:3);c.globalAlpha=.99}
   const angle=(front&&!far?paw*.91+swipe*1.24:0)-dx/172+(front?bend:-bend)*.78;
   pivot(x,y,angle,()=>{
    c.translate(0,-lift);
    if(front){
     draw('arm');pivot(308,238,-angle*.22-swipe*.42,()=>{draw('wrist');draw('claw',281,328,-angle*.44)});
    }else{draw('rear');draw('shin');draw('paw',583,316,-angle*.66)}
   });c.restore();
  }
  leg(false,true);
  pivot(507,223,rear,()=>leg(true,true));
  pivot(507,182,tail,()=>{draw('tail');draw('club',762,175,club)});
  pivot(507,223,rear,()=>{
   draw('body');draw('neck');
   pivot(177,103,neck,()=>{draw('jaw',138,106,-jaw);draw('head')});
   leg(true,false);
  });
  leg(false,false);
  pivot(507,223,rear,()=>{
   // Expose a scale mosaic under each removable cap. Keep its exact transform for the renderer.
   for(const key of plates){
    c.save();c.clip(new Path2D(paths[key]));c.fillStyle='#20232c';c.fillRect(200,30,420,250);
    c.drawImage(scales,0,0);
    c.restore();
   }
   const q=c.getTransform();matrix=[q.a,q.b,q.c,q.d,q.e,q.f];
  });
  c.restore();
  const d=c.getImageData(0,0,1000,1050).data;
  let k=d.length-1;while(k>3&&d[k]<=32)k-=4;
  const bottom=Math.floor(k/4000)+1,ox=500-X,oy=bottom-B;
  matrix[4]-=ox;matrix[5]-=oy;
  return {ox,oy,matrix:matrix.map(x=>round(x*10000)/10000)};
 }
 for(const name of names){
  const paired=name==='slam',frames=paired?48:12;
  const def=manifest.moves[name]={file:name+(paired?'-{form}':'')+'.png',frames,cols:6,loop:['idle','walk','gallop','belly','stun'].includes(name),layers:[]};
  if(paired)Object.assign(def,{paired:true,centerX:290,reinaX:521,cols:5,cell:[768,408],baseline:389,shifts:true});
  if(['slash','lunge'].includes(name))Object.assign(def,{tell:[0,4],active:[5,7],recover:[8,11],hit:6});
  if(process.argv[2]&&!process.argv.slice(2).includes(name))continue;
  for(const form of paired?forms:[null]){
   if(form)heroes[form]=await loadImage('dist/assets/reina/'+form+'/knockdown.png');
   const w=def.cell?.[0]||W,h=def.cell?.[1]||H,a=createCanvas(def.cols*w,Math.ceil(frames/def.cols)*h),p=a.getContext('2d');
   for(let i=0;i<frames;i++){
    let {ox,oy,matrix}=frame(name,i%12,12,form,Math.floor(i/12));matrix[5]-=H-h;if(paired){ox+=50;matrix[4]-=50}
    if(!form||form==='normal')def.layers.push(matrix);
    p.drawImage(buf,ox,oy+H-h,w,h,i%def.cols*w,Math.floor(i/def.cols)*h,w,h);
   }
   save(a,def.file.replace('{form}',form).slice(0,-4));
  }
 }
 const old=fs.existsSync(root+'manifest.json')?JSON.parse(fs.readFileSync(root+'manifest.json')):{moves:{}};
 for(const [key,m] of Object.entries(manifest.moves))if(!m.layers.length){
  if(old.moves[key])manifest.moves[key]=old.moves[key];else delete manifest.moves[key];
 }
 fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
})();
