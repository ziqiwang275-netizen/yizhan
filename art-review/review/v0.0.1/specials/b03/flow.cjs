'use strict'
const {fs,assert,file,local,windows,unique,rows,csv,get}=require('./common.cjs')
require('./gallery.js')
const {samples,routes}=SortGallery
const filter=fn=>samples.filter(fn).map(s=>s.id),each=n=>filter(s=>s.id.endsWith('-'+n))
const map=[
 [each('hero'),'社区高窗、工作台和前沿','静景与空台对照。鲜活拆出配送窗、薄荷篷与保温箱。'],
 [['L2-moving','L1-moving','L1-pause','L2-pause'],'单带、入口、出口与滚轮','切到试拖查看带面运动，停带时暂停标识与来件保持一致。'],
 [['L56-moving','L56-pause','L56-hover11','L56-hover01'],'双带与两层来件','先提下带鲜鱼，再看上带热食。分别检查进出口与错层。'],
 [each('vacant').concat(each('stock')),'柜体、抽屉、库存与接触影','关掉柜内件后不残留阴影。检查两、三、六列，抽屉不接收。'],
 [each('hero'),'列名、商品与面单','小屏核对东区、西区、南区和六枚鲜活标识。'],
 [['L2-hero','L1-hero'],'地区字形','三关只用东、西、南。北、中、郊按原图校对，不填入这些关卡。'],
 [filter(s=>s.event==='hover'),'悬停与落点','列头在手中件前方。按住时只见落点虚线，松手后给予结果。'],
 [each('press').concat(each('low'),each('pause')),'顶部仪表、警报和播放键','暂停切换不扰动分数，低动效保持静态。这里展示挑战仪表，其他模式见原校样。'],
 [['L56-hero','L2-hero'],'工作区、磅秤和异常箱','双设备与阿柴互斥。核对两个接收区与道具间距。'],
 [['L2-stock','L1-stock'],'值班阿柴','核对短屏简化姿态与其他三档趴台姿态。'],
 [['L2-stock','L1-stock'],'胶带座与爪印章','分别单独关闭，检查接触影与柜台边沿。敲章时序沿用 B04。'],
 [each('breath'),'喘息','对比正常与用尽，确认沙漏、名称与次数。'],
 [each('clear'),'清仓','检查封箱器图形和次数，清仓弹窗另见 B07。'],
 [each('helper'),'帮手','短屏核对双旋翼与夹爪轮廓，次数为零时弱化。'],
 [each('empty').concat(each('stock')),'道具底栏与读数','三个底板互相独立。用尽时检查名称、数字与可见区域。'],
 [each('hero').concat(filter(s=>s.event&&s.event!=='hover')),'完整构图、教学与松手反馈','教学重试、投放正确、错列、取消和低动效。连续操作请打开 trial.html。']
]
const previous=rows('../../final/coverage').filter(r=>r[1]==='B03'),masters=get('masters/index')
assert.equal(previous.length,16)
const table=[['编号','需求','原签收状态','图层','复核重点','首例','同关样稿','示例状态（各四档）','项目源稿','原校样']]
for(const [j,[ids,group,note]]of map.entries()){
 const [id,,title,status,,,,src,prev]=previous[j]
 assert.equal(id,'PLAY-'+String(j+1).padStart(2,'0'))
 assert(fs.existsSync(local(src))&&fs.existsSync(local(prev)),id)
 const master=masters.find(m=>m.case.startsWith(ids[0].split('-')[0]+'-')).file
 assert(fs.existsSync(file(master)),master)
 for(const n of ids)for(const i of windows.keys())assert(routes[n+'_'+i],n)
 table.push([id,title,status,group,note,'index.html?sample='+ids[0],master,ids.join(' | '),src,prev])
}
assert.deepEqual(unique(map.flatMap(m=>m[0])).sort(),filter(()=>true).sort())
csv('flow',table)
console.log(previous.length,'items',samples.length,'states')
