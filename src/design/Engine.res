// The scene of src/scene, for the steps: the real wind and the real engine, with
// no picture. A distance of 1 is the width of one pixel.

/** The values of the scene, by name. */
type params = Dict.t<float>

@module("../scene/values.js") external starts: params = "starts"

/** The start values, with some of them changed. */
let params = (changes: array<(string, float)>) => {
  let all = starts->Dict.copy
  changes->Array.forEach(((name, value)) => all->Dict.set(name, value))
  all
}

let value = (params: params, name) => params->Dict.get(name)->Option.getOr(0.)

// ── Numbers ──────────────────────────────────────────────────────────────────

let sum = (all: array<float>) => all->Array.reduce(0., (a, b) => a +. b)
let mean = (all: array<float>) => all->sum /. Int.toFloat(Math.Int.max(1, all->Array.length))
let part = (all: array<'a>, keeps: 'a => bool) =>
  Int.toFloat(all->Array.filter(keeps)->Array.length) /. Int.toFloat(all->Array.length)
let degrees = radians => radians *. 180. /. Math.Constants.pi
let far = ((x1, z1), (x2, z2)) => Math.hypot(x1 -. x2, z1 -. z2)

/** The correlation of two series: 1 when they go together, 0 when they do not. */
let correlation = (a: array<float>, b: array<float>) => {
  let ma = a->mean
  let mb = b->mean
  let ab = ref(0.)
  let aa = ref(0.)
  let bb = ref(0.)
  a->Array.forEachWithIndex((va, i) => {
    let vb = b->Array.getUnsafe(i)
    ab := ab.contents +. (va -. ma) *. (vb -. mb)
    aa := aa.contents +. (va -. ma) *. (va -. ma)
    bb := bb.contents +. (vb -. mb) *. (vb -. mb)
  })
  ab.contents /. Math.sqrt(aa.contents *. bb.contents)
}

// ── The pixels ───────────────────────────────────────────────────────────────

type font = {em: float, deep: float, gap: float}

@module("../scene/lay.js") @scope("letters") external small: font = "small"
@module("../scene/lay.js") external capitals: string => array<string> = "capitals"
@module("../scene/lay.js")
external lays: (array<array<(float, float)>>, font) => array<(float, float)> = "lays"
/** The pixels of one line in the font Tiny5, read in Node. */
@module("./font.js") external rows: (font, string) => array<(float, float)> = "rows"

/** The places of the things of a name on the floor. */
let places = name => lays(capitals(name)->Array.map(line => rows(small, line)), small)

type souls = {soul: array<float>, draw: array<float>}
@module("../scene/souls.js") external souls: int => souls = "souls"
@module("../scene/souls.js") external kindOf: (float, array<float>) => int = "kindOf"

// ── The wind ─────────────────────────────────────────────────────────────────

/** The force on one cube at a moment, in grips of one cube. */
type puff = {x: float, y: float, z: float}
type wind = {along: (float, float), blows: (int, array<float>, float, float) => puff}

@module("../scene/wind.js") external wind: (int, int, params) => wind = "wind"
@module("../scene/wind.js") external weight: (params, float) => float = "weight"

let beat = 1. /. 60.

/** The forces of a wind on cubes at `places`, at each beat from `from` to `to`
 * seconds: one list of `(x, y, z)` for each moment. */
let forces = (air: wind, places: array<(float, float)>, ~from=0., to) => {
  let moments = []
  let time = ref(from)
  while time.contents < to {
    moments->Array.push(
      places->Array.mapWithIndex(((x, z), i) => {
        let {x, y, z} = air.blows(i, [x, 0.45, z], time.contents, beat)
        (x, y, z)
      }),
    )
    time := time.contents +. beat
  }
  moments
}

/** A row of cubes, 1 apart. */
let row = many => Array.fromInitializer(~length=many, i => (Int.toFloat(i), 0.))

// ── The life of a name, with the real engine ─────────────────────────────────

type b3
@module("box3d.js/inline") external box3d: unit => promise<b3> = "default"
/** The engine loads one time for all the scenarios of a file. */
let engine = Lazy.make(box3d)

type body = {at: array<float>, turn: array<float>}
type form = {wide: float, high: float, stem: float, pointed: float}
type mushroom = {
  form: form,
  x: float,
  z: float,
  at: array<float>,
  turn: array<float>,
  size: float,
  body: Nullable.t<int>,
  bend: array<float>,
}
type cubes = {all: array<body>}
type mushrooms = {all: array<mushroom>, fills: (Float32Array.t, Float32Array.t) => unit}
type world = {cubes: cubes, mushrooms: mushrooms, along: (float, float), time: unit => float}

