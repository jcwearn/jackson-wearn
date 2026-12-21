// Where windows go while Tidy is on, as pure functions of the arrangement and the
// space. The order matters: windows keep their own size beside the desktop icons,
// then slide over the icons at that size, and only then share the space.

import { apps } from './apps'
import type { AppId, Rect, Size } from './windowManager'

export type Item = {
  id: AppId
  /** Its share of the height of a column it shares, set by dragging a gap. */
  h?: number
  /** The size the visitor gave it with its corner or a free edge. It asks for this from then on. */
  size?: Partial<Size>
}

export type Column = {
  items: Item[]
  /** Its share of the width once space is shared, set by dragging a gap or swapping. */
  w?: number
  /** The width a visitor gave it while the windows stand side by side. */
  row?: number
  /** The height a visitor gave a column of several windows. The rest stays free. */
  h?: number
  /** On the last column: the width in pixels the columns use after a free side gave some up. */
  used?: number
  /** On the first column: where the windows start while one of them is being resized. */
  left?: number
}

export type Rects = Partial<Record<AppId, Rect>>

export type Seam = {
  kind: 'col' | 'row'
  /** The column left of the gap, or the column the gap is in. */
  col: number
  /** The window above a gap between rows. */
  item: number
  rect: Rect
}

/** A side of a window with no other window beyond it. */
export type Edge = { kind: 'right' | 'bottom'; id: AppId; rect: Rect }

export const GAP = 12
const TOP = 12
/** Room left at the bottom so no window sits under the dock. */
export const DOCK_RESERVE = 74
/** No window is made smaller than this while there is room for it. */
export const TILE_MIN: Size = { w: 420, h: 260 }
/** The right edge of the two columns of desktop icons. */
export const ICONS_RIGHT = 194

const LEFT = 12
const RIGHT = 14
/** Where shared space starts when every window still fits clear of the icons. */
const CLEAR_LEFT = 214
/** Where a side by side row starts, its top and the space between its windows. */
const ROW_LEFT = 250
const ROW_TOP = 20
const ROW_GAP = 20

const clamp = (n: number, min: number, max: number) =>
  Math.min(Math.max(n, min), Math.max(min, max))
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

const own = (id: AppId) => apps[id].size
/** The size a window asks for: its app's, or the one the visitor gave it. */
const want = (it: Item): Size => ({ ...own(it.id), ...it.size })
/** The smallest a visitor can make it. Trash and the not-found window start smaller. */
const least = ({ id }: Item): Size => ({
  w: Math.min(TILE_MIN.w, own(id).w),
  h: Math.min(TILE_MIN.h, own(id).h),
})

const area = (bounds: Size, x: number): Rect => ({
  x,
  y: TOP,
  w: bounds.w - x - RIGHT,
  h: Math.max(bounds.h - DOCK_RESERVE - TOP, 200),
})

/** How many columns and rows of the smallest window fit. */
export function capacity(bounds: Size): { cols: number; rows: number } {
  const { w, h } = area(bounds, LEFT)
  return {
    cols: Math.max(1, Math.floor((w + GAP) / (TILE_MIN.w + GAP))),
    rows: Math.max(1, Math.floor((h + GAP) / (TILE_MIN.h + GAP))),
  }
}

const rowWidth = (widths: number[]) => sum(widths) + ROW_GAP * (widths.length - 1)
const fitsRow = (widths: number[], bounds: Size) => rowWidth(widths) <= bounds.w - LEFT - RIGHT

/** Whether the windows stand side by side, none of them resized by the arrangement. */
export const sideBySide = (cols: Column[], bounds: Size): boolean =>
  cols.every((c) => c.items.length === 1 && !c.w) &&
  fitsRow(
    cols.map((c) => c.row ?? want(c.items[0]).w),
    bounds,
  )

