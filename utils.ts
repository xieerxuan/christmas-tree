import * as THREE from 'three'

export const getSpherePos = (radius: number) => {
  const theta = Math.random() * Math.PI * 2
  const phi = Math.acos(2 * Math.random() - 1)
  const r = Math.pow(Math.random(), 0.5) * radius
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi),
  )
}

export const getOrnamentPos = (
  height: number,
  radius: number,
  i: number,
  count: number,
  phase: number,
) => {
  // Equal-area samples with a little jitter retain the original density
  // towards the base without leaving large holes when the page reloads.
  const yNormal = 1 - Math.sqrt((i + 0.18 + Math.random() * 0.64) / count)
  const y = yNormal * height
  const rAtY = (1 - yNormal) * radius
  const theta = phase + i * Math.PI * (3 - Math.sqrt(5)) + (Math.random() - 0.5) * 0.245

  return {
    pos: new THREE.Vector3(rAtY * Math.cos(theta), y - 7.5 + Math.random(), rAtY * Math.sin(theta)),
    yNormal,
  }
}

export const getPolaroidConePos = (index: number, total: number, height: number, radius: number) => {
  const yNormal = (index / total) * 0.6 + 0.3
  const y = yNormal * height
  const rAtY = (1 - yNormal) * radius * 1.15 + 1
  const angle = index * Math.PI * (3 - Math.sqrt(5))

  return new THREE.Vector3(rAtY * Math.cos(angle), y - 7.5, rAtY * Math.sin(angle))
}

/**
 * Upward Spiral Path for Lights
 */
export const getSpiralPathPos = (
  index: number,
  total: number,
  height: number,
  radius: number,
  loops: number = 8,
) => {
  const t = (index / total) * Math.pow(Math.random(), 0.5) // 0 to 1
  const y = t * height
  const rAtY = (1 - t) * radius + 0.5
  const angle = t * Math.PI * 2 * loops

  return new THREE.Vector3(rAtY * Math.cos(angle), y - 7.5, rAtY * Math.sin(angle))
}
