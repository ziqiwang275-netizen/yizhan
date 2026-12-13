'use strict'
const {check}=require('../../../../../B06/v0.0.1/goods/source/check.cjs')
const target=require('./build.cjs')
check(target,'B07','选关标',{
 flag:['FLOW-02','当前关',0,[2,5],'暖红旗面与木脚','当前'],
 lock:['FLOW-02','逐关锁定',1,[2,5],'蓝灰锁体与锁眼','锁定'],
 crown:['FLOW-02','终章王冠',2,[2,5],'三枚冠珠与菱形榴石','终章']
}).then(()=>require('./scale.cjs').run()).catch(e=>{console.error(e);process.exitCode=1})
