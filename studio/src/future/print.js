import * as T from 'three'
import { W, shared, dataGeometry, TAU } from '../engine.js'

export const height=4800
export const paper='#fff8eb', red='#ff243d', gray='#ddd6cf'
export const ink='#020103'
export const vertex=`
  uniform float phase, pixel;
  const float PI = 3.14159265359;
  const float TAU = 6.28318530718;
  const vec3 blood = vec3(1.,.026,.084);
  const vec3 bone = vec3(1.,.938,.836);
  float sq(float x) { return x*x; }
  float sat(float x) { return clamp(x,0.,1.); }
`
export const grain=`
  varying vec3 hue;
  void main() {
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    gl_FragColor=vec4(hue,exp(-r*27.)+.13*exp(-10.*r));
  }`

// All layers share the same paper coordinates (origin at upper left).
export function shape(scene,kind,data,order,vert,frag=grain,uniforms={},glow=true) {
  const geom=data.isBufferGeometry ? data : dataGeometry(data)
  const mat=new T.ShaderMaterial({
    vertexShader:vertex+vert, fragmentShader:frag, uniforms:{...shared,...uniforms},
    side:T.DoubleSide, transparent:true, depthTest:false, depthWrite:false,
    blending:glow ? T.AdditiveBlending : T.NormalBlending,
  })
  mat.forceSinglePass=true
  const obj=new kind(geom,mat)
  obj.frustumCulled=false
  obj.renderOrder=order
  scene.add(obj)
  return obj
}

export function etch(width,h,draw) {
  const sheet=document.createElement('canvas')
  sheet.width=width
  sheet.height=h
  const ctx=sheet.getContext('2d')
  draw(ctx)
  const map=new T.CanvasTexture(sheet)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  return {value:map}
}

export function plate(scene,y,h,order,draw) {
  const image=etch(W,h,ctx=>{
    ctx.translate(0,-y)
    draw(ctx)
  })
  const mesh=shape(scene,T.Mesh,new T.PlaneGeometry(W,h),order,`
    varying vec2 st;
    void main(){
      st=vec2(uv.x,1.-uv.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    varying vec2 st;
    uniform sampler2D image;
    void main(){ gl_FragColor=texture2D(image,st); }
  `,{image},false)
  mesh.position.set(W/2,y+h/2,0)
  return mesh
}

export function disk(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.fillStyle=color
  c.fill()
}
export function ring(c,x,y,r,color,weight=1) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.strokeStyle=color
  c.lineWidth=weight
  c.stroke()
}
export function stroke(c,coords,color,width=1) {
  c.beginPath()
  c.strokeStyle=color
  c.lineWidth=width
  for (let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1])
  c.stroke()
}
export function haze(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  disk(c,x,y,r,g)
}
export function fade(c,y0,y1,a,b) {
  const g=c.createLinearGradient(0,y0,0,y1)
  g.addColorStop(0,a)
  g.addColorStop(1,b)
  c.fillStyle=g
  c.fillRect(0,y0,W,y1-y0)
}
