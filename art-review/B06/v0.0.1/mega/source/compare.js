'use strict'
// Draw the genuine packaging from the source batch alongside the new shelf binding.
;(function(root){
 function draw(canvas,im,list){
  const g=canvas.getContext('2d')
  g.setTransform(canvas.width/338,0,0,canvas.height/328,0,0)
  g.imageSmoothingQuality='high';g.fillStyle='#12293a';g.fillRect(0,0,338,328)
  const label=(t,x,y,d=14,col='#f3fbff')=>{
   g.fillStyle=col;g.font='bold '+d+'px "Microsoft YaHei","PingFang SC",sans-serif'
   g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)
  }
  for(const [n,x]of [['商品',25],['来源',67],['原主题',141],['超级云仓',270]])label(n,x,17,13,'#a5e5e3')
  const order=[7,10,5,8,9,0]
  for(const [j,i]of order.entries()){
   const a=list.find(v=>v.i===i),y=56+j*49
   g.fillStyle=j%2?'#1c384b':'#233f52'
   g.fillRect(0,y-24,338,48)
   label(a.name,25,y);label(a.from,67,y,13,'#c9dbe4')
   g.drawImage(im['earlier'+i],86,y-17,38,34)
   g.drawImage(im['heading'+i],128,y-12.5,60,25)
   label('→',201,y,17,a.old!==a.now?'#ffcf72':'#b6d0dc')
   root.FreshSign.draw(g,im,[214,y-12.5,60,25],a.target,a.now)
   g.drawImage(im['parcel'+i],286,y-17,38,34)
  }
 }
 root.MegaCompare={draw}
 if(typeof module==='object'&&module.exports)module.exports=root.MegaCompare
})(globalThis)
