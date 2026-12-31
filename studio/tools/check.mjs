import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { frame, openPage } from './browser.mjs'

function distance(a,b) {
  let sum=0
  for(let i=0;i<a.length;i+=4) {
    for(let k=0;k<3;k++) sum+=Math.abs(a[i+k]-b[i+k])
  }
  return sum/(a.length*.75)
}
const render=await openPage()
try {
  const names=await render.page.evaluate(()=>window.studio.names)
  assert.equal(names.length,5)
  await render.page.evaluate(()=>window.studio.resize(896))
  for(const [id,name] of names.entries()) {
    const get=async t=>PNG.sync.read(await frame(render.page,id,t)).data
    const start=await get(0)
    const next=await get(.005)
    const mid=await get(.5)
    const before=await get(.995)
    const end=await get(1)
    const seam=distance(before,start), motion=distance(next,start)
    assert.equal(start.length,896*336*4)
    assert.equal(distance(end,start),0,name+' must return to its first frame')
    assert.ok(motion>.09 && distance(start,mid)>2, name+' should move')
    assert.ok(seam<2.2*motion+.25,name+' has an abrupt wrap')
    console.log(name,'frame step',motion.toFixed(2),'loop step',seam.toFixed(2))
  }
  assert.deepEqual(render.errors,[])
} finally {
  await render.browser.close()
}

const {browser,page,errors}=await openPage({capture:false})
try {
  const current=()=>page.locator('[aria-current="true"]').getAttribute('title')
  const play=page.locator('#play')
  await page.waitForFunction(()=>Number(document.getElementById('seek').value)>40)
  await page.keyboard.press('Space')
  assert.equal(await play.getAttribute('aria-label'),'播放')
  await page.keyboard.press('ArrowLeft')
  assert.match(await current(),/Runaway/)
  await page.locator('#next').click()
  assert.match(await current(),/Conjunction/)
  await page.keyboard.press('3')
  assert.match(await current(),/Witness/)
  await page.locator('#fit').click()
  assert.equal((await page.locator('canvas').boundingBox()).width,896)
  await page.locator('#seek').fill('4850')
  assert.ok((await page.locator('#time').textContent()).startsWith('04.85'))
  await page.locator('#full').click()
  await page.waitForFunction(()=>!!document.fullscreenElement)
  await page.keyboard.press('f')
  await page.waitForFunction(()=>!document.fullscreenElement)
  await page.locator('#reel button').nth(1).click()
  assert.match(await current(),/Inheritance/)
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.locator('#reel button').last().click()
  assert.match(await current(),/Runaway/)
  const remote=await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/^https?:/.test(e.name)))
  assert.equal(remote,false)
  assert.deepEqual(errors,[])
  console.log('Keyboard, selection, playback, scrub, size, full screen and offline checks passed.')
} finally {
  await browser.close()
}
