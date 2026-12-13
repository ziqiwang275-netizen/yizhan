'use strict'
// Editable two-times compositing boards. The drawing scripts still own text, anchors and motion.
const Zip=require('jszip')
const {assert,file,local,json,save,read,sharp,createCanvas,loadImage,proof,art,hash}=require('./common.cjs')
const {ui}=require('./samples.cjs'),candidate=require('./candidate.js'),{diff}=require('./probe.cjs')
globalThis.B07Draw=require('./draw.js');globalThis.DialogFX=ui.dialogs.fx
require('./gallery.js')
const q=B07Gallery,kit=art('B01','foundation/source/kit.cjs')
const hall={wood:'上下木台',window:'主题高窗',transom:'窗框与薄荷篷',rim:'木框四边',felt:'青绿毡垫'}
const sets=[
 [9,{...hall,helper:'探头阿柴',title:'章节站牌',controls:'上下章与返回',status:'进度与提示',cards:'卡片与星章'}],
 [18,{window:'午后窗景',worktop:'工作台',track:'轨道与滚轮',headers:'列头底托',shelves:'空柜',tools:'胶带和印章',
  dock:'道具栏底板',labels:'次数与名称',meter:'计分与计时',actor:'值班阿柴',signs:'分类牌',parcels:'货架包裹及接触影',
  queue:'带上包裹及接触影',scrim:'遮罩',paper:'弹窗纸张',header:'沙漏与说明',controls:'选项与取消'}],
 [45,{...hall,paper:'结算单纸张',header:'评级与通关提示',actor:'阿柴举单',stats:'成绩明细',reward:'奖励与双倍入口',controls:'继续与返回'}]
]
const header='<?xml version="1.0" encoding="UTF-8"?>'
async function master(n,roles,g,col){
 const files=candidate.files(q,n,1),inputs={}
 for(const f of files)inputs[f]=await loadImage(local(f))
 const v=candidate.bind(q,n,1,inputs,createCanvas),w=v.e.W*2,h=v.e.H*2
 const paint=hide=>{
  const c=createCanvas(w,h),ctx=c.getContext('2d')
  ctx.scale(2,2);v.render(ctx,{hide})
  return c
 }
 const zip=new Zip(),names=Object.keys(roles),rows=[],xml=[],rebuild=createCanvas(w,h)
 const complete=paint({}),off=Object.fromEntries(names.map(k=>[k,true]))
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [j,key]of names.entries()){
  const c=paint({...off,[key]:false}),layer=c.toBuffer('image/png')
  const {data,info}=await sharp(layer).trim({threshold:0}).png().toBuffer({resolveWithObject:true})
  const x=-(info.trimOffsetLeft||0),y=-(info.trimOffsetTop||0),src='data/'+key+'.png',title=roles[key]
  assert(info.width>0&&info.height>0&&x>=0&&y>=0&&x+info.width<=w&&y+info.height<=h)
  const pic=await loadImage(data)
  rebuild.getContext('2d').drawImage(pic,x,y)
  rows.push({key,title,src,x,y,width:info.width,height:info.height,sha256:hash(data)})
  zip.file(src,data)
  xml.unshift('<layer name="'+String(j+1).padStart(2,'0')+' '+title+'" src="'+src+'" x="'+x+'" y="'+y+'" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
 }
 const stack=header+'<image name="'+v.a.name+'" version="0.0.3" w="'+w+'" h="'+h+'"><stack>'+xml.join('')+'</stack></image>'
 zip.file('stack.xml',stack);zip.file('mergedimage.png',rebuild.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',await sharp(rebuild.toBuffer('image/png')).resize({height:256}).png().toBuffer())
 const bytes=await zip.generateAsync({type:'nodebuffer'})
 const checked=await Zip.loadAsync(bytes,{checkCRC32:true}),again=createCanvas(w,h)
 assert.equal(await checked.file('mimetype').async('string'),'image/openraster')
 for(const r of rows){
  const buf=await checked.file(r.src).async('nodebuffer')
  assert.equal(hash(buf),r.sha256)
  again.getContext('2d').drawImage(await loadImage(buf),r.x,r.y)
 }
 assert(Buffer.from(again.data()).equals(Buffer.from(rebuild.data())))
 const delta=diff(rebuild,complete)
 console.log(v.e.group,rows.length,delta)
 assert(delta.mae<.2&&!delta.alpha)
 const name='masters/'+v.e.group+'.ora'
 save(name,bytes)
 const x=24+col*380
 kit.label(g,['选关　/　终章','弹窗　/　喘息','结算　/　通关'][col],x,92,19,'heading','#ffda8b','left')
 kit.label(g,names.length+' 层',x+354,92,17,'heading','#ace9ce','right')
 const stages=[['wood','window','transom','worktop','track','headers','shelves'],
  names.filter(k=>!['cards','status','paper','scrim','header','controls','title','actor','stats','reward'].includes(k)),
  names]
 if(col===1)stages[1].push('actor')
 if(col===2)stages[1].push('paper')
 if(col===0)stages[1].push('controls','title','status')
 for(const [j,visible] of stages.entries()){
  const clip=paint(Object.fromEntries(names.filter(k=>!visible.includes(k)).map(k=>[k,true])))
  if(j<2){
   const top=col===1?2*q.chart[v.e.key+'_'+v.e.window].o.sy-8:col===2?25:0
   g.drawImage(clip,0,top,w,328,x,121+j*161,354,149)
  }else g.drawImage(clip,x,445,354,767)
 }
 return {file:name,case:n,window:v.e.window,title:v.a.name,width:w,height:h,bytes:bytes.length,sha256:hash(bytes),layers:rows,delta}
}
async function main(){
 const page=createCanvas(1162,1280),g=page.getContext('2d'),rows=[]
 g.fillStyle='#10352f';g.fillRect(0,0,page.width,page.height)
 kit.label(g,'驿站不慌   /   三组场景拆层',24,39,28,'heading','#f4fbf7','left')
 kit.label(g,'390 × 845　·　局部对照与缩览',1138,39,19,'heading','#ace9ce','right')
 for(const [i,[n,set]]of sets.entries())rows.push(await master(n,set,g,i))
 kit.label(g,'从上到下看空景、局部叠层与完整画面。可编辑样稿保留 2× 像素，独立校样可逐层开关。',24,1246,18,'heading','#ace9ce','left')
 proof('layers',page);json('masters/index',rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
