/* Writers for .litematic (v6), Sponge .schem (v2) and vanilla structure .nbt files. */
const NS = 'minecraft:'
export const stateOf = (p) =>
  p.slab ? { Name: NS + p.slab, Properties: { type: 'bottom', waterlogged: 'false' } } : { Name: NS + p.id }
export const keyOf = (s) =>
  s.Name +
  (s.Properties
    ? '[' +
      Object.entries(s.Properties)
        .map((e) => e.join('='))
        .join(',') +
      ']'
    : '')
function compact(M) {
  const map = [0],
    pal = [{ Name: NS + 'air' }],
    keys = [NS + 'air'],
    used = new Set(M.g)
  for (let i = 1; i < M.pal.length; i++) {
    if (!used.has(i)) continue
    const s = stateOf(M.pal[i]),
      k = keyOf(s)
    let n = keys.indexOf(k)
    if (n < 0) {
      n = keys.length
      keys.push(k)
      pal.push(s)
    }
    map[i] = n
  }
  return { pal, keys, d: M.g.map((v) => map[v] || 0) }
}

/* ---------- NBT ---------- */
const I = (v) => ({ t: 3, v }),
  Sh = (v) => ({ t: 2, v }),
  Lo = (v) => ({ t: 4, v }),
  St = (v) => ({ t: 8, v }),
  BA = (v) => ({ t: 7, v }),
  IA = (v) => ({ t: 11, v }),
  LA = (v) => ({ t: 12, v }),
  Li = (e, v) => ({ t: 9, e, v }),
  C = (v) => ({ t: 10, v })
function nbt(root, name = '') {
  let buf = new Uint8Array(1 << 16),
    p = 0
  const te = new TextEncoder(),
    need = (n) => {
      if (p + n > buf.length) {
        const b = new Uint8Array(Math.max(buf.length * 2, p + n))
        b.set(buf)
        buf = b
      }
    }
  const u8 = (v) => {
      need(1)
      buf[p++] = v
    },
    u16 = (v) => {
      u8((v >> 8) & 255)
      u8(v & 255)
    },
    i32 = (v) => {
      u16(v >>> 16)
      u16(v & 65535)
    },
    raw = (a) => {
      need(a.length)
      buf.set(a, p)
      p += a.length
    },
    str = (s) => {
      const b = te.encode(s)
      u16(b.length)
      raw(b)
    }
  const w = (t, v, e) => {
    if (t == 2) u16(v)
    else if (t == 3) i32(v)
    else if (t == 4) {
      i32(Math.floor(v / 4294967296))
      i32(v >>> 0 === v ? v : Number(BigInt.asUintN(32, BigInt(v))))
    } else if (t == 7) {
      i32(v.length)
      raw(v)
    } else if (t == 8) str(v)
    else if (t == 9) {
      u8(v.length ? e : 0)
      i32(v.length)
      v.forEach((q) => w(e, q.v, q.e))
    } else if (t == 10) {
      for (const k in v) {
        u8(v[k].t)
        str(k)
        w(v[k].t, v[k].v, v[k].e)
      }
      u8(0)
    } else if (t == 11) {
      i32(v.length)
      v.forEach(i32)
    } else if (t == 12) {
      i32(v.length / 8)
      raw(v)
    }
  }
  u8(10)
  str(name)
  w(10, root.v)
  return buf.slice(0, p)
}
export const pump = async (u, s) =>
  new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer())
export const gzip = (u) => pump(u, new CompressionStream('gzip'))
const palNbt = (s) => {
  const o = { Name: St(s.Name) }
  if (s.Properties)
    o.Properties = C(Object.fromEntries(Object.entries(s.Properties).map(([k, v]) => [k, St(v)])))
  return C(o)
}
const xyz = (x, y, z) => C({ x: I(x), y: I(y), z: I(z) })
export function packBits(d, bits) {
  const out = new Uint8Array(Math.ceil((d.length * bits) / 64) * 8)
  let bp = 0
  for (const v of d) {
    for (let b = 0; b < bits; b++, bp++)
      if ((v >> b) & 1) {
        const by8 = bp >> 3
        out[(by8 & ~7) + 7 - (by8 & 7)] |= 1 << (bp & 7)
      }
  }
  return out
}
export function litematic(M, S, name) {
  const c = compact(M),
    { W, H, L } = M,
    vol = W * H * L,
    now = Date.now(),
    bits = Math.max(2, 32 - Math.clz32(c.pal.length - 1))
  let n = 0
  for (const v of c.d) if (v) n++
  return nbt(
    C({
      Version: I(6),
      SubVersion: I(1),
      MinecraftDataVersion: I(S.ver),
      Metadata: C({
        Name: St(name),
        Author: St('Road bend builder'),
        Description: St(
          S.mode == 'paint'
            ? 'Painted roads'
            : S.mode == 'city'
              ? 'Town roads'
              : S.mode == 'highway'
                ? 'Highway'
                : `Radius ${S.r}, width ${S.w}, ${S.a} degrees`,
        ),
        RegionCount: I(1),
        TotalBlocks: I(n),
        TotalVolume: I(vol),
        TimeCreated: Lo(now),
        TimeModified: Lo(now),
        EnclosingSize: xyz(W, H, L),
      }),
      Regions: C({
        [name]: C({
          Position: xyz(0, 0, 0),
          Size: xyz(W, H, L),
          BlockStatePalette: Li(10, c.pal.map(palNbt)),
          BlockStates: LA(packBits(c.d, bits)),
          Entities: Li(10, []),
          TileEntities: Li(10, []),
          PendingBlockTicks: Li(10, []),
          PendingFluidTicks: Li(10, []),
        }),
      }),
    }),
  )
}
export function schem(M, S) {
  const c = compact(M),
    { W, H, L } = M /* palette never exceeds 10 entries, so each varint is one byte */
  return nbt(
    C({
      Version: I(2),
      DataVersion: I(S.ver),
      Width: Sh(W),
      Height: Sh(H),
      Length: Sh(L),
      Offset: IA([0, 0, 0]),
      PaletteMax: I(c.keys.length),
      Palette: C(Object.fromEntries(c.keys.map((k, i) => [k, I(i)]))),
      BlockData: BA(c.d),
      BlockEntities: Li(10, []),
      Metadata: C({ WEOffsetX: I(0), WEOffsetY: I(0), WEOffsetZ: I(0) }),
    }),
    'Schematic',
  )
}
export function structure(M, S) {
  const c = compact(M),
    { W, H, L } = M,
    bl = []
  c.d.forEach((v, i) => {
    if (v) bl.push(C({ pos: Li(3, [I(i % W), I((i / (W * L)) | 0), I(((i / W) | 0) % L)]), state: I(v) }))
  })
  return nbt(
    C({
      DataVersion: I(S.ver),
      size: Li(3, [I(W), I(H), I(L)]),
      palette: Li(10, c.pal.map(palNbt)),
      blocks: Li(10, bl),
      entities: Li(10, []),
    }),
  )
}
