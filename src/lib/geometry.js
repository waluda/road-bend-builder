import { by } from './blocks.js'
import { cityStrokes } from './city.js'
import { hash } from './hash.js'
import { rasterHighway } from './highway.js'

/*
 * Cell codes in a raster: 1 road, 2 road mix-in, 3 kerb, 4 kerb stripe, 5 centre line, 9 free block, 10 second road mix-in.
 * Highways add 11 to 15, see highway.js.
 * The finished model adds 6 foundation, 7 kerb top, 8 kerb stripe top, 16 highway barrier.
 */
const R0 = Math.PI / 180
export const LIMIT = 300
/* The bend is worked out in local space: centre at 0,0 and the road starting on the +x axis. */
export const toLocal = (S, x, z) => {
  for (let i = 0; i < S.head; i++) [x, z] = [z, -x]
  return [S.side ? -x : x, -z]
}
export const toWorld = (S, lx, ly) => {
  let x = S.side ? -lx : lx,
    z = -ly
  for (let i = 0; i < S.head; i++) [x, z] = [-z, x]
  return [x, z]
}
/* Which road block a cell gets. */
const mix = (S, x, z) => {
  if (!S.mix && !S.mix2) return 1
  const h = hash(x, z, S.seed) * 100
  return h < S.mix ? 2 : h < S.mix + S.mix2 ? 10 : 1
}
const isRoad = (c) => c === 1 || c === 2 || c === 5 || c === 10
/* Worn edges lose some of their kerb blocks. */
const worn = (S, x, z) => S.worn > 0 && hash(x, z, S.seed + 77) * 100 < S.worn

export function rasterBend(S) {
  const { r, w, a, k, lead } = S,
    E = r + w + k + (a < 360 ? lead : 0) + 2,
    N = 2 * E,
    top = new Uint8Array(N * N),
    mid = r + w / 2,
    A = a * R0,
    cA = Math.cos(A),
    sA = Math.sin(A)
  const lineOn = S.ln && w > 2,
    lm = w % 2 ? mid : mid - 0.5,
    mj = Math.max(Math.abs(cA), Math.abs(sA)),
    cen = [] /* centre line: one block per step along the longer axis, so it never doubles up */
  const ring = (x, y) => {
      const p = Math.abs(x),
        q = Math.abs(y),
        m = Math.max(p, q),
        n = Math.min(p, q),
        e = m - Math.sqrt(Math.max(0, lm * lm - n * n))
      return e > -0.5 && e <= 0.5
    },
    onRing = (x, y) => {
      const p = Math.abs(x),
        q = Math.abs(y)
      return ring(p, q) && !(p == q && ring(p, q - 1))
    }
  let x0 = N,
    x1 = -1,
    z0 = N,
    z1 = -1
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const wx = i - E + 0.5,
        wz = j - E + 0.5,
        [lx, ly] = toLocal(S, wx, wz)
      let best = 0,
        s = 0
      const test = (d, along, arc) => {
        let c = 0
        if (d >= r && d < r + w) {
          const e = (d - lm) / mj
          c = lineOn && (arc ? onRing(lx, ly) : e > -0.5 + 1e-6 && e <= 0.5 + 1e-6) ? 5 : 1
        } else if (k && d >= r - k && d < r && S.ks != 2) c = 3
        else if (k && d >= r + w && d < r + w + k && S.ks != 1) c = 3
        if (c && (!best || (best == 3 && c != 3))) {
          best = c
          s = along
        }
      }
      let th = Math.atan2(ly, lx)
      if (th < 0) th += 2 * Math.PI
      if (a >= 360 || th <= A + 1e-9) test(Math.hypot(lx, ly), th * mid, 1)
      if (a < 360 && lead) {
        if (ly < 0 && ly > -lead) test(lx, ly)
        const qx = lx * cA + ly * sA,
          qy = -lx * sA + ly * cA
        if (qy > 1e-9 && qy < lead) test(qx, A * mid + qy)
      }
      if (!best) continue
      if (best == 5) cen.push([s, j * N + i])
      if (best == 1) best = mix(S, i - E, j - E)
      if (best == 3 && worn(S, i - E, j - E)) continue
      if (best == 3 && S.st && ((Math.floor(s / S.st) % 2) + 2) % 2) best = 4
      top[j * N + i] = best
      x0 = Math.min(x0, i)
      x1 = Math.max(x1, i)
      z0 = Math.min(z0, j)
      z1 = Math.max(z1, j)
    }
  if (S.ln == 1) {
    /* dashes are counted in blocks and mirrored about the middle of the bend */
    cen.sort((p, q) => p[0] - q[0])
    const n = cen.length,
      P0 = S.dash + S.gap,
      P = a >= 360 ? n / Math.max(1, Math.round(n / P0)) : P0
    cen.forEach(([, at], i) => {
      const u = (i - (n - 1) / 2) / P + (S.dash % 2 == n % 2 ? 0 : 0.5 / P)
      if (Math.abs(u - Math.round(u)) * P >= S.dash / 2) top[at] = mix(S, (at % N) - E, ((at / N) | 0) - E)
    })
  }
  if (x1 < 0) {
    x0 = x1 = z0 = z1 = E
  }
  return { top, N, ex: E, ez: E, x0, x1, z0, z1 }
}

