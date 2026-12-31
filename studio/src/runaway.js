import * as T from 'three'
import {world, screen, typeLayer,captions, text, bars, additive, random, RED, TAU} from './engine.js'

// Each pair of triangles is a trail projected from a point in a tunnel.
// Integral travel counts per turn keep the entire field periodic.
function streaks(scene) {
  const rng=random(981)
  const corners=[],params=[],looks=[]
  const quad=[[0,-1],[1,-1],[0,1],[1,-1],[1,1],[0,1]]
  for(let j=0;j<1370;j++) {
    const a=TAU*rng()
    const origin=rng()
    const speed=1+Math.floor(rng()*3)
    const length=.04+.23*rng()**2
    const thin=.18+1.95*rng()**5
    const gold=rng()
    const light=.1+.9*rng()**3
    for(const [end,side] of quad) {
      corners.push(end,side,0)
      params.push(a,origin,speed,length)
      looks.push(thin,gold,light)
    }
  }
  additive(scene,T.Mesh,{position:[corners,3],prm:[params,4],look:[looks,3]},`
    attribute vec4 prm;
    attribute vec3 look;
    varying vec3 tint;
    varying vec2 v;
    void main(){
      float t=phase/6.28318530718;
      float z=fract(prm.y+prm.z*(t+.053*sin(phase*2.)));
      float start=z*(1.-prm.w);
      float d=mix(start,z,position.x);
      float r=.20+1.47*pow(d,2.6);
      float a=prm.x+.12*sin(phase);
      vec2 dir=vec2(cos(a),sin(a));
      vec2 p=dir*r*vec2(790.,309.);
      p.y+=35.*r*cos(phase);
      p.x+=.41*p.y+118.*sin(phase);
      float width=look.x*(.6+2.*d);
      p+=normalize(vec2(-dir.y*.4,dir.x))*position.y*(width+1.);
      v=position.xy;
      float strength=smoothstep(.2,.85,z)*(1.-smoothstep(.94,1.,z));
      float white=step(.925,look.y);
      vec3 col=mix(vec3(1.,.018,.073),vec3(1.,.94,.88),white);
      tint=col*strength*look.z*min(width,1.)*1.05;
      gl_Position=vec4(p/vec2(800.,300.),.15,1.);
    }`,`
    varying vec3 tint;
    varying vec2 v;
    void main(){
      vec2 q=abs(gl_FragCoord.xy/pixel-vec2(800.,300.));
      float clear=smoothstep(.75,1.16,max(q.x/732.,q.y/267.));
      float a=pow(max(0.,1.-abs(v.y)),2.)*v.x;
      gl_FragColor=vec4(tint,a*(.15+.85*clear));
    }`)
}

// A short moving cut crosses the face of the word. Receding type copies
// create the red edge and afterimage without displacing the smaller copy.
const kinetic=/* glsl */ `
  if(paper.y<150. || paper.y>427.){
    gl_FragColor=texture2D(ink,xy);
    return;
  }
  float v=paper.y;
  float blade=257.+122.*sin(phase);
  float gap=abs(v-blade);
  float blade2=325.+62.*sin(phase*2.+1.3);
  float activeCut=smoothstep(158.,206.,v)*(1.-smoothstep(350.,395.,v));
  float offset=(8.+11.*sin(phase*2.))*activeCut*(1.-smoothstep(3.,4.,gap));
  offset-=9.*activeCut*(1.-smoothstep(1.,2.,abs(v-blade2)));
  xy.x-=offset/1600.;
  float cycle=sin(phase-.5);
  vec2 centre=vec2(.44+.067*cycle,.48);
  vec4 trail=vec4(0.);
  vec2 fall=(xy-centre)*vec2(.24,.23)+vec2(.042,.012);
  fall+=vec2(.074*sin(phase),.006*cos(phase));
  for(int i=24;i>0;i--) {
    float s=float(i)/24.;
    vec2 at=xy+fall*s;
    float alpha=texture2D(ink,at).a * step(at.y,.735);
    float intensity=1.-s;
    float strobe=mix(.51,1.,mod(float(i),3.)*.5);
    float a=intensity*intensity*strobe;
    vec3 col=vec3(1.,.016,.086)*(.13+.9*a);
    trail=mix(trail,vec4(col,1.),alpha);
  }
  vec4 type=texture2D(ink,xy);
  vec3 color=type.rgb;
  float cutLine=1.-smoothstep(.58,1.8,gap);
  color=mix(color,vec3(.98,.032,.076),cutLine*.61*activeCut);
  gl_FragColor=mix(trail,vec4(color,1.),type.a);
`

export function runaway() {
  const w=world(), {scene}=w
  screen(scene,`
    vec2 q=(p-vec2(75.*sin(phase),0.))/vec2(780.,300.);
    q.x-=q.y*.16;
    float d=length(q);
    float speed=.5+.5*sin(phase*2.);
    float halo=exp(-sq((d-.83)/.32));
    float grain=hash(floor(p*pixel));
    vec3 c=vec3(.006,.005,.009)+vec3(.49,.006,.042)*halo*(.25+.32*grain);
    float stream=(1.-smoothstep(0.,.9,abs(q.y-.06)))*smoothstep(.32,1.,abs(q.x));
    c+=vec3(.68,.002,.022)*stream*(.38+.27*speed);
    c+=vec3(.75,.03,.025)*stream*grain*exp(-abs(p.y-.077*p.x+11.)/5.);
    gl_FragColor=vec4(c,1.);
  `)
  streaks(scene)
  typeLayer(scene,ctx=>{
    text(ctx,'A DIE-HARD ACCELERATIONIST',802,112,
      {font:'500 27px Mono',color:RED,tracking:5,align:'center'})
    bars(ctx,462,91,10,22)
    bars(ctx,1112,91,10,22)
    ctx.save()
    ctx.translate(800,289)
    ctx.transform(1,0,-.265,1,0,0)
    text(ctx,'PTHAHNIX',-2,107,{font:'400 257px Poster',tracking:1,align:'center',width:1144})
    ctx.restore()
  },kinetic)
  captions(scene,[
    'I build AI scientists to explore ideas that humans might overlook.',
    'What could science become if machines chose which questions to ask?',
  ],800,507,{font:'500 34px Space',tracking:-.3,align:'center'})
  return w
}
