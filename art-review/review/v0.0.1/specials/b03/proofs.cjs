'use strict'
const {art,createCanvas,proof,windows,levels,layout}=require('./common.cjs')
const {load,frame}=require('./render.cjs')
const {label}=art('B01','foundation/source/kit.cjs')
function sheet(w,h,title,right){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,w,h)
 const put=(s,x,y,r=false,size=18,col=r?'#ace9ce':'#ffda8b')=>label(g,s,x,y,size,'heading',col,r?'right':'left')
 put(title,24,39,false,26,'#f4fbf7');put(right,w-24,39,true)
 return {c,g,put}
}
async function main(){
 await load()
 for(const [i,n]of windows.entries()){
  const {W,H}=layout(1,i)
  const {c,g,put}=sheet(W*3+88,H+144,'驿站不慌   /   局内分拣',W+' × '+H+'   ·   逻辑像素原大')
  for(const [j,level]of levels.entries()){
   const o=layout(level,i),x=24+j*(W+20)
   put('第 '+level+' 关',x,90)
   put(['两列教学','三列悬停','六列双带'][j]+'   /   '+o.rack.cols+' × '+o.rack.rows,x+W,90,true,16)
   const img=frame('L'+level+'-hero',i)
   g.drawImage(img,x,118)
   if(!i)proof('test'+level,img)
  }
  proof(n,c)
 }
 const {c,g,put}=sheet(1548,1328,'驿站不慌   /   悬停与松手','360 × 640   ·   原大局部')
 const names=['教学 · 东区','三列 · 西区','下带 · 生鲜']
 for(const [row,k]of levels.entries()){
  const o=layout(k,0),sy=o.work+2,h=o.shelfEnd-sy
  const y=[92,488,884][row]
  const cases=['pause','hover'+['01','00','11'][row],k===1?'teach':'wrong','correct']
  for(const [col,tag]of cases.entries()){
   const x=24+380*col
   put([names[row]+'   /   停带','提起与悬停',k===1?'教学重试':'错列回执','正确松手'][col],x,y)
   const img=frame('L'+k+'-'+tag,0)
   g.drawImage(img,0,sy,360,h,x,y+22,360,h)
  }
 }
 put('从左到右对照同一件包裹。悬停只显示待放区域，松手后才显示结果。教学重试指向正确列。',24,1292,false,18,'#ace9ce')
 proof('feedback',c)
}
main().catch(e=>{console.error(e);process.exitCode=1})
