'use strict'
// Keep original coverage statuses. The consolidated files are editorial review paths only.
const {fs,local,assert,get,csv,rows,unique,windows,file}=require('./common.cjs')
require('./gallery.js')
const {samples,D,catalog}=StationGallery,d=get('delivery')
const original=rows('../../final/coverage').filter(r=>r[1]==='B08')
const keyed=new Map(samples.map(s=>[s.id,s])),all=group=>samples.filter(s=>s.group===group).map(s=>s.id)
const guide=[
 [['upgrades','dailyBoard','mixed'],'高窗、窗框、阿柴、木台、毡垫、窗光','社区与云仓二选一。核对边角、接缝与双端胶囊。'],
 [['upgrades','start','poor','full','cashLong','upgradesHold','upgradesLow'],'六行纸张、等级、钱包、升级按钮','对照余额不足、满级与六位数字。禁用项保持静止。'],
 ...D.facilities.map(f=>[['gain-'+f.id,'start','poor','full'],'设施、等级、消耗反馈','按住与成功后不改变行高。核对'+f.name+'的图标和数值位置。']),
 [all('tasks'),'任务卡、进度、领取入口、回执','领取中锁定其他入口。到账后检查奖励与勾章，避免重复领取。'],
 [all('checkin'),'日期、奖励、印章、签到入口','对照第三天钞票、第七天好评、新一轮。第七天大图使用独立尺寸。'],
 [['mixed','middle','last','none','all','normal','special','weird','turn'],'统计、分类、卡片、翻页','查看四类筛选、空槽与末页六件。空槽无热区。'],
 [['reveal','still','cardHold','cardLow','lock-w_fish','open-w_fish'],'剪影、选中、遮罩、详情、关闭','锁定与收录分开。详情只保留关闭热区。'],
 [all('dailyBoard'),'云仓、个人名次与榜单行、挑战入口','查看第四名、榜首、榜外与未挑战，辨认本人所在行。'],
 [['dailyBoard','first','outside','unplayed'],'五枚段位徽章','样例中三枚入榜，白银和黄金另看 proof/parts.png。'],
 [['upgradesHold','upgradesLow','shelfGain','shelfAfter','tasksHold','tasksWait','tasksQuiet','tasksGain','tasksDone','seventhHold','seventhWait','seventhQuiet','seventhGain','seventhDone','reveal','still','turn'],'按下、等待、余额、印章、揭开','对照低动效与常规反馈。分别核对钞票扣款、任务奖励和签到好评。'],
 ...catalog.entries.map(e=>[['open-'+e.id,'lock-'+e.id],'卡面、锁定剪影与大图','按 '+e.id+' 对应同一母稿，检查名称、轮廓和文字留白。'])
]
const table=[['编号','需求','原签收状态','复核层','检查要点','直达首例','同组样稿','状态编号（各有四档）','对应状态','项目源稿','原校样']]
assert.equal(guide.length,45);assert.equal(original.length,guide.length)
for(const [j,[states,layer,note]]of guide.entries()){
 const [id,,title,status,refs,,,src,preview]=original[j]
 const no=String(j<15?j+1:j-14).padStart(2,'0')
 assert.equal(id,(j<15?'META-':'BOOK-')+no)
 assert(fs.existsSync(local(src))&&fs.existsSync(local(preview)),id)
 if(j>=15){
  const item=catalog.entries[j-15]
  assert.equal(item.name,title);assert.equal(+no,item.no)
  for(const kind of ['card','detail','lock'])assert(refs.split(' | ').includes(d.inputs[kind+item.id]),id)
 }
 for(const n of states)for(const i of windows.keys())assert(d.details[n+'_'+i],n)
 const master='masters/'+keyed.get(states[0]).group+'.ora'
 assert(fs.existsSync(file(master)))
 table.push([id,title,status,layer,note,'index.html?sample='+states[0],master,states.join(' | '),states.map(n=>keyed.get(n).title).join(' | '),src,preview])
}
assert.deepEqual(unique(guide.flatMap(t=>t[0])).sort(),[...keyed.keys()].sort())
csv('flow',table)
console.log(original.length,'items',keyed.size,'states')
