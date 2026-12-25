export const COLORS = {
  GOLD_BRIGHT: '#ffc052',
  GOLD_DEEP: '#b8860b',
  GOLD_HIGHLIGHT: '#ffe4ad',
  RICH_RED: '#ba1b2c',
}
export const TREE_CONFIG = {
  HEIGHT: 12,
  RADIUS: 5.5,
  GOLD_COUNT: 200,
  RED_COUNT: 40,
  LIGHTS_COUNT: 300,
  CHAOS_SPHERE_RADIUS: 16.5,
}
export const PHOTO_RESOURCES = Array.from(
  { length: 17 },
  (_, i) => import.meta.env.BASE_URL + 'prints/' + (245 + i),
)
export const MESSAGES = [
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
