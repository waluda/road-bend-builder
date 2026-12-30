/*
 * Multi-lane highways. The road is described once as a cross-section (barrier, shoulder, edge line, lanes,
 * edge line, central strip and the same again), then swept along a path.
 *
 * Cell codes on top of the ones in geometry.js:
 * 11 shoulder, 12 central strip, 13 middle line, 14 shoulder with a barrier on it, 15 strip with a barrier on it.
 */
const smooth = (t) => t * t * (3 - 2 * t)

/** Positions across the road, counted in blocks from the left edge. */
export function crossSection(S) {
  const wall = S.wall ? 1 : 0
  const lanes = S.lanes * S.lw + S.lanes - 1
  const way = lanes + 2
  const outer = wall + S.shd
  const ways = S.one ? 1 : 2
  const strip = S.one ? 0 : S.med
  const width = 2 * outer + ways * way + strip
  const starts = S.one ? [outer] : [outer, outer + way + strip]
  const dividers = starts.flatMap((s) =>
    Array.from({ length: S.lanes - 1 }, (_, i) => s + (i + 1) * (S.lw + 1)),
  )
  const edges = [outer, width - outer - 1]
  const inner = S.one ? [] : [outer + way - 1, outer + way + strip]
  return {
    width,
    outer,
    dividers,
    edges,
    inner,
    strip,
    walls: wall ? [0, width - 1] : [],
    stripWall: strip && S.mb ? outer + way + Math.floor(strip / 2) : -1,
    zone: (u) =>
      u < outer || u >= width - outer
        ? 'shoulder'
        : strip && u >= outer + way && u < outer + way + strip
          ? 'strip'
          : 'road',
  }
}

const rampSize = (S) => {
  const cut = crossSection(S)
  const wall = S.wall ? 1 : 0
  const width = S.lw + 2 + 2 * (1 + wall)
  const from = cut.width / 2 - cut.outer - 1 - S.lw / 2 // middle of the outside lane
  const to = cut.width / 2 + width / 2 + 2
  const taper = Math.max(28, Math.ceil((to - from) * 4))
  const turn = S.lw + 9
  return { width, from, to, taper, turn, wall, need: 6 + taper + turn + width / 2 + 2 }
}
/** The shortest highway that has room for its ramps. */
const shortest = (S) =>
  S.ramps && S.hs !== 1 ? Math.ceil(rampSize(S).need * (S.ramps === 3 || !S.one ? 2 : 1)) + 4 : 0

/** Straights and S-bends grow, in steps of 16, when the chosen length has no room for the ramps or the turn. */
export const lengthOf = (S) => {
  const shift = S.hs === 2 ? S.hshift : 0
  const gentle = Math.sqrt(6 * shift * (crossSection(S).width / 2 + 6))
  const least = Math.max(shift * 2, gentle, shortest(S))
  return least > S.hlen ? Math.ceil(least / 16) * 16 : S.hlen
}

