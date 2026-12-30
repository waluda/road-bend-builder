<script setup>
import { computed, onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue'
import {
  Box,
  Brush,
  Dices,
  Eraser,
  Hand,
  Maximize,
  Minus,
  Plus,
  Redo2,
  RotateCw,
  Route,
  Slash,
  Square,
  Trash2,
  Undo2,
} from '@lucide/vue'
import {
  BRUSHES,
  S,
  change,
  clearPainting,
  fitRequest,
  LIMITS,
  look,
  model,
  raw,
  redo,
  save,
  setLive,
  setTool,
  turnView,
  ui,
  undo,
  newLayout,
} from '../store.js'
import { nameOf } from '../lib/blocks.js'
import { topAt } from '../lib/geometry.js'
import { turnCamera } from '../lib/iso-gl.js'
import { drawIso, drawTop, fitCamera } from '../lib/renderer.js'
import { lim, okStroke, strokeFrom } from '../lib/strokes.js'
import { texUrl, texVersion } from '../lib/textures.js'
import SegmentedControl from './SegmentedControl.vue'
import SelectField from './SelectField.vue'

const TOOLS = [
  { value: 'road', label: 'Road', title: 'Road (B)', icon: Route },
  { value: 'line', label: 'Straight', title: 'Straight road (L)', icon: Slash },
  { value: 'block', label: 'Blocks', title: 'Paint blocks (P)', icon: Brush },
  { value: 'erase', label: 'Erase', title: 'Erase (E)', icon: Eraser },
  { value: 'move', label: 'Move', title: 'Move the view (H)', icon: Hand },
]
const VIEWS = [
  { value: 2, label: 'From above', icon: Square },
  { value: 3, label: '3D view', icon: Box },
]
const PAINTS = [
  { value: 9, label: 'Free block' },
  { value: 1, label: 'Road' },
  { value: 3, label: 'Kerb' },
  { value: 4, label: 'Kerb stripe' },
  { value: 5, label: 'Centre line' },
]
const sizes = BRUSHES.map((value) => ({ value, label: value === 1 ? '1 block' : `${value} blocks` }))

const stage = ref(null)
const canvas = ref(null)
const over = ref('')
const painting = computed(() => S.mode === 'paint' && S.view === 2 && S.tool !== 'move')
const summary = computed(() => {
  const M = model.value
  return M.total ? `${M.W} × ${M.L} × ${M.H}, ${M.total.toLocaleString('en')} blocks` : 'Drag to paint a road'
})

/* ---------- drawing ---------- */
let cam = { x: 0, y: 0, s: 20 }
let w = 0
let h = 0
let frame = 0
let pointer = null
let path = null
let turning = false
const turned = ref(false) // hides the hint after the first turn
const touch = matchMedia('(pointer: coarse)').matches
const fingers = new Map()

function draw() {
  frame ||= requestAnimationFrame(() => {
    frame = 0
    if (!w || !canvas.value) return
    const dark =
      getComputedStyle(stage.value).colorScheme === 'dark' ||
      (getComputedStyle(stage.value).colorScheme !== 'light' &&
        matchMedia('(prefers-color-scheme: dark)').matches)
    const opts = {
      M: model.value,
      S: raw(),
      w,
      h,
      cam,
      pointer: painting.value ? pointer : null,
      dpr: devicePixelRatio || 1,
      colors: {
        ground: getComputedStyle(stage.value).backgroundColor,
        grid: dark ? '#ffffff12' : '#00000014',
        shadow: dark ? '#0006' : '#0003',
      },
    }
    const c = canvas.value.getContext('2d')
    S.view === 3 ? drawIso(c, opts) : drawTop(c, opts)
  })
}
function fit() {
  if (!w) return
  cam = fitCamera({ M: model.value, S, w, h })
  draw()
}
function zoom(f, x = w / 2, y = h / 2) {
  const s = Math.min(90, Math.max(0.8, cam.s * f))
  const k = s / cam.s
  cam = { s, x: x - (x - cam.x) * k, y: y - (y - cam.y) * k }
  draw()
}
function turn(yaw, tilt) {
  const [low, high] = LIMITS.tilt
  tilt = Math.min(high, Math.max(low, tilt))
  cam = turnCamera({ M: model.value, S, w, h, cam, yaw, tilt })
  turnView(yaw, tilt)
  turned.value = true
  draw()
}
function quarter() {
  turn(S.yaw - 90, S.tilt)
  save()
  fit()
}
// The model is cropped to its blocks, so keep the ground still when the crop moves.
watch(
  model,
  (M, old) => {
    if (S.mode === 'paint' && S.view === 2) {
      cam.x += (old.ox - M.ox) * cam.s
      cam.y += (old.oz - M.oz) * cam.s
    } else if (S.view === 3 && (M.W !== old.W || M.L !== old.L || M.H !== old.H)) fit()
    draw()
  },
  { flush: 'sync' },
)
watch(fitRequest, fit, { flush: 'sync' })
watch(texVersion, draw)

/* ---------- painting, moving and zooming ---------- */
const world = ([x, y]) => [(x - cam.x) / cam.s - model.value.ox, (y - cam.y) / cam.s - model.value.oz]
const spot = (e) => [e.offsetX, e.offsetY]
let queued = 0
const preview = () => {
  queued ||= requestAnimationFrame(() => {
    queued = 0
    if (path) setLive(strokeFrom(raw(), path))
  })
}
function cancel() {
  if (path) {
    path = null
    setLive(null)
  }
}
function down(e) {
  canvas.value.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, spot(e))
  if (fingers.size > 1) return cancel()
  turning = S.view === 3 && e.button === 0 && !e.shiftKey
  if (painting.value && e.button === 0) {
    pointer = spot(e)
    path = [world(pointer)]
    preview()
  }
}
function move(e) {
  const n = spot(e)
  const o = fingers.get(e.pointerId)
  if (painting.value) {
    pointer = n
    draw()
  }
  if (path) {
    path.push(world(n).map(lim))
    fingers.set(e.pointerId, n)
    return preview()
  }
  if (o) {
    if (fingers.size === 2) {
      const [, t] = [...fingers].find(([id]) => id !== e.pointerId)
      const far = (a) => Math.hypot(a[0] - t[0], a[1] - t[1]) || 1
      // Two fingers move the view along with their middle.
      cam.x += (n[0] - o[0]) / 2
      cam.y += (n[1] - o[1]) / 2
      zoom(far(n) / far(o), (n[0] + t[0]) / 2, (n[1] + t[1]) / 2)
    } else if (turning) turn(S.yaw - (n[0] - o[0]) * 0.4, S.tilt + (n[1] - o[1]) * 0.3)
    else {
      cam.x += n[0] - o[0]
      cam.y += n[1] - o[1]
      draw()
    }
    fingers.set(e.pointerId, n)
  }
  over.value = ''
  if (S.view === 2) {
    const M = model.value
    const x = Math.floor((n[0] - cam.x) / cam.s)
    const z = Math.floor((n[1] - cam.y) / cam.s)
    const v = x >= 0 && z >= 0 && x < M.W && z < M.L && topAt(M, x, z)
    if (v) over.value = `${nameOf(M.pal[v].slab || M.pal[v].id)} at ${x + 1}, ${z + 1}`
  }
}
function up(e) {
  fingers.delete(e.pointerId)
  if (S.view === 3) save()
  if (!path) return
  const stroke = strokeFrom(raw(), path)
  path = null
  if (e.pointerType !== 'mouse') pointer = null
  okStroke(stroke) ? change({ strokes: [...toRaw(S.strokes), stroke] }) : setLive(null)
}
function lost(e) {
  fingers.delete(e.pointerId)
  cancel()
}
function leave() {
  pointer = null
  over.value = ''
  draw()
}
const wheel = (e) => zoom(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY)
const menu = (e) => (S.mode === 'paint' || S.view === 3) && e.preventDefault()
function reset() {
  clearPainting()
  ui.message = 'Painting cleared. Undo brings it back.'
}
function keys(e) {
  const k = e.key.toLowerCase()
  const type = e.target.type || ''
  if (ui.picking) return
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y') && !/text|search/.test(type)) {
    e.preventDefault()
    cancel()
    return k === 'y' || e.shiftKey ? redo() : undo()
  }
  if (k === 'escape') cancel()
  const tool = { b: 'road', l: 'line', p: 'block', e: 'erase', h: 'move' }[k]
  if (
    tool &&
    S.mode === 'paint' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !/text|search|number|select/.test(type)
  )
    setTool(tool)
}

