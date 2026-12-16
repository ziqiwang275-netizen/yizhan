// 完整保留历史截图，左右仅对照同关卡构图。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const rows=[['第 1 关','两列起步','first','v0.0.2/改版前基线/start845'],['第 2 关','三列分拣','three','v0.0.2/改版前基线/placed-2'],['第 56 关','生鲜六列','six','v0.0.1/正式合并/56'],['第 99 关','云仓双带','boss','v0.0.1/正式合并/99']]
 const c=createCanvas(1700,1986),g=c.getContext('2d')
 g.fillStyle='#f6f0e2';g.fillRect(0,0,c.width,c.height)
 function note(t,x,y,n,color='#135341'){g.font='bold '+n+'px "Microsoft YaHei"';g.fillStyle=color;g.fillText(t,x,y)}
 note('驿站不慌    /    B30    正式运行留档与独立设计',30,49,32)
 note('390 × 845    ·    左为历史原图，右为 B30    ·    同关卡构图对照，带面时刻与物件可能不同',805,46,19,'#694838')
 for(let [i,[label,title,key,ref]] of rows.entries()){
  let x=30+i%2*838,y=96+Math.floor(i/2)*945
  note(label+'    /    '+title,x,y+3,24)
  for(let j=0;j<2;j++){
   const im=await loadImage(j?path.join(__dirname,'screens/390x845-'+key+'-1.webp'):path.resolve('docs/美术预览/'+ref+'.png'))
   note(j?'B30 精修稿':'正式运行留档',x+j*406,y+38,20,j?'#135341':'#694838')
   g.drawImage(im,x+j*406,y+52,390,845)
  }
 }
 fs.writeFileSync(path.join(__dirname,'reference.png'),c.toBuffer('image/png'))
})().catch(e=>{console.error(e);process.exitCode=1})
