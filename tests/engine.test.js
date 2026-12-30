import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { bendStroke, build } from '../src/lib/geometry.js'
import { fillCommands, materials } from '../src/lib/lists.js'
import { gzip, litematic, packBits, schem } from '../src/lib/nbt.js'
import { okStroke, strokeFrom } from '../src/lib/strokes.js'
import { NEWEST, OLDEST, by } from '../src/lib/blocks.js'
import { PLANS, cityStrokes } from '../src/lib/city.js'
import { crossSection } from '../src/lib/highway.js'
import { turnCamera, viewOf, visibleFaces } from '../src/lib/iso-gl.js'
import { HIGHWAYS, STYLES } from '../src/lib/presets.js'
import { defaults, sanitize } from '../src/store.js'

const make = (o = {}) => ({ ...defaults(), ...o })

describe('bends', () => {
  it('builds the default quarter turn', () => {
    const M = build(make())
    expect([M.W, M.L, M.H, M.total]).toEqual([13, 13, 1, 122])
  })
  it.each([0, 1, 2, 3])('keeps its size when turned %i quarters', (head) => {
    const s = { r: 9, w: 5, a: 135, lead: 6, ln: 0 }
    expect(build(make({ ...s, head })).total).toBe(build(make(s)).total)
  })
  it.each([{}, { r: 20, w: 9, a: 180, lead: 10 }, { r: 10, a: 360 }])(
    'matches the same bend added to a painting: %o',
    (o) => {
      const S = make(o)
      const painted = build({ ...S, mode: 'paint', strokes: [bendStroke(S)] })
      const M = build(S)
      expect([painted.W, painted.L, painted.total]).toEqual([M.W, M.L, M.total])
    },
  )
  it('lifts the kerb by a slab, or a full block when there is no slab', () => {
    const M = build(make({ kh: 1 }))
    expect(M.H).toBe(2)
    expect(materials(M).some((m) => m.key === 'smooth_stone_slab')).toBe(true)
    const b = { ...defaults().b, kerb: 'gravel' }
    expect(build(make({ kh: 1, b })).noSlab).toEqual(['gravel'])
  })
})

describe('painting', () => {
  const line = (x, z, X, Z) => ({ t: 'road', w: 5, p: [x, z, X, Z] })
  it('leaves no kerb inside a junction', () => {
    const M = build(
      make({ mode: 'paint', ln: 0, strokes: [line(-15.5, 0.5, 15.5, 0.5), line(0.5, -15.5, 0.5, 15.5)] }),
    )
    const at = (x, z) => M.g[(z + M.oz) * M.W + x + M.ox]
    for (let i = -2; i <= 2; i++) for (let j = -5; j <= 5; j++) expect([at(i, j), at(j, i)]).toEqual([1, 1])
  })
  it('closes a loop that ends where it began', () => {
    const path = Array.from({ length: 60 }, (_, i) => [15 * Math.cos(i / 9.4), 15 * Math.sin(i / 9.4)])
    const s = strokeFrom(make({ mode: 'paint', w: 5 }), path)
    expect(s.o).toBe(1)
    expect(okStroke(s)).toBe(true)
  })
  it('erases', () => {
    const strokes = [line(0.5, 0.5, 20.5, 0.5), { t: 'erase', w: 19, p: [10.5, 0.5] }]
    expect(build(make({ mode: 'paint', strokes })).total).toBeLessThan(
      build(make({ mode: 'paint', strokes: strokes.slice(0, 1) })).total,
    )
  })
})

