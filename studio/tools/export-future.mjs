import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {openPage} from './browser.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const ffmpeg=process.env.FFMPEG_PATH || 'ffmpeg'
const out='../presentations/future-work.gif'
const frames='.work/future'
const inputs=['-framerate','25/2','-i',frames+'/%03d.png']
const palette=frames+'/palette.png'
const rate=12.5 // 80 ms is exactly eight GIF centiseconds.
function encode(...args) {
  const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],
    {stdio:'inherit',windowsHide:true})
  if(r.error) throw r.error
  if(r.status!==0) throw new Error('FFmpeg exited with '+r.status)
}

await mkdir(frames,{recursive:true})
await mkdir('preview',{recursive:true})
await mkdir('../presentations',{recursive:true})
const {browser,page,errors}=await openPage({file:'future-work.html'})
try {
  const poster=await page.evaluate(()=>window.future.frame(0,'jpeg'))
  await writeFile('preview/future-work.jpg',Buffer.from(poster,'base64'))
  const count=rate*await page.evaluate(()=>{
    window.future.resize(896)
    return window.future.duration
  })
  // Sample a half-open interval. The next frame after the last is frame zero.
  for(let i=0;i<count;i++){
    const frame=await page.evaluate(t=>window.future.frame(t),i/count)
    if(errors.length) throw new Error(errors[0])
    await writeFile(frames+'/'+String(i).padStart(3,'0')+'.png',Buffer.from(frame,'base64'))
    if((i+1)%50===0) console.log('Captured',i+1,'of',count)
  }
} finally { await browser.close() }

// Two passes keep the full RGBA reel out of memory. A common palette
// keeps type and engraving stable even as the bright parts of the sky move.
encode(...inputs,'-vf','palettegen=max_colors=128:reserve_transparent=1',palette)
encode(...inputs,'-i',palette,'-lavfi','paletteuse=dither=none:diff_mode=rectangle',
  '-loop','0','-gifflags','+offsetting+transdiff',out)
console.log(out,((await stat(out)).size/1048576).toFixed(1)+' MiB')
