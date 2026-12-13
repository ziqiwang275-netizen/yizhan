'use strict'
// ENV-07. Shared Node / browser painter. Text stays editable and the host
// supplies one of the three ENV-05 badges. No touch target or clock here.
;(function(root){
 const base='../../../../../B01/v0.0.1/foundation/png/'
 const files={pace_easy:'../mobile/easy.png',pace_mild:'../mobile/mild.png',pace_brisk:'../mobile/brisk.png',
  pace_wood:base+'plaque.png',pace_paper:base+'paper.png'}
 const tiers={
  easy:['悠闲','一件一件，慢慢来','社区片区','region',2,3],
  mild:['舒缓','节奏适中，偶尔有大件','电商大促','promo',3,4],
  brisk:['轻快','来件快些，轻拿轻放','超级云仓','mega',3,4]
 }
 // Snap shared slice edges to the same device pixel after caller translation.
 function nine(g,pic,x,y,w,h,pad,rate,originalWidth,originalHeight){
  const t=g.getTransform()
  const axis=(a,w,m,c)=>[a,a+pad*rate,a+w-pad*rate,a+w].map(v=>m?(Math.round(v*m+c)-c)/m:v)
  const X=axis(x,w,t.a,t.e),Y=axis(y,h,t.d,t.f)
  const l=pic.width*pad/originalWidth,r=pic.height*pad/originalHeight
  const sx=[0,l,pic.width-l,pic.width],sy=[0,r,pic.height-r,pic.height]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(pic,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j])
 }
 function text(g,word,x,y,size,color,align='left',weight=700){
  g.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
  g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color
  const m=g.measureText(word)
  const baseline=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  if(size>=28){
   g.lineJoin='round';g.strokeStyle=color;g.lineWidth=.55;g.strokeText(word,x,baseline)
  }
  g.fillText(word,x,baseline)
 }
 function shelf(g,cols,rows){
  const w=cols*7+2,h=rows*5+2
  g.save();g.translate(36-w/2,141-h/2)
  g.fillStyle='#694838';g.beginPath();g.roundRect(0,0,w,h,3);g.fill()
  g.fillStyle='#fff3dd'
  for(let a=0;a<cols;a++)for(let b=0;b<rows;b++)g.fillRect(2+a*7,2+b*5,5,3)
  g.restore()
 }
 function draw(g,im,{x=0,y=0,w=312,id}){
  const [name,description,theme,badge,cols,rows]=tiers[id]
  g.save();g.translate(x,y);g.scale(w/312,w/312)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  nine(g,im.pace_wood,0,0,312,180,48,.4,640,158)
  nine(g,im.pace_paper,7,7,298,161,66,.22,540,390)
  const shadow=g.createRadialGradient(0,0,0,0,0,1)
  shadow.addColorStop(0,'#96521855');shadow.addColorStop(1,'#96521800')
  g.save();g.translate(244,105);g.scale(47,8);g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore()
  g.drawImage(im['badge_'+badge],199,19,90,90)
  g.drawImage(im['pace_'+id],22,25,49,49)
  text(g,name,80,50,32,'#35251f')
  text(g,description,25,94,16,'#694838','left',500)
  g.beginPath();g.setLineDash([4,4]);g.moveTo(25,117);g.lineTo(287,117)
  g.strokeStyle='#b78450';g.lineWidth=1;g.stroke()
  shelf(g,cols,rows)
  text(g,cols+' 列，每列 '+rows+' 格',56,141,16,'#694838')
  text(g,theme,287,141,17,'#35251f','right')
  g.restore()
 }
 const api={files,draw,nine}
 root.RelaxCard=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
