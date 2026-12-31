import * as T from 'three'
import { random, TAU } from '../engine.js'
import { shape } from './print.js'

// A family of citations leaves the same stem, then fans into individual
// sheets. The text and the edges share a point of attachment in space.
const orbit=`
  vec3 leaf(vec3 key,float r) {
    float a=key.x+key.y*smoothstep(.18,.96,r)
      +1.94*(1.-r)+.26*sin(phase-.8*r)+.12*sin(key.x*4.+phase);
    float h=sin(a)*r;
    float w=r*(540.+53.*cos(key.x+phase))*(1.+.18*h);
    float bend=key.z*sin(3.3*r+key.x+phase);
    vec3 p=vec3(w*cos(a),w*.59*sin(a)+r*bend*46.,w*sin(a)*.76+bend*r*129.);
    p.xy=mat2(.905,-.425,.425,.905)*p.xy;
    return vec3(1208.,1948.,0.)+p;
  }
  float windowAt(vec3 p) {
    return smoothstep(678.,850.,p.x)*smoothstep(1490.,1640.,p.y)*
        (1.-smoothstep(2222.,2336.,p.y));
  }
`

export function library(scene) {
  const rnd=random(943)
  const fibers=[], family=[], sheet=[], print=[], uv=[], faces=[]
  for(let i=0;i<1060;i++) {
    const root=i%17
    const key=[TAU*root/17,(rnd()-.5)*1.06,rnd()*2-1]
    const r=.095+.98*Math.sqrt(rnd())
    const tone=rnd()
    const accent=Number(root===3 || root===10 || i%53===0)
    const v=rnd()
    if(i%2 || accent) {
      for(let k=0;k<32;k++) for(let j=0;j<2;j++) {
        fibers.push(...key)
        family.push((k+j)/32*r,accent,tone,v)
      }
    }
    const first=uv.length/2
    for(let k=0;k<3;k++) for(let side=0;side<2;side++){
      sheet.push(...key)
      print.push(r,accent,tone,v)
      uv.push(side,k/2)
    }
    for(let a=first;a<first+4;a+=2) faces.push(a,a+1,a+2,a+2,a+1,a+3)
  }

  shape(scene,T.LineSegments,{position:[fibers,3],meta:[family,4]},18,orbit+`
    attribute vec4 meta;
    varying vec3 hue;
    void main() {
      float r=meta.x;
      vec3 p=leaf(position,r);
      float hot=pow(.5+.5*cos(8.*r+phase*2.+position.x),18.);
      float a=(.016+.10*meta.z*meta.z)*smoothstep(.01,.18,r)*pixel;
      hue=mix(bone,blood,meta.y)*windowAt(p)*a*(.32+hot*.59+meta.y*(1.6+5.*hot));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}`)

  const pages=new T.BufferGeometry()
  pages.setAttribute('position',new T.Float32BufferAttribute(sheet,3))
  pages.setAttribute('meta',new T.Float32BufferAttribute(print,4))
  pages.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  pages.setIndex(faces)
  shape(scene,T.Mesh,pages,19,orbit+`
    attribute vec4 meta;
    varying vec2 paper;
    varying vec3 hue;
    varying float opacity;
    void main() {
      paper=uv;
      float r=meta.x;
      vec3 p=leaf(position,r);
      float depth=smoothstep(-300.,342.,p.z);
      float flutter=1.55*sin(phase*2.+meta.z*TAU);
      float k=7.+32.*pow(meta.w,4.);
      k*=(.51+.53*depth)*(.52+.87*r);
      vec2 q=(paper-.5)*vec2(.71,1.);
      float spin=position.x+1.9*(1.-r)+.19*flutter+position.z;
      q.x*=.34+.66*abs(cos(flutter+position.z));
      q.x+=.12*sin(paper.y*PI)*sin(phase+meta.z*5.);
      p.xy+=k*mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
      float flash=pow(.5+.5*cos(8.*r+2.*phase+position.x),8.);
      hue=mix(bone,blood,meta.y)*(.36+.5*meta.z+.23*depth+flash*.35);
      opacity=windowAt(p)*(.32+.68*depth);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,`
    varying vec2 paper;
    varying vec3 hue;
    varying float opacity;
    void main(){
      vec2 p=paper;
      float header=step(.12,p.y)*step(p.y,.23);
      float inside=step(.12,p.x)*step(p.x,.88);
      float lines=(1.-smoothstep(.02,.4,abs(fract(p.y*12.)-.5)))*
        step(.29,p.y)*step(p.y,.87)*step(.035,abs(p.x-.5));
      float ink=1.-inside*(.82*header+.48*lines);
      gl_FragColor=vec4(hue*ink,opacity);
    }`,{},false)

  // One source stays readable while the later documents move around it.
  shape(scene,T.Mesh,new T.PlaneGeometry(245,245),21,`
    varying vec2 q;
    void main(){
      q=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(1208.+q.x,1948.+q.y,0.,1.);
    }`,`
    varying vec2 q;
    uniform float phase;
    void main() {
      float r=length(q);
      float core=.5+.5*cos(phase*2.);
      float f=.42*exp(-r/29.)+1.2*exp(-abs(r-31.-4.*core)*.54);
      vec2 rect=abs(q)-vec2(10.,14.);
      float doc=1.-smoothstep(0.,1.,max(rect.x,rect.y));
      float alpha=f+doc+.3*exp(-abs(q.y)*.8)*exp(-abs(q.x)/40.);
      gl_FragColor=vec4(mix(vec3(1.,.015,.04),vec3(1.,.90,.82),doc),alpha);
    }`)
}