/** Shares a length out by weight, giving none less than min. */
function share(total: number, weights: number[], min: number): number[] {
  const room = total - GAP * (weights.length - 1)
  const out = weights.map(() => 0)
  const held = new Set<number>()
  for (;;) {
    const free = room - held.size * min
    const weight = sum(weights.filter((_, i) => !held.has(i)))
    let again = false
    weights.forEach((w, i) => {
      if (held.has(i)) return
      out[i] = (free * w) / weight
      if (out[i] < min && held.size < weights.length - 1) {
        held.add(i)
        out[i] = min
        again = true
      }
    })
    if (!again) return out.map(Math.floor)
  }
}

const columnWant = (c: Column) => sum(c.items.map((i) => want(i).w)) / c.items.length
/** The height a visitor gave a column, whether it holds one window or several. */
const columnHeight = (c: Column) =>
  (c.items.length === 1 ? c.items[0].size?.h : c.h) ?? Number.POSITIVE_INFINITY

function grid(cols: Column[], a: Rect): Rects {
  const out: Rects = {}
  const narrowest = Math.min(a.w, cols.length * (TILE_MIN.w + GAP) - GAP)
  const widths = share(
    Math.max(Math.min(cols[cols.length - 1].used ?? a.w, a.w), narrowest),
    cols.map((c) => c.w ?? columnWant(c)),
    Math.min(TILE_MIN.w, (a.w - GAP * (cols.length - 1)) / cols.length),
  )
  let x = a.x
  cols.forEach((c, i) => {
    const tall = Math.min(columnHeight(c), a.h)
    const heights = share(
      tall,
      c.items.map((it) => it.h ?? 1),
      Math.min(TILE_MIN.h, (tall - GAP * (c.items.length - 1)) / c.items.length),
    )
    let y = a.y
    c.items.forEach((it, j) => {
      out[it.id] = { x, y, w: widths[i], h: heights[j] }
      y += heights[j] + GAP
    })
    x += widths[i] + GAP
  })
  return out
}

export function arrange(cols: Column[], bounds: Size): Rects {
  if (cols.length === 0) return {}
  if (sideBySide(cols, bounds)) {
    const widths = cols.map((c) => c.row ?? want(c.items[0]).w)
    let x = cols[0].left ?? clamp(bounds.w - RIGHT - rowWidth(widths), LEFT, ROW_LEFT)
    const out: Rects = {}
    cols.forEach((c, i) => {
      const h = Math.min(want(c.items[0]).h, area(bounds, LEFT).h - 8)
      out[c.items[0].id] = { x, y: ROW_TOP, w: widths[i], h }
      x += widths[i] + ROW_GAP
    })
    return out
  }
  // The icons stay clear only if every window can have its own size beside them,
  // and no width a visitor left in use would have to shrink for it.
  const near = area(bounds, CLEAR_LEFT)
  const plain = grid(
    cols.map((c) => ({
      items: c.items.map(({ id, size }) => ({ id, size: { w: size?.w ?? own(id).w } })),
    })),
    near,
  )
  const roomy =
    (cols[cols.length - 1].used ?? 0) <= near.w &&
    cols.every((c) =>
      c.items.every((it) => plain[it.id]!.w >= want(it).w && plain[it.id]!.h >= own(it.id).h),
    )
  const held = cols[0].left
  return grid(cols, held !== undefined ? area(bounds, held) : roomy ? near : area(bounds, LEFT))
}

/** How far the windows end up from the sizes they were designed for. */
function cost(cols: Column[], bounds: Size): number {
  const rects = arrange(cols, bounds)
  return sum(
    cols.flatMap((c) =>
      c.items.map((it) => {
        const { w, h } = want(it)
        const got = rects[it.id]!
        return (
          1.5 * Math.max(0, 1 - got.w / w) +
          Math.max(0, 1 - got.h / h) +
          0.12 * Math.max(0, got.w / w - 1) +
          0.08 * Math.max(0, got.h / h - 1)
        )
      }),
    ),
  )
}

/** A window without its share of a column whose windows are changing. */
const unshared = ({ id, size }: Item): Item => ({ id, size })

/**
 * A column without the widths traded or given up in it, which last only until a
 * window opens or closes.
 */
const untraded = ({ items, h }: Column): Column => ({ items, h })