/** The middle of the road in local space, heading +y, as points with their distance from the start. */
function centrePath(S, width) {
  const c = width % 2 ? 0.5 : 0
  const pts = []
  if (S.hs === 1) {
    const R = S.r + width / 2
    const A = (Math.min(S.a, 350) * Math.PI) / 180
    const n = Math.max(12, Math.ceil(A * R))
    if (S.lead) pts.push([R, -S.lead])
    for (let i = 0; i <= n; i++) pts.push([R * Math.cos((A * i) / n), R * Math.sin((A * i) / n)])
    if (S.lead) pts.push([R * Math.cos(A) - S.lead * Math.sin(A), R * Math.sin(A) + S.lead * Math.cos(A)])
  } else {
    const shift = S.hs === 2 ? S.hshift : 0
    const length = lengthOf(S)
    const n = shift ? length : 1
    for (let i = 0; i <= n; i++) pts.push([c + shift * smooth(i / n), (length * i) / n])
  }
  let run = 0
  return pts.map((p, i) => {
    if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
    return [...p, run]
  })
}
/** Returns a function that gives the point at distance `s`, moved `o` blocks to the right. */
function follow(path) {
  const total = path[path.length - 1][2]
  const normal = (i) => {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(path.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
  }
  const at = (s, o) => {
    let i = 1
    while (i < path.length - 1 && path[i][2] < s) i++
    const [a, b] = [path[i - 1], path[i]]
    const t = (s - a[2]) / (b[2] - a[2])
    const [m, n] = [normal(i - 1), normal(i)]
    const k = Math.min(1, Math.max(0, t))
    return [0, 1].map((d) => a[d] + (b[d] - a[d]) * t + o * (m[d] + (n[d] - m[d]) * k))
  }
  return { at, total }
}

function rampPaths(S, total) {
  if (!S.ramps || S.hs === 1) return []
  const { from, to, taper, turn } = rampSize(S)
  const exit = []
  for (let i = 0; i <= taper; i++) exit.push([6 + i, from + (to - from) * smooth(i / taper)])
  for (let i = 1; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2)
    exit.push([6 + taper + turn * Math.sin(a), to + turn * (1 - Math.cos(a))])
  }
  exit.push([6 + taper + turn, to + turn + 6])
  const entry = exit.map(([s, o]) => [total - s, o])
  const right = [...(S.ramps & 1 ? [exit] : []), ...(S.ramps & 2 ? [entry] : [])]
  // The other direction is the same road turned round.
  return S.one ? right : [...right, ...right.map((p) => p.map(([s, o]) => [total - s, -o]))]
}

