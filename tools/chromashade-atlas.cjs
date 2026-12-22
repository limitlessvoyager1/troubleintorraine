// Authored portrait contours in 500-unit design space. Keep the eleven expressions
// and coils distinct. The detached kit fills areas occluded on the original model sheets.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs');
const normal='M56 126 Q56 119 66 124 Q68 108 83 93 Q123 39 133 57 L127 57 L124 64 130 65 123 67 129 72 122 72 129 79 122 78 129 85 122 83 129 91 122 89 129 96 123 95 129 102 124 100 132 135 133 150 129 149 134 155 129 154 134 159 128 158 133 164 124 161 130 169 119 166 124 170 107 159 96 165 91 172 83 161 76 152 66 146 63 137Z';
const variants={
 normal:[normal],
 happy:['M55 71 Q56 66 62 65 Q60 42 72 46 L76 51 85 44 Q121 1 148 17 L139 17 144 25 138 22 134 31 140 34 132 33 139 42 131 39 138 49 130 47 136 54 129 54 137 62 129 61 135 69 128 67 Q133 108 116 140 L94 124 81 102 73 102Z','#ffac0d','#a2c82a'],
 sad:['M61 161 Q64 125 86 92 Q113 58 126 72 L119 72 123 79 117 77 123 86 116 83 121 91 116 89 121 99 115 97 120 105 115 104 120 111 116 111 126 147 132 158 126 157 133 163 127 164 133 169 126 169 132 176 123 174 129 182 122 179 124 187 117 183 97 195 90 197 77 188 65 171 60 166Z','#156bea','#0a1752'],
 fearful:['M69 122 Q109 42 139 55 L131 57 136 64 127 62 134 70 127 69 132 76 125 74 133 83 125 80 132 88 125 87 133 95 127 94 Q147 130 137 163 L132 161 138 169 129 167 134 174 125 171 128 177 113 171 96 167 79 151Z','#d0fff3','#43d9c5'],
 angry:['M45 124 Q44 116 56 119 Q108 43 136 54 L127 58 132 64 123 62 130 69 122 67 128 75 121 74 127 81 120 79 127 87 119 85 127 94 120 92 126 101 119 99 129 132 125 142 132 145 124 148 131 152 120 152 131 157 118 158 127 163 114 163 124 170 106 166 91 178 78 187 71 176 62 162 62 153 49 141Z','#eb3912','#69112a'],
 psychotic:['M45 116 L49 99 Q44 51 65 47 Q54 58 91 73 Q120 64 132 94 L138 128 132 125 140 139 134 136 139 145 132 142 138 151 130 149 134 158 125 153 128 162 112 153 95 146 66 141 58 132Z','#ed29c7','#56238d'],
 fire:[normal,'#93462b','#251629'],
 ice:['M54 124 Q56 104 74 86 Q122 41 134 49 L132 55 126 53 133 62 125 59 132 68 123 65 130 74 122 71 129 81 121 79 129 88 121 85 127 95 121 93 133 139 129 150 134 153 127 152 133 163 128 160 130 170 122 163 123 172 115 165 108 162 106 174 103 163 98 167 95 176 93 165 88 184 84 164 78 181 76 159Z','#9ad9f9','#397ab9'],
 storm:[normal,'#39ad36','#06382d'],
 magnetic:[normal,'#a99dbd','#33263e'],
 earth:['M51 124 Q78 49 138 46 L124 54 131 64 120 62 130 71 120 68 129 78 120 76 132 86 121 84 130 94 123 91 134 107 130 113 132 145 129 144 134 154 126 152 131 162 122 159 128 168 111 161 97 163 90 172 75 151 62 143Z','#a8864c','#47382d']
};
const coil='M342 117 Q373 122 404 127 C437 132 465 100 445 75 C428 53 396 69 406 92 Q410 101 418 99 C401 94 411 69 430 72 C467 79 448 130 406 119 C357 106 366 35 424 34 C496 30 509 124 439 151 Q412 164 347 163Z';
const heavy='M342 117 Q374 119 406 128 C437 130 466 100 445 75 Q422 51 406 81 Q402 95 418 99 C396 87 423 56 443 84 Q456 109 422 120 C371 132 354 64 404 40 L424 28 421 34 449 28 441 36 469 36 457 41 484 53 470 52 490 76 478 67 490 99 481 90 476 121 473 111 Q451 163 353 163Z';
(async()=>{
 const kit=await loadImage('tools/chromashade-parts.png'),out=createCanvas(1600,3520),c=out.getContext('2d');
 for(const [i,[key,[face,skin,stripe]]] of Object.entries(variants).entries()){
  const src=await loadImage('art-briefs/chromashade/'+key+'.png');
  c.save();c.translate(0,i*320);
  function sample(d,x,y){
   c.save();c.translate(x,y);c.scale(1.6,1.6);const shape=new Path2D(d);
   c.clip(shape);c.drawImage(src,0,0,500,281.4);c.strokeStyle='#0d142a';c.lineWidth=1.2;c.stroke(shape);c.restore();
  }
  sample(face,-48,0);sample(['earth','ice'].includes(key)?heavy:coil,-339,0);
  c.drawImage(kit,238,8,1286,396,465,4,550,170);
  c.drawImage(kit,34,426,801,233,465,185,412,115);
  c.drawImage(kit,835,448,452,196,1024,0,200,88);
  c.drawImage(kit,1348,466,379,185,1024,94,184,90);
  c.drawImage(kit,105,683,370,197,1024,194,178,95);
  c.drawImage(kit,562,657,518,229,1240,0,224,100);
  c.drawImage(kit,1185,700,457,158,1240,110,210,73);
  if(skin){
   const part=c.getImageData(465,i*320,1000,300),d=part.data;
   for(let n=0;n<d.length;n+=4){
    const x=n/4%1000,y=Math.floor(n/4000),[r,g,b]=[d[n],d[n+1],d[n+2]];
    if(!d[n+3]||x<550&&(y>174||x<79)||x<753&&x>=559&&y>90&&y<190)continue;
    if(g<=r*1.03&&!(b>r*1.55&&b>g))continue;
    const color=b>g*1.25?stripe:skin,level=(.32*r+.46*g+.22*b)/(color===stripe?62:134);
    for(let k=0;k<3;k++)d[n+k]=parseInt(color.slice(1+2*k,3+2*k),16)*level+Math.max(0,level-1.08)*85;
   }
   c.putImageData(part,465,i*320);
  }
  if(key==='earth'){
   sample('M152 137 Q169 104 221 123 L212 129 228 137 195 141 179 150Z',1000,16);
   sample('M262 118 L321 94 314 104 347 94 335 109 374 113 346 123 318 127Z',977,81);
  }
  c.restore();
 }
 fs.writeFileSync('dist/assets/chromashade/rig.webp',out.toBuffer('image/webp',96));
})();
