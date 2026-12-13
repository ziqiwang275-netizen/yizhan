'use strict'
;(function(root){
 const roles={timberTop:'wood',timberFoot:'wood',rimTop:'rim',rimLeft:'rim',rimRight:'rim',rimFoot:'rim'}
 function room(g,e,theme,images,hide={}){
  const win=e.windows[theme]
  if(!win)throw Error('Missing station window '+theme)
  g.save()
  try{
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   if(!hide.wood){g.fillStyle=e.fill;g.fillRect(0,0,e.W,e.H)}
   for(const part of e.parts){
    const p=part.role==='window'?win:part
    if(hide[roles[p.role]||p.role])continue
    if(!images[p.file])throw Error('Missing texture '+p.file)
    g.drawImage(images[p.file],...p.src,...p.dst)
   }
   if(!hide.light){
    const [,y,,h]=e.light,light=g.createLinearGradient(0,y,0,y+h)
    light.addColorStop(0,'#ddffef21');light.addColorStop(1,'#155d5021')
    g.fillStyle=light;g.fillRect(...e.light)
   }
  }finally{g.restore()}
 }
 function paint(g,q,s,i,images,{hide={},mode='full',original={},ms}={}){
  const o=q.layouts[i],e=q.entries[i],theme=s.group==='dailyBoard'?q.D.sortTheme:'region'
  const renderRoom=ctx=>room(ctx,e,theme,images,hide)
  if(mode==='base'){renderRoom(g);return []}
  const im=mode==='original'?{...images.ui,...original}:{...images.ui,hide,paintRoom:renderRoom}
  const view=ms===undefined?s.view:{...s.view,ms}
  if(s.group==='catalog')return root.CatalogFX.render(g,im,o,q.catalog,view).targets
  return root.StationDesk.draw(g,im,o,q.D,s.state,view)
 }
 function bind(q,id,i,files){
  const s=q.samples.find(t=>t.id===id),r=q.routes[id+'_'+i],images={ui:{}}
  for(const f of r.files){
   if(!files[f])throw Error('Missing '+f)
   images[f]=files[f]
  }
  for(const [key,f]of Object.entries(r.ui))images.ui[key]=images[f]
  return (g,opt)=>paint(g,q,s,i,images,opt)
 }
 const groupNames={upgrades:'设施升级',tasks:'每日任务',checkin:'七日签到',dailyBoard:'每日榜',catalog:'包裹图鉴'}
 const hall={wood:'上下木台',window:'主题高窗',transom:'窗框与薄荷篷',helper:'探头阿柴',rim:'木框与投影',felt:'缝线毡垫',light:'窗光'}
 const detail={scrim:'遮罩',detailPaper:'详情纸张',detailArt:'单件大图',detailText:'名称与说明',close:'合上详情'}
 function layers(s){
  const group=s.group,v=s.view,keys={...hall,title:'木牌与标题',wallet:'余额与好评'}
  if(group==='catalog')return {...keys,counts:'收集进度',tabs:'分类',paper:'卡片底托',objects:'包裹与剪影',copy:'卡名与锁',
   ...v.selected?{selection:'选中描边'}:{},nav:'翻页与返回',...v.detail?detail:{}}
  const labels={upgrades:['设施图标','等级与升级说明','升级按钮'],tasks:['任务与日历','进度与奖励','领取与签到入口'],
   checkin:['钞票与大奖','日期与金额','签到按钮'],dailyBoard:['站徽与段位','个人成绩']}
  const [objects,copy,controls]=labels[group]
  const stamps=group==='checkin'&&(s.state.day>1||s.state.signed)
  const effects=(v.fx&&v.ms<520)||(v.low?v.depth:v.pending)
  return {...keys,paper:'纸张与底托',objects,copy,...stamps?{stamps:'签到印章'}:{},
   ...controls?{controls}:{rows:'榜单明细'},nav:group==='dailyBoard'?'挑战与返回':'返回首页',...effects?{effects:'即时反馈'}:{}}
 }
 const api={room,paint,bind,roles,hall,detail,groupNames,layers}
 if(typeof module==='object')module.exports=api
 else root.StationLayers=api
})(globalThis)
