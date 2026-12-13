// The life of a name on the floor, with no picture: the things grow, then the
// wind makes them old. The stage draws it; the tests run it in Node, with the
// real engine.

import { growth } from './grow.js'
import { hand } from './hand.js'
import { half, world } from './world.js'

const growing = ['there', 'byWind', 'gust', 'growPatch', 'lateness', 'unequal']

/** The places `at` of a name, and `wild` for the ones that are mushrooms. The
 * things start to grow `after` seconds from the opening, or sooner where the
 * spores fall. */
export const life = (b3, at, wild, seed, params, { after = 0, finger = hand(params) } = {}) => {
  const pick = side => at.flatMap((_, i) => (wild[i] === side ? [i] : []))
  const it = {
    world: world(b3, at, wild, seed, params, finger),
    finger, at, wild, seed,
    /** The number in the name of each cube, and of each mushroom. */
    cubesOf: pick(false),
    capsOf: pick(true),
    // The age goes on from the opening, with no jump. The things start to grow
    // at the age `wait`. A mushroom near the places where the spores fell starts
    // sooner: `heat` adds up the spores near each thing, and `born` is the age
    // when it started, if it did before `wait`.
    age: 0,
    wait: after,
    heat: new Float32Array(at.length),
    born: new Float32Array(at.length).fill(Infinity),
    /** The engine stopped: the things stay where they are. */
    stopped: false,
    asked: '',
    growth: null,
  }

  /** How the things grow, made again when a parameter of it changes. */
  const sized = () => {
    const asked = growing.map(name => params[name]).join()
    if (it.asked !== asked) {
      it.asked = asked
      it.growth = growth(seed, at, params)
    }
  }
  sized()

  /** The age of the thing `i` in its growth: from its own start. */
  const own = i => it.age - Math.min(it.born[i], it.wait)

  return Object.assign(it, {
    own,
    /** The size of the thing `i` of the name, from 0 to 1. */
    size: i => it.growth(i, own(i)),
    /** The cube `k` as the picture shows it: its place, its turn and its size.
     * While it grows, it stands on the floor, out of the engine. */
    cube: k => {
      if (!it.young()) {
        const { at, turn } = it.world.cubes.all[k]
        return { at, turn, size: 1 }
      }
      const [x, z] = at[it.cubesOf[k]], size = it.size(it.cubesOf[k])
      return { at: [x, half * size, z], turn: [0, 0, 0, 1], size }
    },
    /** The things grow until all are there. */
    young: () => it.age < it.wait + params.there,
    /** All the things of the name are there. */
    there: () => !it.young() && at.length > 0,
    /** The things start to grow `after` seconds from now, if they have not
     * started yet. */
    starts: after => { it.wait = Math.min(it.wait, it.age + after) },
    /** A spore touched the water: the things near it get warmer. One that is
     * warm enough starts to grow now, before the others. */
    heats: ([x, z]) => {
      if (it.age >= it.wait) return
      at.forEach(([px, pz], i) => {
        if (it.born[i] < Infinity) return
        it.heat[i] += Math.exp(-((px - x) ** 2 + (pz - z) ** 2) / (2 * params.sporeReach ** 2))
        if (it.heat[i] >= params.sporeHeat) it.born[i] = it.age
      })
    },
    /** The age goes on, before the spores of the moment warm the things. */
    ages: seconds => { it.age += seconds },
    /** The things move for the time that passed. Once they are there, `pace` is
     * how fast the time goes. */
    moves: (seconds, pace = 1) => {
      const young = it.young()
      if (young) sized()
      if (it.stopped) return
      try {
        it.world.passes(seconds * (young ? 1 : pace), young ? i => it.size(it.capsOf[i]) : null)
      } catch (error) {
        // If the engine stops, the things stay where they are and the page goes on.
        it.stopped = true
        console.error('the engine stopped', error)
      }
    },
    /** The time goes on. */
    passes: (seconds, pace = 1) => {
      it.ages(seconds)
      it.moves(seconds, pace)
    },
    ends: () => it.world.ends(),
  })
}

/** The time of a frame, from the time since the last one, in seconds. A hidden
 * page gives no frame: its time stops, and goes on from there. */
export const frame = since => Math.min(0.1, since)

/** The rain and the snow at a moment: `pours` is how much falls, and `cold`
 * the part of it that is snow. `sky` is "rain", "snow" or "turns": after the
 * opening of a name, the rain becomes snow, slowly. On the empty floor, it
 * rains. `skyAge` goes on from the page to the opening. */
export const weather = (params, { age, wait, named, skyAge, sky }) => {
  // The rain becomes weaker when the things are there, by the same part in each
  // second, down to what stays.
  const comes = Math.min(1, skyAge / 0.8)
  const gone = Math.max(0, age - wait - params.there) / params.rainFade
  const turns = named ? Math.min(1, Math.max(0, (age - wait - params.snowAt) / params.snowTakes)) : 0
  const cold = sky === 'snow' ? 1 : sky === 'rain' ? 0 : turns * turns * (3 - 2 * turns)
  const pours = comes * (params.rainLast + (1 - params.rainLast) * Math.exp(-2.5 * gone))
  return { cold, pours }
}
