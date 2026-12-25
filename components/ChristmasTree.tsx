import { useEffect, useRef } from 'react'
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
const wireColor = new THREE.Color(1.85, 0.97, 0.31)

export default function ChristmasTree({ formed, reduce, selected, select, ready }: Props) {
  const images = useLoader(THREE.ImageLoader, thumbnails)
  const progress = useRef(0)
  useEffect(() => ready(), [ready])
  useFrame((_, dt) => {
    const target = Number(formed)
    if (progress.current === target) return
    const value = THREE.MathUtils.damp(progress.current, target, 3.6, Math.min(dt, 0.1))
    progress.current = reduce || Math.abs(value - target) < 0.001 ? target : value
  }, -0.5)
  return (
    <group>
      <Star progress={progress} />
      <Ornaments progress={progress} dim={selected !== null} reduce={reduce} />
      <Line
        points={strand}
        color={wireColor}
        lineWidth={1.35}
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
