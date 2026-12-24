<script lang="ts">
  import Language from './Language.svelte'
  import { tr } from './i18n.ts'
  import TextEditor from './TextEditor.svelte'
  import Icon from './Icon.svelte'
  import { dusk } from './example.ts'
  import {
    type Screen,
    type Point,
    type Mode,
    blank,
    css,
    width,
    pixel,
    fill,
    line,
    encode,
    decode,
    master,
  } from './sam.ts'
  import {
    render,
    crop,
    readClipboard,
    bitmap,
    fitLength,
    scaledSize,
    type Rect,
  } from './clipboard.ts'
  import MenuBar from './MenuBar.svelte'
  import { outline, shapes } from './shapes.ts'
  import { applyEffect, filter } from './effects.ts'
  import Layers from './Layers.svelte'
  import {
    type Layer,
    type LayerAction,
    background,
    flatten,
    mergeLayers,
    transparent,
    decodeProject,
    encodeProject,
  } from './layers.ts'
  import {
    handles,
    resizeRect,
    sameRect,
    transformSelection,
    splitSelection,
    type Lifted,
  } from './selection.ts'
  import './style.css'
  const tools = [
    'Ołówek',
    'Gumka',
    'Spray',
    'Linia',
    'Wielokąt',
    ...shapes,
    'Wiadro',
    'Pipeta',
    'Zaznaczenie',
    'Tekst',
    'Rozmycie',
  ]
  const keys = 'PESLWROFIMTB'
  let ctrlPicker: 'idle' | 'ready' | 'sampled' = 'idle'
  $: picking = ctrlPicker === 'ready'
  $: activeTool = picking ? 'Pipeta' : tool
  let tool = tools[0],
    size = 1,
    radius = 6,
    ink = 9,
    paper = 0
  let blurSize = 7
  let smoothing: ReturnType<typeof filter> | null = null
  $: shape = shapes.find((t) => t === tool)
  let s = dusk(),
    name = 'Zmierzch'
  let revision = 0,
    nextRevision = 0
  // Each document keeps its own save point, also when restored via Undo.
  let documentState = { saved: 0 }
  $: dirty = revision !== documentState.saved
  let modeDialog: HTMLDialogElement
  let nextMode: Mode = 4
  function requestMode(mode: Mode) {
    if (mode === s.mode) return
    if (!dirty && !base) {
      replace(blank(mode))
      return
    }
    nextMode = mode
    modeDialog.showModal()
  }
  // s is the working copy of the active layer. Other pixel buffers stay immutable.
  let stack: Layer[] = [background(s)]
  let active = 0
  let extension = '.scraw'
  function withActive(layers: Layer[], index: number, screen: Screen) {
    return layers.map((l, i) =>
      i === index ? { ...l, pixels: screen.pixels } : l,
    )
  }
  $: layers = withActive(stack, active, s)
  $: composite = flatten(s, layers)
  $: clearColor = stack[active].background ? paper : transparent
  function editable() {
    if (stack[active].visible) return true
    note('Warstwa jest ukryta. Kliknij ikonę oka, aby ją pokazać.')
    return false
  }
  function newLayer(pixels: Uint8Array): Layer {
    let n = 1
    while (stack.some((l) => l.name === $tr('Warstwa') + ' ' + n)) n++
    return {
      name: $tr('Warstwa') + ' ' + n,
      visible: true,
      background: false,
      pixels,
    }
  }
  function insertAbove(lower: Screen, upper: Screen) {
    const next = withActive(stack, active, lower)
    next.splice(active + 1, 0, newLayer(upper.pixels))
    stack = next
    active++
    s = upper
  }
  $: canPromote = !!selection && !base && !drag && stack[active].visible
  $: canMergeDown =
    !base && active > 0 && stack[active].visible && stack[active - 1].visible
  $: canMergeVisible = !base && stack.filter((l) => l.visible).length > 1
  function promote() {
    if (!canPromote || !selection) return
    const rect = selection
    const { remaining, promoted } = splitSelection(
      lifted ?? { screen: s, rect, background: clearColor },
      rect,
    )
    remember()
    reset()
    insertAbove(remaining, promoted)
    selection = rect
    tool = 'Zaznaczenie'
  }
  function merge(allVisible: boolean) {
    if (base) return
    const result = mergeLayers(
      s,
      withActive(stack, active, s),
      active,
      allVisible,
    )
    if (!result) return
    remember()
    reset()
    stack = result.layers
    active = result.active
    s = { ...s, pixels: stack[active].pixels.slice() }
  }
  function changeLayer(action: LayerAction, index: number) {
    if (action === 'select' && index === active) return
    if (base) {
      note('Najpierw zatwierdź lub anuluj operację')
      return
    }
    const next = withActive(stack, active, s)
    const item = next[index]
    let title = ''
    if (action === 'rename') {
      title =
        window
          .prompt(
            $tr('Nazwa warstwy'),
            item.background && item.name === 'Tło' ? $tr('Tło') : item.name,
          )
          ?.trim() ?? ''
      if (!title || title === item.name) return
    }
    if (action !== 'select') remember()
    reset()
    if (action === 'add' || action === 'duplicate') {
      const layer = newLayer(
        action === 'duplicate'
          ? item.pixels.slice()
          : new Uint8Array(s.pixels.length).fill(transparent),
      )
      if (action === 'duplicate')
        layer.name =
          (item.background && item.name === 'Tło' ? $tr('Tło') : item.name) +
          ' — ' +
          $tr('kopia')
      next.splice(index + 1, 0, layer)
      active = index + 1
    } else if (action === 'delete') {
      next.splice(index, 1)
      active = Math.min(index, next.length - 1)
    } else if (action === 'visibility') {
      next[index] = { ...item, visible: !item.visible }
    } else if (action === 'rename') {
      next[index] = { ...item, name: title }
    } else if (action === 'select') active = index
    else {
      const target = index + (action === 'up' ? 1 : -1)
      next.splice(index, 1)
      next.splice(target, 0, item)
      active = target
    }
    stack = next
    s = { ...s, pixels: stack[active].pixels.slice() }
  }
  let canvas: HTMLCanvasElement,
    preview: HTMLCanvasElement,
    file: HTMLInputElement,
    dialog: HTMLDialogElement
  let areaW = 0,
    areaH = 0,
    zoom = 0,
    grid = false,
    editing = 0
  let pos: Point | null = null,
    selection: Rect | null = null,
    clip: Blob | undefined
  let drag: Point | null = null,
    last: Point,
    paint = 0,
    timer: number,
    notice = '',
    timeout: number
  let polygon: Point[] = [],
    base: Screen | null = null
  let pending: ReturnType<typeof bitmap> | null = null
  let original: ImageBitmap | null = null
  let shiftHeld = false
  let pasteRatio: { width: number; height: number } | null = null
  let resizeStart: {
    rect: Rect
    x: number
    y: number
    dx: number
    dy: number
    previous: ReturnType<typeof bitmap> | null
    ratio: { width: number; height: number } | null
  } | null = null
  $: maxLength = original ? fitLength(pasteRatio ?? original, w) : 1
  $: lengthPx = pending ? Math.max(pending.w, pending.h) : 1
  function resize(length: number) {
    if (!original || !base || !selection) return
    length = Math.max(1, Math.min(maxLength, Math.round(length)))
    if (length === lengthPx) return
    pending = bitmap(original, base, scaledSize(pasteRatio ?? original, length))
    place(selection.x, selection.y)
  }
  function beginResize(e: PointerEvent, dx: number, dy: number) {
    if (!selection || !e.isPrimary || e.button !== 0 || !editable()) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    resizeStart = {
      rect: selection,
      x: e.clientX,
      y: e.clientY,
      dx,
      dy,
      previous: pending,
      ratio: pasteRatio,
    }
    if (!pending) {
      moveStart = selection
      base = s
    }
  }
  function dragResize(e: PointerEvent) {
    if (!resizeStart || !selection || !e.isPrimary) return
    const { rect, x, y, dx, dy } = resizeStart
    const bounds = canvas.getBoundingClientRect()
    const dest = resizeRect(
      rect,
      dx,
      dy,
      e.clientX - x,
      e.clientY - y,
      w,
      bounds.width / w,
      bounds.height / 192,
    )
    if (sameRect(selection, dest)) return
    if (original && base) {
      if (!dx || !dy) pasteRatio = { width: dest.w, height: dest.h }
      pending = bitmap(original, base, dest)
      place(dest.x, dest.y)
    } else transform(dest)
  }
  function endResize(cancel = false) {
    if (!resizeStart) return
    if (cancel) {
      selection = resizeStart.rect
      pending = resizeStart.previous
      pasteRatio = resizeStart.ratio
      if (pending) place(selection.x, selection.y)
    }
    endMove()
    resizeStart = null
  }
  let editor: TextEditor
  let textOrigin: Point = { x: 0, y: 0 }
  let textPending = false
  function insertText(data: NonNullable<typeof pending>) {
    const target = selection ?? textOrigin
    if (!base) base = s
    pending = data
    textPending = true
    place(target.x, target.y)
  }
  $: if (textPending) recolor(ink)
  function recolor(color: number) {
    if (selection && pending) {
      place(selection.x, selection.y, color)
    }
  }
  let moving: Point | null = null
  let moveStart: Rect | null = null
  let lifted: Lifted | null = null
  $: w = width(s.mode)
  $: scale =
    zoom ||
    Math.max(
      0.5,
      Math.min(
        8,
        Math.floor(Math.min((areaW - 48) / 256, (areaH - 48) / 192) * 4) / 4,
      ),
    )
  $: if (canvas && preview) {
    render(canvas, composite)
    render(preview, composite)
  }
  $: brush = tool === 'Spray' ? radius : tool === 'Rozmycie' ? blurSize : size
  $: hint =
    resizeStart && selection
      ? selection.w + ' × ' + selection.h + ' px'
      : shiftHeld && selection && !textPending && !picking
        ? 'Narożnik zachowuje proporcje · Bok zmienia jeden wymiar'
        : picking
          ? 'Pipeta · LPM pobiera kolor · PPM pobiera tło'
          : shape && !pending
            ? 'Przeciągnij, aby narysować · Shift utrzymuje proporcje 1:1'
            : tool === 'Rozmycie' && !pending
              ? 'Przeciągnij, aby wygładzić piksele'
              : textPending
                ? 'Przeciągnij napis · Enter zatwierdza · Esc anuluje'
                : tool === 'Tekst' && !pending
                  ? 'Kliknij na płótnie, aby wstawić tekst'
                  : pending
                    ? 'Przeciągnij obraz lub jego narożnik · Enter zatwierdza · Esc anuluje'
                    : polygon.length
                      ? 'Klikaj wierzchołki · Enter zamyka · Esc anuluje'
                      : tool === 'Wielokąt'
                        ? 'Kliknij, aby dodać pierwszy wierzchołek'
                        : tool === 'Zaznaczenie'
                          ? selection && !drag
                            ? 'Przeciągnij zaznaczenie · Shift skaluje · Ctrl+D odznacza'
                            : 'Przeciągnij, aby zaznaczyć fragment'
                          : s.mode === 2
                            ? 'Dwa kolory na każde 8 × 1 px'
                            : 'LPM rysuje · PPM używa tła'
  function note(t: string) {
    notice = t
    clearTimeout(timeout)
    timeout = window.setTimeout(() => (notice = ''), 3200)
  }
  function snapshot(screen = s, selectionOnly = false) {
    const rect = pending ? null : (moveStart ?? selection)
    return {
      screen: structuredClone(screen),
      selectionOnly,
      revision,
      documentState,
      stack,
      active,
      extension,
      name,
      ink,
      paper,
      rect,
      lifted: rect ? lifted : null,
    }
  }
  type State = ReturnType<typeof snapshot>
  let beforePaste: State | null = null
  let past: State[] = [],
    future: State[] = []
  function remember(screen = s, selectionOnly = false) {
    record(snapshot(screen, selectionOnly))
  }
  function record(state: State) {
    past = [...past.slice(-59), state]
    future = []
    if (!state.selectionOnly) revision = ++nextRevision
  }
  function reset() {
    if (beforePaste) {
      stack = beforePaste.stack
      active = beforePaste.active
      s = beforePaste.screen
      beforePaste = null
    } else if (base) s = base
    base = null
    smoothing = null
    polygon = []
    original?.close()
    original = null
    pasteRatio = null
    resizeStart = null
    pending = null
    textPending = false
    drag = null
    moving = null
    moveStart = null
    lifted = null
    selection = null
    clearInterval(timer)
  }
  function cancelOperation() {
    const previous = beforePaste
    reset()
    if (previous) {
      selection = previous.rect
      lifted = previous.lifted
    }
  }
  function history(back = true) {
    if (base) {
      cancelOperation()
      return
    }
    const historyStack = back ? past : future,
      entry = historyStack.at(-1)
    if (!entry) return
    const current = snapshot(s, entry.selectionOnly)
    reset()
    if (back) {
      future = [...future, current]
      past = past.slice(0, -1)
    } else {
      past = [...past, current]
      future = future.slice(0, -1)
    }
    selection = entry.rect
    lifted = entry.lifted
    if (selection) tool = 'Zaznaczenie'
    stack = entry.stack
    active = entry.active
    extension = entry.extension
    s = entry.screen
    if (!entry.selectionOnly) {
      name = entry.name
      ink = entry.ink
      paper = entry.paper
      revision = entry.revision
      documentState = entry.documentState
    }
    pos = null
  }
  function replace(screen: Screen, title = $tr('Bez nazwy')) {
    reset()
    remember()
    s = screen
    stack = [background(screen)]
    active = 0
    extension = '.scraw'
    name = title
    ink = s.mode === 3 ? 3 : 10
    paper = 0
    documentState = { saved: revision }
    pos = null
    zoom = 0
  }
  function choose(t: string) {
    reset()
    tool = t
  }
  function palette(i: number) {
    reset()
    editing = i
    dialog.showModal()
  }
  function swap() {
    ;[ink, paper] = [paper, ink]
  }
  function zoomBy(n: number) {
    zoom = Math.max(
      0.5,
      Math.min(20, n > 0 ? Math.floor(scale) + 1 : Math.ceil(scale) - 1),
    )
  }
  function stamp(x: number, y: number) {
    const columns = shape && w === 512 ? 2 * size - 1 : size
    const left = x - Math.floor(columns / 2),
      top = y - Math.floor(size / 2)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < columns; i++) pixel(s, left + i, top + j, paint)
  }
  function spray() {
    for (let i = 0; i < radius; i++) {
      const t = Math.random() * 2 * Math.PI,
        r = Math.sqrt(Math.random()) * radius
      pixel(
        s,
        last.x + Math.round(Math.cos(t) * r),
        last.y + Math.round(Math.sin(t) * r),
        paint,
      )
    }
    s = s
  }
  function drawShape(p: Point, locked: boolean) {
    if (!base || !drag || !shape) return
    s = structuredClone(base)
    outline(drag, p, shape, locked, w, stamp)
  }
  function soften(x: number, y: number) {
    const ratio = w / 256
    for (let j = 0; j < blurSize; j++)
      for (let i = 0; i < blurSize * ratio; i++) {
        const dx = i - Math.floor((blurSize * ratio) / 2),
          dy = j - Math.floor(blurSize / 2)
        if (
          ((i - (blurSize * ratio - 1) / 2) / ratio) ** 2 +
            (j - (blurSize - 1) / 2) ** 2 <=
          (blurSize / 2) ** 2
        )
          smoothing?.cover(s, x + dx, y + dy)
      }
  }
  function effect(kind: 'negative' | 'blur') {
    if (base || !editable()) return
    remember()
    const result = applyEffect(s, kind, selection, stack.length === 1)
    if (selection && lifted) {
      const rect = selection
      const overlay = new Uint8Array(rect.w * rect.h)
      for (let j = 0; j < rect.h; j++) {
        const offset = (rect.y + j) * w + rect.x
        overlay.set(result.pixels.subarray(offset, offset + rect.w), j * rect.w)
      }
      const screen = structuredClone(lifted.screen)
      if (!lifted.overlay) {
        for (let j = 0; j < lifted.rect.h; j++)
          for (let i = 0; i < lifted.rect.w; i++)
            pixel(
              screen,
              lifted.rect.x + i,
              lifted.rect.y + j,
              lifted.background,
            )
      }
      screen.palette = result.palette.slice()
      lifted = { ...lifted, screen, rect, overlay }
    }
    s = result
  }
  function selectAll() {
    choose('Zaznaczenie')
    selection = { x: 0, y: 0, w, h: 192 }
  }
  function drawPoly(p: Point) {
    s = structuredClone(base!)
    polygon.forEach((v, i) => line(v, polygon[i + 1] || p, stamp))
    s = s
  }
  function finish() {
    if (!base) return
    if (polygon.length) drawPoly(polygon[0])
    if (beforePaste) {
      record(beforePaste)
      beforePaste = null
    } else remember(base)
    base = null
    reset()
  }
  function location(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    return {
      x: Math.max(
        0,
        Math.min(w - 1, Math.floor(((e.clientX - r.left) * w) / r.width)),
      ),
      y: Math.max(
        0,
        Math.min(191, Math.floor(((e.clientY - r.top) * 192) / r.height)),
      ),
    }
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button === 1) return
    canvas.setPointerCapture(e.pointerId)
    const p = location(e)
    pos = p
    const temporary = picking || (e.ctrlKey && ctrlPicker === 'idle')
    if (temporary || (!selection && (tool === 'Pipeta' || e.altKey))) {
      // Ignore the rubber-band edge while sampling an unfinished polygon.
      const source =
        polygon.length && base
          ? flatten(base, withActive(stack, active, base))
          : composite
      const i = source.pixels[p.y * w + p.x]
      if (e.button === 2) paper = i
      else ink = i
      if (temporary) ctrlPicker = 'sampled'
      return
    }
    if (!editable()) return
    if (selection && !pending) {
      moveStart = selection
      base = s
      moving = { x: p.x - selection.x, y: p.y - selection.y }
      return
    }
    if (pending && selection) {
      if (
        p.x >= selection.x &&
        p.x < selection.x + selection.w &&
        p.y >= selection.y &&
        p.y < selection.y + selection.h
      )
        moving = { x: p.x - selection.x, y: p.y - selection.y }
      else finish()
      return
    }
    selection = null
    if (tool === 'Tekst') {
      textOrigin = p
      editor.show()
      return
    }
    if (!polygon.length)
      paint = tool === 'Gumka' ? clearColor : e.button === 2 ? paper : ink
    if (tool === 'Wielokąt') {
      if (
        polygon.length >= 3 &&
        Math.hypot(p.x - polygon[0].x, p.y - polygon[0].y) < 3
      ) {
        finish()
        return
      }
      if (!base) base = structuredClone(s)
      polygon = [...polygon, p]
      drawPoly(p)
      return
    }
    if (tool === 'Wiadro') {
      remember()
      fill(s, p, paint)
      s = s
      return
    }
    drag = last = p
    if (tool === 'Zaznaczenie') {
      selection = { ...p, w: 1, h: 1 }
      return
    }
    base = structuredClone(s)
    if (shape) drawShape(p, e.shiftKey)
    else if (tool === 'Rozmycie') {
      smoothing = filter(base, 'blur')
      soften(p.x, p.y)
      smoothing.flush(s)
      s = s
    } else if (tool === 'Spray') {
      spray()
      timer = window.setInterval(spray, 45)
    } else {
      stamp(p.x, p.y)
      s = s
    }
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return
    const p = location(e)
    pos = p
    if (moving) {
      const x = p.x - moving.x,
        y = p.y - moving.y
      if (pending) place(x, y)
      else moveSelection(x, y)
      return
    }
    if (polygon.length) {
      if (picking) return
      drawPoly(p)
      return
    }
    if (!drag) return
    if (tool === 'Zaznaczenie') {
      selection = {
        x: Math.min(drag.x, p.x),
        y: Math.min(drag.y, p.y),
        w: Math.abs(drag.x - p.x) + 1,
        h: Math.abs(drag.y - p.y) + 1,
      }
    } else if (shape) drawShape(p, e.shiftKey)
    else if (smoothing) {
      line(last, p, soften)
      smoothing.flush(s)
    } else if (tool === 'Linia') {
      s = structuredClone(base!)
      line(drag, p, stamp)
    } else if (tool === 'Spray') {
      last = p
      spray()
    } else line(last, p, stamp)
    last = p
    s = s
  }
  function up(e: PointerEvent) {
    if (!e.isPrimary) return
    if (drag || moving) move(e)
    endMove()
    moving = null
    if (drag && base) finish()
    drag = null
    clearInterval(timer)
  }
  function center(axis: 'vertical' | 'horizontal' | 'both') {
    if (!selection || drag || !editable()) return
    const rect = selection
    const x = axis === 'vertical' ? rect.x : Math.floor((w - rect.w) / 2)
    const y = axis === 'horizontal' ? rect.y : Math.floor((192 - rect.h) / 2)
    if (x === rect.x && y === rect.y) return
    if (pending) {
      place(x, y)
      return
    }
    remember()
    moveSelection(x, y)
  }
  function endMove() {
    if (moveStart && base && selection) {
      if (!sameRect(moveStart, selection)) remember(base)
      else s = base
      moveStart = null
      base = null
    }
  }
  function deselect() {
    if (!selection) return
    endMove()
    if (base) {
      // Keep the committed pixels movable without retaining the full source image.
      const rect = selection
      const screen = base
      const overlay = pending?.pixels.map((v) =>
        textPending && v !== 255 ? ink : v,
      )
      finish()
      selection = rect
      if (overlay) lifted = { screen, rect, background: clearColor, overlay }
    }
    remember(s, true)
    reset()
  }
  function clearArea(rect: Rect, color: number) {
    for (let j = 0; j < rect.h; j++)
      for (let i = 0; i < rect.w; i++) pixel(s, rect.x + i, rect.y + j, color)
  }
  function moveSelection(x: number, y: number) {
    if (!selection) return
    x = Math.max(0, Math.min(w - selection.w, x))
    y = Math.max(0, Math.min(192 - selection.h, y))
    transform({ ...selection, x, y })
  }
  function transform(dest: Rect) {
    if (!selection || sameRect(dest, selection)) return
    lifted ??= { screen: s, rect: selection, background: clearColor }
    s = transformSelection(lifted, dest)
    selection = dest
  }
  function erase() {
    if (!selection || base || !editable()) return
    remember()
    if (lifted) {
      s = structuredClone(lifted.screen)
      if (!lifted.overlay) clearArea(lifted.rect, lifted.background)
    } else clearArea(selection, clearColor)
    s = s
    reset()
  }
  async function copy(cut = false) {
    if (base) return
    if (!editable()) return
    const source = document.createElement('canvas')
    render(source, s)
    const image = crop(source, selection || { x: 0, y: 0, w, h: 192 })
    if (cut) erase()
    try {
      clip = await image
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': clip }),
      ])
      note(cut ? 'Wycięto do schowka' : 'Skopiowano do schowka')
    } catch {
      note('Dostęp ograniczony · użyto schowka aplikacji')
    }
  }
  function place(x: number, y: number, color = ink) {
    if (!pending) return
    s = structuredClone(base!)
    const { w: pw, h, pixels } = pending
    x = Math.max(0, Math.min(w - pw, x))
    y = Math.max(0, Math.min(192 - h, y))
    selection = { x, y, w: pw, h }
    pixels.forEach((v, i) => {
      if (v !== 255)
        pixel(s, x + (i % pw), y + Math.floor(i / pw), textPending ? color : v)
    })
    s = s
  }
  async function paste(blob?: Blob) {
    try {
      const source = blob ?? (await readClipboard().catch(() => clip))
      if (!source) throw Error()
      const current = s
      const img = await createImageBitmap(source)
      if (s !== current) {
        img.close()
        return
      }
      const length = Math.min(
        Math.max(img.width, img.height),
        fitLength(img, w),
      )
      let data
      try {
        data = bitmap(img, current, length)
      } catch (error) {
        img.close()
        throw error
      }
      const target = selection
      if (base) finish()
      beforePaste = snapshot()
      // The layer is provisional until the user commits the paste.
      selection = null
      lifted = null
      const blankLayer = {
        ...s,
        pixels: new Uint8Array(s.pixels.length).fill(transparent),
      }
      insertAbove(s, blankLayer)
      base = blankLayer
      original = img
      pending = data
      place(target?.x ?? 0, target?.y ?? 0)
    } catch {
      note('Brak obrazu · spróbuj Ctrl+V')
    }
  }
  function onPaste(e: ClipboardEvent) {
    const image = Array.from(e.clipboardData?.files || []).find((f) =>
      f.type.startsWith('image/'),
    )
    if (!modeDialog.open && !dialog.open && !editor.isOpen()) {
      e.preventDefault()
      paste(image)
    }
  }
  function save(project = false) {
    if (base) finish()
    const a = document.createElement('a')
    const current = withActive(stack, active, s)
    const payload = project
      ? encodeProject(s, current, active)
      : encode(flatten(s, current))
    a.href = URL.createObjectURL(new Blob([payload]))
    a.download = name + (project ? '.scproj' : '.scraw')
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    if (project) extension = '.scproj'
    if (
      project ||
      (stack.length === 1 && stack[0].background && stack[0].visible)
    )
      documentState.saved = revision
    else
      note(
        'Zapisano widoczne warstwy. Zachowaj projekt przez Plik → Zapisz projekt.',
      )
  }
  async function openFile() {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (/\.scproj$/i.test(f.name)) {
        const project = decodeProject(await f.text())
        replace(project.screen, f.name.replace(/\.scproj$/i, ''))
        stack = project.layers
        active = project.active
        extension = '.scproj'
        return
      }
      if (f.size > 100000) throw Error('Plik jest za duży')
      replace(
        decode(new Uint8Array(await f.arrayBuffer())),
        f.name.replace(/\.scraw$/i, ''),
      )
    } catch (e) {
      note(
        e instanceof SyntaxError || e instanceof DOMException
          ? 'Nie udało się otworzyć pliku'
          : (e as Error).message,
      )
    }
  }
  function key(e: KeyboardEvent) {
    if (modeDialog.open || dialog.open || editor.isOpen()) return
    if (e.key === 'Control') {
      if (!e.repeat && ctrlPicker === 'idle') ctrlPicker = 'ready'
      return
    }
    if (e.key === 'Shift') shiftHeld = true
    if (resizeStart) {
      if (e.key === 'Escape') endResize(true)
      return
    }
    if (e.key === 'Shift' && drag && shape) drawShape(last, true)
    const k = e.key.toUpperCase()
    if (e.ctrlKey || e.metaKey) {
      if (k === 'D' && selection) {
        e.preventDefault()
        deselect()
        return
      }
      if (!['Z', 'Y', 'S', 'O', 'C', 'X', 'A'].includes(k)) return
      e.preventDefault()
      if (k === 'Z' || k === 'Y') history(k === 'Z' && !e.shiftKey)
      if (k === 'S') save(e.shiftKey)
      if (k === 'O') file.click()
      if (k === 'C' || k === 'X') copy(k === 'X' && !!selection)
      if (k === 'A') selectAll()
      return
    }
    if (k === 'ENTER' && base) {
      e.preventDefault()
      finish()
    }
    if (k === 'ESCAPE') {
      if (selection && !base && !drag) deselect()
      else cancelOperation()
    }
    if (k === 'DELETE') erase()
    if (k === 'G') grid = !grid
    if (k === 'X') swap()
    if (keys.includes(k)) choose(tools[keys.indexOf(k)])
    if (k === '+' || k === '-') zoomBy(k === '+' ? 1 : -1)
  }
