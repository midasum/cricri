// The mushrooms on the floor, one for each pixel of the name. A mushroom has a
// root: the wind bends its stem, and the stem springs back. When the weight goes
// down, the pull of the wind becomes stronger than the hold of the cap. The cap
// comes off, and it is then a body in Box3D, as a cube is. Its stem stays.

import { dice, gauss, wind } from './wind.js'

const beat = 1 / 60
const friction = 0.6, gravity = 10
const smooth = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The forms: none is the same. The width of a cap is random by ± 20 %, and
 * one change follows it: the widest cap is flat, on a stem of the normal
 * length; the narrowest is high and pointed, on a stem a little longer. */
const forms = (seed, places) => {
  const roll = dice(seed + 7)
  return places.map(() => {
    const u = roll(), slim = 1 - u
    return {
    wide: 0.45 * (0.8 + 0.4 * u),
    high: 0.38 * (0.65 + 1.1 * slim),
    stem: (0.62 + 0.06 * Math.max(-2, Math.min(2, gauss(roll)))) * (1 + 0.22 * slim),
    pointed: slim,
    thick: 0.1 + 0.03 * roll(),
    lean: [0.05 * gauss(roll), 0.05 * gauss(roll)],
    holds: Math.exp(0.28 * Math.max(-1.2, gauss(roll))),
    }
  })
}