const copy = (cols: Column[]): Column[] =>
  cols.map((c) => ({ ...c, items: c.items.map((i) => ({ ...i })) }))

/**
 * Adds a window where all of them stay closest to their own size: stacked into a
 * column, or in a new one on the right. Open windows keep their column. Null when
 * there is no place for it.
 */
export function insert(cols: Column[], item: Item, bounds: Size): Column[] | null {
  const cap = capacity(bounds)
  // Narrow windows can stand side by side in more columns than the smallest size allows.
  const wide =
    cols.every((c) => c.items.length === 1) &&
    fitsRow([...cols.map((c) => want(c.items[0]).w), want(item).w], bounds)
  let best: { cost: number; cols: Column[] } | null = null
  for (let i = 0; i <= cols.length; i++) {
    let next = copy(cols).map(untraded)
    if (i === cols.length) {
      if (cols.length >= cap.cols && !wide) continue
      next = [...next, { items: [item] }]
    } else {
      if (next[i].items.length >= cap.rows) continue
      next[i] = { ...next[i], h: undefined, items: [...next[i].items.map(unshared), item] }
    }
    const c = cost(next, bounds)
    if (!best || c < best.cost - 1e-6) best = { cost: c, cols: next }
  }
  return best?.cols ?? null
}

/** Takes a window out and lets the others have its space. */
export function remove(cols: Column[], id: AppId, bounds: Size): Column[] {
  let left = cols
    .map((c) =>
      c.items.some((it) => it.id === id)
        ? { items: c.items.filter((it) => it.id !== id).map(unshared) }
        : untraded(c),
    )
    .filter((c) => c.items.length > 0)
  if (left.length === 1 && left[0].items.length > 1 && capacity(bounds).cols > 1) {
    const items = left[0].items.map(unshared)
    left = [{ items: items.slice(0, -1) }, { items: items.slice(-1) }]
  }
  return left
}

/** Gives one window's place to another. Side by side, the newcomer keeps its own width. */
export function replace(cols: Column[], old: AppId, { id, size }: Item, bounds: Size): Column[] {
  // Shared widths follow the windows in each column, so they are held as they were.
  const row = sideBySide(cols, bounds)
  return pinned(cols, bounds).map((c) => ({
    ...c,
    row: row ? undefined : c.row,
    items: c.items.map((it) => (it.id === old ? { ...it, id, size } : it)),
  }))
}

/** Shared space with each column's share set to the width it has now. */
function pinned(cols: Column[], bounds: Size): Column[] {
  if (sideBySide(cols, bounds)) return copy(cols)
  const rects = arrange(cols, bounds)
  return copy(cols).map((c) => ({ ...c, w: rects[c.items[0].id]!.w }))
}

/** Two windows trade places. Shared space keeps every gap where it is. */
export function swap(cols: Column[], a: AppId, b: AppId, bounds: Size): Column[] {
  const items = cols.flatMap((c) => c.items)
  const trade = (it: Item): Item => {
    const id = it.id === a ? b : it.id === b ? a : it.id
    return { ...it, id, size: items.find((other) => other.id === id)?.size }
  }
  const next = copy(cols)
  const find = (id: AppId) => next.findIndex((c) => c.items.some((it) => it.id === id))
  const [i, j] = [find(a), find(b)]
  if (i < 0 || j < 0) return cols
  // Side by side, a window takes its width with it.
  if (sideBySide(cols, bounds)) {
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  }
  return pinned(cols, bounds).map((c) => ({
    ...c,
    items: c.items.map(trade),
  }))
}

/** The window an arrow key points at, from the one that has it. */
export function neighbor(cols: Column[], id: AppId, dx: number, dy: number): AppId | undefined {
  const i = cols.findIndex((c) => c.items.some((it) => it.id === id))
  if (i < 0) return undefined
  const j = cols[i].items.findIndex((it) => it.id === id)
  if (!dx) return cols[i].items[j + dy]?.id
  const items = cols[i + dx]?.items
  return items?.[Math.min(j, items.length - 1)].id
}

