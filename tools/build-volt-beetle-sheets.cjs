// Registered articulated cels from the approved Volt Beetle texture.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const D=path.resolve(__dirname,'../dist'),dest=path.join(D,'assets/volt-beetle');
const W=392,H=256,CX=196,BASE=240,S=.255,T=2*Math.PI,rad=a=>a*Math.PI/180,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>{t=cl(t);return t*t*(3-2*t)};
const e=(name,frames=12,extra={})=>({file:name+'.png',frames,cols:6,...extra});
const atk=(name,frames,active,recover,extra={})=>e(name,frames,{tell:[0,active[0]-1],active,hit:active[0],...(recover?{recover}:{}),shifts:true,...extra});
const moves={idle:e('idle',12,{loop:true}),walk:e('walk',12,{loop:true}),stream:atk('stream',18,[6,17],null,{shots:[6,12]}),
 lash:atk('lash',24,[6,14],[15,23],{hits:[6,14]}),flight:atk('flight',18,[6,17],null),'air-stream':atk('air-stream',18,[6,17],null,{shots:[6,12]}),
 land:e('land'),overheat:e('overheat',12,{loop:true}),hurt:e('hurt',6,{short:true}),flip:e('flip',12,{shifts:true}),flipped:e('flipped',12,{loop:true,shifts:true}),rise:e('rise',12,{shifts:true}),frozen:e('frozen'),lift:e('lift',12,{loop:true}),defeat:e('defeat',12,{shifts:true})};
const P={
 body:[[297,246],[312,218],[363,185],[405,178],[433,164],[483,164],[513,179],[540,201],[574,200],[612,190],[670,206],[722,226],[753,267],[766,299],[751,325],[705,346],[659,350],[623,345],[584,345],[549,350],[509,352],[468,346],[432,345],[403,323],[380,337],[351,348],[332,359],[310,351],[298,332],[296,298]],
 farShell:[[404,177],[411,126],[446,77],[518,38],[587,16],[651,5],[702,5],[715,16],[694,40],[652,72],[600,109],[552,146],[511,174],[478,187]],
 nearShell:[[495,171],[522,128],[578,88],[642,61],[708,46],[787,45],[845,55],[876,69],[872,80],[838,106],[798,126],[745,158],[692,182],[640,202],[581,207],[537,202],[510,190]],
 membrane:[[581,193],[643,174],[702,151],[751,128],[810,110],[864,103],[893,105],[899,123],[884,143],[849,167],[807,186],[796,191],[832,203],[856,218],[858,233],[825,243],[786,243],[741,236],[699,226],[645,211]],
 upperAnt:[[0,35],[225,78],[324,184],[353,253],[329,263],[300,229],[225,190],[0,169]],
 lowerAnt:[[0,165],[225,190],[303,226],[330,258],[328,277],[293,276],[198,253],[0,278]]
};
// Each leg has a separate hinge, scutal thigh, tibia and claw. Original
// source coordinates are on a 900x461 reference canvas.
const L=[
 {h:[327,293],k:[275,335],a:[225,396],tip:[184,432],upper:[[301,290],[314,297],[304,322],[281,365],[259,373],[239,355],[250,323],[275,304]],lower:[[251,345],[278,354],[268,379],[244,398],[239,414],[213,426],[180,435],[184,416],[198,401],[215,393],[228,374]]},
 {h:[420,326],k:[395,354],a:[357,402],tip:[326,420],upper:[[401,318],[432,318],[426,341],[406,370],[383,376],[361,365],[371,343]],lower:[[376,356],[406,360],[397,376],[381,396],[369,410],[327,423],[324,414],[339,402],[353,397],[365,378]]},
 {h:[513,339],k:[535,371],a:[558,399],tip:[600,415],upper:[[500,323],[529,327],[548,353],[555,371],[540,387],[521,380],[512,360]],lower:[[525,370],[548,365],[562,385],[578,393],[590,397],[600,415],[561,414],[546,404],[532,389]]},
 {h:[475,284],k:[481,337],a:[438,412],tip:[391,452],upper:[[449,265],[473,259],[493,271],[502,297],[499,332],[485,361],[461,371],[439,359],[445,333],[461,310],[451,295]],lower:[[450,345],[480,357],[496,363],[477,388],[464,413],[455,429],[430,443],[387,456],[389,437],[406,419],[428,413],[441,384],[441,367]]},
 {h:[591,299],k:[614,340],a:[653,413],tip:[709,450],upper:[[572,289],[591,282],[607,285],[628,313],[643,340],[644,367],[614,373],[589,352],[577,325]],lower:[[598,350],[635,350],[643,370],[650,391],[667,412],[688,416],[711,449],[706,454],[674,445],[654,443],[638,427],[627,398],[615,382]]},
 {h:[719,305],k:[757,341],a:[795,405],tip:[850,431],upper:[[701,291],[723,290],[743,300],[769,329],[786,354],[787,376],[761,374],[741,357],[725,341],[709,328]],lower:[[751,351],[781,350],[794,370],[803,391],[813,402],[834,405],[849,420],[853,433],[829,432],[808,425],[792,421],[779,405],[769,383]]}
];