</script>

<svelte:window
  on:keydown={key}
  on:blur={() => {
    ctrlPicker = 'idle'
    shiftHeld = false
    endResize()
  }}
  on:keyup={(e) => {
    if (e.key === 'Control' && !e.ctrlKey) ctrlPicker = 'idle'
    if (e.key === 'Shift') shiftHeld = e.shiftKey
    if (e.key === 'Shift' && drag && shape) drawShape(last, e.shiftKey)
  }}
  on:paste={onPaste}
  on:beforeunload={(e) => {
    if (dirty || base) e.preventDefault()
  }}
/>
<header>
  <div class="brand">
    <svg width="34" height="32" viewBox="0 0 34 32" aria-hidden="true"
      ><path fill="#65edc2" d="M0 26 12 4h7L7 26z" /><path
        fill="#63bafa"
        d="M10 26 22 4h7L17 26z"
      /><path fill="#ac88ff" d="M20 26 29 10l4 7-5 9z" /></svg
    >SAM <span>Paint</span>
  </div>
  <MenuBar
    groups={[
      {
        name: 'Plik',
        items: [
          { label: 'Nowy', icon: 'new', run: () => replace(blank(s.mode)) },
          {
            label: 'Otwórz…',
            icon: 'open',
            key: 'Ctrl+O',
            run: () => file.click(),
          },
          {
            label: 'Zapisz .scraw',
            icon: 'save',
            key: 'Ctrl+S',
            run: () => save(),
          },
          {
            label: 'Zapisz projekt .scproj',
            icon: 'layers',
            key: 'Ctrl+Shift+S',
            run: () => save(true),
          },
        ],
      },
      {
        name: 'Edycja',
        items: [
          {
            label: 'Cofnij',
            icon: 'undo',
            key: 'Ctrl+Z',
            disabled: !past.length && !base,
            run: () => history(),
          },
          {
            label: 'Ponów',
            icon: 'redo',
            key: 'Ctrl+Y',
            disabled: !future.length,
            run: () => history(false),
          },
          {
            label: 'Wytnij',
            icon: 'cut',
            key: 'Ctrl+X',
            disabled: !selection || !!base,
            divider: true,
            run: () => copy(true),
          },
          {
            label: 'Kopiuj',
            icon: 'copy',
            key: 'Ctrl+C',
            disabled: !!base,
            run: () => copy(),
          },
          { label: 'Wklej', icon: 'paste', key: 'Ctrl+V', run: () => paste() },
          {
            label: 'Usuń',
            icon: 'Gumka',
            key: 'Del',
            disabled: !selection || !!base,
            run: erase,
          },
          {
            label: 'Zaznacz wszystko',
            icon: 'Zaznaczenie',
            key: 'Ctrl+A',
            divider: true,
            run: selectAll,
          },
          {
            label: 'Odznacz',
            icon: 'deselect',
            key: 'Ctrl+D',
            disabled: !selection,
            run: deselect,
          },
          {
            label: 'Zaznaczenie na nową warstwę',
            icon: 'promote',
            disabled: !canPromote,
            run: promote,
          },
          {
            label: 'Scal w dół',
            icon: 'mergeDown',
            disabled: !canMergeDown,
            run: () => merge(false),
          },
          {
            label: 'Scal widoczne warstwy',
            icon: 'mergeVisible',
            disabled: !canMergeVisible,
            run: () => merge(true),
          },
          {
            label: 'Centruj w pionie',
            icon: 'centerY',
            disabled: !selection,
            divider: true,
            run: () => center('vertical'),
          },
          {
            label: 'Centruj w poziomie',
            icon: 'centerX',
            disabled: !selection,
            run: () => center('horizontal'),
          },
          {
            label: 'Centruj na ekranie',
            icon: 'centerXY',
            disabled: !selection,
            run: () => center('both'),
          },
        ],
      },
      {
        name: 'Efekty',
        items: [
          {
            label: 'Negatyw',
            icon: 'negative',
            disabled: !!base,
            run: () => effect('negative'),
          },
          {
            label: 'Rozmycie',
            icon: 'Rozmycie',
            disabled: !!base,
            run: () => effect('blur'),
          },
          {
            label: 'Pędzel rozmycia',
            icon: 'Ołówek',
            key: 'B',
            divider: true,
            disabled: !!base,
            run: () => choose('Rozmycie'),
          },
        ],
      },
    ]}
  />
  <input
    hidden
    type="file"
    accept=".scraw,.scproj"
    bind:this={file}
    on:change={openFile}
  />
  <div class="filename">
    <Icon name="image" size={16} />{name}{extension}{dirty ? ' •' : ''}
  </div>
  <Language />
