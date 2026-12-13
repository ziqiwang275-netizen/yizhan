'use strict'

// Offline Chrome, 1:1 logical pixels. Read only the rendered game canvas, with no UI overlays.
const {chromium}=require('playwright')
const {loadImage}=require('@napi-rs/canvas')
const {pathToFileURL}=require('node:url')
const {canvas,label,rect,root,path,assert,fs,save}=require('./common.cjs')
const cropW=256, gap=14, left=133, top=85, stride=cropW+gap
const oldPath=path.join(__dirname,'hover-before.png')
const rows=require('./windows.json').filter(o=>o.level===2).map(o=>({
  id:o.id,h:Math.ceil(o.layout.cells[1][0][1]-o.layout.targets[1][1])+7
}))
const total=rows.reduce((h,r)=>h+r.h+gap,0)

async function proof(){
  const old=!fs.existsSync(oldPath)
  const previous=old?null:await loadImage(oldPath)
  const sheet=canvas(old?cropW:left+5*stride,old?total:top+total)
  const g=sheet.getContext('2d')
  if(!old){
    rect(g,0,0,sheet.width,sheet.height,0,'#10272a')
    label(g,'B03   /   指向与松手',19,25,20,'title','#f1fffc','left')
    label(g,'第 2 关看西区   ·   第 1 关看东区   /   四屏局部 1×',sheet.width-17,25,15,'body','#bddbd3','right')
    const caps=['原校样  ·  提前报错','本次  ·  指向西区','松手  ·  放错区','松手  ·  放对区','教学  ·  提示再试']
    caps.forEach((s,i)=>label(g,s,left+i*stride+cropW/2,61,16,'heading',i===0?'#f3c1a1':'#9ee4c6'))
  }
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage({viewport:{width:1120,height:1000},offline:true})
    await page.goto(pathToFileURL(path.join(root,'index.html')).href)
    const wait=(id,level)=>page.waitForSelector('#screen[data-ready=true][data-size="'+id+'"][data-level="'+level+'"]')
    const click=id=>page.click('#'+id)
    await wait('390x845',2)
    await click('view-drag')
    async function move(index){
      const points=await page.evaluate(i=>{
        const lane=win.lanes[0]
        const {x,y,width,height}=frame.getBoundingClientRect()
        const loc=(xx,yy)=>[x+xx*width/win.W,y+yy*height/win.H]
        const [l,t,w,h]=win.cells[1][win.counts[1]]
        return [loc(lane.positions[i]*win.W,lane.cy),loc(l+w/2,t+h*.47)]
      },index)
      await page.mouse.move(...points[0])
      await page.mouse.down()
      await page.mouse.move(...points[1])
      await page.waitForSelector('#screen[data-over="1"]')
      if(!old)await page.waitForFunction(()=>drag&&performance.now()-drag.last>=100)
    }
    let y=0
    for(const {id,h} of rows){
      await click('level-2')
      await click('size-'+id)
      await wait(id,2)
      const shot=async(col,result)=>{
        if(col>=2)await page.waitForFunction(()=>feedback&&performance.now()-feedback.start>=230)
        const {src,actual}=await page.evaluate(({cropW,h})=>{
          const out=document.createElement('canvas')
          out.width=cropW;out.height=h
          const [l,t,w]=win.targets[win.level===1?0:1]
          const x=Math.max(0,Math.round(l+(w-cropW)/2))
          out.getContext('2d').drawImage(ctx.canvas,x*2,(t-4)*2,cropW*2,h*2,0,0,cropW,h)
          return {src:out.toDataURL(),actual:frame.dataset.result}
        },{cropW,h})
        assert.equal(actual,result)
        g.drawImage(await loadImage(src),old?0:left+col*stride,old?y:top+y)
      }
      await move(2)
      if(old){
        await shot(0,'wrong')
        await page.mouse.up()
      }else{
        label(g,id.replace('x',' × '),left/2,top+y+h/2,16,'heading','#f1fffc')
        g.drawImage(previous,0,y,cropW,h,left,top+y,cropW,h)
        await shot(1,'')
        await page.mouse.up()
        await shot(2,'wrong')
        await move(0)
        await page.mouse.up()
        await shot(3,'correct')
        await click('level-1')
        await wait(id,1)
        await move(1)
        await page.mouse.up()
        await shot(4,'teach')
      }
      y+=h+gap
    }
    save(old?'source/hover-before':'drag-feedback',sheet)
    // Read actual 1× browser pixels, including the trial controls and the
    // platform reservation. These are not scaled-down screenshots.
    const sizes=rows.map(({id})=>id.split('x').map(Number))
    const board=canvas(sizes.reduce((a,[w])=>a+w+16,16),1010)
    const topG=board.getContext('2d')
    rect(topG,0,0,board.width,board.height,0,'#10272a')
    let x=16
    for(const [i,[width,height]] of sizes.entries()){
      await page.setViewportSize({width,height})
      await click('tab-sizes')
      await click('size-'+rows[i].id)
      await click('tab-levels')
      await click('level-56')
      await wait(rows[i].id,56)
      await click('tab-guides')
      await page.selectOption('#platform',i%2?'wx':'dy')
      await click('focus')
      await page.waitForSelector('body.immersive #leave')
      const frame=await page.locator('#screen').boundingBox()
      assert.deepEqual(frame,{x:0,y:0,width,height})
      const [fromX,fromY,toX,toY]=await page.evaluate(i=>{
        const lane=win.lanes[1],col=i%2?5:0
        const [l,t,w,h]=slot(col)
        return [win.W*lane.positions[1],lane.cy,l+w*.5,t+h*.5+37]
      },i)
      await page.mouse.move(fromX,fromY);await page.mouse.down()
      await page.mouse.move(toX,toY)
      await page.waitForFunction(()=>drag&&!animation)
      const image=await loadImage(await page.screenshot({type:'png'}))
      assert.equal(image.width,width);assert.equal(image.height,height)
      label(topG,width+' × '+height+'    /    '+(i%2?'最右列':'最左列')+'    ·    1×',x+width/2,32,18,'heading','#f1fffc')
      topG.drawImage(image,x,59);x+=width+16
      await page.keyboard.press('Escape')
      await page.mouse.up();await click('leave')
      await click('tab-trial')
      await click('view-still')
    }
    save('trial',board)
  }finally{await browser.close()}
}
proof().catch(e=>{console.error(e);process.exitCode=1})