/** The mushrooms in the world `id`, which has the floor. */
export const mushrooms = (b3, id, places, seed, params, finger) => {
  const matter = (density, rub) => {
    const shape = b3.b3DefaultShapeDef()
    shape.density = density
    shape.baseMaterial = { ...shape.baseMaterial, friction: rub, restitution: 0.1, rollingResistance: 0.12 }
    return shape
  }
  const air = wind(seed, places.length, params)
  const cone = b3.b3CreateCone(1, 1, 0.5, 10)
  const puts = (body, { wide, high }, at) =>
    b3.b3CreateTransformedHullShape(body, matter(1, friction), cone, { position: at, quaternion: [0, 0, 0, 1] }, [wide * 0.96, high * 0.85, wide * 0.96])

  const all = forms(seed, places).map((form, i) => {
    const [x, z] = places[i]
    const still = b3.b3DefaultBodyDef()
    still.position = [x, 0, z]
    const root = b3.b3CreateBody(id, still)
    b3.b3CreateCapsuleShape(root, matter(1, 0.3), { center1: [0, 0.1, 0], center2: [form.lean[0], form.stem - 0.15, form.lean[1]], radius: form.thick })
    return {
      form, x, z, root,
      // The cap that stays is in the way of the caps that the wind takes.
      rest: puts(root, form, [form.lean[0], form.stem, form.lean[1]]),
      bend: [0, 0], goes: [0, 0], pull: [0, 0],
      body: null, mass: 0,
      at: [x, 0, z], turn: [0, 0, 0, 1], size: 0,
    }
  })

  const push = [0, 0, 0], point = [0, 0, 0]
  let loose = 0

  /** The stem now: its height, and how far its top is from its root. */
  const stem = m => {
    const { form, bend, size } = m
    const high = form.stem * smooth(0, 0.85, size)
    const part = high / form.stem
    return { high, x: (form.lean[0] + bend[0]) * part, z: (form.lean[1] + bend[1]) * part }
  }

  /** Puts the cap on the top of its stem, square to it. */
  const wears = m => {
    const { high, x, z } = stem(m), sinks = (0.4 * (x * x + z * z)) / Math.max(high, 0.05)
    m.at[0] = m.x + x
    m.at[1] = Math.max(0, high - sinks)
    m.at[2] = m.z + z
    // The half turn from the top to the way of the stem.
    const way = [2 * x, Math.max(0.05, high - 2 * sinks), 2 * z], long = Math.hypot(...way)
    const w = 1 + way[1] / long, q = [way[2] / long, 0, -way[0] / long, w], size = Math.hypot(...q)
    for (let k = 0; k < 4; k++) m.turn[k] = q[k] / size
  }

  const leaves = m => {
    b3.b3DestroyShape(m.rest, true)
    m.rest = null
    const body = b3.b3DefaultBodyDef()
    body.type = b3.b3BodyType.b3_dynamicBody
    body.position = [m.at[0], m.at[1] + 0.02, m.at[2]]
    body.rotation = [...m.turn]
    body.linearVelocity = [m.goes[0], 0, m.goes[1]]
    m.body = b3.b3CreateBody(id, body)
    puts(m.body, m.form, [0, 0, 0])
    m.mass = b3.b3Body_GetMass(m.body)
    loose++
  }

  /** One step of one mushroom. */
  const lives = (m, i, blown, weighs, grown, scale) => {
    const puff = air.blows(i, m.at, blown, beat)
    // The gusts that push the rain push the stems too.
    const [gx, gz] = air.gusts.map(g => g(m.x / params.swayPatch, m.z / params.swayPatch, blown / params.swayTime) * params.sway * 0.7)
    const force = [puff.x + gx, puff.z + gz]
    if (!m.body) finger.feels(m.at, (x, z) => { force[0] += x; force[1] += z })
    const fast = 2 * Math.PI * params.stiff
    for (const k of [0, 1]) {
      const to = force[k] * params.bendy * m.form.stem
      m.goes[k] += (fast * fast * (to - m.bend[k]) - 2 * 0.28 * fast * m.goes[k]) * beat
      m.bend[k] += m.goes[k] * beat
      m.pull[k] += (force[k] - m.pull[k]) * (beat / 0.3)
    }
    // A stem does not get longer: a strong poke only lays it down.
    const far = Math.hypot(...m.bend) / (m.form.stem * 0.8)
    if (far > 1) for (const k of [0, 1]) { m.bend[k] /= far; m.goes[k] *= 0.5 }
    if (m.body) {
      // The caps age faster than the cubes: a lighter weight of their own.
      b3.b3Body_SetGravityScale(m.body, scale)
      if (Math.abs(m.at[0]) > 300 || Math.abs(m.at[2]) > 300) return
      const grip = friction * gravity * m.mass, strong = Math.hypot(puff.x, puff.z) || 1
      const side = Math.min(1, Math.max(-1, puff.side * params.off)) * m.form.wide * 0.8
      push[0] = puff.x * grip
      push[1] = puff.y * grip
      push[2] = puff.z * grip
      point[0] = m.at[0] - (puff.z / strong) * side
      point[1] = m.at[1] + 0.1
      point[2] = m.at[2] + (puff.x / strong) * side
      b3.b3Body_ApplyForce(m.body, push, point, true)
      finger.feels(m.at, (x, z, eye, up) => {
        const more = grip * (1 + Math.max(0, weighs) / Math.max(params.poke, 1)), wide = m.form.wide * 0.8
        push[0] = x * more
        push[1] = up * more
        push[2] = z * more
        point[0] = m.at[0] + Math.min(wide, Math.max(-wide, eye.x - m.at[0]))
        point[1] = m.at[1] + 0.1
        point[2] = m.at[2] + Math.min(wide, Math.max(-wide, eye.z - m.at[2]))
        b3.b3Body_ApplyForce(m.body, push, point, true)
      })
    } else {
      wears(m)
      if (grown && Math.hypot(...m.pull) + 0.5 * Math.max(0, puff.y) > params.holds * m.form.holds * weighs) leaves(m)
    }
  }

  return {
    along: air.along,
    shared: air.shared,
    forms: new Float32Array(all.flatMap(({ form }) => [form.wide, form.high, form.pointed])),
    loose: () => loose,
    all,
    /** `size` gives the size of a mushroom that grows, or null when all are there. */
    sizes: size => all.forEach((m, i) => (m.size = size ? size(i) : 1)),
    /** One step: the stems bend, and the caps that come off are pushed.
     * `weighs` is the weight of the caps, and `scale` that weight in parts of
     * the weight of the world. */
    blows: (blown, weighs, grown, scale) => all.forEach((m, i) => lives(m, i, blown, weighs, grown, scale)),
    reads: () => { for (const m of all) if (m.body) b3.b3Body_GetTransform(m.at, m.turn, m.body) },
    /** For the picture: the caps as the cubes are, then the stems. A stem with
     * no cap has a point. */
    fills: (caps, stems) =>
      all.forEach((m, i) => {
        const { high, x, z } = stem(m)
        caps.set(m.at, i * 8)
        caps.set(m.turn, i * 8 + 3)
        caps[i * 8 + 7] = m.size
        stems.set([m.x, m.z, x, z, high, m.form.thick * smooth(0, 0.6, m.size), m.body ? 0 : m.form.high * 0.12, 1], i * 8)
      }),
    ends: () => b3.b3DestroyHull(cone),
  }
}