const toes=[
 [[212,389],[237,390],[243,406],[238,416],[212,427],[180,435],[184,416],[198,401]],
 [[346,392],[367,394],[375,406],[369,413],[327,423],[324,414],[339,402]],
 [[548,389],[572,388],[590,397],[600,415],[561,414],[546,404]],
 [[423,406],[441,405],[459,417],[455,429],[430,443],[387,456],[389,437],[406,419]],
 [[641,401],[657,401],[672,413],[688,416],[711,449],[706,454],[674,445],[654,443],[638,427]],
 [[784,395],[801,391],[813,402],[834,405],[849,420],[853,433],[829,432],[808,425],[792,421]]
];
const tibia=[
 [[251,345],[278,354],[268,379],[244,398],[235,406],[216,400],[222,382],[228,374]],
 [[376,356],[406,360],[397,376],[381,396],[369,405],[347,406],[349,395],[365,378]],
 [[525,370],[548,365],[562,385],[571,398],[558,406],[546,400],[532,389]],
 [[450,345],[480,357],[496,363],[477,388],[464,413],[455,423],[430,422],[427,409],[441,384],[441,367]],
 [[598,350],[635,350],[643,370],[650,391],[667,413],[665,425],[644,425],[638,418],[627,398],[615,382]],
 [[751,351],[781,350],[794,370],[803,391],[813,405],[809,419],[792,421],[779,405],[769,383]]
];
const p=(x,y)=>({x,y}),q=a=>p(...a),add=(a,b)=>p(a.x+b.x,a.y+b.y),sub=(a,b)=>p(a.x-b.x,a.y-b.y),rot=(a,d)=>p(a.x*Math.cos(rad(d))-a.y*Math.sin(rad(d)),a.x*Math.sin(rad(d))+a.y*Math.cos(rad(d))),trans=(a,o,h,d)=>add(h,rot(sub(a,o),d));
function poly(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function part(c,im,points,o,h,a,sx=1,sy=1){c.save();c.translate(h.x,h.y);c.rotate(rad(a));c.scale(sx,sy);c.translate(-o.x,-o.y);poly(c,points);c.clip();c.drawImage(im,0,0);c.restore();}
function joint(c,a,r){const g=c.createRadialGradient(a.x-r*.3,a.y-r*.4,0,a.x,a.y,r);g.addColorStop(0,'#64558b');g.addColorStop(.55,'#2b214d');g.addColorStop(.84,'#1c1730');g.addColorStop(1,'#130f21');c.fillStyle=g;c.beginPath();c.ellipse(a.x,a.y,r,r*.92,0,0,T);c.fill();}
function pose(name,i,m){
 const t=i/(m.frames-1),ph=i/m.frames*T,si=Math.sin(ph),co=Math.cos(ph);
 const v={pitch:.5*si,bob:1.5*co,shift:0,open:0,wing:0,tuck:0,brace:0,roll:0,dim:0,ant:[1.8*si,1.8*co],stretch:[1,1]};
 if(name==='walk'){v.gait=ph;v.pitch=.6*si;v.bob=1.5*co;v.ant=[2*si,2*co];}
 else if(name==='stream'||name==='air-stream'){
  const air=name==='air-stream',charge=i<6?ease(i/5):1,shot=i>=6?(i<12?0:1):-1,beat=i>=6?(i-6)%6:0,kick=shot>=0?(1-beat/6)**2:0;
  v.pitch=-6*charge+3*kick;v.bob=12*charge-6*kick;v.brace=.45*charge;v.ant=[19*charge+3*si,17*charge+3*co];if(shot>=0){v.ant[shot]-=30*kick;v.stretch[shot]=1+.14*kick;}
  if(air){v.open=1;v.wing=Math.sin(i*1.52);v.tuck=.8;v.pitch+=8;}
 }else if(name==='lash'){
  const age=i<6?i*3.4:i<=14?18+i-6:27+(i-15)*2;
  const pull=ease(age/17);v.pitch=-11*pull;v.bob=10*pull;v.shift=18*pull;v.brace=.6;
  for(let j=0;j<2;j++){let a=age-18-j*8;if(a<0){v.ant[j]=45*pull;v.stretch[j]=1-.23*pull;}else{let f=cl(1-a/7);v.ant[j]=-19*f;v.stretch[j]=1+.68*f;v.pitch+=20*f;v.shift-=30*f;}}
  if(i>14){let u=ease((i-14)/9);v.pitch*=1-u;v.shift*=1-u;v.bob*=1-u;v.brace*=1-u;v.ant=v.ant.map(a=>a*(1-u)+2*si);v.stretch=v.stretch.map(a=>1+(a-1)*(1-u));}
 }else if(name==='flight'){
  let u=i<6?ease(i/5):1;v.open=u;v.wing=i<6?Math.sin(i*.7)*u:Math.sin((i-6)*T/4);v.tuck=i<6?u*.3:.85+.09*si;v.pitch=9*u+3*si;v.bob=i<6?20*Math.sin(u*Math.PI):0;v.ant=[-8*u+4*si,-7*u+4*co];
 }else if(name==='land'){v.open=1-ease(t);v.wing=Math.cos(i*1.6)*v.open;v.tuck=v.open*.9;v.pitch=10*v.open-9*Math.sin(Math.PI*t);v.bob=26*Math.sin(Math.PI*t);v.ant=[8*si,9*co];}
 else if(name==='overheat'){v.pitch=7+2*si;v.bob=13+4*co;v.brace=.28;v.ant=[-18+6*si,-22+5*co];v.dim=.10;}
 else if(name==='hurt'){let u=(1-t)*Math.cos(i*1.35);v.pitch=-22*u;v.shift=22*u;v.bob=13*Math.abs(u);v.ant=[-20*u,15*u];v.brace=.3;}
 else if(['flip','flipped','rise','defeat'].includes(name)){
  let a=name==='flip'?ease(t):name==='rise'?1-ease(t):name==='defeat'?ease(t)*.98:1;
  v.roll=180*a;v.pitch=3*si*(name==='defeat'?1-t:1);v.tuck=.60*a;v.kick=a*(name==='defeat'?1-t:1);v.gait=ph*1.5;v.ant=[20*a+6*si,-14*a+5*co];v.dim=name==='defeat'?.39*t:0;
  if(name==='rise'){v.tuck=.75*a;v.bob=45*Math.sin(Math.PI*t);v.pitch+=14*Math.sin(Math.PI*t);}
 }else if(name==='frozen'){v.pitch=-3*t+1.8*si;v.bob=5*t+2*co;v.ant=[-10*t+2.4*si,-7*t+2.2*co];v.dim=.05;}
 else if(name==='lift'){v.tuck=.75+.11*si;v.pitch=11*si;v.gait=ph;v.kick=.45;v.ant=[-11+8*co,-14+7*si];}
 return v;
}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,u=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,u,r+1,b+1];}
function frame(im,name,i,m){
 const v=pose(name,i,m),raw=createCanvas(650,520),c=raw.getContext('2d'),OX=325,OY=260,ax=513,ay=330,origin=p(ax,ay),root=add(origin,p(v.shift,v.bob)),body=a=>trans(a,origin,root,v.pitch);
 c.translate(OX,OY);c.scale(-S,S);c.rotate(rad(v.roll));c.translate(-ax,-ay);
 function leg(l,j){
  const h0=q(l.h),k0=q(l.k),a0=q(l.a),h=body(h0),l1=Math.hypot(k0.x-h0.x,k0.y-h0.y),l2=Math.hypot(a0.x-k0.x,a0.y-k0.y);
  let a=add(a0,p((j%3-1)*v.brace*28,-v.tuck*48)),tilt=v.tuck*(j%3===0?26:-24);
  if(v.gait!==undefined){const phase=v.gait+(j%2?Math.PI:0),strength=v.kick??1;a=add(a,p(-Math.sin(phase)*39*strength,-Math.max(0,Math.cos(phase))*29*strength));tilt-=Math.max(0,Math.cos(phase))*15*strength;}
  let dx=a.x-h.x,dy=a.y-h.y,d=Math.min(l1+l2-.8,Math.max(Math.abs(l1-l2)+1,Math.hypot(dx,dy))),theta=Math.atan2(dy,dx);a=p(h.x+d*Math.cos(theta),h.y+d*Math.sin(theta));
  const sign=Math.sign((a0.x-h0.x)*(k0.y-h0.y)-(a0.y-h0.y)*(k0.x-h0.x))||1;
  const ang=theta+sign*Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),k=p(h.x+l1*Math.cos(ang),h.y+l1*Math.sin(ang));
  const a1=(ang-Math.atan2(k0.y-h0.y,k0.x-h0.x))*180/Math.PI,a2=(Math.atan2(a.y-k.y,a.x-k.x)-Math.atan2(a0.y-k0.y,a0.x-k0.x))*180/Math.PI;
  joint(c,h,17);part(c,im,l.upper,h0,h,a1);joint(c,k,12);part(c,im,tibia[j],k0,k,a2);joint(c,a,9);part(c,im,toes[j],a0,a,tilt);
 }
 for(let j=0;j<3;j++)leg(L[j],j);
 // Membranes unfurl behind both independently rotating elytra.
 const far=p(473,167),near=p(528,180),wing=p(601,190);
 if(v.open>.08){const h=body(wing);c.save();c.globalAlpha=cl(v.open*2);part(c,im,P.membrane,wing,h,v.pitch-11*v.wing, .70+.30*v.open,.36+.64*v.open*(.72+.28*v.wing));c.restore();}
 part(c,im,P.farShell,far,body(far),v.pitch+(1-v.open)*29+v.wing*8*v.open,.80+.20*v.open,.92+.08*v.open);
 part(c,im,P.body,origin,root,v.pitch);
 part(c,im,P.nearShell,near,body(near),v.pitch+(1-v.open)*25-v.wing*6*v.open,.78+.22*v.open,.82+.18*v.open);
 for(let j=3;j<6;j++)leg(L[j],j);
 const roots=[p(333,249),p(311,261)],tips=[p(51,120),p(58,220)],anchors=[];
 for(let j=1;j>=0;j--){const o=roots[j],h=body(o),a=v.pitch+v.ant[j],s=v.stretch[j];part(c,im,P[j?'lowerAnt':'upperAnt'],o,h,a,s);const vec=sub(tips[j],o);anchors[j]={root:h,tip:add(h,rot(p(vec.x*s,vec.y),a))};}
 const b=bounds(raw),dx=CX-OX,dy=BASE-b[3],out=createCanvas(W,H),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 if(v.dim){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(15,12,33,'+v.dim+')';d.fillRect(0,0,W,H);d.globalCompositeOperation='source-over';}
 const box=bounds(out);if(box[0]<4||box[1]<4||box[2]>W-4||box[3]>H-4)throw Error(name+' '+i+' edge '+box);
 function point(a){const n=rot(sub(a,origin),v.roll);return [Math.round(CX-S*n.x),Math.round(OY+S*n.y+dy)];}
 return {out,box,antennae:anchors.map(a=>({root:point(a.root),tip:point(a.tip)})),shell:point(body(p(647,270)))};
}
// Isolate each sheet in a process: native canvas buffers are released when
// the worker exits, keeping a full reproducible atlas build memory-bounded.
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 const name=process.argv[2];
 if(!name){
  const {spawnSync}=require('node:child_process');let idleHeight=0;
  for(const k of Object.keys(moves)){
   const status=spawnSync(process.execPath,[__filename,k],{stdio:'inherit'});
   if(status.status!==0)throw Error(k+' sheet worker failed');
   const meta=path.join(dest,'.build-'+k+'.json'),result=JSON.parse(fs.readFileSync(meta));
   moves[k]=result.move;if(k==='idle')idleHeight=result.height;fs.unlinkSync(meta);
  }
  fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'volt-beetle',cell:[W,H],centerX:CX,baseline:BASE,idleHeight,scale:154/(900*S),motionCheck:true,moves},null,2)+'\n');return;
 }
 const m=moves[name];if(!m)throw Error('unknown sheet '+name);
 const src=await loadImage(path.join(D,'volt-beetle.webp')),im=createCanvas(900,461);im.getContext('2d').drawImage(src,0,0,900,461);
 const sheet=createCanvas(W*6,H*Math.ceil(m.frames/6)),c=sheet.getContext('2d');
 m.antennae=[];m.shell=[];let height=0;
 for(let i=0;i<m.frames;i++){const f=frame(im,name,i,m);if(i===0)height=f.box[3]-f.box[1];c.drawImage(f.out,i%6*W,Math.floor(i/6)*H);m.antennae.push(f.antennae);m.shell.push(f.shell);}
 fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));
 fs.writeFileSync(path.join(dest,'.build-'+name+'.json'),JSON.stringify({move:m,height}));console.log(name,m.frames,height);
})().catch(e=>{console.error(e);process.exitCode=1;});
