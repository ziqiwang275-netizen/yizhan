// Render exact proof timing from nine parts rather than interpolating screenshots.
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {base,rig}=require('./home.cjs')
const path=require('node:path')
const win=require('./windows.json').find(c=>c.width===390)
const fps=30,scale=2,W=win.width*scale,H=win.height*scale
async function main(){
 const layers={},images={}
 for(const [k,l] of Object.entries(win.layers))layers[k]=await loadImage(path.resolve(base,l.src))
 for(const [k,file] of Object.entries(rig.files))images[k]=await loadImage(path.resolve(base,'actor',file))
 const buffer=()=>{
 const pic=createCanvas(W,H),g=pic.getContext('2d')
 g.scale(scale,scale);g.imageSmoothingQuality='high'
 return {g,pic}
 }
 const flat=keys=>{
 const {g,pic}=buffer()
 for(const k of keys)g.drawImage(layers[k],...win.layers[k].rect)
 return pic
 }
 const back=flat(['back']),front=flat(['front','normal','challenge','alerts','start'])
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',path.resolve(base,'idle.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const closed=once(ff,'close')
 const {g,pic}=buffer(),[x,y,w,h]=win.layers.leaf.rect
 for(let i=0;i<Math.round(fps*rig.period);i++){
 const seconds=i/fps
 g.drawImage(back,0,0,win.width,win.height)
 g.save();g.translate(x+w*.08,y+h*.08)
 g.rotate(1.7*Math.PI/180*Math.sin(2*Math.PI*seconds/5.4))
 g.drawImage(layers.leaf,-w*.08,-h*.08,w,h);g.restore()
 rig.draw(g,images,...win.actor,seconds,false)
 g.drawImage(front,0,0,win.width,win.height)
 if(!ff.stdin.write(Buffer.from(pic.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 const [code]=await closed
 if(code!==0)throw Error('ffmpeg status '+code)
 console.log('Encoded',rig.period,'seconds at',fps,'fps')
}
main().catch(e=>{console.error(e);process.exitCode=1})
