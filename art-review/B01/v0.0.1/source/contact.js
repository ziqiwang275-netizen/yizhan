// One layer per button, one fixed rectangular hit area. No game state or storage.
;(function(){
 'use strict'
 const ease=t=>1-(1-Math.max(0,Math.min(1,t)))**3
 function setup(scene,screen,low,output,onAction){
   const motion=matchMedia('(prefers-reduced-motion: reduce)')
   let owner=null,request=0,count=0,entries=[],reset=0,version=0
   low.checked=motion.matches
   const layer=document.createElement('div')
   layer.id='contact'
   scene.append(layer)
   function pose(e,d){
     e.depth=d
     e.button.dataset.depth=String(d)
     const pressed=low.checked?0:d
     e.image.style.transform=pressed?'translateY('+pressed*e.shift+'%) scale('+(1-.012*pressed)+','+(1-.025*pressed)+')':''
     e.ring.style.opacity=low.checked&&d>0?'1':'0'
   }
   function depth(e,t){
     if(e.at===undefined)return 0
     const k=(t-e.at)/(e.to?70:110)
     return e.from+(e.to-e.from)*ease(k)
   }
   function paint(t){
     request=0
     let again=false
     for(const e of entries){
       if(e.at===undefined)continue
       pose(e,depth(e,t))
       if(t-e.at<(e.to?70:110)){again=true;continue}
       if(e.release){
         // Show one complete contact even when down and up landed on the same frame.
         Object.assign(e,{at:t,from:e.depth,to:0,release:false})
         again=true
         if(low.checked)e.at=t-110
       }else if(!e.to)e.at=undefined
     }
     if(again)request=requestAnimationFrame(paint)
   }
   function redraw(t){cancelAnimationFrame(request);paint(t)}
   function begin(e,id){
     if(owner||screen.dataset.ready!=='true')return false
     owner={e,id}
     screen.dataset.owner=e.target.name
     const t=performance.now()
     Object.assign(e,{from:low.checked?1:depth(e,t),to:1,at:t,release:false})
     redraw(t)
     return true
   }
   function finish(ok){
     if(!owner)return
     const {e,id}=owner
     owner=null
     screen.dataset.owner=''
     if(typeof id==='number'&&e.button.hasPointerCapture(id))e.button.releasePointerCapture(id)
     const t=performance.now()
     if(ok&&t-e.at<70)e.release=true
     else if(low.checked){e.at=undefined;pose(e,0)}
     else Object.assign(e,{from:depth(e,t),to:0,at:t,release:false})
     redraw(t)
     if(!ok)return
     screen.dataset.actions=String(++count)
     onAction(e.target.name)
   }
   function cancel(){finish(false)}
   function clear(){
     cancel()
     cancelAnimationFrame(request)
     for(const e of entries){e.at=undefined;pose(e,0)}
   }
   function tell(s){
     clearTimeout(reset)
     output.textContent=s
     reset=setTimeout(()=>{output.textContent=''},2400)
   }
   function install(win,targets,plate){
     const n=++version
     clear()
     screen.dataset.ready='false'
     const {width:W,height:H}=win
     entries=[]
     layer.replaceChildren()
     const pct=(v,d)=>100*v/d+'%'
     for(const target of targets){
       if(target.column)continue
       const [x,y,w,h]=target.rect,[a,b,c,d]=target.art
       const e={target,image:new Image(),button:document.createElement('button'),ring:document.createElement('i'),shift:1.7*W/360/d*100}
       const {button,image,ring}=e
       image.alt=''
       image.src=target.src
       image.draggable=false
       Object.assign(image.style,{left:pct(a,W),top:pct(b,H),width:pct(c,W),height:pct(d,H),
         transformOrigin:pct(x+w/2-a,c)+' '+pct(y+h/2-b,d)})
       button.type='button'
       button.setAttribute('aria-label',target.name)
       Object.assign(button.style,{left:pct(x,W),top:pct(y,H),width:pct(w,W),height:pct(h,H)})
       const round=w<=h*1.1
       const ix=round?11:target.name==='领取'?6:3
       const iy=round?11:target.name==='领取'?16:9
       Object.assign(ring.style,{inset:iy+'% '+ix+'%',borderRadius:round?'50%':'999px',opacity:'0'})
       button.append(ring)
       const owns=p=>owner?.e===e&&p.pointerId===owner.id
       const inside=p=>{
         const r=button.getBoundingClientRect()
         return p.clientX>=r.left&&p.clientX<r.right&&p.clientY>=r.top&&p.clientY<r.bottom
       }
       button.onpointerdown=p=>{
         if(p.isPrimary&&p.button===0&&begin(e,p.pointerId))button.setPointerCapture(p.pointerId)
       }
       button.onpointermove=p=>{if(owns(p)&&!inside(p))cancel()}
       button.onpointerup=p=>{if(owns(p))finish(inside(p))}
       button.onpointercancel=button.onlostpointercapture=p=>{if(owns(p))cancel()}
       button.onkeydown=p=>{
         if(!['Enter',' '].includes(p.key))return
         p.preventDefault()
         if(!p.repeat)begin(e,p.key)
       }
       button.onkeyup=p=>{
         if(owner?.e===e&&p.key===owner.id){p.preventDefault();finish(true)}
       }
       button.onblur=()=>{if(owner?.e===e&&typeof owner.id==='string')cancel()}
       button.oncontextmenu=p=>p.preventDefault()
       button.onclick=p=>{if(!p.detail&&!p.pointerType&&begin(e,'assistive'))finish(true)}
       pose(e,0)
       entries.push(e)
       layer.append(image,button)
     }
     Promise.all([plate,...entries.map(e=>e.image)].map(img=>img.decode())).then(()=>{
       if(n===version)screen.dataset.ready='true'
     }).catch(()=>{if(n===version)tell('图片载入失败，请重新打开')})
   }
   low.addEventListener('change',clear)
   motion.addEventListener('change',e=>{clear();low.checked=e.matches;low.dispatchEvent(new Event('change'))})
   window.addEventListener('blur',clear)
   window.addEventListener('resize',clear)
   window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()})
   document.addEventListener('visibilitychange',clear)
   screen.dataset.actions='0'
   return {install,tell,cancel,defaults(){
     clear()
     clearTimeout(reset)
     output.textContent=''
     screen.dataset.actions=String(count=0)
     low.checked=motion.matches
   }}
 }
 globalThis.B01Contact={setup}
}())
