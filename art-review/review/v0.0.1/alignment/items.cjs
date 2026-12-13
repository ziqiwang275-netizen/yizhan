'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {root,csv,out}=require('./measure.cjs')
const input=fs.readFileSync(path.join(root,'docs/美术重制资源清单_v0.0.1.csv'),'utf8').trim().split(/\r?\n/)
const data=input.slice(1).map(s=>s.slice(1,-1).split('","').map(x=>x.replaceAll('""','"')))
assert(data.length===233&&data.every(r=>r.length===13))
const tasks=data.filter(r=>r[9]==='本轮'&&r[10]!=='未制作')
const manifest=Object.assign({},...['home','play','motion','fragile','special','stations','dispatch','promo','fresh','night','mega','modes','levels','dialogs','results','station','catalog','book'].map(k=>require('./'+k+'.json')))
assert.deepEqual(Object.keys(manifest).sort(),tasks.map(r=>r[0]).sort())
const table=[['编号','批次','资源名称','当前制作状态','校对内容','处理记录','证据（仓库相对路径）','源稿']]
const md=['# 逐项校对记录','',
 '2026-12-12 · [返回本轮结论](README.md) · [筛选表](items.csv) · [文件像素和透明边距](files.csv) · [逻辑热区](targets.csv) · [包裹与货架](parcels.csv)','',
 '每行对应主清单一项。默认尺寸单位为手机逻辑像素，母版、导出、画布与纹理使用文件像素。制作状态沿用清单，含待评配套件的两项单独注明。校对范围限独立预览。']
let prev
for(const r of tasks){
 const [id,b,,name]=r,[review,action,proof]=manifest[id]
 for(const f of [proof,r[11]])assert(fs.statSync(path.join(root,f)).size>0,f)
 if(prev!==b){
  md.push('','## '+b,'','| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |','|---|---|---|---|')
  prev=b
 }
 const issue=['BASE-05','BASE-12'].includes(id)?'，仅配套件':''
 md.push('| '+id+' · ['+name+'](../../../../'+r[11]+')<br>'+r[10]+issue+' | '+review+' | '+action+' | [查看](../../../../'+proof+') |')
 table.push([id,b,name,r[10]+issue,review,action,proof,r[11]])
}
out('items.md',md.join('\n')+'\n');csv('items.csv',table)
console.log('reviewed',tasks.length,'of',data.filter(r=>r[9]==='本轮').length)

