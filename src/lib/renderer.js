import { topAt, toWorld } from './geometry.js'
import { LEFT, RIGHT, SHADOW, edgeOf, facesOf, renderIso, viewOf } from './iso-gl.js'
import { brushWidth, snap } from './strokes.js'
import { mkc, tex } from './textures.js'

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

/** The shadow as one small picture, a pixel per block. Drawing thousands of outlines at once is very slow. */
let shade = {}
function shadowOf(faces, color, vw, vl) {
  if (shade.faces !== faces || shade.color !== color) {
    const image = mkc(vw, vl)
    const c = image.getContext('2d')
    c.fillStyle = color
    for (let i = 0; i < faces.shadows * 5; i += 5) c.fillRect(faces.data[i], faces.data[i + 2], 1, 1)
    shade = { faces, color, image }
  }
  return shade.image
}

/** Draws the model in 3D, turned by `S.yaw` and seen from the height `S.tilt`. */
export function drawIso(c, { M, S, w, h, cam, dpr, colors }) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.imageSmoothingEnabled = false
  c.fillStyle = colors.ground
  c.fillRect(0, 0, w, h)
  // The shadow colour is black with one digit for how strong it is, such as #0003.
  const fast = M.total && renderIso({ M, S, w, h, cam, dpr, shadow: parseInt(colors.shadow[4], 16) / 15 })
  if (fast) return c.drawImage(fast, 0, 0, w, h)
  if (!M.total) return
  const v = viewOf(S, M)
  const a = edgeOf(cam)
  const faces = facesOf(M, v.vr)
  const spot = (x, y, z) => v.place(x, y, z).map((n, i) => n * a + (i ? cam.y : cam.x))
  // The three block edges on the screen: to the right, to the front and down.
  const ex = [v.cos * a, v.up * v.sin * a]
  const ez = [-v.sin * a, v.up * v.cos * a]
  const ey = [0, v.out * a]
  // One texture pixel is one unit, so every face is drawn as 16 by 16.
  const plane = (p, q, [e, f]) => c.setTransform(...[...p, ...q].map((n) => (n * dpr) / 16), e * dpr, f * dpr)
  plane(ex, ez, spot(v.shadow[0], 0, v.shadow[1]))
  c.drawImage(shadowOf(faces, colors.shadow, v.vw, v.vl), 0, 0, v.vw * 16, v.vl * 16)
  const flat = a < 5.6
  const E = 16.4 // a hair over 16 hides the seams between blocks
  const art = M.pal.map((p) => p && tex(p.id))
  const d = faces.data
  // The list runs from back to front, so later faces cover earlier ones.
  for (let i = faces.shadows * 5; i < d.length; i += 5) {
    const x = d[i]
    const y = d[i + 1]
    const z = d[i + 2]
    const [sx, sy] = spot(x, y, z)
    if (sx < -2 * a || sx > w + 2 * a || sy < -2 * a || sy > h + 2 * a) continue
    const face = d[i + 3] & SHADOW
    const ht = d[i + 3] > SHADOW ? 0.5 : 1
    const t = art[d[i + 4]]
    if (face === LEFT) plane(ex, ey, spot(x, y + ht, z + 1))
    else if (face === RIGHT) plane([-ez[0], -ez[1]], ey, spot(x + 1, y + ht, z + 1))
    else plane(ex, ez, spot(x, y + ht, z))
    const side = face === LEFT || face === RIGHT
    const light = (face === LEFT) === !(v.vr % 2) // the same sides stay light when the model turns
    if (flat) {
      c.fillStyle = !side ? t.avg : light ? t.al : t.ar
      c.fillRect(0, 0, E, side ? 16 * ht : E)
    } else if (side) c.drawImage(light ? t.l : t.r, 0, 16 * (1 - ht), 16, 16 * ht, 0, 0, E, 16 * ht + 0.4)
    else c.drawImage(t.top, 0, 0, E, E)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
}

/** The camera that shows the whole model, clear of the controls that float over the preview. */
export function fitCamera({ M, S, w, h }) {
  const { W, L } = M
  const top = w <= 520 ? 108 : 72
  const bottom = w < 560 && S.mode === 'paint' ? 140 : 84
  const room = Math.max(80, h - top - bottom)
  if (S.view === 3) {
    // In 3D the camera is the place of the middle of the model.
    const [wide, high] = viewOf(S, M).size
    const s = Math.min(w / (wide + 2), room / (high + 1), 62) / Math.SQRT2
    return { s, x: w / 2, y: top + room / 2 }
  }
  const empty = !M.total
  const pad = S.mode === 'paint' ? 1 : 3
  const s = empty ? Math.min(w / 44, 24) : Math.min(w / (W + 2 * pad + 1), room / (L + 2 * pad), 56)
  return { s, x: w / 2 - (empty ? M.ox : W / 2) * s, y: top + room / 2 - (empty ? M.oz : L / 2) * s }
}
