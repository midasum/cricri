open EpureVitest

// Steps for Link.feature, with the real encryption.

let seal = LiveSeal.make()

let base64: string => string = %raw(`text =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/=+$/, "").slice(0, -1)`)

@module("@epure/vitest")
external given5: (string, (given, string, int, int, string, array<array<string>>) => 'r) => unit =
  "Given"

given5("the gifts of {string}, from {number} to {number} {string}", (
  {step},
  event,
  min,
  max,
  currency,
  rows,
) => {
  let gifts = ref([])
  let links = ref([])
  let again = ref([])

  let gives = (event, min, max, currency, rows) =>
    gifts :=
      rows
      ->Rows.pairs
      ->Array.map(({giver, receiver}): Link.gift => {event, giver, receiver, min, max, currency})
  gives(event, min, max, currency, rows)

  let linkOf = (links, giver) =>
    links->Array.getUnsafe(
      gifts.contents->Array.findIndex((gift: Link.gift) => gift.giver == giver),
    )

  step("the gifts of {string}, from {number} to {number} {string}", gives)

  // The gift as the first links held it: 5 values, with no currency.
  step("the gift of {string} is sealed as before the currency", async (giver: string) => {
    let gift =
      gifts.contents->Array.find((gift: Link.gift) => gift.giver == giver)->Option.getUnsafe
    let text = JSON.stringify(
      Array([
        String(gift.event),
        String(gift.giver),
        String(gift.receiver),
        Number(gift.min->Int.toFloat),
        Number(gift.max->Int.toFloat),
      ]),
    )
    let sealed = await seal.seals(Link.encoder()->Link.encode(text))
    links := gifts.contents->Array.map((other: Link.gift) => other.giver == giver ? sealed : "")
  })

  step("the gifts are sealed", async () => links := (await gifts.contents->Link.seals(~seal)))

  step("the gifts are sealed two times", async () => {
    links := (await gifts.contents->Link.seals(~seal))
    again := (await gifts.contents->Link.seals(~seal))
  })

  step("the link of {string} opens on {string}", async (giver: string, expectation: string) => {
    let said = switch await links.contents->linkOf(giver)->Link.opens(~seal) {
    | Some({event, giver, receiver, min, max, currency}) =>
      `${giver} gives to ${receiver}, ${event}, ${min->Int.toString} to ${max->Int.toString} ${currency}`->String.trim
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
