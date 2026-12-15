'use strict'
const {createCanvas,save}=require('./source.cjs')
const {ink,light,green,muted,text,round}=UI17
const c=createCanvas(1260,966),g=c.getContext('2d')
const label=(s,x,y,n,col=ink,max=1100)=>text(g,s,x,y,n,max,col,'left')
round(g,0,0,c.width,c.height,0,'#113a32')
label('驿站不慌    /    字体与读数',42,53,32,light)
label('B17      ·      YIZHAN ROUND',869,53,22,'#ffdb93',336)
round(g,38,107,1184,247,32,'#fff1d9')
label('驿站开门啦，开始分拣！',77,183,73,ink)
label('中文标题和按钮用圆角收笔，正文保留字腔。店招和评级章保留原造型。',79,282,25,muted)
round(g,38,376,577,234,26,'#8e2636');round(g,638,376,584,234,26,'#ffdeb1')
label('FINAL BOSS!',75,453,65,'#ffe490',510)
label('Rush Hour    /    VIP    /    Boss',76,552,28,light,496)
label('0123456789',676,450,72,ink,508)
label('008816   141800   00:59   ×2',677,550,30,green,500)
round(g,38,633,1184,271,30,light)
for(const [i,[tag,caption,name]]of [['22 – 26','顺利通关','页面标题'],['16 – 20','开始分拣    ·    查看明细    ·    +8160','按钮与读数'],['14 – 15','先选有货的列，点空白处取消','正文与引导'],['12 – 13','今日最佳   68125     /     最高连击   67 次','辅助信息']].entries()){
 const y=677+i*62
 label(name,75,y,23,muted);label(tag+' px',249,y,23,green)
 label(caption,460,y,[46,35,29,24][i],ink,715)
}
label('规范 v0.0.1     ·     基于 Noto Sans SC Bold 的评审子集     /     SIL OFL 1.1',44,934,18,'#b6dfc9')
save('type.png',c.toBuffer('image/png'))
