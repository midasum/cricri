// The scene of the name: the floor, the water, the rain and the snow, the
// grass, and the name in mushrooms or in cubes, moved by the wind. The site and
// the croquis use it. With no name, it is only the floor, the rain and the grass.

import Box3D from 'box3d.js/inline'
import { capFragment, capPoints, capVertex, stemFragment, stemPoints, stemVertex } from './fungus.js'
import { bladeFragment, bladePoints, bladeVertex, grass, most } from './grass.js'
import { growth } from './grow.js'
import { hand, pokes } from './hand.js'
import { glsl, kinds } from './inner.js'
import { places } from './pixels.js'
import { flashesMost, makeGift, tones } from './gift.js'
import { makeSnow } from './snow.js'
import { limits, starts } from './values.js'
import { makeWater } from './water.js'
import { waves } from './wind.js'
import { half, world } from './world.js'

// ── Shaders ────────────────────────────────────────────────────────────────

// Each cube gives its place, its turn, its kind and a time of its own.
const cubeIn = `
layout(location = 0) in vec3 at;
layout(location = 1) in vec3 iAt;
layout(location = 2) in vec4 iTurn;
layout(location = 3) in vec3 iSoul;
layout(location = 4) in float iSize;
uniform mat4 uView;
uniform float uT, uHalf;
vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`

// A cube is a dark body. Its inner color shows only where a slow light passes
// through it: `uDark` is the part that stays in the dark, from 0 to 1. Each
// cube has a light of its own, which comes and goes.
const body = `
uniform float uDark, uLight, uVivid, uMaskT;
// The warp, the number of colors and their shift; the zoom of the inner light
// and its edge. Then the time and the zoom of each kind.
uniform vec3 uColor;
uniform vec2 uMask;
uniform float uTimes[8], uZooms[8];
void sets() { gWarp = uColor.x; gSpread = uColor.y; gHue = uColor.z; }
vec3 soul(int kind, vec3 p, vec3 rd, float own) {
  vec3 c = inner(kind, p, rd, uTimes[kind] + own, uZooms[kind]);
  float t = uMaskT + own;
  vec3 w = warp(p * .5 * uMask.x + t * .013, t * .7, .8);
  float m = .5 + .34 * sin(w.x * 1.4 + w.y * 1.1 + t * .19) + .16 * sin(w.z * 2.1 - w.x + t * .31);
  float from = mix(-.5, .86, uDark);
  float lit = smoothstep(from, from + uMask.y, m);
  // Less white and more color in the light, when the rest is dark.
  float grey = dot(c, vec3(.3, .5, .2));
  c = max(mix(vec3(grey), c, (1. + .45 * uDark) * uVivid), 0.);
  vec3 night = mix(vec3(.30, .20, .46), vec3(.062, .042, .115), uDark);
  return night * (.8 + .2 * p.y) + c * (lit + .05) * uLight;
}`

const cubeVertex = `#version 300 es
${cubeIn}
uniform vec3 uEye;
// The reflection: the same cube under the floor, seen by an eye under it.
uniform float uMirror;
out vec3 vP, vRay;
flat out vec3 vSoul;
out float vDeep;
void main() {
  vec3 w = iAt + turned(iTurn, at * uHalf * iSize);
  vP = at;
  vRay = turned(vec4(-iTurn.xyz, iTurn.w), w - uEye * vec3(1., mix(1., -1., uMirror), 1.));
  vSoul = iSoul;
  vDeep = w.y;
  if (uMirror > .5) {
    w.y = -w.y;
  }
  gl_Position = uView * vec4(w, 1.);
}`

const cubeFragment = `#version 300 es
precision highp float;
in vec3 vP, vRay;
flat in vec3 vSoul;
in float vDeep;
uniform float uT, uLine, uLineLight, uMirror;
out vec4 color;
${glsl}${body}
void main() {
  vec3 p = clamp(vP, -1., 1.), a = abs(p);
  vec3 n = step(vec3(.9999), a) * sign(p);
  sets();
  int kind = int(vSoul.x + .5);
  float t = uTimes[kind] + vSoul.y;
  vec3 c = soul(kind, p, normalize(vRay), vSoul.y) * (.74 + .3 * max(n.y, 0.) + .06 * n.x);
  float edge = max(min(a.x, a.y), min(max(a.x, a.y), a.z)), px = fwidth(edge);
  vec3 line = mix(pal(t * .03 + vSoul.z), vec3(1.), .22 * (1. - uDark)) * mix(1., .62, uDark) * uLineLight;
  c += line * .12 * exp(-(1. - edge) * 9.);
  float wide = max(uLine, px * .7);
  c = mix(c, line, smoothstep(1. - wide - px, 1. - wide + px * .5, edge) * .9 * min(1., uLine / .045));
  color = vec4(c, mix(1., exp(-max(vDeep, 0.) * 1.1), uMirror));
}`

