'use strict'
const Zip=require('jszip'),check=require('./check.cjs')
const {assert,bytes,save,json,get,hash}=require('./common.cjs')
async function main(){
 const d=get('delivery'),p=get('package-check'),raw=bytes(p.name)
 assert.equal(hash(raw),p.sha256)
 const src=await Zip.loadAsync(raw,{checkCRC32:true}),z=new Zip()
 const add=(f,data)=>z.file(f,data,{date:new Date('2026-12-13T00:00:00Z'),compression:/\.(js|html|csv|txt)$/.test(f)?'DEFLATE':'STORE'})
 for(const f of ['effects.js','draw.js','viewer.js','gallery.js','flow.csv','goods.csv',...Object.keys(d.assets)])add(f,await src.file(f).async('nodebuffer'))
 const page=(await src.file('index.html').async('string')).replace(/<footer>.*<\/footer>/,'<footer><span>B06 · 离线预览版</span><a href="flow.csv">90 项复核表</a></footer>')
 assert(!page.includes('proof/'))
 add('index.html',page)
 add('readme.txt','\ufeff完整解压后打开 index.html，选回放与画幅，用时间轴和图层开关复核。母稿、四屏图、视频及预算在完整交付包。未接入游戏。')
 const data=await z.generateAsync({type:'nodebuffer'}),zip=await Zip.loadAsync(data,{checkCRC32:true})
 const run=await check(zip)
 for(const [f,t]of Object.entries(d.assets))assert.equal(hash(await zip.file(f).async('nodebuffer')),t.sha256)
 const name='B06-preview-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),crc:true,run}
 json('preview-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
