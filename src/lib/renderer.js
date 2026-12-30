import { topAt, toWorld } from './geometry.js'
import { brushWidth, snap } from './strokes.js'
import { tex } from './textures.js'

const isSlab = (M, v) => (v === 7 || v === 8) && M.pal[v].slab
const FONT = '600 13px "Figtree Variable", system-ui, sans-serif'

/** Draws the model seen from above. `opts.ground` is false for the PNG export. */
export function drawTop(c, { M, S, w, h, cam, dpr, colors, pointer, ground = true }) {
  const { W, L } = M
  const { x: X, y: Y, s } = cam
  const px = (v) => Math.round(v * dpr) / dpr
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  c.imageSmoothingEnabled = false
  if (ground) {
    c.fillStyle = colors.ground
    c.fillRect(0, 0, w, h)
    if (s >= 9) {
      c.strokeStyle = colors.grid
      c.lineWidth = 1
      c.beginPath()
      for (let x = ((X % s) + s) % s; x < w; x += s) c.rect(Math.round(x) + 0.5, -1, 0, h + 2)
      for (let y = ((Y % s) + s) % s; y < h; y += s) c.rect(-1, Math.round(y) + 0.5, w + 2, 0)
      c.stroke()
    }
  }
  const x0 = Math.max(0, Math.floor(-X / s))
  const x1 = Math.min(W, Math.ceil((w - X) / s))
  const z0 = Math.max(0, Math.floor(-Y / s))
  const z1 = Math.min(L, Math.ceil((h - Y) / s))
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++) {
      const v = topAt(M, x, z)
      if (!v) continue
      const t = tex(M.pal[v].id)
      const l = px(X + x * s)
      const u = px(Y + z * s)
      const bw = px(X + (x + 1) * s) - l
      const bh = px(Y + (z + 1) * s) - u
      if (s < 5) {
        c.fillStyle = t.avg
        c.fillRect(l, u, bw, bh)
        continue
      }
      c.drawImage(t.top, l, u, bw, bh)
      if (v === 7 || v === 8) {
        c.fillStyle = 'rgba(255,255,255,.28)'
        c.fillRect(l, u, bw, Math.max(1, s * 0.1))
      }
      if (s >= 9) {
        c.strokeStyle = 'rgba(0,0,0,.2)'
        c.lineWidth = 1
        c.strokeRect(l + 0.5, u + 0.5, bw - 1, bh - 1)
      }
    }
  if (!ground) return
  if (S.mode === 'paint') drawBrush(c, { M, S, cam, pointer })
  else if (S.mode === 'bend') drawSizes(c, { M, S, cam })
}

function drawBrush(c, { M, S, cam, pointer }) {
  if (!pointer || S.tool === 'move') return
  const w = brushWidth(S)
  const [x, z] = snap([(pointer[0] - cam.x) / cam.s - M.ox, (pointer[1] - cam.y) / cam.s - M.oz], w)
  c.beginPath()
  c.arc(cam.x + (x + M.ox) * cam.s, cam.y + (z + M.oz) * cam.s, Math.max(3, (w / 2) * cam.s), 0, 7)
  c.lineWidth = 4
  c.strokeStyle = 'rgba(0,0,0,.35)'
  c.stroke()
  c.lineWidth = 2
  c.strokeStyle = '#fff'
  c.stroke()
}

/** Radius and width, measured in place beside the start of the bend. */
function drawSizes(c, { M, S, cam }) {
  const at = (a, b) => {
    const [x, z] = toWorld(S, a, b)
    return [cam.x + (x + M.ox) * cam.s, cam.y + (z + M.oz) * cam.s]
  }
  const y0 = S.a >= 360 ? 0 : -(S.lead + 1.1)
  const vertical = S.head % 2 === 1
  c.font = FONT
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const measure = (a, b, long, short) => {
    const p = at(a, y0)
    const q = at(b, y0)
    const out = at(a, y0 - 1)
    const [tx, ty] = vertical ? [5, 0] : [0, 5]
    c.beginPath()
    c.moveTo(...p)
    c.lineTo(...q)
    for (const e of [p, q]) {
      c.moveTo(e[0] - tx, e[1] - ty)
      c.lineTo(e[0] + tx, e[1] + ty)
    }
    c.lineWidth = 2
    c.strokeStyle = '#16181d'
    c.stroke()
    const text = vertical || (b - a) * cam.s > 84 ? long : short
    const m = c.measureText(text).width + 16
    let x = (p[0] + q[0]) / 2
    let y = (p[1] + q[1]) / 2
    if (vertical) x += Math.sign(out[0] - p[0]) * (m / 2 + 10)
    else y += Math.sign(out[1] - p[1]) * 18
    c.fillStyle = '#16181d'
    c.beginPath()
    c.roundRect(x - m / 2, y - 12, m, 24, 12)
    c.fill()
    c.fillStyle = '#fff'
    c.fillText(text, x, y + 0.5)
  }
  if (S.r) measure(0, S.r, `Radius ${S.r}`, `R ${S.r}`)
  measure(S.r, S.r + S.w, `Width ${S.w}`, `W ${S.w}`)
  c.beginPath()
  c.arc(...at(0, 0), 5, 0, 7)
  c.fillStyle = '#16181d'
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = '#fff'
  c.stroke()
}

