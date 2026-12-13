'use strict'
// Crop the actual exported page and sheet. Leave nearest-neighbour texels visible.
const fs=require('node:fs'),path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const {folder}=require('../../alignment/measure.cjs')
const {canvas,label}=require(path.join(folder('B01'),'foundation/source/kit.cjs'))
const local=file=>path.resolve(__dirname,file),levels=file=>path.join(folder('B07'),'levels',file)
const {rects:{passed:[tx,ty]}}=require(levels('source/atlas.json'))['360x640']
async function main(){
 const c=canvas(1104,686),g=c.getContext('2d')
 const light='#fff4df',mint='#aaf0cd',gold='#f8cb8d'
 const write=(t,x,y,size,style,color=light)=>label(g,t,x,y,size,style,color,'left')
 g.fillStyle='#14332e';g.fillRect(0,0,c.width,c.height)
 write('B09    选关卡片的边缘',36,44,31,'title')
 write('360 × 640    /    左右使用相同裁切框',735,45,18,'body',mint)
 g.imageSmoothingEnabled=false
 for(const [i,current] of [false,true].entries()){
  const x=36+i*534,color=current?mint:gold
  const page=await loadImage(current?levels('proofs/route.png'):local('before/route.png'))
  const sheet=await loadImage(current?levels('mobile/360x640.webp'):local('before/360x640.webp'))
  write(current?'修后   /   第 1 关 · 3 倍':'修前   /   第 1 关 · 3 倍',x,101,21,'heading',color)
  g.drawImage(page,29,240,166,91,x,131,498,273)
  write(current?'图集上沿 · 6 倍    补齐 2 px 边色':'图集上沿 · 6 倍    空出 4 px',x,448,20,'heading',color)
  g.fillStyle='#26635b';g.fillRect(x,480,498,120)
  g.drawImage(sheet,tx+6,ty-4,83,20,x,480,498,120)
  g.fillStyle=color;g.fillRect(x-12,503,12,2);g.fillRect(x+498,503,12,2)
 }
 write('两侧短线标出裁切起点。补色只在框外，卡片、字和点击位置不移动。',36,645,20,'body')
 fs.writeFileSync(local('proof.png'),c.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})