const size = new ResizeObserver(() => {
  const r = stage.value.getBoundingClientRect()
  const d = devicePixelRatio || 1
  w = r.width
  h = r.height
  canvas.value.width = w * d
  canvas.value.height = h * d
  fit()
})
const theme = new MutationObserver(draw)
const scheme = matchMedia('(prefers-color-scheme: dark)')
onMounted(() => {
  size.observe(stage.value)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  scheme.addEventListener('change', draw)
  addEventListener('keydown', keys)
  document.fonts?.ready.then(draw)
})
onBeforeUnmount(() => {
  size.disconnect()
  theme.disconnect()
  scheme.removeEventListener('change', draw)
  removeEventListener('keydown', keys)
})
</script>

<template>
  <div ref="stage" class="stage">
    <canvas
      ref="canvas"
      :class="{ draw: painting }"
      :aria-label="
        S.view === 3
          ? '3D preview of your road. Drag to turn, right-drag to move, scroll or pinch to zoom.'
          : 'Preview of your road. Drag to move or paint, scroll or pinch to zoom.'
      "
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="lost"
      @pointerleave="leave"
      @wheel.prevent="wheel"
      @contextmenu="menu"
    />
    <div class="top">
      <div class="right">
        <button
          v-if="S.view === 3"
          class="float round"
          type="button"
          aria-label="Turn by a quarter"
          title="Turn by a quarter"
          @click="quarter"
        >
          <RotateCw :size="18" />
        </button>
        <SegmentedControl
          class="float"
          label="View"
          icon-only
          :options="VIEWS.map((v) => ({ ...v, title: v.label }))"
          :model-value="S.view"
          @update:model-value="look({ view: $event }, { fit: true })"
        />
      </div>
    </div>
    <div class="bottom">
      <div v-if="painting && (S.tool === 'block' || S.tool === 'erase')" class="float options">
        <template v-if="S.tool === 'block'">
          <SelectField name="bc" label="Paint" :options="PAINTS" quiet />
          <button
            v-if="S.bc === 9"
            type="button"
            class="swatch"
            :aria-label="'Free block: ' + nameOf(S.b.free) + '. Change it'"
            :title="nameOf(S.b.free)"
            @click="ui.picking = 'free'"
          >
            <img class="pixel" :src="texUrl(S.b.free)" alt="" width="32" height="32" />
          </button>
        </template>
        <SelectField name="bs" label="Size" :options="sizes" quiet />
      </div>
      <div v-if="S.mode === 'paint'" class="float bar" role="group" aria-label="Painting tools">
        <button
          v-for="t in TOOLS"
          :key="t.value"
          type="button"
          :title="t.title"
          :aria-label="t.label"
          :aria-pressed="S.tool === t.value && S.view === 2"
          @click="setTool(t.value)"
        >
          <component :is="t.icon" :size="20" /><span class="name">{{ t.label }}</span>
        </button>
        <i />
        <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo" :disabled="!ui.undo" @click="undo">
          <Undo2 :size="20" />
        </button>
        <button type="button" title="Redo (Ctrl+Y)" aria-label="Redo" :disabled="!ui.redo" @click="redo">
          <Redo2 :size="20" />
        </button>
        <button
          type="button"
          class="named"
          title="Clear the whole painting"
          :disabled="!S.strokes.length"
          @click="reset"
        >
          <Trash2 :size="18" />Reset
        </button>
      </div>
      <div v-else class="float bar" role="group" aria-label="History">
        <button v-if="S.mode === 'city'" type="button" class="named" @click="newLayout">
          <Dices :size="18" />New layout
        </button>
        <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo" :disabled="!ui.undo" @click="undo">
          <Undo2 :size="20" />
        </button>
        <button type="button" title="Redo (Ctrl+Y)" aria-label="Redo" :disabled="!ui.redo" @click="redo">
          <Redo2 :size="20" />
        </button>
      </div>
      <div class="float bar zoom" role="group" aria-label="Zoom">
        <button type="button" title="Zoom out" aria-label="Zoom out" @click="zoom(1 / 1.3)">
          <Minus :size="20" />
        </button>
        <button type="button" title="Show everything" aria-label="Show everything" @click="fit">
          <Maximize :size="18" />
        </button>
        <button type="button" title="Zoom in" aria-label="Zoom in" @click="zoom(1.3)">
          <Plus :size="20" />
        </button>
      </div>
    </div>
    <div class="info">
      <p>{{ over || summary }}</p>
      <p v-if="S.view === 3 && !turned">
        {{ touch ? 'Drag to turn, two fingers to move' : 'Drag to turn, right-drag to move' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  overflow: hidden;
  background: var(--ground);
  container-type: inline-size;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
canvas.draw,
canvas.draw:active {
  cursor: crosshair;
}
.float {
  background: var(--surface);
  border-radius: 14px;
  box-shadow: var(--shadow);
  pointer-events: auto;
}
.top {
  position: absolute;
  inset: 14px 14px auto;
  display: flex;
  justify-content: flex-end;
  pointer-events: none;
}
.right {
  display: flex;
  gap: 8px;
}
.top :deep(.seg button[aria-pressed='true']) {
  background: var(--accent);
  color: #fff;
  box-shadow: none;
}
.top :deep(.seg button) {
  padding: 0 14px;
  border-radius: 11px;
}
.round {
  width: 42px;
  display: grid;
  place-items: center;
}
.bottom {
  position: absolute;
  inset: auto 14px 14px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
}
.bar {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
}
.bar button {
  min-width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 10px;
}
.bar button:hover:not(:disabled, [aria-pressed='true']) {
  background: var(--fill);
}
.bar button[aria-pressed='true'] {
  background: var(--accent);
  color: #fff;
}
.bar i {
  width: 1px;
  height: 22px;
  margin: 0 4px;
  background: var(--line);
}
.bar .named {
  padding: 0 12px;
  font-weight: 600;
}
.options {
  display: flex;
  align-items: end;
  gap: 10px;
  padding: 10px 12px;
}
.options :deep(.field) {
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}
.bottom .options {
  order: -1;
}
.bottom:has(.options)::before {
  content: '';
  order: 0;
  flex-basis: 100%;
}
.swatch {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: var(--fill);
}
.info {
  position: absolute;
  left: 50%;
  top: 22px;
  translate: -50% 0;
  display: grid;
  justify-items: center;
  gap: 6px;
  pointer-events: none;
}
.info p {
  padding: 4px 12px;
  border-radius: 20px;
  background: #16181dd9;
  color: #fff;
  font-size: 13px;
  font-weight: 550;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
@container (max-width: 859px) {
  .name {
    display: none;
  }
}
@container (min-width: 860px) {
  .bar button:has(.name) {
    padding: 0 12px;
    font-weight: 600;
  }
}
@container (max-width: 520px) {
  .info {
    top: 68px;
  }
  .bar i {
    margin: 0 1px;
  }
  .bar button {
    min-width: 37px;
  }
  .bar .named {
    padding: 0 8px;
  }
}
</style>
