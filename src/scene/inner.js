// The inner colors: a field of color in the volume of the cube. A face shows
// the field where it cuts it, so the color goes on from one face to the next.
// `p` is a point of the cube, from -1 to 1. `rd` is the way of the eye, for the
// fields seen in depth. `t` is the time and `z` the zoom.

export const kinds = [
  ['Chameleon', 'Warped waves. The skin changes color as it thinks.'],
  ['Spirit', 'Veils in the depth of the cube. It looks like glass with something inside.'],
  ['Zoom', 'The field grows without end, layer in layer.'],
  ['Plasma', 'Three simple waves that cross. The lightest one to draw.'],
  ['Aurora', 'Curtains of light that move up.'],
  ['Cells', 'Living cells that push each other.'],
  ['Veins', 'A dark body, with light that runs in its veins.'],
  ['Heart', 'A core moves inside, and waves leave it.'],
]

export const glsl = `
const vec3 CYAN = vec3(.212, .976, .965);
const vec3 VIOLET = vec3(.545, .361, .965);
const vec3 PINK = vec3(1., .494, .859);
const vec3 YELLOW = vec3(.996, .871, .365);
const vec3 NIGHT = vec3(.125, .075, .24);

// The arguments that a page may change before it asks for a color.
float gWarp = 1., gSpread = 1., gHue = 0.;

// The palette is a loop: cyan, violet, pink, yellow, pink, violet, cyan.
vec3 pal(float v) {
  vec3 c[7] = vec3[7](CYAN, VIOLET, PINK, YELLOW, PINK, VIOLET, CYAN);
  v = fract(v * gSpread + gHue) * 6.;
  int i = min(int(v), 5);
  return mix(c[i], c[i + 1], smoothstep(0., 1., v - float(i)));
}

// Sines in sines: each turn moves the point by the waves of the turn before.
vec3 warp(vec3 p, float t, float force) {
  for (int i = 0; i < 4; i++) {
    float k = 1. + float(i) * .65;
    p += gWarp * force / k * sin(p.yzx * k * 1.7 + t * vec3(.31, .23, .27) * (1. + .3 * float(i)) + vec3(0., 2., 4.) + float(i) * 1.3);
  }
  return p;
}

vec3 hash(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}

// A small shift for each pixel: it hides the steps of the fields seen in depth.
#ifdef VERTEX
float shift() { return .5; }
#else
float shift() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
#endif

// From a point of a face to the other side of the cube.
float through(vec3 p, vec3 rd) {
  vec3 far = (sign(rd) - p) / (rd + sign(rd) * 1e-4);
  return max(0., min(far.x, min(far.y, far.z)));
}

vec3 chameleon(vec3 p, float t, float z) {
  vec3 q = warp(p * .8 * z * (1. + .3 * sin(t * .11)), t, .9);
  float v = .5 + .5 * sin(q.x + .7 * q.y + .9 * q.z);
  vec3 c = pal(v * .62 + t * .021 + .12 * sin(t * .07));
  return mix(NIGHT, c, .78 + .22 * sin(q.y * 2.2 + q.x + t * .3));
}

vec3 spirit(vec3 p, vec3 rd, float t, float z) {
  float len = through(p, rd), step = len / 20.;
  vec3 sum = NIGHT * .9;
  for (int i = 0; i < 20; i++) {
    vec3 q = p + rd * step * (float(i) + shift());
    vec3 w = warp(q * 1.05 * z, t * .9, .75);
    float veil = exp(-3.6 * abs(sin(w.x * 1.5) + cos(w.y * 1.4) + sin(w.z * 1.6)));
    sum += pal(w.x * .2 + w.y * .16 + t * .024) * veil * step * 2.6;
  }
  return 1. - exp(-sum * 1.25);
}

vec3 zoom(vec3 p, float t, float z) {
  float v = 0., all = 0., light = 0.;
  for (int i = 0; i < 4; i++) {
    float f = fract(t * .045 + float(i) / 4.);
    float turn = t * .05 + float(i) * 1.7;
    vec3 q = p;
    q.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q.xz;
    q = q * z * exp2(2.6 * (1. - f)) * .75 + float(i) * 4.1;
    float w = pow(sin(3.14159 * f), 2.);
    v += w * (sin(q.x + sin(q.y * 1.2)) + sin(q.y + sin(q.z * 1.1)) + sin(q.z + sin(q.x * 1.3)));
    all += w;
  }
  v /= all;
  return mix(NIGHT, pal(v * .24 + t * .02), .8 + .2 * cos(v * 5.));
}

vec3 plasma(vec3 p, float t, float z) {
  float v = sin(p.x * 2. * z + t * .5);
  v += sin(2.2 * z * (p.y * cos(t * .13) + p.z * sin(t * .17)) + t * .3);
  v += sin(length(p + vec3(sin(t * .21), cos(t * .23), sin(t * .19))) * 3.4 * z - t * .45);
  return mix(NIGHT, pal(v * .15 + t * .018), .84 + .16 * sin(v * 2.4));
}

vec3 aurora(vec3 p, vec3 rd, float t, float z) {
  float len = through(p, rd), step = len / 14.;
  vec3 sum = NIGHT * .8;
  for (int i = 0; i < 14; i++) {
    vec3 q = p + rd * step * (float(i) + shift());
    float a = (q.x + q.z * .6) * 2.3 * z + 1.1 * sin(q.y * 1.4 * z - t * .42 + q.z) + .7 * sin(q.z * 2.1 * z + t * .21);
    float curtain = pow(.5 + .5 * sin(a + t * .17), 4.);
    float foot = smoothstep(1.25, -.9, q.y + .35 * sin(a * .7 + t * .33));
    sum += pal(.02 + (q.y + 1.) * .2 + .1 * sin(t * .09 + a * .2)) * curtain * foot * step * 4.2;
  }
  return 1. - exp(-sum * 1.2);
}

vec3 cells(vec3 p, float t, float z) {
  vec3 q = p * 1.35 * z + vec3(0., t * .03, 0.) + .12 * sin(p.yzx * 3. + t * .4);
  vec3 at = floor(q), inside = fract(q), own = vec3(0.);
  float near = 9., next = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) {
    vec3 side = vec3(float(x), float(y), float(k));
    vec3 h = hash(at + side);
    float d = length(side + .5 + .38 * sin(t * .35 * (.6 + h) + 6.283 * h) - inside);
    if (d < near) { next = near; near = d; own = h; } else next = min(next, d);
  }
  float wall = smoothstep(.0, .32, next - near);
  vec3 c = pal(own.x * .55 + t * .022 + near * .16);
  return mix(NIGHT * 1.1, c, wall * (1. - .35 * near)) + c * exp(-near * 5.) * .25;
}

vec3 veins(vec3 p, float t, float z) {
  vec3 q = warp(p * 1.15 * z, t * .55, .7);
  float g = sin(q.x * 1.7) + sin(q.y * 1.8) + sin(q.z * 1.6);
  float fine = sin(q.x * 3.9 + q.y * 2.) + sin(q.z * 4.1 - q.x);
  float run = .55 + .45 * sin(q.x * 2.4 + q.y * 1.7 - t * .95);
  vec3 c = pal(q.y * .11 + q.z * .08 + t * .025);
  float line = exp(-9. * abs(g)) + .45 * exp(-11. * abs(fine));
  return NIGHT + c * .2 + c * (line * run * 1.25 + .28 * exp(-2. * abs(g)) * run);
}

vec3 heart(vec3 p, vec3 rd, float t, float z) {
  vec3 core = .5 * vec3(sin(t * .31), cos(t * .27), sin(t * .23 + 1.));
  float d = length(p - core);
  float wave = .5 + .5 * sin(d * 6.5 * z - t * .85 + .7 * sin(p.x * 2.1 + t * .3) + .6 * sin(p.y * 2.4 - t * .2));
  // How near the eye's way passes to the core.
  float by = length(cross(core - p, rd));
  vec3 c = pal(d * .22 - t * .035);
  return mix(NIGHT, c, .42 + .5 * wave) * .92 + pal(.5 - t * .035) * exp(-by * by * 7.) * .55;
}

vec3 inner(int kind, vec3 p, vec3 rd, float t, float z) {
  if (kind == 0) return chameleon(p, t, z);
  if (kind == 1) return spirit(p, rd, t, z);
  if (kind == 2) return zoom(p, t, z);
  if (kind == 3) return plasma(p, t, z);
  if (kind == 4) return aurora(p, rd, t, z);
  if (kind == 5) return cells(p, t, z);
  if (kind == 6) return veins(p, t, z);
  return heart(p, rd, t, z);
}
`
