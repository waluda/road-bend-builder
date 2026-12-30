import { hash } from './hash.js'

/*
 * Town plans. Each one returns the same strokes that Paint mode stores, so a town can be edited by hand.
 * Main roads come first. Side roads carry n: 1, which means "no centre line, and do not break the main one".
 */
export const PLANS = [
  { value: 'grid', label: 'City grid' },
  { value: 'avenue', label: 'Grid and avenue' },
  { value: 'ring', label: 'Ring city' },
  { value: 'suburb', label: 'Suburb' },
  { value: 'old', label: 'Medieval town' },
  { value: 'village', label: 'Village' },
]

const round = (pts) => pts.flat().map((v) => Math.round(v * 100) / 100)
/** Odd widths centre on a block, even widths on the edge between two. */
const snap = (v, w) => (w % 2 ? Math.floor(v) + 0.5 : Math.round(v))
const main = (S, pts, extra) => ({ t: 'road', w: S.w, p: round(pts), ...extra })
const side = (S, pts, extra) => ({ t: 'road', w: S.sw, p: round(pts), n: 1, ...extra })
const plaza = (S, [x, z]) =>
  S.sq ? [{ t: 'square', w: S.sq, p: round([[snap(x, S.sq), snap(z, S.sq)]]) }] : []
const circle = (r) => {
  const n = Math.max(12, Math.ceil(r * 4))
  return Array.from({ length: n + 1 }, (_, i) => [
    r * Math.cos((i / n) * 2 * Math.PI),
    r * Math.sin((i / n) * 2 * Math.PI),
  ])
}

/** A smooth curve that passes through every point. Returns one list of steps per gap between points. */
function curve(P, steps = 10) {
  return P.slice(1).map((c, i) => {
    const b = P[i]
    const a = P[i - 1] || b
    const d = P[i + 2] || c
    return Array.from({ length: steps + 1 }, (_, s) => {
      const t = s / steps
      return [0, 1].map(
        (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
      )
    })
  })
}

/** Room between two streets, never so small that the streets merge. */
const spacing = (S) => Math.max(S.plot, Math.max(S.w, S.sw) + 2 * S.k + 5)

/** Picks street pieces to leave out. A crossing loses one piece at most, so nothing gets cut off. */
function gaps(S, n, mid) {
  const used = new Set()
  const out = new Set()
  const chance = (S.vary / 100) * 0.55
  for (let line = 1; line < n; line++)
    for (let i = 0; i < n; i++)
      for (const dir of [0, 1]) {
        if (line === mid || hash(line * 7 + dir, i, S.cseed + 5) > chance) continue
        const ends = [i, i + 1].map((v) => (dir ? `${v},${line}` : `${line},${v}`))
        if (ends.some((e) => used.has(e))) continue
        ends.forEach((e) => used.add(e))
        out.add(`${dir},${line},${i}`)
      }
  return out
}
/** Joins the pieces of one street that are kept into as few strokes as possible. */
function runs(pieces, keep) {
  const out = []
  let cur = null
  pieces.forEach((p, i) => {
    if (!keep(i)) cur = null
    else if (cur) cur.push(...p.slice(1))
    else out.push((cur = [...p]))
  })
  return out
}

function grid(S, avenue) {
  const h = S.size / 2
  const n = Math.max(2, Math.round(S.size / spacing(S)))
  const mid = Math.round(n / 2)
  const step = S.size / n
  const at = [0, 1].map((dir) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const inner = i > 0 && i < n
      const room = Math.max(0, step - Math.max(S.w, S.sw) - 2 * S.k - 5)
      const shift = inner && i !== mid ? (hash(i, dir, S.cseed) - 0.5) * room * (S.vary / 100) : 0
      return snap(-h + i * step + shift, i === mid ? S.w : S.sw)
    }),
  )
  const [X, Z] = at
  const left = gaps(S, n, mid)
  const street = (dir, line) => {
    const pts = (dir ? X : Z).map((v) => (dir ? [v, Z[line]] : [X[line], v]))
    return runs(
      pts.slice(1).map((p, i) => [pts[i], p]),
      (i) => !left.has(`${dir},${line},${i}`),
    )
  }
  const out = [...plaza(S, [X[mid], Z[mid]])]
  if (avenue)
    out.push(
      main(S, [
        [X[0], Z[0]],
        [X[n], Z[n]],
      ]),
    )
  out.push(main(S, street(0, mid)[0]), main(S, street(1, mid)[0]))
  out.push(
    side(
      S,
      [
        [X[0], Z[0]],
        [X[n], Z[0]],
        [X[n], Z[n]],
        [X[0], Z[n]],
        [X[0], Z[0]],
      ],
      { o: 1 },
    ),
  )
  for (let i = 1; i < n; i++)
    if (i !== mid) for (const dir of [0, 1]) for (const p of street(dir, i)) out.push(side(S, p))
  return out
}

