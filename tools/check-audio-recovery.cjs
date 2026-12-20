'use strict'
// node tools/check-audio-recovery.cjs <Web Mobile 调试包> [输出 JSON]
// 隔离存档。仅对第 2 关本地音乐的指定请求注入 503 或延迟，使用实际引擎加载器。
const {open}=require('./check-daylight.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')

async function test(browser,mode){
  const p=await open(browser,390,845)
  const wait=ms=>p.waitForTimeout(ms)
  const track=id=>p.waitForFunction(id=>{
    const s=flow.audio.source
    return s.playing && s.clip?.name===id && s.loop && s.volume>.12 && s.currentTime>.05
  },id,{timeout:30000})
  const tap=async i=>{
    const [x,y]=await p.evaluate(i=>{
      const f=flow.frame,r=i<0?f.pause:flow.gameView.pauseOverlay.buttons[i].rect
      return [(r.x+r.w/2)/f.k,(r.y+r.h/2)/f.k]
    },i)
    await p.touchscreen.tap(x,y)
    await wait(250)
  }
  const lifecycle=event=>p.evaluate(e=>cc.game.emit(cc.Game[e]),event)
  let requests=0,blocked=0,offline=true,release
  const gate=new Promise(resolve=>{release=resolve})
  const pattern=mode==='bundle'?'**/assets/musicM02/config.*':'**/assets/musicM02/**/*.mp3'
  try{
    await p.touchscreen.tap(16,100)
    await track('M01')
    await p.waitForFunction(()=>flow.audio.samples.size===49)
    await p.route(pattern,async r=>{
      requests++
      if(mode==='stale')await gate
      else if(offline){
        blocked++
        return r.fulfill({status:503,body:''})
      }
      return r.fallback()
    })
    await p.evaluate(()=>flow.startLevel(2))
    await p.waitForFunction(()=>flow.screen==='game'&&!flow.pending&&flow.gameView.game.level.id===2)
    if(mode==='stale'){
      if (!requests) await p.waitForRequest(pattern)
      await p.evaluate(()=>flow.showHome())
      await track('M01')
      const response=p.waitForResponse(pattern)
      release()
      assert((await response).ok())
      await p.waitForFunction(()=>!!cc.assetManager.getBundle('musicM02').get('M02',cc.AudioClip))
      await wait(350)
      await track('M01')
      assert.equal(requests,1)
    }else{
      await p.waitForFunction(()=>flow.audio.musicRetries===1&&!flow.audio.musicLoading,null,{timeout:20000})
      assert.equal(blocked,4)
      if(mode==='toggle'){
        // 持续故障，自动补试结束后验证没有无限请求。
        await p.waitForFunction(()=>flow.audio.musicRetries===2&&!flow.audio.musicLoading&&
          flow.audio.musicRetryAt===Infinity,null,{timeout:35000})
        assert.equal(blocked,12)
        await wait(4200)
        assert.equal(requests,12)
        await tap(-1)
        await tap(0)
        assert(await p.evaluate(()=>!flow.audio.music&&flow.audio.paused))
        offline=false
        await tap(0)
        assert(await p.evaluate(()=>flow.audio.music&&flow.audio.paused&&!flow.audio.source.playing))
        assert.equal(requests,12)
        await tap(2)
      }else if(mode==='foreground'){
        await lifecycle('EVENT_HIDE')
        offline=false
        await wait(1500)
        assert.equal(requests,4)
        await lifecycle('EVENT_SHOW')
      }else offline=false
      await track('M02')
      assert.equal(requests,blocked+1)
      assert(await p.evaluate(()=>flow.screen==='game'&&flow.gameView.game.level.id===2&&flow.audio.samples.size===49))
    }
    // 浏览器和 Cocos 都会记录注入的请求错误，其他异常仍须失败。
    assert.deepEqual(p.errors.filter(e=>!(blocked && (
      e==='Failed to load resource: the server responded with a status of 503 (Service Unavailable)' ||
      (e.includes('assets/musicM02/') && e.includes('503'))
    ))),[])
    return {mode,blocked,requests,playing:await p.evaluate(()=>flow.audio.source.clip.name)}
  }finally{release();await p.close()}
}

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server','--mute-audio']})
  const results=[]
  try{
    for(const mode of ['clip','bundle','foreground','stale','toggle']){
      const row=await test(browser,mode)
      console.log(row)
      results.push(row)
    }
    if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(results,null,2)+'\n')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
