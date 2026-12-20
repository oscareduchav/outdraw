/**
 * Routes arrows through the gaps of the node grid, so no arrow runs over a box or its text.
 * Every route is made of horizontal and vertical segments; the cheapest clean one wins.
 */
const PAD = 6
const STUB = 20
const LABEL_HEIGHT = 20
const LABEL_CHAR_WIDTH = 8

const SIDES = ['right', 'bottom', 'left', 'top']

function anchor(box, side) {
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  if (side === 'right') return { x: box.x + box.width + PAD, y: cy, dx: 1, dy: 0 }
  if (side === 'left') return { x: box.x - PAD, y: cy, dx: -1, dy: 0 }
  if (side === 'bottom') return { x: cx, y: box.y + box.height + PAD, dx: 0, dy: 1 }
  return { x: cx, y: box.y - PAD, dx: 0, dy: -1 }
}

/** True when a single straight line leaves one side and arrives at the opposite one. */
function facing(a, b) {
  if (a.dx !== -b.dx || a.dy !== -b.dy) return false
  return a.dx ? a.y === b.y && (b.x - a.x) * a.dx > 0 : a.x === b.x && (b.y - a.y) * a.dy > 0
}

/** Three lanes in each gap between cells, plus three outside each end of the grid. */
function lanes(count, cell, gap) {
  const out = []
  for (let i = 0; i <= count; i++) {
    const middle = i * (cell + gap) - gap / 2
    out.push(middle, middle - gap / 5, middle + gap / 5)
  }
  return out
}

/** Drops repeated points and joins segments that continue in the same direction. */
function simplify(points) {
  const out = []
  for (const p of points) {
    const last = out[out.length - 1]
    if (last && last[0] === p[0] && last[1] === p[1]) continue
    const before = out[out.length - 2]
    const straight =
      before &&
      ((before[0] === last[0] && last[0] === p[0] && (last[1] - before[1]) * (p[1] - last[1]) > 0) ||
        (before[1] === last[1] && last[1] === p[1] && (last[0] - before[0]) * (p[0] - last[0]) > 0))
    if (straight) out.pop()
    out.push(p)
  }
  return out
}

const segments = (points) => points.slice(1).map((p, i) => [points[i], p])

function hits([a, b], box, margin) {
  return (
    Math.max(a[0], b[0]) > box.x - margin &&
    Math.min(a[0], b[0]) < box.x + box.width + margin &&
    Math.max(a[1], b[1]) > box.y - margin &&
    Math.min(a[1], b[1]) < box.y + box.height + margin
  )
}

/** Excalidraw centres the label on the middle point, or on the middle segment's centre. */
function labelBox(points, label) {
  const half = Math.floor(points.length / 2)
  const [x, y] =
    points.length % 2
      ? points[half]
      : [(points[half - 1][0] + points[half][0]) / 2, (points[half - 1][1] + points[half][1]) / 2]
  const width = String(label).length * LABEL_CHAR_WIDTH
  return { x: x - width / 2, y: y - LABEL_HEIGHT / 2, width, height: LABEL_HEIGHT }
}

const asSegment = (box) => [
  [box.x, box.y],
  [box.x + box.width, box.y + box.height],
]

function cost(points, label, boxes, routed) {
  let total = points.length * 60
  for (const segment of segments(points)) {
    const [a, b] = segment
    total += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
    for (const box of boxes) if (hits(segment, box, PAD - 2)) total += 1e6
    for (const other of routed) {
      for (const [c, d] of segments(other.points)) {
        const spread = { x: Math.min(c[0], d[0]), y: Math.min(c[1], d[1]), width: Math.abs(c[0] - d[0]), height: Math.abs(c[1] - d[1]) }
        if (!hits(segment, spread, 4)) continue
        // Two arrows on the same line read as one; a plain crossing is only untidy.
        const parallel = (a[0] === b[0]) === (c[0] === d[0])
        total += parallel ? 3000 : 250
      }
      if (other.label && segments(points).some((s) => hits(s, other.label, 2))) total += 5000
    }
  }
  if (label) {
    const box = asSegment(labelBox(points, label))
    if (boxes.some((b) => hits(box, b, 2))) total += 20000
    for (const other of routed) {
      if (segments(other.points).some(([c, d]) => hits([c, d], labelBox(points, label), 2))) total += 5000
    }
  }
  return total
}

/**
 * @param boxes every node as `{ id, x, y, width, height }`
 * @param edges `{ from, to, label? }`; edges to unknown nodes come back as `null`
 * @param grid  `{ cols, rows, cellW, cellH, gapX, gapY }`
 * @returns one list of absolute `[x, y]` points per edge
 */
export function routeEdges(boxes, edges, grid) {
  const byId = new Map(boxes.map((box) => [box.id, box]))
  const laneX = lanes(grid.cols, grid.cellW, grid.gapX)
  const laneY = lanes(grid.rows, grid.cellH, grid.gapY)
  const routed = []

  function route(edge) {
    const start = byId.get(String(edge?.from ?? ''))
    const end = byId.get(String(edge?.to ?? ''))
    if (!start || !end || start === end) return null

    let best = null
    const consider = (points) => {
      const clean = simplify(points)
      const total = cost(clean, edge.label, boxes, routed)
      if (!best || total < best.total) best = { points: clean, total }
    }

    for (const from of SIDES) {
      for (const to of SIDES) {
        const a = anchor(start, from)
        const b = anchor(end, to)
        const s = [a.x, a.y]
        const e = [b.x, b.y]
        if (facing(a, b)) consider([s, e])
        const s1 = [a.x + a.dx * STUB, a.y + a.dy * STUB]
        const e1 = [b.x + b.dx * STUB, b.y + b.dy * STUB]
        consider([s, s1, [s1[0], e1[1]], e1, e])
        consider([s, s1, [e1[0], s1[1]], e1, e])
        for (const x of laneX) consider([s, s1, [x, s1[1]], [x, e1[1]], e1, e])
        for (const y of laneY) consider([s, s1, [s1[0], y], [e1[0], y], e1, e])
      }
    }

    routed.push({ points: best.points, label: edge.label ? labelBox(best.points, edge.label) : null })
    return best.points
  }

  // Neighbours joined by one clean line go first, so longer arrows bend around them.
  const isDirect = (edge) => {
    const start = byId.get(String(edge?.from ?? ''))
    const end = byId.get(String(edge?.to ?? ''))
    if (!start || !end || start === end) return false
    return SIDES.some((from) =>
      SIDES.some((to) => {
        const a = anchor(start, from)
        const b = anchor(end, to)
        return facing(a, b) && !boxes.some((box) => hits([[a.x, a.y], [b.x, b.y]], box, PAD - 2))
      }),
    )
  }
  const points = new Array(edges.length).fill(null)
  const direct = edges.map(isDirect)
  for (const wanted of [true, false]) {
    edges.forEach((edge, i) => {
      if (direct[i] === wanted) points[i] = route(edge)
    })
  }
  return points
}