/* Painted roads: each stroke is a path, laid down in order. */
function pathCells(p, closed) {
  const o = []
  const put = (x, z) => {
    const c = [Math.floor(x - 0.01), Math.floor(z - 0.01)],
      l = o[o.length - 1]
    if (l && l[0] == c[0] && l[1] == c[1]) return
    const q = o[o.length - 2]
    if (q && Math.abs(q[0] - c[0]) < 2 && Math.abs(q[1] - c[1]) < 2) o.pop()
    o.push(c)
  }
  for (let i = 0; i + 3 < p.length; i += 2) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) * 8))
    for (let j = i ? 1 : 0; j <= n; j++)
      put(p[i] + ((p[i + 2] - p[i]) * j) / n, p[i + 1] + ((p[i + 3] - p[i + 1]) * j) / n)
  }
  if (closed && o.length > 3 && o[0][0] == o[o.length - 1][0] && o[0][1] == o[o.length - 1][1]) o.pop()
  return o
}
const dashOn = (S, i, n, closed) => {
  if (S.ln == 2) return 1
  const P0 = S.dash + S.gap,
    P = closed ? n / Math.max(1, Math.round(n / P0)) : P0,
    u = (i - (n - 1) / 2) / P + (S.dash % 2 == n % 2 ? 0 : 0.5 / P)
  return Math.abs(u - Math.round(u)) * P < S.dash / 2
}
export function rasterPaint(S, live) {
  const mixed = (x, z) => mix(S, x, z)
  const Q = live ? [...S.strokes, live] : S.strokes
  let ax = 1e9,
    az = 1e9,
    bx = -1e9,
    bz = -1e9
  for (const q of Q) {
    const m = q.w / 2 + S.k + 2
    for (let i = 0; i < q.p.length; i += 2) {
      ax = Math.min(ax, q.p[i] - m)
      bx = Math.max(bx, q.p[i] + m)
      az = Math.min(az, q.p[i + 1] - m)
      bz = Math.max(bz, q.p[i + 1] + m)
    }
  }
  if (!Q.length) ax = az = bx = bz = 0
  ax = Math.floor(ax)
  az = Math.floor(az)
  const N = Math.ceil(bx) - ax + 1,
    NZ = Math.ceil(bz) - az + 1,
    top = new Uint8Array(N * NZ),
    D = new Float32Array(N * NZ).fill(1e9),
    SS = new Float32Array(N * NZ),
    SG = new Int8Array(N * NZ),
    CAP = new Uint8Array(N * NZ)
  for (const q of Q) {
    if (q.t == 'square') {
      const h = q.w / 2
      for (let z = Math.floor(q.p[1] - h - S.k); z < q.p[1] + h + S.k; z++)
        for (let x = Math.floor(q.p[0] - h - S.k); x < q.p[0] + h + S.k; x++) {
          const n = (z - az) * N + x - ax,
            d = Math.max(Math.abs(x + 0.5 - q.p[0]), Math.abs(z + 0.5 - q.p[1]))
          if (d < h) top[n] = mixed(x, z)
          else if (!top[n] && d < h + S.k && !worn(S, x, z)) top[n] = 3
        }
      continue
    }
    const p = q.p,
      road = q.t == 'road',
      reach = q.w / 2 + (road ? S.k : 0) + 0.01,
      hit = []
    let run = 0
    const segs = Math.max(1, p.length / 2 - 1)
    for (let i = 0; i < segs; i++) {
      const x = p[2 * i],
        z = p[2 * i + 1],
        X = p[2 * i + 2] ?? x,
        Z = p[2 * i + 3] ?? z,
        dx = X - x,
        dz = Z - z,
        l2 = dx * dx + dz * dz,
        len = Math.sqrt(l2)
      const i0 = Math.max(0, Math.floor(Math.min(x, X) - reach) - ax),
        i1 = Math.min(N - 1, Math.ceil(Math.max(x, X) + reach) - ax),
        j0 = Math.max(0, Math.floor(Math.min(z, Z) - reach) - az),
        j1 = Math.min(NZ - 1, Math.ceil(Math.max(z, Z) + reach) - az)
      for (let j = j0; j <= j1; j++)
        for (let c = i0; c <= i1; c++) {
          const px = c + ax + 0.5 - x,
            pz = j + az + 0.5 - z,
            t = l2 ? (px * dx + pz * dz) / l2 : 0,
            u = Math.min(1, Math.max(0, t)),
            d = Math.hypot(px - u * dx, pz - u * dz)
          if (d > reach) continue
          const n = j * N + c
          if (D[n] > 1e8) hit.push(n)
          if (d < D[n] - 1e-5) {
            D[n] = d
            SS[n] = run + u * len
            SG[n] = dx * pz - dz * px < 0 ? -1 : 1
            CAP[n] =
              l2 &&
              !q.o &&
              ((i == 0 && !q.j0 && t * len < -1e-3) || (i == segs - 1 && !q.j1 && (t - 1) * len > 1e-3))
                ? 1
                : 0
          }
        }
      run += len
    }
    const line = new Set()
    if (road && S.ln && !q.n && q.w > 2 && p.length > 2) {
      const cs = pathCells(p, q.o)
      cs.forEach(([x, z], i) => {
        if (dashOn(S, i, cs.length, q.o)) line.add((z - az) * N + x - ax)
      })
    }
    const h = q.w / 2
    for (const n of hit) {
      const d = D[n],
        was = top[n],
        cx0 = (n % N) + ax,
        cz0 = ((n / N) | 0) + az
      D[n] = 1e9
      if (q.t == 'erase') {
        if (d < h || q.w == 1) top[n] = 0
        continue
      }
      if (q.t == 'block') {
        if (d < h || q.w == 1) top[n] = q.c
        continue
      }
      if (CAP[n]) continue
      if (d < h - 1e-4) top[n] = (q.n ? was == 5 : line.has(n) && !isRoad(was)) ? 5 : mixed(cx0, cz0)
      else if (
        S.k &&
        d < h + S.k - 1e-4 &&
        !was &&
        !((S.ks == 1 && SG[n] > 0) || (S.ks == 2 && SG[n] < 0)) &&
        !worn(S, cx0, cz0)
      )
        top[n] = S.st && Math.floor(SS[n] / S.st) % 2 ? 4 : 3
    }
  }
  let x0 = N,
    x1 = -1,
    z0 = NZ,
    z1 = -1
  top.forEach((v, n) => {
    if (v) {
      const x = n % N,
        z = (n / N) | 0
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      z0 = Math.min(z0, z)
      z1 = Math.max(z1, z)
    }
  })
  if (x1 < 0) x0 = x1 = z0 = z1 = 0
  return { top, N, ex: -ax, ez: -az, x0, x1, z0, z1 }
}

