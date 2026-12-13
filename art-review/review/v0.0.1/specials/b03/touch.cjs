'use strict'
// Feed the same trial page to the existing offline regression. Inline its image responses only
// for the test: Chromium deliberately blocks canvas reads between different file: URLs.
const {assert,fs,file,local,bytes,get,json,b3}=require('./common.cjs')
async function main(){
 const {assets,trial}=get('delivery'),data={}
 const files=new Set(Object.values(trial).flatMap(v=>v.files))
 for(const f of files){
  const content=fs.readFileSync(local(f))
  assert.equal(assets[f].bytes,content.length)
  data[f]='data:image/'+f.split('.').at(-1)+';base64,'+content.toString('base64')
 }
 const html=bytes('trial.html').toString().replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+fs.readFileSync(file(f),'utf8')+'</script>')
 .replace("const root='../../../../../'",()=> 'const content='+JSON.stringify(data))
 .replace('decode(root+f)','decode(content[f])')
 assert(html.includes('decode(content[f])')&&!html.includes('<script src='))
 const report=await b3('source/check-viewer.cjs')(html)
 assert.equal(report.trials,116)
 json('touch',{mode:'Chrome offline, existing touch tests with embedded B03 texture responses',files:files.size,...report})
}
main().catch(e=>{console.error(e);process.exitCode=1})
