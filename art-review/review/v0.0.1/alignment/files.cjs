'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp'),Zip=require('jszip'),{execFileSync}=require('node:child_process')
const {folder,out,csv,batches,read}=require('./measure.cjs')
const kind=(file,ext)=>{
 if(ext==='ora'||ext==='svg'||file.includes('source/'))return '源稿或模板'
 if(ext==='mp4')return '视频校样'
 if(/^(station\/mobile|book\/(card|detail|lock)|results\/(mobile|actor))\//.test(file))return '手机分件'
 if(/^dialogs\/(?:(?:rescue|signs)\/)?mobile\//.test(file))return '手机分件'
 if(/^levels\/mobile\/\d+x\d+\.webp$/.test(file))return '手机图集'
 if(/^levels\/(awards|marks)\/mobile\//.test(file))return '手机分件'
 if(/^modes\/daily\/mobile\/(windows|props)\.webp$/.test(file))return '手机图集'
 if(file==='mobile/atlas.webp'||file==='mobile/promo.webp'||file==='fresh/market/mobile/fresh.webp'||file==='night/mobile/night.webp'||file==='mega/mobile/mega.webp')return '手机图集'
 if(/^(?:(?:fresh\/)?goods|afternoon|fresh\/market\/(pantry|kitchen|care|signs)|night\/(counter|style|arcade|signs)|mega\/(essentials|studio|workshop|signs)|modes\/(badges|relax))\/mobile\//.test(file))return '手机分件'
 if(/^(crew\/mobile\/|mobile\/(actor|tokens|scene|parts)\/)/.test(file))return '手机分件'
 if(/(^|\/)(layers|plates)\//.test(file)&&!file.includes('crown_demo'))return '合成图层'
 if(/(^|\/)(png|parts|tags|packages)\//.test(file)||/^(scene|belt|props|packages|actor)\/[^/]+$/.test(file)&&!/(hold|poses|proof|sizes|detail)/.test(file))return '造型与分件'
 return '校样或对照'
}
async function dimensions(src,file,ext){
 if(ext==='ora'){
  const zip=await Zip.loadAsync(fs.readFileSync(src))
  const header=(await zip.file('stack.xml').async('string')).match(/<image\b[^>]*>/)[0]
  const layers=Object.keys(zip.files).filter(f=>/^data\/.+\.png$/.test(f))
  assert(layers.length,file)
  return {width:+header.match(/\bw="(\d+)"/)[1],height:+header.match(/\bh="(\d+)"/)[1],note:layers.length+' 张图层'}
 }
 if(ext==='mp4'){
  const [v]=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',src],{windowsHide:true})).streams
  return {...v,note:v.avg_frame_rate+' fps · '+Number(v.duration).toFixed(2)+' 秒'}
 }
 const img=sharp(src),m=await img.metadata()
 const {width:w,height:h}=m
 assert.equal(m.format,ext,file)
 if(ext==='svg')return {...m,note:'矢量画布'}
 if(!m.hasAlpha){await img.stats();return {...m,note:'无透明通道'}}
 const a=await img.extractChannel(3).raw().toBuffer()
 let x0=w,y0=h,x1=-1,y1=-1
 for(let y=0;y<h;y++){
  const row=y*w
  let x=0;while(x<w&&!a[row+x])x++
  if(x===w)continue
  if(x<x0)x0=x
  if(y<y0)y0=y
  y1=y
  x=w-1;while(x>x1&&!a[row+x])x--
  if(x>x1)x1=x
 }
 if(x1<0)return {...m,note:'全透明'}
 return {...m,pad:[x0,y0,w-1-x1,h-1-y1],note:'含 Alpha'}
}
async function run(){
 const layers=new Map(read('B02','source/windows').flatMap(o=>Object.values(o.layers).map(l=>[l.src,l.rect])))
 const rows=[],counts={},large=[],empty=[],maxAtlas=2048
 for(const b of batches){
  const dir=folder(b),files=fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).sort()
  for(const f of files){
   const ext=path.extname(f).slice(1).toLowerCase()
   if(!['png','webp','svg','mp4','ora'].includes(ext))continue
   const p=path.join(dir,f),role=kind(f,ext),m=await dimensions(p,f,ext)
   assert(m.width>0&&m.height>0,f)
   if(m.note==='全透明')empty.push(b+'/'+f)
   if(role.startsWith('手机'))assert(Math.max(m.width,m.height)<=maxAtlas,f)
   if(Math.max(m.width,m.height)>maxAtlas&&role==='造型与分件')large.push(b+'/'+f)
   if(b==='B01'&&f==='png/button.png'){
    const phone=rows.find(r=>r[0]===b&&r[1]==='mobile/parts/button.png')
    assert(phone&&phone[4]===1080&&phone[5]===360&&phone[4]*m.height===phone[5]*m.width)
    m.note+='，高清母版，手机分件见 mobile/parts/button.png'
   }
   if(b==='B02'&&f.endsWith('/quiet.png')){
    assert.equal(m.note,'全透明')
    const active=rows.find(r=>r[0]===b&&r[1]===f.replace('/quiet.png','/alerts.png'))
    assert(active&&active[4]===m.width&&active[5]===m.height&&active[11].startsWith('含 Alpha'))
    m.note+='，红点已清空，显示态见 alerts.png'
   }
   const size=f.match(/(360|390|430)x(640|840|845|932)/)
   let scale=''
   if(f.startsWith('layers/')&&b==='B02'){
    const [x,y,w,h]=layers.get(f)
    assert(m.width===3*w&&m.height===3*h&&x>=0&&y>=0&&x+w<=+size[1]&&y+h<=+size[2],f+' layer')
    m.note+='，3× 局部或整屏图层'
   }else if(size&&/^(dialogs\/board|station)\/plates\//.test(f)){
    scale=2
    assert(m.width===scale*Number(size[1])&&m.height===scale*Number(size[2]),b+'/'+f+' expected 2x')
   }else if(size&&/(^|\/)(screens|hd|gray|states|dense)\//.test(f)){
    scale=m.width/Number(size[1])
    assert([1,2,3].includes(scale)&&m.height===scale*Number(size[2]),b+'/'+f+' wrong screen size')
   }
   rows.push([b,f,role,ext,m.width,m.height,...(m.pad||['','','','']),scale,m.note,fs.statSync(p).size])
   counts[ext]=(counts[ext]||0)+1
  }
 }
 assert(empty.every(f=>/^B02\/layers\/\d+x\d+\/quiet\.png$/.test(f)),empty.join(', '))
 const summary={total:rows.length,counts,screens:rows.filter(r=>r[10]).length,large,empty}
 console.log(summary)
 csv('files.csv',[['批次','v0.0.1 内相对路径','用途分组','格式','宽 px','高 px','全透明左边距','上','右','下','整屏倍率','内容','字节'],...rows])
 out('files.json',JSON.stringify(summary,null,2)+'\n')
}
run().catch(e=>{console.error(e);process.exitCode=1})

