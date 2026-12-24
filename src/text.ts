import { width, type Mode } from './sam.ts'

export const generic = [
  'sans-serif',
  'serif',
  'monospace',
  'system-ui',
  'cursive',
  'fantasy',
]
export const fontAPI = window as Window & {
  queryLocalFonts?: () => Promise<{ family: string }[]>
}

export function rasterize(
  text: string,
  family: string,
  size: number,
  bold: boolean,
  italic: boolean,
  mode: Mode,
) {
  if (!text.trim()) return null
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const scale = mode === 3 ? 2 : 1
  const face = generic.includes(family)
    ? family
    : JSON.stringify(family.trim()) + ', sans-serif'
  const font =
    (italic ? 'italic ' : '') + (bold ? 'bold ' : '') + size + 'px ' + face
  ctx.font = font
  const lines = text.split('\n')
  const metrics = lines.map((line) => ctx.measureText(line))
  const left = Math.ceil(
    Math.max(0, ...metrics.map((m) => m.actualBoundingBoxLeft)),
  )
  const right = Math.ceil(
    Math.max(0, ...metrics.map((m) => m.actualBoundingBoxRight)),
  )
  const top = Math.ceil(
    Math.max(0, ...metrics.map((m) => m.actualBoundingBoxAscent)),
  )
  const bottom = Math.ceil(
    Math.max(0, ...metrics.map((m) => m.actualBoundingBoxDescent)),
  )
  const step = Math.max(top + bottom + 1, Math.ceil(size * 1.2))
  const w = (left + right) * scale,
    h = top + bottom + (lines.length - 1) * step
  if (!w || !h || !text.trim()) return null
  if (w > width(mode) || h > 192) return null
  canvas.width = w
  canvas.height = h
  ctx.scale(scale, 1)
  ctx.font = font
  lines.forEach((line, i) => ctx.fillText(line, left, top + i * step))
  const rgba = ctx.getImageData(0, 0, w, h).data
  const pixels = new Uint8Array(w * h)
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = rgba[4 * i + 3] >= 128 ? 0 : 255
  return pixels.includes(0) ? { w, h, pixels } : null
}
