import { reactive, ref, shallowRef, toRaw } from 'vue'
import { by, BUILT_IN, BLOCKS, VERSIONS } from './lib/blocks.js'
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
}

/** Every setting. Short names keep saved states and undo steps small. */
export const defaults = () => ({
  mode: 'bend', // bend | paint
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
  seed: 1,
  ver: 4189, // Minecraft data version written to the file
  nm: 'road-bend',
  fmt: 'litematic',
  view: 2, // 2 from above, 3 in 3D
  vr: 0, // quarter turns of the 3D view
  tool: 'road', // road | line | block | erase | move
  bs: 3, // brush size
  bc: 9, // what the block tool paints, as a cell code
  strokes: [],
  b: {
    road: 'gray_concrete',
    mixb: 'andesite',
    kerb: 'smooth_stone',
    stripe: 'red_concrete',
    line: 'white_concrete',
    base: 'stone',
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
  for (const k in LIMITS) s[k] = clamp(k, s[k])
  if (Array.isArray(o.strokes)) s.strokes = o.strokes.filter(okStroke)
  const allowed = {
    mode: ['bend', 'paint'],
    tool: ['road', 'line', 'block', 'erase', 'move'],
    fmt: ['litematic', 'schem', 'nbt', 'png'],
    bc: [9, 1, 3, 4, 5],
    bs: BRUSHES,
    dash: LENGTHS,
    gap: LENGTHS,
    view: [2, 3],
    vr: [0, 1, 2, 3],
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
export const ui = reactive({ undo: 0, redo: 0, picking: '', tab: 'shape', message: '' })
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
export function change(patch, { key = '', fit = S.mode === 'bend' } = {}) {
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
export function setLive(stroke) {
  live = stroke
  rebuild()
}
function step(from, to) {
  if (!from.length) return
  const { view, vr, tool, bs, bc, fmt, mode } = S
  to.push(JSON.stringify(S))
  Object.assign(S, sanitize(JSON.parse(from.pop())), { view, vr, tool, bs, bc, fmt })
  last.key = ''
  live = null
  knownBlocks()
  rebuild()
  if (S.mode === 'bend' || mode !== S.mode) fitRequest.value++
  count()
  save()
}
export const undo = () => step(past, future)
export const redo = () => step(future, past)

export const setBlock = (slot, id) => {
  const on = {
    mixb: { mix: S.mix || 15 },
    base: { base: S.base || 1 },
    line: { ln: S.ln || 1 },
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
export const setTool = (tool) => look({ tool, view: 2 }, { fit: S.view !== 2 })

/* ---------- the player's own textures ---------- */
function knownBlocks() {
  const d = defaults().b
  for (const k in S.b) if (!by[S.b[k]]) S.b[k] = d[k]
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
  knownBlocks()
  rebuild()
  save()
}
export async function start() {
  await textures.recallGame()
  knownBlocks()
  addVersion(S.ver, 'Loaded version')
  rebuild()
}
export { BUILT_IN, BLOCKS }
