'use strict'
// Read a prebuilt Web Mobile export. Test only the public controls, in a disposable context.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
assert(process.argv[2],'Provide a local Cocos web-mobile build folder')
const dir=fs.realpathSync(process.argv[2]),out=path.join(__dirname,'runtime')
const mime={html:'text/html',js:'text/javascript',json:'application/json',css:'text/css',wasm:'application/wasm'}
const server=http.createServer((req,res)=>{
 const f=path.resolve(dir,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',mime[path.extname(f).slice(1)]||'application/octet-stream')
 fs.createReadStream(f).pipe(res)
})
async function run(){
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const viewport={width:360,height:780}
  const p=await b.newPage({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1})
  const errors=[],shots={}
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.url())})
  fs.mkdirSync(out,{recursive:true})
  const steps={home:[],levels:[[180,344]],daily:[[180,405]],relax:[[180,462]],upgrades:[[65,661]],book:[[144,661]],tasks:[[224,661]],checkin:[[305,661]],L1:[[180,525]],pause:[[180,525],[342,22]]}
  for(const [id,taps] of Object.entries(steps)){
   await p.goto('http://127.0.0.1:'+server.address().port+'/index.html',{waitUntil:'networkidle'})
   const isHome=async pic=>{
    const [r,g,b]=await require('sharp')(pic).extract({left:103,top:526,width:1,height:1}).raw().toBuffer()
    return r>210&&g<165&&b<165
   }
   for(let t=0;t<40&&!await isHome(await p.screenshot());t++)await p.waitForTimeout(200)
   assert(await isHome(await p.screenshot()),id+' boot timeout')
   await p.waitForTimeout(350)
   for(const xy of taps){await p.touchscreen.tap(...xy);await p.waitForTimeout(490)}
   const pic=await p.screenshot({type:'png'})
   assert(pic.length>8000,id+' empty')
   assert.equal(await isHome(pic),id==='home',id+' transition')
   fs.writeFileSync(path.join(out,id+'.png'),pic)
   shots[id]={taps,sha256:hash(pic)}
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'shots.json'),JSON.stringify({viewport,chrome:b.version(),index:hash(fs.readFileSync(path.join(dir,'index.html'))),shots},null,2)+'\n')
 }finally{await b.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()))
