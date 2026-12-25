import * as THREE from 'three'
import { PHOTO_RESOURCES, TREE_CONFIG as tree } from './constants'

const segmentsPerPrint = 24
const intervals = (PHOTO_RESOURCES.length - 1) * segmentsPerPrint
export const printScale = 0.97
export const printWidth = 1.3
export const printHeight = 1.75

// Each attachment point is a vertex of the same wire in both views.
export const strand = Array.from({ length: intervals + 1 }, (_, i) => {
  const t = i / intervals
  const angle = 2 * Math.PI * t * 2.655 - 1.32
  // A lightly tensioned span bows in and sags a little more as it gets
  // longer. Both offsets vanish exactly at each photo's attachment.
  const u = (i % segmentsPerPrint) / segmentsPerPrint
  const bow = Math.sin(Math.PI * u) ** 2
  const radius = tree.RADIUS * (0.37 + 0.67 * t) * (1 - 0.012 * bow)
  const sag = (0.084 + 0.10 * t) * bow
  return new THREE.Vector3(radius * Math.sin(angle), 3.4 - 8.1 * t - sag, radius * Math.cos(angle))
})

export const prints = PHOTO_RESOURCES.map((url, i) => {
  const clip = strand[i * segmentsPerPrint]
  const center = clip.clone()
  center.y -= (printHeight * printScale) / 2
  const normal = new THREE.Vector3(clip.x, 0, clip.z).normalize()
  const rotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    Math.atan2(clip.x, clip.z),
  )
  return { url, center, normal, rotation }
})

// One-time clearance check in each print's local frame. Move overlapping
// ornaments inwards so the paper keeps its true depth, even from the side.
function behindPrints(position: THREE.Vector3, radius: number) {
  for (const { center, normal } of prints) {
    const y = Math.abs(position.y - center.y)
    if (y > (printHeight * printScale) / 2 + radius) continue
    const dx = position.x - center.x
    const dz = position.z - center.z
    const across = Math.abs(dx * normal.z - dz * normal.x)
    if (across > (printWidth * printScale) / 2 + radius + 0.1) continue
    const overlap = dx * normal.x + dz * normal.z + radius + 0.1
    if (overlap > 0) position.addScaledVector(normal, -overlap)
  }
  return position
}

export const getSpherePos = (radius: number) =>
  new THREE.Vector3().randomDirection().multiplyScalar(Math.sqrt(Math.random()) * radius)

export function getOrnamentPos(t: number, size: number) {
  const angle = Math.random() * 2 * Math.PI
  const r = tree.RADIUS * 0.95 * t
  const y = (1 - t) * tree.HEIGHT - 7.5 + Math.random()
  return behindPrints(new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle)), size)
}

export function getLightPos(fraction: number) {
  const t = fraction * Math.sqrt(Math.random())
  const angle = 2 * Math.PI * t * 10
  const r = tree.RADIUS * 1.02 * (1 - t) + 0.5
  return new THREE.Vector3(r * Math.cos(angle), t * tree.HEIGHT - 7.5, r * Math.sin(angle))
}
