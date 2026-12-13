open EpureVitest

// Steps for Mushrooms.feature: the name in mushrooms, with the real engine and
// the real wind of src/scene, in frames of 1/60 second.

let count = (all, keeps) => all->Array.filter(keeps)->Array.length->Int.toFloat
let dot = ((x1, z1), (x2, z2)) => x1 *. x2 +. z1 *. z2

/** The mushroom `i` of a life, and its place in the name. */
let mushroom = (life: Engine.life, i) => life.world.mushrooms.all->Array.getUnsafe(i)

given2("the name {string} in mushrooms, with the seed {number}", async (
  {step},
  name: string,
  seed: int,
) => {
  let params = Engine.params([])
  let life = ref(await Engine.opens(~params, name, Mushrooms, seed))
  let many = () => life.contents.capsOf->Array.length
  let all = () => life.contents.world.mushrooms.all

  step("{number} seconds pass after the opening", (age: float) => life.contents->Engine.until(age))
  // The clock of the wind: it starts when all the mushrooms are there.
  step("the wind blows for {number} seconds", (seconds: float) => life.contents->Engine.blows(seconds))

  // ── The forms ──

  step("a mushroom has half of its size", () => {
    // The time goes on until one of them has half of its size.
    while !(all()->Array.some(m => m.size >= 0.45 && m.size <= 0.55)) && life.contents.young() {
      life.contents->Engine.runs(Engine.beat)
    }
  })
  step("its stem has more than half of its height", () => {
    let stems = life.contents->Engine.stems
    let some = ref(false)
    all()->Array.forEachWithIndex((m, i) =>
      if m.size >= 0.45 && m.size <= 0.55 {
        some := true
        expect((stems->Array.getUnsafe(i)).high).toBeGreaterThan(0.5 *. m.form.stem)
      }
    )
    expect(some.contents).toBe(true)
  })
  // The picture gives a cap its size: a cap that grows is narrower.
  step("its cap is narrower than at the end", () =>
    all()->Array.forEach(m =>
      if m.size >= 0.45 && m.size <= 0.55 {
        expect(m.form.wide *. m.size).toBeLessThan(m.form.wide)
      }
    )
  )

  let narrowest = () => all()->Array.reduce(all()->Array.getUnsafe(0), (a, b) => b.form.wide < a.form.wide ? b : a)
  let widest = () => all()->Array.reduce(all()->Array.getUnsafe(0), (a, b) => b.form.wide > a.form.wide ? b : a)
  step("the narrowest and the widest mushroom", () => ())
  step("the narrow one is higher, more pointed, and on a longer stem", () => {
    let (narrow, wide) = (narrowest().form, widest().form)
    expect(narrow.high).toBeGreaterThan(wide.high)
    expect(narrow.pointed).toBeGreaterThan(wide.pointed)
    expect(narrow.stem).toBeGreaterThan(wide.stem)
  })
  step("the wide one is flat", () => expect(widest().form.pointed).toBeLessThan(0.1))

  // ── The spores ──

  // The gift opens: the name waits for the spores, at most 18 seconds. The
  // spores land between 4 and 10 seconds, all on the left of the name. When the
  // last one lands, the others start 6 seconds later.
  let lastSpore = ref(0.)
  step("the gift opens, and the spores fall on the left of the name", async () => {
    life.contents.ends()
    life := (await Engine.opens(~after=18., ~params, name, Mushrooms, seed))
    let xs = life.contents.at->Array.map(((x, _)) => x)
    let left = xs->Array.reduce(infinity, Math.min)
    let spores = Array.fromInitializer(~length=60, i => {
      let k = Int.toFloat(i)
      (4. +. 6. *. k /. 60., (left +. 3. *. Math.sin(k *. 1.7), 1.5 *. Math.cos(k *. 2.3)))
    })
    spores->Array.forEach(((at, place)) => {
      life.contents->Engine.until(at)
      life.contents.heats(place)
    })
    lastSpore := life.contents.age
    life.contents.starts(6.)
    life.contents->Engine.runs(1.)
  })
  let start = i => Math.min(life.contents.born->Array.getUnsafe(i), life.contents.wait)
  let middle = () => {
    let xs = life.contents.at->Array.map(((x, _)) => x)
    (xs->Array.reduce(infinity, Math.min) +. xs->Array.reduce(neg_infinity, Math.max)) /. 2.
  }
  step("the mushrooms on the left start to grow first", () => {
    let starts = (side: float => bool) =>
      life.contents.at->Array.flatMapWithIndex(((x, _), i) => side(x) ? [start(i)] : [])
    let left = starts(x => x < middle())
    let right = starts(x => x >= middle())
    expect(left->Array.reduce(infinity, Math.min)).toBeLessThan(right->Array.reduce(infinity, Math.min))
    expect(left->Engine.mean).toBeLessThan(right->Engine.mean)
  })
  step("the mushrooms that no spore warmed start {number} seconds after the last spore", (
    seconds: float,
  ) => {
    let cold = life.contents.born->Array.filter(born => born == infinity)
    expect(cold->Array.length->Int.toFloat).toBeGreaterThan(0.)
    expect(life.contents.wait).toBeCloseTo(lastSpore.contents +. seconds, ~digits=6)
  })

  // ── The wind ──

  step("no stem moved from its place on the floor", () =>
    life.contents
    ->Engine.stems
    ->Array.forEachWithIndex(({root}, i) => {
      let m = life.contents->mushroom(i)
      expect(Engine.far(root, (m.x, m.z))).toBeLessThan(1e-5)
    })
  )

  step("the stems bend more in the direction of the wind than against it", () => {
    let along = life.contents.world.along
    let bends = life.contents->Engine.stems->Array.map(({top}) => dot(top, along))
    expect(bends->count(bend => bend > 0.)).toBeGreaterThan(bends->count(bend => bend < 0.))
    expect(bends->Engine.mean).toBeGreaterThan(0.)
  })
  step("no cap is farther than {number} from its root", (distance: float) =>
    all()->Array.forEach(m =>
      if !Engine.loose(m) {
        expect(
          Engine.far((m.at->Array.getUnsafe(0), m.at->Array.getUnsafe(2)), (m.x, m.z)),
        ).toBeLessThan(distance)
      }
    )
  )

  step("about half of the caps came off", () => {
    let off = all()->Engine.part(Engine.loose)
    expect(off).toBeGreaterThan(0.3)
    expect(off).toBeLessThan(0.7)
  })
  // The cubes of the same name, for the same time.
  step("{number} cubes of {number} are at less than {number} from their places", async (
    some: float,
    all: float,
    distance: float,
  ) => {
    let cubes = await Engine.opens(~params, name, Cubes, seed)
    cubes->Engine.blows(life.contents.world.time())
    expect(cubes->Engine.gone->Engine.part(gone => gone < distance)).toBeGreaterThanOrEqual(
      some /. all,
    )
    cubes.ends()
  })

  step("all the caps came off", () => expect(all()->Array.every(Engine.loose)).toBe(true))
  // A stem with no cap has a point: the picture gives it no cap.
  step("each stem is still on its root, with a point", () =>
    life.contents
    ->Engine.stems
    ->Array.forEachWithIndex(({root}, i) => {
      let m = life.contents->mushroom(i)
      expect(Engine.far(root, (m.x, m.z))).toBeLessThan(1e-5)
      expect(Engine.loose(m)).toBe(true)
    })
  )

  // ── The grass ──

  let blades = () => {
    let at = life.contents.at
    let green = Engine.grass(seed, at, at->Engine.sizeOf)
    Array.fromInitializer(~length=TypedArray.length(green) / 8, i => {
      let place = (green->Engine.read(i * 8), green->Engine.read(i * 8 + 1))
      (at->Array.reduce(infinity, (near, p) => Math.min(near, Engine.far(p, place))), green->Engine.read(i * 8 + 2))
    })
  }
  step("no blade is at less than {number} from a mushroom", (distance: float) => {
    let all = blades()
    expect(all->Array.length->Int.toFloat).toBeGreaterThan(0.)
    all->Array.forEach(((near, _)) => expect(near).toBeGreaterThanOrEqual(distance))
  })
  step("no blade is higher than its distance from a mushroom", () =>
    blades()->Array.forEach(((near, high)) => expect(high).toBeLessThanOrEqual(near))
  )

  // ── The mix ──

  step("the name {string} in cubes and mushrooms", async (name: string) => {
    life.contents.ends()
    life := (await Engine.opens(~params, name, Mix, seed))
  })
  step("about half of the pixels are mushrooms, and the others are cubes", () => {
    let part = Int.toFloat(many()) /. Int.toFloat(life.contents.at->Array.length)
    expect(part).toBeGreaterThan(0.35)
    expect(part).toBeLessThan(0.65)
  })
  // The caps and the cubes are in one world: a cap that the wind takes comes
  // to touch a cube.
  step("a cap that the wind takes can hit a cube", () => {
    let hits = ref(false)
    let cubes = life.contents.world.cubes.all
    life.contents->Engine.runs(~each=() =>
      if !hits.contents {
        all()->Array.forEach(m =>
          if Engine.loose(m) {
            cubes->Array.forEach(({at}) =>
              if (
                Math.hypotMany([
                  at->Array.getUnsafe(0) -. m.at->Array.getUnsafe(0),
                  at->Array.getUnsafe(1) -. m.at->Array.getUnsafe(1),
                  at->Array.getUnsafe(2) -. m.at->Array.getUnsafe(2),
                ]) < 0.45 +. m.form.wide
              ) {
                hits := true
              }
            )
          }
        )
      }
    , 90.)
    expect(hits.contents).toBe(true)
  })
})
