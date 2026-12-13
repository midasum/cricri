// The snow. Real snow is not a perfect star: most flakes are clumps of many
// small broken crystals, soft and uneven. Some are balls of frost, some are
// broken stars, and some are needles. No two are the same, and their sizes are
// very different. A few points of each flake glint, as ice does.
//
// Each flake is drawn on one square that faces the eye, and the shader draws
// its form from its own numbers. It turns slowly, and it looks thinner when it
// rocks, as a flat thing does. A flake near the eye is out of focus. It falls,
// flutters, and the wind takes it farther than a drop. On the floor it melts.
//
// Where each flake is comes from its number and the time. One pass computes it
// for all flakes, into a texture of floats. A card that cannot draw floats
// computes it at each corner.
/** Flakes in one row of the texture: each flake takes two texels. */
const row = 64
export const most = 3000

// The place and the size of a flake; then its turn and its light, which is 0
// when it is not there.
const computes = rainHead => `
float gDrop;
#define DROP gDrop
${rainHead}
// The flutter: its size, its time, and how much more the wind takes a flake.
uniform vec3 uFlutter;
// The tornado: its eye, its size and its force; how far it turned, and what is
// left of it, 0 when there is none.
uniform vec4 uStorm;
uniform vec2 uStormTurn;
void flake(float id, out vec4 place, out vec4 turned) {
  gDrop = id;
  vec3 land; float fall, ring, shows;
  round_(land, fall, ring, shows);
  vec3 own = chance(id, -2.);
  vec2 lean = leans(land.xz) * uFlutter.z;
  float high = HIGH * (1. - min(fall, 1.)), settle = clamp((1. - fall) * 8., 0., 1.);
  float t = uAge * 6.2832 / uFlutter.y * (.7 + .6 * own.x);
  vec2 flutter = vec2(sin(t + own.y * 6.3), sin(t * .83 + own.z * 6.3)) * uFlutter.x * settle;
  vec3 c = land + vec3(-lean.x * high + flutter.x, max(high, .03), -lean.y * high + flutter.y);
  // It rocks with the flutter, and turns around its axis.
  vec3 angles = vec3(
    (.35 + .6 * own.z) * sin(t * .9 + own.x * 9.) * settle,
    uAge * (own.y - .5) * 2.4 + own.z * 6.3,
    (.35 + .6 * own.x) * sin(t * 1.1 + own.z * 7.) * settle);
  // The tornado takes the flakes that fall: they turn around its eye, faster
  // near it, and go in and up. The longer it lasts, the more they have turned.
  // When it calms down, they slowly go back to their own ways.
  if (uStormTurn.y > 0. && fall < 1.) {
    vec2 d = c.xz - uStorm.xy;
    float u = length(d) / uStorm.z, near = exp(-u * u * .35), grown = min(1., uStormTurn.x * .3);
    float a = .3 * uStormTurn.x * near / max(u, .3);
    d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d * (1. - .35 * near * grown);
    vec3 taken = vec3(uStorm.xy + d, c.y + uStorm.w * .2 * near * grown).xzy;
    c = mix(c, taken, uStormTurn.y);
  }
  float melts = 1. - clamp(ring, 0., 1.);
  place = vec4(c, uRain.z * (fall < 1. ? 1. : sqrt(melts)));
  turned = vec4(angles, shows * (fall < 1. ? 1. : melts));
}`

const reads = rainHead => `
${rainHead}
uniform sampler2D uState;
void flake(float id, out vec4 place, out vec4 turned) {
  int i = int(id);
  ivec2 at = ivec2((i % ${row}) * 2, i / ${row});
  place = texelFetch(uState, at, 0);
  turned = texelFetch(uState, at + ivec2(1, 0), 0);
}`

const stateVertex = `#version 300 es
layout(location = 0) in vec3 at;
void main() { gl_Position = vec4(at.xy, 0., 1.); }`
const stateFragment = rainHead => `#version 300 es
precision highp float;
${computes(rainHead)}
out vec4 color;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec4 place, turned;
  flake(float(at.y * ${row} + at.x / 2), place, turned);
  color = at.x % 2 == 0 ? place : turned;
}`

