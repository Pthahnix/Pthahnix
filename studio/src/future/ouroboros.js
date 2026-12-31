import * as T from 'three'
import { random, TAU } from '../engine.js'
import { disk, haze, ring, stroke, etch, shape } from './print.js'

// A strip of engraved scales. The last few centimetres of the strip are
// the cranial shields, the pair of eyes and the two nostrils of the viper.
function scales() {
  return etch(2048,192,c=>{
    const rnd=random(501)
    c.fillStyle='#101010'
    c.fillRect(0,0,2048,192)
    c.translate(0,96)
    for(let row=-8;row<=8;row++) for(let i=-1;i<87;i++){
      const x=i*22+(row%2)*11,y=row*12
      const k=14+Math.floor(110*rnd()**2)
      c.beginPath()
      c.moveTo(x-16,y)
      c.quadraticCurveTo(x-5,y-16,x+10,y-9)
      c.lineTo(x+17,y)
      c.quadraticCurveTo(x+5,y+17,x-16,y)
      c.fillStyle='rgb('+[k,k,k]+')'
      c.fill()
      c.lineWidth=1
      c.strokeStyle='#cdcdcd'
      c.stroke()
      stroke(c,[x-12,y,x+8,y],'#ffffff70',1.4)
    }
    c.fillStyle='#111'
    c.fillRect(1880,-96,168,192)
    for(const side of [1,-1]) {
      c.save()
      c.scale(1,side)
      for(let j=0;j<8;j++){
        const x=1880+j*16
        stroke(c,[x,96,x+18,62,x+60,47,x+72,0],'#dedede',1.6)
        stroke(c,[x+3,96,x+21,62,x+62,47,x+74,0],'#606060',1.1)
      }
      c.fillStyle='#353535'
      c.beginPath()
      c.moveTo(1895,0)
      c.lineTo(1936,44)
      c.lineTo(2000,23)
      c.lineTo(2020,0)
      c.fill()
      stroke(c,[1895,0,1936,44,2000,23,2020,0],'#f0e9db',2.6)
      stroke(c,[1936,44,1952,16,1975,0],'#aaa',1.4)
      stroke(c,[1926,33,1952,16,1994,22],'#ddd',1.5)
      stroke(c,[1882,9,1922,30,1932,49,1968,46,1988,54,2027,38,2047,54],'#dedede',2)
      stroke(c,[2000,23,2003,49,2027,38,2043,19],'#eee',2)
      for(let j=0;j<12;j++)
        stroke(c,[2011+j*3,91,2000+j*3,67,1981+j*4,53],'#eee',1.7)
      for(let j=0;j<22;j++)
        stroke(c,[1880+j*4,34+j,1902+j*4,19+j],'#bbb',.8)
      haze(c,1984,61,36,'#ff001acc')
      disk(c,1984,61,18,'#010101')
      ring(c,1984,61,18,'#fcf0e7',2.3)
      disk(c,1984,61,13,'#ff0016')
      c.fillStyle='#21010a'
      c.beginPath()
      c.ellipse(1984,61,2.5,12,.1,0,TAU)
      c.fill()
      disk(c,1989,56,3,'#fff')
      disk(c,2033,29,6,'#050505')
      ring(c,2033,29,6,'#fff',1.2)
      c.restore()
    }
  })
}