</header>
<dialog
  class="mode-warning"
  bind:this={modeDialog}
  aria-labelledby="mode-title"
  aria-describedby="mode-description"
>
  <h2 id="mode-title">{$tr('Zmienić tryb ekranu?')}</h2>
  <p id="mode-description">
    {$tr('Otworzysz pusty ekran w trybie')} Mode {nextMode}. {$tr(
      'Utracisz niezapisane zmiany w bieżącym obrazie.',
    )}
  </p>
  <div>
    <button on:click={() => modeDialog.close()}>{$tr('Anuluj')}</button>
    <button
      class="primary"
      on:click={() => {
        modeDialog.close()
        replace(blank(nextMode))
      }}>{$tr('Zmień tryb')}</button
    >
  </div>
</dialog>
<main>
  <aside class="left">
    <section>
      <h2>{$tr('Tryb ekranu')}</h2>
      <div class="modes">
        {#each [2, 3, 4] as m}<button
            class:active={s.mode === m}
            title={'Mode ' + m + ' · ' + $tr('nowy ekran')}
            on:click={() => {
              requestMode(m as Mode)
            }}>{m}</button
          >{/each}
      </div>
      <div class="meta">{w} × 192 · {s.palette.length} {$tr('kol.')}</div>
    </section>
    <section class="tools">
      <h2>{$tr('Narzędzia')}</h2>
      {#each tools as t, i}
        <button
          title={$tr(t) + ' (' + keys[i] + ')'}
          class:active={activeTool === t}
          on:click={() => choose(t)}
          ><Icon name={t} size={19} /><span>{$tr(t)}</span><kbd>{keys[i]}</kbd
          ></button
        >
      {/each}
    </section>
    {#if tools.indexOf(tool) < 5 || shape || tool === 'Rozmycie'}
      <section class="brush">
        <h2>
          {$tr(tool === 'Spray' ? 'Promień' : 'Rozmiar')} <b>{brush} px</b>
        </h2>
        <input
          type="range"
          min="1"
          max="16"
          aria-label={$tr('Rozmiar')}
          value={brush}
          style={'--range:' + ((brush - 1) / 15) * 100 + '%'}
          on:input={(e) => {
            if (tool === 'Spray') radius = +e.currentTarget.value
            else if (tool === 'Rozmycie') blurSize = +e.currentTarget.value
            else size = +e.currentTarget.value
          }}
        />
      </section>
    {/if}
  </aside>
  <article>
    <nav>
      <button
        title={$tr('Cofnij') + ' (Ctrl+Z)'}
        disabled={!past.length && !base}
        on:click={() => history()}><Icon name="undo" /></button
      >
      <button
        title={$tr('Ponów') + ' (Ctrl+Y)'}
        disabled={!future.length}
        on:click={() => history(false)}><Icon name="redo" /></button
      >
      <i></i>
      <button
        title={$tr('Wytnij') + ' (Ctrl+X)'}
        disabled={!selection || !!base}
        on:click={() => copy(true)}><Icon name="cut" /></button
      >
      <button title={$tr('Kopiuj') + ' (Ctrl+C)'} on:click={() => copy()}
        ><Icon name="copy" /></button
      >
      <button title={$tr('Wklej') + ' (Ctrl+V)'} on:click={() => paste()}
        ><Icon name="paste" /></button
      >
      {#if selection}
        <button
          title={$tr('Odznacz') + ' (Ctrl+D)'}
          aria-label={$tr('Odznacz')}
          on:click={deselect}><Icon name="deselect" /></button
        >
        {#if !pending}
          <button
            title={$tr('Zaznaczenie na nową warstwę')}
            aria-label={$tr('Zaznaczenie na nową warstwę')}
            disabled={!canPromote}
            on:click={promote}><Icon name="promote" /></button
          >
        {/if}
        <i></i>
        <button
          title={$tr('Centruj w pionie')}
          aria-label={$tr('Centruj w pionie')}
          on:click={() => center('vertical')}><Icon name="centerY" /></button
        >
        <button
          title={$tr('Centruj w poziomie')}
          aria-label={$tr('Centruj w poziomie')}
          on:click={() => center('horizontal')}><Icon name="centerX" /></button
        >
        <button
          title={$tr('Centruj na ekranie')}
          aria-label={$tr('Centruj na ekranie')}
          on:click={() => center('both')}><Icon name="centerXY" /></button
        >
      {/if}
      <div class="space"></div>
      <button
        title={$tr('Siatka') + ' (G)'}
        class:active={grid}
        on:click={() => (grid = !grid)}
        ><Icon name="grid" /><span>{$tr('Siatka')}</span></button
      >
      <i></i>
      <button title={$tr('Pomniejsz')} on:click={() => zoomBy(-1)}
        ><Icon name="minus" /></button
      >
      <output>{scale * 100}%</output>
      <button title={$tr('Powiększ')} on:click={() => zoomBy(1)}
        ><Icon name="plus" /></button
      >
      <button
        title={$tr('Dopasuj do okna')}
        class:active={!zoom}
        on:click={() => (zoom = 0)}><Icon name="fit" /></button
      >
    </nav>
    <div class="stage" bind:clientWidth={areaW} bind:clientHeight={areaH}>
      <div
        class="frame"
        style:width={256 * scale + 'px'}
        style:height={192 * scale + 'px'}
      >
        <canvas
          bind:this={canvas}
          class:movable={selection && !drag && !picking}
          on:contextmenu|preventDefault
          on:pointerdown={down}
          on:pointermove={move}
          on:pointerup={up}
          on:pointercancel={reset}
          on:pointerleave={() => (pos = null)}
          aria-label={$tr('Płótno')}
        ></canvas>
        {#if grid}<div
            class="grid"
            style:background-size={(256 * scale) / w + 'px ' + scale + 'px'}
          ></div>{/if}
        {#if selection || pos}
          {@const r = selection ?? {
            x: s.mode === 2 ? pos!.x & ~7 : pos!.x,
            y: pos!.y,
            w: s.mode === 2 ? 8 : 1,
            h: 1,
          }}
          <div
            class="outline"
            class:selected={selection}
            style:left={(r.x / w) * 100 + '%'}
            style:top={(r.y / 192) * 100 + '%'}
            style:width={(r.w / w) * 100 + '%'}
            style:height={(r.h / 192) * 100 + '%'}
          >
            {#if selection && !drag && !moving && !textPending && (resizeStart || (!picking && (shiftHeld || (original && (r.w * 256 * scale) / w >= 20 && r.h * scale >= 20))))}
              {@const sx = (r.w * 256 * scale) / w}
              {@const sy = r.h * scale}
              {#each handles as [dx, dy]}
                {#if (dx && dy) || shiftHeld || resizeStart}
                  <button
                    class="handle"
                    tabindex="-1"
                    aria-label={$tr(
                      dx && dy
                        ? 'Skaluj proporcjonalnie'
                        : dx
                          ? 'Zmień szerokość'
                          : 'Zmień wysokość',
                    )}
                    style:left={'calc(' +
                      (dx + 1) * 50 +
                      '% + ' +
                      dx * Math.max(0, 15 - sx / 2) +
                      'px)'}
                    style:top={'calc(' +
                      (dy + 1) * 50 +
                      '% + ' +
                      dy * Math.max(0, 15 - sy / 2) +
                      'px)'}
                    style:cursor={!dx
                      ? 'ns-resize'
                      : !dy
                        ? 'ew-resize'
                        : dx === dy
                          ? 'nwse-resize'
                          : 'nesw-resize'}
                    on:pointerdown={(e) => beginResize(e, dx, dy)}
                    on:pointermove={dragResize}
                    on:pointerup={(e) => {
                      dragResize(e)
                      endResize()
                    }}
                    on:pointercancel={() => endResize(true)}
                    on:lostpointercapture={() => endResize()}
                  ></button>
                {/if}
              {/each}
            {/if}
          </div>
        {/if}
      </div>
    </div>
    {#if pending || polygon.length}
      <div class="confirm" class:scaling={original}>
        {#if original && pending}
          <output>{pending.w} × {pending.h} px</output>
          <input
            aria-label={$tr('Rozmiar wklejanego obrazu')}
            type="range"
            min="1"
            max={maxLength}
            value={lengthPx}
            style:--range={((lengthPx - 1) / (maxLength - 1)) * 100 + '%'}
            on:input={(e) => resize(+e.currentTarget.value)}
          />
          <button on:click={() => resize(maxLength)}>{$tr('Dopasuj')}</button>
        {/if}
        {#if textPending}<button on:click={() => editor.show(true)}
            >{$tr('Edytuj')}</button
          >{/if}
        <button on:click={cancelOperation}>{$tr('Anuluj')}</button><button
          class="primary"
          on:click={finish}
          >{$tr(
            textPending ? 'Wstaw' : pending ? 'Wklej' : 'Zamknij wielokąt',
          )}</button
        >
      </div>
    {/if}
  </article>
  <aside class="right">
    <section class="preview">
      <h2>{$tr('Podgląd')}</h2>
      <canvas bind:this={preview}></canvas>
    </section>
    <section class="palette">
      <h2>
        {$tr('Paleta')}
        <button title={$tr('Edytuj kolor')} on:click={() => palette(ink)}
          ><Icon name="settings" size={17} /></button
        >
      </h2>
      <div class="swatches">
        {#each s.palette as v, i}
          <button
            title={$tr('Indeks') +
              ' ' +
              i +
              ' · SAM ' +
              v +
              ' · ' +
              $tr('dwuklik edytuje')}
            style:background={css(v)}
            class:chosen={ink === i}
            on:click={() => (ink = i)}
            on:contextmenu|preventDefault={() => (paper = i)}
            on:dblclick={() => palette(i)}
            aria-label={$tr('Indeks') +
              ' ' +
              i.toString(16).toUpperCase() +
              ', ' +
              $tr('kolor SAM') +
              ' ' +
              v}
          >
            {i.toString(16).toUpperCase()}
            <span class="sam-number">{v}</span>
          </button>
        {/each}
      </div>
      <div class="pair">
        <button
          title={$tr('Edytuj kolor rysowania')}
          on:click={() => palette(ink)}
          ><em style:background={css(s.palette[ink])}></em>{$tr(
            'Kolor',
          )}</button
        >
        <button title={$tr('Zamień kolory') + ' (X)'} on:click={swap}
          ><Icon name="swap" size={16} /></button
        >
        <button title={$tr('Edytuj tło')} on:click={() => palette(paper)}
          ><em style:background={css(s.palette[paper])}></em>{$tr(
            'Tło',
          )}</button
        >
      </div>
    </section>
    <section class="info">
      <h2>{$tr('Kolor')} SAM</h2>
      <div>
        <em style:background={css(s.palette[ink])}></em><strong
          >{s.palette[ink]}</strong
        ><button on:click={() => palette(ink)}>{$tr('Edytuj')}</button>
      </div>
    </section>
    <Layers
      {canMergeDown}
      {canMergeVisible}
      {merge}
      {layers}
      {active}
      screen={s}
      change={changeLayer}
    />
  </aside>
</main>
<footer>
  <Icon name="cursor" size={15} /><output
    >{pos ? 'X ' + pos.x + '   Y ' + pos.y : 'X —   Y —'}</output
  ><i></i><span>{$tr(notice || hint)}</span>
  <div class="space"></div>
  <Icon name="screen" size={16} />SAM Coupé · Mode {s.mode}
</footer>
<TextEditor bind:this={editor} mode={s.mode} insert={insertText} />
<dialog bind:this={dialog}>
  <h2>
    {$tr('Kolor SAM · indeks')}
    {editing}<button title={$tr('Zamknij')} on:click={() => dialog.close()}
      ><Icon name="close" /></button
    >
  </h2>
  <div class="master">
    {#each master as v}
      <button
        title={'SAM ' + v}
        class:chosen={s.palette[editing] === v}
        style:background={css(v)}
        on:click={() => {
          remember()
          s.palette[editing] = v
          dialog.close()
        }}>{v}</button
      >
    {/each}
  </div>
</dialog>
