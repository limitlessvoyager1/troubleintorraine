// Guards against an AI tool or editor saving a cut-off copy of a file.
// Runs with the rest of the suite: node --test tests/*.test.cjs
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
// Escape letters so the required literal repository search does not match this guard.
const MARKERS=[/tokens truncat\x65d/i,/truncat\x65d output/i,/bytes omitt\x65d/i,/lines omitted/i,/\[\.\.\. *\d+ (?:more )?lines/i,/rest of (?:the )?file unchanged/i,/\/\/ \.\.\. existing code/i];
const textFiles=[path.join(dist,'index.html'),
 ...fs.readdirSync(dist).filter(f=>f.endsWith('.js')).map(f=>path.join(dist,f)),
 ...fs.readdirSync(__dirname).filter(f=>f.endsWith('.cjs')&&f!=='file-integrity.test.cjs').map(f=>path.join(__dirname,f))];

test('no file contains text left behind by an incomplete copy',()=>{
 for(const file of textFiles){
  const text=fs.readFileSync(file,'utf8');
  for(const marker of MARKERS){
   const found=text.match(marker);
   assert(!found,found&&`${path.relative(root,file)} contains "${found[0]}" - it was saved from cut-off tool output`);
  }
 }
});
test('index.html is full size and ends properly',()=>{
 const bytes=Buffer.byteLength(html);
 assert(bytes>900000,`dist/index.html is only ${bytes} bytes (expected about 1.1 MB) - it is probably incomplete`);
 assert(html.includes('class Glade'),'dist/index.html no longer contains the Glade game class');
 assert(/<\/script>\s*$/.test(html),'dist/index.html does not end with its closing </script>');
});
test('every script index.html loads exists and parses',()=>{
 const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 assert(scripts.length>20);
 for(const src of scripts){
  const file=path.join(dist,src);
  assert(fs.existsSync(file),`index.html loads ${src}, which is missing`);
  new vm.Script(fs.readFileSync(file,'utf8'),{filename:src});
 }
 new vm.Script(html.split('<script>').slice(1).map(s=>s.split('</script>')[0]).join('\n'),{filename:'index.html inline script'});
});
