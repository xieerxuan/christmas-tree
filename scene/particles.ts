import * as T from 'three'
import { spiral } from '../album'
import { sequence, tau, type Uniforms } from './tree'

function particleLayer(
  positions: number[],
  data: number[],
  uniforms: Uniforms,
  vertexShader: string,
  fragmentShader: string,
) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('info', new T.Float32BufferAttribute(data, 3))
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    premultipliedAlpha: true,
  })
  const layer = new T.Points(geometry, material)
  layer.frustumCulled = false
  layer.renderOrder = 4
  return layer
}

export function lights(shared: Uniforms) {
  const random = sequence(326)
  const positions: number[] = [],
    data: number[] = []
  for (let i = 0; i < 145; i++) {
    const { x, y, z } = spiral(i / 144)
    positions.push(x, y, z)
    data.push(0.63 + random() * 0.36, random() * tau, i % 6 === 0 ? 1 : 0)
  }
  for (let i = 0; i < 570; i++) {
    const a = random() * tau
    const y = (1 - Math.sqrt(random())) * 12 - 5.98
    const radius = (6.03 - y) * 0.44 + random() * 0.91
    positions.push(radius * Math.sin(a), y, radius * Math.cos(a))
    data.push(0.21 + random() * 0.64, random() * tau, i % 11 === 0 ? 1 : 0)
  }
  positions.push(0, 6.24, -0.03)
  data.push(4.85, 1, 2)
  return particleLayer(
    positions,
    data,
    shared,
    `
    uniform float time,unit,spread;
    attribute vec3 info;
    varying float light, flare;
    void main(){
      vec3 p=position;
      float phase=info.y;
      p+=spread*(vec3(p.x*1.51+cos(phase)*10.,p.y*.82+sin(phase)*6.,p.z*.72));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=max(1.,unit*info.x*(1.+.13*sin(time*1.8+phase)));
      light=.77+.23*sin(phase+time*(1.+info.x));
      flare=info.z;
      if(flare>1.5)light*=1.-smoothstep(0.,.32,spread);
      else light*=1.-spread*.83;
    }`,
    `
    varying float light, flare;
    void main(){
      vec2 p=abs(gl_PointCoord-.5)*2.;
      float d=length(p);
      if(d>1.)discard;
      vec3 color=vec3(1.,.49,.106)*pow(max(0.,1.-d),3.)*.65;
      if(flare<1.5){
        color+=vec3(1.,.876,.61)*(1.-smoothstep(.05,.16,d))*1.6;
      }
      if(flare>.5){
        color+=vec3(1.,.79,.42)*exp(-min(p.x,p.y)*48.)*(1.-d)*(1.-d);
      }
      // Keep the edge of a glow transparent over the page background.
      gl_FragColor=vec4(color*light, min(1., color.r*light*.64));
    }`,
  )
}

// Screen-space snow, pinprick stars and out-of-focus amber lights in one draw call.
export function sky(shared: Uniforms, compact: boolean) {
  const rng = sequence(612)
  const positions: number[] = [],
    data: number[] = []
  for (let i = 0; i < (compact ? 750 : 1400); i++) {
    const kind = i < 45 ? 2 : i < (compact ? 260 : 520) ? 1 : 0
    positions.push(rng(), rng(), 0)
    data.push(rng(), rng(), kind)
  }
  const points = particleLayer(
    positions,
    data,
    shared,
    `
    uniform float time,snow,spread,unit;
    attribute vec3 info;
    varying float kind, alpha, variation;
    void main(){
      kind=info.z;
      variation=info.y;
      vec2 p=position.xy;
      float twinkle=.73+.27*sin(info.y*77.+time*(.45+info.x));
      float size;
      if(kind<.5){
        p.y=fract(p.y-time*(.024+.042*info.x));
        p.x+=.032*sin(time*.84+77.*info.y)+.04*cos(time*.34);
        size=1.55+info.x*5.7;
        alpha=snow*(.31+.32*info.y);
      }else if(kind<1.5){
        size=1.+4.*pow(info.x,4.);
        alpha=twinkle*(.28+.61*info.y);
      }else{
        p+=.017*vec2(cos(.24*time+info.y*20.),sin(.31*time+info.x*23.));
        size=9.+info.x*68.;
        alpha=twinkle*(.12+.25*info.y)*smoothstep(.17,.47,abs(p.x-.5));
      }
      gl_Position=vec4(p*2.-1.,kind<.5?-.9:.92,1.);
      alpha*=1.-.45*spread;
      gl_PointSize=size*clamp(unit/29.,.85,2.8);
    }`,
    `
    varying float kind,alpha,variation;
    void main(){
      float r=2.*length(gl_PointCoord-.5);
      if(r>1.)discard;
      vec3 tint=mix(vec3(.71,.9,1.),vec3(1.,.75,.41),variation);
      float opacity=(1.-smoothstep(.04,.99,r));
      if(kind>1.5){
        tint=vec3(1.,.56,.19);
        opacity=pow(1.-r,2.)+.11*(1.-smoothstep(.52,.61,r));
      }else if(kind<.5){tint=vec3(.94,.99,1.);}
      gl_FragColor=vec4(tint*alpha*opacity,alpha*opacity*.74);
    }`,
  )
  points.renderOrder = 5
  return points
}
