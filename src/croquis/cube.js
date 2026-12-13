// Croquis: one cube on the floor, and a selector for its inner color. It is
// not part of the site: vite serves it in development and does not build it.

import { glsl, kinds } from '../scene/inner.js'

const canvas = document.querySelector('canvas')
const gl = canvas.getContext('webgl2', { antialias: true })
if (!gl) {
  document.querySelector('h1').textContent = 'This browser has no WebGL2.'
  throw new Error('no WebGL2')
}

// ── Shaders ────────────────────────────────────────────────────────────────

const vertex = `#version 300 es
in vec3 at;
uniform mat4 uView;
out vec3 vP;
void main() { vP = at; gl_Position = uView * vec4(at, 1.); }`

const head = `#version 300 es
precision highp float;
in vec3 vP;
uniform vec3 uEye;
uniform float uT, uZoom;
uniform int uKind;
out vec4 color;
${glsl}`

const cubeShader = `${head}
void main() {
  vec3 p = clamp(vP, -1., 1.), rd = normalize(vP - uEye), a = abs(p);
  vec3 n = step(vec3(.9999), a) * sign(p);
  vec3 c = inner(uKind, p, rd, uT, uZoom);
  // The top takes a little more light than the sides.
  c *= .86 + .14 * n.y + .05 * n.x;
  // The lines: the second largest of the three sides is 1 on an edge.
  float edge = max(min(a.x, a.y), min(max(a.x, a.y), a.z));
  vec3 line = mix(pal(dot(p, vec3(.09, .12, .07)) + uT * .03), vec3(1.), .45);
  float px = fwidth(edge) * 1.2;
  c += line * .4 * exp(-(1. - edge) * 15.);
  c = mix(c, line, smoothstep(.972 - px, .972 + px, edge));
  color = vec4(c, 1.);
}`

// The floor: the grid, and the light of the cube on it.
const floorShader = `${head}
void main() {
  vec2 g = vP.xz / 1.5, w = fwidth(g);
  vec2 d = abs(fract(g - .5) - .5) / max(w, 1e-4);
  float line = (1. - min(min(d.x, d.y) / 1.3, 1.)) * (1. - smoothstep(.2, .7, max(w.x, w.y)));
  float far = length(vP.xz);
  vec3 c = mix(vec3(.2, .11, .32), vec3(.0902, .0824, .1255), smoothstep(1., 11., far));
  c += vec3(.78, .36, .85) * line * .45 * smoothstep(13., 3., far);
  float out_ = length(max(abs(vP.xz) - 1., 0.));
  vec3 foot = vec3(clamp(vP.x, -1., 1.), -1., clamp(vP.z, -1., 1.));
  vec3 light = inner(uKind, foot, vec3(0., 1., 0.), uT, uZoom);
  c += light * (.55 * exp(-out_ * 2.6) + .16 * exp(-out_ * .8)) * (1. + line);
  color = vec4(c, 1.);
}`

const program = fragment => {
  const p = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
  }
  gl.bindAttribLocation(p, 0, 'at')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
  const at = name => gl.getUniformLocation(p, name)
  return { p, view: at('uView'), eye: at('uEye'), t: at('uT'), zoom: at('uZoom'), kind: at('uKind') }
}

const shape = (points) => {
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
  return { vao, count: points.length / 3 }
}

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
const R = 40
const cube = { ...shape(faces), ...program(cubeShader) }
const floor = { ...shape([-R, -1, -R, R, -1, R, R, -1, -R, -R, -1, -R, -R, -1, R, R, -1, R]), ...program(floorShader) }

// ── Camera ─────────────────────────────────────────────────────────────────

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = a => a.map(x => x / Math.hypot(...a))

/** The eye turns around the cube. `up` moves the cube on the screen, from -1 to 1. */
const camera = (yaw, pitch, far, aspect, up) => {
  const eye = [far * Math.cos(pitch) * Math.sin(yaw), far * Math.sin(pitch), far * Math.cos(pitch) * Math.cos(yaw)]
  const z = unit(eye), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  const f = 1 / Math.tan(0.3), near = 0.5, end = 120
  const a = (end + near) / (near - end), b = (2 * end * near) / (near - end)
  const row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -dot(v, eye) * s]
  const X = row(x, f / aspect), Y = row(y, f), Z = row(z, 1)
  const m = []
  for (let c = 0; c < 4; c++) m.push(X[c], Y[c] - up * Z[c], a * Z[c] + (c === 3 ? b : 0), -Z[c])
  return { eye, m }
}