describe('files', () => {
  it('packs indexes across the edges of 64-bit words', () => {
    const d = Array.from({ length: 50 }, (_, i) => i % 8)
    const out = packBits(d, 3)
    const words = Array.from({ length: out.length / 8 }, (_, i) =>
      new DataView(out.buffer).getBigUint64(i * 8),
    )
    const all = words.reduce((n, w, i) => n | (w << BigInt(64 * i)), 0n)
    expect(d.map((_, i) => Number((all >> BigInt(i * 3)) & 7n))).toEqual(d)
  })
  it.each([
    ['litematic', (M, S) => litematic(M, S, 'test'), 'BlockStatePalette'],
    ['schem', schem, 'PaletteMax'],
  ])('writes a gzipped .%s', async (_, write, tag) => {
    const S = make()
    const data = gunzipSync(await gzip(write(build(S), S)))
    expect(data[0]).toBe(10)
    expect(data.includes(tag)).toBe(true)
    expect(data.includes('minecraft:gray_concrete')).toBe(true)
  })
  it('fills every block once', () => {
    const M = build(make({ base: 2, kh: 2 }))
    const n = fillCommands(M).reduce((t, c) => {
      const [x, , , X] = c.match(/~\d+/g).map((v) => +v.slice(1))
      return t + X - x + 1
    }, 0)
    expect(n).toBe(M.total)
  })
})

it('ignores bad saved settings', () => {
  const s = sanitize({
    r: 9999,
    w: 'x',
    mode: 'nope',
    yaw: 999,
    tilt: -5,
    b: { road: '<b>' },
    strokes: [{ t: 'road', w: 5, p: [1, NaN] }, null],
  })
  expect([s.r, s.w, s.mode, s.yaw, s.tilt, s.b.road, s.strokes.length]).toEqual([
    128,
    7,
    'bend',
    360,
    10,
    'gray_concrete',
    0,
  ])
})

describe('towns', () => {
  const reach = (M) => {
    // Every street has to connect: flood the road from its first block.
    const road = (i) => [1, 2, 5, 10].includes(M.g[i])
    const start = M.g.findIndex((_, i) => road(i))
    const seen = new Set([start])
    const todo = [start]
    while (todo.length) {
      const i = todo.pop()
      const x = i % M.W
      for (const n of [x ? i - 1 : -1, x < M.W - 1 ? i + 1 : -1, i - M.W, i + M.W])
        if (n >= 0 && n < M.W * M.L && !seen.has(n) && road(n)) {
          seen.add(n)
          todo.push(n)
        }
    }
    return [seen.size, M.g.filter((_, i) => road(i)).length]
  }
  it.each(PLANS.map((p) => p.value))('%s is one connected network that fits its size', (plan) => {
    for (let i = 0; i < 60; i++) {
      const size = 48 + ((i * 37) % 193)
      const S = make({
        mode: 'city',
        plan,
        size,
        plot: 12 + ((i * 7) % 50),
        vary: (i * 23) % 101,
        cseed: i,
        sq: (i * 5) % 40,
        w: 3 + (i % 9),
        sw: 2 + (i % 4),
      })
      const strokes = cityStrokes(S)
      expect(strokes.every(okStroke)).toBe(true)
      const M = build(S)
      const [joined, all] = reach(M)
      expect([plan, i, joined]).toEqual([plan, i, all])
      expect(Math.max(M.W, M.L)).toBeLessThanOrEqual(size + 2 * S.w + 2 * S.sw + 12)
    }
  })
  it('stays the same when it is moved to Paint', () => {
    const S = make({ mode: 'city', plan: 'old', sq: 15 })
    const saved = sanitize(JSON.parse(JSON.stringify({ ...S, mode: 'paint', strokes: cityStrokes(S) })))
    expect(build(saved).total).toBe(build(S).total)
  })
})

describe('versions', () => {
  it('knows every block that a style uses', () => {
    for (const s of STYLES) for (const id of Object.values(s.patch.b)) expect(by[id]?.id).toBe(id)
  })
  it('offers medieval and modern roads in 1.21, and more in 26.3', () => {
    const count = (v) => STYLES.filter((s) => s.since <= v).length
    expect(STYLES.filter((s) => s.group === 'Medieval').every((s) => s.since <= OLDEST)).toBe(true)
    expect(count(NEWEST)).toBe(STYLES.length)
    expect(count(OLDEST)).toBeLessThan(count(4189))
    expect(count(4189)).toBeLessThan(count(4903))
  })
  it('only uses concrete slabs where they exist', () => {
    const b = { ...defaults().b, kerb: 'white_concrete' }
    expect(build(make({ kh: 1, b })).noSlab).toEqual([])
    expect(build(make({ kh: 1, b, ver: 4903 })).noSlab).toEqual(['white_concrete'])
  })
  it('moves old saved settings to the newest version', () => {
    expect(sanitize({ ver: 4189 }).ver).toBe(NEWEST)
    expect(sanitize({ format: 2, ver: 4189 }).ver).toBe(4189)
    expect(sanitize({ format: 2, ver: 100 }).ver).toBe(OLDEST)
  })
})

