// HOME-07 / HOME-13. Stateless Canvas 2D player for Node and browsers.
;(function (api) {
  if (typeof module === 'object' && module.exports) module.exports = api
  else globalThis.AchaiIdle = api
})(function () {
  'use strict'
  const files = {}
  for (const key of ['torso','ear','head','eye_l','eye_r','parcel','shadow','paw_l','paw_r']) {
    files[key] = 'parts/' + key + '.png'
  }
  const period = 10.8
  const rad = Math.PI / 180
  const ease = v => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, v)))) / 2
  function segment(t, a, b, c, d) {
    return ease((t-a)/(b-a)) * (1-ease((t-c)/(d-c)))
  }
  function sample(seconds, reduced) {
    const t = reduced || !Number.isFinite(seconds) ? 0 : ((seconds % period) + period) % period
    const breath = .5 - .5 * Math.cos(2 * Math.PI * t / 3.6)
    const blink = Math.max(...[1.81, 5.46, 8.77].map(s => segment(t, s, s+.070, s+.13, s+.235)))
    const flick = segment(t, 3.04, 3.19, 3.20, 3.38) - .34 * segment(t, 3.38, 3.48, 3.49, 3.71)
    const grip = segment(t, 6.31, 6.55, 7.48, 7.89)
    const tilt = segment(t, 6.47, 6.95, 7.04, 7.41)
    const headDip = segment(t, 6.16, 6.66, 7.08, 7.76)
    // The eyes find the parcel before the neck moves. The box rests on the
    // counter before the wrists take its weight and the curl follows through.
    const look = segment(t, 6.01, 6.22, 7.19, 7.61)
    const settle = segment(t, 7.41, 7.47, 7.48, 7.66)
    const tail = segment(t, 7.445, 7.62, 7.64, 7.87) - .22*segment(t,7.87,7.995,8.015,8.20)
    return {breath, blink, flick, grip, tilt, headDip, look, settle, tail}
  }
  function rotate(g,x,y,degrees) {
    g.translate(x,y)
    g.rotate(degrees*rad)
    g.translate(-x,-y)
  }
  function eye(g, image, x, y, blink) {
    g.save()
    g.translate(x,y)
    g.rotate(-.14)
    // Occlude the eye rather than compressing its highlight. Both lids meet
    // along the same arc and the pupil never doubles with the closed pose.
    const close=ease((blink-.55)/.30)
    if (blink>0) {
      const gap=Math.max(5,46*(1-blink)),half=44-16*close
      const rim=15-12.5*close,bend=-27+12.5*close,round=1.9*close*gap
      g.beginPath()
      g.moveTo(-half,rim-gap)
      g.quadraticCurveTo(0,bend-gap,half,rim-gap)
      g.quadraticCurveTo(half+round,rim,half,rim+gap)
      g.quadraticCurveTo(0,bend+gap,-half,rim+gap)
      g.quadraticCurveTo(-half-round,rim,-half,rim-gap)
      g.closePath()
      g.clip()
    }
    g.rotate(.14)
    if (close<1) g.drawImage(image,-49,-45)
    if (close>0) {
      g.globalAlpha *= close
      g.fillStyle='#4b2d1c'
      g.fillRect(-49,-45,98,90)
    }
    g.restore()
  }
  function coat(g,a,dy,tail) {
    const body = () => g.drawImage(a.torso,198,570,812,460)
    // Tail in the rear, apron between the curl and the bent arms.
    g.save()
    if (tail) rotate(g,365,943,6*tail)
    g.beginPath()
    g.rect(182,746,194,276)
    g.clip()
    body()
    g.restore()
    g.save()
    g.beginPath()
    // Pin the hem to the counter while the shoulders rise.
    g.translate(0,-29-dy)
    g.moveTo(375,818)
    g.bezierCurveTo(358,847,354,944,365,990)
    g.quadraticCurveTo(371,1039,415,1039)
    g.lineTo(853,1039)
    g.quadraticCurveTo(883,1039,884,987)
    g.quadraticCurveTo(886,900,872,818)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,296,235,222,85,325,814,314,230)
    g.drawImage(a.torso,294,235,222,85,638,814,285,230)
    const shade=g.createLinearGradient(342,0,892,0)
    shade.addColorStop(0,'rgba(39,25,11,.29)')
    shade.addColorStop(.08,'rgba(40,25,11,.13)')
    shade.addColorStop(.19,'rgba(40,25,11,.44)')
    shade.addColorStop(.78,'rgba(40,25,11,.42)')
    shade.addColorStop(.94,'rgba(40,25,11,.18)')
    shade.addColorStop(1,'rgba(40,25,11,.36)')
    g.fillStyle=shade
    g.fillRect(310,802,630,250)
    g.restore()
    // Leave the upper sleeves in place and hide the original hanging paws.
    g.save()
    g.beginPath()
    g.moveTo(310,574)
    g.lineTo(972,574)
    g.lineTo(972,730)
    g.lineTo(900,804)
    g.lineTo(864,830)
    g.lineTo(373,830)
    g.lineTo(327,743)
    g.lineTo(310,739)
    g.closePath()
    g.clip()
    body()
    // Keep the short span of bib above the parcel free of a cropped badge.
    for (const x of [620,673]) g.drawImage(a.torso,456,123,32,39,x,716,54,46)
    g.restore()
  }
  function cuffs(g,a) {
    g.save()
    g.beginPath()
    g.moveTo(305,664)
    g.lineTo(487,664)
    g.quadraticCurveTo(490,738,477,765)
    g.quadraticCurveTo(467,786,458,777)
    g.bezierCurveTo(434,745,340,704,327,745)
    g.lineTo(305,728)
    g.closePath()
    g.moveTo(797,665)
    g.lineTo(966,655)
    g.lineTo(966,732)
    g.lineTo(949,738)
    g.quadraticCurveTo(936,706,861,769)
    g.quadraticCurveTo(846,783,833,759)
    g.quadraticCurveTo(807,707,797,665)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,198,570,812,460)
    g.restore()
  }
  function draw(ctx, images, x, y, width, seconds=0, reduced=false) {
    const g=ctx, a=images
    const {breath:b, blink, flick, grip, tilt, headDip:dip, look, settle, tail}=sample(seconds,reduced)
    g.save()
    g.translate(x,y)
    g.scale(width/1000,width/1000)
    // Anchors for the mascot layers are in the original 1254px master.
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    const dy=-29-6*b+2*dip+3*settle
    g.save()
    g.globalAlpha*=.65
    g.drawImage(a.shadow,279,990,686,38)
    g.restore()
    g.save()
    g.translate(0,dy)
    coat(g,a,dy,tail)
    g.restore()
    // Rotate the ear behind the cap, independently of the nod about the neck.
    g.save()
    g.translate(0,-14*b+9*dip)
    rotate(g,630,607,-.6*b+2.5*dip)
    g.save()
    rotate(g,818,190,6*flick)
    g.drawImage(a.ear,702,21)
    g.restore()
    g.drawImage(a.head,294,22)
    eye(g,a.eye_l,540+2*look,381+6*look,blink)
    eye(g,a.eye_r,786-2*look,345+6*look,blink)
    g.restore()
    g.restore()
    // A small rock around the loaded lower-left corner, then true bottom contact.
    g.save()
    // A single contact shadow tightens at the loaded left corner as the
    // right edge rises. Its centre stays on the wood when the box lands.
    g.globalAlpha *= 1-.10*tilt
    g.drawImage(a.shadow,292-5*tilt,826-1.5*tilt+2*settle,416-126*tilt,43+3*tilt-4*settle)
    g.restore()
    g.save()
    rotate(g,360,850,-3.4*tilt)
    g.drawImage(a.parcel,316,522,368,368)
    // The shadows are clipped to the front panel, behind each curved wrist.
    g.beginPath()
    g.rect(338,605,324,204)
    g.clip()
    const wristY=(dy+29)*1000/1254
    for (const [cx,cy] of [[350+5*grip+9*tilt,690+wristY],[648-8*grip+9*tilt,695+wristY]]) {
      const falloff = g.createRadialGradient(cx,cy,38,cx,cy,75)
      falloff.addColorStop(0,'rgba(103,45,15,.36)')
      falloff.addColorStop(1,'rgba(103,45,15,0)')
      g.fillStyle=falloff
      g.fillRect(cx-75,cy-75,150,150)
    }
    g.restore()
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    g.save()
    // Bend the arms inwards under the cuffs without obscuring the barcode.
    g.translate(8+3*grip,dy-2*tilt)
    rotate(g,392,766,-31-3*grip)
    g.drawImage(a.paw_l,299,698,156,278)
    g.restore()
    g.save()
    g.beginPath()
    g.moveTo(828,678)
    g.lineTo(943,678)
    g.quadraticCurveTo(961,731,948,762)
    g.lineTo(981,970)
    g.lineTo(583,1000)
    g.closePath()
    g.clip()
    g.translate(-16-4*grip,dy-19*tilt)
    rotate(g,894,763,34+4*grip)
    g.drawImage(a.paw_r,847,694,149,278)
    g.restore()
    g.translate(0,dy)
    cuffs(g,a)
    g.restore()
    g.restore()
  }
  return {draw, sample, files, period, width:1000, height:900}
}())
