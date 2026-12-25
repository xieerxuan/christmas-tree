import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, Stars } from '@react-three/drei'
import ChristmasTree from './components/ChristmasTree'
import PostProcessing from './components/PostProcessing'
import Snow from './components/Snow'
import HandDetector from './components/HandDetector'
import Music from './components/Music'
import { Icon } from './components/Icon'
import { PHOTO_RESOURCES } from './constants'
import './index.css'

function App() {
  const [formed, setFormed] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [selected, select] = useState<number | null>(null)
  const [camera, setCamera] = useState(false)
  const [snow, setSnow] = useState(false)
  const [notice, say] = useState('')
  const [aspect, resize] = useState(innerWidth / innerHeight)
  const [hidden, setHidden] = useState(document.hidden)
  const [reduce, setReduce] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const ready = useCallback(() => setLoaded(true), [])
  const status = useCallback((state: 'ready' | 'error' | 'stop') => {
    if (state === 'ready') say('向镜头张开手掌，让雪落下')
    else {
      setCamera(false)
      setSnow(false)
      if (state === 'error') say('手势不可用，可以点击雪花控制下雪')
    }
  }, [])
  const next = (offset: number) =>
    select((i) => (i === null ? null : (i + offset + PHOTO_RESOURCES.length) % PHOTO_RESOURCES.length))
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReduce(media.matches)
    const visibility = () => setHidden(document.hidden)
    const update = () => resize(innerWidth / innerHeight)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null)
      if (e.key === 'ArrowRight') next(1)
      if (e.key === 'ArrowLeft') next(-1)
    }
    media.addEventListener('change', motion)
    window.addEventListener('resize', update)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('keydown', key)
    return () => {
      media.removeEventListener('change', motion)
      window.removeEventListener('resize', update)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => say(''), 3200)
    return () => clearTimeout(t)
  }, [notice])
  const small = aspect < 0.81
  const fov = Math.max(60, (Math.atan(0.316 / aspect) * 360) / Math.PI)
  return (
    <main data-loaded={loaded} data-view={formed ? 'tree' : 'chaos'}>
      <header>
        <h1 lang="en">Merry Christmas</h1>
        <p>TO WENDY</p>
      </header>
      <div className="tools">
        <Music error={() => say('音乐加载失败，请重试')} />
        <button
          className="round"
          title="切换落雪"
          aria-label="切换落雪"
          aria-pressed={snow}
          onClick={() => {
            setCamera(false)
            setSnow(!snow)
          }}
        >
          <Icon name="snow" />
        </button>
        <button
          className="round"
          title={camera ? '关闭摄像头' : '开启摄像头，张开手掌下雪'}
          aria-label={camera ? '关闭摄像头' : '开启摄像头，张开手掌下雪'}
          aria-pressed={camera}
          onClick={() => {
            setCamera(!camera)
            setSnow(false)
            say(camera ? '已关闭摄像头' : '手势落雪 · 画面仅在本机识别')
          }}
        >
          <Icon name="hand" />
        </button>
      </div>
      {camera && <HandDetector onStatus={status} onSnowChange={setSnow} />}
      <span role="status">{notice}</span>
      <i className="corner tl" />
      <i className="corner br" />
      {!loaded && <div className="loading">✧</div>}
      <Canvas
        dpr={[1, small ? 1.5 : 1.7]}
        camera={{ position: [0, 5, 22], fov, near: 0.1, far: 250 }}
        gl={{ antialias: false, alpha: false }}
        frameloop={hidden ? 'never' : 'always'}
        onPointerMissed={() => select(null)}
      >
        <Suspense fallback={null}>
          <OrbitControls
            enablePan={false}
            minDistance={10}
            maxDistance={40}
            enabled={selected === null}
            autoRotate={!formed && selected === null && !reduce}
            autoRotateSpeed={0.5}
          />
          <ambientLight intensity={0.23} />
          <pointLight position={[10, 10, 10]} intensity={2.5} color="#ffd700" />
          <pointLight position={[-10, 5, -10]} intensity={1.25} color="#ffffff" />
          <Stars
            radius={100}
            depth={50}
            count={small ? 3200 : 5000}
            factor={4}
            saturation={0}
            fade
            speed={reduce ? 0 : 1}
          />
          <Environment files={import.meta.env.BASE_URL + 'st_fagans_interior_1k.hdr'} />
          <ChristmasTree
            formed={formed}
            reduce={reduce}
            selected={selected}
            select={select}
            ready={ready}
          />
          <Snow active={snow} />
          <PostProcessing compact={small} />
        </Suspense>
      </Canvas>
      {selected === null ? (
        <button className="action" disabled={!loaded} onClick={() => setFormed(!formed)}>
          {formed ? '✨ Release Chaos ✨' : '🎄 Form the Tree 🎄'}
        </button>
      ) : (
        <div className="viewer">
          <button className="round" aria-label="上一张" onClick={() => next(-1)}>
            <Icon name="prev" />
          </button>
          <button className="close" onClick={() => select(null)} aria-label="关闭照片">
            {selected + 1} / {PHOTO_RESOURCES.length}　×
          </button>
          <button className="round" aria-label="下一张" onClick={() => next(1)}>
            <Icon name="next" />
          </button>
        </div>
      )}
      <footer>
        {selected === null
          ? 'Exquisite Craftsmanship • Interactive 3D Experience • © 2024'
          : '轻点照片翻面 · 点击空白处返回'}
      </footer>
    </main>
  )
}
export default App
