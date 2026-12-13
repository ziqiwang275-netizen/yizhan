// These demonstrations run through the same model as manual taps.
;(function(root){
 const lists={
  home:[
   [350,372,'daily','轻点每日无尽'],
   [800,950,'relax','按住解压模式，移出取消',false],
   [1510,1534,'challenge','快速换项'],
   [1610,1630,'daily','连续选择'],
   [1710,1730,'relax','最后一次选择生效'],
   [2310,2580,'start','按住后松开，查看去向']
  ],
  dialog:[
   [300,410,'pause','暂停'],
   [1000,1060,'resume','继续分拣'],
   [1650,1740,'breath','打开喘息道具'],
   [2310,2360,'video','模拟申请，等候结果'],
   [2940,3000,'cancel','中断等待，次数不变']
  ],
  reward:[
   [400,550,'claim0','首次滑出，不领取',false],
   [1070,1100,'claim0','轻点领取'],
   [1480,1550,'claim0','等待中再按一次'],
   [2800,2860,'claim0','已领取，保持原数值']
  ]
 }
 function sequence(name,model,contact){
  const events=lists[name].flatMap(([a,b,id,note,ok=true],index)=>[
   {at:a,id,index,note,ok,start:true},{at:b,id,index,note,ok,start:false}])
  let i=0,marker=null
  function advance(ms,low){
   while(i<events.length&&events[i].at<=ms){
    const {at,id,index,note,ok,start}=events[i++]
    model.tick?.(at,low)
    if(start){
     const item=model.targets().find(s=>s.id===id)
     if(!item)throw Error('Missing demonstration button '+name+'/'+id)
     const accepted=contact.begin(index,id,at,low)
     if(!accepted&&!(name==='reward'&&index>=2))throw Error('Unexpected disabled target '+id)
     marker={at,note,rect:item.rect,ok,accepted,end:events[i].at}
    }else contact.end(index,at,low,ok)
   }
   return ms>=3600
  }
  function point(g,ms,low){
   if(!marker||ms>marker.end+95)return
   const {at,end,rect:[x,y,w,h],ok,accepted}=marker
   const f=low?0:Math.min(1,Math.max(0,(ms-at)/(end-at)))
   const cx=x+w*.72,cy=y+h*.72-(ok?0:(h*.72+11)*f)
   g.save();g.lineWidth=2;g.strokeStyle='#ffffff'
   g.fillStyle=accepted?'#133c32a1':'#713e26b0'
   g.beginPath();g.arc(cx,cy,9,0,2*Math.PI);g.fill();g.stroke();g.restore()
  }
  return {advance,point,get note(){return marker?.note||'等待第一次触摸'}}
 }
 root.B11Sequence=sequence
})(globalThis)
