open EpureVitest

// Steps for Wind.feature, with the real wind of src/scene/wind.js. A force of 1
// is the grip of one cube with its normal weight.

let along = ((x, _, z)) => (x, z)
let length = ((x, z)) => Math.hypot(x, z)
let dot = ((x1, z1), (x2, z2)) => x1 *. x2 +. z1 *. z2

/** The mean force of each cube along the floor, for a list of moments. */
let meanOf = (moments: array<array<(float, float, float)>>) => {
  let all = moments->Array.flat->Array.map(along)
  (all->Array.map(((x, _)) => x)->Engine.mean, all->Array.map(((_, z)) => z)->Engine.mean)
}

/** The angle between two ways on the floor, in degrees. */
let angle = (a, b) => Engine.degrees(Math.acos(Math.min(1., dot(a, b) /. (length(a) *. length(b)))))

let builds = ({step}, ~share=?, seed) => {
  let params = Engine.params(share->Option.mapOr([], share => [("share", share)]))
  let cubes = Engine.row(10)
  let air = Engine.wind(seed, cubes->Array.length, params)
  let minute = air->Engine.forces(cubes, 60.)
  // Five minutes of the same wind, made only when a step asks for them.
  let five = Lazy.make(() => Engine.wind(seed, cubes->Array.length, params)->Engine.forces(cubes, 300.))

  step("the mean of the forces is along the direction of the wind", () =>
    expect(angle(minute->meanOf, air.along)).toBeLessThan(10.)
  )

  step("some forces go against it", () =>
    expect(minute->Array.flat->Array.some(force => dot(force->along, air.along) < 0.)).toBe(true)
  )

  step("its mean force in the first minute and in the fifth minute is the same", () => {
    let fifth = five->Lazy.get->Array.slice(~start=Float.toInt(240. /. Engine.beat))
    let ((x1, z1) as first, (x2, z2)) = (minute->meanOf, fifth->meanOf)
    expect(length((x1 -. x2, z1 -. z2)) /. length(first)).toBeLessThan(
      0.1,
    )
  })

  // Two cubes at a distance, alone with the same wind: how their forces along
  // the wind go together in one minute.
  let together = distance => {
    let pair = [(0., 0.), (distance, 0.)]
    let moments = Engine.wind(seed, 2, params)->Engine.forces(pair, 60.)
    let ofCube = i => moments->Array.map(moment => moment->Array.getUnsafe(i)->along->dot(air.along))
    Engine.correlation(ofCube(0), ofCube(1))
  }

  step("two cubes at a distance of {number} get almost the same force", (distance: float) =>
    expect(together(distance)).toBeGreaterThan(0.7)
  )

  step("two cubes at a distance of {number} do not", (distance: float) =>
    expect(Math.abs(together(distance))).toBeLessThan(0.2)
  )

  step("at each moment, two neighbors do not get the same force", () =>
    minute->Array.forEach(moment => {
      let (x1, _, z1) = moment->Array.getUnsafe(0)
      let (x2, _, z2) = moment->Array.getUnsafe(1)
      expect(Math.hypot(x1 -. x2, z1 -. z2)).toBeGreaterThan(1e-6)
    })
  )

  step("about half of the forces go up, and half go down", () => {
    let up = minute->Array.flat->Engine.part(((_, y, _)) => y > 0.)
    expect(up).toBeGreaterThan(0.4)
    expect(up).toBeLessThan(0.6)
  })

  step("the part that goes up is weaker than the part along the floor", () => {
    let all = minute->Array.flat
    expect(all->Array.map(((_, y, _)) => Math.abs(y))->Engine.mean).toBeLessThan(
      all->Array.map(force => force->along->length)->Engine.mean,
    )
  })

  step("in each period of {number} seconds, each cube gets a force", (period: float) => {
    let fifth = five->Lazy.get
    let each = Float.toInt(period /. Engine.beat)
    for start in 0 to fifth->Array.length / each - 1 {
      let window = fifth->Array.slice(~start=start * each, ~end=(start + 1) * each)
      cubes->Array.forEachWithIndex((_, i) =>
        expect(
          window
          ->Array.map(moment => moment->Array.getUnsafe(i)->along->length)
          ->Array.reduce(0., Math.max),
        ).toBeGreaterThan(0.1)
      )
    }
  })
}

given1("the wind with the seed {number}", (given, seed: int) => given->builds(seed))
given1("the wind with the seed {number}, all of it shared by the neighbors", (given, seed: int) =>
  given->builds(~share=1., seed)
)
given1("the wind with the seed {number}, none of it shared by the neighbors", (given, seed: int) =>
  given->builds(~share=0., seed)
)

given1("two winds with the seed {number}", (given, seed: int) => {
  let params = Engine.params([])
  let cubes = Engine.row(10)
  given.step("they push each cube with the same forces for {number} seconds", (seconds: float) =>
    expect(Engine.wind(seed, 10, params)->Engine.forces(cubes, seconds)).toEqual(
      Engine.wind(seed, 10, params)->Engine.forces(cubes, seconds),
    )
  )
})

given1("{number} winds", (given, many: int) => {
  let params = Engine.params([])
  let winds = Array.fromInitializer(~length=many, seed => Engine.wind(seed + 1, 3, params))

  given.step("their directions go all around the floor", () => {
    // Each eighth of the turn has a wind.
    let eighths = winds->Array.map(({along: (x, z)}) =>
      Float.toInt((Math.atan2(~y=z, ~x) +. Math.Constants.pi) /. (Math.Constants.pi /. 4.))
    )
    for eighth in 0 to 7 {
      expect(eighths->Array.includes(eighth)).toBe(true)
    }
  })

  given.step("the direction of each wind is the same after {number} minutes", (minutes: float) =>
    winds->Array.forEach(air => {
      let last =
        air
        ->Engine.forces(Engine.row(3), minutes *. 60.)
        ->Array.slice(~start=Float.toInt((minutes -. 1.) *. 60. /. Engine.beat))
      expect(angle(last->meanOf, air.along)).toBeLessThan(10.)
    })
  )
})
