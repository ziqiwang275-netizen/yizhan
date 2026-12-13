// PLAY-10 / PLAY-11. Reopen every exported PNG. Proofs and totals stay outside the game.
'use strict'
const {loadImage}=require('@napi-rs/canvas')
const k=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {canvas,rect,label,center,put,path,fs,assert}=k
const dir=path.resolve(__dirname,'..')
const names=['desk','desk_left','small','small_left','avatar','avatar_left',
  'stamp_handle','stamp_block','stamp_imprint','stamp_shadow']
const refs=['stamp','sole']
async function inspect() {
  const sprites={}, files=[]
  for(const name of [...names,...refs]) {
    const source=refs.includes(name)?'../props/'+name+'.png':name+'.png'
    const file=path.join(dir,source)
    const im=sprites[name]=await loadImage(file)
    const {width:w,height:h}=im
    const data=canvas(w,h,g=>{g.imageSmoothingEnabled=false;g.drawImage(im,0,0)})
      .getContext('2d').getImageData(0,0,w,h).data
    const opacity=(x,y)=>data[(y*w+x)*4+3]
    let x0=w, y0=h, x1=0, y1=0
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(opacity(x,y)>=8) {
      x0=Math.min(x,x0);x1=Math.max(x,x1)
      y0=Math.min(y,y0);y1=Math.max(y,y1)
    }
    assert(x1>x0 && y1>y0)
    const padding=[x0,y0,w-x1-1,h-y1-1]
    const info={source,width:w,height:h,bytes:fs.statSync(file).size,rgbaBytes:w*h*4,padding}
    if(!name.startsWith('stamp') && name!=='sole') {
      assert(Math.max(...padding)<=1, name+' bounds')
      if(!name.startsWith('avatar')) {
        const centre=Math.floor(w/2)
        let apron=h
        while(apron>0 && opacity(centre,apron-1)<128)apron--
        assert.equal(apron,name.startsWith('desk')?774:335)
        info.apron=apron
        info.paw=h
      }
    }
    files.push(info)
  }
  for(const pose of ['desk','small','avatar']) {
    const a=sprites[pose],b=sprites[pose+'_left']
    assert.equal(a.width,b.width)
    assert.equal(a.height,b.height)
  }
  const totals=(entries)=>entries.reduce((out,a)=>{
    out.bytes+=a.bytes;out.rgbaBytes+=a.rgbaBytes;return out
  },{bytes:0,rgbaBytes:0})
  const here=totals(files.slice(0,names.length)),other=totals(files.slice(names.length))
  console.log('actor',here,'shared props',other)
  fs.writeFileSync(path.join(dir,'inventory.json'),JSON.stringify({
    actor:here, props:other, paddingAlpha:8, files
  },null,2)+'\n')
  return sprites
}
function draw(a) {
  const dark='#142023', white='#F5F9F8', mint='#9FE0C8'
  const proof=canvas(1724,1268,g=>{
    g.scale(2,2)
    rect(g,0,0,862,634,0,dark)
    label(g,'PLAY-10    值班阿柴',24,30,20,'heading',white,'left')
    label(g,'奶油白与轨道蓝灰    /    2× 对照',838,30,14,'badge',mint,'right')
    label(g,'PLAY-11    爪印发货章',24,409,20,'heading',white,'left')
    label(g,'章面与落印仅供发货时使用',838,409,14,'badge',mint,'right')
    for(const [x,bg,ink] of [[24,'#FFF3DD','#694838'],[438,'#334955','#F5F9F8']]) {
      g.save()
      g.translate(x,0)
      rect(g,0,60,400,320,12,bg)
      rect(g,0,438,400,173,12,bg)
      for(const [key,title,cx,w] of [['desk','趴台',120,130],['small','简化半身',244,84],['avatar','头像',344,54]]) {
        label(g,title,cx,85,14,'badge',ink)
        for(const [suffix,cy] of [['',160],['_left',303]]) {
          center(g,a[key+suffix],cx,cy,w)
        }
      }
      label(g,'上望',28,160,13,'badge',ink)
      label(g,'向左',28,303,13,'badge',ink)
      rect(g,16,231,368,1,0,ink+'29')
      // The assembled stamp shares a single contact shadow. Show split parts beside it.
      center(g,a.stamp_shadow,56,566,103,15)
      center(g,a.stamp,56,513,76)
      const s=67/294, y=455
      put(g,a.stamp_handle,157-s*(147-62),y,184*s)
      put(g,a.stamp_block,157-s*147,y+212*s+14,294*s)
      center(g,a.sole,251,515,73)
      center(g,a.stamp_imprint,346,515,69)
      for(const [txt,cx] of [['常驻与投影',56],['柄与章身',157],['爪印底面',251],['独立落印',346]]) {
        label(g,txt,cx,589,13,'badge',ink)
      }
      g.restore()
    }
  })
  fs.writeFileSync(path.join(dir,'proof.png'),proof.toBuffer('image/png'))
}
inspect().then(draw).catch(e=>{console.error(e);process.exitCode=1})
