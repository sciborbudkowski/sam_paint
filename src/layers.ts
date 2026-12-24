import { width, rgb, type Screen } from './sam.ts'

export const transparent = 255
export type LayerAction =
  | 'add'
  | 'duplicate'
  | 'delete'
  | 'select'
  | 'visibility'
  | 'rename'
  | 'up'
  | 'down'
export type Layer = {
  name: string
  visible: boolean
  background: boolean
  pixels: Uint8Array
}

export function background(s: Screen): Layer {
  return { name: 'Tło', visible: true, background: true, pixels: s.pixels }
}

// Layers are ordered bottom to top. Uncovered pixels use palette entry zero.
export function flatten(s: Screen, layers: Layer[]): Screen {
  const pixels = new Uint8Array(s.pixels.length)
  const priority = s.mode === 2 ? new Uint32Array(pixels.length) : null
  layers.forEach((layer, index) => {
    if (!layer.visible) return
    for (let i = 0; i < pixels.length; i++) {
      const c = layer.pixels[i]
      if (c === transparent) continue
      pixels[i] = c
      if (priority) priority[i] = index + 1
    }
  })
  if (priority) {
    // Retain the two topmost distinct visible indices per attribute cell.
    // Approximate any remaining colours without modifying their source layers.
    const palette = s.palette.map(rgb)
    const distance = palette.map(([r, g, b]) =>
      palette.map(([x, y, z]) => (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2),
    )
    for (let i = 0; i < pixels.length; i += 8) {
      let first = i,
        second = -1
      for (let j = i + 1; j < i + 8; j++)
        if (priority[j] > priority[first]) first = j
      for (let j = i; j < i + 8; j++) {
        if (
          pixels[j] !== pixels[first] &&
          (second < 0 || priority[j] > priority[second])
        )
          second = j
      }
      if (second < 0) continue
      const a = pixels[first],
        b = pixels[second]
      for (let j = i; j < i + 8; j++) {
        const c = pixels[j]
        if (c !== a && c !== b)
          pixels[j] = distance[c][a] <= distance[c][b] ? a : b
      }
    }
  }
  return { ...s, pixels }
}

export function encodeProject(s: Screen, layers: Layer[], active: number) {
  return JSON.stringify({
    format: 'SAM Paint',
    version: 1,
    mode: s.mode,
    palette: s.palette,
    active,
    layers: layers.map((layer) => {
      let raw = ''
      for (let i = 0; i < layer.pixels.length; i += 8192)
        raw += String.fromCharCode(...layer.pixels.subarray(i, i + 8192))
      return { ...layer, pixels: btoa(raw) }
    }),
  })
}

export function decodeProject(text: string) {
  const invalid = () => new Error('Błędny projekt SAM Paint')
  const data = JSON.parse(text)
  const { mode, palette, active } = data
  const n = mode === 3 ? 4 : 16
  if (
    data.format !== 'SAM Paint' ||
    data.version !== 1 ||
    ![2, 3, 4].includes(mode) ||
    !Array.isArray(palette) ||
    palette.length !== n ||
    palette.some((v: number) => !Number.isInteger(v) || v < 0 || v > 127) ||
    !Array.isArray(data.layers) ||
    !Number.isInteger(active) ||
    active < 0 ||
    active >= data.layers.length
  )
    throw invalid()
  const layers: Layer[] = data.layers.map((l: Record<string, unknown>) => {
    if (
      typeof l.name !== 'string' ||
      !l.name.trim() ||
      typeof l.visible !== 'boolean' ||
      typeof l.background !== 'boolean' ||
      typeof l.pixels !== 'string'
    )
      throw invalid()
    const pixels = Uint8Array.from(atob(l.pixels), (c) => c.charCodeAt(0))
    if (
      pixels.length !== width(mode) * 192 ||
      pixels.some((c) => c >= n && (l.background || c !== transparent))
    )
      throw invalid()
    if (mode === 2)
      for (let i = 0; i < pixels.length; i += 8) {
        const colors = new Set(pixels.subarray(i, i + 8))
        colors.delete(transparent)
        if (colors.size > 2) throw invalid()
      }
    return {
      name: l.name,
      visible: l.visible,
      background: l.background,
      pixels,
    }
  })
  const screen: Screen = { mode, palette, pixels: layers[active].pixels }
  return { screen, layers, active }
}

// Merge into the lowest included layer. Keep holes transparent even though
// the flat SAM screen uses palette entry zero for uncovered pixels.
export function mergeLayers(
  screen: Screen,
  layers: Layer[],
  index: number,
  allVisible: boolean,
) {
  const indices = layers.flatMap((layer, i) =>
    layer.visible && (allVisible || i === index || i === index - 1) ? [i] : [],
  )
  if (indices.length < 2) return null
  const group = indices.map((i) => layers[i])
  const active = indices[0]
  const { pixels } = flatten(screen, group)
  const opaque = group.some((l) => l.background)
  if (!opaque) {
    for (let i = 0; i < pixels.length; i++) {
      if (group.every((l) => l.pixels[i] === transparent))
        pixels[i] = transparent
    }
  }
  const combined: Layer = { ...group[0], background: opaque, pixels }
  const removed = new Set(indices.slice(1))
  const next = layers.filter((_, i) => !removed.has(i))
  next[active] = combined
  return { layers: next, active }
}
