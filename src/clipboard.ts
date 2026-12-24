import { rgb, width, nearest, type Screen } from './sam.ts'
export function render(canvas: HTMLCanvasElement, s: Screen) {
  const w = width(s.mode)
  if (canvas.width !== w) canvas.width = w
  canvas.height = 192
  const ctx = canvas.getContext('2d')!,
    frame = ctx.createImageData(w, 192)
  const colors = s.palette.map((c) => [...rgb(c), 255])
  colors[255] = [0, 0, 0, 0]
  s.pixels.forEach((v, i) => frame.data.set(colors[v], 4 * i))
  ctx.putImageData(frame, 0, 0)
}
export type Rect = { x: number; y: number; w: number; h: number }
export function crop(canvas: HTMLCanvasElement, { x, y, w, h }: Rect) {
  const clip = document.createElement('canvas')
  clip.width = w
  clip.height = h
  clip.getContext('2d')!.drawImage(canvas, -x, -y)
  return new Promise<Blob>((resolve, reject) =>
    clip.toBlob((b) => (b ? resolve(b) : reject())),
  )
}
export async function readClipboard() {
  for (const item of await navigator.clipboard.read()) {
    const t = item.types.find((t) => t.startsWith('image/'))
    if (t) return item.getType(t)
  }
  throw Error()
}
type Size = Pick<ImageBitmap, 'width' | 'height'>

// Use the longer side in pixels as the slider value, including for portraits.
export function fitLength(img: Size, screenWidth: number) {
  return Math.round(
    Math.max(img.width, img.height) *
      Math.min(screenWidth / img.width, 192 / img.height),
  )
}
export function scaledSize(img: Size, length: number) {
  const k = length / Math.max(img.width, img.height)
  return {
    w: Math.max(1, Math.round(img.width * k)),
    h: Math.max(1, Math.round(img.height * k)),
  }
}
export function bitmap(
  img: ImageBitmap,
  s: Screen,
  size: number | Pick<Rect, 'w' | 'h'>,
) {
  const { w, h } = typeof size === 'number' ? scaledSize(img, size) : size
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data
  const palette = s.palette.map(rgb)
  const pixels = new Uint8Array(w * h)
  for (let i = 0; i < pixels.length; i++) {
    const j = 4 * i
    pixels[i] =
      data[j + 3] < 128
        ? 255
        : nearest(palette, data[j], data[j + 1], data[j + 2])
  }
  return { w, h, pixels }
}
