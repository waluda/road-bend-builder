/*
 * Saving files. On a normal website the file downloads directly. The same build can also run as a
 * Claude artifact, where saving goes through the host and unusual file types have to be zipped.
 */
import { zip } from './zip.js'

const hosted = typeof window !== 'undefined' && !!window.claude?.use
const ready = hosted ? window.claude.use('downloads').catch(() => null) : null

/** Returns the name of the file that was saved. Throws an Error with a readable message. */
export async function saveFile(filename, data) {
  if (!hosted) {
    const url = URL.createObjectURL(new Blob([data]))
    const a = Object.assign(document.createElement('a'), { href: url, download: filename })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return filename
  }
  const downloads = await Promise.race([ready, new Promise((r) => setTimeout(r, 4000))])
  if (!downloads) throw Error('Saving is not available in this view. Copy the /fill commands instead.')
  const plain = filename.endsWith('.png')
  const name = plain ? filename : filename + '.zip'
  try {
    await downloads.save({ filename: name, data: plain ? data : zip(filename, data) })
  } catch (e) {
    const why = { declined: 'Save cancelled.', rate_limited: 'Finish the other save first, then try again.' }
    throw Error(why[e?.code] || 'The file could not be saved here. Copy the /fill commands instead.')
  }
  return name
}
