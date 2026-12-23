const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
const root='dist/assets/frantic-frog/',forms=['normal','ice','earth','storm','fire','magnetic'];
fs.mkdirSync(root,{recursive:true});
const manifest={creature:'frantic-frog',cell:[680,330],centerX:270,baseline:319,moves:{}};
const save=(canvas,name)=>fs.writeFileSync(root+name+'.png',canvas.toBuffer('image/png'));
(async()=>{
 const source=await loadImage('art-briefs/frantic-frog/concept.png');
 const hero={};for(const form of forms)hero[form]=await loadImage('dist/assets/reina/'+form+'/hurt-torso.png');
 // A fleshy tongue: tapered body, darker edges, a centre groove, a wet highlight and a sticky tip.
 function tongue(c,x0,y0,x1,y1,sag,w0=22,w1=15){
  const n=24,pts=[];for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+sag*4*t*(1-t);pts.push([x,y,w0+(w1-w0)*t])}
  const side=k=>pts.map(([x,y,w],i)=>{const a=pts[Math.min(n,i+1)],b=pts[Math.max(0,i-1)],dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1;return [x-dy/l*w/2*k,y+dx/l*w/2*k]});
  const L=side(1),R=side(-1).reverse();
  const body=()=>{c.beginPath();c.moveTo(...L[0]);for(const q of L)c.lineTo(...q);for(const q of R)c.lineTo(...q);c.closePath()};
  const grad=c.createLinearGradient(x0,y0-w0,x0,y0+w0);grad.addColorStop(0,'#ff8fae');grad.addColorStop(.5,'#e2466f');grad.addColorStop(1,'#8e1f45');
  body();c.fillStyle=grad;c.fill();c.lineWidth=2.5;c.strokeStyle='#5c1230';c.stroke();
  c.lineWidth=2;c.strokeStyle='#a52a52';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  c.lineWidth=3;c.strokeStyle='#ffd3de';c.globalAlpha=.75;c.beginPath();L.slice(3,n-3).forEach(([x,y],i)=>i?c.lineTo(x,y+3):c.moveTo(x,y+3));c.stroke();c.globalAlpha=1;
  const [tx,ty]=pts[n],tip=c.createRadialGradient(tx-4,ty-5,2,tx,ty,w1*1.25);tip.addColorStop(0,'#ffc0cf');tip.addColorStop(.55,'#ec5a80');tip.addColorStop(1,'#8e1f45');
  c.beginPath();c.ellipse(tx,ty,w1*1.25,w1*1.05,0,0,Math.PI*2);c.fillStyle=tip;c.fill();c.lineWidth=2.5;c.strokeStyle='#5c1230';c.stroke();
  c.fillStyle='#fff3f6';c.globalAlpha=.85;c.beginPath();c.ellipse(tx-w1*.4,ty-w1*.4,w1*.32,w1*.2,-.5,0,Math.PI*2);c.fill();c.globalAlpha=1;
 }
 const paths=[
 'M117 93 Q105 59 143 56 Q159 54 190 70 L250 71 Q295 58 378 78 C417 76 416 35 492 37 Q597 40 664 130 L614 225 Q538 320 339 284 L294 309 L251 319 L249 312 L210 317 Q217 303 289 292 L226 246 L147 232Z',
 'M157 209 C95 239 104 285 62 316 L22 331 Q20 339 41 334 Q22 362 57 340 L96 317 L80 348 Q89 363 111 349 L107 318 L150 338 Q201 342 132 311 Q113 300 173 242Z',
 'M558 229 Q577 111 665 127 C761 63 771 173 705 262 Q678 307 779 330 Q810 358 751 341 L703 319 Q742 356 705 354 L687 324 L630 344 Q603 344 598 337 L617 326 Q574 330 643 309 L638 280 Q549 319 558 229Z',
 'M97 148 Q96 91 219 66 Q266 39 300 87 L358 139 L329 219 Q269 230 97 148Z',
 'M108 151 Q221 161 294 186 Q343 225 273 264 C213 291 150 246 143 209 Q139 185 108 151Z',
 'M346 188 Q369 137 420 184 C565 188 508 234 451 319 Q438 346 488 362 Q525 386 470 384 L424 346 L402 377 Q430 405 370 402 Q343 394 383 369 L392 336 L318 374 Q272 388 281 362 Q291 353 325 349 Q263 351 326 332 Q379 330 396 302 L434 232 Q363 238 346 213Z'
 ].map(s=>new Path2D(s));
 for(const name of 'idle hop lash crouch airborne landing spit drop slide stop sink burst inflate croak snack frozen hit stunned change defeat held escape tongue'.split(' ')){
 const paired=['held','escape'].includes(name),frames=['change','defeat'].includes(name)?16:name==='inflate'?14:12;
 const def=manifest.moves[name]={file:name+(paired?'-{form}':'')+'.png',frames,cols:6,loop:['idle','slide','frozen','stunned'].includes(name)};
 if(paired)Object.assign(def,{paired:true,reinaX:526});
 for(const form of paired?forms:['']){
 const atlas=createCanvas(4080,330*Math.ceil(frames/6)),out=atlas.getContext('2d');
 for(let i=0;i<frames;i++){
 const cell=createCanvas(680,360),c=cell.getContext('2d'),t=i/(frames-1),a=Math.sin(Math.PI*t),b=Math.sin(2*Math.PI*i/frames);
 const v=(...ids)=>ids.includes(name)?1:0;
 const low=v('crouch')*t+v('drop')*.92*t+v('stop')*.92*(1-t)+v('hit')*a+v('slide')*.92+v('defeat')*t+v('landing')*.7*(1-t);
 const jump=v('hop','burst')*a,roar=v('change','croak','snack')*a;
 // Crushing Leap: legs trail on the way up, then spread wide for the belly-first crush.
 const crush=v('airborne')*Math.min(1,Math.max(0,(t-.4)/.3)),rise=v('airborne')*(1-crush),land=v('landing')*(1-t);
 // The mouth opens whenever the tongue is out.
 const mouth=v('lash')*Math.min(1,Math.max(0,(t-.45)/.35))+v('held')+v('escape')*(1-t)+v('snack')*a;
 const puff=v('spit','lash','inflate')*t+roar*.65;
 const tremble=v('stunned','frozen','crouch')*Math.sin(i*2)*4+v('slide')*Math.sin(i*Math.PI/3)*3;
 if(name==='tongue'){
 tongue(c,32,180,620,180,40*b,26,17);
 }else{
 c.save();c.translate(270+tremble,321);c.scale(-.605,.605);c.translate(-410,-402);
 function part(j,x,y,r,sx=1,sy=1,dy=0){
 c.save();c.translate(x,y+dy);c.rotate(r);c.scale(sx,sy);c.translate(-x,-y);c.clip(paths[j]);c.drawImage(source,0,0,836,470.5);c.restore();
 }
 const lift=68*low-42*jump-60*roar+4*b;
 // The concept is a 3/4 view, so the far front foot and the back feet sit higher than the near
 // front foot. Lower them (fading out in the air) so every foot rests on the ground line.
 const plant=1-Math.min(1,jump*1.6+v('airborne')),FAR=36*plant,REAR=40*plant;
 // Belly Slide: flat on its belly, front legs swept back, back legs stretched out and kicking.
 const sl=v('slide')+v('drop')*t+v('stop')*(1-t),kick=v('slide')*Math.sin(4*Math.PI*i/frames);
 if(sl){c.translate(410-40*sl,402);c.rotate(-.07*sl);c.scale(1+.1*sl,1-.12*sl);c.translate(-410,-402);}
 const air=rise+crush+land;
 if(air){c.translate(410-40*land-75*rise-45*crush,402);c.rotate(.13*rise-.09*crush);c.scale(1+.06*crush+.1*land,1-.07*crush-.16*land);c.translate(-410,-402);}
 part(1,157,227,.28*jump-.21*low-1.05*sl+.62*rise+.42*crush+.34*land,1,1-low*.23-.3*sl,lift*.68+FAR*(1-sl)-66*sl+14*crush);
 part(2,619,185,.22*jump-.15*low+.028*b-1.05*sl+.18*kick-.8*rise-.32*crush-.3*land,1+.15*sl+.12*rise,1-low*.14-.1*sl,lift*.36+REAR*(1-sl)-6*sl+20*crush);
 part(0,470,270,roar*.16,1,1-.21*low+.02*b,lift*.6);
 const headTurn=.26*puff+.07*jump+.03*b+.18*roar-.12*sl+.2*mouth;
 if(mouth>.02){
  // The open mouth: a dark cavity between the lifted upper jaw and the dropped lower jaw, with the tongue's root inside.
  const turn=([x,y])=>{const dx=x-320,dy=y-180,cs=Math.cos(headTurn),sn=Math.sin(headTurn);return [320+dx*cs-dy*sn,180+dx*sn+dy*cs+lift+8*sl]};
  const drop=16*mouth+lift,cav=[turn([96,150]),turn([200,188]),turn([318,214]),[300,194+drop],[200,176+drop],[104,156+drop]];
  c.beginPath();cav.forEach((q,k)=>k?c.lineTo(...q):c.moveTo(...q));c.closePath();
  const dark=c.createLinearGradient(100,150+lift,300,200+lift);dark.addColorStop(0,'#3a0a18');dark.addColorStop(1,'#12030a');c.fillStyle=dark;c.fill();
  c.beginPath();c.ellipse(200,180+drop-4*mouth,70,9*mouth+2,.14,0,Math.PI*2);c.fillStyle='#c43863';c.fill();
 }
 part(4,234,184,-.05*b-.04*mouth,1+.24*puff+.08*sl,1+.57*puff+.07*b-.28*sl,lift+16*mouth);
 part(3,320,180,headTurn,1,1,lift+8*sl);
 part(5,385,199,-jump*.45+.21*low+.02*b-.7*sl+.55*rise+.36*crush+.3*land,1,1-.2*low-.3*sl,lift*.68-30*sl+10*crush);
 c.restore();
 if(paired){
 const release=v('escape')*t;
 c.save();c.translate(526+42*release,314-10*b-36*a*release);c.scale(-.81,.81);c.rotate(-.14*b+.44*release);
 c.drawImage(hero[form],448*Math.floor(i*6/frames),0,448,448,-224,-432,448,448);c.restore();
 // The tongue runs from the mouth and wraps twice round her waist, loosening as she escapes.
 const wx=526+42*release,wy=230-10*b-36*a*release,open=1-release;
 tongue(c,445,162,wx-20,wy-6,-14+8*b,20,15);
 for(const k of [0,1]){c.save();c.globalAlpha=open;c.lineWidth=15-3*k;c.strokeStyle=k?'#e2466f':'#c43863';c.beginPath();c.ellipse(wx,wy+12+k*20,44,13,.08*b,Math.PI*.05,Math.PI*1.95);c.stroke();
  c.lineWidth=3;c.strokeStyle='#ffc8d6';c.beginPath();c.ellipse(wx,wy+8+k*20,40,10,.08*b,Math.PI*1.1,Math.PI*1.8);c.stroke();c.restore();}
 }
 }
 const pixels=c.getImageData(0,0,680,360).data;let k=pixels.length-1;while(k>0&&!pixels[k])k-=4;
 out.drawImage(cell,0,Math.floor(k/2720)-319,680,330,i%6*680,Math.floor(i/6)*330,680,330);
 }
 save(atlas,name+(paired?'-'+form:''));
 }
 }
 fs.writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
})();
