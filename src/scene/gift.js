// The gift in 3D: the same box as on the page, dark with edges of light and a
// pink ribbon with a bow. It waits on the water, with small balls of spores in
// it. A click starts a throw, as a person would do it: the box swings back
// with the wind to take a run-up, then goes up and against the wind. At the
// end of the gesture, pouf: the box is gone, and the spores fly out, gently.
// The wind brings them back over the middle, where the name will grow. A spore
// that touches the water goes out in a flash of color, with a small wave.

const S = 1.5
/** The light of the spores that are out, and of the flashes. */
export const sporesMost = 180
export const flashesMost = 48

// A point of a piece: its place, its place in its own box from -1 to 1 (for
// the edges), its normal, and its matter: 0 the box, 1 the ribbon.
const cuboid = (points, [hx, hy, hz], [cx, cy, cz], matter, open = false) => {
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-1, 1]) {
      // An open box has no top: its lid is the top.
      if (open && axis === 1 && side > 0) continue
      const corners = side > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]
      for (const [u, v] of corners) {
        const local = [0, 0, 0], normal = [0, 0, 0]
        local[axis] = side
        local[(axis + 1) % 3] = u
        local[(axis + 2) % 3] = v
        normal[axis] = side
        points.push(cx + local[0] * hx * S, cy + local[1] * hy * S, cz + local[2] * hz * S, ...local, ...normal, matter)
      }
    }
  }
}
/** A loop of the bow: a ring, lying along x, leaning out. */
const loop = (points, side) => {
  const ring = 18, round = 8, big = 0.36 * S, thin = 0.07 * S, lean = side * 0.5
  const at = (i, k) => {
    const a = (i / ring) * 2 * Math.PI, b = (k / round) * 2 * Math.PI
    // The ring is flat: it is wider than high.
    const x = Math.cos(a) * (big + thin * Math.cos(b)) * 1.1, y = Math.sin(a) * (big + thin * Math.cos(b)) * 0.75, z = thin * Math.sin(b)
    const nx = Math.cos(a) * Math.cos(b), ny = Math.sin(a) * Math.cos(b), nz = Math.sin(b)
    const turn = (px, py) => [px * Math.cos(lean) - py * Math.sin(lean), px * Math.sin(lean) + py * Math.cos(lean)]
    const [wx, wy] = turn(x, y), [mx, my] = turn(nx, ny)
    return [side * big * 1.05 + wx, 0.32 * S + big * 0.62 + wy, z, 0, 0, 0, mx, my, nz, 1]
  }
  for (let i = 0; i < ring; i++) {
    for (let k = 0; k < round; k++) {
      const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1)
      points.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
  }
}

// The lid is drawn around its own middle.
const lidPoints = (() => {
  const points = []
  cuboid(points, [1.12, 0.2, 1.12], [0, 0, 0], 0)
  cuboid(points, [0.2, 0.205, 1.126], [0, 0, 0], 1)
  cuboid(points, [1.126, 0.205, 0.2], [0, 0, 0], 1)
  cuboid(points, [0.17, 0.12, 0.17], [0, 0.3 * S, 0], 1)
  loop(points, 1)
  loop(points, -1)
  return new Float32Array(points)
})()
const lidRests = 1.5 * S + 0.2 * S
const wall = 0.06 * S
/** A point turned by a quaternion. */
const turned = ([x, y, z, w], [px, py, pz]) => {
  const tx = 2 * (y * pz - z * py), ty = 2 * (z * px - x * pz), tz = 2 * (x * py - y * px)
  return [px + w * tx + (y * tz - z * ty), py + w * ty + (z * tx - x * tz), pz + w * tz + (x * ty - y * tx)]
}

// The body of the box stands on the water. Its top is open, but the lid hides it.
const bodyPoints = (() => {
  const points = []
  cuboid(points, [1, 0.75, 1], [0, 0.75 * S, 0], 0, true)
  for (const side of [-1, 1]) {
    cuboid(points, [0.2, 0.755, 0.008], [0, 0.75 * S, side * 1.002 * S], 1, true)
    cuboid(points, [0.008, 0.755, 0.2], [side * 1.002 * S, 0.75 * S, 0], 1, true)
  }
  return new Float32Array(points)
})()

const boxVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
layout(location = 1) in vec3 local;
layout(location = 2) in vec3 normal;
layout(location = 3) in float matter;
uniform mat4 uView;
uniform vec3 uAt, uEye;
uniform vec4 uTurn;
uniform float uMirror;
out vec3 vLocal, vNormal, vRay;
out float vMatter, vHigh;
vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vec3 w = uAt + turned(uTurn, at);
  vLocal = local;
  vNormal = turned(uTurn, normal);
  vMatter = matter;
  vHigh = w.y;
  vRay = w - uEye * vec3(1., mix(1., -1., uMirror), 1.);
  if (uMirror > .5) w.y = -w.y;
  gl_Position = uView * vec4(w, 1.);
}`
const boxFragment = `#version 300 es
precision highp float;
in vec3 vLocal, vNormal, vRay;
in float vMatter, vHigh;
uniform float uMirror;
out vec4 color;
void main() {
  // What sinks under the water is not seen.
  if (vHigh < 0.) discard;
  vec3 n = normalize(vNormal), light = normalize(vec3(.3, 1., .45));
  float lit = .55 + .45 * max(dot(n, light), 0.), rim = pow(1. - abs(dot(n, normalize(vRay))), 3.);
  vec3 c;
  if (vMatter < .5) {
    // The box: dark, with edges of cyan light, as on the page.
    vec3 a = abs(vLocal);
    float edge = max(min(a.x, a.y), min(max(a.x, a.y), a.z)), px = fwidth(edge);
    c = vec3(.15, .11, .22) * lit + vec3(.21, .98, .96) * .18 * rim;
    c = mix(c, vec3(.21, .98, .96), smoothstep(.93 - px, .93 + px, edge));
  } else {
    c = vec3(1., .49, .86) * (.65 + .35 * lit) + vec3(1., .8, .95) * .3 * rim;
  }
  color = vec4(c, mix(1., exp(-vHigh * .5), uMirror));
}`

const sporeVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
layout(location = 1) in vec4 iSpore;
uniform mat4 uView;
out vec2 vAt;
out float vHue;
void main() {
  vec3 right = normalize(vec3(uView[0][0], uView[1][0], uView[2][0]));
  vec3 up = normalize(vec3(uView[0][1], uView[1][1], uView[2][1]));
  vAt = at.xz;
  vHue = iSpore.w;
  gl_Position = iSpore.w < 0. ? vec4(9., 9., 9., 1.) : uView * vec4(iSpore.xyz + (right * at.x + up * at.z) * .14, 1.);
}`
// The colors of the spores and of the flashes: the colors of the page.
export const tones = `
vec3 tone(float h) {
  h = fract(h) * 4.;
  vec3 a = vec3(.21, .98, .96), b = vec3(1., .49, .86), c = vec3(.66, .42, 1.), d = vec3(1., .87, .36);
  return h < 1. ? mix(a, b, h) : h < 2. ? mix(b, c, h - 1.) : h < 3. ? mix(c, d, h - 2.) : mix(d, a, h - 3.);
}`
const sporeFragment = `#version 300 es
precision highp float;
in vec2 vAt;
in float vHue;
out vec4 color;
${tones}
void main() {
  float d = dot(vAt, vAt);
  color = vec4(tone(vHue) * (exp(-d * 5.) * .9 + exp(-d * 40.) * .8) * smoothstep(1., .6, d), 1.);
}`

