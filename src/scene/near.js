// On a telephone, the name is small: the screen is narrow. While the things
// grow, the eye comes slowly nearer, and when they are all there, the name
// lights up on the floor in front of them. A computer keeps the full name.
// This part has no picture: the stage draws it, the tests run it in Node.

import { reach } from './view.js'

/** A screen narrower than this, in pixels of the page, is a telephone. */
export const narrow = wide => wide < 700

const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** Where the name is on the floor, in front of the things, as the eye sees it
 * at the end of its trip: its middle `at`, its way `along` (to the right of the
 * screen), its size `wide` × `deep`, and the `aim` of the eye at the end. `at`
 * are the places of the name; `ratio` is the height of the text over its width. */
export const floorName = (places, params, aspect, ratio) => {
  const xs = places.map(([x]) => x), zs = places.map(([, z]) => z)
  const size = { wide: Math.max(...xs) - Math.min(...xs) + 1, deep: Math.max(...zs) - Math.min(...zs) + 1 }
  const yaw = (params.turn * Math.PI) / 180, pitch = (params.tilt * Math.PI) / 180
  // `toward`: along the floor, from the name to the eye.
  const along = [Math.cos(yaw), -Math.sin(yaw)], toward = [Math.sin(yaw), Math.cos(yaw)]
  const front = Math.max(...places.map(([x, z]) => x * toward[0] + z * toward[1])) + 0.5
  // At the end, the eye is this far from its aim: the text takes a part of the
  // width of the screen there. Seen from above at a slant, it is made deeper.
  const far = reach(params, size, aspect) * params.nearAway
  const wide = (params.nameWide * 2 * aspect * far) / params.lens
  const deep = (wide * ratio) / Math.max(0.2, Math.sin(pitch))
  const middle = front + params.nameGap + deep / 2
  const at = [toward[0] * middle, toward[1] * middle]
  return { at, along, toward, wide, deep, aim: [at[0] * params.nearAim, at[1] * params.nearAim] }
}

/** The trip of the eye on a telephone. `passes(grown)` gives the distance and
 * the aim after `grown` seconds of growth, until the hands move the view. */
export const trip = (params, name) => {
  let on = true
  return {
    on: () => on,
    stops: () => { on = false },
    passes: (grown, sets, aim) => {
      if (!on || grown <= 0) return
      const part = smooth(grown / params.nearTime)
      sets('away', 1 - (1 - params.nearAway) * part)
      aim[0] = name.aim[0] * part
      aim[1] = name.aim[1] * part
    },
  }
}

/** The light of the name on the floor, from 0 to 1, `since` seconds after all
 * the things are there. */
export const lit = (params, since) => smooth(since / params.nameLights)
