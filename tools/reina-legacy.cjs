#!/usr/bin/env node
// Inventory loaded legacy fallback keys, including special-case poses and aliases.
const fs=require('fs'),path=require('path'),vm=require('vm'),dist=path.resolve(__dirname,'../dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={};
const src=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src.split("const $=q=>")[0]+'\nthis.assets=ASSETS;',context);
for(const form of ['normal','fire','ice','storm','magnetic','earth']){
 const keys=Object.keys(context.assets[form]).filter(key=>!/^stage(1|23)_/.test(key)).sort();
 console.log('- **'+form+'** ('+keys.length+') '+keys.map(k=>'`'+k+'`').join(', '));
}
