import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Transition } from '../types'
import * as THREE from 'three'
import { COLORS } from '../constants'

type StarProps = Transition

const Star: React.FC<StarProps> = ({ progress }) => {
  const star = useRef<THREE.Group>(null)
  const material = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => {
    star.current!.scale.setScalar(progress.current)
    star.current!.visible = progress.current > 0.01
    material.current!.emissiveIntensity = 12 * progress.current
  })
  const starShape = useMemo(() => {
    const shape = new THREE.Shape()
    const outerRadius = 0.7
    const innerRadius = 0.35
    for (let i = 0; i < 11; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2
      const r = i % 2 === 0 ? outerRadius : innerRadius
      const x = Math.cos(angle) * r
      const y = Math.sin(angle) * r
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    return shape
  }, [])

  const extrudeSettings = {
    steps: 1,
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 3,
  }

  return (
    <group position={[0, 6, 0]} ref={star} rotation={[0, 0, Math.PI * 0.2]}>
      <mesh>
        <extrudeGeometry args={[starShape, extrudeSettings]} />
        <meshStandardMaterial
          color={COLORS.GOLD_BRIGHT}
          emissive={COLORS.GOLD_BRIGHT}
          ref={material}
          metalness={1}
          roughness={0.05}
        />
      </mesh>
    </group>
  )
}

export default Star
