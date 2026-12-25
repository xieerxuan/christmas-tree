import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { getPolaroidConePos } from '../utils'
import { TREE_CONFIG, PHOTO_RESOURCES, MESSAGES } from '../constants'
import type { Transition } from '../types'

interface Props extends Transition {
  url: string
  image: HTMLImageElement
  index: number
  clip: THREE.Vector3
  openScale: number
  isZoomed: boolean
  dim: boolean
  reduce: boolean
  select(index: number | null): void
}

// Each side of the physical print uses a single texture. Only the print in
// front of the lens needs full resolution or the handwriting on its back.
function paper(width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((width * 1.75) / 1.3)
  const context = canvas.getContext('2d')!
  context.scale(width / 520, width / 520)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return { context, map }
}

function paintPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, full: boolean) {
  ctx.fillStyle = '#e9e2d4'
  ctx.fillRect(0, 0, 520, 700)
  const fit = (full ? Math.min : Math.max)(420 / image.width, 460 / image.height)
  const w = image.width * fit,
    h = image.height * fit
  ctx.save()
  ctx.beginPath()
  ctx.rect(50, 60, 420, 460)
  ctx.clip()
  ctx.drawImage(image, 260 - w / 2, 290 - h / 2, w, h)
  ctx.restore()
  ctx.fillStyle = '#443527'
  ctx.font = '40px "Great Vibes",serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('2025.12.25', 260, 594)
}

function paintLetter(ctx: CanvasRenderingContext2D, index: number) {
  const lines = MESSAGES[index % MESSAGES.length].split('\n')
  const gold = ctx.createLinearGradient(0, 0, 520, 700)
  gold.addColorStop(0, '#e3af54')
  gold.addColorStop(0.47, '#ffebb5')
  gold.addColorStop(1, '#dfab50')
  ctx.fillStyle = gold
  ctx.fillRect(0, 0, 520, 700)
  ctx.fillStyle = '#2c1810'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '58px Letter, Mountains, serif'
  lines.forEach((line, i) => ctx.fillText(line, 260, 332 + (i - (lines.length - 1) * 0.5) * 79, 442))
  ctx.font = '25px Mountains,serif'
  ctx.fillText('From: Love, XEX', 260, 627)
}

export default function Polaroid({
  url,
  index,
  progress,
  clip,
  openScale,
  isZoomed,
  dim,
  reduce,
  select,
  image: thumb,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const zoom = useRef(0)
  // Bias only the depth of a released photograph. X, Y and perspective stay
  // untouched, and photographs retain their relative order in the depth buffer.
  const priority = useMemo(() => ({ value: 0 }), [])
  const prioritize = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.priority = priority
      shader.vertexShader =
        'uniform float priority;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
    #include <project_vertex>
    gl_Position.z-=priority*gl_Position.w;
   `,
        )
    },
    [priority],
  )
  const [flipped, flip] = useState(false)
  const front = useMemo(() => paper(isZoomed ? 1024 : 256), [isZoomed])
  const back = useMemo(() => (isZoomed ? paper(768) : null), [isZoomed])
  useEffect(() => {
    if (!isZoomed) flip(false)
    let alive = true
    let image = thumb
    function draw() {
      if (!alive) return
      paintPhoto(front.context, image, isZoomed)
      front.map.needsUpdate = true
      if (back) {
        paintLetter(back.context, index)
        back.map.needsUpdate = true
      }
    }
    draw()
    const fonts = [document.fonts.load('40px "Great Vibes"')]
    if (isZoomed) {
      const large = new Image()
      large.onload = () => {
        image = large
        draw()
      }
      large.src = url + '.webp'
      fonts.push(document.fonts.load('58px Letter'), document.fonts.load('58px Mountains'))
    }
    Promise.allSettled(fonts).then(draw)
    return () => {
      alive = false
      front.map.dispose()
      back?.map.dispose()
    }
  }, [url, index, thumb, isZoomed, front, back])
  const { tree, rotation, roll, openPosition, q, target } = useMemo(() => {
    const tree = getPolaroidConePos(
      index,
      PHOTO_RESOURCES.length,
      TREE_CONFIG.HEIGHT * 0.8,
      TREE_CONFIG.RADIUS * 1.02,
    )
    const rotation = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, Math.atan2(tree.x, tree.z), 0),
    )
    const roll = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, 0.12 * Math.cos(index * 1.17), 0.095 * Math.sin(2.4 * index)),
    )
    return {
      tree,
      rotation,
      roll,
      openPosition: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      target: new THREE.Vector3(),
    }
  }, [index])

  useFrame(({ camera }, dt) => {
    const mesh = group.current!
    const p = THREE.MathUtils.smoothstep(progress.current, 0, 1)
    const blend = reduce ? 1 : 1 - Math.exp(-10 * Math.min(dt, 0.12))
    zoom.current = THREE.MathUtils.lerp(zoom.current, Number(isZoomed), blend)
    const z = zoom.current
    priority.value = 0.13 * (1 - p) + z * 0.24
    q.copy(camera.quaternion).multiply(roll)
    openPosition
      .set(0, -0.875 * openScale, 0)
      .applyQuaternion(q)
      .add(clip)
    mesh.position.lerpVectors(openPosition, tree, p)
    mesh.quaternion.slerpQuaternions(q, rotation, p)
    let scale = THREE.MathUtils.lerp(openScale, 0.85, p)
    if (z > 0.0001) {
      const cam = camera as THREE.PerspectiveCamera
      target.set(0, 0, -3.4).applyQuaternion(camera.quaternion).add(camera.position)
      mesh.position.lerp(target, z)
      mesh.quaternion.slerp(camera.quaternion, z)
      const screenHeight = 6.8 * Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5))
      scale = THREE.MathUtils.lerp(
        scale,
        screenHeight * Math.min(0.61 / 1.75, (0.8 * cam.aspect) / 1.3),
        z,
      )
    }
    mesh.scale.setScalar(scale)
    inner.current!.rotation.y = THREE.MathUtils.lerp(
      inner.current!.rotation.y,
      isZoomed && flipped ? Math.PI : 0,
      blend,
    )
  })
  function click(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    if (event.delta > 6) return
    if (isZoomed) flip((v) => !v)
    else select(dim ? null : index)
  }
  return (
    <group ref={group} onClick={click}>
      <group ref={inner}>
        <mesh>
          <planeGeometry args={[1.3, 1.75]} />
          <meshBasicMaterial
            onBeforeCompile={prioritize}
            map={front.map}
            color={dim ? '#777777' : '#ffffff'}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.3, 1.75]} />
          {back ? (
            <meshBasicMaterial onBeforeCompile={prioritize} map={back.map} toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#b8860b" roughness={0.17} metalness={0.9} />
          )}
        </mesh>
      </group>
    </group>
  )
}
