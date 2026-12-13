'use strict'
// Keep B04's placement, scoring, dragging and dispatch logic intact.
const {readFileSync}=require('node:fs')
const path=require('node:path')
const stock=readFileSync(path.join(__dirname,'stock.js'),'utf8').trim()
function adapt(source){
 const head='function stock(g,im,m,t,low,j){',tail='\nfunction rim('
 const start=source.indexOf(head),end=source.indexOf(tail,start)
 if(!stock.startsWith(head)||start<0||end<0||source.indexOf(head,start+1)>=0)
  throw Error('B11 落位适配需要复核 B04 stock 的边界')
 return source.slice(0,start)+stock+source.slice(end)
}
module.exports={adapt}
