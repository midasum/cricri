// The cubes grow by the wind: a cube swells when the air moves at its place, and
// waits when it is calm. The field is made as the one of the wind, so close
// cubes grow together, and the growth goes over the name in waves. The start of
// each cube follows a slow field on the floor too: close cubes start together.

import { dice, field } from './wind.js'

const steps = 200

/** For each cube, its size from 0 to 1 at a time in seconds. All the cubes are
 * there at `params.there`. Nothing of it changes when the time goes on, so it
 * is made one time, and again when a parameter changes. */
export const growth = (seed, places, params) => {
  const { there, byWind, gust, growPatch, lateness, unequal } = params
  const roll = dice(seed), air = field(roll), slow = field(roll)
  // The rank of each cube in the slow field gives its start: the waves start at
  // 0 and the last one at `lateness` of the time, whatever the name.
  const lay = places.map(([x, z]) => slow(x / growPatch, z / growPatch, 0))
  const rank = new Float32Array(places.length)
  lay.map((_, i) => i).sort((a, b) => lay[a] - lay[b]).forEach((i, r) => {
    rank[i] = r / Math.max(1, places.length - 1)
  })
  const curves = places.map(([x, z], i) => {
    const first = rank[i] * lateness * there
    // A cube grows in 3 to 7 seconds, when all are there after 20 seconds.
    const end = Math.min(there, first + there * (0.15 + roll() * unequal * 0.25))
    const curve = new Float32Array(steps + 1)
    let sum = 0
    for (let k = 1; k <= steps; k++) {
      const t = (k / steps) * there
      if (t > first && t <= Math.min(end, there)) {
        const blows = Math.max(0, 0.25 + air(x / growPatch, z / growPatch, t / gust)) ** 1.5
        sum += 1 - byWind + blows * byWind + 0.03
      }
      curve[k] = sum
    }
    return curve.map(value => value / sum)
  })
  return (i, age) => {
    if (age >= there) return 1
    const at = (Math.max(0, age) / there) * steps, k = Math.floor(at), curve = curves[i]
    const part = curve[k] + (curve[Math.min(steps, k + 1)] - curve[k]) * (at - k)
    // Slow at first, as a mushroom that comes.
    return part * part * (3 - 2 * part)
  }
}
