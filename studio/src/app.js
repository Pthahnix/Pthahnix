import {player,seconds} from './engine.js'
import {conjunction} from './conjunction.js'
import {inheritance} from './inheritance.js'
import {witness} from './witness.js'
import {substrate} from './substrate.js'
import {runaway} from './runaway.js'

const designs = [
  ['Conjunction', conjunction],
  ['Inheritance', inheritance],
  ['The Witness', witness],
  ['Substrate', substrate],
  ['Runaway', runaway],
]
const el = id => document.getElementById(id)
const film = el('film'), stage=el('stage'), play=el('play'), seek=el('seek')
const duration = seconds * 1000
const capture = new URLSearchParams(location.search).has('render')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const size = designs.length
let current = Math.max(0,Math.min(size-1, (parseInt(location.hash.slice(1))||1)-1))
let playing = !capture && !reduced, t = 0, last = 0, render, resize

function paint() {
  const copy=render(current,t)
  seek.value = t*duration
  seek.style.setProperty('--pc',100*t+'%')
  el('time').value = (t*seconds).toFixed(2).padStart(5,'0') + ' / 08.00'
  return copy
}
function select(id) {
  current=(id+size)%size
  for(const [i,item] of Array.from(el('reel').children).entries())
    item.setAttribute('aria-current', i===current)
  if(!capture) history.replaceState({},'', '#'+(current+1))
  t=last=0
  const copy=paint()
  film.setAttribute('aria-label','Pthahnix / '+designs[current][0]+'. '+copy)
}
function toggle(on = !playing) {
  playing=on
  last=0
  play.classList.toggle('playing',playing)
  play.setAttribute('aria-label',playing?'暂停':'播放')
}
function tick(now) {
  if (playing && !document.hidden && now-last>1000/32) {
    if (last) t=(t+Math.min(now-last,150)/duration)%1
    last=now
    paint()
  }
  requestAnimationFrame(tick)
}
async function full() {
  if(document.fullscreenElement) await document.exitFullscreen()
  else await stage.requestFullscreen()
}
function controls() {
  el('fit').onclick=()=>el('fit').setAttribute('aria-pressed',stage.classList.toggle('fit'))
  el('prev').onclick=()=>select(current-1)
  el('next').onclick=()=>select(current+1)
  play.onclick=()=>toggle()
  el('full').onclick=full
  film.ondblclick=full
  seek.max=duration
  seek.oninput=()=>{ toggle(false);t=seek.value/duration; paint() }
  document.onvisibilitychange=()=>last=0
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey) return
    if(e.key===' '){e.preventDefault();toggle()}
    if(e.key==='f'||e.key==='F') full()
    if(e.key==='ArrowRight'&&e.target!==seek) select(current+1)
    if(e.key==='ArrowLeft'&&e.target!==seek) select(current-1)
    if(/^[1-5]$/.test(e.key)) select(Number(e.key)-1)
  })
}
function thumbnails() {
  const card = document.createElement('canvas')
  card.width=512;card.height=192
  const thumb = card.getContext('2d')
  for(const [id,[name]] of designs.entries()) {
    const choice=document.createElement('button')
    choice.type='button'
    choice.title=name+' ('+(id+1)+')'
    choice.innerHTML='<img alt=""><div><b>0'+(id+1)+'</b>'+name+'</div>'
    render(id,0)
    thumb.drawImage(film,0,0,card.width,card.height)
    choice.querySelector('img').src=card.toDataURL('image/jpeg',.92)
    choice.onclick=()=>select(id)
    el('reel').appendChild(choice)
  }
}
async function start() {
  await Promise.all(Array.from(document.fonts, face=>face.load()))
  ;({render,resize}=player(film,designs.map(x=>x[1])))
  if(!capture) thumbnails()
  controls()
  select(current)
  toggle(playing)
  el('status').hidden=true
  // The same fixed-time render path drives the viewer and frame captures.
  if (capture) window.studio={
    resize, names:designs.map(x=>x[0]),seconds,
    frame(id,time,format='png') {
      render(id,time)
      return film.toDataURL('image/'+format,.96).split(',')[1]
    },
  }
  if(!capture) requestAnimationFrame(tick)
}
start().catch(err=>{
  console.error(err)
  el('status').textContent='请在支持 WebGL 2 的浏览器中打开，或观看配套视频。'
})
