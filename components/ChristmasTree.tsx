import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, useLoader } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import type { Line2 } from 'three-stdlib'
import Ornaments from './Ornaments'
import Polaroid from './Polaroid'
import Star from './Star'
import { PHOTO_RESOURCES } from '../constants'

interface Props {
  formed: boolean
  reduce: boolean
  selected: number | null
  select(index: number | null): void
  ready(): void
}

// The strand and cards live in the same 3D coordinate system. Their depth is
// fixed by the helix, so moving the camera always preserves parallax.
function photoStrand(aspect: number) {
  const wide = THREE.MathUtils.smoothstep(aspect, 0.45, 1.18)
  const radius = THREE.MathUtils.lerp(4.38, 8.35, wide)
  const height = THREE.MathUtils.lerp(13.5, 11.6, wide)
  const size = THREE.MathUtils.lerp(1.1, 1.27, wide)
  const axis = new THREE.Vector3(1, 0, 0)
  const count = PHOTO_RESOURCES.length
  const clips = PHOTO_RESOURCES.map((_, i) => {
    const t = i / (count - 1)
    const a = 2 * Math.PI * t * 2.61 - 1.28
    return new THREE.Vector3(
      radius * Math.sin(a),
      height * (0.5 - t) + 1.08,
      radius * Math.cos(a),
    ).applyAxisAngle(axis, -0.145)
  })
  const curve = new THREE.CatmullRomCurve3(clips)
  const samples = (count - 1) * 10
  const path = curve.getPoints(samples)
  const rest = clips.map((p) => p.clone())
  const view = clips.map(() => new THREE.Vector3())
  const point = new THREE.Vector3()
  const lastCamera = new THREE.Matrix4()
  let settled = false,
    initialized = false

  function spacePrints(cam: THREE.Camera, line: Line2, dt: number, reduce: boolean) {
    if (settled && lastCamera.equals(cam.matrixWorld)) return
    const blend = reduce || !initialized ? 1 : 1 - Math.exp(-16 * dt)
    settled = true
    initialized = true
    lastCamera.copy(cam.matrixWorld)
    const depth = cam.position.length()
    const fy = cam.projectionMatrix.elements[5],
      fx = cam.projectionMatrix.elements[0]
    for (let i = 0; i < count; i++) {
      const p = view[i].copy(rest[i]).applyMatrix4(cam.matrixWorldInverse)
      const z = Math.max(0.1, -p.z)
      p.set(p.x / z, (p.y - 0.875 * size) / z, 1 / z)
    }
    // Nudge close neighbours along the camera's right/up axes. Keep orbit and
    // zoom unconstrained, and leave distant or already separated pairs alone.
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < count; i++) {
        const a = view[i]
        for (let j = i + 1; j < count; j++) {
          const b = view[j]
          const dx = a.x - b.x,
            dy = a.y - b.y
          const half = size * (a.z + b.z) * 0.5
          const x = 1.49 * half - Math.abs(dx),
            y = 1.96 * half - Math.abs(dy)
          if (x <= 0 || y <= 0) continue
          if (x < y) {
            const shift = Math.sign(dx || 1) * x * 0.52
            a.x += shift
            b.x -= shift
          } else {
            const shift = Math.sign(dy || 1) * y * 0.52
            a.y += shift
            b.y -= shift
          }
        }
        if (depth >= 21) {
          const top = (aspect < 0.82 ? 0.67 : 0.58) / fy
          a.y = THREE.MathUtils.clamp(a.y, -0.696 / fy + size * a.z, top - size * a.z)
          a.x = THREE.MathUtils.clamp(a.x, -0.98 / fx + 0.77 * size * a.z, 0.98 / fx - 0.77 * size * a.z)
        }
      }
    }
    for (let i = 0; i < count; i++) {
      const p = view[i],
        z = 1 / p.z
      const pos = view[i].set(p.x * z, p.y * z + 0.875 * size, -z).applyMatrix4(cam.matrixWorld)
      point.subVectors(pos, rest[i]).clampLength(0, 1.92)
      pos.copy(rest[i]).add(point)
      if (clips[i].distanceToSquared(pos) > 0.00001) {
        clips[i].lerp(pos, blend)
        settled = false
      } else clips[i].copy(pos)
    }
    const from = line.geometry.getAttribute('instanceStart'),
      to = line.geometry.getAttribute('instanceEnd')
    for (let i = 0; i <= samples; i++) {
      curve.getPoint(i / samples, point)
      if (i > 0) to.setXYZ(i - 1, point.x, point.y, point.z)
      if (i < samples) from.setXYZ(i, point.x, point.y, point.z)
    }
    from.needsUpdate = true
    to.needsUpdate = true
  }
  return { clips, path, size, spacePrints }
}

export default function ChristmasTree({ formed, reduce, selected, select, ready }: Props) {
  const { width, height } = useThree((s) => s.size)
  const images = useLoader(
    THREE.ImageLoader,
    PHOTO_RESOURCES.map((url) => url + '-small.webp'),
  )
  const strand = useMemo(() => photoStrand(width / height), [width, height])
  const progress = useRef(0)
  const line = useRef<Line2>(null)
  useEffect(() => ready(), [ready])
  useFrame(({ camera }, dt) => {
    const target = Number(formed)
    const value = THREE.MathUtils.damp(progress.current, target, 3.6, Math.min(dt, 0.1))
    progress.current = reduce || Math.abs(value - target) < 0.001 ? target : value
    if (line.current) {
      const amount = 1 - THREE.MathUtils.smoothstep(progress.current, 0.06, 0.29)
      line.current.visible = amount > 0
      if (amount > 0) {
        camera.updateMatrixWorld()
        strand.spacePrints(camera, line.current, dt, reduce)
        line.current.material.opacity = amount * 0.92
      }
    }
  }, -0.5)
  return (
    <group>
      <Star progress={progress} />
      <Ornaments progress={progress} />
      <Line
        ref={line}
        points={strand.path}
        color={new THREE.Color(2.05, 1.01, 0.22)}
        lineWidth={1.5}
        transparent
        depthWrite={false}
        frustumCulled={false}
      />
      {PHOTO_RESOURCES.map((url, i) => (
        <Polaroid
          key={url}
          url={url}
          image={images[i]}
          index={i}
          progress={progress}
          clip={strand.clips[i]}
          openScale={strand.size}
          isZoomed={selected === i}
          dim={selected !== null && selected !== i}
          reduce={reduce}
          select={select}
        />
      ))}
    </group>
  )
}