/** The gaps between windows, which are what resize them. */
export function seams(cols: Column[], bounds: Size): Seam[] {
  const rects = arrange(cols, bounds)
  const row = sideBySide(cols, bounds)
  const out: Seam[] = []
  cols.forEach((c, i) => {
    const first = rects[c.items[0].id]!
    const next = cols[i + 1] && rects[cols[i + 1].items[0].id]!
    if (next) {
      const h = row ? Math.min(first.h, next.h) : area(bounds, LEFT).h
      const x = first.x + first.w
      out.push({
        kind: 'col',
        col: i,
        item: 0,
        rect: { x, y: first.y, w: next.x - x, h },
      })
    }
    c.items.slice(0, -1).forEach((it, j) => {
      const r = rects[it.id]!
      out.push({ kind: 'row', col: i, item: j, rect: { x: r.x, y: r.y + r.h, w: r.w, h: GAP } })
    })
  })
  return out
}

/** Moves a gap: one side grows by what the other gives up. */
export function dragSeam(
  cols: Column[],
  seam: Pick<Seam, 'kind' | 'col' | 'item'>,
  delta: number,
  bounds: Size,
): Column[] {
  const rects = arrange(cols, bounds)
  const next = copy(cols)
  const moved = (a: number, b: number, min: number) =>
    clamp(delta, Math.min(min, a) - a, b - Math.min(min, b))
  if (seam.kind === 'col') {
    const width = (i: number) => rects[cols[i].items[0].id]!.w
    const [a, b] = [width(seam.col), width(seam.col + 1)]
    const d = moved(a, b, TILE_MIN.w)
    if (sideBySide(cols, bounds)) {
      next[seam.col].row = a + d
      next[seam.col + 1].row = b - d
    } else {
      next.forEach((c, i) => (c.w = width(i)))
      next[seam.col].w = a + d
      next[seam.col + 1].w = b - d
    }
    return next
  }
  const items = next[seam.col].items
  items.forEach((it) => (it.h = rects[it.id]!.h))
  const [above, below] = [items[seam.item], items[seam.item + 1]]
  const d = moved(above.h!, below.h!, TILE_MIN.h)
  above.h! += d
  below.h! -= d
  return next
}

/** The free edges, which resize the one window they belong to. */
export function edges(cols: Column[], bounds: Size): Edge[] {
  const rects = arrange(cols, bounds)
  return cols.flatMap((c, i) => {
    const last = c.items[c.items.length - 1].id
    const b = rects[last]!
    const bottom: Edge = {
      kind: 'bottom',
      id: last,
      rect: { x: b.x, y: b.y + b.h, w: b.w, h: GAP },
    }
    if (i < cols.length - 1) return [bottom]
    return [
      bottom,
      ...c.items.map(({ id }): Edge => {
        const r = rects[id]!
        return { kind: 'right', id, rect: { x: r.x + r.w, y: r.y, w: GAP, h: r.h } }
      }),
    ]
  })
}

/** How near another window's bottom edge a dragged one comes to rest level with it. */
const LEVEL = 8

/**
 * Resizes one window by its corner or a free edge.
 *
 * Side by side, the others keep their size and move along. Once the row reaches the
 * browser's edge, those to the right give up width, nearest first. Where the space is
 * shared, a side with a window beyond it moves the gap between them.
 */
