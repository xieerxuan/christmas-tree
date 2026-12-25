const paths = {
  music:
    'M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M9 9l11-2',
  snow: 'M12 1v22M9 3l3 3 3-3M9 21l3-3 3 3M2.5 6.5l19 11M3 10.5l4-1-1-4M18 18.5l-1-4 4-1M2.5 17.5l19-11M3 13.5l4 1-1 4M18 5.5l-1 4 4 1',
  hand: 'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-6c-1-2 1-3 2-2l3 3v-2',
  photos: 'M6 17l-3 .5L1 5l13-2 .4 2M8 7h14v14H8zM8 17l5-5 5 5M16 15l2-2 4 4M8 18h14M18 10h.1',
  tree: 'M12 2L6 10h3l-5 6h3l-3 3h16l-3-3h3l-5-6h3zM12 19v3',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  flip: 'M8 6H5L2 9m0 0 3 3M2 9h5M16 18h3l3-3m0 0-3-3m3 3h-5M9 3h6v18H9z',
}
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
