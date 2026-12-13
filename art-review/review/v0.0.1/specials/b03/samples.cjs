'use strict'
const {levels,layout,assert,fs,local,prefix,save,bench}=require('./common.cjs')
const template=fs.readFileSync(local(prefix('B03')+'source/viewer.template.html'),'utf8').replaceAll('\r','')
function emitCues(){
 // Extract only the same offline positioning, rim and stamp functions the trial uses.
 function part(from,to){
  const i=template.indexOf(from),end=template.indexOf(to,i)
  assert(i>=0&&end>i,from);return template.slice(i,end)
 }
 const src=["'use strict'",";(function(root){",bench.guidePath.toString(),
  'function feedback(ctx,o,low){',
  'const reduced={matches:low},win={...o,...o.layout,...o.rack}',
  'const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),smooth=t=>{const q=clamp(t,0,1);return q*q*(3-2*q)}',
  part('function heldPose(','function poseAt('),part('function rim(','function showDrop('),part('function stamp(','function returnToLane('),
  'return {heldPose,rim,stamp}}','root.B03Cues={guidePath,feedback}','})(globalThis)'].join('\n')
 save('cues.js',src+'\n')
}
const samples=[]
for(const level of levels){
 const o=layout(level,0),group='L'+level
 const add=(id,title,data={})=>samples.push({id:group+'-'+id,group,title,level,empty:[],...data})
 add('hero',({1:'教学暂停',2:'东区悬停',56:'鲜活双带'})[level],{hero:true})
 add('stock','库存与来件')
 add('vacant','空柜与空带',{vacant:true})
 for(const [i,t]of o.hits.slice(-3).entries())add(t.id,t.name+'用尽',{empty:[i]})
 add('empty','三种道具用尽',{empty:[0,1,2]})
 add('moving','传送带运行',{live:true,travel:8})
 add('pause','停带待抓取',{live:true})
 add('press','按住播放键',{live:true,press:1})
 add('low','低动效按住',{live:true,low:true,press:1})
 for(const [lane,l]of o.lanes.entries()){
  for(const [index,to]of l.order.entries()){
   const from=o.twin?lane?'下带':'上带':'来件'
   add('hover'+lane+index,from+'悬停 · '+o.rack.labels[to],{event:'hover',live:true,lane,index,to})
  }
 }
 const lane=o.twin?1:0,index=level===1||o.twin?1:0,col=o.lanes[lane].order[index]
 for(const low of [false,true])for(const right of [true,false]){
  const event=right?'correct':level===1?'teach':'wrong',to=event==='wrong'?(col+1)%o.rack.cols:col
  add(event+(low?'Low':''),(low?'低动效 · ':'')+({teach:'教学重试',wrong:'错列提示',correct:'正确松手'})[event],{event,live:true,lane,index,to,low})
 }
}
assert.equal(new Set(samples.map(t=>t.id)).size,samples.length)
module.exports={samples,template,emitCues}