/** The tornado now: its eye, its size, its force and what is left of it. */
type storm = {x: float, z: float, wide: float, strong: float, left: float}
type finger = {
  starts: (float, float) => unit,
  moves: (float, float) => unit,
  ends: unit => unit,
  passes: float => unit,
  now: unit => Nullable.t<storm>,
  /** Calls `gives(x, z, eye, up)` with the force at a place, if there is one. */
  feels: (array<float>, (float, float, storm, float) => unit) => unit,
}
@module("../scene/hand.js") external hand: params => finger = "hand"

type picture = {at: array<float>, turn: array<float>, size: float}
type life = {
  world: world,
  finger: finger,
  at: array<(float, float)>,
  cubesOf: array<int>,
  capsOf: array<int>,
  age: float,
  wait: float,
  born: array<float>,
  stopped: bool,
  size: int => float,
  cube: int => picture,
  young: unit => bool,
  there: unit => bool,
  starts: float => unit,
  heats: ((float, float)) => unit,
  passes: (float, float) => unit,
  ends: unit => unit,
}
type lifeOptions = {after?: float}
@module("../scene/life.js")
external life: (b3, array<(float, float)>, array<bool>, int, params, lifeOptions) => life = "life"

type sky = {age: float, wait: float, named: bool, skyAge: float, sky: string}
type weather = {cold: float, pours: float}
@module("../scene/life.js") external weather: (params, sky) => weather = "weather"

/** What the things of a name are. */
type what = Cubes | Mushrooms | Mix

/** A name on the floor, opened now. In the mix, half of the pixels are
 * mushrooms, at random, as in the stage. */
let opens = async (~after=?, ~params=params([]), name, what, seed) => {
  let b3 = await engine->Lazy.get
  let at = places(name)
  let wild = at->Array.map(_ =>
    switch what {
    | Cubes => false
    | Mushrooms => true
    | Mix => Math.random() < params->value("mix")
    }
  )
  life(b3, at, wild, seed, params, {?after})
}

/** The time goes on, in frames of 1/60 second. `each` sees each frame. */
let runs = (life: life, ~each=() => (), seconds) => {
  let frames = Float.toInt(Math.round(seconds /. beat))
  for _ in 1 to frames {
    life.passes(beat, 1.)
    each()
  }
}

/** The clock of the wind goes on by `seconds`. It starts when all the things
 * are there, as the clock of the croquis: before, the things grow. */
let blows = (life: life, ~each=() => (), seconds) => {
  let target = life.world.time() +. seconds -. beat /. 2.
  while life.world.time() < target && !life.stopped {
    life.passes(beat, 1.)
    each()
  }
}

/** The time goes on until the age from the opening is `age`. */
let until = (life: life, ~each=?, age) => life->runs(~each?, age -. life.age)

let place = (life: life, k) => life.at->Array.getUnsafe(life.cubesOf->Array.getUnsafe(k))

/** How far each cube is from its place, along the floor. */
let gone = (life: life) =>
  life.cubesOf->Array.mapWithIndex((_, k) => {
    let {at} = life.cube(k)
    far((at->Array.getUnsafe(0), at->Array.getUnsafe(2)), life->place(k))
  })

/** The turn of a body around the up axis, in degrees, from -180 to 180. */
let yaw = (turn: array<float>) => {
  let (x, y, z, w) = (
    turn->Array.getUnsafe(0),
    turn->Array.getUnsafe(1),
    turn->Array.getUnsafe(2),
    turn->Array.getUnsafe(3),
  )
  degrees(Math.atan2(~y=2. *. (w *. y +. x *. z), ~x=1. -. 2. *. (y *. y +. z *. z)))
}

/** The letters of a line: the pixels of a letter touch, and an empty column is
 * between two letters. Gives the letter of each place. */
let letters = (at: array<(float, float)>) => {
  let columns =
    at
    ->Array.map(((x, _)) => x)
    ->Set.fromArray
    ->Set.values
    ->Iterator.toArray
    ->Array.toSorted(Float.compare)
  let letterOf = Dict.make()
  let letter = ref(0)
  columns->Array.forEachWithIndex((x, i) => {
    if i > 0 && x -. columns->Array.getUnsafe(i - 1) > 1.5 {
      letter := letter.contents + 1
    }
    letterOf->Dict.set(x->Float.toString, letter.contents)
  })
  at->Array.map(((x, _)) => letterOf->Dict.getUnsafe(x->Float.toString))
}

@get_index external read: (Float32Array.t, int) => float = ""

/** The stems now: their root, the top from the root, and their height. */
type stem = {root: (float, float), top: (float, float), high: float}
let stems = (life: life) => {
  let many = life.capsOf->Array.length
  let caps = Float32Array.fromLength(many * 8)
  let stems = Float32Array.fromLength(many * 8)
  life.world.mushrooms.fills(caps, stems)
  Array.fromInitializer(~length=many, i => {
    root: (stems->read(i * 8), stems->read(i * 8 + 1)),
    top: (stems->read(i * 8 + 2), stems->read(i * 8 + 3)),
    high: stems->read(i * 8 + 4),
  })
}

