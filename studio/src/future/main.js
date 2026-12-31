import * as T from 'three'
import { angle, pixel, seconds, W, H, TAU } from '../engine.js'
import { landscape } from '../substrate.js'
import { margins } from './composition.js'

const canvas = document.querySelector('#film')
const main = document.querySelector('main')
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
  const paper = margins()

  const limits = gl.getContext()
  const cap = Math.min(limits.getParameter(limits.MAX_RENDERBUFFER_SIZE),
    limits.getParameter(limits.MAX_VIEWPORT_DIMS)[1])
  function resize(n,aspect) {
    n = Math.min(n, Math.floor(cap/aspect))
    gl.setSize(n,Math.round(n*aspect),false)
    pixel.value = n/W
  }
  function draw(t) {
    const w = canvas.width, h = canvas.height
    const strip = Math.round(w*H/W)
    gl.clear()
    angle.value = TAU*cycle(2*t)
    gl.setViewport(0,h-strip,w,strip)
    gl.render(sky.scene,sky.camera)
    // Keep the original sky's aspect ratio even when the essay reflows.
    const overlap=Math.round(w*140/W)
    angle.value = TAU*cycle(t)
    gl.setViewport(0,0,w,h-strip+overlap)
    gl.render(paper.scene,paper.camera)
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
    main.style.width='100%'
    const fit=()=>resize(innerWidth,Math.ceil(main.getBoundingClientRect().height)/innerWidth)
    fit()
    window.future = {duration,draw,fit}
  } else {
    const fit=()=>{
      const w=Math.min(W, Math.max(800,Math.ceil(canvas.clientWidth*devicePixelRatio/16)*16))
      resize(w,canvas.clientHeight/canvas.clientWidth)
      draw(time)
    }
    fit()
    new ResizeObserver(fit).observe(canvas)
    play.hidden=false
    main.onclick=e=>{
      if (e.target.closest('button') || window.getSelection().isCollapsed) toggle()
    }
    document.addEventListener('visibilitychange',schedule)
    reduced.addEventListener('change',()=>toggle(!reduced.matches))
    window.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.code==='Space' && e.target!==play) {e.preventDefault();toggle()}
      if (e.key.toLowerCase()==='g') main.classList.toggle('github')
    })
  }
  draw(0)
  if (!capture) toggle(!reduced.matches)
  status.hidden=true
}

start().catch(error=>{
  console.error(error)
  status.hidden=true
})
