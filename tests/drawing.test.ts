import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, decode, encode, rgb, width } from '../src/sam.ts'
import { outline } from '../src/shapes.ts'
import { applyEffect, filter } from '../src/effects.ts'

test('Negatyw odwraca wszystkie kanały SAM i jest odwracalny', () => {
  const s = blank(4)
  for (let i = 0; i < 128; i++) {
    s.palette[0] = i
    const negative = applyEffect(s, 'negative', null)
    assert.deepEqual(
      rgb(negative.palette[0]),
      rgb(i).map((v) => 255 - v),
    )
    assert.deepEqual(applyEffect(negative, 'negative', null), s)
  }
})

test('Efekty w Mode 2 zachowują atrybuty i piksele poza zaznaczeniem', () => {
  const s = blank(2)
  for (let i = 0; i < s.pixels.length; i++)
    s.pixels[i] = ((i >> 3) + (i % 2)) % 16
  for (const kind of ['negative', 'blur'] as const) {
    const result = applyEffect(s, kind, { x: 3, y: 25, w: 192, h: 100 })
    assert.deepEqual(result.palette, s.palette)
    assert.deepEqual(decode(encode(result)), result)
    for (let i = 0; i < s.pixels.length; i++) {
      const x = i % 256,
        y = i >> 8
      if (x < 3 || x >= 195 || y < 25 || y >= 125)
        assert.equal(result.pixels[i], s.pixels[i])
    }
  }
})
test('Pędzel rozmycia nie nakłada efektu ponownie w tym samym pociągnięciu', () => {
  const s = blank(4)
  s.pixels.fill(10, 256, 512)
  const out = structuredClone(s)
  const op = filter(s, 'blur')
  for (let n = 0; n < 3; n++) {
    op.cover(out, 8, 1)
    op.flush(out)
    assert.equal(out.pixels[264], 3)
    assert.equal(out.pixels[265], 10)
  }
})
for (const mode of [2, 3, 4] as const)
  test('Proporcje Shift i symetria w Mode ' + mode, () => {
    const w = width(mode)
    for (const shape of ['Elipsa', 'Prostokąt'] as const) {
      for (const sign of [-1, 1]) {
        const points = new Set<number>()
        outline(
          { x: 100, y: 100 },
          { x: 100 + sign * 40, y: 100 + sign * 16 },
          shape,
          true,
          w,
          (x, y) => points.add(y * w + x),
        )
        const xs = [...points].map((i) => i % w),
          ys = [...points].map((i) => Math.floor(i / w))
        const left = Math.min(...xs),
          right = Math.max(...xs),
          top = Math.min(...ys),
          bottom = Math.max(...ys)
        assert.equal(right - left + 1, ((bottom - top + 1) * w) / 256)
        for (const i of points) {
          const x = i % w,
            y = Math.floor(i / w)
          assert.ok(points.has((top + bottom - y) * w + (right + left - x)))
        }
      }
    }
  })
