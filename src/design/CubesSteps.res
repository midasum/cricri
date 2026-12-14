open EpureVitest

// Steps for Cubes.feature: the name in cubes, with the real engine and the real
// wind of src/scene, in frames of 1/60 second. A distance of 1 is the width of
// one pixel.

let half = 0.45

@module("../scene/life.js") external frame: float => float = "frame"
@module("../scene/wind.js") external weight: (Engine.params, float) => float = "weight"

let seal = LiveSeal.make()

/** The page of a gift, opened, in a browser that can draw in 3D. */
let page = async (~calm=false, ~deep=true, giver, receiver) => {
  let page = Page.make(~seal, ~motion={calm: () => calm}, ~depth={can: () => deep})
  let links = await Link.seals([{event: "Christmas 2026", giver, receiver, min: 20, max: 30, currency: "CHF"}], ~seal)
  await page.reads(links->Array.getUnsafe(0))
  page
}

let count = (all, keeps) => all->Array.filter(keeps)->Array.length->Int.toFloat

given2("the cubes of {string} and the wind with the seed {number}", async (
  {step},
  name: string,
  seed: int,
) => {
  let params = Engine.params([])
  let life = ref(await Engine.opens(~params, name, Cubes, seed))
  let many = life.contents.cubesOf->Array.length

  // What each cube did since the opening: how high it went, and how far it
  // turned, one way and the other.
  let highest = Array.make(~length=many, 0.)
  let turned = Array.make(~length=many, 0.)
  let lastYaw = Array.make(~length=many, 0.)
  let watches = () =>
    for k in 0 to many - 1 {
      let {at, turn} = life.contents.cube(k)
      highest->Array.setUnsafe(k, Math.max(highest->Array.getUnsafe(k), at->Array.getUnsafe(1)))
      let yaw = Engine.yaw(turn)
      let step = (yaw -. lastYaw->Array.getUnsafe(k) +. 540.) % 360. -. 180.
      turned->Array.setUnsafe(k, turned->Array.getUnsafe(k) +. step)
      lastYaw->Array.setUnsafe(k, yaw)
    }
  let runs = seconds => life.contents->Engine.runs(~each=watches, seconds)
  let blows = seconds => life.contents->Engine.blows(~each=watches, seconds)
  let sizes = () => Array.fromInitializer(~length=many, k => life.contents.cube(k).size)

  step("{number} seconds pass after the opening", (age: float) =>
    life.contents->Engine.until(~each=watches, age)
  )
  step("{number} minutes pass", minutes => blows(minutes *. 60.))

  // ── The growth ──

  step("some cubes have their full size, some are smaller, and some are not there", () => {
    let all = sizes()
    expect(all->count(size => size >= 0.999)).toBeGreaterThan(0.)
    expect(all->count(size => size > 0.001 && size < 0.999)).toBeGreaterThan(0.)
    expect(all->count(size => size <= 0.001)).toBeGreaterThan(0.)
  })

  step("each cube stands on the floor", () =>
    for k in 0 to many - 1 {
      let {at, size} = life.contents.cube(k)
      expect(Math.abs(at->Array.getUnsafe(1) -. half *. size)).toBeLessThan(0.02)
    }
  )

  step("each cube is at less than {number} from its place", (distance: float) =>
    life.contents->Engine.gone->Array.forEach(gone => expect(gone).toBeLessThan(distance))
  )

  // The sizes at each tenth of a second, while the cubes grow.
  let growth = []
  step("the cubes grow", () =>
    while life.contents.young() {
      growth->Array.push(sizes())
      runs(0.1)
    }
  )

  step("no cube becomes smaller", () =>
    growth->Array.forEachWithIndex((now, i) =>
      if i > 0 {
        let before = growth->Array.getUnsafe(i - 1)
        now->Array.forEachWithIndex((size, k) =>
          expect(size).toBeGreaterThanOrEqual(before->Array.getUnsafe(k))
        )
      }
    )
  )

  step("no cube grows by more than one fifth of its full size in {number} second", (_: float) =>
    growth->Array.forEachWithIndex((now, i) =>
      if i > 0 {
        let before = growth->Array.getUnsafe(i - 1)
        now->Array.forEachWithIndex((size, k) =>
          expect(size -. before->Array.getUnsafe(k)).toBeLessThanOrEqual(0.2)
        )
      }
    )
  )

  step("two neighbors are nearer in size than two cubes at a distance of {number}, on average", (
    distance: float,
  ) => {
    let at = Array.fromInitializer(~length=many, k => life.contents->Engine.place(k))
    let pairs = (near, far) =>
      at->Array.flatMapWithIndex((a, i) =>
        at->Array.flatMapWithIndex((b, k) => {
          let d = Engine.far(a, b)
          k > i && d >= near && d <= far ? [(i, k)] : []
        })
      )
    let apart = pairs =>
      growth
      ->Array.flatMap(sizes =>
        pairs->Array.map(((i, k)) =>
          Math.abs(sizes->Array.getUnsafe(i) -. sizes->Array.getUnsafe(k))
        )
      )
      ->Engine.mean
    let neighbors = pairs(0.9, 1.4)
    let far = pairs(distance -. 2., distance +. 2.)
    expect(far->Array.length->Int.toFloat).toBeGreaterThan(0.)
    expect(neighbors->apart).toBeLessThan(far->apart)
  })

  // ── The rain and the snow ──

  // The rain fell on the page before the opening.
  let sky = age =>
    Engine.weather(params, {age, wait: 0., named: true, skyAge: age +. 5., sky: "turns"})

  step("it rains with all its force while the cubes grow", () =>
    for tenth in 0 to Float.toInt(params->Engine.value("there") *. 10.) {
      expect(sky(Int.toFloat(tenth) /. 10.).pours).toBeCloseTo(1., ~digits=6)
    }
  )
  step("at {number} seconds, some drops are flakes", (seconds: float) => {
    expect(sky(seconds -. 0.1).cold).toBe(0.)
    let cold = sky(seconds +. 1.).cold
    expect(cold).toBeGreaterThan(0.)
    expect(cold).toBeLessThan(1.)
  })
  step("at {number} seconds, all are flakes", (seconds: float) =>
    expect(sky(seconds).cold).toBe(1.)
  )
  step("after {number} minutes, it snows with the same force", (minutes: float) => {
    let late = sky(minutes *. 60.)
    expect(late.cold).toBe(1.)
    expect(late.pours).toBeCloseTo(sky(10.).pours, ~digits=3)
  })

  // ── The weight ──

  step("at the start, the weight is {number} times the normal one", (times: float) =>
    expect(weight(params, 0.)).toBeCloseTo(times, ~digits=6)
  )
  step("at {number} seconds, the weight is a quarter of the normal one", (seconds: float) =>
    expect(weight(params, seconds)).toBeCloseTo(0.25, ~digits=6)
  )
  step("the weight never goes up", () =>
    for second in 1 to 600 {
      let t = Int.toFloat(second)
      expect(weight(params, t)).toBeLessThanOrEqual(weight(params, t -. 1.))
    }
  )

  // ── The wind ──

  step("{number} cubes of {number} are at less than {number} from their places", (
    some: float,
    all: float,
    distance: float,
  ) =>
    expect(life.contents->Engine.gone->Engine.part(gone => gone < distance)).toBeGreaterThanOrEqual(
      some /. all,
    )
  )

  step("in each letter, some cubes moved", () => {
    let at = Array.fromInitializer(~length=many, k => life.contents->Engine.place(k))
    let letterOf = at->Engine.letters
    let gone = life.contents->Engine.gone
    let letters = letterOf->Array.reduce(0, Math.Int.max) + 1
    for letter in 0 to letters - 1 {
      expect(
        gone->Array.someWithIndex((gone, k) => letterOf->Array.getUnsafe(k) == letter && gone > 0.1),
      ).toBe(true)
    }
  })

  step("half of the cubes are at more than {number} from their places", (distance: float) =>
    expect(life.contents->Engine.gone->Engine.part(gone => gone > distance)).toBeGreaterThanOrEqual(
      0.5,
    )
  )

  step("half of the cubes turned by more than {number} degrees", (degrees: float) =>
    expect(turned->Engine.part(turn => Math.abs(turn) > degrees)).toBeGreaterThanOrEqual(0.5)
  )
  step("some turned to the left, and some to the right", () => {
    expect(turned->count(turn => turn > 5.)).toBeGreaterThan(0.)
    expect(turned->count(turn => turn < -5.)).toBeGreaterThan(0.)
  })
  step("{number} cubes of {number} turned by less than one full turn", (some: float, all: float) =>
    expect(turned->Engine.part(turn => Math.abs(turn) < 360.)).toBeGreaterThanOrEqual(some /. all)
  )

  let left = high => high > half +. 0.05
  step("no cube left the floor", () => expect(highest->count(left)).toBe(0.))
  step("some cubes left the floor", () => expect(highest->count(left)).toBeGreaterThan(0.))
  step("{number} cubes of {number} did not", (some: float, all: float) =>
    expect(highest->Engine.part(high => !left(high))).toBeGreaterThanOrEqual(some /. all)
  )

  // ── The eye ──

  let screen = Lazy.make(() => Engine.screen(life.contents, params))
  step("the tilt is {number} degrees", (tilt: float) =>
    expect(params->Engine.value("tilt")).toBeCloseTo(tilt, ~digits=6)
  )
  step("two fingers slide down by {number} pixels", (pixels: float) => {
    let {hands} = screen->Lazy.get
    hands.downs({id: 1, x: 400., y: 300., touch: true, time: 0.})
    hands.downs({id: 2, x: 600., y: 300., touch: true, time: 1000.})
    let moved = ref(0.)
    while moved.contents < pixels {
      moved := Math.min(pixels, moved.contents +. 4.)
      hands.moves({id: 1, x: 400., y: 300. +. moved.contents})
      hands.moves({id: 2, x: 600., y: 300. +. moved.contents})
    }
    hands.ups({id: 1})
    hands.ups({id: 2})
  })
  step("all the cubes of the name are on the screen", () => {
    let screen = screen->Lazy.get
    for k in 0 to many - 1 {
      let (x, z) = life.contents->Engine.place(k)
      switch screen->Engine.pixel([x, half, z]) {
      | Some((h, v)) => {
          expect(h).toBeGreaterThan(0.)
          expect(h).toBeLessThan(Engine.wide)
          expect(v).toBeGreaterThan(0.)
          expect(v).toBeLessThan(Engine.tall)
        }
      | None => expect("behind the eye").toBe("on the screen")
      }
    }
  })

  // ── The page ──

  let hidden = ref([])
  step("the page is hidden for {number} minutes", (minutes: float) => {
    hidden := Array.fromInitializer(~length=many, k => life.contents.cube(k).at->Array.copy)
    // A hidden page gives no frame: the next frame comes after the minutes.
    life.contents.passes(frame(minutes *. 60.), 1.)
  })
  step("each cube is where it was", () =>
    hidden.contents->Array.forEachWithIndex((before, k) => {
      let {at} = life.contents.cube(k)
      expect(
        Engine.far(
          (at->Array.getUnsafe(0), at->Array.getUnsafe(2)),
          (before->Array.getUnsafe(0), before->Array.getUnsafe(2)),
        ),
      ).toBeLessThan(0.001)
      expect(life.contents.age).toBeLessThanOrEqual(0.1)
    })
  )

  step("I see it again", async () => {
    life.contents.ends()
    life := (await Engine.opens(~params, name, Cubes, seed))
  })

  step("these browsers show the name as", async (rows: array<array<string>>) =>
    for i in 0 to rows->Array.length - 1 {
      let row = rows->Array.getUnsafe(i)
      let browser = row->Rows.cell(0)
      let page = await page(
        ~calm=browser == "the system asks less motion",
        ~deep=browser == "WebGL2 and WebAssembly" ||
        browser == "the engine does not arrive" ||
        browser == "the system asks less motion",
        "Léa",
        name,
      )
      page.opens()
      if browser == "the engine does not arrive" {
        page.fails()
      }
      expect(
        switch page.look {
        | Deep => "cubes"
        | Flat => "text"
        },
      ).toEqual(row->Rows.cell(1))
    }
  )

  // Before the click, the page gives the scene no name: the closed gift has no
  // receiver.
  let closed = ref(None)
  step("the link of {string}, who gives to {string}", async (giver: string, receiver: string) =>
    closed := Some(await page(giver, receiver))
  )
  step("no cube and no text of the page gives {string}", (receiver: string) =>
    switch closed.contents {
    | Some(page) => {
        expect(page.stage).toEqual(Page.Closed)
        expect(page.receiver).toEqual(None)
        switch page.view {
        | Gift({giver}) => expect(giver).not.toEqual(receiver)
        | _ => expect("a gift").toBe("the page")
        }
      }
    | None => expect("a link").toBe("given")
    }
  )
})
