// The font Tiny5 in Node, for the steps. The browser draws the letters on a
// canvas (`src/scene/pixels.js`); Node has no canvas, so this file reads the
// outlines in the font file and tests the middle of each pixel, as the canvas
// does. The font is made of squares, so both give the same pixels.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { inflateSync } from 'node:zlib'

const file = createRequire(import.meta.url).resolve('@fontsource/tiny5/files/tiny5-latin-400-normal.woff')

/** The tables of a WOFF file, unpacked. */
const unpack = bytes => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tables = {}
  for (let i = 0; i < view.getUint16(12); i++) {
    const at = 44 + i * 20
    const tag = bytes.toString('latin1', at, at + 4)
    const start = view.getUint32(at + 4), packed = view.getUint32(at + 8), size = view.getUint32(at + 12)
    const raw = bytes.subarray(start, start + packed)
    const table = packed < size ? inflateSync(raw) : raw
    tables[tag] = new DataView(table.buffer, table.byteOffset, table.byteLength)
  }
  return tables
}

const read = () => {
  const { head, hhea, hmtx, cmap, loca, glyf } = unpack(readFileSync(file))
  const em = head.getUint16(18), long = head.getInt16(50) === 1, metrics = hhea.getUint16(34)

  // From a letter to its glyph: the formats 4 and 12 of the table cmap.
  const glyphs = new Map()
  for (let i = 0; i < cmap.getUint16(2); i++) {
    const at = cmap.getUint32(4 + i * 8 + 4), format = cmap.getUint16(at)
    if (format === 4) {
      const segments = cmap.getUint16(at + 6) / 2
      const ends = at + 14, starts = ends + segments * 2 + 2, deltas = starts + segments * 2, ranges = deltas + segments * 2
      for (let s = 0; s < segments; s++) {
        const end = cmap.getUint16(ends + s * 2), start = cmap.getUint16(starts + s * 2)
        const delta = cmap.getInt16(deltas + s * 2), range = cmap.getUint16(ranges + s * 2)
        for (let c = start; c <= end && c !== 0xffff; c++) {
          const g = range === 0 ? (c + delta) & 0xffff : cmap.getUint16(ranges + s * 2 + range + (c - start) * 2)
          if (g !== 0 && !glyphs.has(c)) glyphs.set(c, range === 0 ? g : (g + delta) & 0xffff)
        }
      }
    } else if (format === 12) {
      for (let g = 0; g < cmap.getUint32(at + 12); g++) {
        const group = at + 16 + g * 12, start = cmap.getUint32(group), end = cmap.getUint32(group + 4), first = cmap.getUint32(group + 8)
        for (let c = start; c <= end; c++) if (!glyphs.has(c)) glyphs.set(c, first + c - start)
      }
    }
  }

  const advance = g => hmtx.getUint16(Math.min(g, metrics - 1) * 4)
  const offset = g => (long ? loca.getUint32(g * 4) : loca.getUint16(g * 2) * 2)

  /** The contours of a glyph: lists of points `[x, y]`. */
  const contours = g => {
    const start = offset(g)
    if (offset(g + 1) === start) return []
    const count = glyf.getInt16(start)
    if (count < 0) return composite(start + 10)
    const ends = Array.from({ length: count }, (_, i) => glyf.getUint16(start + 10 + i * 2))
    const points = ends[count - 1] + 1
    let at = start + 10 + count * 2
    at += 2 + glyf.getUint16(at)
    const flags = []
    while (flags.length < points) {
      const flag = glyf.getUint8(at++)
      flags.push(flag)
      if (flag & 8) for (let r = glyf.getUint8(at++); r > 0; r--) flags.push(flag)
    }
    const axis = (short, same) => {
      let v = 0
      return flags.map(flag => {
        if (flag & short) { const d = glyf.getUint8(at++); v += flag & same ? d : -d }
        else if (!(flag & same)) { v += glyf.getInt16(at); at += 2 }
        return v
      })
    }
    const xs = axis(2, 16), ys = axis(4, 32)
    return ends.map((end, i) => {
      const from = i === 0 ? 0 : ends[i - 1] + 1
      return xs.slice(from, end + 1).map((x, k) => [x, ys[from + k]])
    })
  }

  /** A glyph made of other glyphs, as a letter with its accent. */
  const composite = at => {
    const all = []
    for (let more = true; more;) {
      const flag = glyf.getUint16(at), g = glyf.getUint16(at + 2)
      at += 4
      const words = flag & 1
      const dx = words ? glyf.getInt16(at) : glyf.getInt8(at)
      const dy = words ? glyf.getInt16(at + 2) : glyf.getInt8(at + 1)
      at += words ? 4 : 2
      let m = [1, 0, 0, 1]
      const f2 = () => { const v = glyf.getInt16(at) / 16384; at += 2; return v }
      if (flag & 8) { const s = f2(); m = [s, 0, 0, s] }
      else if (flag & 0x40) m = [f2(), 0, 0, f2()]
      else if (flag & 0x80) m = [f2(), f2(), f2(), f2()]
      for (const contour of contours(g)) all.push(contour.map(([x, y]) => [m[0] * x + m[2] * y + dx, m[1] * x + m[3] * y + dy]))
      more = flag & 0x20
    }
    return all
  }

  return { em, glyphs, advance, contours }
}

const font = read()

/** Whether a point is inside the contours, by the rule of the winding. */
const inside = (contours, x, y) => {
  let winding = 0
  for (const contour of contours) {
    contour.forEach(([x1, y1], i) => {
      const [x2, y2] = contour[(i + 1) % contour.length]
      if (y1 <= y && y2 > y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) > 0) winding++
      else if (y1 > y && y2 <= y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) < 0) winding--
    })
  }
  return winding !== 0
}

/** The full pixels of one line, as `[x, y]`, as `pixels.js` finds them on its
 * canvas: the pen starts at 1 square, and the base line is at 10 squares. */
export const rows = ({ em }, text) => {
  const unit = font.em / em, wide = Math.ceil(text.length * em + 4), tall = Math.ceil(em * 2), base = Math.round(em * 1.3)
  const shapes = []
  let pen = 1 * unit
  for (const letter of text) {
    const g = font.glyphs.get(letter.codePointAt(0)) ?? 0
    shapes.push({ from: pen, contours: font.contours(g) })
    pen += font.advance(g)
  }
  const found = []
  for (let y = 0; y < tall; y++) {
    for (let x = 0; x < wide; x++) {
      const fx = (x + 0.5) * unit, fy = (base - (y + 0.5)) * unit
      if (shapes.some(({ from, contours }) => inside(contours, fx - from, fy))) found.push([x, y])
    }
  }
  return found
}
