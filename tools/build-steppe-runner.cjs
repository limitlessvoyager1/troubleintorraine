// Articulated side-view rig. Landmarks are in a 780-wide model space.
// Rebuild from the repository root with node tools/build-steppe-runner.cjs.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const root='dist/assets/steppe-runner/',forms=['normal','ice','fire','storm','earth','magnetic'];
fs.mkdirSync(root,{recursive:true});
const manifest={creature:'steppe-runner',cell:[680,390],centerX:330,baseline:372,idleHeight:245,motionCheck:true,moves:{}};
const {sin,cos,PI,min,max,atan2,hypot}=Math,tau=PI*2;
const paths={
 body:'M174 105 Q217 118 264 74L255 92Q278 64 295 56L281 88Q320 56 341 53L317 85L354 68L339 90L376 69L358 98Q389 64 421 62L393 97Q425 73 452 76L424 105L472 94L443 119L488 107L461 134L482 139L465 208L388 227Q300 211 233 191Q175 174 174 105',
 neck:'M145 88L194 62L239 103L270 123L241 192Q199 183 178 134L154 113Z',
 head:'M59 140Q52 125 71 99L68 85L75 90L85 59L90 61Q111 29 154 5L135 27L209 2L176 22L153 38L184 34L210 74L226 108L180 102L146 104L110 114Q84 139 59 140',
 crest:'M136 65Q167 23 227 24L207 33L257 35L225 58L266 51L241 77L251 77L234 101L253 101L219 115Q211 72 136 65',
 jaw:'M70 147Q87 143 116 113L170 85L166 107L128 124Q78 168 70 147',
 arm:'M247 149Q242 127 306 119L297 130L309 131L291 148L319 209L301 217L229 206L220 223Q193 259 230 253Q197 263 205 228L194 231L185 249L194 263Q167 258 185 227L173 231L168 247L169 224L221 192L284 198Z',
 plate:'M247 169Q220 125 280 109L268 120L309 119L288 132L305 132L277 147L292 146Z',
 thigh:'M364 170Q366 124 414 123Q467 129 447 202L447 238Q430 276 398 246Z',
 shin:'M399 243L429 215L476 223Q487 225 500 250Q538 268 516 291L495 284L462 263Q413 267 399 243',
 calf:'M494 268L514 268L560 351L544 366L521 360L511 306Z',
 foot:'M524 332L554 340L565 366Q584 364 585 383Q565 375 558 381L546 381L539 373L530 382L511 381L512 374L495 383Q495 363 523 363L520 349Q494 323 488 363Q485 326 513 338L529 352Z',
 tail:'M417 120L455 119L487 108L467 131L507 114L490 139L530 122L510 143L548 127L531 145L565 126L553 143L582 131C672 99 799 119 766 194C777 153 705 116 601 159Q495 225 422 211Z'
};
(async()=>{
 const concept=await loadImage('art-briefs/drake/concept.png'),heroes={},parts={};
 for(const form of forms)heroes[form]=await loadImage('dist/assets/reina/'+form+'/knockdown.png');
 for(const [key,path] of Object.entries(paths)){
  const a=parts[key]=createCanvas(780,440),c=a.getContext('2d');c.clip(new Path2D(path));c.drawImage(concept,0,0,780,439);
 }
 const frame=createCanvas(1000,760),c=frame.getContext('2d');
 function pivot(x,y,angle,draw){c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y);draw();c.restore()}
 function part(key,x=0,y=0,a=0){pivot(x,y,a,()=>c.drawImage(parts[key],0,0))}
 function link(key,x,y,u,v,X,Y,U,V){
  c.save();c.translate(X,Y);c.rotate(atan2(V-Y,U-X));
  const k=hypot(U-X,V-Y)/hypot(u-x,v-y);
  c.scale(max(.64,min(1.38,k)),1);c.rotate(-atan2(v-y,u-x));c.translate(-x,-y);part(key);c.restore();
 }
 function draw(name,i,n,form){
  const loop=['idle','stalk','sprint','maul'].includes(name),t=i/(loop?n:n-1),a=t*tau,b=sin(PI*t),wave=sin(a),action=sin(PI*min(1,t*1.65)),hit=Math.exp(-((t-.55)**2)/.021);
  let lift=0,down=5*wave,lean=0,tilt=.018*wave,head=.045*sin(a+.3),jaw=.04+.04*wave,crest=0,arm=.09*wave,tail=.15*sin(a+.4),stride=0,spin=0,fold=0,fall=0;
  switch(name){
   case 'stalk':down=27+9*cos(a*2);tilt=-.11;stride=54;tail=.38*wave;crest=.18;break;
   case 'sprint':stride=130;down=16+19*cos(2*a);tilt=-.135+.08*sin(2*a);arm=.48*wave;tail=.05*cos(a*2);jaw=.19;break;
   case 'turn':spin=PI*b*.38;tail=.44*wave;head=-.3*wave;stride=45;break;
   case 'bite':case 'double':lean=(name==='bite'?1:.86)*(86*hit-54*action);jaw=.88*action*(1-hit);tilt=-.25*hit+.13*action;down=37*hit;head=-.25*hit;arm=-.45*b;crest=.22*b;break;
   case 'crouch':down=77*t;lean=-39*t;tilt=-.14*t;tail*=1-t;jaw=.52*b;arm=.43*t;break;
   case 'leap':down=55-65*b;tilt=.26*wave-.22*t;arm=.84*b;jaw=.64*b;fold=b;tail=-.25*wave;break;
   case 'land':down=58*(1-t)+32*b;tilt=-.23*(1-t);arm=.38*wave;lean=41*b;tail=.38*wave;break;
   case 'skid':down=82*(1-t);lean=-80*b;head=.28*wave;arm=.84*b;tail=-.43*b;jaw=.45*b;break;
   case 'whip':spin=tau*t;tilt=-.12*b;tail=.31*wave;down=65*b;head=-.24*b;arm=-.51*b;break;
   case 'call':case 'hiss':crest=.48*b;jaw=.97*b;head=(name==='call'?.76:.19)*b;tilt=(name==='call'?.33:.08)*b;arm=-.46*b;lean=-21*b;tail=.34*wave;break;
   case 'hop':lift=78*b;down=33*(1-b);arm=.61*b;tilt=.22*wave;fold=b;break;
   case 'stumble':case 'stagger':case 'hit':lean=-b*(name==='hit'?38:63);down=(name==='stumble'?65:32)*b;tilt=(name==='stagger'?-.24:.17)*b;head=.27*sin(a*2)*b;arm=.47*wave;jaw=.59*b;tail=.48*wave;stride=name==='stumble'?76:0;break;
   case 'defeat':fall=t*t*(3-2*t);down=127*fall;tilt=-.29*fall;head=.16*wave-.23*fall;arm=-.6*fall;tail=.04*fall;fold=0;break;
   case 'maul':down=39+14*hit;tilt=-.18-.21*hit;head=-.1-.12*hit;jaw=.64*action*(1-hit);tail=.27*wave;arm=-.5;break;
   case 'escape':down=39*(1-t);lean=-94*t;tilt=-.18*(1-t)+.46*b;head=.26*b;arm=.74*b;jaw=.74*b;tail=.38*wave;fold=b;lift=80*b;break;
  }
  c.resetTransform();c.clearRect(0,0,1000,760);
  if(form){
   const idx=name==='maul'?[10,9,8,7,6,7,9,10,11,10,9,10][i]:[10,8,7,6,5,6,7,8,9,10,10,11][i];
   c.save();c.translate(589,600);c.scale(-1,1);c.rotate(.055*wave);c.drawImage(heroes[form],idx%6*448,Math.floor(idx/6)*448,448,448,-224,-432,448,448);c.restore();
  }
  c.save();c.translate(500,600-lift);c.scale(-.65,.65);c.translate(-386,-383);
  const hip=405+lean,Y=173+down;
  function leg(side){
   const phase=a+side*PI,h=hip+(side?22:-22),x=hip+(side?72:-69)+stride*cos(phase)*.69+(side?25:-25)*fold;
   const y=352-max(0,sin(phase))*stride*.63-48*fold-(form&&!side?27*(name==='escape'?1-t:1):0);
   const ank=x+16-(x-h)*.45,ay=y-74+down*.24;
   const dx=ank-h,dy=ay-Y,d=hypot(dx,dy)||1,arc=Math.sqrt(max(0,81**2-(d/2)**2));
   const k=h+dx/2-arc*dy/d,ky=Y+dy/2+arc*dx/d;
   c.save();if(side)c.globalAlpha=.98;
   link('calf',506,279,539,351,ank,ay,x,y);
   link('shin',422,237,506,279,k,ky,ank,ay);
   link('thigh',406,163,422,237,h,Y,k,ky);
   c.translate(x-539,y-351);part('foot',539,351,.32*fold);c.restore();
  }
  leg(1);
  c.save();c.translate(hip,Y);c.scale(Math.sign(cos(spin))*max(.38,Math.abs(cos(spin))),1);c.translate(-405,-173);
  for(let j=0;j<35;j++){
   const x=424+j*10,u=j/35;
   const dy=330*u*(tail+.19*sin(a+u*3)*u*(1-fall)+.18*sin(spin)) -tilt*min(100,j*10);
   c.drawImage(parts.tail,x,90,11,140,x,90+dy,11,140);
  }
  pivot(405,173,tilt,()=>{
   c.save();c.translate(-51,-14);part('arm',265,150,-arm+.23);c.restore();
   part('body');part('neck');
   if(name==='call'){c.fillStyle='#b77b39';c.beginPath();c.ellipse(196,132,20+16*b,21+12*b,-.4,0,tau);c.fill()}
   pivot(181,95,head,()=>{
    part('crest',154,56,-crest);
    c.fillStyle='#491b1d';c.beginPath();c.moveTo(87,134);c.lineTo(155,95);c.lineTo(151-54*cos(jaw)+33*sin(jaw),95+54*sin(jaw)+33*cos(jaw));c.fill();
    part('jaw',151,96,-jaw);part('head');
   });
   part('arm',264,148,arm);part('plate');
  });
  c.restore();leg(0);c.restore();
  const data=c.getImageData(0,0,1000,760).data;
  let end=data.length-1;while(end>3&&data[end]<=32)end-=4;
  const bottom=Math.floor(end/4000)+1;
  return [170, (form?bottom:bottom+Math.round(lift))-372];
 }
 const names='idle stalk sprint turn bite double crouch leap land skid whip call hiss hop hit stagger stumble defeat maul escape'.split(' ');
 for(const name of names){
  const paired=['maul','escape'].includes(name),frames=['call','defeat'].includes(name)?14:12;
  const def=manifest.moves[name]={file:name+(paired?'-{form}':'')+'.png',frames,cols:6,loop:['idle','stalk','sprint','maul'].includes(name)};
  if(paired)Object.assign(def,{paired:true,reinaX:419});
  if(['bite','double','whip','maul'].includes(name))Object.assign(def,{tell:[0,4],active:[5,7],hit:6,recover:[8,11]});
  if(['leap','hop'].includes(name))def.airborne=Array.from({length:12},(_,i)=>i);
  if(['whip','turn','escape','call'].includes(name))def.shifts=true;
  if(process.argv[2]&&!process.argv.slice(2).includes(name))continue;
  for(const form of paired?forms:[null]){
   const sheet=createCanvas(4080,390*Math.ceil(frames/6)),ctx=sheet.getContext('2d');
   for(let i=0;i<frames;i++){
    const [sx,sy]=draw(name,i,frames,form);
    ctx.drawImage(frame,sx,sy,680,390,i%6*680,Math.floor(i/6)*390,680,390);
   }
   fs.writeFileSync(root+def.file.replace('{form}',form),sheet.toBuffer('image/png'));
  }
 }
 fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
})();
