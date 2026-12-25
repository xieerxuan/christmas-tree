import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TREE_CONFIG as tree, COLORS } from '../constants'
import { getSpherePos, getSpiralPathPos, getOrnamentPos } from '../utils'
import type { Transition } from '../types'

// Retain the original gold/red cone and the surrounding field of lights.
// Instance data only changes during the transition. A sphere needs no quaternion.
export default function Ornaments({ progress }: Transition) {
  const balls = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const last = useRef(-1)
  const open = useMemo(() => ({ value: 0 }), [])
  const trimForeground = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uOpen = open
      shader.vertexShader =
        'uniform float uOpen;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    vec3 center=(modelViewMatrix*instanceMatrix[3]).xyz;
    // Leave the photo strand clear while keeping the full size of peripheral ornaments.
    float front=1.0-smoothstep(16.,31.,-center.z);
    float middle=1.0-smoothstep(.34,.6,length(center.xy)/max(.1,-center.z));
    transformed*=1.0-uOpen*(.09+.81*front*middle);
   `,
        )
    },
    [open],
  )
  const data = useMemo(() => {
    const phase = Math.random() * Math.PI * 2
    const decorations = Array.from({ length: tree.GOLD_COUNT + tree.RED_COUNT }, (_, i) => {
      const gold = i < tree.GOLD_COUNT
      const { pos, yNormal } = getOrnamentPos(
        tree.HEIGHT,
        tree.RADIUS * 0.95,
        gold ? i : i - tree.GOLD_COUNT,
        gold ? tree.GOLD_COUNT : tree.RED_COUNT,
        gold ? phase : phase + 1.17,
      )
      const radius = gold
        ? (1 - yNormal) * 0.2 + 0.2 + Math.random() * 0.3
        : (1 - yNormal) * 0.4 + 0.3 + Math.random() * 0.1
      return {
        pos,
        chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
        radius,
        weight: (gold ? 1 : 1.2) + Math.random() * (gold ? 0.5 : 0.8),
      }
    })
    const bulbs = Array.from({ length: tree.LIGHTS_COUNT }, (_, i) => ({
      pos: getSpiralPathPos(i, tree.LIGHTS_COUNT, tree.HEIGHT, tree.RADIUS * 1.02, 10),
      chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
      radius: 0.095,
      weight: 0.5 + (i / tree.LIGHTS_COUNT) * 0.5,
    }))
    return { decorations, bulbs, matrix: new THREE.Matrix4(), position: new THREE.Vector3() }
  }, [])
  useLayoutEffect(() => {
    const color = new THREE.Color()
    data.decorations.forEach((_, i) =>
      balls.current!.setColorAt(
        i,
        color.set(i < tree.GOLD_COUNT ? COLORS.GOLD_BRIGHT : COLORS.RICH_RED),
      ),
    )
    balls.current!.instanceColor!.needsUpdate = true
    last.current = -1
  }, [data])
  useFrame(() => {
    const p = progress.current
    if (last.current === p) return
    last.current = p
    open.value = 1 - THREE.MathUtils.smoothstep(p, 0, 0.93)
    function update(mesh: THREE.InstancedMesh, list: typeof data.bulbs) {
      list.forEach(({ pos, chaos, radius, weight }, i) => {
        const mix = THREE.MathUtils.smoothstep(p * weight - (weight - 1) * 0.5, 0, 1)
        data.position.lerpVectors(chaos, pos, mix)
        mesh.setMatrixAt(i, data.matrix.makeScale(radius, radius, radius).setPosition(data.position))
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    update(balls.current!, data.decorations)
    update(lights.current!, data.bulbs)
  })
  return (
    <>
      <instancedMesh
        ref={balls}
        args={[undefined, undefined, data.decorations.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial metalness={1} roughness={0.16} onBeforeCompile={trimForeground} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, data.bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial
          emissive={COLORS.GOLD_HIGHLIGHT}
          emissiveIntensity={3.7}
          color={COLORS.GOLD_HIGHLIGHT}
          onBeforeCompile={trimForeground}
        />
      </instancedMesh>
    </>
  )
}