const flakeVertex = (rainHead, fetch) => `#version 300 es
precision highp float;
${fetch ? reads(rainHead) : computes(rainHead)}
layout(location = 0) in vec3 at;
// How different the sizes are, and how soft the flakes near the eye are.
uniform vec2 uSnow;
uniform vec3 uEye;
out vec2 vAt;
out float vLight, vSoft;
flat out vec3 vOwn, vMore;
flat out int vKind;
void main() {
  float id = float(gl_InstanceID);
  vec4 place, turned;
  flake(id, place, turned);
  vec3 own = chance(id, -2.), more = chance(id, -3.);
  // The kind: a clump, a ball of frost, a broken star or a needle.
  int kind = more.x < .6 ? 0 : more.x < .8 ? 1 : more.x < .9 ? 2 : 3;
  float size = place.w * exp((own.y - .5) * 2.6 * uSnow.x) * (kind == 1 ? .55 : kind == 3 ? .7 : 1.);
  vec4 c = uView * vec4(place.xyz, 1.);
  // Near the eye, out of focus: larger, softer and weaker.
  float soft = smoothstep(.5, .12, c.w / length(uEye)) * uSnow.y;
  vec3 right = normalize(vec3(uView[0][0], uView[1][0], uView[2][0]));
  vec3 up = normalize(vec3(uView[0][1], uView[1][1], uView[2][1]));
  // It turns on the screen, and gets thinner when it rocks.
  float a = turned.y, thin = kind == 1 ? 1. : .45 + .55 * abs(cos(turned.x * 1.6));
  vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * vec2(at.x, at.z * thin) * (1. + soft * 1.5);
  vAt = at.xz * (1. + soft * 1.5);
  vSoft = soft;
  vOwn = own;
  vMore = more;
  vKind = kind;
  vLight = turned.w / (1. + soft * 3.);
  bool hidden = turned.w <= 0. || c.w < 1. + 4. * size;
  gl_Position = hidden ? vec4(9., 9., 9., 1.) : uView * vec4(place.xyz + (right * p.x + up * p.y) * size, 1.);
}`

