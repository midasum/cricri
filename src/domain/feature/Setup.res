open Tilia

// The organizer's page: an event, an amount and its currency, and names,
// then one link for each person. The fields are checked when I validate, and
// from then at each change, so that a correction removes its refusal.

type person = {id: int, mutable name: string}

type link = {name: string, url: string, mutable copied: bool}

type refusal =
  | EventMissing
  | NotANumber
  | MinOverMax
  | TooFew
  | Duplicate(string)

type t = {
  mutable event: string,
  mutable min: string,
  mutable max: string,
  /** Any text, or nothing: "CHF", "€", "francs". */
  mutable currency: string,
  /** A line for each, and always one empty line at the end. */
  mutable people: array<person>,
  /** I validated one time: the refusals show. */
  mutable tried: bool,
  mutable busy: bool,
  mutable links: array<link>,
  mutable allCopied: bool,
  /** The page asks if I want a new draw. */
  mutable warned: bool,
  /** The names, with no empty field and no space around them. */
  names: array<string>,
  eventRefusal: option<refusal>,
  amountRefusal: option<refusal>,
  namesRefusal: option<refusal>,
  /** Writes the name of the person with this id. */
  writes: (int, string) => unit,
  removes: int => unit,
  validates: unit => promise<unit>,
  copies: link => promise<unit>,
  copiesAll: unit => promise<unit>,
  changes: unit => unit,
  confirms: unit => unit,
  cancels: unit => unit,
}

/** The draw needs this number of persons. */
let fewest = 3

let empty = (person: person) => person.name->String.trim == ""

/** The lines, with one empty line at the end. The line at `kept`, where I
 * write, stays: an empty line after it goes. */
let tidies = (people: array<person>, ~kept=-1): array<person> => {
  let last = Math.Int.max(kept, people->Array.findLastIndex(person => !empty(person)))
  let lines = people->Array.slice(~start=0, ~end=last + 1)
  switch lines->Array.get(last) {
  | Some(person) if empty(person) => lines
  | _ =>
    // The empty line that is already there keeps its place in the page.
    let next = switch people->Array.get(last + 1) {
    | Some(person) => person
    | None => {
        id: people->Array.reduce(0, (most, person) => Math.Int.max(most, person.id)) + 1,
        name: "",
      }
    }
    lines->Array.concat([next])
  }
}

let people = names => names->Array.mapWithIndex((name, id) => {id, name})->tidies

let whole = /^\d{1,7}$/

let amount = (text: string): option<int> => {
  let text = text->String.trim
  whole->RegExp.test(text) ? text->Int.fromString : None
}

/** Two names are the same when only capitals or the form of accents differ. */
let same = (name: string) => name->String.normalize->String.toLowerCase

let checksEvent = event => event->String.trim == "" ? Some(EventMissing) : None

let checksAmount = (min, max) =>
  switch (min->amount, max->amount) {
  | (Some(min), Some(max)) => min > max ? Some(MinOverMax) : None
  | _ => Some(NotANumber)
  }

let checksNames = names =>
  switch names->Array.findWithIndex((name, at) =>
    names->Array.findIndex(other => other->same == name->same) < at
  ) {
  | Some(name) => Some(Duplicate(name))
  | None => names->Array.length < fewest ? Some(TooFew) : None
  }

let make = (~dice: Dice.t, ~seal: Seal.t, ~clipboard: Clipboard.t, ~base: string): t =>
  carve(({derived}) => {
    event: "",
    min: "20",
    max: "30",
    currency: "",
    people: people([]),
    tried: false,
    busy: false,
    links: [],
    allCopied: false,
    warned: false,
    names: derived((self: t) =>
      self.people->Array.map(person => person.name->String.trim)->Array.filter(name => name != "")
    ),
    eventRefusal: derived((self: t) => self.tried ? checksEvent(self.event) : None),
    amountRefusal: derived((self: t) => self.tried ? checksAmount(self.min, self.max) : None),
    namesRefusal: derived((self: t) => self.tried ? checksNames(self.names) : None),
    writes: derived((self: t) =>
      (id, name) => {
        let kept = self.people->Array.findIndex(person => person.id == id)
        switch self.people->Array.get(kept) {
        | Some(person) => {
            person.name = name
            self.people = self.people->tidies(~kept)
          }
        | None => ()
        }
      }
    ),
    removes: derived((self: t) =>
      id => self.people = self.people->Array.filter(person => person.id != id)->tidies
    ),
    validates: derived((self: t) =>
      async () => {
        self.tried = true
        let names = self.names
        switch (
          checksEvent(self.event),
          checksNames(names),
          checksAmount(self.min, self.max),
          self.min->amount,
          self.max->amount,
        ) {
        | (None, None, None, Some(min), Some(max)) if !self.busy => {
            self.busy = true
            let event = self.event->String.trim
            let currency = self.currency->String.trim
            let gifts =
              names
              ->Draw.make(~dice)
              ->Array.map(
                ({giver, receiver}): Link.gift => {event, giver, receiver, min, max, currency},
              )
            // In the order of the form: the order of the circle tells the draw.
            let gifts =
              names->Array.filterMap(name => gifts->Array.find(gift => gift.giver == name))
            let sealed = await gifts->Link.seals(~seal)
            self.links =
              sealed->Array.mapWithIndex(
                (text, at) => {
                  name: names->Array.getUnsafe(at),
                  url: `${base}#${text}`,
                  copied: false,
                },
              )
            self.allCopied = false
            self.busy = false
          }
        | _ => ()
        }
      }
    ),
    copies: async link =>
      if await clipboard.copies(link.url) {
        link.copied = true
      },
    copiesAll: derived((self: t) =>
      async () => {
        let lines = self.links->Array.map(link => `${link.name}: ${link.url}`)
        if await clipboard.copies(lines->Array.join("\n")) {
          self.allCopied = true
        }
      }
    ),
    changes: derived((self: t) => () => self.warned = true),
    confirms: derived((self: t) =>
      () => {
        self.links = []
        self.warned = false
        self.tried = false
      }
    ),
    cancels: derived((self: t) => () => self.warned = false),
  })
