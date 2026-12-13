// Export non-overlapping regions from the transparent HOME art atlases.
// Each source sheet stays lossless. alpha is never keyed against a background.
const {PNG}=require('pngjs'), fs=require('node:fs'), path=require('node:path'), sharp=require('sharp')
const base=path.resolve(__dirname,'..'),dir=path.join(base,'scene')
fs.mkdirSync(dir,{recursive:true})
const manifest={}
const get=name=>PNG.sync.read(fs.readFileSync(path.join(__dirname,'art',name+'.png')))
const store=(key,im)=>fs.writeFileSync(path.join(dir,key+'.png'),PNG.sync.write(im))
const elevation=get('frontage'),street=get('garden'),cabinet=get('cabinet')
function slice(img,key,x1,y1,x2,y2){
 let l=x2,t=y2,r=x1,b=y1
 for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)if(img.data[4*(x+img.width*y)+3]>=25){
 l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const pic=new PNG({width:r-l+9,height:b-t+9})
 pic.data.fill(0)
 const x=Math.max(x1,l-4),y=Math.max(y1,t-4)
 PNG.bitblt(img,pic,x,y,Math.min(r+5,x2)-x,Math.min(b+5,y2)-y,4+x-l,4+y-t)
 manifest[key]={sheet:img===street?'garden':img===cabinet?'cabinet':'frontage',sourceRect:[x,y,Math.min(r+5,x2)-x,Math.min(b+5,y2)-y],offset:[4+x-l,4+y-t],size:[pic.width,pic.height]}
 store(key,pic)
 return pic
}
function pieces(pic,name,layers){
 const used={},part=new PNG({width:pic.width,height:pic.height})
 for(const key of Object.keys(layers).reverse()){
 part.data.fill(0)
 let count=0
 for(let y=0;y<pic.height;y++)for(let x=0;x<pic.width;x++){
 const index=y*pic.width+x
 if(used[index]||!pic.data[4*index+3])continue
 if(name==='sign'&&key!=='rim'){
 const i=index*4,[red,green,blue]=[pic.data[i],pic.data[i+1],pic.data[i+2]]
 if(green<142||red-green>102||blue<63)continue
 }
 if(!layers[key](x,y,pic.data[index*4],pic.data[index*4+1]))continue
 used[index]=1
 part.data.writeUInt32LE(pic.data.readUInt32LE(4*index),4*index);count++
 }
 if(!count)throw Error('empty layer '+key)
 store(name+'_'+key,part)
 }
}
async function main(){
 const sign=slice(elevation,'sign',0,0,1254,380)
 slice(elevation,'canopy',0,380,1254,630)
 slice(cabinet,'stockroom',0,0,cabinet.width,cabinet.height)
 const van=slice(street,'van',0,0,630,615)
 slice(street,'vine',630,0,1254,615)
 slice(street,'leaves',0,639,630,1254)
 slice(street,'succulent',630,639,1254,1254)
 // Source-space masks define editable registration groups. All groups share
 // an origin and reassemble exactly. No hidden surfaces are invented.
 pieces(van,'van',{
 body:()=>true,
 cargo:(x,y)=>x<195&&y<285+x*.075&&y>(x<30?70:66),
 wheels:(x,y)=>(x<170&&y>292&&((x-101)/51)**2+((y-351)/62)**2<1.13)||(x>=163&&x<=266&&y>350+(x-163)*.1)||(x>337&&y>=322+(x-337)*.05&&((x-399)/61)**2+((y-375)/59)**2<1.13),
 paw:(x,y,r,g)=>x>=36&&x<=146&&y>117&&y<236&&r>g+8&&r>156
 })
 pieces(sign,'sign',{
 rim:()=>true,
 yi:(x,y)=>x>94&&x<346&&y>=47&&y<265&&x<341,
 zhan:(x,y)=>x>=341&&x<558&&y>=47&&y<265,
 bu:(x,y)=>x>=558&&x<753&&y>=47&&y<265,
 huang:(x,y)=>x>=753&&x<1008&&y>=47&&y<265
 })
 await sharp(path.join(dir,'van.png')).resize({width:192}).png().toFile(path.join(dir,'van_far.png'))
 await sharp(path.join(__dirname,'art','street.png')).webp({quality:96}).toFile(path.join(dir,'street.webp'))
 fs.writeFileSync(path.join(__dirname,'slices.json'),JSON.stringify(manifest,null,2))
 console.log(manifest)
}
main().catch(e=>{console.error(e);process.exitCode=1})
