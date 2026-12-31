import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {openPage} from './browser.mjs'

const file='future-work.html'
const w=896, h=3*w
const step=1/200
const capture=await openPage({file})
try {
  const {page}=capture
  const info=await page.evaluate(n=>{
    window.future.resize(n)
    return [window.future.duration,document.fonts.size,document.fonts.status]
  },w)
  assert.deepEqual(info,[16,5,'loaded'])
  async function frame(t){
    const s=await page.evaluate(t=>window.future.frame(t),t)
    const image=PNG.sync.read(Buffer.from(s,'base64'))
    assert.equal(image.width,w)
    assert.equal(image.height,h)
    return image.data
  }
  const first=await frame(0)
  // Repeated draws of the same translucent particles vary slightly under
  // multisample antialiasing. Bound both peak and mean error in 8-bit units.
  const end=await frame(1)
  let peak=0,total=0
  for(let i=0;i<end.length;i++){
    const error=Math.abs(first[i]-end[i])
    peak=Math.max(peak,error)
    total+=error
  }
  console.log('Endpoint error (peak, mean)',peak,total/(w*h*3))
  assert.ok(peak<=8 && total/(w*h*3)<.002,'Loop did not return to the first frame')
  const [prev,last,next,quarter,half]=await Promise.all([1-2*step,1-step,step,.25,.5].map(frame))
  // The sky runs twice as fast as the rest of the print.
  assert.ok(first.subarray(0,4*w*230).equals(half.subarray(0,4*w*230)))
  for (const [name,top,bottom] of [
    ['Substrate',0,600],['Ouroboros',650,1560],['Library',1570,2330],
    ['Yogsoth',2770,3570],['Future Work',4280,4740],
  ]) {
    const from=Math.round(w*top/1600)*w*4, to=Math.round(w*bottom/1600)*w*4
    function distance(x,y){
      let sum=0
      for(let i=from;i<to;i+=4) for(let k=0;k<3;k++) sum+=Math.abs(x[i+k]-y[i+k])
      return sum/((to-from)*.75)
    }
    const pre=distance(prev,last),join=distance(last,first),post=distance(first,next)
    const change=distance(first,quarter)
    console.log(name, 'adjacent / wrap / adjacent / 4s',...[pre,join,post,change].map(v=>v.toFixed(3)))
    assert.ok(join>.025 && change>.5, name+' is static')
    assert.ok(join<Math.max(pre,post)*1.5+.12, name+' jumps at the seam')
    assert.ok(join>Math.min(pre,post)*.55, name+' hesitates at the seam')
  }
  assert.deepEqual(capture.errors,[])
} finally {await capture.browser.close()}

const player=await openPage({file,capture:false})
try {
  const {page}=player
  const canvas=page.locator('#film')
  const button=page.locator('#play')
  const label=()=>button.getAttribute('aria-label')
  assert.equal(await label(),'Pause')
  await page.keyboard.press('Space')
  assert.equal(await label(),'Play')
  await page.keyboard.press('g')
  assert.equal((await canvas.boundingBox()).width,w)
  await canvas.click({position:{x:42,y:120}})
  assert.equal(await label(),'Pause')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label')==='Play')
  await page.setViewportSize({width:390,height:844})
  assert.equal((await canvas.boundingBox()).height,1170)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  const words=await page.locator('article').textContent()
  assert.match(words,/The future has learned to read\./)
  assert.doesNotMatch(words,/I (build|study|research)/i)
  assert.equal(await page.locator('h2').count(),5)
  assert.deepEqual(await page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>/^https?:/.test(r.name))),[])
  assert.deepEqual(player.errors,[])
  console.log('Offline, mobile, motion preference and playback checks passed')
} finally { await player.browser.close() }
