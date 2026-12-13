'use strict'
const {loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const k=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {fs,path,canvas,label,nine,shade,center,im,ink,cocoa}=k
const root=path.resolve(__dirname,'..'),home=path.resolve(root,'../../../B02/v0.0.1')
const windows=require(path.join(home,'source/windows.json'))
const rig=require(path.join(home,'actor/idle.js'))
const save=(file,data)=>fs.writeFileSync(path.join(root,file),data)
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const names=['挑战模式','每日无尽','解压模式','开始分拣']
async function build(){
  await k.load()
  Object.assign(k.definitions,require('../../../../B01/v0.0.1/foundation/source/components.json'))
  for(const s of ['up','down','disabled','pending','selected']){
    const key='secondary_'+s
    im[key]=await loadImage(path.join(k.base,'png',key+'.png'))
  }
  const screens=[],dog={}
  for(const [name,file] of Object.entries(rig.files))dog[name]=await loadImage(path.join(home,'actor',file))
  for(const win of windows){
    const {width:W,height:H0,panel:p,id}=win,s=W/360
    const items=win.targets.slice(0,4).map(({id,name,rect:[x,y,w,h]},i)=>{
      const height=i===3?h:Math.round(52*s)
      return {id,name,x,y:i===3?y:Math.round(y+(h-height)*.58),w,h:height}
    })
    const top=Math.floor(p.signY-(win.short?15:22)*s),H=Math.ceil(p.navY)-top
    const [,startY,,startH]=win.layers.start.rect
    const data={W,H,top,items,start:{y:startY,h:startH},caption:p.descY,id,H0,images:{}}
    async function append(key,c,lossless=true){
      const raw=c.toBuffer?c.toBuffer('image/png'):c
      const bytes=await sharp(raw).resize({width:key==='shop'?W*2:undefined,withoutEnlargement:true}).webp({lossless,quality:93}).toBuffer()
      data.images[key]='data:image/webp;base64,'+bytes.toString('base64')
    }
    // HOME-08 shares the front sheet with the counter props. Keep only the
    // props, so neither the wallet shadow nor a sliver of a mode card leaks in.
    const [back,leaf,front]=await Promise.all(['back','leaf','front'].map(k=>loadImage(path.join(home,win.layers[k].src))))
    const shop=canvas(W*3,H*3,g=>{
      g.translate(0,-top*3)
      g.drawImage(back,0,0)
      g.drawImage(leaf,0,0)
      g.save();g.scale(3,3);rig.draw(g,dog,...win.actor,0);g.restore()
      const start=Math.round(p.signY*3),end=Math.round((p.cardY-7*s)*3)
      g.drawImage(front,0,start,W*3,end-start,0,start,W*3,end-start)
    })
    await append('shop',shop,false)
    await append('start',fs.readFileSync(path.join(home,win.layers.start.src)))
    function button(i,state,layer){
      const {x,y,w,h}=items[i],main=i===3
      const selected=state==='selected',pending=state==='pending',disabled=state==='disabled',down=state==='down'
      const text=main?(pending?'准备中':'未开放'):names[i]
      const key=selected?'check':pending?'waiting':disabled?'lock':null
      const size=(main?22:15.5)*s
      const bw=w,bh=h
      const art=canvas(bw*3,bh*3,(g,c)=>{
        g.scale(3,3);nine(g,'secondary_'+state,0,0,c.width/3,c.height/3,bh/192)
      })
      return canvas(main?W*3:3*(w+12),main?startH*3:3*(h+12),(g,c)=>{
        g.scale(3,3)
        const cx=c.width/6,cy=main?y-startY+h*.5:c.height/6
        if(!layer||layer==='face')shade(g,down?1.2:2.6,down?.6:1.6,()=>center(g,art,cx,cy,bw,bh),'#713e2677')
        if(layer==='face')return
        const ty=cy+(disabled?.014:down?-.026:-.053)*bh
        const tx=cx+(key?size*.68:0)-(pending&&main?size*.64:0)
        const length=label(g,text,tx,ty,size,'action',ink,'center',bw-(key?1.42*size:0)-8)
        if(layer==='tick')g.clearRect(0,0,c.width/3,c.height/3)
        if(key)center(g,im[key],tx-length/2-size*.79,ty,size*1.14)
      })
    }
    for(const [key,state] of [['mint','up'],['mintDown','down'],['gold','selected']]){
      await append(key,button(0,state,'face'))
    }
    for(let i=0;i<3;i++){
      await append('word'+i,button(i,'up','word'))
      await append('tick'+i,button(i,'selected','tick'))
      const captions=['10 章 99 关  ·  片区与品类分拣  ·  7 大装置','每日无尽爆单  ·  超级云仓年货潮','无关卡  ·  不计时  ·  不会失败  ·  3 档节奏']
      await append('caption'+i,canvas(W*3,66,g=>{
        g.scale(3,3);label(g,captions[i],W/2,11,12.8*s,'body',cocoa,'center',W-20*s)
      }))
    }
    for(const state of ['pending','disabled']){
      await append(state+'Big',button(3,state))
      for(let i=0;i<3;i++)await append(state+'Small'+i,button(i,state))
    }
    screens.push(data)
  }
  save('source/windows.json',JSON.stringify(screens.map(({images,...v})=>v),null,2)+'\n')
  save('index.html',read('page.html').replace('__DATA__',()=>JSON.stringify(screens)).replace('__CODE__',()=>read('motion.js')+'\n'+read('view.js')))
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
module.exports={root,save,windows}
