// Registered Ice Golem cels: articulated blocks cut from the currently approved
// construct.png model (the same art used by the old in-game polygon renderer).
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ASSET=path.resolve(__dirname,'../dist/assets'),DEST=path.join(ASSET,'ice-golem');
const W=680,H=630,CX=340,BASE=614,S=.88,PI=Math.PI,T=PI*2;
const r=a=>a*PI/180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
const entry=(name,frames=12,extra={})=>({file:name+'.png',frames,cols:6,...extra});
const moves={
 idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),
 beam:entry('beam',18,{tell:[0,6],active:[7,12],recover:[13,17],hit:7}),
 bomb:entry('bomb',18,{tell:[0,6],active:[7,13],recover:[14,17],hit:7}),
 slide:entry('slide',18,{tell:[0,5],active:[6,13],recover:[14,17],hit:6,shifts:true}),
 crash:entry('crash',30,{tell:[0,5],active:[6,17],recover:[18,29],hit:17,shifts:true,airborne:[6,7,8,9,10,11,12,13,14,15,16]}),
 prone:entry('prone',12,{loop:true,shifts:true}),recover:entry('recover'),
 knee:entry('knee',18,{tell:[0,4],active:[5,12],recover:[13,17]}),
 roar:entry('roar',18,{wide:940,tell:[0,5],active:[6,11],recover:[12,17]}),
 hurt:entry('hurt',6,{short:true}),absorb:entry('absorb'),defeat:entry('defeat',12,{shifts:true}),
 impact:entry('impact',12,{shifts:true,fx:'crash-fx.png',fxCell:[560,168],fxPivot:[280,148]})
};
// Polygons follow the actual crystal edges; overlapping ring sections hide seams.
// Coordinates refer to the 768x512 texture used by the live legacy renderer.
const P={
 body:[[233,135],[255,112],[279,95],[308,86],[309,62],[340,52],[371,48],[389,54],[396,58],[406,58],[429,45],[464,42],[477,50],[489,64],[478,79],[482,106],[493,119],[508,137],[505,176],[491,197],[481,212],[458,218],[451,232],[450,254],[427,282],[410,301],[381,306],[359,304],[337,300],[326,274],[318,247],[304,244],[306,227],[275,224],[257,215],[246,201],[238,189]],
 armL:[[150,168],[168,133],[185,116],[207,104],[238,92],[253,89],[265,96],[250,115],[236,137],[228,163],[227,175],[217,189],[205,211],[187,224],[166,219],[158,203],[153,184]],
 foreL:[[161,211],[177,209],[199,216],[217,232],[219,247],[212,270],[203,291],[188,316],[175,322],[157,310],[129,304],[100,302],[77,292],[72,280],[79,257],[95,237],[126,221]],
 fistL:[[92,296],[125,295],[154,302],[168,318],[178,343],[174,360],[164,384],[153,396],[145,414],[122,426],[103,429],[85,416],[67,402],[55,384],[54,369],[62,350],[74,326]],
 armR:[[481,65],[500,48],[541,36],[570,33],[604,30],[623,48],[638,69],[649,90],[657,113],[651,126],[633,136],[625,148],[630,163],[621,180],[602,188],[578,180],[564,171],[553,157],[544,144],[526,144],[506,131],[494,110],[489,90]],
 foreR:[[562,173],[585,163],[609,157],[636,154],[658,159],[681,170],[694,191],[703,216],[711,245],[712,271],[707,279],[682,271],[654,261],[623,260],[601,270],[579,271],[562,255],[550,238],[544,219],[547,200]],
 fistR:[[574,265],[602,257],[626,258],[651,265],[674,278],[694,291],[706,320],[707,349],[698,373],[682,398],[661,416],[641,425],[623,417],[601,404],[585,390],[565,375],[557,359],[543,349],[541,331],[549,307],[559,286]],
 thighL:[[300,239],[316,244],[331,259],[334,284],[323,309],[309,325],[283,341],[267,343],[245,333],[228,320],[218,308],[221,291],[241,268],[259,256],[279,253]],
 shinL:[[238,334],[259,337],[283,339],[302,353],[306,374],[305,394],[298,416],[282,429],[250,425],[220,428],[193,424],[176,414],[177,392],[187,368],[203,351],[224,339]],
 footL:[[188,414],[216,413],[247,411],[280,416],[299,430],[309,449],[314,470],[107,473],[108,463],[122,450],[143,442],[161,434],[182,429]],
 thighR:[[407,243],[430,240],[454,239],[475,244],[491,260],[507,280],[516,299],[512,318],[498,331],[478,334],[454,336],[432,325],[419,311],[407,295],[398,274]],
 shinR:[[449,323],[471,319],[491,319],[516,327],[531,345],[540,364],[550,389],[555,407],[548,421],[527,426],[493,424],[462,430],[436,429],[425,413],[422,391],[427,356],[435,338]],
 footR:[[451,414],[476,414],[507,414],[533,413],[554,422],[575,431],[601,438],[615,454],[623,474],[418,474],[419,460],[429,441],[436,428]]
};
const V={pelvis:[382,247],core:[355,160],eyes:[[323,80],[348,75]],shoulderL:[223,142],elbowL:[180,216],wristL:[128,302],shoulderR:[558,121],elbowR:[595,174],wristR:[626,264],hipL:[301,257],kneeL:[265,337],ankleL:[243,419],hipR:[439,255],kneeR:[473,330],ankleR:[493,420]};
const pt=(x,y)=>({x,y}),p=a=>pt(...a),add=(a,b)=>pt(a.x+b.x,a.y+b.y),sub=(a,b)=>pt(a.x-b.x,a.y-b.y),rot=(a,d)=>pt(a.x*Math.cos(r(d))-a.y*Math.sin(r(d)),a.x*Math.sin(r(d))+a.y*Math.cos(r(d)));
const trans=(q,origin,deg,dst)=>add(dst,rot(sub(q,origin),deg));
function poly(c,pts){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function texture(c,im,pts,anchor,where,ang){c.save();c.translate(where.x,where.y);c.rotate(r(ang));c.translate(-anchor.x,-anchor.y);poly(c,pts);c.clip();c.drawImage(im,0,0,768,512);c.restore()}
function joint(c,a,d){c.save();c.translate(a.x,a.y);const g=c.createRadialGradient(-4,-6,2,0,0,d);g.addColorStop(0,'#c6f7ff');g.addColorStop(.28,'#4cd4ff');g.addColorStop(.68,'#155d9d');g.addColorStop(1,'#143453');c.fillStyle=g;c.beginPath();c.ellipse(0,0,d,d*.87,0,0,T);c.fill();c.restore()}
function pose(name,i,m){
 const ph=i/m.frames*T,s=Math.sin(ph),co=Math.cos(ph),t=i/(m.frames-1);
 const v={lean:1.3*s,bob:1.8*co,shift:0,l:1.2*s,lk:-1.7*s,rr:-1.1*s,rk:1.8*s,la:2.2*s,le:2.8*co,lf:-1.8*s,ra:-2.1*s,re:-2.7*co,rf:2*s,fall:0,open:0,charge:0,flare:0};
 if(name==='walk')Object.assign(v,{lean:2.3*s,bob:1.4*co,gait:s,step:co,la:-10*s,le:6*co,ra:10*s,re:-6*co,lf:3*co,rf:-3*co});
 if(name==='beam'||name==='bomb'){
  const tell=i<=m.tell[1],strike=i>=m.active[0]&&i<=m.active[1],u=strike?(i-m.active[0])/Math.max(1,m.active[1]-m.active[0]):0;
  const q=tell?smooth(i/m.tell[1]):strike?1:1-smooth((i-m.recover[0]+1)/(m.recover[1]-m.recover[0]+1));
  Object.assign(v,{lean:(name==='beam'?-2.5:4)*q,bob:1.6*q,l:-6*q,rr:5*q,la:-10*q+2*Math.sin(i),le:8*q,lf:4*q,ra:10*q-2*Math.cos(i),re:-8*q,rf:-6*q,open:q,charge:q*(strike?.84+.16*Math.cos(u*T*2):.3+.7*q)});
  if(name==='bomb'&&strike){v.la-=8*Math.sin(u*PI);v.ra+=8*Math.sin(u*PI);v.le+=11*Math.sin(u*PI);v.re-=11*Math.sin(u*PI);}
 }
 if(name==='slide'){
  const tell=i<6,active=i<14&&!tell,u=active?(i-6)/7:0,q=tell?smooth(i/5):active?1:1-smooth((i-13)/4);
  Object.assign(v,{lean:(tell?-5:10)*q,bob:23*q,l:-14*q,lk:14*q,rr:10*q,rk:-10*q,la:(tell?-17:8)*q,le:-8*q,ra:8*q,re:-8*q,shift:0,lf:6*Math.sin(u*T),rf:6*Math.cos(u*T)});
 }
 if(name==='crash'){
  if(i<6){const q=smooth(i/5);Object.assign(v,{lean:-10*q,bob:22*q,l:-14*q,rr:15*q,la:-12*q,le:20*q,ra:12*q,re:-20*q});}
  else if(i<=17){
   const q=(i-6)/11,u=smooth(q),fall=-90*u;
   Object.assign(v,{fall,lean:-7*(1-u),bob:8*(1-u),l:-17*u,rr:20*u,lk:-9*u,rk:8*u,la:-28*u-12*(1-u),le:8*(1-u),ra:29*u+12*(1-u),re:-8*(1-u),lf:-8*u,rf:8*u});
  }else{
   const q=1-smooth((i-17)/12);Object.assign(v,{fall:-90*q,lean:3*q,bob:20*q,l:-17*q,rr:20*q,lk:-9*q,rk:8*q,la:-28*q,ra:29*q,lf:-8*q,rf:8*q});
  }
 }
 if(name==='prone'||name==='impact'||name==='defeat'){
  const q=name==='defeat'?smooth(t):1;const tremor=name==='prone'?2.6*s:name==='impact'?8*(1-.55*t)*Math.sin(i*1.4):0;
  Object.assign(v,{fall:-90*q,lean:3*q,bob:20*q,l:-17*q+q*tremor,rr:20*q-q*tremor,lk:-9*q,rk:8*q,la:-28*q+tremor,ra:29*q-tremor,lf:-8*q,rf:8*q});
  if(name==='impact'){v.le+=5*(1-.5*t)*Math.cos(i*1.67);v.re-=5*(1-.5*t)*Math.sin(i*1.13);v.lk+=4*Math.cos(i*.9);v.rk-=4*Math.sin(i*1.27);}
 }
 if(name==='recover'){const q=1-smooth(t);Object.assign(v,{lean:7*q,bob:13*q,la:-7*q,le:5*q,ra:7*q,re:-5*q,l:-6*q,rr:7*q});}
 if(name==='knee'){
  const q=i<5?smooth(i/4):i<13?1:1-smooth((i-12)/5),sag=i>=5&&i<13?2.8*Math.sin(i*.8):0;
  Object.assign(v,{lean:12*q,bob:72*q+sag,kneel:q,la:-18*q,le:8*q,ra:15*q,re:-13*q,lf:-5*q,rf:7*q});
 }
 if(name==='roar'){
  const q=i<6?smooth(i/5):i<12?1:1-smooth((i-11)/6),shake=i>=6&&i<12?3*Math.sin(i*2):0;
  Object.assign(v,{lean:-5*q+shake,bob:-5*q,la:104*q+shake,le:100*q+105*Math.sin(PI*q),lf:18*q,ra:-102*q-shake,re:-100*q-105*Math.sin(PI*q),rf:-18*q,l:-8*q,rr:8*q,flare:q});
 }
 if(name==='hurt'){const q=(1-t)*Math.cos(i*1.27);Object.assign(v,{lean:13*q,la:-16*q,ra:14*q,le:7*q,re:-8*q,bob:12*Math.abs(q),l:8*q,rr:-8*q});}
 if(name==='absorb'){const q=Math.sin(t*PI);Object.assign(v,{lean:-6*q,bob:-2*q,la:8*q,ra:-8*q,le:7*q,re:-7*q,l:-4*q,rr:4*q,charge:q*.6,flare:q*.5});}
 // Tiny angular variation is in the joints (not full-frame translation).
 if(m.tell){v.la+=1.7*Math.sin(i*1.31);v.ra+=1.7*Math.cos(i*.91);v.le+=1.1*Math.sin(i*.77);v.re+=1.2*Math.cos(i*1.4);}
 return v;
}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return [x0,y0,x1+1,y1+1]}
function ellipse(c,x,y,rx,ry,style){c.fillStyle=style;c.beginPath();c.ellipse(x,y,rx,ry,0,0,T);c.fill()}
function core(c,img,q,power,phase){
 if(q<=.005)return;
 // Split the existing snowflake chest slab into two physical sliding doors.
 // A dark crystalline well under them reveals the bright energy core.
 const seam=[[277,114],[355,99],[431,109],[444,173],[420,212],[352,221],[277,205],[267,158]];
 c.save();poly(c,seam);c.clip();
 c.fillStyle='#102f4c';c.fillRect(260,94,190,132);
 const light=c.createRadialGradient(355,160,8,355,160,66);light.addColorStop(0,'#3fc9ff');light.addColorStop(.65,'#075c96');light.addColorStop(1,'#101f3b');ellipse(c,355,160,74,61,light);
 // Six facets around a concentrated blue crystal.
 c.strokeStyle='#79ddff';c.lineWidth=2;
 for(let j=0;j<6;j++){const a=j*PI/3+phase*.09;c.beginPath();c.moveTo(355+Math.cos(a)*23,160+Math.sin(a)*21);c.lineTo(355+Math.cos(a)*51,160+Math.sin(a)*47);c.stroke()}
 const g=c.createRadialGradient(347,151,1,355,160,38);g.addColorStop(0,'#fff');g.addColorStop(.24,'#b9faff');g.addColorStop(.48,'#35d5ff');g.addColorStop(.82,'#0977c3');g.addColorStop(1,'#c1faff');ellipse(c,355,160,38+3*power,35+3*power,g);
 for(const side of [-1,1]){
  c.save();c.translate(side*q*64,0);
  const half=side<0?[[267,108],[353,99],[355,221],[277,211],[266,160]]:[[355,99],[442,109],[449,173],[422,212],[355,221]];
  poly(c,half);c.clip();c.drawImage(img,0,0,768,512);c.restore();
 }
 c.restore();
}
function frame(img,name,i,m){
 const W=m.wide??680,CX=W/2,v=pose(name,i,m),depth=1-.50*Math.sin(Math.abs(v.fall)*PI/180)**2,raw=createCanvas(1280,1040),c=raw.getContext('2d');
 c.translate(640,540);c.scale(-S,S*depth);c.rotate(r(v.fall));c.translate(-384,-474);
 const pel=add(p(V.pelvis),pt(v.shift,v.bob)),root=a=>add(a,pt(v.shift,v.bob)),body=a=>trans(a,p(V.pelvis),v.lean,pel);
 function leg(side,upper,lower,foot,hip,knee,ankle,a,b){
  const h=root(p(hip));let k,z;
  if(v.gait!==undefined){
   const sign=side==='L'?1:-1,ph=v.gait*sign,step=v.step*sign;z=pt(hip[0]-sign*28+ph*102,ankle[1]-Math.max(0,step)*23);
   const h0=p(hip),k0=p(knee),z0=p(ankle),l1=Math.hypot(k0.x-h0.x,k0.y-h0.y),l2=Math.hypot(z0.x-k0.x,z0.y-k0.y),dx=z.x-h.x,dy=z.y-h.y;
   const d=Math.min(l1+l2-.1,Math.hypot(dx,dy)),theta=Math.atan2(dy,dx)+sign*Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
   k=pt(h.x+l1*Math.cos(theta),h.y+l1*Math.sin(theta));a=(theta-Math.atan2(k0.y-h0.y,k0.x-h0.x))*180/PI;b=(Math.atan2(z.y-k.y,z.x-k.x)-Math.atan2(z0.y-k0.y,z0.x-k0.x))*180/PI-a;
  }else if(v.kneel!==undefined){
   const q=v.kneel,k0=sub(p(knee),p(hip)),a0=sub(p(ankle),p(hip)),kt=side==='L'?pt(-81,3):pt(6,81),at=side==='L'?pt(-21,58):pt(87,64);
   k=add(h,pt(lerp(k0.x,kt.x,q),lerp(k0.y,kt.y,q)));z=add(h,pt(lerp(a0.x,at.x,q),lerp(a0.y,at.y,q)));
   a=(Math.atan2(k.y-h.y,k.x-h.x)-Math.atan2(k0.y,k0.x))*180/PI;const shin=sub(p(ankle),p(knee));b=(Math.atan2(z.y-k.y,z.x-k.x)-Math.atan2(shin.y,shin.x))*180/PI-a;
  }else{k=trans(p(knee),p(hip),a,h);z=trans(p(ankle),p(knee),a+b,k)}
  joint(c,h,30);texture(c,img,P[upper],p(hip),h,a);joint(c,k,25);texture(c,img,P[lower],p(knee),k,a+b);joint(c,z,19);texture(c,img,P[foot],p(ankle),z,v.fall?0:side==='R'&&name==='knee'?-70*(v.kneel??0):0);
 }
 leg('L','thighL','shinL','footL',V.hipL,V.kneeL,V.ankleL,v.l,v.lk);leg('R','thighR','shinR','footR',V.hipR,V.kneeR,V.ankleR,v.rr,v.rk);
 function arm(up,fore,fist,sh,el,wr,a,b,d){const h=body(p(sh)),k=trans(p(el),p(sh),a,h),z=trans(p(wr),p(el),a+b,k);joint(c,h,26);texture(c,img,P[up],p(sh),h,a);joint(c,k,26);texture(c,img,P[fore],p(el),k,a+b);joint(c,z,22);texture(c,img,P[fist],p(wr),z,a+b+d)}
 arm('armL','foreL','fistL',V.shoulderL,V.elbowL,V.wristL,v.lean+v.la,v.le,v.lf);
 texture(c,img,P.body,p(V.pelvis),pel,v.lean);
 c.save();c.translate(pel.x,pel.y);c.rotate(r(v.lean));c.translate(-V.pelvis[0],-V.pelvis[1]);core(c,img,v.open,v.charge,i);c.restore();
 arm('armR','foreR','fistR',V.shoulderR,V.elbowR,V.wristR,v.lean+v.ra,v.re,v.rf);
 c.resetTransform();const b=bounds(raw),fallCenter=clamp(Math.abs(v.fall)/25),dx=Math.round(clamp(lerp(CX-640,CX-(b[0]+b[2])/2,fallCenter),5-b[0],W-5-b[2])),dy=BASE-b[3];
 const out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 function anchor(pos){const q=body(p(pos)),z=rot(sub(q,pt(384,474)),v.fall);return [Math.round(640+dx-S*z.x),Math.round(540+S*depth*z.y+dy)]}
 const chest=anchor(V.core),eyes=V.eyes.map(anchor);
 if(name==='defeat'){d.save();d.globalAlpha=smooth(i/(m.frames-1))*.66;ellipse(d,chest[0],chest[1],28,26,'#183f57');d.restore()}
 const q=bounds(out);if(q[0]<4||q[1]<4||q[2]>W-4||q[3]>H-4)throw Error(name+' '+i+' edge '+q+' raw '+b);
 return {out,chest,eyes,box:q};
}
function impactFX(){const w=560,h=168,out=createCanvas(w*6,h*2),c=out.getContext('2d');
 for(let i=0;i<12;i++){const q=i/11; c.save();c.translate((i%6)*w+280,Math.floor(i/6)*h+148);
  c.globalAlpha=(1-q)*.8;const rx=28+230*q,ry=3+13*q;
  c.strokeStyle='#83d8ff';c.lineWidth=6*(1-q)+1;c.beginPath();c.ellipse(0,-4,rx,ry,0,0,T);c.stroke();c.strokeStyle='#e5fcff';c.lineWidth=2;c.beginPath();c.ellipse(0,-4,rx*.93,ry*.9,0,0,T);c.stroke();
  for(let j=0;j<17;j++){const dir=j%2?1:-1,x=dir*(26+q*(70+(j*41)%152)),y=-8-4*q*(1-q)*(34+(j*29)%80);c.save();c.translate(x,y);c.rotate(dir*(q*2+j*.6));c.fillStyle=j%3?'#7ccaff':'#d6fbff';poly(c,[[-5,-3],[2,-12],[6,-1],[2,8]]);c.fill();c.restore()}
  c.restore();
 }
 return out;
}
(async()=>{
 fs.mkdirSync(DEST,{recursive:true});const img=await loadImage(path.join(ASSET,'construct.png'));
 const manifest=path.join(DEST,'manifest.json'),partial=path.join(DEST,'.partial.json');
 const only=process.argv.find(v=>v.startsWith('--only='))?.slice(7),resume=process.argv.includes('--resume'),old=only?JSON.parse(fs.readFileSync(manifest)).moves:resume&&fs.existsSync(partial)?JSON.parse(fs.readFileSync(partial)):{};
 const done={...old};
 for(const [name,m] of Object.entries(moves)){
  if((only&&!only.split(',').includes(name))||(resume&&old[name])){moves[name]=old[name];continue}
  const W=m.wide??680,CX=W/2,cels=Array.from({length:m.frames},(_,i)=>frame(img,name,i,m)),minY=Math.min(...cels.map(a=>a.box[1])),trim=Math.max(0,Math.floor((minY-8)/8)*8),h=H-trim;
  // Trim only empty top rows; never rescale a pose or move the registered feet.
  m.cell=[W,h];m.baseline=BASE-trim;m.centerX=CX;
  const out=createCanvas(W*6,h*Math.ceil(m.frames/6)),c=out.getContext('2d');m.chest=[];m.eyes=[];
  for(let i=0;i<m.frames;i++){const a=cels[i];c.drawImage(a.out,0,trim,W,h,(i%6)*W,Math.floor(i/6)*h,W,h);m.chest.push([a.chest[0],a.chest[1]-trim]);m.eyes.push(a.eyes.map(([x,y])=>[x,y-trim]))}
  fs.writeFileSync(path.join(DEST,m.file),out.toBuffer('image/png'));console.log(name,m.frames,m.cell);done[name]=m;fs.writeFileSync(partial,JSON.stringify(done));
 }
 if(!only||only.split(',').includes('impact'))fs.writeFileSync(path.join(DEST,'crash-fx.png'),impactFX().toBuffer('image/png'));
 fs.writeFileSync(path.join(DEST,'manifest.json'),JSON.stringify({creature:'ice-golem',cell:[W,H],centerX:CX,baseline:BASE,idleHeight:375,scale:.69/S,motionCheck:true,moves},null,2)+'\n');fs.rmSync(partial,{force:true});
})().catch(e=>{console.error(e);process.exitCode=1});
