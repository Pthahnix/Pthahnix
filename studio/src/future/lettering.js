import { text } from '../engine.js'
import { paper, gray, red, ink, plate, stroke, fade } from './print.js'

// The same lines feed the canvas and the accessible reading order.
export function inscribe(scene) {
  const transcript=document.querySelector('#transcript')
  let c
  function line(value,x,y,size,face='Bodoni',opts={}) {
    const {italic=false,weight=500,color=paper,tracking=-.025*size,
      width,step=size*1.09,align='left',tag='p'}=opts
    const el=document.createElement(tag)
    el.textContent=value.replaceAll('\n',' ')
    transcript.append(el)
    const font=(italic?'italic ':'')+weight+' '+size+'px '+face
    c.font=font
    c.letterSpacing=tracking+'px'
    const longest=Math.max(...value.split('\n').map(v=>c.measureText(v).width))
    text(c,value,x,y,{font,tracking,color,align,lineHeight:step,width:Math.min(width??longest,longest)})
  }
  const center={align:'center'}
  function chapter(x,y,number,title) {
    const mid=x===800, stem=mid ? x-225 : x
    stroke(c,[stem,y-10,stem+56,y-10],red,2)
    if(mid) stroke(c,[x+169,y-10,x+225,y-10],red,2)
    line(number+'  '+title,mid ? x : x+82,y,26,'Mono',{
      color:'#ff4556',tracking:4.7,align:mid?'center':'left',tag:'h2',
    })
  }
  const body={tracking:-.6,step:51,color:gray}
  function shade(y,h,reach) {
    const g=c.createLinearGradient(0,0,reach,0)
    g.addColorStop(0,ink+'e6')
    g.addColorStop(.77,ink+'cf')
    g.addColorStop(1,ink+'00')
    c.fillStyle=g
    c.fillRect(0,y,reach,h)
    c.globalCompositeOperation='destination-in'
    const mask=c.createLinearGradient(0,y,0,y+h)
    mask.addColorStop(0,ink+'00')
    mask.addColorStop(.31,ink)
    mask.addColorStop(.66,ink)
    mask.addColorStop(1,ink+'00')
    c.fillStyle=mask
    c.fillRect(0,y,1600,h)
    c.globalCompositeOperation='source-over'
  }

  plate(scene,0,2464,80,ctx=>{
    c=ctx
    shade(158,316,1090)
    chapter(82,52,'I','SUBSTRATE')
    line('PTHAHNIX',69,188,147,'Atlas',{weight:400,tracking:-6,width:774,tag:'h1'})
    line('Four billion years of evolution\nproduced something capable of\nrewriting the terms of its own existence.',
      78,253,39,'Space',{...body,step:47,width:812})

    chapter(901,808,'II','OUROBOROS')
    line('Read only the\nlast frame,\nand evolution',898,939,81,'Bodoni',{width:632,step:88})
    line('looks like a plan.',897,1203,81,'Bodoni',{width:642,italic:true})
    line('Every living thing carries an\nunbroken history of survival.',
      903,1328,40,'Space',{...body,width:618})
    line('The dead had other ideas.',903,1470,46,'Bodoni',{italic:true,color:'#ff4756',width:614})

    chapter(82,1695,'III','THE LIBRARY')
    line('A thousand papers\ncan descend from a\nsingle observation.',77,1820,70,'Bodoni',{width:650,step:78})
    line('A thousand minds\ncan inherit the same\nblind spot.',77,2097,70,'Bodoni',{width:654,step:78})
    line('Science has a genealogy, too.',800,2416,89,'Bodoni',{
      ...center,italic:true,width:1380,
    })
  })

  plate(scene,2464,2336,80,ctx=>{
    c=ctx
    shade(4270,523,1160)
    fade(c,4595,4725,ink+'00',ink)
    c.fillStyle=ink
    c.fillRect(0,4725,1600,75)
    chapter(800,2552,'IV','YOGSOTH')
    line('The first thing I lay upon the altar\nis the conjecture I love most.',
      800,2658,67,'Bodoni',{...center,step:74,width:1366})
    line('Even the word of a god',800,3683,75,'Bodoni',{...center,width:1200})
    line('must stand trial here.',800,3766,79,'Bodoni',{
      ...center,italic:true,width:1180,color:'#ff3449',
    })

    chapter(800,3937,'V','FUTURE WORK')
    line('For centuries, the last pages of our papers\nhave carried a message addressed to the future.',
      800,4047,43,'Space',{...center,...body,step:58,width:1310})
    line('“Further work is needed.”',800,4240,73,'Bodoni',{...center,italic:true,width:1300})

    line('The future has\nlearned to read.',70,4437,123,'Bodoni',{
      weight:600,tracking:-5,step:131,width:913,
    })
    line('A question can outlive its author.',80,4675,40,'Space',{...body,color:paper})
    line('Let it outlive the species.',80,4745,55,'Bodoni',{italic:true,color:'#ff4050'})
  })
}
