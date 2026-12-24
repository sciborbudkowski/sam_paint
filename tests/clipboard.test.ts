import test from 'node:test'
import assert from 'node:assert/strict'
import { fitLength, scaledSize, bitmap } from '../src/clipboard.ts'
import { blank } from '../src/sam.ts'

test('Dopasowanie chroni dolną i prawą krawędź, również w Mode 3', () => {
  for (const [width, height, screen, w, h] of [
    [120, 480, 256, 48, 192],
    [640, 480, 256, 256, 192],
    [1920, 1080, 256, 256, 144],
    [2048, 512, 512, 512, 128],
    [1, 4000, 512, 1, 192],
    [4000, 1, 256, 256, 1],
  ]) {
    const img = { width, height }
    assert.deepEqual(scaledSize(img, fitLength(img, screen)), { w, h })
  }
})

test('Każda zmiana rozmiaru pobiera cały oryginał i zachowuje przezroczystość', (t) => {
  const img = { width: 512, height: 1024 } as ImageBitmap
  const ctx = {
    imageSmoothingEnabled: true,
    drawImage(...args: unknown[]) {
      calls.push(args)
    },
    getImageData(_x: number, _y: number, w: number, h: number) {
      const data = new Uint8ClampedArray(w * h * 4)
      data.fill(255, -4)
      return { data }
    },
  }
  const calls: unknown[][] = []
  const canvas = { getContext: () => ctx }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => canvas },
  })
  t.after(() => Reflect.deleteProperty(globalThis, 'document'))
  const screen = blank(4)
  for (const length of [192, 60, 192]) {
    const result = bitmap(img, screen, length)
    assert.deepEqual(calls.at(-1), [img, 0, 0, length / 2, length])
    assert.equal(result.pixels[0], 255)
    assert.equal(result.pixels.at(-1), 10)
  }
  assert.equal(ctx.imageSmoothingEnabled, false)
})
