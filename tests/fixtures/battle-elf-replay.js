// For review in dist/index.html with the game loop paused, load the hippo script and art,
// then inject battle-elf-arena.js and this file. Draw once per two simulation steps at 30 fps.
const trial=battleElfTrial()
let zoomTrial=1,centerTrial=560
function drawTrial(){
 const {g,h,r,hits}=trial,c=ctx,p=g.p,t=g.frame,elf=r.e.battleElf
 const image=art.background.panorama.image,sw=image.width/2
 const target=elf?r.e:h.e,mid=(p.x+target.x)/2-W,dist=Math.abs(p.x-target.x)
 const z=Math.min(elf?1.63:1.36,W/(dist+400))
 zoomTrial+=(z-zoomTrial)*.07
 const w=W/zoomTrial
 centerTrial=clamp(centerTrial+(mid-centerTrial)*.105,w/2,W-w/2)
 c.save();c.translate(560,337);c.scale(zoomTrial,zoomTrial);c.translate(-centerTrial,-337)
 paintGladeDay(c,g,image,sw,sw,t/60)
 paintGladeShadows(c,g,t/60)
 paintGladeMotes(c,g,t/60)
 const shadow=(a,width)=>{c.fillStyle='#20152666';c.beginPath();c.ellipse(a.x-W,FLOOR+1,width,10,0,0,Math.PI*2);c.fill()}
 if(!h.done)shadow(h.e,115)
 if(r.vulnerable)shadow(r.e,47)
 shadow(p,43)
 paintBulwarkHippo(c,h,W)
 paintHero(c,g,W)
 effects(c,g,W)
 for(const e of g.effects)if(e.kind==='hanafubukiSlash'||e.kind==='hanafubukiImpact')paintHanafubuki(c,g,e,W)
 paintGuardSignals(c,g,W)
 c.restore()
 const label=(str,x,y,size,color='#fff',align='left')=>{
   c.font='bold '+size+'px sans-serif';c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y)
 }
 const hp=(x,a,title,col)=>{
   c.fillStyle='rgba(13,22,35,.91)';c.beginPath();c.roundRect(x,21,316,62,10);c.fill()
   label(title,x+16,48,16);label(Math.ceil(a.hp)+' / '+a.max,x+300,48,14,'#d4dcdd','right')
   c.fillStyle='#435266';c.fillRect(x+16,60,284,8);c.fillStyle=col;c.fillRect(x+16,60,284*a.hp/a.max,8)
 }
 hp(23,p,'REINA','#92e3b3')
 hp(781,h.e,'BULWARK HIPPO','#e7ae6a')
 c.save();c.translate(0,68);hp(781,r.e,'BATTLE ELF WARRIOR','#ee96af');c.restore()
 c.fillStyle='#0e1b2aeb';c.beginPath();c.roundRect(405,21,310,47,9);c.fill()
 label('BATTLE ELVES   /   '+(r.seated?'MOUNTED':'ON FOOT'),560,51,16,'#f9e7b5','center')
 let msg=({paw:'Charge',hornBuck:'Horn Buck',airBuck:'Air Buck',slump:'Mount knocked out',stir:'Waking up'})[h.state]||
 ({shieldBlock:'Shield block',antiAir:'Anti-air swipe',dismount:'Dismount',remount:'Remount'})[r.state]||
 ({counter:'Counter Slash',bash:'Shield Bash',swipe:'Sword Swipe',tired:'Shield fatigued',defeat:'Victory'})[elf?.state]
 if(msg){
  c.fillStyle='#0b162aea';c.beginPath();c.roundRect(428,555,264,45,9);c.fill()
  label(msg,560,584,19,'#ffedc1','center')
 }
}
