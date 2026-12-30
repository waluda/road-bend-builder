import { S, model, raw, ui } from './store.js'
import { fillCommands, rowText } from './lib/lists.js'
import { gzip, litematic, schem, structure } from './lib/nbt.js'
import { drawTop } from './lib/renderer.js'
import { mkc } from './lib/textures.js'
import { saveFile } from './lib/host.js'

export const FORMATS = [
  { value: 'litematic', label: 'Litematica', where: '.minecraft/schematics' },
  { value: 'schem', label: 'WorldEdit', where: 'config/worldedit/schematics' },
  { value: 'nbt', label: 'Structure', where: 'your world, in generated/minecraft/structures' },
  { value: 'png', label: 'Image', where: '' },
]
export const fileName = () =>
  S.nm
    .trim()
    .replace(/[^\p{L}\p{N} ._-]+/gu, '')
    .replace(/^[. ]+|[. ]+$/g, '')
    .slice(0, 60) || 'road-bend'

function png(M, s) {
  const size = Math.max(4, Math.min(32, Math.floor(4096 / Math.max(M.W, M.L))))
  const c = mkc(M.W * size, M.L * size)
  drawTop(c.getContext('2d'), {
    M,
    S: s,
    w: c.width,
    h: c.height,
    cam: { x: 0, y: 0, s: size },
    dpr: 1,
    ground: false,
  })
  return new Promise((r) => c.toBlob(r))
}
export function makeFile(fmt) {
  const M = model.value
  const s = raw()
  if (fmt === 'png') return png(M, s)
  return gzip(
    fmt === 'litematic' ? litematic(M, s, fileName()) : fmt === 'schem' ? schem(M, s) : structure(M, s),
  )
}
export async function download() {
  const M = model.value
  const fmt = S.fmt
  if (!M.total) return (ui.message = 'Nothing to save yet. Paint a road first.')
  const name = `${fileName()}.${fmt}`
  ui.message = 'Preparing the file…'
  try {
    const saved = await saveFile(name, await makeFile(fmt))
    const where = FORMATS.find((f) => f.value === fmt).where
    ui.message = `Saved ${saved}.${saved === name ? '' : ' Unzip it first.'}${where ? ` It goes in ${where}.` : ''}`
    if (fmt === 'nbt' && Math.max(M.W, M.L) > 48)
      ui.message += ' It is over 48 blocks long, which is too big for one structure block.'
  } catch (e) {
    ui.message = e.message
  }
}
async function copy(text, done) {
  if (!model.value.total) return (ui.message = 'Nothing to copy yet. Paint a road first.')
  try {
    await navigator.clipboard.writeText(text)
    ui.message = done
  } catch {
    ui.message = 'The browser blocked copying.'
  }
}
export const copyRows = () => copy(rowText(model.value).join('\n'), 'Row list copied.')
export function copyFill() {
  const f = fillCommands(model.value)
  return copy(
    f.join('\n'),
    `${f.length} commands copied. The build goes east and south from where you stand.`,
  )
}
