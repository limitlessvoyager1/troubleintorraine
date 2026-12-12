(function(root){
 'use strict';
 // Sunny Glade's approved elemental gameplay reviews are the visual baseline.
 // Render a back pass, a sprite-space pass, then a front pass so the effects
 // wrap around Reina and remain registered to her sprite at any camera offset.
 const TAU=Math.PI*2;
 const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
 const fade=t=>Math.sin(Math.PI*clamp(t));
 const wave=(a,b)=>Math.sin(a)*.67+Math.sin(b)*.33;
 const blend=(a,b,t)=>a+(b-a)*t;
 const positive=t=>t-Math.floor(t);
 const colors={
  fire:['#ac2a0f','#f2641d','#ffa13f','#fff2ba'],
  infernal:['#2852e3','#66b0ff','#aceaff','#f5ffff'],
  ice:['#6fb9d8','#9bdbef','#cfeef8','#f4ffff'],
  storm:['#1b886b','#52c38e','#b9efb2','#f8ffdb'],
  magnetic:['#6840a4','#ac65e6','#d6a5ff','#f4d8ff'],
  earth:['#554332','#9b794e','#d1b384','#f4e3b2'],
 };
 function curve(c,points){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
   const a=points[i],b=points[i+1];
   c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);
  }
  c.lineTo(...points.at(-1));
 }
 function thread(c,points,start,end,broad,core,width){
  const grad=c.createLinearGradient(...start,...end);
  grad.addColorStop(0,broad+'00');grad.addColorStop(.24,broad+'38');
  grad.addColorStop(.56,broad+'ab');grad.addColorStop(.82,broad+'33');grad.addColorStop(1,broad+'00');
  c.lineCap='round';c.lineJoin='round';
  curve(c,points);c.strokeStyle=grad;c.lineWidth=width;c.stroke();
  const rim=c.createLinearGradient(...start,...end);
  rim.addColorStop(0,core+'00');rim.addColorStop(.3,core+'58');
  rim.addColorStop(.64,core+'c8');rim.addColorStop(1,core+'00');
  c.strokeStyle=rim;c.lineWidth=Math.max(.65,width*.26);c.stroke();
 }
 function mist(c,x,y,rx,ry,color,opacity,angle=0){
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
  const g=c.createRadialGradient(-.12,-.14,0,0,0,1);
  g.addColorStop(0,color+'c4');g.addColorStop(.35,color+'83');
  g.addColorStop(.68,color+'2f');g.addColorStop(1,color+'00');
  c.globalAlpha*=opacity;
  c.fillStyle=g;c.fillRect(-1,-1,2,2);
  c.restore();
 }
 const fireFields=new WeakMap();
 const FIRE_SAMPLE=2;
 function fireCanvas(width,height){
  if(typeof root.OffscreenCanvas==='function')return new root.OffscreenCanvas(width,height);
  const canvas=root.document?.createElement('canvas');
  if(!canvas)return null;
  canvas.width=width;canvas.height=height;return canvas;
 }
 function fireField(pose){
  const {key,mirror,tilt,wheel}=pose;
  const {image,px,py,scale}=key;
  let poses=fireFields.get(image);
  if(!poses)fireFields.set(image,poses=new Map());
  const cacheKey=[px,py,scale,mirror,tilt,wheel].join('/');
  if(poses.has(cacheKey))return poses.get(cacheKey);
  const cos=Math.cos(tilt),sin=Math.sin(tilt),flip=mirror?-1:1;
  const corners=[[0,0],[image.width,0],[0,image.height],[image.width,image.height]].map(([sx,sy])=>{
   const dx=(sx-px)*scale*flip,dy=(sy-py)*scale;
   return [dx*cos-dy*sin,dx*sin+dy*cos];
  });
  const ox=Math.floor(Math.min(...corners.map(p=>p[0])))-24;
  const oy=Math.floor(Math.min(...corners.map(p=>p[1])))- (wheel?63:48);
  const w=Math.ceil((Math.max(...corners.map(p=>p[0]))-ox+24)/FIRE_SAMPLE);
  const h=Math.ceil((Math.max(...corners.map(p=>p[1]))-oy+9)/FIRE_SAMPLE);
  const canvas=fireCanvas(w,h);
  if(!canvas)return null;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.save();c.scale(1/FIRE_SAMPLE,1/FIRE_SAMPLE);c.translate(-ox,-oy);c.rotate(tilt);c.scale(flip,1);
  c.drawImage(image,-px*scale,-py*scale,image.width*scale,image.height*scale);c.restore();
  const pixels=c.getImageData(0,0,w,h),a=pixels.data;
  const d=new Float32Array(w*h),edges=[];
  for(let i=0;i<d.length;i++)d[i]=a[i*4+3]>138?0:1e4;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;if(!d[i])continue;
   d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.414,d[i-w+1]+1.414);
  }
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){
   const i=y*w+x;if(!d[i])continue;
   d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w-1]+1.414,d[i+w+1]+1.414);
  }
  const edge=new Float32Array(d.length),lift=new Float32Array(d.length);
  const lifts=wheel?[2,5,8,13,19,25,29]:[2,4,7,11,16,22];
  const heat=Array.from({length:65},(_,i)=>Math.exp(-i*.16));
  const close=Array.from({length:65},(_,i)=>Math.exp(-i*.28));
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;
   edge[i]=close[Math.min(64,Math.round(d[i]*2))];
   for(const n of lifts){
    if(y+n>=h-1)break;
    const trailing=heat[Math.min(64,Math.round(d[i+n*w]*2))]*(1-n/(wheel?33:25))**1.35;
    if(trailing>lift[i])lift[i]=trailing;
   }
   if(d[i]===0&&x%3===0&&y%2===0&&(d[i-w]||d[i-1]||d[i+1]))edges.push([x,y]);
  }
  const field={canvas,c,pixels,edge,lift,edges,w,h,ox,oy,last:-1};
  poses.set(cacheKey,field);return field;
 }
 const fireNoise=Float32Array.from({length:4096},(_,i)=>positive(Math.sin((i+47)*12.9898)*43758.5453));
 function sampleHeat(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
  const u=a*a*(3-2*a),v=b*b*(3-2*b);
  const left=ix&63,right=(ix+1)&63,row=(iy&63)*64,next=((iy+1)&63)*64;
  const low=blend(fireNoise[row+left],fireNoise[row+right],u);
  const high=blend(fireNoise[next+left],fireNoise[next+right],u);
  return blend(low,high,v);
 }
 function paintHeat(field,frame,blue,sway,wheel){
  if(field.last===frame&&field.blue===blue&&field.sway===sway)return;
  const {pixels,edge,lift,w,h}=field,a=pixels.data,t=frame*.16;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4,e=edge[i],p=lift[i];
   if(e<.016&&p<.023){a[j+3]=0;continue;}
   const billow=sampleHeat(x*.29+t*.009+sway*.023,(y+t)*.112);
   const grain=sampleHeat(x*.61+billow*.65,(y+t*1.44)*.27);
   const flow=.08+billow*1.02+grain*.39;
   const alpha=clamp((e*.64+p*flow*(wheel?1.13:1)-.12)*1.44,0,.98);
   const heat=clamp(e*(.65+grain*.27)+p*Math.max(0,flow-.20)*.90);
   const white=clamp((heat-.54)/.46);
   a[j]=blue?39+125*heat+91*white:136+119*clamp(heat*2.6);
   a[j+1]=blue?95+116*heat+44*white:35+169*heat+51*white;
   a[j+2]=blue?180+75*heat:8+51*heat+157*white;
   a[j+3]=alpha*255;
  }
  field.c.putImageData(pixels,0,0);
  field.last=frame;field.blue=blue;field.sway=sway;
 }
 function spark(c,x,y,dx,dy,color,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);
  c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
 }
 function fire(c,s){
  const {placement,front,frame:f,drift}=s;
  const palette=colors[s.infernal?'infernal':'fire'];
  const field=placement&&fireField(placement);
  if(!field){
   mist(c,s.x,s.y-s.body*.57,38,s.body*.59,palette[1],front?.12:.20);
   return;
  }
  const x=placement.x+field.ox,y=placement.placedY+field.oy;
  if(!front){
   paintHeat(field,f,s.infernal,drift,placement.wheel);
   const rect=[x,y,field.w*FIRE_SAMPLE,field.h*FIRE_SAMPLE];
   c.save();c.globalAlpha*=.6;c.filter='blur(5px)';
   c.drawImage(field.canvas,...rect);c.restore();
   c.drawImage(field.canvas,...rect);
   return;
  }
  if(!field.edges.length)return;
  const sparks=placement.wheel?20:16;
  for(let i=0;i<sparks;i++){
   const life=positive(f*(.006+i%4*.0015)+i*.173);
   const [ex,ey]=field.edges[Math.floor((i+.5)*field.edges.length/sparks)];
   const px=x+ex*FIRE_SAMPLE+Math.sin(life*7+i)*7-drift*life*.66;
   const py=y+ey*FIRE_SAMPLE-life*(14+i%5*7)-1;
   c.save();c.globalAlpha*=fade(life)*(.45+i%4*.14);
   if(i%4===0)mist(c,px,py,4,6,palette[2],.54);
   spark(c,px,py,-drift*.08,2+i%3,palette[3],.84+i%2*.45);
   c.restore();
  }
 }
 function ice(c,s){
  const {x,y,frame:f,front,face,body,drift}=s,palette=colors.ice;
  if(!front)mist(c,x,y-body*.44,49,body*.52,palette[0],.18);
  const count=front?8:11;
  for(let i=0;i<count;i++){
   const seed=i+(front?13:0),t=positive(f*.009+seed*.197),a=seed*2.3999+t*3.1;
   const fromGround=seed%3!==0;
   const px=x+Math.sin(a)*(22+39*t)-drift*(t+.25);
   const py=y-(fromGround?1:body*.37)-(fromGround?20:44)*t+Math.cos(a)*7;
   const alpha=fade(t)*(front?.55:.61);
   mist(c,px,py,21+39*t,7+9*t,front?palette[2]:palette[1],alpha,-face*.11+Math.sin(a)*.14);
   if(seed%2===0)mist(c,px+Math.cos(a)*13,py-6,13+25*t,5+5*t,palette[1],alpha*.54);
  }
  if(front){
   for(let i=0;i<9;i++){
    const t=positive(f*.016+i*.237),a=i*2.39+t*4;
    const px=x+Math.sin(a)*(26+25*t)-drift*t*.6,py=y-7-t*body*.81;
    const alpha=fade(t);
    c.save();c.globalAlpha*=alpha*.63;
    spark(c,px-2,py,px+2-px,0,palette[3],.8);
    spark(c,px,py-2,0,4,palette[2],.8);
    c.restore();
   }
  }
 }
 const stormRandom=seed=>positive(Math.sin(seed*126.81+49.14)*35432.9453);
 const stormColor=(rgb,alpha)=>'rgba('+rgb+','+clamp(alpha)+')';
 function stormStroke(c,points,color,width){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 function electricChannel(x,y,x2,y2,seed,roughness){
  const dx=x2-x,dy=y2-y,length=Math.hypot(dx,dy);
  const nx=-dy/length,ny=dx/length;
  const count=2**Math.ceil(Math.log2(clamp(length/6,6,92)));
  const offsets=new Float32Array(count+1);
  for(let span=count;span>=2;span/=2){
   const strength=roughness*(span/count)**.73;
   for(let k=0;k<count;k+=span){
    const center=k+span/2;
    offsets[center]=(offsets[k]+offsets[k+span])*.5
      +(stormRandom(seed+center*6.85+span*17.11)*2-1)*strength;
   }
  }
  const points=[];
  for(let i=0;i<=count;i++){
   const u=i/count,shift=offsets[i]+Math.sin(u*6.1)*Math.sin(Math.PI*u)*roughness*.55;
   points.push([x+dx*u+nx*shift,y+dy*u+ny*shift]);
  }
  return points;
 }
 function lightningStroke(c,pts,alpha,wide,taper=false){
  const first=pts[0],last=pts.at(-1),inheritedAlpha=c.globalAlpha;
  const tint=(rgb)=> {
   if(!taper||Math.hypot(last[0]-first[0],last[1]-first[1])<1)return stormColor(rgb,alpha);
   const grad=c.createLinearGradient(...first,...last);
   grad.addColorStop(0,stormColor(rgb,alpha));
   grad.addColorStop(.64,stormColor(rgb,alpha*.82));
   grad.addColorStop(1,stormColor(rgb,alpha*.055));
   return grad;
  };
  for(const [s,opacity,rgb] of [[8.7,.064,'255,160,17'],[5.1,.115,'255,178,24'],
    [2.9,.31,'255,204,55'],[1.68,.80,'255,224,108'],[.84,1,'255,251,213']]){
   c.globalAlpha=inheritedAlpha*opacity;
   stormStroke(c,pts,tint(rgb),Math.max(.36,wide*s));
  }
  c.globalAlpha=inheritedAlpha;
 }
 function stormBolt(c,x,y,x2,y2,seed,alpha=1,wide=2.3,branch=true){
  const dx=x2-x,dy=y2-y,dist=Math.hypot(dx,dy);
  if(dist<2)return;
  const nx=-dy/dist,ny=dx/dist,
    rough=Math.min(dist*.29,Math.max(wide*4,dist*.093),72);
  const main=electricChannel(x,y,x2,y2,seed,rough);
  c.save();c.lineJoin='round';c.lineCap='round';
  if(branch&&dist>21){
   const forks=dist>145?7:dist>65?5:3;
   for(let j=0;j<forks;j++){
    const u=.10+j*(.79/forks)+stormRandom(seed+j*9)*.075;
    const point=main[Math.floor((main.length-1)*u)];
    const side=j%2?1:-1;
    const reach=Math.min(166,dist*(.125+.235*stormRandom(seed+j*13+37)))*side;
    const ahead=.055+.22*stormRandom(seed+j*11+73);
    const bx=point[0]+dx*ahead+nx*reach,by=point[1]+dy*ahead+ny*reach;
    const fork=electricChannel(...point,bx,by,seed+41*j+12,Math.min(27,Math.abs(reach)*.35));
    if(dist>150||j%2===0){
     const from=fork[Math.floor(fork.length*.47)];
     const fx=bx-dx*.06+nx*reach*.24,fy=by-dy*.06+ny*reach*.24;
     lightningStroke(c,electricChannel(...from,fx,fy,seed+j*117,Math.min(11,dist*.09)),
       alpha*.62,Math.max(.42,wide*.22),true);
    }
    lightningStroke(c,fork,alpha*(.67+.25*stormRandom(seed+j)),Math.max(.55,wide*(j%3===0?.69:.47)),true);
   }
   if(dist>96){
    const from=main[Math.floor(main.length*.19)],to=main[Math.floor(main.length*.84)];
    const side=stormRandom(seed+9)>.5?-1:1;
    const spur=electricChannel(...from,to[0]+nx*14*side,to[1]+ny*14*side,seed+184,rough*.77);
    lightningStroke(c,spur,alpha*.81,wide*.55,true);
   }
  }
  lightningStroke(c,main,alpha,wide);
  c.restore();
 }
 function ribbon(c,x,y,rx,ry,angle,front,palette,width,drift=0,ripple=0){
  const start=front?0:Math.PI;
  const points=Array.from({length:30},(_,j)=>{
   const t=j/29,a=start+t*Math.PI;
   const sway=wave(a*4+angle,a*2-angle)*ripple;
   return [x+Math.cos(a)*(rx+sway)+Math.sin(a)*drift,
    y+Math.sin(a)*ry+Math.sin(a+angle)*5+Math.cos(a)*drift*.16];
  });
  if(Math.sin(angle)<-.4)points.reverse();
  thread(c,points,points[0],points.at(-1),palette[1],palette[3],width);
 }
 function stormStream(c,samples,front,opacity,electric){
  let run=[];
  const wanted=front?1:-1;
  const draw=()=>{
   if(run.length<4)return;
   const points=run.map(q=>q.point);
   c.save();c.globalAlpha*=opacity;
   thread(c,points,points[0],points.at(-1),'#299a66','#a9ffd0',10.7);
   c.restore();
   if(electric){
    const [phase,seed,strength]=electric;
    const span=Math.max(4,Math.ceil(run.length*.32));
    const start=Math.floor((run.length-span)*phase);
    const from=run[start].point,to=run[start+span-1].point;
    stormBolt(c,...from,...to,seed,strength,.95,true);
   }
  };
  for(const sample of samples){
   if(wanted*sample.depth>=-.095)run.push(sample);
   else if(run.length){draw();run=[];}
  }
  draw();
 }
 function storm(c,s){
  const {x,frame:f,front,face,body,drift,y}=s;
  const t=f/60,palette=colors.storm;
  if(!front)mist(c,x-drift*.27,y-body*.53,54,body*.62,palette[1],.19,-face*.14);
  for(let i=0;i<3;i++){
   const heading=t*(3.15+i*.2)+i*1.7;
   const samples=Array.from({length:40},(_,j)=>{
    const u=j/39,a=heading+u*(3.45-i*.21),depth=Math.cos(a);
    const rx=51+i*4+2.5*Math.sin(a*3);
    return {u,depth,point:[x+Math.sin(a)*rx-drift*.32,y-6-i*5+depth*(7+i*.8)]};
   });
   const pulse=positive(t*(.77+i*.19)+i*.32);
   stormStream(c,samples,front,front?.86:.68,
    [.15+pulse*.72,Math.floor(f/4)+i*41,(front?.84:.68)*(.40+.6*fade(pulse))]);
  }
  for(let i=0;i<5;i++){
   const travel=positive(t*(.48+i*.017)+i*.207),angle=t*1.27+i*1.255,alive=fade(travel);
   const samples=Array.from({length:44},(_,j)=>{
    const u=j/43,lift=clamp(travel+(u-.52)*.38);
    const a=angle+lift*TAU*1.20,depth=Math.cos(a);
    const r=55-lift*10+Math.sin(a*2+i)*4;
    return {u,depth,point:[x+Math.sin(a)*r-drift*(.18+lift*.29),
     y-12-lift*body*1.07+depth*(9+lift*7)]};
   });
   const beat=positive(t*(.83+i*.14)+i*.38);
   stormStream(c,samples,front,alive*(front?.92:.76),
    [.16+.65*beat,Math.floor(f/4)+i*67,(front?.94:.77)*fade(beat)*alive]);
   if(front&&i%2===0){
    const sample=samples[18], [px,py]=sample.point;
    if(sample.depth>0)mist(c,px,py,14,3,palette[2],alive*.25,-.22);
   }
  }
  // The main discharges follow the wind's direction through the upper body
  // while smaller channels travel with the green ribbons.
  for(let i=0;i<2;i++){
   const cycle=t*(2.14+i*.21)+i*.48,phase=positive(cycle),beat=Math.floor(cycle);
   const intensity=fade(clamp(phase/.78))**.81;
   if(front!==(positive((beat+i)/2)===0)||intensity<.13)continue;
   const side=stormRandom(beat*17+i*31)>.5?1:-1;
   const shift=9*Math.sin(t*3+i)-drift*.25;
   const start=[x+side*(18+i*19)+shift,y-body*(.38+i*.36)];
   const end=[x+side*(55+i*7)+shift,y-body*(.79+i*.27)];
   stormBolt(c,...start,...end,beat*37+i*59,intensity*(front?.91:.77),1.22,true);
  }
  if(!s.blade)return;
  const [start,end]=s.blade,[sx,sy]=start,[tx,ty]=end;
  const dx=tx-sx,dy=ty-sy,len=Math.hypot(dx,dy);
  if(len<7)return;
  for(let i=0;i<2;i++){
   const phase=t*1.5+i*.39;
   const samples=Array.from({length:36},(_,j)=>{
    const u=j/35,a=u*TAU*1.65-phase*TAU,depth=Math.cos(a),radius=(4+5*fade(u))*(1-u*.2);
    return {u,depth,point:[sx+u*dx-Math.sin(a)*radius*dy/len,sy+u*dy+Math.sin(a)*radius*dx/len]};
   });
   stormStream(c,samples,front,front?.81:.59,[.16+positive(phase)*.66,Math.floor(f/4)+i*23,.82]);
  }
  if(front)stormBolt(c,...start,...end,Math.floor(f/6)*1.5,.57+fade(positive(f/6))*.3,1.22,true);
 }
 const magneticRandom=seed=>positive(Math.sin(seed*12.982+71.17)*43758.5453);
 const magneticColor=(rgb,alpha)=>'rgba('+rgb+','+clamp(alpha)+')';
 function magneticStroke(c,points,color,width){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 }
 function magneticGlow(c,points,alpha,width){
  magneticStroke(c,points,magneticColor('162,74,255',alpha*.14),width*7);
  magneticStroke(c,points,magneticColor('186,105,255',alpha*.62),width*2.35);
  magneticStroke(c,points,magneticColor('245,215,255',alpha*.95),width);
 }
 function magneticArc(from,to,t,seed,bend,steps=20){
  const dx=to[0]-from[0],dy=to[1]-from[1],distance=Math.hypot(dx,dy)||1;
  const nx=-dy/distance,ny=dx/distance;
  return Array.from({length:steps+1},(_,j)=>{
   const u=j/steps,phase=t*6.1+seed;
   const zig=(magneticRandom(j*8.13+seed*3.21)-.5)*6;
   const side=Math.sin(Math.PI*u)*(bend+Math.sin(phase-u*8)*4+zig);
   return [from[0]+dx*u+nx*side,from[1]+dy*u+ny*side];
  });
 }
 const magneticFields=new WeakMap();
 const MAGNETIC_SAMPLE=1.25,MAGNETIC_REACH=16;
 const MAGNETIC_PAD=Math.ceil(MAGNETIC_REACH*MAGNETIC_SAMPLE)+2;
 function magneticDistances(solid,w,h,inside){
  const distances=Float32Array.from(solid,pixel=>(pixel===1)===inside?4096:0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;
   distances[i]=Math.min(distances[i],distances[i-1]+1,distances[i-w]+1,
    distances[i-w-1]+1.414,distances[i-w+1]+1.414);
  }
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){
   const i=y*w+x;
   distances[i]=Math.min(distances[i],distances[i+1]+1,distances[i+w]+1,
    distances[i+w-1]+1.414,distances[i+w+1]+1.414);
  }
  return distances;
 }
 function magneticField(placement){
  if(!placement)return null;
  const {image,px,py,scale,widthScale=1}=placement.key;
  let fields=magneticFields.get(image);
  if(!fields)magneticFields.set(image,fields=new Map());
  const id=[px,py,scale,widthScale].join('/');
  if(fields.has(id))return fields.get(id);
  const sx=scale*widthScale,sy=scale,r=MAGNETIC_SAMPLE,pad=MAGNETIC_PAD;
  const ox=-px*sx-pad/r,oy=-py*sy-pad/r;
  const w=Math.ceil(image.width*sx*r)+pad*2,h=Math.ceil(image.height*sy*r)+pad*2;
  const back=fireCanvas(w,h),front=fireCanvas(w,h);
  if(!back||!front)return null;
  const bc=back.getContext('2d',{willReadFrequently:true}),fc=front.getContext('2d');
  bc.drawImage(image,pad,pad,image.width*sx*r,image.height*sy*r);
  const pixels=bc.getImageData(0,0,w,h),solid=new Uint8Array(w*h),rows=[],edges=[];
  const span=new Array(h);
  for(let y=1;y<h-1;y++){
   let left=w,right=-1;
   for(let x=1;x<w-1;x++){
    const i=y*w+x;
    if(pixels.data[4*i+3]<120)continue;
    solid[i]=1;left=Math.min(left,x);right=x;
   }
   if(right>=0){
    span[y]={y,left,right};
    rows.push(span[y]);
   }
  }
  for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){
   const i=y*w+x;
   if(solid[i]&&!(solid[i-1]&&solid[i+1]&&solid[i-w]&&solid[i+w]))edges.push([x,y]);
  }
  const field={back,front,bc,fc,paintBack:bc.createImageData(w,h),paintFront:fc.createImageData(w,h),w,h,ox,oy,
   solid,outer:magneticDistances(solid,w,h,false),inner:magneticDistances(solid,w,h,true),rows,span,edges,last:-Infinity};
  fields.set(id,field);
  return field;
 }
 function magneticPulse(field,frame){
  if(field.last===frame)return;
  const {w,h,outer,inner,solid,span,paintBack,paintFront}=field,r=MAGNETIC_SAMPLE;
  const back=paintBack.data,front=paintFront.data;
  const phase=frame/53,beat=.54+.46*Math.sin(Math.PI*positive(phase+.12))**2;
  for(let y=1;y<h-1;y++){
   const scan=.56+.44*Math.sin(y*.19+frame*.158),glow=.62+.38*scan;
   for(let x=1;x<w-1;x++){
    const i=y*w+x,j=i*4;
    if(solid[i]){
     const d=inner[i]/r;
     if(d>8)continue;
     const innerGlow=Math.max(0,1.15-d/5)**2;
     const ripple=Math.max(0,1-Math.abs(d-(2+scan*3))/1.18)*.14;
     front[j]=216+28*innerGlow;front[j+1]=130+82*innerGlow;front[j+2]=255;
     front[j+3]=255*(innerGlow*.39*beat*glow+ripple*beat);
     continue;
    }
    const d=outer[i]/r;
    // Leave room between adjacent limbs while the outer pulse expands.
    const enclosed=span[y]&&x>span[y].left&&x<span[y].right;
    const reach=enclosed?7:MAGNETIC_REACH;
    if(d>reach)continue;
    const spread=positive(phase-y*.0033+x*.0009);
    const crest=enclosed?1.4+4.0*spread:2.8+10.9*spread;
    const ring=Math.max(0,1-Math.abs(d-crest)/1.65)*(1-spread*.86)*.88;
    const rim=Math.max(0,1.26-d/3.35)**2;
    const halo=Math.max(0,1-d/reach)**2*.47*beat;
    back[j]=129+110*rim+61*ring;back[j+1]=51+164*rim+92*ring;back[j+2]=255;
    back[j+3]=255*clamp(rim*.72+.69*ring+halo);
   }
  }
  field.bc.putImageData(paintBack,0,0);field.fc.putImageData(paintFront,0,0);
  field.last=frame;
 }
 function magneticToWorld(placement,x,y){
  const flip=placement.mirror?-1:1,cos=Math.cos(placement.tilt),sin=Math.sin(placement.tilt);
  return [placement.x+x*flip*cos-y*sin,placement.placedY+x*flip*sin+y*cos];
 }
 function magneticContourAnchors(placement,sword){
  const field=magneticField(placement);
  if(!field?.rows.length)return null;
  const {rows,ox,oy}=field,r=MAGNETIC_SAMPLE;
  const cos=Math.cos(placement.tilt),sin=Math.sin(placement.tilt),flip=placement.mirror?-1:1;
  const dx=sword.x-placement.x,dy=sword.y-placement.placedY;
  const direction=((dx*cos+dy*sin)*flip)<0?-1:1;
  const side=direction>0?'right':'left';
  const low=rows[0].y,high=rows.at(-1).y;
  return [.33,.47,.61].map(u=>{
   const target=low+u*(high-low);
   const row=rows.reduce((best,next)=>Math.abs(next.y-target)<Math.abs(best.y-target)?next:best);
   return magneticToWorld(placement,ox+row[side]/r,oy+row.y/r);
  });
 }
 function paintMagneticContour(c,state){
  const {placement,frame,front}=state,field=magneticField(placement);
  if(!field)return false;
  magneticPulse(field,frame);
  const r=MAGNETIC_SAMPLE;
  c.save();
  if(state.breakAge<13)c.globalAlpha*=.25+.75*Math.sin((state.breakAge+1)*1.85)**2;
  c.translate(placement.x,placement.placedY);
  c.rotate(placement.tilt);c.scale(placement.mirror?-1:1,1);
  c.drawImage(front?field.front:field.back,field.ox,field.oy,field.w/r,field.h/r);
  c.restore();
  if(front&&field.edges.length){
   c.save();
   for(let i=0;i<9;i++){
    const wave=positive(frame*.031+i*.273);
    const [ex,ey]=field.edges[Math.floor(positive(i*.618+Math.floor(frame*.36+i)/field.edges.length)*field.edges.length)];
    const [px,py]=magneticToWorld(placement,field.ox+ex/r,field.oy+ey/r);
    const alpha=fade(wave)*.85;
    c.beginPath();c.ellipse(px,py,.55+alpha*.72,.55+alpha*.72,0,0,TAU);
    c.fillStyle=magneticColor('250,219,255',alpha);c.fill();
   }
   c.restore();
  }
  return true;
 }
 function magnetic(c,state){
  if(paintMagneticContour(c,state))return;
  const {x,y,body,face,frame,front,attachment}=state;
  const height=body,scale=height/176,t=frame/60;
  const point=attachment??((dx,dy)=>[x+dx*(face??1),y+dy]);
  const anchors=[
   [-17,.79,-74,-39], [18,.73,69,-47], [-23,.58,-90,5], [23,.54,84,9],
   [-12,.43,-50,29], [15,.36,63,36], [-13,.22,-39,16], [12,.15,43,-21],
   [4,.91,-36,-44], [-3,.62,41,-39]
  ];
  c.save();
  c.lineJoin='round';c.lineCap='round';
  for(const [i,[x,h,dx,dy]] of anchors.entries()){
   if((i%3===1)!==front)continue;
   const phase=t*(1.34+i*.041)+i*.734,flow=phase%1,seed=i*8.62;
   const amp=.78+.30*Math.sin(phase*TAU*.61+seed);
   const start=point(x*scale,-height*h);
   const end=point((x+dx*amp)*scale,-height*h+(dy*amp+Math.sin(t*4.1+seed)*13)*scale);
   const pts=magneticArc(start,end,t,seed,Math.sign(dx)*(9+i%4*3),20);
   const alpha=(front?.72:.75)*(.58+.42*Math.sin(Math.PI*flow)**2);
   const haze=c.createLinearGradient(...start,...end);
   haze.addColorStop(0,magneticColor('170,64,255',alpha*.52));
   haze.addColorStop(.62,magneticColor('156,57,250',alpha*.29));
   haze.addColorStop(1,'#9b45ff00');
   const core=c.createLinearGradient(...start,...end);
   core.addColorStop(0,magneticColor('246,204,255',alpha));
   core.addColorStop(.38,magneticColor('214,143,255',alpha*.96));
   core.addColorStop(.76,magneticColor('180,96,250',alpha*.73));
   core.addColorStop(1,'#bc76ff00');
   magneticStroke(c,pts,haze,7);
   magneticStroke(c,pts,core,i%3===0?1.75:1.35);
   const origin=pts[7+i%3];
   const branchEnd=[origin[0]+dx*.32*(face??1)*scale,origin[1]+(i%2?-18:15)*scale];
   const branch=magneticArc(origin,branchEnd,t,seed+31,-9,9);
   const fade=c.createLinearGradient(...origin,...branchEnd);
   fade.addColorStop(0,magneticColor('217,140,255',alpha*.8));fade.addColorStop(1,'#ca75ff00');
   magneticStroke(c,branch,fade,1.05);
   const spark=pts[Math.floor(flow*20)];
   c.beginPath();c.ellipse(...spark,1.8,1.6,0,0,TAU);
   c.fillStyle=magneticColor('242,200,255',.54*Math.sin(Math.PI*flow));c.fill();
  }
  c.restore();
 }
 function paintMagneticFlux(c,x,y,u,v,frame,intensity=.82){
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
  if(len<2)return;
  const nx=-dy/len,ny=dx/len;
  const palette=['#8755d5','#bc82ed','#edd6ff'];
  c.save();
  c.globalCompositeOperation='screen';c.lineJoin='round';c.lineCap='round';
  for(let strand=0;strand<4;strand++){
   const seeded=Math.floor((frame+strand)/4)*13+strand*87;
   const rough=clamp(len*.065,4,19),width=strand===0?1.12:.59;
   const base=electricChannel(x,y,u,v,seeded,rough*(strand===0?.71:1.04));
   const points=base.map(([px,py],i)=>{
    const t=i/(base.length-1),trail=Math.sin(Math.PI*t)*((strand-1.5)*rough*.88+
     Math.sin(t*7.3-frame*.16+strand*1.72)*rough*.49);
    return [px+nx*trail,py+ny*trail];
   });
   const strength=intensity*(strand===0?.92:.62)*(.73+.27*Math.sin(frame*.49+strand*2.7)**2);
   const tone=c.createLinearGradient(x,y,u,v);
   tone.addColorStop(0,magneticColor('224,178,255',strength));
   tone.addColorStop(.24,magneticColor('179,110,239',strength*.51));
   tone.addColorStop(.67,magneticColor('184,101,239',strength*.58));
   tone.addColorStop(1,magneticColor('239,207,255',strength*.95));
   magneticStroke(c,points,magneticColor('141,69,219',strength*.12),width*10);
   magneticStroke(c,points,magneticColor('164,96,235',strength*.23),width*4.6);
   magneticStroke(c,points,tone,width*1.5);
   const at=positive(strand*.21-frame*.046),head=Math.floor((points.length-1)*at);
   const streak=points.slice(Math.max(0,head-1),Math.min(points.length,head+3));
   if(streak.length>1)magneticStroke(c,streak,magneticColor('250,222,255',strength*.9),width*.9);
  }
  for(const [i,[tx,ty]] of [[x,y],[u,v]].entries()){
   const r=(i?18:13)+Math.sin(frame*.22+i)*2;
   const haze=c.createRadialGradient(tx,ty,1,tx,ty,r);
   haze.addColorStop(0,magneticColor('238,204,255',intensity*.7));
   haze.addColorStop(.23,magneticColor('183,118,245',intensity*.33));
   haze.addColorStop(1,magneticColor('123,60,220',0));
   c.fillStyle=haze;c.fillRect(tx-r,ty-r,r*2,r*2);
   for(let j=0;j<(i?10:6);j++){
    const life=positive(frame*.041+j*.382),angle=j*2.399+frame*.035;
    const px=tx+Math.cos(angle)*life*(12+j*2),py=ty+Math.sin(angle)*life*(9+j*2);
    c.globalAlpha=(1-life)*intensity;
    spark(c,px,py,-Math.cos(angle)*(1+j%4),-Math.sin(angle)*2,palette[j%3],.65);
   }
   c.globalAlpha=1;
  }
  c.restore();
 }
 function paintMagneticSword(c,state,sword){
  const {x,y,body,frame,attachment,hand}=state;
  const {x:sx,y:sy,angle,length}=sword;
  const scale=body/176,t=frame/60;
  const anchors=sword.remote&&hand?[hand,hand,hand]:magneticContourAnchors(state.placement,sword)??[
   attachment(9*scale,-body*.75),attachment(17*scale,-body*.59),hand??attachment(14*scale,-body*.48)];
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const distance=Math.hypot(sx-x,sy-y+body*.62);
  const strength=clamp(1.03-distance*.001,.50,.96);
  c.save();c.lineJoin='round';c.lineCap='round';
  for(const [i,from] of anchors.entries()){
   const point=sword.remote?[-8,2,10][i]:length*[.11,.41,.69][i];
   const to=[sx+ux*point,sy+uy*point];
   const bend=((i-1)*19+6*Math.sin(t*5+i))*scale;
   const pts=magneticArc(from,to,t,3+i*7.7,bend,30);
   const pulse=.79+.21*Math.sin(t*7.1+i*.7)**2;
   magneticGlow(c,pts,strength*pulse*(i===1?1:.86),i===1?1.63:1.16);
   const transit=(t*(1.9+i*.24)+i*.32)%1;
   const idx=Math.floor(transit*30);
   const streak=pts.slice(Math.max(0,idx-3),Math.min(31,idx+2));
   if(streak.length>1)magneticGlow(c,streak,.82,1.45);
   if(i!==1)continue;
   const root=pts[18],branchEnd=[to[0]-uy*11,to[1]+ux*11];
   magneticGlow(c,magneticArc(root,branchEnd,t,19,-12,12),.47,.82);
  }
  c.restore();
 }
 function earth(c,s){
  if(!s.front)return;
  const {x,y,frame:f,body,drift}=s,palette=colors.earth;
  for(let i=0;i<7;i++){
   const t=positive(f*.012+i*.173),a=i*2.39+t*3.1;
   const px=x+Math.cos(a)*(35+t*11)-drift*t*.31,py=y-body*t*.71;
   mist(c,px,py,5+t*4,2+t*2,palette[2],fade(t)*.43);
  }
 }
 const painters={fire,ice,storm,magnetic,earth};
 function paintAura(c,state){
  const paint=painters[state.form];
  if(!paint)return;
  c.save();
  paint(c,state);
  c.restore();
 }
 function paintStormSweep(c,x,y,dir,frame,alpha=1,shape='slash'){
  const cross=shape==='cross';
  const sweeps=cross?[[-1.28,1.0],[.95,-1.15]]:[[-1.28,1.13]];
  for(const [i,[start,end]] of sweeps.entries()){
   const r=cross?64:67,points=Array.from({length:31},(_,j)=>{
    const u=j/30,t=start+(end-start)*u;
    return [x+dir*Math.cos(t)*r,y+Math.sin(t)*r*(i?.62:.87)];
   });
   c.save();c.globalAlpha*=alpha;
   thread(c,points,points[0],points.at(-1),'#299a66','#c6ffce',12);
   c.restore();
   for(let j=0;j<3;j++){
    const at=(frame*2+j*9)%21;
    stormBolt(c,...points[at],...points[at+9],frame*4+i*37+j*15,alpha*.85,1.65,true);
   }
  }
 }
 function paintStormReaction(c,x,y,frame,alpha,wind){
  if(wind){
   for(let i=0;i<3;i++){
    const points=Array.from({length:31},(_,j)=>{
     const u=j/30,a=frame*.24+i*1.92+u*3.7;
     return [x+Math.cos(a)*(45+i*11),y-70-i*34+Math.sin(a)*(14+i*4)+(u-.5)*27];
    });
    c.save();c.globalAlpha*=alpha*.82;
    thread(c,points,points[0],points.at(-1),'#279858','#bbffd0',12);
    c.restore();
   }
  }
  for(let i=0;i<3;i++){
   const shift=Math.sin(frame*.28+i*2.9)*27,side=i%2?-1:1;
   stormBolt(c,x+shift,y-30-i*22,x+side*(42+i*7),y-102-i*24,
    Math.floor(frame/3)*7+i*47,alpha*(i?.70:.95),i?1.32:1.9,true);
  }
 }
 function paintStormSpin(c,x,y,frame,age,alpha=1){
  c.save();c.globalAlpha*=alpha;
  const phase=age*Math.PI/6;
  for(let i=0;i<3;i++){
   const points=Array.from({length:36},(_,j)=>{
    const u=j/35,a=phase+i*.87-u*2.9;
    return [x+Math.cos(a)*(61+i*7),y+Math.sin(a)*(17+i*3)-i*9];
   });
   thread(c,points,points[0],points.at(-1),'#2d9663','#d2ffd2',13);
   if(i!==1)stormBolt(c,...points[9],...points[24],frame*3+i*37,.74,1.35,true);
  }
  c.restore();
 }
 function paintTornado(c,x,y,frame,remaining,height=151){
  const p=colors.storm,wind=frame*.19,alpha=clamp(remaining/8);
  c.save();c.globalAlpha*=alpha;
  mist(c,x,y-7,37,8,'#75c785',.67,.04);
  for(let i=0;i<18;i++){
   const t=i/17,r=7+t*51,sway=Math.sin(3*t+wind*.58)*r*.18;
   const cy=y-5-t*(height-12);
   mist(c,x+sway,cy,r*.87,7+t*9,p[0],.70+t*.13,Math.sin(wind+i)*.04);
   mist(c,x+sway+r*.20,cy,r*.72,6+t*7,p[1],.58+t*.13);
   ribbon(c,x+sway,cy,r,4+t*9,wind+i*.38,i%2===0,p,3+t*5,0,2.4);
  }
  for(let i=0;i<35;i++){
   const seed=i*17.6,life=positive(frame*(.008+i%4*.001)+stormRandom(seed)),angle=frame*(.16+i%3*.015)+seed;
   const radius=18+life*41,px=x+Math.sin(angle)*radius,py=y-life*height*.97+Math.cos(angle)*9;
   const size=(3.1+stormRandom(seed+4)*6.7)*(.65+.35*fade(life));
   c.save();c.translate(px,py);c.rotate(angle*.71);c.globalAlpha*=fade(life)*(.68+.32*Math.cos(angle)**2);
   c.fillStyle=i%3===0?'#c2a16b':i%3===1?'#b4d675':'#746046';
   c.beginPath();c.moveTo(-size,0);c.lineTo(size*.5,-size*.49);c.lineTo(size,size*.19);c.lineTo(0,size*.58);c.closePath();c.fill();
   c.strokeStyle=i%3===1?'#53662d':'#64462f';c.lineWidth=.85;c.stroke();
   c.restore();
  }
  c.restore();
 }
 root.TorraineElementalEffects={paintAura,paintTornado,paintMagneticSword,paintMagneticFlux,paintLightning:stormBolt,paintStormSweep,paintStormReaction,paintStormSpin};
 if(typeof module==='object'&&module.exports)module.exports=root.TorraineElementalEffects;
})(globalThis);
