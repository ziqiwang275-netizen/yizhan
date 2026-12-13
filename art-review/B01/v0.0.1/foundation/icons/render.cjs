// 离线软陶浮雕器。由路径生成高度场和法线，使用左上主光、接触阴影和细砂纹。
const fs=require('node:fs')
const path=require('node:path')
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const sharp=require('sharp')
const {states,navigation,inverse}=require('./shapes.cjs')
const variants={...states,...navigation,...inverse}
const dst=path.join(__dirname,'png')
const K=3,N=192*K
const make=()=>createCanvas(N,N)
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))
function coverage(parts){
  const ctx=make().getContext('2d')
  ctx.scale(K,K)
  ctx.lineJoin='round';ctx.lineCap='round'
  for(const p of parts){
    if(p.d){
      const shape=new Path2D(p.d)
      if(p.w){ctx.lineWidth=p.w;ctx.stroke(shape)}
      else ctx.fill(shape)
    } else {
      ctx.beginPath()
      if(p.w)ctx.roundRect(p.x,p.y,p.w,p.h,p.r)
      else ctx.arc(p.x,p.y,p.r,0,Math.PI*2)
      ctx.fill()
    }
  }
  return ctx.getImageData(0,0,N,N)
}
function height(mask,radius){
  const src=mask.data
  let field=new Float32Array(N*N)
  const corners=[1,Math.SQRT2,Math.sqrt(5)]
  for(let p=0;p<field.length;p++){
    if(!src[p*4+3])continue
    field[p]=Math.min(field[p-1]+corners[0],field[p-N]+1,
      Math.min(field[p-N-1],field[p-N+1])+corners[1],
      Math.min(field[p-N*2-1],field[p-N*2+1],field[p-N-2],field[p-N+2])+corners[2])
  }
  for(let p=field.length-1;p>=0;p--){
    if(!field[p])continue
    field[p]=Math.min(field[p],field[p+1]+1,field[p+N]+1,
      Math.min(field[p+N-1],field[p+N+1])+corners[1],
      Math.min(field[p+N*2-1],field[p+N*2+1],field[p+N-2],field[p+N+2])+corners[2])
  }
  for(let p=0;p<field.length;p++){
    const d=field[p]/K
    field[p]=radius*Math.sqrt(1-(1-Math.min(1,d/radius))**2)+0.045*d
  }
  // Smooth tiny quantization errors along the bevel while preserving notches.
  const aux=new Float32Array(field.length)
  for(let i=0;i<3;i++){
    for(let p=N*2;p<field.length-2*N;p++)aux[p]=(field[p-2]+field[p+2]+4*(field[p-1]+field[p+1])+6*field[p])/16
    for(let p=N*2;p<field.length-2*N;p++)field[p]=(aux[p-2*N]+aux[p+2*N]+4*(aux[p-N]+aux[p+N])+6*aux[p])/16
  }
  return field
}
function layer({color,bevel,shapes}){
  const mask=coverage(shapes),z=height(mask,bevel)
  const data=mask.data,base=rgb(color)
  const out=make(),ctx=out.getContext('2d')
  const surface=make()
  let seed=103
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)-.5
  for(let p=0;p<z.length;p++){
    if(!data[p*4+3])continue
    const x=p%N,y=Math.floor(p/N)
    const dx=(z[p+K]-z[p-K])*.5,dy=(z[p+N*K]-z[p-N*K])*.5
    const a=1/Math.sqrt(1+dx*dx+dy*dy)
    const lambert=(dx*.413+dy*.556+.72)*a
    const sheen=Math.pow(Math.max(0,(dx*.26+dy*.36+.896)*a),10)
    const tint=1+(lambert-.72)*.34+(.5-(x+y*1.6)/(N*2.6))*.16
    const grain=(rand()+rand()+rand())*10
    for(let j=0;j<3;j++)data[p*4+j]=base[j]*tint+(255-base[j])*(sheen*.148+.012)+grain
  }
  surface.getContext('2d').putImageData(mask,0,0)
  ctx.drawImage(surface,0,0)
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='rgb('+base.map((v,i)=>Math.round(v*[.7,.58,.52][i])).join(',')+')'
  ctx.fillRect(0,0,N,N)
  const composite=make(),draw=composite.getContext('2d')
  const depth=Math.max(2,Math.round(bevel*.42))
  for(let d=depth*K;d>0;d--)draw.drawImage(out,d*.27,d)
  draw.drawImage(surface,0,0)
  return composite
}
function aabb(raw,n){
  let x0=n,y0=n,x1=-1,y1=-1
  for(let p=0;p<n*n;p++){
    if(raw[p*4+3]<8)continue
    let x=p%n,y=Math.floor(p/n)
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
  }
  return [x0,y0,n-1-x1,n-1-y1]
}
async function exportOne(name,def){
  const icon=make(),ctx=icon.getContext('2d')
  def.layers.forEach((part,i)=>{
    const relief=layer(part)
    ctx.save()
    if(i){
      const shadow=make(),s=shadow.getContext('2d')
      s.drawImage(relief,0,0);s.globalCompositeOperation='source-in'
      s.fillStyle='#281609';s.fillRect(0,0,N,N)
      ctx.globalCompositeOperation='source-atop'
      ctx.filter='blur('+2.1*K+'px)'
      ctx.globalAlpha=.42;ctx.drawImage(shadow,K,2*K)
    }
    ctx.restore();ctx.drawImage(relief,0,0)
  })
  const raw=ctx.getImageData(0,0,N,N).data
  const buffer=await sharp(Buffer.from(raw),{raw:{width:N,height:N,channels:4}}).resize(192,192).png({compressionLevel:9}).toBuffer()
  const decoded=await sharp(buffer).raw().toBuffer({resolveWithObject:true})
  if(decoded.info.width!==192||decoded.info.height!==192||decoded.info.channels!==4)throw Error('decode '+name)
  const margins=aabb(decoded.data,192)
  if(Math.min(...margins)<6)throw Error('trim '+name)
  fs.writeFileSync(path.join(dst,name+'.png'),buffer)
  return {name,title:def.title,bytes:buffer.length,margins}
}
async function run(){
  fs.mkdirSync(dst,{recursive:true})
  const files=[]
  for(const [name,def] of Object.entries(variants))files.push(await exportOne(name,def))
  const total=files.reduce((sum,o)=>sum+o.bytes,0)
  const inventory={version:'0.0.1',size:[192,192],origin:[96,96],minLogicalPx:24,maxLogicalPx:48,
     insetOrder:['left','top','right','bottom'],totalBytes:total,rgba8UpperBound:files.length*192*192*4,files}
  fs.writeFileSync(path.join(__dirname,'inventory.json'),JSON.stringify(inventory,null,2)+'\n')
  console.table(files)
  console.log('PNG',total,'bytes')
}
run().catch(e=>{console.error(e);process.exitCode=1})
