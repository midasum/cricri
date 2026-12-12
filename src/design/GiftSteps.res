open EpureVitest

// Steps for Gift.feature. A step reads what the page can show: the name of
// the person who gives, and the receiver when the gift is open.

let seal = LiveSeal.make()

let sealed = async (giver, receiver) => {
  let links = await Link.seals(
    [{event: "Christmas 2026", giver, receiver, min: 20, max: 30}],
    ~seal,
  )
  links->Array.getUnsafe(0)
}

let builds = async ({step}, hash) => {
  let calm = ref(false)
  let page = Page.make(~seal, ~motion={calm: () => calm.contents})
  await page.reads(hash)

  let shown = () =>
    switch page.view {
    | Gift({giver}) => [giver]->Array.concat(page.receiver->Option.mapOr([], name => [name]))
    | _ => []
    }

  step("the system asks for less motion", () => calm := true)

  step("the page is {string}", (name: string) =>
    expect(
      switch page.view {
      | Reading => "reading"
      | Setup => "setup"
      | Broken => "broken"
      | Gift(_) => "gift"
      },
    ).toEqual(name)
  )

  step("the gift is {string}", (stage: string) =>
    expect(
      switch page.stage {
      | Closed => "closed"
      | Opening => "opening"
      | Open => "open"
      },
    ).toEqual(stage)
  )

  step("the page shows {string}", (name: string) => expect(shown()).toContain(name))
  step("the page does not hold {string}", (name: string) => expect(shown()).not.toContain(name))
  step("I open the gift", () => page.opens())
  step("I see it again", () => page.opens())
  step("the animation ends", () => page.ends())

  step("the address changes to the link of {string}, who gives to {string}", async (
    giver: string,
    receiver: string,
  ) => await page.reads(await sealed(giver, receiver)))
}

given1("the address ends with {string}", (given, ending: string) =>
  given->builds(ending->String.replace("#", ""))
)

given2("the link of {string}, who gives to {string}", async (
  given,
  giver: string,
  receiver: string,
) => await given->builds(await sealed(giver, receiver)))
