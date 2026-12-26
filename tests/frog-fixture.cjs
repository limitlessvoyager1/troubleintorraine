const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),context={Math:Object.create(Math)};
const script=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(dist,m[1]),'utf8')).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0];
vm.runInNewContext(script.split("const $=q=>")[0]+'\nthis.api={Glade,ruinsWorld,marshPlayerRules,healReina,poisonReina,applyReinaStatus,tickReinaStatus,REINA_STATUS};',context);
module.exports={...context.api,arena(form='normal'){
 const g=new context.api.Glade({start:'marsh',marshArea:7,gem:form,gemTime:'unlimited',ai:'live'});
 const r=g.ruins,b=r.frog;return {g,r,b,p:g.p,e:b.e};
}};
