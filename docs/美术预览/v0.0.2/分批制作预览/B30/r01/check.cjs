// 仅在本地文件上检查独立预览。
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {scenes,checks}=require('./samples.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1340,height:1110},hasTouch:true}),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 assert.deepEqual(await p.evaluate(()=>JSON.stringify(B30.scenes)),JSON.stringify(scenes))
 const result=await p.evaluate(async()=>{
  const urls=new Set()
  let centers=0,gaps=0
  for(let [k,which] of ids.entries()){
   $('#sizes').children[k].click()
   for(let [j,[name,title,keys]] of groups.entries()){
    $('#group').value=j;$('#group').dispatchEvent(new Event('change'))
    for(let [i,key] of keys.entries()){
     $('#states').children[i].click()
     await Promise.all([...document.images].map(async(im,d)=>{
      await im.decode();const r=im.getBoundingClientRect()
      if(!im.src.endsWith(which+'-'+key+'-'+d+'.webp')||im.naturalWidth!==2*s.w||im.naturalHeight!==2*s.h||Math.abs(r.width-s.w)>.1||Math.abs(r.height-s.h)>.1)throw Error('size '+im.src)
      urls.add(im.src)
     }))
     const r=over.getBoundingClientRect()
     for(let [u,c] of z.cols.entries()){
      function tap(x,y){
       for(let kind of ['down','up'])over.dispatchEvent(new PointerEvent('pointer'+kind,{pointerId:1,isPrimary:true,clientX:r.x+x,clientY:r.y+y}))
      }
      tap(c.x+c.w/2,c.y+c.h/2)
      if(last!==u)throw Error('miss '+key+' '+u)
      centers++
      if(u>0){
       const prev=z.cols[u-1]
       tap((c.x+prev.x+prev.w)/2,c.y+c.h/2)
       if(last!==-1)throw Error('gap '+key)
       gaps++
      }
     }
    }
   }
  }
  $('#heat').click();$('#gray').click()
  if(getComputedStyle($('.frame')).filter!=='grayscale(1)')throw Error('gray')
  return {files:urls.size,centers,gaps}
 })
 assert.equal(result.files,224)
 for(let [width,height] of [[360,640],[390,845],[430,932],[360,840],[768,1024],[1280,960]]){
  await p.setViewportSize({width,height})
  if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('viewport '+width)
 }
 await p.locator('#sizes button').first().click()
 await p.locator('#group').selectOption('3')
 await p.locator('#over').tap({position:{x:30,y:302}})
 assert((await p.locator('#readout').textContent()).includes('第 6 格'))
 await p.evaluate(()=>startDemo())
 const moves=[]
 for(const target of [.35,.7,2.55,3.3,4.15,5.1,6.45,6.82]){
  await p.waitForFunction(t=>parseFloat(document.querySelector('#legend').textContent.split(' · ')[2]||'0')>=t,target,{timeout:12000})
  const buf=await p.locator('#motion').screenshot({type:'png'})
  moves.push(require('node:crypto').createHash('sha256').update(buf).digest('hex').slice(0,14))
 }
 await p.evaluate(()=>stopDemo())
 assert(moves[0]!==moves[1]&&moves[2]!==moves[3]&&moves[4]===moves[5]&&moves[6]!==moves[7])
 assert.deepEqual(errors,[])
 const report={node:process.version,chrome:b.version(),...result,viewports:6,rules:checks.length,animationFrameHashes:moves,errors}
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n');console.log(report)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
