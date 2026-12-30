import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { bendStroke, build } from '../src/lib/geometry.js'
import { fillCommands, materials } from '../src/lib/lists.js'
import { gzip, litematic, packBits, schem } from '../src/lib/nbt.js'
import { okStroke, strokeFrom } from '../src/lib/strokes.js'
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
    const b = { ...defaults().b, kerb: 'white_concrete' }
    expect(build(make({ kh: 1, b })).noSlab).toEqual(['white_concrete'])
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
    vr: 7,
    b: { road: '<b>' },
    strokes: [{ t: 'road', w: 5, p: [1, NaN] }, null],
  })
  expect([s.r, s.w, s.mode, s.vr, s.b.road, s.strokes.length]).toEqual([
    128,
    7,
    'bend',
    0,
    'gray_concrete',
    0,
  ])
})
