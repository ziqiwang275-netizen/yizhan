'use strict'
const {local,read,csv,assert,fs,rows,unique,windows}=require('./common.cjs')
require('./gallery.js')
const {gallery}=B07Gallery,d=read('delivery')
const flow=rows('../../final/coverage').filter(r=>r[1]==='B07')
const all=(first,end)=>Array.from({length:end-first+1},(_,i)=>first+i)
const map=[
 [[...all(0,12),61],'章牌、翻章、门槛、进度','对照第二章差一星和刚好达标。切到终章时窗景不拉伸。'],
 [[0,1,2,9,11,12,60,62],'卡片、旗子、锁、回执','区分章锁与关锁。第 99 关通栏，普通按住和低动效按住保持原热区。'],
 [[0,2,12,45,46,47,48,49],'评级、实星、空星','评级与星数分别检查。失利等级在结算单核对。'],
 [all(13,17),'工位、遮罩、暂停纸单、动作入口','挑战、每日与三档解压分别取用暂停选项。'],
 [[...all(18,25),...all(31,37),63,64],'道具栏、数字、列头、包裹、回执','确认空架压暗。清仓只动目标列，喘息和帮手只扣相应次数。'],
 [[26,27,28,38,39,40,65],'爆仓提示、积压、停带、放弃','对照复活前后的货架和 6 秒停带提示。放弃时不出现成功状态。'],
 [[20,21,28,29,30,41,42,43,44],'视频提示、等待、失败、取消','仅离线状态，取消与失败均无成功回执。'],
 [all(45,56),'底纸、题头、明细、主辅按钮','短屏对照挑战与解压 11 行、每日 8 行。操作区避开底部手势条。'],
 [all(45,50),'评级、星章、门槛、去向','通关、缺星、爆仓、超时、终章各自区分。'],
 [all(51,55),'段位、日期、名次、榜单入口','查看五档段位与当日排名，题头日期仅为样例。'],
 [[56],'叶片、整理时长、累计打包','主动收工保持舒缓，不显示挑战奖励。'],
 [[45,46,56,57,58,59,67],'现金、好评、双倍状态','对照等待、已到账、再次查看。只有钞票翻倍。'],
 [[45,48,49,51,56,67],'举单、正帽、伸展','检查表情与手中小物，避免压盖成绩。'],
 [[45,59,66,67,68],'纸单展开、评级、落奖、低动效','展单 120 ms 时双倍入口未启用，低动效保持最终姿态。']
]
assert.equal(flow.length,map.length)
const rowsOut=[['编号','需求','原签收状态','复核层','检查要点','直达首例','样稿','状态编号（各有四档）','对应状态','项目源稿','原校样']]
for(const [j,[states,layer,note]] of map.entries()){
 const [id,,title,status,,,,source,preview]=flow[j]
 assert.equal(id,'FLOW-'+String(j+1).padStart(2,'0'))
 assert(fs.existsSync(local(source))&&fs.existsSync(local(preview)))
 for(const n of states)for(const i of windows.keys())assert(d.demand[n+'_'+i])
 rowsOut.push([id,title,status,layer,note,'index.html?sample='+states[0],'masters/'+gallery[states[0]].group+'.ora',
  states.join(' | '),states.map(n=>gallery[n].name).join(' | '),source,preview])
}
assert.deepEqual(unique(map.flatMap(t=>t[0])).sort((a,b)=>a-b),gallery.map((_,n)=>n))
csv('flow',rowsOut)
console.log(map.length,'FLOW items',gallery.length,'presets')
