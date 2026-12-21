// Where windows go while Tidy is on, as pure functions of the arrangement and the
// space. The order matters: windows keep their own size beside the desktop icons,
// then slide over the icons at that size, and only then share the space.

import { apps } from './apps'
import type { AppId, Rect, Size } from './windowManager'

export type Item = { id: AppId; h?: number }

export type Column = {
  items: Item[]
  /** Its share of the width once space is shared, set by dragging a gap or swapping. */
  w?: number
  /** The width a visitor gave it while the windows stand side by side. */
  row?: number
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
    cols.map((c) => c.row ?? own(c.items[0].id).w),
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

const columnWant = (c: Column) => sum(c.items.map((i) => own(i.id).w)) / c.items.length

function grid(cols: Column[], a: Rect): Rects {
  const out: Rects = {}
  const widths = share(
    a.w,
    cols.map((c) => c.w ?? columnWant(c)),
    Math.min(TILE_MIN.w, (a.w - GAP * (cols.length - 1)) / cols.length),
  )
  let x = a.x
  cols.forEach((c, i) => {
    const heights = share(
      a.h,
      c.items.map((it) => it.h ?? 1),
      Math.min(TILE_MIN.h, (a.h - GAP * (c.items.length - 1)) / c.items.length),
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
    const widths = cols.map((c) => c.row ?? own(c.items[0].id).w)
    let x = clamp(bounds.w - RIGHT - rowWidth(widths), LEFT, ROW_LEFT)
    const out: Rects = {}
    cols.forEach((c, i) => {
      const { id } = c.items[0]
      const h = Math.min(own(id).h, area(bounds, LEFT).h - 8)
      out[id] = { x, y: ROW_TOP, w: widths[i], h }
      x += widths[i] + ROW_GAP
    })
    return out
  }
  // The icons stay clear only if every window can have its own size beside them.
  const near = area(bounds, CLEAR_LEFT)
  const plain = grid(
    cols.map((c) => ({ items: c.items.map(({ id }) => ({ id })) })),
    near,
  )
  const roomy = cols.every((c) =>
    c.items.every(({ id }) => plain[id]!.w >= own(id).w && plain[id]!.h >= own(id).h),
  )
  return grid(cols, roomy ? near : area(bounds, LEFT))
}

/** How far the windows end up from the sizes they were designed for. */
function cost(cols: Column[], bounds: Size): number {
  const rects = arrange(cols, bounds)
  return sum(
    cols.flatMap((c) =>
      c.items.map(({ id }) => {
        const want = own(id)
        const got = rects[id]!
        return (
          1.5 * Math.max(0, 1 - got.w / want.w) +
          Math.max(0, 1 - got.h / want.h) +
          0.12 * Math.max(0, got.w / want.w - 1) +
          0.08 * Math.max(0, got.h / want.h - 1)
        )
      }),
    ),
  )
}

const copy = (cols: Column[]): Column[] =>
  cols.map((c) => ({ ...c, items: c.items.map((i) => ({ ...i })) }))

/**
 * Adds a window where all of them stay closest to their own size: stacked into a
 * column, or in a new one on the right. Open windows keep their column. Null when
 * there is no place for it.
 */
export function insert(cols: Column[], id: AppId, bounds: Size): Column[] | null {
  const cap = capacity(bounds)
  // Narrow windows can stand side by side in more columns than the smallest size allows.
  const wide =
    cols.every((c) => c.items.length === 1) &&
    fitsRow([...cols.map((c) => own(c.items[0].id).w), own(id).w], bounds)
  let best: { cost: number; cols: Column[] } | null = null
  for (let i = 0; i <= cols.length; i++) {
    let next = copy(cols)
    if (i === cols.length) {
      if (cols.length >= cap.cols && !wide) continue
      next = [...next.map((c) => ({ items: c.items })), { items: [{ id }] }]
    } else {
      if (next[i].items.length >= cap.rows) continue
      next[i].items = [...next[i].items.map((it) => ({ id: it.id })), { id }]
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
        ? { ...c, items: c.items.filter((it) => it.id !== id).map((it) => ({ id: it.id })) }
        : c,
    )
    .filter((c) => c.items.length > 0)
  if (left.length !== cols.length) left = left.map((c) => ({ items: c.items }))
  if (left.length === 1 && left[0].items.length > 1 && capacity(bounds).cols > 1) {
    const items = left[0].items.map((it) => ({ id: it.id }))
    left = [{ items: items.slice(0, -1) }, { items: items.slice(-1) }]
  }
  return left
}

/** Gives one window's place to another. Side by side, the newcomer keeps its own width. */
export function replace(cols: Column[], old: AppId, id: AppId, bounds: Size): Column[] {
  // Shared widths follow the windows in each column, so they are held as they were.
  return pinned(cols, bounds).map((c) => ({
    ...c,
    items: c.items.map((it) => (it.id === old ? { ...it, id } : it)),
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
  const trade = (id: AppId) => (id === a ? b : id === b ? a : id)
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
    items: c.items.map((it) => ({ ...it, id: trade(it.id) })),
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

/** Resizes a window from the keyboard, by moving the gap on one side of it. */
export function grow(cols: Column[], id: AppId, dw: number, dh: number, bounds: Size): Column[] {
  const col = cols.findIndex((c) => c.items.some((it) => it.id === id))
  if (col < 0) return cols
  const item = cols[col].items.findIndex((it) => it.id === id)
  if (dw) {
    if (col < cols.length - 1) return dragSeam(cols, { kind: 'col', col, item: 0 }, dw, bounds)
    if (col > 0) return dragSeam(cols, { kind: 'col', col: col - 1, item: 0 }, -dw, bounds)
  }
  if (dh) {
    if (item < cols[col].items.length - 1) {
      return dragSeam(cols, { kind: 'row', col, item }, dh, bounds)
    }
    if (item > 0) return dragSeam(cols, { kind: 'row', col, item: item - 1 }, -dh, bounds)
  }
  return cols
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