function ring(S) {
  const h = S.size / 2
  const r0 = Math.min(h - 4, Math.max(S.sq / 2, S.w) + S.w / 2 + S.k)
  const n = Math.max(1, Math.round((h - r0) / spacing(S)))
  const step = (h - r0) / n
  const spokes = S.size < 90 ? 4 : S.size < 170 ? 6 : 8
  const turn = (hash(1, 2, S.cseed) - 0.5) * (S.vary / 100)
  const angle = (i) =>
    turn + ((i + (hash(i, 9, S.cseed) - 0.5) * 0.5 * (S.vary / 100)) / spokes) * 2 * Math.PI
  const dot = (r, a) => [r * Math.cos(a), r * Math.sin(a)]
  const out = [main(S, circle(r0), { o: 1 })]
  for (let i = 0; i < spokes; i++) out.push(main(S, [dot(r0, angle(i)), dot(h, angle(i))]))
  for (let k = 1; k <= n; k++) {
    const r = r0 + k * step
    out.push(side(S, circle(r), { o: 1 }))
    for (let i = 0; i < spokes; i++) {
      const a = angle(i)
      const b = i === spokes - 1 ? angle(0) + 2 * Math.PI : angle(i + 1)
      const extra = Math.floor(((b - a) * (r - step / 2)) / (spacing(S) * 1.3)) - 1
      for (let j = 1; j <= extra; j++) {
        if (hash(i * 31 + j, k, S.cseed + 3) < (S.vary / 100) * 0.4) continue
        const t = a + ((b - a) * j) / (extra + 1)
        out.push(side(S, [dot(r - step, t), dot(r, t)]))
      }
    }
  }
  return out
}

/** Crooked streets inside an uneven town wall. */
function old(S) {
  const h = S.size / 2
  const n = Math.max(4, Math.round(S.size / spacing(S) / 2) * 2)
  const mid = n / 2
  const step = S.size / n
  const phase = (i) => hash(i, 4, S.cseed) * 2 * Math.PI
  const bend = 0.12 + (S.vary / 100) * 0.26
  const wall = (a) =>
    h *
    (0.88 +
      0.12 *
        (0.3 + 0.7 * (S.vary / 100)) *
        (0.6 * Math.sin(2 * a + phase(1)) + 0.4 * Math.sin(3 * a + phase(2))))
  const node = (i, j) =>
    i === mid && j === mid
      ? [0, 0]
      : [
          -h + i * step + step * bend * (Math.sin(j * 1.7 + phase(3)) + (hash(i, j, S.cseed + 1) - 0.5)),
          -h + j * step + step * bend * (Math.sin(i * 1.9 + phase(4)) + (hash(i, j, S.cseed + 2) - 0.5)),
        ]
  const inside = ([x, z]) => wall(Math.atan2(z, x)) - Math.hypot(x, z)
  const left = gaps(S, n, mid)
  const clip = (path) => {
    const parts = []
    let cur = null
    path.forEach((p, i) => {
      const q = path[i - 1]
      const now = inside(p) > 0
      if (q && now !== inside(q) > 0) {
        const t = inside(q) / (inside(q) - inside(p))
        const edge = [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t]
        if (now) parts.push((cur = [edge]))
        else {
          cur.push(edge)
          cur = null
        }
      } else if (!q && now) parts.push((cur = []))
      if (now) cur.push(p)
    })
    // A street that only skims the wall would double it up.
    return parts.filter(
      (c) => c.length > 1 && Math.max(...c.map(inside)) > Math.max(step * 0.4, S.sw + 2 * S.k + 2),
    )
  }
  const street = (dir, line) => {
    const pieces = curve(Array.from({ length: n + 1 }, (_, i) => (dir ? node(i, line) : node(line, i))))
    return runs(pieces, (i) => !left.has(`${dir},${line},${i}`)).flatMap(clip)
  }
  const edge = Array.from({ length: 97 }, (_, i) => {
    const a = ((i % 96) / 96) * 2 * Math.PI
    return [wall(a) * Math.cos(a), wall(a) * Math.sin(a)]
  })
  const out = [...plaza(S, [0, 0])]
  for (const dir of [0, 1]) for (const p of street(dir, mid)) out.push(main(S, p))
  out.push(side(S, edge, { o: 1 }))
  for (let i = 1; i < n; i++)
    if (i !== mid) for (const dir of [0, 1]) for (const p of street(dir, i)) out.push(side(S, p))
  return out
}