let loose = (m: mushroom) => m.body->Nullable.toOption->Option.isSome

// ── The grass ────────────────────────────────────────────────────────────────

type size = {wide: float, deep: float}
@module("../scene/grass.js")
external grass: (int, array<(float, float)>, size) => Float32Array.t = "grass"

let sizeOf = (at: array<(float, float)>) => {
  let xs = at->Array.map(((x, _)) => x)
  let zs = at->Array.map(((_, z)) => z)
  let span = all =>
    all->Array.reduce(neg_infinity, Math.max) -. all->Array.reduce(infinity, Math.min) +. 1.
  {wide: span(xs), deep: span(zs)}
}

// ── The eye and the pointer ──────────────────────────────────────────────────

type view = {eye: array<float>}
type camera = (size, float, float, bool) => view
@module("../scene/view.js") external eye: params => camera = "eye"
/** The place of the floor that the eye looks at: [x, z]. */
@get external aim: camera => array<float> = "aim"
/** How far the aim can go from the middle, beyond the name. */
@set external setRoom: (camera, float) => unit = "room"
/** The distance of the eye that shows the full name, on a screen of an aspect. */
@module("../scene/view.js") external reach: (params, size, float) => float = "reach"

// The name on the floor, and on a telephone the trip of the eye (near.js).
type named = {
  at: array<float>,
  along: array<float>,
  toward: array<float>,
  wide: float,
  deep: float,
  away: float,
  aim: array<float>,
}
type trip = {on: unit => bool, stops: unit => unit, passes: (float, (string, float) => unit, array<float>) => unit}
@module("../scene/near.js") external narrow: float => bool = "narrow"
@module("../scene/near.js")
external floorName: (array<(float, float)>, params, float, float, bool) => named = "floorName"
@module("../scene/near.js") external lights: ('life, params) => bool = "lights"
@module("../scene/near.js") external trip: (params, named) => trip = "trip"
type spot = {x: float, z: float}
@module("../scene/view.js")
external under: (view, float, float, float) => Nullable.t<spot> = "under"
@module("../scene/view.js")
external shows: (view, array<float>) => Nullable.t<(float, float)> = "shows"

type press = {id: int, x: float, y: float, touch: bool, time: float}
type moving = {id: int, x: float, y: float}
type lift = {id: int}
type wheel = {dx: float, dy: float, control: bool, x: float, y: float}
type pointer = {
  backs: unit => unit,
  downs: press => unit,
  moves: moving => unit,
  ups: lift => unit,
  wheels: wheel => unit,
}
type hands = {
  params: params,
  sets: (string, float) => unit,
  resets: string => unit,
  finger: unit => finger,
  under: (float, float, bool) => Nullable.t<spot>,
  aim: array<float>,
}
@module("../scene/view.js") external pointer: hands => pointer = "pointer"
@module("../scene/values.js") external limits: Dict.t<(float, float)> = "limits"

/** A screen of 1000 × 700 pixels that shows a name, with its pointer. */
let wide = 1000.
let tall = 700.
type screen = {
  wide: float,
  tall: float,
  view: unit => view,
  hands: pointer,
  sets: (string, float) => unit,
  /** The place of the floor that the eye looks at: [x, z]. */
  aim: array<float>,
  /** The place of the floor under a pixel, where the eye goes. */
  floor: (float, float) => option<spot>,
}
let screen = (~wide=wide, ~tall=tall, ~room=0., life: life, params: params) => {
  let camera = eye(params)
  camera->setRoom(room)
  let size = sizeOf(life.at)
  // The eye moves softly to a new distance: 30 seconds let it get there.
  let view = (~settled=false) => camera(size, wide /. tall, 30., settled)
  let sets = (name, v) => {
    let (least, most) = limits->Dict.getUnsafe(name)
    params->Dict.set(name, Math.min(most, Math.max(least, v)))
  }
  let resets = name => sets(name, starts->Dict.getUnsafe(name))
  let onFloor = (x, y, settled) =>
    under(view(~settled), x /. wide *. 2. -. 1., 1. -. y /. tall *. 2., params->value("turn"))
  {
    wide,
    tall,
    view: () => view(),
    sets,
    aim: camera->aim,
    floor: (x, y) => onFloor(x, y, true)->Nullable.toOption,
    hands: pointer({
      params,
      sets,
      resets,
      finger: () => life.finger,
      under: onFloor,
      aim: camera->aim,
    }),
  }
}

/** Where a place of the floor is on the screen, in pixels. */
let pixel = (screen: screen, at) =>
  screen.view()
  ->shows(at)
  ->Nullable.toOption
  ->Option.map(((h, v)) => ((h +. 1.) /. 2. *. screen.wide, (1. -. v) /. 2. *. screen.tall))
