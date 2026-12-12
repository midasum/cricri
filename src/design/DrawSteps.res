open EpureVitest

// Steps for Draw.feature.

let builds = ({step}, names: array<string>, dice: Dice.t) => {
  let draws: ref<array<array<Draw.pair>>> = ref([])

  step("the draw is made", () => draws := [names->Draw.make(~dice)])

  step("the draw is made {number} times", (count: int) =>
    draws := Array.fromInitializer(~length=count, _ => names->Draw.make(~dice))
  )

  step("the gifts are", (rows: array<array<string>>) =>
    expect(draws.contents).toEqual([rows->Rows.pairs])
  )

  let sorted = names => names->Array.toSorted(String.compare)

  step("each person gives one gift", () =>
    draws.contents->Array.forEach(draw =>
      expect(draw->Array.map(pair => pair.giver)->sorted).toEqual(names->sorted)
    )
  )

  step("each person receives one gift", () =>
    draws.contents->Array.forEach(draw =>
      expect(draw->Array.map(pair => pair.receiver)->sorted).toEqual(names->sorted)
    )
  )

  step("no person gives to themselves", () =>
    expect(
      draws.contents->Array.some(draw => draw->Array.some(pair => pair.giver == pair.receiver)),
    ).toBe(false)
  )

  step("no two persons give to each other", () =>
    expect(
      draws.contents->Array.some(draw =>
        draw->Array.some(
          ({giver, receiver}) =>
            draw->Array.some(other => other.giver == receiver && other.receiver == giver),
        )
      ),
    ).toBe(false)
  )

  step("{string} gives to each of {string} at least {number} times", (
    giver: string,
    receivers: string,
    least: int,
  ) =>
    receivers
    ->Rows.cells
    ->Array.forEach(receiver => {
      let count =
        draws.contents
        ->Array.filter(
          draw => draw->Array.some(pair => pair.giver == giver && pair.receiver == receiver),
        )
        ->Array.length
      expect(count->Int.toFloat).toBeGreaterThanOrEqual(least->Int.toFloat)
    })
  )
}

given1("the shuffle gives {string}", (given, names: string) =>
  given->builds(names->Rows.cells, {shuffles: names => names})
)

given1("the real shuffle and the names {string}", (given, names: string) =>
  given->builds(names->Rows.cells, LiveDice.make())
)
