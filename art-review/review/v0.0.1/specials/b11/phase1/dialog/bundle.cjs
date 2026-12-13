'use strict'
// Adapt B07's offline sheet only in memory. Fail if a replaced site ever changes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../../../../../../B07/v0.0.1/dialogs')
const read=name=>fs.readFileSync(path.resolve(dir,name),'utf8')
const html=read('index.html'),prefix='<script>const DATA='
const a=html.indexOf(prefix),b=html.indexOf('</script>',a)
assert(a>=0&&b>a)
const {layouts,data:old,imgs}=JSON.parse(html.slice(a+prefix.length,b))
const take=(obj,keys)=>Object.fromEntries(keys.map(k=>{assert(obj[k],k);return [k,obj[k]]}))
const data={layouts,rules:old.rules,boards:take(old.boards,['challenge','breathUsed']),cases:take(old.cases,['challenge','poor']),
 imgs:take(imgs,'slip quiet scrim secondary_up secondary_disabled button promo pause play retry back breath close video wait done lock'.split(' '))}
const url=file=>path.relative(path.resolve(__dirname,'..'),file).replaceAll('\\','/')
data.imgs.clock=url(path.resolve(dir,'../../../B01/v0.0.1/foundation/icons/png/waiting.png'))
for(const {id} of layouts)for(const key of Object.keys(data.boards)){
 const name=key+'_'+id
 data.imgs[name]=url(path.join(dir,imgs[name]))
}
let sheet=read('source/scene.js')
function adapt(src,replacement){
 assert.equal(sheet.split(src).length,2,src)
 sheet=sheet.replace(src,()=>replacement)
}
// Preserve positions, captions, shadows and type metrics. Compress the local
// surface and icon together. Never switch skins partway through a stroke.
adapt("const press=l.press===t.act&&t.enabled?l.push||0:0,p=l.low?0:press",
 "const press=t.enabled?l.depths.get(t.act)||0:0,p=l.low?0:press")
adapt('1.8*s*p','1.7*s*p')
adapt('1-.02*p','1-.012*p')
adapt('1-.035*p','1-.025*p')
adapt('if(t.enabled&&!link)glow(g,.72)','if(t.enabled&&!link)glow(g,.72-.47*p)')
adapt('mint?(p>.58?im.secondary_down:im.secondary_up)','mint?im.secondary_up')
adapt('mint?-3+2*p','mint?-3')
adapt('t=clamp(ms/220)',"t=stage==='open'?clamp(ms/220):1")
adapt("icon(g,im,t.icon,-Math.min(limit,len)/2-3,iy,iw)","icon(g,im,t.enabled?t.icon:'lock',-Math.min(limit,len)/2-3,iy,iw)")
adapt("g.strokeStyle='#743619';g.lineWidth=2.8;g.stroke()","g.strokeStyle=main?'#763a22':'#174940';g.lineWidth=2.4;g.stroke()")
adapt("m.progress=true;m.base=222","m.progress=true;m.base=224;btn('cancel','中止模拟','close','link')")
adapt("if(!l.low)box(g,-103,173","icon(g,im,'clock',-65,l.low?183:201,19);if(!l.low)box(g,-103,173")
adapt("l.low?'正在模拟播放…':'模拟播放',0,","l.low?'正在模拟播放':'模拟播放',5,")
adapt('else root.DialogFX=api','else root.B11Sheet=api')
adapt("if(typeof module!=='undefined')module.exports=api\n else root.B11Sheet=api","root.B11Sheet=api")
module.exports={data,scripts:[sheet,fs.readFileSync(path.join(__dirname,'model.js'),'utf8')]}
