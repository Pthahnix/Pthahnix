import * as T from 'three'
import { random, TAU, shaderCommon } from '../engine.js'
import { shape } from './print.js'

const limbs=`
  attribute vec4 life;
  varying vec3 hue;
  void main() {
    float depth=life.x, seed=life.y;
    // At the height of the trial the crown breaks first. A daughter twig
    // cannot reappear before the branch carrying it has recovered.
    float fall=.5-.5*cos(phase+.76*seed);
    float threshold=mix(.98,.32,depth);
    float broken=smoothstep(threshold-.17,threshold+.08,fall);
    float reach=1.-broken;
    float flash=exp(-sq((fall-threshold+.16)/.10));
    float k=sin(phase-seed)*depth;
    vec3 p=position;
    p.xy+=vec2(6.*k,5.*depth*cos(phase+seed));
    vec3 color=mix(blood,bone,life.z);
    #ifdef ASH
      float a=life.w*TAU;
      float heat=broken*(1.-.87*broken);
      p+=broken*vec3(73.*sin(a+phase),145.+91.*cos(a),102.*sin(a));
      gl_PointSize=pixel*(2.6+6.*life.w*life.w+5.*flash);
      hue=color*(.15*reach+1.6*heat+.85*flash)*(.39+life.w);
    #else
      hue=color*(.26+.72*life.w+flash)*reach*pixel;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`

function hypotheses(scene) {
  const rnd=random(830)
  const ash=[], spark=[], branches=[], luster=[]
  function twig(x,y,z,a,r,t,seed) {
    const node=a+(rnd()-.5)*.59
    const x2=x+r*Math.cos(node),y2=y+.77*r*Math.sin(node),z2=z+30*(rnd()-.5)
    const depth=1.-t/8
    const shade=(seed>3.34 && seed<5.35) ? .9 : rnd()*.43
    const intensity=.18+rnd()*.6+.18*(1-depth)
    branches.push(x,y,z,x2,y2,z2)
    luster.push(depth,seed,shade,intensity,depth+.125,seed,shade,intensity)
    if (t<3 || rnd()<.15) {
      ash.push(x2,y2,z2)
      spark.push(depth+.125,seed,shade,rnd())
    }
    if(t>1 && Math.abs(x2-800)<445 && y2>2815 && y2<3402) {
      twig(x2,y2,z2,node+.04+.58*rnd(),r*(.58+.34*rnd()),t-1,seed)
      if(t>=5 || rnd()>.08)
        twig(x2,y2,z2,node-.04-.56*rnd(),r*(.61+.32*rnd()),t-1,seed)
    }
  }
  for(let i=0;i<27;i++) {
    const a=TAU*(i+.12)/27
    const trunk=a>3.6 && a<5.8
    twig(800+101*Math.cos(a),3183+101*Math.sin(a),0,a,
      (trunk?91:59)+rnd()*18,trunk?8:7,a)
  }
  shape(scene,T.LineSegments,{position:[branches,3],life:[luster,4]},34,limbs,`
    varying vec3 hue;
    void main(){gl_FragColor=vec4(hue,1.);}
  `)
  shape(scene,T.Points,{position:[ash,3],life:[spark,4]},35,'#define ASH\n'+limbs)
}

export function trial(scene) {
  hypotheses(scene)
  shape(scene,T.Mesh,new T.PlaneGeometry(1600,880),37,`
    varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+vec2(800.,3183.),0.,1.);
    }
  `,shaderCommon+`
    varying vec2 p;
    void main() {
      vec2 q=p-vec2(0.,6.*sin(phase));
      float r=length(q);
      float d=r-132.-3.*cos(phase*2.);
      vec2 u=q/max(.1,r);
      vec2 orbit=vec2(cos(phase),sin(phase));
      float arc=noise(5.7*u+orbit+.007*r);
      float streak=noise(23.*u+orbit*.89+.017*r);
      float ash=noise(67.*u-orbit*.4);
      float gas=.26+.6*arc+.23*streak+.27*ash;
      float fire=exp(-abs(d)/(.78+9.*gas*gas));
      float edge=exp(-abs(d)*.76)*1.65;
      float fog=.64*exp(-sq(d/107.))*gas;
      vec3 scarlet=vec3(1.,.007,.04);
      vec3 paper=vec3(1.,.92,.79);
      float beam=.38*exp(-abs(q.x)/1.6)*exp(-sq(q.y/329.))+
        .28*exp(-abs(q.y)/1.8)*exp(-sq(q.x/579.));
      float etching=line(d-29.,.77)+.44*line(d-34.,.65)+
        .77*line(d-55.,.82)*step(.73,ash);
      float glint=pow(max(0.,dot(u,orbit)),65.);
      float shine=glint*exp(-sq(d/24.));
      vec3 c=scarlet*(fire+fog+beam)+paper*(.82*edge+.26*etching+shine);
      float open=smoothstep(-4.,.4,d);
      c*=.28+.72*open;
      float a=(1.-open)+open*sat(beam+fire+.9*fog+edge+.56*etching+shine);
      c+=vec3(.006,.001,.008);
      gl_FragColor=vec4(c,sat(a));
    }
  `,{},false)
}
