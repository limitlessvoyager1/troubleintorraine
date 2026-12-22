const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
const root='dist/assets/frantic-frog/',forms=['normal','ice','earth','storm','fire','magnetic'];
fs.mkdirSync(root,{recursive:true});
const manifest={creature:'frantic-frog',cell:[680,330],centerX:270,baseline:319,moves:{}};
const save=(canvas,name)=>fs.writeFileSync(root+name+'.png',canvas.toBuffer('image/png'));
(async()=>{
 const source=await loadImage('art-briefs/frantic-frog/concept.png');
 const hero={};for(const form of forms)hero[form]=await loadImage('dist/assets/reina/'+form+'/hurt-torso.png');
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
 const low=v('crouch','drop')*t+v('landing','hit','stop')*a+v('slide')*.92+v('defeat')*t;
 const jump=v('airborne','hop','burst')*a,roar=v('change','croak','snack')*a;
 const puff=v('spit','lash','inflate')*t+roar*.65;
 const tremble=v('stunned','frozen','slide','crouch')*Math.sin(i*2)*4;
 if(name==='tongue'){
 c.lineCap='round';for(const [w,col] of [[26,'#712348'],[20,'#ee577f'],[5,'#ffb498']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(32,180);c.quadraticCurveTo(330,180+60*b,640,180);c.stroke();}
 }else{
 c.save();c.translate(270+tremble,321);c.scale(-.605,.605);c.translate(-410,-402);
 function part(j,x,y,r,sx=1,sy=1,dy=0){
 c.save();c.translate(x,y+dy);c.rotate(r);c.scale(sx,sy);c.translate(-x,-y);c.clip(paths[j]);c.drawImage(source,0,0,836,470.5);c.restore();
 }
 const lift=68*low-42*jump-60*roar+4*b;
 part(1,157,227,.28*jump-.21*low,1,1-low*.23,lift*.68);
 part(2,619,185,.22*jump-.15*low+.028*b,1,1-low*.14,lift*.36);
 part(0,470,270,roar*.16,1,1-.21*low+.02*b,lift*.6);
 part(4,234,184,-.05*b,1+.24*puff,1+.57*puff+.07*b,lift);
 part(3,320,180,.26*puff+.07*jump+.03*b+.18*roar,1,1,lift);
 part(5,385,199,-jump*.45+.21*low+.02*b,1,1-.2*low,lift*.68);
 c.restore();
 if(paired){
 const release=v('escape')*t;
 c.save();c.translate(526+42*release,314-10*b-36*a*release);c.scale(-.81,.81);c.rotate(-.14*b+.44*release);
 c.drawImage(hero[form],448*Math.floor(i*6/frames),0,448,448,-224,-432,448,448);c.restore();
 for(let j=0;j<3;j++)for(const [w,col] of [[16,'#712348'],[11,'#ee577f'],[3,'#ffb498']]){
 c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(445,160);c.quadraticCurveTo(522,208+j*18+12*b,570-106*release,180+j*24);c.stroke();}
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
