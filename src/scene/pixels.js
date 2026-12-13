// A name as pixels: each full pixel is a cube. The font is drawn large, at an
// exact number of pixels for each of its squares, and read at their middles.

import tiny from '@fontsource/tiny5/files/tiny5-latin-400-normal.woff2?url'
import jersey from '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2?url'

// `em` is the size of the font in its own squares. `deep` is the depth of a
// row on the floor: the eye sees the floor from the side, so rows are longer.
export const letters = {
  small: { family: 'Croquis Tiny5', url: tiny, em: 1024 / 128, deep: 1.3, gap: 3 },
  large: { family: 'Croquis Jersey 10', url: jersey, em: 1400 / 75, deep: 1.1, gap: 3 },
}

const loads = async ({ family, url }) => {
  const face = new FontFace(family, `url(${url})`)
  await face.load()
  document.fonts.add(face)
}
await Promise.all(Object.values(letters).map(loads))

/** One line, or two: cut at the space or the hyphen nearest to the middle. A
 * long line is deformed at the sides of a wide screen, so it is two there too. */
export const lines = name => {
  if (name.length < 10) return [name]
  const cuts = [...name.matchAll(/[\s-]/g)].map(found => found.index + 1)
  if (cuts.length === 0) return [name]
  const cut = cuts.reduce((best, at) => (Math.abs(at - name.length / 2) < Math.abs(best - name.length / 2) ? at : best))
  return [name.slice(0, cut).trim(), name.slice(cut).trim()]
}

const square = 8
const rows = ({ family, em }, text) => {
  const canvas = document.createElement('canvas')
  const wide = Math.ceil(text.length * em + 4), tall = Math.ceil(em * 2)
  canvas.width = wide * square
  canvas.height = tall * square
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.font = `${em * square}px "${family}", system-ui`
  g.fillText(text, square, Math.round(em * 1.3) * square)
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height)
  const found = []
  for (let y = 0; y < tall; y++) {
    for (let x = 0; x < wide; x++) {
      if (data[((y + 0.5) * square * canvas.width + (x + 0.5) * square) * 4 + 3] > 127) found.push([x, y])
    }
  }
  return found
}

/** The places of the cubes on the floor, with the name in the middle. */
export const places = (name, style) => {
  const font = letters[style]
  const all = []
  let top = 0
  for (const line of lines(name)) {
    const found = rows(font, line)
    if (found.length === 0) continue
    const xs = found.map(([x]) => x), ys = found.map(([, y]) => y)
    const left = (Math.min(...xs) + Math.max(...xs)) / 2, high = Math.min(...ys)
    for (const [x, y] of found) all.push([x - left, (y - high + top) * font.deep])
    top += Math.max(...ys) - high + 1 + font.gap
  }
  const zs = all.map(([, z]) => z), middle = (Math.min(...zs) + Math.max(...zs)) / 2
  return all.map(([x, z]) => [x, z - middle])
}
