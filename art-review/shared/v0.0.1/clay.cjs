'use strict'
// Lettering for the main action, district signs and parcel labels at phone scale.
// Editable stroke paths on a 100-unit grid. Keep names as text in scene data.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const glyph={
 开:[13,'M13 15H87 M8 51H92 M32 16V50 Q32 75 16 88 M69 16 V89'],
 始:[10.6,'M25 9 Q21 35 10 57 Q24 63 40 81 M8 31 H41 Q39 74 10 90 M69 10 Q60 29 51 40 L88 37 M81 23 L92 43 M54 56 H88 V88 H54 Z'],
 分:[13,'M36 10 Q28 29 9 42 M63 10 Q72 29 91 41 M27 45 H77 L74 80 Q73 92 55 87 M45 46 Q42 75 17 89'],
 拣:[10.5,'M9 29 H36 M23 10V82 Q23 91 13 88 M8 62 L36 51 M45 24 H90 M62 9 Q56 28 43 50 H91 M54 36 H70 V83 Q70 91 60 89 M50 65 Q46 76 38 82 M83 65 L93 80'],
 东:[13,'M11 23 H88 M40 9 L16 51 H87 M55 37 V83 Q55 91 42 88 M28 66 Q20 78 10 84 M76 66 L91 83'],
 西:[11.8,'M9 13 H91 M13 35 H87 V88 H13 Z M38 14 V41 Q38 58 24 66 M61 15 V55 Q61 64 70 63 H83'],
 南:[10,'M10 19 H90 M50 8 V33 M13 90 V35 H87 V84 Q87 92 76 89 M35 46 L40 55 M65 46 L59 55 M29 56 H71 M26 72 H74 M50 58 V88'],
 北:[13,'M11 35 H39 M38 10 V89 M9 81 L38 67 M61 11 V77 Q61 88 72 88 H83 Q92 88 91 72 M62 50 Q79 42 90 30'],
 中:[13.5,'M12 25H88V69H12Z M50 8V92'],
 郊:[10.8,'M27 9 L33 18 M8 24 H53 M21 37 L9 51 M40 37 L52 51 M19 55 Q32 74 50 86 M43 54 Q34 77 10 89 M64 90 V14 H90 L80 43 Q105 78 75 73'],
 区:[12.5,'M89 13 H13 V88 H91 M34 33 L77 69 M74 29 Q62 54 32 71']
}
const paths=Object.fromEntries(Object.entries(glyph).map(([c,[w,p]])=>[c,[w,new Path2D(p)]]))
function letter(g,word,cx,cy,size,color='#40251a'){
 const chars=[...word],step=size*1.045
 g.save();g.translate(cx-(chars.length-1)*step*.5,cy)
 g.strokeStyle=color;g.lineJoin=g.lineCap='round'
 for(const char of chars){
 const [weight,path]=paths[char]
 g.save();g.scale(size/100,size/100);g.translate(-50,-50)
 g.lineWidth=weight;g.stroke(path);g.restore();g.translate(step,0)
 }
 g.restore()
 return step*(chars.length-1)+size
}
// Diffuse edge lighting on a hand-moulded tile, shared by the two three-button rows.
// Top left is the key, the cast shadow is supplied by the scene.
const cache=new Map()
const palette={gold:[255,210,102],sky:[161,216,237],mint:[158,220,178],apricot:[255,170,129],grey:[230,210,187]}
function tile(name,width,height,radius){
 const w=Math.round(width*3),h=Math.round(height*3),r=Math.min(Math.round(radius*3),w*.48,h*.48)
 const key=[name,w,h,r].join('/')
 if(cache.has(key))return cache.get(key)
 const c=createCanvas(w,h),g=c.getContext('2d')
 const rgb=palette[name],pix=g.createImageData(w,h),a=pix.data
 let seed=w*h+8043
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const edge=Math.min(h*.16,r*.67)
 const clamp=(x,l,h)=>Math.min(Math.max(x,l),h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=x+.5,v=y+.5,dx=u-clamp(u,r,w-r),dy=v-clamp(v,r,h-r)
 const d=Math.hypot(dx,dy),inside=r-d
 if(inside<-.5)continue
 const k=(y*w+x)*4,f=clamp(1-inside/edge,0,1)
 const keyLight=-(dx*.42+dy*.86)/(d||1)
 const light=keyLight*f*.29+(1-u/w-v/h)*.053+.009
 const lip=Math.max(0,-keyLight)*f*f*.115
 const spec=Math.max(0,keyLight)*Math.exp(-(((inside-edge*.23)/(edge*.24))**2))
 const grain=(rand()+rand()-1)*12
 for(let j=0;j<3;j++){
 const ch=rgb[j]
 a[k+j]=ch*(1-lip+Math.min(0,light)*.8)+(255-ch)*(Math.max(0,light)+spec*.305)+grain
 }
 a[k+3]=255*clamp(inside+.5,0,1)
 }
 g.putImageData(pix,0,0)
 if(cache.size>48)cache.clear()
 cache.set(key,c);return c
}
module.exports={tile,letter}