// The light of a cube on the floor: one soft square under each.
const haloVertex = `#version 300 es
precision highp float;
#define VERTEX
${cubeIn}
out vec2 vAt;
flat out vec3 vLight;
${glsl}${body}
void main() {
  sets();
  int kind = int(iSoul.x + .5);
  vLight = iSize * .5 * (soul(kind, vec3(.6, -.8, .9), vec3(0., 1., 0.), iSoul.y) + soul(kind, vec3(-.7, -.8, .2), vec3(0., 1., 0.), iSoul.y));
  vAt = at.xz;
  gl_Position = uView * vec4(iAt.x + at.x * 4.2 * iSize, 0., iAt.z + at.z * 4.2 * iSize, 1.);
}`
const haloFragment = `#version 300 es
precision highp float;
in vec2 vAt;
flat in vec3 vLight;
uniform float uGlow;
out vec4 color;
void main() {
  float d = length(vAt);
  color = vec4(vLight * uGlow * (.24 * exp(-d * d * 14.) + .06 * exp(-d * d * 4.)) * smoothstep(1., .7, d), 1.);
}`

// The floor, for each pixel of the screen: the way of the eye meets the plane
// y = 0, with the camera of the cubes. There is no sky: far away, it is dark.
const roomVertex = `#version 300 es
layout(location = 0) in vec3 at;
out vec2 vAt;
void main() { vAt = at.xy; gl_Position = vec4(at.xy, 0., 1.); }`
const roomFragment = `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec3 uEye, uX, uY, uZ, uGrid;
uniform vec2 uLens;
uniform float uUp, uFloor, uReach;
uniform sampler2D uWater, uBelow;
// The reach of the water, the bend of the reflection and of the lines, the light.
uniform vec4 uWave;
uniform float uShine;
// Where the spores touched the water: the place, the age and the color.
uniform vec4 uFlashes[${flashesMost}];
out vec4 color;
${tones}
void main() {
  const vec3 dark = vec3(.0902, .0824, .1255);
  vec3 rd = uX * vAt.x * uLens.x + uY * (vAt.y - uUp) * uLens.y - uZ;
  vec2 at = (uEye + rd * (uEye.y / max(-rd.y, 1e-5))).xz;
  // The slope of the water here: what bends the picture.
  vec2 uv = at / uWave.x * .5 + .5, one = vec2(1. / 512., 0.), slope = vec2(0.);
  if (rd.y < 0. && uv == clamp(uv, 0., 1.)) {
    slope = vec2(
      textureLod(uWater, uv + one.xy, 0.).x - textureLod(uWater, uv - one.xy, 0.).x,
      textureLod(uWater, uv + one.yx, 0.).x - textureLod(uWater, uv - one.yx, 0.).x) * 512. / uWave.x * .25;
  }
  // A pool of light around the name.
  float far = length(at) / uReach;
  float pool = rd.y < 0. ? exp(-far * far) : 0.;
  // uGrid: the distance of the lines, their width on the floor, their light.
  // A line thinner than a pixel gets weaker, not wider.
  vec2 bent = at + slope * uWave.z * 1.2;
  vec2 d = abs(fract(bent / uGrid.x - .5) - .5) * uGrid.x, w = max(fwidth(at), 1e-5);
  vec2 thick = vec2(uGrid.y * .035), seen = max(thick, w * .5);
  vec2 each = (1. - smoothstep(seen - w * .5, seen + w * .5, d)) * min(thick / seen, 1.);
  // Where the lines are nearer than some pixels, they become one even light.
  each = mix(each, 2. * thick / uGrid.x, smoothstep(.15, .45, w / uGrid.x));
  float line = max(each.x, each.y) * exp(-far * .55) * step(rd.y, 0.);
  vec3 c = mix(dark * .75, vec3(.318, .145, .435), pool * uFloor * .6);
  c += vec3(.776, .357, .847) * line * uGrid.z * 1.6;
  // The cubes under the floor, through the waves. More of them from the side
  // than from above, as on real water.
  vec3 way = normalize(rd);
  vec2 push = vec2(dot(vec3(slope.x, 0., slope.y), uX), dot(vec3(slope.x, 0., slope.y), uY)) * uWave.y * .09;
  vec4 below = texture(uBelow, vAt * .5 + .5 + push);
  c += below.rgb * below.a * min(1., uShine * (.75 + 1.6 * pow(1. - abs(way.y), 3.)));
  // The side of a wave that looks at the light.
  float side = dot(slope, vec2(.5, -.86));
  c += (vec3(.42, .6, 1.) * max(side, 0.) + vec3(.9, .4, .85) * max(-side, 0.) * .5) * uWave.w * 1.6 * exp(-far * .7);
  // A flash of color where a spore touched the water: a ring that goes out.
  if (rd.y < 0.) {
    for (int i = 0; i < ${flashesMost}; i++) {
      vec4 f = uFlashes[i];
      if (f.z > 4.) continue;
      float d = length(bent - f.xy), ring = d - f.z * 1.4;
      c += tone(f.w) * (exp(-ring * ring * 8.) * exp(-f.z * 1.4) * .7 + exp(-d * d * 4.) * exp(-f.z * 3.) * 1.2);
    }
  }
  color = vec4(c, 1.);
}`

