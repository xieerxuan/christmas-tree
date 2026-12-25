import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { MESSAGES } from '../constants'
import { printScale, printHeight, printWidth } from '../utils'

interface Props {
  url: string
  image: HTMLImageElement
  index: number
  home: THREE.Vector3
  orientation: THREE.Quaternion
  isZoomed: boolean
  dim: boolean
  reduce: boolean
  select(index: number | null): void
}

// Only the print at the lens needs full resolution or a handwritten letter.
function paper(width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((width * printHeight) / printWidth)
  const context = canvas.getContext('2d')!
  context.scale(width / 520, width / 520)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return { context, map }
}

function fastener(ctx: CanvasRenderingContext2D) {
  const brass = ctx.createLinearGradient(237, 0, 283, 0)
  brass.addColorStop(0, '#93612a')
  brass.addColorStop(0.4, '#ffde94')
  brass.addColorStop(1, '#ad712c')
  ctx.fillStyle = brass
  ctx.fillRect(237, 0, 46, 43)
}

// Share one foil-stamped back between all hanging prints.
function makeBacking() {
  const { context: ctx, map } = paper(256)
  const gold = ctx.createLinearGradient(0, 0, 520, 700)
  gold.addColorStop(0, '#76421d')
  gold.addColorStop(0.55, '#b87f3f')
  gold.addColorStop(1, '#87521f')
  ctx.fillStyle = gold
  ctx.fillRect(0, 0, 520, 700)
  ctx.strokeStyle = '#e6b771'
  ctx.lineWidth = 7
  ctx.strokeRect(28, 28, 464, 644)
  fastener(ctx)
  ctx.translate(260, 350)
  ctx.fillStyle = '#ffe5a8'
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 74 : 133
    ctx.beginPath()
    ctx.moveTo(-27, 0)
    ctx.lineTo(0, -length)
    ctx.lineTo(27, 0)
    ctx.fill()
    ctx.rotate(Math.PI / 4)
  }
  return map
}

const backing = makeBacking()

function paintPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, full: boolean) {
  ctx.fillStyle = '#e9e2d4'
  ctx.fillRect(0, 0, 520, 700)
  if (!full) fastener(ctx)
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
  home,
  orientation,
  isZoomed,
  dim,
  reduce,
  select,
  image: thumb,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const zoom = useRef(0)
  // Only a print explicitly opened for reading gets a depth bias.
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
  const target = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera }, dt) => {
    // No camera calculations for prints hanging on the strand.
    if (!isZoomed && zoom.current === 0) return
    const mesh = group.current!
    const blend = reduce ? 1 : 1 - Math.exp(-10 * Math.min(dt, 0.12))
    const next = THREE.MathUtils.lerp(zoom.current, Number(isZoomed), blend)
    const z = Math.abs(next - Number(isZoomed)) < 0.0001 ? Number(isZoomed) : next
    zoom.current = z
    priority.value = z * 0.24
    const cam = camera as THREE.PerspectiveCamera
    target.set(0, 0, -3.4).applyQuaternion(cam.quaternion).add(cam.position)
    mesh.position.lerpVectors(home, target, z)
    mesh.quaternion.slerpQuaternions(orientation, cam.quaternion, z)
    const screenHeight = 6.8 * Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5))
    const readingScale =
      screenHeight * Math.min(0.61 / printHeight, (0.8 * cam.aspect) / printWidth)
    mesh.scale.setScalar(THREE.MathUtils.lerp(printScale, readingScale, z))
    inner.current!.rotation.y =
      z === 0
        ? 0
        : THREE.MathUtils.lerp(inner.current!.rotation.y, isZoomed && flipped ? Math.PI : 0, blend)
  })
  function click(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    if (event.delta > 6) return
    if (isZoomed) flip((v) => !v)
    else select(dim ? null : index)
  }
  return (
    <group ref={group} position={home} quaternion={orientation} scale={printScale} onClick={click}>
      <group ref={inner}>
        <mesh>
          <planeGeometry args={[printWidth, printHeight]} />
          <meshBasicMaterial
            onBeforeCompile={prioritize}
            map={front.map}
            color={dim ? '#777777' : '#ffffff'}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[printWidth, printHeight]} />
          {back ? (
            <meshBasicMaterial onBeforeCompile={prioritize} map={back.map} toneMapped={false} />
          ) : (
            <meshBasicMaterial map={backing} toneMapped={false} />
          )}
        </mesh>
      </group>
    </group>
  )
}
