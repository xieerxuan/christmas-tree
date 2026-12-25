import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TREE_CONFIG as tree, COLORS } from '../constants'
import { getSpherePos, getOrnamentPos } from '../utils'
import type { Transition } from '../types'

// Retain the original gold/red cone and the surrounding field of lights.
// Instance data only changes during the transition. A sphere needs no quaternion.
export default function Ornaments({ progress, dim, reduce }: Transition & { dim: boolean; reduce: boolean }) {
  const balls = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const last = useRef(-1)
  const open = useMemo(() => ({ value: 0 }), [])
  const brightness = useMemo(() => ({ value: 1 }), [])
  const trimForeground = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uOpen = open
      shader.uniforms.uBrightness = brightness
      shader.fragmentShader =
        'uniform float uBrightness;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight *= uBrightness;\n#include <opaque_fragment>',
        )
      shader.vertexShader =
        'uniform float uOpen;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    vec3 center=(modelViewMatrix*instanceMatrix[3]).xyz;
    // Reserve the middle for the strand and limit very near spheres.
    float depth=max(.01, -center.z);
    vec2 offset=center.xy*(-modelViewMatrix[3].z/depth);
    float edge=smoothstep(6.3, 11.0, length(offset+vec2(0.,1.1)));
    float distant=smoothstep(0., 9., depth+modelViewMatrix[3].z);
    float scale=mix(.14*distant,.84,edge);
    transformed*=mix(1., min(scale, depth*.072), uOpen);
   `,
        )
    },
    [open, brightness],
  )
  const data = useMemo(() => {
    const phase = Math.random() * Math.PI * 2
    const count = tree.GOLD_COUNT + tree.RED_COUNT
    const decorations = Array.from({ length: count }, (_, i) => {
      const gold =
        Math.floor(((i + 1) * tree.RED_COUNT) / count) === Math.floor((i * tree.RED_COUNT) / count)
      const t = Math.sqrt((i + 0.56) / count)
      const angle = phase + i * Math.PI * (3 - Math.sqrt(5)) + (Math.random() - 0.5) * 0.1
      const radius = 0.33 + 0.18 * t + Math.random() * 0.16 + (gold ? 0 : 0.06)
      return {
        gold,
        pos: getOrnamentPos(t, angle, radius),
        chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
        radius,
        weight: (gold ? 1 : 1.2) + Math.random() * (gold ? 0.5 : 0.8),
      }
    })
    const bulbs = Array.from({ length: tree.LIGHTS_COUNT }, (_, i) => {
      const t = Math.sqrt((i + 0.5) / tree.LIGHTS_COUNT)
      const radius = 0.042 + Math.random() * 0.044
      return {
        pos: getOrnamentPos(t, phase + t * Math.PI * 18, radius, true),
        chaos: getSpherePos(tree.CHAOS_SPHERE_RADIUS),
        radius,
        weight: 0.5 + t * 0.5,
      }
    })
    return { decorations, bulbs, matrix: new THREE.Matrix4(), position: new THREE.Vector3() }
  }, [])
  useLayoutEffect(() => {
    const color = new THREE.Color()
    data.decorations.forEach(({ gold }, i) =>
      balls.current!.setColorAt(i, color.set(gold ? COLORS.GOLD_BRIGHT : COLORS.RICH_RED)),
    )
    balls.current!.instanceColor!.needsUpdate = true
    last.current = -1
  }, [data])
  useFrame((_, dt) => {
    const target = dim ? 0.1 : 1
    if (brightness.value !== target) {
      const value = THREE.MathUtils.damp(brightness.value, target, 9, dt)
      brightness.value = reduce || Math.abs(value - target) < 0.001 ? target : value
    }
    const p = progress.current
    if (last.current === p) return
    last.current = p
    open.value = 1 - THREE.MathUtils.smoothstep(p, 0, 0.93)
    function update(mesh: THREE.InstancedMesh, list: typeof data.bulbs) {
      list.forEach(({ pos, chaos, radius, weight }, i) => {
        const mix = THREE.MathUtils.smoothstep(p + (weight - 1) * p * (1 - p), 0, 1)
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
        <meshStandardMaterial
          metalness={1}
          roughness={0.21}
          envMapIntensity={0.85}
          onBeforeCompile={trimForeground}
        />
      </instancedMesh>
      <instancedMesh
        ref={lights}
        args={[undefined, undefined, data.bulbs.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial
          emissive={COLORS.GOLD_HIGHLIGHT}
          emissiveIntensity={3.2}
          color={COLORS.GOLD_HIGHLIGHT}
          onBeforeCompile={trimForeground}
        />
      </instancedMesh>
    </>
  )
}
