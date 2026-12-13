// The cubes grow by the wind: a cube swells when the air moves at its place, and
// waits when it is calm. The field is made as the one of the wind, so close
// cubes grow together, and the growth goes over the name in waves.

import { dice, field } from './wind.js'

const steps = 200

/** For each cube, its size from 0 to 1 at a time in seconds. All the cubes are
 * there at `params.there`. Nothing of it changes when the time goes on, so it
 * is made one time, and again when a parameter changes. */
export const growth = (seed, places, params) => {
  const { there, byWind, gust, growPatch, lateness, unequal } = params
  const roll = dice(seed), air = field(roll)
  const curves = places.map(([x, z]) => {
    const first = roll() * lateness * 0.55 * there
    const last = there * (1 - roll() * unequal * 0.45)
    const end = Math.max(last, first + 0.25 * there)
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
