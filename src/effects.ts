import { nearest, rgb, width, type Screen } from './sam.ts'
import type { Rect } from './clipboard.ts'

type Effect = 'negative' | 'blur'

// Sample the screen at the start of the operation, never its partial result.
export function filter(source: Screen, effect: Effect) {
  const w = width(source.mode),
    palette = source.palette.map(rgb)
  const covered = new Uint8Array(source.pixels.length)
  const cells = new Set<number>()
  function target(i: number) {
    if (effect === 'negative')
      return palette[source.pixels[i]].map((c) => 255 - c)
    let r = 0,
      g = 0,
      b = 0,
      count = 0
    const x = i % w,
      y = Math.floor(i / w),
      rx = w / 256
    for (let j = Math.max(0, y - 1); j <= Math.min(191, y + 1); j++)
      for (let k = Math.max(0, x - rx); k <= Math.min(w - 1, x + rx); k++) {
        const c = palette[source.pixels[j * w + k]]
        if (!c) continue
        r += c[0]
        g += c[1]
        b += c[2]
        count++
      }
    return [r / count, g / count, b / count]
  }
  function cover(out: Screen, x: number, y: number) {
    if (x < 0 || y < 0 || x >= w || y >= 192) return
    const i = y * w + x
    if (covered[i] || source.pixels[i] === 255) return
    covered[i] = 1
    if (source.mode === 2) cells.add(i & ~7)
    else {
      const [r, g, b] = target(i)
      out.pixels[i] = nearest(palette, r, g, b)
    }
  }
  function flush(out: Screen) {
    // Find the least squared RGB error for each legal pair, preserving
    // every index outside the brush or selection.
    for (const start of cells) {
      const fixed = new Set<number>(),
        indices: number[] = []
      for (let i = start; i < start + 8; i++) {
        if (covered[i]) indices.push(i)
        else if (source.pixels[i] !== 255) fixed.add(source.pixels[i])
      }
      const errors = indices.map((i) => {
        const [r, g, b] = target(i)
        return palette.map(
          ([x, y, z]) => (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2,
        )
      })
      let best = Infinity,
        first = 0,
        second = 0
      for (let a = 0; a < palette.length; a++)
        for (let b = a; b < palette.length; b++) {
          if (fixed.size === 2 && (!fixed.has(a) || !fixed.has(b))) continue
          if (fixed.size === 1 && !fixed.has(a) && !fixed.has(b)) continue
          let sum = 0
          for (const row of errors) sum += Math.min(row[a], row[b])
          if (sum < best) {
            best = sum
            first = a
            second = b
          }
        }
      indices.forEach(
        (i, j) =>
          (out.pixels[i] =
            errors[j][first] <= errors[j][second] ? first : second),
      )
    }
    cells.clear()
  }
  return { cover, flush }
}

export function applyEffect(
  source: Screen,
  effect: Effect,
  area: Rect | null,
  invertPalette = true,
) {
  const out = structuredClone(source)
  const w = width(source.mode)
  if (
    invertPalette &&
    effect === 'negative' &&
    (!area || (area.w === w && area.h === 192))
  ) {
    out.palette = source.palette.map((c) => c ^ 127)
    return out
  }
  const rect = area ?? { x: 0, y: 0, w, h: 192 }
  const operation = filter(source, effect)
  for (let y = rect.y; y < rect.y + rect.h; y++)
    for (let x = rect.x; x < rect.x + rect.w; x++) operation.cover(out, x, y)
  operation.flush(out)
  return out
}
