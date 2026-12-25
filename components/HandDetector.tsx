import { useEffect, useRef } from 'react'
import type { GestureRecognizer } from '@mediapipe/tasks-vision'

interface Props {
  onSnowChange(value: boolean): void
  onStatus(value: 'ready' | 'error' | 'stop'): void
}
export default function HandDetector({ onSnowChange, onStatus }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = video.current!
    let closed = false,
      timer = 0,
      previous = -1
    let camera: MediaStream | undefined, detector: GestureRecognizer | undefined
    function stop() {
      closed = true
      clearTimeout(timer)
      camera?.getTracks().forEach((t) => t.stop())
      el.srcObject = null
      detector?.close()
      detector = undefined
    }
    function fail() {
      if (!closed) {
        stop()
        onStatus('error')
      }
    }
    function detect() {
      if (closed || !detector) return
      try {
        if (el.readyState >= 2 && el.currentTime !== previous) {
          previous = el.currentTime
          const g = detector.recognizeForVideo(el, performance.now()).gestures[0]?.[0]
          onSnowChange(g?.categoryName === 'Open_Palm' && g.score > 0.5)
        }
        timer = window.setTimeout(detect, 100)
      } catch {
        fail()
      }
    }
    async function start() {
      camera = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, frameRate: 15 },
        audio: false,
      })
      if (closed) return stop()
      el.srcObject = camera
      await el.play()
      const { FilesetResolver, GestureRecognizer } = await import('@mediapipe/tasks-vision')
      const files = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
      )
      if (closed) return
      detector = await GestureRecognizer.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      })
      if (closed) return stop()
      onStatus('ready')
      detect()
    }
    function hide() {
      if (document.hidden) {
        stop()
        onStatus('stop')
      }
    }
    document.addEventListener('visibilitychange', hide)
    queueMicrotask(() => {
      if (!closed) start().catch(fail)
    })
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [onSnowChange, onStatus])
  return <video className="camera" ref={video} playsInline muted />
}
