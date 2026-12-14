// The name lights up on the floor, in the water, in front of the things,
// shortly before they are all there. While the things grow, the eye moves
// slowly. On a telephone, the name is small: the screen is narrow. So the eye
// comes nearer, and aims at the name on the floor. On a computer, the eye looks
// a little lower and goes a little back, so the things and the name on the
// floor both fit. This part has no picture: the stage draws it, the tests run
// it in Node.

import { reach, sees } from './view.js'

/** A screen narrower than this, in pixels of the page, is a telephone. */
export const narrow = wide => wide < 700

const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** Where the name is on the floor, in front of the things, as the eye sees it
 * at the end of its trip: its middle `at`, its way `along` (to the right of the
 * screen), its size `wide` × `deep`, and at the end, the distance `away` of the
 * eye (1 shows the full name) and its `aim`. `at` are the places of the name;
 * `ratio` is the height of the text over its width. `phone` is false on a
 * computer. */
export const floorName = (places, params, aspect, ratio, phone = true) => {
  const xs = places.map(([x]) => x), zs = places.map(([, z]) => z)
  const size = { wide: Math.max(...xs) - Math.min(...xs) + 1, deep: Math.max(...zs) - Math.min(...zs) + 1 }
  const yaw = (params.turn * Math.PI) / 180, pitch = (params.tilt * Math.PI) / 180
  // `toward`: along the floor, from the name to the eye.
  const along = [Math.cos(yaw), -Math.sin(yaw)], toward = [Math.sin(yaw), Math.cos(yaw)]
  const front = Math.max(...places.map(([x, z]) => x * toward[0] + z * toward[1])) + 0.5
  const full = reach(params, size, aspect)
  // At the end, the eye is `far` from its aim: the text takes a part of the
  // width of the screen there. Seen from above at a slant, it is made deeper.
  const lays = far => {
    const wide = ((phone ? params.nameWide : params.nameWideFar) * 2 * aspect * far) / params.lens
    const deep = (wide * ratio) / Math.max(0.2, Math.sin(pitch))
    const middle = front + (phone ? params.nameGap : params.nameGapFar) + deep / 2
    return { at: [toward[0] * middle, toward[1] * middle], along, toward, wide, deep }
  }
  if (phone) {
    const name = lays(full * params.nearAway)
    return { ...name, away: params.nearAway, aim: [name.at[0] * params.nearAim, name.at[1] * params.nearAim] }
  }
  // On a computer: the corners of the things and of the name on the floor, and
  // the aim between the two that lets the eye stay nearest. The name grows
  // with the distance: a few rounds find both.
  const box = [-1, 1].flatMap(i => [-1, 1].map(k => [(size.wide / 2) * i, 0.5, (size.deep / 2) * k]))
  let far = full, aim = [0, 0], name = lays(far)
  for (let round = 0; round < 8; round++) {
    name = lays(far)
    const corners = box.concat([-1, 1].flatMap(i => [-1, 1].map(k => [
      name.at[0] + (along[0] * name.wide * i + toward[0] * name.deep * k) / 2,
      0,
      name.at[1] + (along[1] * name.wide * i + toward[1] * name.deep * k) / 2,
    ])))
    let best = Infinity
    for (let part = 0; part <= 1; part += 0.05) {
      const at = [name.at[0] * part, name.at[1] * part]
      const seen = sees(params, corners.map(([x, y, z]) => [x - at[0], y, z - at[1]]), aspect)
      if (seen < best) { best = seen; aim = at }
    }
    far = best
  }
  return { ...lays(far), away: far / full, aim }
}

/** The trip of the eye. `passes(grown)` gives the distance and the aim after
 * `grown` seconds of growth, until the hands move the view. */
export const trip = (params, name) => {
  let on = true
  return {
    on: () => on,
    stops: () => { on = false },
    passes: (grown, sets, aim) => {
      if (!on || grown <= 0) return
      const part = smooth(grown / params.nearTime)
      sets('away', 1 - (1 - name.away) * part)
      aim[0] = name.aim[0] * part
      aim[1] = name.aim[1] * part
    },
  }
}

/** The name starts to light up `nameEarly` seconds before all the things of
 * the life are there. */
export const lights = (lives, params) =>
  lives.age >= lives.wait + params.there - params.nameEarly

/** The light of the name on the floor, from 0 to 1, `since` seconds after it
 * starts to light up. */
export const lit = (params, since) => smooth(since / params.nameLights)
