import { useEffect, useRef, type ComponentRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import Ornaments from './Ornaments'
import Polaroid from './Polaroid'
import Star from './Star'
import { prints, strand } from '../utils'

interface Props {
  formed: boolean
  reduce: boolean
  selected: number | null
  select(index: number | null): void
  ready(): void
}

const thumbnails = prints.map(({ url }) => url + '-small.webp')
// Static changes in the angle of the wire catch the light unevenly.
const wireColors = strand.map((point) => {
  const sheen = 0.82 + 0.16 * Math.sin(point.x * 1.9 + point.z) + 0.1 * Math.cos(point.y * 3.5)
  return new THREE.Color(1.8, 0.91, 0.26).multiplyScalar(sheen)
})

export default function ChristmasTree({ formed, reduce, selected, select, ready }: Props) {
  const images = useLoader(THREE.ImageLoader, thumbnails)
  const wire = useRef<ComponentRef<typeof Line>>(null)
  const breath = useRef(new THREE.Uniform(new THREE.Vector2())).current
  const progress = useRef(0)
  useEffect(() => ready(), [ready])
  useFrame(({ clock }, dt) => {
    // One six-second pulse for the whole scene. Each ball has its own delay.
    const phase = (clock.elapsedTime * Math.PI) / 3
    if (reduce) breath.value.set(0, 0)
    else breath.value.set(Math.sin(phase), Math.cos(phase))
    wire.current!.material.color.setScalar(1 + 0.24 * breath.value.x)
    const target = Number(formed)
    if (progress.current === target) return
    const value = THREE.MathUtils.damp(progress.current, target, 3.6, Math.min(dt, 0.1))
    progress.current = reduce || Math.abs(value - target) < 0.001 ? target : value
  }, -0.5)
  return (
    <group>
      <Star progress={progress} />
      <Ornaments progress={progress} dim={selected !== null} reduce={reduce} breath={breath} />
      <Line
        ref={wire}
        points={strand}
        vertexColors={wireColors}
        lineWidth={1.25}
        transparent
        opacity={selected === null ? 0.92 : 0.35}
        depthWrite={false}
      />
      {prints.map(({ url, center, rotation }, i) => (
        <Polaroid
          key={url}
          url={url}
          image={images[i]}
          index={i}
          home={center}
          orientation={rotation}
          isZoomed={selected === i}
          dim={selected !== null && selected !== i}
          reduce={reduce}
          select={select}
        />
      ))}
    </group>
  )
}