// The rain or the snow: each drop falls, then makes a ring where it lands, and
// starts again at another place. A flake melts where it lands. All of it comes
// from the number of the drop and the time.
const rainHead = `
// The number of the drop: the instance, or a number that the shader gives.
#ifndef DROP
#define DROP float(gl_InstanceID)
#endif
uniform mat4 uView;
uniform vec3 uAlong;
uniform vec2 uPixel, uArea;
uniform vec4 uRain;
uniform float uAge, uNow, uStay;
// The wind of the cubes, slower: how much a drop leans at a place and a time.
uniform vec4 uWavesX[${waves}], uWavesZ[${waves}];
uniform vec3 uSway;
float air(vec4 all[${waves}], vec3 p) {
  float sum = 0.;
  for (int i = 0; i < ${waves}; i++) sum += cos(dot(all[i].xyz, p) + all[i].w);
  return sum * ${Math.sqrt(2 / waves).toFixed(5)};
}
vec2 leans(vec2 land) {
  vec3 p = vec3(land / uSway.y, uAge / uSway.z);
  return uAlong.xz + uSway.x * vec2(air(uWavesX, p), air(uWavesZ, p));
}
const float HIGH = 46.;
vec3 chance(float i, float n) {
  return fract(sin(vec3(i * 12.9898 + n * 78.233, i * 39.346 + n * 11.135, i * 73.156 + n * 52.235)) * 43758.5453);
}
// The time of one round is the fall and the ring, or the melt.
void round_(out vec3 land, out float fall, out float ring, out float shows) {
  float i = DROP;
  vec3 own = chance(i, -1.);
  float down = HIGH / uRain.x, all = down + uStay;
  float t = uAge / all + own.x, n = floor(t), s = fract(t) * all;
  vec3 c = chance(i, n);
  land = vec3((c.x * 2. - 1.) * uArea.x, 0., (c.y * 2. - 1.) * uArea.y);
  fall = s / down;
  ring = (s - down) / uStay;
  shows = smoothstep(c.z, c.z + .08, uNow * 1.08);
}`
const dropVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
${rainHead}
out vec2 vAt;
out float vShows;
void main() {
  vec3 land; float fall, ring;
  round_(land, fall, ring, vShows);
  vec2 lean = leans(land.xz);
  vec3 way = normalize(vec3(lean.x, -1., lean.y));
  float high = HIGH * (1. - fall);
  vec3 tip = land - way * high / -way.y, tail = tip - way * uRain.y;
  vec4 a = uView * vec4(tip, 1.), b = uView * vec4(tail, 1.);
  vec2 d = (b.xy / b.w - a.xy / a.w) / uPixel;
  vec2 side = normalize(vec2(-d.y, d.x) + 1e-6) * uPixel * uRain.z;
  vec4 p = at.x < 0. ? a : b;
  p.xy += side * at.z * p.w;
  vAt = at.xz;
  if (fall >= 1. || vShows <= 0. || a.w < .1 || b.w < .1) p = vec4(9., 9., 9., 1.);
  gl_Position = p;
}`
const dropFragment = `#version 300 es
precision highp float;
in vec2 vAt;
in float vShows;
uniform vec4 uRain;
out vec4 color;
void main() {
  // The front of the drop has the most light, and its tail goes away.
  float light = pow(.5 - .5 * vAt.x, 1.6) * (1. - vAt.y * vAt.y);
  color = vec4(mix(vec3(.55, .5, 1.), vec3(.55, .95, 1.), .5 - .5 * vAt.x) * light * uRain.w * vShows, 1.);
}`

/** Draws the scene on a canvas, until `ends`. `params` holds the values, read
 * at each frame. The options:
 * - `hands`: a click makes a tornado, and two fingers move the view;
 * - `sky()`: "turns" (rain, then snow after the opening), "rain" or "snow";
 * - `pace()`: how fast the time goes, once the things are there;
 * - `sets(name, value)` and `resets(name)`: change a value of the view;
 * - `each(status)`: called at each frame with the time, the weight, the
 *   frames in a second, and `there` when all the things are there.
 * Throws when the browser cannot draw it. */
export const stage = async (canvas, params, options = {}) => {
  const { hands = true, sky = () => 'turns', pace = () => 1, each = () => {} } = options
  const sets = options.sets ?? ((name, value) => { params[name] = Math.min(limits[name][1], Math.max(limits[name][0], value)) })
  const resets = options.resets ?? (name => sets(name, starts[name]))
  const gl = canvas.getContext('webgl2', { antialias: true })
  if (!gl) throw new Error('no WebGL2')
  const listens = new AbortController(), signal = listens.signal
  let running = true

  const program = (vertex, fragment) => {
    const p = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, source)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const found = {}
    return { p, at: name => (found[name] ??= gl.getUniformLocation(p, name)) }
  }
  const cubeProgram = program(cubeVertex, cubeFragment)
  const haloProgram = program(haloVertex, haloFragment)
  const roomProgram = program(roomVertex, roomFragment)
  const dropProgram = program(dropVertex, dropFragment)
  const capProgram = program(capVertex(cubeIn), capFragment(glsl, body))
  const stemProgram = program(stemVertex, stemFragment(glsl, body))
  const bladeProgram = program(bladeVertex(rainHead), bladeFragment(glsl))

  // ── Shapes ─────────────────────────────────────────────────────────────────

  const faces = []
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-1, 1]) {
      const turn = side > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]
      for (const [u, v] of turn) {
        const point = [0, 0, 0]
        point[axis] = side
        point[(axis + 1) % 3] = u
        point[(axis + 2) % 3] = v
        faces.push(...point)
      }
    }
  }

  // The cubes and the caps each have their places and their souls.
  const moving = gl.createBuffer(), souls = gl.createBuffer()
  const capMoving = gl.createBuffer(), capSouls = gl.createBuffer()
  const formed = gl.createBuffer(), stems = gl.createBuffer()
  const solidOf = (places, soul) => [[places, 1, 3, 32, 0], [places, 2, 4, 32, 12], [places, 4, 1, 32, 28], [soul, 3, 3, 12, 0]]
  const solid = solidOf(moving, souls), capSolid = solidOf(capMoving, capSouls)
  const shape = (points, each = []) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    // Each thing reads its own values: the buffer, the number of the input, how
    // many values, the length of one row and the place in it.
    for (const [buffer, at, size, stride, offset] of each) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset)
      gl.vertexAttribDivisor(at, 1)
    }
    return { vao, count: points.length / 3 }
  }
  const cubeShape = shape(faces, solid)
  const capShape = shape(capPoints, [...capSolid, [formed, 5, 3, 12, 0]])
  const stemShape = shape(stemPoints, [[stems, 1, 4, 32, 0], [stems, 2, 4, 32, 16], [capSouls, 3, 3, 12, 0]])
  // Two fields of grass: when a new one grows, the one before shrinks away.
  const fields = [0, 1].map(() => {
    const buffer = gl.createBuffer()
    return { buffer, shape: shape(bladePoints, [[buffer, 1, 4, 32, 0], [buffer, 2, 4, 32, 16]]), many: 0, born: 0, gone: null }
  })
  let field = 0
  const square = [-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]
  const haloShape = shape(square, solid), capHaloShape = shape(square, capSolid)
  const flatShape = shape([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1])
  const roomShape = shape([-1, -1, 0, 3, -1, 0, -1, 3, 0])

  // ── The water and what is under it ──────────────────────────────────────────

  const water = makeWater(gl, program, rainHead, roomShape, flatShape)
  const snow = makeSnow(gl, program, rainHead, roomShape, flatShape)
  const flatWater = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, flatWater)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))

  const below = (() => {
    const frame = gl.createFramebuffer(), depth = gl.createRenderbuffer()
    const it = { frame, texture: null, wide: 0, high: 0 }
    it.fits = (wide, high) => {
      if (it.wide === wide && it.high === high) return
      Object.assign(it, { wide, high })
      gl.deleteTexture(it.texture)
      it.texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, it.texture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, high)
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value)
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, wide, high)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, it.texture, 0)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    }
    return it
  })()

  // ── Camera ─────────────────────────────────────────────────────────────────

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

  /** Looks at the middle of the name, from just far enough to see all of it
   * between the words. `pitch` is 0 on the floor and a quarter of a turn above
   * it; `yaw` turns around the name. */
  let seen = null
  const camera = (size, aspect, passed = 0) => {
    const pitch = (params.tilt * Math.PI) / 180, yaw = (params.turn * Math.PI) / 180
    // `lens`: a small value is near and wide, a large one is far and orthogonal.
    const up = -0.06, f = params.lens, top = 0.5, foot = -0.56, side = 0.92
    const z = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
    const x = [Math.cos(yaw), 0, -Math.sin(yaw)], y = cross(z, x)
    const corners = [-1, 1].flatMap(i => [-1, 1].map(k => [(size.wide / 2) * i, 0.5, (size.deep / 2) * k]))
    const fits = far => corners.every(p => {
      const deep = far - dot(p, z), h = (dot(p, y) * f) / deep + up
      return deep > 1 && Math.abs((dot(p, x) * f) / aspect / deep) < side && h < top && h > foot
    })
    let near = 2, far = 8000
    for (let i = 0; i < 30; i++) { const middle = (near + far) / 2; if (fits(middle)) far = middle; else near = middle }
    // The eye can go farther than the distance that shows the whole name.
    far *= params.away
    // It moves softly to a new distance, as when the name comes. `passed` is 0
    // when the frame only reads the view.
    seen = seen === null ? far : passed > 0 ? seen + (far - seen) * (1 - Math.exp(-passed * 0.9)) : seen
    far = seen
    const eye = z.map(v => v * far)
    const front = Math.max(0.5, far * 0.1), end = far * 4, a = (end + front) / (front - end), b = (2 * end * front) / (front - end)
    const row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -dot(v, eye) * s]
    const X = row(x, f / aspect), Y = row(y, f), Z = row(z, 1), m = []
    for (let c = 0; c < 4; c++) m.push(X[c], Y[c] - up * Z[c], a * Z[c] + (c === 3 ? b : 0), -Z[c])
    return { eye, m, x, y, z, up, lens: [aspect / f, 1 / f] }
  }

  // ── The scene ──────────────────────────────────────────────────────────────

  const b3 = await Box3D()
  const gift = makeGift(gl, program, b3, new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]), water)
  const flashData = new Float32Array(flashesMost * 4)
  let scene = null
  // The time of the sky: it goes on from the page to the opening, so the rain
  // does not jump.
  let skyAge = 0

  /** The things of one kind: the cubes, or the mushrooms. `of` gives the number
   * of each one in the name. */
  const group = (at, of) => ({
    at, of, many: at.length,
    data: new Float32Array(at.length * 8),
    soul: new Float32Array(at.flatMap(() => [0, Math.random() * 400, Math.random()])),
    // Where each one is in the parts of the 8 shaders: it keeps its place.
    draw: at.map(Math.random),
    parts: '',
  })

  /** Opens a name: it grows on the floor. With no name, only the floor, the rain
   * and the grass. `what` is "mushrooms", "cubes" or "mix". */
  const opens = (name = '', { what = 'mushrooms', letters = 'small', after = 0 } = {}) => {
    scene?.world.ends()
    // The things write the name in capitals: they are easier to read.
    const at = name ? places(name.toLocaleUpperCase('fr'), letters) : []
    const seed = Math.floor(Math.random() * 1e6)
    // In the mix, each pixel is a mushroom or a cube, at random.
    const wild = at.map(() => what === 'mushrooms' || (what === 'mix' && Math.random() < params.mix))
    const pick = side => at.flatMap((_, i) => (wild[i] === side ? [i] : []))
    const xs = at.map(([x]) => x), zs = at.map(([, z]) => z)
    // With no name, the eye sees the gift and the floor around it.
    const size = at.length > 0 ? { wide: Math.max(...xs) - Math.min(...xs) + 1, deep: Math.max(...zs) - Math.min(...zs) + 1 } : { wide: 12, deep: 6 }
    const finger = hand(params)
    const block = group(pick(false).map(i => at[i]), pick(false)), caps = group(pick(true).map(i => at[i]), pick(true))
    scene = {
      world: world(b3, at, wild, seed, params, finger),
      finger,
      block, caps,
      stems: new Float32Array(caps.many * 8),
      at, seed,
      size,
      // The age goes on from the opening, with no jump. The things start to
      // grow at the age `wait`. A mushroom near the places where the spores fell
      // starts sooner: `heat` adds up the spores near each thing, and `born` is
      // the age when it started, if it did before `wait`.
      age: 0,
      wait: after,
      heat: new Float32Array(at.length),
      born: new Float32Array(at.length).fill(Infinity),
      stopped: false,
      parts: '',
    }
    // The grass grows around the mushrooms, and alone on the empty floor. With
    // no grass, the grass before shrinks away.
    // The swap waits until the things start to grow.
    if (caps.many === 0 && at.length > 0) fields[field].gone ??= skyAge + after
    if (caps.many > 0 || at.length === 0) {
      const green = grass(seed, at, size)
      fields[field].gone ??= skyAge + after
      field = 1 - field
      Object.assign(fields[field], { many: Math.min(most, green.length / 8), born: skyAge + after, gone: null })
      gl.bindBuffer(gl.ARRAY_BUFFER, fields[field].buffer)
      gl.bufferData(gl.ARRAY_BUFFER, green, gl.STATIC_DRAW)
    }
    if (caps.many > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, formed)
      gl.bufferData(gl.ARRAY_BUFFER, scene.world.mushrooms.forms, gl.STATIC_DRAW)
    }
  }

  /** Gives each thing its shader, by the parts of the panel. */
  const shares = () => {
    const parts = kinds.map((_, i) => params[`part${i}`])
    const all = parts.reduce((a, b) => a + b)
    for (const [one, buffer] of [[scene.block, souls], [scene.caps, capSouls]]) {
      if (one.parts === parts.join()) continue
      one.parts = parts.join()
      one.draw.forEach((draw, i) => {
        let left = draw * all, kind = 0
        while (kind < kinds.length - 1 && left >= parts[kind]) left -= parts[kind++]
        one.soul[i * 3] = kind
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, one.soul, gl.STATIC_DRAW)
    }
  }

  const growing = ['there', 'byWind', 'gust', 'growPatch', 'lateness', 'unequal']

  /** How the things grow, made again when a parameter of it changes. */
  const sized = scene => {
    const asked = growing.map(name => params[name]).join()
    if (scene.asked !== asked) {
      scene.asked = asked
      scene.growth = growth(scene.seed, scene.at, params)
    }
  }

  /** A spore touched the water: the things near it get warmer. One that is
   * warm enough starts to grow now, before the others. */
  const heats = ([x, z]) => {
    if (!scene || scene.age >= scene.wait) return
    scene.at.forEach(([px, pz], i) => {
      if (scene.born[i] < Infinity) return
      scene.heat[i] += Math.exp(-((px - x) ** 2 + (pz - z) ** 2) / (2 * params.sporeReach ** 2))
      if (scene.heat[i] >= params.sporeHeat) scene.born[i] = scene.age
    })
  }
  /** The age of a thing in its growth: from its own start. */
  const own = (scene, i) => scene.age - Math.min(scene.born[i], scene.wait)

  /** The cubes grow on the floor, from a point to their full size. */
  const grows = scene =>
    scene.block.at.forEach(([x, z], i) => {
      const { block, growth } = scene
      const size = growth(block.of[i], own(scene, block.of[i]))
      block.data.set([x, half * size, z, 0, 0, 0, 1, size], i * 8)
    })

  /** The place on the floor under a point of the screen, at the height of the
   * middle of a cube, and the way of the eye along the floor. */
  const under = event => {
    const box = canvas.getBoundingClientRect(), view = camera(scene.size, box.width / box.height)
    const h = ((event.clientX - box.left) / box.width) * 2 - 1, v = 1 - ((event.clientY - box.top) / box.height) * 2
    const ray = view.x.map((x, k) => x * h * view.lens[0] + view.y[k] * (v - view.up) * view.lens[1] - view.z[k])
    if (ray[1] > -1e-3) return null
    const far = (half - view.eye[1]) / ray[1], yaw = (params.turn * Math.PI) / 180
    return { x: view.eye[0] + ray[0] * far, z: view.eye[2] + ray[2] * far, way: [-Math.sin(yaw), -Math.cos(yaw)] }
  }

  // A click or a tap makes a tornado, which follows the pointer and grows while
  // it stays down. Two fingers, or two fingers on a trackpad, turn and tilt the
  // view; a pinch moves the eye. The cubes that grow do not feel it yet.
  const held = new Map()
  let tapped = { time: -1e9, x: 0, y: 0 }
  const backs = () => ['turn', 'tilt', 'away'].forEach(resets)
  if (hands) {
    canvas.addEventListener('pointerdown', event => {
      canvas.setPointerCapture(event.pointerId)
      const place = under(event), touch = event.pointerType !== 'mouse', alone = held.size === 0
      held.set(event.pointerId, { at: [event.clientX, event.clientY], touch })
      // With a second finger, the tornado stops, and the two fingers move the view.
      if (!alone) return scene.finger.ends()
      if (place) scene.finger.starts(place.x, place.z)
      // A double tap puts the view back.
      if (touch && event.timeStamp - tapped.time < 320 && Math.hypot(event.clientX - tapped.x, event.clientY - tapped.y) < 40) backs()
      if (touch) tapped = { time: event.timeStamp, x: event.clientX, y: event.clientY }
    }, { signal })
    canvas.addEventListener('pointermove', event => {
      const hold = held.get(event.pointerId)
      if (!hold) return
      if (held.size === 1) {
        const place = under(event)
        if (place) scene.finger.moves(place.x, place.z)
        return
      }
      if (held.size !== 2) return
      const [one, two] = [...held.values()]
      const middle = () => [(one.at[0] + two.at[0]) / 2, (one.at[1] + two.at[1]) / 2]
      const apart = () => Math.hypot(one.at[0] - two.at[0], one.at[1] - two.at[1])
      const was = middle(), far = apart()
      hold.at = [event.clientX, event.clientY]
      const is = middle()
      sets('turn', params.turn - (is[0] - was[0]) * 0.3)
      sets('tilt', params.tilt + (is[1] - was[1]) * 0.25)
      if (far > 20) sets('away', params.away * (far / Math.max(apart(), 20)))
    }, { signal })
    for (const end of ['pointerup', 'pointercancel']) {
      canvas.addEventListener(end, event => {
        held.delete(event.pointerId)
        if (held.size === 0) scene.finger.ends()
      }, { signal })
    }
    canvas.addEventListener('wheel', event => {
      event.preventDefault()
      // A pinch on a trackpad is a wheel with the control key. Two fingers that
      // slide on it, or a wheel, turn and tilt the view.
      if (event.ctrlKey) return sets('away', params.away * Math.exp(event.deltaY * 0.01))
      sets('turn', params.turn + event.deltaX * 0.15)
      sets('tilt', params.tilt - event.deltaY * 0.12)
    }, { passive: false, signal })
    canvas.addEventListener('dblclick', backs, { signal })
  }

  // ── The picture ────────────────────────────────────────────────────────────

  gl.enable(gl.CULL_FACE)
  let before = performance.now(), time = 0, maskTime = 0, drifted = 0, fps = 60
  const times = new Float32Array(kinds.length)
  const spots = new Float32Array(pokes * 4), ways = new Float32Array(pokes * 4)
  const frame = now => {
    if (!running) return
    // A hidden page gives no frame: its time stops, and goes on from here.
    const step = Math.max(1e-3, (now - before) / 1000), passed = Math.min(0.1, step)
    before = now
    time += passed * 0.8
    // Added up, so that a change of speed makes no jump.
    for (let i = 0; i < times.length; i++) times[i] += passed * params.speed * params[`speed${i}`]
    maskTime += passed * params.speed * params.maskSpeed
    drifted = (drifted + passed * params.drift) % 1
    shares()
    scene.age += passed
    skyAge += passed
    gift.passes(passed, scene.world.along, skyAge)
    for (const hit of gift.takes()) heats(hit)
    const young = scene.age < scene.wait + params.there
    if (young) sized(scene)
    if (!scene.stopped) {
      const { caps, growth } = scene
      try { scene.world.passes(passed * (young ? 1 : pace()), young ? i => growth(caps.of[i], own(scene, caps.of[i])) : null) } catch (error) { scene.stopped = true; console.error('the engine stopped', error) }
      if (young) grows(scene)
      else scene.world.cubes.fills(scene.block.data)
      scene.world.mushrooms.fills(caps.data, scene.stems)
    }
    const clock = Math.floor(scene.world.time())
    // The frames in a second, to check the speed on a telephone.
    fps = fps * 0.95 + 0.05 / step
    each({ time: clock, weight: scene.world.weight(), fps, there: !young && scene.at.length > 0 })

    const ratio = Math.min(2, devicePixelRatio), width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio)
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    const aspect = width / height, view = camera(scene.size, aspect, passed)
    // The rain becomes weaker when the cubes are there, by the same part in each
    // second, down to what stays. The floor dries with it, but more slowly.
    const comes = Math.min(1, skyAge / 0.8)
    const gone = Math.max(0, scene.age - scene.wait - params.there) / params.rainFade
    // After the opening of a name, the rain becomes snow, slowly: some drops are
    // flakes, then more, then all. On the empty floor, it rains.
    const weather = sky()
    const turns = scene.at.length > 0 ? Math.min(1, Math.max(0, (scene.age - scene.wait - params.snowAt) / params.snowTakes)) : 0
    const cold = weather === 'snow' ? 1 : weather === 'rain' ? 0 : turns * turns * (3 - 2 * turns)
    const pours = comes * (params.rainLast + (1 - params.rainLast) * Math.exp(-2.5 * gone))
    const damp = params.rain + params.snow > 0 ? Math.sqrt(pours) : 0
    const shine = Math.min(1, params.mirror + params.wet * damp)

    const draws = (what, program, many, mirror = 0) => {
      if (many === 0) return
      gl.useProgram(program.p)
      gl.uniform1f(program.at('uWide'), params.capWide)
      gl.uniform1f(program.at('uSpots'), params.spots)
      gl.uniform1f(program.at('uGills'), params.gills)
      gl.bindVertexArray(what.vao)
      gl.uniformMatrix4fv(program.at('uView'), false, view.m)
      gl.uniform3fv(program.at('uEye'), view.eye)
      gl.uniform1f(program.at('uT'), time)
      gl.uniform1fv(program.at('uTimes'), times)
      gl.uniform1fv(program.at('uZooms'), kinds.map((_, i) => params.zoom * params[`zoom${i}`]))
      gl.uniform3f(program.at('uColor'), params.warp, params.range, params.hue + drifted)
      gl.uniform2f(program.at('uMask'), params.maskZoom, params.maskSoft)
      gl.uniform1f(program.at('uMaskT'), maskTime)
      gl.uniform1f(program.at('uVivid'), params.vivid)
      gl.uniform1f(program.at('uLight'), params.light)
      gl.uniform1f(program.at('uLine'), params.line)
      gl.uniform1f(program.at('uLineLight'), params.lineLight)
      gl.uniform1f(program.at('uGlow'), params.glow)
      gl.uniform1f(program.at('uMirror'), mirror)
      gl.uniform1f(program.at('uHalf'), half)
      gl.uniform1f(program.at('uDark'), params.dark)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, what.count, many)
    }
    const reach = Math.max(30, scene.size.wide * 1.1, scene.size.deep * 1.6)
    const falls = [
      { snows: false, now: pours * (1 - cold), many: Math.round(params.rain * 2400), strength: params.hit },
      { snows: true, now: pours * cold, many: Math.round(params.snow * 3000), strength: params.hit * params.snowHit },
    ].filter(({ now, many }) => now > 0 && many > 0)
    const rains = (program, age, { snows, now } = { snows: false, now: 0 }) => {
      const [x, z] = scene.world.along, push = params.slant
      gl.uniformMatrix4fv(program.at('uView'), false, view.m)
      gl.uniform3f(program.at('uAlong'), x * push, 0, z * push)
      gl.uniform2f(program.at('uPixel'), 2 / width, 2 / height)
      gl.uniform2f(program.at('uArea'), reach * 0.97, reach * 0.97)
      if (snows) gl.uniform4f(program.at('uRain'), params.snowSpeed, 0, params.flake, params.snowLight)
      else gl.uniform4f(program.at('uRain'), params.rainSpeed, params.rainLong, params.rainWide * ratio * 0.5, params.rainLight)
      gl.uniform1f(program.at('uStay'), snows ? params.melt : 0.55)
      gl.uniform3f(program.at('uFlutter'), params.flutter, params.flutterTime, params.snowSlant)
      gl.uniform3fv(program.at('uEye'), view.eye)
      gl.uniform2f(program.at('uSnow'), params.snowSizes, params.snowSoft)
      const storm = scene.finger.now()
      gl.uniform4f(program.at('uStorm'), storm?.x ?? 0, storm?.z ?? 0, storm?.wide ?? 1, storm ? params.stormSnow * storm.strong : 0)
      gl.uniform2f(program.at('uStormTurn'), storm ? params.stormSnow * storm.spun : 0, storm?.left ?? 0)
      gl.uniform1f(program.at('uAge'), age)
      gl.uniform4fv(program.at('uWavesX'), scene.world.shared[0])
      gl.uniform4fv(program.at('uWavesZ'), scene.world.shared[1])
      gl.uniform3f(program.at('uSway'), params.sway, params.swayPatch, params.swayTime)
      gl.uniform1f(program.at('uNow'), now)
    }
    /** The things that write the name: the cubes, the mushrooms and the grass. */
    const all = (mirror = 0) => {
      draws(cubeShape, cubeProgram, scene.block.many, mirror)
      draws(stemShape, stemProgram, scene.caps.many, mirror)
      draws(capShape, capProgram, scene.caps.many, mirror)
      if (params.grass === 0) return
      gl.disable(gl.CULL_FACE)
      gl.useProgram(bladeProgram.p)
      rains(bladeProgram, skyAge)
      gl.uniform4f(bladeProgram.at('uGrass'), params.grassHigh, params.grassWide, params.grassBend, params.there)
      gl.uniform1f(bladeProgram.at('uGrassLight'), params.grassLight)
      gl.uniform1f(bladeProgram.at('uFar'), Math.max(scene.size.wide, scene.size.deep * 1.6) * 0.8)
      gl.uniform1f(bladeProgram.at('uMirror'), mirror)
      scene.finger.fills(spots, ways)
      gl.uniform4fv(bladeProgram.at('uSpots'), spots)
      gl.uniform4fv(bladeProgram.at('uWays'), ways)
      for (const { shape, many, born, gone } of fields) {
        const left = gone === null ? 1 : Math.min(1, Math.max(0, 1 - (skyAge - gone) / 6))
        if (many === 0 || left === 0) continue
        gl.uniform2f(bladeProgram.at('uGrow'), skyAge - born, left)
        gl.bindVertexArray(shape.vao)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, shape.count, Math.round(params.grass * many))
      }
      gl.enable(gl.CULL_FACE)
    }
    water?.passes(passed, skyAge, params, reach, falls.map(fall => ({ ...fall, sets: (program, age) => rains(program, age, fall) })))

    // The cubes under the floor, in a picture of their own.
    gl.bindBuffer(gl.ARRAY_BUFFER, moving)
    gl.bufferData(gl.ARRAY_BUFFER, scene.block.data, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, capMoving)
    gl.bufferData(gl.ARRAY_BUFFER, scene.caps.data, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, stems)
    gl.bufferData(gl.ARRAY_BUFFER, scene.stems, gl.DYNAMIC_DRAW)
    below.fits(width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, below.frame)
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (shine > 0) {
      gl.enable(gl.DEPTH_TEST)
      gl.frontFace(gl.CW)
      all(1)
      gl.disable(gl.CULL_FACE)
      gift.draws(view, 1)
      gl.enable(gl.CULL_FACE)
      gl.frontFace(gl.CCW)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    gl.clear(gl.DEPTH_BUFFER_BIT)

    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(roomProgram.p)
    gl.bindVertexArray(roomShape.vao)
    for (const [name, v] of [['uEye', view.eye], ['uX', view.x], ['uY', view.y], ['uZ', view.z]]) gl.uniform3fv(roomProgram.at(name), v)
    gl.uniform2fv(roomProgram.at('uLens'), view.lens)
    gl.uniform1f(roomProgram.at('uUp'), view.up)
    gl.uniform1f(roomProgram.at('uFloor'), params.floor)
    gl.uniform1f(roomProgram.at('uReach'), Math.max(scene.size.wide, scene.size.deep * 1.6) * 0.8)
    gl.uniform3f(roomProgram.at('uGrid'), params.gridGap, params.gridWidth, params.gridLight)
    gl.uniform4f(roomProgram.at('uWave'), reach, params.bend, params.bendLines, params.waveLight)
    gl.uniform1f(roomProgram.at('uShine'), shine)
    gift.fills(flashData, skyAge)
    gl.uniform4fv(roomProgram.at('uFlashes'), flashData)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, water ? water.texture() : flatWater)
    gl.uniform1i(roomProgram.at('uWater'), 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, below.texture)
    gl.uniform1i(roomProgram.at('uBelow'), 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    draws(haloShape, haloProgram, scene.block.many)
    draws(capHaloShape, haloProgram, scene.caps.many)
    gl.disable(gl.BLEND)
    gl.enable(gl.DEPTH_TEST)
    all()
    gl.disable(gl.CULL_FACE)
    gift.draws(view)
    gl.enable(gl.CULL_FACE)

    // The spores: light, as the rain.
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.depthMask(false)
    gl.disable(gl.CULL_FACE)
    gift.drawsSpores(view)
    gl.enable(gl.CULL_FACE)
    gl.depthMask(true)
    gl.disable(gl.BLEND)

    if (falls.length > 0) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.depthMask(false)
      gl.disable(gl.CULL_FACE)
      for (const fall of falls) {
        if (fall.snows) {
          snow.draws(fall.many, program => rains(program, skyAge, fall), width, height)
          continue
        }
        gl.useProgram(dropProgram.p)
        gl.bindVertexArray(flatShape.vao)
        rains(dropProgram, skyAge, fall)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, flatShape.count, fall.many)
      }
      gl.enable(gl.CULL_FACE)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
    }
    requestAnimationFrame(frame)
  }
  opens()
  requestAnimationFrame(frame)
  return {
    opens,
    /** The gift in 3D: `shows()` the closed box, `opens(onOpened, onLanded)`,
     * `hides()`. */
    gift: { shows: gift.shows, opens: gift.opens, hides: gift.hides },
    /** The things of the name start to grow `after` seconds from now, if they
     * have not started yet. */
    starts: after => {
      if (scene) scene.wait = Math.min(scene.wait, scene.age + after)
    },
    /** The scene now, for a test in the console. */
    scene: () => scene,
    /** Stops the picture and the engine, and gives the graphics card back. */
    ends: () => {
      running = false
      listens.abort()
      scene?.world.ends()
      gift.ends()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
