// How the pixels of a name become places on the floor. This part has no
// browser in it: `pixels.js` draws the letters, and the tests read the font in
// Node.

// `em` is the size of the font in its own squares. `deep` is the depth of a
// row on the floor: the eye sees the floor from the side, so rows are longer.
export const letters = {
  small: { family: 'Croquis Tiny5', em: 1024 / 128, deep: 1.3, gap: 3 },
  large: { family: 'Croquis Jersey 10', em: 1400 / 75, deep: 1.1, gap: 3 },
}

/** One line, or two: cut at the space or the hyphen nearest to the middle. A
 * long line is deformed at the sides of a wide screen, so it is two there too. */
export const lines = name => {
  if (name.length < 10) return [name]
  const cuts = [...name.matchAll(/[\s-]/g)].map(found => found.index + 1)
  if (cuts.length === 0) return [name]
  const cut = cuts.reduce((best, at) => (Math.abs(at - name.length / 2) < Math.abs(best - name.length / 2) ? at : best))
  return [name.slice(0, cut).trim(), name.slice(cut).trim()]
}

/** The things write the name in capitals, with its accents: they are easier
 * to read. */
export const capitals = name => lines(name.toLocaleUpperCase('fr'))

/** The places on the floor, with the name in the middle. `rows` gives, for
 * each line, its full pixels as `[x, y]`, with `y` going down. */
export const lays = (rows, { deep, gap }) => {
  const all = []
  let top = 0
  for (const found of rows) {
    if (found.length === 0) continue
    const xs = found.map(([x]) => x), ys = found.map(([, y]) => y)
    const left = (Math.min(...xs) + Math.max(...xs)) / 2, high = Math.min(...ys)
    for (const [x, y] of found) all.push([x - left, (y - high + top) * deep])
    top += Math.max(...ys) - high + 1 + gap
  }
  const zs = all.map(([, z]) => z), middle = (Math.min(...zs) + Math.max(...zs)) / 2
  return all.map(([x, z]) => [x, z - middle])
}
