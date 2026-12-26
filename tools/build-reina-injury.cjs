// Regenerate only the injury loops. Run with node and @napi-rs/canvas.
// Source landmarks use the approved 448px cells. Torso, two legs, boots and
// weapon arm have separate pivots. Stance distance drives the runtime stride.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist/assets/reina');
const rig={
 // skirt edge, rear and front leg [hip, knee, ankle], sword-side shoulder
 normal:{edge:[170,327,191,330,209,334,211,342,228,347,252,338],legs:[[199,332,196,357,178,414],[233,338,244,359,241,414]],arm:[218,271]},
 storm:{edge:[156,357,177,348,199,338,204,320,215,360,231,333,271,348],legs:[[196,337,202,358,172,414],[233,336,246,357,247,414]],arm:[211,272]},
 magnetic:{edge:[155,357,178,349,200,334,205,318,222,357,232,337,266,351],legs:[[196,337,198,357,172,413],[233,335,248,358,246,413]],arm:[209,271]},
 earth:{edge:[179,354,207,343,214,327,229,348,242,336,260,341],legs:[[213,341,222,370,199,412],[240,335,251,364,248,412]],arm:[219,280]},
 fire:{edge:[169,347,187,332,202,332,218,345,234,333,259,340],legs:[[199,334,196,358,175,414],[232,336,246,358,246,414]],arm:[217,271]},
 ice:{edge:[164,348,188,331,203,333,223,352,235,339,257,341],legs:[[199,334,194,357,168,413],[232,337,246,358,246,413]],arm:[215,271]}
};
function poly(c,points){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();
}
function clip(c,source,points){
 c.save();poly(c,points);c.clip();c.drawImage(source,0,0);c.restore();
}
function pivot(c,x,y,angle){c.translate(x,y);c.rotate(angle);c.translate(-x,-y);}
function part(src,points){
 const cell=createCanvas(448,448);clip(cell.getContext('2d'),src,points);return cell;
}
function plate(c,p,fill,border='#372d24',width=1){
 poly(c,p);c.fillStyle=fill;c.fill();c.strokeStyle=border;c.lineWidth=width;c.stroke();
}
// Foreshortened left bracer with a launcher rail and four curled fingers.
function clutch(c,x,y,angle,rock){
 c.save();c.translate(x,y);c.rotate(angle);c.lineJoin='round';
 const outline=rock?'#35281f':'#192539';
 const grad=c.createLinearGradient(0,-9,0,9);
 [rock?'#e4cf9e':'#a1d8ee',rock?'#887052':'#405870',rock?'#443626':'#19243a'].forEach((v,i)=>grad.addColorStop(i/2,v));
 plate(c,[4,-6,27,-8,33,-3,31,6,9,8,4,4],grad,outline);
 for(const k of [8,22])plate(c,[k,-8,k+4,-8,k+6,7,k+1,8],grad,outline);
 plate(c,[8,-3,31,-5,29,-1,8,1],rock?'#988342':'#728ba6',outline);
 plate(c,[9,-4,19,-5,15,-2,8,-1],rock?'#b8cd5b':'#7ae8ff',outline,.6);
 const skin=rock?'#ad9068':'#e5b194',line=rock?'#57402e':'#924e40';
 plate(c,[6,-5,8,4,0,7,-8,4,-11,-3,-5,-5,-10,-10,-6,-10,1,-7],skin,line);
 for(let j=0;j<4;j++){
  const x=-12+Math.abs(1-j)*1.5,y=-5+j*2.9;
  plate(c,[x,y,x+2,y-1.3,-1,y+1,1,y+3,x+2,y+1.9],skin,line,.65);
 }
 c.restore();
}
function layers(src,r,form){
 const earth=form==='earth';
 const [sx,sy]=r.arm;
 const cut=earth?[0,271,211,274,223,281,205,305,195,323,199,339,185,366,167,427,0,430]:
 [0,261,sx-14,sy-8,sx+3,sy+4,sx-11,sy+18,178,316,168,340,136,409,0,410];
 const hem=[];
 for(let i=r.edge.length-2;i>=0;i-=2)hem.push(r.edge[i],r.edge[i+1]);
 const top=part(src,[0,0,448,0,448,288,...hem,160,319,0,330]);
 const t=top.getContext('2d');
 t.save();t.globalCompositeOperation='destination-out';
 poly(t,earth?[0,269,204,275,216,283,200,306,192,322,187,346,0,346]:
 [0,263,sx-22,sy-6,sx-8,sy+8,sx-13,sy+15,179,313,172,339,153,392,0,410]);t.fill();
 if(earth){poly(t,[249,296,257,291,310,302,300,334,254,333,242,313]);t.fill();}
 t.restore();
 if(earth){
  plate(t,[246,292,256,298,255,310,247,313,241,302],'#756649');
  clutch(t,223,309,-.16,true);
 }
 const arm=part(src,cut);
 // The hem behind the blade is a different layer.
 if(!earth){
  const ac=arm.getContext('2d');ac.save();ac.globalCompositeOperation='destination-out';
  poly(ac,[174,336,190,336,190,423,129,423,142,382]);ac.fill();ac.restore();
 }
 const legs=r.legs.map(([hx,hy,kx,ky,ax,ay],j)=>{
  const width=earth?12:9;
  const thigh=part(src,[hx-11,hy-6,hx+11,hy-6,kx+10,ky+3,kx+6,ky+9,kx-7,ky+9,kx-9,ky]);
  const shin=part(src,[kx-width,ky-5,kx+width,ky-6,kx+width,ky+7,ax+width+1,ay-18,ax+8,ay+5,ax-9,ay+5,ax-width-1,ay-18,kx-width,ky+6]);
  const foot=part(src,[ax-11,ay-6,ax+10,ay-6,ax+30,433,ax-14,433]);
  return {thigh,shin,foot};
 });
 return {top,arm,legs};
}
function segment(c,img,x,y,X,Y,u,v,U,V){
 const a=Math.atan2(Y-y,X-x);
 c.save();c.translate(u,v);c.rotate(Math.atan2(V-v,U-u));c.scale(Math.hypot(U-u,V-v)/Math.hypot(X-x,Y-y),1);
 c.rotate(-a);c.translate(-x,-y);c.drawImage(img,0,0);c.restore();
}
function drawLand(c,r,parts,i,walking,form,pose=null){
 const angle=i*Math.PI/6,breath=Math.sin(angle-.4)+.25*Math.sin(angle*2+.6);
 const dx=pose?.x??(walking?1.5*Math.sin(angle):1.4*breath),dy=pose?.y??(walking?2.6*Math.cos(2*angle)+1.3*Math.sin(angle):2.6*breath);
 const lean=pose?.lean??(walking?.04+.042*Math.cos(angle-.2):-.06+.092*breath);
 const cx=form==='earth'?227:218,cy=327;
 // Back of the overskirt behind the passing leg.
 const lining={magnetic:'#412146',ice:'#8296be',storm:'#334947',fire:'#572d23',earth:'#524335',normal:'#33292b'}[form];
 c.save();c.translate(dx,dy);
 plate(c,[cx-22,322,cx+17,322,cx+21,342,cx+2,345,cx-18,341],lining,lining);
 if(['magnetic','ice','storm'].includes(form)){
  const sway=6*Math.sin(angle-.5);
  const silk=c.createLinearGradient(cx-45,354,cx,366);
  const edge={storm:'#8bb7ae',magnetic:'#be84da',ice:'#c5dafa'}[form];
  silk.addColorStop(0,edge);silk.addColorStop(.32,lining);silk.addColorStop(.58,edge);silk.addColorStop(.8,lining);silk.addColorStop(1,lining);
  c.beginPath();c.moveTo(cx-25,325);
  c.bezierCurveTo(cx-39,337,cx-46+sway,350,cx-56+sway,379);
  c.quadraticCurveTo(cx-46+sway,363,cx-33,360);
  c.quadraticCurveTo(cx-33,373,cx-40+sway,389);
  c.quadraticCurveTo(cx-15+sway,375,cx-8,355);
  c.lineTo(cx-13+sway,382);c.quadraticCurveTo(cx+12,363,cx+16,331);
  c.closePath();c.fillStyle=silk;c.fill();
  c.strokeStyle=lining;c.lineWidth=.8;c.stroke();
 }
 c.restore();
 for(const j of [1,0]){
  const {thigh,shin,foot}=parts.legs[j];
  const [hx,hy,kx,ky,ax,ay]=r.legs[j],t=(i+6*j)%12;
  const swing=Math.max(0,Math.sin((t-6)*Math.PI/6)),lift=walking?swing*(j?17:13):0;
  const x=walking?224+(t<=6?36-t*12:-36*Math.cos((t-6)*Math.PI/6)):ax;
  const y=ay-lift;
  const u=hx+dx-lean*(hy-cy)+(walking?(j?-9:10):0),v=hy+dy+lean*(hx-cx)-(walking?5:0);
  // Knee stays on the forward side of the hip-ankle line through toe-off.
  const kneeX=walking?u+(x-u)*.39+6+lift*.78:kx+dx*1.3+dy*.55+(pose?pose.knee*(j?1:-1):0);
  const kneeY=walking?v+(y-v)*.4-lift*.29:ky+dy*.62;
  c.save();
  if(j)c.filter='brightness(83%)';
  segment(c,shin,kx,ky,ax,ay,kneeX,kneeY,x,y);
  segment(c,thigh,hx,hy,kx,ky,u,v,kneeX,kneeY);
  c.translate(x,y);c.rotate(walking?swing*.32*Math.cos((t-6)*Math.PI/6):0);
  c.drawImage(foot,-ax,-ay);
  c.restore();
 }
 c.save();c.translate(dx,dy);pivot(c,cx,cy,lean);
 if(pose){
  // Overlap the neck at the collar so the head can recoil independently.
  const neck=form==='earth'?272:262;
  c.drawImage(parts.top,0,neck-3,448,451-neck,0,neck-3,448,451-neck);
  c.save();pivot(c,cx,neck,pose.nod);
  c.drawImage(parts.top,0,0,448,neck,0,0,448,neck);
  c.restore();
 }else c.drawImage(parts.top,0,0);
 // Keep the armored blade tip clear of the ground at full backswing.
 const swing=pose?.arm??(walking?.12*Math.cos(angle+.2)-.09:-.065*breath);
 pivot(c,...r.arm,form==='earth'?Math.max(-.09,swing):swing);
 c.drawImage(parts.arm,0,0);c.restore();
}
function sheet(draw){
 const out=createCanvas(2688,896),c=out.getContext('2d');
 for(let i=0;i<12;i++){
  c.save();c.translate(i%6*448,Math.floor(i/6)*448);c.beginPath();c.rect(0,0,448,448);c.clip();draw(c,i);c.restore();
 }
 return out.toBuffer('image/png');
}
async function buildLand(form,r){
 const dir=path.join(root,form),mf=path.join(dir,'manifest.json'),m=JSON.parse(fs.readFileSync(mf));
 const earth=form==='earth',src=await loadImage(path.join(dir,earth?'stagger.png':'hurt-torso.png'));
 const base=createCanvas(448,448);
 base.getContext('2d').drawImage(src,earth?-448:-896,0);
 const parts=layers(base,r,form);
 for(const moving of [false,true]){
  const name=moving?'injured-walk':'injured-idle',file=name+'.png';
  fs.writeFileSync(path.join(dir,file),sheet((c,i)=>drawLand(c,r,parts,i,moving,form)));
  m.moves[name]={file,frames:12,cols:6,loop:true,motionCheck:true,...(moving?{ankleSpan:72}:{ticks:5})};
 }
 fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
}
// Water suit. Keep the head, the right sword hand and the hip equipment
// from the original loops. Redraw the left arm inside the pressure film.
async function buildWater(){
 const dir=path.join(root,'underwater');
 const m={creature:'reina-water-injury',cell:[448,448],centerX:224,centerY:224,pivot:'center',grounded:false,idleHeight:216,moves:{}};
 for(const name of ['idle','ready']){
  const drawn=name==='ready',key='injured-'+(drawn?'ready':'tread');
  const im=await loadImage(path.join(dir,name+'.png'));
  const file=key+'.png';
  const bytes=sheet((c,i)=>{
   const a=i*Math.PI/6,b=Math.sin(a),h=Math.cos(a);
   const base=createCanvas(448,448),q=base.getContext('2d');
   q.drawImage(im,-i%6*448,-Math.floor(i/6)*448);
   q.save();q.globalCompositeOperation='destination-out';
   if(drawn){
    poly(q,[248,187,263,172,365,162,365,239,284,234,263,232,247,224]);q.fill();
   }else{
    poly(q,[250,219,260,213,315,245,315,280,250,277]);q.fill();
   }
   q.restore();
   const shift=drawn?2*b:2-1.5*h;
   pivot(c,225,226,.17+.04*b);
   c.drawImage(base,0,0);
   const x=drawn?233:227+shift,y=drawn?216+shift:207+shift;
   c.save();c.translate(x,y);
   const skin=c.createLinearGradient(12,0,26,0);skin.addColorStop(0,'#684948');skin.addColorStop(1,'#dbac9d');
   c.lineCap='round';c.beginPath();c.moveTo(14,-13);c.quadraticCurveTo(19,-6,22,-1);
   c.strokeStyle=skin;c.lineWidth=8;c.stroke();
   c.scale(.89,.9);
   clutch(c,-2,1,-.14+.07*h,false);
   c.restore();
  });
  fs.writeFileSync(path.join(dir,file),bytes);
  m.moves[key]={file,frames:12,cols:6,loop:true,frameTicks:8,swordState:drawn?'drawn':'sheathed',motionCheck:true};
 }
 fs.writeFileSync(path.join(dir,'injury.json'),JSON.stringify(m,null,2)+'\n');
}
module.exports={drawLand,rig,layers,segment,plate,pivot,sheet};
if(require.main===module)(async()=>{
 for(const [form,r] of Object.entries(rig))await buildLand(form,r);
 await buildWater();
})().catch(err=>{console.error(err);process.exitCode=1;});
