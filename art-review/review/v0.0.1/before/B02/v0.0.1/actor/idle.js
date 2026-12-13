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
    return {breath, blink, flick, grip, tilt, headDip}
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
    if (blink < .95) {
      g.save()
      g.scale(1,1-blink)
      g.rotate(.14)
      g.drawImage(image,-49,-45)
      g.restore()
    }
    if (blink>.50) {
      g.globalAlpha *= ease((blink-.50)/.4)
      g.beginPath()
      g.moveTo(-28,6)
      g.quadraticCurveTo(-4,-16,28,4)
      g.strokeStyle='#4b2d1c'
      g.lineCap='round'
      g.lineWidth=10
      g.stroke()
    }
    g.restore()
  }
  function draw(ctx, images, x, y, width, seconds=0, reduced=false) {
    const g=ctx, a=images
    const {breath:b, blink, flick, grip, tilt, headDip:dip}=sample(seconds,reduced)
    g.save()
    g.translate(x,y)
    g.scale(width/1000,width/1000)
    // Anchors for the mascot layers are in the original 1254px master.
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    g.drawImage(a.torso,198,570-6*b+2*dip,812,460)
    // Rotate the ear behind the cap, independently of the nod about the neck.
    g.save()
    g.translate(0,-14*b+9*dip)
    rotate(g,630,607,-.6*b+2.5*dip)
    g.save()
    rotate(g,818,190,6*flick)
    g.drawImage(a.ear,702,21)
    g.restore()
    g.drawImage(a.head,294,22)
    eye(g,a.eye_l,540,381,blink)
    eye(g,a.eye_r,786,345,blink)
    g.restore()
    g.restore()
    // A small rock around the loaded lower-left corner, then true bottom contact.
    g.save()
    g.globalAlpha *= 1-.16*tilt
    g.drawImage(a.shadow,241-8*tilt,820,518,55)
    g.restore()
    g.save()
    rotate(g,328,849,-3.4*tilt)
    g.drawImage(a.parcel,271,441,458,458)
    // Paw contact belongs to the face of the parcel, below the two paws.
    g.beginPath()
    g.rect(298,555,401,234)
    g.clip()
    for (const [cx,cy] of [[300+5*grip,721],[727-8*grip,711]]) {
      const falloff = g.createRadialGradient(cx,cy,38,cx,cy,75)
      falloff.addColorStop(0,'rgba(103,45,15,.36)')
      falloff.addColorStop(1,'rgba(103,45,15,0)')
      g.fillStyle=falloff
      g.fillRect(cx-75,cy-75,150,150)
    }
    g.restore()
    // Opposing forearms tighten first. The right paw tracks the lifted corner.
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    g.save()
    g.translate(6+6*grip,-2*b-2*tilt)
    rotate(g,392,766,-3*grip)
    g.drawImage(a.paw_l,299,726)
    g.restore()
    g.save()
    g.translate(-8-7*grip,-2*b-24*tilt)
    rotate(g,924,761,4*grip)
    g.drawImage(a.paw_r,855,722)
    g.restore()
    g.restore()
    g.restore()
  }
  return {draw, sample, files, period, width:1000, height:900}
}())
