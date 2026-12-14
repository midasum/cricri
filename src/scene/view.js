// The eye and the hands, with no picture: where the eye is, which place of the
// floor is under a point of the screen, and what the pointer does. The stage
// draws with it; the tests use it in Node.

import { half } from './world.js'

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** The way of the eye: `z` from the name to the eye, `x` to the right of the
 * screen, `y` up, for the tilt and the turn of `params`. */
const ways = params => {
  const pitch = (params.tilt * Math.PI) / 180, yaw = (params.turn * Math.PI) / 180
  const z = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
  const x = [Math.cos(yaw), 0, -Math.sin(yaw)]
  return { x, y: cross(z, x), z }
}

// `lens`: a small value is near and wide, a large one is far and orthogonal.
// The name stays between the words: under `top`, over `foot`, inside `side`.
const up = -0.06, top = 0.5, foot = -0.56, side = 0.92

/** The distance of the eye that shows all the `points`, between the words, on a
 * screen of this `aspect`. The points are around the place that the eye looks
 * at. */
export const sees = (params, points, aspect) => {
  const { x, y, z } = ways(params), f = params.lens
  const fits = far => points.every(p => {
    const deep = far - dot(p, z), h = (dot(p, y) * f) / deep + up
    return deep > 1 && Math.abs((dot(p, x) * f) / aspect / deep) < side && h < top && h > foot
  })
  let near = 2, far = 8000
  for (let i = 0; i < 30; i++) { const middle = (near + far) / 2; if (fits(middle)) far = middle; else near = middle }
  return far
}

/** The distance of the eye that shows the whole name, between the words, on a
 * screen of this `aspect`. */
export const reach = (params, size, aspect) =>
  sees(params, [-1, 1].flatMap(i => [-1, 1].map(k => [(size.wide / 2) * i, 0.5, (size.deep / 2) * k])), aspect)

/** The eye looks at the middle of the name, from just far enough to see all of
 * it between the words. A pinch brings it nearer to another place of the name:
 * `camera.aim`, a place of the floor that the pointer moves. `params` is read
 * at each moment. */
export const eye = params => {
  let seen = null, seenAim = [0, 0]
  const aim = [0, 0]
  /** `pitch` is 0 on the floor and a quarter of a turn above it; `yaw` turns
   * around the name. `size` is the size of the name on the floor. `settled`
   * gives the view where the eye goes, and does not move it. */
  const camera = (size, aspect, passed = 0, settled = false) => {
    const { x, y, z } = ways(params), f = params.lens
    let far = reach(params, size, aspect)
    // The eye can go farther than the distance that shows the whole name, or
    // nearer, toward the aim.
    far *= params.away
    // The aim stays on the name, so the name never leaves the screen; or as far
    // as `camera.room`, where the name lights up on the floor.
    const wide = Math.max(size.wide / 2, camera.room), deep = Math.max(size.deep / 2, camera.room)
    aim[0] = Math.max(-wide, Math.min(wide, aim[0]))
    aim[1] = Math.max(-deep, Math.min(deep, aim[1]))
    // It moves softly to a new distance and a new aim, as when the name comes.
    // `passed` is 0 when the frame only reads the view.
    let at = aim
    if (!settled) {
      const part = seen === null ? 1 : 1 - Math.exp(-passed * 0.9)
      seen = seen === null ? far : seen + (far - seen) * part
      seenAim = seenAim.map((v, k) => v + (aim[k] - v) * part)
      far = seen
      at = seenAim
    }
    const eye = z.map((v, k) => v * far + (k === 0 ? at[0] : k === 2 ? at[1] : 0))
    const front = Math.max(0.5, far * 0.1), end = far * 4, a = (end + front) / (front - end), b = (2 * end * front) / (front - end)
    const row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -dot(v, eye) * s]
    const X = row(x, f / aspect), Y = row(y, f), Z = row(z, 1), m = []
    for (let c = 0; c < 4; c++) m.push(X[c], Y[c] - up * Z[c], a * Z[c] + (c === 3 ? b : 0), -Z[c])
    return { eye, m, x, y, z, up, lens: [aspect / f, 1 / f] }
  }
  camera.aim = aim
  camera.room = 0
  return camera
}