describe('highways', () => {
  const way = (o) => make({ mode: 'highway', ...o })
  /** Flat codes from above, with the barrier replaced by what it stands on. */
  const deck = (M, S) => Array.from({ length: M.W * M.L }, (_, i) => M.g[(S.elev + S.base) * M.W * M.L + i])

  it('has the right number of lanes, lines and barriers', () => {
    for (const lanes of [1, 2, 4, 6])
      for (const med of [0, 1, 4]) {
        const S = way({ lanes, med, lw: 3, shd: 2, dash: 8, gap: 1, hlen: 40 })
        const M = build(S)
        expect([M.W, M.L]).toEqual([crossSection(S).width, 40])
        const row = deck(M, S).slice(20 * M.W, 21 * M.W)
        const count = (c) => row.filter((v) => v === c).length
        expect(count(1)).toBe(2 * lanes * 3)
        expect(count(5)).toBe(2 * (lanes - 1) + 2 + (med ? 2 : 0))
        expect(count(13)).toBe(med ? 0 : 2)
        expect(count(12)).toBe(med)
        expect(M.g.slice(M.W * M.L).filter((v) => v === 16).length).toBe(40 * (med ? 3 : 2))
      }
  })
  it('has no holes, in any shape, direction or size', () => {
    for (let i = 0; i < 80; i++) {
      const S = way({
        hs: i % 3,
        lanes: 1 + (i % 6),
        lw: 2 + (i % 5),
        med: i % 8,
        shd: i % 4,
        wall: i % 2,
        one: i % 5 === 0 ? 1 : 0,
        r: (i * 7) % 60,
        a: 20 + ((i * 41) % 300),
        lead: (i * 3) % 20,
        hlen: 40 + i,
        hshift: 4 + (i % 50),
        head: i % 4,
        side: (i >> 2) % 2,
        ramps: (i >> 1) % 4,
      })
      const M = build(S)
      const d = deck(M, S)
      for (let z = 1; z < M.L - 1; z++)
        for (let x = 1; x < M.W - 1; x++) {
          const n = z * M.W + x
          if (!d[n])
            expect([i, x, z, [n - 1, n + 1, n - M.W, n + M.W].every((q) => d[q])]).toEqual([i, x, z, false])
        }
    }
  }, 30000) // checks 80 highways cell by cell, which takes longer than the default 5 seconds
  it('connects its ramps to the road', () => {
    for (const ramps of [1, 2, 3])
      for (const hs of [0, 2])
        for (const side of [0, 1]) {
          const S = way({ ramps, hs, side, one: 1, lanes: 2 })
          const M = build(S)
          const d = deck(M, S)
          const road = (n) => d[n] === 1 || d[n] === 5
          const seen = new Set([d.findIndex((_, n) => road(n))])
          for (const n of seen)
            for (const q of [n % M.W ? n - 1 : -1, (n + 1) % M.W ? n + 1 : -1, n - M.W, n + M.W])
              if (q >= 0 && q < d.length && road(q)) seen.add(q)
          expect(seen.size).toBe(d.filter((_, n) => road(n)).length)
        }
  })
  it('joins every piece of a look end to end', () => {
    // The first four rows at each end, as seen when leaving the piece.
    const ends = (S) => {
      const M = build(S)
      const d = deck(M, S)
      const kind = (v) => (v === 2 || v === 10 ? 1 : v)
      const line = (at) => (n) => Array.from({ length: Math.max(M.W, M.L) }, (_, i) => kind(at(i, n) || 0))
      const row = (z) => line((i, n) => (i < M.W ? d[z(n) * M.W + i] : 0))
      const first = S.hs === 1 ? line((i, n) => (i < M.L ? d[i * M.W + n] : 0)) : row((n) => n)
      return [first, row((n) => M.L - 1 - n)].map((get) =>
        [0, 1, 2, 3].map((n) =>
          get(n)
            .join()
            .replace(/^(0,)+|(,0)+$/g, ''),
        ),
      )
    }
    for (const h of HIGHWAYS) {
      const piece = (o) => way({ ...h.style.patch, ...h.patch, ...o, b: { ...defaults().b, ...h.b } })
      const straight = ends(piece({ hs: 0 }))
      expect(straight[0]).toEqual(straight[1])
      for (const o of [
        { hs: 0, hlen: 50 },
        { hs: 0, ramps: 3 },
        { hs: 2, hlen: 128, hshift: 32 },
        { hs: 2, hlen: 128, hshift: 33, ramps: 3 },
        { hs: 1, r: 40, lead: 8 },
        { hs: 1, r: 17, lead: 12 },
      ])
        expect([h.id, o, ends(piece(o))]).toEqual([h.id, o, straight])
    }
  }, 30000)
  it('stands on pillars that reach the ground', () => {
    const M = build(way({ elev: 8 }))
    const area = M.W * M.L
    expect(M.H).toBe(10)
    const feet = M.g.slice(0, area).filter(Boolean).length
    expect(feet).toBeGreaterThan(0)
    expect(feet).toBeLessThan(area / 4)
  })
  it('knows every block that the ready-made ones use', () => {
    for (const h of HIGHWAYS) for (const id of Object.values(h.b)) expect(by[id]?.id).toBe(id)
  })
})

