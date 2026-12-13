'use strict'
// Run only the art review suites. No Cocos, storage, platform or game build.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process')
const suites={
 B01:['source/check-contact','foundation/source/check','foundation/lighting/source/check'],
 B02:['source/check','source/check-viewer','source/check-native','source/check-press'],
 B03:['source/check','source/check-viewer'],
 B04:['source/check-core','source/check','source/check-viewer','source/check-alignment','buttons/source/check','pressure/source/check','pressure/source/check-viewer','belt/check','seal/check','meter/check-browser'],
 B05:['','special/','stations/','dispatch/','lessons/'].flatMap(p=>[p+'source/check'+(p==='lessons/'?'':'-scenes'),p+'source/check-viewer']),
 B06:['','fresh/market/','night/','mega/','modes/'].flatMap(p=>[p+'source/check-scenes',p+'source/check-viewer']),
 B07:['levels/','dialogs/'].flatMap(p=>[p+'source/check-scenes',p+'source/check-viewer'])
}
const target=path.join(__dirname,'reruns.json')
const result=fs.existsSync(target)?JSON.parse(fs.readFileSync(target,'utf8')):{}
let failed=false
for(const [b,list]of Object.entries(suites)){
 const root=path.resolve(__dirname,'../../../',b,'v0.0.1')
 for(const entry of list){
  const id=b+'/'+entry
  if(process.argv.length>2&&!process.argv.slice(2).some(q=>id.startsWith(q)))continue
  const f=path.join(root,entry+'.cjs')
  const r=spawnSync(process.execPath,[f],{cwd:path.dirname(f).endsWith('source')?path.dirname(path.dirname(f)):path.dirname(f),encoding:'utf8',windowsHide:true,timeout:240000,maxBuffer:6e6})
  const ok=r.status===0
  result[id]={ok,status:r.status}
  if(!ok){failed=true;console.error(id,(r.stderr||r.stdout||String(r.error)).slice(-980))}
  console.log(id,ok?'pass':'failed')
  fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n')
 }
}
if(failed)process.exitCode=1
