import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'

export async function openPage({capture=true, viewport={width:1440,height:960},file='index.html'}={}) {
  const explicit = process.env.BROWSER_PATH
  const executablePath = explicit || [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/chromium',
  ].find(existsSync)
  const browser = await chromium.launch({
    executablePath, headless:true, args:['--enable-webgl','--enable-unsafe-swiftshader','--no-first-run'],
  })
  const errors=[]
  try {
    const page=await browser.newPage({viewport})
    page.on('console', m=>{
      if(m.type()==='error') { console.error(m.text()); errors.push(m.text()) }
    })
    page.on('pageerror', e=>{console.error(e.message);errors.push(e.message)})
    const url=new URL('../'+file,import.meta.url)
    if(capture)url.search='render'
    await page.goto(url.href)
    await page.waitForFunction(()=>document.getElementById('status').hidden,null,{timeout:25000})
    return {browser,page,errors}
  } catch(err) {
    await browser.close()
    throw err
  }
}
export async function frame(page,id,t,format='png') {
  const b64=await page.evaluate(([id,t,format])=>window.studio.frame(id,t,format),[id,t,format])
  return Buffer.from(b64,'base64')
}
