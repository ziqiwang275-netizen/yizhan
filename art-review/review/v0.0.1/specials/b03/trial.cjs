'use strict'
// Keep B03's existing offline touch behaviour; only swap what paints the behind-the-finger layers.
const {assert,save,scripts}=require('./common.cjs')
const {template}=require('./samples.cjs')
const files=[...scripts.concat('B04/v0.0.1/buttons/source/motion.js').map(f=>'../../../../'+f),'draw.js','cues.js','gallery.js']
const tags=files.map(f=>'<script src="'+f+'"></script>').join('\n')
let html=template
function change(from,to){
 const start=html.indexOf(from)
 assert(start>=0&&html.indexOf(from,start+from.length)<0,from.slice(0,65))
 html=html.replace(from,()=>to)
}
function span(start,end,replacement){
 const l=html.indexOf(start),r=html.indexOf(end,l+1)
 assert(l>=0&&r>l,start)
 change(html.slice(l,r),replacement+'\n')
}
change('局内校样<span','分层试拖<span')
change('仅供离线试读。','<a href="index.html" style="color:inherit">回到分层校样</a>　仅供离线试读。')
span('<script id="data"','<script>\n\'use strict\'',tags)
change("const {screens,packages:source,parts} = JSON.parse($('data').textContent)",[
 "const root='../../../../../',q=SortGallery",
 "const screens=q.entries.map(e=>({...e.o,...e.o.layout,labels:e.o.rack.labels,counts:e.o.rack.counts,route:e.id}))"
].join('\n'))
change("const ctx = $('scene').getContext('2d')","const ctx = $('scene').getContext('2d',{willReadFrequently:true})")
change('let win, plate, still, icons, belt,','let win, stage, icons, belt,')
span('const imagesReady =','function say(',[
 'async function layers(win){',
 ' const refs=q.trial[win.route].files,i=q.windows.indexOf(win.id),group="L"+win.level',
 ' const im=Object.fromEntries(await Promise.all(refs.map(async f=>[f,await decode(root+f)])))',
 ' const bind=k=>SortLayers.bind(q,group+"-"+k,i,im)',
 ' const hero=bind("hero"),moving=bind("moving"),stationary=bind("pause")',
 ' const ui={...stationary.ui,...moving.ui}, icons=Object.fromEntries(Object.entries(ui).filter(([k])=>/^(fresh|region)_/.test(k)))',
 ' return {hero,moving,stationary,ui,icons}',
 '}'
].join('\n'))
change('  // Reuse the printed heads on the plate, without re-typesetting any text.','  // Restore just the nameplate strip in front of a crossing parcel.')
change('  ctx.drawImage(plate,0,0,win.W,win.H)','  stage.moving.heads(ctx)')
span("  ctx.drawImage(view==='still'?still:plate","  if(view!=='still')BeltFX",[
 "  if(view==='still')stage.hero.render(ctx)",
 "  else (view==='drag'?stage.stationary:stage.moving).render(ctx,{backdrop:true,playback:{paused:view==='drag',press:ButtonFX.value(pulse,now)},reduced:reduced.matches})"
].join('\n'))
span('    const images=await Promise.all([decode(win.still)',"    frame.dataset.ready='true'",[
 '    const current=await layers(win)',
 '    if(request!==version)return',
 '    stage=current;icons=stage.icons;belt=stage.ui'
].join('\n'))
assert(!html.includes('drawImage(plate')&&!html.includes('decode(win.still')&&!html.includes('__DATA__'))
save('trial.html',html)
module.exports={tags}
