'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const {weigh:layouts}=require('../../stations/source/layouts.json')
const {src,save,paint,fx,load}=require('./build.cjs')
const near=(x,y,tol=.001)=>assert(Math.abs(x-y)<tol,x+' != '+y)
const equal=(a,b)=>assert(a.data.equals(b.data),'pixel mismatch')
function locate(g,args,r){
 const [x,y,w,h]=args,m=g.getTransform()
 return {x:(m.a*(x+w/2)+m.c*(y+h/2)+m.e)/r,y:(m.b*(x+w/2)+m.d*(y+h/2)+m.f)/r,
  angle:Math.atan2(m.b,m.a),w:Math.hypot(m.a,m.b)*w/r,h:Math.hypot(m.c,m.d)*h/r}
}
function render(o,r,im,props){
 // Integer translation of the real rect preserves the fractional subpixel offset.
 const [a,b,w,h]=o.scale,x=8+a%1,y=8+b%1,rect=[x,y,w,h],images={},words=[]
 const c=paint(Math.ceil(w)+19,Math.ceil(h)+19,g=>{
   g.imageSmoothingQuality='high'
   const drawImage=g.drawImage.bind(g),fillText=g.fillText.bind(g)
   g.drawImage=(p,...args)=>{
    const key=Object.keys(im).find(k=>im[k]===p)
    assert(key,'unexpected texture');assert(!images[key],'duplicate texture '+key)
    images[key]=locate(g,args,r)
    drawImage(p,...args)
   }
   g.fillText=(t,...args)=>{words.push(t);fillText(t,...args)}
   fx.draw(g,im,{rect,...props})
   const m=g.getTransform();near(m.a,r);near(m.d,r);near(m.e,0);near(m.f,0)
 },r)
 const data=Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)
 let gold=0
 const barY=Math.floor(r*(y+h*.78))
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
   const k=4*(j*c.width+i)
   if(!data[k+3])continue
   assert(i>=Math.floor(x*r)&&i<Math.ceil((x+w)*r)&&j>=Math.floor(y*r)&&j<Math.ceil((y+h)*r),'paint outside tray')
   if(j===barY&&i>=(x+w*.39)*r&&i<=(x+w*.93)*r&&data[k]>235&&data[k+1]>190&&data[k+2]<145)gold++
 }
 assert(images.weighPan&&images.weighDeck)
 return {images,words,data,gold,rect}
}
async function main(){
 const browser={}
 vm.runInNewContext(fs.readFileSync(src('device.js'),'utf8'),browser)
 assert.deepEqual(Object.keys(browser.WeighFX),['files','parcel','draw','anchor'])
 assert.deepEqual({...browser.WeighFX.files},fx.files)
 const im=await load(),files={},output=[]
 for(const [id,p]of Object.entries(fx.files)){
   assert(/^weigh/.test(id))
   const {width:w,height:h}=im[id],c=paint(w,h,g=>g.drawImage(im[id],0,0))
   const d=c.getContext('2d').getImageData(0,0,w,h).data
   assert(d.some((v,i)=>i%4===3&&v===255)&&d.some((v,i)=>i%4===3&&!v))
   files[id]={w,h,bytes:fs.statSync(src(p)).size}
 }
 im.makeup=await loadImage(src('../stations/promo/box0.png'))
 im.food=await loadImage(src('../stations/promo/box1.png'))
 const locked={locked:true,label:'美妆',pic:im.makeup}
 const alternate={locked:false,label:'食品',pic:im.food}
 let frames=0,parcels=0,hiddenPairs=0
 for(const o of layouts){
   const [x,y,w,h]=o.scale
   near(x,o.W/18);near(y+h,o.tray-5);near(w,150*o.s);near(h,o.short?50:52*o.s)
   const anchor=fx.anchor(o.scale),bw=o.lanes[0].boxW
   assert(anchor.y-anchor.h/2>=y&&anchor.y+anchor.h/2<y+h)
   assert(bw>41&&bw<50)
   const metrics=[]
   for(const r of [1,2])for(const reduced of [false,true]){
    for(const angle of [-.07,0,.07])paint(80,80,g=>{
      const put=g.drawImage.bind(g)
      g.drawImage=(p,...args)=>{
        assert.equal(p,im.weighHeavy)
        const box=locate(g,args,r)
        near(box.x,40);near(box.y,40);near(box.angle,angle)
        near(box.w,bw);near(box.h,bw*.891)
        parcels++;put(p,...args)
      }
      fx.parcel(g,im,{x:40,y:40,w:bw,angle,reduced})
    },r)
    const take=(ms,props={})=>{frames++;return render(o,r,im,{reduced,ms,...props})}
    const idle=take(-1)
    assert.deepEqual(idle.words,['磅秤'])
    assert(!idle.data.equals(take(-1,{hover:true}).data))
    const rows=[-1,0,1,85,200,400,600,799].map(ms=>{
      const q=take(ms,locked)
      equal(q,take(ms,alternate));hiddenPairs++
      assert(!q.images.makeup&&!q.images.food&&!q.images.weighLock)
      if(ms>=0){
       assert(q.images.weighHeavy)
       assert.deepEqual(q.words,['称重中'])
       assert(q.images.weighHeavy.y-q.images.weighHeavy.h/2>=q.rect[1])
      }
      return q
    })
    const reading=rows.slice(3)
    for(const [i,v] of reading.entries())if(i){
      assert(v.images.weighHand.angle>reading[i-1].images.weighHand.angle)
      assert(v.gold>reading[i-1].gold,'bar stalls '+v.gold)
    }
    const wait=take(800,locked),a=fx.anchor(wait.rect)
    const pan=q=>q.images.weighPan.y
    near(pan(wait)-pan(idle),3.5*h/50)
    if(reduced)for(const q of rows.slice(1))near(pan(q),pan(wait))
    else assert(pan(rows[3])>pan(wait)&&pan(rows[1])<pan(wait))
    assert(wait.images.weighLock&&wait.images.makeup&&!wait.images.weighHeavy)
    for(const p of ['x','y','w','h'])near(wait.images.makeup[p],a[p])
    assert.deepEqual(wait.words,['等美妆解锁'])
    equal(wait,take(4500,locked))
    const free=take(800,alternate)
    assert(!free.images.weighHeavy&&!free.images.makeup&&!free.images.food&&!free.images.weighLock)
    if(reduced)equal(free,idle)
    else assert(pan(free)>pan(idle)&&pan(take(910))<pan(idle))
    equal(idle,take(995))
    const rejected=take(-1,{...locked,error:'只称超重件'})
    assert(rejected.images.weighCross&&!rejected.images.makeup&&!rejected.images.weighHeavy)
    assert.deepEqual(rejected.words,['只称超重件'])
    const busy='磅秤使用中',error=take(400,{...locked,error:busy})
    assert(error.images.weighCross&&error.images.weighHeavy&&!error.images.makeup)
    assert.deepEqual(error.words,[busy])
    assert.equal(error.gold,rows[5].gold)
    const blocked=take(1500,{...locked,error:busy})
    assert(blocked.images.weighCross&&blocked.images.makeup&&blocked.images.weighLock)
    assert.deepEqual(blocked.words,[busy,'等美妆解锁'])
    metrics.push({scale:r,reduced,ms:[85,200,400,600,799],barPixels:reading.map(v=>v.gold)})
   }
   output.push({screen:o.id,rect:o.scale,box:bw,anchor,metrics})
 }
 const result={status:'pass',scope:'B05 local canvas only',frames,parcels,hiddenPairs,files,layouts:output}
 save('checks.json',JSON.stringify(result,(k,v)=>typeof v==='number'?+v.toFixed(4):v,2)+'\n')
 console.log('pass',frames,'station renders',parcels,'parcels',hiddenPairs,'pre-reveal pairs')
}
main().catch(e=>{console.error(e);process.exitCode=1})

