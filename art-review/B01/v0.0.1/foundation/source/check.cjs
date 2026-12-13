// Proof checks run locally, no import into Cocos. See README for scope.
const {base,fs,path,files,assert,json,canvas}=require('./kit.cjs')
const {loadImage}=require('@napi-rs/canvas'),Zip=require('jszip')
const {PNG}=require('pngjs')
const read=rel=>fs.readFileSync(path.join(base,rel))
const data=rel=>JSON.parse(read(rel))
const windows=data('source/windows.json')
const controls=data('source/components.json')
const components=[]
const variants={
 '12':['counter','counter_top','counter_lip'],
 '03':['check','error','alert','lock','disabled','pause','waiting','check_cream','pause_cream']
}
function register(rel){
 const all=read(rel),file=path.basename(rel,'.png'),img=PNG.sync.read(all),{width:w,height:h}=img
 assert(w<=2048&&h<=2048)
 let left=w,right=0,top=h,bottom=0
 for(let i=0;i<w*h;i++)if(img.data[4*i+3]>=8){
 const x=i%w,y=Math.floor(i/w)
 left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)
 }
 assert(right>left&&bottom>top,rel)
 const spec=controls[file]
 const group=spec?spec.group:rel.startsWith('icons')?(variants['03'].includes(file)?'03':'08'):variants['12'].includes(file)?'12':'13'
 const anchor=spec?spec.anchor:['12'].includes(group)||file==='vignette'?[0,0]:[.5,.5]
 const range=spec?spec.displayWidth:rel.startsWith('icons')?[24,48]:file.startsWith('counter')||file==='vignette'?[360,430]:[36,160]
 components.push({file:rel,source:spec?'source/kit.cjs':rel.startsWith('icons')?'icons/shapes.cjs':'lighting/source/parts.cjs',id:'BASE-'+group,width:w,height:h,padding:[left,top,w-right-1,h-bottom-1],anchor,displayWidth:range,bytes:all.length,rgba8:w*h*4})
}
async function ora(view){
 const z=await Zip.loadAsync(read('templates/'+view+'.ora'),{checkCRC32:true})
 const xml=await z.file('stack.xml').async('string')
 assert.equal(await z.file('mimetype').async('string'),'image/openraster')
 const layers=[...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"[^>]*?visibility="([^"]+)"/g)]
 assert.equal(layers.filter(l=>l[3]==='hidden').length,5)
 const pic=canvas(1080,2340),g=pic.getContext('2d')
 for(const [,name,file,vis] of [...layers].reverse()){
 const im=await loadImage(await z.file(file).async('nodebuffer'))
 assert.equal(im.width,1080);assert.equal(im.height,2340)
 if(vis==='visible')g.drawImage(im,0,0)
 }
 const ref=PNG.sync.read(await z.file('mergedimage.png').async('nodebuffer')).data
 const rebuilt=PNG.sync.read(pic.toBuffer('image/png')).data
 let max=0,changed=0
 for(let i=0;i<ref.length;i++)if(ref[i]!==rebuilt[i]){
 changed++;max=Math.max(max,Math.abs(ref[i]-rebuilt[i]))
 }
 assert(max<=1,'layer recomposition '+view+' max difference '+max)
 return {view,layers:layers.length,hidden:5,changedChannels:changed,maxDifference:max}
}
async function main(){
 for(const directory of ['png','icons/png','lighting/png'])for(const name of files(directory))register(directory+'/'+name)
 assert.equal(components.length,51)
 let screens=0,targets=0,minH=Infinity,minW=Infinity
 const templates=[]
 for(const view of ['task','play','pause']){
 for(const cfg of windows){
 for(const n of [1,3]){
 const img=PNG.sync.read(read((n===1?'screens/':'hd/')+view+'/'+cfg.id+'.png'))
 assert.equal(img.width,n*cfg.width);assert.equal(img.height,n*cfg.height)
 for(let i=3;i<img.data.length;i+=4)if(img.data[i]!==255)throw Error(cfg.id+' transparent gap')
 screens++
 }
 for(const {rect:[x,y,w,h]} of cfg.views[view]){
 targets++;minW=Math.min(minW,w);minH=Math.min(minH,h)
 assert(w>=44&&h>=44&&x>=0&&y>=cfg.inset&&x+w<=cfg.width+.01&&y+h<=cfg.height-cfg.bottom+.01)
 for(const [a,b,c,d] of [cfg.wx,cfg.dy])assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y)
 }
 }
 templates.push(await ora(view))
 }
 const bytes=(list,key)=>list.reduce((sum,item)=>sum+item[key],0)
 const sum={png:components.length,bytes:bytes(components,'bytes'),rgba8:bytes(components,'rgba8'),rgba8WithoutCounterDuplicates:bytes(components.filter(v=>!v.file.match(/counter_(top|lip)/)),'rgba8')}
 const report={version:'0.0.1',screens,targets,minW,minH,templates,sum}
 json('inventory.json',{...report,components})
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})

