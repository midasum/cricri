open Tilia

// The languages of the pages, and their texts. Each language has its texts in
// a file, src/lang/<code>.json, downloaded when the page needs it. English is
// always there: a text that a language does not have shows in English. The
// language that I choose stays in the browser for the next visit. It is not
// in the link: each person reads their own.

type code = [
  | #en
  | #fr
  | #de
  | #it
  | #es
  | #pt
  | #nl
  | #sv
  | #nb
  | #pl
  | #uk
  | #ru
  | #tr
  | #ja
  | #zh
  | #ko
  | #ar
]

/** The languages of the selector, each in its own name. Near languages stay
 * together. */
let names: array<(code, string)> = [
  (#en, "English"),
  (#fr, "Français"),
  (#de, "Deutsch"),
  (#it, "Italiano"),
  (#es, "Español"),
  (#pt, "Português"),
  (#nl, "Nederlands"),
  (#sv, "Svenska"),
  (#nb, "Norsk"),
  (#pl, "Polski"),
  (#uk, "Українська"),
  (#ru, "Русский"),
  (#tr, "Türkçe"),
  (#ja, "日本語"),
  (#zh, "中文"),
  (#ko, "한국어"),
  (#ar, "العربية"),
]

/** The language of a tag ("fr-CH", "zh-Hant-TW"), when the site has it. The
 * three tags of Norwegian give Bokmål. */
let read = (tag: string): option<code> =>
  switch tag->String.toLowerCase->String.split("-")->Array.get(0)->Option.getOr("") {
  | "no" | "nn" => Some(#nb)
  | first => names->Array.find(((code, _)) => (code :> string) == first)->Option.map(Pair.first)
  }

/** The kept choice, else the first language of the browser that the site
 * has, else English. */
let choose = (~kept: option<string>=?, browser: array<string>): code =>
  kept
  ->Option.mapOr([], kept => [kept])
  ->Array.concat(browser)
  ->Array.filterMap(read)
  ->Array.get(0)
  ->Option.getOr(#en)

/** Arabic reads from right to left: the page turns as a mirror. */
let direction = (code: code) => code == #ar ? "rtl" : "ltr"

@module("../../lang/en.json") external english: dict<string> = "default"

type key =
  | @as("setup.title") SetupTitle
  | @as("setup.event") SetupEvent
  | @as("setup.min") SetupMin
  | @as("setup.max") SetupMax
  | @as("setup.currency") SetupCurrency
  | @as("setup.person") SetupPerson
  | @as("setup.remove") SetupRemove
  | @as("setup.submit") SetupSubmit
  | @as("setup.language") SetupLanguage
  | @as("event-missing") EventMissing
  | @as("too-few") TooFew
  | @as("duplicate") Duplicate
  | @as("min-over-max") MinOverMax
  | @as("not-a-number") NotANumber
  | @as("links.title") LinksTitle
  | @as("links.help") LinksHelp
  | @as("links.copy") LinksCopy
  | @as("links.copied") LinksCopied
  | @as("links.all") LinksAll
  | @as("links.change") LinksChange
  | @as("links.warning") LinksWarning
  | @as("links.confirm") LinksConfirm
  | @as("links.cancel") LinksCancel
  | @as("gift.hello") GiftHello
  | @as("gift.open") GiftOpen
  | @as("gift.for") GiftFor
  | @as("gift.amount") GiftAmount
  | @as("gift.exact") GiftExact
  | @as("gift.limit") GiftLimit
  | @as("gift.secret") GiftSecret
  | @as("gift.again") GiftAgain
  | @as("gift.flat") GiftFlat
  | @as("gift.deep") GiftDeep
  | @as("gift.own") GiftOwn
  | @as("gift.whole") GiftWhole
  | @as("setup.flat") SetupFlat
  | @as("setup.deep") SetupDeep
  | @as("gift.broken") GiftBroken

type t = {
  /** The language of the page. */
  mutable code: code,
  /** Its texts. */
  mutable texts: dict<string>,
  /** The texts of the first language are there, or did not come. */
  mutable ready: bool,
  /** Downloads the texts of the first language. */
  starts: unit => promise<unit>,
  /** Keeps the choice, downloads its texts, then shows them. Until they are
   * there, the page keeps its texts. */
  chooses: code => promise<unit>,
}

let make = (~browser: array<string>, ~store: Store.t, ~texts: Texts.t): t => {
  let loads = (code: code) =>
    code == #en ? Promise.resolve(Some(english)) : texts.loads((code :> string))
  // The last language asked wins over a slower one asked before.
  let asked = ref(0)
  carve(({derived}) => {
    let shows = (self: t, code: code) =>
      async () => {
        asked := asked.contents + 1
        let mine = asked.contents
        switch await loads(code) {
        | Some(found) if mine == asked.contents =>
          batch(() => {
            self.texts = found
            self.code = code
          })
        | _ => ()
        }
      }
    {
      code: #en,
      texts: english,
      ready: false,
      starts: derived((self: t) =>
        async () => {
          await shows(self, choose(~kept=?store.reads(), browser))()
          self.ready = true
        }
      ),
      chooses: derived((self: t) =>
        (code: code) => {
          store.keeps((code :> string))
          shows(self, code)()
        }
      ),
    }
  })
}

/** French keeps its signs on the line of their word. */
let binds = text =>
  [(" ?", " ?"), (" !", " !"), (" :", " :"), (" »", " »"), ("« ", "« ")]->Array.reduce(text, (
    text,
    (from, to),
  ) => text->String.replaceAll(from, to))

/** A text in the language, with a value in place of each `{name}`. An empty
 * value at the end leaves no space. */
let say = (language: t, key: key, ~values: array<(string, string)>=[]): string => {
  let name = (key :> string)
  let text = switch language.texts->Dict.get(name) {
  | Some(text) => text
  | None => english->Dict.get(name)->Option.getOr(name)
  }
  let text = language.code == #fr ? text->binds : text
  // split and join: a "$" in a value is only a "$".
  values
  ->Array.reduce(text, (text, (name, value)) => text->String.split(`{${name}}`)->Array.join(value))
  ->String.trim
}

/** The amount of a gift, with its currency after it. */
let amount = (language: t, ~min: int, ~max: int, ~currency: string): string => {
  let values = [("min", min->Int.toString), ("max", max->Int.toString), ("currency", currency)]
  language->say(min == max ? GiftExact : GiftAmount, ~values)
}
