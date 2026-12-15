'use strict'
const {data,view,frame,assert,save,windows}=require('./render.cjs')
const results={eventWindows:0,normalLowPairs:0,same:0,group:0,rejected:0,stalls:0,bells:0}
async function main(){
 for(const i of windows.keys()){
  for(const r of Object.values(data.cases)){
   for(const [j,c]of (r.events||[]).entries()){
    const v=await view(r.key,i,j),o=v.e.o
    results.eventWindows++
    if(c.same)results.same++
    const state=(ms,opt={})=>Opening.eventPose(c,ms,o,opt)
    assert(!state(599).title);assert(!state(700,{alarm:true}).title);assert(!state(700,{modal:true}).title)
    if(c.kind==='stall'){
     assert(!state(599).stopped);assert(state(600).stopped)
     assert.equal(state(600).p,state(3599).p);assert(!state(3600).stopped);assert(state(3900).p>state(3600).p)
     results.stalls++
    }else if(c.kind==='urge'){
     assert(state(600).locked);assert(!state(c.delay+600).locked)
     assert(state(910).title.startsWith(r.labels[c.z]))
     results.bells++
    }else{
     assert(!state(599).packed)
     if(c.gain){assert(state(600).packed);results.group++}
     else{
      assert(!state(600).packed&&!state(600).title&&!state(1000).title)
      assert(!state(4000).packed);results.rejected++
     }
    }
    const [x,y,w,h]=state(600).rect
    assert(x>o.W*.64&&x+w<=o.W&&y+h<o.work)
    for(const t of [910,...(i===0&&c.same?[590,600,630,1200,3600,4000]:[])]){
     const a=frame(v,t),b=frame(v,t,true)
     assert.equal(a.state.note,null)
     assert.deepEqual(a.state.event,b.state.event);assert.deepEqual(a.state.meter,b.state.meter)
     assert.deepEqual(a.state.stock,b.state.stock)
     assert.equal(a.state.stock.length,c.gain&&t>=600?0:c.stock.flat().length)
     a.width=b.width=1;results.normalLowPairs++
    }
    if(results.eventWindows%32===0)global.gc?.()
   }
  }
 }
 assert.equal(results.eventWindows,1276);assert.equal(results.group,252);assert.equal(results.rejected,504)
 console.log(results)
 save('event-checks.json',JSON.stringify(results,null,2)+'\n')
}
main().catch(e=>{console.error(String(e.stack).slice(-1000));process.exitCode=1})
