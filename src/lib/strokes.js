import { LIMIT } from './geometry.js'

export const brushWidth = (S) => (S.tool == 'road' || S.tool == 'line' ? S.w : S.bs)
export const lim = (v) => Math.min(LIMIT - 20, Math.max(20 - LIMIT, v))
/* Odd widths sit on a block, even widths on the edge between two. */
export const snap = ([x, z], w) =>
  w % 2 ? [Math.floor(lim(x)) + 0.5, Math.floor(lim(z)) + 0.5] : [Math.round(lim(x)), Math.round(lim(z))]
export const okStroke = (q) =>
  !!q &&
  ['road', 'block', 'erase', 'square'].includes(q.t) &&
  q.w >= 1 &&
  q.w <= (q.t == 'square' ? 64 : 32) &&
  Array.isArray(q.p) &&
  q.p.length > 1 &&
  q.p.length % 2 == 0 &&
  q.p.every((v) => Number.isFinite(v) && Math.abs(v) <= LIMIT) &&
  (q.t != 'block' || [1, 3, 4, 5, 9].includes(q.c))
const ends = (S) =>
  S.strokes.filter((q) => q.t == 'road' && !q.o).flatMap((q) => [q.p.slice(0, 2), q.p.slice(-2)])
const join = (S, pt, w) => {
  let best = null,
    bd = Math.max(1.5, w / 2)
  for (const e of ends(S)) {
    const d = Math.hypot(e[0] - pt[0], e[1] - pt[1])
    if (d < bd) {
      bd = d
      best = e
    }
  }
  return best
}
/* Drop hand shake, then round the corners to suit the road width. */
function rdp(p, e) {
  if (p.length < 3) return p
  const [a, b] = [p[0], p[p.length - 1]],
    l = Math.hypot(b[0] - a[0], b[1] - a[1])
  let m = 0,
    k = 0
  for (let i = 1; i < p.length - 1; i++) {
    const d = l
      ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l
      : Math.hypot(p[i][0] - a[0], p[i][1] - a[1])
    if (d > m) {
      m = d
      k = i
    }
  }
  return m > e ? [...rdp(p.slice(0, k + 1), e).slice(0, -1), ...rdp(p.slice(k), e)] : [a, b]
}
function smooth(p, w, closed) {
  p = rdp(p, 1)
  const o = [p[0]]
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])))
    for (let j = 1; j <= n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n])
  }
  let q = o
  const R = Math.max(3, Math.round(w * 0.8)),
    n = closed ? o.length - 1 : o.length
  for (let t = 0; t < 2; t++)
    q = q.map((_, i) => {
      const k = closed ? Math.min(R, n >> 2) : Math.min(R, i, n - 1 - i)
      let x = 0,
        z = 0
      for (let d = -k; d <= k; d++) {
        const v = q[closed ? (((i + d) % n) + n) % n : i + d]
        x += v[0]
        z += v[1]
      }
      return [x / (2 * k + 1), z / (2 * k + 1)]
    })
  return rdp(q, 0.06)
}
const flatP = (p) => p.flat().map((v) => Math.round(v * 100) / 100)

/* Turns raw pointer positions into the stroke that gets stored. */
export function strokeFrom(S, raw) {
  const t = S.tool,
    w = brushWidth(S)
  if (t == 'block' || t == 'erase')
    return {
      t,
      w,
      ...(t == 'block' ? { c: S.bc } : {}),
      p: flatP(
        rdp(
          raw.map((p) => snap(p, w)),
          0.01,
        ),
      ),
    }
  const a = join(S, raw[0], w) || snap(raw[0], w),
    end = raw[raw.length - 1]
  let b = join(S, end, w)
  const j0 = !!join(S, raw[0], w)
  let j1 = !!b
  b ||= snap(end, w)
  if (t == 'line') {
    if (!j1) {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        g = Math.atan2(dz, dx) / (Math.PI / 4),
        n = Math.round(g)
      if (Math.abs(g - n) < 0.14) {
        const l = Math.max(Math.abs(dx), Math.abs(dz))
        b = [
          a[0] + Math.round(Math.cos((n * Math.PI) / 4)) * l,
          a[1] + Math.round(Math.sin((n * Math.PI) / 4)) * l,
        ]
      }
    }
    return { t: 'road', w, p: flatP(a[0] == b[0] && a[1] == b[1] ? [a] : [a, b]), j0, j1 }
  }
  let len = 0
  for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])
  const o = len > 4 * w && Math.hypot(end[0] - raw[0][0], end[1] - raw[0][1]) < Math.max(2, w * 0.7)
  if (o) {
    b = a
    j1 = j0
  }
  if (len < 1.5 || (!o && a[0] == b[0] && a[1] == b[1])) return { t: 'road', w, p: flatP([a]) }
  return { t: 'road', w, p: flatP(smooth([a, ...raw.slice(1, -1), b], w, o)), j0, j1, ...(o ? { o: 1 } : {}) }
}
