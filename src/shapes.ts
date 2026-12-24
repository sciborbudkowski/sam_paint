import { line, type Point } from './sam.ts'

export const shapes = ['Prostokąt', 'Elipsa'] as const
export type Shape = (typeof shapes)[number]
export function outline(
  start: Point,
  end: Point,
  shape: Shape,
  locked: boolean,
  width: number,
  put: (x: number, y: number) => void,
) {
  let { x, y } = end
  if (locked) {
    const ratio = width / 256
    const sx = x < start.x ? -1 : 1,
      sy = y < start.y ? -1 : 1
    const side = Math.min(
      Math.max(
        Math.ceil((Math.abs(x - start.x) + 1) / ratio),
        Math.abs(y - start.y) + 1,
      ),
      Math.floor((sx > 0 ? width - start.x : start.x + 1) / ratio),
      sy > 0 ? 192 - start.y : start.y + 1,
    )
    if (!side) {
      put(start.x, start.y)
      return
    }
    x = start.x + sx * (side * ratio - 1)
    y = start.y + sy * (side - 1)
  }
  const a = { x: start.x, y },
    b = { x, y: start.y },
    corner = { x, y }
  if (shape === 'Prostokąt' || x === start.x || y === start.y) {
    line(start, a, put)
    line(a, corner, put)
    line(corner, b, put)
    line(b, start, put)
    return
  }
  const rx = Math.abs(x - start.x) / 2,
    ry = Math.abs(y - start.y) / 2
  const cx = (x + start.x) / 2,
    cy = (y + start.y) / 2
  // Sample both axes so even very flat ellipses have a continuous outline.
  for (let i = Math.min(x, start.x); i <= cx; i++) {
    const j = Math.round(
      cy - ry * Math.sqrt(Math.max(0, 1 - ((i - cx) / rx) ** 2)),
    )
    reflect(i, j)
  }
  for (let j = Math.min(y, start.y); j <= cy; j++) {
    const i = Math.round(
      cx - rx * Math.sqrt(Math.max(0, 1 - ((j - cy) / ry) ** 2)),
    )
    reflect(i, j)
  }
  function reflect(i: number, j: number) {
    put(i, j)
    put(2 * cx - i, j)
    put(i, 2 * cy - j)
    put(2 * cx - i, 2 * cy - j)
  }
}