// A travelling wave runs along a closed spine. The rings, the dust and
// the helical threads are sampled in its local 3D frame, in paper units.
const anatomy=`
  float turnOfHead(){ return -.61+.084*sin(phase); }
  vec3 spine(float t) {
    float a=turnOfHead()+TAU*t;
    vec2 r=vec2(cos(a),sin(a));
    float z=44.*sin(3.*a-phase)+13.*cos(a*5.+phase);
    float R=323.+13.*sin(3.*a+phase)+7.*cos(5.*a-phase);
    return vec3(vec2(448.,1122.)+r*R*(1.+z*.00055),z);
  }
  float thickness(float t) {
    float trunk=4.+55.*pow(smoothstep(.0,.74,t),.56);
    trunk+=3.*sin(33.*t-3.*phase)*smoothstep(0.,.43,t);
    trunk*=1.-.45*smoothstep(.80,.927,t);
    float head=31.+25.*smoothstep(.917,.953,t)-28.*smoothstep(.96,.998,t);
    head*=sqrt(1.-.97*sq(smoothstep(.992,1.,t)));
    return mix(trunk,head,smoothstep(.913,.933,t));
  }
  vec3 frame(float t,float theta) {
    vec3 v=normalize(spine(t+.001)-spine(t-.001));
    vec3 normal=normalize(cross(v,vec3(0.,0.,1.)));
    return normal*sin(theta)+cross(normal,v)*cos(theta);
  }
`

export function ouroboros(scene) {
  const skin=new T.PlaneGeometry(1,1,660,68)
  shape(scene,T.Mesh,skin,10,anatomy+`
    varying vec2 st;
    varying vec3 n;
    void main() {
      float t=uv.x;
      float a=(uv.y-.5)*PI;
      n=frame(t,a);
      st=vec2(t,uv.y);
      vec3 p=spine(t)+n*thickness(t);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,`
    uniform sampler2D scales;
    uniform float phase;
    varying vec2 st;
    varying vec3 n;
    void main(){
      vec3 sampleInk=texture2D(scales,st).rgb;
      float eye=max(0.,sampleInk.r-sampleInk.g);
      float d=clamp(n.z,0.,1.);
      float light=max(0.,dot(normalize(n),normalize(vec3(-.7,-.68,.51))));
      float wave=.5+.5*cos(50.*st.x-phase*3.);
      float warm=1.-smoothstep(.21,.62,st.x);
      vec3 pearl=vec3(1.,.94,.86);
      vec3 tint=mix(pearl,vec3(1.,.036,.079),warm);
      float I=sampleInk.g*(.18+.86*light+.09*wave+.18*smoothstep(.92,.95,st.x))
              +.035*d+.12*pow(light,5.);
      I+=.65*pow(1.-d,4.);
      vec3 col=tint*I+vec3(.29,.002,.017)*pow(1.-d,2.);
      col+=eye*vec3(1.35,.014,.017);
      gl_FragColor=vec4(col,1.);
    }
  `,{scales:scales()},false)

  const rnd=random(87)
  const point=[],param=[]
  for(let i=0;i<45500;i++) {
    const t=rnd()*.929
    const strand=i<16900
    const spread=rnd()**3
    const a=strand ? (i%2)*Math.PI+.16*(rnd()+rnd()-1) : TAU*rnd()
    point.push(t,a,strand ? 4+(rnd()-.5)*9 : (rnd()+rnd()-1)*17+94*spread)
    param.push(strand?1:0,rnd(),rnd()**3,spread)
  }
  shape(scene,T.Points,{position:[point,3],info:[param,4]},11,anatomy+`
    attribute vec4 info;
    varying vec3 hue;
    void main() {
      float t=position.x;
      float strand=info.x;
      float a=position.y+mix(.42*sin(phase+t*45.),t*52.-2.*phase,strand);
      vec3 n=frame(t,a);
      float depth=thickness(t)+position.z+3.*sin(info.y*66.+phase);
      vec3 p=spine(t)+n*depth;
      float v=1.-smoothstep(.86,.927,t);
      float light=pow(.5+.5*cos(t*TAU*3.-2.*phase),6.);
      float front=smoothstep(-.22,.21,n.z);
      float scatter=mix(1.-.64*info.w,1.,strand);
      float exposed=max(front,smoothstep(16.,42.,position.z));
      float hot=smoothstep(.15,.69,t+.08*sin(phase+t*17.));
      if(strand>.5 && cos(position.y)<0.) hot*=.14;
      hue=mix(blood,bone,hot)*(.18+.44*info.z+.55*light)*exposed*v*scatter;
      gl_PointSize=(2.+3.8*info.z+1.6*strand)*pixel;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `)
}
