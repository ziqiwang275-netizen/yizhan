'use strict'
// Local art fixtures only. Adapt the same view objects used by the three standalone viewers.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {canvas,windows}=require('../phase2/offline.cjs')
const first=require('../phase1/build.cjs'),second=require('../phase2/offline.cjs'),third=require('../phase3/offline.cjs')
const api={};vm.runInNewContext(first.code,api)
const ids=['play','five','twin','open','arrival']
const titles=['社区驿站','电商大促','同城鲜活','夜市潮玩','超级云仓']
const local=f=>path.resolve(__dirname,f)
function save(file,buf){
 fs.mkdirSync(path.dirname(local(file)),{recursive:true})
 fs.writeFileSync(local(file),buf)
}
const json=(name,obj)=>save(name,JSON.stringify(obj,null,2)+'\n')
const read=file=>fs.readFileSync(local(file),'utf8').replaceAll('\r','')
const cache=new Map()
function load(f){
 if(!cache.has(f))cache.set(f,loadImage(f.startsWith('data:')?f:first.local(f)))
 return cache.get(f)
}
async function open(win,id){
 if(id==='play'||id==='dispatch'||id==='home'){
  const v=await api.Station.open(first.data,win,id,load)
  return {...v,id,api,theme:'community',peak:3600}
 }
 const who=second.api.ShopReview.scenes[id]?second:third
 return {...await who.open(win,id),api:who.api}
}
function idle(v,g,ms,level=1,low=false,risk=false){
 if(v.theme==='community')return v.draw(g,ms,low,{amount:level,alarm:risk})
 return v.draw(g,ms,{level,low,risk:v.alarm||risk})
}
function top(v,g,ms,k=1){
 if(v.theme==='community')v.api.B12Transom.draw(g,v.o,{ms,amount:k})
 else v.layer.draw(g,ms,k)
}
const app={};vm.runInNewContext(read("director.js"),app)
module.exports={...app.Comparison,open,canvas,windows,local,ids,titles,save,json,read,idle,top,createCanvas}
