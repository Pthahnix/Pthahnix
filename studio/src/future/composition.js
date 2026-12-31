import * as T from 'three'
import { random, TAU } from '../engine.js'
import { shape, disk, stroke, ring, haze, plate, red, ink, fade } from './print.js'
import { ouroboros } from './ouroboros.js'
import { library } from './library.js'
import { vault } from './vault.js'
import { trial } from './yogsoth.js'
import { inscribe } from './lettering.js'

function frontispiece(c) {
  // Feather the last lines of the mountain into the strands below it.
  fade(c,472,600,ink+'00',ink)
  haze(c,335,984,545,'#ff12311c')
  haze(c,657,1306,315,'#ca031b32')
  haze(c,1245,1940,475,'#ed002023')
  const rnd=random(733)
  c.save()
  c.translate(448,1122)
  ring(c,0,0,427,'#cf8b765c')
  ring(c,0,0,418,'#ec203756',1.3)
  ring(c,0,0,226,'#b08d7652')
  for(let i=0;i<240;i++){
    const r=i%30===0?24:i%5===0?11:4
    stroke(c,[0,429,0,429+r],i%30?'#edc8b375':red,i%30?1:1.9)
    c.rotate(TAU/240)
  }
  // A branching phylogeny, with the lost lineages stopping before the rim.
  function stem(x,y,a,length,generation) {
    const u=x+Math.cos(a)*length,v=y+Math.sin(a)*length
    stroke(c,[x,y,u,v],generation>2?'#ff485b81':'#ef93804d',.7+generation*.23)
    if (generation && Math.hypot(u,v)<224) {
      stem(u,v,a+.51*rnd(),length*(.56+.4*rnd()),generation-1)
      stem(u,v,a-.63*rnd(),length*(.59+.33*rnd()),generation-1)
    } else disk(c,u,v,.7+rnd()*1.3,'#fcbca396')
  }
  for(let i=0;i<10;i++) stem(0,0,i*TAU/10,42+21*rnd(),5)
  haze(c,0,0,60,'#f10615b0')
  disk(c,0,0,6,'#fff7e6')
  c.restore()
}

function currents(scene) {
  const rnd=random(98),points=[],params=[]
  function plume(a,b,c,d,span) {
    for(let j=0;j<68;j++) {
      const w=(rnd()-.5)*span
      const m=(rnd()-.5)*span
      const k=rnd()
      const start=rnd()*TAU
      for(let i=0;i<125;i++) for(let l=0;l<2;l++){
        const t=(i+l)/125, s=1-t
        const f=n=>s*s*s*a[n]+3*t*s*s*b[n]+3*t*t*s*c[n]+t*t*t*d[n]
        points.push(f(0)+s*t*m,f(1)+s*t*(3*s*w+3*t*m),t)
        params.push(k,start,j%12===0?1:0)
      }
    }
  }
  plume([1590,496],[1269,816],[642,444],[266,873],252)
  plume([145,1220],[316,1770],[1004,1266],[1208,1948],274)
  plume([1208,1948],[1459,2150],[1260,2215],[1600,2610],334)
  shape(scene,T.LineSegments,{position:[points,3],meta:[params,3]},2,`
    attribute vec3 meta;
    varying vec3 hue;
    void main() {
      float t=position.z;
      float envelope=sin(t*PI);
      float s=meta.y;
      vec2 p=position.xy;
      p.y+=envelope*(14.*sin(phase+s*.24+10.*t)+12.*cos(6.*t+s-phase));
      float wave=pow(.5+.5*cos(2.*phase-TAU*t+s),13.);
      float bright=(.022+.086*meta.x*meta.x+meta.z*.11)*(.61+wave*2.);
      hue=mix(blood,bone,step(.63,meta.x))*bright*envelope*pixel;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.);
    }`,`varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}`)
}

function stars(scene) {
  const rnd=random(213),points=[],params=[]
  for(let i=0;i<6700;i++){
    const x=rnd()*1600, y=498+rnd()*3870
    points.push(x,y,rnd()**3)
    params.push(rnd(),rnd()*TAU,rnd()**3)
  }
  shape(scene,T.Points,{position:[points,3],info:[params,3]},4,`
    attribute vec3 info;
    varying vec3 hue;
    void main(){
      float a=info.y+phase;
      vec2 p=position.xy+vec2(12.*sin(a),21.*cos(a))*position.z;
      float f=smoothstep(500.,820.,p.y)*(1.-smoothstep(4070.,4320.,p.y));
      float flare=.52+.46*cos(info.y+2.*phase);
      hue=mix(blood,bone,step(.54,info.x))*(.06+.47*info.z)*f*flare;
      gl_PointSize=(1.8+3.9*info.z)*pixel;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.);
    }`)
}

export function compose(scene) {
  plate(scene,0,2464,0,frontispiece)
  plate(scene,2464,2336,0,c=>{
    vault(c)
    fade(c,4200,4340,ink,ink+'00')
  })
  currents(scene)
  stars(scene)
  ouroboros(scene)
  library(scene)
  trial(scene)
  inscribe(scene)
}
