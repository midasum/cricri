open EpureVitest

// Steps for Gift.feature. A step reads what the page can show: the name of
// the person who gives, and the receiver when the gift is open.

let seal = LiveSeal.make()

let sealed = async (giver, receiver) => {
  let links = await Link.seals(
    [{event: "Christmas 2026", giver, receiver, min: 20, max: 30, currency: "CHF"}],
    ~seal,
  )
  links->Array.getUnsafe(0)
}

let builds = async ({step}, ~path="/", hash) => {
  let calm = ref(false)
  let deep = ref(true)
  // A browser that gives the full screen at once, when it can.
  let whole = ref(true)
  let full = ref(_ => ())
  let page = Page.make(
    ~seal,
    ~motion={calm: () => calm.contents},
    ~depth={can: () => deep.contents},
    ~screen={
      can: () => whole.contents,
      fills: () => full.contents(true),
      follows: calls => full := calls,
    },
    ~path,
  )
  await page.reads(hash)

  let shown = () =>
    switch page.view {
    | Gift({giver}) => [giver]->Array.concat(page.receiver->Option.mapOr([], name => [name]))
    | _ => []
    }

  step("the system asks for less motion", () => calm := true)
  step("the browser cannot draw the {string} look", (_: string) => deep := false)
  step("the {string} look fails", (_: string) => page.fails())
  step("the look is {string}", (look: string) =>
    expect(
      switch page.look {
      | Deep => "3D"
      | Flat => "text"
      },
    ).toEqual(look)
  )
  step("there is no other look", () => expect(page.deep).toBe(false))
  step("there is another look", () => expect(page.deep).toBe(true))
  step("the browser cannot show a page in full screen", () => whole := false)
  step("there is a link to the full screen", () => expect(page.fillable).toBe(true))
  step("there is no link to the full screen", () => expect(page.fillable).toBe(false))
  step("I ask for the full screen", () => page.fills())
  step("the page fills the screen", () => expect(page.full).toBe(true))
  step("the mushrooms are there", () => page.grows())
  step("the name in text is there", () => expect(page.there).toBe(true))
  step("the name in text is not there", () => expect(page.there).toBe(false))
  // The links load the page again: the same hash, or none for a draw of my own.
  let same = page.hash == "" ? "" : "#" ++ page.hash
  step("the other look opens {string}, with the same hash", (path: string) =>
    expect(page.other).toEqual(path ++ same)
  )
  step("{string} opens {string}", (_: string, path: string) => expect(page.own).toEqual(path))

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
  step("I click anywhere on the page", () => page.opens())
  step("I see it again", () => page.opens())
  step("the animation ends", () => page.ends())

  step("the address changes to {string}", async (hash: string) => await page.reads(hash))
  step("the address changes to the link of {string}, who gives to {string}", async (
    giver: string,
    receiver: string,
  ) => await page.reads(await sealed(giver, receiver)))
}

given1("the address ends with {string}", (given, ending: string) =>
  given->builds(ending->String.replace("#", ""))
)

given2("the address ends with {string}, at {string}", (given, ending: string, path: string) =>
  given->builds(~path, ending->String.replace("#", ""))
)

given2("the link of {string}, who gives to {string}", async (
  given,
  giver: string,
  receiver: string,
) => await given->builds(await sealed(giver, receiver)))

// The library binds 3 values at most: the third one goes through an external.
@module("@epure/vitest") external given3: (string, ('a, 'b, 'c, 'd) => 'r) => unit = "Given"

given3("the link of {string}, who gives to {string}, at {string}", async (
  given,
  giver: string,
  receiver: string,
  path: string,
) => await given->builds(~path, await sealed(giver, receiver)))
