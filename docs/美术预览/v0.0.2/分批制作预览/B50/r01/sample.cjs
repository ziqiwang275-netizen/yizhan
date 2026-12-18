'use strict'
// 仓库根执行 node <本目录>/sample.cjs <Web Mobile 调试目录> <临时目录>/B50
// 复用 B43 关卡预置及原版取图，将设备与包裹同时分层，保留原位置。
const fs=require('fs'),path=require('path')
const file=path.resolve(__dirname,'../../B43/r01/sample.cjs')
const src=fs.readFileSync(file,'utf8')
const collect=String.raw`
   const pieces=[],devices=[],staff=[]
   const take=(o,node,stored)=>{
     const body=node.children.find(n=>n.name==='rack_shell'||n.name.startsWith('box_'))
     const key=node.children.find(n=>n.name.startsWith('box_'))?.name||'box_'+o.zone+'_0'
     const size=stored?body.getComponent('cc.UITransform').width/k:v.visiblePose(o).size/k
     pieces.push({...pos(node),key,stored,size,kind:o.kind,wrap:!!o.wrapped})
     for(const n of node.children)if(n.name!=='rack_shadow'||!stored)parts.push(n)
   }
   for(const o of g.belt)take(o,v.beltPkgNodes.get(o.id).node,false)
   for(const z of g.zones)for(const o of z.items)take(o,v.zoneViews[z.index].itemNodes.get(o.id).node,true)
   const equip=n=>{
     if(!n.activeInHierarchy)return
     if(n.name==='clerkTag'){staff.push(pos(n));parts.push(n)}
     if(n.name==='beltBg')parts.push(n)
     if(['returnBin','scaleStation'].includes(n.name)){
       devices.push({name:n.name,...rect(n.name==='returnBin'?v.frame.bin:v.frame.station)})
       for(const c of n.children)if(c.name!=='cream')parts.push(c)
     }
     n.children.forEach(equip)
   }
   equip(v.node)
   const rail=v.layout.railHeight/k,centers=v.layout.beltYs.map(y=>y/k)
   const mode=g.stalled?'stop':id===99?'danger':'normal'
`
const source=src.slice(0,src.indexOf(';(async()=>{const b='))
 .replace('zones[zone].items','zones[zone]?.items')
 .replace('walk(v.node)', 'walk(v.node)'+collect)
 .replace('return {theme:g.sortTheme.id','return {staff,devices,rail,centers,mode,pieces,theme:g.sortTheme.id')
 .replace('item(4,\'normal\',.24,0)',"item(4,'overweight',.24,0)")
 .replace("item(5,'normal',.73,1)","item(5,'fragile',.73,1)")
 .replace('const step=teach',`if(id===8){
   g.belt=[item(0,'normal',.24),item(1,'large',.51),item(2,'fragile',.77)]
 }else if(id===78){
   g.belt[1]=item(-1,'return',.48)
   g.belt[3]=item(-1,'vip',.73,1)
 }
 const step=teach`)
 .replace("console.log(key,data.labels,data.pkgs[0],data.step)","console.log(key,data.pieces.length,data.mode)")
 .replace('parts.forEach(n=>n.active=false)','parts.filter(Boolean).forEach(n=>n.active=false)')
const {launch,sample}=new Function('require',source+';return {launch,sample}')(require)
;(async()=>{const b=await launch()
try{for(const [w,h]of [[390,845],[360,640],[430,932],[360,840]])for(const en of [false,true]){
 const ids=[56,33,99,14,51,78,8].filter(id=>!fs.existsSync(path.join(process.argv[3],(en?'en':'zh')+id+'-'+w+'x'+h+'-stage.png')))
 if(ids.length)await sample(b,w,h,en,ids)
}}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

