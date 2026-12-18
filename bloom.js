// Tulip centres and radii in the original 1024 × 1536 illustration.
const heads = [
  [556,115,115,101], [300,151,94,90], [816,151,102,101],
  [150,275,90,84], [674,272,101,95], [451,272,113,98],
  [927,373,100,96], [263,389,87,92], [146,519,101,88],
  [547,447,117,100], [797,462,101,95], [361,564,103,109],
  [841,610,112,101], [637,636,102,95]
]
const bouquet = find('#flowers img')
const canvas = find('canvas')
const ctx = canvas.getContext('2d')
const replay = find('#replay')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const layer = document.createElement('canvas')
layer.width = 128
layer.height = 192
const base = layer.getContext('2d')
const random = Math.random
let frame

function particles() {
  const pixels = []
  for (let y = 0; y < 192; y++) {
    for (let x = 0; x < 128; x++) {
      const X = x*8+4, Y = y*8+4
      let index = -1, nearest = 1
      if (Y < 740) heads.forEach(([cx,cy,rx,ry],i) => {
        const distance = ((X-cx)/rx)**2 + ((Y-cy)/ry)**2
        if (distance < nearest) { nearest = distance; index = i }
      })
      // Assemble the paper and stems from the bottom, then each flower.
      let start = Math.abs(115-y)*7 + random()*350
      let dx = (random()-.5)*95, dy = 32+random()*55
      if (index >= 0) {
        const [cx,cy] = heads[index]
        start = 1150 + index*235 + (cy-Y)*1.8 + random()*450
        dx = (cx-512)/6 + (random()-.5)*85
        dy = -70-random()*90
      } else if (Y>935) {
        start = 4550 + (Y-935)*.95 + Math.abs(X-480)*.6 + random()*300
        dx = Math.sign(X-480)*(45+random()*80)
        dy = random()*60
      }
      pixels.push({x,y,start,dx,dy,bend:(random()-.5)*50})
    }
  }
  return pixels.sort((a,b)=>a.start-b.start)
}

function assemble() {
  cancelAnimationFrame(frame)
  canvas.hidden = true
  bouquet.style.opacity = 1
  if (reduced.matches || !bouquet.naturalWidth) return
  const queue = particles()
  base.clearRect(0,0,128,192)
  base.imageSmoothingQuality = 'high'
  base.drawImage(bouquet,0,0,128,192)
  const tiles = document.createElement('canvas')
  tiles.width = 128
  tiles.height = 192
  tiles.getContext('2d').drawImage(layer,0,0)
  base.clearRect(0,0,128,192)
  ctx.imageSmoothingEnabled = false
  canvas.hidden = false
  bouquet.style.opacity = 0
  const begin = performance.now()
  let first = 0
  function draw(now) {
    const time = now-begin
    ctx.clearRect(0,0,384,512)
    while (first < queue.length && queue[first].start+950 <= time) {
      const {x,y} = queue[first++]
      base.drawImage(tiles,x,y,1,1,x,y,1,1)
    }
    // Grow foliage behind the blossoms while their pixels are in flight.
    if (time < 6100) {
      ctx.save()
      ctx.translate(128,160)
      ctx.globalAlpha = Math.min(1,Math.max(0,(6100-time)/500))
      for (const [cx,cy] of heads) {
        const growth = Math.max(0,Math.min(1,(time-350)/1350))
        ctx.save()
        ctx.translate(61,108)
        const dx = cx/8-61, dy = cy/8-108
        ctx.rotate(Math.atan2(dx,-dy))
        const length = Math.hypot(dx,dy)*growth
        ctx.fillStyle = '#516020'
        ctx.fillRect(-1,-length,2,length)
        for (const side of [-1,1]) {
          ctx.fillStyle = side < 0 ? '#364810' : '#70802b'
          ctx.beginPath()
          ctx.moveTo(0,0)
          ctx.quadraticCurveTo(side*12,-length*.5,side*7,-length)
          ctx.quadraticCurveTo(0,-length*.6,0,0)
          ctx.fill()
        }
        ctx.restore()
      }
      ctx.restore()
    }
    ctx.drawImage(layer,128,160)
    for (let i=first; i<queue.length && queue[i].start<=time; i++) {
      const {x,y,start,dx,dy,bend} = queue[i]
      const p = (time-start)/950, remaining = (1-p)**2
      const u = Math.round(x+dx*remaining+bend*Math.sin(p*Math.PI))
      const v = Math.round(y+dy*remaining)
      ctx.globalAlpha = Math.min(1,p*4)
      ctx.drawImage(tiles,x,y,1,1,128+u,160+v,1,1)
    }
    ctx.globalAlpha = 1
    if (first === queue.length) {
      const mix = Math.min(1,Math.max(0,(time-6500)/650))
      bouquet.style.opacity = mix
      canvas.style.opacity = 1-mix
      if (mix === 1) { canvas.hidden = true; return }
    } else canvas.style.opacity = 1
    frame = requestAnimationFrame(draw)
  }
  draw(begin)
}
replay.onclick = assemble
reduced.onchange = assemble
if (bouquet.complete) assemble()
else bouquet.addEventListener('load',assemble,{once:true})
window.restartIfReady=()=>{if(canvas.hidden)assemble()}
