import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {futureFrames,openPage} from './browser.mjs'

const file='future-work.html'
const w=896, h=3*w
const step=1/200
const capture=await openPage({file,viewport:{width:w,height:h}})
try {
  const {page}=capture
  const info=await page.evaluate(()=>[window.future.duration,document.fonts.status])
  assert.deepEqual(info,[16,'loaded'])
  const get=await futureFrames(page,w)
  async function frame(t){
    const image=PNG.sync.read(await get(t))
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
  // The sky runs twice as fast as the margins.
  assert.ok(first.subarray(0,4*w*230).equals(half.subarray(0,4*w*230)))
  for (const [name,top,bottom] of [
    ['Substrate',0,600],['Opening',600,1600],['Body',1600,3200],
    ['Question',3200,3950],['Closing',3950,4800],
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
    assert.ok(join<Math.max(pre,post)*1.15, name+' jumps at the seam')
    assert.ok(join>Math.min(pre,post)*.85, name+' hesitates at the seam')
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
  await page.locator('header').click({position:{x:42,y:120}})
  assert.equal(await label(),'Pause')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label')==='Play')
  await page.keyboard.press('g')
  for(const width of [1600,1160,896,601,600,390,320]){
    await page.setViewportSize({width,height:844})
    const layouts=await page.evaluate(()=>{
      const article=document.querySelector('article')
      function measure(){
        const children=Array.from(article.children,e=>e.getBoundingClientRect())
        const sheet=article.getBoundingClientRect()
        return {
          fits:document.documentElement.scrollWidth===innerWidth &&
            children.every(rect=>rect.left>=sheet.left-.1 && rect.right<=sheet.right+.1 &&
              rect.bottom<=sheet.bottom+.1),
          gaps:children.slice(1).map((rect,i)=>(rect.top-children[i].bottom)/sheet.width),
          height:sheet.height,
          fonts:[...new Set([...article.querySelectorAll('*')].map(e=>getComputedStyle(e).fontFamily))],
        }
      }
      const normal=measure()
      // Wider console glyphs wrap both the premise and the final paragraph.
      article.style.fontSizeAdjust='ch-width .60'
      const wrapped=measure()
      article.style.removeProperty('font-size-adjust')
      return [normal,wrapped]
    })
    for (const {fits,gaps,fonts} of layouts) {
      assert.ok(fits,'Text outside its space at '+width)
      const min=Math.min(...gaps),max=Math.max(...gaps)
      assert.ok(min >= (width<=600 ? .099 : .064),'Insufficient gap at '+width)
      assert.ok(max-min<.0002,'Uneven spacing at '+width)
      assert.equal(fonts.length,1)
      assert.match(fonts[0],/Consolas.*monospace/)
    }
    if (width===1160) assert.ok(layouts[1].height>layouts[0].height,'Extra lines must grow the page')
  }
  const words=(await page.locator('article').innerText()).replace(/\s+/g,' ')
  assert.match(words,/The future has learned to read\./)
  assert.match(words,/That question was never in the letter\./)
  assert.ok(words.includes('"Further work is needed."'))
  assert.ok(words.includes('"Did they invent it, or did you hide it in the rules?"'))
  assert.doesNotMatch(words,/[“”]/)
  assert.doesNotMatch(words,/I (build|study|research)|yogsoth|ouroboros|ourborous|github/i)
  assert.deepEqual(await page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>/^https?:/.test(r.name))),[])
  assert.deepEqual(player.errors,[])
  console.log('Offline, mobile, motion preference and playback checks passed')
} finally { await player.browser.close() }
