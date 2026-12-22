// Where windows go while Tidy is on, as pure functions of the arrangement and the
// space. The order matters: windows keep their own size beside the desktop icons,
// then slide over the icons at that size, and only then share the space. On a browser
// wider than a laptop's they also grow, towards what their content can use.

import { apps, growth, sizeOn } from './apps'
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
  /** That width was set on a large screen, so what is over the window's own size is given back first. */
  loose?: boolean
  /** The height a visitor gave a column of several windows. The rest stays free. */
  h?: number
  /** On the last column: the width in pixels the columns use after a free side gave some up. */
  used?: number
  /** On the first column: where the windows start while one of them is being resized. */
  left?: number
  /** Held with left, so a resize never moves the top edge of a centred row or block. */
  top?: number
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

const spanned = (widths: number[], gap: number) => sum(widths) + gap * (widths.length - 1)
const rowWidth = (widths: number[]) => spanned(widths, ROW_GAP)
const fitsRow = (widths: number[], bounds: Size) => rowWidth(widths) <= bounds.w - LEFT - RIGHT

/** The narrowest a column is side by side: its window's own width, or the one a visitor gave it. */
const narrowest = (c: Column) => {
  const asked = want(c.items[0]).w
  return c.row === undefined ? asked : c.loose ? Math.min(c.row, asked) : c.row
}
/** The widest: on a large screen, what the window's content can use. */
const widest = (c: Column, bounds: Size) =>
  c.row ?? c.items[0].size?.w ?? sizeOn(c.items[0].id, bounds).w

/** Whether the windows stand side by side, none of them made smaller by the arrangement. */
export const sideBySide = (cols: Column[], bounds: Size): boolean =>
  cols.every((c) => c.items.length === 1 && !c.w) && fitsRow(cols.map(narrowest), bounds)

/**
 * The windows side by side. On a large screen each grows from its own size towards what
 * its content can use, all by the same share of the way, as far as there is room beside
 * the icons, and the row stands in the middle of the screen, over the dock.
 */
function rowRects(cols: Column[], bounds: Size): Rects {
  const from = cols.map(narrowest)
  const to = cols.map((c) => widest(c, bounds))
  // A window alone stands in the middle of the space at every size a desktop has, not in its corner.
  const t = cols.length === 1 && bounds.w > 900 ? 1 : growth(bounds)
  const room = bounds.w - RIGHT - ROW_LEFT - rowWidth(from)
  const { h: tallest } = area(bounds, LEFT)
  const more = sum(to) - sum(from)
  const s = more > 0 ? clamp(room / more, 0, 1) : 0
  const widths = from.map((w, i) => Math.floor(w + (to[i] - w) * s))
  const heights = cols.map(({ items: [it] }) =>
    Math.min(it.size?.h ?? sizeOn(it.id, bounds).h, tallest - 8),
  )
  const right = bounds.w - RIGHT - rowWidth(widths)
  const middle = Math.max((bounds.w - rowWidth(widths)) / 2, ROW_LEFT)
  let x = cols[0].left ?? clamp(right, LEFT, Math.round(ROW_LEFT + (middle - ROW_LEFT) * t))
  const y = cols[0].top ?? ROW_TOP + Math.round((t * (tallest - 8 - Math.max(...heights))) / 2)
  const out: Rects = {}
  cols.forEach((c, i) => {
    out[c.items[0].id] = { x, y, w: widths[i], h: heights[i] }
    x += widths[i] + ROW_GAP
  })
  return out
}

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

