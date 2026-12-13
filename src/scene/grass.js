// The grass around the name. A blade has a place that does not change: only the
// wind bends it, on the graphics card. No blade stands on a letter, and the ones
// near a letter are short, so that the name stays easy to read.

import { pokes } from './hand.js'
import { dice, field } from './wind.js'

export const most = 7000

/** For each blade: its place, its height and its side; then its own time, its
 * width, its color and its start. The order is random, so that a part of the
 * list is a thinner grass. */
export const grass = (seed, places, size) => {
  const roll = dice(seed + 99), tufts = field(roll), blades = []
  const wide = size.wide / 2 + 9, deep = size.deep / 2 + 8
  for (let tries = 0; tries < most * 30 && blades.length < most * 8; tries++) {
    const x = (roll() * 2 - 1) * wide, z = (roll() * 2 - 1) * deep
    // With no name, the grass grows all over the floor.
    let near = places.length > 0 ? Infinity : 6.25
    for (const [px, pz] of places) near = Math.min(near, (x - px) ** 2 + (z - pz) ** 2)
    near = Math.sqrt(near)
    if (near < 0.8) continue
    // Between the letters there is little, and far away it goes out.
    const likes = Math.min(1, Math.max(0.06, (near - 1) / 2)) * Math.exp(-(((near - 2.5) / 4.5) ** 2))
    const thick = Math.min(1, Math.max(0, 0.35 + 0.75 * tufts(x / 2.2, z / 2.2, 0)))
    if (roll() > likes * thick) continue
    const high = Math.min(near * 0.8, 0.6 + 1.1 * roll() * (0.5 + thick))
    blades.push(x, z, high, roll() * 2 * Math.PI, roll(), 0.7 + 0.6 * roll(), tufts(x / 9, z / 9, 5) * 0.12 + roll() * 0.08, roll())
  }
  return new Float32Array(blades)
}

const steps = 4
export const bladePoints = (() => {
  const points = []
  for (let i = 0; i < steps; i++) {
    const a = i / steps, b = (i + 1) / steps
    points.push(-1, a, 0, 1, a, 0, 1, b, 0)
    if (i < steps - 1) points.push(-1, a, 0, 1, b, 0, -1, b, 0)
  }
  return points
})()

export const bladeVertex = rainHead => `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
layout(location = 1) in vec4 iPlace;
layout(location = 2) in vec4 iOwn;
${rainHead}
// The height, the width, the bend and the time when all of it is there.
uniform vec4 uGrass;
uniform float uMirror, uFar;
// The seconds since this grass began to grow, and what is left of it, from 1
// to 0, when a new grass takes its place.
uniform vec2 uGrow;
// The tornado: its eye, how much the blades bend and how much they turn; then a
// way that turns, how much the blades go out from the eye, and its size.
uniform vec4 uSpots[${pokes}], uWays[${pokes}];
out float vUp, vHue, vDeep, vFar;
void main() {
  float grown = smoothstep(iOwn.w * .55, .55 + .45 * iOwn.x, uGrow.x / uGrass.w) * uGrow.y;
  float high = iPlace.z * uGrass.x * grown, u = at.y;
  vec2 side = vec2(cos(iPlace.w), sin(iPlace.w));
  vec2 wind = leans(iPlace.xy) + .12 * sin(uAge * (2.5 + 2. * iOwn.x) + iOwn.x * 40.) * uAlong.xz;
  for (int i = 0; i < ${pokes}; i++) {
    if (uSpots[i].z == 0.) continue;
    // The tornado: the blades turn around its eye, a little in, and whip.
    vec2 d = (iPlace.xy - uSpots[i].xy) / uWays[i].w;
    float u = length(d);
    wind += normalize(d * uWays[i].z + vec2(-d.y, d.x) * uSpots[i].w + uWays[i].xy * .3 + 1e-5) * uSpots[i].z * u * exp((1. - u * u) * .5);
  }
  vec2 bend = (wind * uGrass.z + vec2(-side.y, side.x) * .35) * high;
  bend *= min(1., .9 * high / max(length(bend), 1e-4));
  float wide = .045 * uGrass.y * iOwn.y * grown * (1. - u * u);
  vec3 w = vec3(iPlace.xy + side * at.x * wide + bend * u * u, 0.).xzy;
  w.y = high * u - .4 * dot(bend, bend) / max(high, .05) * u * u;
  vUp = u;
  vHue = iOwn.z;
  vDeep = w.y;
  vFar = length(iPlace.xy) / uFar;
  if (uMirror > .5) w.y = -w.y;
  gl_Position = uView * vec4(w, 1.);
}`
export const bladeFragment = glsl => `#version 300 es
precision highp float;
in float vUp, vHue, vDeep, vFar;
uniform float uMirror, uGrassLight, uHue;
out vec4 color;
${glsl}
void main() {
  gSpread = 1.;
  // From cyan to violet, with little light: the name has the strong one.
  vec3 tip = mix(CYAN * .8, VIOLET, smoothstep(-.1, .22, vHue + .05));
  // The foot has the color of the floor, so that no blade is a black point.
  vec3 c = vec3(.095, .078, .145) + tip * (.10 * vUp + .55 * vUp * vUp * vUp) * uGrassLight * exp(-vFar * vFar * .8);
  color = vec4(c, mix(1., exp(-max(vDeep, 0.) * 1.1), uMirror));
}`
