// The picture of a mushroom: a cap and a stem, each made by the turn of a line
// around an axis. The vertex shader makes the form, so it can open as it grows.

const turns = 22, over = 8, under = 3, tall = 5

/** For each point: its angle, its place on the line, and its side: 1 above the
 * cap and -1 under it. The line goes from the top to the edge, 0 to 1, and from
 * the edge to the stem, 1 to 2. */
const ring = (points, from, to, side, flips) => {
  for (let i = 0; i < turns; i++) {
    const a = (i / turns) * 2 * Math.PI, b = ((i + 1) / turns) * 2 * Math.PI
    const one = [a, from, side], two = [b, from, side], three = [b, to, side], four = [a, to, side]
    if (flips) points.push(...one, ...three, ...two, ...one, ...four, ...three)
    else points.push(...one, ...two, ...three, ...one, ...three, ...four)
  }
}
export const capPoints = (() => {
  const points = []
  for (let i = 0; i < over; i++) ring(points, i / over, (i + 1) / over, 1)
  for (let i = 0; i < under; i++) ring(points, 1 + i / under, 1 + (i + 1) / under, -1)
  return points
})()
export const stemPoints = (() => {
  const points = []
  for (let i = 0; i < tall; i++) ring(points, i / tall, (i + 1) / tall, 1, true)
  return points
})()

export const capVertex = cubeIn => `#version 300 es
precision highp float;
${cubeIn}
// The width, the height, and how pointed the cap is, from 0 to 1.
layout(location = 5) in vec3 iForm;
uniform vec3 uEye;
uniform float uMirror, uWide;
out vec3 vP, vRay, vN;
out vec2 vLine;
out float vDeep;
flat out vec3 vSoul;
flat out float vSide;
// The line of the cap: its distance from the axis and its height. A young cap
// is narrow and high, as an egg. Then it opens. A pointed cap is a dome that
// becomes a cone with a point.
vec2 line(float v, float open) {
  float wide = iForm.x * uWide * mix(.42, 1., open), high = iForm.y * mix(1.35, 1., open);
  if (v <= 1.) {
    float a = v * 1.5708, dome = pow(max(cos(a), 0.), .85), point = pow(max(1. - sin(a), 0.), .8);
    return vec2(wide * sin(a), high * mix(dome, point, iForm.z * open));
  }
  return vec2(wide * mix(1., .12, v - 1.), high * .3 * sin((v - 1.) * 1.5708));
}
void main() {
  float open = smoothstep(.45, 1., iSize), big = smoothstep(.02, .6, iSize);
  vec2 here = line(at.y, open) * big;
  float low = at.z > 0. ? 0. : 1.;
  vec2 d = line(min(at.y + .02, low + .999), open) - line(max(at.y - .02, low + .001), open);
  vec2 n = normalize(vec2(-d.y, d.x) + vec2(0., 1e-6 * at.z));
  vec2 turn = vec2(cos(at.x), sin(at.x));
  vec3 local = vec3(here.x * turn.x, here.y, here.x * turn.y);
  vec3 w = iAt + turned(iTurn, local);
  vP = vec3(local.x / iForm.x, local.y / iForm.y * 2. - 1., local.z / iForm.x) / max(big, .001);
  vN = turned(iTurn, vec3(n.x * turn.x, n.y, n.x * turn.y));
  vRay = w - uEye * vec3(1., mix(1., -1., uMirror), 1.);
  vLine = at.xy;
  vSide = at.z;
  vSoul = iSoul;
  vDeep = w.y;
  if (uMirror > .5) w.y = -w.y;
  gl_Position = iSize < .02 ? vec4(9., 9., 9., 1.) : uView * vec4(w, 1.);
}`

