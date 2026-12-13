open EpureVitest

// Steps for Poke.feature: the tornado and the fingers, with the real engine and
// the real pointer of src/scene/view.js, on a screen of 1000 × 700 pixels.

let half = 0.45
let count = (all, keeps) => all->Array.filter(keeps)->Array.length->Int.toFloat
let dot = ((x1, z1), (x2, z2)) => x1 *. x2 +. z1 *. z2

let floorOf = (at: array<float>) => (at->Array.getUnsafe(0), at->Array.getUnsafe(2))
let storm = (life: Engine.life) => life.finger.now()->Nullable.toOption

given2("the name {string} in cubes, with the seed {number}", async (
  {step},
  name: string,
  seed: int,
) => {
  let params = Engine.params([])
  let life = ref(await Engine.opens(~params, name, Cubes, seed))
  let screen = ref(Engine.screen(life.contents, params))
  let caps = ref(None)

  let runs = (~each=() => (), seconds) => {
    let frames = Float.toInt(Math.round(seconds /. Engine.beat))
    for _ in 1 to frames {
      life.contents.passes(Engine.beat, 1.)
      caps.contents->Option.forEach((caps: Engine.life) => caps.passes(Engine.beat, 1.))
      each()
    }
  }
  let many = () => life.contents.cubesOf->Array.length
  let cube = k => life.contents.cube(k).at

  // Where a place of the floor is on the screen.
  let pixel = ((x, z)) => screen.contents->Engine.pixel([x, half, z])->Option.getOrThrow
  let mouse = (~id=1, ~touch=false, ~time=0., (x, y)) =>
    screen.contents.hands.downs({id, x, y, touch, time})

  step("all the cubes are there", () =>
    while !life.contents.there() {
      runs(Engine.beat)
    }
  )

  // ── A click ──

  // The middle between two cubes side by side, near the middle of the name.
  let between = () => {
    let at = Array.fromInitializer(~length=many(), k => life.contents->Engine.place(k))
    let pairs =
      at->Array.flatMapWithIndex((a, i) =>
        at->Array.flatMapWithIndex((b, k) =>
          k > i && Math.abs(Engine.far(a, b) -. 1.) < 0.01
            ? [((a->Pair.first +. b->Pair.first) /. 2., (a->Pair.second +. b->Pair.second) /. 2.)]
            : []
        )
      )
    pairs->Array.reduce(pairs->Array.getUnsafe(0), (best, p) =>
      Engine.far(p, (0., 0.)) < Engine.far(best, (0., 0.)) ? p : best
    )
  }
  let clicked = ref((0., 0.))
  let eye = ref(1.)
  // The angle of a place around the place of the click, in degrees.
  let around = ((x, z)) => {
    let (cx, cz) = clicked.contents
    Engine.degrees(Math.atan2(~y=z -. cz, ~x=x -. cx))
  }
  // How far each cube near the click turned around it, added up frame by frame.
  let turned = ref([])
  step("I click between two cubes", () => {
    clicked := between()
    let near =
      Array.fromInitializer(~length=many(), k => k)->Array.filter(k =>
        Engine.far(life.contents->Engine.place(k), clicked.contents) < 2.7
      )
    let last = near->Array.map(k => around(cube(k)->floorOf))
    turned := near->Array.map(_ => 0.)
    let follows = () =>
      near->Array.forEachWithIndex((k, j) => {
        let angle = around(cube(k)->floorOf)
        let step = (angle -. last->Array.getUnsafe(j) +. 540.) % 360. -. 180.
        turned.contents->Array.setUnsafe(j, turned.contents->Array.getUnsafe(j) +. step)
        last->Array.setUnsafe(j, angle)
      })
    mouse(pixel(clicked.contents))
    runs(~each=follows, 0.15)
    eye := (life.contents->storm->Option.getOrThrow).wide
    screen.contents.hands.ups({id: 1})
    runs(~each=follows, 2.)
  })
  step("the cubes near the place turn around it", () => {
    expect(turned.contents->Array.length->Int.toFloat).toBeGreaterThan(1.)
    // They all turn the same way: against the hands of a clock, seen from above.
    turned.contents->Array.forEach(turn => expect(turn).toBeGreaterThan(30.))
  })
  step("a cube at more than {number} sizes of the eye from the place gets no force from the tornado", (
    sizes: float,
  ) => {
    let tornado = life.contents.finger
    // The tornado is still there: it calms down for some seconds.
    expect(tornado.now()->Nullable.toOption->Option.isSome).toBe(true)
    let far =
      Array.fromInitializer(~length=many(), k => k)->Array.filter(k =>
        Engine.far(life.contents->Engine.place(k), clicked.contents) > sizes *. eye.contents
      )
    expect(far->Array.length->Int.toFloat).toBeGreaterThan(0.)
    far->Array.forEach(k => {
      let (x, z) = life.contents->Engine.place(k)
      let forces = ref(0)
      tornado.feels([x, half, z], (_, _, _, _) => forces := forces.contents + 1)
      expect(forces.contents).toBe(0)
    })
  })

  // ── I hold ──

  let held = []
  step("I hold the button down for {number} second, then for {number} seconds", (
    first: float,
    second: float,
  ) => {
    mouse(pixel(between()))
    runs(first)
    held->Array.push(life.contents->storm->Option.getOrThrow)
    runs(second -. first)
    held->Array.push(life.contents->storm->Option.getOrThrow)
  })
  step("the tornado is wider and stronger after {number} seconds", (_: float) => {
    let (one, four) = (held->Array.getUnsafe(0), held->Array.getUnsafe(1))
    expect(four.wide).toBeGreaterThan(one.wide)
    expect(four.strong).toBeGreaterThan(one.strong)
  })
  step("it never gets wider or stronger than its most", () =>
    runs(~each=() => {
      let {wide, strong} = life.contents->storm->Option.getOrThrow
      expect(wide).toBeLessThanOrEqual(params->Engine.value("stormWidest"))
      expect(strong).toBeLessThanOrEqual(params->Engine.value("stormMost"))
    }, 30.)
  )

  // ── A drag ──

  let dragged = ref(((0., 0.), (0., 0.)))
  let view = ref((0., 0.))
  step("I hold the button down and drag to the right", () => {
    view := (params->Engine.value("turn"), params->Engine.value("tilt"))
    let (x, y) = pixel(between())
    mouse((x, y))
    let start = life.contents->storm->Option.getOrThrow
    for step in 1 to 50 {
      screen.contents.hands.moves({id: 1, x: x +. 4. *. Int.toFloat(step), y})
      runs(Engine.beat)
    }
    let end = life.contents->storm->Option.getOrThrow
    dragged := ((start.x, start.z), (end.x, end.z))
  })
  step("the tornado goes to the right with the pointer", () => {
    let ((x1, z1), (x2, z2)) = dragged.contents
    // To the right on the screen.
    let (h1, _) = pixel((x1, z1))
    let (h2, _) = pixel((x2, z2))
    expect(h2 -. h1).toBeGreaterThan(190.)
  })
  step("the view does not turn", () =>
    expect((params->Engine.value("turn"), params->Engine.value("tilt"))).toEqual(view.contents)
  )

  // ── I let go ──

  let after = []
  let before = ref(None)
  step("I hold the button down for {number} seconds, then let it go", (seconds: float) => {
    mouse(pixel(between()))
    runs(seconds)
    before := life.contents->storm
    screen.contents.hands.ups({id: 1})
    runs(~each=() => after->Array.push(life.contents->storm), 7.)
  })
  step("the tornado stays where it is", () => {
    let {x, z} = before.contents->Option.getOrThrow
    after->Array.forEach(now =>
      now->Option.forEach(now => expect(Engine.far((now.x, now.z), (x, z))).toBeLessThan(1e-9))
    )
  })
  step("its force loses the same part in each second, with no jump", () => {
    let strong = i => (after->Array.getUnsafe(i)->Option.getOrThrow).strong
    let second = 60
    let part = strong(second) /. strong(0)
    for s in 1 to 4 {
      expect(strong((s + 1) * second) /. strong(s * second)).toBeCloseTo(part, ~digits=3)
    }
    // From the last moment held to the first let go.
    expect(strong(0) /. (before.contents->Option.getOrThrow).strong).toBeGreaterThan(0.9)
  })
  step("no thing gets a force from it after {number} seconds", (seconds: float) =>
    after->Array.forEachWithIndex((now, i) =>
      if Int.toFloat(i + 1) *. Engine.beat > seconds {
        expect(now).toEqual(None)
      }
    )
  )

  // ── A strong tornado ──

  let lifted = ref([])
  step("I hold the button down on the name for {number} seconds", async (seconds: float) => {
    let mushrooms = await Engine.opens(~params, name, Mushrooms, seed)
    while !mushrooms.there() {
      mushrooms.passes(Engine.beat, 1.)
    }
    caps := Some(mushrooms)
    let (x, z) = between()
    mouse(pixel((x, z)))
    mushrooms.finger.starts(x, z)
    let highest = Array.make(~length=many(), 0.)
    runs(~each=() =>
      for k in 0 to many() - 1 {
        highest->Array.setUnsafe(k, Math.max(highest->Array.getUnsafe(k), cube(k)->Array.getUnsafe(1)))
      }
    , seconds)
    lifted := highest
  })
  step("some cubes and caps leave the floor", () => {
    expect(lifted.contents->count(high => high > half +. 0.05)).toBeGreaterThan(0.)
    let mushrooms = caps.contents->Option.getOrThrow
    expect(mushrooms.world.mushrooms.all->count(Engine.loose)).toBeGreaterThan(0.)
  })

  // ── A mushroom ──

  let mushroom = ref(0)
  let bent = ref(0.)
  let tangent = ref(0.)
  step("the name in mushrooms", async () => {
    life.contents.ends()
    life := (await Engine.opens(~params, name, Mushrooms, seed))
    while !life.contents.there() {
      life.contents.passes(Engine.beat, 1.)
    }
    screen := Engine.screen(life.contents, params)
  })
  step("I click on a mushroom one time", () => {
    let all = life.contents.world.mushrooms.all
    // The mushroom nearest to the middle, and a click a little to its side.
    let i =
      all->Array.reduceWithIndex(0, (best, m, i) => {
        let b = all->Array.getUnsafe(best)
        Engine.far((m.x, m.z), (0., 0.)) < Engine.far((b.x, b.z), (0., 0.)) ? i : best
      })
    mushroom := i
    let m = all->Array.getUnsafe(i)
    let place = (m.x +. 0.4, m.z)
    let before = (life.contents->Engine.stems->Array.getUnsafe(i)).top
    mouse(pixel(place))
    life.contents->Engine.runs(0.15)
    screen.contents.hands.ups({id: 1})
    // The most that the stem bends in the next second, across the line from
    // the click, and along it.
    life.contents->Engine.runs(~each=() => {
      let (x, z) = (life.contents->Engine.stems->Array.getUnsafe(i)).top
      let (dx, dz) = (x -. before->Pair.first, z -. before->Pair.second)
      if Math.hypot(dx, dz) > Math.hypot(bent.contents, tangent.contents) {
        // The click is on the side +x: across is z, along is x.
        tangent := dz
        bent := dx
      }
    }, 1.)
  })
  step("its stem bends around the place of the click", () => {
    expect(Math.abs(tangent.contents)).toBeGreaterThan(0.02)
    expect(Math.abs(tangent.contents)).toBeGreaterThan(Math.abs(bent.contents))
  })
  step("its cap is still on its stem after {number} seconds", (seconds: float) => {
    life.contents->Engine.runs(seconds)
    expect(life.contents.world.mushrooms.all->Array.getUnsafe(mushroom.contents)->Engine.loose).toBe(
      false,
    )
  })

  // ── Two fingers ──

  let touched = ref(None)
  step("two fingers slide together over the name", () => {
    view := (params->Engine.value("turn"), params->Engine.value("tilt"))
    let (x, y) = pixel(between())
    mouse(~touch=true, (x, y))
    runs(0.2)
    mouse(~id=2, ~touch=true, ~time=200., (x +. 100., y))
    touched := life.contents->storm
    for step in 1 to 25 {
      let s = 4. *. Int.toFloat(step)
      screen.contents.hands.moves({id: 1, x: x +. s, y})
      screen.contents.hands.moves({id: 2, x: x +. 100. +. s, y})
      runs(Engine.beat)
    }
    screen.contents.hands.ups({id: 1})
    screen.contents.hands.ups({id: 2})
  })
  step("the view turns", () =>
    expect(params->Engine.value("turn")).not.toBeCloseTo(view.contents->Pair.first, ~digits=3)
  )
  step("the tornado stops when the second finger touches", () => {
    let {x, z, strong} = touched.contents->Option.getOrThrow
    switch life.contents->storm {
    | Some(now) => {
        // It does not follow the fingers, and it calms down.
        expect(Engine.far((now.x, now.z), (x, z))).toBeLessThan(1e-9)
        expect(now.strong).toBeLessThan(strong)
      }
    | None => ()
    }
  })

  step("two fingers slide on the trackpad", () => {
    view := (params->Engine.value("turn"), params->Engine.value("tilt"))
    screen.contents.hands.wheels({dx: 60., dy: 0., control: false, x: 500., y: 350.})
  })

  // The distance from the eye to the place of the floor that it looks at.
  let distances = []
  let distance = () => {
    let {eye} = screen.contents.view()
    let aim = screen.contents.aim
    Math.hypot(eye->Array.getUnsafe(0) -. aim->Array.getUnsafe(0), eye->Array.getUnsafe(1))
    ->Math.hypot(eye->Array.getUnsafe(2) -. aim->Array.getUnsafe(1))
  }
  // The distance that shows the full name: the eye at the start.
  let fits = () => {
    let full = Engine.screen(life.contents, Engine.params([]))
    Math.hypotMany(full.view().eye)
  }
  // The middle of the first letter, on the screen.
  let first = () => {
    let at = Array.fromInitializer(~length=many(), k => life.contents->Engine.place(k))
    let left = at->Array.reduce(infinity, (least, (x, _)) => Math.min(least, x))
    let letter = at->Array.filter(((x, _)) => x < left +. 3.)
    let mean = side => letter->Array.map(side)->Engine.mean
    pixel((mean(Pair.first), mean(Pair.second)))
  }
  // The place of the floor under a point of the screen, where the eye goes.
  let floor = ((x, y)) => {
    let {x, z}: Engine.spot = screen.contents.floor(x, y)->Option.getOrThrow
    (x, z)
  }
  let held = ref((0., 0.))
  let placed = ref((0., 0.))
  // Two fingers around `(x, y)` that start at `from` pixels apart and end at `to`.
  let pinches = (~from=40., ~to=400., (x, y)) => {
    mouse(~touch=true, (x -. from /. 2., y))
    mouse(~id=2, ~touch=true, ~time=500., (x +. from /. 2., y))
    for step in 1 to 40 {
      let s = (to -. from) /. 2. *. Int.toFloat(step) /. 40.
      screen.contents.hands.moves({id: 1, x: x -. from /. 2. -. s, y})
      screen.contents.hands.moves({id: 2, x: x +. from /. 2. +. s, y})
    }
    screen.contents.hands.ups({id: 1})
    screen.contents.hands.ups({id: 2})
  }
  step("two fingers go apart over the first letter", () => {
    held := first()
    placed := floor(held.contents)
    distances->Array.push(distance())
    pinches(held.contents)
    distances->Array.push(distance())
  })
  step("I pinch on the trackpad over the first letter", () => {
    held := first()
    placed := floor(held.contents)
    distances->Array.push(distance())
    let (x, y) = held.contents
    screen.contents.hands.wheels({dx: 0., dy: -100., control: true, x, y})
    distances->Array.push(distance())
  })
  step("the eye comes nearer", () =>
    expect(distances->Array.getUnsafe(1)).toBeLessThan(distances->Array.getUnsafe(0))
  )
  let stays = () => expect(Engine.far(floor(held.contents), placed.contents)).toBeLessThan(0.05)
  step("the place between the two fingers stays under them", stays)
  step("the place under the pointer stays under it", stays)
  step("never nearer than {number} times the distance that shows the full name", (times: float) => {
    for _ in 1 to 5 {
      pinches(~from=40., ~to=800., (500., 350.))
    }
    expect(distance()).toBeGreaterThanOrEqual(fits() /. times *. 0.999)
  })
  step("the eye shows the full name", () => {
    expect(distance()).toBeCloseTo(fits(), ~digits=3)
    expect(screen.contents.aim).toEqual([0., 0.])
  })

  step("I turn the view", () => screen.contents.hands.wheels({dx: 80., dy: 60., control: false, x: 500., y: 350.}))
  step("I tap two times quickly", () => {
    mouse(~touch=true, ~time=10000., (500., 400.))
    screen.contents.hands.ups({id: 1})
    mouse(~touch=true, ~time=10200., (502., 401.))
    screen.contents.hands.ups({id: 1})
  })
  step("the tilt is {number} degrees and the turn is {number} degrees", (
    tilt: float,
    turn: float,
  ) => {
    expect(params->Engine.value("tilt")).toBeCloseTo(tilt, ~digits=6)
    expect(params->Engine.value("turn")).toBeCloseTo(turn, ~digits=6)
  })
})
