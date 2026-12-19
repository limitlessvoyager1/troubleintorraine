// Materialize the exact runtime Dark Reina palette into portable transparent
// sheets and legacy poses. No original atlas is modified. The generated
// geometry is a byte-for-byte copy of the corresponding source manifest.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {DARK_REINA_FORMS,darkReinaImage}=require('../dist/dark-reina.js');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'dark-reina-export');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
const ctx={console,Math,document:{createElement:()=>createCanvas(1,1)}};
const paletteCode=src.slice(src.indexOf('function reinaLegacyPalette('),src.indexOf('async function loadSprite(form,key)'));
vm.runInNewContext(src.split('const $=q=>')[0]+'\nconst REINA_STAGE1_FORMS=["normal","fire","ice","storm","magnetic","earth"];\n'+paletteCode+'\nthis.api={ASSETS,legacySpriteAsset};',ctx);
const {ASSETS,legacySpriteAsset}=ctx.api;
async function decode(src){
 if(src.startsWith('data:'))return loadImage(Buffer.from(src.slice(src.indexOf(',')+1),'base64'));
 const file=path.join(dist,src);
 return loadImage(src.endsWith('.b64')?Buffer.from(fs.readFileSync(file,'utf8').trim(),'base64'):fs.readFileSync(file));
}
async function recolor(src,target,form,key){
 const raw=await decode(src),source=key?legacySpriteAsset(form,key,{},raw).image:raw;
 const dark=darkReinaImage(source,form,createCanvas);
 fs.writeFileSync(target,dark.toBuffer('image/png'));
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const summary={forms:{},legacy:{}};
 for(const form of DARK_REINA_FORMS){
  const base='assets/reina/'+form+'/',m=JSON.parse(fs.readFileSync(path.join(dist,base,'manifest.json'),'utf8')),target=path.join(out,form);fs.mkdirSync(target,{recursive:true});
  const files=new Set();
  for(const d of [...Object.values(m.moves),...Object.values(m.projectiles||{})]){
   for(const file of [d.file,d.fx,d.worldFx?.file,...(d.fxPages||[]).map(p=>p.file)])if(file)files.add(file);
  }
  for(const file of files){await recolor(base+file,path.join(target,file),form);}
  fs.writeFileSync(path.join(target,'manifest.json'),JSON.stringify({...m,creature:'dark-reina-'+form},null,2)+'\n');
  summary.forms[form]={moves:Object.keys(m.moves).length,drawings:Object.values(m.moves).reduce((a,d)=>a+d.frames,0),projectiles:Object.keys(m.projectiles||{}).length,sheets:files.size};
  console.log(form,'exported',JSON.stringify(summary.forms[form]));
 }
 if(!process.argv.includes('--sheets-only'))for(const form of DARK_REINA_FORMS.slice(0,6)){
  const target=path.join(out,'legacy',form);fs.mkdirSync(target,{recursive:true});
  const poses={},defs=ASSETS[form],sources=new Map();
  for(const [key,d] of Object.entries(defs)){
   if(d.alias){poses[key]={alias:d.alias};continue;}
   if(!d.src)continue;
   // The source correction distinguishes effects from body art, so only
   // deduplicate when both source AND correction class are identical.
   const type=/fx|effect|bolt|wave|projectile|aura|trail|beam|spark/i.test(key)?'effect':'body',sig=d.src+'|'+type;
   let file=sources.get(sig);
   if(!file){file=key+'.png';await recolor(d.src,path.join(target,file),form,key);sources.set(sig,file);}
   const {src,...registration}=d;poses[key]={...registration,file};
  }
  fs.writeFileSync(path.join(target,'manifest.json'),JSON.stringify({creature:'dark-reina-'+form,poses},null,2)+'\n');
  summary.legacy[form]={poses:Object.keys(poses).length,uniqueImages:sources.size};
  console.log(form,'legacy',JSON.stringify(summary.legacy[form]));
 }
 fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify(summary,null,2)+'\n');console.log('Complete',out);
})().catch(e=>{console.error(e);process.exitCode=1;});
