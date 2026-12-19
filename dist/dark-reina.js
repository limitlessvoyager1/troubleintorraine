/* Dark Reina: a material variant, not a second animation controller.
 * A pixel's alpha and the animation's cell geometry are never changed.
 * This makes future Reina art automatically available to the reflection. */
(function(root){
'use strict';
const FORMS=['normal','fire','ice','storm','magnetic','earth','underwater'];
const COLORS={
 normal:[244,69,155],fire:[255,49,106],ice:[169,111,255],storm:[238,84,236],
 magnetic:[223,74,255],earth:[235,76,113],underwater:[137,125,255]
};
const FORM_NAMES={normal:'Regular · Shadow',fire:'Fire · Black Flame',ice:'Ice · Void Frost',storm:'Storm · Night Tempest',magnetic:'Magnetic · Abyss',earth:'Earth · Obsidian',underwater:'Underwater · Midnight Current'};
const clamp01=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const palettes=new Map();
function darkReinaRGB(r,g,b,form='normal'){
 const accent=COLORS[form]||COLORS.normal,l=.2126*r+.7152*g+.0722*b;
 const sat=(Math.max(r,g,b)-Math.min(r,g,b))/Math.max(1,Math.max(r,g,b));
 const warm=r>g+5&&g>b+3;
 // Keep facial and hand shading legible; convert leather, hair and armour
 // to ink-purple instead of applying a flat magenta overlay to everything.
 const skin=warm?clamp01((l-45)/60)*clamp01((.65-sat)/.28)*clamp01((r-b-10)/28):0;
 const bright=clamp01((l-104)/125),gloss=clamp01((l-164)/91);
 const base=[8+l*.71+gloss*22,5+l*.45+gloss*13,15+l*.68+gloss*8];
 const flesh=[12+l*.93,7+l*.66,13+l*.76];
 const blueHair=b>r*1.3&&b>g*1.13&&l<105;
 const chroma=clamp01((sat-.13)/.52)*clamp01((l-32)/80)*(1-skin*.94)*(blueHair?.34:1);
 const color=accent.map((v,i)=>v*(.22+.7*bright)+gloss*(255-v)*.72+(i===2?6:0));
 return base.map((v,i)=>Math.max(0,Math.min(255,Math.round(mix(mix(v,flesh[i],skin),color[i],chroma)))));
}
function lut(form){
 if(!palettes.has(form)){
  // Six bits per channel. The transform is shared by runtime and exporter.
  const table=new Uint8ClampedArray(64*64*64*3);
  for(let r=0;r<64;r++)for(let g=0;g<64;g++)for(let b=0;b<64;b++){
   const x=((r*64+g)*64+b)*3,v=darkReinaRGB(r*255/63,g*255/63,b*255/63,form);
   table[x]=v[0];table[x+1]=v[1];table[x+2]=v[2];
  }palettes.set(form,table);
 }return palettes.get(form);
}
function darkReinaPixels(data,form){
 const table=lut(form);
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const x=((data[i]>>2)*4096+(data[i+1]>>2)*64+(data[i+2]>>2))*3;
  data[i]=table[x];data[i+1]=table[x+1];data[i+2]=table[x+2];
 }return data;
}
const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const imageCache=new WeakMap(),recentImages=new Map();
let cachedBytes=0;const MAX_BYTES=96*1024*1024;
function darkReinaImage(image,form='normal',makeCanvas=create){
 if(!image)return image;
 let entries=imageCache.get(image);if(!entries){entries=new Map();imageCache.set(image,entries);}
 if(entries.has(form)){
  const hit=entries.get(form);recentImages.delete(hit);recentImages.set(hit,{entries,form,bytes:hit.width*hit.height*4});return hit;
 }
 const out=makeCanvas(image.width,image.height),c=out.getContext('2d',{willReadFrequently:true});
 c.drawImage(image,0,0);const pixels=c.getImageData(0,0,out.width,out.height);
 darkReinaPixels(pixels.data,form);c.putImageData(pixels,0,0);
 const bytes=out.width*out.height*4;entries.set(form,out);recentImages.set(out,{entries,form,bytes});cachedBytes+=bytes;
 while(cachedBytes>MAX_BYTES&&recentImages.size>1){
  const [old,record]=recentImages.entries().next().value;recentImages.delete(old);record.entries.delete(record.form);cachedBytes-=record.bytes;
 }return out;
}
function darkReinaAsset(asset,form,makeCanvas=create){
 if(!asset)return asset;
 const image=darkReinaImage(asset.image,form,makeCanvas);
 return {...asset,image,...(asset.source?{source:darkReinaImage(asset.source,form,makeCanvas)}:{}),
  ...(asset.effectSource?{effectSource:darkReinaImage(asset.effectSource,form,makeCanvas)}:{})};
}
// Render the complete hero with her actual controller and every procedural
// body effect, then remap only that isolated transparent actor layer. Never
// tint the stage, ordinary Reina, enemies or HUD. Shared layer is reused.
let actorLayer;
function paintDarkReinaActor(c,g,offset,paintOriginal,makeCanvas=create){
 const w=1120,h=630,form=g.p.transform?.form||g.currentGem();
 if(!actorLayer)actorLayer=makeCanvas(w,h);
 const a=actorLayer.getContext('2d',{willReadFrequently:true});
 a.save();a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,w,h);
 try{paintOriginal(a,g,offset);}finally{a.restore();}
 const pixels=a.getImageData(0,0,w,h);darkReinaPixels(pixels.data,form);a.putImageData(pixels,0,0);
 c.drawImage(actorLayer,0,0);
}
// Every registered legacy key is included, even when it is a single drawing
// or has an alias; no brittle allow-list of moves.
function darkReinaLegacyGroups(assets,form){
 const groups=new Map();
 for(const [key,d] of Object.entries(assets[form]||{})){
  if(!d||(!d.src&&!d.alias))continue;
  const match=/^(.+?)(\d+)$/.exec(key),group=match?match[1]:key;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push({key,n:match?Number(match[2]):-1});
 }
 return [...groups].map(([name,values])=>({id:'legacy:'+name,name,kind:'legacy',keys:values.sort((a,b)=>a.n-b.n).map(v=>v.key),frames:values.length}));
}
function darkReinaCatalog(assets,manifests){
 return Object.fromEntries(FORMS.map(form=>{
  const m=manifests[form];
  const sheets=Object.entries(m.moves).map(([name,d])=>({id:'sheet:'+name,name,kind:'sheet',frames:d.frames,def:d}));
  const projectiles=Object.entries(m.projectiles||{}).map(([name,d])=>({id:'projectile:'+name,name,kind:'projectile',frames:d.frames,def:d}));
  return [form,[...sheets,...projectiles,...darkReinaLegacyGroups(assets,form)]];
 }));
}
const api={DARK_REINA_FORMS:FORMS,DARK_REINA_COLORS:COLORS,DARK_REINA_FORM_NAMES:FORM_NAMES,darkReinaRGB,darkReinaPixels,darkReinaImage,darkReinaAsset,paintDarkReinaActor,darkReinaLegacyGroups,darkReinaCatalog};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(typeof globalThis!=='undefined'?globalThis:this);
