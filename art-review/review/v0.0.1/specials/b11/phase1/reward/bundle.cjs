'use strict'
// Load B08 in a private namespace. Pass the same painter a local button delegate
// without editing the source or replacing another preview's global objects.
const path=require('node:path'),fs=require('node:fs')
const source=path.resolve(__dirname,'../../../../../../B08/v0.0.1/station/source')
const read=f=>fs.readFileSync(path.join(source,f),'utf8')
const kit=require(path.join(source,'desk.js'))
const buttonIcons='../../../../B01/v0.0.1/foundation/icons/png/'
const files={...kit.files,wait:buttonIcons+'waiting.png',lock:buttonIcons+'lock.png'}
const images={}
for(const k of Object.keys(files)){
 if(!/^(st|task$|cup$|calendar$|flame$|check$|claim$|dot$|progress_|wait$|lock$)/.test(k)||k==='star')continue
 images[k]=path.relative(path.dirname(__dirname),path.resolve(source,files[k])).split(path.sep).join('/')
}
const data={D:require(path.join(source,'data.json')),layouts:require(path.join(source,'layouts.json')),images}
const scripts=[[
 "'use strict'",
 "const kit={}",
 ";(function(globalThis){",read('chrome.js'),"})(kit)",
 "const chrome=kit.StationChrome",
 "kit.StationChrome={...chrome,button(g,im,...args){return im.paintButton(g,...args)}}",
 ";(function(globalThis){",read('desk.js'),"})(kit)",
 "globalThis.B11RewardArt={chrome,desk:kit.StationDesk}"
].join('\n'),fs.readFileSync(path.join(__dirname,'reward.js'),'utf8')]
module.exports={scripts,data}