function grid(cols: Column[], a: Rect, bounds: Size): Rects {
  const out: Rects = {}
  const large = growth(bounds) > 0
  const narrowestBlock = Math.min(a.w, cols.length * (TILE_MIN.w + GAP) - GAP)
  const total = Math.max(Math.min(cols[cols.length - 1].used ?? a.w, a.w), narrowestBlock)
  const widths = share(
    total,
    cols.map((c) => c.w ?? columnWant(c)),
    Math.min(TILE_MIN.w, (a.w - GAP * (cols.length - 1)) / cols.length),
  )
  // A centred block takes its place from its width, so the pixels share() rounds away
  // would move it on the next drag.
  if (large) widths[widths.length - 1] += Math.max(total - spanned(widths, GAP), 0)
  let x = a.x
  cols.forEach((c, i) => {
    const given = columnHeight(c)
    const tall = Math.min(given, given < Infinity ? area(bounds, LEFT).h - (a.y - TOP) : a.h)
    const heights = share(
      tall,
      c.items.map((it) => it.h ?? (large ? own(it.id).h : 1)),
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

/**
 * The part of an area the windows share. On a large screen they take no more of it than
 * their content can use, in the middle of the screen as far as `a` allows.
 */
function block(cols: Column[], a: Rect, bounds: Size): Rect {
  const t = growth(bounds)
  if (t === 0) return a
  const last = cols[cols.length - 1]
  // A chosen width counts. A chosen height does not, so a drag never moves the top.
  const most = cols.map(
    (c) => c.w ?? Math.max(...c.items.map((it) => it.size?.w ?? sizeOn(it.id, bounds).w)),
  )
  const w = Math.max(
    last.used ?? sum(most) + GAP * (cols.length - 1),
    cols.length * (TILE_MIN.w + GAP) - GAP,
  )
  const h = Math.max(
    ...cols.map(
      (c) => sum(c.items.map((it) => sizeOn(it.id, bounds).h)) + GAP * (c.items.length - 1),
    ),
  )
  // Traded widths are the ones on screen. Taking them only part of the way there between a
  // laptop and a large screen would rescale every column on each drag of a gap.
  const part = cols.every((c) => c.w !== undefined) ? 1 : t
  const { left, top } = cols[0]
  const x = left ?? a.x
  const width = Math.min(Math.round(a.w + (Math.min(w, a.w) - a.w) * part), bounds.w - RIGHT - x)
  const height = Math.round(a.h + (Math.min(h, a.h) - a.h) * t)
  const y = top ?? a.y + Math.round((a.h - height) / 2)
  return {
    x: left ?? Math.round(clamp((bounds.w - width) / 2, a.x, a.x + a.w - width)),
    y,
    w: width,
    h: Math.min(height, a.y + a.h - y),
  }
}

export function arrange(cols: Column[], bounds: Size): Rects {
  if (cols.length === 0) return {}
  if (sideBySide(cols, bounds)) return rowRects(cols, bounds)
  // The icons stay clear only if every window can have its own size beside them,
  // and no width a visitor left in use would have to shrink for it.
  const near = area(bounds, CLEAR_LEFT)
  const plain = grid(
    cols.map((c) => ({
      items: c.items.map(({ id, size }) => ({ id, size: { w: size?.w ?? own(id).w } })),
    })),
    near,
    bounds,
  )
  const roomy =
    (cols[cols.length - 1].used ?? 0) <= near.w &&
    cols.every((c) =>
      c.items.every((it) => plain[it.id]!.w >= want(it).w && plain[it.id]!.h >= own(it.id).h),
    )
  const held = cols[0].left
  const open = roomy ? near : area(bounds, LEFT)
  // A large screen's block is sized as if nothing were held, so a drag keeps its width.
  if (growth(bounds) > 0) return grid(cols, block(cols, open, bounds), bounds)
  return grid(cols, held !== undefined ? area(bounds, held) : open, bounds)
}

/** How far the windows end up from the sizes they were designed for. */
function cost(cols: Column[], bounds: Size): number {
  const rects = arrange(cols, bounds)
  return sum(
    cols.flatMap((c) =>
      c.items.map((it) => {
        const { w, h } = want(it)
        const most = { ...sizeOn(it.id, bounds), ...it.size }
        const got = rects[it.id]!
        return (
          1.5 * Math.max(0, 1 - got.w / w) +
          Math.max(0, 1 - got.h / h) +
          0.3 * growth(bounds) * Math.max(0, 1 - got.w / most.w) +
          0.12 * Math.max(0, got.w / most.w - 1) +
          0.08 * Math.max(0, got.h / most.h - 1)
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

/** On a large screen, keeps every window at the width it has while one of them is resized. */
function hold(cols: Column[], rects: Rects, bounds: Size) {
  if (growth(bounds) === 0) return
  cols.forEach((c) => {
    // A width the visitor chose, with a corner or by trading a gap, stays exact: held loose,
    // the next drag would give part of it back.
    if (c.items[0].size?.w !== undefined || (c.row !== undefined && !c.loose)) return
    c.row = rects[c.items[0].id]!.w
    c.loose = true
  })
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
      hold(next, rects, bounds)
      // The two traded widths are chosen, not held. Loose, the part of one over its window's
      // own size would be given back in a row already over the icons, and the row would slide
      // under the pointer instead of the gap moving.
      next[seam.col].row = a + d
      next[seam.col + 1].row = b - d
      delete next[seam.col].loose
      delete next[seam.col + 1].loose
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
  // On a large screen the block is centred, and must not move under the pointer.
  if (!row && growth(bounds) > 0) {
    next[0].left = rectOf(cols[0]).x
    next[0].top = rectOf(cols[0]).y
  }

  if (row) {
    hold(next, rects, bounds)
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
    next[0].top = rectOf(cols[0]).y
    if (dw) {
      delete next[col].row
      delete next[col].loose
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
    const most = area(bounds, LEFT).h - (row ? 8 + y - ROW_TOP : y - TOP)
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
      next[col].h = y + tall - rects[items[0].id]!.y
    }
  }
  return next
}

/** Lets windows that were held for a resize go back to where they belong. */
export const settle = (cols: Column[]): Column[] =>
  cols.map((c) => ({ ...c, left: undefined, top: undefined }))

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
