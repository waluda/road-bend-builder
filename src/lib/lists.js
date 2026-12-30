import { nameOf } from './blocks.js'
import { topAt } from './geometry.js'
import { keyOf, stateOf } from './nbt.js'

const idOf = (p) => p.slab || p.id

/** Neighbouring equal blocks in one row. `y` below 0 reads the row as seen from above. */
function runs(M, z, y) {
  const code = (x) => (y < 0 ? topAt(M, x, z) : M.g[(y * M.L + z) * M.W + x])
  const id = (v) => (v ? idOf(M.pal[v]) : '')
  const out = []
  for (let x = 0; x < M.W;) {
    const v = code(x)
    let e = x + 1
    while (e < M.W && id(code(e)) === id(v)) e++
    out.push({ v, id: id(v), from: x, to: e - 1 })
    x = e
  }
  return out
}

export function materials(M) {
  const n = {}
  for (const v of M.g)
    if (v) (n[idOf(M.pal[v])] ||= { key: idOf(M.pal[v]), id: M.pal[v].id, count: 0 }).count++
  return Object.values(n).sort((a, b) => b.count - a.count)
}

export const stacks = (n) =>
  n <= 64 ? '' : `${Math.floor(n / 64)} stack${n >= 128 ? 's' : ''}${n % 64 ? ` + ${n % 64}` : ''}`

export const rowText = (M) =>
  Array.from({ length: M.L }, (_, z) => {
    const r = runs(M, z, -1)
    if (!r[r.length - 1].v) r.pop()
    return (
      `Row ${z + 1}: ` +
      r.map((q) => (q.v ? `${q.to - q.from + 1} ${nameOf(q.id)}` : `skip ${q.to - q.from + 1}`)).join(', ')
    )
  })

export function fillCommands(M) {
  const out = []
  for (let y = 0; y < M.H; y++)
    for (let z = 0; z < M.L; z++)
      for (const q of runs(M, z, y))
        if (q.v) out.push(`/fill ~${q.from} ~${y} ~${z} ~${q.to} ~${y} ~${z} ${keyOf(stateOf(M.pal[q.v]))}`)
  return out
}
