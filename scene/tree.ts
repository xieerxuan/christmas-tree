import * as T from 'three'
import { anchors, spiral } from '../album'

export const tau = Math.PI * 2
export function sequence(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function uniforms() {
  return { time: { value: 0 }, spread: { value: 0 }, unit: { value: 1 }, snow: { value: 0 } }
}
export type Uniforms = ReturnType<typeof uniforms>

// A single triangle buffer for all the fir sprays. The deep needles absorb
// light, the fresher outer tips catch warm key light and a cool rim light.
export function fir(shared: Uniforms, compact: boolean) {
  const random = sequence(1225)
  const xyz: number[] = [],
    tone: number[] = []
  const layers = 15
  for (let layer = 0; layer < layers; layer++) {
    const u = layer / (layers - 1)
    const base = -5.46 + 10.19 * u
    const radius = 4.96 * (1 - u) + 0.42
    const count = Math.floor(9 + radius * 5.6)
    for (let k = 0; k < count; k++) {
      const a = ((k + random() * 0.56) * tau) / count + layer * 2.4
      const reach = radius * (0.88 + 0.15 * random())
      const y = base + random() * 0.32
      const lean = random() * 0.24 - 0.12
      const parent = 0.65 + random() * 0.45
      const steps = compact ? 7 : 10
      for (let j = 0; j < steps; j++) {
        const p = j / steps
        const r = (0.3 + 0.63 * p) * reach
        const yy = y + (0.86 + 0.35 * reach) * (1 - p) * 0.65 - p * 0.52
        for (const side of [-1, 0, 1]) {
          const angle = a + side * (0.82 - p * 0.34) + lean
          const length = (0.37 + reach * 0.063) * (0.69 + random() * 0.74)
          const lift = (0.55 - p) * 0.48 + random() * 0.37
          const x = Math.sin(a) * r,
            z = Math.cos(a) * r
          const shade = parent * (0.27 + p * 0.69) * (0.64 + random() * 0.49)
          const mx = Math.sin(angle),
            mz = Math.cos(angle)
          for (let n = 0; n < (compact ? 5 : 8); n++) {
            const f = random() * 0.92
            const b = angle + (random() - 0.5) * 2.22
            const h = length * (0.44 + random() * 0.53) * (1 - f * 0.41)
            const w = (0.035 + random() * 0.065) * (compact ? 1.28 : 1)
            const bx = x + mx * f * length,
              bz = z + mz * f * length,
              by = yy + lift * f
            const tx = Math.sin(b),
              tz = Math.cos(b)
            xyz.push(
              bx - tz * w,
              by - w * 0.45,
              bz + tx * w,
              bx + tz * w,
              by + w * 0.45,
              bz - tx * w,
              bx + tx * h,
              by + h * (random() - 0.65) + 0.04,
              bz + tz * h,
            )
            const lum = shade * (0.62 + random() * 0.56)
            tone.push(lum * 0.35, lum * 0.63, lum * 1.55)
          }
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('tone', new T.Float32BufferAttribute(tone, 1))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: shared,
    transparent: true,
    vertexShader: `
      attribute float tone;
      uniform float spread;
      varying vec3 tint;
      void main(){
        vec3 p = position;
        p.xz *= 1.0+spread*1.55;
        p.y += spread*(p.y*.6 + sin(position.x)*1.5);
        vec3 normal = normalize(normalMatrix*vec3(position.x,1.3,position.z));
        float warm = max(0., dot(normal,vec3(-.64,.64,.42)));
        float cool = max(0., dot(normal,vec3(.9,.48,.06)));
        tint = (vec3(.013,.11,.089) + tone * (vec3(.019,.174,.113) +
          vec3(.22,.29,.092)*warm + vec3(.095,.22,.255)*cool)) * (.65+.35*smoothstep(-.4,.55,normal.z));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float spread;
      varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.-smoothstep(.0,.43,spread));}`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = 1
  return mesh
}

// Static instance transforms. The shader computes the burst and the reflection
// of two windows on the baubles without cubemaps, shadows or bloom passes.
export function baubles(shared: Uniforms) {
  const rng = sequence(93)
  const palette = [0xe61136, 0x9d0325, 0xffbd46, 0xffdc97, 0xe8a234]
  const placements: { x: number; y: number; z: number; r: number; color: number }[] = []
  for (let i = 0; i < 850 && placements.length < 151; i++) {
    const y = 10.83 * (1 - Math.sqrt(rng())) - 5.8
    const a = rng() * tau
    const d = (5.99 - y) * 0.438 + 0.22 + rng() * 0.25
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    const r = (0.109 + 0.245 * rng()) * (0.9 - y * 0.045)
    if (anchors.some((p) => Math.hypot(p.x - x, p.y - 0.61 - y, p.z - z) < r + 0.77)) continue
    if (placements.some((p) => Math.hypot(p.x - x, p.y - y, p.z - z) < r + p.r + 0.12)) continue
    placements.push({ x, y, z, r, color: palette[Math.floor(rng() * palette.length)] })
  }
  const geometry = new T.SphereGeometry(1, 20, 14)
  const material = new T.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    vertexShader: `
      uniform float spread;
      varying vec3 n;
      varying vec3 tint;
      void main(){
        n=normalize(normalMatrix*normal);
        tint=instanceColor;
        vec3 center=instanceMatrix[3].xyz;
        float seed=sin(center.x*76.+center.y*9.);
        vec3 delta=vec3(center.x*1.85+seed*7.,center.y*1.1+seed*4.,center.z*1.5)*spread;
        vec3 p=center+delta+mat3(instanceMatrix)*position*(1.-.78*spread);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float spread;
      varying vec3 n;
      varying vec3 tint;
      void main(){
        vec3 v=normalize(n);
        float key=max(0.,dot(v,normalize(vec3(-.57,.69,.54))));
        float edge=pow(1.-max(0.,v.z),2.6);
        float fill=max(0.,dot(v,normalize(vec3(.48,-.75,.36))));
        vec3 c=tint*(.18+.88*key+.46*fill+.45*edge);
        c+=vec3(1.,.95,.76)*(pow(key,36.)*.66+pow(key,200.));
        c+=vec3(.87,.92,1.)*pow(max(0.,dot(v,normalize(vec3(.64,.42,.65)))),70.)*.72;
        c+=vec3(1.,.78,.48)*(.33*edge+.2*pow(fill,52.));
        gl_FragColor=vec4(c,1.-.77*spread);
      }`,
  })
  const mesh = new T.InstancedMesh(geometry, material, placements.length)
  const m = new T.Matrix4(),
    tint = new T.Color()
  placements.forEach(({ x, y, z, r, color }, i) => {
    mesh.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z))
    mesh.setColorAt(i, tint.setHex(color, T.LinearSRGBColorSpace))
  })
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

export function star() {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 0.362 : 0.863
    return [r * Math.sin((i * tau) / 10), r * Math.cos((i * tau) / 10), 0]
  })
  const coords: number[] = [],
    colors: number[] = []
  for (let i = 0; i < 10; i++) {
    coords.push(...pts[i], ...pts[(i + 1) % 10], 0, 0, 0.44)
    const edge = i % 2 ? [1, 0.83, 0.38] : [0.91, 0.39, 0.062]
    colors.push(...edge, ...edge, 1, 1, 0.79)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.position.y = 6.24
  mesh.renderOrder = 6
  mesh.material.transparent = true
  mesh.material.depthTest = false
  return mesh
}

export function wire() {
  const path = Array.from({ length: 351 }, (_, i) => {
    const p = spiral(i / 350)
    return new T.Vector3(p.x, p.y, p.z)
  })
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(path), 350, 0.021, 5, false)
  const obj = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xf7c161, transparent: true }))
  obj.renderOrder = 3
  return obj
}
