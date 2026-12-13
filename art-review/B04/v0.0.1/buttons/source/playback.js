// Offline B04 previews. Only the owning pointer / key may confirm playback.
;(function (root) {
  'use strict'
  const {running,retarget,value,timings}=root.ButtonFX
  root.bindPreviewKey=function(button,enabled,toggle,repaint) {
    const idle=()=>({t:0,from:0,to:0})
    let owner=null,anim=idle(),rimUntil=0,raf=0,layout=''
    function clearOwner() {
      const id=owner
      owner=null
      delete button.dataset.down
      if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
    }
    function reset() {
      clearOwner();anim=idle();rimUntil=0
      cancelAnimationFrame(raf)
    }
    function pulse(){
      if(!repaint)return
      cancelAnimationFrame(raf)
      const now=performance.now()
      repaint()
      if(running(anim,now)||now<rimUntil)raf=requestAnimationFrame(pulse)
    }
    function press(id){
      if(owner!==null||!enabled())return
      owner=id;rimUntil=0
      button.dataset.down='1'
      anim=retarget(anim,true,performance.now())
      if(typeof id==='number')button.setPointerCapture(id)
      pulse()
    }
    function finish(ok=false) {
      if(owner===null)return
      clearOwner()
      rimUntil=ok?anim.t+timings.down:0
      anim=retarget(anim,false,performance.now(),ok)
      if(ok)toggle()
      pulse()
    }
    const inside=e=>{
      const r=button.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    button.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){e.preventDefault();press(e.pointerId)}
    }
    button.onpointermove=e=>{if(owner===e.pointerId&&!inside(e))finish()}
    button.onpointerup=e=>{if(owner===e.pointerId)finish(inside(e))}
    button.onpointercancel=button.onlostpointercapture=e=>{if(owner===e.pointerId)finish()}
    button.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)press(e.key)
    }
    button.onkeyup=e=>{if(owner===e.key){e.preventDefault();finish(true)}}
    button.onblur=()=>{if(typeof owner==='string')finish()}
    button.onclick=e=>{
      if(e.detail||e.pointerType||owner!==null)return
      press('accessible');finish(true)
    }
    button.oncontextmenu=e=>e.preventDefault()
    return {
      busy:()=>owner!==null,
      cancel:()=>finish(),
      reset,
      place(o,[x,y,w,h]){
        const key=[o.W,o.H,x,y,w,h].join('/')
        if(key===layout)return
        layout=key
        Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
      },
      depth(low){
        const now=performance.now(),p=low?Number(owner!==null||now<rimUntil):value(anim,now)
        button.dataset.depth=p
        return p
      }
    }
  }
})(globalThis)
