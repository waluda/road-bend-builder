import { build } from './geometry.js'
import { drawTop } from './renderer.js'
import { mkc, texVersion } from './textures.js'
import { defaults } from '../store.js'

/** Small pictures drawn with the same engine as the preview. Kept until the textures change. */
const kept = new Map()
function picture(key, S, w, h, camera) {
  key += texVersion.value
  if (!kept.has(key)) {
    const c = mkc(w, h)
    const M = build({ ...defaults(), ...S })
    drawTop(c.getContext('2d'), { M, S, w, h, cam: camera(M), dpr: 1, ground: false })
    kept.set(key, c.toDataURL())
  }
  return kept.get(key)
}
export function styleThumb({ id, patch }) {
  const wide = Math.min(patch.w, 9)
  const S = {
    ...patch,
    w: wide,
    mode: 'paint',
    strokes: [{ t: 'road', w: wide, p: [-12.5, 0.5, 12.5, 0.5] }],
  }
  return picture('style' + id, S, 208, 120, (M) => ({
    s: 8,
    x: 104 - M.ox * 8,
    y: 60 - (M.oz + 0.5) * 8,
  }))
}
export function planThumb(key, patch) {
  const S = { ...patch, mode: 'city', k: 0 }
  return picture(key, S, 200, 200, (M) => {
    const s = Math.min(188 / M.W, 188 / M.L)
    return { s, x: 100 - (M.W * s) / 2, y: 100 - (M.L * s) / 2 }
  })
}

export function highwayThumb(key, patch) {
  // A short straight piece, so that the lanes stay readable.
  const S = { ...patch, hs: 0, ramps: 0, hlen: 40, mode: 'highway', b: { ...defaults().b, ...patch.b } }
  return picture(key, S, 200, 200, (M) => {
    const s = 200 / M.W
    return { s, x: 0, y: 100 - (M.L * s) / 2 }
  })
}
