/* One stored file in a .zip, for hosts that only allow common file types. */
const crcT = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n >>> 0
})
export function zip(name, data) {
  let crc = -1
  for (const b of data) crc = crcT[(crc ^ b) & 255] ^ (crc >>> 8)
  crc = (crc ^ -1) >>> 0
  const fn = new TextEncoder().encode(name),
    n = fn.length,
    d = new Date(),
    dt = ((d.getHours() << 11) | (d.getMinutes() << 5)) & 65535,
    dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  const o = new Uint8Array(30 + n + data.length + 46 + n + 22),
    v = new DataView(o.buffer)
  let p = 0
  const w = (...a) =>
    a.forEach(([s, x]) => {
      s == 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true)
      p += s
    })
  const core = () =>
    w(
      [2, 20],
      [2, 2048],
      [2, 0],
      [2, dt],
      [2, dd],
      [4, crc],
      [4, data.length],
      [4, data.length],
      [2, n],
      [2, 0],
    )
  w([4, 0x04034b50])
  core()
  o.set(fn, p)
  p += n
  o.set(data, p)
  p += data.length
  const cd = p
  w([4, 0x02014b50], [2, 20])
  core()
  w([2, 0], [2, 0], [2, 0], [4, 0], [4, 0])
  o.set(fn, p)
  p += n
  const e = p - cd
  w([4, 0x06054b50], [2, 0], [2, 0], [2, 1], [2, 1], [4, e], [4, cd], [2, 0])
  return o
}

/* Reads the wanted entries of a .zip or .jar. */
import { pump } from './nbt.js'
export async function unzip(file, want) {
  const u = new Uint8Array(await file.arrayBuffer()),
    v = new DataView(u.buffer)
  let e = u.length - 22
  while (e >= 0 && v.getUint32(e, true) != 0x06054b50) e--
  if (e < 0) throw Error('That file is not a .jar or .zip.')
  let p = v.getUint32(e + 16, true),
    n = v.getUint16(e + 10, true)
  const td = new TextDecoder(),
    m = new Map()
  while (n-- && v.getUint32(p, true) == 0x02014b50) {
    const nl = v.getUint16(p + 28, true),
      nm = td.decode(u.subarray(p + 46, p + 46 + nl))
    if (want(nm)) {
      const how = v.getUint16(p + 10, true),
        cs = v.getUint32(p + 20, true),
        lo = v.getUint32(p + 42, true)
      m.set(nm, () => {
        const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true),
          d = u.subarray(s, s + cs)
        return how ? pump(d, new DecompressionStream('deflate-raw')) : d
      })
    }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return m
}
