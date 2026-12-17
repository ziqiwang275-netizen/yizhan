'use strict'
// Offline exporter. The shipped game reads native SpriteFrames, never a browser or review script.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const sharp=require('sharp')
const root=path.resolve(__dirname,'..'),special=path.join(root,'art-review/review/v0.0.1/specials')
const {dir,atlasPath}=require('./clay-paths.cjs')
// B30 沿用原图集坐标。在基础件右侧追加独立木料、分类图形和挂牌，避免重复导出时扩宽。
async function rackParts(table,pixels,width,height){
 const atlasW=width+196, out=Buffer.alloc(atlasW*height*4)
 for(let row=0;row<height;row++)pixels.copy(out,row*atlasW*4,row*width*4,(row+1)*width*4)
 async function part(key,batch,file,x,y,w,h,crop){
  const src=sharp(path.join(root,'art-review',batch,'v0.0.1',file+'.png'))
  if(crop)src.extract({left:crop[0],top:crop[1],width:crop[2],height:crop[3]})
  const result=await src.resize(w,h,{fit:crop?'fill':'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  w=result.info.width;h=result.info.height;x+=width+2
  if(y+h>height-2||x+w>atlasW-2)throw Error('Invalid rack frame '+key)
  for(let i=0;i<h;i++)result.data.copy(out,((y+i)*atlasW+x)*4,i*w*4,(i+1)*w*4)
  table['rack_'+key]=[x,y,w,h,0,0]
 }
 await part('back','B01','png/shelf',0,2,192,132,[115,120,339,232])
 await part('board','B01','png/shelf',0,138,192,28,[105,365,365,62])
 await part('post','B01','png/shelf',0,170,26,172,[487,118,56,273])
 await part('crown','B05','crown/parts/crown',32,170,86,80)
 await part('rivet','B01','foundation/png/rivet',124,170,48,48)
 await part('check','B01','foundation/icons/png/check',124,224,56,56)
 await part('shadow','B01','png/parts/box_shadow',32,286,152,54)
 for(const [i,color] of ['peach','blue','wheat','lavender','pea','almond'].entries()){
  await part('plaque'+i,'B03','shelf/png/plaque_'+color,0,346+i*78,192,74)
 }
 let i=0
 for(const [folder,names] of [
   ['goods','beauty food digital clothing gift'],['fresh/market/signs','chilled sip kit floral oven hot'],
   ['night/signs','wear tunes play pets'],['mega/signs','meal bookpen']
 ]){
  for(const name of names.split(' ')){
   await part(name,'B06',folder+'/png/'+name,i%2*98,816+Math.floor(i/2)*98,94,94)
   i++
  }
 }
 await part('shell','B05','large/parts/shell',0,1698,112,100)
 for(let i=0;i<3;i++)await part('face'+i,'B05','large/parts/face_'+i,116,1698+64*i,72,60)
 return sharp(out,{raw:{width:atlasW,height,channels:4}}).png({compressionLevel:9}).toBuffer()
}

// B32 增量固定在公共图集末行。原有图块保留坐标，重导先按旧行起点截断。
async function parcelParts(table,common){
 const pieces=[
  ['straps','B05','large/parts/straps',146,132],
  ['sleeve','B05','fragile/parts/sleeve_ready',146,132],
  ['guard','B05','weigh/parts/guard',146,132],
  ['covered','B05','scan/png/covered',146,132],
  ['cup','B05','fragile/parts/cup',64,64],
  ['tag','B05','crew/png/tag',88,88],
  ['hand','B03','props/hand',96,112],
  ['desk','B03','actor/desk_left',144,136],
  ['video','B01','foundation/icons/png/video',64,64]
 ]
 const src=sharp(common),meta=await src.metadata()
 const width=meta.width,top=table.pkg_straps?table.pkg_straps[1]:meta.height+2
 const height=top+138
 if(height>2048)throw Error('B32 atlas height '+height)
 const pixels=Buffer.alloc(width*height*4)
 const base=await src.extract({left:0,top:0,width,height:top-2}).ensureAlpha().raw().toBuffer()
 base.copy(pixels)
 let x=2
 for(const [key,batch,file,w,h] of pieces){
  const art=path.join(root,'art-review',batch,'v0.0.1',file+'.png')
  const {data,info}=await sharp(art).resize(w,h,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(x+info.width>width-2)throw Error('B32 atlas width '+key)
  const stride=info.width*4
  for(let i=0;i<info.height;i++)data.copy(pixels,((top+i)*width+x)*4,i*stride,(i+1)*stride)
  table['pkg_'+key]=[x,top,info.width,info.height,0,0]
  x+=info.width+4
 }
 return sharp(pixels,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer()
}

// 基础件单独占一行，重导时替换这一行。原有分件的坐标和像素保持不变。
async function foundation(frames,common){
 const source=path.join(root,'art-review/B01/v0.0.1')
 const parts=[
  ['startCap','mobile/parts/button.png',678,214],
  ['play','png/parts/play.png',60,60],
  ...['prev','next','back'].map(key=>[key,'foundation/icons/png/'+key+'.png',76,76])
 ]
 const table=frames.common
 const previousRack=table.rack_back
 for(const key of Object.keys(table))if(key.startsWith('rack_')||key.startsWith('pkg_'))delete table[key]
 for(const [key] of parts)delete table[key]
 const y=Math.max(...Object.values(table).map(([,top,,h])=>top+h))+4
 const height=y+Math.max(...parts.map(([, , ,h])=>h))+2
 const original=sharp(common)
 if(previousRack)original.extract({left:0,top:0,width:previousRack[0]-2,height:(await original.metadata()).height})
 const {data,info:{width,height:originalHeight}}=await original.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(height>2048||originalHeight<y-2)throw Error('Invalid common atlas height')
 const pixels=Buffer.alloc(width*height*4)
 data.copy(pixels,0,0,(y-2)*width*4)
 let x=2
 for(const [key,file,w,h] of parts){
  if(x+w>width-2)throw Error('Not enough room for '+key)
  const piece=await sharp(path.join(source,file)).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  for(let row=0;row<h;row++)piece.copy(pixels,((y+row)*width+x)*4,row*w*4,(row+1)*w*4)
  table[key]=[x,y,w,h,0,0]
  x+=w+4
 }
 const fontDir=path.join(root,'docs/美术预览/v0.0.2/分批制作预览/B27/r01')
 const font=fs.readFileSync(path.join(fontDir,'yizhan-round-b27.ttf'))
 const spec=JSON.parse(fs.readFileSync(path.join(fontDir,'typeface.json'),'utf8'))
 if(require('node:crypto').createHash('sha256').update(font).digest('hex')!==spec.sha256)throw Error('B27 font hash mismatch')
 const license=fs.readFileSync(path.join(fontDir,'OFL.txt'))
 const png=await parcelParts(table,await rackParts(table,pixels,width,height))
 fs.writeFileSync(atlasPath('common'),png)
 fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames,null,1)+'\n')
 fs.writeFileSync(path.join(dir,'round.ttf'),font)
 fs.writeFileSync(path.join(dir,'OFL.txt'),license)
 console.log('foundation + rack',width+196,height,png.length,font.length)
}

// 首页保留跨场景复用的角色和台面分件，整张旧店面改成可随安全区定位的独立图层。
async function storefront(frames,atlas){
 const parts=[]
 const old=frames.home
 for(const [key,[left,top,width,height,dx,dy]] of Object.entries(old)){
  if(!key.startsWith('dog_')&&!['base','leaf','flowers','tape'].includes(key))continue
  const input=await sharp(atlas).extract({left,top,width,height}).png().toBuffer()
  parts.push({key,input,width,height,dx,dy})
  // 旧图集的卷尾和围裙在同一层。首页沿围裙左边界拆开，原画布偏移不变。
  if(key==='dog_body'){
   const pixels=await sharp(input).ensureAlpha().raw().toBuffer()
   const tail=Buffer.from(pixels)
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=(y*width+x)*4+3
    if(y>=60 && x<Math.min(50+(y-60)*.31,57))pixels[a]=0
    else tail[a]=0
   }
   const raw={width,height,channels:4}
   parts.push({key:'coat',input:await sharp(pixels,{raw}).png().toBuffer(),width,height,dx,dy})
   const crop={left:0,top:60,width:57,height:90}
   const part=await sharp(tail,{raw}).extract(crop).png().toBuffer()
   parts.push({key:'tail',input:part,width:crop.width,height:crop.height,dx,dy:dy+60})
  }
 }
 const art=(batch,file)=>path.join(root,'art-review',batch,'v0.0.1',file)
 async function add(key,file,width){
  const {data,info}=await sharp(file).resize({width}).ensureAlpha().png().toBuffer({resolveWithObject:true})
  parts.push({key,input:data,width:info.width,height:info.height,dx:0,dy:0})
 }
 await add('street',art('B02','scene/street.webp'),640)
 for(const [key,w] of Object.entries({stockroom:646,sign:700,canopy:678,van:166,vine:166})){
  await add(key,art('B02','scene/'+key+'.png'),w)
 }
 for(const [key,w] of Object.entries({parcel_wings:184,pill:252,dot:42})){
  await add(key,art('B01','foundation/png/'+key+'.png'),w)
 }
 for(const key of ['counter','counter_top','counter_lip']){
  await add(key,art('B01','foundation/lighting/png/'+key+'.png'),780)
 }
 for(const [key,w] of [['head',293],['ear',100]]){
  await add(key,art('B02','actor/parts/'+key+'.png'),w)
 }
 const {tile}=require('../art-review/shared/v0.0.1/clay.cjs')
 for(const tone of ['gold','sky','mint']){
  await add('mode_'+tone,tile(tone,110,90,20).toBuffer('image/png'),218)
 }
 // 以已有图块的右边界为候选位置，在空闲的最低一行排入，保留四像素间隔。
 const width=1440,placed=[],table={}
 let height=0
 for(const p of parts.sort((a,b)=>b.height-a.height)){
  let x=0,y=Infinity
  for(const left of [2,...placed.map(r=>r.left+r.width+4)]){
   if(left+p.width>width-2)continue
   let top=2
   for(const r of placed){
    if(left<r.left+r.width+4&&left+p.width+4>r.left)top=Math.max(top,r.top+r.height+4)
   }
   if(top<y){x=left;y=top}
  }
  height=Math.max(height,y+p.height+2)
  if(height>2048)throw Error('Home atlas overflow: '+p.key)
  table[p.key]=[x,y,p.width,p.height,p.dx,p.dy]
  placed.push({...p,left:x,top:y})
 }
 const pixels=Buffer.alloc(width*height*4)
 for(const {left,top,input,width:w,height:h} of placed){
  const rgba=await sharp(input).ensureAlpha().raw().toBuffer()
  for(let j=0;j<h;j++)rgba.copy(pixels,((top+j)*width+left)*4,j*w*4,(j+1)*w*4)
 }
 const image=await sharp(pixels,{raw:{width,height,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
 frames.home=table
 console.log('home',parts.length,width,height,image.length)
 return image
}

async function main(){
 if(process.argv.includes('--packages')||process.argv.includes('--home')){
  const packages=process.argv.includes('--packages')
  const frames=JSON.parse(fs.readFileSync(path.join(dir,'frames.json'),'utf8'))
  const file=atlasPath(packages?'common':'home')
  const png=packages?await parcelParts(frames.common,file):await storefront(frames,file)
  fs.writeFileSync(file,png)
  fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames,null,1)+'\n')
  return require('./build-batch-tiles.cjs')()
 }
 if(process.argv.includes('--foundation')){
  const frames=JSON.parse(fs.readFileSync(path.join(dir,'frames.json'),'utf8'))
  await foundation(frames,atlasPath('common'))
  return require('./build-batch-tiles.cjs')()
 }
 const {chromium}=require('playwright')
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
  const packed=new Map(outputs)
  packed.set('home',await storefront(frames,packed.get('home')))
  await require('./build-actor.cjs')(frames)
  await require('./build-tickets.cjs')(frames)
  await require('./build-daylight.cjs')(frames,packed)
  await foundation(frames,packed.get('common'))
  packed.delete('common')
  for(const [group,out]of packed)fs.writeFileSync(atlasPath(group),out)
  await require('./build-batch-tiles.cjs')()
 }finally{await browser?.close();service.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
