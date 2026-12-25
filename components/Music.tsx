import { useRef, useState, useEffect } from 'react'
import { Icon } from './Icon'

export default function Music({ error }: { error(): void }) {
  const track = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const wanted = useRef(false)
  const play = () => {
    const el = track.current!
    el.volume = 0.44
    el.play().catch(() => {
      if (wanted.current && !document.hidden) {
        wanted.current = false
        setPlaying(false)
        error()
      }
    })
  }
  useEffect(() => {
    function visibility() {
      if (document.hidden) track.current?.pause()
      else if (wanted.current) play()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])
  const title = playing ? '暂停音乐' : '播放音乐'
  return (
    <>
      <audio
        ref={track}
        src={import.meta.env.BASE_URL + 'silent-night.mp3'}
        preload="none"
        loop
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        className="round music"
        aria-label={title}
        aria-pressed={playing}
        title={title + ' · 平安夜'}
        onClick={() => {
          wanted.current = !wanted.current
          if (wanted.current) play()
          else track.current!.pause()
        }}
      >
        {playing ? (
          <span className="eq">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <Icon name="music" />
        )}
      </button>
    </>
  )
}