/** One winding main road with lanes off it, some of them linked behind the houses. */
function village(S) {
  const h = S.size / 2
  const gap = spacing(S)
  const phase = hash(3, 3, S.cseed) * 2 * Math.PI
  const sway = S.size * (0.02 + 0.1 * (S.vary / 100))
  const z = (x) => sway * (Math.sin((x / S.size) * 7 + phase) - Math.sin(phase))
  const steps = Math.ceil(S.size / 2)
  const road = Array.from({ length: steps + 1 }, (_, i) => -h + (i * S.size) / steps).map((x) => [x, z(x)])
  const out = [...plaza(S, [0, 0]), main(S, road)]
  for (const dir of [-1, 1]) {
    let before = null
    for (let i = 0; ; i++) {
      const x = -h + gap * (dir > 0 ? 0.6 : 1.1) + i * gap * 1.15
      if (x > h - gap * 0.4) break
      if (hash(i, dir + 5, S.cseed) < 0.12 + (S.vary / 100) * 0.2) {
        before = null
        continue
      }
      const lean = (hash(i, dir + 8, S.cseed) - 0.5) * gap * (S.vary / 100)
      const long = S.size * (0.16 + 0.2 * hash(i, dir + 11, S.cseed))
      const end = [x + lean, z(x) + dir * long]
      out.push(side(S, curve([[x, z(x)], [x + lean * 0.2, z(x) + dir * long * 0.5], end]).flat()))
      if (before && hash(i, dir + 14, S.cseed) < 0.6)
        out.push(
          side(
            S,
            curve([before, [(before[0] + end[0]) / 2, (before[1] + end[1]) / 2 + dir * 3], end]).flat(),
          ),
        )
      before = end
    }
  }
  return out
}

/** A through road with crescents and dead ends that finish in a turning circle. */
function suburb(S) {
  const h = S.size / 2
  const count = Math.max(2, Math.floor(S.size / spacing(S)))
  const gap = S.size / count
  const zMain = snap(0, S.w)
  const out = [
    main(S, [
      [-h, zMain],
      [h, zMain],
    ]),
  ]
  const head = Math.min(32, S.sw * 2 + 1)
  const first = -((count - 1) * gap) / 2
  for (const dir of [-1, 1])
    for (let i = 0; i < count; i++) {
      const x = snap(first + i * gap, S.sw)
      const deep = h * (0.95 - 0.45 * (S.vary / 100) * hash(i, dir + 5, S.cseed))
      const loop = i + 1 < count && hash(i, dir + 9, S.cseed) < 0.55
      if (loop) {
        const X = snap(first + (i + 1) * gap, S.sw)
        const r = (X - x) / 2
        const top = zMain + dir * Math.max(r, deep - r)
        const arc = Array.from({ length: 17 }, (_, k) => {
          const a = Math.PI * (1 - k / 16)
          return [x + r + r * Math.cos(a), top + dir * r * Math.sin(a)]
        })
        out.push(side(S, [[x, zMain], ...arc, [X, zMain]]))
        i++
      } else {
        const end = snap(zMain + dir * (deep - head / 2), S.sw)
        out.push(
          side(S, [
            [x, zMain],
            [x, end],
          ]),
          { t: 'road', w: head, p: round([[x, end]]), n: 1 },
        )
      }
    }
  return out
}

export const cityStrokes = (S) =>
  ({
    grid: () => grid(S, false),
    avenue: () => grid(S, true),
    ring: () => ring(S),
    old: () => old(S),
    village: () => village(S),
    suburb: () => suburb(S),
  })[S.plan]()
