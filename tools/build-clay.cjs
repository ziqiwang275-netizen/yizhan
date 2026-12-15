'use strict'
// Offline exporter. The shipped game reads native SpriteFrames, never a browser or review script.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const sharp=require('sharp'),{chromium}=require('playwright')
const root=path.resolve(__dirname,'..'),special=path.join(root,'art-review/review/v0.0.1/specials')
const dir=path.join(root,'assets/resources/clay')
async function main(){
 const service=spawn(process.execPath,['server.cjs','127.0.0.1','8197'],{cwd:path.join(special,'full'),windowsHide:true})
 let browser
 try{
  browser=await chromium.launch({channel:'chrome'})
  const p=await browser.newPage({viewport:{width:390,height:845}})
  p.on('pageerror',err=>console.error(err))
  await p.route('**/live.js',async route=>{
   const res=await route.fetch()
   await route.fulfill({response:res,body:(await res.text()).replace('document.fonts.load(',`window.exporter={start,save,get page(){return loading?null:v}};document.fonts.load(`)})
  })
  // Split the original animated character at its authored drawing boundaries.
  await p.route('**/b16/home.js',async route=>{
   const res=await route.fetch()
   let src=await res.text()
   for(const [marker,layer]of [['g.translate(x,y)\n    g.scale(width/1000','body'],['g.translate(0,-14*b','head'],['eye(g,a.eye_l','eyes'],['// A small rock around','parcel'],['g.drawImage(a.parcel,316,522,368,368)','parcel'],['rotate(g,392,766','left'],['rotate(g,894,763','right'],['cuffs(g,a)\n    g.restore()','cuffs']]){
    if(!src.includes(marker))throw Error(marker)
    src=src.replace(marker,"globalThis.dogPart='"+layer+"';"+marker)
   }
   await route.fulfill({response:res,body:src})
  })
  await p.waitForTimeout(650)
  if(service.exitCode!=null)throw Error('Review service not available')
  await p.goto('http://127.0.0.1:8197/')
  await p.waitForFunction(()=>window.exporter?.page)
  const groups=await p.evaluate(async()=>{
   const groups={},home=exporter.page
   function canvas(w,h){return Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)})}
   function add(group,key,img,width,rect){
    if(!img)throw Error('Missing '+group+'/'+key)
    const [x,y,w,h]=rect||[0,0,img.width,img.height]
    const c=canvas(width,width*h/w),ctx=c.getContext('2d')
    ctx.imageSmoothingQuality='high';ctx.drawImage(img,x,y,w,h,0,0,c.width,c.height)
    ;(groups[group]??=[]).push({key,w:c.width,h:c.height,src:c.toDataURL().split(',')[1]})
   }
   async function load(url){const i=new Image();i.src=url;await i.decode();return i}
   const original=AchaiIdle.draw
   const g=canvas(780,1690).getContext('2d'),order=['shop','counter','base','leaf','flowers','tape']
   g.drawImage=(img,x,y,w,h)=>add('home',order.shift(),img,w,[x,y,w,h])
   AchaiIdle.draw=(_,images)=>{
    for(const layer of ['body','head','eyes','parcel','left','right','cuffs']){
     const c=canvas(440,396),ctx=c.getContext('2d')
     for(const fn of ['drawImage','fill','stroke','fillRect']){
      const draw=ctx[fn].bind(ctx)
      ctx[fn]=(...args)=>{if(window.dogPart===layer)draw(...args)}
     }
     original(ctx,images,0,0,440,0,true)
     add('home','dog_'+layer,c,440)
    }
   }
   home.home.draw(g,0,true,new Map());AchaiIdle.draw=original
   for(const [k,img]of Object.entries(home.icons))add('common',k,img,98)
   for(const k of ['coral','oat','mint','biscuit','paper','sky','teal','cream','apricot','brass','pin','vermilion','jade','wine']){
    const material=home.parts[k]||await load('../b16/parts/'+k+'.png')
    add('common',k,material,material.width)
   }
   const route=Object.assign({},...Object.values(Routes17.M.routes).map(r=>r.ui))
   for(const k of ['shelf','conveyor','scanner','packTable','clerk','basket'])add('common',k,await load('../../../../../'+route[k]),112)
   for(const k of ['S','A','B','C','bronze','silver','gold','platinum','legend','mild']){
    const ref=Routes17.Q.inputs['results/'+k]
    add('common','grade_'+k,await load('../../../../../'+ref.file),k.length===1?208:140,ref.src)
   }
   for(const item of Engine.CODEX_ENTRIES){
    const folder='../../../../B08/v0.0.1/book/'
    for(const k of ['card','lock'])add('book',k+'_'+item.id,await load(folder+k+'/'+item.id+'.png'),k==='card'?145:86)
   }
   for(let i=1;i<=99;i++)exporter.save.records[i]={grade:'S',stars:3,bestScore:1}
   const themes=new Map()
   for(const l of Engine.LEVELS)themes.set(l.sortTheme,l.id)
   for(const [topic,n]of themes){
    exporter.start('challenge',n)
    while(!exporter.page)await new Promise(r=>setTimeout(r,15))
    const {parts,art}=exporter.page,{e,files,im,r}=art
    if(r.topic!==topic)throw Error(topic)
    for(const part of e.parts){
     if(!/^(window|transom|worktop|canopy|lantern|frame|wheel|arm|display|baskets|tape|stamp)$/.test(part.role))continue
     add(topic,part.role,files[part.file],Math.round(part.dst[2]*1.65),part.src)
    }
    const theme=Engine.getSortTheme(topic)
    const count=Math.max(...Engine.LEVELS.filter(l=>l.sortTheme===topic).map(l=>l.zones),...Engine.DAILY_THEMES.filter(t=>t.sortTheme===topic).map(t=>t.zones))
    for(let z=0;z<count;z++){
     const m=theme.subItemMode?theme.zones[z].items.length:1
     for(let j=0;j<m;j++){
      const key=SortMotion.key(r,theme.subItemMode?4*z+j:z)
      add(topic,'box_'+z+'_'+j,im[key],138)
     }
    }
    if(topic==='region'){
     for(const k of ['well','breath','clear','helper'])add('common',k,parts[k],148)
     for(const k of ['meterPause','beltWheel','beltTread','beltArrow','seal_body','seal_flap','seal_tape','seal_label','seal_handle','seal_block','seal_ink','contact','lock','crVIP','weighHeavy','weighDeck','weighPan','weighDial','weighHand','rtnBed','rtnLid','rtnMail','rushBolt','fragGuard','scanBase','scanCover','scanBeam','bigClasp','crewHull','crewBlade']){
      const wide=['weighDeck','rtnBed','rtnLid'].includes(k)
      add('common',k,im[k],Math.min(im[k].width,wide?344:152))
     }
     for(const k of ['rtnFace','rtnArrow','rtnCheck','crewRim','crewPin']){
      add('common',k,im[k],Math.min(im[k].width,k==='rtnFace'?344:80))
     }
    }
   }
   return groups
  })
  fs.mkdirSync(dir,{recursive:true})
  const frames={},outputs=[]
  for(const [group,list]of Object.entries(groups)){
   const placed=[],table=frames[group]={},width=group==='home'?1152:1024
   let bottom=2
   const strips=[],pieces=[]
   for(const piece of list){
    let img=sharp(Buffer.from(piece.src,'base64')),w=piece.w,h=piece.h,dx=0,dy=0
    if(piece.key.startsWith('dog_')){
     const {data,info}=await img.trim({threshold:1}).png().toBuffer({resolveWithObject:true})
     img=sharp(data);w=info.width;h=info.height;dx=-info.trimOffsetLeft;dy=-info.trimOffsetTop
     if(w===piece.w&&h===piece.h)throw Error('Empty layer '+piece.key)
    }
    pieces.push({key:piece.key,img,w,h,dx,dy})
   }
   // Pack the tallest trimmed sprites first, so short parts can fill the gaps.
   for(const piece of pieces.sort((a,b)=>b.h-a.h)){
    const {img,w,h,dx,dy}=piece
    if(w>width-4)throw Error(piece.key)
    let strip=strips.find(s=>s.h>=h&&s.x+w<=width-2)
    if(!strip){strip={x:2,y:bottom,h};strips.push(strip);bottom+=h+4}
    const {x,y}=strip
    table[piece.key]=[x,y,w,h,dx,dy]
    placed.push({input:await img.png().toBuffer(),left:x,top:y})
    strip.x+=w+4
   }
   const height=bottom-2
   if(height>2048)throw Error(group+' height '+height)
   const out=await sharp({create:{width,height,channels:4,background:'#00000000'}}).composite(placed).png({compressionLevel:9}).toBuffer()
   outputs.push([group,out])
   console.log(group,list.length,width,height,out.length)
  }
  for(const [group,out]of outputs)fs.writeFileSync(path.join(dir,group+'.png'),out)
  fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames,null,1)+'\n')
  fs.copyFileSync(path.join(special,'b22/yizhan-round.ttf'),path.join(dir,'round.ttf'))
  fs.copyFileSync(path.join(special,'b22/OFL.txt'),path.join(dir,'OFL.txt'))
 }finally{await browser?.close();service.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
