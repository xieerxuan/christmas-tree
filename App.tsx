import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { galleryLayout } from './album'
import { Sky } from './components/Sky'
import { Prints, Viewer } from './components/Polaroids'
import { Icon } from './components/Icon'
import HandDetector from './components/HandDetector'
import Music from './components/Music'
import type { mount, View } from './scene/stage'
import './index.css'

export default function App() {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof mount>>(null)
  const [layout, setLayout] = useState(() => galleryLayout(innerWidth, innerHeight * 0.7))
  const [expanded, setExpanded] = useState(false)
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [snow, setSnow] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [palm, setPalm] = useState(false)
  const [confirmCamera, showCameraInfo] = useState(false)
  const [gesture, setGesture] = useState<'loading' | 'ready' | 'off'>('off')
  const [selected, select] = useState<number | null>(null)
  const [note, notify] = useState('')
  const [reduce, setReduce] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const view = useRef<View>({ expanded, snow, paused: false, reduce, layout })
  const activeSnow = gesture === 'ready' ? palm : snow
  const album = expanded || fallback

  useLayoutEffect(() => {
    Object.assign(view.current, {
      layout,
      expanded: album,
      snow: activeSnow,
      paused: selected !== null,
      reduce,
    })
    engine.current?.refresh()
    if (fallback) {
      stage.current!.querySelectorAll<HTMLButtonElement>('.print').forEach((el, i) => {
        const { x, y, tilt } = layout.slots[i]
        el.style.cssText = `opacity:1; visibility:visible; transform:translate(${x}px,${y}px) rotate(${tilt}deg) scale(${layout.size / 100}) translateX(-50%)`
      })
    }
  }, [layout, album, activeSnow, selected, reduce, fallback])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function motion() {
      setReduce(media.matches)
    }
    media.addEventListener('change', motion)
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setLayout(galleryLayout(width, height))
    })
    observer.observe(stage.current!)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', motion)
    }
  }, [])
  useEffect(() => {
    if (fallback) return
    let cancelled = false
    function fail() {
      if (!cancelled) {
        setFallback(true)
        notify('当前设备无法显示 3D，已打开相册')
      }
    }
    import('./scene/stage')
      .then(({ mount }) => {
        if (!cancelled) {
          engine.current = mount(canvas.current!, stage.current!, view.current, fail)
          setReady(true)
        }
      })
      .catch(fail)
    return () => {
      cancelled = true
      engine.current?.dispose()
      engine.current = null
    }
  }, [fallback])
  useEffect(() => {
    if (!note) return
    const handle = setTimeout(() => notify(''), 3200)
    return () => clearTimeout(handle)
  }, [note])
  const gestureStatus = useCallback((status: 'ready' | 'error' | 'stop') => {
    setGesture(status === 'ready' ? 'ready' : 'off')
    if (status === 'error') notify('手势不可用，轻点雪花即可控制下雪')
    if (status === 'ready') notify('向镜头张开手掌，让雪落下')
  }, [])
  const hand = gesture !== 'off'
  const controls = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!confirmCamera) return
    function dismiss(e: PointerEvent) {
      if (!controls.current?.contains(e.target as Node)) showCameraInfo(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') showCameraInfo(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [confirmCamera])
  return (
    <main className={album ? 'album' : 'formed'}>
      <Sky />
      <canvas aria-hidden="true" ref={canvas} />
      <div className="controls" ref={controls}>
        <Music error={() => notify('音乐加载失败，请再试一次')} />
        {!fallback && (
          <>
            <button
              className="round"
              title={activeSnow ? '关闭落雪' : '开启落雪'}
              aria-label={activeSnow ? '关闭落雪' : '开启落雪'}
              aria-pressed={activeSnow}
              onClick={() => {
                setSnow(!activeSnow)
                setGesture('off')
                showCameraInfo(false)
              }}
            >
              <Icon name="snow" />
            </button>
            <button
              className={'round ' + (gesture === 'loading' ? 'pending' : '')}
              title={hand ? '关闭摄像头' : '手势落雪 · 启用摄像头'}
              aria-pressed={hand}
              aria-label={hand ? '关闭摄像头' : '启用摄像头，张开手掌下雪'}
              onClick={() => {
                if (hand) {
                  setGesture('off')
                  notify('已关闭摄像头')
                } else showCameraInfo(!confirmCamera)
              }}
            >
              <Icon name="hand" />
            </button>
            {confirmCamera && (
              <div className="camera-info">
                <p>向镜头张开手掌就会下雪。画面只在本机识别，不会上传或保存。</p>
                <div>
                  <button onClick={() => showCameraInfo(false)}>取消</button>
                  <button
                    onClick={() => {
                      showCameraInfo(false)
                      setPalm(false)
                      setGesture('loading')
                      notify('正在开启手势落雪…')
                    }}
                  >
                    开启摄像头
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {hand && !fallback && <HandDetector onSnowChange={setPalm} onStatus={gestureStatus} />}
      <header>
        <h1 lang="en">Merry Christmas</h1>
        <div className="to" lang="en">
          <i />
          To Wendy
          <i />
        </div>
      </header>
      <div
        ref={stage}
        className="stage"
        role="group"
        aria-label={album ? '拍立得相册' : '可旋转的圣诞树'}
      >
        <div className="shadow" aria-hidden="true" />
        {!ready && !fallback && (
          <span className="loading-tree" role="status">
            ✦　正在点亮圣诞树
          </span>
        )}
        <Prints layout={layout} open={select} />
      </div>
      <footer>
        {!fallback && (
          <button className="action" onClick={() => setExpanded(!album)} aria-expanded={album}>
            <Icon name={album ? 'tree' : 'photos'} />
            {album ? '收起照片' : '展开照片'}
          </button>
        )}
        <span className="hint">{album ? '轻点照片放大 · 翻面读祝福' : '拖动旋转 · 轻点照片查看'}</span>
      </footer>
      <div className="notice" role="status">
        {note}
      </div>
      {selected !== null && <Viewer id={selected} change={select} close={() => select(null)} />}
    </main>
  )
}