const draws = (what, { eye, m }, kind, t, zoom) => {
  gl.useProgram(what.p)
  gl.bindVertexArray(what.vao)
  gl.uniformMatrix4fv(what.view, false, m)
  gl.uniform3fv(what.eye, eye)
  gl.uniform1f(what.t, t)
  gl.uniform1f(what.zoom, zoom)
  gl.uniform1i(what.kind, kind)
  gl.drawArrays(gl.TRIANGLES, 0, what.count)
}

// ── The selector ───────────────────────────────────────────────────────────

const form = document.querySelector('form')
const group = document.querySelector('.kinds')
kinds.forEach(([name], at) => {
  const label = document.createElement('label')
  label.innerHTML = `<input type="radio" name="kind" value="${at}"><span class="small"></span>${at + 1} ${name}`
  group.append(label)
})
const smalls = [...group.querySelectorAll('.small')]
let kind = 0

const chooses = at => {
  kind = (at + kinds.length) % kinds.length
  form.kind.value = String(kind)
  document.querySelector('h1').textContent = `${kind + 1}. ${kinds[kind][0]}`
  document.querySelector('header p').textContent = kinds[kind][1]
  history.replaceState(null, '', `#${kind + 1}`)
}
chooses((parseInt(location.hash.slice(1)) || 1) - 1)

const shows = () => {
  for (const name of ['speed', 'zoom']) form[name].nextElementSibling.textContent = `${Number(form[name].value).toFixed(2)}`
}
shows()
form.addEventListener('input', event => (event.target.name === 'kind' ? chooses(Number(event.target.value)) : shows()))
addEventListener('keydown', event => {
  const digit = Number(event.key)
  if (digit >= 1 && digit <= kinds.length) chooses(digit - 1)
})

// ── The hand ───────────────────────────────────────────────────────────────

let yaw = 0.65, pitch = 0.5, held = null, touched = false
canvas.addEventListener('pointerdown', event => {
  held = [event.clientX, event.clientY]
  touched = true
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointermove', event => {
  if (!held) return
  yaw -= (event.clientX - held[0]) * 0.008
  pitch = Math.min(1.45, Math.max(0.06, pitch + (event.clientY - held[1]) * 0.006))
  held = [event.clientX, event.clientY]
})
for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => (held = null))

// ── The picture ────────────────────────────────────────────────────────────

gl.enable(gl.DEPTH_TEST)
gl.enable(gl.CULL_FACE)
gl.clearColor(0.0902, 0.0824, 0.1255, 1)

let time = 20, before = performance.now()
const frame = now => {
  const passed = Math.min(0.1, (now - before) / 1000)
  before = now
  time += passed * Number(form.speed.value)
  if (!touched) yaw += passed * 0.06
  const zoom = Number(form.zoom.value)

  const ratio = Math.min(2, devicePixelRatio)
  const width = innerWidth, height = innerHeight
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }

  gl.disable(gl.SCISSOR_TEST)
  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  // The cube stands in the middle of the room above the selector.
  const room = form.getBoundingClientRect().top - 70
  const far = Math.max(8.2 * (height / room), 10.5 * (height / width)) * 0.95
  const big = camera(yaw, pitch, far, width / height, 1 - (2 * (70 + room / 2)) / height)
  gl.disable(gl.CULL_FACE)
  draws(floor, big, kind, time, zoom)
  gl.enable(gl.CULL_FACE)
  draws(cube, big, kind, time, zoom)

  gl.enable(gl.SCISSOR_TEST)
  smalls.forEach((small, at) => {
    const pixels = box => [box.left, height - box.bottom, box.width, box.height].map(x => Math.round(x * ratio))
    const box = small.getBoundingClientRect()
    gl.viewport(...pixels(box))
    // The whole button is dark, its name too.
    gl.scissor(...pixels(small.parentElement.getBoundingClientRect()))
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    draws(cube, camera(0.65, 0.5, 7.6, box.width / box.height, 0), at, time, zoom)
  })
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
