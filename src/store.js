import { reactive, ref, shallowRef, toRaw } from 'vue'
import { by, hasBlock, nameOf, NEWEST, OLDEST, VERSIONS } from './lib/blocks.js'
import { cityStrokes, PLANS } from './lib/city.js'
import { bendStroke, build } from './lib/geometry.js'
import { okStroke } from './lib/strokes.js'
import * as textures from './lib/textures.js'

const KEY = 'rbb-state'
export const BRUSHES = [1, 2, 3, 4, 5, 7, 9, 13, 19]
export const LENGTHS = [1, 2, 3, 4, 5, 6, 8]
export const LIMITS = {
  r: [0, 128],
  w: [1, 32],
  a: [5, 360],
  k: [0, 6],
  lead: [0, 64],
  base: [0, 6],
  mix: [0, 60],
  mix2: [0, 40],
  worn: [0, 80],
  size: [48, 240],
  plot: [12, 64],
  sw: [1, 21],
  vary: [0, 100],
  sq: [0, 48],
  lanes: [1, 6],
  lw: [2, 7],
  shd: [0, 5],
  med: [0, 16],
  hlen: [16, 240],
  hshift: [4, 96],
  elev: [0, 24],
  pgap: [8, 40],
  yaw: [0, 360],
  tilt: [10, 90],
}

/** Every setting. Short names keep saved states and undo steps small. */
export const defaults = () => ({
  format: 2, // raised when saved settings need converting
  mode: 'bend', // bend | paint | city | highway
  r: 5, // inner radius
  w: 7, // road width
  a: 90, // angle in degrees
  lead: 0, // straight at each end
  head: 0, // enters going north, east, south, west
  side: 0, // turns left, right
  k: 1, // kerb thickness
  kh: 0, // kerb height: level, half slab, full block
  ks: 0, // kerb sides: both, inner or left, outer or right
  st: 0, // kerb stripe length, 0 is off
  ln: 1, // centre line: none, dashed, solid
  dash: 3,
  gap: 3,
  base: 0, // foundation depth
  mix: 0, // percent of the road that uses the mix-in block
  mix2: 0, // percent that uses the second mix-in block
  worn: 0, // percent of kerb blocks left out
  seed: 1,
  plan: 'grid', // town plan, see lib/city.js
  size: 128, // town size in blocks
  plot: 24, // distance between streets
  sw: 5, // side road width
  vary: 30, // how irregular the town is
  sq: 0, // size of the central square
  cseed: 1,
  hs: 0, // highway shape: straight, curve, S-bend
  hlen: 96, // highway length
  hshift: 32, // how far the S-bend moves sideways
  one: 0, // 1 for a single direction
  lanes: 3, // per direction
  lw: 3, // lane width without the lines
  shd: 2, // shoulder width
  med: 3, // width of the central strip
  mb: 1, // barrier on the central strip
  wall: 1, // barriers along the outside
  ramps: 0, // none, exits, entries, both
  elev: 0, // height above the ground, on pillars
  pgap: 16, // distance between pillars
  ver: NEWEST, // Minecraft data version written to the file
  nm: 'road-bend',
  fmt: 'litematic',
  view: 2, // 2 from above, 3 in 3D
  yaw: 45, // turn of the 3D view in degrees
  tilt: 30, // height of the eye in 3D, 90 is straight from above
  tool: 'road', // road | line | block | erase | move
  bs: 3, // brush size
  bc: 9, // what the block tool paints, as a cell code
  strokes: [],
  b: {
    road: 'gray_concrete',
    mixb: 'andesite',
    mixc: 'gravel',
    kerb: 'smooth_stone',
    stripe: 'red_concrete',
    line: 'white_concrete',
    base: 'stone',
    shoulder: 'cyan_terracotta',
    median: 'moss_block',
    cline: 'yellow_concrete',
    wall: 'light_gray_concrete',
    free: 'yellow_concrete',
  },
})

export const clamp = (k, v) => Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(+v) || 0))

/** Saved data can be old or edited by hand, so only known and valid values get through. */
export function sanitize(o) {
  const s = defaults()
  if (!o || typeof o !== 'object') return s
  for (const k in s) if (k !== 'b' && k !== 'strokes' && typeof o[k] === typeof s[k]) s[k] = o[k]
  for (const k in s.b) if (/^[a-z0-9_]+$/.test(o.b?.[k] || '')) s.b[k] = o.b[k]
  if (o.format !== s.format) s.ver = NEWEST
  s.format = defaults().format
  if (s.ver < OLDEST) s.ver = OLDEST
  for (const k in LIMITS) s[k] = clamp(k, s[k])
  if (Array.isArray(o.strokes)) s.strokes = o.strokes.filter(okStroke)
  const allowed = {
    mode: ['bend', 'paint', 'city', 'highway'],
    hs: [0, 1, 2],
    one: [0, 1],
    mb: [0, 1],
    wall: [0, 1],
    ramps: [0, 1, 2, 3],
    plan: PLANS.map((p) => p.value),
    tool: ['road', 'line', 'block', 'erase', 'move'],
    fmt: ['litematic', 'schem', 'nbt', 'png'],
    bc: [9, 1, 3, 4, 5],
    bs: BRUSHES,
    dash: LENGTHS,
    gap: LENGTHS,
    view: [2, 3],
    head: [0, 1, 2, 3],
    side: [0, 1],
    kh: [0, 1, 2],
    ks: [0, 1, 2],
    st: [0, 1, 2, 3, 4],
    ln: [0, 1, 2],
  }
  const d = defaults()
  for (const k in allowed) if (!allowed[k].includes(s[k])) s[k] = d[k]
  return s
}

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}
export const S = reactive(sanitize(read()))
export const raw = () => {
  const s = toRaw(S)
  return { ...s, strokes: toRaw(s.strokes), b: toRaw(s.b) }
}
export const model = shallowRef(build(raw()))
export const ui = reactive({ undo: 0, redo: 0, picking: '', tab: 'presets', message: '', setup: '' }) // setup: '' while loading, then ask or done
export const versions = ref(VERSIONS.map(([label, value]) => ({ label, value })))
/** Bumped when the preview should show the whole model again. */
export const fitRequest = ref(0)

