import * as T from 'three'
import {world, screen, additive, dust, random, TAU, typeLayer,captions, text, WHITE, RED} from './engine.js'

// Local coordinates are distance down the axis, distance from it and twist.
// Both ribbons, the floating dust and the connecting rungs use the same map.
const helix = /* glsl */ `
  attribute vec4 prm;
  varying vec3 tint;
  varying float blur;
  void main(){
    float s=position.x;
    float a=position.z + s/83. + phase + .16*sin(phase+s*.005);
    float r=position.y*(1.+.08*sin(s*.011+phase));
    vec3 q=vec3(s, r*cos(a), r*sin(a));
    q.y+= 16.*sin(s*.006+phase);
    q.z+= 9.*sin(s*.009-phase);
    q.y+= prm.w*6.*sin(phase*2.+prm.z);
    q.x+= prm.w*4.*cos(phase*2.+prm.z);
    vec4 wp = modelMatrix*vec4(q,1.);
    float focus=smoothstep(-185.,125.,q.z);
    float shine=.65+.35*sin(s*.028-phase*2.+prm.z);
    float fade=1.-smoothstep(-186.,-9.,wp.x);
    vec3 white=vec3(.89,.86,.83);
    vec3 red=vec3(1.,.017,.088);
    tint=mix(red,white,prm.x) * prm.y * (.27+.88*focus) * fade;
    tint*=(.40+.85*shine);
    blur=2.4*pow(1.-focus,4.)+1.2*prm.w;
    gl_PointSize=(2.+5.5*prm.y+9.*blur)*pixel;
    gl_Position=projectionMatrix*viewMatrix*wp;
  }
`
const grain=/* glsl */ `
  varying vec3 tint;
  varying float blur;
  void main(){
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    float l=exp(-24.*r)+.11*exp(-10.*r);
    gl_FragColor=vec4(tint,l/(1.+blur*3.7));
  }
`

export function inheritance() {
  const w=world(),{scene}=w
  screen(scene,`
    vec2 q=turn(-.85)*(p+vec2(457.,0.));
    float a=q.x/83.+phase+.16*sin(phase+q.x*.005);
    float h=q.y-16.*sin(q.x*.006+phase);
    float r=146.*cos(a)*(1.+.08*sin(q.x*.011+phase));
    float light=exp(-sq((h-r)/68.))*.38+exp(-sq(h/240.))*.16;
    float grain=.86+.19*hash(floor(p*pixel));
    float f=1.-smoothstep(-200.,65.,p.x);
    vec3 c=vec3(.012,.01,.012)+vec3(.76,.003,.061)*light*grain*f;
    c+=vec3(.092,.087,.085)*exp(-sq((h+r)/57.))*f*grain;
    gl_FragColor=vec4(c,1.);
  `)
  const rnd=random(108)
  const nodes=[],params=[]
  const point=(s,r,a,c,p,m=0)=>{
    nodes.push(s,r,a)
    params.push(c,p,rnd()*TAU,m)
  }
  const gauss=()=>rnd()+rnd()+rnd()-1.5
  for(let side=0;side<2;side++) {
    const a=side*Math.PI
    for(let i=0;i<22600;i++) {
      const s=1450*(rnd()-.5)
      const f=rnd()**3
      const da=(.067+.067*f)*gauss()
      const d=(22+50*f)*gauss()
      point(s,146+d,a+da,side,.15+.65*rnd()**3,f*.65)
    }
    for(let k=0;k<12;k++){
      const radius=146+(rnd()-.5)*54
      const shift=.27*(rnd()-.5)
      const phase=TAU*rnd()
      for(let i=0;i<1050;i++){
        const s=(i-525)*1.31
        point(s,radius+6*Math.sin(phase+s/43),a+shift+.043*Math.cos(phase+s/40),
          side,.17+.22*(.5+.5*Math.sin(s*.033+phase)))
      }
    }
    for(let i=0;i<3300;i++){
      point(1320*(rnd()-.5),145+gauss()*125,a+gauss()*.55,side,.28+.56*rnd()**4,rnd()**2)
    }
  }
  for(let i=-29;i<=29;i++) {
    const a=i*24
    for(let j=-56;j<=56;j++) {
      const f=Math.abs(j/56)
      const c=j>=0?0:1
      const s=a+rnd()*1.2
      const r=j*2.55
      point(s,r,0,c,.21+f*.15)
      if(j%4===0)point(s,r,0,c,.56+rnd()*.25)
      for(let k=0;k<2;k++)point(s+gauss()*5,r,0,c,.18+rnd()*.15)
    }
  }
  const coil=additive(scene,T.Points,{position:[nodes,3],prm:[params,4]},helix,grain)
  coil.position.x=-457
  coil.rotation.z=.85
  dust(scene,34,1000,r=>[-830+824*r(),630*(r()-.5)],.99)

  typeLayer(scene,ctx=>{
    const left=791
    text(ctx,'Pthahnix',left-7,292,{font:'600 176px Bodoni',tracking:-9,width:678})
    ctx.fillStyle=RED
    ctx.beginPath()
    ctx.arc(1490,280,13,0,TAU)
    ctx.fill()
    ctx.fillRect(left+4,346,71,4)
  })
  captions(scene,[
    'I study how intelligence evolves in nature\nand how machines can uncover the rules of life.',
    'Can a model discover a principle of biology\nit has never seen written down?',
  ],793,420,{font:'500 32px Space',tracking:-.62,lineHeight:45,color:WHITE})
  return w
}
