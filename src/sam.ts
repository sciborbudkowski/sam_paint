export type Mode = 2 | 3 | 4
export type Point = { x: number; y: number }
export type Screen = { mode: Mode; palette: number[]; pixels: Uint8Array }
export const width = (mode: Mode) => (mode === 3 ? 512 : 256)
export const rgb = (n: number) =>
  [2, 4, 1].map((bit) =>
    Math.round(
      (255 / 7) *
        ((n & 8 ? 1 : 0) + (n & bit ? 2 : 0) + (n & (bit << 4) ? 4 : 0)),
    ),
  )
export const css = (n: number) => 'rgb(' + rgb(n).join(',') + ')'
export const master = Array.from({ length: 128 }, (_, i) => i)
const colors = [
  '000',
  '002',
  '113',
  '224',
  '315',
  '535',
  '735',
  '733',
  '753',
  '775',
  '777',
  '357',
  '066',
  '062',
  '640',
  '600',
].map((s) =>
  master.find(
    (i) =>
      rgb(i)
        .map((c) => Math.round((c * 7) / 255))
        .join('') === s,
  )!,
)
export function blank(mode: Mode): Screen {
  return {
    mode,
    palette: mode === 3 ? [0, colors[11], colors[8], 127] : colors.slice(),
    pixels: new Uint8Array(width(mode) * 192),
  }
}
export function pixel(s: Screen, x: number, y: number, c: number) {
  const w = width(s.mode)
  if (x < 0 || x >= w || y < 0 || y >= 192) return
  const i = y * w + x,
    p = s.pixels
  if (s.mode === 2 && p[i] !== c && c !== 255) {
    // Transparency consumes no hardware colour. A third colour replaces
    // the touched index, or the second index when painting a hole.
    const a = i & ~7
    let first = -1,
      second = -1
    for (let j = a; j < a + 8; j++) {
      const v = p[j]
      if (v === c) {
        p[i] = c
        return
      }
      if (v === 255) continue
      if (first === -1) first = v
      else if (first !== v) second = v
    }
    if (second !== -1) {
      const old = p[i] === 255 ? second : p[i]
      for (let j = a; j < a + 8; j++) if (p[j] === old) p[j] = c
    }
  }
  p[i] = c
}
export function line(a: Point, b: Point, put: (x: number, y: number) => void) {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1)
  for (let i = 0; i <= n; i++)
    put(
      Math.round(a.x + ((b.x - a.x) * i) / n),
      Math.round(a.y + ((b.y - a.y) * i) / n),
    )
}
export function fill(s: Screen, { x, y }: Point, c: number) {
  const w = width(s.mode),
    p = s.pixels.slice(),
    start = x + w * y,
    target = p[start],
    stack = [start]
  if (c === target) return
  while (stack.length) {
    const i = stack.pop()!
    if (p[i] !== target) continue
    p[i] = c
    pixel(s, i % w, Math.floor(i / w), c)
    if (i % w) stack.push(i - 1)
    if (i % w < w - 1) stack.push(i + 1)
    stack.push(i - w, i + w)
  }
}
export function encode(s: Screen) {
  return new Uint8Array([
    83,
    67,
    82,
    65,
    87,
    1,
    s.mode,
    ...s.palette,
    ...s.pixels,
  ])
}
export function decode(data: Uint8Array) {
  const mode = data[6] as Mode
  if (
    ![2, 3, 4].includes(mode) ||
    String(data.slice(0, 6)) !== '83,67,82,65,87,1'
  )
    throw Error('Nieznany format pliku')
  const n = mode === 3 ? 4 : 16,
    palette = Array.from(data.slice(7, 7 + n)),
    pixels = data.slice(7 + n)
  if (
    pixels.length !== width(mode) * 192 ||
    palette.some((i) => i > 127) ||
    pixels.some((i) => i >= n)
  )
    throw Error('Błędne dane obrazu')
  if (mode === 2)
    for (let i = 0; i < pixels.length; i += 8)
      if (new Set(pixels.subarray(i, i + 8)).size > 2)
        throw Error('Błędne atrybuty Mode 2')
  return { mode, pixels, palette }
}
export function nearest(palette: number[][], r: number, g: number, b: number) {
  let best = Infinity,
    index = 0
  palette.forEach((v, i) => {
    const [x, y, z] = v,
      d = (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2
    if (d < best) {
      best = d
      index = i
    }
  })
  return index
}
