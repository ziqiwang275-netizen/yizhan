'use strict'
const {PNG}=require('pngjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'..')
const index={}
const read=name=>PNG.sync.read(fs.readFileSync(path.join(__dirname,'art',name+'.png')))
function save(name,pic){
 const dst=path.join(dir,name+'.png')
 fs.mkdirSync(path.dirname(dst),{recursive:true})
 fs.writeFileSync(dst,PNG.sync.write(pic))
}
function slice(n,p,name,[l,t,r,b]){
 let a=r,d=b,e=l,f=t
 for(let y=t;y<b;y++)for(let x=l;x<r;x++)if(p.data[(p.width*y+x)*4+3]>=12){
 a=Math.min(a,x);d=Math.min(d,y);e=Math.max(e,x);f=Math.max(f,y)
 }
 assert(a>l+4&&d>t+4&&e<r-4&&f<b-4,name)
 const pad=4
 const w=e-a+1+2*pad,h=f-d+1+2*pad
 const part=new PNG({width:w,height:h})
 PNG.bitblt(p,part,a-pad,d-pad,w,h,0,0)
 index[name]={sheet:n,rect:[a-pad,d-pad,w,h],pad,alpha:12}
 save(name,part)
 return part
}
function split(part,key,regions){
 const layers=Object.fromEntries(regions.map(k=>[k,new PNG({width:part.width,height:part.height})]))
 for(const p of Object.values(layers))p.data.fill(0)
 for(let y=0;y<part.height;y++)for(let x=0;x<part.width;x++){
 const i=(y*part.width+x)*4
 if(!part.data[i+3])continue
 const k=key(x,y)
 layers[k].data.writeUInt32LE(part.data.readUInt32LE(i),i)
 }
 for(const [name,pic] of Object.entries(layers))save('props/'+name,pic)
}
for(const [n,names,cut] of [['props',['breath','clear','helper','stamp','sole','hand'],970],['fresh',['fish','tea','pill','tulip','donut','noodles'],1020]]){
 const p=read(n),xs=[0,548,cut,1536]
 assert.equal(p.width,1536)
 for(const [i,k] of names.entries()){
 const j=i%3,t=i<3?0:506
 const part=slice(n,p,(n==='props'?'props':'samples')+'/'+k,[xs[j],t,xs[j+1],i<3?506:1024])
 if(k==='helper')split(part,(x,y)=>y<=91&&(x<183||x>=255)?x<220?'rotor_l':'rotor_r':y>222&&(x<190||x>246)?x<220?'claw_l':'claw_r':'drone',['rotor_l','rotor_r','claw_l','claw_r','drone'])
 }
}
const b=read('belt')
for(const [key,bounds] of [['track',[0,50,b.width,405]],['hood',[40,411,648,887]],['wheel',[690,425,1120,865]],['arrow',[1190,430,1720,865]]])slice('belt',b,'belt/'+key,bounds)
// The repeating part covers the middle, excluding both rigid ends.
const tile=new PNG({width:204,height:92})
PNG.bitblt(b,tile,780,142,204,92,0,0)
save('belt/tread',tile)
index['belt/tread']={sheet:'belt',rect:[780,142,204,92]}
fs.writeFileSync(path.join(__dirname,'slices.json'),JSON.stringify(index,null,2)+'\n')
console.log(index)
