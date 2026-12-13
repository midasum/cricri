// The wind that makes the cubes old. At the start it takes one direction, at
// random. Then, all the time, small forces push each cube: gaussian around
// that direction. Most are weaker than the grip of the floor, and do nothing.
// Some are stronger, and the cube slides by a hair.
//
// A part of the force is the cube's own. The other part, `share`, comes from a
// field on the floor: two cubes that are close get almost the same, and two
// cubes farther apart than a `patch` do not. The field is gaussian too, and
// changes all the time, so it makes no big event.
//
// The wind stays the same from the start to the end: it is the weight of the
// cubes that goes down. It goes up and down a little too, so that it lifts a
// cube from time to time, when the cube is light enough.

/** Numbers from 0 to 1, the same for the same seed. */
export const dice = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const gauss = roll => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll())

// Waves in all directions, added: the sum is gaussian at each place, and two
// places are as near in force as they are on the floor.
export const waves = 32
export const field = roll => {
  const all = Array.from({ length: waves }, () => [gauss(roll), gauss(roll), gauss(roll), roll() * 2 * Math.PI])
  const at = (x, z, t) => {
    let sum = 0
    for (const [kx, kz, kt, start] of all) sum += Math.cos(kx * x + kz * z + kt * t + start)
    return sum * Math.sqrt(2 / waves)
  }
  // The same field, for a shader.
  at.waves = new Float32Array(all.flat())
  return at
}

/** The weight of the cubes at a time, 1 for the normal one. They are glued to
 * the floor at first, and get light by the same part in each second. */
export const weight = ({ heavy, airy, fading }, time) => {
  const t = Math.min(1, time / fading)
  return (heavy + 1) * ((airy + 1) / (heavy + 1)) ** t - 1
}

/** `params` is read at each moment, so the wind can change while it blows. A
 * force of 1 is the grip of one cube. */
export const wind = (seed, count, params) => {
  const roll = dice(seed)
  const angle = roll() * 2 * Math.PI
  const along = [Math.cos(angle), Math.sin(angle)]
  const fieldX = field(roll), fieldZ = field(roll)
  const puffs = Array.from({ length: count }, () => ({ left: roll() * params.beat, x: 0, y: 0, z: 0, rise: 0, side: 0, light: gauss(roll) }))
  return {
    along,
    /** The field that close cubes share, across and along the floor. */
    shared: [fieldX.waves, fieldZ.waves],
    gusts: [fieldX, fieldZ],
    gauss: () => gauss(roll),
    /** The force on the cube `i`, at a place and a time. */
    blows: (i, at, time, passed) => {
      const puff = puffs[i]
      puff.left -= passed
      if (puff.left <= 0) {
        const { mean, spread, share, patch, beat, vary } = params
        puff.left = beat * (0.5 + roll())
        const x = at[0] / patch, z = at[2] / patch, t = time / (beat * 3)
        const own = Math.sqrt(1 - share), common = Math.sqrt(share)
        const light = params.force * Math.exp(puff.light * vary)
        puff.x = (along[0] * mean + (own * gauss(roll) + common * fieldX(x, z, t)) * spread) * light
        puff.z = (along[1] * mean + (own * gauss(roll) + common * fieldZ(x, z, t)) * spread) * light
      }
      // The spot that the wind touches is always the cube's own. It moves slowly
      // over the face, around the center: so a cube turns one way, then the
      // other, and does not spiral.
      const keep = Math.exp(-passed / params.drag)
      // A lift lasts longer than a puff, or it would not move the cube.
      const hold = Math.exp(-passed / params.liftTime)
      puff.rise = puff.rise * hold + gauss(roll) * Math.sqrt(1 - hold * hold)
      puff.y = puff.rise * params.lift * params.force * Math.exp(puff.light * params.vary)
      puff.side = puff.side * keep + gauss(roll) * Math.sqrt(1 - keep * keep)
      return puff
    },
  }
}
