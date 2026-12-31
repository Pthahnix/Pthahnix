import * as T from 'three'
import { W, shared, vertexCommon, shaderCommon, world, screen, random, additive, spark, TAU } from '../engine.js'

// The first 140 units overlap the foot of the original landscape.
const top=460, height=4800-top

// A pair of folded sheets, seen edge on. Their far edges disappear under
// the type. Currents of light travel along the folds once per revolution.
function folds(scene,side) {
  const mesh=new T.PlaneGeometry(1,1,136,864)
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,side:{value:side}},
    side:T.DoubleSide, depthWrite:false, depthTest:false, transparent:true,
    blending:T.AdditiveBlending, forceSinglePass:true,
    vertexShader:vertexCommon+`
      uniform float side;
      varying vec3 uvw;
      varying float light;
      float bell(float x){return exp(-x*x);}
      void main(){
        float u=uv.x, y=460.+uv.y*4340.;
        float v=y*.0039+side*2.;
        float t=phase+side;
        float z=sin(7.*u+v+.55*sin(t-v))+.44*sin(13.*u-1.7*v+.52*cos(t));
        z+=.2*sin(25.*u+.77*v+sin(t+v))+.08*sin(39.*u+2.8*v-t);
        float depth=z*128.;
        float reach=side<0.
          ? 195.+370.*bell((y-2110.)/406.)+386.*bell((y-3460.)/391.)
          : 206.+436.*bell((y-1390.)/363.)+412.*bell((y-2920.)/352.);
        reach+=180.*bell((y-4430.)/270.)+95.*sin(v+.46*cos(t));
        float d=-92.+u*(reach+154.)+77.*z;
        vec2 point=vec2(side*(800.-d),y-2630.+depth*.42);
        // Local perspective keeps the long page free of a vanishing point.
        point.x*=1550./(1550.-depth);
        uvw=vec3(u,y,z);
        light=.47+.53*pow(.5+.5*cos(phase-v*.83+7.*u),5.);
        gl_Position=vec4(point.x/800.,-point.y/2170.,0.,1.);
      }`,
    fragmentShader:shaderCommon+`
      uniform float side;
      varying vec3 uvw;
      varying float light;
      void main(){
        float u=uvw.x, y=uvw.y, z=uvw.z;
        float x=u*65.;
        float edge=abs(fract(x+.5)-.5)/max(fwidth(x),.002);
        float stroke=1.-smoothstep(.05*pixel,1.32*pixel,edge);
        float gate=smoothstep(525.,820.,y)*(1.-smoothstep(4390.,4790.,y));
        gate*=smoothstep(0.,.24,u)*(1.-smoothstep(.52,1.,u));
        float red=smoothstep(-.58,.44,sin(y*.005+z*.87+side)+.22*cos(phase));
        vec3 ink=mix(vec3(.76,.65,.56),vec3(1.,.035,.083),red);
        float accent=pow(.5+.5*cos(6.2831853*x/9.),6.);
        float l=(.26+.26*accent)*stroke+.013;
        gl_FragColor=vec4(ink*l*gate*light*(.9+.3*z),1.);
      }`,
  })
  const surface=new T.Mesh(mesh,mat)
  surface.frustumCulled=false
  surface.renderOrder=2
  scene.add(surface)
}

export function margins() {
  const paper=world(), {scene}=paper
  // Dark ground. Only the overlap dissolves the last mountain strokes.
  screen(scene,`
    vec2 q=vec2(paper.x,460.+paper.y*4340./600.);
    float y=q.y;
    vec3 c=vec3(.008,.004,.012);
    float ember=exp(-sq((q.x-1540.)/530.)-sq((y-1400.)/417.))
       +exp(-sq((q.x-20.)/485.)-sq((y-3450.)/477.))
       +exp(-sq((q.x-1440.)/386.)-sq((y-2740.)/300.));
    float grain=hash(floor(q*pixel));
    c+=vec3(.113,.002,.012)*ember*(.86+.26*grain+.12*sin(phase+y*.004));
    gl_FragColor=vec4(c,smoothstep(460.,599.,y));
  `,1)
  folds(scene,-1)
  folds(scene,1)
  const rnd=random(74),points=[],data=[]
  for(let i=0;i<8500;i++){
    points.push((rnd()-.5)*W,top+rnd()*height,rnd())
    data.push(rnd()*TAU,rnd()**5,rnd())
  }
  additive(scene,T.Points,{position:[points,3],info:[data,3]},`
    attribute vec3 info;
    varying vec3 tint;
    void main(){
      float a=info.x+phase;
      vec2 q=position.xy+position.z*vec2(9.*sin(a),21.*cos(a));
      float gate=smoothstep(510.,780.,q.y)*(1.-smoothstep(4480.,4780.,q.y));
      float strength=gate*(.067+.48*info.y)*(.65+.34*cos(2.*a));
      tint=mix(vec3(1.,.041,.104),vec3(1.,.91,.77),step(.53,info.z))*strength;
      gl_PointSize=(1.8+4.1*info.y)*pixel;
      gl_Position=vec4(q.x/800.,(2630.-q.y)/2170.,0.,1.);
    }`,spark,{},3)
  return paper
}
