open EpureVitest

// Steps for Pixels.feature. The fixture gives the places in pixels of the
// drawing: `x` to the right and `y` up. On the floor, a row is `deep` long and
// goes toward the eye, so the steps divide by it and turn the sign.

let drawn = (rows: array<array<string>>) =>
  rows->Array.map(row => row->Rows.cell(0)->String.trim)

/** The full pixels of a table, with `y` going down, as the canvas gives them. */
let full = (rows: array<string>) =>
  rows->Array.flatMapWithIndex((row, y) =>
    row
    ->String.split("")
    ->Array.flatMapWithIndex((pixel, x) => pixel == "#" ? [(Int.toFloat(x), Int.toFloat(y))] : [])
  )

let near = (a, b) => Math.abs(a -. b) < 1e-6

let at = (text: string) =>
  text
  ->Rows.cells
  ->Array.map(pair =>
    switch pair->String.split(" ")->Array.filter(v => v != "")->Array.map(Float.fromString) {
    | [Some(x), Some(y)] => (x, y)
    | _ => failwith(`not a place: ${pair}`)
    }
  )

given1("the pixels", (given, rows: array<array<string>>) => {
  let font = Engine.small
  let places = Engine.lays([rows->drawn->full], font)->Array.map(((x, z)) => (x, -.z /. font.deep))
  given.step("the cubes are at {string}", (text: string) => {
    let expected = text->at
    expect(places->Array.length).toBe(expected->Array.length)
    expected->Array.forEach(((x, y)) =>
      expect(places->Array.some(((px, py)) => near(px, x) && near(py, y))).toBe(true)
    )
  })
})

given1("the name {string}", (given, name: string) =>
  given.step("the lines are {string}", (lines: string) =>
    expect(Engine.capitals(name)->Array.join(" / ")).toEqual(lines)
  )
)

given1("the lines of these names are", (_, rows: array<array<string>>) =>
  rows->Array.forEach(row =>
    expect(Engine.capitals(row->Rows.cell(0))->Array.join(" / ")).toEqual(row->Rows.cell(1))
  )
)

given1("{number} cubes", (given, many: int) => {
  let {soul, draw} = Engine.souls(many)
  let parts = Array.make(~length=8, 1.)
  let kinds = draw->Array.map(draw => Engine.kindOf(draw, parts))

  given.step("each of the {number} inner colors is on at least {number} cubes", (
    colors: int,
    least: int,
  ) =>
    for kind in 0 to colors - 1 {
      expect(kinds->Array.filter(k => k == kind)->Array.length).toBeGreaterThanOrEqual(
        Int.toFloat(least),
      )
    }
  )

  given.step("two cubes with the same inner color do not show the same moment of it", () =>
    for kind in 0 to 7 {
      let moments =
        kinds->Array.flatMapWithIndex((k, i) => k == kind ? [soul->Array.getUnsafe(i * 3 + 1)] : [])
      expect(Set.fromArray(moments)->Set.size).toBe(moments->Array.length)
    }
  )
})