let past = []
let future = []
let live = null
let last = { key: '', at: 0 }

export const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S))
  } catch {
    /* private mode or full storage: the page still works */
  }
}
const rebuild = () => (model.value = build(raw(), live))
const count = () => ((ui.undo = past.length), (ui.redo = future.length))

/** Changes the build. Rapid changes with the same `key` (a slider drag) become one undo step. */
export function change(patch, { key = '', fit = S.mode !== 'paint' } = {}) {
  const now = Date.now()
  if (!key || key !== last.key || now - last.at > 900) past = [...past.slice(-79), JSON.stringify(S)]
  last = { key, at: now }
  future = []
  Object.assign(S, patch)
  live = null
  rebuild()
  if (fit) fitRequest.value++
  count()
  save()
}
/** Changes what is on screen without an undo step. */
export function look(patch, { fit = false } = {}) {
  Object.assign(S, patch)
  live = null
  rebuild()
  if (fit) fitRequest.value++
  save()
}
/** Turns the 3D view. The blocks stay the same, so nothing is built again. Save when the drag ends. */
export const turnView = (yaw, tilt) => Object.assign(S, { yaw: ((yaw % 360) + 360) % 360, tilt })
export function setLive(stroke) {
  live = stroke
  rebuild()
}
function step(from, to) {
  if (!from.length) return
  const { view, yaw, tilt, tool, bs, bc, fmt, mode } = S
  to.push(JSON.stringify(S))
  Object.assign(S, sanitize(JSON.parse(from.pop())), { view, yaw, tilt, tool, bs, bc, fmt })
  last.key = ''
  live = null
  knownBlocks()
  rebuild()
  if (S.mode !== 'paint' || mode !== S.mode) fitRequest.value++
  count()
  save()
}
export const undo = () => step(past, future)
export const redo = () => step(future, past)

export const setBlock = (slot, id) => {
  const on = {
    mixb: { mix: S.mix || 15 },
    mixc: { mix2: S.mix2 || 10 },
    base: S.mode === 'highway' && S.elev ? {} : { base: S.base || 1 },
    line: S.mode === 'highway' ? {} : { ln: S.ln || 1 },
    kerb: { k: S.k || 1 },
    stripe: { st: S.st || 2, k: S.k || 1 },
    free: { bc: 9 },
  }
  change({ b: { ...S.b, [slot]: id }, ...on[slot] }, { fit: false })
}
export const resetAll = () => change({ ...defaults(), mode: S.mode }, { fit: true })
export const clearPainting = () => change({ strokes: [] }, { fit: true })
export const addBend = () => change({ strokes: [...toRaw(S.strokes), bendStroke(raw())] }, { fit: true })
export const setMode = (mode) =>
  mode !== S.mode && look(mode === 'paint' ? { mode, view: 2 } : { mode }, { fit: true })
/** Applies a road style, or a ready-made town or highway when `extra` is given. Free block and version stay as they are. */
export const applyStyle = (style, extra) =>
  change(
    { ...style.patch, ...extra?.patch, b: { ...S.b, ...style.patch.b, ...extra?.b } },
    { fit: S.mode !== 'paint' },
  )
/** Highway shape. The radius is shared with Bend mode, where it is often too tight for a highway. */
export const setShape = (hs) =>
  change(hs === 1 ? { hs, r: S.r < 16 ? 40 : S.r, lead: Math.max(S.lead, 8) } : { hs })
export const newLayout = () => change({ cseed: (S.cseed % 9999) + 1 })
/** Turns the town into painted strokes, so single streets can be changed. */
export const paintTown = () =>
  change({ mode: 'paint', view: 2, tool: 'road', strokes: cityStrokes(raw()) }, { fit: true })
export const setTool = (tool) => look({ tool, view: 2 }, { fit: S.view !== 2 })

/* ---------- the player's own textures ---------- */
function knownBlocks() {
  const d = defaults().b
  for (const k in S.b) if (!hasBlock(S.b[k], S.ver)) S.b[k] = d[k]
}
/** Switches the game version and swaps out blocks that it does not have. */
export function setVersion(ver) {
  const d = defaults().b
  const b = { ...S.b }
  const gone = Object.keys(b).filter((k) => !hasBlock(b[k], ver))
  const names = [...new Set(gone.map((k) => nameOf(b[k])))]
  for (const k of gone) b[k] = d[k]
  change({ ver, b }, { fit: false })
  const label = versions.value.find((v) => v.value === ver)?.label
  ui.message = names.length
    ? `${names.join(', ')}: not in ${label}, so replaced. Undo brings the old version back.`
    : ''
}
function addVersion(value, label) {
  if (!versions.value.some((v) => v.value === value)) versions.value = [{ value, label }, ...versions.value]
}
export async function loadTextures(file) {
  const v = await textures.loadGame(file)
  if (v) {
    addVersion(v.version, v.name)
    S.ver = v.version
  }
  knownBlocks()
  rebuild()
  save()
}
export function removeTextures() {
  textures.dropGame()
  textures.setRemember(false)
  knownBlocks()
  rebuild()
  save()
}
export async function start() {
  await textures.recallGame()
  knownBlocks()
  addVersion(S.ver, 'Loaded version')
  rebuild()
  ui.setup = textures.gameName.value ? 'done' : 'ask'
}
