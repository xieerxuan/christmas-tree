import { photos, type Layout } from '../album'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from './Icon'

export function Prints({ layout, open }: { layout: Layout; open: (id: number) => void }) {
  return (
    <>
      <svg aria-hidden="true" className="wire" width="100%" height="100%" fill="none">
        <path d={layout.path} stroke="#9a5823" strokeWidth="2.5" />
        <path d={layout.path} stroke="#ffdf94" strokeWidth="1.2" />
        {layout.bulbs.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x},${y})`}>
            <circle r="3.3" fill="#ffe499" />
            <circle r="1.8" fill="#fffce4" />
          </g>
        ))}
      </svg>
      {photos.map((photo, i) => (
        <button
          className="print"
          key={photo.number}
          onClick={() => open(i)}
          aria-label={`查看第 ${i + 1} 张照片`}
        >
          <span className="paper">
            <i className="clip" />
            <img draggable="false" src={photo.small} alt="" />
            <span className="stamp">2025.12.25</span>
          </span>
        </button>
      ))}
    </>
  )
}

interface ViewerProps {
  id: number
  close(): void
  change(id: number): void
}
export function Viewer({ id, close, change }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const start = useRef({ x: 0, y: 0 })
  const swiped = useRef(false)
  const [back, setBack] = useState(false)
  const [loaded, setLoaded] = useState('')
  const photo = photos[id]
  const step = (by: number) => {
    setBack(false)
    change((id + by + photos.length) % photos.length)
  }
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label="照片与祝福"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1)
        if (e.key === 'ArrowRight') step(1)
      }}
    >
      <button className="round close" onClick={close} aria-label="关闭">
        <Icon name="close" />
      </button>
      <div className="view-body">
        <span aria-live="polite" className="count">
          {photo.number} &nbsp; / &nbsp; {photos.length}
        </span>
        <button
          className="full-print"
          aria-label={back ? '翻回照片' : '翻看背面祝福'}
          onPointerDown={(e) => {
            start.current = { x: e.clientX, y: e.clientY }
            swiped.current = false
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerUp={(e) => {
            const dx = e.clientX - start.current.x
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - start.current.y)) {
              swiped.current = true
              step(dx > 0 ? -1 : 1)
            }
          }}
          onClick={(e) => {
            if (!swiped.current || e.detail === 0) setBack(!back)
          }}
        >
          <span key={id} className={back ? 'card flipped' : 'card'}>
            <span aria-hidden={back} className="face front">
              <span
                className={loaded === photo.large ? 'image-well' : 'image-well loading'}
                style={{ '--thumb': 'url("' + photo.small + '")' } as CSSProperties}
              >
                <img
                  draggable="false"
                  alt={`第 ${id + 1} 张照片`}
                  src={photo.large}
                  onLoad={() => setLoaded(photo.large)}
                  style={{ opacity: loaded === photo.large ? 1 : 0 }}
                />
              </span>
              <span className="date">2025.12.25</span>
            </span>
            <span aria-hidden={!back} className="face letter">
              <span className="embellish">✦</span>
              <span>{photo.letter}</span>
              <span className="sign">Love, XEX</span>
            </span>
          </span>
        </button>
        <div className="nav">
          <button className="round" onClick={() => step(-1)} aria-label="上一张">
            <Icon name="prev" />
          </button>
          <button className="flip" onClick={() => setBack(!back)}>
            <Icon name="flip" />
            {back ? '翻回照片' : '翻看祝福'}
          </button>
          <button className="round" onClick={() => step(1)} aria-label="下一张">
            <Icon name="next" />
          </button>
        </div>
      </div>
    </dialog>
  )
}
