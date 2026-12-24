import type { Rect } from './clipboard.ts'
import { pixel, width, type Screen } from './sam.ts'
import { transparent } from './layers.ts'

export const handles = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const

// The opposite corner or edge stays fixed. Project diagonal drags in
// display coordinates so half-width Mode 3 pixels feel like square ones.
export function resizeRect(
  rect: Rect,
  dx: number,
  dy: number,
  deltaX: number,
  deltaY: number,
  screenWidth: number,
  scaleX: number,
  scaleY: number,
): Rect {
  const maxW = dx < 0 ? rect.x + rect.w : screenWidth - rect.x
  const maxH = dy < 0 ? rect.y + rect.h : 192 - rect.y
  let w = rect.w,
    h = rect.h
  if (dx && dy) {
    const vx = dx * w * scaleX,
      vy = dy * h * scaleY
    const factor = Math.min(
      maxW / w,
      maxH / h,
      Math.max(
        1 / Math.max(w, h),
        1 + (deltaX * vx + deltaY * vy) / (vx * vx + vy * vy),
      ),
    )
    w = Math.max(1, Math.round(w * factor))
    h = Math.max(1, Math.round(h * factor))
  } else if (dx) {
    w = Math.max(1, Math.min(maxW, w + Math.round((dx * deltaX) / scaleX)))
  } else {
    h = Math.max(1, Math.min(maxH, h + Math.round((dy * deltaY) / scaleY)))
  }
  return {
    x: rect.x + (dx < 0 ? rect.w - w : 0),
    y: rect.y + (dy < 0 ? rect.h - h : 0),
    w,
    h,
  }
}
export type Lifted = {
  screen: Screen
  rect: Rect
  background: number
  overlay?: Uint8Array
}

export function sameRect(a: Rect, b: Rect) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
}

// Sample the original pixels at destination pixel centers on every drag.
export function transformSelection(source: Lifted, dest: Rect): Screen {
  const { screen, rect, background, overlay } = source
  const result = structuredClone(screen)
  const stride = overlay ? rect.w : width(screen.mode)
  const offset = overlay ? 0 : rect.y * stride + rect.x
  const pixels = overlay ?? screen.pixels
  if (!overlay) {
    if (sameRect(rect, dest)) return result
    for (let j = 0; j < rect.h; j++)
      for (let i = 0; i < rect.w; i++)
        pixel(result, rect.x + i, rect.y + j, background)
  }
  for (let j = 0; j < dest.h; j++) {
    const row = offset + Math.floor(((j + 0.5) * rect.h) / dest.h) * stride
    for (let i = 0; i < dest.w; i++) {
      const v = pixels[row + Math.floor(((i + 0.5) * rect.w) / dest.w)]
      if (v !== transparent) pixel(result, dest.x + i, dest.y + j, v)
    }
  }
  return result
}

// Reconstruct the floating pixels separately from the area they cover.
// This also handles a selection moved over other artwork or resized.
export function splitSelection(source: Lifted, dest: Rect) {
  const { screen, rect, background, overlay } = source
  const remaining = structuredClone(screen)
  if (!overlay) {
    for (let j = 0; j < rect.h; j++)
      for (let i = 0; i < rect.w; i++)
        pixel(remaining, rect.x + i, rect.y + j, background)
  }
  const empty = {
    ...screen,
    pixels: new Uint8Array(screen.pixels.length).fill(transparent),
  }
  const data = overlay ?? new Uint8Array(rect.w * rect.h)
  if (!overlay) {
    const stride = width(screen.mode)
    for (let j = 0; j < rect.h; j++) {
      const offset = (rect.y + j) * stride + rect.x
      data.set(screen.pixels.subarray(offset, offset + rect.w), j * rect.w)
    }
  }
  const promoted = transformSelection(
    { screen: empty, rect, background: transparent, overlay: data },
    dest,
  )
  return { remaining, promoted }
}
