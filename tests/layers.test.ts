import { splitSelection, transformSelection } from '../src/selection.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  background,
  decodeProject,
  encodeProject,
  flatten,
  mergeLayers,
  transparent,
} from '../src/layers.ts'
import { blank, decode, encode, fill, pixel } from '../src/sam.ts'
import { applyEffect } from '../src/effects.ts'

for (const mode of [2, 3, 4] as const) {
  test('Warstwy i eksport Mode ' + mode, () => {
    const base = blank(mode)
    base.pixels[10] = 1
    const top = blank(mode)
    top.pixels.fill(transparent)
    pixel(top, 10, 0, 2)
    const layers = [
      background(base),
      { ...background(top), name: 'Łąka', background: false },
    ]
    const image = flatten(top, layers)
    assert.equal(image.pixels[10], 2)
    assert.deepEqual(decode(encode(image)), image)
    assert.equal(base.pixels[10], 1)
    layers[1].visible = false
    assert.equal(flatten(top, layers).pixels[10], 1)
    const restored = decodeProject(encodeProject(top, layers, 1))
    assert.deepEqual(restored, { screen: top, layers, active: 1 })
    layers[1].visible = true
    pixel(top, 10, 0, transparent)
    assert.deepEqual(flatten(top, layers), base)
    fill(top, { x: 0, y: 0 }, 2)
    assert.ok(top.pixels.every((c) => c === 2))
  })
}
test('Mode 2 daje pierwszeństwo górnej warstwie bez zmiany dolnej', () => {
  const s = blank(2)
  s.pixels.set([1, 2, 1, 2, 1, 2, 1, 2])
  const top = blank(2)
  top.pixels.fill(transparent)
  top.pixels.set([7, 9])
  const layers = [background(s), { ...background(top), background: false }]
  const result = flatten(s, layers)
  assert.deepEqual([...result.pixels.slice(0, 2)], [7, 9])
  assert.equal(new Set(result.pixels.slice(0, 8)).size, 2)
  assert.deepEqual([...s.pixels.slice(0, 4)], [1, 2, 1, 2])
  assert.deepEqual(decode(encode(result)), result)
  for (const kind of ['blur', 'negative'] as const) {
    const out = applyEffect(top, kind, null, false)
    assert.ok(out.pixels.slice(2).every((c) => c === transparent))
    assert.deepEqual(out.palette, s.palette)
  }
})
test('Odrzucenie błędnego projektu', () => {
  const s = blank(4)
  const project = JSON.parse(encodeProject(s, [background(s)], 0))
  assert.throws(() => decodeProject(JSON.stringify({ ...project, active: 1 })))
  project.layers[0].pixels = 'AA=='
  assert.throws(() => decodeProject(JSON.stringify(project)))
})

for (const mode of [2, 3, 4] as const) {
  test(
    'Przeniesienie zaznaczenia po przesunięciu i skalowaniu w Mode ' + mode,
    () => {
      const s = blank(mode)
      s.pixels.set([1, 1, 1, 1], 0)
      s.pixels.set([2, 2, 2, 2], 16)
      const source = {
        screen: s,
        rect: { x: 0, y: 0, w: 4, h: 1 },
        background: 0,
      }
      const dest = { x: 16, y: 0, w: 8, h: 2 }
      const { remaining, promoted } = splitSelection(source, dest)
      assert.equal(remaining.pixels[0], 0)
      assert.equal(remaining.pixels[16], 2)
      assert.equal(promoted.pixels[0], transparent)
      assert.equal(promoted.pixels[23], 1)
      const layers = [
        background(remaining),
        { ...background(promoted), background: false },
      ]
      const merged = mergeLayers(s, layers, 1, false)!
      assert.equal(merged.layers.length, 1)
      assert.deepEqual(
        merged.layers[0].pixels,
        transformSelection(source, dest).pixels,
      )
      assert.equal(s.pixels[0], 1)
    },
  )
  test(
    'Scalanie widocznych zachowuje przezroczystość i ukryte warstwy w Mode ' +
      mode,
    () => {
      const bottom = blank(mode)
      bottom.pixels.fill(transparent)
      bottom.pixels.set([1, 1])
      const top = blank(mode)
      top.pixels.fill(transparent)
      top.pixels[0] = 2
      const layers = [
        { ...background(bottom), background: false },
        { ...background(blank(mode)), visible: false },
        { ...background(top), background: false },
      ]
      assert.equal(mergeLayers(top, layers, 2, false), null)
      const result = mergeLayers(top, layers, 2, true)!
      assert.equal(result.layers.length, 2)
      assert.equal(result.active, 0)
      assert.equal(result.layers[1], layers[1])
      assert.deepEqual(
        [...result.layers[0].pixels.slice(0, 3)],
        [2, 1, transparent],
      )
      assert.deepEqual(flatten(top, result.layers), flatten(top, layers))
      assert.equal(layers[0].pixels[0], 1)
    },
  )
}
