import * as T from 'three'
import { angle, pixel, seconds, W, H, TAU } from '../engine.js'
import { landscape } from '../substrate.js'
import { height } from './print.js'
import { compose } from './composition.js'

const canvas = document.querySelector('#film')
const play = document.querySelector('#play')
const status = document.querySelector('#status')
const capture = new URLSearchParams(location.search).has('render')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const duration = seconds * 2
const cycle = t => t - Math.floor(t)

async function start() {
  await Promise.all([...document.fonts].map(f => f.load()))
  const gl = new T.WebGLRenderer({
    canvas, antialias:true, preserveDrawingBuffer:capture, powerPreference:'high-performance',
  })
  gl.autoClear = false
  gl.setClearColor(0x020103)
  const sky = landscape()
  const scroll = new T.Scene()
  const camera = new T.OrthographicCamera(0,W,0,height,.1,5000)
  camera.position.z = 2000
  compose(scroll)

  const limits = gl.getContext()
  const cap = Math.min(limits.getParameter(limits.MAX_RENDERBUFFER_SIZE),
    limits.getParameter(limits.MAX_VIEWPORT_DIMS)[1])
  function resize(n) {
    n = Math.min(n, Math.floor(cap * W / height))
    gl.setSize(n, Math.round(n*height/W), false)
    pixel.value = n/W
  }
  function draw(t) {
    const w = canvas.width, h = canvas.height
    const strip = Math.round(w*H/W)
    gl.clear()
    // The sun, its moon and the engraving are the actual Substrate scene.
    angle.value = TAU*cycle(2*t)
    for (const bottom of [h-strip,0]) {
      gl.setViewport(0,bottom,w,strip)
      gl.render(sky.scene,sky.camera)
    }
    // Start at the full crown, so the paused and printed editions retain it.
    angle.value = TAU*cycle(t+.5)
    gl.setViewport(0,0,w,h)
    gl.render(scroll,camera)
  }

  let time=0, origin=0, playing=false, request
  function tick(now) {
    time=cycle((now-origin)/(1000*duration))
    draw(time)
    request=requestAnimationFrame(tick)
  }
  function schedule() {
    cancelAnimationFrame(request)
    if (!playing || document.hidden) return
    origin=performance.now()-time*duration*1000
    request=requestAnimationFrame(tick)
  }
  function toggle(on=!playing) {
    playing=on
    play.classList.toggle('paused',!playing)
    play.title=playing ? 'Pause · Space' : 'Play · Space'
    play.setAttribute('aria-label',playing ? 'Pause' : 'Play')
    schedule()
  }

  if (capture) {
    resize(W)
    window.future = {
      duration, resize,
      frame(t,format='png') {
        draw(t)
        return canvas.toDataURL('image/'+format,.97).split(',')[1]
      },
    }
  } else {
    const fit=()=>{
      const w=Math.min(W, Math.max(800,Math.ceil(canvas.clientWidth*devicePixelRatio/16)*16))
      if (w!==canvas.width) {resize(w); draw(time)}
    }
    resize(W)
    new ResizeObserver(fit).observe(canvas)
    play.hidden=false
    play.onclick=canvas.onclick=()=>toggle()
    document.addEventListener('visibilitychange',schedule)
    reduced.addEventListener('change',()=>toggle(!reduced.matches))
    window.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.code==='Space' && e.target!==play) {e.preventDefault();toggle()}
      if (e.key.toLowerCase()==='g') document.querySelector('main').classList.toggle('github')
    })
  }
  draw(0)
  if (!capture) toggle(!reduced.matches)
  status.hidden=true
}

start().catch(error=>{
  console.error(error)
  status.textContent='This edition requires WebGL 2. Open the accompanying GIF to view it offline.'
})
