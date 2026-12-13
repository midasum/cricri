// The finger, or the mouse. It cannot take a thing: where it touches, it makes
// a tornado. The tornado follows it, and grows while it stays: wider and
// stronger. When the finger leaves, the tornado stays where it is and calms
// down slowly, in some seconds.
//
// The air turns around the eye of the tornado, and goes a little in and up. It
// turns fastest at the edge of the eye, and less far from it.

/** The grass has room for this many tornadoes. */
export const pokes = 1

/** `params` is read at each moment. A force of 1 is the grip of one cube. */
export const hand = params => {
  let storm = null
  const wide = () => Math.min(params.stormWidest, params.pokeWide + params.stormWidens * storm.age)
  // What is left of the tornado, from 1 to 0. It loses the same part of its
  // force in each second: much at first, then less and less.
  const left = () => storm.left
  const strong = () => Math.min(params.stormMost, params.poke + params.stormGrows * storm.age) * left()
  return {
    /** A tornado starts at a place of the floor. */
    starts: (x, z) => { storm = { x, z, age: 0, left: 1, held: true, turned: 0, spun: 0 } },
    moves: (x, z) => { if (storm?.held) Object.assign(storm, { x, z }) },
    ends: () => { if (storm) storm.held = false },
    passes: seconds => {
      if (!storm) return
      if (storm.held) storm.age += seconds
      // After `stormEnds` seconds, 2 % is left, and the tornado is gone.
      else storm.left *= Math.exp((-seconds * Math.log(50)) / params.stormEnds)
      storm.turned += seconds * (4 + strong())
      // How far the snow turned: it goes on turning, more slowly, as it calms.
      storm.spun += seconds * strong()
      if (storm.left <= 0.02) storm = null
    },
    /** For the snow: the eye, the size, the force, how far it turned and what
     * is left of it; or null. */
    now: () => storm && { x: storm.x, z: storm.z, wide: wide(), strong: strong(), spun: storm.spun, left: left() },
    /** Calls `gives(x, z, eye, up)` with the force at a place, if there is one:
     * along the floor, and up. `eye` is the middle of the tornado. */
    feels: (at, gives) => {
      if (!storm) return
      const size = wide(), dx = at[0] - storm.x, dz = at[2] - storm.z, far = Math.hypot(dx, dz), u = far / size
      if (u > 3) return
      const force = strong() * u * Math.exp((1 - u * u) / 2), round = far || 1
      const spin = params.spin, x = (-dz * spin - dx * (1 - spin)) / round, z = (dx * spin - dz * (1 - spin)) / round
      gives(x * force, z * force, storm, force * params.pokeLift)
    },
    /** For the grass: the eye, how much the blades bend and how much they turn
     * around it; then the size, and a way that turns. */
    fills: (spots, ways) => {
      spots.fill(0)
      ways.fill(0)
      if (!storm) return
      const force = strong()
      spots.set([storm.x, storm.z, Math.min(2, force * 0.25), params.spin * 2])
      ways.set([Math.cos(storm.turned), Math.sin(storm.turned), -0.4, wide()])
    },
  }
}