export const capFragment = (glsl, body) => `#version 300 es
precision highp float;
in vec3 vP, vRay, vN;
in vec2 vLine;
in float vDeep;
flat in vec3 vSoul;
flat in float vSide;
uniform float uLine, uLineLight, uMirror, uSpots, uGills;
out vec4 color;
${glsl}${body}
vec3 own(float i) { return fract(sin(vec3(i * 12.99, i * 39.35, i * 73.16) + vSoul.y * vec3(1.7, 2.3, 3.1)) * 43758.5453); }
void main() {
  vec3 n = normalize(vN), rd = normalize(vRay);
  sets();
  int kind = int(vSoul.x + .5);
  float t = uTimes[kind] + vSoul.y;
  vec3 bright = mix(pal(t * .03 + vSoul.z), vec3(1.), .22 * (1. - uDark)) * mix(1., .62, uDark) * uLineLight;
  float facing = abs(dot(n, rd));
  vec3 c;
  if (vSide > 0.) {
    c = soul(kind, clamp(vP, -1., 1.), rd, vSoul.y) * (.62 + .42 * max(n.y, 0.) + .06 * n.x);
    // The white points of a fly agaric, in the color of the edge.
    vec2 p = vP.xz;
    float px = max(fwidth(p.x), fwidth(p.y)), spots = 0.;
    for (int i = 0; i < 8; i++) {
      vec3 o = own(float(i));
      float far = i == 0 ? .12 * o.y : .3 + .55 * sqrt(o.y), a = (float(i) + .7 * o.x) * .8976;
      float big = (.06 + .09 * o.z) * (1.15 - .5 * far);
      spots = max(spots, 1. - smoothstep(big - px, big + px, length(p - far * vec2(cos(a), sin(a)))));
    }
    c = mix(c, bright * 1.05, spots * uSpots);
    // The edge of the cap, as the lines of a cube.
    float wide = max(uLine * 1.7, fwidth(vLine.y) * .7), soft = fwidth(vLine.y);
    c = mix(c, bright, smoothstep(1. - wide - soft, 1. - wide + soft * .5, vLine.y) * .9 * min(1., uLine / .045));
    c += bright * (.5 * pow(1. - facing, 3.) + .10 * exp(-(1. - vLine.y) * 5.));
  } else {
    // The gills give light: the stem and the floor get it.
    float k = vLine.x * 30. / 6.2832, thin = abs(fract(k) - .5) * 2.;
    thin = mix(thin, .5, smoothstep(.3, .8, fwidth(k)));
    c = bright * (.18 + .75 * thin * thin) * uGills * (1.25 - .7 * (vLine.y - 1.));
  }
  color = vec4(c, mix(1., exp(-max(vDeep, 0.) * 1.1), uMirror));
}`

export const stemVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
layout(location = 1) in vec4 iPlace;
layout(location = 2) in vec4 iStem;
layout(location = 3) in vec3 iSoul;
uniform mat4 uView;
uniform vec3 uEye;
uniform float uMirror;
out vec3 vN, vRay;
out float vUp, vDeep;
flat out vec3 vSoul;
flat out float vLives;
void main() {
  float u = at.y, high = iStem.x, sinks = .4 * dot(iPlace.zw, iPlace.zw) / max(high, .05);
  vec3 way = normalize(vec3(2. * iPlace.zw * u, max(high - 2. * sinks * u, .01)).xzy);
  vec3 x = normalize(cross(way, vec3(0., 0., 1.))), z = cross(x, way);
  // Wide at the foot, thin under the cap. A stem with no cap has a point.
  float wide = iStem.y * (1.35 - .75 * u + .25 * u * u) * (iStem.z > 0. ? 1. : sqrt(max(1. - u * u, 0.)));
  vec3 n = x * cos(at.x) + z * sin(at.x);
  vec3 w = vec3(iPlace.x + iPlace.z * u * u, high * u - sinks * u * u + iStem.z * u, iPlace.y + iPlace.w * u * u) + n * wide;
  vN = n;
  vRay = w - uEye * vec3(1., mix(1., -1., uMirror), 1.);
  vUp = u;
  vDeep = w.y;
  vSoul = iSoul;
  vLives = iStem.w;
  if (uMirror > .5) w.y = -w.y;
  gl_Position = high < .01 ? vec4(9., 9., 9., 1.) : uView * vec4(w, 1.);
}`
export const stemFragment = (glsl, body) => `#version 300 es
precision highp float;
in vec3 vN, vRay;
in float vUp, vDeep;
flat in vec3 vSoul;
flat in float vLives;
uniform float uMirror, uLineLight, uGills;
out vec4 color;
${glsl}${body}
void main() {
  sets();
  int kind = int(vSoul.x + .5);
  vec3 bright = pal((uTimes[kind] + vSoul.y) * .03 + vSoul.z) * mix(1., .62, uDark) * uLineLight;
  float facing = abs(dot(normalize(vN), normalize(vRay)));
  vec3 c = vec3(.17, .13, .27) * (.6 + .4 * vUp) + bright * uGills * (.10 + .5 * vUp * vUp);
  c += bright * .45 * pow(1. - facing, 2.5);
  color = vec4(c * (.25 + .75 * vLives), mix(1., exp(-max(vDeep, 0.) * 1.1), uMirror));
}`
