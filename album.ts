const messages = [
  'Merry Christmas\n& Happy New Year!',
  'To Wendy:\n愿岁岁常相见',
  '平安喜乐\n万事胜意',
  'Best Wishes\nFor You',
  '圣诞快乐\n天天开心',
  'I wish you every success!',
  '爱生活，\n爱文麟！',
  '特别鸣谢你\n制造更欢乐的我',
  "You're my\nmy\nmy\nmy\nLOVER!!!!",
]

export const photos = Array.from({ length: 17 }, (_, index) => {
  const path = import.meta.env.BASE_URL + 'prints/' + (245 + index)
  return {
    small: path + '-small.webp',
    large: path + '.webp',
    letter: messages[index % messages.length],
    number: String(index + 1).padStart(2, '0'),
  }
})

// The lights and the top clip of each print share the same spiral.
// Increasing the spacing as the tree gets wider leaves air between pictures.
export function spiral(t: number) {
  const angle = 2 * Math.PI * (2.74 * t - 0.265)
  const y = 4.48 - 9.05 * (0.65 * t + 0.35 * t * t)
  const radius = 1.2 + (5.2 - y) * 0.454
  return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius, angle }
}

export const anchors = photos.map((_, i) => spiral(i / (photos.length - 1)))
export type Point = { x: number; y: number }
export type Layout = ReturnType<typeof galleryLayout>

// One continuous wire, reversing direction at the end of each row.
export function galleryLayout(width: number, height: number) {
  const n = photos.length
  const margin = Math.min(66, width * 0.066)
  const usable = width - margin * 2
  const ratio = 1.23
  let rows = 1,
    size = 0
  for (let r = 1; r <= 6; r++) {
    const candidate = Math.min(usable / (Math.ceil(n / r) * 1.22), height / (r * (ratio + 0.38)))
    if (candidate > size) {
      rows = r
      size = candidate
    }
  }
  const rowH = Math.min(height / rows, size * 1.96)
  const rowW = Math.min(usable, Math.ceil(n / rows) * size * 1.7)
  const slots: (Point & { tilt: number })[] = []
  const bulbs: Point[] = []
  let path = ''
  for (let r = 0; r < rows; r++) {
    const count = Math.round((n * (r + 1)) / rows) - slots.length
    const direction = r % 2 ? -1 : 1
    const spread = rowW * (0.82 + (0.18 * count) / Math.ceil(n / rows))
    const x = width / 2 - (direction * spread) / 2
    const y = (height - rows * rowH) / 2 + rowH * r + (rowH - size * 1.46) / 2
    const sag = size * 0.205
    if (r === 0) path = 'M' + (x - margin * 0.59) + ' ' + (y - sag * 0.35) + ' L' + x + ' ' + y
    else {
      const prev = width / 2 - direction * (rowW / 2 + margin * 0.81)
      path +=
        ' C' +
        prev +
        ' ' +
        (y - rowH - sag * 0.65) +
        ' ' +
        prev +
        ' ' +
        (y - sag * 0.55) +
        ' ' +
        x +
        ' ' +
        y
    }
    path += ' Q' + width / 2 + ' ' + (y + sag * 2) + ' ' + (width - x) + ' ' + y
    for (let j = 0; j <= 2 * count; j++) {
      const u = j / (count * 2)
      const p = { x: x + u * spread * direction, y: y + 4 * sag * u * (1 - u) }
      if (j % 2) slots.push({ ...p, tilt: 4.25 * Math.sin(slots.length * 2.45 + 2.1) })
      else bulbs.push(p)
    }
    if (r === rows - 1) path += ' l' + direction * margin * 0.59 + ' ' + -sag * 0.35
  }
  return { size, slots, path, bulbs }
}
