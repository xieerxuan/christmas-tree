import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TREE_CONFIG as tree, COLORS } from '../constants'
import { getSpherePos, getOrnamentPos, getLightPos } from '../utils'
import type { Transition } from '../types'

interface Ornament {
  pos: THREE.Vector3
  chaos: THREE.Vector3
  radius: number
  weight: number
}

function makeBall(i: number): Ornament {
  const gold = i < tree.GOLD_COUNT
  const t = Math.sqrt(Math.random())
  const radius = gold
    ? 0.2 + t * 0.2 + Math.random() * 0.3
    : 0.3 + t * 0.4 + Math.random() * 0.1
  return {
    pos: getOrnamentPos(t, radius),
    chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
    radius,
    weight: (gold ? 1 : 1.2) + Math.random() * (gold ? 0.5 : 0.8),
  }
}

function makeLight(i: number): Ornament {
  const t = i / tree.LIGHTS_COUNT
  return {
    pos: getLightPos(t),
    chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
    radius: 0.1,
    weight: 0.5 + t * 0.5,
  }
}

// Set the radius once. Transitions only write the translation column.
function initialize(mesh: THREE.InstancedMesh, items: Ornament[]) {
  const matrix = new THREE.Matrix4()
  items.forEach(({ radius }, i) => {
    mesh.setMatrixAt(i, matrix.makeScale(radius, radius, radius))
  })
}

function move(mesh: THREE.InstancedMesh, items: Ornament[], progress: number) {
  const values = mesh.instanceMatrix.array
  items.forEach(({ chaos, pos, weight }, i) => {
    const t = THREE.MathUtils.smoothstep((progress - 0.5) * weight + 0.5, 0, 1)
    const offset = i * 16 + 12
    values[offset] = THREE.MathUtils.lerp(chaos.x, pos.x, t)
    values[offset + 1] = THREE.MathUtils.lerp(chaos.y, pos.y, t)
    values[offset + 2] = THREE.MathUtils.lerp(chaos.z, pos.z, t)
  })
  mesh.instanceMatrix.needsUpdate = true
}

export default function Ornaments({ progress, dim }: Transition & { dim: boolean }) {
  const balls = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const last = useRef(-1)
  const decorations = useMemo(
    () => Array.from({ length: tree.GOLD_COUNT + tree.RED_COUNT }, (_, i) => makeBall(i)),
    [],
  )
  const bulbs = useMemo(() => Array.from({ length: tree.LIGHTS_COUNT }, (_, i) => makeLight(i)), [])

  useLayoutEffect(() => {
    initialize(balls.current!, decorations)
    initialize(lights.current!, bulbs)
    const color = new THREE.Color()
    decorations.forEach((_, i) => {
      balls.current!.setColorAt(i, color.set(i < tree.GOLD_COUNT ? COLORS.GOLD_BRIGHT : COLORS.RICH_RED))
    })
    balls.current!.instanceColor!.needsUpdate = true
    last.current = -1
  }, [decorations, bulbs])

  useFrame(() => {
    const p = progress.current
    if (p === last.current) return
    last.current = p
    move(balls.current!, decorations, p)
    move(lights.current!, bulbs, p)
  })

  return (
    <>
      <instancedMesh
        ref={balls}
        args={[undefined, undefined, decorations.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 24, 24]} />
        <meshStandardMaterial color={dim ? '#595959' : '#ffffff'} metalness={1} roughness={0.15} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          emissive={COLORS.GOLD_HIGHLIGHT}
          emissiveIntensity={dim ? 0.4 : 4}
          color={COLORS.GOLD_HIGHLIGHT}
        />
      </instancedMesh>
    </>
  )
}
