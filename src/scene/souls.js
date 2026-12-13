// Each thing has one of the 8 inner colors, at random, and a time of its own:
// two things of one kind never look the same.

/** For `many` things: the kind, the time and a number of its own of each one,
 * and where each one is in the parts of the 8 kinds, so it keeps its place. */
export const souls = many => ({
  soul: new Float32Array(Array.from({ length: many }, () => [0, Math.random() * 400, Math.random()]).flat()),
  draw: Array.from({ length: many }, Math.random),
})

/** The kind of a thing at `draw`, from 0 to 1, by the parts of each kind. */
export const kindOf = (draw, parts) => {
  let left = draw * parts.reduce((a, b) => a + b), kind = 0
  while (kind < parts.length - 1 && left >= parts[kind]) left -= parts[kind++]
  return kind
}