/* Turns a top-down raster into a 3D model with foundation and raised kerbs. */
function stack(S, { top, pillar, N, ex, ez, x0, x1, z0, z1 }) {
  const k = S.k,
    W = x1 - x0 + 1,
    L = z1 - z0 + 1,
    highway = S.mode == 'highway',
    lift = highway ? S.elev : 0,
    bd = lift + S.base,
    up = highway ? (S.wall || (S.mb && S.med && !S.one) ? 1 : 0) : k && S.kh ? 1 : 0,
    H = bd + 1 + up,
    g = new Uint8Array(W * H * L),
    b = S.b
  const slabOf = (id) => (by[id]?.sv <= S.ver ? by[id].s : ''),
    pal = [
      null,
      { id: b.road },
      { id: b.mixb },
      { id: b.kerb },
      { id: b.stripe },
      { id: b.line },
      { id: b.base },
    ]
  const half = S.kh == 1
  ;[b.kerb, b.stripe].forEach((id, i) => (pal[7 + i] = { id, slab: (half && slabOf(id)) || '' }))
  pal[9] = { id: b.free }
  pal[10] = { id: b.mixc }
  pal[11] = { id: b.shoulder }
  pal[12] = { id: b.median }
  pal[13] = { id: b.cline }
  pal[16] = { id: b.wall }
  const msg = half && k && !highway ? [b.kerb, ...(S.st ? [b.stripe] : [])].filter((id) => !slabOf(id)) : []
  for (let z = 0; z < L; z++)
    for (let x = 0; x < W; x++) {
      const c = top[(z + z0) * N + x + x0]
      if (!c) continue
      const post = lift && pillar[(z + z0) * N + x + x0]
      for (let y = post ? 0 : lift; y < bd; y++) g[(y * L + z) * W + x] = 6
      g[(bd * L + z) * W + x] = c > 13 ? c - 3 : c
      if (c > 13) g[((bd + 1) * L + z) * W + x] = 16
      if (up && (c == 3 || c == 4)) g[((bd + 1) * L + z) * W + x] = c + 4
    }
  let total = 0
  for (const v of g) if (v) total++
  return { W, H, L, g, ox: ex - x0, oz: ez - z0, pal, total, noSlab: [...new Set(msg)] }
}

