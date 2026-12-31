import * as T from 'three'
import {world,screen,shaderCommon,vertexCommon,shared,typeLayer,captions,text} from './engine.js'

// A projected, occluding surface. The coordinate along the sight line is
// also the engraving coordinate, so the strokes bend over every ridge.
function terrain(scene) {
  const surface=new T.PlaneGeometry(1,1,540,220)
  const mat=new T.ShaderMaterial({
    uniforms:shared,side:T.DoubleSide,
    vertexShader:vertexCommon+ /* glsl */ `
      varying vec2 grid;
      varying float height;
      void main(){
        float x=(uv.x-.5)*1610.;
        float t=uv.y;
        float z=t+.038*sin(phase-.003*x);
        vec2 drift=vec2(cos(phase),sin(phase));
        vec2 s=vec2(x*.0037,-5.6*z)*vec2(1.-.43*t,1.);
        s.x+=.42*sin(phase-.85*s.y);
        float h=noise(s+drift*.23);
        h+=noise(s*2.03-drift*.18)*.53;
        h+=noise(s*4.15+drift*.23)*.23;
        h+=noise(s*9.+drift*.22)*.09;
        h+=noise(s*18.-drift*.11)*.038;
        h-=.95;
        float horizon=-92. + 45.*smoothstep(-60.,510.,x);
        float slope=167.*exp(-sq((x-791.-t*532.)/246.));
        slope+=61.*exp(-sq((x-114.-320.*t)/122.))*exp(-sq(t/.4));
        float ridge=95.*sin(.0058*x+z*5.)*exp(-sq((z-.61)/.233));
        ridge+=63.*cos(.004*x-z*7.+.35*cos(phase))*sin(PI*t);
        float y=horizon-369.*pow(t,1.54)+slope+ridge;
        y+=h*mix(105.,158.,smoothstep(-600.,380.,x));
        // Keep the far ridge below the words, including at intermediate phases.
        float ceiling=mix(-54.,176.,smoothstep(-129.,268.,x));
        y=ceiling-log(1.+exp(min(22.,(ceiling-y)/39.)))*39.;
        grid=vec2(x,t);
        height=h;
        gl_Position=vec4(x/800.,y/300.,.95-1.91*t,1.);
      }
    `,fragmentShader:shaderCommon+ /* glsl */ `
      varying vec2 grid;
      varying float height;
      void main(){
        float x=grid.x,t=grid.y;
        float g=50.*t;
        float d=abs(fract(g+.5)-.5)/max(fwidth(g),.003);
        float e=1.-smoothstep(.32*pixel,1.33*pixel,d);
        float crest=1.-smoothstep(0.,.05,t);
        float warm=smoothstep(.28,.66, .51+.30*sin(x*.005-5.*t+sin(phase))+.31*height);
        float shine=.39+.45*noise(grid*vec2(.006,9.)+.33*vec2(sin(phase),cos(phase)));
        float grain=hash(floor(gl_FragCoord.xy));
        vec3 dark=vec3(.007,.005,.010);
        vec3 mist=vec3(.52,.008,.045)*exp(-sq((x-419.)/443.))*(.36+.18*grain);
        vec3 silver=vec3(1.,.965,.914);
        vec3 carmine=vec3(1.,.037,.107);
        vec3 ink=mix(silver,carmine,max(warm,.74*crest));
        float horizonLight=exp(-sq((x-419.)/266.));
        float strength=.87+.21*height+.46*pow(.5+.5*cos(t*12.+phase-x*.007),5.);
        vec3 c=dark+mist*exp(-4.*t)+ink*shine*e*strength;
        c+=vec3(.74,.008,.049)*horizonLight*(.18+.36*e)*exp(-5.*t);
        gl_FragColor=vec4(c,1.);
      }
    `,
  })
  const ground=new T.Mesh(surface,mat)
  ground.frustumCulled=false
  scene.add(ground)
}

export function landscape() {
  const w=world(),{scene}=w
  screen(scene,`
    vec2 q=p-vec2(421.,46.+8.*sin(phase));
    float r=length(q);
    float grain=hash(floor(p*pixel));
    float g=exp(-sq((r-169.)/123.));
    float halo=exp(-sq((r-178.)/16.));
    vec3 black=vec3(.006,.005,.009);
    float m=hash(floor(.17*p));
    float stars=step(.97,m)*pow(grain,54.)*(.2+.62*pow(abs(cos(phase+m*528.)),3.));
    vec3 c=black+vec3(1.,.91,.87)*stars;
    c+=vec3(.66,.004,.035)*(.35*g+.25*halo)*(.52+.56*grain);
    vec2 uv=q/175.;
    vec2 a=vec2(sin(phase),cos(phase));
    float plasma=noise(uv*1.8+.25*a)+.55*noise(uv*4.3-.21*a);
    plasma+=.25*noise(uv*10.+.15*a)+.17*noise(uv*28.+.4*a);
    vec3 sun=mix(vec3(.56,.001,.06),vec3(1.13,.075,.094),.63+.47*uv.y);
    sun*=.81+.12*plasma+.17*grain;
    sun+=vec3(.24,.06,.000)*halo;
    c=mix(c,sun,1.-smoothstep(174.2,175.4,r));
    c+=vec3(.83,.074,.067)*line(r-216.,.52)*.58;
    float satAngle=phase+1.94;
    vec2 moon=q-216.*vec2(cos(satAngle),sin(satAngle));
    c+=vec3(1.,.93,.81)*(1.-smoothstep(3.,4.,length(moon)));
    c+=vec3(.83,.13,.061)*exp(-length(moon)/11.);
    gl_FragColor=vec4(c,1.);
  `)
  terrain(scene)
  return w
}

export function substrate() {
  const w=landscape(),{scene}=w
  typeLayer(scene,ctx=>{
    text(ctx,'PTHAHNIX',69,188,{font:'400 147px Atlas',width:774,tracking:-6})
  })
  captions(scene,[
    'I study how intelligence might evolve\nbeyond its biological origins.',
    'I build machines that can ask their own\nscientific questions and test their ideas.',
  ],79,260,{font:'500 36px Space',color:'#e4e1df',tracking:-.4,lineHeight:47})
  return w
}
