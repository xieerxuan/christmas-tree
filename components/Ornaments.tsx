import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TREE_CONFIG as tree, COLORS } from '../constants'
import { getSpherePos, getOrnamentPos, prints } from '../utils'
import type { Transition } from '../types'

interface Props extends Transition {
  dim: boolean
  reduce: boolean
  breath: THREE.Uniform<THREE.Vector2>
}

// Store the phase offsets once, so there is no per-ball trigonometry each frame.
function addPhases(mesh: THREE.InstancedMesh) {
  const offsets = new Float32Array(mesh.count * 2)
  for (let i = 0; i < mesh.count; i++) {
    const delay = (Math.random() - 0.5) * 2.4
    offsets[2 * i] = Math.cos(delay)
    offsets[2 * i + 1] = Math.sin(delay)
  }
  mesh.geometry.setAttribute('pulseOffset', new THREE.InstancedBufferAttribute(offsets, 2))
}

// Only shrink foreground ornaments as they cross a print in camera space.
function clearance(center: THREE.Vector3, radius: number, cards: THREE.Vector3[]) {
  if (center.z >= 0) return 0
  let size = 1
  for (const card of cards) {
    if (center.z + radius < card.z) continue
    const ratio = card.z / center.z
    const dx = center.x * ratio - card.x
    const dy = center.y * ratio - card.y
    const falloff = 1.28 + radius * ratio
    const d2 = dx * dx + dy * dy
    if (d2 < falloff * falloff) {
      size = Math.min(size, THREE.MathUtils.smoothstep(Math.sqrt(d2), 0.96, falloff))
    }
  }
  return size
}

export default function Ornaments({ progress, dim, reduce, breath }: Props) {
  const balls = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const last = useRef(-1)
  const open = useMemo(() => ({ value: 0 }), [])
  const brightness = useMemo(() => ({ value: 1 }), [])
  const trimForeground = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uOpen = open
      shader.uniforms.uBrightness = brightness
      shader.uniforms.uBreath = breath
      shader.fragmentShader =
        'uniform float uBrightness; varying float vPulse;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight *= uBrightness * (1. + .13 * vPulse);\n#include <opaque_fragment>',
        )
      shader.vertexShader =
        `
    uniform float uOpen;
    uniform vec2 uBreath;
    attribute vec2 pulseOffset;
    varying float vPulse;
    ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    vec3 center=(modelViewMatrix*instanceMatrix[3]).xyz;
    // Let the distant ornaments fill the scene, even behind the wire.
    float depth = max(.01, -center.z);
    vec2 offset = center.xy * (-modelViewMatrix[3].z / depth);
    float middle = 1. - smoothstep(3.8, 8.8, length(offset + vec2(0., 1.)));
    float front = 1. - smoothstep(-4., 0., depth + modelViewMatrix[3].z);
    float scale = .91 - middle * (.18 + .28 * front);
    vPulse = dot(uBreath, pulseOffset);
    float swell = 1. + mix(.025, .048, uOpen) * vPulse;
    transformed *= mix(1., min(scale, depth * .1), uOpen) * swell;

    // Local offsets are scaled by each sphere's radius. Loose ornaments
    // drift out and back, while hanging ones stay at their attachment.
    float lift = dot(uBreath, vec2(-pulseOffset.y, pulseOffset.x));
    transformed += uOpen * (.017 * instanceMatrix[3].xyz * vPulse + vec3(0., .18 * lift, 0.));
   `,
        )
    },
    [open, brightness, breath],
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
    return {
      decorations,
      bulbs,
      matrix: new THREE.Matrix4(),
      position: new THREE.Vector3(),
      view: new THREE.Matrix4(),
      center: new THREE.Vector3(),
      cards: prints.map(() => new THREE.Vector3()),
    }
  }, [])
  useLayoutEffect(() => {
    addPhases(balls.current!)
    addPhases(lights.current!)
    const color = new THREE.Color()
    data.decorations.forEach(({ gold }, i) =>
      balls.current!.setColorAt(i, color.set(gold ? COLORS.GOLD_BRIGHT : COLORS.RICH_RED)),
    )
    balls.current!.instanceColor!.needsUpdate = true
    last.current = -1
  }, [data])
  useFrame(({ camera }, dt) => {
    const target = dim ? 0.1 : 1
    if (brightness.value !== target) {
      const value = THREE.MathUtils.damp(brightness.value, target, 9, dt)
      brightness.value = reduce || Math.abs(value - target) < 0.001 ? target : value
    }
    const p = progress.current
    // The slow light cycle alone never rewrites the instance buffers.
    const view = camera.matrixWorldInverse
    if (last.current === p && (p === 1 || data.view.equals(view))) return
    last.current = p
    open.value = 1 - THREE.MathUtils.smoothstep(p, 0, 0.93)
    if (open.value > 0 && !data.view.equals(view)) {
      data.view.copy(view)
      prints.forEach(({ center }, i) => data.cards[i].copy(center).applyMatrix4(view))
    }
    function update(mesh: THREE.InstancedMesh, list: typeof data.bulbs) {
      list.forEach(({ pos, chaos, radius, weight }, i) => {
        // During a full orbit the scatter positions are already known.
        let position = chaos
        if (p > 0) {
          const mix = THREE.MathUtils.smoothstep(p + (weight - 1) * p * (1 - p), 0, 1)
          position = data.position.lerpVectors(chaos, pos, mix)
        }
        let size = radius
        if (open.value > 0) {
          data.center.copy(position).applyMatrix4(view)
          size *= THREE.MathUtils.lerp(1, clearance(data.center, radius, data.cards), open.value)
        }
        mesh.setMatrixAt(i, data.matrix.makeScale(size, size, size).setPosition(position))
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