export function build(S, live) {
  if (S.mode == 'highway') return stack(S, rasterHighway(S, { toWorld, pathCells, mix }))
  if (S.mode == 'bend') return stack(S, rasterBend(S))
  return stack(S, rasterPaint(S.mode == 'city' ? { ...S, strokes: cityStrokes(S) } : S, live))
}
export const topAt = (M, x, z) => {
  for (let y = M.H - 1; y >= 0; y--) {
    const v = M.g[(y * M.L + z) * M.W + x]
    if (v) return v
  }
  return 0
}

/* The current bend as a painted stroke. */
export function bendStroke(S) {
  const m = S.r + S.w / 2,
    A = S.a * R0,
    full = S.a >= 360,
    n = Math.max(8, Math.ceil(A * m)),
    p = []
  if (!full && S.lead) p.push(toWorld(S, m, -S.lead))
  for (let i = 0; i <= n; i++) {
    const t = (A * i) / n
    p.push(toWorld(S, m * Math.cos(t), m * Math.sin(t)))
  }
  if (!full && S.lead) {
    const q = S.lead
    p.push(toWorld(S, m * Math.cos(A) - q * Math.sin(A), m * Math.sin(A) + q * Math.cos(A)))
  }
  return { t: 'road', w: S.w, p: p.flat().map((v) => Math.round(v * 100) / 100), ...(full ? { o: 1 } : {}) }
}
