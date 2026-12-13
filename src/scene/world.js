// The cubes on the floor, in Box3D. The wind pushes each one with a force of
// its own, and the friction holds it. The mushrooms can share the same world:
// then the caps that the wind takes hit the cubes.

import { hand } from './hand.js'
import { mushrooms } from './mushrooms.js'
import { weight, wind } from './wind.js'

export const half = 0.45
const beat = 1 / 60
const friction = 0.6, gravity = 10
/** The force that makes one cube slide, with its normal weight. */
const gap = 0.02
const grip = friction * gravity * (2 * half) ** 2 * 2 * (half - gap)
const foot = 0.06, stand = half - foot - 0.01
const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]]

/** A world with a floor and no thing on it yet. */
export const floor = b3 => {
  const def = b3.b3DefaultWorldDef()
  def.gravity = [0, -gravity, 0]
  // The engine stops with a memory error, some times, when a force wakes a
  // cube that sleeps. Awake, 566 cubes take less than 0.5 ms.
  def.enableSleep = false
  const id = b3.b3CreateWorld(def)
  const shape = b3.b3DefaultShapeDef()
  shape.baseMaterial = { ...shape.baseMaterial, friction, restitution: 0 }
  const ground = b3.b3DefaultBodyDef()
  ground.position = [0, -1, 0]
  b3.b3CreateBoxShape(b3.b3CreateBody(id, ground), shape, 400, 1, 400)
  return id
}

/** The cubes in the world `id`. Each step, `blows` gives them the forces of the
 * wind and of the finger, and `reads` takes their places after the step. */
export const cubes = (b3, id, places, seed, params, finger) => {
  const matter = (density, rub) => {
    const shape = b3.b3DefaultShapeDef()
    shape.density = density
    shape.baseMaterial = { ...shape.baseMaterial, friction: rub, restitution: 0 }
    return shape
  }

  const air = wind(seed, places.length, params)
  const all = places.map(([x, z]) => {
    const body = b3.b3DefaultBodyDef()
    body.type = b3.b3BodyType.b3_dynamicBody
    body.position = [x, half, z]
    const b = b3.b3CreateBody(id, body)
    // The cube stands on four small feet, a little under its body. The engine
    // has one friction for a whole face, which holds a cube that slides from
    // turning. With feet, each corner rubs on the floor in its own direction,
    // as a real one does.
    b3.b3CreateBoxShape(b, matter(1, 0.3), half, half - gap, half)
    const feet = corners.map(([i, k]) =>
      b3.b3CreateSphereShape(b, matter(0, friction), { center: [i * stand, foot - half, k * stand], radius: foot }),
    )
    return { b, at: [x, half, z], turn: [0, 0, 0, 1], feet, rub: corners.map(() => air.gauss()) }
  })

  const push = [0, 0, 0], point = [0, 0, 0]
  let uneven = null
  return {
    all,
    along: air.along,
    shared: air.shared,
    gusts: air.gusts,
    /** The forces of one step, at a time and a weight. */
    blows: (time, weighs) => {
      if (uneven !== params.uneven) {
        // The two sides of a contact give the root of their product.
        uneven = params.uneven
        for (const { feet, rub } of all) feet.forEach((shape, i) => b3.b3Shape_SetFriction(shape, friction * Math.exp(rub[i] * uneven) ** 2))
      }
      all.forEach(({ b, at }, i) => {
        // Far out of sight, before the end of the floor, there is no wind.
        if (Math.abs(at[0]) > 300 || Math.abs(at[2]) > 300) return
        const puff = air.blows(i, at, time, beat)
        const strong = Math.hypot(puff.x, puff.z) || 1
        push[0] = puff.x * grip
        push[1] = puff.y * grip
        push[2] = puff.z * grip
        // The spot that the wind touches: gaussian around the center of mass,
        // across the wind. `off` is its spread, in halves of a cube; a spot
        // is never out of the cube. It is low, so that the cube does not roll.
        const side = Math.min(1, Math.max(-1, puff.side * params.off)) * half
        point[0] = at[0] - (puff.z / strong) * side
        point[1] = at[1] - 0.2
        point[2] = at[2] + (puff.x / strong) * side
        b3.b3Body_ApplyForce(b, push, point, true)
        // The tornado pushes the side of the cube that is near its eye, so the
        // cube turns. A heavy cube gets more, so that a tornado always moves it.
        finger.feels(at, (x, z, eye, up) => {
          const more = grip * (1 + Math.max(0, weighs) / Math.max(params.poke, 1))
          push[0] = x * more
          push[1] = up * more
          push[2] = z * more
          point[0] = at[0] + Math.min(half, Math.max(-half, eye.x - at[0]))
          point[1] = at[1] - 0.15
          point[2] = at[2] + Math.min(half, Math.max(-half, eye.z - at[2]))
          b3.b3Body_ApplyForce(b, push, point, true)
        })
      })
    },
    reads: () => { for (const { b, at, turn } of all) b3.b3Body_GetTransform(at, turn, b) },
    /** For the picture: a place, a turn and a size for each cube. */
    fills: data => all.forEach(({ at, turn }, i) => {
      data.set(at, i * 8)
      data.set(turn, i * 8 + 3)
      data[i * 8 + 7] = 1
    }),
    ends: () => {},
  }
}

/** The cubes and the mushrooms of a name, in one world. `wild` gives the
 * places of the mushrooms; the others are cubes. The cubes are in the engine
 * only when they are there: they grow out of it. */
export const world = (b3, places, wild, seed, params, finger = hand(params)) => {
  const id = floor(b3)
  const block = cubes(b3, id, places.filter((_, i) => !wild[i]), seed, params, finger)
  const fungus = mushrooms(b3, id, places.filter((_, i) => wild[i]), seed, params, finger)
  const down = [0, -gravity, 0]
  let time = 0, blown = 0, rest = 0
  return {
    cubes: block,
    mushrooms: fungus,
    along: block.along,
    shared: block.shared,
    time: () => time,
    weight: () => weight(params, time),
    /** The time goes on, in steps of 1/60 second. `size` gives the size of a
     * mushroom that grows, and is null when all the things are there: only then
     * do they get light, and only then are the cubes in the engine. */
    passes: (seconds, size) => {
      rest += seconds
      if (rest >= beat) fungus.sizes(size)
      while (rest >= beat) {
        rest -= beat
        blown += beat
        if (!size) time += beat
        const weighs = weight(params, time)
        if (!size) block.blows(time, weighs)
        // The mushrooms age faster: their weight is the one of a later time.
        const caps = weight(params, time * params.capPace)
        fungus.blows(blown, caps, !size, weighs > 0.01 ? caps / weighs : 1)
        finger.passes(beat)
        down[1] = -gravity * weighs
        b3.b3World_SetGravity(id, down)
        b3.b3World_Step(id, beat, 4)
        block.reads()
        fungus.reads()
      }
    },
    ends: () => { fungus.ends(); b3.b3DestroyWorld(id) },
  }
}
