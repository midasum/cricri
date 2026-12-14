open EpureVitest

// Steps for Setup.feature, with the real draw and the real encryption. The
// clipboard is a text.

let builds = ({step}, ~event="", ~names=?) => {
  let copied = ref("")
  let seal = LiveSeal.make()
  let setup = Setup.make(
    ~dice=LiveDice.make(),
    ~seal,
    ~clipboard={
      copies: text => {
        copied := text
        Promise.resolve(true)
      },
    },
    ~base="https://cricri.test/",
  )
  setup.event = event
  let writes = names => setup.people = Setup.people(names)
  names->Option.forEach(writes)

  let refusal = (refusal: option<Setup.refusal>) =>
    switch refusal {
    | None => ""
    | Some(EventMissing) => "event-missing"
    | Some(TooFew) => "too-few"
    | Some(Duplicate(name)) => `duplicate: ${name}`
    | Some(MinOverMax) => "min-over-max"
    | Some(NotANumber) => "not-a-number"
    }
  let linkOf = name =>
    switch setup.links->Array.find(link => link.name == name) {
    | Some(link) => link
    | None => JsError.throwWithMessage(`no link for ${name}`)
    }

  step("the event is {string}", (event: string) => setup.event = event)
  step("the event reads {string}", (event: string) => expect(setup.event).toEqual(event))
  step("the minimum is {string}", (min: string) => setup.min = min)
  step("the maximum is {string}", (max: string) => setup.max = max)
  step("the currency is {string}", (currency: string) => setup.currency = currency)
  step("the currency reads {string}", (currency: string) =>
    expect(setup.currency).toEqual(currency)
  )
  step("the link of {string} holds the currency {string}", async (
    name: string,
    currency: string,
  ) => {
    let url = linkOf(name).url
    let hash = url->String.slice(~start=url->String.indexOf("#") + 1)
    let gift = await hash->Link.opens(~seal)
    expect(gift->Option.map(gift => gift.currency)).toEqual(Some(currency))
  })
  step("the minimum reads {string}", (min: string) => expect(setup.min).toEqual(min))
  step("the maximum reads {string}", (max: string) => expect(setup.max).toEqual(max))
  step("the names", (rows: array<array<string>>) => writes(rows->Rows.firsts))
  step("there is {number} line", (count: int) => expect(setup.people->Array.length).toBe(count))
  step("the lines are {string}", (lines: string) =>
    expect(
      setup.people->Array.map(person => person.name == "" ? "_" : person.name)->Array.join(", "),
    ).toEqual(lines)
  )
  step("I write {string} on line {number}", (name: string, line: int) =>
    setup.people->Array.get(line - 1)->Option.forEach(person => setup.writes(person.id, name))
  )
  step("I remove {string}", (name: string) =>
    setup.people
    ->Array.find(person => person.name == name)
    ->Option.forEach(person => setup.removes(person.id))
  )

  step("I validate", () => setup.validates())
  step("the event is refused with {string}", (reason: string) =>
    expect(setup.eventRefusal->refusal).toEqual(reason)
  )
  step("the amount is refused with {string}", (reason: string) =>
    expect(setup.amountRefusal->refusal).toEqual(reason)
  )
  step("the names are refused with {string}", (reason: string) =>
    expect(setup.namesRefusal->refusal).toEqual(reason)
  )
  step("nothing is refused", () =>
    expect(
      [setup.eventRefusal, setup.amountRefusal, setup.namesRefusal]->Array.map(refusal),
    ).toEqual(["", "", ""])
  )

  step("there are no links", () => expect(setup.links->Array.length).toBe(0))
  step("the links are for {string}", (names: string) =>
    expect(setup.links->Array.map(link => link.name)->Array.join(", ")).toEqual(names)
  )
  step("I copy the link of {string}", (name: string) => setup.copies(linkOf(name)))
  step("I copy all the links", () => setup.copiesAll())
  step("the clipboard holds the link of {string}", (name: string) => {
    expect(copied.contents).toEqual(linkOf(name).url)
    expect(copied.contents->String.startsWith("https://cricri.test/#")).toBe(true)
  })
  step("{string} is marked as copied", (name: string) => {
    expect(linkOf(name).copied).toBe(true)
    expect(setup.links->Array.filter(link => link.copied)->Array.length).toBe(1)
  })
  step("the clipboard holds one line for each of {string}", (names: string) =>
    expect(copied.contents->String.split("\n")).toEqual(
      names->Rows.cells->Array.map(name => `${name}: ${linkOf(name).url}`),
    )
  )

  step("I change the list", () => setup.changes())
  step("the page warns that the links will change", () => expect(setup.warned).toBe(true))
  step("I confirm", () => setup.confirms())
  step("I cancel", () => setup.cancels())
  step("the form shows with the names {string}", (names: string) => {
    expect(setup.warned).toBe(false)
    expect(setup.names->Array.join(", ")).toEqual(names)
  })
}

given("a new setup", given => given->builds)

given("a correct setup", given =>
  given->builds(~event="Christmas 2026", ~names=["Léa", "Marc", "Sofia"])
)

given1("the names", (given, rows: array<array<string>>) => given->builds(~names=rows->Rows.firsts))
