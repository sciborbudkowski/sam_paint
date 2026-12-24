import { blank, line, pixel } from './sam.ts'
export function dusk() {
  const s = blank(4)
  let seed = 812
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647
    return Math.floor((seed / 2147483647) * n)
  }
  function box(x: number, y: number, w: number, h: number, c: number) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) pixel(s, i, j, c)
  }
  function stroke(x: number, y: number, u: number, v: number, c: number) {
    line({ x, y }, { x: u, y: v }, (i, j) => pixel(s, i, j, c))
  }
  const cx = 151
  for (let y = 0; y < 123; y++) {
    const c = y < 19 ? 3 : y < 38 ? 4 : y < 57 ? 5 : y < 73 ? 6 : y < 91 ? 7 : 8
    box(0, y, 256, 1, c)
    if ([19, 38, 57, 73, 91].includes(y))
      for (let i = 0; i < 24; i++) box(rand(256), y - rand(3), rand(17), 1, c)
  }
  for (let i = 0; i < 68; i++) box(rand(256), rand(48), 1, 1, rand(2) ? 5 : 9)
  for (const [x, y] of [
    [49, 23],
    [190, 14],
    [97, 37],
    [227, 40],
  ]) {
    box(x - 1, y, 3, 1, 9)
    box(x, y - 1, 1, 3, 9)
    pixel(s, x, y, 10)
  }
  for (let y = -26; y <= 26; y++) {
    const r = Math.round(Math.sqrt(676 - y * y))
    box(cx - r, 77 + y, 2 * r + 1, 1, 9)
  }
  for (const [x, y, w, c] of [
    [8, 51, 68, 4],
    [207, 55, 49, 4],
    [12, 73, 91, 5],
    [233, 69, 48, 5],
    [101, 63, 22, 6],
    [185, 82, 33, 7],
    [120, 86, 24, 7],
    [32, 33, 31, 3],
  ]) {
    for (let i = 0; i < w; i++) {
      const h =
        Math.floor(
          (1 - Math.abs(i / w - 0.5) * 2) *
            (w / 5) *
            (1 + 0.4 * Math.sin(i * 0.32)),
        ) + rand(2)
      box(x + i - w, y - h, 2, h + 1, c)
    }
    box(x - w - 12, y, w * 2 + 24, 1, c)
    for (let i = 0; i < 10; i++)
      box(x - w + rand(2 * w), y + rand(5), rand(w), 1, c + 1)
  }
  function ridge(points: number[], base: number, c: number, lit: number) {
    let noise = 0
    for (let k = 2; k < points.length; k += 2) {
      const [x, y, u, v] = points.slice(k - 2, k + 2)
      for (let i = x; i < u; i++) {
        noise = Math.max(-2, Math.min(2, noise + rand(3) - 1))
        const top = Math.round(y + ((v - y) * (i - x)) / (u - x)) + noise
        box(i, top, 1, base - top, c)
        if ((v - y) * (i - cx) < 0)
          box(
            i,
            top,
            1,
            Math.min(
              base - top,
              rand(3) +
                Math.floor((i < x + (u - x) / 2 ? i - x : u - i) * 0.54),
            ),
            lit,
          )
      }
    }
  }
  ridge(
    [
      0, 72, 48, 94, 83, 76, 108, 97, 128, 88, 154, 105, 185, 90, 202, 94, 235,
      71, 256, 80,
    ],
    125,
    5,
    6,
  )
  ridge(
    [
      0, 63, 24, 79, 41, 73, 91, 107, 110, 101, 145, 116, 169, 110, 194, 98,
      208, 101, 236, 80, 256, 71,
    ],
    125,
    3,
    4,
  )
  ridge(
    [0, 83, 32, 104, 75, 108, 128, 121, 161, 123, 199, 111, 225, 104, 256, 85],
    126,
    2,
    2,
  )
  for (let y = 125; y < 192; y++) {
    box(0, y, 256, 1, y < 137 ? 5 : y < 153 ? 3 : 2)
    for (let i = 0; i < 17; i++) box(rand(256), y, rand(16), 1, y < 139 ? 6 : 3)
    for (let i = 0; i < 6; i++)
      box(cx + rand(65) - 36, y, rand(13), 1, y < 151 ? 7 : 5)
    const r = 6 + rand(15)
    box(cx - r + rand(10), y, r * 2 - rand(8), 1, y < 145 ? 9 : y < 162 ? 8 : 6)
  }
  function pine(x: number, y: number, h: number, c: number) {
    box(x, y - h, 1, h, c)
    for (let i = 2; i < h * 0.9; i++) {
      const w = Math.floor(i * (0.12 + (i % 6) / 60))
      box(x - w, y - h + i, w * 2 + 1, 1, c)
      if (w) box(x - w - rand(3), y - h + i + 1, 2 * w + rand(3), 1, c)
    }
  }
  for (let x = 0; x < 256; x++) {
    const d = Math.abs(x - cx)
    if (d > 45) pine(x, 128, Math.floor((d - 45) * (0.1 + rand(12) / 100)), 1)
  }
  ridge([0, 111, 70, 126, 116, 133, 120, 143], 143, 1, 1)
  for (let y = 129; y < 164; y++)
    box(0, y, Math.min(116, Math.round((164 - y) * 4)) + rand(5), 1, 1)
  for (let y = 125; y < 149; y++)
    box(202 + Math.abs(y - 137) * 4 + rand(7), y, 65, 1, 1)
  // Fire lookout
  for (let x = 28; x <= 87; x++) {
    const y = 136 + Math.floor(Math.abs(65 - x) / 6) + rand(3)
    box(x, y, 1, 192 - y, 0)
  }
  for (const x of [57, 74]) stroke(x, 90, x + (x === 57 ? -5 : 5), 142, 0)
  for (let i = 0; i < 3; i++) {
    stroke(56 - i, 94 + i * 13, 76 + i, 107 + i * 13, 0)
    stroke(75 + i, 94 + i * 13, 55 - i, 107 + i * 13, 0)
  }
  box(49, 92, 34, 3, 0)
  box(54, 80, 24, 12, 0)
  box(56, 82, 20, 6, 8)
  for (let i = 56; i < 76; i += 5) {
    box(i, 82, 1, 6, 0)
    box(i + 1, 82, 3, 3, 9)
  }
  for (let i = 0; i < 8; i++) box(50 + i * 2, 80 - i, 32 - i * 4, 1, 0)
  box(70, 66, 1, 12, 0)
  box(69, 68, 3, 1, 0)
  box(49, 88, 34, 1, 0)
  for (let i = 49; i < 84; i += 4) box(i, 88, 1, 5, 0)
  for (let x = 0; x < 256; x++) {
    const y = Math.floor(
      x < 106 ? 123 + x * 0.65 + rand(4) : 185 - (x - 184) * 0.76 + rand(4),
    )
    if (x < 106 || x > 184) {
      box(x, y, 1, 192 - y, 0)
      if (!rand(3)) pine(x, y + 3, rand(22) + 4, 0)
    }
  }
  for (const [x, y, h] of [
    [5, 150, 108],
    [26, 147, 72],
    [39, 158, 56],
    [88, 185, 61],
    [211, 178, 51],
    [228, 168, 75],
    [248, 159, 102],
    [191, 187, 27],
  ])
    pine(x, y, h, 0)
  for (const [x, y, r] of [
    [104, 55, 5],
    [116, 51, 3],
    [111, 61, 3],
    [184, 65, 4],
    [194, 61, 2],
  ]) {
    stroke(x - r, y - 2, x, y, 1)
    stroke(x, y, x + r, y - 2, 1)
  }
  return s
}
