/*
 * The 3D view on the graphics card. The visible faces are listed once per model and turn, so moving and zooming only
 * change a few numbers. Without a graphics card, renderer.js draws the same list of faces on the 2D canvas.
 */
import { tex, texVersion } from './textures.js'

export const TOP = 0
export const LEFT = 1
export const RIGHT = 2
export const SHADOW = 3

let listed = {}
/** The visible faces of a model, listed once for each quarter turn. */
export function facesOf(M, vr) {
  if (listed.M !== M) listed = { M, turns: [] }
  return (listed.turns[vr] ??= visibleFaces(M, vr))
}

/**
 * How the model lies in the view. `yaw` is the turn and `tilt` the height of the eye, both in degrees. The grid is
 * turned by quarters first, so that only the front, right and top of a block can ever be seen.
 */
export function viewOf(S, M) {
  const yaw = ((S.yaw % 360) + 360) % 360
  const vr = (4 - Math.floor(yaw / 90)) % 4
  const rest = ((yaw % 90) * Math.PI) / 180
  const tilt = (S.tilt * Math.PI) / 180
  const [vw, vl] = vr % 2 ? [M.L, M.W] : [M.W, M.L]
  const [cos, sin, up, out] = [Math.cos(rest), Math.sin(rest), Math.sin(tilt), Math.cos(tilt)]
  // The shadow always falls to the same side of the model, whichever way it is turned.
  const [mx, mz] = [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ][vr]
  return {
    ...{ vr, vw, vl, cos, sin, up, out },
    shadow: [(mx * M.H) / 2, (mz * M.H) / 2],
    /** Screen position of a point, in blocks from the middle of the model. */
    place: (x, y, z) => {
      const [p, q, r] = [x - vw / 2, y - M.H / 2, z - vl / 2]
      return [cos * p - sin * r, up * (sin * p + cos * r) - out * q]
    },
    /** Size of the whole model on the screen, in blocks. */
    size: [cos * vw + sin * vl, up * (sin * vw + cos * vl) + out * M.H],
  }
}
/** Length of a block edge on the screen for a camera scale. */
export const edgeOf = (cam) => cam.s * Math.SQRT2

/** The camera after turning, with the point in the middle of the screen kept in place. */
export function turnCamera({ M, S, w, h, cam, yaw, tilt }) {
  const k = edgeOf(cam)
  const was = viewOf(S, M)
  const a = (S.yaw * Math.PI) / 180
  const b = (yaw * Math.PI) / 180
  const right = (w / 2 - cam.x) / k
  const down = (h / 2 - cam.y) / k / was.up
  const keep = (v, size) => Math.min(size / 2, Math.max(-size / 2, v))
  const x = keep(Math.cos(a) * right + Math.sin(a) * down, M.W)
  const z = keep(Math.cos(a) * down - Math.sin(a) * right, M.L)
  const at = (t, up) => [Math.cos(t) * x - Math.sin(t) * z, up * (Math.sin(t) * x + Math.cos(t) * z)]
  const [p, q] = [at(a, was.up), at(b, Math.sin((tilt * Math.PI) / 180))]
  return { s: cam.s, x: cam.x + (p[0] - q[0]) * k, y: cam.y + (p[1] - q[1]) * k }
}
/** Returns the visible faces as groups of five numbers: x, y, z, face (plus 4 for a slab) and palette code. */
export function visibleFaces(M, vr) {
  const { W, H, L, g, pal } = M
  const vw = vr % 2 ? L : W
  const vl = vr % 2 ? W : L
  // Where a step along x and z in the view leads in the grid.
  const [start, dx, dz] = [
    [0, 1, W],
    [W - 1, W, -1],
    [W * L - 1, -1, -W],
    [(L - 1) * W, -W, 1],
  ][vr]
  const slab = pal.map((p, v) => (v === 7 || v === 8) && !!p?.slab)
  const out = []
  for (let z = 0; z < vl; z++)
    for (let x = 0; x < vw; x++) if (g[start + x * dx + z * dz]) out.push(x, 0, z, SHADOW, 0)
  const shadows = out.length / 5
  for (let y = 0; y < H; y++)
    for (let z = 0; z < vl; z++)
      for (let x = 0; x < vw; x++) {
        const n = y * W * L + start + x * dx + z * dz
        const v = g[n]
        if (!v) continue
        const half = slab[v]
        const hides = (q) => q && (half || !slab[q])
        const kind = half ? 4 : 0
        if (z === vl - 1 || !hides(g[n + dz])) out.push(x, y, z, LEFT + kind, v)
        if (x === vw - 1 || !hides(g[n + dx])) out.push(x, y, z, RIGHT + kind, v)
        if (half || y === H - 1 || !g[n + W * L]) out.push(x, y, z, TOP + kind, v)
      }
  return { data: new Int16Array(out), shadows, count: out.length / 5 }
}