export function resize(
  cols: Column[],
  id: AppId,
  dw: number,
  dh: number,
  bounds: Size,
  level = LEVEL,
): Column[] {
  const col = cols.findIndex((c) => c.items.some((it) => it.id === id))
  if (col < 0) return cols
  const rects = arrange(cols, bounds)
  const { x, y, w, h } = rects[id]!
  const rectOf = (c: Column) => rects[c.items[0].id]!
  const row = sideBySide(cols, bounds)
  const n = cols[col].items.length
  const item = cols[col].items.findIndex((it) => it.id === id)
  const small = least(cols[col].items[item])
  // Shared space has the same smallest size for every window.
  const min = { w: row ? small.w : TILE_MIN.w, h: n === 1 ? small.h : TILE_MIN.h }
  const end = rectOf(cols[cols.length - 1])
  const free = Math.max(bounds.w - RIGHT - end.x - end.w, 0)
  let next = copy(cols)

  if (row) {
    let give = Math.max(dw - free, 0)
    let given = 0
    next.slice(col + 1).forEach((c) => {
      const now = rectOf(c).w
      const part = clamp(give, 0, now - least(c.items[0]).w)
      if (part <= 0) return
      c.row = now - part
      give -= part
      given += part
    })
    // The row's start is held, so that the edge stays under the pointer.
    next[0].left = rectOf(cols[0]).x
    if (dw) {
      delete next[col].row
      next[col].items[0].size = {
        ...next[col].items[0].size,
        w: clamp(w + Math.min(dw, free + given), Math.min(min.w, w), Infinity),
      }
    }
  } else if (dw && col < cols.length - 1) {
    next = dragSeam(next, { kind: 'col', col, item: 0 }, dw, bounds)
  } else if (dw) {
    const wide = clamp(w + dw, Math.min(min.w, w), w + free)
    const left = rectOf(cols[0]).x
    next.forEach((c, i) => (c.w = rectOf(cols[i]).w))
    next[col].w = wide
    next[cols.length - 1].used = x + wide - left
    next[col].items.forEach((it) => (it.size = { ...it.size, w: wide }))
    // A new size can change whether the icons stay clear, which must not move the drag.
    next[0].left = left
  }

  if (dh && item < n - 1) return dragSeam(next, { kind: 'row', col, item }, dh, bounds)
  if (dh) {
    const most = area(bounds, LEFT).h - (row ? 8 : y - TOP)
    let tall = clamp(h + dh, Math.min(min.h, h), most)
    for (const c of cols) {
      const other = rects[c.items[c.items.length - 1].id]!
      const to = other.y + other.h - y
      if (c !== cols[col] && Math.abs(to - tall) <= level && to >= min.h) tall = to
    }
    const { items } = next[col]
    items[item].size = { ...items[item].size, h: tall }
    if (n > 1) {
      items.forEach((it) => (it.h = rects[it.id]!.h))
      items[item].h = tall
      next[col].h = y + tall - TOP
    }
  }
  return next
}

/** Lets windows that were held for a resize go back to where they belong. */
export const settle = (cols: Column[]): Column[] => cols.map((c) => ({ ...c, left: undefined }))

/** share() rounds down, which can leave a few pixels that are not space to grow into. */
const SLACK = 4

/**
 * Resizes a window from the keyboard: as its corner does, and takes what there is no
 * free space for from the window before it, or above it.
 */
export function grow(cols: Column[], id: AppId, dw: number, dh: number, bounds: Size): Column[] {
  const col = cols.findIndex((c) => c.items.some((it) => it.id === id))
  if (col < 0) return cols
  const item = cols[col].items.findIndex((it) => it.id === id)
  const before = arrange(cols, bounds)[id]!
  const next = settle(resize(cols, id, dw, dh, bounds, 0))
  const after = arrange(next, bounds)[id]!
  const trade = (seam: Pick<Seam, 'kind' | 'col' | 'item'>, delta: number, got: number) =>
    got > SLACK ? dragSeam(next, seam, got - delta, bounds) : dragSeam(cols, seam, -delta, bounds)
  const wider = after.w - before.w
  if (col > 0 && dw - wider > SLACK) {
    return trade({ kind: 'col', col: col - 1, item: 0 }, dw, wider)
  }
  const taller = after.h - before.h
  if (item > 0 && item === cols[col].items.length - 1 && dh - taller > SLACK) {
    return trade({ kind: 'row', col, item: item - 1 }, dh, taller)
  }
  return next
}

/** Whether a new size of browser calls for placing every window afresh. */
export function needsRegroup(cols: Column[], from: Size, to: Size): boolean {
  const [was, now] = [capacity(from), capacity(to)]
  if (was.cols !== now.cols || was.rows !== now.rows) return true
  // Side by side can hold more columns than the space could be shared into.
  return (
    !sideBySide(cols, to) && (cols.length > now.cols || cols.some((c) => c.items.length > now.rows))
  )
}
