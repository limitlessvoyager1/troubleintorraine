// Ringo Oni articulated registered drawings from the existing approved tree artwork.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const D=path.resolve(__dirname,'../dist'),dest=path.join(D,'assets/ringo-oni');
const W=520,H=368,CX=260,BASE=350,S=.70,T=2*Math.PI,rad=a=>a*Math.PI/180,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=cl(t);return t*t*(3-2*t)};
const entry=(name,frames=12,extra={})=>({file:name+'.png',frames,cols:6,...extra});
const attack=(name,frames,tell,active,recover,extra={})=>entry(name,frames,{tell,active,recover,hit:active[0],shifts:true,...extra});
const moves={idle:entry('idle',12,{loop:true}),walk:entry('walk',12,{loop:true}),turn:entry('turn'),thrash:attack('thrash',24,[0,5],[6,17],[18,23],{hits:[6,12],cell:[600,368],centerX:300}),
 fruit:attack('fruit',14,[0,5],[6,9],[10,13]),sap:attack('sap',16,[0,5],[6,10],[11,15]),spear:attack('spear',40,[0,5],[6,15],[28,39],{hold:[16,27]}),
 hurt:entry('hurt',6,{short:true}),stagger:entry('stagger'),daze:entry('daze'),dazed:entry('dazed',12,{loop:true}),rise:entry('rise'),frozen:entry('frozen'),burn:entry('burn',12,{loop:true}),defeat:entry('defeat',12,{shifts:true,cell:[520,434],baseline:416})};
