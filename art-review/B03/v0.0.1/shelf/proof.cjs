// 仅重建本目录，依赖 B01 已确认原件。源稿和游戏均保持只读。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp')
const {loadImage}=require('@napi-rs/canvas')
const s=require('./draw.cjs')
const k=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const {rect,label,canvas,ink,cocoa,palette}=k
const at=part=>path.join(__dirname,part)
const names=['peach','blue','wheat','lavender','pea','almond'], zones=[...'东西南北中郊'].map(i=>i+'区')
const scales=[[352,252],[350,282],[376,360],[414,404],[350,376]]
function title(g,y,text,right){
 label(g,text,16,y,16,'heading',ink,'left')
 label(g,right,374,y,12,'meta',cocoa,'right')
}
function page(title,sub){
 const c=canvas(390*3,845*3),g=c.getContext('2d')
 g.scale(3,3)
 rect(g,0,0,390,845,0,'#f5e7d2')
 rect(g,0,0,390,76,0,palette.base.pine)
 label(g,'驿站不慌   /   B03',16,21,13,'badge','#b4e7d6','left')
 label(g,title,16,50,23,'title','#fff3dd','left')
 label(g,sub,374,50,13,'badge','#fff3dd','right')
 return {c,g}
}
async function save(c,f){
 await sharp(c.toBuffer('image/png')).resize(390,845).png().toFile(at(f))
}
function showCell(g,params){
 const result=s.rack(g,params)
 const {hover,counts}=params
 if(hover!=null){
   const [x,y,w,h]=result.cells[hover][counts[hover]]
   s.box(g,{cx:x+w*.5,cy:y+h*.389,w:result.boxW,col:hover,angle:-.147,shadow:false})
 }
 return result
}
async function components(face){
 const {c,g}=page('货架状态与彩边面单','04 – 07')
 title(g,99,'六色配对','中、郊仅作字面试排')
 const rack=s.rack(g,{x:20,y:119,w:350,h:282,cols:6,rows:6,counts:[6,3,5,2,4,0],locked:[0,1],selectable:[1,3],hover:4,cleared:[5]})
 ;['满列锁','锁列可选','差一格','可选','落点','已清空'].forEach((title,i)=>{
   const [x,,w]=rack.targets[i]
   label(g,title,x+w*.5,416,12,'meta',ink)
 })
 title(g,456,'片区字与面单','52、36 逻辑像素试读')
 for(let j=0;j<6;j++){
   const x=45+60*j
   s.box(g,{cx:x,cy:503,w:52,col:j})
   s.box(g,{cx:x,cy:555,w:36,col:j})
   g.drawImage(face(j,192,84,true),x-26,587,52,26)
   label(g,zones[j],x,600,16,'zone',ink)
 }
 title(g,649,'独立叠层','净面、商品范围、角标与状态条')
 rect(g,15,672,360,131,19,'#fffaf0')
 const caps=['面单净面','主图占位','角标与进度']
 for(let j=0;j<3;j++){
   const x=76+119*j
   const res=s.box(g,{cx:x,cy:722,w:84,col:j,label:'',badge:j===2?k.im.lock:null,progress:j===2?.67:null})
   if(j===1){
      const [px,py,w,h]=res.item
      g.save();g.strokeStyle='#12624f';g.setLineDash([4,3]);g.lineWidth=1.5
      g.beginPath();g.roundRect(x+px,722+py,w,h,4);g.stroke();g.restore()
   }
   label(g,caps[j],x,783,13,'badge',cocoa)
 }
 label(g,'v0.0.1',16,824,12,'meta',cocoa,'left')
 label(g,'390 × 845  /  组件试排',374,824,12,'meta',cocoa,'right')
 await save(c,'proof.png')
}
async function layouts(){
 const {c,g}=page('容量与组合','PLAY-04')
 title(g,100,'双列与下柜','底部抽屉不接收包裹')
 s.rack(g,{x:20,y:120,w:350,h:287,cols:2,rows:3,counts:[2,1],capacity:true})
 title(g,432,'三列与悬停','第 2 关  /  可用空格 1、2、1')
 showCell(g,{x:7,y:453,w:376,h:360,cols:3,rows:3,counts:[2,1,2],hover:0})
 label(g,'v0.0.1',16,828,12,'meta',cocoa,'left')
 label(g,'390 × 845  /  组合试排',374,828,12,'meta',cocoa,'right')
 await save(c,'layouts.png')
}
async function short(){
 const c=canvas(360*3,275*3),g=c.getContext('2d')
 g.scale(3,3);rect(g,0,0,360,275,0,'#f5e7d2')
 const symbols=await Promise.all(['fish','tea','pill','tulip','donut','noodles'].map(key=>loadImage(at('../samples/'+key+'.png'))))
 const args={x:4,y:11,w:352,h:252,cols:6,rows:6,symbols,labels:['生鲜','饮品','医药','鲜花','烘焙','热食'],counts:[6,5,2,3,5,4],locked:[0],hover:3}
 const {boxW}=s.rack(g,args)
 assert(boxW>=35.6)
 await sharp(c.toBuffer('image/png')).resize(360,275).png().toFile(at('short.png'))
}
async function exportParts(face){
 const files=[]
 fs.mkdirSync(at('png'),{recursive:true})
 for(const [kind,w,h,range,insets] of [['plaque',408,150,[44,195],[42,40,42,54]],['label',152,120,[24,60],null],['label_small',120,96,[22,36],null]]){
   for(const [idx,slug] of names.entries()){
     const id=kind+'_'+slug+'.png'
     const pic=face(idx,w,h,kind==='plaque')
     const png=await sharp(pic.toBuffer('image/png')).png({compressionLevel:9}).toBuffer()
     const {data,info}=await sharp(png).raw().toBuffer({resolveWithObject:true})
     assert(info.width===w&&info.height===h&&info.channels===4)
     assert(data[3]===0&&data[(w*h-1)*4+3]===0&&data[(w/2+h/2*w)*4+3]===255)
     fs.writeFileSync(at('png/'+id),png)
     files.push({id,size:[w,h],anchor:[.5,.5],visibleInsets:[0,0,0,0],displayWidth:range,slice:insets,
       column:idx,base:palette.columns[idx],bytes:png.length,rgba8:w*h*4})
   }
 }
 return {files,pngBytes:files.reduce((a,b)=>a+b.bytes,0),rgba8:files.reduce((a,b)=>a+b.rgba8,0)}
}
async function check(){
 const records=[]
 const c=canvas(430*3,420*3),g=c.getContext('2d')
 g.scale(3,3)
 for(const [w,h] of scales){
  for(let cols=2;cols<=6;cols++)for(let rows=3;rows<=6;rows++){
    g.clearRect(0,0,430,420)
    const x=6,y=7
    const data=s.rack(g,{x,y,w,h,cols,rows,counts:Array(cols).fill(rows),locked:[0],labels:zones})
    const {cells,targets,drawer,boxW,heads}=data
    const minHit=Math.min(...targets.map(v=>v[2]))
    assert(minHit>=44&&targets.length===cols)
    assert(cells.flat().length===cols*rows)
    for(let i=0;i<cols;i++){
      const [tx,ty,tw,th]=targets[i]
      assert(tx>=x&&ty>=y&&tx+tw<=x+w+.01&&ty+th<=y+h-drawer+.01)
      assert(!i||tx>targets[i-1][0]+targets[i-1][2])
      for(let j=0;j<rows;j++){
        const [lx,ly,lw,lh]=cells[i][j]
        assert(boxW<=lw&&boxW*988/1109<=lh)
        const cx=lx+lw/2
        assert(cx-boxW/2>=tx&&cx+boxW/2<=tx+tw&&ly>=ty&&ly+lh<=ty+th)
        assert(!j||ly+lh<=cells[i][j-1][1])
        assert(ly>=heads[i][1]+heads[i][3])
      }
    }
    records.push({width:w,height:h,cols,rows,boxWidth:+boxW.toFixed(2),targetWidth:+minHit.toFixed(2),drawer})
  }
 }
 return records
}
async function build(){
 await k.load()
 const {face}=await s.load()
 const componentsInfo=await exportParts(face)
 await components(face);await layouts();await short()
 const fits=await check()
 const inventory={version:'0.0.1',...componentsInfo,fits}
 fs.writeFileSync(at('inventory.json'),JSON.stringify(inventory,null,2)+'\n')
 console.log('parts',inventory.files.length,'bytes',inventory.pngBytes,'rgba8',inventory.rgba8,'layouts',fits.length)
 console.table(fits.filter(v=>v.cols===6&&v.rows===6))
}
build().catch(err=>{console.error(err);process.exitCode=1})
