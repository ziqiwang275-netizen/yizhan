// Shared gesture and contact model for the B11 offline artwork only.
;(function(root){
 'use strict'
 const down=70,up=110
 const clamp=x=>Math.min(1,Math.max(0,x))
 const sink=x=>1-(1-clamp(x))**3
 // Keep the weight for the first third of the rise. No elastic overshoot.
 const rise=x=>{const k=clamp(x);return (1-k)**2*(1+1.4*k)}
 function sample(a,t,low){
  if(!a)return 0
  if(low)return Number(a.end==null || (a.ok&&t<a.start+down))
  const press=ms=>a.from+(1-a.from)*sink((ms-a.start)/down)
  if(a.end==null)return press(t)
  const release=a.ok?Math.max(a.end,a.start+down):a.end
  return t<release?press(t):press(release)*rise((t-release)/up)
 }
 function create(model){
  const states=new Map()
  let held=null,confirmed=0,cancelled=0,last=null
  const target=id=>model.targets().find(b=>b.id===id)
  const enabled=b=>!!b&&!b.disabled&&!b.busy
  function begin(token,id,t,low){
   const b=target(id)
   if(held||!enabled(b))return false
   const from=sample(states.get(id),t,low)
   held={token,id,rect:b.rect.slice()}
   states.set(id,{from,start:t,end:null,ok:false})
   last={kind:'down',label:b.label,id,at:t}
   return true
  }
  function valid(){
   if(!held)return false
   const b=target(held.id)
   return enabled(b)&&held.rect.every((x,i)=>x===b.rect[i])
  }
  function end(token,t,low,accept){
   if(!held||held.token!==token)return false
   const {id}=held,a=states.get(id),ok=accept&&valid()
   held=null
   a.end=t;a.ok=ok
   last={...last,kind:ok?'ok':'cancel',at:t}
   if(ok){
    confirmed++
    model.confirm(id,t,low)
    // A replaced surface never inherits the old button's recovery.
    const visible=new Set(model.targets().map(b=>b.id))
    for(const key of states.keys())if(!visible.has(key))states.delete(key)
   }else cancelled++
   return ok
  }
  function cancel(t,low,clear=false){
   if(held)end(held.token,t,low,false)
   if(clear)states.clear()
  }
  function frame(t,low){
   const depths=new Map()
   for(const [id,a]of states){
    const p=sample(a,t,low)
    if(p>0)depths.set(id,p)
    if(a.end!=null&&p===0&&(!a.ok||t>=a.start+down))states.delete(id)
   }
   return depths
  }
  return {begin,end,cancel,frame,valid,get held(){return held},get last(){return last},
   get confirmed(){return confirmed},get cancelled(){return cancelled}}
 }
 root.B11Contact={down,up,create}
})(globalThis)