const p=(x,y)=>({x,y}),q=a=>p(...a),add=(a,b)=>p(a.x+b.x,a.y+b.y),sub=(a,b)=>p(a.x-b.x,a.y-b.y),rot=(a,d)=>p(a.x*Math.cos(rad(d))-a.y*Math.sin(rad(d)),a.x*Math.sin(rad(d))+a.y*Math.cos(rad(d))),trans=(a,o,h,d)=>add(h,rot(sub(a,o),d));
const P={
 canopy:[[40,148],[42,93],[78,64],[119,38],[170,19],[209,0],[330,0],[377,14],[403,48],[399,63],[386,78],[390,109],[398,134],[420,153],[409,176],[395,191],[373,196],[348,211],[318,212],[292,191],[260,205],[224,198],[195,182],[158,195],[120,192],[73,178]],
 trunk:[[162,143],[189,130],[218,144],[249,147],[285,126],[318,133],[351,157],[369,172],[365,192],[358,215],[362,235],[382,237],[413,230],[448,236],[467,266],[452,288],[424,294],[398,278],[376,254],[371,293],[356,313],[370,339],[345,353],[310,356],[276,354],[240,337],[215,334],[206,314],[228,291],[225,267],[209,244],[198,221],[191,199],[171,182]],
 nearUpper:[[101,198],[129,195],[156,191],[180,195],[202,198],[225,205],[241,216],[239,236],[216,244],[198,236],[172,236],[151,231],[124,239],[106,232]],
 nearFore:[[0,161],[34,154],[61,168],[79,185],[100,196],[122,197],[139,210],[132,231],[112,239],[91,234],[79,251],[53,268],[31,253],[16,244],[0,228]],
 farUpper:[[332,239],[349,211],[366,194],[395,188],[430,171],[445,174],[453,192],[438,208],[417,222],[395,224],[374,242],[352,256]],
 farFore:[[392,182],[416,167],[436,145],[443,123],[430,106],[390,106],[392,77],[403,72],[425,73],[439,80],[431,62],[420,60],[419,45],[440,32],[465,38],[485,51],[508,57],[531,82],[535,110],[538,145],[511,163],[481,162],[482,196],[451,212],[426,220],[405,213]]
};
// The four roots have a hip, bending knee, ankle and a separate rigid claw.
const L=[
 {h:[235,315],k:[166,324],a:[99,396],thigh:[[218,294],[245,299],[244,323],[225,345],[192,350],[164,342],[152,362],[124,378],[105,368],[116,341],[137,304],[169,287],[194,297]],shin:[[133,336],[159,343],[153,365],[131,379],[118,374],[118,390],[115,407],[85,409],[78,389],[78,365],[89,341],[105,334]],foot:[[74,390],[108,387],[120,404],[135,421],[139,439],[119,442],[103,449],[26,439],[35,427],[52,416],[67,410]]},
 {h:[250,329],k:[220,365],a:[205,403],thigh:[[229,309],[258,318],[255,340],[240,366],[222,380],[199,374],[200,351],[216,329]],shin:[[204,363],[235,365],[231,381],[219,405],[201,413],[187,407],[190,384]],foot:[[183,396],[213,395],[227,408],[244,421],[237,428],[158,428],[159,417],[176,407]]},
 {h:[341,325],k:[419,331],a:[455,400],thigh:[[321,303],[357,299],[379,315],[400,312],[425,306],[450,315],[461,334],[450,351],[431,363],[410,344],[379,359],[350,358],[334,346]],shin:[[425,330],[452,332],[465,352],[467,373],[480,389],[477,405],[450,419],[434,401],[437,383],[425,371]],foot:[[434,393],[469,392],[483,407],[500,418],[518,436],[507,445],[487,446],[473,439],[402,443],[405,425],[424,414]]},
 {h:[307,330],k:[286,371],a:[316,423],thigh:[[284,311],[309,300],[329,310],[346,332],[330,351],[308,366],[314,379],[301,393],[271,394],[263,379],[263,356],[274,338]],shin:[[268,365],[299,372],[321,390],[332,407],[333,425],[306,440],[283,432],[287,413],[271,399],[263,383]],foot:[[285,416],[317,413],[335,421],[344,436],[366,446],[385,460],[380,469],[345,470],[330,469],[318,470],[251,468],[230,460],[243,445],[267,430]]}
];
function poly(c,a){c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function part(c,im,key,o,h,ang,sx=1,sy=1){c.save();c.translate(h.x,h.y);c.rotate(rad(ang));c.scale(sx,sy);c.translate(-o.x,-o.y);poly(c,typeof key==='string'?P[key]:key);c.clip();c.drawImage(im,0,0);c.restore();}
function joint(c,im,a,source,r){c.save();c.beginPath();c.ellipse(a.x,a.y,r,r*.86,0,0,T);c.clip();c.drawImage(im,source.x-r,source.y-r,r*2,r*2,a.x-r,a.y-r,r*2,r*2);c.restore();}
function pose(name,i,m){
 const t=i/(m.frames-1),ph=i/m.frames*T,si=Math.sin(ph),co=Math.cos(ph);
 const v={lean:.7*si,bob:2*co,shift:0,canopy:1.7*si,armN:3*si,foreN:3*co,armF:3*co,foreF:4*si,reachN:1,reachF:1,brace:0,roll:0,dim:0};
 if(name==='walk'){Object.assign(v,{gait:ph,lean:1.3*si,bob:3*co,canopy:2.4*si,armN:10*si,foreN:6*co,armF:-13*si,foreF:-6*co});}
 else if(name==='turn'){let k=Math.sin(t*Math.PI);Object.assign(v,{lean:8*k*si,bob:17*k,shift:10*si,canopy:-8*k*si,armN:25*k,foreN:-28*k,armF:-19*k,foreF:22*k,brace:.55*k,gait:ph});}
 else if(name==='thrash'){
  if(i<6){let u=ease(i/5);Object.assign(v,{lean:12*u,shift:16*u,bob:17*u,armN:-32*u,foreN:28*u,armF:-48*u,foreF:24*u,canopy:-8*u,brace:.8*u});}
  else if(i<18){
   let j=(i-6)%6,side=i<12?1:-1,k=[1,.85,.48,-.18,-.68,-.82][j],s=[1,.72,.36,.05,0,0][j];
   Object.assign(v,{lean:-13*k*side,shift:-22*k*side,bob:12+8*co,canopy:9*k*side,armN:side===1?21*k-8: -48*k-14,foreN:side===1?-20*k+8:32*k,armF:side===-1?-105*k-8:-10*k,foreF:side===-1?-20*k:20*k,reachN:1+(side===1?.40*s:0),reachF:1+(side===-1?.18*s:0),brace:.8});
  }else{let u=1-ease((i-18)/5);Object.assign(v,{lean:-10*u,bob:21*u,shift:-18*u,canopy:6*u,armN:35*u,foreN:-22*u,armF:-40*u,foreF:16*u,brace:.6*u});}
 }else if(name==='fruit'){
  if(i<6){let u=ease(i/5);Object.assign(v,{lean:8*u,bob:6*u,shift:10*u,canopy:5*u,armN:49*u,foreN:48*u,armF:-14*u,foreF:12*u,brace:.4*u});}
  else if(i<10){let u=(i-6)/3;Object.assign(v,{lean:-13*(1-.7*u),shift:-18*(1-u),bob:8+5*u,canopy:7*(1-u),armN:18-31*u,foreN:4-21*u,reachN:1+.16*(1-u),armF:22*(1-u),foreF:-14*(1-u),brace:.65});}
  else{let u=1-ease((i-10)/3);Object.assign(v,{lean:-4*u,bob:13*u,armN:-13*u,foreN:-17*u,armF:8*u,foreF:-9*u,brace:.4*u});}
 }else if(name==='sap'){
  let k=i<6?ease(i/5):i<11?1-(i-6)/6:1-ease((i-11)/4);
  Object.assign(v,{lean:(i<6?12:-14)*k,shift:(i<6?8:-22)*k,bob:24*k,canopy:(i<6?-8:8)*k,armN:-19*k+2*si,foreN:22*k,armF:22*k,foreF:-18*k,brace:.75*k});
 }else if(name==='spear'){
  let k=i<6?ease(i/5):i<16?1:i<28?1:1-ease((i-28)/11);
  let extension=i<6?0:i<16?ease((i-6)/9):i<28?1:1-ease((i-28)/11);
  Object.assign(v,{lean:10*k-14*extension,shift:16*k-34*extension,bob:25*k-12*extension,canopy:-6*k+8*extension+1.7*si,
   armN:-25*k+32*extension+2.2*si,foreN:70*k-91*extension+2.6*co,reachN:.80+.20*(1-k)+.10*extension,
   armF:12*k+4*si,foreF:-24*k+4*co,brace:.85*k});
 }else if(name==='hurt'){let k=(1-t)*Math.cos(i*1.1);Object.assign(v,{lean:8*k,bob:7*Math.abs(k),shift:6*k,canopy:-12*k,armN:19*k,foreN:-14*k,armF:-17*k,foreF:11*k});}
 else if(name==='stagger'){let k=(1-t)*Math.cos(i*.89);Object.assign(v,{lean:22*k,bob:23*(1-t),shift:21*k,canopy:-17*k,armN:32*k,foreN:-28*k,armF:-31*k,foreF:19*k,brace:.5*(1-t)});}
 else if(['daze','dazed','rise'].includes(name)){let k=name==='daze'?ease(t):name==='rise'?1-ease(t):1;Object.assign(v,{lean:-15*k+3*si*k,bob:47*k+4*co*k,shift:-20*k,canopy:10*k+5*si,armN:-35*k+5*si,foreN:-31*k+4*co,armF:65*k-6*si,foreF:-33*k+4*co,brace:k,dim:.12*k});}
 else if(name==='frozen'){Object.assign(v,{lean:6*ease(t)+.8*si,bob:11*t,canopy:-6*t+2*co,armN:15*t+2*si,foreN:-8*t+2*co,armF:-13*t+2*co,foreF:8*t+2*si,brace:.3*t});}
 else if(name==='burn'){Object.assign(v,{lean:5*si,bob:10+5*co,canopy:7*si,armN:17*si,foreN:-20*co,armF:-20*si,foreF:-18*co,brace:.45});}
 else if(name==='defeat'){let k=ease(t);Object.assign(v,{roll:86*k,lean:10*k,bob:16*k,canopy:-12*k,armN:-85*k,foreN:24*k,armF:-105*k,foreF:-15*k,gait:ph,kick:1-t,brace:.25*k,collapse:k,dim:.38*k});}
 return v;
}
function bounds(cv){const {width:w,height:h}=cv,a=cv.getContext('2d').getImageData(0,0,w,h).data;let l=w,u=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>32){l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x);b=Math.max(b,y);}return [l,u,r+1,b+1];}
function frame(im,name,i,m){
 const [w,h]=m.cell??[W,H],cx=m.centerX??CX,base=m.baseline??BASE;
 const v=pose(name,i,m),raw=createCanvas(850,810),c=raw.getContext('2d'),OX=425,OY=405,ax=276,ay=320,origin=p(ax,ay),root=add(origin,p(v.shift,v.bob)),body=a=>trans(a,origin,root,v.lean);
 c.translate(OX,OY);c.scale(-S,S);c.rotate(rad(v.roll));c.translate(-ax,-ay);
 function leg(l,j){
  const h0=q(l.h),k0=q(l.k),a0=q(l.a),h=body(h0),l1=Math.hypot(k0.x-h0.x,k0.y-h0.y),l2=Math.hypot(a0.x-k0.x,a0.y-k0.y),sign=Math.sign((a0.x-h0.x)*(k0.y-h0.y)-(a0.y-h0.y)*(k0.x-h0.x))||1;
  let a=add(a0,p((j<2?-1:1)*v.brace*22,0)),tilt=0;
  if(v.collapse)a=add(a,p((h0.x-a0.x)*.68*v.collapse,(h0.y-a0.y)*.55*v.collapse));
  if(v.gait!==undefined){let ph=v.gait+(j===0||j===2?0:Math.PI),strength=v.kick??1;a=add(a,p(-Math.sin(ph)*39*strength,-Math.max(0,Math.cos(ph))*39*strength));tilt=-Math.max(0,Math.cos(ph))*14*strength;}
  let dx=a.x-h.x,dy=a.y-h.y,d=Math.min(l1+l2-.5,Math.max(Math.abs(l1-l2)+1,Math.hypot(dx,dy))),theta=Math.atan2(dy,dx);a=p(h.x+d*Math.cos(theta),h.y+d*Math.sin(theta));
  const angle=theta+sign*Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),k=p(h.x+l1*Math.cos(angle),h.y+l1*Math.sin(angle));
  const a1=(angle-Math.atan2(k0.y-h0.y,k0.x-h0.x))*180/Math.PI,a2=(Math.atan2(a.y-k.y,a.x-k.x)-Math.atan2(a0.y-k0.y,a0.x-k0.x))*180/Math.PI;
  joint(c,im,h,h0,18);part(c,im,l.thigh,h0,h,a1);joint(c,im,k,k0,13);part(c,im,l.shin,k0,k,a2);joint(c,im,a,a0,13);part(c,im,l.foot,a0,a,tilt);
 }
 const arms={near:{s:p(222,220),el:p(116,216),hand:p(56,216),tip:p(8,201)},far:{s:p(343,235),el:p(425,187),hand:p(453,111),tip:p(444,52)}};
 function arm(tag){
  const a=arms[tag],n=tag==='near',upper=v.lean+(n?v.armN:v.armF),fore=upper+(n?v.foreN:v.foreF),reach=n?v.reachN:v.reachF,h=body(a.s);
  const elbow=add(h,rot(p((a.el.x-a.s.x)*reach,(a.el.y-a.s.y)*reach),upper));
  const tr=z=>{const d=sub(z,a.el);return add(elbow,rot(p(d.x*reach,d.y*reach),fore));};
  joint(c,im,h,a.s,18);part(c,im,tag+'Upper',a.s,h,upper,reach,reach);joint(c,im,elbow,a.el,13);part(c,im,tag+'Fore',a.el,elbow,fore,reach,reach);return {root:h,hand:tr(a.hand),tip:tr(a.tip)};
 }
 leg(L[1],1);leg(L[0],0);leg(L[2],2);const far=arm('far');
 const crown=p(263,168);part(c,im,'canopy',crown,body(crown),v.lean+v.canopy);
 part(c,im,'trunk',origin,root,v.lean);leg(L[3],3);const near=arm('near');
 const b=bounds(raw),dx=cx-OX,dy=base-b[3],out=createCanvas(w,h),d=out.getContext('2d');d.drawImage(raw,dx,dy);
 if(v.dim){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(34,26,20,'+v.dim+')';d.fillRect(0,0,w,h);d.globalCompositeOperation='source-over';}
 const box=bounds(out);if(box[0]<4||box[1]<4||box[2]>w-4||box[3]>h-4)throw Error(name+' '+i+' edge '+box);
 function point(a){const n=rot(sub(a,origin),v.roll);return [Math.round(cx-S*n.x),Math.round(OY+S*n.y+dy)];}
 return {out,box,near:point(near.hand),far:point(far.hand),tip:point(near.tip),mouth:point(body(p(248,264))),crown:point(body(p(264,20)))};
}
// Workers release the native canvas buffers between sheets.
(async()=>{
 fs.mkdirSync(dest,{recursive:true});const name=process.argv[2];
 if(!name){const {spawnSync}=require('node:child_process');let idleHeight=0;
  for(const k of Object.keys(moves)){const status=spawnSync(process.execPath,[__filename,k],{stdio:'inherit'});if(status.status!==0)throw Error(k+' sheet worker failed');const meta=path.join(dest,'.build-'+k+'.json'),res=JSON.parse(fs.readFileSync(meta));moves[k]=res.move;if(k==='idle')idleHeight=res.height;fs.unlinkSync(meta);}
  fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({creature:'ringo-oni',cell:[W,H],centerX:CX,baseline:BASE,idleHeight,scale:255/(470*S),motionCheck:true,moves},null,2)+'\n');return;
 }
 const m=moves[name];if(!m)throw Error('unknown sheet '+name);
 const src=await loadImage(path.join(D,'ringo-idle.webp')),im=createCanvas(540,470);im.getContext('2d').drawImage(src,0,0,540,470);
 const [w,h]=m.cell??[W,H],sheet=createCanvas(w*6,h*Math.ceil(m.frames/6)),c=sheet.getContext('2d');m.anchors=[];let height=0;
 for(let i=0;i<m.frames;i++){const f=frame(im,name,i,m);if(!i)height=f.box[3]-f.box[1];c.drawImage(f.out,i%6*w,Math.floor(i/6)*h);const {near,far,tip,mouth,crown}=f;m.anchors.push({near,far,tip,mouth,crown});}
 fs.writeFileSync(path.join(dest,m.file),sheet.toBuffer('image/png'));fs.writeFileSync(path.join(dest,'.build-'+name+'.json'),JSON.stringify({move:m,height}));console.log(name,m.frames,height);
})().catch(e=>{console.error(e);process.exitCode=1;});
