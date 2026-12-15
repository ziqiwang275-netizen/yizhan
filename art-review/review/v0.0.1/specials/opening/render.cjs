'use strict'
const {fs,path,assert,local,windows}=require('../b13/phase3/source.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
require('./gallery.js');require('./painters.js');require('./opening.js')
const data=OpeningData,files={},root=__dirname
const file=f=>path.resolve(root,f)
function save(f,buf){fs.mkdirSync(path.dirname(file(f)),{recursive:true});fs.writeFileSync(file(f),buf)}
async function view(id,i,index=-1){
 const src=data.cases[id],r=Opening.eventCase(src,[...(src.events||[]),...src.studies][index]),e=data.frames[r.cards[i]]
 for(const f of Opening.paths(data,r,e))if(!files[f])files[f]=await loadImage(local(f))
 return Opening.bind(data,r,e,files,createCanvas)
}
function frame(v,ms,low=false,scale=1,hideTip=false){
 const {W,H}=v.e.o,c=createCanvas(W*scale,H*scale),ctx=c.getContext('2d')
 ctx.scale(scale,scale);c.state=Opening.render(ctx,v,ms,{low,hideTip});return c
}
module.exports={data,view,frame,createCanvas,save,windows,file,assert}
