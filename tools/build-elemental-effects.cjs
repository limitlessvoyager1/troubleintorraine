const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const target=path.join(root,'dist','index.html');
const source=fs.readFileSync(path.join(root,'src','elemental-effects.js'),'utf8').trimEnd();
const html=fs.readFileSync(target,'utf8');
const block=/\/\* BEGIN TORRAINE ELEMENTAL EFFECTS \*\/[\s\S]*?\/\* END TORRAINE ELEMENTAL EFFECTS \*\//;
if(!block.test(html))throw Error('Missing elemental effects in the standalone playtest');
const updated=html.replace(block,()=>`/* BEGIN TORRAINE ELEMENTAL EFFECTS */\n${source}\n/* END TORRAINE ELEMENTAL EFFECTS */`);
if(process.argv.includes('--check')){
 if(html!==updated)throw Error('Playtest is using a stale elemental effects build. Run node tools/build-elemental-effects.cjs.');
}else if(html!==updated)fs.writeFileSync(target,updated);
