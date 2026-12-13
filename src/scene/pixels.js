// A name as pixels: each full pixel is a cube. The font is drawn large, at an
// exact number of pixels for each of its squares, and read at their middles.

import tiny from '@fontsource/tiny5/files/tiny5-latin-400-normal.woff2?url'
import jersey from '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2?url'
import { capitals, lays, letters } from './lay.js'

export { letters, lines } from './lay.js'

const urls = { small: tiny, large: jersey }

const loads = async ([style, { family }]) => {
  const face = new FontFace(family, `url(${urls[style]})`)
  await face.load()
  document.fonts.add(face)
}
await Promise.all(Object.entries(letters).map(loads))

const square = 8
/** The full pixels of one line of text, as `[x, y]`. */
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

/** The places of the cubes on the floor, with the name in the middle, in
 * capitals. */
export const places = (name, style) => {
  const font = letters[style]
  return lays(capitals(name).map(line => rows(font, line)), font)
}
