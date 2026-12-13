// Compare B02's published 1x artwork and 3x number layers with the pre-B10 proof.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {loadImage}=require('@napi-rs/canvas'),{PNG}=require('pngjs')
const {canvas,label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const home=path.resolve(__dirname,'../../../../B02/v0.0.1')
const before=require('./before/windows.json'),after=require(path.join(home,'source/windows.json'))
const read=f=>PNG.sync.read(fs.readFileSync(f))
const round=n=>+n.toFixed(2)
function metrics({panel:p,wx,dy}){
 return {top:round(p.top),height:round(p.currencyH),wxGap:round(p.top-wx[1]-wx[3]),
 dyGap:round(p.top-dy[1]-dy[3]),gapToSignPlate:round(p.signY-p.top-p.currencyH)}
}
function comparePixels(old,w,file,previous){
 const a=read(previous),b=read(file),stride=w.width*4,s=w.width/360
 assert.deepEqual([a.width,a.height,b.width,b.height],[w.width,w.height,w.width,w.height])
 const changed=[]
 for(let y=0;y<w.height;y++){
 const offset=y*stride
 if(!a.data.subarray(offset,offset+stride).equals(b.data.subarray(offset,offset+stride)))changed.push(y)
 }
 if(w.panel.top===old.panel.top)assert.equal(changed.length,0)
 else {
 assert(changed.length>0)
 assert(changed[0]>=Math.floor(old.panel.top-4*s))
 assert(changed.at(-1)<Math.ceil(w.panel.top+w.panel.currencyH+8*s))
 }
 return changed.length?[changed[0],changed.at(-1)]:[]
}
// All solid digit pixels have to fit the cream plates. Exclude the footer counters.
function digits(w,state){
 const {data,width}=read(path.join(home,w.layers[state].src)),s=w.width/360
 assert.equal(width,3*w.width)
 const groups=[[16,128],[143,237],[245,339]].map(([l,r])=>({l:l*s,r:r*s,count:0}))
 let clearance=Infinity
 for(let y=0;y<3*w.panel.signY;y++)for(let x=0;x<width;x++){
 if(data[4*(y*width+x)+3]<128)continue
 const item=groups.find(g=>x>=g.l*3 && x+1<=g.r*3)
 assert(item,w.id+' '+state+' digit crosses plate')
 item.count++
 clearance=Math.min(clearance,y/3-w.panel.top,w.panel.top+w.panel.currencyH-(y+1)/3)
 }
 assert(groups.every(g=>g.count>0) && clearance>=2,w.id+' '+state+' truncated digits')
 return round(clearance)
}
async function main(){
 assert.equal(before.length,4)
 assert.deepEqual(after.map(w=>w.id),before.map(w=>w.id))
 const board=canvas(1640,811),g=board.getContext('2d'),report=[]
 rect(g,0,0,board.width,board.height,0,'#183d38')
 label(g,'驿站不慌    /    首页资源栏',20,34,24,'title','#fff8e8','left')
 label(g,'B10   ·   原大局部    /    叠加下沿较低的抖音模拟菜单，间距量至底板上沿',1620,34,16,'body','#d3f7ea','right')
 let x=20
 for(const [i,w] of after.entries()){
 const old=before[i],width=w.width,id=w.id
 for(const key of ['wx','dy','inset','bottom','actor','targets'])assert.deepEqual(w[key],old[key],id+' '+key)
 for(const key of Object.keys(old.panel))if(!['top','currencyH'].includes(key))assert.equal(w.panel[key],old.panel[key],id+' '+key)
 const a=metrics(old),b=metrics(w)
 assert(Math.min(b.wxGap,b.dyGap)>=8)
 const oldPng=path.join(__dirname,'before',id+'.png'),current=path.join(home,'screens',id+'.png')
 const changedRows={normal:comparePixels(old,w,current,oldPng)}
 if(w.short)for(const name of ['large.png','zero.png']){
 changedRows[name]=comparePixels(old,w,path.join(home,'states',name),path.join(__dirname,'before',name))
 }
 const digitClearance=Object.fromEntries(['normal','zero','large'].map(state=>[state,digits(w,state)]))
 report.push({id,before:a,after:b,unchangedTargets:w.targets.length,changedRows,minDigitVerticalClearance:digitClearance})
 for(const [file,y,title,m,color] of [[oldPng,95,'修前',a,'#ffcca5'],[current,406,'修后',b,'#99f3d4']]){
 label(g,width+' × '+w.height,x,y-22,17,'heading','#ffffff','left')
 label(g,title+'    '+m.dyGap+' px',x+width,y-22,17,'heading',color,'right')
 g.drawImage(await loadImage(file),0,0,width,266,x,y,width,266)
 const [u,v,r,h]=w.dy
 rect(g,x+u,y+v,r,h,18,'#201008bb')
 label(g,'抖音占位',x+u+r/2,y+v+h/2,13,'body','#ffffff')
 }
 label(g,'大数灰阶   /   999999  ·  99999  ·  297',x,698,16,'heading','#d3f7ea','left')
 const crop=canvas(width*3,204),c=crop.getContext('2d')
 for(const key of ['back','leaf','front','large'])c.drawImage(await loadImage(path.join(home,w.layers[key].src)),0,-Math.round((w.panel.top-20)*3))
 g.filter='grayscale(1)'
 g.drawImage(crop,x,723,width,68)
 g.filter='none'
 x+=width+20
 }
 fs.writeFileSync(path.join(__dirname,'comparison.png'),board.toBuffer('image/png'))
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log('B10 Home',report.map(r=>[r.id,r.before.dyGap,r.after.dyGap]))
}
main().catch(e=>{console.error(e);process.exitCode=1})
