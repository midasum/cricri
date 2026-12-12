open EpureVitest

// Steps for Link.feature, with the real encryption.

let seal = LiveSeal.make()

let base64: string => string = %raw(`text =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/=+$/, "").slice(0, -1)`)

@module("@epure/vitest")
external given4: (string, (given, string, int, int, array<array<string>>) => 'r) => unit = "Given"

given4("the gifts of {string}, from {number} to {number} francs", (
  {step},
  event,
  min,
  max,
  rows,
) => {
  let gifts = ref([])
  let links = ref([])
  let again = ref([])

  let gives = (event, min, max, rows) =>
    gifts :=
      rows
      ->Rows.pairs
      ->Array.map(({giver, receiver}): Link.gift => {event, giver, receiver, min, max})
  gives(event, min, max, rows)

  let linkOf = (links, giver) =>
    links->Array.getUnsafe(
      gifts.contents->Array.findIndex((gift: Link.gift) => gift.giver == giver),
    )

  step("the gifts of {string}, from {number} to {number} francs", gives)

  step("the gifts are sealed", async () => links := (await gifts.contents->Link.seals(~seal)))

  step("the gifts are sealed two times", async () => {
    links := (await gifts.contents->Link.seals(~seal))
    again := (await gifts.contents->Link.seals(~seal))
  })

  step("the link of {string} opens on {string}", async (giver: string, expectation: string) => {
    let said = switch await links.contents->linkOf(giver)->Link.opens(~seal) {
    | Some({event, giver, receiver, min, max}) =>
      `${giver} gives to ${receiver}, ${event}, ${min->Int.toString} to ${max->Int.toString}`
    | None => "does not open"
    }
    expect(said).toEqual(expectation)
  })

  step("no link holds {string}, {string} or {string}, as plain text or encoded", (a, b, c) =>
    [a, b, c]->Array.forEach(
      name =>
        links.contents->Array.forEach(
          link => {
            expect(link->String.includes(name)).toBe(false)
            expect(link->String.includes(name->base64)).toBe(false)
          },
        ),
    )
  )

  step("all the links have the same length", () => {
    let lengths = links.contents->Array.map(String.length)
    expect(lengths->Set.fromArray->Set.size).toBe(1)
  })

  step("the two links of {string} are different", (giver: string) =>
    expect(links.contents->linkOf(giver)).not.toEqual(again.contents->linkOf(giver))
  )

  step("the link of {string} without its last character does not open", async (giver: string) => {
    let link = links.contents->linkOf(giver)
    expect(await link->String.slice(~start=0, ~end=-1)->Link.opens(~seal)).toEqual(None)
  })

  step("the link of {string} with one character changed does not open", async (giver: string) => {
    let link = links.contents->linkOf(giver)
    let at = 60
    let other = link->String.charAt(at) == "A" ? "B" : "A"
    let changed =
      link->String.slice(~start=0, ~end=at) ++ other ++ link->String.slice(~start=at + 1)
    expect(await changed->Link.opens(~seal)).toEqual(None)
  })
})
