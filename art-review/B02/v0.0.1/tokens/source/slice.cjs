// 驿站不慌 B02 首页图集，按每格的可见边界取原像素，保留透明通道和原色。
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const root = path.resolve(__dirname, '..')
const src = path.join(root, '../source/art/tokens.png')
const art = path.join(root, 'png')
const items = [
  ['cash','钞票','HOME-08'], ['heart','好评','HOME-08'], ['star','星章','HOME-08'],
  ['clock','挑战','HOME-09'], ['flame','每日无尽','HOME-09'], ['cup','解压','HOME-09'],
  ['upgrade','升级','HOME-11'], ['book','图鉴','HOME-11'], ['task','任务','HOME-11'],
  ['calendar','签到','HOME-11'], ['tape','胶带座','HOME-06'], ['flowers','雏菊盆栽','HOME-06']
]
function findBounds(data, width, x0, y0, x1, y1) {
  let left = x1, top = y1, right = -1, bottom = -1
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (data[4 * (width * y + x) + 3] < 8) continue
    left = Math.min(left, x); top = Math.min(top, y)
    right = Math.max(right, x); bottom = Math.max(bottom, y)
  }
  assert(left <= right && top <= bottom, '找不到主体')
  return [left, top, right + 1, bottom + 1]
}
async function main() {
  const {data, info} = await sharp(src).raw().toBuffer({resolveWithObject:true})
  const {width:w, height:h, channels} = info
  assert(channels === 4 && w % 3 === 0 && h % 4 === 0)
  const cw = w / 3, ch = h / 4
  const records = []
  fs.mkdirSync(art, {recursive:true})
  for (const [i, [key, title, group]] of items.entries()) {
    const x = i % 3 * cw, y = Math.floor(i / 3) * ch
    const [l,t,r,b] = findBounds(data,w,x,y,x+cw,y+ch)
    const pad = Math.round(.02 * Math.max(r-l,b-t))
    const rect = {left:l-pad,top:t-pad,width:r-l+2*pad,height:b-t+2*pad}
    assert(l-pad>=x && t-pad>=y && r+pad<=x+cw && b+pad<=y+ch, '图形越格 '+key)
    assert(Math.max(rect.width,rect.height)<=384, '原图超过 384，需另审缩放 '+key)
    const png = await sharp(src).extract(rect).png({compressionLevel:9}).toBuffer()
    const {data:decoded, info:meta} = await sharp(png).raw().toBuffer({resolveWithObject:true})
    assert(meta.channels===4 && meta.width===rect.width && meta.height===rect.height)
    for (let j=0;j<rect.height;j++){
      const start = 4 * (w*(j+rect.top)+rect.left)
      assert(decoded.subarray(j*rect.width*4,(j+1)*rect.width*4).equals(data.subarray(start,start+rect.width*4)), '切片原像素不一致 '+key)
    }
    const [ll,tt,rr,bb] = findBounds(decoded,rect.width,0,0,rect.width,rect.height)
    const inset = [ll,tt,rect.width-rr,rect.height-bb]
    assert(inset.every(d=>d===pad))
    fs.writeFileSync(path.join(art,key+'.png'),png)
    records.push({key,title,group,rect,inset,bytes:png.length})
  }
  const totalBytes=records.reduce((sum,v)=>sum+v.bytes,0)
  const totalRgba8=records.reduce((sum,v)=>sum+4*v.rect.width*v.rect.height,0)
  const inventory={version:'0.0.1',source:'../source/art/tokens.png',width:w,height:h,insetOrder:['left','top','right','bottom'],alpha:8,totalBytes,totalRgba8,records}
  fs.writeFileSync(path.join(__dirname,'inventory.json'),JSON.stringify(inventory,null,2)+'\n')
  console.table(records.map(({key,rect,inset,bytes})=>({key,width:rect.width,height:rect.height,pad:inset[0],bytes})))
  console.log({totalBytes,totalRgba8})
}
main().catch(e=>{console.error(e);process.exitCode=1})
