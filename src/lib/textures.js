import { ref, shallowRef } from 'vue'
import { BLOCKS, BUILT_IN, OLDEST, by, sinceOf } from './blocks.js'
import { hash } from './hash.js'
import { unzip } from './zip.js'

/* No game art ships with this project. Previews are drawn below; players can load their own copy of the game. */
const sid = (s) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt()) | 0, 7)
export const mkc = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h || w })
const noise = (x, y, s, n, m) => {
  const g = n / m,
    i = (x / m) | 0,
    j = (y / m) | 0,
    f = (x % m) / m,
    k = (y % m) / m,
    h = (a, b) => hash(a % g, b % g, s),
    l = (a, b, t) => a + (b - a) * t
  return l(l(h(i, j), h(i + 1, j), f), l(h(i, j + 1), h(i + 1, j + 1), f), k)
}
function draw(col, k, s, n = 16) {
  const c = mkc(n),
    x = c.getContext('2d', { willReadFrequently: true }),
    d = x.createImageData(n, n),
    rgb = [0, 2, 4].map((i) => parseInt(col.substr(i, 2), 16))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r = hash(i, j, s) - 0.5
      let v = 1 + r * 0.08
      if (k == 'c') v = 1 + r * 0.04
      if (k == 'r') v = 0.88 + noise(i, j, s, n, 4) * 0.24 + r * 0.1
      if (k == 'g') v = 0.68 + noise(i, j, s, n, 2) * 0.5 + r * 0.22
      if (k == 'w') v = 1 + ((i + j) % 4 < 2 ? 0.03 : -0.05) + r * 0.08
      if (k == 's')
        v = i == 0 || j == 0 ? 1.1 : i == 15 || j == 15 ? 0.82 : 0.97 + noise(i, j, s, n, 8) * 0.05 + r * 0.03
      if (k == 'b') {
        const R = j >> 2,
          o = (i + (R % 2) * 4) % 16
        v =
          j % 4 == 3 || o % 8 == 7
            ? 0.7
            : 0.94 + hash(o >> 3, R, s) * 0.14 + (j % 4 == 0 ? 0.06 : 0) + r * 0.05
      }
      if (k == 't') v = i % 8 == 7 || j % 8 == 7 ? 0.74 : (i % 8 == 0 || j % 8 == 0 ? 1.1 : 0.98) + r * 0.08
      if (k == 'p') {
        const R = j >> 2
        v =
          j % 4 == 3 || i == (R * 7 + 3) % 16
            ? 0.72
            : 0.94 + noise(i, j, s + R, n, 8) * 0.1 + hash(i >> 2, j, s) * 0.09
      }
      if (k == 'l') {
        const e = Math.max(Math.abs(i - 7.5), Math.abs(j - 7.5))
        v = e > 7 ? 0.8 : 1.25 - e * 0.04 + r * 0.15
      }
      const o = (j * n + i) * 4
      for (let q = 0; q < 3; q++) d.data[o + q] = rgb[q] * v
      d.data[o + 3] = 255
    }
  x.putImageData(d, 0, 0)
  return c
}

export const texVersion = ref(0),
  gameName = ref(''),
  remember = ref(false), // keep the textures in this browser, only when the player asks for it
  blockList = shallowRef([...BLOCKS])
const cache = {}
let game = {}
const shade = (c, a) => {
  const o = mkc(16),
    x = o.getContext('2d', { willReadFrequently: true })
  x.drawImage(c, 0, 0)
  x.globalCompositeOperation = 'source-atop'
  x.fillStyle = `rgba(8,14,30,${a})`
  x.fillRect(0, 0, 16, 16)
  return o
}
const avgOf = (c) => {
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 16, 16).data,
    s = [0, 0, 0]
  let n = 0
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] > 99) {
      n++
      for (let q = 0; q < 3; q++) s[q] += d[i + q]
    }
  return s.map((v) => Math.round(v / (n || 1)))
}
export function tex(id) {
  if (cache[id]) return cache[id]
  const b = by[id] || { c: '888888', k: 'r' },
    g = game[id]
  const top = g?.top || draw(b.c, b.k, sid(id)),
    side = g?.side || top,
    av = avgOf(top),
    css = (v, f) => `rgb(${v.map((q) => (q * f) | 0)})`,
    as = avgOf(side)
  return (cache[id] = {
    top,
    l: shade(side, 0.2),
    r: shade(side, 0.4),
    url: top.toDataURL(),
    avg: css(av, 1),
    al: css(as, 0.8),
    ar: css(as, 0.6),
  })
}

export const texUrl = (id) => (texVersion.value, tex(id).url)
const BT = 'assets/minecraft/textures/block/',
  BM = 'assets/minecraft/models/block/',
  BS = 'assets/minecraft/blockstates/'
const img = (u) =>
  new Promise((y, n) => {
    const i = new Image()
    i.onload = () => y(i)
    i.onerror = n
    i.src = u
  })