/** Draws the model in 3D (dimetric). `S.vr` counts quarter turns of the view. */
export function drawIso(c, { M, S, w, h, cam, dpr, colors }) {
  const { W, H, L, g } = M
  const { x: X, y: Y, s: a } = cam
  const vw = S.vr % 2 ? L : W
  const vl = S.vr % 2 ? W : L
  const turn = [
    (x, z) => [x, z],
    (x, z) => [W - 1 - z, x],
    (x, z) => [W - 1 - x, L - 1 - z],
    (x, z) => [z, L - 1 - x],
  ][S.vr]
  const at = (x, y, z) => {
    if (x < 0 || z < 0 || x >= vw || z >= vl || y >= H) return 0
    const [p, q] = turn(x, z)
    return g[(y * L + q) * W + p]
  }
  // One texture pixel is one unit, so every face is drawn as 16 by 16.
  const plane = (p, q, r, t, e, f) =>
    c.setTransform((p * dpr) / 16, (q * dpr) / 16, (r * dpr) / 16, (t * dpr) / 16, e * dpr, f * dpr)
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.imageSmoothingEnabled = false
  c.fillStyle = colors.ground
  c.fillRect(0, 0, w, h)
  plane(a, a / 2, -a, a / 2, X, Y)
  c.beginPath()
  for (let z = 0; z < vl; z++)
    for (let x = 0; x < vw; x++) if (at(x, 0, z)) c.rect(x * 16 + H * 8, z * 16, 16, 16)
  c.fillStyle = colors.shadow
  c.fill()
  const flat = a < 4
  const E = 16.4 // a hair over 16 hides the seams between blocks
  for (let y = 0; y < H; y++)
    for (let z = 0; z < vl; z++)
      for (let x = 0; x < vw; x++) {
        const v = at(x, y, z)
        if (!v) continue
        const sx = X + (x - z) * a
        const sy = Y + ((x + z) * a) / 2 - y * a
        if (sx < -a || sx > w + a || sy < -2 * a || sy > h + 2 * a) continue
        const t = tex(M.pal[v].id)
        const slab = isSlab(M, v)
        const ht = slab ? 0.5 : 1
        const ty = sy - ht * a
        const hides = (n) => n && (slab || !isSlab(M, n))
        const side = (image, color) => {
          if (flat) {
            c.fillStyle = color
            c.fillRect(0, 0, E, 16 * ht)
          } else c.drawImage(image, 0, 16 * (1 - ht), 16, 16 * ht, 0, 0, E, 16 * ht + 0.4)
        }
        if (!hides(at(x, y, z + 1))) {
          plane(a, a / 2, 0, a, sx - a, ty + a / 2)
          side(t.l, t.al)
        }
        if (!hides(at(x + 1, y, z))) {
          plane(a, -a / 2, 0, a, sx, ty + a)
          side(t.r, t.ar)
        }
        if (slab || !at(x, y + 1, z)) {
          plane(a, a / 2, -a, a / 2, sx, ty)
          if (flat) {
            c.fillStyle = t.avg
            c.fillRect(0, 0, E, E)
          } else c.drawImage(t.top, 0, 0, E, E)
        }
      }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
}

/** The camera that shows the whole model, clear of the controls that float over the preview. */
export function fitCamera({ M, S, w, h }) {
  const { W, H, L } = M
  const top = w <= 520 ? 108 : 72
  const bottom = w < 560 && S.mode === 'paint' ? 140 : 84
  const room = Math.max(80, h - top - bottom)
  if (S.view === 3) {
    const vw = S.vr % 2 ? L : W
    const vl = S.vr % 2 ? W : L
    const s = Math.min(w / (vw + vl + 3), room / ((vw + vl) / 2 + H + 1), 44)
    return { s, x: w / 2 - ((vw - vl) * s) / 2, y: top + room / 2 - (((vw + vl) / 2 - H) * s) / 2 }
  }
  const empty = !M.total
  const pad = S.mode === 'paint' ? 1 : 3
  const s = empty ? Math.min(w / 44, 24) : Math.min(w / (W + 2 * pad + 1), room / (L + 2 * pad), 56)
  return { s, x: w / 2 - (empty ? M.ox : W / 2) * s, y: top + room / 2 - (empty ? M.oz : L / 2) * s }
}
