// A thin layer of water on the floor. A grid of heights on the graphics card
// follows the equation of waves: each point is pulled by its neighbors. A drop
// that lands makes a hole in it, and the waves spread, cross and fade.
//
// A texel holds the height and its speed. `reach` is half of the side of the
// water, in cubes.

const side = 512
const beat = 1 / 60

const stepVertex = `#version 300 es
layout(location = 0) in vec3 at;
out vec2 vUv;
void main() { vUv = at.xy * .5 + .5; gl_Position = vec4(at.xy, 0., 1.); }`
const stepFragment = `#version 300 es
precision highp float;
uniform sampler2D uWater;
uniform float uPull, uKeep;
in vec2 vUv;
out vec4 color;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), most = ivec2(${side - 1});
  vec2 here = texelFetch(uWater, at, 0).xy;
  float round_ = texelFetch(uWater, min(at + ivec2(1, 0), most), 0).x + texelFetch(uWater, max(at - ivec2(1, 0), ivec2(0)), 0).x
    + texelFetch(uWater, min(at + ivec2(0, 1), most), 0).x + texelFetch(uWater, max(at - ivec2(0, 1), ivec2(0)), 0).x;
  float speed = (here.y + (round_ - 4. * here.x) * uPull) * uKeep;
  // The waves go out at the border: they do not come back.
  vec2 edge = min(vUv, 1. - vUv);
  float calm = smoothstep(0., .06, min(edge.x, edge.y));
  color = vec4((here.x + speed) * mix(.9, .9995, calm), speed * mix(.9, 1., calm), 0., 1.);
}`

const hitVertex = rainHead => `#version 300 es
precision highp float;
layout(location = 0) in vec3 at;
${rainHead}
uniform float uReach, uBeat, uWide;
out vec2 vAt;
void main() {
  vec3 land; float fall, ring, shows;
  round_(land, fall, ring, shows);
  vAt = at.xz;
  // Only in the one step when the drop lands.
  bool lands = ring >= 0. && ring * uStay < uBeat && shows > .5;
  gl_Position = lands ? vec4((land.xz + at.xz * uWide * 2.) / uReach, 0., 1.) : vec4(9., 9., 9., 1.);
}`
const hitFragment = `#version 300 es
precision highp float;
in vec2 vAt;
uniform float uHit;
out vec4 color;
void main() {
  float d = dot(vAt, vAt) * 4.;
  // A hole with a border around it: the water that leaves goes there.
  color = vec4(0., -uHit * (1. - d) * exp(-d), 0., 0.);
}`

// A drop of something on the water: a hole with a border, at one place.
const dropFragment = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uAt;
uniform float uReach, uWide;
out vec4 color;
void main() {
  vec2 p = ((vUv * 2. - 1.) * uReach - uAt.xy) / uWide;
  float d = dot(p, p);
  color = vec4(0., -uAt.z * (1. - d) * exp(-d), 0., 0.);
}`

/** None when the graphics card cannot draw on a texture of heights. */
export const makeWater = (gl, program, rainHead, full, flat) => {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null
  const step = program(stepVertex, stepFragment), hit = program(hitVertex(rainHead), hitFragment)
  const drop = program(stepVertex, dropFragment)
  let drops = []
  const make = () => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, side, side)
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    const fine = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { texture, frame, fine }
  }
  let now = make(), next = make(), rest = 0
  if (!now.fine) return null
  return {
    side,
    texture: () => now.texture,
    /** The water is flat again. */
    calms: () => {
      for (const { frame } of [now, next]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.clearColor(0, 0, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    /** Something falls on the water at a place: a wave at the next step. */
    splashes: (x, z, strong = 1) => { if (drops.length < 64) drops.push([x, z, strong]) },
    /** `falls` are the rain and the snow: for each, the number of drops, the
     * impact of one, and `sets(program, age)` that gives its values to a program. */
    passes: (seconds, age, params, reach, falls) => {
      rest = Math.min(rest + seconds, beat * 4)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      gl.viewport(0, 0, side, side)
      while (rest >= beat) {
        rest -= beat
        gl.bindFramebuffer(gl.FRAMEBUFFER, next.frame)
        gl.disable(gl.BLEND)
        gl.useProgram(step.p)
        gl.bindVertexArray(full.vao)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, now.texture)
        gl.uniform1i(step.at('uWater'), 0)
        // More than a half, and the grid goes wild.
        gl.uniform1f(step.at('uPull'), Math.min(0.45, (params.waveSpeed * beat * side / (2 * reach)) ** 2))
        gl.uniform1f(step.at('uKeep'), Math.exp(-beat * params.waveCalm))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        for (const { many, strength, sets } of falls) {
          if (strength <= 0) continue
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.ONE, gl.ONE)
          gl.useProgram(hit.p)
          gl.bindVertexArray(flat.vao)
          sets(hit, age - rest)
          gl.uniform1f(hit.at('uReach'), reach)
          gl.uniform1f(hit.at('uBeat'), beat)
          gl.uniform1f(hit.at('uWide'), params.hitWide)
          gl.uniform1f(hit.at('uHit'), strength * 0.12)
          gl.drawArraysInstanced(gl.TRIANGLES, 0, flat.count, many)
          gl.disable(gl.BLEND)
        }
        if (drops.length > 0) {
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.ONE, gl.ONE)
          gl.useProgram(drop.p)
          gl.bindVertexArray(full.vao)
          gl.uniform1f(drop.at('uReach'), reach)
          gl.uniform1f(drop.at('uWide'), params.hitWide * 1.4)
          for (const [x, z, strong] of drops) {
            gl.uniform3f(drop.at('uAt'), x, z, params.hit * 0.12 * strong)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
          }
          gl.disable(gl.BLEND)
          drops = []
        }
        ;[now, next] = [next, now]
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.enable(gl.CULL_FACE)
    },
  }
}