const square = (i) => {
  const c = mkc(16),
    x = c.getContext('2d', { willReadFrequently: true }),
    n = Math.min(i.width, i.height)
  x.imageSmoothingEnabled = n < 16
  x.drawImage(i, 0, 0, n, n, 0, 0, 16, 16)
  return c
}
const slabId = (id, has) =>
  [id + '_slab', id.replace(/s$/, '') + '_slab', id.replace(/_(planks|block)$/, '') + '_slab'].find(has) || ''
function addGame(list, name) {
  for (const g of list) {
    if (!by[g.id]) {
      const b = { id: g.id, c: '888888', k: 'r', s: g.s || '', v: sinceOf(g.id), sv: sinceOf(g.s || g.id) }
      BLOCKS.push(b)
      by[g.id] = b
    }
    game[g.id] = { top: g.top, side: g.side, s: g.s || '' }
  }
  gameName.value = name
  changed()
}
function changed() {
  for (const k in cache) delete cache[k]
  blockList.value = [...BLOCKS]
  texVersion.value++
}
const KEY = 'rbb-textures'
const forget = () => {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}
function store() {
  const l = Object.entries(game).map(([id, g]) => [
    id,
    g.s,
    g.top.toDataURL(),
    g.side == g.top ? 0 : g.side.toDataURL(),
  ])
  try {
    localStorage.setItem(KEY, JSON.stringify({ name: gameName.value, l }))
    return true
  } catch {
    return false
  }
}
/** Turns saving on or off. Returns false when the browser has no room for the textures. */
export function setRemember(on) {
  remember.value = on
  if (!on) forget()
  else if (gameName.value && !store()) {
    remember.value = false
    return false
  }
  return true
}
export function dropGame() {
  game = {}
  gameName.value = ''
  BLOCKS.splice(BUILT_IN).forEach((b) => delete by[b.id])
  forget()
  changed()
}
/* Reads textures from the player's own .jar or resource pack. Nothing leaves the browser. */
export async function loadGame(f) {
  const z = await unzip(
      f,
      (n) =>
        n == 'version.json' ||
        /^assets\/minecraft\/(textures\/block\/[a-z0-9_]+\.png|(models\/block|blockstates)\/[a-z0-9_]+\.json)$/.test(
          n,
        ),
    ),
    jd = async (n) => JSON.parse(new TextDecoder().decode(await z.get(n)()))
  const pics = {},
    pic = async (t) =>
      (pics[t] ??= (async () => {
        const g = z.get(BT + t + '.png')
        if (!g) return null
        const u = URL.createObjectURL(new Blob([await g()], { type: 'image/png' }))
        try {
          return square(await img(u))
        } catch {
          return null
        } finally {
          URL.revokeObjectURL(u)
        }
      })())
  const out = [],
    seen = new Set(),
    has = (id) => z.has(BS + id + '.json')
  for (const n of z.keys())
    if (n.startsWith(BM)) {
      const id = n.slice(BM.length, -5)
      if (!has(id)) continue
      let m
      try {
        m = await jd(n)
      } catch {
        continue
      }
      const par = (m.parent || '').replace(/^minecraft:/, '').replace('block/', '')
      if (!['cube_all', 'cube_column', 'cube_bottom_top'].includes(par)) continue
      const tx = (k) => {
          const v = m.textures?.[k],
            s = typeof v == 'string' ? v : v?.sprite || ''
          return s.replace(/^minecraft:/, '').replace('block/', '')
        },
        top = await pic(tx(par == 'cube_all' ? 'all' : par == 'cube_column' ? 'end' : 'top')),
        side = await pic(tx(par == 'cube_all' ? 'all' : 'side'))
      if (top) {
        out.push({ id, top, side: side || top, s: slabId(id, has) })
        seen.add(id)
      }
    }
  for (const b of BLOCKS.slice(0, BUILT_IN))
    if (!seen.has(b.id)) {
      const top = (await pic(b.id + '_top')) || (await pic(b.id)) || (await pic(b.id + '_side'))
      if (top) out.push({ id: b.id, top, side: (await pic(b.id + '_side')) || (await pic(b.id)) || top })
    }
  if (!out.length)
    throw Error(
      'No block textures found in that file. Use the game .jar (1.13 or newer) or a Java resource pack.',
    )
  dropGame()
  addGame(out, f.name.slice(0, 60))
  try {
    const v = await jd('version.json')
    if (Number.isInteger(v.world_version) && v.world_version >= OLDEST)
      return { version: v.world_version, name: String(v.name || v.world_version) }
  } catch {}
  return null
}
export async function recallGame() {
  try {
    localStorage.removeItem('rbb-tex') // older versions saved the textures without asking
    const j = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!j) return
    const o = await Promise.all(
      j.l.map(async ([id, s, t, d]) => {
        const top = square(await img(t))
        return { id, s, top, side: d ? square(await img(d)) : top }
      }),
    )
    addGame(o, j.name)
    remember.value = true
  } catch {}
}
