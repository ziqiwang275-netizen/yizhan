'use strict'
// Geometry only. Do not re-export a texture or alter any source layer.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),assert=require('node:assert/strict')
const {scenes}=require('./scenes.json')
const html=fs.readFileSync(path.resolve(__dirname,'../../../../../B02/v0.0.1/index.html'),'utf8')
const tag='<script id="data" type="application/json">',start=html.indexOf(tag)
assert(start>=0)
const home=JSON.parse(html.slice(start+tag.length,html.indexOf('</script>',start)))
async function main(){
 const rows=[['窗口','互斥状态','2倍原宽','2倍原高','可见像素','上块x,y,w,h','下块x,y,w,h','原解码字节','两块含四边各2px扩边字节','预计可减字节','默认态含前景调整后字节']]
 for(const win of home.screens){
  const ref=scenes.find(s=>s.id==='home'&&s.window===win.id)
  for(const key of ['normal','large','zero']){
   const record=win.frames[key]
   assert.deepEqual(record.rect,[0,0,win.width,win.height])
   const data=Buffer.from(record.src.split(',')[1],'base64')
   const {info:{width:w,height:h},data:a}=await sharp(data).extractChannel(3).raw().toBuffer({resolveWithObject:true})
   assert.deepEqual([w,h],[win.width*2,win.height*2])
   const groups=[]
   let count=0
   for(let y=0;y<h;y++){
    let left=w,right=-1
    for(let x=0;x<w;x++)if(a[y*w+x]){
     left=Math.min(left,x);right=x;count++
    }
    if(right===-1)continue
    if(!groups.length||groups.at(-1).bottom+12<y)groups.push({left,right,top:y,bottom:y})
    const current=groups.at(-1)
    current.left=Math.min(current.left,left);current.right=Math.max(current.right,right);current.bottom=y
   }
   assert.equal(groups.length,2)
   let covered=0,proposed=0
   const rects=groups.map(({left,right,top,bottom})=>{
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(a[y*w+x])covered++
    const width=right-left+1,height=bottom-top+1
    proposed+=(width+4)*(height+4)*4
    return [left,top,width,height].join(',')
   })
   assert.equal(count,covered)
   const before=w*h*4,saved=before-proposed
   const total=key==='normal'?ref.previewRGBA8+ref.scratchRGBA8-saved:''
   rows.push([win.id,key,w,h,count,...rects,before,proposed,saved,total])
   if(total)console.log(win.id,'possible reduction',saved,'working set with cache',total)
  }
 }
 assert.equal(rows.length,13)
 fs.writeFileSync(path.join(__dirname,'home-bands.csv'),'\uFEFF'+rows.map(row=>row.map(s=>'"'+s+'"').join(',')).join('\r\n')+'\r\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