describe('3D view', () => {
  const faces = (M, vr) => {
    const { data, shadows, count } = visibleFaces(M, vr)
    const kinds = Array(8).fill(0)
    for (let i = shadows; i < count; i++) kinds[data[i * 5 + 3]]++
    return { shadows, kinds }
  }
  it('lists only the faces that can be seen', () => {
    // A block of 3 by 2 by 2, without its hidden inside.
    const M = { W: 3, L: 2, H: 2, g: new Uint8Array(12).fill(1), pal: [null, { id: 'stone' }] }
    expect(faces(M, 0)).toEqual({ shadows: 6, kinds: [6, 6, 4, 0, 0, 0, 0, 0] })
    expect(faces(M, 1)).toEqual({ shadows: 6, kinds: [6, 4, 6, 0, 0, 0, 0, 0] })
  })
  it('turns smoothly past the quarters, around the middle of the screen', () => {
    const M = build(make({ mode: 'highway', hlen: 60 }))
    // Follow one corner of the grid through a full turn.
    const corner = (S) => {
      const v = viewOf(S, M)
      const at = [
        [0, 0],
        [0, M.W],
        [M.W, M.L],
        [M.L, 0],
      ][v.vr]
      return v.place(at[0], 0, at[1])
    }
    let last = corner({ yaw: 0, tilt: 30 })
    for (let yaw = 1; yaw <= 360; yaw++) {
      const now = corner({ yaw, tilt: 30 })
      expect(Math.hypot(now[0] - last[0], now[1] - last[1])).toBeLessThan(1)
      last = now
    }
    // With the model in the middle of the screen, turning leaves the camera alone.
    const cam = { s: 5, x: 400, y: 300 }
    const next = turnCamera({ M, S: { yaw: 45, tilt: 30 }, w: 800, h: 600, cam, yaw: 170, tilt: 60 })
    expect([next.x, next.y]).toEqual([400, 300])
  })
  it('shows the same tops from every side', () => {
    for (const o of [
      { kh: 1, st: 2, lead: 3 },
      { mode: 'highway', elev: 6, ramps: 1 },
    ]) {
      const M = build(make(o))
      const tops = [0, 1, 2, 3].map((vr) => faces(M, vr).kinds)
      for (const k of tops) expect([k[0], k[4]]).toEqual([tops[0][0], tops[0][4]])
      if (o.kh) expect(tops[0][4]).toBeGreaterThan(0)
    }
  })
})
