import { random } from '../engine.js'
import { stroke, disk, haze, ink } from './print.js'

// Cross sections of a rib vault. Depth d is distance from the observer
// in bay units. A common vanishing point serves the paving and the nave.
export function vault(c) {
  const X=800,Y=3372,W=481, spring=-255, floor=145, depth=.68, bay=.345
  const rnd=random(713)
  const project=(x,y,d)=>[X+x/d,Y+y/d]
  const gold='#efb9a7',scarlet='#ff2135'
  const half=(s,x)=>spring-Math.sqrt(Math.max(0,(1.58*s)**2-(.58*s+x)**2))
  const curve=(fn,color,width=1,n=32)=>{
    const v=[]
    for(let i=0;i<=n;i++) v.push(...fn(i/n))
    stroke(c,v,color,width)
  }
  c.save()
  c.lineJoin='round'
  haze(c,X,3252,633,'#810016b0')
  haze(c,X,Y,440,'#fc0015a0')
  c.fillStyle='#0b0206'
  c.fillRect(0,Y,1600,314)
  c.save()
  c.translate(X,Y)
  c.scale(1,.26)
  haze(c,0,0,755,'#db001fd0')
  c.restore()

  for(let j=-26;j<=26;j++) {
    const floorX=j*96
    stroke(c,[X,Y,...project(floorX,floor,.43)],'#ec918a4f',1.1)
  }
  for(let j=0;j<35;j++) {
    const h=Y+floor/(.46+j*bay/2)
    stroke(c,[0,h,1600,h],'#fd646563')
    stroke(c,[0,h+2,1600,h+2],'#050308',1.6)
  }
  for(let j=0;j<1600;j++) {
    const s=rnd()**2,y=Y+2+s*263,x=X+(rnd()+rnd()-1)*(46+183*s)
    stroke(c,[x,y,x+(rnd()-.5)*50,y],j%7?'#ff152d5c':'#ffcdad72',rnd()*1.7)
  }

  function arcade(d,sign) {
    // Tall lancets facing the central aisle, foreshortened in depth.
    const pt=(t,y)=>project(sign*(W+48),y,d+t*bay)
    const wall=[...pt(0,-880),...pt(1,-880),...pt(1,floor),...pt(0,floor)]
    c.beginPath()
    for(let a=0;a<wall.length;a+=2) c.lineTo(wall[a],wall[a+1])
    c.closePath()
    const gradient=c.createLinearGradient(...pt(0,0),...pt(1,0))
    gradient.addColorStop(0,'#100508')
    gradient.addColorStop(.4,'#290912')
    gradient.addColorStop(1,'#060307')
    c.fillStyle=gradient
    c.fill()
    for(const y of [floor-4,107,98,-114,-121,-137,spring,spring-50,-458]) {
      stroke(c,[...pt(0,y),...pt(1,y)],'#c583706b',1/d)
    }
    for(let j=0;j<22;j++) {
      const x=j/22
      stroke(c,[...pt(x,-450),...pt(x,104)],j%2?'#ee948933':'#050409',1.3/d)
    }
    for(let k=0;k<3;k++) {
      const t=.21+k*.285
      for(const dir of [-1,1]) {
        for(const off of [.071,.09,.124]) {
          const xx=t+dir*off, rise=off*630
          const top=u=>-330-rise*Math.sqrt(1-u*u)
          curve(u=>pt(t+dir*off*u,top(u)),gold+'c4',1.1/d,12)
          stroke(c,[...pt(xx,-330),...pt(xx,68)],off===.071?scarlet+'b5':gold+'aa',1.5/d)
        }
        stroke(c,[...pt(t+dir*.032,-321),...pt(t+dir*.032,56)],'#f40929aa',2.1/d)
      }
      for(let j=0;j<9;j++) {
        const yy=46-j*42
        stroke(c,[...pt(t-.07,yy),...pt(t+.07,yy-24),...pt(t-.064,yy-42)],'#efa0917c',.86/d)
      }
    }
  }

  function arch(d,sign) {
    const p=(x,y)=>project(x*sign,y,d)
    const band=(s,color,width)=>curve(t=>p(t*s,half(s,t*s)),color,width/d,66)
    // Concentric ribs separated by the stonework of the archivolt.
    band(W+3,'#090407',42)
    for(const [v,a,b] of [[20,1.5,'5a'],[15,1,'67'],[8,3,'86'],[4,1,'45'],
      [-5,1,'58'],[-14,4,'40'],[-18,1,'90'],[-23,1.9,'b8']]) {
      band(W+v,gold+b,a)
    }
    for(let j=0;j<32;j++){
      const t=Math.sin((j+.3)/32*1.57)
      stroke(c,[...p(t*(W-13),half(W-13,t*(W-13))),...p(t*(W+11),half(W+11,t*(W+11)))],
        j%4?'#ffb69946':'#ffccbbae',.87/d)
    }
    // A rib running into the next bay, with a raised keystone.
    for(const x of [0,9,19]){
      curve(t=>project(sign*(W*t+x),half(W,W*t)-19*Math.sin(t*Math.PI),d+bay*(1-t)),
        gold+(x?'49':'c0'),(x?1.4:2)/d,65)
    }
    const middle=project(0,half(W,0),d)
    disk(c,...middle,4/d,gold)
    const style=c.createLinearGradient(...p(W-30,0),...p(W+55,0))
    for(const [t,color] of [[0,'#ac4648'],[.06,'#24080f'],[.22,'#0d0607'],[.4,'#40242a'],
      [.47,'#150c10'],[.75,'#1b0909'],[1,'#050305']]) style.addColorStop(t,color)
    const [cx,cy]=p(W-30,spring)
    c.fillStyle=style
    c.fillRect(cx,cy,sign*85/d,(floor-spring)/d)
    for(let j=-8;j<=12;j++){
      const x=W+4*j
      const col=j%3===0 ? gold+'af' : j%2 ? '#090308' : '#cd645465'
      stroke(c,[...p(x,spring),...p(x,floor)],col,(j%3?1.2:1.65)/d)
    }
    // Individual moldings and their cast shadows.
    for(const side of [-1,1]) {
      for(let j=0;j<7;j++) {
        const y=(side>0?floor:spring)-side*(j*4+2)
        const w=48-j*1.8+5*Math.cos(j*1.8)
        const line=[...p(W+8-w,y),...p(W+8+w,y)]
        stroke(c,line,'#100507',6/d)
        stroke(c,line,j%2?gold+'bc':gold+'65',1.5/d)
      }
    }
  }
  for(let i=10;i>=0;i--) {
    const d=depth+bay*i
    c.globalAlpha=Math.min(1,1.66/d)
    for(const sign of [-1,1]){
      arcade(d,sign)
      arch(d,sign)
    }
  }
  c.globalAlpha=1
  for(let i=0;i<13000;i++) {
    const x=rnd()*1600, y=2690+rnd()*935
    c.fillStyle=i%4?'#12070a59':'#ffe0b927'
    c.fillRect(x,y,1+rnd()*1.3,1)
  }
  // Shade the vault where the inscription crosses its highest ribs.
  const top=c.createLinearGradient(0,2470,0,2922)
  top.addColorStop(0,ink)
  top.addColorStop(.39,ink+'ec')
  top.addColorStop(.61,ink+'e4')
  top.addColorStop(1,ink+'00')
  c.fillStyle=top
  c.fillRect(0,2464,1600,460)
  const bottom=c.createLinearGradient(0,3495,0,3650)
  bottom.addColorStop(0,ink+'00')
  bottom.addColorStop(.82,ink+'f5')
  bottom.addColorStop(1,ink)
  c.fillStyle=bottom
  c.fillRect(0,3495,1600,321)
  c.restore()
}