/** The place on the floor under a point of the screen, at the height of the
 * middle of a cube, and the way of the eye along the floor. `h` and `v` go from
 * -1 to 1, from the left and from the bottom. */
export const under = (view, h, v, turn) => {
  const ray = view.x.map((x, k) => x * h * view.lens[0] + view.y[k] * (v - view.up) * view.lens[1] - view.z[k])
  if (ray[1] > -1e-3) return null
  const far = (half - view.eye[1]) / ray[1], yaw = (turn * Math.PI) / 180
  return { x: view.eye[0] + ray[0] * far, z: view.eye[2] + ray[2] * far, way: [-Math.sin(yaw), -Math.cos(yaw)] }
}

/** Where a point of the floor is on the screen, from -1 to 1, or null behind
 * the eye. */
export const shows = (view, [x, y, z]) => {
  const m = view.m, w = m[3] * x + m[7] * y + m[11] * z + m[15]
  if (w <= 0) return null
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]
}

/** The pointer. A click or a tap makes a tornado, which follows the pointer and
 * grows while it stays down. Two fingers, or two fingers on a trackpad, turn
 * and tilt the view; a pinch moves the eye toward the fingers, as on a map. A
 * double tap puts the view back. `finger()` is the tornado of the name now,
 * `under(x, y, settled)` the place of the floor under a point of the screen,
 * and `aim` the place that the eye looks at. */
export const pointer = ({ params, sets, resets, finger, under, aim, stops = () => {} }) => {
  const held = new Map()
  let tapped = { time: -1e9, x: 0, y: 0 }
  // `stops()`: the hands move the view, so the eye stops on its way.
  const backs = () => {
    stops()
    ;['turn', 'tilt', 'away'].forEach(resets)
    aim.fill(0)
  }
  /** The eye goes to the distance `away`, and the place under the point [x, y]
   * stays under it. */
  const nears = (away, [x, y]) => {
    stops()
    const before = under(x, y, true)
    sets('away', away)
    const after = under(x, y, true)
    if (!before || !after) return
    aim[0] += before.x - after.x
    aim[1] += before.z - after.z
  }
  return {
    backs,
    downs: ({ id, x, y, touch, time }) => {
      const place = under(x, y), alone = held.size === 0
      held.set(id, { at: [x, y], touch })
      // With a second finger, the tornado stops, and the two fingers move the view.
      if (!alone) return finger().ends()
      if (place) finger().starts(place.x, place.z)
      if (touch && time - tapped.time < 320 && Math.hypot(x - tapped.x, y - tapped.y) < 40) backs()
      if (touch) tapped = { time, x, y }
    },
    moves: ({ id, x, y }) => {
      const hold = held.get(id)
      if (!hold) return
      if (held.size === 1) {
        const place = under(x, y)
        if (place) finger().moves(place.x, place.z)
        return
      }
      if (held.size !== 2) return
      const [one, two] = [...held.values()]
      const middle = () => [(one.at[0] + two.at[0]) / 2, (one.at[1] + two.at[1]) / 2]
      const apart = () => Math.hypot(one.at[0] - two.at[0], one.at[1] - two.at[1])
      stops()
      const was = middle(), far = apart()
      hold.at = [x, y]
      const is = middle()
      sets('turn', params.turn - (is[0] - was[0]) * 0.3)
      sets('tilt', params.tilt + (is[1] - was[1]) * 0.25)
      if (far > 20) nears(params.away * (far / Math.max(apart(), 20)), is)
    },
    ups: ({ id }) => {
      held.delete(id)
      if (held.size === 0) finger().ends()
    },
    /** A pinch on a trackpad is a wheel with the control key. Two fingers that
     * slide on it, or a wheel, turn and tilt the view. */
    wheels: ({ dx, dy, control, x, y }) => {
      if (control) return nears(params.away * Math.exp(dy * 0.01), [x, y])
      stops()
      sets('turn', params.turn + dx * 0.15)
      sets('tilt', params.tilt - dy * 0.12)
    },
  }
}
