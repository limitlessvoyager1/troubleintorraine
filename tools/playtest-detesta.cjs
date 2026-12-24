// node tools/playtest-detesta.cjs [seed count] [normal|ice|both]
// Use the actual checkpoint, normal gem expiry and live combat. Only player
// inputs are scripted. The simulation clock includes hit stops and slow motion.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');
const source=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)]
 .map(m=>read(m[1])).join('\n')+'\n'+html.split('<script>')[1].split('</script>')[0].split('const $=q=>')[0];
const rng=Object.create(Math);
const {Glade,DETESTA,spiderPaired,W}=vm.compileFunction(
 source+'\nreturn {Glade,DETESTA,spiderPaired,W};',['Math'])(rng);

function pilot(g){
 const r=g.ruins,d=r.detesta,p=g.p,e=d.e,f=g.frame,t=d.age,s=d.state,form=g.currentGem(),ice=form==='ice',floor=Math.abs(p.y-p.floorY)<1&&!p.vy;
 const mob=r.mineEnemies.filter(v=>v!==e&&v.hp>0&&!v.hatch).sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0];
 const target=mob?mob:e,dx=target.x-p.x,dir=Math.sign(dx),dist=Math.abs(dx),near=target===e?DETESTA.body+7:138;
 const pad=g.input;pad.guard=false;pad.run=false;pad.x=0;pad.y=0;
 if(!e.hp||d.paired||p.down>f||!p.hp)return;
 if(d.wrapped||p.mineWeb||spiderPaired(g)){g.actionInput('attack',f%2===0);return;}
 const press=cmd=>g.command(cmd);
 const walk=(x,run=false)=>{pad.x=x;pad.run=run};
 if(s==='execution'){
  const best=d.gaps.map(([l,r])=>W+(l+r)/2).sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0];
  if(Math.abs(best-p.x)>8)walk(Math.sign(best-p.x),Math.abs(best-p.x)>50);
  if(ice&&t===60)g.actionInput('unique',true);
  return;
 }
 // Return to the left-hand stone station to re-equip Ice after expiry.
 if(g.options.gem==="ice"&&!ice&&!d.envenomed&&floor&&!p.move&&e.hp>300&&["stalk","open","approach","climb","cling","ceiling","corner"].includes(s)){
  if(p.x<W+175){pad.y=r.up?0:-1;return;}
  walk(-1,true);return;
 }
 if(d.snares.length&&ice&&f%48===0)g.actionInput('unique',true);
 if(d.trap&&ice&&d.trap.stage==='ascend'&&d.trap.age===36)g.actionInput('unique',true);
 if(d.trap?.hidden&&!mob)return;
 const sc=r.mineEnemies.find(a=>a.hollow&&a.hp>0);
 if(sc&&d.absent){
  const h=sc.hollow,left=h.until-f;
  if(h.phase==='tail-warn'&&left<=26||h.phase==='warning'&&left<=28||h.phase==='counter'){
   if(!p.move&&floor&&left<=11)press('dodge');
   return;
  }
  if(mob===sc&&['travel','dig','warning'].includes(h.phase))return;
 }
 if(target!==e){
  if(p.face!==dir&&!p.move){walk(dir);return;}
  if(dist>134){
   if(!p.move&&dist>218&&!mob.hollow)press('shot');
   else if(!p.move)walk(dir,true);
  }else if(!p.move||p.move.comboIndex===0&&!p.move.queuedTaps)press('attack');
  return;
 }
 if(s==='pincers'){
  if(p.face!==dir&&t<12){walk(dir);return;}
  pad.guard=[18,34,50,66].some(n=>t>=n-1&&t<n);
  return;
 }
 if(s==='bite'||s==='grab'||s==='acid'||s==='slash'||s==='web'||d.ball){
  const dodgeAt={bite:13,grab:17,acid:14,slash:37,web:19}[s]??0;
  if(t>=dodgeAt&&floor&&!p.move)press('dodge');
  return;
 }
 if(p.face!==dir&&floor&&!p.move){walk(dir);return;}
 if(d.attached||s==='approach'||s==='drop'){
  if(!p.move&&floor)press('shot');return;
 }
 if(!floor||p.leap)return;
 if(dist>near){
  if(!p.move)walk(dir,dist>near+80);
  return;
 }
 const safe=s==='open'?DETESTA[d.recovery.id].opening-t+30:s==='flail'?90-t+30:s==='stalk'?d.nextDecision-f:100;
 const link=p.move?.id==='combo'&&!p.move.queuedTaps&&p.move.def.length-(f-p.move.start)<5;
 if((!p.move&&safe>=(ice?19:16))||(link&&safe>=(ice?28:24)))press('attack');
}

function trial(gem,seed){
 let value=seed;
 rng.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
 const g=new Glade({start:'mines',minesArea:5,gem,gemTime:'standard',ai:'live'});
 const d=g.ruins.detesta;
 let last=-1,previous='',waves=0,phaseTwo=null;
 while(g.visualFrame<14400&&g.p.hp>0&&d.e.hp>0&&g.ruins.detesta===d){
  if(g.frame!==last)pilot(g);
  last=g.frame;
  g.advance();
  if(d.state!==previous&&d.state==='trap')waves++;
  previous=d.state;
  if(d.phase===2&&phaseTwo===null)phaseTwo=g.visualFrame/60;
 }
 const result=!g.p.hp?'loss':g.ruins.detesta!==d?'reset':d.e.hp?'timeout':'win';
 const seconds=Number((g.visualFrame/60).toFixed(2));
 return {gem,seed,result,seconds,phaseTwo:phaseTwo?.toFixed(2),waves,sweeps:d.executions,
  reinaHP:g.p.hp,detestaHP:d.e.hp};
}

const runs=Number(process.argv[2]??8),mode=process.argv[3]??'both';
if(!Number.isInteger(runs)||runs<1||!['normal','ice','both'].includes(mode))throw Error('Expected a positive seed count and normal, ice or both');
for(const gem of mode==='both'?['normal','ice']:[mode]){
 const times=[];
 for(let seed=1;seed<=runs;seed++){
  const data=trial(gem,seed);
  console.log(JSON.stringify(data));
  if(data.result==='win')times.push(data.seconds);
 }
 times.sort((a,b)=>a-b);
 const n=times.length;
 const median=n?(times[(n-1)>>1]+times[n>>1])/2:null;
 console.log(JSON.stringify({gem,runs,wins:n,medianWinSeconds:median}));
 if(!n)process.exitCode=1;
}
