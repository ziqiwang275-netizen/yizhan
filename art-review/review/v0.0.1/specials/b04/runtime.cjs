'use strict'
// B11 is the unmodified control. Add visibility gates only at paint boundaries.
const {assert,b11,save,get,json}=require('./common.cjs')
function variant(){
 let code=b11.code.replaceAll('\r','')
 function swap(a,b){
  assert.equal(code.split(a).length,2,a)
  code=code.replace(a,()=>b)
 }
 swap('g.drawImage(plate,0,0,o.W,o.H)','plate(g,true)')
 for(const k of ['id','key'])swap('g.drawImage(im[o.'+k+'],0,0,o.W,o.H)','im[o.'+k+'](g,false)')
 swap('counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)',"if(!im.hide.meter)counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)")
 swap('if(m.moving&&!low){','if(!im.hide.motion&&m.moving&&!low){')
 swap('if(b.used||t<b.born)continue\n  const drag=m.drag','if(im.hide.arrivals||b.used||t<b.born)continue\n  const drag=m.drag')
 swap('for(const e of layout.boxes){','if(!im.hide.receipt)for(const e of layout.boxes){')
 swap('for(const e of layout.tickets){','if(!im.hide.receipt)for(const e of layout.tickets){')
 swap('for(let j=0;j<3;j++)telemetry.particles+=stock','if(!im.hide.stock)for(let j=0;j<3;j++)telemetry.particles+=stock')
 swap('if(latest?.from&&!latest.dismissed','if(!im.hide.notice&&latest?.from&&!latest.dismissed')
 swap('const head=root.MeterFX.draw','const head=im.hide.meter?{}:root.MeterFX.draw')
 swap('stats.held=grip','stats.held=!im.hide.held&&grip')
 for(const [key,call]of Object.entries({held:'dragLayer(g,im,m,t,low)',motion:'root.BeltFX.draw(g,im,',arrivals:'activeItems(g,im,o,q,s,reduced,drag)',stock:'stock(g,im,o,s,reduced)',receipt:'rewards(g,im,o,s,reduced,drag,stats)',dock0:'dock(g,im,o,s)',notice:'info(g,o,s,reduced)'})){
  swap('\n '+call,'\n if(!im.hide.'+key+')'+call)
 }
 const shift='root.ShiftFX.draw(g,im,'
 assert.equal(code.split(shift).length,3)
 return code.replaceAll(shift,'if(!im.hide.actor)'+shift)
}
function engine(code){
 const root={}
 new Function('globalThis','module',code)(root,undefined)
 return root
}
if(require.main===module){
 const code=variant(),m=get('manifest'),fx=engine(code),scenes={}
 const frames={dispatch:1510,refill:1560,many:1140,wrong:1440,lock:1440,cancel:1250,teach:1440,flow:1400,wave:1890,rush:1560,peak:1940,stop:6400,loss:1920}
 for(const [id,ms]of Object.entries(frames)){
  const s=m.tracks[id]||fx.SortFX.scenes[id]
  scenes[id]={title:s.title,ms,duration:s.duration,group:s.scene||'first',steps:s.steps||s.marks}
 }
 json('scenes',scenes);save('effects.js',code)
}
module.exports={engine,variant}