const VERTEX = `#version 300 es
layout(location = 0) in vec3 cell;
layout(location = 1) in vec2 look; // face, palette code
uniform vec3 cam;    // x, y, length of a block edge
uniform vec3 view;   // width, height, depth range
uniform vec4 angle;  // cosine and sine of the turn, sine and cosine of the tilt
uniform vec3 middle; // middle of the model
uniform vec2 fall;   // where the shadow falls
uniform float odd;   // 1 when the model is turned by one or three quarters
out vec3 uv;
flat out int shadow;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int kind = int(look.x);
  float tall = kind >= 4 ? 0.5 : 1.0;
  int face = kind & 3;
  shadow = face == 3 ? 1 : 0;
  vec3 p = cell;
  if (face == 0) p += vec3(q.x, tall, q.y);
  else if (face == 1) p += vec3(q.x, tall * (1.0 - q.y), 1.0);
  else if (face == 2) p += vec3(1.0, tall * (1.0 - q.y), 1.0 - q.x);
  else p += vec3(q.x + fall.x, 0.0, q.y + fall.y);
  uv = vec3(q.x, face == 0 ? q.y : 1.0 - tall + tall * q.y, look.y * 3.0 + (face > 0 && odd > 0.5 ? 3.0 - float(face) : float(face)));
  p -= middle;
  float near = angle.y * p.x + angle.x * p.z;
  vec2 s = cam.xy + vec2(angle.x * p.x - angle.y * p.z, angle.z * near - angle.w * p.y) * cam.z;
  gl_Position = vec4(s.x / view.x * 2.0 - 1.0, 1.0 - s.y / view.y * 2.0, -(angle.w * near + angle.z * p.y) / view.z, 1.0);
}`
const FRAGMENT = `#version 300 es
precision mediump float;
precision mediump sampler2DArray;
in vec3 uv;
flat in int shadow;
uniform sampler2DArray art;
uniform float dark;
out vec4 color;
void main() {
  if (shadow == 1) { color = vec4(0.0, 0.0, 0.0, dark); return; }
  vec4 t = texture(art, uv);
  if (t.a < 0.5) discard;
  color = vec4(t.rgb, 1.0);
}`

const LAYERS = 17 * 3
let state
let tries = 0

function setup() {
  const canvas = document.createElement('canvas')
  // Without a real graphics card the browser imitates one, which is slower than drawing with the 2D canvas.
  const gl = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true })
  if (!gl) return null
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  if (/swiftshader|llvmpipe|software|basic render/i.test(card)) return null
  const program = gl.createProgram()
  for (const [type, code] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribDivisor(0, 1)
  gl.vertexAttribDivisor(1, 1)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture())
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, 16, 16, LAYERS)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const at = Object.fromEntries(
    ['cam', 'view', 'angle', 'middle', 'fall', 'odd', 'dark'].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ]),
  )
  return { canvas, gl, at, faces: null, art: '' }
}

/** Returns a see-through canvas with the model on it, or null when that is not possible. */
export function renderIso({ M, S, w, h, cam, dpr, shadow }) {
  // The browser can take the graphics card away, for example after sleep. Then start again, but not for ever.
  if (state === undefined || (state && state.gl.isContextLost())) state = tries++ < 5 ? setup() : null
  if (!state) return null
  const { canvas, gl, at } = state
  const v = viewOf(S, M)
  const faces = facesOf(M, v.vr)
  if (state.faces !== faces) {
    state.faces = faces
    gl.bufferData(gl.ARRAY_BUFFER, state.faces.data, gl.DYNAMIC_DRAW)
  }
  const art = texVersion.value + M.pal.map((p) => p?.id).join()
  if (state.art !== art) {
    state.art = art
    M.pal.forEach((p, v) => {
      if (!p) return
      const t = tex(p.id)
      ;[t.top, t.l, t.r].forEach((image, i) =>
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          v * 3 + i,
          16,
          16,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        ),
      )
    })
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }
  const cw = Math.max(1, Math.round(w * dpr))
  const ch = Math.max(1, Math.round(h * dpr))
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw
    canvas.height = ch
  }
  gl.viewport(0, 0, cw, ch)
  gl.clearColor(0, 0, 0, 0)
  gl.depthMask(true)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(at.cam, cam.x, cam.y, edgeOf(cam))
  gl.uniform3f(at.view, w, h, M.W + M.L + M.H + 2)
  gl.uniform4f(at.angle, v.cos, v.sin, v.up, v.out)
  gl.uniform3f(at.middle, v.vw / 2, M.H / 2, v.vl / 2)
  gl.uniform2f(at.fall, ...v.shadow)
  gl.uniform1f(at.odd, v.vr % 2)
  gl.uniform1f(at.dark, shadow)
  const { shadows, count } = state.faces
  const draw = (from, n) => {
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 10, from * 10)
    gl.vertexAttribPointer(1, 2, gl.SHORT, false, 10, from * 10 + 6)
    if (n) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  }
  gl.disable(gl.DEPTH_TEST)
  draw(0, shadows)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  draw(shadows, count - shadows)
  return canvas
}
