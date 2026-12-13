'use strict'
// Device-only inspection. No game integration, timers or rewards.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const vm=require('node:vm'),Zip=require('jszip')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {PNG}=require('pngjs')
const {write,images,device,fx,art}=require('./build.cjs')
const layouts=require('../../stations/source/layouts.json').returns
const root=path.resolve(__dirname,'..')
const read=rel=>fs.readFileSync(path.resolve(root,rel))
async function checkORA(name,n,target){
 const zip=await Zip.loadAsync(read('source/'+name+'.ora'),{checkCRC32:true})
 const xml=await zip.file('stack.xml').async('string')
 const layers=[...xml.matchAll(/<layer name="[^"]+" src="([^"]+)"/g)].reverse()
 assert.equal(layers.length,n)
 const visible=[]
 for(const [,key]of layers)visible.push(await loadImage(await zip.file(key).async('nodebuffer')))
 const merged=art(g=>{
   if(name==='bin')g.imageSmoothingEnabled=false
   visible.forEach(c=>g.drawImage(c,0,0))
 },visible[0].width,visible[0].height)
 const rendered=merged.toBuffer('image/png')
 assert(rendered.equals(await zip.file('mergedimage.png').async('nodebuffer')))
 const a=PNG.sync.read(rendered).data,b=PNG.sync.read(read('png/'+target+'.png')).data
 assert.equal(a.length,b.length)
 let maxDelta=0
 for(let i=0;i<a.length;i++)maxDelta=Math.max(maxDelta,Math.abs(a[i]-b[i]))
 assert(maxDelta<=2,name+' differs from direct draw by '+maxDelta+'/255')
 return {name,layers:n,mergedMatches:true,maxDelta}
}
function outside(bytes,width,rect,state){
 const [x,y,w,h]=rect
 for(let i=3;i<bytes.length;i+=4){
   if(!bytes[i])continue
   const a=(i>>2)%width,b=Math.floor((i>>2)/width)
   if(a<Math.floor(x)||a>=Math.ceil(x+w)||b<Math.floor(y)||b>=Math.ceil(y+h))assert.fail('leak '+state+' at '+[a,b])
 }
}
function test(o,im,api){
 const [x,y,w,h]=o.bin
 assert.equal(o.level,42)
 assert.deepEqual(api.anchor(o.bin).x,x+w/2)
 assert(x>o.scale[0]+o.scale[2]&&x+w<=o.W&&y>=o.shelfEnd&&y+h<=o.tray)
 assert(w>=48&&h>=48)
 const anchor=api.anchor(o.bin)
 assert(anchor.x-anchor.w/2>=x&&anchor.y-anchor.h/2>=y)
 assert(anchor.x+anchor.w/2<=x+w&&anchor.y+anchor.h/2<=y+h)
 const W=Math.ceil(w)+18,H=Math.ceil(h)+18,rect=[9,9,w,h]
 const g=createCanvas(W,H).getContext('2d')
 let frames=0
 const paint=(options={},masked=false)=>{
   g.clearRect(0,0,W,H)
   const marks=[]
   const probe=new Proxy(g,{get(target,k){
     // Also test the artwork with the final safety clip omitted.
     if(k==='clip'&&!masked)return ()=>{}
     if(k==='drawImage')return (pic,...args)=>{
       const key=Object.keys(im).find(id=>im[id]===pic)
       marks.push({key,args,matrix:target.getTransform()})
       target.drawImage(pic,...args)
     }
     const attr=target[k]
     return typeof attr==='function'?attr.bind(target):attr
   },set(t,k,v){t[k]=v;return true}})
   api.draw(probe,im,{rect,count:8,...options})
   const tr=g.getTransform()
   assert(tr.a===1&&tr.b===0&&tr.c===0&&tr.d===1&&tr.e===0&&tr.f===0)
   const bytes=Buffer.from(g.getImageData(0,0,W,H).data.buffer)
   outside(bytes,W,rect,o.id+'/'+JSON.stringify(options))
   frames++
   return {bytes,marks}
 }
 const idle=paint().bytes
 assert(!idle.equals(paint({hover:true}).bytes))
 const low=paint({ms:0,reduced:true}).bytes
 assert(!idle.equals(low))
 const wrong=paint({error:'type',reduced:true}).bytes
 assert(!idle.equals(wrong))
 const chain=paint({ms:0}).marks
 const names=chain.map(a=>a.key)
 assert(names.indexOf('rtnMail')>names.indexOf('rtnBed')&&names.indexOf('rtnMail')<names.indexOf('rtnFace'))
 const entry=chain.find(a=>a.key==='rtnMail'),p=api.anchor(rect)
 assert(Math.abs(entry.matrix.e-p.x)<1e-5&&Math.abs(entry.matrix.f-p.y)<1e-5)
 assert.equal(entry.args[2],p.w)
 assert.equal(entry.args[3],p.h)
 let lastY=0
 for(let ms=0;ms<=420;ms+=5){
   const normal=paint({ms})
   const parts=normal.marks.map(m=>m.key)
   assert.equal(parts.includes('rtnMail'),ms<135)
   assert.equal(parts.includes('rtnCheck'),ms>=140&&ms<420)
   if(ms<135){
     const cy=normal.marks.find(m=>m.key==='rtnMail').matrix.f
     assert(cy>=lastY)
     lastY=cy
   }
   const failure=paint({ms,error:'wrong',hover:true})
   assert(failure.marks.some(m=>m.key==='rtnError'))
   assert(!failure.marks.some(m=>['rtnMail','rtnCheck'].includes(m.key)))
   assert(failure.bytes.equals(paint({ms,error:'wrong'}).bytes))
   assert(paint({ms,reduced:true}).bytes.equals(ms<420?low:idle))
   assert(paint({ms,error:'wrong',reduced:true}).bytes.equals(wrong))
   if(ms>=185)assert(failure.bytes.equals(wrong))
   if(ms===420)assert(normal.bytes.equals(idle))
 }
 assert(!paint({error:'type',ms:64}).bytes.equals(wrong))
 for(const count of [0,1,99,100,999,1234]){
   const a=paint({count}).bytes,b=paint({count,ms:220}).bytes
   assert(!a.equals(idle))
   assert(!a.equals(b))
 }
 const w0=o.lanes[0].boxW
 const mail=(angle,reduced)=>art(g=>api.parcel(g,im,{x:40,y:40,w:w0,angle,reduced}),80,80).toBuffer('image/png')
 for(const angle of [-.17,0,.16])assert(mail(angle,true).equals(mail(angle,false)))
 return {id:o.id,rect:o.bin,mailWidth:w0,anchor,frames}
}
async function main(){
 const im=await images()
 const web={};vm.runInNewContext(read('device.js').toString(),web)
 assert.deepEqual({...web.ReturnFX.files},fx.files)
 const checks={files:{},ora:[],windows:[]}
 for(const [id,rel]of Object.entries(fx.files)){
   assert(id.startsWith('rtn'))
   const bytes=read(rel),{data,width,height}=PNG.sync.read(bytes)
   const alpha=data.filter((_,i)=>i%4===3)
   assert(alpha.includes(0)&&alpha.includes(255))
   checks.files[id]={rel,width,height,bytes:bytes.length,decoded:width*height*4}
 }
 for(const [id,opts]of Object.entries({idle:{},hover:{hover:true},receive:{count:1,ms:48},close:{count:1,ms:218},refuse:{count:1,error:'wrong'},still:{count:1,reduced:true,ms:0}})){
   assert(device(im,opts).toBuffer('image/png').equals(read('png/'+id+'.png')))
 }
 checks.ora.push(await checkORA('mail',4,'mail'),await checkORA('bin',7,'idle'))
 for(const o of layouts)checks.windows.push(test(o,im,web.ReturnFX))
 checks.frames=checks.windows.reduce((total,w)=>total+w.frames,0)
 checks.local=Object.values(checks.files).filter(p=>!p.rel.startsWith('..')).reduce((a,p)=>({bytes:a.bytes+p.bytes,decoded:a.decoded+p.decoded}),{bytes:0,decoded:0})
 write('checks.json',JSON.stringify(checks,null,2)+'\n')
 console.log(checks)
}
main().catch(e=>{console.error(e);process.exitCode=1})