const flakeFragment = `#version 300 es
precision highp float;
in vec2 vAt;
in float vLight, vSoft;
flat in vec3 vOwn, vMore;
flat in int vKind;
uniform vec4 uRain;
uniform float uAge;
out vec4 color;
float hash(float n) { return fract(sin(n * 12.9898 + vOwn.x * 78.23 + vMore.y * 37.7) * 43758.5453); }
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.));
}
// A grain of frost: small bumps that make an edge uneven.
float dot2(vec2 i) { return fract(sin(dot(i, vec2(127.1, 311.7)) + vOwn.x * 91.3 + vMore.z * 47.1) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(dot2(i), dot2(i + vec2(1., 0.)), u.x), mix(dot2(i + vec2(0., 1.)), dot2(i + 1.), u.x), u.y) * 2. - 1.;
}
float grain(vec2 p) { return noise(p * 7.) * .65 + noise(p * 17. + 3.1) * .35; }
void main() {
  vec2 p = vAt;
  float r = length(p), d = 9., body = 0.;
  if (vKind == 0) {
    // A clump: a soft core of frost, many short broken crystals, and grains.
    body = exp(-r * r * 6.) * (.55 + .3 * grain(p * 1.3));
    for (int i = 0; i < 22; i++) {
      float f = float(i);
      float a = hash(f) * 6.283, far = .58 * pow(hash(f + 20.), .8), turn = hash(f + 40.) * 6.283;
      vec2 c = far * vec2(cos(a), sin(a)), way = vec2(cos(turn), sin(turn)) * (.04 + .13 * hash(f + 60.));
      d = min(d, segment(p, c - way, c + way) - .02 - .025 * hash(f + 80.));
      // Some pieces are small stars of three sticks.
      if (hash(f + 100.) > .55) {
        vec2 side = vec2(-way.y, way.x) * .8;
        d = min(d, segment(p, c - side, c + side) - .018);
      }
      // Grains of frost on it.
      vec2 g = c + (vec2(hash(f + 120.), hash(f + 140.)) - .5) * .25;
      body = max(body, exp(-dot(p - g, p - g) * 700.) * .9);
    }
  } else if (vKind == 1) {
    // A ball of frost: lumpy, soft, almost opaque.
    float a = atan(p.y, p.x);
    float edge = .62 + .06 * sin(a * 5. + vOwn.x * 6.) + .05 * sin(a * 9. + vOwn.z * 6.) + .03 * grain(p * 2.);
    body = smoothstep(edge, edge - .25, r) * (.75 + .25 * grain(p * 1.7)) * (1.1 - .5 * r);
  } else if (vKind == 2) {
    // A broken star: six arms of different lengths, with frost.
    float sector = 1.0472, a = atan(p.y, p.x), arm = floor((a + sector * .5) / sector);
    float len = .35 + .6 * hash(arm + 7.), at = mod(a + sector * .5, sector) - sector * .5;
    vec2 q = r * vec2(cos(at), abs(sin(at)));
    d = segment(q, vec2(0.), vec2(len, 0.)) - .04;
    float b = (.3 + .3 * hash(arm + 13.)) * len;
    d = min(d, segment(q, vec2(b, 0.), vec2(b, 0.) + vec2(.5, .866) * (.1 + .2 * hash(arm + 17.)) * len) - .03);
    d += .02 * grain(p * 1.5);
    body = exp(-r * r * 30.) * .5;
  } else {
    // A needle, alone or in a cross.
    d = segment(p, vec2(-.85, 0.), vec2(.85, 0.)) - .05;
    if (vOwn.z > .55) d = min(d, segment(p, vec2(-.3, -.5), vec2(.3, .5)) - .045);
  }
  float edge = fwidth(d) + vSoft * .35 + .02;
  float solid = 1. - smoothstep(-edge, edge, d);
  float light = max(solid * .8, body) * smoothstep(1., .75, r);
  // A few points glint for a moment, as ice does.
  for (int i = 0; i < 3; i++) {
    float f = float(i) + 200.;
    vec2 c = (vec2(hash(f), hash(f + 1.)) - .5) * .9;
    float on = pow(max(sin(uAge * (1.5 + 3. * hash(f + 2.)) + hash(f + 3.) * 6.283), 0.), 30.);
    light += on * exp(-dot(p - c, p - c) * 900.) * 2.5 * solid;
  }
  color = vec4(mix(vec3(.74, .7, 1.), vec3(.92, 1., 1.), clamp(light, 0., 1.)) * light * uRain.w * vLight, 1.);
}`

/** `full` is a triangle over the screen; `flat` is a square. */
export const makeSnow = (gl, program, rainHead, full, flat) => {
  // Can the card draw into a texture of floats?
  const state = (() => {
    if (!gl.getExtension('EXT_color_buffer_float')) return null
    const texture = gl.createTexture(), frame = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, row * 2, Math.ceil(most / row))
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, name, value)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    const fine = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return fine ? { texture, frame, program: program(stateVertex, stateFragment(rainHead)) } : null
  })()
  const fetch = state !== null
  const flakeProgram = program(flakeVertex(rainHead, fetch), flakeFragment)

  return {
    /** Draws `many` flakes. `sets(program)` gives the values of the snow to a
     * program. Blending is already on. */
    draws: (many, sets, width, height) => {
      many = Math.min(most, many)
      if (state) {
        gl.disable(gl.BLEND)
        gl.bindFramebuffer(gl.FRAMEBUFFER, state.frame)
        gl.viewport(0, 0, row * 2, Math.ceil(many / row))
        gl.useProgram(state.program.p)
        gl.bindVertexArray(full.vao)
        sets(state.program)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, width, height)
        gl.enable(gl.BLEND)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, state.texture)
      }
      gl.useProgram(flakeProgram.p)
      gl.bindVertexArray(flat.vao)
      sets(flakeProgram)
      if (state) gl.uniform1i(flakeProgram.at('uState'), 0)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, flat.count, many)
    },
  }
}
