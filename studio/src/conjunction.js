import * as T from 'three'
import {world,screen,shared,shaderCommon,typeLayer,captions,text,bars,dust,cos,sin,RED,TAU} from './engine.js'

// Three angled rings. A signed distance to the other two tori darkens the
// intersections. The foil and fine circumferential ridges turn with the light.
const foil = /* glsl */ `
  varying vec3 pos, norm;
  varying vec2 st;
  uniform vec3 centres[3], axes[3];
  uniform vec2 radii[3];
  uniform float ring;
  void main(){
    vec3 n=normalize(norm);
    vec3 eye=normalize(vec3(0.,0.,1.)-pos*.00014);
    vec3 r=reflect(-eye,n);
    float occ=1., spill=0.;
    for(int i=0;i<3;i++){
      if(abs(float(i)-ring)<.1) continue;
      vec3 rel=pos-centres[i];
      float h=dot(rel,axes[i]);
      float d=length(vec2(length(rel-axes[i]*h)-radii[i].x,h))-radii[i].y;
      occ*=.28+.72*smoothstep(-3.,46.,d);
      if(i==0) spill=exp(-max(0.,d)*.022);
    }
    float u=st.x*TWO;
    float v=st.y*TWO;
    vec3 light=normalize(vec3(-.53+.48*cos(phase),.75,.33+.34*sin(phase)));
    vec3 edge=normalize(vec3(.6,-.2,.47));
    float nd=dot(n,light);
    float f=1.-abs(dot(n,eye));
    float base=.16+.32*nd+.20*max(0.,n.z);
    float studio=.75*pow(sat(dot(r,light)),7.)+.42*pow(sat(dot(r,edge)),11.);
    float sweep=dot(r,normalize(vec3(.55*sin(phase),1.,-.5*cos(phase))));
    studio+=.55*exp(-sq((sweep-.37)*9.))+.25*smoothstep(.6,.62,sweep);
    studio+=.25*pow(f,1.6);
    float ridge=sin(v*38.+u*2.);
    float alias=1.-smoothstep(2.,4.8,fwidth(v*38.+u*2.));
    float brush=1.-(.5+.5*ridge)*.29*alias;
    float gleam=pow(sat(.5+.5*sin(u*3.+phase*2.+ring*1.7)),8.);
    float lum=(base+studio+.26*gleam+.075)*brush;
    lum+=.04*(hash(floor(gl_FragCoord.xy))-0.5);
    vec3 c;
    if(ring<.5) {
      c=vec3(1.23,.012,.12)*max(lum,.19);
      c+=vec3(.28,.22,.18)*pow(sat(studio*.79),2.);
      c+=vec3(.19,.0,.008);
    } else {
      c=mix(vec3(.10,.11,.135),vec3(1.,.995,.945),smoothstep(.05,1.24,lum));
      c+=vec3(.34,.34,.37)*studio*brush;
      c=mix(c,c*vec3(1.,.22,.28)+vec3(.37,0.,.02),spill*.85);
    }
    c*=occ;
    c+=pow(f,3.)*vec3(.30,.21,.19);
    gl_FragColor=vec4(c,1.);
  }
`

export function conjunction() {
  const w=world(), {scene}=w
  screen(scene,`
    vec2 q=p-vec2(356.,56.);
    float d=length(q*vec2(.9,1.03));
    float grain=hash(floor(p*pixel));
    vec3 c=vec3(.009,.009,.013);
    float bloom=exp(-sq((d-185.)/131.))*.47+.11*exp(-sq(d/400.));
    c+=vec3(.72,.009,.065)*bloom*(.81+.30*grain)*(.88-.31*q.x/310.);
    c+=vec3(.29,.011,.032)*exp(-sq(length(p-vec2(540.,-120.))/140.));
    gl_FragColor=vec4(c,1.);
  `)
  const pivot=new T.Group()
  pivot.position.set(375,0,0)
  scene.add(pivot)
  const radii=[new T.Vector2(162,31),new T.Vector2(148,27),new T.Vector2(133,23)]
  const centres=radii.map(()=>new T.Vector3())
  const axes=radii.map(()=>new T.Vector3())
  const rings=radii.map(({x:r,y:t},i)=>{
    const material=new T.ShaderMaterial({
      uniforms:{...shared,ring:{value:i},centres:{value:centres},axes:{value:axes},radii:{value:radii}},
      vertexShader:`
        varying vec3 pos, norm;
        varying vec2 st;
        void main(){
          st=uv;
          pos=(modelMatrix*vec4(position,1.)).xyz;
          norm=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }
      `,fragmentShader:shaderCommon+foil,
    })
    const obj=new T.Mesh(new T.TorusGeometry(r,t,112,320),material)
    pivot.add(obj)
    return obj
  })

  const tracks=[
    [343,.42,.28,0xff3152,5.6],
    [299,.58,-.64,0xeae6e4,3.7],
    [385,.49,2.33,0xcf1736,3.3],
  ].map(([radius,scale,rot,color,size],i)=>{
    const plane = new T.Group()
    const orbit = new T.Group()
    plane.rotation.z=rot
    orbit.rotation.x=Math.acos(scale)
    const arc = new T.Mesh(
      new T.TorusGeometry(radius,i===0?.7:.52,5,300),
      new T.MeshBasicMaterial({color,transparent:true,opacity:i===0?.87:.60}),
    )
    const node = new T.Mesh(new T.SphereGeometry(size,20,18),new T.MeshBasicMaterial({color}))
    orbit.add(arc,node)
    plane.add(orbit)
    pivot.add(plane)
    return {node,radius,rot,plane}
  })
  dust(pivot,7,1250,r=>{
    const a=TAU*r(),d=125+240*r()+r()**4*126
    return [d*cos(a)*1.14,d*sin(a),-160+320*r()]
  },.87)
  typeLayer(scene,ctx=>{
    bars(ctx,96,116,11,24)
    text(ctx,'A DIE-HARD ACCELERATIONIST',157,136,
      {font:'500 24px Mono',color:RED,tracking:3.4})
    text(ctx,'PTHAHNIX',78,351,{font:'400 204px Poster',tracking:0,width:739})
  })
  captions(scene,[
    'I build AI scientists that challenge my ideas\nand pursue questions I might never ask.',
    'I study how intelligence evolves in nature\nand what it could become beyond biology.',
  ],88,420,{font:'500 34px Space',lineHeight:46,tracking:-.65,color:'#e3e0df'})
  w.update = a=>{
    // The three tubes are linked with clearance. Animate the assembly, not
    // the angles between the rings, so the surfaces can never pass through.
    pivot.rotation.set(.21*sin(a+.5),.24*cos(a),.19*sin(a))
    rings[0].position.set(-85,57,14)
    rings[1].position.set(95,27,25)
    rings[2].position.set(-19,-103,15)
    rings[0].rotation.set(.647,-.477,a)
    rings[1].rotation.set(-.854,-.322,-a)
    rings[2].rotation.set(.303,.946,a)
    pivot.updateMatrixWorld()
    rings.forEach((o,i)=>{
      centres[i].setFromMatrixPosition(o.matrixWorld)
      axes[i].set(0,0,1).transformDirection(o.matrixWorld)
    })
    tracks.forEach(({node,radius,rot,plane},i)=>{
      const t=i===1?-a+2.3:a+i*.92
      node.position.set(radius*cos(t),radius*sin(t),0)
      plane.rotation.z=rot+.25*sin(a+i)
    })
  }
  return w
}