/** `square` holds the points of one square; `water` makes the waves. */
export const makeGift = (gl, program, b3, square, water) => {
  const boxProgram = program(boxVertex, boxFragment)
  const sporeProgram = program(sporeVertex, sporeFragment)
  const piece = points => {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    for (const [at, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]]) {
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 40, offset)
    }
    gl.bindVertexArray(null)
    return { vao, buffer, count: points.length / 10 }
  }
  const body = piece(bodyPoints), lid = piece(lidPoints)
  const sporeData = new Float32Array(sporesMost * 4).fill(-1)
  const sporeBuffer = gl.createBuffer()
  const sporeShape = gl.createVertexArray()
  gl.bindVertexArray(sporeShape)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, square, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, sporeBuffer)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)
  gl.vertexAttribDivisor(1, 1)
  gl.bindVertexArray(null)

  // A world of its own, with no floor: a spore goes out at the surface of the
  // water.
  const def = b3.b3DefaultWorldDef()
  def.enableSleep = false
  const id = b3.b3CreateWorld(def)
  // The engine takes the gravity from here, not from the definition.
  b3.b3World_SetGravity(id, [0, -10, 0])
  const matter = (density, rub, bounce) => {
    const shape = b3.b3DefaultShapeDef()
    shape.density = density
    shape.baseMaterial = { ...shape.baseMaterial, friction: rub, restitution: bounce }
    return shape
  }
  // `shown`: none, waiting, throwing, open or gone. The time since the click.
  let shown = 'none', time = 0, landed = () => {}, opened = () => {}, rest = 0
  let spores = [], hits = []
  const flashes = []
  const boxAt = [0, 0, 0], lidAt = [0, lidRests, 0], boxTurn = [0, 0, 0, 1]
  const clears = () => {
    for (const { b } of spores) if (b) b3.b3DestroyBody(b)
    spores = []
    sporeData.fill(-1)
  }
  /** The box at rest, at the middle. */
  const rests = () => {
    boxAt.splice(0, 3, 0, 0, 0)
    boxTurn.splice(0, 4, 0, 0, 0, 1)
    lidAt.splice(0, 3, 0, lidRests, 0)
  }
  // The throw: its time, how far against the wind and how high the box goes,
  // and how far it swings back first.
  const throwTime = 1.1, rise = 2.5, back = 1.2
  /** The box at a moment of the throw, from 0 to 1. `u` is the way against
   * the wind, on the floor. */
  const throws = (p, u, reach) => {
    let ahead, high, tilt
    if (p < 0.4) {
      // The run-up: back with the wind, a little up, leaning back.
      const a = Math.sin((Math.PI * p) / 0.4)
      ahead = -back * a
      high = 0.3 * a
      tilt = -0.25 * a
    } else {
      // The throw: forward and up, leaning forward.
      const q = (p - 0.4) / 0.6
      ahead = reach * Math.sin((Math.PI / 2) * q)
      high = rise * Math.sin((Math.PI / 2) * q)
      tilt = 0.5 * Math.sin(Math.PI * q)
    }
    boxAt.splice(0, 3, u[0] * ahead, high, u[1] * ahead)
    // A turn around the line across the throw: the top leans toward `u`.
    const h = tilt / 2, k = Math.sin(h)
    boxTurn.splice(0, 4, u[1] * k, 0, -u[0] * k, Math.cos(h))
    const top = turned(boxTurn, [0, lidRests, 0])
    lidAt.splice(0, 3, boxAt[0] + top[0], boxAt[1] + top[1], boxAt[2] + top[2])
  }
  /** A spore that leaves a box at `from`, turned by `turn`: its body in the
   * world `into`. It flies gently along `dir`, the way of the throw, and up. */
  const room = S - wall - 0.08
  const launches = (into, dir, from, turn) => {
    const inside = turned(turn, [(Math.random() * 2 - 1) * room, wall + 0.1 + Math.random() * 1.3 * S, (Math.random() * 2 - 1) * room])
    const sporeDef = b3.b3DefaultBodyDef()
    sporeDef.type = b3.b3BodyType.b3_dynamicBody
    sporeDef.position = [from[0] + inside[0], from[1] + inside[1], from[2] + inside[2]]
    // The air holds a spore: it floats down slowly.
    // Each spore is a little different: they spread wide over the floor.
    sporeDef.linearDamping = 0.6 + Math.random() * 1
    sporeDef.gravityScale = 0.16 + Math.random() * 0.14
    const a = Math.random() * 2 * Math.PI, spread = Math.sqrt(Math.random()) * 7, ahead = Math.random() * 6
    sporeDef.linearVelocity = [dir[0] * ahead + Math.cos(a) * spread, 2 + Math.random() * 5, dir[1] * ahead + Math.sin(a) * spread]
    const b = b3.b3CreateBody(into, sporeDef)
    b3.b3CreateSphereShape(b, matter(0.3, 0.3, 0.2), { center: [0, 0, 0], radius: 0.07 })
    return { b, at: [0, 0, 0], turn: [0, 0, 0, 1], hue: Math.random(), drift: Math.random() * 6.3, mass: b3.b3Body_GetMass(b) }
  }
  /** The wind takes a spore, and the air makes it dance a little. The engine
   * forgets a force after each step: it is given before each one. */
  const push = [0, 0, 0]
  const blows = (spore, along, time) => {
    const a = spore.mass * 1.8
    push[0] = (along[0] + Math.sin(time * 2.3 + spore.drift) * 0.4) * a
    push[1] = Math.sin(time * 1.3 + spore.drift * 2) * 0.3 * a
    push[2] = (along[1] + Math.cos(time * 1.9 + spore.drift) * 0.4) * a
    b3.b3Body_ApplyForceToCenter(spore.b, push, true)
  }
  /** Throws `count` spores in a world of their own, from a box at the middle,
   * and gives the middle of the places where they land. */
  const simulates = (along, dir, count) => {
    const into = b3.b3CreateWorld(def)
    b3.b3World_SetGravity(into, [0, -10, 0])
    const flying = Array.from({ length: count }, () => launches(into, dir, [0, rise, 0], [0, 0, 0, 1]))
    let x = 0, z = 0, down = 0
    for (let t = 0; t < 20 && down < count; t += 1 / 60) {
      for (const spore of flying) if (spore.b) blows(spore, along, t)
      b3.b3World_Step(into, 1 / 60, 4)
      for (const spore of flying) {
        if (!spore.b) continue
        b3.b3Body_GetTransform(spore.at, spore.turn, spore.b)
        if (spore.at[1] >= 0.1) continue
        x += spore.at[0]
        z += spore.at[2]
        down++
        b3.b3DestroyBody(spore.b)
        spore.b = null
      }
    }
    b3.b3DestroyWorld(into)
    return [x / Math.max(down, 1), z / Math.max(down, 1)]
  }
  /** How to throw so that the spores land at the middle, with this wind: three
   * rounds of simulation, with 120 spores each. Each one gives the drift of the spores from where
   * they leave the box; the next throw goes that far the other way. */
  // One round at each frame, so that the page does not wait.
  const aims = (aim, along) => {
    const drift = simulates(along, aim.dir, 120), reach = Math.hypot(...drift)
    aim.reach = Math.min(8, reach)
    if (reach > 1e-3) aim.dir = [-drift[0] / reach, -drift[1] / reach]
    aim.rounds++
  }
  let aim = null
  /** Pouf: the spores come out of the box where it is. */
  const poufs = dir => {
    clears()
    for (let i = 0; i < sporesMost; i++) spores.push(launches(id, dir, boxAt, boxTurn))
  }

  return {
    /** The closed box, waiting on the water. */
    shows: () => { clears(); rests(); shown = 'waiting'; time = 0; aim = null },
    /** The throw starts. `onOpened()` is called at once, and `onLanded()` when
     * the last spore is on the water. */
    opens: (onOpened, onLanded = () => {}) => {
      if (shown !== 'waiting') return
      shown = 'throwing'
      time = 0
      landed = onLanded
      opened = onOpened
      opened()
    },
    hides: () => { clears(); shown = 'none' },
    /** The time goes on. `along` is the way of the wind; `now` is the time of
     * the sky. */
    passes: (seconds, along, now) => {
      for (let i = flashes.length - 1; i >= 0; i--) if (now - flashes[i].born > 4) flashes.splice(i, 1)
      if (shown === 'none' || shown === 'gone') return
      // While the box waits, it finds how to throw with this wind. A click
      // that comes first waits for the rounds that are left.
      aim ??= { dir: [-along[0], -along[1]], reach: 4, rounds: 0 }
      if (aim.rounds < 3) aims(aim, along)
      while (shown === 'throwing' && aim.rounds < 3) aims(aim, along)
      if (shown === 'waiting') return
      if (shown === 'throwing') {
        time += seconds
        throws(Math.min(1, time / throwTime), aim.dir, aim.reach)
        if (time < throwTime) return
        poufs(aim.dir)
        shown = 'open'
        time = 0
        rests()
      }
      // Steps of 1/60 second, so that the spores keep the time of the name on a
      // slow screen too.
      rest = Math.min(rest + seconds, 6 / 60)
      while (rest >= 1 / 60) {
        rest -= 1 / 60
        time += 1 / 60
        for (const spore of spores) if (spore.b) blows(spore, along, time)
        b3.b3World_Step(id, 1 / 60, 4)
      }
      spores.forEach((spore, i) => {
        if (!spore.b) return
        b3.b3Body_GetTransform(spore.at, spore.turn, spore.b)
        // It touches the water: a flash of its color, and a small wave.
        if (spore.at[1] < 0.1) {
          flashes.push({ x: spore.at[0], z: spore.at[2], born: now, hue: spore.hue })
          if (flashes.length > flashesMost) flashes.shift()
          water?.splashes(spore.at[0], spore.at[2], 0.35)
          hits.push([spore.at[0], spore.at[2]])
          b3.b3DestroyBody(spore.b)
          spore.b = null
          sporeData[i * 4 + 3] = -1
          return
        }
        sporeData.set([spore.at[0], spore.at[1], spore.at[2], spore.hue], i * 4)
      })
      if (shown === 'open' && spores.every(({ b }) => !b)) {
        shown = 'gone'
        landed()
      }
    },
    /** The places where spores touched the water since the last call. */
    takes: () => {
      const taken = hits
      hits = []
      return taken
    },
    /** For the water: each flash is its place, its age and its color. */
    fills: (into, now) => {
      into.fill(0)
      flashes.forEach(({ x, z, born, hue }, i) => into.set([x, z, now - born, hue], i * 4))
      for (let i = flashes.length; i < flashesMost; i++) into[i * 4 + 2] = 99
    },
    /** The box: while it waits, and while it is thrown. */
    draws: (view, mirror = 0) => {
      if (shown !== 'waiting' && shown !== 'throwing') return
      gl.useProgram(boxProgram.p)
      gl.uniformMatrix4fv(boxProgram.at('uView'), false, view.m)
      gl.uniform3fv(boxProgram.at('uEye'), view.eye)
      gl.uniform1f(boxProgram.at('uMirror'), mirror)
      for (const [shape, at] of [[body, boxAt], [lid, lidAt]]) {
        gl.uniform3fv(boxProgram.at('uAt'), at)
        gl.uniform4fv(boxProgram.at('uTurn'), boxTurn)
        gl.bindVertexArray(shape.vao)
        gl.drawArrays(gl.TRIANGLES, 0, shape.count)
      }
    },
    /** The spores, with the blending of light already on. */
    drawsSpores: view => {
      if (shown !== 'open') return
      gl.useProgram(sporeProgram.p)
      gl.uniformMatrix4fv(sporeProgram.at('uView'), false, view.m)
      gl.bindBuffer(gl.ARRAY_BUFFER, sporeBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, sporeData, gl.DYNAMIC_DRAW)
      gl.bindVertexArray(sporeShape)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, square.length / 3, sporesMost)
    },
    ends: () => { clears(); b3.b3DestroyWorld(id) },
  }
}
