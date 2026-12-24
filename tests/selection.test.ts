import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, encode, decode } from '../src/sam.ts'
import { handles, resizeRect, transformSelection } from '../src/selection.ts'
import { transparent } from '../src/layers.ts'

const rect = { x: 50, y: 30, w: 16, h: 8 }
test('Osiem uchwytów zachowuje przeciwległy punkt, także w Mode 3', () => {
  assert.equal(handles.length, 8)
  for (const [dx, dy] of handles) {
    const dest = resizeRect(rect, dx, dy, dx * 16, dy * 16, 512, 1, 2)
    assert.equal(dest.w, dx ? 32 : 16)
    assert.equal(dest.h, dy ? 16 : 8)
    assert.equal(dest.x, dx < 0 ? 34 : 50)
    assert.equal(dest.y, dy < 0 ? 22 : 30)
  }
})
test('Skalowanie ograniczone do płótna i co najmniej jednego piksela', () => {
  for (const [dx, dy] of handles) {
    for (const delta of [10000, -10000]) {
      const r = resizeRect(rect, dx, dy, delta * dx, delta * dy, 256, 2, 2)
      assert.ok(
        r.w >= 1 &&
          r.h >= 1 &&
          r.x >= 0 &&
          r.y >= 0 &&
          r.x + r.w <= 256 &&
          r.y + r.h <= 192,
      )
      if (dx && dy && delta > 0) assert.equal(r.w, r.h * 2)
    }
  }
})
test('Skalowanie zachowuje oryginalne piksele i przezroczystość', () => {
  const screen = blank(4)
  screen.pixels.set([1, transparent, 3, 4])
  screen.pixels[10] = 8
  const source = {
    screen,
    rect: { x: 0, y: 0, w: 4, h: 1 },
    background: transparent,
  }
  const reduced = transformSelection(source, { x: 8, y: 0, w: 1, h: 1 })
  assert.equal(reduced.pixels[8], 3)
  const stretched = transformSelection(source, { x: 8, y: 0, w: 8, h: 1 })
  assert.deepEqual([...stretched.pixels.slice(8, 16)], [1, 1, 8, 0, 3, 3, 4, 4])
  assert.equal(stretched.pixels[0], transparent)
  assert.deepEqual(transformSelection(source, source.rect), screen)
})
test('Skalowanie z nakładaniem obszarów nie łamie atrybutów Mode 2', () => {
  const screen = blank(2)
  screen.pixels.set([1, 1, 2, 2, 1, 1, 2, 2, 3, 3, 4, 4, 3, 3, 4, 4])
  const source = { screen, rect: { x: 0, y: 0, w: 16, h: 1 }, background: 0 }
  const out = transformSelection(source, { x: 0, y: 0, w: 6, h: 1 })
  assert.deepEqual(decode(encode(out)), out)
})
