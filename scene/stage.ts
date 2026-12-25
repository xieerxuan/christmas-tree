import * as T from 'three'
import { anchors, type Layout } from '../album'
import { baubles, fir, star, uniforms, wire } from './tree'
import { lights, sky } from './particles'

export interface View {
  expanded: boolean
  snow: boolean
  paused: boolean
  reduce: boolean
  layout: Layout
}

export function mount(
  canvas: HTMLCanvasElement,
  stage: HTMLDivElement,
  view: View,
  fallback: () => void,
) {
  const compact = matchMedia('(pointer:coarse)').matches || innerWidth < 720
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !compact,
    powerPreference: 'low-power',
  })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000)
  camera.position.z = 3000
  const scene = new T.Scene()
  const shared = uniforms()
  const tree = new T.Group()
  const pine = fir(shared, compact),
    cord = wire(),
    topper = star()
  tree.add(pine, cord, topper, baubles(shared), lights(shared))
  scene.add(tree, sky(shared, compact))

  const prints = Array.from(stage.querySelectorAll<HTMLButtonElement>('.print'))
  let width = 0,
    height = 0,
    pixels = 1,
    scale = 1,
    zoom = 1,
    targetZoom = 1
  let angle = 0,
    velocity = 0,
    frame = 0,
    previous = 0,
    time = 0,
    idleUntil = 0
  let progress = view.expanded ? 1 : 0,
    dirty = true,
    slowFrames = 0
  const active = new Map<number, { x: number; y: number }>()
  let pinch = 0,
    down = 0,
    dragged = false
  function pairDistance() {
    const [a, b] = Array.from(active.values())
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  function downPointer(e: PointerEvent) {
    if (view.expanded || e.button !== 0) return
    active.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (active.size === 1) {
      down = e.clientX
      dragged = false
      velocity = 0
    }
    if (active.size === 2) {
      pinch = pairDistance()
      dragged = true
    }
  }
  function movePointer(e: PointerEvent) {
    const pt = active.get(e.pointerId)
    if (!pt) return
    const dx = e.clientX - pt.x
    pt.x = e.clientX
    pt.y = e.clientY
    if (active.size === 2) {
      const distance = pairDistance()
      targetZoom = T.MathUtils.clamp((targetZoom * distance) / pinch, 0.72, 1.85)
      pinch = distance
    } else if (Math.abs(e.clientX - down) > 4 || dragged) {
      if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId)
      dragged = true
      velocity = T.MathUtils.clamp((dx * 5) / width, -0.13, 0.13)
      angle += velocity
    }
    refresh()
  }
  function endPointer(e: PointerEvent) {
    if (!active.delete(e.pointerId)) return
    idleUntil = time + 3
    if (view.reduce) velocity = 0
  }
  function guardClick(e: MouseEvent) {
    if (dragged && !view.expanded && e.detail > 0) {
      e.stopPropagation()
      dragged = false
    }
  }
  function wheel(e: WheelEvent) {
    if (view.expanded || e.ctrlKey) return
    e.preventDefault()
    targetZoom = T.MathUtils.clamp(targetZoom * Math.exp(-0.001 * e.deltaY), 0.72, 1.85)
    refresh()
  }
  function resize() {
    const viewport = canvas.getBoundingClientRect(),
      area = stage.getBoundingClientRect()
    width = area.width
    height = area.height
    pixels = Math.min(
      devicePixelRatio,
      compact ? 1.8 : 2,
      Math.sqrt(3500000 / (viewport.width * viewport.height)),
    )
    renderer.setPixelRatio(pixels)
    renderer.setSize(viewport.width, viewport.height, false)
    camera.left = -viewport.width / 2
    camera.right = viewport.width / 2
    camera.top = viewport.height / 2
    camera.bottom = -viewport.height / 2
    camera.updateProjectionMatrix()
    scale = Math.min(width / 12.75, height / 13.66)
    tree.position.x = area.left + width / 2 - viewport.width / 2
    tree.position.y = viewport.height / 2 - area.top - height / 2 - 0.37 * scale
    refresh()
  }

  function arrange(open: number, factor: number) {
    const { size, slots } = view.layout
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const treeSize = Math.max(1.29 * factor, Math.min(width * 0.121, 1.55 * factor))
    prints.forEach((el, i) => {
      const p = anchors[i],
        slot = slots[i]
      const azimuth = p.angle + angle
      const facing = Math.cos(azimuth)
      const x = width * 0.5 + factor * (p.x * cos + p.z * sin)
      const y = height * 0.5 + scale * 0.37 - factor * p.y
      const mix = T.MathUtils.smootherstep(open, i * 0.009, 0.855 + i * 0.009)
      const visibility = T.MathUtils.smoothstep(facing, 0.045, 0.24)
      const alpha = visibility + (1 - visibility) * mix
      el.style.opacity = alpha.toFixed(3)
      el.style.pointerEvents = alpha < 0.45 ? 'none' : 'auto'
      el.style.visibility = alpha < 0.02 ? 'hidden' : 'visible'
      if (alpha < 0.02) return
      const w = T.MathUtils.lerp(treeSize * (0.91 + 0.09 * facing), size, mix)
      const tilt = T.MathUtils.lerp(-5 * Math.sin(i * 3.74 + 1.55), slot.tilt, mix)
      const squash = T.MathUtils.lerp(Math.max(0.61, Math.abs(facing)), 1, mix)
      const px = T.MathUtils.lerp(x, slot.x, mix),
        py = T.MathUtils.lerp(y, slot.y, mix)
      el.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) rotate(${tilt.toFixed(2)}deg) scale(${(w * squash) / 100},${w / 100}) translateX(-50%)`
      el.style.zIndex = String(10 + Math.round(facing * 6))
    })
  }
  let lastOpen = -1,
    lastAngle = -1,
    lastZoom = -1
  function tick(now: number) {
    frame = 0
    const interval = now - previous
    const target = view.expanded ? 1 : 0
    const settled = progress === target
    if (document.hidden || view.paused || (view.reduce && !dirty && settled && targetZoom === zoom)) {
      previous = now
      return
    }
    frame = requestAnimationFrame(tick)
    if (interval < (settled && target ? 40 : 15.7) && !dirty) return
    previous = now
    const dt = Math.min(0.06, interval * 0.001)
    if (!view.reduce) time += dt
    progress = view.reduce ? target : T.MathUtils.clamp(progress + ((target ? 1 : -1) * dt) / 0.99, 0, 1)
    const open = T.MathUtils.smoothstep(progress, 0, 1)
    if (view.expanded) targetZoom = 1
    if (!active.size && !view.expanded && !view.reduce) {
      if (Math.abs(velocity) > 0.0004) {
        angle += velocity * dt * 43
        velocity *= Math.exp(-dt * 6)
      } else if (time > idleUntil) angle += dt * 0.056
    }
    zoom =
      view.reduce || Math.abs(targetZoom - zoom) < 0.001
        ? targetZoom
        : T.MathUtils.damp(zoom, targetZoom, 11, dt)
    const factor = scale * zoom
    if (dirty || open !== lastOpen || angle !== lastAngle || zoom !== lastZoom) {
      tree.rotation.y = angle
      tree.scale.setScalar(factor)
      topper.rotation.y = -angle
      topper.scale.setScalar(1 - T.MathUtils.smoothstep(open, 0, 0.44))
      topper.visible = open < 0.44
      pine.visible = open < 0.43
      cord.visible = open < 0.32
      cord.material.opacity = 1 - T.MathUtils.smoothstep(open, 0, 0.32)
      if (lastOpen !== open) stage.style.setProperty('--spread', String(open))
      arrange(open, factor)
      lastOpen = open
      lastAngle = angle
      lastZoom = zoom
      dirty = false
    }
    shared.time.value = time
    shared.spread.value = open
    shared.unit.value = factor * pixels
    shared.snow.value = view.reduce
      ? Number(view.snow)
      : T.MathUtils.damp(shared.snow.value, Number(view.snow), 3, dt)
    renderer.render(scene, camera)
    if (!view.expanded && interval > 35 && time > 1 && pixels > 1.05) {
      if (++slowFrames >= 24) {
        pixels = Math.max(1, pixels * 0.8)
        renderer.setPixelRatio(pixels)
        slowFrames = 0
      }
    } else slowFrames = Math.max(0, slowFrames - 1)
  }

  function refresh() {
    dirty = true
    if (!frame) frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', refresh)
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  observer.observe(canvas)
  stage.addEventListener('pointerdown', downPointer)
  window.addEventListener('pointermove', movePointer)
  window.addEventListener('pointerup', endPointer)
  window.addEventListener('pointercancel', endPointer)
  stage.addEventListener('click', guardClick, true)
  stage.addEventListener('wheel', wheel, { passive: false })
  canvas.addEventListener('webglcontextlost', fallback)
  resize()
  return {
    refresh,
    dispose() {
      observer.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      cancelAnimationFrame(frame)
      stage.removeEventListener('pointerdown', downPointer)
      window.removeEventListener('pointermove', movePointer)
      window.removeEventListener('pointerup', endPointer)
      window.removeEventListener('pointercancel', endPointer)
      stage.removeEventListener('click', guardClick, true)
      stage.removeEventListener('wheel', wheel)
      canvas.removeEventListener('webglcontextlost', fallback)
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Points) {
          obj.geometry.dispose()
          obj.material.dispose()
          if (obj instanceof T.InstancedMesh) obj.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
