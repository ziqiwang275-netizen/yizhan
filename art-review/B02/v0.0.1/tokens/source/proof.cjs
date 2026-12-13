// 从十二枚 PNG 读回。以手机逻辑像素为单位，单件的最长画布边展示 52、24 两档。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const path=require('node:path'), sharp=require('sharp')
const {records}=require('./inventory.json')
const root=path.resolve(__dirname,'..')
const scale=3, page=createCanvas(390*scale,845*scale), ctx=page.getContext('2d')
ctx.scale(scale,scale)
function paper(x,y,w,h,r,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function text(t,x,y,size,weight=550,color='#35251F',align='left'){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px "PingFang SC", "Microsoft YaHei"'
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y)
}
function show(img,x,y,bound){
  const z=bound/Math.max(img.width,img.height)
  ctx.drawImage(img,x-img.width*z/2,y-img.height*z/2,img.width*z,img.height*z)
}
async function main(){
  paper(0,0,390,845,0,'#F4E5CF')
  paper(0,0,390,78,0,'#12624F')
  text('驿站不慌   /   B02',18,22,13,700,'#B4E7D6')
  text('首页图标与小物',18,52,23,700,'#FFF3DD')
  text('12 件',371,49,16,600,'#FFF3DD','right')
  text('浅底 52 与 24',18,104,14,600)
  text('深底 24',372,104,14,600,'#694838','right')
  const tokens=await Promise.all(records.map(({key})=>loadImage(path.join(root,'png',key+'.png'))))
  const sections=[
    ['资源栏',0,3],['模式入口',3,6],['底部入口',6,10],['柜台小物',10,12]
  ]
  for(const [s,[title,start,end]] of sections.entries()){
    const top=132+170*s
    text(records[start].group,18,top,12,700,'#12624F')
    text(title,94,top,17,700)
    const n=end-start
    paper(16,top+20,358,89,14,'#FFFCF4')
    paper(16,top+114,358,36,10,'#334955')
    for(let k=start;k<end;k++){
      const x=16+358*(k-start+.5)/n
      show(tokens[k],x-14,top+53,52)
      show(tokens[k],x+28,top+59,24)
      text(records[k].title,x,top+93,13,600,'#523326','center')
      show(tokens[k],x,top+132,24)
    }
  }
  text('v0.0.1',18,821,12,600,'#694838')
  text('390 × 845  /  单位为逻辑像素',371,821,12,500,'#694838','right')
  await sharp(page.toBuffer('image/png')).resize(390,845).png().toFile(path.join(root,'proof.png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
