import test from 'node:test'
import assert from 'node:assert/strict'
import {
  blank,
  decode,
  encode,
  fill,
  line,
  pixel,
  rgb,
  width,
} from '../src/sam.ts'
import { dusk } from '../src/example.ts'

test('128 różnych kolorów SAM, wspólny bit jasności', () => {
  assert.equal(
    new Set(Array.from({ length: 128 }, (_, i) => rgb(i).join())).size,
    128,
  )
  assert.deepEqual(rgb(8), [36, 36, 36])
  assert.deepEqual(rgb(127), [255, 255, 255])
  assert.deepEqual(rgb(2), [73, 0, 0])
})
test('Mode 2 zmienia tylko wskazany atrybut i tylko w jednej grupie', () => {
  const s = blank(2)
  for (let i = 0; i < 10; i++) pixel(s, i, 0, 3)
  pixel(s, 4, 0, 0)
  pixel(s, 5, 0, 7)
  assert.deepEqual([...s.pixels.slice(0, 10)], [7, 7, 7, 7, 0, 7, 7, 7, 3, 3])
  assert.equal(s.pixels[256], 0)
})
test('Wypełnienie respektuje granice wiersza i linii', () => {
  const s = blank(3)
  line({ x: 300, y: 191 }, { x: 300, y: 0 }, (x, y) => pixel(s, x, y, 1))
  fill(s, { x: 511, y: 0 }, 2)
  assert.equal(s.pixels[512], 0)
  assert.equal(s.pixels[300], 1)
  assert.equal(s.pixels.at(-1), 2)
})
for (const m of [2, 3, 4] as const)
  test('Zapis i odczyt Mode ' + m, () => {
    const s = m === 4 ? dusk() : blank(m)
    assert.equal(s.pixels.length, width(m) * 192)
    assert.equal(s.palette.length, m === 3 ? 4 : 16)
    pixel(s, width(m) - 1, 191, 2)
    const bytes = encode(s)
    assert.deepEqual(decode(bytes), s)
    assert.throws(() => decode(bytes.slice(0, -1)))
    bytes[7] = 128
    assert.throws(() => decode(bytes))
  })
test('Odrzuca błędne atrybuty i indeksy', () => {
  const s = blank(2)
  s.pixels.set([0, 1, 2])
  assert.throws(() => decode(encode(s)))
  const t = blank(3)
  t.pixels[0] = 4
  assert.throws(() => decode(encode(t)))
})
