// Static engraving and distant stars stay visible while WebGL loads.
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <svg className="defs" width="0" height="0">
        <defs>
          <path id="spark" d="M0-13 Q1-2 9 0Q1 2 0 13Q-1 2-9 0Q-1-2 0-13Z" />
          <g id="pendant" fill="#ffde9d" stroke="#eac47a" strokeWidth=".8">
            <path d="M0-230V-21M0 21V39" opacity=".7" />
            <path fill="none" d="M0-22L12 0L0 22L-12 0Z" />
            <use href="#spark" />
            <circle cy="-36" r="2.1" />
            <circle cy="39" r="1.8" />
            <circle cy="-50" r="1.2" />
          </g>
        </defs>
      </svg>
      {[0, 1].map((side) => (
        <svg key={side} className={side ? 'garland right' : 'garland'} viewBox="0 0 200 240">
          <use href="#pendant" transform="translate(43 132) scale(1.24)" />
          <use href="#pendant" transform="translate(132 57) scale(.73)" />
          <path d="M87 0v80M15 0v42M174 0v25" fill="none" stroke="#efc076" opacity=".55" />
          <g fill="#f7cf83">
            <use href="#spark" transform="translate(87 80) scale(.58)" />
            <circle cx="15" cy="42" r="2" />
            <circle cx="174" cy="25" r="2" />
            <circle cx="87" cy="56" r="1.8" />
          </g>
        </svg>
      ))}
      {Array.from({ length: 75 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 71.35) % 100) + '%',
            top: ((i * i * 31.23) % 100) + '%',
            opacity: 0.18 + (i % 8) * 0.064,
            transform: 'scale(' + (0.25 + (i % 9) * 0.12) + ')',
          }}
        />
      ))}
    </div>
  )
}
