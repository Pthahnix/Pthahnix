import * as T from 'three'

export const W = 1600, H = 600, TAU = Math.PI * 2
export const seconds = 8
export const angle = { value: 0 }
export const pixel = { value: 1 }
export const shared = { phase: angle, pixel }
export const { sin, cos, PI } = Math

// The full animation is a function of one turn. Nothing accumulates per frame.
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function world() {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 5000)
  camera.position.z = 1800
  return { scene, camera, update() {} }
}

export const vertexCommon = /* glsl */ `
  uniform float phase;
  uniform float pixel;
  const float PI = 3.141592653589793;
  const float TWO = 6.283185307179586;
  float sat(float v) { return clamp(v,0.,1.); }
  float sq(float n) { return n*n; }
  mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  float hash(vec2 v) {
    vec3 v3 = fract(vec3(v.xyx) * vec3(.1031,.1030,.0973));
    v3 += dot(v3,v3.yzx + 33.33);
    return fract((v3.x + v3.y) * v3.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
`
export const shaderCommon = vertexCommon + /* glsl */ `
  float line(float d, float thickness) {
    float w = max(.4/pixel,fwidth(d)*.55);
    return 1.-smoothstep(thickness-w,thickness+w,abs(d));
  }
`

export function screen(scene, body, order = -20, extra = {}) {
  const transparent = order > 0
  const mat = new T.ShaderMaterial({
    uniforms: { ...shared, ...extra }, depthTest: false, depthWrite: false, transparent,
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: shaderCommon + `
      varying vec2 vUv;
      void main(){
        vec2 p = (vUv-.5)*vec2(1600.,600.);
        vec2 paper = vec2(p.x+800.,300.-p.y);
        ` + body + '\n}',
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  quad.renderOrder=order
  scene.add(quad)
  return mat
}

export function dataGeometry(attributes) {
  const g = new T.BufferGeometry()
  for (const [key,[list,dim]] of Object.entries(attributes))
    g.setAttribute(key,new T.Float32BufferAttribute(list,dim))
  return g
}

export function additive(container, kind, attributes, vert, frag, extra={}, order=2) {
  const mat = new T.ShaderMaterial({
    uniforms:{...shared,...extra}, transparent:true,depthWrite:false,
    blending:T.AdditiveBlending, vertexShader:'uniform float phase, pixel;\n'+vert,
    fragmentShader: shaderCommon + frag,
  })
  const obj = new kind(dataGeometry(attributes),mat)
  obj.frustumCulled=false
  obj.renderOrder=order
  container.add(obj)
  return obj
}

// A point has a small solid centre and a wider luminous penumbra.
export const spark = /* glsl */ `
  varying vec3 tint;
  void main(){
    vec2 v=gl_PointCoord-.5;
    float f=dot(v,v);
    gl_FragColor=vec4(tint,exp(-24.*f)+.13*exp(-12.*f));
  }
`

export function dust(scene, seed, count, distribution, strength=1) {
  const rnd = random(seed)
  const nodes=[], params=[]
  for (let i=0;i<count;i++) {
    const pos = distribution(rnd)
    nodes.push(pos[0],pos[1],pos[2] ?? rnd()*140-70)
    params.push(rnd()*TAU,rnd()**4,rnd(),rnd())
  }
  return additive(scene,T.Points,{position:[nodes,3],prm:[params,4]},`
    attribute vec4 prm; varying vec3 tint;
    uniform float strength;
    void main(){
      vec3 pt = position;
      float a=prm.x+phase*(1.+floor(prm.w*2.));
      pt.xy+= vec2(8.*cos(a),14.*sin(a))*(.3+prm.w);
      vec3 c=mix(vec3(1.,.037,.085),vec3(1.,.93,.88),step(.75,prm.z));
      tint=c*(.20+prm.y*.85)*(.67+.31*sin(a+2.*prm.x))*strength;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      gl_PointSize=(2.25+5.*prm.y)*pixel;
    }
  `,spark,{strength:{value:strength}})
}

function lettering(height, draw) {
  const canvas = document.createElement('canvas')
  const scale = 1.5
  canvas.width = W * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.textBaseline='alphabetic'
  ctx.textRendering='geometricPrecision'
  draw(ctx)
  const tex = new T.CanvasTexture(canvas)
  tex.generateMipmaps=false
  tex.minFilter=T.LinearFilter
  return tex
}

export function typeLayer(scene, draw, effect = '') {
  const tex=lettering(H,draw)
  const mat=screen(scene,`
    vec2 xy=vUv;
    ${effect || 'gl_FragColor=texture2D(ink,xy);'}
  `,100,{ink:{value:tex}})
  mat.fragmentShader='uniform sampler2D ink;\n' + mat.fragmentShader
}

// Subtitles share one small two-row texture. Most of the loop leaves the
// words completely still, including the poster frame and the loop boundary.
export function captions(scene, lines, x, y, style) {
  scene.userData.copy=lines.join(' ').replaceAll('\n',' ')
  const tex=lettering(272,ctx=>{
    for (const [i,line] of lines.entries()) text(ctx,line,x,56+136*i,style)
  })
  const mat=screen(scene,`
    float local=paper.y-${y.toFixed(1)}+56.;
    if(local<=0.||local>=136.)discard;
    float t=phase/PI;
    float k=smoothstep(.865,.997,fract(t));
    float side=step(1.,t);
    float index=k<.5?side:1.-side;
    float slide=12.*(k-step(.5,k));
    vec2 uv=vec2(vUv.x,1.-(clamp(local+slide,0.,135.)+136.*index)/272.);
    vec4 c=texture2D(words,uv);
    gl_FragColor=vec4(c.rgb,c.a*smoothstep(.01,.98,abs(1.-2.*k)));
  `,110,{words:{value:tex}})
  mat.fragmentShader='uniform sampler2D words;\n' + mat.fragmentShader
}

export const WHITE = '#f7f6f1', RED = '#ff163a'
export function text(ctx, value, x, y, {font='500 32px Space', color=WHITE, tracking=0,
  width, align='left', lineHeight=40}={}) {
  ctx.save()
  ctx.font=font
  ctx.fillStyle=color
  ctx.letterSpacing=tracking+'px'
  const rows = value.split('\n')
  const w=width ? width/Math.max(...rows.map(row=>ctx.measureText(row).width)) : 1
  ctx.translate(x,y)
  ctx.scale(w,1)
  for(const [i,row] of rows.entries()) {
    const dx=ctx.measureText(row).width * (align==='center'?-.5:align==='right'?-1:0)
    ctx.fillText(row,dx,i*lineHeight)
  }
  ctx.restore()
}
export function bars(ctx,x,y,w,h,color=RED) {
  ctx.save()
  ctx.translate(x,y)
  ctx.transform(1,0,-.36,1,0,0)
  ctx.fillStyle=color
  for(let i=0;i<3;i++) ctx.fillRect(w*i*1.48,0,w,h)
  ctx.restore()
}

export function player(canvas, factories, width=W) {
  const gl = new T.WebGLRenderer({
    canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance',
  })
  const cache = new Map()
  function resize(n) {
    const h = Math.round(n*H/W)
    gl.setSize(n,h,false)
    pixel.value=n/W
  }
  resize(width)
  function render(id,t) {
    if (!cache.has(id)) cache.set(id, factories[id]())
    const {scene,camera,update}=cache.get(id)
    angle.value=TAU*(t-Math.floor(t))
    update(angle.value)
    gl.render(scene,camera)
    return scene.userData.copy
  }
  return {render,resize}
}
