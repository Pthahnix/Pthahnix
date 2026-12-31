import * as T from 'three'
import {world,screen,shared,shaderCommon,typeLayer,captions,text,dust,random,additive,TAU} from './engine.js'

const iris = /* glsl */ `
  varying vec3 sphere;

  // Sample in a bent, radial basis. Coordinates agree at both ends of
  // the azimuth, including the fine filaments beside the pupil.
  float fibre(vec2 v, float n) {
    vec2 s=v*n;
    return .57*noise(s)+.28*noise(s*2.32)+.15*noise(s*5.3);
  }
  void main(){
    vec3 n=normalize(sphere);
    float radius=length(n.xy);
    vec2 p=n.xy - n.z*vec2(.071*sin(phase),.036*sin(phase*2.));
    float r=length(p);
    float pup=.365+.054*sin(phase+.43)+.022*sin(2.*phase-1.);
    float d=r-pup;
    vec2 u=p/max(.001,r);
    float offset=.024*sin(phase*3.+3.*r)+.13*sin(phase)+.048*sin(r*17.);
    vec2 a=turn(offset*.45)*u;
    float f=fibre(a*(36.+d*2.),1.);
    float g=fibre(turn(.06*f+.07*sin(2.*phase+f))*u*(114.+d*7.),1.);
    float b=fibre(a*(12.+r*.86),1.);
    float w=pow(.3+.7*f,3.)*.72+.8*g;
    float ray=smoothstep(0.,.04,d)*(.5+.52*sat(1.-radius));
    float linewave=sin(TWO*(r*2.4-phase)+f*5.);
    float energy=1.22*b+.11*linewave+.63*w-.18;
    energy*=1.-smoothstep(.73,1.,radius);
    energy+=exp(-d*5.)*sat(f*1.8)*.68;
    vec3 c=vec3(1.,.012,.095)*sat(energy*ray*1.21);
    c += vec3(1.,.27,.17)*ray*pow(sat(energy*w),3.);
    c += vec3(1.,.051,.018)*exp(-abs(d-.095-.048*b)*19.)*g;
    c *= .25+1.13*smoothstep(.25,.70,g);
    c*=smoothstep(-.008,.022,d);
    c+=vec3(1.,.09,.055)*exp(-abs(d)*30.);
    c+=vec3(1.,.85,.73)*line(121.*d,.65);
    c+=vec3(1.,.055,.062)*(.80*exp(-abs(radius-.967)*48.)+.21*exp(-abs(radius-.85)*13.));
    c+=vec3(1.,.49,.45)*line(121.*(radius-.967),.54);
    vec3 light=normalize(vec3(-.63,.63,.68));
    float reflectance=sat(dot(n,light));
    c+=vec3(1.,.80,.77)*(.27*pow(reflectance,29.)+.9*pow(reflectance,380.));
    c+=vec3(.14,.03,.044)*pow(sat(n.z),5.)*sat(n.y*3.);
    gl_FragColor=vec4(c,1.);
  }
`

// Fine phase-shifted lines around the optic axis form the eyelids and
// extend into wavefronts. Their convergence is tied to the sphere's radius.
function filaments(scene) {
  const seed=random(37)
  const nodes=[], values=[]
  for (const sign of [-1,1]) for(let j=0;j<122;j++) {
    const q=j/121, variation=seed()
    const offset=seed()*TAU
    for(let i=0;i<340;i++) for(let k=0;k<2;k++){
      nodes.push(((i+k)/340-.5)*1660,sign,q)
      values.push(variation,offset)
    }
  }
  additive(scene,T.LineSegments,{position:[nodes,3],val:[values,2]},`
    attribute vec2 val;
    varying vec3 tint;
    void main(){
      float x=position.x,sg=position.y,q=position.z;
      float a=phase*sg;
      float wide=smoothstep(70.,540.,abs(x));
      float drift=sin(x*.0046+phase);
      float t=q*2.-1.;
      float arc=cos(x*.00396+wide*(.25*drift+t*.69));
      float h=sg*(157.+16.*sin(phase+.9*t)+18.*t);
      float y=h*arc + 50.*wide*sin(.012*x+a+t*2.8+sg*2.)+6.*sin(a+t*3.);
      float z=sin(val.y)*55.;
      y+=sg*(3.+20.*wide)*sin(.011*x+val.y+a)*val.x*val.x;
      vec3 c=mix(vec3(.96,.93,.86),vec3(.92,.016,.063),smoothstep(.24,.61,q));
      float band=pow(.5+.5*cos(t*3.14159),4.);
      float flash=.6+.40*sin(phase*2.-.013*x+t*2.4+sg);
      float alpha=(.016+.14*pow(val.x,4.))*(.45+band+flash);
      if(abs(t)<.01)alpha=.55;
      float fade=smoothstep(-105.,-57.,105.+y);
      tint=c*alpha*fade*pixel;
      gl_Position=projectionMatrix*viewMatrix*vec4(x,y+107.,z,1.);
    }
  `,`
    varying vec3 tint;
    void main(){gl_FragColor=vec4(tint,1.);}
  `)
}

export function witness() {
  const w=world(), {scene}=w
  screen(scene,`
    vec2 q=p-vec2(0.,107.);
    float d=length(q);
    float wave=1.+.1*sin(phase);
    float g=exp(-sq(d/200.))*.5+exp(-sq((d-119.)/43.))*.42;
    float field=exp(-sq(q.y/54.))*exp(-sq(q.x/568.));
    float grain=hash(floor(p*pixel));
    vec3 c=vec3(.005,.004,.006)+vec3(.73,.007,.061)*(g+.19*field)*(.84+grain*.32)*wave;
    c+=vec3(1.,.04,.15)*.44*exp(-abs(q.y)*.27)*exp(-abs(q.x)*.0029);
    c+=vec3(.5,.075,.088)*line(d-139.,.51)*(.6+.4*cos(q.x*.55));
    gl_FragColor=vec4(c,1.);
  `)
  dust(scene,192,1900,r=>[(r()-.5)*1600,109+(r()+r()-1)*203,-50],.72)
  filaments(scene)
  const orb=new T.Mesh(new T.SphereGeometry(121,160,112),new T.ShaderMaterial({
    uniforms:shared,vertexShader:`
      varying vec3 sphere;
      void main(){
        sphere=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:shaderCommon+iris,
  }))
  orb.position.y=107
  scene.add(orb)
  typeLayer(scene,ctx=>{
    text(ctx,'PTHAHNIX',817,466,{font:'700 112px Space',tracking:34,align:'center',width:858})
  })
  captions(scene,[
    'I build AI scientists that can prove me wrong.',
    'I study how intelligence evolves in living systems and machines.',
  ],800,535,{font:'500 35px Space',tracking:-.35,color:'#e5e1df',align:'center'})
  return w
}
