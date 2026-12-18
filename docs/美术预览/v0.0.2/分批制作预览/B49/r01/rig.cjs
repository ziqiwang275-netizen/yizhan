'use strict'
// B49 独立骨架。使用原图集中分离的五官、纸箱、帽檐、四肢；坐标向下，角度为弧度。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const frames=require(path.resolve('assets/resources/clay/frames.json')),{atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const tex={},poses={},bare={},src=process.argv[2],keys=['home','desk','win','loss','rest']
const PI=Math.PI,{sin,cos}=Math
const clip=v=>Math.min(1,Math.max(0,v))
const ease=(t,a,b)=>.5-.5*cos(PI*clip((t-a)/(b-a)))
const beat=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
function canvas(w,h,paint){
 const a=createCanvas(w,h),c=a.getContext('2d');c.imageSmoothingQuality='high';paint(c);return a
}
async function init(){
 for(const g of ['home','actor','common','daylight'])tex[g]=await loadImage(atlasPath(g))
 for(const key of keys){
  const dir=path.resolve(src,key);poses[key]=require(dir+'/rig.json')
  bare[key]=await loadImage(dir+'/bare.png')
 }
}
function sprite(c,g,key,x,y,w,h){
 const [l,t,u,v]=frames[g][key]
 c.drawImage(tex[g],l,t,u,v,x,y,w,h)
}
const part=(c,...arg)=>sprite(c,'actor',...arg)
function joint(c,x,y,theta,draw,sx=1,sy=1){
 c.save();c.translate(x,y);c.rotate(theta);c.scale(sx,sy);draw();c.restore()
}
function pivot(c,x,y,a,f){joint(c,x,y,a,()=>{c.translate(-x,-y);f()})}
function oval(c,x,y,rx,ry,col){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.fillStyle=col;c.fill()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function shine(c,x,y,r,col='#fff4ad'){
 if(r<.1)return
 c.fillStyle=col;c.beginPath();c.moveTo(x,y-r)
 for(const [a,b]of [[.2,-.19],[.75,0],[.2,.19],[0,1],[-.2,.19],[-.75,0],[-.2,-.19]])c.lineTo(x+r*a,y+r*b)
 c.fill()
}
function eye(c,x,y,size,b,loss=false,home=0){
 // 上下眼皮相向闭合，瞳孔与高光保持球形。
 joint(c,x,y,-.1,()=>{
   c.save()
   const half=size*.5,opening=half*(1-b)
   c.beginPath();c.ellipse(0,0,half*1.04,Math.max(.01,opening),0,0,PI*2);c.clip()
   if(home){
    const [l,t]=frames.home.dog_eyes
    c.drawImage(tex.home,l+(home===1?0:86),t+(home===1?12:0),25,26,-half,-half,size,size)
   }else part(c,'eye',-half,-half*.92,size,.92*size)
   c.restore()
   if(b>.46){
    c.globalAlpha*=ease(b,.46,.94)
    c.beginPath();c.moveTo(-half*.83,2);c.quadraticCurveTo(0,half*(loss?.72:-.63),half*.82,1)
    c.lineWidth=.115*size;c.strokeStyle='#482518';c.lineCap='round';c.stroke()
   }
 })
}
function lobby(c,p,t){
 const layer=k=>{const [,,w,h,x,y]=frames.home[k];sprite(c,'home',k,x,y,w,h)}
 const q=t-750,look=p.look,tilt=p.tilt,grip=p.grip
 const prep=beat(q,80,370,410,631),lift=beat(q,415,825,1020,1410),land=beat(q,1300,1425,1440,1630)
 const up=beat(q,1360,1620,1650,2110),listen=beat(q,1710,1930,2250,2720)
 const breath=p.breath,bob=-2.6*breath+4*prep-3*lift+3*land
 const wag=beat(q,1440,1650,1690,1910)-.6*beat(q,1910,2070,2080,2280)+.29*beat(q,2280,2430,2440,2700)
 sprite(c,'home','rack_shadow',89,347,241,14)
 joint(c,0,bob,0,()=>{
   pivot(c,120,320,.36*wag+.09*sin(q*.005),()=>layer('tail'))
   // coat 图块本身带静态手臂和尾巴，只取围裙与躯干。
   c.save();c.beginPath();c.moveTo(119,354);c.lineTo(120,280);c.lineTo(140,216)
   c.lineTo(185,195);c.lineTo(261,195);c.lineTo(286,226)
   c.lineTo(302,281);c.lineTo(303,361);c.lineTo(119,361);c.clip()
   layer('coat');c.restore()
 })
 const shift=-4*tilt,dy=-15*lift+2*land
 function carry(draw){
   joint(c,158.4+shift,374+dy,-.108*tilt+.028*land,()=>{
     c.translate(-158.4,-374);draw()
   })
 }

 const u=440/1254,X=630*u-6.6,Y=607*u
 const dip=9*p.headDip+3*prep-5.5*up-5.7*breath
 const turn=.107*p.headDip-.058*up-.085*listen-.015*breath
 c.save();c.globalAlpha=1-.49*lift
 sprite(c,'home','rack_shadow',128+10*lift,363,183-20*lift,19-8*lift);c.restore()

 // 左下箱角先着台，两爪始终与箱体共用抓握坐标。
 carry(()=>{
   layer('dog_parcel')
   joint(c,4*grip,2*prep,.0,()=>layer('dog_left'))
   pivot(c,285,309,.16*lift,()=>joint(c,-4*grip,9*lift,0,()=>layer('dog_right')))
   layer('dog_cuffs')
 })
 joint(c,X+4.8*p.headDip+5*listen,Y+dip,turn,()=>{
   c.translate(-X,-Y)
   const x=818*u-6.6,y=190*u
   pivot(c,x,y,.208*p.flick-.15*beat(q,960,1080,1100,1250)+.21*beat(q,1690,1795,1830,2030),()=>{
    sprite(c,'home','ear',702*u-6.6,21*u,235*u,285*u)
   })
   sprite(c,'home','head',294*u-6.6,22*u,699*u,629*u)
   const gx=2.5*look+4*beat(q,1580,1770,2150,2400),gy=5.3*look-2*up
   const blink=Math.max(p.blink,beat(q,2110,2180,2220,2330))
   eye(c,182.6+gx,133.9+gy,25,blink,false,1);eye(c,268.7+gx,121+gy,25,blink,false,2)
 })

}
function face(c,p,desk,loss){
 const tension=p.tense||0
 const tx=desk?640:624,ty=desk?604:566
 joint(c,p.hx,p.hy,p.theta,()=>{
   c.translate(-tx,-ty)
   pivot(c,desk?432:410,desk?215:235,p.earL,()=>part(c,'ear_l',294,22,205,356))
   pivot(c,desk?818:832,desk?190:236,p.earR,()=>part(c,'ear_r',702,21,235,285))
   part(c,desk?'face':'head',294,22,699,629)
   if(loss||tension>0){
    c.save();c.globalAlpha=loss?1:tension;part(c,'muzzle',555,413,258,210);c.restore()
   }
   eye(c,540+p.dx,381+p.ey,desk?106:97,p.blink,loss)
   eye(c,786+p.dx,345+p.ey,desk?101:94,p.blink,loss)
   if(!desk)pivot(c,594,215,p.cap,()=>part(c,'cap',404,22-11*Math.abs(p.cap),458,250))
   if(tension>0){
    c.save();c.globalAlpha=tension
    joint(c,872,240+41*p.drip,-.21,()=>{
     c.beginPath();c.moveTo(0,-69);c.bezierCurveTo(-95,41,-20,58,0,58);c.bezierCurveTo(36,58,78,30,0,-69)
     c.fillStyle='#66ddfa';c.fill();c.strokeStyle='#235972';c.lineWidth=9;c.stroke()
     oval(c,-13,2,9,15,'#eaffff')
    })
    c.restore()
   }
 },desk?1.09:1,desk?.95:1)
}
function desk(c,p,t){
 const {tap,joy,grip,tense,roll,turn,breath}=p
 const after=beat(t,1470,1590,1610,1830)
 const release=beat(t,3250,3430,3470,3770)
 const tilt=-.14+1.7*roll+.22*tense-.1*joy+.07*grip+.06*after
 const dip=48*tap-61*joy-41*tense-18*grip+17*release-breath
 pivot(c,354,792,.91*p.wag-.17*tense,()=>part(c,'tail',196,654,189,190))
 part(c,'shirt',312,526+dip*.53,680,282-dip*.53)
 face(c,{hx:552+2*turn-43*tense,hy:604+dip,theta:tilt,earL:.35*tense-.21*p.ear,
   earR:-.21*tense+.19*p.twitch+.29*p.ear,dx:23*p.gaze,ey:p.gazeY-10-7*tense,
   blink:Math.max(p.blink,release),tense,drip:ease(t,2210,2650)},true,false)
 for(const side of [-1,1]){
    const l=side<0,squash=.24*tap+.078*tense,foot=l?54:62
    const raised=(l?64:53)*grip+(l?8:35)*joy+(l?0:21)*after
    joint(c,(l?430:938)-side*(25*tense+10*grip),830-raised,0,()=>{
      joint(c,0,-foot,(l?-.13:.09)-side*(.09*tense+.1*grip),()=>{
       part(c,l?'paw_l':'paw_r',l?-78:-81,l?-74:-64,158,140)
      },l?1.2:1.25,.81)
    },1+.62*squash,1-squash)
 }
}
const rotation=([x,y],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
const add=([a,b],[x,y])=>[a+x,b+y]
function arm(c,sx,sy,hand,side){
 const [x,y]=hand
 const mx=(sx+x)/2+side*(41+.075*Math.abs(sy-y)),my=(sy+y)/2+46
 const shade=c.createLinearGradient(sx,sy,x,y)
 shade.addColorStop(0,'#d57c31');shade.addColorStop(.47,'#ffb85c');shade.addColorStop(.85,'#ffbc6a');shade.addColorStop(1,'#d68139')
 for(const [color,width]of [['#b36b37',110],[shade,104]]){
  c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(mx,my,x,y)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
}
function result(c,p,t,key){
 const win=key==='win',loss=key==='loss',rest=key==='rest'
 const hold=beat(t,492,710,1000,1410),bounce=beat(t,740,882,913,1230)
 const joy=beat(t,280,505,716,1035),second=beat(t,915,1140,1210,1580)
 const stretch=p.stretch,reach=p.reach
 const wag=p.wag*1.55+(win?.32*second:rest?.38*bounce:0)
 const nod=loss?beat(t,1360,1530,1590,1910):win?beat(t,1200,1400,1430,1710):0
 const dy=p.dy*1.2+nod*36-(win?joy*23:rest?22*stretch:0)
 const ang=p.tilt*(loss?1.17:1.45)+(win?.077*second:rest?.1*bounce:-.08*nod)
 const cap=p.cap+(win?-.069*joy+.05*second:loss?.025*nod:0)
 const hx=624+(loss?15*hold:rest?-26*stretch:-21*joy),hy=566+dy
 let left=p.handL,right=p.handR,box,slip
 if(win){
    const a=p.lift,x=990+12*a+22*second,y=627-285*a+30*second
    const angle=.16-.19*joy+.21*second+.036*a
    slip={x,y,angle}
    right=add([x,y],rotation([-102,131],angle))
    left=[401-63*joy,782-146*joy+12*second]
 }else if(loss){
    const a=p.box.theta,hinge=p.box.hinge
    const onBox=(x,y)=>add([hinge,850],rotation([x-hinge,y-850],a))
    box={center:onBox(647,706.5),a}
    left=onBox(443,774)
    const tip=add([594,215],rotation([221,-7-11*Math.abs(cap)],cap))
    const brim=add([hx,hy],rotation([tip[0]-624,tip[1]-566],ang))
    const grip=onBox(851,777)
    right=[grip[0]*(1-reach)+(brim[0]+45)*reach+115*sin(PI*reach),grip[1]*(1-reach)+(brim[1]+5)*reach]
 }else{
    const follow=beat(t,262,830,1150,1750)
    left=[401-166*stretch,782-434*stretch+26*bounce]
    right=[911+128*follow,782-428*follow-25*bounce]
 }
 sprite(c,'common','rack_shadow',204,788,892,70)
 pivot(c,353,719,.43*wag,()=>part(c,'tail',192,568,194,280))
 part(c,'shirt',312,532+dy*.48,680,282-dy*.48)
 arm(c,410,683,left,-1)
 if(!loss)arm(c,872,683,right,1)
 const blink=Math.max(p.blink,nod*.93)
 face(c,{hx,hy,theta:ang,cap,earL:.19*p.ear-.28*stretch+.13*nod,earR:-.22*p.ear+.25*stretch-.16*second,
    dx:1.42*p.gazeX*(1-blink),ey:1.42*p.gazeY*(1-blink)+(loss?6:-4),blink},false,loss)
 if(box){
    joint(c,...box.center,box.a,()=>part(c,'parcel',-216,-182.5,432,365))
    arm(c,879,684,right,1)
 }
 if(slip)joint(c,slip.x,slip.y,slip.angle,()=>part(c,'slip',-148,-175,296,350))
 joint(c,...left,-.13-.62*stretch,()=>part(c,'paw_l',-81,-72,162,144))
 joint(c,...right,.15+.63*stretch-.72*reach,()=>part(c,'paw_r',-81,-72,162,144))
 if(win){
   const u=beat(t,385,560,601,895),v=beat(t,502,670,700,970)
   shine(c,909,148-40*u,58*u);shine(c,1093,112-32*v,32*v,'#fffcea')
 }
}
function after(key,i){
 const m=poses[key],{coords:[x,y,w,h],scale,ax,ay}=m,t=i*1000/30
 return canvas(w*2,h*2,c=>{
   c.drawImage(bare[key],0,0);c.scale(2,2);c.translate(-x,-y)
   const p=m.poses[i]
   if(key==='home'){
      const soft=beat(t,110,1570,1820,3520)
      glow(c,53+37*soft,268,125,'#fff0aa40')
      c.save()
      c.globalAlpha=.83*beat(t,390,705,2530,2900)
      joint(c,350+18*sin(t*.004),198+191*ease(t,300,2930),.64+.95*sin(t*.004),()=>{
        sprite(c,'daylight','blade',-9,-5,18,10)
      },1,.2+.8*Math.abs(cos(t*.005)))
      c.restore()
   }
   c.translate(ax,ay);c.scale(scale,scale)
   if(key==='home')lobby(c,p,t)
   else if(key==='desk'){c.translate(-578,-833);desk(c,p,t)}
   else{c.translate(-666,-854);result(c,p,t,key)}
 })
}
module.exports={init,keys,poses,after,canvas,joint,sprite,glow,shine,oval,beat,ease,clip}

