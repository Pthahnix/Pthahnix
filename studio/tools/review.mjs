import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { frame, openPage } from './browser.mjs'

// Render the actual WebGL canvas, never a screen recording of the controls.
const fps=25
const out=fileURLToPath(new URL('../../presentations/',import.meta.url))
const preview=fileURLToPath(new URL('../preview/',import.meta.url))
const ffmpeg=process.env.FFMPEG_PATH || 'ffmpeg'
await mkdir(out,{recursive:true})
await mkdir(preview,{recursive:true})
const {browser,page,errors}=await openPage()
try {
  const {names, seconds}=await page.evaluate(()=>({
    names:window.studio.names,seconds:window.studio.seconds,
  }))
  const board=await page.evaluate(()=>{
    const sheet=document.createElement('canvas')
    const names=window.studio.names
    sheet.width=1088
    sheet.height=64+422*names.length
    const g=sheet.getContext('2d')
    g.fillStyle='#111113'
    g.fillRect(0,0,sheet.width,sheet.height)
    g.fillStyle='#faf8f4'
    g.font='400 22px Atlas'
    g.fillText('PTHAHNIX',48,42)
    g.fillStyle='#aaa9ac'
    g.font='500 16px Mono'
    g.textAlign='right'
    g.fillText('MOTION STUDIES   /   THREE.JS',1040,42)
    g.textAlign='left'
    g.imageSmoothingQuality='high'
    for(const [id,name] of names.entries()) {
      const top=64+422*id
      window.studio.frame(id,0,'jpeg')
      g.drawImage(document.getElementById('film'),48,top,992,372)
      g.font='500 18px Mono'
      g.fillStyle='#ff2a45'
      g.fillText('0'+(id+1),49,top+402)
      g.fillStyle='#ecebe6'
      g.font='600 20px Space'
      g.fillText(name,88,top+403)
      g.font='500 16px Mono'
      g.fillStyle='#a8a6a8'
      g.textAlign='right'
      g.fillText('00:'+String(id*window.studio.seconds).padStart(2,'0'),1040,top+402)
      g.textAlign='left'
    }
    return sheet.toDataURL('image/jpeg',.95).split(',')[1]
  })
  await writeFile(join(preview,'motion-studies.jpg'),Buffer.from(board,'base64'))
  const chapters=join(out,'motion-chapters.txt')
  await writeFile(chapters,';FFMETADATA1\ntitle=Pthahnix / Motion studies\n'+
    names.map((name,id)=>'[CHAPTER]\nTIMEBASE=1/1\nSTART='+(id*seconds)+
      '\nEND='+((id+1)*seconds)+'\ntitle=0'+(id+1)+' '+name+'\n').join(''))
  const ff=spawn(ffmpeg,[
    '-hide_banner','-loglevel','error','-y',
    '-framerate',String(fps),'-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
    '-i',chapters,'-map','0:v:0','-map_metadata','1','-map_chapters','1',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-crf','16','-preset','medium','-g',String(fps*seconds),
    '-movflags','+faststart',join(out,'motion-studies.mp4'),
  ],{windowsHide:true,stdio:['pipe','inherit','inherit']})
  const done=once(ff,'close')
  try {
    for(const [id,name] of names.entries()){
      for(let i=0;i<fps*seconds;i++) {
        if(errors.length) throw new Error(errors[0])
        const image=await frame(page,id,i/(fps*seconds),'jpeg')
        if(!ff.stdin.write(image))await once(ff.stdin,'drain')
      }
      console.log('Rendered',name)
    }
  } finally {
    ff.stdin.end()
  }
  const [code]=await done
  if(code!==0) throw new Error('FFmpeg failed, exit '+code)
  const reduced=spawn(ffmpeg,[
    '-hide_banner','-loglevel','error','-y','-i',join(out,'motion-studies.mp4'),
    '-map','0:v:0','-map_chapters','0','-map_metadata','0',
    '-vf','scale=1280:480:flags=lanczos','-c:v','libx264','-preset','medium',
    '-crf','21','-g',String(fps*seconds),'-movflags','+faststart',join(preview,'motion-studies.mp4'),
  ],{windowsHide:true,stdio:'inherit'})
  const [result]=await once(reduced,'close')
  if(result!==0) throw new Error('Preview conversion failed, exit '+result)
} finally {
  await browser.close()
}