export function rasterHighway(S, { toWorld, pathCells, mix }) {
  const cut = crossSection(S)
  const path = centrePath(S, cut.width)
  const { at, total } = follow(path)
  const world = (p) => toWorld(S, p[0], p[1])
  const ramps = rampPaths(S, total).map((p) => p.map(([s, o]) => world(at(s, o))))
  const middle = path.map(world)
  const size = rampSize(S)

  let ax = Infinity
  let az = Infinity
  let bx = -Infinity
  let bz = -Infinity
  for (const [list, m] of [[middle, cut.width / 2 + 2], ...ramps.map((r) => [r, size.width / 2 + 2])])
    for (const [x, z] of list) {
      ax = Math.min(ax, x - m)
      bx = Math.max(bx, x + m)
      az = Math.min(az, z - m)
      bz = Math.max(bz, z + m)
    }
  ax = Math.floor(ax)
  az = Math.floor(az)
  const N = Math.ceil(bx) - ax + 1
  const NZ = Math.ceil(bz) - az + 1
  const top = new Uint8Array(N * NZ)
  const isRamp = new Uint8Array(N * NZ)
  const pillar = new Uint8Array(N * NZ)
  const road = (n) => mix(S, (n % N) + ax, Math.floor(n / N) + az)
  const index = (x, z) => (z - az) * N + x - ax

  /** Cells within `width` of a path, with their place across (u) and along (s) it. */
  const sweep = (pts, width) => {
    const h = width / 2
    const out = new Map()
    let run = 0
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1]
      const dx = pts[i][0] - x
      const dz = pts[i][1] - z
      const l2 = dx * dx + dz * dz
      const len = Math.sqrt(l2)
      for (let cz = Math.floor(Math.min(z, z + dz) - h); cz <= Math.max(z, z + dz) + h; cz++)
        for (let cx = Math.floor(Math.min(x, x + dx) - h); cx <= Math.max(x, x + dx) + h; cx++) {
          const px = cx + 0.5 - x
          const pz = cz + 0.5 - z
          const t = (px * dx + pz * dz) / l2
          const k = Math.min(1, Math.max(0, t))
          const d = Math.hypot(px - k * dx, pz - k * dz)
          if (d > h - 1e-4) continue
          const n = index(cx, cz)
          const was = out.get(n)
          if (was && was.d <= d + 1e-6) continue
          const side = (dx * pz - dz * px < 0 ? -1 : 1) * (S.side ? -1 : 1)
          const cap = (i === 1 && t * len < -1e-3) || (i === pts.length - 1 && (t - 1) * len > 1e-3)
          out.set(n, { d, u: Math.floor(d * side + h + 1e-6), s: run + k * len, cap })
        }
      run += len
    }
    for (const [n, c] of out) if (c.cap) out.delete(n)
    return out
  }
  const trace = (pts, fn) => pathCells(pts.flat()).forEach(([x, z]) => fn(index(x, z)))
  /** The same path moved sideways to the middle of position `u`. */
  const beside = (u) => {
    const o = u + 0.5 - cut.width / 2
    return path.map((p) => world(at(p[2], o)))
  }
  const besideRamp = (p, u) => {
    const o = (u + 0.5 - size.width / 2) * (S.side ? -1 : 1)
    return p.map(([x, z], i) => {
      const a = p[Math.max(0, i - 1)]
      const b = p[Math.min(p.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [x - ((b[1] - a[1]) / l) * o, z + ((b[0] - a[0]) / l) * o]
    })
  }

  for (const p of ramps) {
    const cells = sweep(p, size.width)
    const edge = 1 + size.wall
    for (const [n, c] of cells) {
      const isRoad = c.u >= edge && c.u < size.width - edge
      if (isRoad) {
        top[n] = road(n)
        isRamp[n] = 1
      } else if (!isRamp[n]) top[n] = 11
    }
    for (const u of [edge, size.width - edge - 1])
      trace(besideRamp(p, u), (n) => isRamp[n] && cells.has(n) && (top[n] = 5))
    if (size.wall)
      for (const u of [0, size.width - 1])
        trace(besideRamp(p, u), (n) => !isRamp[n] && cells.has(n) && (top[n] = 14))
  }

  const cells = sweep(middle, cut.width)
  for (const [n, c] of cells) {
    const zone = cut.zone(c.u)
    if (zone === 'road') top[n] = road(n)
    else if (zone === 'strip') top[n] = 12
    else if (!isRamp[n]) top[n] = 11
  }
  const period = S.dash + S.gap
  // Both ends fall in the middle of a dash, so that the pattern carries on in the next piece.
  const fit = (Math.max(1, Math.round(total / period)) * period) / total
  const dashed = (n) => (cells.get(n).s * fit + S.dash / 2) % period < S.dash
  const on = (u, fn) => trace(beside(u), (n) => cells.has(n) && fn(n))
  for (const u of cut.dividers) on(u, (n) => dashed(n) && (top[n] = 5))
  // Beside a ramp the edge line is broken, because cars cross it there.
  for (const u of cut.edges) on(u, (n) => (!isRamp[n] || dashed(n)) && (top[n] = 5))
  for (const u of cut.inner) on(u, (n) => (top[n] = cut.strip ? 5 : 13))
  for (const u of cut.walls) on(u, (n) => !isRamp[n] && (top[n] = 14))
  if (cut.stripWall >= 0) on(cut.stripWall, (n) => (top[n] = 15))

  // Close single gaps in the wedge between the road and a ramp.
  for (let n = N; n < top.length - N; n++)
    if (!top[n] && top[n - 1] && top[n + 1] && top[n - N] && top[n + N]) top[n] = 11

  if (S.elev) {
    const post = ([x, z]) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const n = index(Math.floor(x) + i, Math.floor(z) + j)
          if (top[n]) pillar[n] = 1
        }
    }
    const across = Math.max(1, Math.round(cut.width / 14))
    const along = Math.max(1, Math.round(total / S.pgap))
    for (let i = 0; i < along; i++)
      for (let j = 0; j < across; j++)
        post(world(at(((i + 0.5) * total) / along, ((j + 0.5) / across - 0.5) * cut.width)))
    for (const p of ramps) for (const k of [0.62, 0.99]) post(p[Math.floor((p.length - 1) * k)])
  }

  let x0 = N
  let x1 = -1
  let z0 = NZ
  let z1 = -1
  top.forEach((v, n) => {
    if (!v) return
    x0 = Math.min(x0, n % N)
    x1 = Math.max(x1, n % N)
    z0 = Math.min(z0, Math.floor(n / N))
    z1 = Math.max(z1, Math.floor(n / N))
  })
  return { top, pillar, N, ex: -ax, ez: -az, x0, x1, z0, z1 }
}
